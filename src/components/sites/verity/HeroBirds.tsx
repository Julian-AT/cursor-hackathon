import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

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

/** A small flock of flapping ASCII birds for the empty upper-left of the hero. */
export function HeroBirds() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[1] font-mono text-[#edecec] select-none tab:translate-x-[-4vw] tab:translate-y-[9svh]"
    >
      {BIRDS.map((bird) => (
        <div
          key={`${bird.left}-${bird.top}`}
          className={cn("v-bird absolute", !bird.mobile && "hidden tab:block")}
          style={
            {
              left: bird.left,
              top: bird.top,
              fontSize: bird.size,
              opacity: bird.opacity,
              "--bird-flap": `${bird.flap}s`,
              "--bird-drift": `${bird.drift}s`,
              "--bird-delay": `${bird.delay}s`,
            } as CSSProperties
          }
        >
          <span className="relative block leading-none whitespace-pre">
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
        </div>
      ))}
    </div>
  );
}
