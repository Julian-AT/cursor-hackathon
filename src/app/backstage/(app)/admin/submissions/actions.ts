"use server";

import { sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { auditLog, eventState, submission } from "@/db/schema";
import { assertStaff } from "@/lib/access";
import { getSubmission } from "@/lib/admin/queries";
import { planBulkUnlock, planCorrection, unlockUntil } from "@/lib/admin/submissions";
import { submissionDeadline } from "@/lib/event-state";
import { jsonbPath } from "@/lib/submission/jsonb";
import type { ActionResult } from "@/lib/action-result";


const NOT_FOUND: ActionResult = { ok: false, error: "That submission doesn't exist any more." };

function refresh(id: string) {
  revalidatePath(`/backstage/admin/submissions/${id}`);
  revalidatePath("/backstage/admin/submissions");
  revalidatePath("/backstage");
}

/** Changes one answer of a team's submission for them; the reason and both values go to the audit log in the same batch. */
export async function correctAnswer(submissionId: string, section: string, fieldId: string, raw: unknown, reason: string): Promise<ActionResult> {
  const admin = await assertStaff({ submission: ["correct"] });
  const target = await getSubmission(submissionId);
  if (!target) return NOT_FOUND;
  const plan = planCorrection(target.payload, section, fieldId, raw, reason);
  if (!plan.ok) return plan;

  const path = jsonbPath(plan.path);
  const payload =
    plan.after === null
      ? sql`${submission.payload} #- ${path}`
      : sql`jsonb_set(${submission.payload}, ${path}, ${JSON.stringify(plan.after)}::jsonb)`;
  // The scores belong to a track: once the final has started a team can't move, checked in the write itself.
  const frozen =
    plan.path.join(".") === "fixed.track"
      ? sql`and not exists (select 1 from ${eventState} where ${eventState.key} = 'finalStartedAt' and ${eventState.value} <> 'null'::jsonb)`
      : sql``;
  const { rows } = await db.execute(sql`
    with changed as (
      update ${submission} set payload = ${payload} where ${submission.id} = ${target.id} ${frozen} returning ${submission.id} as id
    )
    insert into ${auditLog} (actor_id, action, target_id, reason, data)
    select ${admin.id}, 'submission.correct', changed.id::text, ${plan.reason},
      jsonb_build_object('field', ${plan.path.join(".")}::text, 'before', ${JSON.stringify(plan.before)}::jsonb, 'after', ${JSON.stringify(plan.after)}::jsonb)
    from changed
    returning id`);
  if (rows.length === 0) return { ok: false, error: "The track can't change once the final has started: the scores belong to it." };
  refresh(target.id);
  return { ok: true };
}

/** A timestamp for raw SQL: the columns are `timestamp` (UTC, no zone), and Neon would send a Date in local time. */
function utc(date: Date | null) {
  return date ? sql`${date.toISOString()}::timestamp` : sql`null`;
}

/**
 * Lets the team edit again for `minutes` after the deadline (from the end of a running unlock), or locks it again with
 * `minutes = 0`. Refused when someone else changed the unlock since it was read, so two admins can't shorten each other's.
 */
export async function setUnlock(submissionId: string, minutes: number): Promise<ActionResult> {
  const admin = await assertStaff({ submission: ["unlock"] });
  const target = await getSubmission(submissionId);
  if (!target) return NOT_FOUND;
  const until = minutes === 0 ? null : unlockUntil(minutes, new Date(), await submissionDeadline(), undefined, target.reopenedUntil);
  if (minutes !== 0 && !until) return { ok: false, error: "Pick one of the offered durations." };

  const { rows } = await db.execute(sql`
    with changed as (
      update ${submission} set reopened_until = ${utc(until)}
      where ${submission.id} = ${target.id} and ${submission.reopenedUntil} is not distinct from ${utc(target.reopenedUntil)}
      returning ${submission.id}
    )
    insert into ${auditLog} (actor_id, action, target_id, data)
    select ${admin.id}, ${until ? "submission.unlock" : "submission.lock"}, changed.id::text,
      jsonb_build_object('before', ${target.reopenedUntil?.toISOString() ?? null}::text, 'after', ${until?.toISOString() ?? null}::text)
    from changed
    returning id`);
  if (rows.length === 0) return { ok: false, error: "Someone changed this unlock just now. Reload and try again." };
  refresh(target.id);
  return { ok: true };
}

/**
 * Lets every draft (or every team) edit for a few more minutes, e.g. when Wi-Fi or GitHub fails near the deadline.
 * An unlock that already runs longer is kept. One audit row lists the teams.
 */
export async function bulkUnlock(scope: unknown, minutes: unknown, reason: unknown): Promise<ActionResult> {
  const admin = await assertStaff({ submission: ["unlock"] });
  const plan = planBulkUnlock(scope, minutes, reason, new Date(), await submissionDeadline());
  if (!plan.ok) return plan;
  const until = utc(plan.until);
  // One statement: a draft handing in meanwhile isn't caught by "drafts", and the audit row lists exactly the teams changed.
  const { rows } = await db.execute(sql`
    with unlocked as (
      update ${submission} set reopened_until = greatest(coalesce(${submission.reopenedUntil}, ${until}), ${until})
      where ${plan.scope === "drafts" ? sql`${submission.status} = 'draft'` : sql`true`}
      returning ${submission.id} as id
    ), logged as (
      insert into ${auditLog} (actor_id, action, target_id, reason, data)
      select ${admin.id}, 'submission.bulk-unlock', 'submissions', ${plan.reason},
        jsonb_build_object('scope', ${plan.scope}::text, 'until', ${plan.until.toISOString()}::text, 'count', count(*), 'ids', jsonb_agg(id))
      from unlocked
      having count(*) > 0
    )
    select count(*)::int as n from unlocked`);
  const n = Number((rows[0] as { n?: number } | undefined)?.n ?? 0);
  if (n === 0) return { ok: false, error: "No team to unlock." };
  revalidatePath("/backstage/admin/submissions");
  revalidatePath("/backstage");
  return { ok: true, message: `Unlocked ${n} ${n === 1 ? "team" : "teams"}.` };
}
