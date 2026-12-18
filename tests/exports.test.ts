import { describe, expect, it } from "vitest";
import { judgesCsvRows, teamsCsvRows } from "@/lib/admin/exports";

describe("teamsCsvRows", () => {
  it("lists each team with members, repo, demo, track, status and the submitter's email", () => {
    const rows = teamsCsvRows([
      {
        id: "s1",
        name: "Agent",
        track: "Crypto challenge",
        status: "submitted",
        repoFullName: "a/agent",
        submitterLogin: "lead",
        submitterEmail: "lead@x.test",
        payload: { version: 1, fixed: { teammates: ["m1", "m2"], demo: "https://demo.test", pitch: "=HYPERLINK()" }, ai: { questions: [], answers: {} } },
        withdrawn: false,
      },
    ]);
    expect(rows[0]).toEqual(["team", "track", "status", "members", "repo", "demo", "one_liner", "submitter_email", "submission_id"]);
    expect(rows[1]).toEqual(["Agent", "Crypto challenge", "handed in", "lead, m1, m2", "https://github.com/a/agent", "https://demo.test", "=HYPERLINK()", "lead@x.test", "s1"]);
  });

  it("marks withdrawn teams and drafts", () => {
    const base = { id: "s", name: null, track: null, repoFullName: "a/b", submitterLogin: "l", submitterEmail: null, payload: { version: 1 as const, fixed: {}, ai: { questions: [], answers: {} } } };
    expect(teamsCsvRows([{ ...base, status: "draft", withdrawn: false }])[1][2]).toBe("draft");
    expect(teamsCsvRows([{ ...base, status: "submitted", withdrawn: true }])[1][2]).toBe("withdrawn");
  });
});

describe("judgesCsvRows", () => {
  it("lists each judge's progress", () => {
    const rows = judgesCsvRows(
      [{ id: "j1", name: "Ada", email: "ada@x.test", tracks: [] }],
      new Map([["j1", { assigned: 3, done: 2, open: 1, lastActivity: new Date("2026-12-18T17:40:00Z"), mean: 61.25, vsAll: -3.5, sd: 4 }]]),
      ["j1"],
    );
    expect(rows[1]).toEqual(["Ada", "ada@x.test", "all", "yes", 3, 2, 1, "2026-12-18T17:40:00.000Z", 61.25, -3.5]);
  });
});
