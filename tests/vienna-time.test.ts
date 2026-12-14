import { describe, expect, it } from "vitest";
import { clockVienna, minutesLeft, relativeVienna } from "@/lib/vienna-time";

const now = new Date("2026-12-18T18:30:00+01:00");
const MIN = 60_000;
const at = (ms: number) => new Date(now.getTime() + ms);

describe("clockVienna", () => {
  it("shows event time whatever the server's zone", () => {
    expect(clockVienna(new Date("2026-12-18T17:04:00Z"))).toBe("18:04");
  });
});

describe("relativeVienna", () => {
  it("says just now under a minute, minutes under an hour", () => {
    expect(relativeVienna(at(-30_000), now)).toBe("just now");
    expect(relativeVienna(at(-3 * MIN), now)).toBe("3 min ago");
    expect(relativeVienna(at(-59 * MIN), now)).toBe("59 min ago");
  });

  it("shows the clock on the same day, and the date on other days", () => {
    expect(relativeVienna(at(-2 * 60 * MIN), now)).toBe("16:30");
    expect(relativeVienna(at(2 * 60 * MIN), now)).toBe("20:30");
    expect(relativeVienna(new Date("2026-12-17T20:00:00+01:00"), now)).toBe("17 Dec, 20:00");
  });
});

describe("minutesLeft", () => {
  it("counts down in minutes, then hours and minutes", () => {
    expect(minutesLeft(at(12 * MIN + 10_000), now)).toBe("13 min left");
    expect(minutesLeft(at(65 * MIN), now)).toBe("1 h 5 min left");
    expect(minutesLeft(at(120 * MIN), now)).toBe("2 h left");
    expect(minutesLeft(at(20_000), now)).toBe("1 min left");
  });

  it("is null once the time has passed", () => {
    expect(minutesLeft(at(0), now)).toBeNull();
    expect(minutesLeft(at(-MIN), now)).toBeNull();
  });
});
