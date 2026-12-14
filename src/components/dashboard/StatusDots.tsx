import type { DotState } from "@/lib/judging/progress";
import { cn } from "@/lib/utils";

const LABEL: Record<DotState, string> = { final: "final", draft: "draft", assigned: "to score" };

/** One evaluation's state (● final, ◐ draft, ○ to score); it reads its state to screen readers unless `decorative`. */
export function Dot({ state, className, decorative = false }: { state: DotState; className?: string; decorative?: boolean }) {
  return (
    <span
      {...(decorative ? { "aria-hidden": true } : { role: "img", "aria-label": LABEL[state], title: LABEL[state] })}
      className={cn(
        "inline-block size-2 shrink-0 rounded-full",
        state === "final" && "bg-foreground",
        state === "draft" && "bg-[linear-gradient(90deg,var(--foreground)_50%,transparent_50%)] ring-1 ring-foreground ring-inset",
        state === "assigned" && "ring-1 ring-muted-foreground ring-inset",
        className,
      )}
    />
  );
}

/** One dot per judge on a team. */
export function StatusDots({ states }: { states: readonly DotState[] }) {
  if (states.length === 0) return <span className="text-muted-foreground">—</span>;
  const done = states.filter((state) => state === "final").length;
  const label = states.map((state) => LABEL[state]).join(", ");
  return (
    <span role="img" aria-label={`${done} of ${states.length} final: ${label}`} title={`${done}/${states.length} final`} className="inline-flex items-center gap-1">
      {states.map((state, index) => (
        <Dot key={index} state={state} decorative />
      ))}
    </span>
  );
}
