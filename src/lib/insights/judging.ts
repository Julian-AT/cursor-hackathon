import { CRITERIA, type Scores, scorePercent } from "@/lib/judging/criteria";

export interface ScoredEvaluation {
  status: "assigned" | "draft" | "final";
  scores: Scores;
}

const BINS = [10, 20, 30, 40, 50, 60, 70, 80, 90];

/** Final weighted scores in bins of ten points; the lowest possible score is 10, and 100 joins the top bin. */
export function scoreHistogram(evaluations: readonly ScoredEvaluation[]): { range: string; scores: number }[] {
  const percents = evaluations.filter((e) => e.status === "final").flatMap((e) => scorePercent(e.scores) ?? []);
  return BINS.map((low) => ({
    range: low === 90 ? "90–100" : `${low}–${low + 9}`,
    scores: percents.filter((value) => (low === 90 ? value >= 90 : value >= low && value < low + 10)).length,
  }));
}

/** The mean 1–10 score of each criterion over the final evaluations, in criteria order; null before any. */
export function criterionAverages(evaluations: readonly ScoredEvaluation[]): { criterion: string; weight: number; average: number | null }[] {
  const finals = evaluations.filter((e) => e.status === "final");
  return CRITERIA.map((criterion) => {
    const values = finals.map((e) => e.scores[criterion.id]).filter((value): value is number => typeof value === "number");
    return {
      criterion: criterion.label,
      weight: criterion.weight,
      average: values.length ? Math.round((values.reduce((sum, value) => sum + value, 0) / values.length) * 10) / 10 : null,
    };
  });
}

/** Evaluations by state: the donut on the judging tab. */
export function evaluationStates(evaluations: readonly ScoredEvaluation[]): { state: "final" | "draft" | "assigned"; n: number }[] {
  return (["final", "draft", "assigned"] as const).map((state) => ({ state, n: evaluations.filter((e) => e.status === state).length }));
}
