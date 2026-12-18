import { describe, expect, it } from "vitest";
import { nextStep, preflight, readiness } from "@/lib/judging/publication";

const closed = { judgingOpen: false, finalStartedAt: null, finalists: [] as string[], results: null };

describe("nextStep", () => {
  it("opens judging before any score is in", () => {
    expect(nextStep(closed, false)).toMatchObject({ step: "open-judging", label: "Open judging" });
  });

  it("closes judging while it is open", () => {
    expect(nextStep({ ...closed, judgingOpen: true }, true)).toMatchObject({ step: "close-judging" });
  });

  it("asks for finalists after the track round, then starts the final", () => {
    expect(nextStep(closed, true)).toMatchObject({ step: "pick-finalists" });
    expect(nextStep({ ...closed, finalists: ["a"] }, true)).toMatchObject({ step: "start-final" });
  });

  it("opens and closes final scoring, then points to publishing", () => {
    const final = { ...closed, finalists: ["a"], finalStartedAt: "2026-12-18T19:15:00+01:00" };
    expect(nextStep(final, true)).toMatchObject({ step: "open-final", label: "Open final scoring" });
    expect(nextStep({ ...final, judgingOpen: true }, true, true)).toMatchObject({ step: "close-final", label: "Close final" });
    expect(nextStep(final, true, true)).toMatchObject({ step: "publish", label: "Publish" });
  });

  it("has nothing left once results are published", () => {
    expect(nextStep({ ...closed, finalStartedAt: "x", results: { publishedAt: "y" } }, true).step).toBe("done");
  });
});

describe("readiness", () => {
  const teams = [{ id: "a" }, { id: "b" }, { id: "c" }];
  const track = [
    { submissionId: "a", status: "final" as const },
    { submissionId: "a", status: "final" as const },
    { submissionId: "b", status: "draft" as const },
  ];
  const final = [
    { submissionId: "a", status: "assigned" as const },
    { submissionId: "a", status: "final" as const },
  ];

  it("blocks while judging is open or the final hasn't started", () => {
    expect(readiness({ ...closed, judgingOpen: true, finalStartedAt: "x", finalists: ["a"] }, teams, track, final).blocker).toBe("Close judging first.");
    expect(readiness(closed, teams, track, final).blocker).toBe("Start and score the final first.");
  });

  it("blocks until at least one final score is in", () => {
    const started = { ...closed, finalStartedAt: "x", finalists: ["a"] };
    expect(readiness(started, teams, track, [{ submissionId: "a", status: "assigned" }]).blocker).toBe("No final score is in yet.");
  });

  it("blocks when a finalist went back to draft", () => {
    expect(readiness({ ...closed, finalStartedAt: "x", finalists: ["a", "z"] }, teams, track, final).blocker).toMatch(/back in draft/);
  });

  it("counts open scores in both rounds and teams nobody judges", () => {
    const ready = readiness({ ...closed, finalStartedAt: "x", finalists: ["a"] }, teams, track, final);
    expect(ready).toMatchObject({ blocker: null, missingTrack: 1, missingFinal: 1, unjudged: 1, complete: false });
    expect(ready.summary).toBe("1 track score, 1 final score missing; 1 team without a judge");
  });

  it("is complete when every score is in", () => {
    const done = readiness({ ...closed, finalStartedAt: "x", finalists: ["a"] }, [{ id: "a" }], [{ submissionId: "a", status: "final" }], [{ submissionId: "a", status: "final" }]);
    expect(done).toMatchObject({ blocker: null, complete: true, summary: null });
  });
});

describe("preflight", () => {
  const judges = [
    { id: "j1", githubLogin: "x" },
    { id: "j2", githubLogin: null },
    { id: "j3", githubLogin: "y" },
  ];

  it("checks capacity against two judges per handed-in team, counting present judges", () => {
    const checks = preflight({ judges, present: ["j1", "j2"], teams: Array.from({ length: 13 }, (_, i) => ({ id: `t${i}`, track: "Crypto challenge" })) });
    expect(checks.capacity).toMatchObject({ ok: false, judges: 2, needed: 26, possible: 24 });
  });

  it("counts every judge while nobody is marked present", () => {
    expect(preflight({ judges, present: [], teams: [{ id: "t", track: "Crypto challenge" }] }).capacity).toMatchObject({ ok: true, judges: 3 });
  });

  it("lists judges without a GitHub login and teams without a known track", () => {
    const checks = preflight({ judges, present: [], teams: [{ id: "t1", track: null }, { id: "t2", track: "Cooking" }, { id: "t3", track: "Crypto challenge" }] });
    expect(checks.noLogin).toEqual(["j2"]);
    expect(checks.noTrack).toEqual(["t1", "t2"]);
  });
});
