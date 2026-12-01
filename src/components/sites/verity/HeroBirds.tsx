"use client";

import { type CSSProperties, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { Reveal } from "./Reveal";

/** Birds fade in after the ASCII scene has started revealing, one after another. */
const FADE_IN_DELAY_S = 1.4;
const FADE_IN_STAGGER_S = 0.18;
/** Pointer nudge: birds near the cursor ease a few px away and drift back, critically damped (no bounce). */
const NUDGE_RADIUS_PX = 135;
const NUDGE_MAX_PX = 16;
const SPRING = 14;
const DAMPING = 2 * Math.sqrt(SPRING);

/** Wing cycle: up, level, down, level. */
const FRAMES = ["\\v/", "-v-", "/v\\", "-v-"] as const;

interface Bird {
  left: string;
  top: string;
  /** Glyph size in px; smaller reads as farther away. */
  size: number;
  opacity: number;
  /** Seconds per wing cycle. */
  flap: number;
  /** Seconds per drift loop. */
  drift: number;
  delay: number;
  /** Shown below the tablet breakpoint too. */
  mobile?: boolean;
}

const BIRDS: readonly Bird[] = [
  { left: "9%", top: "24%", size: 15, opacity: 0.85, flap: 0.62, drift: 14, delay: 0, mobile: true },
  { left: "15%", top: "19%", size: 12, opacity: 0.7, flap: 0.54, drift: 16, delay: -3, mobile: true },
  { left: "21%", top: "29%", size: 11, opacity: 0.6, flap: 0.58, drift: 18, delay: -7 },
  { left: "6%", top: "35%", size: 10, opacity: 0.5, flap: 0.5, drift: 15, delay: -5 },
  { left: "27%", top: "21%", size: 9, opacity: 0.45, flap: 0.48, drift: 20, delay: -11, mobile: true },
  { left: "17%", top: "39%", size: 8, opacity: 0.35, flap: 0.46, drift: 17, delay: -9 },
];

/** A small flock of flapping ASCII birds for the empty upper-left of the hero; the pointer can bump them around. */
export function HeroBirds() {
  const birdRefs = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const state = BIRDS.map(() => ({ x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0 }));
    let frame = 0;
    let prev = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      let moving = false;
      state.forEach((s, i) => {
        s.vx += (SPRING * (s.tx - s.x) - DAMPING * s.vx) * dt;
        s.vy += (SPRING * (s.ty - s.y) - DAMPING * s.vy) * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        if (Math.abs(s.tx - s.x) + Math.abs(s.ty - s.y) + Math.abs(s.vx) + Math.abs(s.vy) > 0.02) moving = true;
        const el = birdRefs.current[i];
        if (el) el.style.transform = `translate3d(${s.x.toFixed(2)}px, ${s.y.toFixed(2)}px, 0)`;
      });
      frame = moving ? requestAnimationFrame(tick) : 0;
    };

    const onMove = (e: PointerEvent) => {
      state.forEach((s, i) => {
        const el = birdRefs.current[i];
        s.tx = 0;
        s.ty = 0;
        if (!el || !el.offsetParent) return;
        const r = el.getBoundingClientRect();
        const dx = r.left + r.width / 2 - s.x - e.clientX;
        const dy = r.top + r.height / 2 - s.y - e.clientY;
        const d = Math.hypot(dx, dy);
        if (d > NUDGE_RADIUS_PX || d < 0.001) return;
        const amount = NUDGE_MAX_PX * (1 - d / NUDGE_RADIUS_PX) ** 2;
        s.tx = (dx / d) * amount;
        s.ty = (dy / d) * amount;
      });
      if (!frame) {
        prev = performance.now();
        frame = requestAnimationFrame(tick);
      }
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[1] font-mono text-[#ededed] select-none tab:translate-x-[-4vw] tab:translate-y-[9svh]"
    >
      {BIRDS.map((bird, index) => (
        <div
          key={`${bird.left}-${bird.top}`}
          className={cn("v-bird absolute", !bird.mobile && "hidden tab:block")}
          style={
            {
              left: bird.left,
              top: bird.top,
              fontSize: bird.size,
              "--bird-flap": `${bird.flap}s`,
              "--bird-drift": `${bird.drift}s`,
              "--bird-delay": `${bird.delay}s`,
            } as CSSProperties
          }
        >
          <Reveal onMount y={8} delay={FADE_IN_DELAY_S + index * FADE_IN_STAGGER_S} duration={1.6} ease="tween">
            <span
              ref={(el) => {
                birdRefs.current[index] = el;
              }}
              className="relative block leading-none whitespace-pre will-change-transform"
              style={{ opacity: bird.opacity }}
            >
              {FRAMES.map((frame, i) => (
                <span
                  key={i}
                  className={cn("v-bird-frame", i > 0 && "absolute inset-0")}
                  style={{ "--bird-frame": i } as CSSProperties}
                >
                  {frame}
                </span>
              ))}
            </span>
          </Reveal>
        </div>
      ))}
    </div>
  );
}
