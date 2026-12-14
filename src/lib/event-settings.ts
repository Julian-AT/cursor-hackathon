import { viennaIso, viennaParts } from "@/lib/schedule";
import { EVENT_END, EVENT_START, SUBMISSION_DEADLINE } from "@/lib/site";
import { TRACK_TITLES } from "@/lib/tracks";

/** One prize per track, plus the overall winner of the final. */
export const PRIZE_SLOTS = [...TRACK_TITLES, "Overall winner"] as const;
export type PrizeSlot = (typeof PRIZE_SLOTS)[number];

function isPrizeSlot(value: string): value is PrizeSlot {
  return (PRIZE_SLOTS as readonly string[]).includes(value);
}

export interface Prize {
  name: string;
  description: string;
}

export type Prizes = Partial<Record<PrizeSlot, Prize>>;

export const PRIZE_NAME_MAX = 80;
export const PRIZE_DESCRIPTION_MAX = 200;

/** Prizes from a client: known slots only; a slot with neither name nor description is dropped. */
export function cleanPrizes(raw: unknown): { ok: true; value: Prizes } | { ok: false; error: string } {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return { ok: false, error: "Prizes are missing." };
  const value: Prizes = {};
  for (const [slot, entry] of Object.entries(raw)) {
    if (!isPrizeSlot(slot)) return { ok: false, error: "Unknown prize." };
    if (typeof entry !== "object" || entry === null) return { ok: false, error: "A prize is malformed." };
    const { name, description } = entry as Record<string, unknown>;
    if ((name !== undefined && typeof name !== "string") || (description !== undefined && typeof description !== "string")) {
      return { ok: false, error: "A prize is malformed." };
    }
    const cleanName = (name ?? "").trim();
    const cleanDescription = (description ?? "").trim();
    if (!cleanName && !cleanDescription) continue;
    if (!cleanName) return { ok: false, error: `Give the ${slot} prize a name.` };
    if (cleanName.length > PRIZE_NAME_MAX) return { ok: false, error: `Prize names are at most ${PRIZE_NAME_MAX} characters.` };
    if (cleanDescription.length > PRIZE_DESCRIPTION_MAX) return { ok: false, error: `Descriptions are at most ${PRIZE_DESCRIPTION_MAX} characters.` };
    value[slot] = { name: cleanName, description: cleanDescription };
  }
  return { ok: true, value };
}

/** The prize of a stored track name, if one is set. */
export function prizeFor(prizes: Prizes, slot: string | null | undefined): Prize | null {
  return slot && isPrizeSlot(slot) ? (prizes[slot] ?? null) : null;
}

/** The deadline every check and screen uses: an admin's override, else the planned one. */
export function effectiveDeadline(override: string | null | undefined): string {
  return override ?? SUBMISSION_DEADLINE;
}

const EARLIEST_DEADLINE = new Date(EVENT_START).getTime() - 7 * 24 * 60 * 60 * 1000;
const LATEST_DEADLINE = new Date(EVENT_END).getTime();

/** A `datetime-local` value ("2026-12-18T18:30") read as Vienna time, within the week before the event and its end. */
export function parseDeadlineInput(raw: unknown): { ok: true; value: string } | { ok: false; error: string } {
  const [date, clock] = typeof raw === "string" ? raw.split("T") : [];
  const iso = date && clock ? viennaIso(date, clock.slice(0, 5)) : null;
  if (!iso) return { ok: false, error: "Pick a date and time." };
  const at = new Date(iso).getTime();
  if (at < EARLIEST_DEADLINE || at > LATEST_DEADLINE) return { ok: false, error: "Pick a time between a week before the event and its end." };
  return { ok: true, value: iso };
}

/** The `datetime-local` value of a deadline in Vienna time. */
export function deadlineInputValue(iso: string): string {
  const { date, clock } = viennaParts(new Date(iso));
  return `${date}T${clock}`;
}

/** Moving the deadline to now or earlier closes every draft at once; that needs an explicit confirm. */
export function closesDrafts(deadline: string, now: Date, drafts: number): boolean {
  return drafts > 0 && new Date(deadline).getTime() <= now.getTime();
}

const DAY = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Vienna", weekday: "long", month: "long", day: "numeric" });

/** "Friday, December 18" in event time. */
export function deadlineDay(iso: string): string {
  const parts = Object.fromEntries(DAY.formatToParts(new Date(iso)).map((part) => [part.type, part.value]));
  return `${parts.weekday}, ${parts.month} ${parts.day}`;
}
