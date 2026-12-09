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
