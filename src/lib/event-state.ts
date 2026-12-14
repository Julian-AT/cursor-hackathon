import { count, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { eventState, submission } from "@/db/schema";
import { effectiveDeadline, type Prizes } from "@/lib/event-settings";
import type { PublishedResults } from "@/lib/judging/results";
import type { ScheduleItem } from "@/lib/schedule";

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
  /** An admin's submission deadline (ISO); null keeps `SUBMISSION_DEADLINE`. Read it through `submissionDeadline()`. */
  deadlineOverride: string | null;
  /** An admin's run of show; null keeps `DEFAULT_RUN_OF_SHOW`. */
  runOfShow: ScheduleItem[] | null;
  prizes: Prizes;
}

export const NOTICE_MAX = 200;

export interface StaffNotice {
  text: string;
  /** ISO time it was posted. */
  at: string;
}

const DEFAULTS: EventState = { judgingOpen: false, judgingStartedAt: null, finalStartedAt: null, finalists: [], results: null, notice: null, presentJudges: [], withdrawn: [], deadlineOverride: null, runOfShow: null, prizes: {} };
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

/** The effective submission deadline (ISO): the admin's override, else `SUBMISSION_DEADLINE`. One row read. */
export async function submissionDeadline(): Promise<string> {
  const [row] = await db.select({ value: eventState.value }).from(eventState).where(eq(eventState.key, "deadlineOverride" satisfies keyof EventState));
  return effectiveDeadline(typeof row?.value === "string" ? row.value : null);
}

/** Teams that started but haven't handed in: the ones a deadline moved into the past would close. */
export async function countDrafts(): Promise<number> {
  const [row] = await db.select({ drafts: count() }).from(submission).where(eq(submission.status, "draft"));
  return row?.drafts ?? 0;
}
