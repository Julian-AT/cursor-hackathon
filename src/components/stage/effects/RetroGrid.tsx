"use client";

import { useRef } from "react";
import { useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/utils";
import { gsap, prefersReducedMotion } from "./motion";

const CELL = 72;

/** Perspective floor grid scrolling towards the viewer, fading into the horizon; fills the lower part of its positioned parent. */
export function RetroGrid({ className }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      gsap.fromTo("[data-floor]", { y: -CELL }, { y: 0, duration: 1.6, ease: "none", repeat: -1 });
    },
    { scope: ref },
  );

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-x-0 bottom-0 h-1/2 overflow-hidden [perspective:420px]", className)}
    >
      <div className="absolute inset-0 origin-bottom [transform:rotateX(62deg)]">
        <div
          data-floor=""
          className="absolute inset-x-[-50%] -top-[72px] bottom-[-200%]"
          style={{
            backgroundImage: "linear-gradient(to right, rgb(237 237 237 / 0.14) 1px, transparent 0), linear-gradient(to bottom, rgb(237 237 237 / 0.14) 1px, transparent 0)",
            backgroundSize: `${CELL}px ${CELL}px`,
          }}
        />
      </div>
      <div className="absolute inset-0 bg-gradient-to-b from-v-bg via-v-bg/60 to-transparent" />
    </div>
  );
}
