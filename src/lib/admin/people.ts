import { isTrack, type Track } from "@/lib/admin/submissions";
import { ROLE_NAMES, type Role, STAFF_ROLES, type StaffRole } from "@/lib/roles";

export interface StaffInput {
  email: string;
  name: string;
  roles: StaffRole[];
  tracks: Track[];
  githubLogin: string | null;
}

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const GITHUB_LOGIN = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;

/** A list of strings, or null for anything else, so malformed input never reads as a deliberate "none". */
function strings(value: unknown): string[] | null {
  return Array.isArray(value) && value.every((item) => typeof item === "string") ? value : null;
}

/** Staff roles, tracks and GitHub login from a form, without the email and name (for editing an existing account). */
export function parseAccess(roles: unknown, tracks: unknown, githubLogin: unknown): Parsed<Pick<StaffInput, "roles" | "tracks" | "githubLogin">> {
  const roleList = strings(roles);
  if (!roleList || roleList.some((role) => !ROLE_NAMES.includes(role as Role))) return { ok: false, error: "Unknown role." };
  const roleNames = [...new Set(roleList)];
  const trackList = strings(tracks);
  if (!trackList || !trackList.every(isTrack)) return { ok: false, error: "Unknown track." };
  const trackNames = [...new Set(trackList)];
  const login = typeof githubLogin === "string" ? githubLogin.trim().replace(/^@/, "") : "";
  if (login && !GITHUB_LOGIN.test(login)) return { ok: false, error: "That isn't a GitHub username." };
  const staff = STAFF_ROLES.filter((role) => roleNames.includes(role));
  return { ok: true, value: { roles: staff, tracks: trackNames, githubLogin: login || null } };
}

/** An admin's staff invite: a valid email (lowercased, as Better Auth stores it), a name, at least one staff role. */
export function parseStaffInput(input: unknown): Parsed<StaffInput> {
  const raw = (typeof input === "object" && input !== null ? input : {}) as Record<string, unknown>;
  const email = typeof raw.email === "string" ? raw.email.trim().toLowerCase() : "";
  if (!EMAIL.test(email) || email.length > 200) return { ok: false, error: "Enter a valid email." };
  const name = typeof raw.name === "string" ? raw.name.replace(/\s+/g, " ").trim() : "";
  if (!name || name.length > 80) return { ok: false, error: "Enter a name." };
  const access = parseAccess(raw.roles, raw.tracks, raw.githubLogin);
  if (!access.ok) return access;
  if (access.value.roles.length === 0) return { ok: false, error: "Pick at least one role." };
  return { ok: true, value: { email, name, ...access.value } };
}

/** What goes into `user.role`: the staff roles, or participant when none is left. */
export function storedRoles(roles: readonly StaffRole[]): Role[] {
  const staff = STAFF_ROLES.filter((role) => roles.includes(role));
  return staff.length > 0 ? staff : ["user"];
}
