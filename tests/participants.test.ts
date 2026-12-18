import { describe, expect, it } from "vitest";
import {
  buildParticipants,
  filterParticipants,
  type ParticipantTeamRow,
  type ParticipantUserRow,
  parseParticipantFilters,
  participantStats,
  participantsCsvRows,
} from "@/lib/participants";

function person(id: string, overrides: Partial<ParticipantUserRow> = {}): ParticipantUserRow {
  return { id, name: id.toUpperCase(), email: `${id}@test`, role: null, hasGithub: true, signedInNow: false, ...overrides };
}

function team(id: string, submitterId: string, submitterLogin: string, teammates: unknown = [], overrides: Partial<ParticipantTeamRow> = {}): ParticipantTeamRow {
  return { id, name: `Team ${id}`, track: "Open (1st place only)", status: "submitted", submitterId, submitterLogin, teammates, ...overrides };
}

describe("buildParticipants", () => {
  it("lists submitters with their login and teammates by handle, deduped and without the submitter's own handle", () => {
    const rows = buildParticipants([person("ann")], [team("t1", "ann", "ann-gh", ["@Bob", "bob", "ANN-GH", " cat ", 7])], []);
    expect(rows.map((r) => [r.key, r.login, r.teamRole, r.source])).toEqual([
      ["ann", "ann-gh", "submitter", "account"],
      ["handle:bob", "Bob", "teammate", "handle"],
      ["handle:cat", "cat", "teammate", "handle"],
    ]);
    expect(rows[0].team?.size).toBe(3);
  });

  it("leaves out staff, env admins, and staff listed as someone's teammate", () => {
    const users = [person("ann"), person("judge", { role: "judge" }), person("boss"), person("ex", { role: "user" })];
    const teams = [team("t1", "ann", "ann", ["judge-gh", "boss-gh", "ex-gh"]), team("t2", "boss", "boss-gh", ["dan"])];
    const rows = buildParticipants(users, teams, ["boss"], [
      { userId: "judge", login: "Judge-GH" },
      { userId: "ex", login: "ex-gh" },
    ]);
    // "ex" lost staff access: listed again, and twice, since a teammate handle only matches submitters.
    expect(rows.map((r) => r.key)).toEqual(["ann", "handle:ex-gh", "handle:dan", "ex"]);
  });

  it("matches a teammate handle to the account that submitted another team", () => {
    const users = [person("ann", { signedInNow: true }), person("bob")];
    const rows = buildParticipants(users, [team("t1", "ann", "ann-gh"), team("t2", "bob", "bob-gh", ["Ann-GH"])], []);
    const ann = rows.filter((r) => r.key === "ann");
    expect(ann.map((r) => [r.team?.id, r.teamRole, r.email, r.signedInNow])).toEqual([
      ["t1", "submitter", "ann@test", true],
      ["t2", "teammate", "ann@test", true],
    ]);
  });

  it("keeps GitHub accounts without a team and drops accounts with neither GitHub nor a team", () => {
    const rows = buildParticipants([person("solo"), person("magic", { hasGithub: false }), person("seed", { hasGithub: false })], [team("t1", "seed", "seed")], []);
    expect(rows.map((r) => [r.key, r.team?.id ?? null])).toEqual([
      ["seed", "t1"],
      ["solo", null],
    ]);
  });
});

describe("filters and stats", () => {
  const users = [person("ann", { signedInNow: true }), person("bob"), person("idle", { email: "secret@x.test" })];
  const teams = [team("t1", "ann", "ann", ["cat"]), team("t2", "bob", "bob", [], { status: "draft", track: "Crypto challenge", name: "Bobcoin" })];
  const rows = buildParticipants(users, teams, []);

  it("parses only known values from the URL", () => {
    expect(parseParticipantFilters({ q: "  x ", track: "Crypto challenge", status: "none" })).toEqual({ q: "x", track: "Crypto challenge", status: "none" });
    expect(parseParticipantFilters({ track: "Mars", status: "gone", q: ["a"] })).toEqual({ q: "", track: null, status: null });
  });

  it("searches name, login and team name but never email", () => {
    const keys = (q: string) => filterParticipants(rows, { q, track: null, status: null }).map((r) => r.key);
    expect(keys("bobcoin")).toEqual(["bob"]);
    expect(keys("CAT")).toEqual(["handle:cat"]);
    expect(keys("secret")).toEqual([]);
  });

  it("filters by track and status, with 'none' for people without a team", () => {
    expect(filterParticipants(rows, { q: "", track: "Crypto challenge", status: null }).map((r) => r.key)).toEqual(["bob"]);
    expect(filterParticipants(rows, { q: "", track: null, status: "none" }).map((r) => r.key)).toEqual(["idle"]);
    expect(filterParticipants(rows, { q: "", track: null, status: "submitted" }).map((r) => r.key)).toEqual(["ann", "handle:cat"]);
  });

  it("counts distinct people and teams, solo builders and who is signed in", () => {
    expect(participantStats(rows)).toEqual({ participants: 4, teams: 2, solo: 1, signedInNow: 1 });
    const twice = buildParticipants([person("ann"), person("bob")], [team("t1", "ann", "ann"), team("t2", "bob", "bob", ["ann"])], []);
    expect(participantStats(twice)).toEqual({ participants: 2, teams: 2, solo: 0, signedInNow: 0 });
  });

  it("exports one CSV row per person and team", () => {
    const [header, ...body] = participantsCsvRows(rows);
    expect(header).toContain("email");
    expect(body).toHaveLength(rows.length);
    expect(body[2]).toEqual([null, "cat", null, "Team t1", "Open (1st place only)", "teammate", "Handed in", "listed by handle", "no", null, "t1"]);
  });
});
