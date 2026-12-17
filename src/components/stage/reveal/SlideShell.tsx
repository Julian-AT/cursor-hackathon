"use client";

import { type ReactNode, useRef } from "react";
import { GrokBuildMark } from "@/components/sites/verity/Logo";
import { gsap, prefersReducedMotion } from "@/components/stage/effects/motion";
import { useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/utils";

interface SlideShellProps {
  /** Section name next to the event name, top left. */
  kicker?: string;
  /** Site host, top right. */
  host: string;
  /** Layers behind the content, absolutely positioned. */
  background?: ReactNode;
  children: ReactNode;
  className?: string;
}

/**
 * One full-screen slide: event name and section top left, site host top right, content inside a 5% safe area.
 * Children marked `data-enter` rise in one after another when the slide mounts.
 */
export function SlideShell({ kicker, host, background, children, className }: SlideShellProps) {
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const items = gsap.utils.toArray<HTMLElement>("[data-enter]", ref.current);
      if (!items.length) return;
      if (prefersReducedMotion()) {
        gsap.set(items, { opacity: 1 });
        return;
      }
      gsap.fromTo(items, { opacity: 0, y: 28 }, { opacity: 1, y: 0, duration: 0.9, ease: "expo.out", stagger: 0.09, delay: 0.1 });
    },
    { scope: ref },
  );

  return (
    <section ref={ref} className="absolute inset-0 overflow-hidden [&_[data-enter]]:opacity-0">
      {background}
      <header className="absolute inset-x-[5vw] top-[4.5vh] z-10 flex items-center justify-between gap-6 text-[clamp(0.875rem,0.4rem+0.9vw,1.5rem)] leading-none text-v-fg/75">
        <span className="flex min-w-0 items-center gap-[0.6em]">
          <GrokBuildMark className="h-[1.15em] w-auto shrink-0 text-v-fg" />
          <span className="truncate">
            Grok Build Hackathon Vienna
            {kicker ? <span className="hidden tab:inline"> · {kicker}</span> : null}
          </span>
        </span>
        <span className="hidden shrink-0 tab:inline">{host}</span>
      </header>
      <div className={cn("absolute inset-x-[5vw] top-[11vh] bottom-[11vh] flex flex-col items-center justify-center text-center", className)}>{children}</div>
    </section>
  );
}
