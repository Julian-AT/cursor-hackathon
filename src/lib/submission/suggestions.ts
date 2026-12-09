import type { Answer } from "./question";

/**
 * Suggested answers for the fixed questions, keyed by field id (name, pitch, track, teammates, what, demo). While the
 * model streams, string values may be partial; `track` is only ever a full track title.
 */
export type Suggestions = Partial<Record<string, Answer>>;

/** Stored on the submission so a reload shows the same suggestions; cleared when the repo changes. */
export interface StoredSuggestions {
  repo: string;
  values: Suggestions;
  /** When the run that writes `values` started (epoch ms); empty values with a recent start mean it is still running. */
  startedAt?: number;
}

/** Longer than any run can take (the route's maxDuration), so an older empty claim belongs to a run that died. */
export const SUGGEST_CLAIM_MS = 60_000;

/** Whether the repo's suggestions are written, being written by another request, or free to generate. */
export function suggestionState(stored: StoredSuggestions | undefined, repo: string, now: number): "done" | "running" | "free" {
  if (stored?.repo !== repo) return "free";
  if (Object.keys(stored.values).length > 0) return "done";
  return now - (stored.startedAt ?? 0) < SUGGEST_CLAIM_MS ? "running" : "free";
}

/** `POST /api/submission/suggest` answers with newline-delimited JSON: one cumulative `Suggestions` object per line. */
export const SUGGEST_ENDPOINT = "/api/submission/suggest";

/** The part of a suggestion still to type: the rest of it when `typed` is a prefix of it, otherwise nothing. */
export function suggestionRest(suggestion: string | undefined, typed: string): string {
  if (!suggestion || suggestion.length <= typed.length) return "";
  return suggestion.startsWith(typed) ? suggestion.slice(typed.length) : "";
}
