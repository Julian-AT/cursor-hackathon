import { useId } from "react";
import { cn } from "@/lib/utils";

const CELL = 72;
const COLS = 30;
const ROWS = 17;
const LIT = 34;

/** Fixed pseudo-random cells, so server and client render the same squares. */
const LIT_CELLS = Array.from({ length: LIT }, (_, i) => {
  const hash = (Math.imul(i + 1, 2654435761) >>> 0) / 4294967296;
  const hash2 = (Math.imul(i + 7, 2246822519) >>> 0) / 4294967296;
  return { x: Math.floor(hash * COLS), y: Math.floor(hash2 * ROWS), delay: (i * 0.73) % 6 };
});

/** A faint line grid with squares that light up and fade, masked to a soft ellipse. */
export function GridPattern({ className }: { className?: string }) {
  const id = useId();
  return (
    <svg
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0 size-full text-v-fg [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_72%)]", className)}
    >
      <defs>
        <pattern id={id} width={CELL} height={CELL} patternUnits="userSpaceOnUse">
          <path d={`M${CELL} 0H0V${CELL}`} fill="none" stroke="currentColor" strokeOpacity={0.09} />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
      {LIT_CELLS.map((cell) => (
        <rect
          key={`${cell.x}-${cell.y}-${cell.delay}`}
          className="pd-cell"
          x={cell.x * CELL + 1}
          y={cell.y * CELL + 1}
          width={CELL - 1}
          height={CELL - 1}
          fill="currentColor"
          fillOpacity={0.06}
          style={{ animationDelay: `${cell.delay}s` }}
        />
      ))}
    </svg>
  );
}
