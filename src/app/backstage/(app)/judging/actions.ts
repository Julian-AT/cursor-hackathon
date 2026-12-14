"use server";

import { and, eq, ne, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { auditLog, evaluation, eventState, staffProfile, submission } from "@/db/schema";
import { assertStaff, type Viewer } from "@/lib/access";
import { isUuid } from "@/lib/admin/queries";
import { cleanReason } from "@/lib/admin/submissions";
import { getEventState } from "@/lib/event-state";
import { hasConflict, teammatesOf } from "@/lib/judging/conflict";
import { cleanScores, isComplete, NOTE_MAX } from "@/lib/judging/criteria";
import { ownEvaluation } from "@/lib/judging/queries";
import type { ActionResult } from "@/lib/action-result";


/** The evaluation's team is handed in and not withdrawn from judging, checked inside the write. */
const STILL_JUDGED = sql`exists (select 1 from ${submission} where ${submission.id} = ${evaluation.submissionId} and ${submission.status} = 'submitted')
  and ${evaluation.submissionId}::text not in (select jsonb_array_elements_text(${eventState.value}) from ${eventState} where ${eventState.key} = 'withdrawn' and jsonb_typeof(${eventState.value}) = 'array')`;

/**
 * Checked inside each write, so closing judging can't be overtaken by a request that passed the earlier read. Once the
 * final has started, the track round is frozen: only final-round evaluations can change.
 */
const JUDGING_OPEN = sql`exists (select 1 from ${eventState} where ${eventState.key} = 'judgingOpen' and ${eventState.value} = 'true'::jsonb)
  and (${evaluation.round} = 'final' or not exists (select 1 from ${eventState} where ${eventState.key} = 'finalStartedAt' and ${eventState.value} <> 'null'::jsonb))
  and ${STILL_JUDGED}`;

const STALE: ActionResult = { ok: false, error: "This evaluation changed (finalized, reopened, revoked or judging closed). Reload the page." };

/** The judge's own evaluation, while judging is open, for a team they have no conflict with. */
async function scorable(viewer: Viewer, evaluationId: string): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const [row, state, [profile]] = await Promise.all([
    ownEvaluation(evaluationId, viewer.id),
    getEventState(),
    db.select({ githubLogin: staffProfile.githubLogin }).from(staffProfile).where(eq(staffProfile.userId, viewer.id)),
  ]);
  if (!row) return { ok: false, error: "That evaluation isn't yours." };
  if (!state.judgingOpen) return { ok: false, error: "Judging is closed." };
  if (row.evaluation.round === "final" && !state.finalStartedAt) return { ok: false, error: "The final hasn't started." };
  if (row.evaluation.round === "track" && state.finalStartedAt) return { ok: false, error: "The track round is closed: the final has started." };
  const team = { submitterId: row.submission.submitterId, submitterLogin: row.submission.submitterLogin, teammates: teammatesOf(row.submission.payload.fixed.teammates) };
  if (hasConflict({ id: viewer.id, githubLogin: profile?.githubLogin ?? null }, team)) {
    return { ok: false, error: "You're on this team, so another judge scores it." };
  }
  return { ok: true, id: row.evaluation.id };
}

function refresh(evaluationId: string) {
  revalidatePath("/backstage/judging");
  revalidatePath(`/backstage/judging/${evaluationId}`);
}

/** Autosave: stores the scores and note as a draft. A finalised evaluation must be reopened first. */
export async function saveScores(evaluationId: string, scores: unknown, note: unknown): Promise<ActionResult> {
  const viewer = await assertStaff({ evaluation: ["score"] });
  const check = await scorable(viewer, evaluationId);
  if (!check.ok) return check;
  const cleaned = cleanScores(scores);
  if (!cleaned.ok) return cleaned;
  const text = typeof note === "string" ? note.trim().slice(0, NOTE_MAX) : "";

  const updated = await db
    .update(evaluation)
    .set({ scores: cleaned.value, note: text || null, status: "draft" })
    .where(and(eq(evaluation.id, check.id), eq(evaluation.judgeId, viewer.id), ne(evaluation.status, "final"), JUDGING_OPEN))
    .returning({ id: evaluation.id });
  return updated.length ? { ok: true } : STALE;
}

/** Saves and locks the evaluation; only final evaluations count in the ranking. */
export async function finalizeEvaluation(evaluationId: string, scores: unknown, note: unknown): Promise<ActionResult> {
  const viewer = await assertStaff({ evaluation: ["score"] });
  const check = await scorable(viewer, evaluationId);
  if (!check.ok) return check;
  const cleaned = cleanScores(scores);
  if (!cleaned.ok) return cleaned;
  if (!isComplete(cleaned.value)) return { ok: false, error: "Score every criterion first." };
  const text = typeof note === "string" ? note.trim().slice(0, NOTE_MAX) : "";

  // Only from draft/assigned: a second device finalizing an older snapshot must not replace the first.
  const updated = await db
    .update(evaluation)
    .set({ scores: cleaned.value, note: text || null, status: "final", finalizedAt: new Date() })
    .where(and(eq(evaluation.id, check.id), eq(evaluation.judgeId, viewer.id), ne(evaluation.status, "final"), JUDGING_OPEN))
    .returning({ id: evaluation.id });
  refresh(check.id);
  return updated.length ? { ok: true } : STALE;
}

/** Unlocks the judge's own final evaluation while judging is open. */
export async function reopenOwnEvaluation(evaluationId: string): Promise<ActionResult> {
  const viewer = await assertStaff({ evaluation: ["score"] });
  const check = await scorable(viewer, evaluationId);
  if (!check.ok) return check;
  const updated = await db
    .update(evaluation)
    .set({ status: "draft", finalizedAt: null })
    .where(and(eq(evaluation.id, check.id), eq(evaluation.judgeId, viewer.id), eq(evaluation.status, "final"), JUDGING_OPEN))
    .returning({ id: evaluation.id });
  refresh(check.id);
  return updated.length ? { ok: true } : STALE;
}

/**
 * "I know this team": hands an open evaluation back with a reason. The row goes into the audit log, and the team shows
 * as short of judges until an organiser distributes again. A final score needs an organiser.
 */
export async function recuse(evaluationId: string, reason: unknown): Promise<ActionResult> {
  const viewer = await assertStaff({ evaluation: ["score"] });
  if (!isUuid(evaluationId)) return { ok: false, error: "That evaluation isn't yours." };
  const why = cleanReason(reason);
  if (!why.ok) return why;
  const { rows } = await db.execute(sql`
    with removed as (
      delete from ${evaluation}
      where ${evaluation.id} = ${evaluationId} and ${evaluation.judgeId} = ${viewer.id} and ${evaluation.status} <> 'final'
        and (${evaluation.round} = 'final' or not exists (select 1 from ${eventState} where ${eventState.key} = 'finalStartedAt' and ${eventState.value} <> 'null'::jsonb))
        and ${STILL_JUDGED}
      returning *
    )
    insert into ${auditLog} (actor_id, action, target_id, reason, data)
    select ${viewer.id}, 'judging.recuse', removed.id::text, ${why.value}, to_jsonb(removed) from removed
    returning id`);
  if (rows.length === 0) return { ok: false, error: "Only an open evaluation of yours can be handed back, and not in a frozen track round. Ask an organiser." };
  refresh(evaluationId);
  revalidatePath("/backstage/admin/judging");
  return { ok: true };
}
