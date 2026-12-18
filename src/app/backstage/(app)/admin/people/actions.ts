"use server";

import { isAPIError } from "better-auth/api";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { db } from "@/db";
import { auditLog, staffProfile, user } from "@/db/schema";
import { assertStaff } from "@/lib/access";
import { parseAccess, parseStaffInput, storedRoles } from "@/lib/admin/people";
import { ADMIN_USER_IDS, auth } from "@/lib/auth";
import type { Inviter } from "@/lib/email";
import { effectiveRoles, isStaff } from "@/lib/roles";
import type { ActionResult } from "@/lib/action-result";


function saveProfile(userId: string, tracks: string[], githubLogin: string | null) {
  return db
    .insert(staffProfile)
    .values({ userId, tracks, githubLogin })
    .onConflictDoUpdate({ target: staffProfile.userId, set: { tracks, githubLogin } });
}

async function sendLink(email: string, invite?: { name: string; roles: string[]; inviter: Inviter }) {
  await auth.api.signInMagicLink({ body: { email, callbackURL: "/backstage/sign-in", ...(invite ? { metadata: { invite } } : {}) }, headers: await headers() });
}

/** Creates a staff account (no password), stores its tracks, and emails it a sign-in link. */
export async function inviteStaff(input: unknown): Promise<ActionResult> {
  const admin = await assertStaff({ user: ["create", "set-role"] });
  const parsed = parseStaffInput(input);
  if (!parsed.ok) return parsed;
  const { email, name, roles, tracks, githubLogin } = parsed.value;

  let created: { id: string };
  try {
    ({ user: created } = await auth.api.createUser({ body: { email, name, role: storedRoles(roles) }, headers: await headers() }));
  } catch (error) {
    if (isAPIError(error) && error.body?.code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL") {
      return { ok: false, error: "That email already has an account. Change its roles in the list instead." };
    }
    throw error;
  }
  await db.batch([
    saveProfile(created.id, tracks, githubLogin),
    db.insert(auditLog).values({ actorId: admin.id, action: "user.invite", targetId: created.id, data: { email, roles, tracks, githubLogin } }),
  ]);
  revalidatePath("/backstage/staff");
  revalidatePath("/backstage/staff/access");
  try {
    await sendLink(email, { name, roles, inviter: { name: admin.name, email: admin.email, image: admin.image } });
  } catch (error) {
    // The account exists now; a retry of the invite would say so, so point at "Send link" instead.
    console.error(`[invite] sign-in link to ${email} failed`, error);
    return { ok: true, message: `Added ${name}, but the email didn't go out. Use "Send link" in the list to try again.` };
  }
  return { ok: true, message: `Invited ${name}. A sign-in link is on its way to ${email}.` };
}

/** Sets an account's staff roles, tracks and GitHub login. Admins can't take their own admin role away. */
export async function updateStaff(userId: string, roles: unknown, tracks: unknown, githubLogin: unknown): Promise<ActionResult> {
  const admin = await assertStaff({ user: ["set-role"] });
  const parsed = parseAccess(roles, tracks, githubLogin);
  if (!parsed.ok) return parsed;
  const [target] = await db.select({ id: user.id, role: user.role }).from(user).where(eq(user.id, typeof userId === "string" ? userId : ""));
  if (!target) return { ok: false, error: "That account doesn't exist any more." };
  if (target.id === admin.id && !parsed.value.roles.includes("admin") && !ADMIN_USER_IDS.includes(admin.id)) {
    return { ok: false, error: "You can't remove your own admin role. Ask another admin." };
  }
  if (ADMIN_USER_IDS.includes(target.id) && !parsed.value.roles.includes("admin")) {
    return { ok: false, error: "This admin is set in the server config (ADMIN_USER_IDS). Remove them there." };
  }

  const role = storedRoles(parsed.value.roles);
  await auth.api.setRole({ body: { userId: target.id, role }, headers: await headers() });
  await db.batch([
    saveProfile(target.id, parsed.value.tracks, parsed.value.githubLogin),
    db.insert(auditLog).values({
      actorId: admin.id,
      action: "user.access",
      targetId: target.id,
      data: { before: target.role, after: role.join(","), tracks: parsed.value.tracks, githubLogin: parsed.value.githubLogin },
    }),
  ]);
  revalidatePath("/backstage/staff");
  revalidatePath("/backstage/staff/access");
  return { ok: true };
}

/** Emails a fresh sign-in link to a staff account, e.g. when the first one expired. */
export async function resendLink(userId: string): Promise<ActionResult> {
  await assertStaff({ user: ["create"] });
  const [target] = await db
    .select({ id: user.id, email: user.email, role: user.role, banned: user.banned })
    .from(user)
    .where(eq(user.id, typeof userId === "string" ? userId : ""));
  if (!target) return { ok: false, error: "That account doesn't exist any more." };
  if (target.banned || !isStaff(effectiveRoles(target.role, target.id, ADMIN_USER_IDS))) {
    return { ok: false, error: "Give this account a staff role first." };
  }
  try {
    await sendLink(target.email);
  } catch (error) {
    console.error(`[invite] sign-in link to ${target.email} failed`, error);
    return { ok: false, error: "The email didn't go out. Try again in a minute." };
  }
  return { ok: true, message: `Sent a new link to ${target.email}.` };
}
