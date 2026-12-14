import { effectiveRoles, type Role, STAFF_ROLES, type StaffRole } from "@/lib/roles";
import { TRACK_TITLES, trackShort } from "@/lib/tracks";

const PLURAL: Record<StaffRole, string> = { judge: "Judges", mentor: "Mentors", crew: "Crew", admin: "Admins" };

export interface StaffPerson {
  id: string;
  role: string | null;
  /** Empty means every track. */
  tracks: string[] | null;
  lastSignIn: Date | null;
}

/** A person's staff roles, `ADMIN_USER_IDS` included. */
export function staffRolesOf(person: StaffPerson, adminIds: readonly string[]): StaffRole[] {
  const roles: Role[] = effectiveRoles(person.role, person.id, adminIds);
  return STAFF_ROLES.filter((role) => roles.includes(role));
}

/** How many people hold each staff role (someone with two roles counts in both), and how many of them are signed in. */
export function staffByRole(people: readonly StaffPerson[], adminIds: readonly string[]): { role: string; people: number; signedIn: number }[] {
  return STAFF_ROLES.map((role) => {
    const holders = people.filter((person) => staffRolesOf(person, adminIds).includes(role));
    return { role: PLURAL[role], people: holders.length, signedIn: holders.filter((person) => person.lastSignIn !== null).length };
  });
}

export interface TrackCoverage {
  track: string;
  teams: number;
  /** Judges for this track, those on every track included. */
  judges: number;
  mentors: number;
  /** Teams per judge; null without judges. */
  teamsPerJudge: number | null;
}

/** Judges and mentors available per track against the teams in it. Staff without tracks count for every track. */
export function trackCoverage(people: readonly StaffPerson[], teams: readonly { track: string | null }[], adminIds: readonly string[]): TrackCoverage[] {
  const covers = (person: StaffPerson, track: string) => !person.tracks?.length || person.tracks.includes(track);
  return TRACK_TITLES.map((track) => {
    const judges = people.filter((person) => staffRolesOf(person, adminIds).includes("judge") && covers(person, track)).length;
    const mentors = people.filter((person) => staffRolesOf(person, adminIds).includes("mentor") && covers(person, track)).length;
    const inTrack = teams.filter((team) => team.track === track).length;
    return { track: trackShort(track), teams: inTrack, judges, mentors, teamsPerJudge: judges ? Math.round((inTrack / judges) * 10) / 10 : null };
  });
}
