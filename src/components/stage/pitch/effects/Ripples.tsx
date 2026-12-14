import { cn } from "@/lib/utils";

const RINGS = 5;
const PERIOD_S = 7.5;

/** Concentric rings that slowly widen and fade from the centre of their parent. */
export function Ripples({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}>
      {Array.from({ length: RINGS }, (_, i) => (
        <span
          key={i}
          className="pd-ripple absolute top-1/2 left-1/2 aspect-square w-[min(110vw,190vh)] rounded-full border border-v-fg/25 will-change-transform"
          style={{ animationDelay: `${(-i * PERIOD_S) / RINGS}s` }}
        />
      ))}
    </div>
  );
}
