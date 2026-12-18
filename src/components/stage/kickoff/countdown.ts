import { DEFAULT_RUN_OF_SHOW, type ScheduleItem } from "@/lib/schedule";

/** What the closing slide counts down to: the build start, then the submission deadline, then nothing. */
export type CountdownTarget = { kind: "build"; at: number } | { kind: "deadline"; at: number } | { kind: "closed" };

const BUILD_ID = "build";

/** The build start (ISO) from the run of show, or the planned one when an edited run of show has no build item. */
export function buildStartOf(items: readonly ScheduleItem[]): string {
  const item = items.find((entry) => entry.id === BUILD_ID) ?? DEFAULT_RUN_OF_SHOW.find((entry) => entry.id === BUILD_ID);
  if (!item) throw new Error("The default run of show has no build item.");
  return item.time;
}

/** The build start until it has passed, then the deadline until it has passed, then closed. */
export function countdownTarget(now: number, buildStart: number, deadline: number): CountdownTarget {
  if (now < buildStart) return { kind: "build", at: buildStart };
  if (now < deadline) return { kind: "deadline", at: deadline };
  return { kind: "closed" };
}

const pad = (n: number) => String(n).padStart(2, "0");

/** "5:04:09" with hours, "04:09" without; rounded up to the second, never negative. */
export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${pad(minutes)}:${pad(seconds)}`;
}
