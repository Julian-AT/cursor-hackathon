import { describe, expect, it } from "vitest";
import { eventPhase } from "@/lib/phase";

const deadline = "2026-12-18T18:00:00+01:00";
const before = new Date("2026-12-18T17:00:00+01:00");
const after = new Date("2026-12-18T18:30:00+01:00");
const closed = { judgingOpen: false, judgingStartedAt: null, finalStartedAt: null, results: null };

describe("eventPhase", () => {
  it("is the build until the deadline", () => {
    expect(eventPhase(closed, before, deadline)).toEqual({ phase: "build", open: false, label: "Build" });
  });

  it("is judging after the deadline, open or closed", () => {
    expect(eventPhase(closed, after, deadline)).toEqual({ phase: "judging", open: false, label: "Judging closed" });
    expect(eventPhase({ ...closed, judgingOpen: true }, after, deadline)).toEqual({ phase: "judging", open: true, label: "Judging open" });
  });

  it("stays in judging once it has opened, even before the deadline (the rehearsal)", () => {
    expect(eventPhase({ ...closed, judgingStartedAt: "2026-12-17T18:00:00+01:00" }, before, deadline)).toEqual({ phase: "judging", open: false, label: "Judging closed" });
  });

  it("counts judging opened early as judging", () => {
    expect(eventPhase({ ...closed, judgingOpen: true }, before, deadline).phase).toBe("judging");
  });

  it("is the final once it started, open or closed", () => {
    const final = { ...closed, finalStartedAt: "2026-12-18T19:30:00+01:00" };
    expect(eventPhase(final, after, deadline)).toEqual({ phase: "final", open: false, label: "Final closed" });
    expect(eventPhase({ ...final, judgingOpen: true }, after, deadline)).toEqual({ phase: "final", open: true, label: "Final open" });
  });

  it("is the ceremony once results are published", () => {
    const published = { ...closed, finalStartedAt: "x", results: { publishedAt: "y" } };
    expect(eventPhase(published, after, deadline)).toEqual({ phase: "ceremony", open: false, label: "Published" });
  });
});
