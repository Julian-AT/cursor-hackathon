import type { EventPhase, Phase } from "@/lib/phase";
import { cn } from "@/lib/utils";

const STEPS: { phase: Phase; label: string }[] = [
  { phase: "build", label: "Build" },
  { phase: "judging", label: "Track judging" },
  { phase: "final", label: "Final" },
  { phase: "ceremony", label: "Ceremony" },
];

/** Build → Track judging → Final → Ceremony, the current step in white with its detail. */
export function PhaseStrip({ phase, detail }: { phase: EventPhase; detail: string | null }) {
  const current = STEPS.findIndex((step) => step.phase === phase.phase);
  return (
    <ol aria-label="Event phase" className="grid grid-cols-2 gap-px overflow-hidden border-y border-v-line sm:grid-cols-4">
      {STEPS.map((step, index) => {
        const active = index === current;
        return (
          <li
            key={step.phase}
            aria-current={active ? "step" : undefined}
            className={cn("flex flex-col gap-0.5 py-2.5 pr-4 text-sm", active ? "text-foreground" : index < current ? "text-muted-foreground" : "text-muted-foreground/60")}
          >
            <span className="flex items-center gap-2">
              <span aria-hidden="true" className={cn("size-1.5 rounded-full", active ? (phase.open || step.phase === "build" ? "bg-foreground" : "ring-1 ring-foreground") : "bg-v-line")} />
              {step.label}
            </span>
            {active ? <span className="pl-3.5 text-xs text-muted-foreground tabular-nums">{detail ?? phase.label}</span> : null}
          </li>
        );
      })}
    </ol>
  );
}
