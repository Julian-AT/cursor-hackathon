import { and, count, eq, gt, isNull, or, sql } from "drizzle-orm";
import { after } from "next/server";
import { db } from "@/db";
import { type Analysis, analysisRun, submission } from "@/db/schema";
import { submissionDeadline } from "@/lib/event-state";
import { getHeadSha, getRepo, type Repo } from "@/lib/github";
import { packRepo } from "@/lib/repo-pack";
import { getGithubToken, getSession } from "@/lib/session";
import { ANALYSIS_RUNS_PER_HOUR, ANALYSIS_STALE_MS, type AnalysisView, toAnalysisView } from "@/lib/submission/analysis";
import { isSubmissionOpen } from "@/lib/submission/deadline";
import { aiDisabled, FALLBACK_QUESTIONS, generateQuestions } from "@/lib/submission/generate";
import type { Question } from "@/lib/submission/question";

// Packing (~15 s) plus generation runs in after(), which shares this route's duration budget.
export const maxDuration = 300;

interface RunOutcome {
  status: "ready" | "failed";
  questions: Question[];
  summary?: string;
  model?: string;
  tokens?: number;
  error?: string;
}

/** Writes the outcome only if this run is still the submission's current one (the user may have switched repo). */
async function finishRun(submissionId: string, base: Analysis, outcome: RunOutcome) {
  const analysis: Analysis = {
    ...base,
    status: outcome.status,
    summary: outcome.summary,
    model: outcome.model,
    tokens: outcome.tokens,
    questions: outcome.questions,
    error: outcome.error,
  };
  await db
    .update(submission)
    .set({
      analysis,
      payload: sql`jsonb_set(${submission.payload}, '{ai,questions}', ${JSON.stringify(outcome.questions)}::jsonb)`,
    })
    .where(and(eq(submission.id, submissionId), sql`${submission.analysis}->>'runId' = ${base.runId}`));
  await db
    .update(analysisRun)
    .set({ status: outcome.status, tokens: outcome.tokens ?? null, finishedAt: new Date() })
    .where(eq(analysisRun.id, base.runId));
}

async function runAnalysis(submissionId: string, base: Analysis, repo: Repo, token: string) {
  let outcome: RunOutcome;
  try {
    const packed = await packRepo(repo.fullName, base.commitSha || undefined, token);
    const generated = await generateQuestions(packed.text, repo.fullName);
    outcome = {
      status: "ready",
      questions: generated.questions,
      summary: generated.summary,
      model: generated.model,
      tokens: generated.inputTokens + generated.outputTokens,
    };
  } catch (error) {
    console.error(`[analysis] ${repo.fullName} failed, using fallback questions`, error);
    outcome = { status: "failed", questions: FALLBACK_QUESTIONS, error: error instanceof Error ? error.message : String(error) };
  }
  await finishRun(submissionId, base, outcome);
}

/**
 * Starts the repo analysis for the signed-in user's submission, or reports the current one. Idempotent: a ready or
 * failed analysis is kept for the repo (answers stay attached to their questions), a fresh running one is reused,
 * and a stale run (function timed out) is restarted. The work runs after the response, the client polls getAnalysis.
 */
export async function POST(): Promise<Response> {
  const session = await getSession();
  if (!session) return Response.json({ error: "Signed out" }, { status: 401 });
  const [[mine], deadline] = await Promise.all([db.select().from(submission).where(eq(submission.submitterId, session.user.id)), submissionDeadline()]);
  if (!mine) return Response.json({ error: "Pick a repo first" }, { status: 409 });

  const current = toAnalysisView(mine.analysis, mine.payload.ai.questions);
  if (current.status !== "idle" || !isSubmissionOpen(mine.reopenedUntil, new Date(), deadline)) return Response.json(current);

  // With AI off no repo is read, so a missing GitHub token doesn't matter.
  const token = aiDisabled() ? "" : await getGithubToken();
  if (token === null) return Response.json({ error: "Signed out" }, { status: 401 });

  const runId = crypto.randomUUID();
  const base: Analysis = { status: "running", runId, commitSha: "", startedAt: new Date().toISOString() };

  const [{ recent }] = await db
    .select({ recent: count() })
    .from(analysisRun)
    .where(and(eq(analysisRun.userId, session.user.id), gt(analysisRun.startedAt, new Date(Date.now() - 60 * 60 * 1000))));

  const staleBefore = new Date(Date.now() - ANALYSIS_STALE_MS).toISOString();
  const claimed = await db
    .update(submission)
    .set({ analysis: base })
    .where(
      and(
        eq(submission.id, mine.id),
        // The repo may have been switched since `mine` was read; a run must never land on another repo.
        eq(submission.repoId, mine.repoId),
        or(isNull(submission.analysis), sql`(${submission.analysis}->>'startedAt')::timestamptz < ${staleBefore}::timestamptz AND ${submission.analysis}->>'status' = 'running'`),
      ),
    )
    .returning({ id: submission.id });
  if (!claimed.length) return Response.json(await currentView(mine.id));

  if (aiDisabled() || recent >= ANALYSIS_RUNS_PER_HOUR) {
    await finishRun(mine.id, base, { status: "failed", questions: FALLBACK_QUESTIONS, error: aiDisabled() ? "disabled" : "rate-limited" });
    return Response.json(await currentView(mine.id));
  }

  await db.insert(analysisRun).values({
    id: runId,
    userId: session.user.id,
    submissionId: mine.id,
    repoFullName: mine.repoFullName,
    commitSha: "",
    status: "running",
  });

  let repo: Repo | null;
  let commitSha: string | null;
  try {
    repo = await getRepo(mine.repoFullName, token);
    commitSha = repo && !repo.isPrivate ? await getHeadSha(repo.fullName, repo.defaultBranch, token) : null;
  } catch (error) {
    // The run is already claimed; without this it would sit in "running" until it goes stale.
    console.error(`[analysis] ${mine.repoFullName}: GitHub lookup failed`, error);
    await finishRun(mine.id, base, { status: "failed", questions: FALLBACK_QUESTIONS, error: "GitHub lookup failed" });
    return Response.json(await currentView(mine.id));
  }
  const started: Analysis = { ...base, commitSha: commitSha ?? "" };
  const owned = await db
    .update(submission)
    .set({ analysis: started })
    .where(and(eq(submission.id, mine.id), sql`${submission.analysis}->>'runId' = ${runId}`))
    .returning({ id: submission.id });
  await db.update(analysisRun).set({ commitSha: started.commitSha }).where(eq(analysisRun.id, runId));
  // The team skipped to the general questions (or switched repo) during the GitHub lookups: don't spend a run.
  if (!owned.length) {
    await db.update(analysisRun).set({ status: "failed", finishedAt: new Date() }).where(eq(analysisRun.id, runId));
    return Response.json(await currentView(mine.id));
  }

  if (!repo || repo.isPrivate || !commitSha) {
    await finishRun(mine.id, started, {
      status: "failed",
      questions: FALLBACK_QUESTIONS,
      error: !repo || repo.isPrivate ? "repo not public" : "empty repo",
    });
    return Response.json(await currentView(mine.id));
  }

  after(() => runAnalysis(mine.id, started, repo, token));
  return Response.json({ status: "running", startedAt: started.startedAt } satisfies AnalysisView);
}

async function currentView(submissionId: string): Promise<AnalysisView> {
  const [row] = await db
    .select({ analysis: submission.analysis, payload: submission.payload })
    .from(submission)
    .where(eq(submission.id, submissionId));
  return row ? toAnalysisView(row.analysis, row.payload.ai.questions) : { status: "idle" };
}
