"use client";

import { type PointerEvent, type ReactNode, useRef } from "react";
import { cn } from "@/lib/utils";

/** Grid whose `.v-spotlight-card` children light up their borders around the cursor, neighbours included. */
export function SpotlightGrid({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse" || !ref.current) return;
    for (const card of ref.current.querySelectorAll<HTMLElement>(".v-spotlight-card")) {
      const rect = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${event.clientX - rect.left}px`);
      card.style.setProperty("--my", `${event.clientY - rect.top}px`);
    }
  }

  return (
    <div ref={ref} onPointerMove={onPointerMove} className={cn("v-spotlight", className)}>
      {children}
    </div>
  );
}
