"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { auditLog } from "@/db/schema";
import { assertStaff } from "@/lib/access";
import type { ActionResult } from "@/lib/action-result";
import { cleanPrizes, closesDrafts, effectiveDeadline, parseDeadlineInput } from "@/lib/event-settings";
import { countDrafts, getEventState, setEventState } from "@/lib/event-state";
import { cleanRunOfShow } from "@/lib/schedule";
import { SUBMISSION_DEADLINE } from "@/lib/site";
import { formatVienna } from "@/lib/vienna-time";

const SETTINGS = { evaluation: ["manage"] } as const satisfies Parameters<typeof assertStaff>[0];

function refresh() {
  revalidatePath("/backstage", "layout");
  revalidatePath("/submit");
}

/**
 * Moves the submission deadline (`datetime-local` in Vienna time), or back to the planned one with `null`. Moving it
 * to now or earlier while teams are still drafting closes them at once, so it needs `confirmed`.
 */
export async function setDeadline(input: unknown, confirmed: unknown): Promise<ActionResult> {
  const admin = await assertStaff(SETTINGS);
  let override: string | null = null;
  if (input !== null) {
    const parsed = parseDeadlineInput(input);
    if (!parsed.ok) return parsed;
    override = new Date(parsed.value).getTime() === new Date(SUBMISSION_DEADLINE).getTime() ? null : parsed.value;
  }
  const next = effectiveDeadline(override);
  if (confirmed !== true) {
    const drafts = await countDrafts();
    if (closesDrafts(next, new Date(), drafts)) {
      return { ok: false, error: `${drafts} ${drafts === 1 ? "team is" : "teams are"} still drafting. Confirm to close their submissions now.` };
    }
  }
  const { deadlineOverride: before } = await getEventState();
  if (before === override) return { ok: true, message: "Nothing changed." };
  await db.batch([
    setEventState("deadlineOverride", override),
    db.insert(auditLog).values({ actorId: admin.id, action: "settings.deadline", targetId: "deadlineOverride", data: { before: effectiveDeadline(before), after: next } }),
  ]);
  refresh();
  return { ok: true, message: `Submissions close ${formatVienna(new Date(next))}.` };
}

export async function saveRunOfShow(items: unknown): Promise<ActionResult> {
  const admin = await assertStaff(SETTINGS);
  const clean = cleanRunOfShow(items);
  if (!clean.ok) return clean;
  const { runOfShow: before } = await getEventState();
  await db.batch([
    setEventState("runOfShow", clean.value),
    db.insert(auditLog).values({ actorId: admin.id, action: "settings.run-of-show", targetId: "runOfShow", data: { before, after: clean.value } }),
  ]);
  refresh();
  return { ok: true, message: "Run of show saved." };
}

export async function resetRunOfShow(): Promise<ActionResult> {
  const admin = await assertStaff(SETTINGS);
  const { runOfShow: before } = await getEventState();
  if (before === null) return { ok: true, message: "Already the default." };
  await db.batch([
    setEventState("runOfShow", null),
    db.insert(auditLog).values({ actorId: admin.id, action: "settings.run-of-show-reset", targetId: "runOfShow", data: { before, after: null } }),
  ]);
  refresh();
  return { ok: true, message: "Back to the default run of show." };
}

export async function savePrizes(raw: unknown): Promise<ActionResult> {
  const admin = await assertStaff(SETTINGS);
  const clean = cleanPrizes(raw);
  if (!clean.ok) return clean;
  const { prizes: before } = await getEventState();
  await db.batch([
    setEventState("prizes", clean.value),
    db.insert(auditLog).values({ actorId: admin.id, action: "settings.prizes", targetId: "prizes", data: { before, after: clean.value } }),
  ]);
  refresh();
  return { ok: true, message: "Prizes saved." };
}
