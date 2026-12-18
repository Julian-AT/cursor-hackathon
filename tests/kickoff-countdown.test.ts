import { describe, expect, it } from "vitest";
import { formatCountdown } from "@/components/stage/kickoff/countdown";

describe("formatCountdown", () => {
  it("shows hours when there are any", () => {
    expect(formatCountdown((5 * 3600 + 4 * 60 + 9) * 1000)).toBe("5:04:09");
  });

  it("drops the hours below one hour", () => {
    expect(formatCountdown((4 * 60 + 9) * 1000)).toBe("04:09");
  });

  it("rounds up to the next second, so it reads 00:01 until the very end", () => {
    expect(formatCountdown(1)).toBe("00:01");
    expect(formatCountdown(59_001)).toBe("01:00");
  });

  it("never goes negative", () => {
    expect(formatCountdown(-5000)).toBe("00:00");
  });
});
