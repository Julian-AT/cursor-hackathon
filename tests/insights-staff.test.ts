import { describe, expect, it } from "vitest";
import { type StaffPerson, staffByRole, staffRolesOf, trackCoverage } from "@/lib/insights/staff";

const person = (id: string, role: string | null, tracks: string[] = [], signedIn = false): StaffPerson => ({
  id,
  role,
  tracks,
  lastSignIn: signedIn ? new Date("2026-12-18T09:00:00Z") : null,
});

describe("staffRolesOf", () => {
  it("keeps staff roles only and adds admin for configured ids", () => {
    expect(staffRolesOf(person("a", "judge,user"), [])).toEqual(["judge"]);
    expect(staffRolesOf(person("b", "mentor"), ["b"])).toEqual(["mentor", "admin"]);
    expect(staffRolesOf(person("c", null), [])).toEqual([]);
  });
});

describe("staffByRole", () => {
  it("counts holders and signed-in holders per role, people with two roles in both", () => {
    const rows = staffByRole([person("a", "judge,mentor", [], true), person("b", "judge"), person("c", "crew", [], true)], []);
    expect(rows).toEqual([
      { role: "Judges", people: 2, signedIn: 1 },
      { role: "Mentors", people: 1, signedIn: 1 },
      { role: "Crew", people: 1, signedIn: 1 },
      { role: "Admins", people: 0, signedIn: 0 },
    ]);
  });
});

describe("trackCoverage", () => {
  const teams = [{ track: "Open (1st place only)" }, { track: "Open (1st place only)" }, { track: "Open (1st place only)" }, { track: "Crypto challenge" }, { track: null }];

  it("counts track judges plus every-track judges against the teams in each track", () => {
    const rows = trackCoverage([person("a", "judge"), person("b", "judge", ["Open (1st place only)"]), person("c", "mentor", ["Crypto challenge"])], teams, []);
    const business = rows.find((row) => row.track === "Open");
    const web3 = rows.find((row) => row.track === "Crypto");
    expect(business).toEqual({ track: "Open", teams: 3, judges: 2, mentors: 0, teamsPerJudge: 1.5 });
    expect(web3).toEqual({ track: "Crypto", teams: 1, judges: 1, mentors: 1, teamsPerJudge: 1 });
  });

  it("has no ratio for a track without judges", () => {
    expect(trackCoverage([], teams, [])[0]).toMatchObject({ judges: 0, teamsPerJudge: null });
  });
});
