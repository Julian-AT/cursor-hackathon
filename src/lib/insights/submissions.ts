import { TRACK_TITLES, trackShort } from "@/lib/tracks";
import { bucketLabels, countPerBucket, cumulative, labelAt, span, timeBuckets } from "./time";

export interface InsightTeam {
  track: string | null;
  status: "draft" | "submitted";
  createdAt: Date;
  submittedAt: Date | null;
  /** Teammates besides the submitter. */
  teammates: number;
  /** "ready", "failed", "running", "fallback" (general questions), or null before any analysis. */
  analysis: string | null;
}

export interface HandInPoint {
  label: string;
  started: number;
  handedIn: number;
}

/**
 * Teams started and handed in over time, cumulative, plus the deadline's bucket for a reference line when it's in range.
 * The axis starts at `notBefore` (the event start) when there is data after it; anything earlier counts into the first step.
 */
export function handInTimeline(teams: readonly InsightTeam[], deadline: Date, notBefore?: Date): { points: HandInPoint[]; deadlineLabel: string | null } {
  const range = span(teams.flatMap((team) => [team.createdAt, team.status === "submitted" ? team.submittedAt : null]));
  if (!range) return { points: [], deadlineLabel: null };
  const from = notBefore && notBefore > range.from && notBefore < range.to ? notBefore : range.from;
  const buckets = timeBuckets(from, range.to);
  const labels = bucketLabels(buckets);
  const started = cumulative(
    countPerBucket(
      buckets,
      teams.map((team) => team.createdAt),
      "first",
    ),
  );
  const handedIn = cumulative(
    countPerBucket(
      buckets,
      teams.flatMap((team) => (team.status === "submitted" && team.submittedAt ? [team.submittedAt] : [])),
      "first",
    ),
  );
  return {
    points: labels.map((label, index) => ({ label, started: started[index], handedIn: handedIn[index] })),
    deadlineLabel: labelAt(buckets, labels, deadline),
  };
}

export interface TrackStatus {
  track: string;
  handedIn: number;
  draft: number;
}

/** Handed in and draft per track, in track order; teams without a known track get their own row when there are any. */
export function statusByTrack(teams: readonly InsightTeam[]): TrackStatus[] {
  const known = new Set<string>(TRACK_TITLES);
  const row = (label: string, inTrack: readonly InsightTeam[]): TrackStatus => ({
    track: label,
    handedIn: inTrack.filter((team) => team.status === "submitted").length,
    draft: inTrack.filter((team) => team.status === "draft").length,
  });
  const rows = TRACK_TITLES.map((track) =>
    row(
      trackShort(track),
      teams.filter((team) => team.track === track),
    ),
  );
  const other = teams.filter((team) => !team.track || !known.has(team.track));
  return other.length ? [...rows, row("No track", other)] : rows;
}

/** Teams by size: Solo, 2, 3, 4 people (the submitter plus up to three teammates). */
export function teamSizes(teams: readonly InsightTeam[]): { size: string; teams: number }[] {
  return [1, 2, 3, 4].map((people) => ({
    size: people === 1 ? "Solo" : `${people}`,
    teams: teams.filter((team) => Math.min(4, 1 + team.teammates) === people).length,
  }));
}

/** People per team on average, or null without teams. */
export function averageTeamSize(teams: readonly InsightTeam[]): number | null {
  if (teams.length === 0) return null;
  return teams.reduce((sum, team) => sum + 1 + Math.min(3, team.teammates), 0) / teams.length;
}

const ANALYSIS_STATES = [
  { key: "ready", label: "Ready" },
  { key: "fallback", label: "General questions" },
  { key: "failed", label: "Failed" },
  { key: "running", label: "Running" },
  { key: null, label: "Not analysed" },
] as const;

/** Teams by the state of their current repo analysis. */
export function analysisOutcomes(teams: readonly InsightTeam[]): { state: string; teams: number }[] {
  return ANALYSIS_STATES.map(({ key, label }) => ({ state: label, teams: teams.filter((team) => (team.analysis ?? null) === key).length }));
}
