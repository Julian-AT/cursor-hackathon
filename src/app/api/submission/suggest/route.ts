import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { submission } from "@/db/schema";
import { submissionDeadline } from "@/lib/event-state";
import { getContributorLogins, getFilePaths, getReadme, getRepo, parseRepoInput } from "@/lib/github";
import { getGithubToken, getSession } from "@/lib/session";
import { isSubmissionOpen } from "@/lib/submission/deadline";
import { aiDisabled } from "@/lib/submission/generate";
import { MAX_FILE_PATHS, README_CHARS, streamSuggestions, toSuggestions } from "@/lib/submission/suggest";
import { SUGGEST_CLAIM_MS, type StoredSuggestions, type Suggestions, suggestionState } from "@/lib/submission/suggestions";

export const maxDuration = 60;

const NDJSON = { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" };

function once(values: Suggestions): Response {
  return new Response(`${JSON.stringify(values)}\n`, { headers: NDJSON });
}

const POLL_MS = 500;
const ROW_POLL_MS = 150;
/** How long to wait for the repo pick to be saved; the save itself takes about a second. */
const ROW_WAIT_MS = 10_000;

const sameRepo = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

type SubmissionRow = typeof submission.$inferSelect;

/** The user's submission once it points at `repoName`, or null if the pick isn't saved in time (it failed, or changed). */
async function waitForPick(userId: string, repoName: string, first: SubmissionRow | undefined): Promise<SubmissionRow | null> {
  if (first && sameRepo(first.repoFullName, repoName)) return first;
  const until = Date.now() + ROW_WAIT_MS;
  while (Date.now() < until) {
    await new Promise((resolve) => setTimeout(resolve, ROW_POLL_MS));
    const [row] = await db.select().from(submission).where(eq(submission.submitterId, userId));
    if (row && sameRepo(row.repoFullName, repoName)) return row;
  }
  return null;
}

/** Another request is generating this repo's suggestions: wait for its result instead of answering with nothing. */
async function waitForOtherRun(submissionId: string, repoName: string): Promise<Response> {
  const until = Date.now() + SUGGEST_CLAIM_MS;
  while (Date.now() < until) {
    await new Promise((resolve) => setTimeout(resolve, POLL_MS));
    const [row] = await db.select({ payload: submission.payload }).from(submission).where(eq(submission.id, submissionId));
    const stored = row?.payload.suggestions;
    const state = suggestionState(stored, repoName, Date.now());
    if (state === "done" && stored) return once(stored.values);
    if (state === "free") return once({});
  }
  return once({});
}

/** Settled value, or the fallback (logged) when one of the optional GitHub lookups fails. */
function valueOr<T>(result: PromiseSettledResult<T>, fallback: T, what: string): T {
  if (result.status === "fulfilled") return result.value;
  console.warn(`[suggest] ${what} failed`, result.reason);
  return fallback;
}

/** What the model reads and what the cleanup needs, or null when the repo can't be read (signed out, gone, private). */
async function lookUp(repoName: string, token: string | null) {
  if (!token) return null;
  // All four lookups at once: the file list reads HEAD, so it doesn't wait for the repo's default branch.
  const [repoResult, readme, contributors, paths] = await Promise.allSettled([
    getRepo(repoName, token),
    getReadme(repoName, token, README_CHARS),
    getContributorLogins(repoName, token),
    getFilePaths(repoName, "HEAD", token, MAX_FILE_PATHS),
  ]);
  const repo = valueOr(repoResult, null, "repo");
  if (!repo || repo.isPrivate) return null;
  return {
    contributors: valueOr(contributors, [], "contributors"),
    snapshot: { repo, readme: valueOr(readme, null, "README"), paths: valueOr(paths, [], "file list") },
  };
}

/**
 * Streams suggested answers for the fixed questions as newline-delimited JSON, one cumulative object per line. Body:
 * `{ repo }`, the repo the user just picked. The client sends it at the moment of the pick, alongside the action that
 * saves it, so the GitHub lookups overlap that save; the model only runs once the saved submission points at the repo.
 * Runs once per pick: the first request claims `payload.suggestions`; later ones wait for that run or get its stored
 * values. The model keeps going if the client leaves, so a reload still finds the finished suggestions.
 */
export async function POST(request: Request): Promise<Response> {
  let input: unknown;
  try {
    input = await request.json();
  } catch (error) {
    if (error instanceof SyntaxError) return Response.json({ error: "Expected JSON" }, { status: 400 });
    throw error;
  }
  const requested = typeof input === "object" && input !== null && "repo" in input && typeof input.repo === "string" ? input.repo : "";
  const target = requested.length <= 300 ? parseRepoInput(requested) : null;
  if (!target) return Response.json({ error: "Expected { repo: \"owner/name\" }" }, { status: 400 });

  const session = await getSession();
  if (!session) return Response.json({ error: "Signed out" }, { status: 401 });
  // Every step that can run at once does: this route's latency is what the user waits for.
  const [[first], token, deadline] = await Promise.all([
    db.select().from(submission).where(eq(submission.submitterId, session.user.id)),
    getGithubToken(),
    submissionDeadline(),
  ]);
  if (first && sameRepo(first.repoFullName, target)) {
    const stored = first.payload.suggestions;
    const state = suggestionState(stored, first.repoFullName, Date.now());
    if (state === "done" && stored) return once(stored.values);
    if (state === "running") return waitForOtherRun(first.id, first.repoFullName);
  }
  if (aiDisabled() || !isSubmissionOpen(first?.reopenedUntil ?? null, new Date(), deadline)) return once({});

  const lookup = lookUp(target, token);
  const mine = await waitForPick(session.user.id, target, first);
  if (!mine) {
    lookup.catch((error: unknown) => console.warn("[suggest] lookup for an unsaved pick failed", error));
    return once({});
  }
  const repoName = mine.repoFullName;
  const state = suggestionState(mine.payload.suggestions, repoName, Date.now());
  if (state !== "free") {
    lookup.catch((error: unknown) => console.warn("[suggest] lookup for a taken claim failed", error));
    return waitForOtherRun(mine.id, repoName);
  }

  const now = Date.now();
  const claim: StoredSuggestions = { repo: repoName, values: {}, startedAt: now };
  const claimed = await db
    .update(submission)
    .set({ payload: sql`jsonb_set(${submission.payload}, '{suggestions}', ${JSON.stringify(claim)}::jsonb)` })
    .where(
      and(
        eq(submission.id, mine.id),
        eq(submission.repoFullName, repoName),
        // Free when it's another repo's, or an empty claim from a run that died.
        sql`(${submission.payload}->'suggestions'->>'repo' is distinct from ${repoName}
          or (${submission.payload}->'suggestions'->'values' = '{}'::jsonb
            and coalesce((${submission.payload}->'suggestions'->>'startedAt')::bigint, 0) < ${now - SUGGEST_CLAIM_MS}))`,
      ),
    )
    .returning({ id: submission.id });
  if (!claimed.length) {
    lookup.catch((error: unknown) => console.warn("[suggest] lookup for a lost claim failed", error));
    return waitForOtherRun(mine.id, repoName);
  }

  const ours = sql`${submission.payload}->'suggestions'->>'startedAt' = ${String(now)}`;
  const release = () =>
    db
      .update(submission)
      .set({ payload: sql`${submission.payload} #- '{suggestions}'` })
      .where(and(eq(submission.id, mine.id), ours));

  let prepared: Awaited<ReturnType<typeof lookUp>>;
  try {
    prepared = await lookup;
  } catch (error) {
    await release();
    throw error;
  }
  if (!prepared) {
    await release();
    return once({});
  }
  const { contributors, snapshot } = prepared;
  const clean = { contributors, submitterLogin: mine.submitterLogin, homepage: snapshot.repo.homepage };

  const encoder = new TextEncoder();
  let listening = true;
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (values: Suggestions) => {
        if (listening) controller.enqueue(encoder.encode(`${JSON.stringify(values)}\n`));
      };
      try {
        send(toSuggestions({}, { ...clean, complete: false }));
        const result = streamSuggestions(snapshot);
        let last: unknown = {};
        for await (const partial of result.partialOutputStream) {
          last = partial;
          send(toSuggestions(partial, { ...clean, complete: false }));
        }
        const values = toSuggestions(last, { ...clean, complete: true });
        const done: StoredSuggestions = { repo: repoName, values, startedAt: now };
        await db
          .update(submission)
          .set({ payload: sql`jsonb_set(${submission.payload}, '{suggestions}', ${JSON.stringify(done)}::jsonb)` })
          .where(and(eq(submission.id, mine.id), ours));
        send(values);
      } catch (error) {
        console.error(`[suggest] ${repoName} failed`, error);
        await release();
      } finally {
        if (listening) controller.close();
      }
    },
    cancel() {
      listening = false;
    },
  });
  return new Response(body, { headers: NDJSON });
}
