import { type Scores, scorePercent } from "./criteria";

/** An evaluation's state: ● final, ◐ draft, ○ to score. */
export type DotState = "final" | "draft" | "assigned";

/** Judges per team in the track round (organiser's decision for Dec 18). */
export const JUDGES_PER_TEAM = 2;
/** Two final scores further apart than this (percentage points) ask for another look. */
export const SPREAD_LIMIT = 20;
/** A judge with open teams and no save for this long is probably stuck or gone. */
export const IDLE_MINUTES = 20;

export interface ProgressEvaluation {
  judgeId: string;
  submissionId: string;
  status: DotState;
  scores: Scores;
  updatedAt: Date;
}

export interface TeamCoverage {
  assigned: number;
  done: number;
  /** One per assigned judge, final first. */
  states: DotState[];
  /** Enough judges and every one of them final. */
  full: boolean;
  /** Fewer judges assigned than `JUDGES_PER_TEAM`. */
  short: boolean;
  /** Highest minus lowest final score, once two are final. */
  spread: number | null;
  farApart: boolean;
}

const ORDER: Record<DotState, number> = { final: 0, draft: 1, assigned: 2 };

/** Per team: how many judges, how many final, how far apart their scores are. */
export function coverage(teamIds: readonly string[], evaluations: readonly ProgressEvaluation[]): Map<string, TeamCoverage> {
  const byTeam = new Map<string, ProgressEvaluation[]>(teamIds.map((id) => [id, []]));
  for (const evaluation of evaluations) byTeam.get(evaluation.submissionId)?.push(evaluation);
  return new Map(
    [...byTeam.entries()].map(([id, rows]) => {
      const states = rows.map((row) => row.status).sort((a, b) => ORDER[a] - ORDER[b]);
      const finals = rows.filter((row) => row.status === "final").map((row) => scorePercent(row.scores) ?? 0);
      const done = finals.length;
      // Rounded so a spread of exactly the limit isn't pushed over it by float noise (20.000000000000007).
      const spread = finals.length >= 2 ? Math.round((Math.max(...finals) - Math.min(...finals)) * 1e9) / 1e9 : null;
      return [
        id,
        {
          assigned: rows.length,
          done,
          states,
          full: done >= JUDGES_PER_TEAM && done === rows.length,
          short: rows.length < JUDGES_PER_TEAM,
          spread,
          farApart: spread !== null && spread > SPREAD_LIMIT,
        },
      ];
    }),
  );
}

export interface IdleJudge {
  judgeId: string;
  open: number;
  lastActivity: Date;
}

/** Judges with teams left to score whose latest save (or assignment) is older than `IDLE_MINUTES`. */
export function idleJudges(evaluations: readonly ProgressEvaluation[], now: Date, minutes: number = IDLE_MINUTES): IdleJudge[] {
  const byJudge = new Map<string, { open: number; lastActivity: Date }>();
  for (const evaluation of evaluations) {
    const entry = byJudge.get(evaluation.judgeId) ?? { open: 0, lastActivity: evaluation.updatedAt };
    if (evaluation.status !== "final") entry.open += 1;
    if (evaluation.updatedAt > entry.lastActivity) entry.lastActivity = evaluation.updatedAt;
    byJudge.set(evaluation.judgeId, entry);
  }
  return [...byJudge.entries()]
    .filter(([, entry]) => entry.open > 0 && now.getTime() - entry.lastActivity.getTime() > minutes * 60_000)
    .map(([judgeId, entry]) => ({ judgeId, ...entry }));
}

export interface JudgeStats {
  assigned: number;
  done: number;
  open: number;
  /** Latest save or assignment. */
  lastActivity: Date | null;
  /** Mean of the judge's final scores, and its distance from the mean of all final scores. */
  mean: number | null;
  vsAll: number | null;
  /** Population standard deviation of the judge's final scores. */
  sd: number | null;
}

/** Per judge: progress, last activity and calibration (how high they score against everyone). */
export function judgeStats(judgeIds: readonly string[], evaluations: readonly ProgressEvaluation[]): Map<string, JudgeStats> {
  const finals = evaluations.filter((e) => e.status === "final").map((e) => scorePercent(e.scores) ?? 0);
  const overall = finals.length ? finals.reduce((sum, value) => sum + value, 0) / finals.length : null;
  return new Map(
    judgeIds.map((judgeId) => {
      const mine = evaluations.filter((e) => e.judgeId === judgeId);
      const scores = mine.filter((e) => e.status === "final").map((e) => scorePercent(e.scores) ?? 0);
      const mean = scores.length ? scores.reduce((sum, value) => sum + value, 0) / scores.length : null;
      const sd = mean === null ? null : Math.sqrt(scores.reduce((sum, value) => sum + (value - mean) ** 2, 0) / scores.length);
      const lastActivity = mine.reduce<Date | null>((latest, e) => (latest === null || e.updatedAt > latest ? e.updatedAt : latest), null);
      return [
        judgeId,
        {
          assigned: mine.length,
          done: scores.length,
          open: mine.length - scores.length,
          lastActivity,
          mean,
          vsAll: mean === null || overall === null ? null : Math.round((mean - overall) * 1e9) / 1e9,
          sd,
        },
      ];
    }),
  );
}

/** Finalized scores per minute over the last `minutes`, and when the open ones would be done at that rate. */
export function pace(evaluations: readonly (ProgressEvaluation & { finalizedAt: Date | null })[], now: Date, minutes = 20) {
  const since = now.getTime() - minutes * 60_000;
  const recent = evaluations.filter((e) => e.status === "final" && e.finalizedAt !== null && e.finalizedAt.getTime() >= since).length;
  const remaining = evaluations.filter((e) => e.status !== "final").length;
  const perMinute = recent / minutes;
  const eta = remaining > 0 && perMinute > 0 ? new Date(now.getTime() + (remaining / perMinute) * 60_000) : null;
  return { perMinute, remaining, eta };
}
