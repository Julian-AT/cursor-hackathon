import { sql } from "drizzle-orm";
import { db } from "@/db";
import { analysisRun, auditLog, submission } from "@/db/schema";
import { ANALYSIS_STATE, SUBMISSION_TRACK } from "@/lib/admin/queries";
import type { AnalysisRunInput } from "./analysis";
import type { InsightTeam } from "./submissions";

/** Every team with what the submissions charts need; teammates counted from the stored GitHub handles. */
export async function insightTeams(): Promise<InsightTeam[]> {
  return db
    .select({
      track: SUBMISSION_TRACK,
      status: submission.status,
      createdAt: submission.createdAt,
      submittedAt: submission.submittedAt,
      // The form doesn't stop submitters listing themselves, so their own login doesn't count as a teammate.
      teammates: sql<number>`case when jsonb_typeof(${submission.payload}->'fixed'->'teammates') = 'array' then (select count(*) from jsonb_array_elements_text(${submission.payload}->'fixed'->'teammates') as t(handle) where lower(t.handle) <> lower(${submission.submitterLogin})) else 0 end`.mapWith(Number),
      analysis: ANALYSIS_STATE,
    })
    .from(submission);
}

export async function analysisRuns(): Promise<AnalysisRunInput[]> {
  return db
    .select({ status: analysisRun.status, tokens: analysisRun.tokens, startedAt: analysisRun.startedAt, finishedAt: analysisRun.finishedAt })
    .from(analysisRun);
}

/** Every audit entry's action and time, for the activity chart (the list itself uses `recentAudit`). */
export async function auditTimes(): Promise<{ action: string; createdAt: Date }[]> {
  return db.select({ action: auditLog.action, createdAt: auditLog.createdAt }).from(auditLog);
}
