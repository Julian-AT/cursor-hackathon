import { describe, expect, it, vi } from "vitest";
import type { RepoFacts } from "@/db/schema";
import {
  BATCH_SIZE,
  fetchRepoFacts,
  languageShare,
  OTHER,
  type RefreshTarget,
  refreshMessage,
  refreshRepos,
  repoActivity,
  repoInsightsData,
} from "@/lib/github-facts";

const at = (clock: string) => new Date(`2026-12-18T${clock}:00+01:00`);
const WINDOW = { start: at("10:00"), end: at("21:30") };

function facts(overrides: Partial<RepoFacts> = {}): RepoFacts {
  return { languages: [], pushedAt: null, commits: [], fetchedAt: at("09:00").toISOString(), ...overrides };
}

function json(body: unknown, status = 200, remaining: string | null = "4000"): Response {
  const headers = new Headers({ "Content-Type": "application/json" });
  if (remaining !== null) headers.set("X-RateLimit-Remaining", remaining);
  return new Response(JSON.stringify(body), { status, headers });
}

/** A fake GitHub: answers by URL suffix, one handler per endpoint. */
type Fetcher = (input: string, init: RequestInit) => Promise<Response>;

function github(handlers: { languages?: () => Response; repo?: () => Response; commits?: () => Response }) {
  return vi.fn<Fetcher>(async (url) => {
    const path = new URL(url).pathname;
    if (path.endsWith("/languages")) return handlers.languages?.() ?? json({ TypeScript: 300, CSS: 20 });
    if (path.endsWith("/commits")) return handlers.commits?.() ?? json([{ commit: { committer: { date: "2026-12-18T09:30:00Z" } } }, { commit: { author: { date: "2026-12-18T10:30:00Z" } } }]);
    return handlers.repo?.() ?? json({ pushed_at: "2026-12-18T10:31:00Z", default_branch: "main" });
  });
}

describe("fetchRepoFacts", () => {
  it("reads languages, last push and commits since the event start with the token", async () => {
    const fetcher = github({});
    const result = await fetchRepoFacts("ann/agent", "tok", at("12:00"), fetcher);
    expect(result).toEqual({
      ok: true,
      remaining: 4000,
      facts: {
        languages: [
          { name: "TypeScript", bytes: 300 },
          { name: "CSS", bytes: 20 },
        ],
        pushedAt: "2026-12-18T10:31:00Z",
        commits: ["2026-12-18T10:30:00.000Z", "2026-12-18T09:30:00.000Z"],
        fetchedAt: at("12:00").toISOString(),
      },
    });
    const urls = fetcher.mock.calls.map(([url]) => url);
    expect(urls).toContain("https://api.github.com/repos/ann/agent/commits?since=2026-12-18T09%3A00%3A00.000Z&per_page=100");
    const init = fetcher.mock.calls[0][1];
    expect(new Headers(init.headers).get("Authorization")).toBe("Bearer tok");
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it("treats an empty repo (409 on commits) as no commits", async () => {
    const result = await fetchRepoFacts("ann/empty", "tok", at("12:00"), github({ commits: () => json({ message: "Git Repository is empty." }, 409) }));
    expect(result.ok && result.facts.commits).toEqual([]);
  });

  it("reports a missing repo, a rejected token and a rate limit without throwing", async () => {
    await expect(fetchRepoFacts("x/y", "tok", at("12:00"), github({ repo: () => json({}, 404) }))).resolves.toMatchObject({ ok: false, error: "not found or no access" });
    await expect(fetchRepoFacts("x/y", "tok", at("12:00"), github({ languages: () => json({}, 401) }))).resolves.toMatchObject({ ok: false, error: "token rejected" });
    await expect(fetchRepoFacts("x/y", "tok", at("12:00"), github({ commits: () => json({}, 403, "0") }))).resolves.toEqual({ ok: false, error: "rate limited", remaining: 0 });
  });

  it("reports timeouts, network errors and odd bodies", async () => {
    const timeout = vi.fn(async () => {
      throw new DOMException("The operation timed out.", "TimeoutError");
    });
    await expect(fetchRepoFacts("x/y", "tok", at("12:00"), timeout)).resolves.toEqual({ ok: false, error: "timed out", remaining: null });
    const offline = vi.fn(async () => {
      throw new TypeError("fetch failed");
    });
    await expect(fetchRepoFacts("x/y", "tok", at("12:00"), offline)).resolves.toMatchObject({ ok: false, error: "network error" });
    await expect(fetchRepoFacts("x/y", "tok", at("12:00"), github({ commits: () => json({ not: "a list" }) }))).resolves.toMatchObject({ ok: false, error: "unexpected response" });
  });

  it("treats a missing rate-limit header as unknown, not zero", async () => {
    const result = await fetchRepoFacts("x/y", "tok", at("12:00"), github({ languages: () => json({}, 200, null), repo: () => json({}, 200, null), commits: () => json([], 200, null) }));
    expect(result).toMatchObject({ ok: true, remaining: null });
  });
});

describe("refreshRepos", () => {
  const target = (id: string, overrides: Partial<RefreshTarget> = {}): RefreshTarget => ({ id, repoFullName: `team/${id}`, token: "tok", facts: null, ...overrides });

  it("skips fresh repos and missing tokens, saves successes, and counts failures without stopping", async () => {
    const save = vi.fn<(id: string, facts: RepoFacts) => Promise<void>>(async () => undefined);
    const fetcher = vi.fn<Fetcher>(async (url, init) => (url.includes("/team/bad") ? json({}, 404) : github({})(url, init)));
    const summary = await refreshRepos(
      [target("a"), target("bad"), target("fresh", { facts: facts({ fetchedAt: at("11:55").toISOString() }) }), target("stale", { facts: facts() }), target("anon", { token: null })],
      save,
      { now: at("12:00"), fetcher },
    );
    expect(summary).toEqual({ refreshed: 2, fresh: 1, noToken: 1, failed: 1, notRun: 0, rateLimited: false, errors: [{ repo: "team/bad", error: "not found or no access" }] });
    expect(save.mock.calls.map(([id]) => id)).toEqual(["a", "stale"]);
    expect(fetcher).toHaveBeenCalledTimes(9);
  });

  it("counts a failed save as a failed repo", async () => {
    const save = vi.fn(async () => {
      throw new Error("db down");
    });
    const summary = await refreshRepos([target("a")], save, { now: at("12:00"), fetcher: github({}) });
    expect(summary).toMatchObject({ refreshed: 0, failed: 1, errors: [{ repo: "team/a", error: "could not save" }] });
  });

  it("runs in batches and stops after the batch that reports fewer than 50 requests left", async () => {
    let calls = 0;
    const fetcher = vi.fn<Fetcher>(async (url, init) => {
      calls += 1;
      return calls === 1 ? json({ TypeScript: 1 }, 200, "49") : github({})(url, init);
    });
    const save = vi.fn(async () => undefined);
    const targets = Array.from({ length: BATCH_SIZE * 2 + 1 }, (_, index) => target(`r${index}`));
    const summary = await refreshRepos(targets, save, { now: at("12:00"), fetcher });
    expect(summary).toMatchObject({ refreshed: BATCH_SIZE, rateLimited: true, notRun: BATCH_SIZE + 1 });
    expect(fetcher).toHaveBeenCalledTimes(BATCH_SIZE * 3);
  });

  it("says what happened in one line", () => {
    expect(refreshMessage({ refreshed: 1, fresh: 2, noToken: 1, failed: 1, notRun: 3, rateLimited: true, errors: [{ repo: "a/b", error: "timed out" }] })).toBe(
      "Refreshed 1 repo · 2 fetched in the last 10 min · 1 without a GitHub token · 1 failed (a/b: timed out) · stopped near GitHub's rate limit, 3 not tried.",
    );
  });
});

describe("repoActivity", () => {
  const teams = [
    { id: "busy", name: "Busy", facts: facts({ pushedAt: at("11:50").toISOString(), commits: [at("11:50"), at("10:05"), at("10:59"), at("09:00")].map((d) => d.toISOString()) }) },
    { id: "quiet", name: "Quiet", facts: facts({ pushedAt: at("09:30").toISOString(), commits: [] }) },
    { id: "never", name: null, facts: facts({ pushedAt: null }) },
    { id: "unknown", name: "Unknown", facts: null },
  ];

  it("has no hours or stalled teams before the event", () => {
    expect(repoActivity(teams, at("09:59"), WINDOW)).toEqual({ phase: "before", hours: [], stalled: [], unknown: 1 });
  });

  it("counts commits per event hour up to now and ignores commits before the start", () => {
    const { hours } = repoActivity(teams, at("12:10"), WINDOW);
    expect(hours.map((h) => [h.label, h.commits])).toEqual([
      ["10:00", 2],
      ["11:00", 1],
      ["12:00", 0],
    ]);
  });

  it("lists teams without a push in the last two hours, never-pushed first, and leaves teams without facts out", () => {
    const { stalled } = repoActivity(teams, at("12:10"), WINDOW);
    expect(stalled.map((t) => t.id)).toEqual(["never", "quiet"]);
    expect(repoActivity(teams, at("13:50"), WINDOW).stalled.map((t) => t.id)).toEqual(["never", "quiet", "busy"]);
  });

  it("stops the hours at the end and lists no stalled teams afterwards", () => {
    const after = repoActivity(teams, at("23:00"), WINDOW);
    expect(after.phase).toBe("after");
    expect(after.hours).toHaveLength(12);
    expect(after.stalled).toEqual([]);
  });
});

describe("languageShare", () => {
  const repo = (...languages: [string, number][]) => facts({ languages: languages.map(([name, bytes]) => ({ name, bytes })) });

  it("ranks by teams and by bytes separately", () => {
    const share = languageShare([repo(["TypeScript", 100], ["CSS", 10]), repo(["Python", 900]), repo(["TypeScript", 50])]);
    expect(share.byTeams).toEqual([
      { language: "TypeScript", teams: 2 },
      { language: "CSS", teams: 1 },
      { language: "Python", teams: 1 },
    ]);
    expect(share.byBytes.map((row) => [row.language, row.share])).toEqual([
      ["Python", 84.9],
      ["TypeScript", 14.2],
      ["CSS", 0.9],
    ]);
  });

  it("folds everything past the top into Other: teams using any of them, and their bytes", () => {
    const names = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J"];
    const repos = [repo(...names.map((name, i): [string, number] => [name, 100 - i])), repo(["A", 1]), repo(["J", 5])];
    const share = languageShare(repos);
    expect(share.byTeams).toHaveLength(9);
    expect(share.byTeams.at(-1)).toEqual({ language: OTHER, teams: 1 });
    expect(share.byBytes.map((row) => row.language)).toEqual(["A", "B", "C", "D", "E", "J", "F", "G", OTHER]);
    expect(share.byBytes.at(-1)).toMatchObject({ bytes: 93 + 92 });
  });

  it("is empty without facts", () => {
    expect(languageShare([])).toEqual({ byTeams: [], byBytes: [] });
  });
});

describe("repoInsightsData", () => {
  it("passes plain labels and counts coverage", () => {
    const data = repoInsightsData(
      [
        { id: "a", name: null, facts: facts({ fetchedAt: at("12:07").toISOString(), pushedAt: null, languages: [{ name: "Go", bytes: 10 }] }) },
        { id: "b", name: "B", facts: null },
      ],
      at("12:10"),
      WINDOW,
    );
    expect(data).toMatchObject({ covered: 1, total: 2, fetchedAt: "3 min ago", phase: "during", stalled: [{ id: "a", name: "Untitled", lastPush: "never" }] });
    expect(data.languagesByTeams).toEqual([{ language: "Go", teams: 1 }]);
    expect(data.activity.map((h) => h.label)).toEqual(["10:00", "11:00", "12:00"]);
  });
});
