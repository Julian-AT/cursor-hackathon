import { describe, expect, it } from "vitest";
import { isSubmissionOpen } from "@/lib/submission/deadline";

describe("isSubmissionOpen", () => {
  const deadline = "2026-12-18T18:00:00+01:00";

  it("is open before the deadline", () => {
    expect(isSubmissionOpen(new Date("2026-12-18T16:59:59Z"), deadline)).toBe(true);
  });

  it("closes exactly at the deadline (17:00 UTC)", () => {
    expect(isSubmissionOpen(new Date("2026-12-18T17:00:00Z"), deadline)).toBe(false);
  });
});
