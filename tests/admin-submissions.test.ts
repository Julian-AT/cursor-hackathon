import { describe, expect, it } from "vitest";
import type { SubmissionPayload } from "@/db/schema";
import { PgDialect } from "drizzle-orm/pg-core";
import { parseSubmissionFilters, planBulkUnlock, planCorrection, unlockUntil } from "@/lib/admin/submissions";
import { jsonbPath } from "@/lib/submission/jsonb";

const payload: SubmissionPayload = {
  version: 1,
  fixed: { name: "Agent Smith", pitch: "Agents that file your taxes.", track: "Open (1st place only)", teammates: ["octo"] },
  ai: {
    questions: [{ id: "stack", type: "single", prompt: "Which model?", help: null, options: ["GPT", "Grok"], min: null, max: null, required: true }],
    answers: { stack: "Grok" },
  },
};

describe("parseSubmissionFilters", () => {
  it("keeps known tracks and trims the search", () => {
    expect(parseSubmissionFilters({ q: "  agent ", track: "Crypto challenge" })).toEqual({ q: "agent", track: "Crypto challenge" });
  });

  it("drops unknown values and repeated params", () => {
    expect(parseSubmissionFilters({ q: ["a", "b"], track: "Cooking" })).toEqual({ q: "", track: null });
  });

  it("caps the search length", () => {
    expect(parseSubmissionFilters({ q: "x".repeat(500) }).q).toHaveLength(100);
  });
});

describe("planCorrection", () => {
  const reason = "Team asked at the desk";

  it("returns the jsonb path and the before and after values", () => {
    expect(planCorrection(payload, "fixed", "track", "Crypto challenge", reason)).toEqual({
      ok: true,
      path: ["fixed", "track"],
      before: "Open (1st place only)",
      after: "Crypto challenge",
      reason,
    });
  });

  it("addresses AI answers under ai.answers", () => {
    const plan = planCorrection(payload, "ai", "stack", "GPT", reason);
    expect(plan).toMatchObject({ ok: true, path: ["ai", "answers", "stack"], before: "Grok", after: "GPT" });
  });

  it("clears an optional answer with null", () => {
    expect(planCorrection(payload, "fixed", "teammates", "", reason)).toMatchObject({ ok: true, before: ["octo"], after: null });
  });

  it("requires a reason", () => {
    expect(planCorrection(payload, "fixed", "name", "New name", "  ")).toEqual({ ok: false, error: "Give a reason of at least 5 characters." });
  });

  it("rejects unknown fields and invalid values", () => {
    expect(planCorrection(payload, "fixed", "nope", "x", reason)).toMatchObject({ ok: false });
    expect(planCorrection(payload, "ai", "name", "x", reason)).toMatchObject({ ok: false });
    expect(planCorrection(payload, "fixed", "track", "Cooking", reason)).toMatchObject({ ok: false });
    expect(planCorrection(payload, "fixed", "name", "", reason)).toMatchObject({ ok: false, error: "Please answer this one." });
  });

  it("refuses a correction that changes nothing", () => {
    expect(planCorrection(payload, "fixed", "name", " Agent Smith ", reason)).toEqual({ ok: false, error: "That's the current answer." });
  });
});

describe("unlockUntil", () => {
  const deadline = "2026-12-18T18:00:00+01:00";

  it("adds the minutes to the deadline while it hasn't passed", () => {
    expect(unlockUntil(30, new Date("2026-12-18T16:00:00Z"), deadline)).toEqual(new Date("2026-12-18T17:30:00Z"));
  });

  it("adds the minutes to now after the deadline", () => {
    expect(unlockUntil(15, new Date("2026-12-18T18:00:00Z"), deadline)).toEqual(new Date("2026-12-18T18:15:00Z"));
  });

  it("only accepts the offered durations", () => {
    expect(unlockUntil(7, new Date("2026-12-18T18:00:00Z"), deadline)).toBeNull();
  });
});

describe("unlockUntil when extending", () => {
  const deadline = "2026-12-18T18:00:00+01:00";

  it("extends a running unlock from its end, never shortening it", () => {
    const now = new Date("2026-12-18T18:10:00+01:00");
    const current = new Date("2026-12-18T19:00:00+01:00");
    expect(unlockUntil(15, now, deadline, undefined, current)).toEqual(new Date("2026-12-18T19:15:00+01:00"));
  });

  it("ignores an unlock that already ended", () => {
    const now = new Date("2026-12-18T18:10:00+01:00");
    expect(unlockUntil(15, now, deadline, undefined, new Date("2026-12-18T18:05:00+01:00"))).toEqual(new Date("2026-12-18T18:25:00+01:00"));
  });
});

describe("planBulkUnlock", () => {
  const deadline = "2026-12-18T18:00:00+01:00";
  const now = new Date("2026-12-18T17:55:00+01:00");

  it("counts from the deadline while it is ahead", () => {
    expect(planBulkUnlock("drafts", 15, "GitHub is down for everyone", now, deadline)).toEqual({
      ok: true,
      scope: "drafts",
      until: new Date("2026-12-18T18:15:00+01:00"),
      reason: "GitHub is down for everyone",
    });
  });

  it("only takes the bulk durations, a known scope and a reason", () => {
    expect(planBulkUnlock("drafts", 60, "Wi-Fi outage", now, deadline)).toMatchObject({ ok: false });
    expect(planBulkUnlock("all", 15, "Wi-Fi outage", now, deadline)).toMatchObject({ ok: false });
    expect(planBulkUnlock("everyone", 10, "  ", now, deadline)).toMatchObject({ ok: false });
    expect(planBulkUnlock("everyone", 10, "Wi-Fi outage", now, deadline)).toMatchObject({ ok: true, scope: "everyone" });
  });
});

describe("jsonbPath", () => {
  it("binds each key as a parameter, so a question id like null stays a string", () => {
    const query = new PgDialect().sqlToQuery(jsonbPath(["ai", "answers", "null"]));
    expect(query).toMatchObject({ sql: "ARRAY[$1, $2, $3]::text[]", params: ["ai", "answers", "null"] });
  });
});
