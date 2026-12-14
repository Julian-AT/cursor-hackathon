import { and, asc, desc, eq, gt, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { helpRequest, staffProfile, submission, teamNote, user } from "@/db/schema";
import { SUBMISSION_NAME, SUBMISSION_TRACK } from "@/lib/admin/queries";
import type { HelpStatRequest } from "@/lib/help/stats";

const QUEUE_COLUMNS = {
  id: helpRequest.id,
  submissionId: helpRequest.submissionId,
  status: helpRequest.status,
  message: helpRequest.message,
  location: helpRequest.location,
  createdAt: helpRequest.createdAt,
  claimedAt: helpRequest.claimedAt,
  closedAt: helpRequest.closedAt,
  mentorId: helpRequest.mentorId,
  mentorName: user.name,
  teamName: SUBMISSION_NAME,
  track: SUBMISSION_TRACK,
  tableLabel: submission.tableLabel,
  repoFullName: submission.repoFullName,
};

/** Open and claimed requests, oldest first, with the team and the mentor on it. */
export async function activeHelpRequests() {
  return db
    .select(QUEUE_COLUMNS)
    .from(helpRequest)
    .innerJoin(submission, eq(submission.id, helpRequest.submissionId))
    .leftJoin(user, eq(user.id, helpRequest.mentorId))
    .where(inArray(helpRequest.status, ["open", "claimed"]))
    .orderBy(asc(helpRequest.createdAt));
}

/** Requests marked done in the last `hours`, latest first. */
export async function recentlyDoneHelpRequests(hours = 3, limit = 10) {
  return db
    .select(QUEUE_COLUMNS)
    .from(helpRequest)
    .innerJoin(submission, eq(submission.id, helpRequest.submissionId))
    .leftJoin(user, eq(user.id, helpRequest.mentorId))
    .where(and(eq(helpRequest.status, "done"), gt(helpRequest.closedAt, sql`now() - make_interval(hours => ${hours})`)))
    .orderBy(desc(helpRequest.closedAt))
    .limit(limit);
}

export type HelpRow = Awaited<ReturnType<typeof activeHelpRequests>>[number];

/** The staff member's tracks; empty means every track. */
export async function staffTracks(userId: string): Promise<string[]> {
  const [row] = await db.select({ tracks: staffProfile.tracks }).from(staffProfile).where(eq(staffProfile.userId, userId));
  return row?.tracks ?? [];
}

/** Every request with what `helpStats` needs. */
export async function helpStatRequests(): Promise<HelpStatRequest[]> {
  return db
    .select({ track: SUBMISSION_TRACK, status: helpRequest.status, createdAt: helpRequest.createdAt, claimedAt: helpRequest.claimedAt, closedAt: helpRequest.closedAt })
    .from(helpRequest)
    .innerJoin(submission, eq(submission.id, helpRequest.submissionId));
}

/** A team's notes, newest first, with the author's name (null once the author's account is gone). */
export async function teamNotes(submissionId: string) {
  return db
    .select({ id: teamNote.id, body: teamNote.body, createdAt: teamNote.createdAt, authorName: user.name })
    .from(teamNote)
    .leftJoin(user, eq(user.id, teamNote.authorId))
    .where(eq(teamNote.submissionId, submissionId))
    .orderBy(desc(teamNote.createdAt));
}
