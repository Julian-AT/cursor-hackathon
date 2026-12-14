"use server";

import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { type Analysis, analysisRun, evaluation, eventState, submission } from "@/db/schema";
import { submissionDeadline } from "@/lib/event-state";
import { getRepo, getTopLanguages, getViewer, listRepoPicker, parseRepoInput, type RepoPicker } from "@/lib/github";
import { getGithubToken, getSession } from "@/lib/session";
import { type AnalysisView, toAnalysisView } from "@/lib/submission/analysis";
import { isSubmissionOpen } from "@/lib/submission/deadline";
import { answerKey, formFields, payloadAnswers, type Section, validateAnswer } from "@/lib/submission/fields";
import { FALLBACK_QUESTIONS } from "@/lib/submission/generate";
import { jsonbPath } from "@/lib/submission/jsonb";

export type ChooseRepoResult =
  | { ok: true }
  | { ok: false; reason: "closed" | "signed-out" | "invalid" | "not-found" | "private" | "judged" }
  | { ok: false; reason: "taken"; by: string };

function isUniqueViolation(error: unknown): boolean {
  for (let e: unknown = error; e instanceof Error; e = e.cause) {
    if ("code" in e && e.code === "23505") return true;
  }
  return false;
}

/** Picks (or switches) the repo of the signed-in user's submission. Switching clears the repo analysis and AI answers. */
export async function chooseRepo(input: string): Promise<ChooseRepoResult> {
  const fullName = typeof input === "string" && input.length <= 300 ? parseRepoInput(input) : null;
  if (!fullName) return { ok: false, reason: "invalid" };
  // Independent lookups run at once: the suggestions only start once this returns, so its latency is felt.
  const [session, tokenResult] = await Promise.all([getSession(), Promise.allSettled([getGithubToken()]).then(([result]) => result)]);
  // Without a session the token lookup rejects; that is the signed-out case, not an error.
  if (!session) return { ok: false, reason: "signed-out" };
  if (tokenResult.status === "rejected") throw tokenResult.reason;
  const token = tokenResult.value;
  if (!token) return { ok: false, reason: "signed-out" };

  const [repo, { login }, [mine], deadline] = await Promise.all([
    getRepo(fullName, token),
    getViewer(token),
    db.select().from(submission).where(eq(submission.submitterId, session.user.id)),
    submissionDeadline(),
  ]);
  if (!isSubmissionOpen(mine?.reopenedUntil ?? null, new Date(), deadline)) return { ok: false, reason: "closed" };
  // Scores belong to the project the judges saw; a new repo under the same submission would inherit them.
  if (mine && mine.repoId !== repo?.id && (await db.select({ id: evaluation.id }).from(evaluation).where(eq(evaluation.submissionId, mine.id)).limit(1)).length) {
    return { ok: false, reason: "judged" };
  }
  if (!repo) return { ok: false, reason: "not-found" };
  if (repo.isPrivate) return { ok: false, reason: "private" };

  const [owner] =
    mine?.repoId === repo.id
      ? [mine]
      : await db
          .select({ submitterId: submission.submitterId, submitterLogin: submission.submitterLogin })
          .from(submission)
          .where(eq(submission.repoId, repo.id));
  if (owner && owner.submitterId !== session.user.id) return { ok: false, reason: "taken", by: owner.submitterLogin };
  try {
    if (!mine) {
      await db.insert(submission).values({ repoId: repo.id, repoFullName: repo.fullName, submitterId: session.user.id, submitterLogin: login });
    } else if (mine.repoId !== repo.id) {
      await db
        .update(submission)
        .set({
          repoId: repo.id,
          repoFullName: repo.fullName,
          submitterLogin: login,
          status: "draft",
          analysis: null,
          // Built from the row's current payload, so a fixed answer saved meanwhile in another tab survives.
          payload: sql`(${submission.payload} - 'suggestions') || '{"ai":{"questions":[],"answers":{}}}'::jsonb`,
        })
        .where(eq(submission.id, mine.id));
    }
  } catch (error) {
    if (!isUniqueViolation(error)) throw error;
    const [winner] = await db.select({ submitterLogin: submission.submitterLogin }).from(submission).where(eq(submission.repoId, repo.id));
    return { ok: false, reason: "taken", by: winner?.submitterLogin ?? "another team" };
  }
  revalidatePath("/submit");
  return { ok: true };
}

async function ownSubmission(userId: string) {
  const [mine] = await db.select().from(submission).where(eq(submission.submitterId, userId));
  return mine ?? null;
}

/** The signed-in user's submission and whether it can still change, read together. */
async function ownOpenSubmission(userId: string) {
  const [mine, deadline] = await Promise.all([ownSubmission(userId), submissionDeadline()]);
  return { mine, open: isSubmissionOpen(mine?.reopenedUntil ?? null, new Date(), deadline) };
}

async function signedOutError(stillOpen: string): Promise<string> {
  return isSubmissionOpen(null, new Date(), await submissionDeadline()) ? stillOpen : "Submissions are closed.";
}

/** The signed-in user's public repos, for switching repo mid-flow. */
export async function listMyRepos(): Promise<RepoPicker> {
  const session = await getSession();
  if (!session) return { viewer: "", repos: [] };
  const token = await getGithubToken();
  return token ? listRepoPicker(token) : { viewer: "", repos: [] };
}

const NODE_ID = /^[A-Za-z0-9_=-]{1,100}$/;

/** Top languages for the repos in the picker, loaded after the list so it shows without waiting for them. */
export async function listRepoLanguages(nodeIds: unknown): Promise<Record<string, string[]>> {
  if (!Array.isArray(nodeIds) || nodeIds.length > 300) return {};
  const ids = nodeIds.filter((id): id is string => typeof id === "string" && NODE_ID.test(id));
  if (!ids.length) return {};
  const session = await getSession();
  if (!session) return {};
  const token = await getGithubToken();
  return token ? getTopLanguages(ids, token) : {};
}

export type SaveResult = { ok: true } | { ok: false; error: string };

/** Validates and stores one answer in place (jsonb_set), so concurrent saves of different questions don't overwrite each other. */
export async function saveAnswer(section: Section, fieldId: string, raw: unknown): Promise<SaveResult> {
  const session = await getSession();
  if (!session) return { ok: false, error: await signedOutError("You're signed out. Sign in again to keep going.") };
  const { mine, open } = await ownOpenSubmission(session.user.id);
  if (!open) return { ok: false, error: "Submissions are closed." };
  if (!mine) return { ok: false, error: "Pick your repo first." };
  const entry = formFields(mine.payload.ai.questions).find((e) => e.section === section && e.field.id === fieldId);
  if (!entry) return { ok: false, error: "That question isn't part of your submission any more." };

  const result = validateAnswer(entry.field, raw);
  if (!result.ok) return result;
  const path = jsonbPath(section === "fixed" ? ["fixed", entry.field.id] : ["ai", "answers", entry.field.id]);
  const payload =
    result.value === null
      ? sql`${submission.payload} #- ${path}`
      : sql`jsonb_set(${submission.payload}, ${path}, ${JSON.stringify(result.value)}::jsonb)`;
  // Scores belong to a track; moving a team once the final has started would change another track's winner. In the
  // write itself, so a save that started just before the final can't slip through.
  const trackFrozen = section === "fixed" && entry.field.id === "track";
  const saved = await db
    .update(submission)
    .set({ payload })
    .where(and(eq(submission.id, mine.id), trackFrozen ? sql`not exists (select 1 from ${eventState} where ${eventState.key} = 'finalStartedAt' and ${eventState.value} <> 'null'::jsonb)` : undefined))
    .returning({ id: submission.id });
  if (saved.length === 0) return { ok: false, error: "The track can't change any more: judging is in its final round." };
  return { ok: true };
}

export type SubmitResult = { ok: true; submittedAt: string } | { ok: false; error: string; key?: string };

/** Re-validates every stored answer and marks the submission as submitted. Stays editable until the deadline. */
export async function submitSubmission(): Promise<SubmitResult> {
  const session = await getSession();
  if (!session) return { ok: false, error: await signedOutError("You're signed out. Sign in again to submit.") };
  const { mine, open } = await ownOpenSubmission(session.user.id);
  if (!open) return { ok: false, error: "Submissions are closed." };
  if (!mine) return { ok: false, error: "Pick your repo first." };
  if (mine.payload.ai.questions.length === 0) return { ok: false, error: "We're still writing the questions about your repo." };

  const answers = payloadAnswers(mine.payload);
  for (const { section, field } of formFields(mine.payload.ai.questions)) {
    const key = answerKey(section, field.id);
    const value = answers[key];
    if (value === undefined) {
      if (field.required) return { ok: false, error: "This one still needs an answer.", key };
      continue;
    }
    const result = validateAnswer(field, value);
    if (!result.ok) return { ok: false, error: result.error, key };
  }

  const submittedAt = new Date();
  await db.update(submission).set({ status: "submitted", submittedAt }).where(eq(submission.id, mine.id));
  return { ok: true, submittedAt: submittedAt.toISOString() };
}

/** Polled by the client while the repo analysis runs. */
export async function getAnalysis(): Promise<AnalysisView> {
  const session = await getSession();
  if (!session) return { status: "idle" };
  const mine = await ownSubmission(session.user.id);
  if (!mine) return { status: "idle" };
  return toAnalysisView(mine.analysis, mine.payload.ai.questions);
}

/**
 * Swaps in the general fallback questions when reading the repo is slow, stuck or failed, so a team can always hand in.
 * Only applies while the submission has no questions yet; the new runId turns a late AI result into a no-op.
 */
export async function skipAnalysis(expectedRepo: string): Promise<AnalysisView> {
  const session = await getSession();
  if (!session) return { status: "idle" };
  const { mine, open } = await ownOpenSubmission(session.user.id);
  // Another tab may have switched repo: never install questions for a repo this page isn't showing.
  if (!mine || mine.repoFullName !== expectedRepo) return { status: "idle" };
  if (open && mine.payload.ai.questions.length === 0) {
    const analysis: Analysis = {
      status: "failed",
      runId: crypto.randomUUID(),
      commitSha: mine.analysis?.commitSha ?? "",
      startedAt: new Date().toISOString(),
      questions: FALLBACK_QUESTIONS,
      error: "skipped",
    };
    await db.batch([
      db
        .update(submission)
        .set({ analysis, payload: sql`jsonb_set(${submission.payload}, '{ai,questions}', ${JSON.stringify(FALLBACK_QUESTIONS)}::jsonb)` })
        .where(and(eq(submission.id, mine.id), eq(submission.repoId, mine.repoId), sql`jsonb_array_length(${submission.payload}->'ai'->'questions') = 0`)),
      db
        .update(analysisRun)
        .set({ status: "failed", finishedAt: new Date() })
        .where(and(eq(analysisRun.id, mine.analysis?.runId ?? crypto.randomUUID()), eq(analysisRun.status, "running"))),
    ]);
  }
  const fresh = await ownSubmission(session.user.id);
  return fresh && fresh.repoFullName === expectedRepo ? toAnalysisView(fresh.analysis, fresh.payload.ai.questions) : { status: "idle" };
}
