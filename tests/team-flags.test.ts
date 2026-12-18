import { describe, expect, it } from "vitest";
import type { SubmissionPayload } from "@/db/schema";
import { completeness, flagAccess, matchesView, parseTeamView, teamFlags, visibleFlags } from "@/lib/admin/flags";

const deadline = "2026-12-18T18:00:00+01:00";
const build = new Date("2026-12-18T15:00:00+01:00");
const lastHour = new Date("2026-12-18T17:10:00+01:00");
const after = new Date("2026-12-18T18:30:00+01:00");

const team = {
  status: "submitted" as "draft" | "submitted",
  analysisStatus: "ready" as string | null,
  reopenedUntil: null as Date | null,
  judges: 2,
};

describe("teamFlags", () => {
  it("has no flags for a handed-in team with two judges", () => {
    expect(teamFlags(team, after, deadline)).toEqual([]);
  });

  it("flags failed analyses and running unlocks", () => {
    expect(teamFlags({ ...team, analysisStatus: "failed" }, build, deadline)).toEqual(["analysis-failed"]);
    expect(teamFlags({ ...team, reopenedUntil: new Date(after.getTime() + 60_000) }, after, deadline)).toEqual(["unlocked"]);
    expect(teamFlags({ ...team, reopenedUntil: new Date(after.getTime() - 60_000) }, after, deadline)).toEqual([]);
  });

  it("flags drafts only in the last hour before the deadline and after it", () => {
    const draft = { ...team, status: "draft" as const, judges: 0 };
    expect(teamFlags(draft, build, deadline)).toEqual([]);
    expect(teamFlags(draft, lastHour, deadline)).toEqual(["draft"]);
    expect(teamFlags(draft, after, deadline)).toEqual(["draft"]);
  });

  it("doesn't ask for judges for a team withdrawn from judging", () => {
    expect(teamFlags({ ...team, judges: 0, withdrawn: true }, after, deadline)).toEqual([]);
  });

  it("flags handed-in teams short of judges once the build is over", () => {
    expect(teamFlags({ ...team, judges: 1 }, build, deadline)).toEqual([]);
    expect(teamFlags({ ...team, judges: 1 }, after, deadline)).toEqual(["unjudged"]);
    expect(teamFlags({ ...team, judges: 0 }, after, deadline)).toEqual(["unjudged"]);
  });
});

const ALL = ["draft", "analysis-failed", "unlocked", "unjudged"] as const;

describe("visibleFlags", () => {
  it("shows judge coverage to admins only, and unlocks to admins and judges", () => {
    expect(visibleFlags(ALL, flagAccess(["admin"]))).toEqual(["draft", "analysis-failed", "unlocked", "unjudged"]);
    expect(visibleFlags(ALL, flagAccess(["judge"]))).toEqual(["draft", "analysis-failed", "unlocked"]);
    expect(visibleFlags(ALL, flagAccess(["mentor"]))).toEqual(["draft", "analysis-failed"]);
    expect(visibleFlags(ALL, flagAccess(["crew"]))).toEqual(["draft", "analysis-failed"]);
  });
});

describe("parseTeamView and matchesView", () => {
  it("reads status and flag, dropping unknown values", () => {
    expect(parseTeamView({ status: "attention", flag: "unjudged" }, flagAccess(["admin"]))).toEqual({ status: "attention", flag: "unjudged" });
    expect(parseTeamView({ status: "nope", flag: "nope" }, flagAccess(["admin"]))).toEqual({ status: null, flag: null });
  });

  it("drops admin-only flags for mentors and crew", () => {
    expect(parseTeamView({ flag: "unjudged" }, flagAccess(["mentor"]))).toEqual({ status: null, flag: null });
    expect(parseTeamView({ flag: "unlocked" }, flagAccess(["crew"]))).toEqual({ status: null, flag: null });
    expect(parseTeamView({ flag: "draft" }, flagAccess(["crew"]))).toEqual({ status: null, flag: "draft" });
  });

  it("lets judges filter by unlocks but not by judge coverage", () => {
    expect(parseTeamView({ flag: "unlocked" }, flagAccess(["judge"]))).toEqual({ status: null, flag: "unlocked" });
    expect(parseTeamView({ flag: "unjudged" }, flagAccess(["judge"]))).toEqual({ status: null, flag: null });
  });

  it("matches a flag exactly, and 'attention' on any flag", () => {
    expect(matchesView({ status: "submitted", flags: ["unjudged"] }, { status: null, flag: "unjudged" })).toBe(true);
    expect(matchesView({ status: "submitted", flags: [] }, { status: null, flag: "unjudged" })).toBe(false);
    expect(matchesView({ status: "submitted", flags: ["unlocked"] }, { status: "attention", flag: null })).toBe(true);
    expect(matchesView({ status: "draft", flags: [] }, { status: "attention", flag: null })).toBe(false);
    expect(matchesView({ status: "draft", flags: [] }, { status: "draft", flag: null })).toBe(true);
    expect(matchesView({ status: "draft", flags: [] }, { status: "submitted", flag: null })).toBe(false);
  });
});

describe("completeness", () => {
  const payload: SubmissionPayload = {
    version: 1,
    fixed: { name: "Agent", pitch: "One line", track: "Crypto challenge", what: "" },
    ai: {
      questions: [
        { id: "q1", type: "single", prompt: "?", help: null, options: ["a", "b"], min: null, max: null, required: true },
        { id: "q2", type: "text", prompt: "?", help: null, options: null, min: null, max: 100, required: true },
      ],
      answers: { q1: "a" },
    },
  };

  it("counts answered required questions, fixed and AI", () => {
    // Required: name, pitch, track, what + q1, q2 = 6; answered: name, pitch, track, q1 = 4.
    expect(completeness(payload)).toEqual({ answered: 4, required: 6 });
  });
});
