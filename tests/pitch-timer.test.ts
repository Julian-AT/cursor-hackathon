import { describe, expect, it } from "vitest";
import { clampPitchSeconds, DEFAULT_PITCH_SECONDS, elapsedMs, IDLE_CLOCK, pitchSecondsFromParam, timerView, toggleClock } from "@/components/stage/pitch/timer";

describe("pitch length", () => {
  it("reads ?minutes= with decimals and clamps it to 0:30–20:00", () => {
    expect(pitchSecondsFromParam("3")).toBe(180);
    expect(pitchSecondsFromParam("1.5")).toBe(90);
    expect(pitchSecondsFromParam("0.1")).toBe(30);
    expect(pitchSecondsFromParam("99")).toBe(1200);
    expect(pitchSecondsFromParam(["4", "5"])).toBe(240);
  });

  it("falls back to the default when missing or not a number", () => {
    expect(pitchSecondsFromParam(undefined)).toBe(DEFAULT_PITCH_SECONDS);
    expect(pitchSecondsFromParam("")).toBe(DEFAULT_PITCH_SECONDS);
    expect(pitchSecondsFromParam("three")).toBe(DEFAULT_PITCH_SECONDS);
  });

  it("rounds and clamps adjusted lengths", () => {
    expect(clampPitchSeconds(150.4)).toBe(150);
    expect(clampPitchSeconds(-10)).toBe(30);
  });
});

describe("pitch clock", () => {
  it("banks time across pause and resume", () => {
    const running = toggleClock(IDLE_CLOCK, 1_000);
    expect(elapsedMs(running, 31_000)).toBe(30_000);
    const paused = toggleClock(running, 31_000);
    expect(paused).toEqual({ bankedMs: 30_000, startedAt: null });
    expect(elapsedMs(paused, 99_000)).toBe(30_000);
    expect(elapsedMs(toggleClock(paused, 100_000), 110_000)).toBe(40_000);
  });

  it("never counts backwards if the clock jumps", () => {
    expect(elapsedMs({ bankedMs: 5_000, startedAt: 10_000 }, 9_000)).toBe(5_000);
  });
});

describe("timerView", () => {
  it("counts down in whole seconds, rounded up", () => {
    expect(timerView(180, 0)).toEqual({ text: "3:00", tone: "normal", left: 1 });
    expect(timerView(180, 500).text).toBe("3:00");
    expect(timerView(180, 1_000).text).toBe("2:59");
  });

  it("turns amber at 30 seconds left", () => {
    expect(timerView(180, 149_000).tone).toBe("normal");
    expect(timerView(180, 150_000)).toMatchObject({ text: "0:30", tone: "warning" });
  });

  it("goes into overtime at zero", () => {
    expect(timerView(180, 180_000)).toEqual({ text: "+0:00", tone: "over", left: 0 });
    expect(timerView(180, 192_400)).toMatchObject({ text: "+0:12", tone: "over" });
  });
});
