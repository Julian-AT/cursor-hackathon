import { inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { eventState } from "@/db/schema";
import type { PublishedResults } from "@/lib/judging/results";

/** Every event-wide switch with its default; rows exist only once an admin changes one. */
export interface EventState {
  judgingOpen: boolean;
  /** ISO time judging was first opened; the phase is "judging" from then on, even before the deadline. */
  judgingStartedAt: string | null;
  /** ISO time the final round started, or null before it. */
  finalStartedAt: string | null;
  finalists: string[];
  /** The published winners, or null while unpublished. */
  results: PublishedResults | null;
  /** One line every staff page shows, or null. */
  notice: StaffNotice | null;
  /** Judges marked present at the briefing; empty means presence isn't tracked and every judge counts. */
  presentJudges: string[];
  /** Submissions taken out of judging (duplicates, test entries): no judges, no ranking, no results. */
  withdrawn: string[];
}

export const NOTICE_MAX = 200;

export interface StaffNotice {
  text: string;
  /** ISO time it was posted. */
  at: string;
}

const DEFAULTS: EventState = { judgingOpen: false, judgingStartedAt: null, finalStartedAt: null, finalists: [], results: null, notice: null, presentJudges: [], withdrawn: [] };
const KEYS = Object.keys(DEFAULTS) as (keyof EventState)[];

export async function getEventState(): Promise<EventState> {
  const rows = await db.select().from(eventState).where(inArray(eventState.key, KEYS));
  const state = { ...DEFAULTS };
  for (const row of rows) Object.assign(state, { [row.key]: row.value });
  return state;
}

export function setEventState<K extends keyof EventState>(key: K, value: EventState[K]) {
  // Drizzle sends a JS null as SQL NULL; the column holds JSON, so "no value" is the JSON literal null.
  const json = value === null ? sql`'null'::jsonb` : value;
  return db.insert(eventState).values({ key, value: json }).onConflictDoUpdate({ target: eventState.key, set: { value: json } });
}
