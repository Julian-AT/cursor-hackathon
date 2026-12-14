import { clockVienna, formatVienna } from "@/lib/vienna-time";

const MINUTE = 60_000;
const STEPS = [5, 15, 30, 60, 120, 240, 720, 1440];

export interface Buckets {
  minutes: number;
  /** Start of each bucket; the last one contains `to`. */
  starts: Date[];
}

/** The finest step from 5 minutes to a day that covers `from`–`to` in at most `max` buckets, aligned to the step. */
export function timeBuckets(from: Date, to: Date, max = 48): Buckets {
  const span = Math.max(0, to.getTime() - from.getTime());
  const minutes = STEPS.find((step) => Math.floor(span / (step * MINUTE)) + 1 <= max) ?? STEPS[STEPS.length - 1];
  const size = minutes * MINUTE;
  const first = Math.floor(from.getTime() / size) * size;
  const count = Math.floor((to.getTime() - first) / size) + 1;
  return { minutes, starts: Array.from({ length: Math.max(1, count) }, (_, index) => new Date(first + index * size)) };
}

/** How many of `dates` fall in each bucket; later dates are ignored, earlier ones too unless `early` puts them in the first. */
export function countPerBucket({ minutes, starts }: Buckets, dates: readonly Date[], early: "ignore" | "first" = "ignore"): number[] {
  const counts = starts.map(() => 0);
  const first = starts[0]?.getTime() ?? 0;
  for (const date of dates) {
    const raw = Math.floor((date.getTime() - first) / (minutes * MINUTE));
    const index = early === "first" ? Math.max(0, raw) : raw;
    if (index >= 0 && index < counts.length) counts[index] += 1;
  }
  return counts;
}

export function cumulative(counts: readonly number[]): number[] {
  let total = 0;
  return counts.map((n) => (total += n));
}

/** "18:15" when every bucket is on one Vienna day and finer than a day, else "18 Dec, 18:15". */
export function bucketLabels({ minutes, starts }: Buckets): string[] {
  const days = new Set(starts.map((start) => formatVienna(start).split(",")[0]));
  return starts.map((start) => (days.size === 1 && minutes < 1440 ? clockVienna(start) : formatVienna(start)));
}

/** The label of the bucket holding `date`, or null outside the range (for a reference line). */
export function labelAt(buckets: Buckets, labels: readonly string[], date: Date): string | null {
  const index = Math.floor((date.getTime() - (buckets.starts[0]?.getTime() ?? 0)) / (buckets.minutes * MINUTE));
  return index >= 0 && index < labels.length ? labels[index] : null;
}

/** The earliest and latest of the given dates, or null without any. */
export function span(dates: readonly (Date | null)[]): { from: Date; to: Date } | null {
  const times = dates.filter((date): date is Date => date !== null).map((date) => date.getTime());
  if (times.length === 0) return null;
  return { from: new Date(Math.min(...times)), to: new Date(Math.max(...times)) };
}

export function median(values: readonly number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

/** Occurrences per value, most frequent first, ties alphabetical. */
export function countBy(values: readonly string[]): { key: string; n: number }[] {
  const counts = new Map<string, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return [...counts.entries()].map(([key, n]) => ({ key, n })).sort((a, b) => b.n - a.n || a.key.localeCompare(b.key));
}

/** One count per time bucket across the dates' own range, per bucket or running total; empty without dates. */
export function timeline(dates: readonly Date[], mode: "per-bucket" | "cumulative"): { label: string; n: number }[] {
  const range = span(dates);
  if (!range) return [];
  const buckets = timeBuckets(range.from, range.to);
  const counts = countPerBucket(buckets, dates);
  const values = mode === "cumulative" ? cumulative(counts) : counts;
  return bucketLabels(buckets).map((label, index) => ({ label, n: values[index] }));
}
