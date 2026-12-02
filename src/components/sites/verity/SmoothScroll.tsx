"use client";

import "lenis/dist/lenis.css";
import { ReactLenis, useLenis } from "lenis/react";
import { type ReactNode, useEffect } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";

/** Runs Lenis on GSAP's ticker and feeds its scroll to ScrollTrigger, so smooth scroll and scroll animations share one frame. */
function GsapSync() {
  const lenis = useLenis(ScrollTrigger.update);

  useEffect(() => {
    if (!lenis) return;
    const update = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(update);
    gsap.ticker.lagSmoothing(0);
    return () => gsap.ticker.remove(update);
  }, [lenis]);

  return null;
}

/** Page-wide Lenis smooth scrolling; anchor links glide to their section (sections carry scroll-margin for the header). */
export function SmoothScroll({ children }: { children: ReactNode }) {
  return (
    <ReactLenis
      root
      options={{
        autoRaf: false,
        lerp: 0.1,
        anchors: true,
        allowNestedScroll: true,
        respectReducedMotion: true,
      }}
    >
      <GsapSync />
      {children}
    </ReactLenis>
  );
}
