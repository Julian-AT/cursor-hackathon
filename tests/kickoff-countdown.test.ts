import { describe, expect, it } from "vitest";
import { buildStartOf, countdownTarget, formatCountdown } from "@/components/stage/kickoff/countdown";
import { effectiveDeadline } from "@/lib/event-settings";
import { DEFAULT_RUN_OF_SHOW } from "@/lib/schedule";
import { SUBMISSION_DEADLINE } from "@/lib/site";

const at = (iso: string) => new Date(iso).getTime();
const BUILD = at("2026-12-18T12:00:00+01:00");
const DEADLINE = at(SUBMISSION_DEADLINE);

describe("buildStartOf", () => {
  it("takes the planned build start at 12:00 Vienna", () => {
    expect(at(buildStartOf(DEFAULT_RUN_OF_SHOW))).toBe(BUILD);
  });

  it("follows an edited run of show", () => {
    const edited = [{ id: "build", time: "2026-12-18T12:30:00+01:00", title: "Build starts" }];
    expect(buildStartOf(edited)).toBe("2026-12-18T12:30:00+01:00");
  });

  it("falls back to the planned build start when the edited run of show has no build item", () => {
    expect(at(buildStartOf([{ id: "doors", time: "2026-12-18T10:00:00+01:00", title: "Doors" }]))).toBe(BUILD);
  });
});

describe("countdownTarget", () => {
  it("counts down to the build start before 12:00", () => {
    expect(countdownTarget(BUILD - 1, BUILD, DEADLINE)).toEqual({ kind: "build", at: BUILD });
  });

  it("switches to the deadline at exactly 12:00", () => {
    expect(countdownTarget(BUILD, BUILD, DEADLINE)).toEqual({ kind: "deadline", at: DEADLINE });
  });

  it("counts down to the deadline until just before 18:00", () => {
    expect(countdownTarget(DEADLINE - 1, BUILD, DEADLINE)).toEqual({ kind: "deadline", at: DEADLINE });
  });

  it("is closed from exactly 18:00", () => {
    expect(countdownTarget(DEADLINE, BUILD, DEADLINE)).toEqual({ kind: "closed" });
  });

  it("uses a deadline an admin moved", () => {
    const moved = at(effectiveDeadline("2026-12-18T18:30:00+01:00"));
    expect(countdownTarget(DEADLINE + 1, BUILD, moved)).toEqual({ kind: "deadline", at: moved });
  });
});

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
