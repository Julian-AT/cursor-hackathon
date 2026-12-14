"use client";

import { useId, useMemo, useRef } from "react";
import { useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/utils";
import { gsap, prefersReducedMotion, seededRandom } from "./motion";

interface AnimatedGridProps {
  /** Cell size in px. */
  cell?: number;
  /** How many cells flicker at once. */
  squares?: number;
  /** Grid extent in cells that squares are placed in. */
  cols?: number;
  rows?: number;
  seed?: number;
  className?: string;
}

/** Thin line grid that fills its positioned parent, with a few cells softly lighting up and fading; edges fade out. */
export function AnimatedGrid({ cell = 64, squares = 26, cols = 32, rows = 18, seed = 7, className }: AnimatedGridProps) {
  const id = useId();
  const ref = useRef<SVGSVGElement>(null);
  const cells = useMemo(() => {
    const random = seededRandom(seed);
    return Array.from({ length: squares }, () => ({ x: Math.floor(random() * cols), y: Math.floor(random() * rows) }));
  }, [seed, squares, cols, rows]);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      gsap.utils.toArray<SVGRectElement>("[data-square]", ref.current).forEach((square) => {
        gsap.fromTo(
          square,
          { opacity: 0 },
          { opacity: gsap.utils.random(0.25, 0.7), duration: gsap.utils.random(1.6, 3), repeat: -1, yoyo: true, repeatDelay: gsap.utils.random(0.5, 4), delay: gsap.utils.random(0, 5), ease: "sine.inOut" },
        );
      });
    },
    { scope: ref },
  );

  return (
    <svg
      ref={ref}
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 size-full [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_75%)] text-v-fg",
        className,
      )}
    >
      <defs>
        <pattern id={id} width={cell} height={cell} patternUnits="userSpaceOnUse">
          <path d={`M${cell} 0H0V${cell}`} fill="none" stroke="currentColor" strokeOpacity={0.08} />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
      {cells.map((square, index) => (
        <rect
          // Squares are fixed by the seed; their index is their identity.
          key={index}
          data-square=""
          x={square.x * cell + 1}
          y={square.y * cell + 1}
          width={cell - 1}
          height={cell - 1}
          fill="currentColor"
          fillOpacity={0.07}
          opacity={0}
        />
      ))}
    </svg>
  );
}
