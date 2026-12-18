import { describe, expect, it } from "vitest";
import {
  comparisonsRevealed,
  FIELD_MIN_JUDGES,
  FIELD_MIN_SCORES,
  fieldVisible,
  myScoredTeams,
  myStats,
  pickRound,
  type StatsEvaluation,
  statsRounds,
} from "@/lib/judging/my-stats";

const now = new Date("2026-12-18T19:00:00+01:00");
const MIN = 60_000;
const all = (score: number) => ({ agent: score, impact: score, cursor: score, creativity: score, demo: score });

let serial = 0;
function e(judgeId: string, submissionId: string, status: StatsEvaluation["status"], score = 5, minutesAgo = 5): StatsEvaluation {
  serial += 1;
  return {
    id: `ev-${serial}`,
    judgeId,
    submissionId,
    teamName: `Team ${submissionId}`,
    track: "Open (1st place only)",
    status,
    scores: status === "assigned" ? {} : all(score),
    finalizedAt: status === "final" ? new Date(now.getTime() - minutesAgo * MIN) : null,
  };
}

/** `n` final scores spread over `judges` judges, none of them "me". */
const field = (n: number, judges: number, score = 6) => Array.from({ length: n }, (_, i) => e(`j${(i % judges) + 1}`, `t${i}`, "final", score, 600));

describe("fieldVisible", () => {
  it(`needs ${FIELD_MIN_SCORES} final scores from ${FIELD_MIN_JUDGES} judges`, () => {
    expect(fieldVisible(field(5, 3), "me")).toBe(true);
  });

  it("stays hidden with one score too few", () => {
    expect(fieldVisible(field(4, 3), "me")).toBe(false);
  });

  it("stays hidden with enough scores from too few judges", () => {
    expect(fieldVisible(field(10, 2), "me")).toBe(false);
  });

  it("counts only final scores", () => {
    expect(fieldVisible([...field(4, 3), e("j4", "x", "draft", 7), e("j5", "y", "assigned")], "me")).toBe(false);
  });

  it("doesn't count the viewer's own finals, so two other judges never unlock the field", () => {
    expect(fieldVisible([...field(3, 2), e("me", "a", "final"), e("me", "b", "final")], "me")).toBe(false);
    expect(fieldVisible([...field(5, 3), e("me", "a", "final")], "me")).toBe(true);
  });
});

describe("comparisonsRevealed", () => {
  it("is hidden while judging is open", () => {
    expect(comparisonsRevealed({ judgingOpen: true, judgingStartedAt: "2026-12-18T18:00:00Z" })).toBe(false);
  });

  it("is hidden before judging ever opened", () => {
    expect(comparisonsRevealed({ judgingOpen: false, judgingStartedAt: null })).toBe(false);
  });

  it("shows once judging has run and closed", () => {
    expect(comparisonsRevealed({ judgingOpen: false, judgingStartedAt: "2026-12-18T18:00:00Z" })).toBe(true);
  });
});

describe("statsRounds and pickRound", () => {
  it("offers the final only once it started and the judge is in it", () => {
    expect(statsRounds(["track", "final"], false)).toEqual(["track"]);
    expect(statsRounds(["track"], true)).toEqual(["track"]);
    expect(statsRounds(["track", "final"], true)).toEqual(["track", "final"]);
  });

  it("opens on the final when there is one, and honours a valid request", () => {
    expect(pickRound(undefined, ["track", "final"])).toBe("final");
    expect(pickRound("track", ["track", "final"])).toBe("track");
    expect(pickRound("final", ["track"])).toBe("track");
    expect(pickRound(["final"], ["track"])).toBe("track");
  });
});

describe("myStats", () => {
  it("counts my teams and leaves other judges' out", () => {
    const stats = myStats([e("me", "a", "final", 8), e("me", "b", "draft", 4), e("me", "c", "assigned"), e("j1", "a", "final", 2)], "me", now, true);
    expect(stats).toMatchObject({ assigned: 3, done: 1, open: 2, mean: 80, sd: null });
  });

  it("gives the population standard deviation of my weighted scores", () => {
    const stats = myStats([e("me", "a", "final", 6), e("me", "b", "final", 8)], "me", now, true);
    expect(stats.mean).toBe(70);
    expect(stats.sd).toBeCloseTo(10);
  });

  it("hides every field number below the threshold", () => {
    const stats = myStats([...field(2, 2, 3), e("me", "a", "final", 8), e("me", "b", "final", 6)], "me", now, true);
    expect(stats.fieldMean).toBeNull();
    expect(stats.distribution.every((row) => !("field" in row))).toBe(true);
    expect(stats.criteria.every((row) => !("field" in row))).toBe(true);
  });

  it("compares with the whole round, mine included, once visible", () => {
    const stats = myStats([...field(5, 3, 4), e("me", "a", "final", 9)], "me", now, true);
    expect(stats.fieldMean).toBeCloseTo((5 * 40 + 90) / 6);
    expect(stats.criteria[0]).toEqual({ criterion: "Agent capability", mine: 9, field: 4.8 });
  });

  it("gives score shares per bin so a few scores compare with many", () => {
    const stats = myStats([...field(6, 3, 6), e("me", "a", "final", 9), e("me", "b", "final", 6)], "me", now, true);
    expect(stats.distribution.find((row) => row.range === "60–69")).toEqual({ range: "60–69", mine: 50, field: 88 });
    expect(stats.distribution.find((row) => row.range === "90–100")).toEqual({ range: "90–100", mine: 50, field: 13 });
  });

  it("counts my finals in the last hour and estimates the rest at that pace", () => {
    const rows = [e("me", "a", "final", 5, 10), e("me", "b", "final", 5, 50), e("me", "c", "final", 5, 70), e("me", "d", "assigned"), e("me", "f", "draft", 5)];
    const stats = myStats(rows, "me", now, true);
    expect(stats.perHour).toBe(2);
    expect(stats.etaMinutes).toBe(60);
  });

  it("gives no estimate without recent finals, without open teams, or once scoring is closed", () => {
    expect(myStats([e("me", "a", "final", 5, 90), e("me", "b", "assigned")], "me", now, true).etaMinutes).toBeNull();
    expect(myStats([e("me", "a", "final", 5, 10)], "me", now, true).etaMinutes).toBeNull();
    expect(myStats([e("me", "a", "final", 5, 10), e("me", "b", "assigned")], "me", now, false).etaMinutes).toBeNull();
  });

  it("draws my finals as a running total over their own time range", () => {
    const stats = myStats([e("me", "a", "final", 5, 50), e("me", "b", "final", 5, 20), e("j1", "c", "final", 5, 1)], "me", now, true);
    expect(stats.timeline.at(-1)).toEqual({ label: "18:40", n: 2 });
    expect(myStats([e("me", "a", "assigned")], "me", now, true).timeline).toEqual([]);
  });
});

describe("myScoredTeams", () => {
  const rows = [
    e("me", "a", "final", 8),
    e("j1", "a", "final", 6),
    e("me", "b", "final", 5),
    e("j1", "b", "final", 7),
    e("j2", "b", "final", 9),
    e("me", "c", "final", 6),
    e("j1", "c", "final", 6),
    e("me", "d", "final", 7),
    e("j1", "d", "draft", 2),
    e("me", "f", "draft", 9),
  ];

  it("lists only my finals, highest first", () => {
    expect(myScoredTeams(rows, "me", false).map((team) => [team.teamName, team.score])).toEqual([
      ["Team a", 80],
      ["Team d", 70],
      ["Team c", 60],
      ["Team b", 50],
    ]);
  });

  it("hides every comparison until revealed", () => {
    expect(myScoredTeams(rows, "me", false).every((team) => team.versus === null)).toBe(true);
  });

  it("gives only the direction against the team's other final judges once revealed", () => {
    const teams = Object.fromEntries(myScoredTeams(rows, "me", true).map((team) => [team.teamName, team]));
    expect(teams["Team a"]).toEqual({ id: expect.any(String), teamName: "Team a", track: "Open (1st place only)", score: 80, versus: "higher" });
    expect(teams["Team b"].versus).toBe("lower");
    expect(teams["Team c"].versus).toBe("in line");
    expect(teams["Team d"].versus).toBeNull();
  });

  it("calls a gap of exactly the limit in line", () => {
    const close = [e("me", "a", "final", 6), { ...e("j1", "a", "final"), scores: { agent: 6, impact: 6, cursor: 4, creativity: 6, demo: 6 } }];
    expect(myScoredTeams(close, "me", true)[0].versus).toBe("in line");
  });
});
