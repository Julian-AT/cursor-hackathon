"use server";

import { and, eq, type SQL, sql } from "drizzle-orm";
import { db } from "@/db";
import { helpRequest, submission, teamNote } from "@/db/schema";
import { assertStaff, type Viewer } from "@/lib/access";
import type { ActionResult } from "@/lib/action-result";
import { isUuid } from "@/lib/admin/queries";
import { parseNote } from "@/lib/help/rules";

const GONE: ActionResult = { ok: false, error: "This request has moved on; the list is up to date now." };

/** Admins may finish or release any claimed request (a mentor who walked off); mentors only their own. */
function claimedBy(viewer: Viewer): SQL | undefined {
  return viewer.roles.includes("admin") ? undefined : eq(helpRequest.mentorId, viewer.id);
}

/** Takes an open request: it leaves the queue and the team sees the mentor's name. */
export async function claimHelp(id: unknown): Promise<ActionResult> {
  const viewer = await assertStaff({ help: ["handle"] });
  if (!isUuid(id)) return GONE;
  const rows = await db
    .update(helpRequest)
    .set({ status: "claimed", mentorId: viewer.id, claimedAt: sql`now()` })
    .where(and(eq(helpRequest.id, id), eq(helpRequest.status, "open")))
    .returning({ id: helpRequest.id });
  return rows.length ? { ok: true } : { ok: false, error: "Someone else took this one, or the team withdrew it." };
}

export async function finishHelp(id: unknown): Promise<ActionResult> {
  const viewer = await assertStaff({ help: ["handle"] });
  if (!isUuid(id)) return GONE;
  const rows = await db
    .update(helpRequest)
    .set({ status: "done", closedAt: sql`now()` })
    .where(and(eq(helpRequest.id, id), eq(helpRequest.status, "claimed"), claimedBy(viewer)))
    .returning({ id: helpRequest.id });
  return rows.length ? { ok: true } : GONE;
}

/** Puts a claimed request back at its place in the queue (it keeps its original time). */
export async function releaseHelp(id: unknown): Promise<ActionResult> {
  const viewer = await assertStaff({ help: ["handle"] });
  if (!isUuid(id)) return GONE;
  const rows = await db
    .update(helpRequest)
    .set({ status: "open", mentorId: null, claimedAt: null })
    .where(and(eq(helpRequest.id, id), eq(helpRequest.status, "claimed"), claimedBy(viewer)))
    .returning({ id: helpRequest.id });
  return rows.length ? { ok: true } : GONE;
}

/** A staff-only note on a team; the team never sees it. */
export async function addTeamNote(submissionId: unknown, body: unknown): Promise<ActionResult> {
  const viewer = await assertStaff({ note: ["write"] });
  const note = parseNote(body);
  if (!note.ok) return note;
  if (!isUuid(submissionId)) return { ok: false, error: "That team doesn't exist." };
  const [team] = await db.select({ id: submission.id }).from(submission).where(eq(submission.id, submissionId));
  if (!team) return { ok: false, error: "That team doesn't exist." };
  await db.insert(teamNote).values({ submissionId: team.id, authorId: viewer.id, body: note.value });
  return { ok: true };
}
