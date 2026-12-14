"use client";

import type { Ref } from "react";
import { cn } from "@/lib/utils";
import { gsap } from "./motion";

/** A soft tilted light beam, invisible until `sweep()` moves it across its positioned parent. */
export function Spotlight({ className, ref }: { className?: string; ref?: Ref<HTMLDivElement> }) {
  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute top-[-30%] left-0 h-[160%] w-[38%] -translate-x-full rotate-[14deg] opacity-0 blur-3xl",
        "bg-[radial-gradient(ellipse_at_center,rgb(237_237_237/0.22),rgb(237_237_237/0.06)_45%,transparent_70%)]",
        className,
      )}
    />
  );
}

/** Timeline that sweeps a `Spotlight` across the stage `passes` times, each pass faster, ending off-stage. */
export function sweep(el: HTMLElement, { passes = 2, duration = 1.1 }: { passes?: number; duration?: number } = {}): gsap.core.Timeline {
  const tl = gsap.timeline();
  for (let pass = 0; pass < passes; pass++) {
    const leftToRight = pass % 2 === 0;
    const length = duration * 0.8 ** pass;
    tl.fromTo(
      el,
      { xPercent: leftToRight ? -100 : 280, opacity: 0 },
      { xPercent: leftToRight ? 280 : -100, duration: length, ease: "power2.inOut", keyframes: { opacity: [0, 1, 1, 0] } },
    );
  }
  return tl;
}
