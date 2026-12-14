import { CheckIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { EventPhase, Phase } from "@/lib/phase";
import { cn } from "@/lib/utils";

const STEPS: { phase: Phase; label: string; time: string }[] = [
  { phase: "build", label: "Build", time: "until the deadline" },
  { phase: "judging", label: "Track judging", time: "after the build" },
  { phase: "final", label: "Final", time: "finalists pitch" },
  { phase: "ceremony", label: "Ceremony", time: "results" },
];

/** Build → Track judging → Final → Ceremony as a vertical stepper; the current step carries its detail. */
export function PhaseStrip({ phase, detail }: { phase: EventPhase; detail: string | null }) {
  const current = STEPS.findIndex((step) => step.phase === phase.phase);
  const live = phase.open || phase.phase === "build";
  return (
    <ol aria-label="Event phase" className="flex flex-col">
      {STEPS.map((step, index) => {
        const active = index === current;
        const done = index < current;
        return (
          <li key={step.phase} aria-current={active ? "step" : undefined} className="relative flex gap-3 pb-4 last:pb-0">
            {index < STEPS.length - 1 ? (
              <span aria-hidden="true" className={cn("absolute top-6 bottom-0 left-[11px] w-px", done ? "bg-foreground/40" : "bg-border")} />
            ) : null}
            <span
              aria-hidden="true"
              className={cn(
                "relative flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] ring-1",
                active ? "bg-foreground text-background ring-foreground" : done ? "bg-muted text-foreground ring-foreground/30" : "text-muted-foreground ring-border",
              )}
            >
              {done ? <CheckIcon className="size-3.5" /> : index + 1}
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-0.5 pt-0.5">
              <span className="flex items-center gap-2 text-sm">
                <span className={active ? "font-medium text-foreground" : "text-muted-foreground"}>{step.label}</span>
                {active ? (
                  <Badge variant={live ? "default" : "outline"}>{live ? "Live" : step.phase === "ceremony" ? "Published" : "Closed"}</Badge>
                ) : null}
              </span>
              <span className="num text-xs text-muted-foreground">{active ? (detail ?? phase.label) : step.time}</span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
