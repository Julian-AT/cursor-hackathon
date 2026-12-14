"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { db } from "@/db";
import { auditLog } from "@/db/schema";
import { assertStaff, getViewer, VIEW_AS_COOKIE } from "@/lib/access";
import type { ActionResult } from "@/lib/action-result";
import { NOTICE_MAX, setEventState } from "@/lib/event-state";
import { previewableRoles, previewRole } from "@/lib/roles";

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

/**
 * Admins: preview Backstage as another staff role, or go back to your own view with null. Checked against the account's
 * own roles, not the previewed one, so the way back always works; a role it may not preview is refused.
 */
export async function setViewAs(role: unknown): Promise<ActionResult> {
  const viewer = await getViewer();
  if (!viewer || previewableRoles(viewer.actualRoles).length === 0) throw new Error("Not allowed");
  const store = await cookies();
  if (role === null) {
    store.delete(VIEW_AS_COOKIE);
  } else {
    const target = previewRole(viewer.actualRoles, typeof role === "string" ? role : null);
    if (!target) return { ok: false, error: "You can't view Backstage as that role." };
    store.set(VIEW_AS_COOKIE, target, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 12 });
  }
  revalidatePath("/backstage", "layout");
  return { ok: true };
}
