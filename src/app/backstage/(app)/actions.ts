"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { auditLog } from "@/db/schema";
import { assertStaff } from "@/lib/access";
import type { ActionResult } from "@/lib/action-result";
import { NOTICE_MAX, setEventState } from "@/lib/event-state";

/** Posts the one-line staff notice every backstage page shows, or clears it with an empty text. */
export async function setNotice(text: unknown): Promise<ActionResult> {
  const admin = await assertStaff({ notice: ["write"] });
  const line = typeof text === "string" ? text.replace(/\s+/g, " ").trim() : "";
  if (line.length > NOTICE_MAX) return { ok: false, error: `Keep it under ${NOTICE_MAX} characters.` };
  const notice = line ? { text: line, at: new Date().toISOString() } : null;
  await db.batch([
    setEventState("notice", notice),
    db.insert(auditLog).values({ actorId: admin.id, action: line ? "notice.post" : "notice.clear", targetId: "notice", data: { text: line || null } }),
  ]);
  revalidatePath("/backstage", "layout");
  return { ok: true };
}
