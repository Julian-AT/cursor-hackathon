"use client";

import { type ElementType, type ReactNode, useRef } from "react";
import { gsap, SplitText, useGSAP } from "@/lib/gsap";

export interface RevealLinesProps {
  children: ReactNode;
  as?: ElementType;
  className?: string;
  delay?: number;
}

/** Text whose lines rise one after another out of a mask when scrolled into view; the split is undone afterwards so it reflows normally. */
export function RevealLines({ children, as: Tag = "div", className, delay = 0 }: RevealLinesProps) {
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    (_, contextSafe) => {
      const el = ref.current;
      if (!el || !contextSafe) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        gsap.set(el, { autoAlpha: 1, y: 0 });
        return;
      }
      let split: SplitText | null = null;
      const start = contextSafe(() => {
        split = SplitText.create(el, { type: "lines", mask: "lines" });
        gsap.set(el, { autoAlpha: 1, y: 0 });
        gsap.from(split.lines, {
          yPercent: 110,
          duration: 1.2,
          delay,
          ease: "expo.out",
          stagger: 0.09,
          scrollTrigger: { trigger: el, start: "top 90%", once: true },
          onComplete: () => split?.revert(),
        });
      });
      void document.fonts.ready.then(start);
      return () => split?.revert();
    },
    { scope: ref },
  );

  return (
    <Tag ref={ref} className={className} data-reveal="">
      {children}
    </Tag>
  );
}
