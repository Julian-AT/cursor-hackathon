"use client";

import "lenis/dist/lenis.css";
import { ReactLenis } from "lenis/react";
import type { ReactNode } from "react";

/** Page-wide Lenis smooth scrolling; anchor links glide to their section (sections carry scroll-margin for the header). */
export function SmoothScroll({ children }: { children: ReactNode }) {
  return (
    <ReactLenis
      root
      options={{
        lerp: 0.1,
        anchors: true,
        allowNestedScroll: true,
        respectReducedMotion: true,
      }}
    >
      {children}
    </ReactLenis>
  );
}
