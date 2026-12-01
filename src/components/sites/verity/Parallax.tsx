"use client";

import { useLenis } from "lenis/react";
import { type ReactNode, useRef } from "react";

export interface ParallaxProps {
  children: ReactNode;
  /** Vertical shift per px scrolled: positive lags behind the page (feels further away), negative runs ahead. */
  speed: number;
  /** Fade to 0 once the page has scrolled this fraction of the viewport height. */
  fadeAt?: number;
  className?: string;
}

/** Scroll-linked layer for the first screen, driven by Lenis's scroll position. */
export function Parallax({ children, speed, fadeAt, className }: ParallaxProps) {
  const ref = useRef<HTMLDivElement>(null);

  useLenis(({ scroll }) => {
    const el = ref.current;
    if (!el) return;
    const vh = window.innerHeight;
    if (scroll > vh * 1.5) return;
    el.style.transform = `translate3d(0, ${(scroll * speed).toFixed(1)}px, 0)`;
    if (fadeAt) el.style.opacity = String(Math.max(0, 1 - scroll / (vh * fadeAt)));
  });

  return (
    <div ref={ref} className={className} style={{ willChange: "transform" }}>
      {children}
    </div>
  );
}
