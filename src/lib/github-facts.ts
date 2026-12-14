import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { account, type RepoFacts, submission } from "@/db/schema";
import { SUBMISSION_NAME } from "@/lib/admin/queries";
import { EVENT_END, EVENT_START } from "@/lib/site";
import { clockVienna, relativeVienna } from "@/lib/vienna-time";

const API = "https://api.github.com";
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

/** A repo fetched more recently than this is skipped. */
export const FACTS_TTL_MS = 10 * MINUTE;
/** The run stops once any token has fewer requests left than this, leaving the participant room for their own work. */
export const RATE_LIMIT_FLOOR = 50;
export const REQUEST_TIMEOUT_MS = 5000;
export const BATCH_SIZE = 5;
/** A team that hasn't pushed for this long during the event counts as stalled. */
export const STALL_MS = 2 * HOUR;

type Fetcher = (input: string, init: RequestInit) => Promise<Response>;

export type RepoFetch = { ok: true; facts: RepoFacts; remaining: number | null } | { ok: false; error: string; remaining: number | null };

/** Requests left on the token, or null when GitHub didn't say. */
function remainingOf(response: Response): number | null {
  const raw = response.headers.get("x-ratelimit-remaining");
  if (raw === null || raw.trim() === "") return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

function describe(response: Response): string {
  if (response.status === 401) return "token rejected";
  if (response.status === 404) return "not found or no access";
  if (response.status === 429 || (response.status === 403 && remainingOf(response) === 0)) return "rate limited";
  if (response.status === 403) return "access denied";
  return `HTTP ${response.status}`;
}

interface CommitItem {
  commit?: { committer?: { date?: string | null } | null; author?: { date?: string | null } | null };
}

function parseLanguages(body: unknown): RepoFacts["languages"] {
  if (!body || typeof body !== "object") throw new Error("languages");
  return Object.entries(body as Record<string, unknown>)
    .flatMap(([name, bytes]) => (typeof bytes === "number" && bytes > 0 ? [{ name, bytes }] : []))
    .sort((a, b) => b.bytes - a.bytes || a.name.localeCompare(b.name));
}

function parseCommits(body: unknown): string[] {
  if (!Array.isArray(body)) throw new Error("commits");
  return (body as CommitItem[])
    .flatMap((item) => {
      const date = item.commit?.committer?.date ?? item.commit?.author?.date;
      const time = date ? Date.parse(date) : Number.NaN;
      return Number.isNaN(time) ? [] : [new Date(time).toISOString()];
    })
    .sort((a, b) => b.localeCompare(a));
}

/**
 * Languages, last push and the commits since the event started for one repo: three REST calls in parallel, each with
 * its own timeout. Never throws; a failure comes back as `{ ok: false }` with the reason.
 */
export async function fetchRepoFacts(fullName: string, token: string, now: Date = new Date(), fetcher: Fetcher = fetch): Promise<RepoFetch> {
  const repo = `/repos/${fullName.split("/").map(encodeURIComponent).join("/")}`;
  const since = new Date(EVENT_START).toISOString();
  const get = (path: string) =>
    fetcher(`${API}${path}`, {
      headers: { Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", Authorization: `Bearer ${token}` },
      cache: "no-store",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

  let responses: Response[];
  try {
    responses = await Promise.all([get(`${repo}/languages`), get(repo), get(`${repo}/commits?since=${encodeURIComponent(since)}&per_page=100`)]);
  } catch (error) {
    const timedOut = error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError");
    return { ok: false, error: timedOut ? "timed out" : "network error", remaining: null };
  }
  const left = responses.map(remainingOf).filter((n): n is number => n !== null);
  const remaining = left.length ? Math.min(...left) : null;
  const [languages, info, commits] = responses;
  // 409: the repo is empty, so it has no commits yet.
  const failed = [languages, info].find((response) => !response.ok) ?? (commits.ok || commits.status === 409 ? undefined : commits);
  if (failed) return { ok: false, error: describe(failed), remaining };

  try {
    const meta = (await info.json()) as { pushed_at?: unknown };
    return {
      ok: true,
      remaining,
      facts: {
        languages: parseLanguages(await languages.json()),
        pushedAt: typeof meta.pushed_at === "string" ? meta.pushed_at : null,
        commits: commits.status === 409 ? [] : parseCommits(await commits.json()),
        fetchedAt: now.toISOString(),
      },
    };
  } catch {
    return { ok: false, error: "unexpected response", remaining };
  }
}

export interface RefreshTarget {
  id: string;
  repoFullName: string;
  /** The submitter's GitHub OAuth token; null when they have none stored. */
  token: string | null;
  facts: RepoFacts | null;
}

export interface RefreshSummary {
  refreshed: number;
  /** Fetched within `FACTS_TTL_MS`, so left alone. */
  fresh: number;
  noToken: number;
  failed: number;
  /** Not tried because the run stopped at the rate-limit floor. */
  notRun: number;
  rateLimited: boolean;
  errors: { repo: string; error: string }[];
}

/**
 * Fetches facts for every target that needs it, `BATCH_SIZE` at a time, and hands each success to `save`. One bad repo
 * (or a failed save) only counts as failed; the run stops early once a token nears its rate limit.
 */
export async function refreshRepos(
  targets: readonly RefreshTarget[],
  save: (id: string, facts: RepoFacts) => Promise<void>,
  options: { now?: Date; fetcher?: Fetcher } = {},
): Promise<RefreshSummary> {
  const now = options.now ?? new Date();
  const summary: RefreshSummary = { refreshed: 0, fresh: 0, noToken: 0, failed: 0, notRun: 0, rateLimited: false, errors: [] };
  const due: (RefreshTarget & { token: string })[] = [];
  for (const target of targets) {
    const fetchedAt = target.facts ? Date.parse(target.facts.fetchedAt) : Number.NaN;
    if (now.getTime() - fetchedAt < FACTS_TTL_MS) summary.fresh += 1;
    else if (!target.token) summary.noToken += 1;
    else due.push({ ...target, token: target.token });
  }

  for (let start = 0; start < due.length; start += BATCH_SIZE) {
    const batch = due.slice(start, start + BATCH_SIZE);
    const results = await Promise.all(
      batch.map(async (target) => {
        const result = await fetchRepoFacts(target.repoFullName, target.token, now, options.fetcher);
        if (!result.ok) return result;
        try {
          await save(target.id, result.facts);
          return result;
        } catch {
          return { ok: false as const, error: "could not save", remaining: result.remaining };
        }
      }),
    );
    results.forEach((result, index) => {
      if (result.ok) summary.refreshed += 1;
      else {
        summary.failed += 1;
        summary.errors.push({ repo: batch[index].repoFullName, error: result.error });
      }
    });
    if (results.some((result) => result.remaining !== null && result.remaining < RATE_LIMIT_FLOOR)) {
      summary.rateLimited = true;
      summary.notRun = due.length - start - batch.length;
      break;
    }
  }
  return summary;
}

/** One line for the admin: what was refreshed, skipped and why something failed. */
export function refreshMessage(summary: RefreshSummary): string {
  const parts = [`Refreshed ${summary.refreshed} ${summary.refreshed === 1 ? "repo" : "repos"}`];
  if (summary.fresh) parts.push(`${summary.fresh} fetched in the last 10 min`);
  if (summary.noToken) parts.push(`${summary.noToken} without a GitHub token`);
  if (summary.failed) {
    const first = summary.errors[0];
    parts.push(`${summary.failed} failed${first ? ` (${first.repo}: ${first.error})` : ""}`);
  }
  if (summary.rateLimited) parts.push(`stopped near GitHub's rate limit, ${summary.notRun} not tried`);
  return `${parts.join(" · ")}.`;
}

export interface TeamFacts {
  id: string;
  name: string | null;
  facts: RepoFacts | null;
}

export interface EventWindow {
  start: Date;
  end: Date;
}

export const EVENT_WINDOW: EventWindow = { start: new Date(EVENT_START), end: new Date(EVENT_END) };

export interface RepoActivity {
  phase: "before" | "during" | "after";
  /** Commits per event hour, from the start to now (or the end); empty before the start. */
  hours: { start: string; label: string; commits: number }[];
  /** During the event: teams with facts and no push in the last `STALL_MS`, longest quiet first. */
  stalled: { id: string; name: string | null; pushedAt: string | null }[];
  /** Teams without facts yet: neither active nor stalled as far as anyone knows. */
  unknown: number;
}

/** Commits per hour across the event and the teams that have gone quiet. */
export function repoActivity(teams: readonly TeamFacts[], now: Date, window: EventWindow = EVENT_WINDOW): RepoActivity {
  const start = window.start.getTime();
  const end = window.end.getTime();
  const phase = now.getTime() < start ? "before" : now.getTime() > end ? "after" : "during";
  const unknown = teams.filter((team) => !team.facts).length;
  if (phase === "before") return { phase, hours: [], stalled: [], unknown };

  const until = Math.min(now.getTime(), end);
  const counts = Array.from({ length: Math.floor((until - start) / HOUR) + 1 }, () => 0);
  for (const team of teams) {
    for (const commit of team.facts?.commits ?? []) {
      const time = Date.parse(commit);
      if (Number.isNaN(time) || time < start || time > until) continue;
      counts[Math.floor((time - start) / HOUR)] += 1;
    }
  }
  const hours = counts.map((commits, index) => {
    const at = new Date(start + index * HOUR);
    return { start: at.toISOString(), label: clockVienna(at), commits };
  });

  const stalled =
    phase === "during"
      ? teams
          .flatMap((team) => {
            if (!team.facts) return [];
            const pushed = team.facts.pushedAt ? Date.parse(team.facts.pushedAt) : Number.NaN;
            return Number.isNaN(pushed) || now.getTime() - pushed >= STALL_MS ? [{ id: team.id, name: team.name, pushedAt: team.facts.pushedAt, pushed }] : [];
          })
          .sort((a, b) => (Number.isNaN(a.pushed) ? -1 : Number.isNaN(b.pushed) ? 1 : a.pushed - b.pushed))
          .map(({ id, name, pushedAt }) => ({ id, name, pushedAt }))
      : [];
  return { phase, hours, stalled, unknown };
}

export const OTHER = "Other";

export interface LanguageShare {
  /** Teams whose repo has any code in the language; "Other" counts teams with a language outside the top. */
  byTeams: { language: string; teams: number }[];
  /** Share of all bytes in percent, one decimal; "Other" sums the rest. */
  byBytes: { language: string; bytes: number; share: number }[];
}

function topWithOther<T extends { language: string }>(rows: T[], top: number, other: (rest: T[]) => T | null): T[] {
  if (rows.length <= top) return rows;
  const rest = other(rows.slice(top));
  return rest ? [...rows.slice(0, top), rest] : rows.slice(0, top);
}

/** The top `top` languages by how many teams use them and by bytes of code, the rest folded into "Other". */
export function languageShare(facts: readonly RepoFacts[], top = 8): LanguageShare {
  const teams = new Map<string, number>();
  const bytes = new Map<string, number>();
  for (const repo of facts) {
    for (const { name, bytes: size } of repo.languages) {
      if (size <= 0) continue;
      teams.set(name, (teams.get(name) ?? 0) + 1);
      bytes.set(name, (bytes.get(name) ?? 0) + size);
    }
  }
  const byTeamsAll = [...teams.entries()].map(([language, n]) => ({ language, teams: n })).sort((a, b) => b.teams - a.teams || a.language.localeCompare(b.language));
  const topNames = new Set(byTeamsAll.slice(0, top).map((row) => row.language));
  const byTeams = topWithOther(byTeamsAll, top, () => {
    const n = facts.filter((repo) => repo.languages.some((l) => l.bytes > 0 && !topNames.has(l.name))).length;
    return n > 0 ? { language: OTHER, teams: n } : null;
  });

  const total = [...bytes.values()].reduce((sum, n) => sum + n, 0);
  const share = (n: number) => (total > 0 ? Math.round((n / total) * 1000) / 10 : 0);
  const byBytesAll = [...bytes.entries()].map(([language, n]) => ({ language, bytes: n, share: share(n) })).sort((a, b) => b.bytes - a.bytes || a.language.localeCompare(b.language));
  const byBytes = topWithOther(byBytesAll, top, (rest) => {
    const n = rest.reduce((sum, row) => sum + row.bytes, 0);
    return { language: OTHER, bytes: n, share: share(n) };
  });
  return { byTeams, byBytes };
}

/** Everything `RepoInsights` shows, as plain values: labels are already in event time. */
export interface RepoInsightsData {
  languagesByTeams: { language: string; teams: number }[];
  languagesByShare: { language: string; share: number }[];
  activity: { label: string; commits: number }[];
  phase: RepoActivity["phase"];
  stalled: { id: string; name: string; lastPush: string }[];
  /** Handed-in teams with facts, of all handed-in teams. */
  covered: number;
  total: number;
  /** When the newest facts were fetched, e.g. "3 min ago"; null before the first refresh. */
  fetchedAt: string | null;
}

/** Builds `RepoInsights`' props from the handed-in teams' stored facts. */
export function repoInsightsData(teams: readonly TeamFacts[], now: Date, window: EventWindow = EVENT_WINDOW): RepoInsightsData {
  const facts = teams.flatMap((team) => (team.facts ? [team.facts] : []));
  const languages = languageShare(facts);
  const activity = repoActivity(teams, now, window);
  const newest = facts.reduce<number | null>((max, f) => {
    const time = Date.parse(f.fetchedAt);
    return Number.isNaN(time) ? max : Math.max(max ?? time, time);
  }, null);
  return {
    languagesByTeams: languages.byTeams,
    languagesByShare: languages.byBytes.map(({ language, share }) => ({ language, share })),
    activity: activity.hours.map(({ label, commits }) => ({ label, commits })),
    phase: activity.phase,
    stalled: activity.stalled.map((team) => ({
      id: team.id,
      name: team.name ?? "Untitled",
      lastPush: team.pushedAt ? relativeVienna(new Date(team.pushedAt), now) : "never",
    })),
    covered: facts.length,
    total: teams.length,
    fetchedAt: newest === null ? null : relativeVienna(new Date(newest), now),
  };
}

/** The handed-in teams with their stored facts. */
export async function loadTeamFacts(): Promise<TeamFacts[]> {
  return db.select({ id: submission.id, name: SUBMISSION_NAME, facts: submission.github }).from(submission).where(eq(submission.status, "submitted"));
}

/** For Insights: `<RepoInsights {...await loadRepoInsights(now)} canRefresh={…} />`. */
export async function loadRepoInsights(now: Date = new Date()): Promise<RepoInsightsData> {
  return repoInsightsData(await loadTeamFacts(), now);
}

/** Every handed-in team's repo with the submitter's stored GitHub token. */
export async function loadRefreshTargets(): Promise<RefreshTarget[]> {
  return db
    .select({ id: submission.id, repoFullName: submission.repoFullName, token: account.accessToken, facts: submission.github })
    .from(submission)
    .leftJoin(account, and(eq(account.userId, submission.submitterId), eq(account.providerId, "github")))
    .where(eq(submission.status, "submitted"));
}

/** Raw SQL so `updatedAt` stays put: fetching facts isn't the team editing its submission. */
export async function saveRepoFacts(id: string, facts: RepoFacts): Promise<void> {
  await db.execute(sql`update ${submission} set github = ${JSON.stringify(facts)}::jsonb where ${submission.id} = ${id}`);
}
