"use client";

import { type MouseEvent, useEffect, useEffectEvent, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { ChallengesSlide } from "./slides/ChallengesSlide";
import { CreditsSlide } from "./slides/CreditsSlide";
import { IdeaSlide } from "./slides/IdeaSlide";
import { JudgesSlide } from "./slides/JudgesSlide";
import { JudgingSlide } from "./slides/JudgingSlide";
import { LetsBuildSlide } from "./slides/LetsBuildSlide";
import { PartnersSlide } from "./slides/PartnersSlide";
import { RulesSlide } from "./slides/RulesSlide";
import { TimelineSlide } from "./slides/TimelineSlide";
import { WelcomeSlide } from "./slides/WelcomeSlide";
import { Toolbar } from "./Toolbar";
import "../pitch/pitch.css";
import "./kickoff.css";

const IDLE_MS = 2000;

const SLIDES = ["welcome", "partners", "idea", "challenges", "timeline", "rules", "judging", "judges", "credits", "build"] as const;
const LAST = SLIDES.length - 1;

export interface KickoffDeckProps {
  /** 0-based slide to open on, e.g. after a reload. */
  initialSlide: number;
  /** Shown top right on every slide. */
  host: string;
  /** ISO time the closing countdown runs to; when it runs out on screen the deck opens `homeHref`. */
  kickoffAt: string;
  homeHref: string;
  /** ISO submission deadline, shown on the rules slide. */
  deadline: string;
  exitHref: string;
}

/** Keeps the slide in the URL, so a reload lands on the same slide; no navigation, no server round trip. */
function syncUrl(slide: number) {
  const url = new URL(window.location.href);
  url.searchParams.set("slide", String(slide + 1));
  window.history.replaceState(null, "", url);
}

/** Pressing a key or clicking while on a control should operate the control, not the deck. */
function isControl(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest("button, a, input, select, textarea, [contenteditable='true']") !== null;
}

/** The projector deck that opens the event. Arrow keys, Space or a click advance; F toggles fullscreen. */
export function KickoffDeck({ initialSlide, host, kickoffAt, homeHref, deadline, exitHref }: KickoffDeckProps) {
  const [index, setIndex] = useState(() => Math.min(Math.max(initialSlide, 0), LAST));
  const [idle, setIdle] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const idleTimer = useRef<number | undefined>(undefined);

  const go = (to: number) => setIndex(Math.min(Math.max(to, 0), LAST));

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
        go(LAST);
        return;
      case "f":
      case "F":
        if (event.repeat) return;
        event.preventDefault();
        toggleFullscreen();
        return;
    }
  });

  const onClick = (event: MouseEvent<HTMLElement>) => {
    if (event.button !== 0 || isControl(event.target)) return;
    go(index + 1);
  };

  useEffect(() => {
    syncUrl(index);
  }, [index]);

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

  const slide = SLIDES[index];

  return (
    <main onClick={onClick} className={cn("fixed inset-0 overflow-hidden bg-v-bg text-v-fg select-none", idle && "cursor-none")}>
      {slide === "welcome" ? <WelcomeSlide key={index} host={host} /> : null}
      {slide === "partners" ? <PartnersSlide key={index} host={host} /> : null}
      {slide === "idea" ? <IdeaSlide key={index} host={host} /> : null}
      {slide === "challenges" ? <ChallengesSlide key={index} host={host} /> : null}
      {slide === "timeline" ? <TimelineSlide key={index} host={host} /> : null}
      {slide === "rules" ? <RulesSlide key={index} host={host} deadline={deadline} /> : null}
      {slide === "judging" ? <JudgingSlide key={index} host={host} /> : null}
      {slide === "judges" ? <JudgesSlide key={index} host={host} /> : null}
      {slide === "credits" ? <CreditsSlide key={index} host={host} /> : null}
      {slide === "build" ? <LetsBuildSlide key={index} host={host} startsAt={kickoffAt} homeHref={homeHref} /> : null}
      <Toolbar
        index={index}
        total={SLIDES.length}
        hidden={idle}
        onPrev={() => go(index - 1)}
        onNext={() => go(index + 1)}
        fullscreen={fullscreen}
        onFullscreen={toggleFullscreen}
        exitHref={exitHref}
      />
    </main>
  );
}
