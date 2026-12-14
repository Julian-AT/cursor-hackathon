"use client";

import { useRef, useState } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/utils";

/**
 * A number that counts up from 0 the first time it scrolls into view. Server-rendered, reduced-motion and later values
 * (after a refresh) show as they are.
 */
export function CountUp({ value, className }: { value: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [count, setCount] = useState<number | null>(null);

  useGSAP(() => {
    const el = ref.current;
    if (!el || value <= 0 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const counter = { n: 0 };
    setCount(0);
    gsap.to(counter, {
      n: value,
      duration: 1.6,
      ease: "power3.out",
      scrollTrigger: { trigger: el, start: "top 92%", once: true },
      onUpdate: () => setCount(Math.round(counter.n)),
      onComplete: () => setCount(null),
    });
  });

  return (
    <span ref={ref} className={cn("num", className)}>
      {count ?? value}
    </span>
  );
}
