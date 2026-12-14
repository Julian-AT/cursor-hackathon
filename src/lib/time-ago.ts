const UNITS: readonly [string, number][] = [
  ["y", 365 * 24 * 60 * 60 * 1000],
  ["mo", 30 * 24 * 60 * 60 * 1000],
  ["w", 7 * 24 * 60 * 60 * 1000],
  ["d", 24 * 60 * 60 * 1000],
  ["h", 60 * 60 * 1000],
  ["m", 60 * 1000],
];

/** Compact age like "5m ago", "3d ago", "2mo ago"; "just now" under a minute (and for times in the future). */
export function timeAgo(then: Date, now: Date): string {
  const elapsed = now.getTime() - then.getTime();
  for (const [unit, ms] of UNITS) {
    if (elapsed >= ms) return `${Math.floor(elapsed / ms)}${unit} ago`;
  }
  return "just now";
}

/** Time remaining as the two largest units, e.g. "4d 3h", "2h 15m", "9m"; null once `then` has passed. */
export function timeLeft(then: Date, now: Date): string | null {
  const remaining = then.getTime() - now.getTime();
  if (remaining <= 0) return null;
  const minutes = Math.floor(remaining / 60_000);
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes % 60}m`;
  return `${Math.max(minutes, 1)}m`;
}
