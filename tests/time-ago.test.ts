import { describe, expect, it } from "vitest";
import { timeAgo } from "@/lib/time-ago";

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
