import { describe, expect, it } from "vitest";
import {
  type ActivityEntry,
  type ActivityFilters,
  activityCsvRows,
  activityQuery,
  activityTarget,
  auditDetail,
  kindOf,
  pageCount,
  parseActivityFilters,
  rangeStart,
  viennaDayStart,
} from "@/lib/admin/activity";

const DEFAULTS: ActivityFilters = { kind: null, actor: null, q: "", range: "all", page: 1 };

describe("parseActivityFilters", () => {
  it("gives no filter for an empty URL", () => {
    expect(parseActivityFilters({})).toEqual(DEFAULTS);
  });

  it("reads every filter from page props and from a request's search params alike", () => {
    const expected = { kind: "judging", actor: "user-1", q: "acme", range: "today", page: 3 };
    expect(parseActivityFilters({ kind: "judging", actor: "user-1", q: "  acme ", range: "today", page: "3" })).toEqual(expected);
    expect(parseActivityFilters(new URLSearchParams("kind=judging&actor=user-1&q=acme&range=today&page=3"))).toEqual(expected);
  });

  it("drops unknown kinds and ranges, repeated params and bad pages", () => {
    expect(parseActivityFilters({ kind: "submission", range: "week", q: ["a", "b"], page: "0" })).toEqual(DEFAULTS);
    expect(parseActivityFilters({ page: "2.5" }).page).toBe(1);
    expect(parseActivityFilters({ page: "-4" }).page).toBe(1);
    expect(parseActivityFilters({ page: "abc" }).page).toBe(1);
  });

  it("caps the search and actor length", () => {
    const filters = parseActivityFilters({ q: "x".repeat(300), actor: "y".repeat(300) });
    expect(filters.q).toHaveLength(100);
    expect(filters.actor).toHaveLength(100);
  });
});

describe("activityQuery", () => {
  const filtered: ActivityFilters = { kind: "teams", actor: "a1", q: "acme corp", range: "hour", page: 4 };

  it("is empty for the defaults", () => {
    expect(activityQuery(DEFAULTS)).toBe("");
  });

  it("goes back to page 1 when a filter changes", () => {
    expect(activityQuery(filtered, { kind: "people" })).toBe("?kind=people&actor=a1&q=acme+corp&range=hour");
    expect(activityQuery(filtered, { kind: null, actor: null, q: "", range: "all" })).toBe("");
  });

  it("keeps every filter when paging", () => {
    expect(activityQuery(filtered, { page: 5 })).toBe("?kind=teams&actor=a1&q=acme+corp&range=hour&page=5");
    expect(activityQuery(filtered, { page: 1 })).toBe("?kind=teams&actor=a1&q=acme+corp&range=hour");
  });

  it("round-trips through the parser", () => {
    expect(parseActivityFilters(new URLSearchParams(activityQuery(filtered, { page: 4 })))).toEqual(filtered);
  });
});

describe("kindOf", () => {
  it("groups actions by their prefix", () => {
    expect(kindOf("submission.bulk-unlock")).toBe("teams");
    expect(kindOf("judging.reset-final")).toBe("judging");
    expect(kindOf("user.access")).toBe("people");
    expect(kindOf("notice.clear")).toBe("notices");
    expect(kindOf("results.publish")).toBe("results");
    expect(kindOf("something.else")).toBeNull();
  });
});

describe("time ranges", () => {
  it("starts today at Vienna midnight, also just after it (still the previous day in UTC)", () => {
    expect(viennaDayStart(new Date("2026-12-18T15:00:00+01:00")).toISOString()).toBe("2026-12-17T23:00:00.000Z");
    expect(viennaDayStart(new Date("2026-12-18T00:30:00+01:00")).toISOString()).toBe("2026-12-17T23:00:00.000Z");
    expect(viennaDayStart(new Date("2026-12-18T23:59:59+01:00")).toISOString()).toBe("2026-12-17T23:00:00.000Z");
  });

  it("uses the summer offset, and the winter one on the morning the clocks go forward", () => {
    expect(viennaDayStart(new Date("2026-07-01T10:00:00+02:00")).toISOString()).toBe("2026-06-30T22:00:00.000Z");
    expect(viennaDayStart(new Date("2026-03-29T12:00:00+02:00")).toISOString()).toBe("2026-03-28T23:00:00.000Z");
  });

  it("covers the last hour, today, or everything", () => {
    const now = new Date("2026-12-18T15:30:00+01:00");
    expect(rangeStart("hour", now)?.toISOString()).toBe("2026-12-18T13:30:00.000Z");
    expect(rangeStart("today", now)?.toISOString()).toBe("2026-12-17T23:00:00.000Z");
    expect(rangeStart("all", now)).toBeNull();
  });

  it("counts pages of 50, with at least one", () => {
    expect(pageCount(0)).toBe(1);
    expect(pageCount(50)).toBe(1);
    expect(pageCount(51)).toBe(2);
  });
});

describe("auditDetail", () => {
  it("names the corrected field and its new value", () => {
    expect(auditDetail("submission.correct", { field: "fixed.name", after: "Acme" })).toBe("name → Acme");
    expect(auditDetail("submission.correct", { field: "ai.answers.q1", after: ["a", "b"] })).toBe("q1 → a, b");
    expect(auditDetail("submission.table", { after: null })).toBe("table → nothing");
  });

  it("describes invites, access, unlocks, distribution and notices", () => {
    expect(auditDetail("user.invite", { roles: ["judge", "mentor"] })).toBe("as judge, mentor");
    expect(auditDetail("user.access", { before: "judge", after: "judge,admin" })).toBe("roles → judge,admin");
    expect(auditDetail("submission.unlock", { after: "2026-12-18T17:30:00.000Z" })).toBe("until 18 Dec, 18:30");
    expect(auditDetail("submission.bulk-unlock", { count: 4, until: "2026-12-18T17:30:00.000Z" })).toBe("4 teams until 18:30");
    expect(auditDetail("judging.distribute", { added: 12, perTeam: 3 })).toBe("12 added, 3 per team");
    expect(auditDetail("notice.post", { text: "Pizza is here" })).toBe("Pizza is here");
  });

  it("is empty when the action says it all or the data is missing", () => {
    expect(auditDetail("judging.open", null)).toBe("");
    expect(auditDetail("submission.unlock", null)).toBe("");
    expect(auditDetail("user.invite", { roles: "judge" })).toBe("");
  });
});

function entry(overrides: Partial<ActivityEntry> = {}): ActivityEntry {
  return {
    id: "e1",
    action: "judging.open",
    targetId: "judgingOpen",
    reason: null,
    data: null,
    createdAt: new Date("2026-12-18T17:00:00Z"),
    actorId: "a1",
    actorName: "Anna",
    actorEmail: "anna@test",
    teamId: null,
    teamName: null,
    targetName: null,
    targetEmail: null,
    ...overrides,
  };
}

describe("activityTarget", () => {
  it("prefers the team the entry names", () => {
    expect(activityTarget(entry({ action: "judging.assign", teamId: "t1", teamName: "Acme", targetName: "Ignored" }))).toEqual({ kind: "team", id: "t1", name: "Acme" });
    expect(activityTarget(entry({ action: "submission.lock", teamId: "t1" }))).toEqual({ kind: "team", id: "t1", name: "Untitled team" });
  });

  it("shows accounts by email for access changes, from the account or the logged data", () => {
    expect(activityTarget(entry({ action: "user.access", targetName: "Ben", targetEmail: "ben@test" }))).toEqual({ kind: "person", label: "ben@test" });
    expect(activityTarget(entry({ action: "user.invite", data: { email: "new@test" } }))).toEqual({ kind: "person", label: "new@test" });
    expect(activityTarget(entry({ action: "user.access" }))).toEqual({ kind: "person", label: "a deleted account" });
  });

  it("names a judge marked present, and nothing for event-wide entries", () => {
    expect(activityTarget(entry({ action: "judging.present", targetName: "Judge Judy", targetEmail: "j@test" }))).toEqual({ kind: "person", label: "Judge Judy" });
    expect(activityTarget(entry())).toBeNull();
  });
});

describe("activityCsvRows", () => {
  it("writes a header and one row per entry with readable and raw columns", () => {
    const rows = activityCsvRows([
      entry({ action: "submission.unlock", teamId: "t1", teamName: "Acme", targetId: "t1", reason: "Wi-Fi down", data: { after: "2026-12-18T17:30:00.000Z" } }),
    ]);
    expect(rows[0]).toEqual(["time_utc", "time_vienna", "actor", "actor_email", "action", "what", "team", "target", "detail", "reason", "data", "team_id", "target_id", "entry_id"]);
    expect(rows[1]).toEqual([
      "2026-12-18T17:00:00.000Z",
      "18 Dec, 18:00",
      "Anna",
      "anna@test",
      "submission.unlock",
      "Unlocked",
      "Acme",
      null,
      "until 18 Dec, 18:30",
      "Wi-Fi down",
      '{"after":"2026-12-18T17:30:00.000Z"}',
      "t1",
      "t1",
      "e1",
    ]);
  });
});
