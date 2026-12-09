"use server";

import { eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { submission } from "@/db/schema";
import { getRepo, getTopLanguages, getViewer, listRepoPicker, parseRepoInput, type RepoPicker } from "@/lib/github";
import { getGithubToken, getSession } from "@/lib/session";
import { type AnalysisView, toAnalysisView } from "@/lib/submission/analysis";
import { isSubmissionOpen } from "@/lib/submission/deadline";
import { answerKey, formFields, payloadAnswers, type Section, validateAnswer } from "@/lib/submission/fields";

export type ChooseRepoResult =
  | { ok: true }
  | { ok: false; reason: "closed" | "signed-out" | "invalid" | "not-found" | "private" }
  | { ok: false; reason: "taken"; by: string };

function isUniqueViolation(error: unknown): boolean {
  for (let e: unknown = error; e instanceof Error; e = e.cause) {
    if ("code" in e && e.code === "23505") return true;
  }
  return false;
}

/** Picks (or switches) the repo of the signed-in user's submission. Switching clears the repo analysis and AI answers. */
export async function chooseRepo(input: string): Promise<ChooseRepoResult> {
  if (!isSubmissionOpen()) return { ok: false, reason: "closed" };
  const fullName = typeof input === "string" && input.length <= 300 ? parseRepoInput(input) : null;
  if (!fullName) return { ok: false, reason: "invalid" };
  // Independent lookups run at once: the suggestions only start once this returns, so its latency is felt.
  const [session, tokenResult] = await Promise.all([getSession(), Promise.allSettled([getGithubToken()]).then(([result]) => result)]);
  // Without a session the token lookup rejects; that is the signed-out case, not an error.
  if (!session) return { ok: false, reason: "signed-out" };
  if (tokenResult.status === "rejected") throw tokenResult.reason;
  const token = tokenResult.value;
  if (!token) return { ok: false, reason: "signed-out" };

  const [repo, { login }, [mine]] = await Promise.all([
    getRepo(fullName, token),
    getViewer(token),
    db.select().from(submission).where(eq(submission.submitterId, session.user.id)),
  ]);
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
          payload: { ...mine.payload, ai: { questions: [], answers: {} }, suggestions: undefined },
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
  if (!isSubmissionOpen()) return { ok: false, error: "Submissions are closed." };
  const session = await getSession();
  if (!session) return { ok: false, error: "You're signed out. Sign in again to keep going." };
  const mine = await ownSubmission(session.user.id);
  if (!mine) return { ok: false, error: "Pick your repo first." };
  const entry = formFields(mine.payload.ai.questions).find((e) => e.section === section && e.field.id === fieldId);
  if (!entry) return { ok: false, error: "That question isn't part of your submission any more." };

  const result = validateAnswer(entry.field, raw);
  if (!result.ok) return result;
  const path = `{${section === "fixed" ? "fixed" : "ai,answers"},${entry.field.id}}`;
  const payload =
    result.value === null
      ? sql`${submission.payload} #- ${path}::text[]`
      : sql`jsonb_set(${submission.payload}, ${path}::text[], ${JSON.stringify(result.value)}::jsonb)`;
  await db.update(submission).set({ payload }).where(eq(submission.id, mine.id));
  return { ok: true };
}

export type SubmitResult = { ok: true; submittedAt: string } | { ok: false; error: string; key?: string };

/** Re-validates every stored answer and marks the submission as submitted. Stays editable until the deadline. */
export async function submitSubmission(): Promise<SubmitResult> {
  if (!isSubmissionOpen()) return { ok: false, error: "Submissions are closed." };
  const session = await getSession();
  if (!session) return { ok: false, error: "You're signed out. Sign in again to submit." };
  const mine = await ownSubmission(session.user.id);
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
