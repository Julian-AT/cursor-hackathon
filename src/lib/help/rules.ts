import { isTrack } from "@/lib/admin/submissions";
import { TRACK_SHORT, TRACK_TITLES } from "@/lib/tracks";

export type HelpStatus = "open" | "claimed" | "done" | "cancelled";

export const HELP_MESSAGE_MAX = 300;
export const HELP_LOCATION_MAX = 60;
/** A team may open one new request per this many milliseconds, cancelled ones included. */
export const HELP_COOLDOWN_MS = 2 * 60_000;
/** A request waiting this long is shown as overdue. */
export const HELP_OVERDUE_MINUTES = 10;
export const NOTE_MAX = 1000;

type Parsed<T> = { ok: true; value: T } | { ok: false; error: string };

function collapse(value: unknown): string {
  return typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";
}

/** The participant's request: message required, location optional, whitespace collapsed, both within their limits. */
export function parseHelpInput(rawMessage: unknown, rawLocation: unknown): Parsed<{ message: string; location: string | null }> {
  const message = collapse(rawMessage);
  const location = collapse(rawLocation);
  if (!message) return { ok: false, error: "Say what you're stuck on." };
  if (message.length > HELP_MESSAGE_MAX) return { ok: false, error: `Keep it under ${HELP_MESSAGE_MAX} characters.` };
  if (location.length > HELP_LOCATION_MAX) return { ok: false, error: `Keep where you sit under ${HELP_LOCATION_MAX} characters.` };
  return { ok: true, value: { message, location: location || null } };
}

/** A staff note on a team: line breaks kept, trimmed, 1 to `NOTE_MAX` characters. */
export function parseNote(body: unknown): Parsed<string> {
  const text = typeof body === "string" ? body.replace(/\r\n?/g, "\n").trim() : "";
  if (!text) return { ok: false, error: "Write a note first." };
  if (text.length > NOTE_MAX) return { ok: false, error: `Keep notes under ${NOTE_MAX} characters.` };
  return { ok: true, value: text };
}

/**
 * Why a team can't open a new request now, from its latest one: it still has an open or claimed request, or it asked
 * less than `HELP_COOLDOWN_MS` ago. Null when it may ask.
 */
export function helpBlock(latest: { status: HelpStatus; createdAt: Date } | null, now: Date): string | null {
  if (!latest) return null;
  if (latest.status === "open" || latest.status === "claimed") return "You already asked for help; a mentor will come by.";
  const left = latest.createdAt.getTime() + HELP_COOLDOWN_MS - now.getTime();
  if (left <= 0) return null;
  return `You asked a moment ago. Try again in ${Math.ceil(left / 1000)} s.`;
}

export function waitedMinutes(since: Date, now: Date): number {
  return Math.max(0, Math.floor((now.getTime() - since.getTime()) / 60_000));
}

/** "<1 min", "4 min", "1 h 5 min". */
export function waitLabel(since: Date, now: Date): string {
  const minutes = waitedMinutes(since, now);
  if (minutes < 1) return "<1 min";
  if (minutes < 60) return `${minutes} min`;
  const rest = minutes % 60;
  return rest ? `${Math.floor(minutes / 60)} h ${rest} min` : `${minutes / 60} h`;
}

export function isOverdue(createdAt: Date, now: Date): boolean {
  return waitedMinutes(createdAt, now) >= HELP_OVERDUE_MINUTES;
}

/** The first word of a name, or "A mentor" without one. */
export function firstName(name: string | null | undefined): string {
  return name?.trim().split(/\s+/)[0] || "A mentor";
}

/** What the team sees about its request: "Waiting for a mentor · 4 min", "Ana is on the way". */
export function helpStatusLine(request: { status: "open" | "claimed"; createdAt: Date; mentorName: string | null }, now: Date): string {
  if (request.status === "claimed") return `${firstName(request.mentorName)} is on the way`;
  return `Waiting for a mentor · ${waitLabel(request.createdAt, now)}`;
}

/** The queue filter from the URL: "all", "mine" (only for mentors with tracks) or one track; mentors with tracks start on "mine". */
export function parseQueueFilter(value: unknown, mentorTracks: readonly string[]): string {
  if (value === "all" || isTrack(value)) return value;
  return mentorTracks.length > 0 ? "mine" : "all";
}

export function matchesQueueFilter(track: string | null, filter: string, mentorTracks: readonly string[]): boolean {
  if (filter === "all") return true;
  if (filter === "mine") return track !== null && mentorTracks.includes(track);
  return track === filter;
}

/** The segments of the queue filter, each with its count: "My tracks" first for mentors with tracks, then All and every track. */
export function queueSegments(tracks: readonly (string | null)[], mentorTracks: readonly string[]): { filter: string; label: string; count: number }[] {
  const count = (filter: string) => tracks.filter((track) => matchesQueueFilter(track, filter, mentorTracks)).length;
  return [
    ...(mentorTracks.length > 0 ? [{ filter: "mine", label: "My tracks", count: count("mine") }] : []),
    { filter: "all", label: "All", count: count("all") },
    ...TRACK_TITLES.map((track) => ({ filter: track, label: TRACK_SHORT[track], count: count(track) })),
  ];
}
