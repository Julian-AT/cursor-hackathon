import { describe, expect, it } from "vitest";
import { timeAgo, timeLeft } from "@/lib/time-ago";

const now = new Date("2026-12-09T12:00:00Z");
const ago = (ms: number) => timeAgo(new Date(now.getTime() - ms), now);
const MIN = 60_000;
const DAY = 24 * 60 * MIN;

describe("timeAgo", () => {
  it("says just now under a minute and for future times", () => {
    expect(ago(59_000)).toBe("just now");
    expect(ago(-5 * MIN)).toBe("just now");
  });

  it("uses the largest whole unit", () => {
    expect(ago(MIN)).toBe("1m ago");
    expect(ago(59 * MIN)).toBe("59m ago");
    expect(ago(60 * MIN)).toBe("1h ago");
    expect(ago(DAY)).toBe("1d ago");
    expect(ago(6 * DAY)).toBe("6d ago");
    expect(ago(14 * DAY)).toBe("2w ago");
    expect(ago(45 * DAY)).toBe("1mo ago");
    expect(ago(800 * DAY)).toBe("2y ago");
  });
});

describe("timeLeft", () => {
  const left = (ms: number) => timeLeft(new Date(now.getTime() + ms), now);

  it("shows days and hours when a day or more is left", () => {
    expect(left(4 * DAY + 3 * 60 * MIN + 59 * MIN)).toBe("4d 3h");
  });

  it("shows hours and minutes under a day", () => {
    expect(left(2 * 60 * MIN + 15 * MIN + 30_000)).toBe("2h 15m");
  });

  it("rounds the last minute up so it never reads 0m", () => {
    expect(left(20_000)).toBe("1m");
  });

  it("is null once the time has passed", () => {
    expect(left(0)).toBeNull();
    expect(left(-MIN)).toBeNull();
  });
});
