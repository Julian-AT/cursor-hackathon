import { describe, expect, it } from "vitest";
import { coverage, idleJudges, judgeStats, JUDGES_PER_TEAM, pace, type ProgressEvaluation, SPREAD_LIMIT } from "@/lib/judging/progress";

const now = new Date("2026-12-18T18:40:00+01:00");
const MIN = 60_000;
const all = (score: number) => ({ agent: score, impact: score, cursor: score, creativity: score, demo: score });
const e = (judgeId: string, submissionId: string, status: ProgressEvaluation["status"], score = 5, minutesAgo = 1): ProgressEvaluation => ({
  judgeId,
  submissionId,
  status,
  scores: status === "assigned" ? {} : all(score),
  updatedAt: new Date(now.getTime() - minutesAgo * MIN),
});

describe("coverage", () => {
  it("counts assigned and final judges per team, with one dot each", () => {
    const rows = coverage(["a", "b", "c"], [e("j1", "a", "final"), e("j2", "a", "draft"), e("j1", "b", "assigned")]);
    expect(rows.get("a")).toMatchObject({ assigned: 2, done: 1, states: ["final", "draft"], full: false, short: false });
    expect(rows.get("b")).toMatchObject({ assigned: 1, done: 0, short: true });
    expect(rows.get("c")).toMatchObject({ assigned: 0, done: 0, states: [], short: true, spread: null });
  });

  it(`is full once ${JUDGES_PER_TEAM} judges are final and none is open`, () => {
    const rows = coverage(["a", "b"], [e("j1", "a", "final"), e("j2", "a", "final"), e("j1", "b", "final"), e("j2", "b", "final"), e("j3", "b", "assigned")]);
    expect(rows.get("a")?.full).toBe(true);
    expect(rows.get("b")?.full).toBe(false);
  });

  it("puts final dots first so the dots read as progress", () => {
    const rows = coverage(["a"], [e("j1", "a", "assigned"), e("j2", "a", "final")]);
    expect(rows.get("a")?.states).toEqual(["final", "assigned"]);
  });

  it(`measures the spread of final scores and flags more than ${SPREAD_LIMIT} points`, () => {
    // 4 → 40%, 7 → 70%: 30 points apart.
    const rows = coverage(["a", "b"], [e("j1", "a", "final", 4), e("j2", "a", "final", 7), e("j1", "b", "final", 5), e("j2", "b", "final", 6)]);
    expect(rows.get("a")).toMatchObject({ spread: 30, farApart: true });
    expect(rows.get("b")).toMatchObject({ spread: 10, farApart: false });
  });

  it("doesn't flag exactly the limit apart, whatever the float noise", () => {
    // 1/9/10/5/5 and 1/1/10/5/5 are exactly 20 points apart, but the floats differ by 20.000000000000007.
    const scores = (impact: number) => ({ agent: 1, impact, cursor: 10, creativity: 5, demo: 5 });
    const rows = coverage(
      ["a"],
      [
        { ...e("j1", "a", "final"), scores: scores(9) },
        { ...e("j2", "a", "final"), scores: scores(1) },
      ],
    );
    expect(rows.get("a")?.spread).toBe(20);
    expect(rows.get("a")?.farApart).toBe(false);
  });

  it("ignores evaluations of teams it wasn't asked about", () => {
    expect(coverage(["a"], [e("j1", "z", "final")]).has("z")).toBe(false);
  });
});

describe("idleJudges", () => {
  it("lists judges with open teams and no activity for 20 minutes", () => {
    const evaluations = [
      e("busy", "a", "draft", 5, 3),
      e("idle", "b", "assigned", 5, 25),
      e("idle", "c", "final", 5, 30),
      e("done", "d", "final", 5, 50),
    ];
    expect(idleJudges(evaluations, now)).toEqual([{ judgeId: "idle", open: 1, lastActivity: new Date(now.getTime() - 25 * MIN) }]);
  });

  it("uses a judge's latest activity across all their teams", () => {
    expect(idleJudges([e("j", "a", "assigned", 5, 40), e("j", "b", "final", 5, 2)], now)).toEqual([]);
  });
});

describe("judgeStats", () => {
  it("gives each judge done/assigned, last activity, average and its distance from everyone's", () => {
    const stats = judgeStats(["j1", "j2", "j3"], [e("j1", "a", "final", 8, 5), e("j1", "b", "assigned", 5, 40), e("j2", "a", "final", 4, 10)]);
    expect(stats.get("j1")).toMatchObject({ assigned: 2, done: 1, open: 1, mean: 80, vsAll: 20, lastActivity: new Date(now.getTime() - 5 * MIN) });
    expect(stats.get("j2")).toMatchObject({ assigned: 1, done: 1, mean: 40, vsAll: -20 });
    expect(stats.get("j3")).toMatchObject({ assigned: 0, done: 0, mean: null, vsAll: null, lastActivity: null });
  });
});

describe("pace", () => {
  const fin = (minutesAgo: number) => ({ ...e("j", "a", "final", 5, minutesAgo), finalizedAt: new Date(now.getTime() - minutesAgo * MIN) });

  it("projects the finish from the last 20 minutes of finalized scores", () => {
    // 10 finals in the last 20 min = 0.5/min; 30 left → 60 min → 19:40.
    const evaluations = [...Array.from({ length: 10 }, (_, i) => fin(i * 2)), ...Array.from({ length: 30 }, () => ({ ...e("j", "b", "assigned"), finalizedAt: null }))];
    const result = pace(evaluations, now);
    expect(result).toMatchObject({ perMinute: 0.5, remaining: 30 });
    expect(result.eta?.toISOString()).toBe(new Date(now.getTime() + 60 * MIN).toISOString());
  });

  it("has no estimate without recent finals, and none needed when nothing is left", () => {
    expect(pace([{ ...e("j", "b", "assigned"), finalizedAt: null }], now).eta).toBeNull();
    expect(pace([fin(3)], now)).toMatchObject({ remaining: 0, eta: null });
  });
});
