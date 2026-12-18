import { createAccessControl } from "better-auth/plugins/access";
import { defaultStatements, userAc } from "better-auth/plugins/admin/access";

const statement = {
  ...defaultStatements,
  submission: ["read", "correct", "unlock"],
  /**
   * `read`: the team directory: names, tracks, repos and hand-in status, without answers or scores.
   * `unlocks`: which teams are unlocked past the deadline, and until when.
   */
  team: ["read", "unlocks"],
  /** Participants' email addresses on the Participants page. */
  participant: ["email"],
  notice: ["read", "write"],
  evaluation: ["score", "manage"],
  help: ["request", "handle"],
  /** Staff notes on a team, which a team never sees. Judges don't read them, so help a team got can't sway a score. */
  note: ["read", "write"],
  results: ["publish"],
} as const;

export const ac = createAccessControl(statement);

export const roles = {
  user: ac.newRole({ ...userAc.statements }),
  judge: ac.newRole({ evaluation: ["score"], submission: ["read"], team: ["read", "unlocks"], participant: ["email"], notice: ["read"] }),
  mentor: ac.newRole({ submission: ["read"], team: ["read"], notice: ["read"], help: ["handle"], note: ["read", "write"] }),
  crew: ac.newRole({ team: ["read"], notice: ["read"] }),
  admin: ac.newRole({
    // Only what the dashboard's server actions call (createUser with roles, setRole).
    user: ["create", "list", "set-role"],
    submission: ["read", "correct", "unlock"],
    team: ["read", "unlocks"],
    participant: ["email"],
    notice: ["read", "write"],
    evaluation: ["score", "manage"],
    help: ["request", "handle"],
    note: ["read", "write"],
    results: ["publish"],
  }),
};

export type Role = keyof typeof roles;
export const ROLE_NAMES = Object.keys(roles) as Role[];
export type Permissions = { [K in keyof typeof statement]?: (typeof statement)[K][number][] };

/** The roles that may enter backstage; `user` (participant) is the only other one. */
export const STAFF_ROLES = ["judge", "mentor", "crew", "admin"] as const satisfies readonly Role[];
export type StaffRole = (typeof STAFF_ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = { user: "Participant", judge: "Judge", mentor: "Mentor", crew: "Crew", admin: "Admin" };

function isRole(value: string): value is Role {
  return Object.hasOwn(roles, value);
}

/** Better Auth stores several roles comma-separated in `user.role`; unknown names are dropped and an empty value means `user`. */
export function parseRoles(value: string | null | undefined): Role[] {
  const parsed = (value ?? "")
    .split(",")
    .map((role) => role.trim())
    .filter(isRole);
  return parsed.length > 0 ? [...new Set(parsed)] : ["user"];
}

/** The stored roles, plus admin for accounts in `ADMIN_USER_IDS` (which then no longer count as participants). */
export function effectiveRoles(stored: string | null | undefined, userId: string, adminIds: readonly string[]): Role[] {
  const parsed = parseRoles(stored);
  if (!adminIds.includes(userId)) return parsed;
  const staff = parsed.filter((role) => role !== "user");
  return staff.includes("admin") ? staff : [...staff, "admin"];
}

export function isStaff(userRoles: readonly Role[]): boolean {
  return userRoles.some((role) => (STAFF_ROLES as readonly Role[]).includes(role));
}

/** Where a staff member lands: admins and crew on Now, judges on their scoring queue, mentors on Teams. */
export function homeFor(userRoles: readonly Role[]): string {
  if (userRoles.includes("admin") || userRoles.includes("crew")) return "/backstage";
  if (userRoles.includes("judge")) return "/backstage/judging";
  if (userRoles.includes("mentor")) return "/backstage/admin/submissions";
  return "/backstage";
}

/** Judges with no other staff role: they spend the event on Scoring, so phones offer sign-out there without the sidebar. */
export function isJudgeOnly(userRoles: readonly Role[]): boolean {
  return userRoles.includes("judge") && STAFF_ROLES.every((role) => role === "judge" || !userRoles.includes(role));
}

/** True when any of the roles grants every requested action, the same rule as the admin plugin's own check. */
export function rolesAllow(userRoles: readonly Role[], permissions: Permissions): boolean {
  return userRoles.some((role) => roles[role].authorize(permissions).success);
}

/** Staff roles when there are any, since every account is also a participant by default. */
export function roleLabel(userRoles: readonly Role[]): string {
  const staff = userRoles.filter((role) => role !== "user");
  return (staff.length > 0 ? staff : userRoles).map((role) => ROLE_LABELS[role]).join(" · ");
}

/**
 * The staff roles an admin may preview Backstage as: the other staff roles, each only if one of the account's own roles
 * already holds every permission it has, so a preview only ever narrows. Nobody else may preview.
 */
export function previewableRoles(actual: readonly Role[]): StaffRole[] {
  if (!actual.includes("admin")) return [];
  return STAFF_ROLES.filter((role) => role !== "admin" && actual.some((own) => roles[own].authorize(roles[role].statements).success));
}

/** The role to preview as, if `requested` names one the account may preview; null means its own view. */
export function previewRole(actual: readonly Role[], requested: string | null | undefined): StaffRole | null {
  return previewableRoles(actual).find((role) => role === requested) ?? null;
}
