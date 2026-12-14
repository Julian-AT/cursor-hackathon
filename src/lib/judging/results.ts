import { type ConflictJudge, type ConflictTeam, hasConflict } from "./conflict";
import type { Assignment } from "./distribute";
import { type EvaluationInput, type RankRow, rank, rankByTrack } from "./ranking";

/** What the public results show about a team: no scores, no notes. */
export interface ResultTeam {
  submissionId: string;
  name: string;
  repoFullName: string;
  track: string | null;
  /** GitHub logins: the submitter, then the teammates. */
  members: string[];
}

/** The winners as published: a snapshot, so a score reopened afterwards can't change what the public sees. */
export interface PublishedResults {
  publishedAt: string;
  overall: { place: number; team: ResultTeam }[];
  tracks: { track: string; winners: ResultTeam[] }[];
}

/** Finalist candidates: every team ranked n or better in its track, ties included. */
export function topPerTrack(trackRanks: Record<string, readonly RankRow[]>, n: number): string[] {
  return Object.values(trackRanks).flatMap((rows) => rows.filter((row) => row.rank !== null && row.rank <= n).map((row) => row.submissionId));
}

/** The final round: every judge scores every finalist, except the team they're on. */
export function finalAssignments(judges: readonly ConflictJudge[], finalists: readonly (ConflictTeam & { id: string })[]): Assignment[] {
  return judges.flatMap((judge) => finalists.filter((team) => !hasConflict(judge, team)).map((team) => ({ judgeId: judge.id, submissionId: team.id })));
}

interface BuildResultsInput {
  teams: readonly ResultTeam[];
  tracks: readonly string[];
  trackRanks: Record<string, readonly RankRow[]>;
  finalRank: readonly RankRow[];
  /** How many overall places to name, e.g. 3. */
  places: number;
  now: Date;
}

export function buildResults({ teams, tracks, trackRanks, finalRank, places, now }: BuildResultsInput): PublishedResults {
  const byId = new Map(teams.map((team) => [team.submissionId, team]));
  const known = (id: string) => byId.get(id) ?? null;
  return {
    publishedAt: now.toISOString(),
    overall: finalRank
      .filter((row) => row.rank !== null && row.rank <= places)
      .flatMap((row) => {
        const team = known(row.submissionId);
        return team ? [{ place: row.rank as number, team }] : [];
      }),
    tracks: tracks.map((track) => ({
      track,
      winners: (trackRanks[track] ?? []).filter((row) => row.rank === 1).flatMap((row) => known(row.submissionId) ?? []),
    })),
  };
}

export type RevealStep = { kind: "track"; track: string; winners: ResultTeam[] } | { kind: "place"; place: number; teams: ResultTeam[] };

/** The ceremony order: each track's winner(s), then the overall places from last to first, tied teams together. */
export function revealSteps(results: PublishedResults): RevealStep[] {
  const places = [...new Set(results.overall.map((entry) => entry.place))].sort((a, b) => b - a);
  return [
    ...results.tracks.map(({ track, winners }) => ({ kind: "track" as const, track, winners })),
    ...places.map((place) => ({ kind: "place" as const, place, teams: results.overall.filter((entry) => entry.place === place).map((entry) => entry.team) })),
  ];
}

interface ComputeInput {
  teams: readonly (ResultTeam & { id: string })[];
  tracks: readonly string[];
  trackEvaluations: readonly EvaluationInput[];
  finalEvaluations: readonly EvaluationInput[];
  finalists: readonly string[];
  now: Date;
}

/** The results as they would be published right now: what publishing stores, the preview shows and the reveal plays. */
export function computeResults({ teams, tracks, trackEvaluations, finalEvaluations, finalists, now }: ComputeInput): PublishedResults {
  const inFinal = finalists.filter((id) => teams.some((team) => team.id === id));
  return buildResults({
    teams,
    tracks,
    trackRanks: rankByTrack(tracks, teams, trackEvaluations),
    finalRank: rank(
      inFinal,
      finalEvaluations.filter((e) => inFinal.includes(e.submissionId)),
    ),
    places: 3,
    now,
  });
}

/** Everything the room sees, without when: the reveal sends it with "Publish" so /results shows exactly what was announced. */
export function resultsFingerprint(results: PublishedResults): string {
  const shown = (team: ResultTeam) => [team.submissionId, team.name, team.track, team.repoFullName, team.members];
  return JSON.stringify([results.overall.map((entry) => [entry.place, shown(entry.team)]), results.tracks.map((entry) => [entry.track, entry.winners.map(shown)])]);
}
