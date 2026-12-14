import { and, count, desc, eq, gte, ilike, like, or, type SQL, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/db";
import { auditLog, submission, user } from "@/db/schema";
import { SUBMISSION_NAME } from "@/lib/admin/queries";
import { actionLabel } from "@/lib/audit-actions";
import { clockVienna, formatVienna } from "@/lib/vienna-time";

export const ACTIVITY_KINDS = [
  { id: "teams", label: "Teams", prefix: "submission" },
  { id: "judging", label: "Judging", prefix: "judging" },
  { id: "people", label: "People", prefix: "user" },
  { id: "notices", label: "Notices", prefix: "notice" },
  { id: "results", label: "Results", prefix: "results" },
  { id: "settings", label: "Settings", prefix: "settings" },
  { id: "github", label: "GitHub", prefix: "github" },
] as const;
export type ActivityKind = (typeof ACTIVITY_KINDS)[number]["id"];

export const ACTIVITY_RANGES = [
  { id: "hour", label: "Last hour" },
  { id: "today", label: "Today" },
  { id: "all", label: "All time" },
] as const;
export type ActivityRange = (typeof ACTIVITY_RANGES)[number]["id"];

export const ACTIVITY_PAGE_SIZE = 50;
/** The CSV holds at most this many rows; the whole event logs a few hundred. */
export const ACTIVITY_EXPORT_LIMIT = 10_000;

export interface ActivityFilters {
  kind: ActivityKind | null;
  /** The acting account's id. */
  actor: string | null;
  q: string;
  range: ActivityRange;
  /** 1-based. */
  page: number;
}

type SearchParams = Record<string, string | string[] | undefined> | URLSearchParams;

function single(params: SearchParams, key: string): string {
  const value = params instanceof URLSearchParams ? params.get(key) : params[key];
  return typeof value === "string" ? value : "";
}

/** The Activity filters from the URL (page props or a request's search params); anything unknown means "no filter". */
export function parseActivityFilters(params: SearchParams): ActivityFilters {
  const kind = ACTIVITY_KINDS.find((k) => k.id === single(params, "kind"))?.id ?? null;
  const range = ACTIVITY_RANGES.find((r) => r.id === single(params, "range"))?.id ?? "all";
  const actor = single(params, "actor").trim().slice(0, 100);
  const page = Number(single(params, "page"));
  return {
    kind,
    actor: actor || null,
    q: single(params, "q").trim().slice(0, 100),
    range,
    page: Number.isInteger(page) && page >= 1 ? Math.min(page, 10_000) : 1,
  };
}

/** The query string for these filters with `change` applied; any change except `page` itself goes back to page 1. */
export function activityQuery(filters: ActivityFilters, change: Partial<ActivityFilters> = {}): string {
  const next = { ...filters, page: 1, ...change };
  const query = new URLSearchParams();
  if (next.kind) query.set("kind", next.kind);
  if (next.actor) query.set("actor", next.actor);
  if (next.q) query.set("q", next.q);
  if (next.range !== "all") query.set("range", next.range);
  if (next.page > 1) query.set("page", String(next.page));
  const qs = query.toString();
  return qs ? `?${qs}` : "";
}

export function kindOf(action: string): ActivityKind | null {
  const prefix = action.split(".")[0];
  return ACTIVITY_KINDS.find((k) => k.prefix === prefix)?.id ?? null;
}

const VIENNA_PARTS = new Intl.DateTimeFormat("en-US", {
  timeZone: "Europe/Vienna",
  hourCycle: "h23",
  year: "numeric",
  month: "numeric",
  day: "numeric",
  hour: "numeric",
  minute: "numeric",
  second: "numeric",
});

function viennaWall(at: Date): { year: number; month: number; day: number; utc: number } {
  const parts = Object.fromEntries(VIENNA_PARTS.formatToParts(at).map((part) => [part.type, Number(part.value)]));
  return { year: parts.year, month: parts.month, day: parts.day, utc: Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second) };
}

function viennaOffset(at: Date): number {
  return viennaWall(at).utc - Math.floor(at.getTime() / 1000) * 1000;
}

/** Midnight of `now`'s day in Vienna, also on the days the clocks change. */
export function viennaDayStart(now: Date): Date {
  const { year, month, day } = viennaWall(now);
  const midnight = Date.UTC(year, month - 1, day);
  const guess = midnight - viennaOffset(now);
  return new Date(midnight - viennaOffset(new Date(guess)));
}

/** The earliest entry a range shows; null for all time. */
export function rangeStart(range: ActivityRange, now: Date): Date | null {
  if (range === "hour") return new Date(now.getTime() - 3_600_000);
  if (range === "today") return viennaDayStart(now);
  return null;
}

export function pageCount(total: number): number {
  return Math.max(1, Math.ceil(total / ACTIVITY_PAGE_SIZE));
}

/** The part after the action: "title → Foo", "until 18 Dec, 18:30", the notice text. Empty when the action says it all. */
export function auditDetail(action: string, data: Record<string, unknown> | null): string {
  const after = data?.after;
  const shown = after === null || after === undefined ? "nothing" : Array.isArray(after) ? after.join(", ") : String(after);
  if (action === "submission.correct") return `${typeof data?.field === "string" ? data.field.split(".").at(-1) : ""} → ${shown}`.trim();
  if (action === "submission.table") return `table → ${shown}`;
  if (action === "submission.unlock" && typeof after === "string") return `until ${formatVienna(new Date(after))}`;
  if (action === "user.invite" && Array.isArray(data?.roles)) return `as ${data.roles.join(", ")}`;
  if (action === "user.access") return `roles → ${shown}`;
  if (action === "judging.distribute" && typeof data?.added === "number") return `${data.added} added, ${data.perTeam} per team`;
  if (action === "submission.bulk-unlock" && typeof data?.until === "string") return `${data.count} teams until ${clockVienna(new Date(data.until))}`;
  if (action === "notice.post" && typeof data?.text === "string") return data.text;
  return "";
}

export type ActivityTarget = { kind: "team"; id: string; name: string } | { kind: "person"; label: string } | null;

interface TargetFields {
  action: string;
  data: Record<string, unknown> | null;
  teamId: string | null;
  teamName: string | null;
  targetName: string | null;
  targetEmail: string | null;
}

/** What an entry is about: the team it names, the account (by email for access changes), or nothing for event-wide ones. */
export function activityTarget(entry: TargetFields): ActivityTarget {
  if (entry.teamId) return { kind: "team", id: entry.teamId, name: entry.teamName ?? "Untitled team" };
  if (entry.action.startsWith("user.")) {
    const email = entry.targetEmail ?? (typeof entry.data?.email === "string" ? entry.data.email : null);
    return { kind: "person", label: email ?? "a deleted account" };
  }
  if (entry.targetName) return { kind: "person", label: entry.targetName };
  return null;
}

export interface ActivityEntry extends TargetFields {
  id: string;
  targetId: string;
  reason: string | null;
  createdAt: Date;
  actorId: string | null;
  actorName: string | null;
  actorEmail: string | null;
}

/** The filtered log as CSV rows: readable columns first, then raw data and ids. */
export function activityCsvRows(entries: readonly ActivityEntry[]): (string | null)[][] {
  const header = ["time_utc", "time_vienna", "actor", "actor_email", "action", "what", "team", "target", "detail", "reason", "data", "team_id", "target_id", "entry_id"];
  const rows = entries.map((entry) => {
    const target = activityTarget(entry);
    return [
      entry.createdAt.toISOString(),
      formatVienna(entry.createdAt),
      entry.actorName,
      entry.actorEmail,
      entry.action,
      actionLabel(entry.action),
      target?.kind === "team" ? target.name : null,
      target?.kind === "person" ? target.label : null,
      auditDetail(entry.action, entry.data) || null,
      entry.reason,
      entry.data ? JSON.stringify(entry.data) : null,
      entry.teamId,
      entry.targetId,
      entry.id,
    ];
  });
  return [header, ...rows];
}

const targetUser = alias(user, "target_user");
/** Judging rows name their team in `data` (camelCase from admin actions, snake_case from judges' recusals). */
const TEAM_KEY = sql`coalesce(${auditLog.data}->>'submissionId', ${auditLog.data}->>'submission_id', ${auditLog.targetId})`;

function likePattern(text: string): string {
  return `%${text.replace(/[\\%_]/g, (char) => `\\${char}`)}%`;
}

/** Every filter but the kind, so the kind tabs can count what each would show. */
function baseWhere(filters: ActivityFilters, now: Date): SQL[] {
  const where: SQL[] = [];
  if (filters.actor) where.push(eq(auditLog.actorId, filters.actor));
  const since = rangeStart(filters.range, now);
  if (since) where.push(gte(auditLog.createdAt, since));
  if (filters.q) {
    const pattern = likePattern(filters.q);
    const match = or(
      sql`${SUBMISSION_NAME} ilike ${pattern}`,
      ilike(targetUser.email, pattern),
      sql`${auditLog.data}->>'email' ilike ${pattern}`,
      ilike(auditLog.reason, pattern),
    );
    if (match) where.push(match);
  }
  return where;
}

function kindWhere(kind: ActivityKind | null): SQL[] {
  const prefix = ACTIVITY_KINDS.find((k) => k.id === kind)?.prefix;
  return prefix ? [like(auditLog.action, `${prefix}.%`)] : [];
}

function selectEntries(where: SQL | undefined) {
  return db
    .select({
      id: auditLog.id,
      action: auditLog.action,
      targetId: auditLog.targetId,
      reason: auditLog.reason,
      data: auditLog.data,
      createdAt: auditLog.createdAt,
      actorId: auditLog.actorId,
      actorName: user.name,
      actorEmail: user.email,
      teamId: submission.id,
      teamName: SUBMISSION_NAME,
      targetName: targetUser.name,
      targetEmail: targetUser.email,
    })
    .from(auditLog)
    .leftJoin(user, eq(user.id, auditLog.actorId))
    .leftJoin(submission, sql`${submission.id}::text = ${TEAM_KEY}`)
    .leftJoin(targetUser, eq(targetUser.id, auditLog.targetId))
    .where(where)
    .orderBy(desc(auditLog.createdAt), desc(auditLog.id));
}

/** One page of the filtered log, newest first, with the total and what each kind tab would count. */
export async function activityPage(filters: ActivityFilters, now: Date = new Date()) {
  const base = baseWhere(filters, now);
  const [entries, [{ total }], byKind] = await Promise.all([
    selectEntries(and(...base, ...kindWhere(filters.kind)))
      .limit(ACTIVITY_PAGE_SIZE)
      .offset((filters.page - 1) * ACTIVITY_PAGE_SIZE),
    db
      .select({ total: count() })
      .from(auditLog)
      .leftJoin(submission, sql`${submission.id}::text = ${TEAM_KEY}`)
      .leftJoin(targetUser, eq(targetUser.id, auditLog.targetId))
      .where(and(...base, ...kindWhere(filters.kind))),
    db
      .select({ prefix: sql<string>`split_part(${auditLog.action}, '.', 1)`, n: count() })
      .from(auditLog)
      .leftJoin(submission, sql`${submission.id}::text = ${TEAM_KEY}`)
      .leftJoin(targetUser, eq(targetUser.id, auditLog.targetId))
      .where(and(...base))
      .groupBy(sql`split_part(${auditLog.action}, '.', 1)`),
  ]);
  const kindCount = (kind: ActivityKind | null) =>
    byKind.filter((row) => !kind || row.prefix === ACTIVITY_KINDS.find((k) => k.id === kind)?.prefix).reduce((sum, row) => sum + row.n, 0);
  return { entries, total, kindCount };
}

/** Every filtered entry for the CSV, newest first. */
export async function activityExport(filters: ActivityFilters, now: Date = new Date()): Promise<ActivityEntry[]> {
  return selectEntries(and(...baseWhere(filters, now), ...kindWhere(filters.kind))).limit(ACTIVITY_EXPORT_LIMIT);
}

/** Everyone who has acted, for the actor filter: admins, plus judges for their own recusals. */
export async function activityActors() {
  return db
    .selectDistinct({ id: user.id, name: user.name, email: user.email })
    .from(auditLog)
    .innerJoin(user, eq(user.id, auditLog.actorId))
    .orderBy(user.name, user.id);
}
