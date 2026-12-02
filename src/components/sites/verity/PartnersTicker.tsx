"use client";

import { type ReactNode, useEffect, useRef } from "react";

const GAP = 64;
const SPEED = 25;
const HOVER_RATE = 0.7;
const COPIES = 3;

/**
 * Horizontal logo marquee (source Framer "Ticker": direction left, speed 25px/s, hover slows to 0.7×,
 * 50% edge fade). Each copy of `children` is one row; the strip loops by exactly one row + gap.
 */
export function PartnersTicker({ children }: { children: ReactNode }) {
  const listRef = useRef<HTMLUListElement>(null);
  const animationRef = useRef<Animation | null>(null);

  useEffect(() => {
    const list = listRef.current;
    const first = list?.firstElementChild;
    if (!list || !(first instanceof HTMLElement)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let cancelled = false;
    const start = () => {
      if (cancelled) return;
      animationRef.current?.cancel();
      if (!first.offsetWidth) return;
      const period = first.offsetWidth + GAP;
      animationRef.current = list.animate(
        [{ transform: "translateX(0)" }, { transform: `translateX(${-period}px)` }],
        { duration: (period / SPEED) * 1000, iterations: Infinity, easing: "linear" },
      );
    };
    void document.fonts.ready.then(start);
    const resizeObserver = new ResizeObserver(start);
    resizeObserver.observe(first);

    return () => {
      cancelled = true;
      resizeObserver.disconnect();
      animationRef.current?.cancel();
    };
  }, []);

  const setRate = (rate: number) => {
    if (animationRef.current) animationRef.current.playbackRate = rate;
  };

  return (
    <div className="flex h-12 items-center overflow-hidden [mask-image:linear-gradient(to_right,transparent_0%,#000_25%,#000_75%,transparent_100%)]">
      <ul
        ref={listRef}
        className="flex items-center gap-16 will-change-transform"
        onMouseEnter={() => setRate(HOVER_RATE)}
        onMouseLeave={() => setRate(1)}
      >
        {Array.from({ length: COPIES }, (_, i) => (
          <li key={i} aria-hidden={i > 0 || undefined} className="shrink-0">
            {children}
          </li>
        ))}
      </ul>
    </div>
  );
}
