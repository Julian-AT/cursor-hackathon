import { describe, expect, it } from "vitest";
import { analysisSummary, analysisTimeline } from "@/lib/insights/analysis";
import { criterionAverages, evaluationStates, scoreHistogram } from "@/lib/insights/judging";
import { analysisOutcomes, averageTeamSize, handInTimeline, type InsightTeam, statusByTrack, teamSizes } from "@/lib/insights/submissions";
import { bucketLabels, countBy, countPerBucket, cumulative, median, timeBuckets, timeline } from "@/lib/insights/time";

const at = (clock: string) => new Date(`2026-12-18T${clock}:00+01:00`);

function team(overrides: Partial<InsightTeam> = {}): InsightTeam {
  return { track: "Business workflows", status: "draft", createdAt: at("10:00"), submittedAt: null, teammates: 0, analysis: null, ...overrides };
}

describe("timeBuckets", () => {
  it("uses 15-minute steps for a working day", () => {
    const buckets = timeBuckets(at("10:07"), at("18:02"));
    expect(buckets.minutes).toBe(15);
    expect(buckets.starts[0]).toEqual(at("10:00"));
    expect(buckets.starts.at(-1)).toEqual(at("18:00"));
  });

  it("coarsens the step to stay within the bucket limit", () => {
    const buckets = timeBuckets(new Date("2026-12-10T10:00:00Z"), new Date("2026-12-13T20:00:00Z"));
    expect(buckets.starts.length).toBeLessThanOrEqual(48);
    expect(buckets.minutes).toBe(120);
  });

  it("gives one bucket when everything happened at once", () => {
    expect(timeBuckets(at("12:00"), at("12:00")).starts).toHaveLength(1);
  });
});

describe("countPerBucket", () => {
  const buckets = { minutes: 15, starts: [at("10:00"), at("10:15"), at("10:30")] };

  it("counts dates into their step and ignores later ones", () => {
    expect(countPerBucket(buckets, [at("10:01"), at("10:14"), at("10:20"), at("11:30")])).toEqual([2, 1, 0]);
  });

  it("drops earlier dates unless asked to count them into the first step", () => {
    expect(countPerBucket(buckets, [at("09:00"), at("10:31")])).toEqual([0, 0, 1]);
    expect(countPerBucket(buckets, [at("09:00"), at("10:31")], "first")).toEqual([1, 0, 1]);
  });
});

describe("small helpers", () => {
  it("cumulative sums", () => expect(cumulative([1, 0, 2])).toEqual([1, 1, 3]));
  it("median of odd and even lists, null for none", () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 3, 2])).toBe(2.5);
    expect(median([])).toBeNull();
  });
  it("countBy sorts by count, then name", () => {
    expect(countBy(["b", "a", "b", "c", "a", "b"])).toEqual([
      { key: "b", n: 3 },
      { key: "a", n: 2 },
      { key: "c", n: 1 },
    ]);
  });
  it("labels show only the clock on a single Vienna day, and the date across days", () => {
    expect(bucketLabels({ minutes: 15, starts: [at("17:45"), at("18:00")] })).toEqual(["17:45", "18:00"]);
    expect(bucketLabels({ minutes: 720, starts: [at("12:00"), new Date("2026-12-19T00:00:00+01:00")] })).toEqual(["18 Dec, 12:00", "19 Dec, 00:00"]);
  });
  it("timeline returns nothing without dates", () => expect(timeline([], "cumulative")).toEqual([]));
});

describe("handInTimeline", () => {
  it("counts started and handed-in teams as running totals and marks the deadline", () => {
    const teams = [
      team({ createdAt: at("10:00") }),
      team({ createdAt: at("10:20"), status: "submitted", submittedAt: at("17:50") }),
      team({ createdAt: at("11:00"), status: "submitted", submittedAt: at("18:10") }),
    ];
    const { points, deadlineLabel } = handInTimeline(teams, at("18:00"));
    expect(points.at(-1)).toMatchObject({ started: 3, handedIn: 2 });
    expect(points[0]).toMatchObject({ started: 1, handedIn: 0 });
    expect(deadlineLabel).toBe("18:00");
  });

  it("starts the axis at the event start and counts earlier teams into the first step", () => {
    const teams = [team({ createdAt: new Date("2026-12-10T12:00:00+01:00") }), team({ createdAt: at("11:00") }), team({ createdAt: at("12:00") })];
    const { points } = handInTimeline(teams, at("18:00"), at("10:00"));
    expect(points[0]).toMatchObject({ label: "10:00", started: 1 });
    expect(points.at(-1)?.started).toBe(3);
  });

  it("ignores a submittedAt on a team that went back to draft", () => {
    const { points } = handInTimeline([team({ status: "draft", submittedAt: at("12:00") })], at("18:00"));
    expect(points.at(-1)?.handedIn).toBe(0);
  });

  it("is empty without teams", () => expect(handInTimeline([], at("18:00"))).toEqual({ points: [], deadlineLabel: null }));
});

describe("team breakdowns", () => {
  it("splits status per track and adds a row for teams without a known track", () => {
    const rows = statusByTrack([team({ status: "submitted" }), team(), team({ track: null })]);
    expect(rows[0]).toEqual({ track: "Business", handedIn: 1, draft: 1 });
    expect(rows.at(-1)).toEqual({ track: "No track", handedIn: 0, draft: 1 });
    expect(rows).toHaveLength(5);
  });

  it("leaves out the extra row when every team has a track", () => {
    expect(statusByTrack([team()])).toHaveLength(4);
  });

  it("sizes teams from the submitter plus teammates, capped at four", () => {
    const teams = [team(), team({ teammates: 1 }), team({ teammates: 3 }), team({ teammates: 7 })];
    expect(teamSizes(teams)).toEqual([
      { size: "Solo", teams: 1 },
      { size: "2", teams: 1 },
      { size: "3", teams: 0 },
      { size: "4", teams: 2 },
    ]);
    expect(averageTeamSize(teams)).toBe(2.75);
    expect(averageTeamSize([])).toBeNull();
  });

  it("counts teams by analysis state, unanalysed included", () => {
    const rows = analysisOutcomes([team({ analysis: "ready" }), team({ analysis: "fallback" }), team()]);
    expect(rows.find((row) => row.state === "Ready")?.teams).toBe(1);
    expect(rows.find((row) => row.state === "General questions")?.teams).toBe(1);
    expect(rows.find((row) => row.state === "Not analysed")?.teams).toBe(1);
  });
});

describe("judging", () => {
  const all = (value: number) => ({ agent: value, impact: value, cursor: value, creativity: value, demo: value });

  it("bins final weighted scores by ten and puts 100 in the top bin", () => {
    const histogram = scoreHistogram([
      { status: "final", scores: all(1) },
      { status: "final", scores: all(10) },
      { status: "final", scores: all(5) },
      { status: "draft", scores: all(5) },
    ]);
    expect(histogram[0]).toEqual({ range: "10–19", scores: 1 });
    expect(histogram.find((bin) => bin.range === "50–59")?.scores).toBe(1);
    expect(histogram.at(-1)).toEqual({ range: "90–100", scores: 1 });
  });

  it("averages each criterion over final scores only", () => {
    const averages = criterionAverages([
      { status: "final", scores: all(4) },
      { status: "final", scores: { ...all(6), agent: 9 } },
      { status: "draft", scores: all(1) },
    ]);
    expect(averages[0]).toMatchObject({ criterion: "Agent capability", weight: 30, average: 6.5 });
    expect(averages[1].average).toBe(5);
  });

  it("gives null averages before any final score", () => {
    expect(criterionAverages([]).every((row) => row.average === null)).toBe(true);
  });

  it("counts evaluations by state", () => {
    expect(evaluationStates([{ status: "final", scores: {} }, { status: "assigned", scores: {} }])).toEqual([
      { state: "final", n: 1 },
      { state: "draft", n: 0 },
      { state: "assigned", n: 1 },
    ]);
  });
});

describe("analysis", () => {
  const run = (status: "running" | "ready" | "failed", seconds: number | null, tokens: number | null = 1000) => ({
    status,
    tokens,
    startedAt: at("12:00"),
    finishedAt: seconds === null ? null : new Date(at("12:00").getTime() + seconds * 1000),
  });

  it("summarises outcome, failure rate over finished runs, median time and tokens", () => {
    const summary = analysisSummary([run("ready", 10), run("ready", 30), run("failed", 20, null), run("running", null)]);
    expect(summary).toEqual({ total: 4, ready: 2, failed: 1, running: 1, failureRate: 1 / 3, medianSeconds: 20, tokens: 3000 });
  });

  it("has no rate or median before anything finished", () => {
    expect(analysisSummary([run("running", null)])).toMatchObject({ failureRate: null, medianSeconds: null });
  });

  it("splits runs per time step by outcome", () => {
    expect(analysisTimeline([run("ready", 5), run("failed", 5)])).toEqual([{ label: "12:00", ready: 1, failed: 1 }]);
  });
});

describe("stale analysis runs", () => {
  it("counts a run still running past the stale limit as failed, a recent one as running", () => {
    const now = new Date("2026-12-18T12:30:00+01:00");
    const stale = { status: "running" as const, tokens: null, startedAt: new Date("2026-12-18T12:00:00+01:00"), finishedAt: null };
    const fresh = { ...stale, startedAt: new Date("2026-12-18T12:28:00+01:00") };
    expect(analysisSummary([stale, fresh], now)).toMatchObject({ running: 1, failed: 1, failureRate: 1 });
    expect(analysisTimeline([stale], now)[0]).toMatchObject({ ready: 0, failed: 1 });
  });
});
