import { describe, expect, it } from "vitest";
import { matchScore, pageEntries, type PaletteEntry, searchPalette, staffEntries, teamEntries } from "@/components/dashboard/command/search";
import { type Role, rolesAllow } from "@/lib/roles";

const PAGES = pageEntries([
  { href: "/backstage", label: "Now", group: "Overview" },
  { href: "/backstage/admin/submissions", label: "All teams", group: "Teams" },
  { href: "/backstage/admin/judging", label: "Judging control", group: "Admin" },
  { href: "/backstage/admin/activity", label: "Activity", group: "Admin" },
]);

const TEAMS = teamEntries(
  [
    { id: "t1", name: "Zürich Rail", repoFullName: "anna/rail-bot", track: "Open (1st place only)", submitterLogin: "anna-dev", tableLabel: "12" },
    { id: "t2", name: null, repoFullName: "ben/untitled", track: null, submitterLogin: "benb", tableLabel: null },
    { id: "t3", name: "Acme Judging Helper", repoFullName: "carla/acme", track: null, submitterLogin: "carla", tableLabel: null },
  ],
  true,
);

const STAFF = staffEntries([{ id: "u1", name: "Dora Judge", email: "dora@example.com", roles: ["judge", "mentor"] }]);

const labels = (entries: PaletteEntry[]) => entries.map((entry) => entry.label);

describe("entries", () => {
  it("links teams to their detail page, or to the filtered list without submission access", () => {
    expect(TEAMS[0]).toMatchObject({ group: "Teams", label: "Zürich Rail", hint: "Table 12 · Open · anna/rail-bot", href: "/backstage/admin/submissions/t1" });
    expect(TEAMS[1]).toMatchObject({ label: "ben/untitled", hint: "ben/untitled" });
    const [crewView] = teamEntries([{ id: "t1", name: "X", repoFullName: "a/b c", track: null, submitterLogin: "a", tableLabel: null }], false);
    expect(crewView.href).toBe("/backstage/admin/submissions?q=a%2Fb%20c");
  });

  it("links staff to the access list filtered by their email", () => {
    expect(STAFF[0]).toMatchObject({ group: "Staff", hint: "Judge, Mentor · dora@example.com", href: "/backstage/staff/access?q=dora%40example.com" });
  });
});

describe("matchScore", () => {
  const [rail] = TEAMS;

  it("ranks exact, prefix, word prefix, then substring matches on the label above keyword matches", () => {
    const scores = ["zurich rail", "zur", "rail", "ric", "anna-dev", "dev"].map((q) => matchScore(q, rail));
    expect(scores[0]).toBeGreaterThan(0);
    expect(scores[1]).toBe(80);
    expect(scores[2]).toBe(60);
    expect(scores[3]).toBe(40);
    expect(scores[4]).toBe(30);
    expect(scores[5]).toBe(30);
  });

  it("ignores case and accents, and finds repo, login, track and table", () => {
    expect(matchScore("ZÜRICH", rail)).toBeGreaterThan(0);
    expect(matchScore("rail-bot", rail)).toBeGreaterThan(0);
    expect(matchScore("open", rail)).toBeGreaterThan(0);
    expect(matchScore("table 12", rail)).toBeGreaterThan(0);
  });

  it("needs every word to match", () => {
    expect(matchScore("rail acme", rail)).toBe(0);
  });
});

describe("searchPalette", () => {
  const everything = [...PAGES, ...TEAMS, ...STAFF];

  it("lists only the pages, in sidebar order, for an empty query", () => {
    expect(labels(searchPalette("  ", everything))).toEqual(["Now", "All teams", "Judging control", "Activity"]);
  });

  it("groups pages, then teams, then staff, best match first", () => {
    expect(labels(searchPalette("judg", everything))).toEqual(["Judging control", "Acme Judging Helper", "Dora Judge"]);
    expect(labels(searchPalette("a", everything))).toEqual(["Activity", "All teams", "Judging control", "Acme Judging Helper", "Zürich Rail", "Dora Judge"]);
  });

  it("finds staff by email", () => {
    expect(labels(searchPalette("dora@", everything))).toEqual(["Dora Judge"]);
  });

  it("caps each group", () => {
    const many = teamEntries(
      Array.from({ length: 20 }, (_, i) => ({ id: `t${i}`, name: `Team ${i}`, repoFullName: `x/t${i}`, track: null, submitterLogin: "x", tableLabel: null })),
      true,
    );
    expect(searchPalette("team", many)).toHaveLength(8);
    expect(searchPalette("team", many, 3)).toHaveLength(3);
  });

  it("links judges to team pages like admins and mentors, and crew to the filtered list", () => {
    const rail = [{ id: "t1", name: "Rail", repoFullName: "a/rail", track: null, submitterLogin: "a", tableLabel: null }];
    const hrefFor = (role: Role) => teamEntries(rail, rolesAllow([role], { submission: ["read"] }))[0].href;
    for (const role of ["judge", "mentor", "admin"] as const) expect(hrefFor(role), role).toBe("/backstage/admin/submissions/t1");
    expect(hrefFor("crew")).toBe("/backstage/admin/submissions?q=a%2Frail");
  });
});
