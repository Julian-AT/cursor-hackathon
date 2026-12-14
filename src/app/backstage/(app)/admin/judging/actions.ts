"use server";

import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { auditLog, evaluation, eventState, submission } from "@/db/schema";
import { assertStaff } from "@/lib/access";
import { isUuid, NOT_WITHDRAWN } from "@/lib/admin/queries";
import { cleanReason } from "@/lib/admin/submissions";
import { getEventState, setEventState } from "@/lib/event-state";
import { hasConflict } from "@/lib/judging/conflict";
import { distribute } from "@/lib/judging/distribute";
import { listJudges, recusals, roundEvaluations, submittedTeams } from "@/lib/judging/queries";
import { readiness } from "@/lib/judging/publication";
import { computeResults, finalAssignments, resultsFingerprint } from "@/lib/judging/results";
import { TRACK_TITLES } from "@/lib/tracks";
import type { ActionResult } from "@/lib/action-result";


/** True while the track round can still change: the final hasn't started. Checked inside the write itself. */
const TRACK_OPEN = sql`not exists (select 1 from ${eventState} where ${eventState.key} = 'finalStartedAt' and ${eventState.value} <> 'null'::jsonb)`;

const MANAGE = { evaluation: ["manage"] } as const satisfies Parameters<typeof assertStaff>[0];

function refresh() {
  revalidatePath("/backstage/admin/judging");
  revalidatePath("/backstage/judging", "layout");
  revalidatePath("/backstage/admin/submissions", "layout");
  revalidatePath("/backstage");
  revalidatePath("/results");
}

export async function setJudgingOpen(open: boolean): Promise<ActionResult> {
  const admin = await assertStaff(MANAGE);
  const state = await getEventState();
  if (open === true && state.results) return { ok: false, error: "Unpublish the results before opening judging again." };
  await db.batch([
    setEventState("judgingOpen", open === true),
    ...(open === true && !state.judgingStartedAt ? [setEventState("judgingStartedAt", new Date().toISOString())] : []),
    db.insert(auditLog).values({ actorId: admin.id, action: open ? "judging.open" : "judging.close", targetId: "judgingOpen" }),
  ]);
  refresh();
  return { ok: true };
}

/** Fills every handed-in team up to `perTeam` track-round judges; existing assignments stay. */
export async function distributeJudges(perTeam: number): Promise<ActionResult> {
  const admin = await assertStaff(MANAGE);
  if (!Number.isInteger(perTeam) || perTeam < 1 || perTeam > 5) return { ok: false, error: "Pick 1 to 5 judges per team." };
  const [judges, teams, existing, excluded] = await Promise.all([
    listJudges(),
    submittedTeams(),
    db
      .select({ judgeId: evaluation.judgeId, submissionId: evaluation.submissionId })
      .from(evaluation)
      .innerJoin(submission, eq(submission.id, evaluation.submissionId))
      .where(and(eq(evaluation.round, "track"), eq(submission.status, "submitted"), NOT_WITHDRAWN)),
    recusals(),
  ]);
  if (judges.length === 0) return { ok: false, error: "There are no judges yet. Invite them in People." };
  const { presentJudges, finalStartedAt } = await getEventState();
  if (finalStartedAt) return { ok: false, error: "The final has started; the track round is frozen." };
  const available = presentJudges.length > 0 ? judges.filter((judge) => presentJudges.includes(judge.id)) : judges;
  if (available.length === 0) return { ok: false, error: "None of the judges marked present is still a judge." };
  // Absent judges' existing assignments still count as cover; "Release" hands them back first.
  const { assignments, short } = distribute({ judges: available, covering: judges.map((judge) => judge.id), teams, existing, excluded, perTeam });
  if (assignments.length > 0) {
    await db.batch([
      db
        .insert(evaluation)
        .values(assignments.map((a) => ({ ...a, round: "track" as const })))
        .onConflictDoNothing(),
      db.insert(auditLog).values({ actorId: admin.id, action: "judging.distribute", targetId: "track", data: { perTeam, added: assignments.length, short: short.length } }),
    ]);
  }
  refresh();
  const shortNote = short.length ? ` ${short.length} ${short.length === 1 ? "team has" : "teams have"} fewer than ${perTeam}: not enough judges for the track without a conflict.` : "";
  return { ok: true, message: `Added ${assignments.length} ${assignments.length === 1 ? "assignment" : "assignments"}.${shortNote}` };
}

/** Assigns one judge to one team in the track round by hand, refusing conflicts and teams outside the judge's tracks. */
export async function assignJudge(judgeId: string, submissionId: string): Promise<ActionResult> {
  const admin = await assertStaff(MANAGE);
  const round = "track" as const;
  if ((await getEventState()).finalStartedAt) return { ok: false, error: "The final has started; the track round is frozen." };
  const [judges, teams] = await Promise.all([listJudges(), submittedTeams()]);
  const judge = judges.find((j) => j.id === judgeId);
  const team = teams.find((t) => t.id === submissionId);
  if (!judge) return { ok: false, error: "Pick a judge." };
  if (!team) return { ok: false, error: "Pick a handed-in team." };
  if (hasConflict(judge, team)) return { ok: false, error: `${judge.name} is on that team.` };
  if ((await recusals()).some((pair) => pair.judgeId === judge.id && pair.submissionId === team.id)) {
    return { ok: false, error: `${judge.name} handed that team back (knows them).` };
  }
  if (judge.tracks.length > 0 && (team.track === null || !judge.tracks.includes(team.track))) {
    return { ok: false, error: `${judge.name} judges ${judge.tracks.join(", ")} only. Add the track in People first.` };
  }
  const inserted = await db.insert(evaluation).values({ judgeId, submissionId, round }).onConflictDoNothing().returning({ id: evaluation.id });
  if (inserted.length === 0) return { ok: false, error: `${judge.name} already has that team.` };
  await db.insert(auditLog).values({ actorId: admin.id, action: "judging.assign", targetId: inserted[0].id, data: { judgeId, submissionId, round } });
  refresh();
  return { ok: true };
}

/** Removes an assignment, with any scores on it. Delete and audit are one statement, so the scores are never lost unlogged. */
export async function revokeEvaluation(evaluationId: string): Promise<ActionResult> {
  const admin = await assertStaff(MANAGE);
  if (!isUuid(evaluationId)) return { ok: false, error: "That assignment doesn't exist." };
  const { rows } = await db.execute(sql`
    with removed as (
      delete from ${evaluation}
      where ${evaluation.id} = ${evaluationId} and (${evaluation.round} = 'final' or ${TRACK_OPEN})
      returning *
    )
    insert into ${auditLog} (actor_id, action, target_id, data)
    select ${admin.id}, 'judging.revoke', removed.id::text, to_jsonb(removed) from removed
    returning id`);
  if (rows.length === 0) return { ok: false, error: "That assignment doesn't exist any more, or the track round is frozen (the final has started)." };
  refresh();
  return { ok: true };
}

/** Turns a final evaluation back into a draft so its judge can change it. */
export async function reopenEvaluation(evaluationId: string): Promise<ActionResult> {
  const admin = await assertStaff(MANAGE);
  if (!isUuid(evaluationId)) return { ok: false, error: "That assignment doesn't exist." };
  const { finalStartedAt } = await getEventState();
  const reopened = await db
    .update(evaluation)
    .set({ status: "draft", finalizedAt: null })
    .where(and(eq(evaluation.id, evaluationId), eq(evaluation.status, "final"), finalStartedAt ? eq(evaluation.round, "final") : undefined))
    .returning({ id: evaluation.id });
  if (reopened.length === 0) {
    return { ok: false, error: finalStartedAt ? "Only final-round scores can be reopened once the final has started." : "Only final evaluations can be reopened." };
  }
  await db.insert(auditLog).values({ actorId: admin.id, action: "judging.reopen", targetId: evaluationId });
  refresh();
  return { ok: true };
}

/** Picks the teams that go to the final; only handed-in teams count. */
export async function setFinalists(submissionIds: unknown): Promise<ActionResult> {
  const admin = await assertStaff(MANAGE);
  if (!Array.isArray(submissionIds) || !submissionIds.every((id) => typeof id === "string")) return { ok: false, error: "Pick the finalists." };
  const [state, teams] = await Promise.all([getEventState(), submittedTeams()]);
  // Judges' queues, the ranking and the results all follow this list; changing it mid-final would split them.
  if (state.finalStartedAt) return { ok: false, error: "The final has started; the finalists are fixed." };
  const handedIn = new Set(teams.map((team) => team.id));
  const finalists = [...new Set(submissionIds as string[])];
  if (!finalists.every((id) => handedIn.has(id))) return { ok: false, error: "A picked team hasn't handed in." };
  await db.batch([
    setEventState("finalists", finalists),
    db.insert(auditLog).values({ actorId: admin.id, action: "judging.finalists", targetId: "finalists", data: { finalists } }),
  ]);
  refresh();
  return { ok: true, message: `${finalists.length} ${finalists.length === 1 ? "finalist" : "finalists"} saved.` };
}

/** Assigns every judge to every finalist (minus conflicts) and opens the final; rerunning adds only what's missing. */
export async function startFinal(): Promise<ActionResult> {
  const admin = await assertStaff(MANAGE);
  const [state, judges, teams] = await Promise.all([getEventState(), listJudges(), submittedTeams()]);
  if (state.judgingOpen && !state.finalStartedAt) return { ok: false, error: "Close judging first, so the track scores are final." };
  const finalists = teams.filter((team) => state.finalists.includes(team.id));
  if (finalists.length === 0) return { ok: false, error: "Pick the finalists first." };
  if (finalists.length !== state.finalists.length) return { ok: false, error: "A finalist is back in draft or withdrawn. Save the finalists again." };
  const available = state.presentJudges.length > 0 ? judges.filter((judge) => state.presentJudges.includes(judge.id)) : judges;
  if (available.length === 0) return { ok: false, error: "There are no judges present." };
  const excluded = await recusals();
  const assignments = finalAssignments(available, finalists).filter((a) => !excluded.some((pair) => pair.judgeId === a.judgeId && pair.submissionId === a.submissionId));
  const uncovered = finalists.filter((team) => !assignments.some((a) => a.submissionId === team.id));
  if (uncovered.length > 0) return { ok: false, error: `No present judge can score ${uncovered.map((team) => team.name ?? "Untitled").join(", ")} (all are on the team or handed it back).` };
  const startedAt = state.finalStartedAt ?? new Date().toISOString();
  await db.batch([
    db
      .insert(evaluation)
      .values(assignments.map((a) => ({ ...a, round: "final" as const })))
      .onConflictDoNothing(),
    setEventState("finalStartedAt", startedAt),
    db.insert(auditLog).values({ actorId: admin.id, action: "judging.final", targetId: "final", data: { finalists: finalists.length, assignments: assignments.length } }),
  ]);
  refresh();
  const scoring = state.judgingOpen ? "scoring open" : "scoring closed until you open it";
  return { ok: true, message: `Final started: ${finalists.length} finalists, every judge on each (except their own team); ${scoring}.` };
}

/** Snapshots the winners: each track's first place and the final's top three. */
/**
 * Publishes the winners. `expected` (from the staged reveal) is the fingerprint of what was just shown; publishing is
 * refused if the scores have changed since, so the public never sees different winners than the room.
 */
export async function publishResults(allowIncomplete = false, expected?: string): Promise<ActionResult> {
  const admin = await assertStaff({ results: ["publish"] });
  const [state, teams, trackEvaluations, finalEvaluations] = await Promise.all([getEventState(), submittedTeams(), roundEvaluations("track"), roundEvaluations("final")]);
  // Closed judging is the cutoff: no score can change between this read and the snapshot.
  const ready = readiness(state, teams, trackEvaluations, finalEvaluations);
  if (ready.blocker) return { ok: false, error: ready.blocker };
  if (!ready.complete && allowIncomplete !== true) return { ok: false, error: `Scores still missing: ${ready.summary}.` };
  const finalists = teams.filter((team) => state.finalists.includes(team.id)).map((team) => team.id);
  const results = computeResults({
    teams: teams.map((team) => ({
      id: team.id,
      submissionId: team.id,
      name: team.name ?? "Untitled",
      repoFullName: team.repoFullName,
      track: team.track,
      members: [team.submitterLogin, ...team.teammates],
    })),
    tracks: TRACK_TITLES,
    trackEvaluations,
    finalEvaluations,
    finalists,
    now: new Date(),
  });
  if (typeof expected === "string" && expected !== resultsFingerprint(results)) {
    return { ok: false, error: "The scores changed since the reveal started. Reload the reveal to see the current winners." };
  }
  await db.batch([
    setEventState("results", results),
    db.insert(auditLog).values({ actorId: admin.id, action: "results.publish", targetId: "results", data: { overall: results.overall.length } }),
  ]);
  refresh();
  return { ok: true, message: "Results are public." };
}

export async function unpublishResults(): Promise<ActionResult> {
  const admin = await assertStaff({ results: ["publish"] });
  await db.batch([setEventState("results", null), db.insert(auditLog).values({ actorId: admin.id, action: "results.unpublish", targetId: "results" })]);
  refresh();
  return { ok: true, message: "Results are hidden again." };
}

/**
 * Undoes the final for a rerun (e.g. after the rehearsal): clears finalists, start time and published results,
 * and removes the final-round evaluations, which go into the audit log in the same statement.
 */
export async function resetFinal(): Promise<ActionResult> {
  const admin = await assertStaff({ evaluation: ["manage"], results: ["publish"] });
  await db.batch([
    db.execute(sql`
      with removed as (delete from ${evaluation} where ${evaluation.round} = 'final' returning *)
      insert into ${auditLog} (actor_id, action, target_id, data)
      select ${admin.id}, 'judging.reset-final', 'final', jsonb_build_object('evaluations', coalesce(jsonb_agg(to_jsonb(removed)), '[]'::jsonb)) from removed`),
    setEventState("finalists", []),
    setEventState("finalStartedAt", null),
    setEventState("results", null),
    // An open final would otherwise turn into open track scoring the moment the final is gone.
    setEventState("judgingOpen", false),
  ]);
  refresh();
  return { ok: true, message: "The final is reset: no finalists, no final scores, nothing published, judging closed." };
}

/** Marks a judge present (or not) at the briefing; Distribute then uses only present judges. */
export async function setPresence(judgeId: unknown, present: unknown): Promise<ActionResult> {
  const admin = await assertStaff(MANAGE);
  if (typeof judgeId !== "string" || typeof present !== "boolean") return { ok: false, error: "Pick a judge." };
  const judges = await listJudges();
  if (!judges.some((judge) => judge.id === judgeId)) return { ok: false, error: "That account isn't a judge." };
  const id = JSON.stringify(judgeId);
  // In SQL, so two admins ticking at once don't overwrite each other's list.
  const list = sql`coalesce(nullif(${eventState.value}, 'null'::jsonb), '[]'::jsonb)`;
  const value = present ? sql`(select coalesce(jsonb_agg(distinct x), '[]'::jsonb) from jsonb_array_elements(${list} || ${id}::jsonb) x)` : sql`${list} - ${judgeId}`;
  await db.batch([
    db.execute(sql`
      insert into ${eventState} (key, value) values ('presentJudges', ${present ? sql`jsonb_build_array(${judgeId}::text)` : sql`'[]'::jsonb`})
      on conflict (key) do update set value = ${value}`),
    db.insert(auditLog).values({ actorId: admin.id, action: present ? "judging.present" : "judging.absent", targetId: judgeId }),
  ]);
  refresh();
  return { ok: true };
}

/** Hands back a judge's open track-round teams (a no-show), in one audit row, so Distribute can give them to others. */
export async function releaseJudge(judgeId: unknown): Promise<ActionResult> {
  const admin = await assertStaff(MANAGE);
  if (typeof judgeId !== "string" || !judgeId) return { ok: false, error: "Pick a judge." };
  const [before, judges] = await Promise.all([getEventState(), listJudges()]);
  if (before.finalStartedAt) return { ok: false, error: "The final has started; the track round is frozen." };
  const current = judges.map((judge) => judge.id);
  // Presence may still list someone who lost the judge role; only current judges can take the teams.
  const present = (before.presentJudges.length > 0 ? before.presentJudges.filter((id) => current.includes(id)) : current).filter((id) => id !== judgeId);
  // An empty list means "everyone", which would include the judge being released.
  if (present.length === 0) return { ok: false, error: "Mark another judge present first; nobody would be left to take the teams." };
  const { rows } = await db.execute(sql`
    with removed as (
      delete from ${evaluation}
      where ${evaluation.judgeId} = ${judgeId} and ${evaluation.round} = 'track' and ${evaluation.status} <> 'final'
        and ${evaluation.submissionId}::text not in (select jsonb_array_elements_text(${eventState.value}) from ${eventState} where ${eventState.key} = 'withdrawn' and jsonb_typeof(${eventState.value}) = 'array')
      returning *
    ), logged as (
      insert into ${auditLog} (actor_id, action, target_id, data)
      select ${admin.id}, 'judging.release', ${judgeId}, jsonb_build_object('evaluations', jsonb_agg(to_jsonb(removed)))
      from removed
      having count(*) > 0
    )
    select count(*)::int as n from removed`);
  const n = Number((rows[0] as { n?: number } | undefined)?.n ?? 0);
  if (n === 0) return { ok: false, error: "That judge has no open teams." };
  // A released judge is absent, or the next Distribute would hand the teams straight back (lowest load).
  await setEventState("presentJudges", present);
  refresh();
  return { ok: true, message: `Released ${n} ${n === 1 ? "team" : "teams"} and marked the judge absent. Distribute again to cover them.` };
}

/** Sets the pitch order of the finalists (same teams, new order); the judges' final queue and the MC sheet follow it. */
export async function setPitchOrder(submissionIds: unknown): Promise<ActionResult> {
  const admin = await assertStaff(MANAGE);
  const { finalists } = await getEventState();
  const order = Array.isArray(submissionIds) && submissionIds.every((id) => typeof id === "string") ? [...new Set(submissionIds as string[])] : null;
  if (!order || order.length !== finalists.length || !order.every((id) => finalists.includes(id))) {
    return { ok: false, error: "The finalists changed meanwhile. Reload and try again." };
  }
  await db.batch([
    setEventState("finalists", order),
    db.insert(auditLog).values({ actorId: admin.id, action: "judging.pitch-order", targetId: "finalists", data: { order } }),
  ]);
  refresh();
  return { ok: true };
}

/**
 * Takes a team out of judging (a duplicate or test entry) or puts it back. Its evaluations stay in the database but drop
 * out of queues, ranking and results while it is withdrawn.
 */
export async function setWithdrawn(submissionId: unknown, withdrawn: unknown, reason: unknown): Promise<ActionResult> {
  const admin = await assertStaff(MANAGE);
  if (!isUuid(submissionId) || typeof withdrawn !== "boolean") return { ok: false, error: "That team doesn't exist." };
  const state = await getEventState();
  // Withdrawing (or restoring) a team changes the track ranking, which is frozen once the final has started.
  if (state.finalStartedAt || state.results) return { ok: false, error: "Not once the final has started: reset the final first." };
  const why = withdrawn ? cleanReason(reason) : ({ ok: true, value: null } as const);
  if (!why.ok) return why;
  const id = JSON.stringify(submissionId);
  const list = sql`coalesce(nullif(${eventState.value}, 'null'::jsonb), '[]'::jsonb)`;
  const value = withdrawn ? sql`(select coalesce(jsonb_agg(distinct x), '[]'::jsonb) from jsonb_array_elements(${list} || ${id}::jsonb) x)` : sql`${list} - ${submissionId}`;
  await db.batch([
    db.execute(sql`
      insert into ${eventState} (key, value) values ('withdrawn', ${withdrawn ? sql`jsonb_build_array(${submissionId}::text)` : sql`'[]'::jsonb`})
      on conflict (key) do update set value = ${value}`),
    db.insert(auditLog).values({ actorId: admin.id, action: withdrawn ? "judging.withdraw" : "judging.restore", targetId: submissionId, reason: why.value }),
  ]);
  refresh();
  return { ok: true };
}

/**
 * Deletes every track-round assignment and score into one audit row and closes judging, for cleaning up after the
 * rehearsal. Refused once the final has started (reset the final first).
 */
export async function resetTrackRound(): Promise<ActionResult> {
  const admin = await assertStaff({ evaluation: ["manage"], results: ["publish"] });
  const state = await getEventState();
  if (state.finalStartedAt || state.finalists.length > 0 || state.results) return { ok: false, error: "Reset the final first." };
  await db.batch([
    db.execute(sql`
      with removed as (delete from ${evaluation} where ${evaluation.round} = 'track' returning *)
      insert into ${auditLog} (actor_id, action, target_id, data)
      select ${admin.id}, 'judging.reset-track', 'track', jsonb_build_object('evaluations', coalesce(jsonb_agg(to_jsonb(removed)), '[]'::jsonb)) from removed`),
    setEventState("judgingOpen", false),
    setEventState("judgingStartedAt", null),
    // Rehearsal presence and hand-backs (`recusals()` counts from this reset) don't carry into the event.
    setEventState("presentJudges", []),
  ]);
  refresh();
  return { ok: true, message: "The track round is reset: no assignments, no scores, no presence, judging closed." };
}
