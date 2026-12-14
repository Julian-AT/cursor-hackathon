import { SUBMISSION_DEADLINE } from "@/lib/site";

export type Phase = "build" | "judging" | "final" | "ceremony";

export interface PhaseState {
  judgingOpen: boolean;
  /** When judging was first opened (null until then, and again after a reset). */
  judgingStartedAt: string | null;
  finalStartedAt: string | null;
  results: unknown;
}

export interface EventPhase {
  phase: Phase;
  /** Whether judges can score right now. */
  open: boolean;
  label: string;
}

/** The one phase the whole day runs on: Build → Judging → Final → Ceremony (results published). */
export function eventPhase(state: PhaseState, now: Date = new Date(), deadline: string = SUBMISSION_DEADLINE): EventPhase {
  if (state.results) return { phase: "ceremony", open: false, label: "Published" };
  if (state.finalStartedAt) return { phase: "final", open: state.judgingOpen, label: state.judgingOpen ? "Final open" : "Final closed" };
  if (state.judgingOpen) return { phase: "judging", open: true, label: "Judging open" };
  if (!state.judgingStartedAt && now < new Date(deadline)) return { phase: "build", open: false, label: "Build" };
  return { phase: "judging", open: false, label: "Judging closed" };
}
