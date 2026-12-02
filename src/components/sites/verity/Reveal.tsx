"use client";

import { type CSSProperties, type ElementType, type ReactNode, useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap";

const EASE = {
  spring: "expo.out",
  tween: "power4.out",
} as const;

export interface RevealProps {
  children?: ReactNode;
  as?: ElementType;
  className?: string;
  style?: CSSProperties;
  /** Start offset in px; the element settles at 0. */
  y?: number;
  x?: number;
  /** Start scale; the element settles at 1. */
  scale?: number;
  /** Start blur in px; the element sharpens as it fades in. */
  blur?: number;
  delay?: number;
  duration?: number;
  ease?: keyof typeof EASE;
  /** 0 starts as soon as the top edge enters the viewport; otherwise once it is 15% into the viewport. */
  threshold?: number;
  /** Animate right after mount instead of on scroll. */
  onMount?: boolean;
  /** Seconds between children: animates the direct children (or `targets`) one after another instead of the wrapper. */
  stagger?: number;
  /** Selector inside the wrapper for the staggered items; defaults to its direct children. */
  targets?: string;
}

/** Fades and slides its content in once, when scrolled into view (GSAP ScrollTrigger, synced with Lenis). */
export function Reveal({
  children,
  as: Tag = "div",
  className,
  style,
  y = 24,
  x = 0,
  scale = 1,
  blur = 0,
  delay = 0,
  duration = 1.2,
  ease = "spring",
  threshold = 0.5,
  onMount = false,
  stagger,
  targets,
}: RevealProps) {
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;
      const shown = { autoAlpha: 1, x: 0, y: 0, scale: 1 };
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        gsap.set(el, shown);
        return;
      }
      let items: gsap.TweenTarget = el;
      if (stagger !== undefined) {
        gsap.set(el, shown);
        items = targets ? el.querySelectorAll(targets) : el.children;
      }
      gsap.fromTo(
        items,
        { autoAlpha: 0, x, y, scale, filter: blur ? `blur(${blur}px)` : "none" },
        {
          ...shown,
          filter: "blur(0px)",
          duration,
          delay,
          ease: EASE[ease],
          stagger,
          clearProps: "filter",
          scrollTrigger: onMount ? undefined : { trigger: el, start: threshold === 0 ? "top bottom" : "top 88%", once: true },
        },
      );
    },
    { scope: ref },
  );

  return (
    <Tag ref={ref} className={className} data-reveal="" style={{ ...style, "--rv-x": `${x}px`, "--rv-y": `${y}px`, "--rv-scale": scale } as CSSProperties}>
      {children}
    </Tag>
  );
}
