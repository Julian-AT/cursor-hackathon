import { effectiveDeadline } from "@/lib/event-settings";

export type Phase = "build" | "judging" | "final" | "ceremony";

export interface PhaseState {
  judgingOpen: boolean;
  /** When judging was first opened (null until then, and again after a reset). */
  judgingStartedAt: string | null;
  finalStartedAt: string | null;
  results: unknown;
  /** An admin's submission deadline; the default `deadline` follows it. */
  deadlineOverride?: string | null;
}

export interface EventPhase {
  phase: Phase;
  /** Whether judges can score right now. */
  open: boolean;
  label: string;
}

/** The one phase the whole day runs on: Build → Judging → Final → Ceremony (results published). */
export function eventPhase(state: PhaseState, now: Date = new Date(), deadline: string = effectiveDeadline(state.deadlineOverride)): EventPhase {
  if (state.results) return { phase: "ceremony", open: false, label: "Published" };
  if (state.finalStartedAt) return { phase: "final", open: state.judgingOpen, label: state.judgingOpen ? "Final open" : "Final closed" };
  if (state.judgingOpen) return { phase: "judging", open: true, label: "Judging open" };
  if (!state.judgingStartedAt && now < new Date(deadline)) return { phase: "build", open: false, label: "Build" };
  return { phase: "judging", open: false, label: "Judging closed" };
}
