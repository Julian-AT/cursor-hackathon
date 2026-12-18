/**
 * What a team picks when it submits, shared by the homepage, the submission form and judging. Every team competes for
 * 1st place; "Open" is for teams that take on none of the sponsor challenges.
 */
export const TRACK_TITLES = ["Open (1st place only)", "Mazed challenge", "Imploa: Beyond the Terminal", "Crypto challenge"] as const;

/** Short names for tables and filters. */
export const TRACK_SHORT: Record<(typeof TRACK_TITLES)[number], string> = {
  "Open (1st place only)": "Open",
  "Mazed challenge": "Mazed",
  "Imploa: Beyond the Terminal": "Imploa",
  "Crypto challenge": "Crypto",
};

/** The short name of a stored track, or the stored text when it isn't a known track. */
export function trackShort(track: string | null | undefined): string {
  if (!track) return "—";
  return Object.hasOwn(TRACK_SHORT, track) ? TRACK_SHORT[track as (typeof TRACK_TITLES)[number]] : track;
}
