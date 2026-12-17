"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { publishResults } from "@/app/backstage/(app)/admin/judging/actions";
import { ConfirmDialog } from "@/components/dashboard/Actions";
import { AnimatedGrid } from "@/components/stage/effects/AnimatedGrid";
import type { gsap } from "@/components/stage/effects/motion";
import { buildSlides, type Finalist, lastRevealIndex, type Slide } from "@/components/stage/reveal/model";
import { SlideShell } from "@/components/stage/reveal/SlideShell";
import { ClosingSlide } from "@/components/stage/reveal/slides/ClosingSlide";
import { FinalistsSlide } from "@/components/stage/reveal/slides/FinalistsSlide";
import { TitleSlide } from "@/components/stage/reveal/slides/TitleSlide";
import { TrackIntroSlide } from "@/components/stage/reveal/slides/TrackIntroSlide";
import { WinnerSlide } from "@/components/stage/reveal/slides/WinnerSlide";
import { Toolbar } from "@/components/stage/reveal/Toolbar";
import { prizeFor, type Prizes } from "@/lib/event-settings";
import type { RevealStep } from "@/lib/judging/results";
import { cn } from "@/lib/utils";

const PLACES = ["", "First place", "Second place", "Third place"];
const LEADS = ["", "And the overall winner of Grok Build Hackathon Vienna is", "In second place", "In third place"];
const FINAL_TAB = "/backstage/admin/judging?tab=final";
const IDLE_MS = 2000;
const NO_FINALISTS: Finalist[] = [];

function toggleFullscreen() {
  void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen());
}

/**
 * The closing ceremony on a projector, as a slide deck: title, each track's intro and winner, the finalists, third to
 * first place, thanks. → / space / PageDown goes on (finishing a running reveal first), ← / PageUp back, Home to the
 * start, F full screen. `published` false offers "Publish to /results" from the last winner on.
 */
interface RevealStageProps {
  steps: RevealStep[];
  published: boolean;
  /** `resultsFingerprint()` of the shown winners: publishing refuses if the scores changed since. */
  fingerprint: string;
  /** Why publishing can't happen yet, shown before the ceremony starts. */
  blocker: string | null;
  /** Scores still missing; publishing then needs "Publish anyway". */
  missing: string | null;
  /** Named prizes: a track's under its step title, the overall winner's under first place. */
  prizes?: Prizes;
  /** Teams in the final, for the overview before the places; falls back to the placed teams. */
  finalists?: Finalist[];
  /** Pitch per submission id, shown under a winner. */
  pitches?: Record<string, string>;
  /** Site host for the slide corner and the /results line. */
  host: string;
}

export function RevealStage({ steps, published, fingerprint, blocker, missing, prizes = {}, finalists = NO_FINALISTS, pitches = {}, host }: RevealStageProps) {
  const slides = useMemo(() => buildSlides(steps, finalists), [steps, finalists]);
  const [current, setIndex] = useState(0);
  const index = Math.min(current, slides.length - 1);
  const slide = slides[index];
  const publishFrom = lastRevealIndex(slides);
  const timeline = useRef<gsap.core.Timeline | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [idle, setIdle] = useState(false);
  const hovering = useRef(false);

  const onTimeline = useCallback((next: gsap.core.Timeline | null) => {
    timeline.current = next;
  }, []);

  const jump = useCallback(
    (to: number) => {
      timeline.current = null;
      setIndex(Math.min(slides.length - 1, Math.max(0, to)));
    },
    [slides.length],
  );

  const move = useCallback(
    (by: number) => {
      const running = timeline.current;
      if (by > 0 && running && running.progress() < 1) {
        running.progress(1);
        return;
      }
      jump(index + by);
    },
    [index, jump],
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target instanceof HTMLElement ? event.target : null;
      if (target?.closest("input, textarea, select, [role=alertdialog], [role=dialog]")) return;
      // Space activates a focused button or link; the arrows and the clicker keep driving the deck.
      if (event.key === " " && target?.closest("button, a")) return;
      if (event.key === "ArrowRight" || event.key === " " || event.key === "PageDown") {
        event.preventDefault();
        move(1);
      } else if (event.key === "ArrowLeft" || event.key === "PageUp") {
        event.preventDefault();
        move(-1);
      } else if (event.key === "Home") {
        event.preventDefault();
        jump(0);
      } else if (event.key.toLowerCase() === "f") {
        toggleFullscreen();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [move, jump]);

  useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement !== null);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  useEffect(() => {
    let timer = 0;
    const arm = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (hovering.current || document.querySelector("[role=alertdialog]")) arm();
        else setIdle(true);
      }, IDLE_MS);
    };
    const wake = () => {
      setIdle(false);
      arm();
    };
    arm();
    window.addEventListener("pointermove", wake, { passive: true });
    window.addEventListener("pointerdown", wake, { passive: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("pointermove", wake);
      window.removeEventListener("pointerdown", wake);
    };
  }, []);

  const publishable = index >= publishFrom && !published && !blocker;
  const end =
    index < publishFrom ? null : published ? (
      <span className="px-1 whitespace-nowrap">Live on /results</span>
    ) : blocker ? (
      <span className="flex items-center gap-2 px-1 whitespace-nowrap">
        <span className="text-destructive">{blocker}</span>
        <Link href={FINAL_TAB} className="underline underline-offset-4 hover:text-v-fg">
          Open Judging
        </Link>
      </span>
    ) : missing ? (
      <ConfirmDialog
        action={publishResults.bind(null, true, fingerprint)}
        label="Publish anyway…"
        title="Publish with scores missing?"
        consequence={`${missing}. /results shows these winners to everyone.`}
        variant="outline"
      />
    ) : (
      <ConfirmDialog
        action={publishResults.bind(null, false, fingerprint)}
        label="Publish to /results"
        title="Publish the results?"
        consequence="/results shows these winners to everyone."
        variant="outline"
      />
    );

  const titleNote =
    !published && (blocker || missing) ? { text: blocker ?? `${missing}: publishing at the end needs "Publish anyway".`, href: blocker ? FINAL_TAB : undefined } : null;

  return (
    <main className={cn("fixed inset-0 overflow-hidden bg-v-bg text-v-fg select-none", idle && "cursor-none")}>
      <AnimatedGrid />
      <SlideView key={slide.id} slide={slide} host={host} prizes={prizes} pitches={pitches} titleNote={titleNote} onTimeline={onTimeline} />
      <Toolbar
        index={index}
        count={slides.length}
        onMove={move}
        onJump={jump}
        fullscreen={fullscreen}
        onFullscreen={toggleFullscreen}
        backHref={FINAL_TAB}
        end={end}
        visibility={!idle ? "shown" : publishable || (index === 0 && titleNote) ? "faint" : "hidden"}
        onHoverChange={(next) => {
          hovering.current = next;
        }}
      />
    </main>
  );
}

interface SlideViewProps {
  slide: Slide;
  host: string;
  prizes: Prizes;
  pitches: Record<string, string>;
  titleNote: { text: string; href?: string } | null;
  onTimeline: (timeline: gsap.core.Timeline | null) => void;
}

function SlideView({ slide, host, prizes, pitches, titleNote, onTimeline }: SlideViewProps) {
  switch (slide.kind) {
    case "title":
      return <TitleSlide host={host} note={titleNote} />;
    case "track-intro":
      return <TrackIntroSlide track={slide.track} number={slide.number} of={slide.of} prize={prizeFor(prizes, slide.track)} host={host} />;
    case "track-reveal":
      return slide.winners.length ? (
        <WinnerSlide
          kicker={slide.track}
          lead={slide.winners.length > 1 ? "And the winners, tied, are" : "And the winner is"}
          teams={slide.winners}
          pitches={pitches}
          prize={prizeFor(prizes, slide.track)}
          host={host}
          onTimeline={onTimeline}
        />
      ) : (
        <SlideShell kicker={slide.track} host={host}>
          <p data-enter="" className="text-[clamp(2rem,min(5vw,9vh),7rem)] leading-tight tracking-[-0.03em] text-balance text-v-fg/85">
            No winner in this track
          </p>
        </SlideShell>
      );
    case "finalists":
      return <FinalistsSlide finalists={slide.finalists} host={host} />;
    case "place":
      return (
        <WinnerSlide
          kicker={PLACES[slide.place] ?? `Place ${slide.place}`}
          lead={slide.teams.length > 1 && slide.place === 1 ? "The overall winners, tied, are" : (LEADS[slide.place] ?? `In place ${slide.place}`)}
          teams={slide.teams}
          pitches={pitches}
          prize={slide.place === 1 ? prizeFor(prizes, "Overall winner") : null}
          grand={slide.place === 1}
          host={host}
          onTimeline={onTimeline}
        />
      );
    case "closing":
      return <ClosingSlide host={host} />;
  }
}
