import { ANALYSIS_STALE_MS } from "@/lib/submission/analysis";
import { bucketLabels, countPerBucket, median, span, timeBuckets } from "./time";

export interface AnalysisRunInput {
  status: "running" | "ready" | "failed";
  tokens: number | null;
  startedAt: Date;
  finishedAt: Date | null;
}

export interface AnalysisSummary {
  total: number;
  ready: number;
  failed: number;
  running: number;
  /** Failed share of finished runs, 0–1; null before any finished. */
  failureRate: number | null;
  /** Median seconds from start to finish over finished runs. */
  medianSeconds: number | null;
  tokens: number;
}

/** A run still "running" after the stale limit was killed with its function; it counts as failed, like the app treats it. */
function settled(runs: readonly AnalysisRunInput[], now: Date): AnalysisRunInput[] {
  return runs.map((run) =>
    run.status === "running" && now.getTime() - run.startedAt.getTime() > ANALYSIS_STALE_MS ? { ...run, status: "failed" as const, finishedAt: null } : run,
  );
}

export function analysisSummary(all: readonly AnalysisRunInput[], now: Date = new Date()): AnalysisSummary {
  const runs = settled(all, now);
  const ready = runs.filter((run) => run.status === "ready").length;
  const failed = runs.filter((run) => run.status === "failed").length;
  const finished = runs.filter((run): run is AnalysisRunInput & { finishedAt: Date } => run.finishedAt !== null && run.status !== "running");
  return {
    total: runs.length,
    ready,
    failed,
    running: runs.filter((run) => run.status === "running").length,
    failureRate: ready + failed > 0 ? failed / (ready + failed) : null,
    medianSeconds: median(finished.map((run) => (run.finishedAt.getTime() - run.startedAt.getTime()) / 1000)),
    tokens: runs.reduce((sum, run) => sum + (run.tokens ?? 0), 0),
  };
}

/** Runs started per time bucket, split into ready and failed (running ones count as ready until they end). */
export function analysisTimeline(all: readonly AnalysisRunInput[], now: Date = new Date()): { label: string; ready: number; failed: number }[] {
  const runs = settled(all, now);
  const range = span(runs.map((run) => run.startedAt));
  if (!range) return [];
  const buckets = timeBuckets(range.from, range.to);
  const ok = countPerBucket(
    buckets,
    runs.filter((run) => run.status !== "failed").map((run) => run.startedAt),
  );
  const bad = countPerBucket(
    buckets,
    runs.filter((run) => run.status === "failed").map((run) => run.startedAt),
  );
  return bucketLabels(buckets).map((label, index) => ({ label, ready: ok[index], failed: bad[index] }));
}
