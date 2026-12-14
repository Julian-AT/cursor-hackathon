"use client";

import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/utils";

/** A whole number that counts up from zero on mount. */
export function CountUp({ value, delay = 0, duration = 1.4, className }: { value: number; delay?: number; duration?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  useGSAP(
    () => {
      const el = ref.current;
      if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const counter = { n: 0 };
      el.textContent = "0";
      gsap.to(counter, {
        n: value,
        delay,
        duration,
        ease: "power3.out",
        onUpdate: () => {
          el.textContent = String(Math.round(counter.n));
        },
      });
    },
    { dependencies: [value], scope: ref },
  );

  return (
    <span ref={ref} className={cn("num", className)}>
      {value}
    </span>
  );
}
