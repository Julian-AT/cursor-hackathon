import { and, asc, count, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { auditLog, evaluation, staffProfile, submission, user } from "@/db/schema";
import { isUuid, NOT_WITHDRAWN, SUBMISSION_NAME, SUBMISSION_TRACK, TEAM_ORDER } from "@/lib/admin/queries";
import { teammatesOf } from "./conflict";

export type Round = "track" | "final";

/** Accounts with the judge role (roles are stored comma-separated), with their tracks and GitHub login. */
export async function listJudges() {
  const rows = await db
    .select({ id: user.id, name: user.name, email: user.email, tracks: staffProfile.tracks, githubLogin: staffProfile.githubLogin })
    .from(user)
    .leftJoin(staffProfile, eq(staffProfile.userId, user.id))
    .where(and(sql`${user.role} ~ '(^|,)\\s*judge\\s*(,|$)'`, sql`coalesce(${user.banned}, false) = false`))
    .orderBy(asc(user.name));
  return rows.map((row) => ({ ...row, tracks: row.tracks ?? [] }));
}

/** Handed-in teams, by track and name, with what the conflict check needs. */
export async function submittedTeams() {
  const rows = await db
    .select({
      id: submission.id,
      name: SUBMISSION_NAME,
      track: SUBMISSION_TRACK,
      repoFullName: submission.repoFullName,
      submitterId: submission.submitterId,
      submitterLogin: submission.submitterLogin,
      teammates: sql<unknown>`${submission.payload}->'fixed'->'teammates'`,
      pitch: sql<string | null>`${submission.payload}->'fixed'->>'pitch'`,
    })
    .from(submission)
    .where(and(eq(submission.status, "submitted"), NOT_WITHDRAWN))
    .orderBy(...TEAM_ORDER);
  return rows.map((row) => ({ ...row, teammates: teammatesOf(row.teammates) }));
}

/** Every evaluation of a round with judge and team, for the admin tabs and the CSV. */
export async function roundEvaluations(round: Round) {
  return db
    .select({
      id: evaluation.id,
      judgeId: evaluation.judgeId,
      judgeName: user.name,
      submissionId: evaluation.submissionId,
      teamName: SUBMISSION_NAME,
      track: SUBMISSION_TRACK,
      status: evaluation.status,
      scores: evaluation.scores,
      note: evaluation.note,
      finalizedAt: evaluation.finalizedAt,
      updatedAt: evaluation.updatedAt,
    })
    .from(evaluation)
    .innerJoin(user, eq(user.id, evaluation.judgeId))
    .innerJoin(submission, eq(submission.id, evaluation.submissionId))
    // A team that went back to draft (unlocked, switched repo) drops out of judging until it hands in again.
    .where(and(eq(evaluation.round, round), eq(submission.status, "submitted"), NOT_WITHDRAWN))
    .orderBy(...TEAM_ORDER, asc(user.name));
}

/** A judge's own assignments, final round first, then by track and name. */
export async function judgeQueue(judgeId: string) {
  return db
    .select({
      id: evaluation.id,
      round: evaluation.round,
      status: evaluation.status,
      scores: evaluation.scores,
      teamName: SUBMISSION_NAME,
      track: SUBMISSION_TRACK,
      pitch: sql<string | null>`${submission.payload}->'fixed'->>'pitch'`,
      submissionId: submission.id,
    })
    .from(evaluation)
    .innerJoin(submission, eq(submission.id, evaluation.submissionId))
    .where(and(eq(evaluation.judgeId, judgeId), eq(submission.status, "submitted"), NOT_WITHDRAWN))
    .orderBy(sql`${evaluation.round} = 'final' desc`, ...TEAM_ORDER);
}

/** The evaluation with its submission, only when it belongs to `judgeId`. */
export async function ownEvaluation(evaluationId: string, judgeId: string) {
  if (!isUuid(evaluationId)) return null;
  const [row] = await db
    .select({ evaluation, submission })
    .from(evaluation)
    .innerJoin(submission, eq(submission.id, evaluation.submissionId))
    .where(and(eq(evaluation.id, evaluationId), eq(evaluation.judgeId, judgeId), eq(submission.status, "submitted"), NOT_WITHDRAWN));
  return row ?? null;
}

/** One team's judges in both rounds, for its detail page. */
export async function teamEvaluations(submissionId: string) {
  if (!isUuid(submissionId)) return [];
  return db
    .select({
      id: evaluation.id,
      round: evaluation.round,
      status: evaluation.status,
      scores: evaluation.scores,
      judgeName: user.name,
      updatedAt: evaluation.updatedAt,
    })
    .from(evaluation)
    .innerJoin(user, eq(user.id, evaluation.judgeId))
    .where(eq(evaluation.submissionId, submissionId))
    .orderBy(sql`${evaluation.round} = 'final' desc`, asc(user.name));
}

/**
 * Judge–team pairs a judge handed back ("I know this team"); they are never assigned again, in either round. Only since
 * the last track-round reset, so the Dec 17 rehearsal's hand-backs don't carry into the event.
 */
export async function recusals(): Promise<{ judgeId: string; submissionId: string }[]> {
  const lastReset = sql`coalesce((select max(${auditLog.createdAt}) from ${auditLog} where ${auditLog.action} = 'judging.reset-track'), '-infinity'::timestamp)`;
  const rows = await db
    .select({ judgeId: sql<string>`${auditLog.data}->>'judge_id'`, submissionId: sql<string>`${auditLog.data}->>'submission_id'` })
    .from(auditLog)
    .where(and(eq(auditLog.action, "judging.recuse"), sql`${auditLog.createdAt} > ${lastReset}`));
  return rows.filter((row) => row.judgeId && row.submissionId);
}

export async function trackRowCount(): Promise<number> {
  const [row] = await db.select({ n: count() }).from(evaluation).where(eq(evaluation.round, "track"));
  return row?.n ?? 0;
}
