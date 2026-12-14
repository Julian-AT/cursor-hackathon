import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { account, session, staffProfile, submission, user } from "@/db/schema";
import { SUBMISSION_NAME, SUBMISSION_TRACK } from "@/lib/admin/queries";
import { isTrack, type Track } from "@/lib/admin/submissions";
import { teammatesOf } from "@/lib/judging/conflict";
import { effectiveRoles, isStaff } from "@/lib/roles";

export interface ParticipantUserRow {
  id: string;
  name: string;
  email: string;
  role: string | null;
  hasGithub: boolean;
  signedInNow: boolean;
}

export interface ParticipantTeamRow {
  id: string;
  name: string | null;
  track: string | null;
  status: "draft" | "submitted";
  submitterId: string;
  submitterLogin: string;
  /** `payload.fixed.teammates` as stored. */
  teammates: unknown;
}

export interface ParticipantTeam {
  id: string;
  name: string | null;
  track: string | null;
  status: "draft" | "submitted";
  /** People on the team after removing the submitter's own handle and duplicates. */
  size: number;
}

/** One person on one team (or on none); someone listed on two teams has two rows with the same `key`. */
export interface Participant {
  /** The account id, or `handle:<login>` for a teammate known only by handle. */
  key: string;
  userId: string | null;
  name: string | null;
  login: string | null;
  email: string | null;
  team: ParticipantTeam | null;
  teamRole: "submitter" | "teammate" | null;
  /**
   * `account`: has an account here. `handle`: listed as a teammate by GitHub handle with no matching account. Logins are
   * only known for submitters, so a teammate who signed in without submitting still shows as `handle`.
   */
  source: "account" | "handle";
  signedInNow: boolean;
}

/**
 * Participants are non-staff accounts that signed in with GitHub or own a submission, plus teammates listed by handle.
 * Staff are left out, also when listed as someone's teammate (matched by their submitter login or the GitHub login on
 * their staff profile, `githubLogins`).
 */
export function buildParticipants(
  users: readonly ParticipantUserRow[],
  teams: readonly ParticipantTeamRow[],
  adminIds: readonly string[],
  githubLogins: readonly { userId: string; login: string | null }[] = [],
): Participant[] {
  const staffIds = new Set(users.filter((u) => isStaff(effectiveRoles(u.role, u.id, adminIds))).map((u) => u.id));
  const byId = new Map(users.map((u) => [u.id, u]));
  const ownTeam = new Map(teams.map((team) => [team.submitterId, team]));
  const loginOwner = new Map(teams.map((team) => [team.submitterLogin.toLowerCase(), team.submitterId]));
  const staffHandles = new Set(
    [...githubLogins.map((p) => ({ id: p.userId, login: p.login })), ...teams.map((team) => ({ id: team.submitterId, login: team.submitterLogin }))].flatMap(
      (entry) => (entry.login && staffIds.has(entry.id) ? [entry.login.toLowerCase()] : []),
    ),
  );

  const mates = new Map(
    teams.map((team) => {
      const own = team.submitterLogin.toLowerCase();
      const seen = new Map<string, string>();
      for (const handle of teammatesOf(team.teammates)) {
        const trimmed = handle.trim().replace(/^@/, "");
        const lower = trimmed.toLowerCase();
        if (trimmed && lower !== own && !seen.has(lower)) seen.set(lower, trimmed);
      }
      return [team.id, [...seen.values()]];
    }),
  );
  const teamOf = (team: ParticipantTeamRow): ParticipantTeam => ({
    id: team.id,
    name: team.name,
    track: team.track,
    status: team.status,
    size: 1 + (mates.get(team.id)?.length ?? 0),
  });

  const rows: Participant[] = [];
  for (const u of users) {
    if (staffIds.has(u.id)) continue;
    const team = ownTeam.get(u.id);
    if (!u.hasGithub && !team) continue;
    rows.push({
      key: u.id,
      userId: u.id,
      name: u.name,
      login: team?.submitterLogin ?? null,
      email: u.email,
      team: team ? teamOf(team) : null,
      teamRole: team ? "submitter" : null,
      source: "account",
      signedInNow: u.signedInNow,
    });
  }
  for (const team of teams) {
    for (const handle of mates.get(team.id) ?? []) {
      const lower = handle.toLowerCase();
      if (staffHandles.has(lower)) continue;
      const ownerId = loginOwner.get(lower);
      const known = ownerId ? byId.get(ownerId) : undefined;
      rows.push({
        key: known ? known.id : `handle:${lower}`,
        userId: known?.id ?? null,
        name: known?.name ?? null,
        login: handle,
        email: known?.email ?? null,
        team: teamOf(team),
        teamRole: "teammate",
        source: known ? "account" : "handle",
        signedInNow: known?.signedInNow ?? false,
      });
    }
  }
  return rows.sort(compareParticipants);
}

function compareParticipants(a: Participant, b: Participant): number {
  if (!a.team !== !b.team) return a.team ? -1 : 1;
  const team = (a.team?.name ?? "").localeCompare(b.team?.name ?? "", "en", { sensitivity: "base" }) || (a.team?.id ?? "").localeCompare(b.team?.id ?? "");
  if (team) return team;
  if (a.teamRole !== b.teamRole) return a.teamRole === "submitter" ? -1 : 1;
  return (a.name ?? a.login ?? "").localeCompare(b.name ?? b.login ?? "", "en", { sensitivity: "base" });
}

export const PARTICIPANT_STATUSES = ["submitted", "draft", "none"] as const;
export type ParticipantStatus = (typeof PARTICIPANT_STATUSES)[number];

export interface ParticipantFilters {
  q: string;
  track: Track | null;
  status: ParticipantStatus | null;
}

type SearchParams = Record<string, string | string[] | undefined>;

function single(value: string | string[] | undefined): string {
  return typeof value === "string" ? value : "";
}

/** Search, track and status from the URL; anything unknown means "no filter". */
export function parseParticipantFilters(params: SearchParams): ParticipantFilters {
  const track = single(params.track);
  const status = single(params.status);
  return {
    q: single(params.q).trim().slice(0, 100),
    track: isTrack(track) ? track : null,
    status: (PARTICIPANT_STATUSES as readonly string[]).includes(status) ? (status as ParticipantStatus) : null,
  };
}

export function participantStatus(row: Participant): ParticipantStatus {
  return row.team?.status ?? "none";
}

/** Matches name, GitHub login and team name, never email, so non-admins can't probe addresses through search. */
export function filterParticipants(rows: readonly Participant[], filters: ParticipantFilters): Participant[] {
  const words = filters.q.toLowerCase().split(/\s+/).filter(Boolean);
  return rows.filter((row) => {
    if (filters.track && row.team?.track !== filters.track) return false;
    if (filters.status && participantStatus(row) !== filters.status) return false;
    const haystack = `${row.name ?? ""} ${row.login ?? ""} ${row.team?.name ?? ""}`.toLowerCase();
    return words.every((word) => haystack.includes(word));
  });
}

export interface ParticipantStats {
  participants: number;
  teams: number;
  solo: number;
  signedInNow: number;
}

/** Distinct people and teams in the rows; solo builders are people whose only team has no teammates. */
export function participantStats(rows: readonly Participant[]): ParticipantStats {
  const people = new Map<string, Participant[]>();
  for (const row of rows) people.set(row.key, [...(people.get(row.key) ?? []), row]);
  const groups = [...people.values()];
  return {
    participants: people.size,
    teams: new Set(rows.flatMap((row) => (row.team ? [row.team.id] : []))).size,
    solo: groups.filter((group) => group.length === 1 && group[0].team?.size === 1).length,
    signedInNow: groups.filter((group) => group.some((row) => row.signedInNow)).length,
  };
}

export const STATUS_LABELS: Record<ParticipantStatus, string> = { submitted: "Handed in", draft: "Draft", none: "No team" };

/** The CSV for admins: one row per person and team, as on the page. */
export function participantsCsvRows(rows: readonly Participant[]): (string | number | null)[][] {
  return [
    ["name", "github_login", "email", "team", "track", "team_role", "team_status", "account", "signed_in_now", "user_id", "submission_id"],
    ...rows.map((row) => [
      row.name,
      row.login,
      row.email,
      row.team?.name ?? null,
      row.team?.track ?? null,
      row.teamRole,
      STATUS_LABELS[participantStatus(row)],
      row.source === "account" ? "yes" : "listed by handle",
      row.signedInNow ? "yes" : "no",
      row.userId,
      row.team?.id ?? null,
    ]),
  ];
}

/** Everyone the participants list needs, straight from the database; `buildParticipants` does the rest. */
export async function loadParticipants(adminIds: readonly string[]): Promise<Participant[]> {
  const [users, github, live, teams, profiles] = await Promise.all([
    db.select({ id: user.id, name: user.name, email: user.email, role: user.role }).from(user),
    db.selectDistinct({ userId: account.userId }).from(account).where(eq(account.providerId, "github")),
    // Sessions are deleted on sign-out and expire after 7 days, so this means "signed in now".
    db
      .selectDistinct({ userId: session.userId })
      .from(session)
      .where(sql`${session.expiresAt} > (now() at time zone 'utc')`),
    db
      .select({
        id: submission.id,
        name: SUBMISSION_NAME,
        track: SUBMISSION_TRACK,
        status: submission.status,
        submitterId: submission.submitterId,
        submitterLogin: submission.submitterLogin,
        teammates: sql<unknown>`${submission.payload}->'fixed'->'teammates'`,
      })
      .from(submission),
    db.select({ userId: staffProfile.userId, login: staffProfile.githubLogin }).from(staffProfile),
  ]);
  const withGithub = new Set(github.map((row) => row.userId));
  const signedIn = new Set(live.map((row) => row.userId));
  const rows = users.map((u) => ({ ...u, hasGithub: withGithub.has(u.id), signedInNow: signedIn.has(u.id) }));
  return buildParticipants(rows, teams, adminIds, profiles);
}
