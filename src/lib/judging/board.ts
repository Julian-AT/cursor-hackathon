import { getEventState } from "@/lib/event-state";
import { TRACK_TITLES } from "@/lib/tracks";
import { coverage, judgeStats, pace } from "./progress";
import { nextStep, preflight, readiness } from "./publication";
import { listJudges, roundEvaluations, submittedTeams, trackRowCount } from "./queries";
import { rank, rankByTrack } from "./ranking";
import { computeResults } from "./results";

/** Everything the Judging page shows, computed once per request. */
export async function loadJudgingBoard(now: Date = new Date()) {
  const [state, judges, teams, allTrack, finalEvaluations, trackRows] = await Promise.all([
    getEventState(),
    listJudges(),
    submittedTeams(),
    roundEvaluations("track"),
    roundEvaluations("final"),
    trackRowCount(),
  ]);
  const judgeIds = new Set(judges.map((judge) => judge.id));
  // Coverage and progress count current judges, like distribute(); the ranking keeps every final score (see the plan's rulings).
  const trackEvaluations = allTrack.filter((e) => judgeIds.has(e.judgeId));
  const teamIds = teams.map((team) => team.id);
  const cover = coverage(teamIds, trackEvaluations);
  const trackRanks = rankByTrack(TRACK_TITLES, teams, allTrack);
  const finalists = state.finalists.filter((id) => teamIds.includes(id));
  const finalRank = rank(finalists, finalEvaluations.filter((e) => finalists.includes(e.submissionId)));
  const finalCover = coverage(finalists, finalEvaluations);
  const trackScoresIn = allTrack.some((e) => e.status === "final");
  // The ranking's spread and dots come from every score that counts in it, former judges included.
  const rankCover = coverage(teamIds, allTrack);
  return {
    now,
    state,
    judges,
    teams,
    teamById: new Map(teams.map((team) => [team.id, team])),
    trackEvaluations,
    allTrack,
    finalEvaluations,
    cover,
    trackRanks,
    finalists,
    finalRank,
    finalCover,
    rankCover,
    /** Every stored track row, withdrawn and draft teams included: whether there is anything to reset. */
    trackRows,
    next: nextStep(state, trackScoresIn, finalEvaluations.some((e) => e.status === "final" && finalists.includes(e.submissionId))),
    canReopen: !state.judgingOpen && !state.finalStartedAt && !state.results && trackScoresIn,
    ready: readiness(state, teams, allTrack, finalEvaluations),
    stats: judgeStats(
      judges.map((judge) => judge.id),
      trackEvaluations,
    ),
    pace: pace(trackEvaluations, now),
    preflight: preflight({ judges, present: state.presentJudges, teams }),
  };
}

export type JudgingBoard = Awaited<ReturnType<typeof loadJudgingBoard>>;

/** The results as publishing would store them right now, for the private preview and the staged reveal. */
export async function currentResults(now: Date = new Date()) {
  const [state, teams, trackEvaluations, finalEvaluations] = await Promise.all([getEventState(), submittedTeams(), roundEvaluations("track"), roundEvaluations("final")]);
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
    finalists: state.finalists,
    now,
  });
  return { state, results, ready: readiness(state, teams, trackEvaluations, finalEvaluations), teams };
}
