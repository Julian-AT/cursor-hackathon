import { and, count, desc, eq, ilike, inArray, or, type SQL, sql } from "drizzle-orm";
import { db } from "@/db";
import { account, auditLog, eventState, session, staffProfile, submission, user } from "@/db/schema";
import type { SubmissionFilters } from "@/lib/admin/submissions";
import { STAFF_ROLES } from "@/lib/roles";

export const SUBMISSION_TRACK = sql<string | null>`${submission.payload}->'fixed'->>'track'`;
export const SUBMISSION_NAME = sql<string | null>`${submission.payload}->'fixed'->>'name'`;

/** Lists sort by track, then name (open seating: there are no table numbers). */
export const TEAM_ORDER = [sql`${SUBMISSION_TRACK} nulls last`, sql`lower(${SUBMISSION_NAME}) nulls last`, submission.repoFullName];

/** Teams an admin withdrew from judging drop out of every judging query, in SQL so no caller can forget. */
export const NOT_WITHDRAWN = sql<boolean>`${submission.id}::text not in (select jsonb_array_elements_text(${eventState.value}) from ${eventState} where ${eventState.key} = 'withdrawn' and jsonb_typeof(${eventState.value}) = 'array')`;

/** The analysis status, with "fallback" for a skipped or AI-off run (those store "failed" plus the general questions). */
export const ANALYSIS_STATE = sql<string | null>`case when ${submission.analysis}->>'error' in ('skipped', 'disabled') then 'fallback' else ${submission.analysis}->>'status' end`;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID.test(value);
}

/** Counts by track and status; `total(status?, track?)` sums any slice of them. */
export async function submissionStats() {
  const rows = await db
    .select({ track: SUBMISSION_TRACK, status: submission.status, n: count() })
    .from(submission)
    .groupBy(SUBMISSION_TRACK, submission.status);
  const total = (status?: "draft" | "submitted", track?: string) =>
    rows.filter((row) => (!status || row.status === status) && (!track || row.track === track)).reduce((sum, row) => sum + row.n, 0);
  return { total, submitted: total("submitted"), started: total() };
}

function likePattern(text: string): string {
  return `%${text.replace(/[\\%_]/g, (char) => `\\${char}`)}%`;
}

/** Every team matching the search and track, with what the flags and draft completeness need. */
export async function teamDirectory(filters: SubmissionFilters) {
  const where: SQL[] = [];
  if (filters.track) where.push(sql`${SUBMISSION_TRACK} = ${filters.track}`);
  if (filters.q) {
    const pattern = likePattern(filters.q);
    const match = or(
      ilike(submission.repoFullName, pattern),
      ilike(submission.submitterLogin, pattern),
      sql`${SUBMISSION_NAME} ilike ${pattern}`,
      sql`(${submission.payload}->'fixed'->'teammates')::text ilike ${pattern}`,
    );
    if (match) where.push(match);
  }
  return db
    .select({
      id: submission.id,
      name: SUBMISSION_NAME,
      track: SUBMISSION_TRACK,
      repoFullName: submission.repoFullName,
      submitterLogin: submission.submitterLogin,
      status: submission.status,
      submittedAt: submission.submittedAt,
      updatedAt: submission.updatedAt,
      reopenedUntil: submission.reopenedUntil,
      analysisStatus: ANALYSIS_STATE,
      payload: submission.payload,
      withdrawn: sql<boolean>`not ${NOT_WITHDRAWN}`,
      submitterEmail: user.email,
    })
    .from(submission)
    .leftJoin(user, eq(user.id, submission.submitterId))
    .where(and(...where))
    .orderBy(...TEAM_ORDER);
}

export async function getSubmission(id: string) {
  if (!isUuid(id)) return null;
  const [row] = await db.select().from(submission).where(eq(submission.id, id));
  return row ?? null;
}

export async function recentAudit(options: { limit: number; targetId?: string }) {
  return db
    .select({
      id: auditLog.id,
      action: auditLog.action,
      targetId: auditLog.targetId,
      reason: auditLog.reason,
      data: auditLog.data,
      createdAt: auditLog.createdAt,
      actorName: user.name,
      targetName: SUBMISSION_NAME,
    })
    .from(auditLog)
    .leftJoin(user, eq(user.id, auditLog.actorId))
    .leftJoin(submission, sql`${submission.id}::text = ${auditLog.targetId}`)
    .where(options.targetId ? eq(auditLog.targetId, options.targetId) : undefined)
    .orderBy(desc(auditLog.createdAt))
    .limit(options.limit);
}

/** Accounts with a staff role stored in `user.role` (unknown names don't count), plus `adminIds`. */
function staffAccounts(adminIds: readonly string[]): SQL {
  const names = sql.join(
    STAFF_ROLES.map((role) => sql`${role}`),
    sql`, `,
  );
  const stored = sql`exists (select 1 from unnest(string_to_array(coalesce(${user.role}, ''), ',')) as r(name) where trim(r.name) in (${names}))`;
  return adminIds.length ? sql`(${stored} or ${inArray(user.id, [...adminIds])})` : stored;
}

/** Staff, or with `find` any account matching `q` (to promote an existing GitHub account). */
export async function listPeople(options: { q: string; find: boolean; adminIds: readonly string[] }) {
  const where: SQL[] = [];
  if (!options.find) where.push(staffAccounts(options.adminIds));
  if (options.q) {
    const pattern = likePattern(options.q);
    const match = or(ilike(user.name, pattern), ilike(user.email, pattern), ilike(staffProfile.githubLogin, pattern));
    if (match) where.push(match);
  }
  return db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
      tracks: staffProfile.tracks,
      githubLogin: staffProfile.githubLogin,
      hasGithub: sql<boolean>`exists (select 1 from ${account} where ${account.userId} = ${user.id} and ${account.providerId} = 'github')`,
      // Sessions are deleted on sign-out and expire after 7 days, so this is "signed in now (since)", not history.
      lastSignIn: sql<Date | null>`(select max(${session.createdAt}) from ${session} where ${session.userId} = ${user.id} and ${session.expiresAt} > (now() at time zone 'utc'))`.mapWith(session.createdAt),
    })
    .from(user)
    .leftJoin(staffProfile, eq(staffProfile.userId, user.id))
    .where(and(...where))
    .orderBy(user.name)
    .limit(options.find ? 20 : 500);
}
