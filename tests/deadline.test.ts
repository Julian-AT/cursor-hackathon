import { describe, expect, it } from "vitest";
import { isSubmissionOpen } from "@/lib/submission/deadline";

describe("isSubmissionOpen", () => {
  const deadline = "2026-12-18T18:00:00+01:00";

  it("is open before the deadline", () => {
    expect(isSubmissionOpen(null, new Date("2026-12-18T16:59:59Z"), deadline)).toBe(true);
  });

  it("closes exactly at the deadline (17:00 UTC)", () => {
    expect(isSubmissionOpen(null, new Date("2026-12-18T17:00:00Z"), deadline)).toBe(false);
  });

  it("stays open after the deadline while an admin unlock lasts", () => {
    const reopenedUntil = new Date("2026-12-18T17:30:00Z");
    expect(isSubmissionOpen(reopenedUntil, new Date("2026-12-18T17:29:59Z"), deadline)).toBe(true);
    expect(isSubmissionOpen(reopenedUntil, new Date("2026-12-18T17:30:00Z"), deadline)).toBe(false);
  });

  it("ignores an unlock that ended before the deadline", () => {
    expect(isSubmissionOpen(new Date("2026-12-18T12:00:00Z"), new Date("2026-12-18T16:00:00Z"), deadline)).toBe(true);
    expect(isSubmissionOpen(new Date("2026-12-18T12:00:00Z"), new Date("2026-12-18T17:00:00Z"), deadline)).toBe(false);
  });
});
