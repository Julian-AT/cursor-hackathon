import type { SubmissionPayload } from "@/db/schema";
import { SUBMISSION_DEADLINE } from "@/lib/site";
import { formFields, validateAnswer } from "@/lib/submission/fields";
import type { Answer } from "@/lib/submission/question";
import { TRACK_TITLES } from "@/lib/tracks";

export type Track = (typeof TRACK_TITLES)[number];
export interface SubmissionFilters {
  q: string;
  track: Track | null;
}

type SearchParams = Record<string, string | string[] | undefined>;

function single(value: string | string[] | undefined): string {
  return typeof value === "string" ? value : "";
}

export function isTrack(value: unknown): value is Track {
  return TRACK_TITLES.includes(value as Track);
}

/** The Teams search and track from the URL; anything unknown means "no filter". */
export function parseSubmissionFilters(params: SearchParams): SubmissionFilters {
  const track = single(params.track);
  return { q: single(params.q).trim().slice(0, 100), track: isTrack(track) ? track : null };
}

export const REASON_MIN = 5;
export const REASON_MAX = 500;

/** A reason for the audit log: whitespace collapsed, between `REASON_MIN` and `REASON_MAX` characters. */
export function cleanReason(reason: unknown): { ok: true; value: string } | { ok: false; error: string } {
  const why = typeof reason === "string" ? reason.replace(/\s+/g, " ").trim() : "";
  if (why.length < REASON_MIN) return { ok: false, error: `Give a reason of at least ${REASON_MIN} characters.` };
  if (why.length > REASON_MAX) return { ok: false, error: `Keep the reason under ${REASON_MAX} characters.` };
  return { ok: true, value: why };
}

export type Correction =
  | { ok: true; path: string[]; before: Answer | null; after: Answer | null; reason: string }
  | { ok: false; error: string };

/** Checks an admin's correction of one answer the same way the team's own save is checked, and requires a reason. */
export function planCorrection(payload: SubmissionPayload, section: unknown, fieldId: unknown, raw: unknown, reason: unknown): Correction {
  const why = typeof reason === "string" ? reason.replace(/\s+/g, " ").trim() : "";
  if (why.length < REASON_MIN) return { ok: false, error: `Give a reason of at least ${REASON_MIN} characters.` };
  if (why.length > REASON_MAX) return { ok: false, error: `Keep the reason under ${REASON_MAX} characters.` };
  const entry = formFields(payload.ai.questions).find((e) => e.section === section && e.field.id === fieldId);
  if (!entry) return { ok: false, error: "That question isn't part of this submission." };

  const result = validateAnswer(entry.field, raw);
  if (!result.ok) return result;
  const id = entry.field.id;
  const before = (entry.section === "fixed" ? payload.fixed[id] : payload.ai.answers[id]) ?? null;
  if (JSON.stringify(before) === JSON.stringify(result.value)) return { ok: false, error: "That's the current answer." };
  return { ok: true, path: entry.section === "fixed" ? ["fixed", id] : ["ai", "answers", id], before, after: result.value, reason: why };
}

export const UNLOCK_MINUTES = [15, 30, 60, 120] as const;
/** For "unlock every draft" when the venue's Wi-Fi or GitHub fails near the deadline. */
export const BULK_UNLOCK_MINUTES = [10, 15, 30] as const;

/**
 * When an unlock of `minutes` ends: counted from the deadline while it is ahead, from now once it has passed, or from
 * the end of an unlock that is still running (`current`), so extending never shortens one.
 */
export function unlockUntil(
  minutes: number,
  now: Date = new Date(),
  deadline: string = SUBMISSION_DEADLINE,
  allowed: readonly number[] = UNLOCK_MINUTES,
  current: Date | null = null,
): Date | null {
  if (!allowed.includes(minutes)) return null;
  const from = Math.max(now.getTime(), new Date(deadline).getTime(), current?.getTime() ?? 0);
  return new Date(from + minutes * 60_000);
}

export const BULK_SCOPES = ["drafts", "everyone"] as const;
export type BulkScope = (typeof BULK_SCOPES)[number];

export type BulkUnlock = { ok: true; scope: BulkScope; until: Date; reason: string } | { ok: false; error: string };

/** Checks a bulk unlock: a known scope, an offered duration and a reason. */
export function planBulkUnlock(scope: unknown, minutes: unknown, reason: unknown, now: Date = new Date(), deadline: string = SUBMISSION_DEADLINE): BulkUnlock {
  if (!(BULK_SCOPES as readonly unknown[]).includes(scope)) return { ok: false, error: "Pick drafts or everyone." };
  const until = typeof minutes === "number" ? unlockUntil(minutes, now, deadline, BULK_UNLOCK_MINUTES) : null;
  if (!until) return { ok: false, error: "Pick one of the offered durations." };
  const why = cleanReason(reason);
  if (!why.ok) return why;
  return { ok: true, scope: scope as BulkScope, until, reason: why.value };
}
