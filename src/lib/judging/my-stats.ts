import type { EventState } from "@/lib/event-state";
import { criterionAverages, scoreHistogram } from "@/lib/insights/judging";
import { timeline } from "@/lib/insights/time";
import { type Scores, scorePercent } from "./criteria";
import type { Round } from "./queries";

/** The field's numbers stay hidden until this many final scores from `FIELD_MIN_JUDGES` judges exist, so no one judge's scores can be read off them. */
export const FIELD_MIN_SCORES = 5;
export const FIELD_MIN_JUDGES = 3;
/** A team score this close (percentage points) to the other judges' average counts as in line. */
export const IN_LINE_POINTS = 3;

const HOUR = 3_600_000;

export interface StatsEvaluation {
  id: string;
  judgeId: string;
  submissionId: string;
  teamName: string | null;
  track: string | null;
  status: "assigned" | "draft" | "final";
  scores: Scores;
  finalizedAt: Date | null;
}

export type Versus = "higher" | "lower" | "in line";

export interface ScoredTeam {
  id: string;
  teamName: string | null;
  track: string | null;
  score: number;
  /** Direction only, never the others' number: with two judges per team it would be one person's score. Null while hidden. */
  versus: Versus | null;
}

const finalPercents = (evaluations: readonly StatsEvaluation[]) => evaluations.filter((e) => e.status === "final").flatMap((e) => scorePercent(e.scores) ?? []);
const mean = (values: readonly number[]) => (values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null);

/** True once the other judges' final scores are many and spread enough to show as an aggregate; the viewer's own don't count. */
export function fieldVisible(evaluations: readonly StatsEvaluation[], judgeId: string): boolean {
  const finals = evaluations.filter((e) => e.judgeId !== judgeId && e.status === "final" && scorePercent(e.scores) !== null);
  return finals.length >= FIELD_MIN_SCORES && new Set(finals.map((e) => e.judgeId)).size >= FIELD_MIN_JUDGES;
}

/** Per-team comparisons only after judging has run and is closed again. */
export function comparisonsRevealed(state: Pick<EventState, "judgingOpen" | "judgingStartedAt">): boolean {
  return !state.judgingOpen && state.judgingStartedAt !== null;
}

/** The rounds a judge can look at: the track round, and the final once it has started and they judge in it. */
export function statsRounds(myRounds: readonly Round[], finalStarted: boolean): Round[] {
  return finalStarted && myRounds.includes("final") ? ["track", "final"] : ["track"];
}

/** The requested round if it's on offer, else the final when there is one, else the track round. */
export function pickRound(requested: unknown, available: readonly Round[]): Round {
  if (requested === "track" || requested === "final") {
    if (available.includes(requested)) return requested;
  }
  return available.includes("final") ? "final" : "track";
}

export interface MyStats {
  assigned: number;
  done: number;
  open: number;
  /** Mean and population standard deviation of my weighted scores; SD needs two. */
  mean: number | null;
  sd: number | null;
  /** Mean of every final score in the round, mine included; null while hidden. */
  fieldMean: number | null;
  /** My finals in the last hour, and minutes until my open teams are done at that rate (only while I can score). */
  perHour: number;
  etaMinutes: number | null;
  /** Share of scores per ten-point bin, in whole percent; `field` only when visible. */
  distribution: { range: string; mine: number; field?: number }[];
  /** Average 1–10 per criterion; `field` only when visible. */
  criteria: { criterion: string; mine: number | null; field?: number | null }[];
  /** My finals as a running total in event-time buckets. */
  timeline: { label: string; n: number }[];
}

function shares(counts: readonly number[]): number[] {
  const total = counts.reduce((sum, n) => sum + n, 0);
  return counts.map((n) => (total ? Math.round((n / total) * 100) : 0));
}

/**
 * One judge's numbers in one round against the field. `evaluations` is the whole round; the field's parts appear only
 * when `fieldVisible`. `scoringOpen` says whether the judge can still score this round, which the ETA needs.
 */
export function myStats(evaluations: readonly StatsEvaluation[], judgeId: string, now: Date, scoringOpen: boolean): MyStats {
  const mine = evaluations.filter((e) => e.judgeId === judgeId);
  const myFinals = mine.filter((e) => e.status === "final");
  const percents = finalPercents(mine);
  const myMean = mean(percents);
  const sd = myMean === null || percents.length < 2 ? null : Math.sqrt(percents.reduce((sum, value) => sum + (value - myMean) ** 2, 0) / percents.length);
  const visible = fieldVisible(evaluations, judgeId);
  const done = myFinals.length;
  const open = mine.length - done;
  const perHour = myFinals.filter((e) => e.finalizedAt !== null && e.finalizedAt.getTime() > now.getTime() - HOUR && e.finalizedAt <= now).length;
  const etaMinutes = scoringOpen && open > 0 && perHour > 0 ? Math.ceil((open / perHour) * 60) : null;

  const myBins = scoreHistogram(mine);
  const fieldBins = visible ? shares(scoreHistogram(evaluations).map((row) => row.scores)) : null;
  const myShares = shares(myBins.map((row) => row.scores));
  const myCriteria = criterionAverages(mine);
  const fieldCriteria = visible ? criterionAverages(evaluations) : null;

  return {
    assigned: mine.length,
    done,
    open,
    mean: myMean,
    sd,
    fieldMean: visible ? mean(finalPercents(evaluations)) : null,
    perHour,
    etaMinutes,
    distribution: myBins.map((row, index) => ({ range: row.range, mine: myShares[index], ...(fieldBins ? { field: fieldBins[index] } : {}) })),
    criteria: myCriteria.map((row, index) => ({ criterion: row.criterion, mine: row.average, ...(fieldCriteria ? { field: fieldCriteria[index].average } : {}) })),
    timeline: timeline(
      myFinals.flatMap((e) => (e.finalizedAt ? [e.finalizedAt] : [])),
      "cumulative",
    ),
  };
}

/** My final scores, highest first; once `revealed`, whether each sits above or below the team's other final judges. */
export function myScoredTeams(evaluations: readonly StatsEvaluation[], judgeId: string, revealed: boolean): ScoredTeam[] {
  return evaluations
    .filter((e) => e.judgeId === judgeId && e.status === "final")
    .flatMap((e) => {
      const score = scorePercent(e.scores);
      if (score === null) return [];
      const others = revealed ? mean(finalPercents(evaluations.filter((other) => other.submissionId === e.submissionId && other.judgeId !== judgeId))) : null;
      // Rounded so a gap of exactly the limit isn't pushed over it by float noise.
      const gap = others === null ? null : Math.round((score - others) * 1e9) / 1e9;
      const versus: Versus | null = gap === null ? null : Math.abs(gap) <= IN_LINE_POINTS ? "in line" : gap > 0 ? "higher" : "lower";
      return [{ id: e.id, teamName: e.teamName, track: e.track, score, versus }];
    })
    .sort((a, b) => b.score - a.score || (a.teamName ?? "").localeCompare(b.teamName ?? ""));
}
