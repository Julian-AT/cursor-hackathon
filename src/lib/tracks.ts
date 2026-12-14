/** Track names from the Luma event page, shared by the homepage and the submission form. */
export const TRACK_TITLES = ["Business workflows", "Life sciences & biology", "Chemistry & engineering", "Web3 & beyond"] as const;

/** Short names for tables and filters. */
export const TRACK_SHORT: Record<(typeof TRACK_TITLES)[number], string> = {
  "Business workflows": "Business",
  "Life sciences & biology": "Life sci",
  "Chemistry & engineering": "Chem",
  "Web3 & beyond": "Web3",
};

/** The short name of a stored track, or the stored text when it isn't a known track. */
export function trackShort(track: string | null | undefined): string {
  if (!track) return "—";
  return Object.hasOwn(TRACK_SHORT, track) ? TRACK_SHORT[track as (typeof TRACK_TITLES)[number]] : track;
}
