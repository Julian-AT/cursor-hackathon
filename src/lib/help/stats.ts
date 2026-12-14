import type { HelpStatus } from "@/lib/help/rules";
import { bucketLabels, countBy, median } from "@/lib/insights/time";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const MAX_HOURS = 48;

export interface HelpStatRequest {
  track: string | null;
  status: HelpStatus;
  createdAt: Date;
  claimedAt: Date | null;
  closedAt: Date | null;
}

export interface HelpStats {
  /** Waiting for a mentor right now. */
  open: number;
  /** With a mentor right now. */
  claimed: number;
  done: number;
  /** Every request except cancelled ones. */
  total: number;
  /** How long the oldest open request has waited, in minutes. */
  oldestOpenMinutes: number | null;
  /** From asking to a mentor claiming it, over claimed and done requests. */
  medianWaitMinutes: number | null;
  /** From asking to done, over done requests. */
  medianToDoneMinutes: number | null;
  /** Requests per track, most first; "No track" for teams that haven't picked one. */
  perTrack: { track: string; n: number }[];
  /** Requests per hour in event time, empty hours included, at most the last 48. */
  perHour: { hour: string; n: number }[];
}

const minutesBetween = (from: Date, to: Date) => (to.getTime() - from.getTime()) / MINUTE;

/** The help queue's figures for Insights. Cancelled requests count nowhere: the team solved it or asked by mistake. */
export function helpStats(requests: readonly HelpStatRequest[], now: Date): HelpStats {
  const asked = requests.filter((request) => request.status !== "cancelled");
  const open = asked.filter((request) => request.status === "open");
  const done = asked.filter((request) => request.status === "done");
  const oldest = open.reduce<Date | null>((min, request) => (!min || request.createdAt < min ? request.createdAt : min), null);
  return {
    open: open.length,
    claimed: asked.filter((request) => request.status === "claimed").length,
    done: done.length,
    total: asked.length,
    oldestOpenMinutes: oldest ? Math.max(0, minutesBetween(oldest, now)) : null,
    medianWaitMinutes: median(asked.flatMap((request) => (request.claimedAt ? [minutesBetween(request.createdAt, request.claimedAt)] : []))),
    medianToDoneMinutes: median(done.flatMap((request) => (request.closedAt ? [minutesBetween(request.createdAt, request.closedAt)] : []))),
    perTrack: countBy(asked.map((request) => request.track ?? "No track")).map(({ key, n }) => ({ track: key, n })),
    perHour: perHour(asked.map((request) => request.createdAt)),
  };
}

/** Vienna is a whole number of hours off UTC, so UTC hour boundaries are event-time hour boundaries too. */
function perHour(dates: readonly Date[]): { hour: string; n: number }[] {
  if (dates.length === 0) return [];
  const hours = dates.map((date) => Math.floor(date.getTime() / HOUR) * HOUR);
  const last = Math.max(...hours);
  const first = Math.max(Math.min(...hours), last - (MAX_HOURS - 1) * HOUR);
  const starts = Array.from({ length: (last - first) / HOUR + 1 }, (_, index) => new Date(first + index * HOUR));
  const labels = bucketLabels({ minutes: 60, starts });
  return starts.map((start, index) => ({ hour: labels[index], n: hours.filter((hour) => hour === start.getTime()).length }));
}
