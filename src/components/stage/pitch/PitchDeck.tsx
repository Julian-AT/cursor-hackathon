"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { EmptyState } from "./EmptyState";
import { DeliberationSlide } from "./slides/DeliberationSlide";
import { IntroSlide } from "./slides/IntroSlide";
import { LineupSlide } from "./slides/LineupSlide";
import { PitchSlide } from "./slides/PitchSlide";
import { clampPitchSeconds, IDLE_CLOCK, type PitchClock, toggleClock } from "./timer";
import { Toolbar } from "./Toolbar";
import type { PitchFinalist } from "./types";
import "./pitch.css";

const IDLE_MS = 2000;

type Slide = { kind: "intro" } | { kind: "lineup" } | { kind: "pitch"; finalist: PitchFinalist; position: number } | { kind: "jury" };

export interface PitchDeckProps {
  finalists: PitchFinalist[];
  durationSeconds: number;
  /** 0-based slide to open on, e.g. after a reload. */
  initialSlide: number;
  /** Shown top right on every slide. */
  host: string;
  /** Judging control's Final tab, where finalists are picked. */
  finalTab: string;
}

function buildSlides(finalists: PitchFinalist[]): Slide[] {
  return [
    { kind: "intro" },
    { kind: "lineup" },
    ...finalists.map((finalist, index) => ({ kind: "pitch" as const, finalist, position: index + 1 })),
    { kind: "jury" },
  ];
}

/** Keeps the slide and pitch length in the URL, so a reload lands on the same slide; no navigation, no server round trip. */
function syncUrl(slide: number, durationSeconds: number) {
  const url = new URL(window.location.href);
  url.searchParams.set("slide", String(slide + 1));
  url.searchParams.set("minutes", String(Math.round((durationSeconds / 60) * 100) / 100));
  window.history.replaceState(null, "", url);
}

/** Pressing a key while a control has focus should operate the control, not the deck. */
function isControl(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && target.closest("button, a, input, select, textarea, [contenteditable='true']") !== null;
}

/** The projector deck for the final pitches: intro, line-up, one slide per finalist with a pitch timer, jury deliberation. */
export function PitchDeck({ finalists, durationSeconds: initialDuration, initialSlide, host, finalTab }: PitchDeckProps) {
  const slides = buildSlides(finalists);
  const last = slides.length - 1;
  const [index, setIndex] = useState(() => Math.min(Math.max(initialSlide, 0), last));
  const [durationSeconds, setDurationSeconds] = useState(initialDuration);
  const [clocks, setClocks] = useState<Record<string, PitchClock>>({});
  const [idle, setIdle] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const idleTimer = useRef<number | undefined>(undefined);

  const slide = slides[Math.min(index, last)];
  const pitchId = slide.kind === "pitch" ? slide.finalist.id : null;
  const clock = (pitchId && clocks[pitchId]) || IDLE_CLOCK;

  const go = (to: number) => setIndex(Math.min(Math.max(to, 0), last));

  const toggleTimer = () => {
    if (!pitchId) return;
    const now = Date.now();
    setClocks((all) => ({ ...all, [pitchId]: toggleClock(all[pitchId] ?? IDLE_CLOCK, now) }));
  };

  const resetTimer = () => {
    if (!pitchId) return;
    setClocks((all) => ({ ...all, [pitchId]: IDLE_CLOCK }));
  };

  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen();
  };

  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    switch (event.key) {
      case "ArrowRight":
      case "PageDown":
      case " ":
        if (event.key === " " && isControl(event.target)) return;
        event.preventDefault();
        go(index + 1);
        return;
      case "ArrowLeft":
      case "PageUp":
        event.preventDefault();
        go(index - 1);
        return;
      case "Home":
        event.preventDefault();
        go(0);
        return;
      case "End":
        event.preventDefault();
        go(last);
        return;
      case "s":
      case "S":
        if (event.repeat) return;
        event.preventDefault();
        toggleTimer();
        return;
      case "r":
      case "R":
        event.preventDefault();
        resetTimer();
        return;
      case "f":
      case "F":
        if (event.repeat) return;
        event.preventDefault();
        toggleFullscreen();
        return;
    }
  });

  useEffect(() => {
    if (finalists.length > 0) syncUrl(index, durationSeconds);
  }, [finalists.length, index, durationSeconds]);

  useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement !== null);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  useEffect(() => {
    const wake = () => {
      setIdle(false);
      window.clearTimeout(idleTimer.current);
      idleTimer.current = window.setTimeout(() => setIdle(true), IDLE_MS);
    };
    wake();
    window.addEventListener("pointermove", wake);
    window.addEventListener("pointerdown", wake);
    return () => {
      window.removeEventListener("pointermove", wake);
      window.removeEventListener("pointerdown", wake);
      window.clearTimeout(idleTimer.current);
    };
  }, []);

  useEffect(() => {
    const listener = (event: KeyboardEvent) => onKey(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  if (finalists.length === 0) return <EmptyState finalTab={finalTab} />;

  const upNext = (position: number) => finalists[position]?.name ?? null;

  return (
    <main className={cn("fixed inset-0 overflow-hidden bg-v-bg text-v-fg select-none", idle && "cursor-none")}>
      {slide.kind === "intro" ? <IntroSlide key={index} count={finalists.length} durationSeconds={durationSeconds} host={host} /> : null}
      {slide.kind === "lineup" ? <LineupSlide key={index} finalists={finalists} host={host} /> : null}
      {slide.kind === "pitch" ? (
        <PitchSlide
          key={index}
          finalist={slide.finalist}
          position={slide.position}
          total={finalists.length}
          next={upNext(slide.position)}
          clock={clock}
          durationSeconds={durationSeconds}
          host={host}
        />
      ) : null}
      {slide.kind === "jury" ? <DeliberationSlide key={index} names={finalists.map((finalist) => finalist.name)} host={host} /> : null}
      <Toolbar
        index={index}
        total={slides.length}
        hidden={idle}
        onPrev={() => go(index - 1)}
        onNext={() => go(index + 1)}
        timer={pitchId ? { running: clock.startedAt !== null, onToggle: toggleTimer, onReset: resetTimer } : null}
        durationSeconds={durationSeconds}
        onDuration={(seconds) => setDurationSeconds(clampPitchSeconds(seconds))}
        fullscreen={fullscreen}
        onFullscreen={toggleFullscreen}
        exitHref={finalTab}
      />
    </main>
  );
}
