"use client";

import { type CSSProperties, type ElementType, type ReactNode, useEffect, useRef, useState } from "react";

/** Framer spring(bounce ≈ 0.1–0.2) approximated as a CSS curve; tween matches the source's cubic-bezier. */
const EASE = {
  spring: "cubic-bezier(0.22, 1, 0.36, 1)",
  tween: "cubic-bezier(0.12, 0.23, 0.17, 0.99)",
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
  delay?: number;
  duration?: number;
  ease?: keyof typeof EASE;
  /** Fraction of the element that must be visible; tall elements also trigger at half a viewport. */
  threshold?: number;
  /** Animate right after mount (Framer "appear") instead of on scroll. */
  onMount?: boolean;
}

/** Fades and slides its content in once, mirroring Framer's appear/scroll "enter" effects. */
export function Reveal({
  children,
  as: Tag = "div",
  className,
  style,
  y = 24,
  x = 0,
  scale = 1,
  delay = 0,
  duration = 1.2,
  ease = "spring",
  threshold = 0.5,
  onMount = false,
}: RevealProps) {
  const ref = useRef<HTMLElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || shown) return;
    if (onMount) {
      const id = requestAnimationFrame(() => setShown(true));
      return () => cancelAnimationFrame(id);
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        const enoughOfElement = entry.intersectionRatio >= threshold;
        const enoughOfViewport = entry.intersectionRect.height >= window.innerHeight * 0.5;
        if (entry.isIntersecting && (enoughOfElement || enoughOfViewport)) {
          setShown(true);
          observer.disconnect();
        }
      },
      { threshold: [0, threshold, 1] },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [onMount, shown, threshold]);

  return (
    <Tag
      ref={ref}
      className={className}
      data-reveal={shown ? "shown" : "hidden"}
      style={
        {
          ...style,
          "--rv-x": `${x}px`,
          "--rv-y": `${y}px`,
          "--rv-scale": scale,
          "--rv-delay": `${delay}s`,
          "--rv-duration": `${duration}s`,
          "--rv-ease": EASE[ease],
        } as CSSProperties
      }
    >
      {children}
    </Tag>
  );
}
