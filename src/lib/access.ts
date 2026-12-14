import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { ADMIN_USER_IDS } from "@/lib/auth";
import { effectiveRoles, homeFor, isStaff, type Permissions, previewRole, type Role, rolesAllow, type StaffRole } from "@/lib/roles";
import { getSession } from "@/lib/session";

export interface Viewer {
  id: string;
  name: string;
  email: string;
  image: string | null;
  /** What this request may see and do: the account's roles, or the one role it previews. */
  roles: Role[];
  /** The account's own roles, preview or not. */
  actualRoles: Role[];
  viewingAs: StaffRole | null;
}

/** Names the role an account previews Backstage as; `previewRole` ignores any value it may not use. */
export const VIEW_AS_COOKIE = "backstage-view-as";

/** The signed-in user with effective roles (participants included), or null. Only this file and the sign-in page call it. */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const session = await getSession();
  if (!session || session.user.banned) return null;
  const actualRoles = effectiveRoles(session.user.role, session.user.id, ADMIN_USER_IDS);
  const viewingAs = previewRole(actualRoles, (await cookies()).get(VIEW_AS_COOKIE)?.value);
  return {
    id: session.user.id,
    name: session.user.name,
    email: session.user.email,
    image: session.user.image ?? null,
    roles: viewingAs ? [viewingAs] : actualRoles,
    actualRoles,
    viewingAs,
  };
});

export function can(viewer: Viewer, permissions: Permissions): boolean {
  return rolesAllow(viewer.roles, permissions);
}

/**
 * For pages: signed-out visitors go to sign-in, signed-in participants to `/submit`, staff without the permission
 * to their own home page (which every staff role can open, so this never loops).
 */
export async function requireStaff(permissions?: Permissions): Promise<Viewer> {
  const viewer = await getViewer();
  if (!viewer) redirect("/backstage/sign-in");
  if (!isStaff(viewer.roles)) redirect("/submit");
  if (permissions && !can(viewer, permissions)) redirect(homeFor(viewer.roles));
  return viewer;
}

/** For route handlers: the staff viewer holding the permissions, or null. */
export async function staffViewer(permissions: Permissions): Promise<Viewer | null> {
  const viewer = await getViewer();
  return viewer && isStaff(viewer.roles) && can(viewer, permissions) ? viewer : null;
}

/** For server actions: throws instead of redirecting, so a forged request gets an error, not a page. */
export async function assertStaff(permissions: Permissions): Promise<Viewer> {
  const viewer = await staffViewer(permissions);
  if (!viewer) throw new Error("Not allowed");
  return viewer;
}
