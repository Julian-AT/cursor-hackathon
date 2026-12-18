import { describe, expect, it } from "vitest";
import type { RankRow } from "@/lib/judging/ranking";
import { buildResults, finalAssignments, type ResultTeam, resultsFingerprint, revealSteps, topPerTrack } from "@/lib/judging/results";

const row = (submissionId: string, rank: number | null, average: number | null = rank === null ? null : 100 - rank): RankRow => ({
  submissionId,
  done: rank === null ? 0 : 2,
  assigned: 2,
  average,
  rank,
});

describe("topPerTrack", () => {
  it("takes the top n of each track, keeps ties and skips unranked teams", () => {
    const ranks = {
      X: [row("x1", 1), row("x2", 2), row("x3", 2), row("x4", 4)],
      Y: [row("y1", 1), row("y2", null)],
    };
    expect(topPerTrack(ranks, 2)).toEqual(["x1", "x2", "x3", "y1"]);
    expect(topPerTrack(ranks, 0)).toEqual([]);
  });
});

describe("finalAssignments", () => {
  it("pairs every judge with every finalist except their own team", () => {
    const judges = [
      { id: "a", githubLogin: null },
      { id: "b", githubLogin: "lead-t2" },
    ];
    const teams = [
      { id: "t1", submitterId: "s1", submitterLogin: "lead-t1", teammates: [] },
      { id: "t2", submitterId: "s2", submitterLogin: "lead-t2", teammates: [] },
    ];
    expect(finalAssignments(judges, teams)).toEqual([
      { judgeId: "a", submissionId: "t1" },
      { judgeId: "a", submissionId: "t2" },
      { judgeId: "b", submissionId: "t1" },
    ]);
  });
});

describe("buildResults", () => {
  const team = (id: string, track: string): ResultTeam => ({ submissionId: id, name: `Team ${id}`, repoFullName: `org/${id}`, track, members: [`lead-${id}`] });
  const teams = [team("x1", "X"), team("x2", "X"), team("y1", "Y"), team("y2", "Y")];
  const now = new Date("2026-12-18T20:30:00Z");

  it("names each track's winners (ties share the win) and the overall places from the final", () => {
    const results = buildResults({
      teams,
      tracks: ["X", "Y", "Z"],
      trackRanks: { X: [row("x1", 1), row("x2", 1)], Y: [row("y1", 1), row("y2", 2)] },
      finalRank: [row("y1", 1), row("x2", 2), row("x1", 3), row("y2", null)],
      places: 2,
      now,
    });
    expect(results).toEqual({
      publishedAt: "2026-12-18T20:30:00.000Z",
      overall: [
        { place: 1, team: teams[2] },
        { place: 2, team: teams[1] },
      ],
      tracks: [
        { track: "X", winners: [teams[0], teams[1]] },
        { track: "Y", winners: [teams[2]] },
        { track: "Z", winners: [] },
      ],
    });
  });

  it("has no overall places before the final is scored", () => {
    const results = buildResults({ teams, tracks: ["X"], trackRanks: { X: [row("x1", 1)] }, finalRank: [], places: 3, now });
    expect(results.overall).toEqual([]);
  });
});

describe("revealSteps", () => {
  const team = (id: string): ResultTeam => ({ submissionId: id, name: id, repoFullName: `o/${id}`, track: "X", members: [id] });
  const results = {
    publishedAt: "2026-12-18T20:00:00+01:00",
    overall: [
      { place: 1, team: team("gold") },
      { place: 2, team: team("silver-a") },
      { place: 2, team: team("silver-b") },
      { place: 3, team: team("bronze") },
    ],
    tracks: [
      { track: "Open (1st place only)", winners: [team("biz")] },
      { track: "Crypto challenge", winners: [] },
    ],
  };

  it("reveals the track winners, then third, second and first, ties together", () => {
    expect(revealSteps(results).map((step) => (step.kind === "track" ? `track:${step.track}` : `place:${step.place}:${step.teams.map((t) => t.name).join("+")}`))).toEqual([
      "track:Open (1st place only)",
      "track:Crypto challenge",
      "place:3:bronze",
      "place:2:silver-a+silver-b",
      "place:1:gold",
    ]);
  });
});

describe("resultsFingerprint", () => {
  const team = (id: string): ResultTeam => ({ submissionId: id, name: id, repoFullName: `o/${id}`, track: "X", members: [id] });
  const base = { publishedAt: "a", overall: [{ place: 1, team: team("x") }], tracks: [{ track: "X", winners: [team("x")] }] };

  it("ignores the time and changes with any winner", () => {
    expect(resultsFingerprint({ ...base, publishedAt: "b" })).toBe(resultsFingerprint(base));
    expect(resultsFingerprint({ ...base, overall: [{ place: 1, team: team("y") }] })).not.toBe(resultsFingerprint(base));
    // What the room saw includes names and members, not only who won.
    expect(resultsFingerprint({ ...base, overall: [{ place: 1, team: { ...team("x"), name: "Renamed" } }] })).not.toBe(resultsFingerprint(base));
    expect(resultsFingerprint({ ...base, tracks: [{ track: "X", winners: [{ ...team("x"), members: ["x", "new"] }] }] })).not.toBe(resultsFingerprint(base));
  });
});
