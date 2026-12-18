"use client";

import { useSyncExternalStore } from "react";
import { GrokBuildMark } from "@/components/sites/verity/Logo";
import { Reveal } from "@/components/sites/verity/Reveal";
import { cn } from "@/lib/utils";
import { clockVienna } from "@/lib/vienna-time";
import { Ripples } from "../../pitch/effects/Ripples";
import { SlideShell } from "../../pitch/SlideShell";
import { countdownTarget, formatCountdown } from "../countdown";

const TICK_MS = 250;

function subscribe(onTick: () => void) {
  const id = window.setInterval(onTick, TICK_MS);
  return () => window.clearInterval(id);
}

/** Whole seconds since the epoch, so the snapshot only changes once a second; null while rendering on the server. */
function useSecond(): number | null {
  return useSyncExternalStore(
    subscribe,
    () => Math.floor(Date.now() / 1000),
    () => null,
  );
}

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

function Countdown({ buildStart, deadline }: { buildStart: string; deadline: string }) {
  const second = useSecond();
  if (second === null) return <p className="stage-lead text-v-muted">&nbsp;</p>;

  const now = second * 1000;
  const target = countdownTarget(now, new Date(buildStart).getTime(), new Date(deadline).getTime());
  if (target.kind === "closed") return <p className="stage-lead text-v-muted">Submissions are closed.</p>;

  const label = target.kind === "build" ? "The build starts in" : "Submissions close in";
  const left = formatCountdown(target.at - now);
  return (
    <div className="flex flex-col items-center">
      <p className="stage-eyebrow">
        {label} <span className="text-v-muted">· {clockVienna(new Date(target.at))}</span>
      </p>
      <p className="stage-display num mt-[1.5vh] text-v-fg" role="timer" aria-label={`${label} ${left}`}>
        <Digits text={left} />
      </p>
    </div>
  );
}

export function LetsBuildSlide({ host, buildStart, deadline }: { host: string; buildStart: string; deadline: string }) {
  return (
    <SlideShell title="Let's build" host={host} background={<Ripples />} className="items-center justify-center text-center">
      <Reveal onMount y={20} blur={8} duration={1.4}>
        <div className="pd-breathe">
          <GrokBuildMark className="h-[clamp(48px,10vh,120px)] w-auto text-v-fg" />
        </div>
      </Reveal>
      <Reveal onMount y={28} blur={10} delay={0.2} duration={1.4}>
        <h1 className="pd-shine stage-display mt-[4vh] pb-[0.08em]">Let&apos;s build.</h1>
      </Reveal>
      <Reveal onMount y={20} blur={6} delay={0.9} duration={1.3} className="mt-[6vh]">
        <Countdown buildStart={buildStart} deadline={deadline} />
      </Reveal>
    </SlideShell>
  );
}
