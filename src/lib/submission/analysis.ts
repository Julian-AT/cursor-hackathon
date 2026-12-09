import type { Analysis } from "@/db/schema";
import type { Question } from "./question";

/** A run older than this is treated as dead (the function timed out) and may be restarted. */
export const ANALYSIS_STALE_MS = 5 * 60 * 1000;

/** At most this many analyses per user per rolling hour. */
export const ANALYSIS_RUNS_PER_HOUR = 5;

/**
 * What the client sees of the repo analysis. On `ready` and `failed` the questions are already stored in
 * `payload.ai.questions` (the fallback set on `failed`), so the client can render and answer them.
 */
export type AnalysisView =
  | { status: "idle" }
  | { status: "running"; startedAt: string }
  | { status: "ready"; questions: Question[] }
  | { status: "failed"; questions: Question[] };

export function isStale(analysis: Pick<Analysis, "startedAt">, now: Date = new Date()): boolean {
  return now.getTime() - new Date(analysis.startedAt).getTime() > ANALYSIS_STALE_MS;
}

/** Maps the stored analysis and the stored AI questions to the client view. A stale `running` run counts as idle. */
export function toAnalysisView(analysis: Analysis | null, questions: Question[], now: Date = new Date()): AnalysisView {
  if (!analysis) return { status: "idle" };
  if (analysis.status === "running") return isStale(analysis, now) ? { status: "idle" } : { status: "running", startedAt: analysis.startedAt };
  return { status: analysis.status, questions };
}
