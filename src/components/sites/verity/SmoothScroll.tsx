"use client";

import { useEffect } from "react";

/** Mirrors the source's Lenis setup: smoothWheel only, duration 1s, Lenis' default exponential ease. */
const DURATION_MS = 1000;
const LINE_HEIGHT = 100 / 6;
const ease = (t: number) => Math.min(1, 1.001 - 2 ** (-10 * t));

export function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let from = window.scrollY;
    let target = window.scrollY;
    let start = 0;
    let frame = 0;

    const maxScroll = () => document.documentElement.scrollHeight - window.innerHeight;

    const step = (now: number) => {
      const t = Math.min(1, (now - start) / DURATION_MS);
      window.scrollTo(0, from + (target - from) * ease(t));
      frame = t < 1 ? requestAnimationFrame(step) : 0;
    };

    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      event.preventDefault();
      const unit = event.deltaMode === 1 ? LINE_HEIGHT : event.deltaMode === 2 ? window.innerHeight : 1;
      if (!frame) target = window.scrollY;
      target = Math.max(0, Math.min(maxScroll(), target + event.deltaY * unit));
      from = window.scrollY;
      start = performance.now();
      if (!frame) frame = requestAnimationFrame(step);
    };

    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", stop);
    window.addEventListener("touchstart", stop, { passive: true });
    return () => {
      stop();
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", stop);
      window.removeEventListener("touchstart", stop);
    };
  }, []);

  return null;
}
