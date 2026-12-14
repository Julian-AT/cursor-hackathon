import { type Scores, scorePercent } from "./criteria";

export interface EvaluationInput {
  judgeId: string;
  submissionId: string;
  status: "assigned" | "draft" | "final";
  scores: Scores;
}

export interface RankRow {
  submissionId: string;
  /** Final evaluations / all assigned judges. */
  done: number;
  assigned: number;
  average: number | null;
  /** Competition ranking (1, 2, 2, 4); null without a final evaluation. */
  rank: number | null;
}

function finalPercent(evaluation: EvaluationInput): number | null {
  return evaluation.status === "final" ? scorePercent(evaluation.scores) : null;
}

/** Ranks the given submissions by the mean score of their final evaluations; only finalised scores count. */
export function rank(submissionIds: readonly string[], evaluations: readonly EvaluationInput[]): RankRow[] {
  const rows = submissionIds.map((submissionId) => {
    const mine = evaluations.filter((evaluation) => evaluation.submissionId === submissionId);
    const percents = mine.map(finalPercent).filter((value): value is number => value !== null);
    // Rounded so equal averages compare equal: 54 and 60 vs. 57 and 57 differ in the last float bit otherwise.
    const average = percents.length ? Math.round((percents.reduce((sum, value) => sum + value, 0) / percents.length) * 1e9) / 1e9 : null;
    return { submissionId, done: percents.length, assigned: mine.length, average, rank: null as number | null };
  });
  rows.sort((a, b) => (b.average ?? -1) - (a.average ?? -1) || (a.submissionId < b.submissionId ? -1 : 1));
  rows.forEach((row, index) => {
    if (row.average === null) return;
    const previous = rows[index - 1];
    row.rank = previous && previous.average === row.average ? previous.rank : index + 1;
  });
  return rows;
}

/** `rank` per track over the teams in it; tracks without teams get an empty list. */
export function rankByTrack(
  tracks: readonly string[],
  teams: readonly { id: string; track: string | null }[],
  evaluations: readonly EvaluationInput[],
): Record<string, RankRow[]> {
  return Object.fromEntries(
    tracks.map((track) => {
      const ids = teams.filter((team) => team.track === track).map((team) => team.id);
      const inTrack = new Set(ids);
      return [track, rank(ids, evaluations.filter((evaluation) => inTrack.has(evaluation.submissionId)))];
    }),
  );
}

export interface CalibrationRow {
  judgeId: string;
  count: number;
  mean: number;
  /** Population standard deviation of the judge's final scores. */
  sd: number;
}

/** Per judge: how high and how spread out their final scores are, to spot harsh or generous judges. */
export function calibration(evaluations: readonly EvaluationInput[]): CalibrationRow[] {
  const byJudge = new Map<string, number[]>();
  for (const evaluation of evaluations) {
    const percent = finalPercent(evaluation);
    if (percent === null) continue;
    byJudge.set(evaluation.judgeId, [...(byJudge.get(evaluation.judgeId) ?? []), percent]);
  }
  return [...byJudge.entries()]
    .map(([judgeId, values]) => {
      const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
      const sd = Math.sqrt(values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / values.length);
      return { judgeId, count: values.length, mean, sd };
    })
    .sort((a, b) => (a.judgeId < b.judgeId ? -1 : 1));
}
