"use client";

import { type ReactNode, useRef } from "react";
import { useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/utils";
import { gsap, prefersReducedMotion } from "./motion";

/** Text with a slow light sheen passing over it every few seconds. */
export function ShinyText({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      gsap.fromTo(ref.current, { backgroundPosition: "150% 0" }, { backgroundPosition: "-50% 0", duration: 2.4, ease: "power1.inOut", repeat: -1, repeatDelay: 2 });
    },
    { scope: ref },
  );

  return (
    <span
      ref={ref}
      className={cn(
        "bg-[linear-gradient(110deg,rgb(237_237_237/0.78)_35%,#ffffff_50%,rgb(237_237_237/0.78)_65%)] [background-size:250%_100%] bg-clip-text text-transparent",
        className,
      )}
    >
      {children}
    </span>
  );
}
