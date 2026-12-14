"use client";

import { type CSSProperties, type ElementType, type ReactNode, useRef } from "react";
import { gsap, SplitText, useGSAP } from "@/lib/gsap";

const START = { "--rv-x": "0px", "--rv-y": "0px", "--rv-scale": 1 } as CSSProperties;

export interface SplitRevealProps {
  children: ReactNode;
  as?: ElementType;
  className?: string;
  style?: CSSProperties;
  delay?: number;
}

/** Large text whose letters rise one after another out of their words on mount; the split is undone afterwards. */
export function SplitReveal({ children, as: Tag = "div", className, style, delay = 0 }: SplitRevealProps) {
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    (_, contextSafe) => {
      const el = ref.current;
      if (!el || !contextSafe) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        gsap.set(el, { autoAlpha: 1 });
        return;
      }
      let split: SplitText | null = null;
      const start = contextSafe(() => {
        split = SplitText.create(el, { type: "words,chars", mask: "words" });
        gsap.set(el, { autoAlpha: 1 });
        gsap.from(split.chars, {
          yPercent: 115,
          autoAlpha: 0,
          duration: 1.1,
          delay,
          ease: "expo.out",
          stagger: { amount: 0.5 },
          onComplete: () => split?.revert(),
        });
      });
      void document.fonts.ready.then(start);
      return () => split?.revert();
    },
    { scope: ref },
  );

  return (
    <Tag ref={ref} className={className} data-reveal="" style={{ ...style, ...START }}>
      {children}
    </Tag>
  );
}
