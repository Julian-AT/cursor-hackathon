import { describe, expect, it } from "vitest";
import { cleanScores, CRITERIA, isComplete, scorePercent } from "@/lib/judging/criteria";
import { hasConflict } from "@/lib/judging/conflict";
import { distribute, type JudgeInput, type TeamInput } from "@/lib/judging/distribute";
import { calibration, rank, rankByTrack } from "@/lib/judging/ranking";

const allScores = (value: number) => Object.fromEntries(CRITERIA.map((criterion) => [criterion.id, value]));

describe("criteria", () => {
  it("weights sum to 100", () => {
    expect(CRITERIA.reduce((sum, criterion) => sum + criterion.weight, 0)).toBe(100);
  });

  it("scorePercent is the weighted share of the maximum", () => {
    expect(scorePercent(allScores(10))).toBe(100);
    expect(scorePercent(allScores(1))).toBe(10);
    // Agent capability (30) at 10, everything else at 5: (300 + 70·5) / 1000.
    expect(scorePercent({ ...allScores(5), [CRITERIA[0].id]: 10 })).toBe(65);
  });

  it("is null until every criterion is scored", () => {
    const partial = { [CRITERIA[0].id]: 7 };
    expect(isComplete(partial)).toBe(false);
    expect(scorePercent(partial)).toBeNull();
  });

  it("cleanScores keeps whole numbers from 1 to 10 for known criteria", () => {
    expect(cleanScores({ [CRITERIA[0].id]: 7, [CRITERIA[1].id]: null })).toEqual({ ok: true, value: { [CRITERIA[0].id]: 7 } });
    expect(cleanScores({ [CRITERIA[0].id]: 11 })).toMatchObject({ ok: false });
    expect(cleanScores({ [CRITERIA[0].id]: 2.5 })).toMatchObject({ ok: false });
    expect(cleanScores({ unknown: 3 })).toMatchObject({ ok: false });
    expect(cleanScores("nope")).toMatchObject({ ok: false });
  });
});

describe("hasConflict", () => {
  const team = { submitterId: "u-team", submitterLogin: "Lead-Dev", teammates: ["mate-one", "Mate-Two"] };

  it("flags the judge's own submission", () => {
    expect(hasConflict({ id: "u-team", githubLogin: null }, team)).toBe(true);
  });

  it("flags the judge's GitHub login as submitter or teammate, ignoring case", () => {
    expect(hasConflict({ id: "j", githubLogin: "lead-dev" }, team)).toBe(true);
    expect(hasConflict({ id: "j", githubLogin: "mate-two" }, team)).toBe(true);
  });

  it("lets everyone else judge", () => {
    expect(hasConflict({ id: "j", githubLogin: "someone" }, team)).toBe(false);
    expect(hasConflict({ id: "j", githubLogin: null }, team)).toBe(false);
  });
});

describe("distribute", () => {
  const judge = (id: string, tracks: string[] = [], githubLogin: string | null = null): JudgeInput => ({ id, tracks, githubLogin });
  const team = (id: string, track: string, extra: Partial<TeamInput> = {}): TeamInput => ({
    id,
    track,
    submitterId: `sub-${id}`,
    submitterLogin: `login-${id}`,
    teammates: [],
    ...extra,
  });

  it("gives every team k judges and spreads the load evenly", () => {
    const judges = [judge("a"), judge("b"), judge("c")];
    const teams = [team("t1", "X"), team("t2", "X"), team("t3", "X")];
    const { assignments, short } = distribute({ judges, teams, existing: [], perTeam: 2 });
    expect(short).toEqual([]);
    expect(assignments).toHaveLength(6);
    const load = (id: string) => assignments.filter((a) => a.judgeId === id).length;
    expect([load("a"), load("b"), load("c")]).toEqual([2, 2, 2]);
    for (const t of teams) expect(new Set(assignments.filter((a) => a.submissionId === t.id).map((a) => a.judgeId)).size).toBe(2);
  });

  it("counts existing assignments of judges who aren't eligible for new ones (absent but still judges)", () => {
    const { assignments } = distribute({
      judges: [judge("a"), judge("b")],
      covering: ["a", "b", "away"],
      teams: [team("t1", "X")],
      existing: [{ judgeId: "away", submissionId: "t1" }],
      perTeam: 2,
    });
    expect(assignments).toEqual([{ judgeId: "a", submissionId: "t1" }]);
  });

  it("never gives a team back to a judge who handed it back", () => {
    const { assignments, short } = distribute({
      judges: [judge("a"), judge("b"), judge("c")],
      teams: [team("t1", "X")],
      existing: [{ judgeId: "b", submissionId: "t1" }],
      excluded: [{ judgeId: "a", submissionId: "t1" }],
      perTeam: 2,
    });
    expect(assignments).toEqual([{ judgeId: "c", submissionId: "t1" }]);
    expect(short).toEqual([]);
  });

  it("keeps existing assignments and only fills the gaps", () => {
    const { assignments } = distribute({
      judges: [judge("a"), judge("b")],
      teams: [team("t1", "X")],
      existing: [{ judgeId: "a", submissionId: "t1" }],
      perTeam: 2,
    });
    expect(assignments).toEqual([{ judgeId: "b", submissionId: "t1" }]);
  });

  it("counts existing assignments towards a judge's load", () => {
    const { assignments } = distribute({
      judges: [judge("a"), judge("b")],
      teams: [team("t1", "X"), team("t2", "X")],
      existing: [{ judgeId: "a", submissionId: "t1" }],
      perTeam: 1,
    });
    expect(assignments).toEqual([{ judgeId: "b", submissionId: "t2" }]);
  });

  it("respects judge tracks; no tracks means every track", () => {
    const { assignments } = distribute({
      judges: [judge("web3", ["Y"]), judge("any")],
      teams: [team("t1", "X")],
      existing: [],
      perTeam: 2,
    });
    expect(assignments).toEqual([{ judgeId: "any", submissionId: "t1" }]);
  });

  it("skips conflicts and reports teams it couldn't fill", () => {
    const { assignments, short } = distribute({
      judges: [judge("a", [], "login-t1"), judge("b")],
      teams: [team("t1", "X")],
      existing: [],
      perTeam: 2,
    });
    expect(assignments).toEqual([{ judgeId: "b", submissionId: "t1" }]);
    expect(short).toEqual([{ submissionId: "t1", missing: 1 }]);
  });

  it("is deterministic", () => {
    const input = { judges: [judge("c"), judge("a"), judge("b")], teams: [team("t2", "X"), team("t1", "X")], existing: [], perTeam: 1 };
    expect(distribute(input)).toEqual(distribute(input));
    expect(distribute(input).assignments).toEqual([
      { judgeId: "a", submissionId: "t1" },
      { judgeId: "b", submissionId: "t2" },
    ]);
  });
});

describe("rank", () => {
  const evaluation = (judgeId: string, submissionId: string, value: number | null, status: "assigned" | "draft" | "final" = "final") => ({
    judgeId,
    submissionId,
    status,
    scores: value === null ? {} : allScores(value),
  });

  it("averages final evaluations, ranks ties equally and leaves unscored teams unranked", () => {
    const rows = rank(
      ["t1", "t2", "t3", "t4"],
      [
        evaluation("a", "t1", 8),
        evaluation("b", "t1", 6),
        evaluation("a", "t2", 7),
        evaluation("b", "t2", 7),
        evaluation("a", "t3", 9),
        evaluation("b", "t3", 9, "draft"),
        evaluation("a", "t4", null, "assigned"),
      ],
    );
    expect(rows).toEqual([
      { submissionId: "t3", done: 1, assigned: 2, average: 90, rank: 1 },
      { submissionId: "t1", done: 2, assigned: 2, average: 70, rank: 2 },
      { submissionId: "t2", done: 2, assigned: 2, average: 70, rank: 2 },
      { submissionId: "t4", done: 0, assigned: 1, average: null, rank: null },
    ]);
  });
});

describe("calibration", () => {
  it("gives each judge's mean, spread and count over final evaluations", () => {
    const rows = calibration([
      { judgeId: "a", submissionId: "t1", status: "final" as const, scores: allScores(8) },
      { judgeId: "a", submissionId: "t2", status: "final" as const, scores: allScores(6) },
      { judgeId: "a", submissionId: "t3", status: "draft" as const, scores: allScores(1) },
      { judgeId: "b", submissionId: "t1", status: "final" as const, scores: allScores(5) },
    ]);
    expect(rows).toEqual([
      { judgeId: "a", count: 2, mean: 70, sd: 10 },
      { judgeId: "b", count: 1, mean: 50, sd: 0 },
    ]);
  });
});

describe("rankByTrack", () => {
  it("ranks each track on its own and lists empty tracks", () => {
    const result = rankByTrack(
      ["X", "Y"],
      [
        { id: "t1", track: "X" },
        { id: "t2", track: "X" },
      ],
      [
        { judgeId: "a", submissionId: "t1", status: "final", scores: allScores(5) },
        { judgeId: "a", submissionId: "t2", status: "final", scores: allScores(9) },
      ],
    );
    expect(result.X.map((row) => [row.submissionId, row.rank])).toEqual([
      ["t2", 1],
      ["t1", 2],
    ]);
    expect(result.Y).toEqual([]);
  });
});

describe("review regressions", () => {
  const withAgent = (agent: number) => ({ ...allScores(6), agent });

  it("ranks mathematically equal averages as a tie despite float noise", () => {
    // 54% and 60% average to 57; 57% and 57% too, but the float sum differs in the last bit.
    const rows = rank(
      ["a", "b"],
      [
        { judgeId: "j1", submissionId: "a", status: "final", scores: withAgent(4) },
        { judgeId: "j2", submissionId: "a", status: "final", scores: withAgent(6) },
        { judgeId: "j1", submissionId: "b", status: "final", scores: withAgent(5) },
        { judgeId: "j2", submissionId: "b", status: "final", scores: withAgent(5) },
      ],
    );
    expect(rows.map((row) => row.rank)).toEqual([1, 1]);
  });

  it("doesn't count assignments of judges who are no longer judges", () => {
    const { assignments } = distribute({
      judges: [{ id: "new", tracks: [], githubLogin: null }],
      teams: [{ id: "t1", track: "X", submitterId: "s", submitterLogin: "l", teammates: [] }],
      existing: [{ judgeId: "gone", submissionId: "t1" }],
      perTeam: 1,
    });
    expect(assignments).toEqual([{ judgeId: "new", submissionId: "t1" }]);
  });

  it("refuses scores that aren't a plain object", () => {
    expect(cleanScores(new Map([["agent", 7]]))).toMatchObject({ ok: false });
  });
});
