import { EVENT_END, EVENT_START, SUBMISSION_DEADLINE } from "@/lib/site";

/** One line of the run of show. `time` is an ISO time with the Vienna offset, e.g. "2026-12-18T10:00:00+01:00". */
export interface ScheduleItem {
  id: string;
  time: string;
  title: string;
  detail?: string;
}

const eventDay = (clock: string) => `2026-12-18T${clock}:00+01:00`;

/** The day as planned; an admin's edited run of show replaces it as a whole. */
export const DEFAULT_RUN_OF_SHOW: readonly ScheduleItem[] = [
  { id: "doors", time: EVENT_START, title: "Doors open, teams form", detail: "Check-in, welcome and how judging works." },
  { id: "build", time: eventDay("12:00"), title: "Teams lock, build starts" },
  { id: "lunch", time: eventDay("13:00"), title: "Lunch" },
  { id: "deadline", time: SUBMISSION_DEADLINE, title: "Build ends: judging and food", detail: "Submissions close. Judges score every team in its track until 19:45." },
  { id: "finalists", time: eventDay("19:45"), title: "Finalists announced" },
  { id: "final", time: eventDay("20:00"), title: "Final pitches", detail: "The finalists pitch live to the jury." },
  { id: "ceremony", time: eventDay("21:00"), title: "Award ceremony" },
  { id: "end", time: EVENT_END, title: "Event ends" },
];

export const SCHEDULE_MAX_ITEMS = 30;
export const SCHEDULE_TITLE_MAX = 80;
export const SCHEDULE_DETAIL_MAX = 200;

export interface ScheduleNow {
  /** "before" the first item, "running" until the last one (the end marker), "over" from then on. */
  state: "before" | "running" | "over";
  /** The latest item that has started; null before the first and once the last has been reached. */
  current: ScheduleItem | null;
  next: ScheduleItem | null;
  /** Whole minutes until `next`, rounded up; null without a next item. */
  minutesToNext: number | null;
  /** 0 at the first item, 1 at the last. */
  progress: number;
}

/** Where the day stands at `now`. Items are taken in time order (ties keep their list order); the last one marks the end. */
export function scheduleNow(items: readonly ScheduleItem[], now: Date): ScheduleNow {
  const timed = items
    .map((item, index) => ({ item, at: new Date(item.time).getTime(), index }))
    .filter((entry) => !Number.isNaN(entry.at))
    .sort((a, b) => a.at - b.at || a.index - b.index);
  if (timed.length === 0) return { state: "over", current: null, next: null, minutesToNext: null, progress: 0 };

  const time = now.getTime();
  const first = timed[0].at;
  const last = timed[timed.length - 1].at;
  const progress = last === first ? (time >= first ? 1 : 0) : Math.min(1, Math.max(0, (time - first) / (last - first)));
  const nextIndex = timed.findIndex((entry) => entry.at > time);
  if (nextIndex === -1) return { state: "over", current: null, next: null, minutesToNext: null, progress };

  const next = timed[nextIndex];
  return {
    state: nextIndex === 0 ? "before" : "running",
    current: nextIndex === 0 ? null : timed[nextIndex - 1].item,
    next: next.item,
    minutesToNext: Math.ceil((next.at - time) / 60_000),
    progress,
  };
}

const VIENNA_OFFSET = new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Vienna", timeZoneName: "longOffset" });
const VIENNA_PARTS = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Vienna",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function viennaOffsetMinutes(at: Date): number {
  const name = VIENNA_OFFSET.formatToParts(at).find((part) => part.type === "timeZoneName")?.value ?? "";
  const match = /GMT([+-])(\d{2}):(\d{2})/.exec(name);
  if (!match) return 0;
  return (match[1] === "-" ? -1 : 1) * (Number(match[2]) * 60 + Number(match[3]));
}

const pad = (n: number) => String(n).padStart(2, "0");
const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const CLOCK = /^([01]\d|2[0-3]):([0-5]\d)$/;

/** Vienna wall time ("2026-12-18", "09:30") as an ISO time with its offset, or null for an invalid date or clock. */
export function viennaIso(date: string, clock: string): string | null {
  const d = DATE.exec(date);
  const c = CLOCK.exec(clock);
  if (!d || !c) return null;
  const wall = Date.UTC(Number(d[1]), Number(d[2]) - 1, Number(d[3]), Number(c[1]), Number(c[2]));
  if (new Date(wall).toISOString().slice(0, 10) !== date) return null;
  // The offset at the wall time read as UTC can differ from the one at the real instant across a DST switch.
  const offset = viennaOffsetMinutes(new Date(wall - viennaOffsetMinutes(new Date(wall)) * 60_000));
  const abs = Math.abs(offset);
  return `${date}T${clock}:00${offset < 0 ? "-" : "+"}${pad(Math.floor(abs / 60))}:${pad(abs % 60)}`;
}

/** The Vienna date and clock of an instant: { date: "2026-12-18", clock: "09:30" }. */
export function viennaParts(at: Date): { date: string; clock: string } {
  const parts = Object.fromEntries(VIENNA_PARTS.formatToParts(at).map((part) => [part.type, part.value]));
  return { date: `${parts.year}-${parts.month}-${parts.day}`, clock: `${parts.hour}:${parts.minute}` };
}

const ID = /^[A-Za-z0-9_-]{1,40}$/;

function text(value: unknown, max: number): string | null {
  if (value === undefined || value === null) return "";
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length <= max ? trimmed : null;
}

/** A run of show from a client: 1–30 items with unique ids, a title, a valid time, in time order. Times come back in Vienna offset form. */
export function cleanRunOfShow(raw: unknown): { ok: true; value: ScheduleItem[] } | { ok: false; error: string } {
  if (!Array.isArray(raw) || raw.length === 0) return { ok: false, error: "Add at least one item." };
  if (raw.length > SCHEDULE_MAX_ITEMS) return { ok: false, error: `At most ${SCHEDULE_MAX_ITEMS} items.` };
  const ids = new Set<string>();
  const value: ScheduleItem[] = [];
  for (const entry of raw) {
    if (typeof entry !== "object" || entry === null) return { ok: false, error: "An item is malformed." };
    const { id, time, title, detail } = entry as Record<string, unknown>;
    if (typeof id !== "string" || !ID.test(id) || ids.has(id)) return { ok: false, error: "An item is malformed." };
    ids.add(id);
    const cleanTitle = text(title, SCHEDULE_TITLE_MAX);
    if (!cleanTitle) return { ok: false, error: `Every item needs a title of at most ${SCHEDULE_TITLE_MAX} characters.` };
    const cleanDetail = text(detail, SCHEDULE_DETAIL_MAX);
    if (cleanDetail === null) return { ok: false, error: `"${cleanTitle}": the detail is at most ${SCHEDULE_DETAIL_MAX} characters.` };
    const at = typeof time === "string" ? new Date(time) : null;
    if (!at || Number.isNaN(at.getTime())) return { ok: false, error: `"${cleanTitle}" needs a time.` };
    const { date, clock } = viennaParts(at);
    const iso = viennaIso(date, clock);
    if (!iso) return { ok: false, error: `"${cleanTitle}" needs a time.` };
    const previous = value.at(-1);
    if (previous && new Date(previous.time).getTime() > new Date(iso).getTime()) {
      return { ok: false, error: `"${cleanTitle}" starts before "${previous.title}". Put the items in time order.` };
    }
    value.push(cleanDetail ? { id, time: iso, title: cleanTitle, detail: cleanDetail } : { id, time: iso, title: cleanTitle });
  }
  return { ok: true, value };
}

/** "in 25 min", "in 1 h", "in 2 h 5 min". */
export function inMinutes(minutes: number): string {
  if (minutes < 60) return `in ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `in ${hours} h` : `in ${hours} h ${rest} min`;
}
