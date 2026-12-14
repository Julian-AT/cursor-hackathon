"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { elapsedMs, formatSeconds, type PitchClock, type TimerTone, timerView } from "./timer";

const TICK_MS = 100;
const RADIUS = 46;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

const TONE_TEXT: Record<TimerTone, string> = {
  normal: "text-v-fg",
  warning: "text-amber-400",
  over: "text-red-500",
};

const TONE_RING: Record<TimerTone, string> = {
  normal: "stroke-v-fg",
  warning: "stroke-amber-400",
  over: "stroke-red-500",
};

/** Digits in equal-width cells, so the proportional figures don't shift as the seconds change. */
function Digits({ text }: { text: string }) {
  return (
    <span aria-hidden="true" className="inline-flex">
      {[...text].map((char, index) => (
        <span key={index} className={cn("inline-block text-center", char === ":" ? "w-[0.3em] -translate-y-[0.06em]" : "w-[0.6em]")}>
          {char}
        </span>
      ))}
    </span>
  );
}

/** The big countdown with a progress ring; it ticks only while its clock runs. */
export function PitchTimer({ clock, durationSeconds, className }: { clock: PitchClock; durationSeconds: number; className?: string }) {
  const [now, setNow] = useState(0);

  useEffect(() => {
    if (clock.startedAt === null) return;
    const id = window.setInterval(() => setNow(Date.now()), TICK_MS);
    return () => window.clearInterval(id);
  }, [clock.startedAt]);

  const view = timerView(durationSeconds, elapsedMs(clock, now));
  const running = clock.startedAt !== null;
  const status = view.tone === "over" ? "Time is up" : running ? "Pitch time" : view.left === 1 ? "Ready" : "Paused";

  return (
    <div className={cn("relative grid aspect-square place-items-center", className)}>
      <svg viewBox="0 0 100 100" aria-hidden="true" className="absolute inset-0 size-full -rotate-90">
        <circle cx="50" cy="50" r={RADIUS} fill="none" strokeWidth="1" className={view.tone === "over" ? "stroke-red-500/50" : "stroke-v-line-strong"} />
        <circle
          cx="50"
          cy="50"
          r={RADIUS}
          fill="none"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE * (1 - view.left)}
          className={cn("transition-[stroke-dashoffset,stroke] duration-100 ease-linear", TONE_RING[view.tone], view.tone === "over" && "opacity-0")}
        />
      </svg>
      <div className="relative flex flex-col items-center">
        <p
          role="timer"
          aria-label={view.tone === "over" ? `${view.text.slice(1)} over time` : `${view.text} left`}
          className={cn(
            "num text-[length:var(--pd-timer)] leading-none transition-colors duration-300",
            TONE_TEXT[view.tone],
            view.tone === "over" && "pd-pulse",
          )}
        >
          <Digits text={view.text} />
        </p>
        <p className={cn("stage-eyebrow mt-[1.5vh]", view.tone !== "normal" && TONE_TEXT[view.tone])}>
          {status}
          {view.tone === "over" ? null : <span className="text-v-faint"> · {formatSeconds(durationSeconds)}</span>}
        </p>
      </div>
    </div>
  );
}
