export const DEFAULT_PITCH_SECONDS = 180;
export const MIN_PITCH_SECONDS = 30;
export const MAX_PITCH_SECONDS = 20 * 60;
export const PITCH_STEP_SECONDS = 30;
/** The timer turns amber at this many seconds left. */
export const WARNING_SECONDS = 30;

/** A stopwatch that survives slide changes: time banked from earlier runs plus the run in progress, if any. */
export interface PitchClock {
  bankedMs: number;
  startedAt: number | null;
}

export const IDLE_CLOCK: PitchClock = { bankedMs: 0, startedAt: null };

export type TimerTone = "normal" | "warning" | "over";

export interface TimerView {
  /** `2:59` while counting down, `+0:12` in overtime. */
  text: string;
  tone: TimerTone;
  /** Share of the pitch time left, 1 at the start and 0 from the end on. */
  left: number;
}

export function clampPitchSeconds(seconds: number): number {
  return Math.min(MAX_PITCH_SECONDS, Math.max(MIN_PITCH_SECONDS, Math.round(seconds)));
}

/** Pitch length from a `?minutes=` value (decimals allowed), clamped; the default when missing or not a number. */
export function pitchSecondsFromParam(raw: string | string[] | undefined): number {
  const value = Array.isArray(raw) ? raw[0] : raw;
  const minutes = value === undefined || value.trim() === "" ? Number.NaN : Number(value);
  return Number.isFinite(minutes) ? clampPitchSeconds(minutes * 60) : DEFAULT_PITCH_SECONDS;
}

export function elapsedMs(clock: PitchClock, now: number): number {
  return clock.bankedMs + (clock.startedAt === null ? 0 : Math.max(0, now - clock.startedAt));
}

export function toggleClock(clock: PitchClock, now: number): PitchClock {
  if (clock.startedAt === null) return { bankedMs: clock.bankedMs, startedAt: now };
  return { bankedMs: elapsedMs(clock, now), startedAt: null };
}

export function formatSeconds(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

/** What the timer shows after `elapsed` ms of a `durationSeconds` pitch: whole seconds left (rounded up), then overtime. */
export function timerView(durationSeconds: number, elapsed: number): TimerView {
  const remainingMs = durationSeconds * 1000 - elapsed;
  if (remainingMs <= 0) {
    return { text: `+${formatSeconds(Math.floor(-remainingMs / 1000))}`, tone: "over", left: 0 };
  }
  const remaining = Math.ceil(remainingMs / 1000);
  return {
    text: formatSeconds(remaining),
    tone: remaining <= WARNING_SECONDS ? "warning" : "normal",
    left: remainingMs / (durationSeconds * 1000),
  };
}
