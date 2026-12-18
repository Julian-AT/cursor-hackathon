"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { GrokBuildMark } from "@/components/sites/verity/Logo";
import { Reveal } from "@/components/sites/verity/Reveal";
import { cn } from "@/lib/utils";
import { clockVienna } from "@/lib/vienna-time";
import { AnimatedGrid } from "../../effects/AnimatedGrid";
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

  if (second === null) return <p className="kd-lead text-v-muted">&nbsp;</p>;
  if (ended) return <p className="kd-lead text-v-muted">The kickoff has started.</p>;

  const label = "The kickoff starts in";
  const left = formatCountdown(target - second * 1000);
  return (
    <div className="flex flex-col items-center">
      <p className="kd-eyebrow">
        {label} <span className="text-v-muted">· {clockVienna(new Date(target))}</span>
      </p>
      <p className="num mt-[1.5vh] text-[max(3.5rem,6.5vw)] leading-none tracking-[-0.03em] text-v-fg" role="timer" aria-label={`${label} ${left}`}>
        <Digits text={left} />
      </p>
    </div>
  );
}

export function LetsBuildSlide({ host, startsAt, homeHref }: { host: string; startsAt: string; homeHref: string }) {
  return (
    <SlideShell title="Let's build" host={host} background={
        <>
          <AnimatedGrid className="opacity-80" />
          <Ripples />
        </>
      } className="items-center justify-center text-center">
      <Reveal onMount y={16} blur={6} duration={1.3}>
        <GrokBuildMark className="h-[max(36px,5vh)] w-auto text-v-fg" />
      </Reveal>
      <Reveal onMount y={20} blur={6} delay={0.2} duration={1.3}>
        <h1 className="kd-display kd-shimmer mt-[3vh] pb-[0.1em]">Let&apos;s build.</h1>
      </Reveal>
      <Reveal onMount y={20} blur={6} delay={0.6} duration={1.3} className="mt-[5vh]">
        <Countdown startsAt={startsAt} homeHref={homeHref} />
      </Reveal>
    </SlideShell>
  );
}
