"use client";

import { Physics2DPlugin } from "gsap/Physics2DPlugin";
import { gsap } from "@/lib/gsap";

gsap.registerPlugin(Physics2DPlugin);

export { gsap };

/** True when the viewer asked for reduced motion: effects then jump to their end state. */
export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Deterministic PRNG, so server and client render the same "random" layout. */
export function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
