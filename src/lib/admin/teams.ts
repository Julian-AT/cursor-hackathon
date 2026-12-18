import { completeness, type FlagAccess, matchesView, teamFlags, type TeamView, visibleFlags } from "@/lib/admin/flags";
import { teamDirectory } from "@/lib/admin/queries";
import type { SubmissionFilters } from "@/lib/admin/submissions";
import { submissionDeadline } from "@/lib/event-state";
import { listJudges, roundEvaluations } from "@/lib/judging/queries";
import { coverage, type TeamCoverage } from "@/lib/judging/progress";

const NO_JUDGES: TeamCoverage = { assigned: 0, done: 0, states: [], full: false, short: true, spread: null, farApart: false };

/**
 * Every team matching the search and track, with its flags, judges and draft completeness. The home page and the Teams
 * list both count from here, so a number on one always matches the list on the other. Only current judges count
 * towards a team's coverage, as in `distribute()`; `access` decides whether the unlock and judging flags show.
 */
export async function loadTeams(filters: SubmissionFilters, access: FlagAccess, now: Date = new Date()) {
  const [rows, all, judges, deadline] = await Promise.all([teamDirectory(filters), roundEvaluations("track"), listJudges(), submissionDeadline()]);
  const current = new Set(judges.map((judge) => judge.id));
  const evaluations = all.filter((evaluation) => current.has(evaluation.judgeId));
  const cover = coverage(
    rows.map((row) => row.id),
    evaluations,
  );
  const teams = rows.map(({ payload, ...row }) => {
    const judgesOfTeam = cover.get(row.id) ?? NO_JUDGES;
    const flags = visibleFlags(teamFlags({ ...row, judges: judgesOfTeam.assigned }, now, deadline), access);
    return { ...row, judges: judgesOfTeam, flags, completeness: row.status === "draft" ? completeness(payload) : null };
  });
  return { teams, evaluations };
}

export type TeamRow = Awaited<ReturnType<typeof loadTeams>>["teams"][number];

export function filterTeams(teams: readonly TeamRow[], view: TeamView): TeamRow[] {
  return teams.filter((team) => matchesView(team, view));
}
