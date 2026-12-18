"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { GrokBuildMark } from "@/components/sites/verity/Logo";
import { Reveal } from "@/components/sites/verity/Reveal";
import { cn } from "@/lib/utils";
import { clockVienna } from "@/lib/vienna-time";
import { Ripples } from "../../pitch/effects/Ripples";
import { SlideShell } from "../../pitch/SlideShell";
import { formatCountdown } from "../countdown";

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

function Countdown({ startsAt, homeHref }: { startsAt: string; homeHref: string }) {
  const second = useSecond();
  const target = new Date(startsAt).getTime();
  const sawRunning = useRef(false);
  const ended = second !== null && second * 1000 >= target;

  // Only a countdown that ran out on screen hands over to the homepage; opening the slide later just says it started.
  useEffect(() => {
    if (second === null) return;
    if (!ended) {
      sawRunning.current = true;
      return;
    }
    if (sawRunning.current) window.location.assign(homeHref);
  }, [second, ended, homeHref]);

  if (second === null) return <p className="stage-lead text-v-muted">&nbsp;</p>;
  if (ended) return <p className="stage-lead text-v-muted">The kickoff has started.</p>;

  const label = "The kickoff starts in";
  const left = formatCountdown(target - second * 1000);
  return (
    <div className="flex flex-col items-center">
      <p className="stage-eyebrow">
        {label} <span className="text-v-muted">· {clockVienna(new Date(target))}</span>
      </p>
      <p className="stage-display num mt-[1.5vh] text-v-fg" role="timer" aria-label={`${label} ${left}`}>
        <Digits text={left} />
      </p>
    </div>
  );
}

export function LetsBuildSlide({ host, startsAt, homeHref }: { host: string; startsAt: string; homeHref: string }) {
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
        <Countdown startsAt={startsAt} homeHref={homeHref} />
      </Reveal>
    </SlideShell>
  );
}
