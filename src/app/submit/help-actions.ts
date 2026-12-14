"use server";

import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { helpRequest, submission, user } from "@/db/schema";
import { HELP_COOLDOWN_MS, helpBlock, parseHelpInput } from "@/lib/help/rules";
import { getSession } from "@/lib/session";

export interface MyHelpRequest {
  status: "open" | "claimed";
  message: string;
  location: string | null;
  createdAt: string;
  mentorName: string | null;
}

/** Whether the caller may ask for help (signed in with a submission), and their open or claimed request. */
export type HelpState = { eligible: false; signedIn: boolean } | { eligible: true; request: MyHelpRequest | null };

export type HelpResult = { ok: true; state: HelpState } | { ok: false; error: string };

const ACTIVE = ["open", "claimed"] as const;

interface Team {
  userId: string;
  submissionId: string;
}

/** The caller's own team; the submission id never comes from the client. */
async function myTeam(): Promise<{ signedIn: false; team: null } | { signedIn: true; team: Team | null }> {
  const session = await getSession();
  if (!session || session.user.banned) return { signedIn: false, team: null };
  const [mine] = await db.select({ id: submission.id }).from(submission).where(eq(submission.submitterId, session.user.id));
  return { signedIn: true, team: mine ? { userId: session.user.id, submissionId: mine.id } : null };
}

async function latestRequest(submissionId: string) {
  const [latest] = await db
    .select({ status: helpRequest.status, message: helpRequest.message, location: helpRequest.location, createdAt: helpRequest.createdAt, mentorName: user.name })
    .from(helpRequest)
    .leftJoin(user, eq(user.id, helpRequest.mentorId))
    .where(eq(helpRequest.submissionId, submissionId))
    .orderBy(desc(helpRequest.createdAt))
    .limit(1);
  return latest ?? null;
}

async function stateOf(submissionId: string): Promise<HelpState> {
  const latest = await latestRequest(submissionId);
  if (!latest || (latest.status !== "open" && latest.status !== "claimed")) return { eligible: true, request: null };
  return {
    eligible: true,
    request: { status: latest.status, message: latest.message, location: latest.location, createdAt: latest.createdAt.toISOString(), mentorName: latest.mentorName },
  };
}

export async function getHelpState(): Promise<HelpState> {
  const { signedIn, team } = await myTeam();
  return team ? stateOf(team.submissionId) : { eligible: false, signedIn };
}

/** Opens a help request for the caller's team: one open or claimed request at a time, one new one per two minutes. */
export async function requestHelp(message: unknown, location: unknown): Promise<HelpResult> {
  const { team } = await myTeam();
  if (!team) return { ok: false, error: "Sign in and pick your repo first." };
  const parsed = parseHelpInput(message, location);
  if (!parsed.ok) return parsed;
  const blocked = helpBlock(await latestRequest(team.submissionId), new Date());
  if (blocked) return { ok: false, error: blocked };
  // One statement, so a double click or a second tab can't slip past the check above; the unique index catches true races.
  const { rows } = await db.execute(sql`
    insert into ${helpRequest} (submission_id, requester_id, message, location)
    select ${team.submissionId}, ${team.userId}, ${parsed.value.message}, ${parsed.value.location}
    where not exists (
      select 1 from ${helpRequest}
      where submission_id = ${team.submissionId}
        and (status in ('open', 'claimed') or created_at > now() - make_interval(secs => ${HELP_COOLDOWN_MS / 1000}))
    )
    on conflict do nothing
    returning id`);
  if (rows.length === 0) return { ok: false, error: "You already asked for help; a mentor will come by." };
  return { ok: true, state: await stateOf(team.submissionId) };
}

/** Withdraws the caller's team's open or claimed request. */
export async function cancelHelp(): Promise<HelpResult> {
  const { team } = await myTeam();
  if (!team) return { ok: false, error: "Sign in and pick your repo first." };
  await db
    .update(helpRequest)
    .set({ status: "cancelled", closedAt: sql`now()` })
    .where(and(eq(helpRequest.submissionId, team.submissionId), inArray(helpRequest.status, ACTIVE)));
  return { ok: true, state: { eligible: true, request: null } };
}
