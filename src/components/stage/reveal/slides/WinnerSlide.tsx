"use client";

import { useRef, useState } from "react";
import { VenueAscii } from "@/components/sites/verity/VenueAscii";
import { burst } from "@/components/stage/effects/burst";
import { gsap, prefersReducedMotion } from "@/components/stage/effects/motion";
import { scrambleTo } from "@/components/stage/effects/scramble";
import { ShinyText } from "@/components/stage/effects/ShinyText";
import { Spotlight, sweep } from "@/components/stage/effects/Spotlight";
import type { Prize } from "@/lib/event-settings";
import type { ResultTeam } from "@/lib/judging/results";
import { useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/utils";
import { SlideShell } from "../SlideShell";

interface WinnerSlideProps {
  kicker: string;
  /** The suspense line before the name, e.g. "And the winner is". */
  lead: string;
  teams: ResultTeam[];
  pitches: Record<string, string>;
  prize: Prize | null;
  /** The overall winner: longer build, flash, triple burst and the venue in ASCII. */
  grand?: boolean;
  host: string;
  /** Receives the reveal timeline, so "next" can finish it before moving on. */
  onTimeline: (timeline: gsap.core.Timeline | null) => void;
}

function nameSize(teams: ResultTeam[], grand: boolean): string {
  const longest = Math.max(...teams.map((team) => team.name.length));
  if (teams.length > 2) return "text-[clamp(2.25rem,min(5vw,9vh),7rem)]";
  if (teams.length === 2) return "text-[clamp(2.5rem,min(6vw,10vh),8rem)]";
  if (longest > 28) return "text-[clamp(2.5rem,min(6vw,10.5vh),9rem)]";
  return grand ? "text-[clamp(3rem,min(10vw,17vh),15rem)]" : "text-[clamp(3rem,min(8vw,14vh),12rem)]";
}

/** A winner reveal: the suspense line, a spotlight sweep, the name scrambling into place, a glyph burst, then members, pitch and prize. */
export function WinnerSlide({ kicker, lead, teams, pitches, prize, grand = false, host, onTimeline }: WinnerSlideProps) {
  const root = useRef<HTMLDivElement>(null);
  const beam = useRef<HTMLDivElement>(null);
  const flash = useRef<HTMLDivElement>(null);
  const sparks = useRef<HTMLDivElement>(null);
  const [venue, setVenue] = useState(false);
  const showPitch = teams.length <= 2;

  useGSAP(
    () => {
      const names = gsap.utils.toArray<HTMLElement>("[data-name]", root.current);
      const details = gsap.utils.toArray<HTMLElement>("[data-detail]", root.current);
      const tl = gsap.timeline({ delay: 0.2 });
      gsap.set("[data-lead]", { opacity: 0, y: 24 });
      gsap.set(details, { opacity: 0, y: 24 });

      tl.to("[data-lead]", { opacity: 1, y: 0, duration: 0.8, ease: "expo.out" });
      if (beam.current) tl.add(sweep(beam.current, grand ? { passes: 3, duration: 1.3 } : { passes: 2, duration: 1.1 }), 0.3);
      tl.addLabel("name");
      tl.to("[data-lead]", { opacity: 0.7, scale: 0.9, duration: 0.5, ease: "power2.out" }, "name");
      if (grand && flash.current) {
        tl.fromTo(flash.current, { opacity: 0 }, { opacity: 0.85, duration: 0.12, ease: "power2.in" }, "name");
        tl.to(flash.current, { opacity: 0, duration: 1, ease: "power2.out" }, "name+=0.12");
      }
      names.forEach((name, index) => {
        tl.add(scrambleTo(name, name.dataset.name ?? "", { duration: grand ? 1 : 1.3 }), `name+=${(grand ? 0.12 : 0) + index * 0.15}`);
      });
      tl.addLabel("landed");
      tl.fromTo(names, { scale: 1.06 }, { scale: 1, duration: 0.8, ease: "expo.out" }, "landed");
      if (sparks.current) {
        tl.add(burst(sparks.current, { y: 0.45, count: grand ? 150 : 90, velocity: grand ? 1500 : 1100 }), "landed");
        if (grand) {
          tl.add(burst(sparks.current, { x: 0.12, y: 1, count: 70, velocity: 1600, spread: 50, gravity: 700 }), "landed+=0.3");
          tl.add(burst(sparks.current, { x: 0.88, y: 1, count: 70, velocity: 1600, spread: 50, gravity: 700 }), "landed+=0.5");
        }
      }
      if (grand) tl.call(() => setVenue(true), [], "landed");
      tl.to(details, { opacity: 1, y: 0, duration: 0.9, ease: "expo.out", stagger: 0.12 }, "landed+=0.2");

      if (prefersReducedMotion()) tl.progress(1);
      onTimeline(tl);
      return () => onTimeline(null);
    },
    { scope: root },
  );

  return (
    <SlideShell
      kicker={kicker}
      host={host}
      background={
        <>
          <Spotlight ref={beam} />
          {venue ? (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[min(46.8vw,62vh)]">
              <VenueAscii
                src="/hackathon/wu-library-banner.webp"
                label="ASCII rendering of the WU Library & Learning Center in Vienna"
                color="#ffffff"
                anchorX={0.75}
                anchorY={0}
                keySky
                glyphPx={5}
              />
              <div className="absolute inset-0 bg-gradient-to-b from-v-bg via-v-bg/60 to-v-bg/10" />
            </div>
          ) : null}
          <div ref={sparks} className="pointer-events-none absolute inset-0 overflow-hidden" />
          {grand ? <div ref={flash} className="pointer-events-none absolute inset-0 bg-white opacity-0" /> : null}
        </>
      }
    >
      <div ref={root} className="relative flex w-full flex-col items-center gap-[clamp(1rem,3.5vh,3rem)]">
        <p data-lead="" className="text-[clamp(1.25rem,min(2.6vw,4.6vh),3.25rem)] leading-tight tracking-[-0.01em] text-balance text-v-fg opacity-0">
          {lead}
        </p>
        <div className={cn("flex w-full flex-col items-center", teams.length > 1 ? "gap-[clamp(1rem,4vh,3rem)]" : "gap-0")}>
          {teams.map((team) => (
            <div key={team.submissionId} className="flex w-full flex-col items-center gap-[clamp(0.5rem,2vh,1.5rem)]">
              <h2
                aria-label={team.name}
                className={cn("relative max-w-full leading-[1] font-medium tracking-[-0.035em] text-balance [overflow-wrap:anywhere] text-v-fg", nameSize(teams, grand))}
              >
                <span className="invisible">{team.name}</span>
                <span data-name={team.name} aria-hidden="true" className="absolute inset-0" />
              </h2>
              <p data-detail="" className="text-[clamp(1rem,min(1.8vw,3.2vh),2.25rem)] text-balance text-v-fg/80">
                {team.members.map((login) => `@${login}`).join("  ·  ")}
              </p>
              {showPitch && pitches[team.submissionId] ? (
                <p
                  data-detail=""
                  className={cn(
                    "max-w-[52ch] text-[clamp(1rem,min(1.6vw,2.9vh),2rem)] leading-snug text-pretty text-v-fg/90",
                    teams.length > 1 ? "line-clamp-2" : "line-clamp-3",
                  )}
                >
                  {pitches[team.submissionId]}
                </p>
              ) : null}
            </div>
          ))}
        </div>
        {prize ? (
          <p data-detail="" className="flex flex-col items-center gap-1 text-[clamp(1.125rem,min(2.2vw,3.9vh),2.75rem)] leading-tight text-balance">
            <ShinyText className="font-medium">{prize.name}</ShinyText>
            {prize.description ? <span className="text-[0.7em] text-v-fg/75">{prize.description}</span> : null}
          </p>
        ) : null}
      </div>
    </SlideShell>
  );
}
