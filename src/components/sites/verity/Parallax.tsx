"use client";

import { useLenis } from "lenis/react";
import { type ReactNode, useRef } from "react";

export interface ParallaxProps {
  children: ReactNode;
  /** Vertical shift per px scrolled: positive lags behind the page (feels further away), negative runs ahead. */
  speed: number;
  /** Fade to 0 once the page has scrolled this fraction of the viewport height. */
  fadeAt?: number;
  /** Dissolve from the bottom edge up as the page scrolls, fully faded at this fraction of the viewport height. */
  dissolveAt?: number;
  className?: string;
}

/** Scroll-linked layer for the first screen, driven by Lenis's scroll position. */
export function Parallax({ children, speed, fadeAt, dissolveAt, className }: ParallaxProps) {
  const ref = useRef<HTMLDivElement>(null);

  useLenis(({ scroll }) => {
    const el = ref.current;
    if (!el) return;
    const vh = window.innerHeight;
    if (scroll > vh * 1.5) return;
    el.style.transform = `translate3d(0, ${(scroll * speed).toFixed(1)}px, 0)`;
    if (fadeAt) el.style.opacity = String(Math.max(0, 1 - scroll / (vh * fadeAt)));
    if (dissolveAt) {
      const p = Math.min(1, scroll / (vh * dissolveAt));
      const mask = p > 0 ? `linear-gradient(to bottom, #000 ${(100 - p * 100).toFixed(1)}%, transparent ${(100 - p * 40).toFixed(1)}%)` : "";
      el.style.maskImage = mask;
      el.style.webkitMaskImage = mask;
    }
  });

  return (
    <div ref={ref} className={className} style={{ willChange: "transform" }}>
      {children}
    </div>
  );
}
