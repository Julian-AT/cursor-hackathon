import { TRACK_TITLES } from "@/lib/tracks";
import { JUDGES_PER_TEAM } from "./progress";

interface StepState {
  judgingOpen: boolean;
  finalStartedAt: string | null;
  finalists: readonly string[];
  results: unknown;
}

export type Step = "open-judging" | "close-judging" | "pick-finalists" | "start-final" | "open-final" | "close-final" | "publish" | "done";

export interface NextStep {
  step: Step;
  label: string;
  title: string;
  /** One sentence for the confirm dialog. */
  consequence: string;
}

const STEPS: Record<Step, Omit<NextStep, "step">> = {
  "open-judging": { label: "Open judging", title: "Open judging?", consequence: "Judges can score their teams until you close it." },
  "close-judging": { label: "Close judging", title: "Close judging?", consequence: "Judges can no longer save or finalize track scores." },
  "pick-finalists": { label: "Pick finalists", title: "", consequence: "" },
  "start-final": {
    label: "Start final",
    title: "Start the final?",
    consequence: "Every present judge gets every finalist except their own team; finalists and track scores are frozen. Scoring stays closed until you open it.",
  },
  "open-final": { label: "Open final scoring", title: "Open final scoring?", consequence: "Judges can score the finalists until you close it." },
  "close-final": { label: "Close final", title: "Close final scoring?", consequence: "Judges can no longer change final scores; you can publish next." },
  publish: { label: "Publish", title: "", consequence: "" },
  done: { label: "", title: "", consequence: "" },
};

/**
 * The one next step of the day: Open judging → Close judging → Start final → Open final scoring → Close final →
 * Publish. `finalScoresIn` tells a closed final that was scored from one that hasn't opened yet.
 */
export function nextStep(state: StepState, trackScoresIn: boolean, finalScoresIn = false): NextStep {
  const step: Step = state.results
    ? "done"
    : state.finalStartedAt
      ? state.judgingOpen
        ? "close-final"
        : finalScoresIn
          ? "publish"
          : "open-final"
      : state.judgingOpen
        ? "close-judging"
        : !trackScoresIn
          ? "open-judging"
          : state.finalists.length > 0
            ? "start-final"
            : "pick-finalists";
  return { step, ...STEPS[step] };
}

interface ScoreRow {
  submissionId: string;
  status: "assigned" | "draft" | "final";
}

export interface Readiness {
  /** Why publishing can't happen at all, or null. */
  blocker: string | null;
  missingTrack: number;
  missingFinal: number;
  /** Handed-in teams, and finalists in the final, that nobody judges. */
  unjudged: number;
  complete: boolean;
  /** "11 track scores, 9 final scores missing; 1 team without a judge", or null when complete. */
  summary: string | null;
}

function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}

/** Whether the results can be published: the hard blockers, then what's still missing (publishable with a confirm). */
export function readiness(state: StepState, teams: readonly { id: string }[], track: readonly ScoreRow[], final: readonly ScoreRow[]): Readiness {
  const handedIn = new Set(teams.map((team) => team.id));
  const finalists = state.finalists.filter((id) => handedIn.has(id));
  const blocker = state.judgingOpen
    ? "Close judging first."
    : !state.finalStartedAt
      ? "Start and score the final first."
      : finalists.length !== state.finalists.length
        ? "A finalist is back in draft. Sort that out before publishing."
        : !final.some((row) => finalists.includes(row.submissionId) && row.status === "final")
          ? "No final score is in yet."
          : null;
  const missingTrack = track.filter((row) => row.status !== "final").length;
  const missingFinal = final.filter((row) => finalists.includes(row.submissionId) && row.status !== "final").length;
  const unjudged = teams.filter((team) => !track.some((row) => row.submissionId === team.id)).length + finalists.filter((id) => !final.some((row) => row.submissionId === id)).length;
  const complete = missingTrack + missingFinal + unjudged === 0;
  const scores = [missingTrack ? plural(missingTrack, "track score") : null, missingFinal ? plural(missingFinal, "final score") : null].filter(Boolean).join(", ");
  const summary = complete ? null : [scores ? `${scores} missing` : null, unjudged ? `${plural(unjudged, "team")} without a judge` : null].filter(Boolean).join("; ");
  return { blocker, missingTrack, missingFinal, unjudged, complete, summary };
}

/** Teams one judge can review remotely in the track round (5 minutes each, about an hour). */
export const TEAMS_PER_JUDGE = 12;

interface PreflightInput {
  judges: readonly { id: string; githubLogin: string | null }[];
  /** Judges marked present at the briefing; empty means presence isn't tracked and every judge counts. */
  present: readonly string[];
  teams: readonly { id: string; track: string | null }[];
}

/** What to check before opening judging: enough judges for two per team, conflict checks possible, tracks known. */
export function preflight({ judges, present, teams }: PreflightInput) {
  const counted = present.length > 0 ? judges.filter((judge) => present.includes(judge.id)) : judges;
  const needed = teams.length * JUDGES_PER_TEAM;
  const possible = counted.length * TEAMS_PER_JUDGE;
  return {
    capacity: { ok: possible >= needed, judges: counted.length, needed, possible },
    noLogin: judges.filter((judge) => !judge.githubLogin).map((judge) => judge.id),
    noTrack: teams.filter((team) => !(TRACK_TITLES as readonly (string | null)[]).includes(team.track)).map((team) => team.id),
  };
}
