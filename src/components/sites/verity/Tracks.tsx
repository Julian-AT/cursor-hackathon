"use client";

import { Bitcoin01Icon, CallRinging01Icon, TrophyIcon, UserGroupIcon } from "@hugeicons/core-free-icons";
import type { IconSvgElement } from "@hugeicons/react";
import { useState } from "react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { TRACK_TITLES } from "@/lib/tracks";
import { cn } from "@/lib/utils";
import { Icon } from "./Icon";
import { Reveal } from "./Reveal";
import { Card, Section } from "./Section";
import { SectionHeading } from "./SectionHeading";
import { PartnerLogo, PARTNERS } from "./Partners";
import { VenueAscii } from "./VenueAscii";

interface Track {
  /** The stored track name, as teams pick it when they submit. */
  title: string;
  /** Short homepage name; the sponsor is shown as a logo on the art. */
  name: string;
  prize: string;
  description: string;
  details: string;
  /** Names in `PARTNERS`, shown bottom right of the art. */
  sponsors: readonly string[];
  icon: IconSvgElement;
  /** Looping frame sheet for VenueAscii (8 frames per row). */
  art: string;
  frames: number;
  fps: number;
  artLabel: string;
}

export const PRIZE_POOL = "EUR 4,000 + EUR 500 in credits";
export const TRACKS_TITLE = "No pitch decks. No slideware.";
export const TRACKS_TAGLINE = "Just agents that work.";

/** The prize challenges. Every team competes for 1st place; the other three are picked on top. */
export const TRACKS: readonly Track[] = [
  {
    title: TRACK_TITLES[0],
    name: "1st place",
    prize: "EUR 1,500",
    description: "The best AI agent overall. Every project competes for it.",
    details: "Business, science, Web3 or anything else. Something of value has to come out the other end.",
    // The art is the SpaceX logo itself, so no corner logo.
    sponsors: [],
    icon: TrophyIcon,
    art: "/hackathon/ascii/track-spacexsi.webp",
    frames: 64,
    fps: 8,
    artLabel: "The SpaceX X mark in ASCII characters, with stars drifting behind it and a Starlink satellite train crossing",
  },
  {
    title: TRACK_TITLES[1],
    name: "Mazed",
    prize: "EUR 1,000 + 500 credits",
    description: "The best voice or video call agent, powered by Mazed.",
    details: "It picks up the phone or joins the call: answers, books, interviews, sells or supports.",
    sponsors: ["Mazed"],
    icon: CallRinging01Icon,
    art: "/hackathon/ascii/track-mazed.webp",
    frames: 32,
    fps: 12,
    artLabel: "ASCII animation of a voice waveform pulsing as someone speaks",
  },
  {
    title: TRACK_TITLES[2],
    name: "Beyond the Terminal",
    prize: "EUR 1,000",
    description: "The best shared workspace for a team and its AI coding agents.",
    details: "Plan, build and review a client project together, without anyone opening a terminal.",
    sponsors: ["Imploa AI"],
    icon: UserGroupIcon,
    art: "/hackathon/ascii/track-imploa.webp",
    frames: 64,
    fps: 14,
    artLabel: "ASCII animation of a big terminal prompt breaking into a grid of workspace cards and reassembling",
  },
  {
    title: TRACK_TITLES[3],
    name: "Onchain agents",
    prize: "EUR 500",
    description: "Agents that transact, coordinate and create value on Avalanche.",
    details: "Integrate Avalanche (mainnet or testnet) with a working prototype, and also submit on the Team1 Ecosystem Hub.",
    sponsors: ["Crypto Club Vienna", "Avalanche Team1"],
    icon: Bitcoin01Icon,
    art: "/hackathon/ascii/track-crypto.webp",
    frames: 40,
    fps: 16,
    artLabel: "ASCII animation of a thick coin with a raised triangle spinning on its edge",
  },
];

function Sponsors({ track }: { track: Track }) {
  const sponsors = track.sponsors.map((name) => PARTNERS.find((partner) => partner.name === name)).filter((partner) => partner !== undefined);
  return (
    <div className="absolute right-4 bottom-4 z-[2] flex items-center gap-5 text-v-muted tab:right-6 tab:bottom-6">
      {sponsors.map((partner) => (
        <PartnerLogo key={partner.name} partner={partner} />
      ))}
    </div>
  );
}

function TrackArt({ track }: { track: Track }) {
  return (
    <VenueAscii
      key={track.art}
      src={track.art}
      label={track.artLabel}
      color="#ededed"
      fit="contain"
      anchorY={0.5}
      revealSpeed={2.5}
      frames={track.frames}
      fps={track.fps}
    />
  );
}

export function Tracks() {
  const [active, setActive] = useState(0);
  const desktop = useMediaQuery("(min-width: 810px)");

  return (
    <Section id="tracks">
      <SectionHeading eyebrow="Challenges · EUR 4,000 in prizes" title="Agents that work." subtitle="Everyone competes for 1st. Pick a challenge on top." />
      <Reveal y={32} scale={0.97} blur={6} duration={1.4} delay={0.1} ease="tween">
        <Card className="grid overflow-hidden tab:grid-cols-[minmax(0,0.42fr)_minmax(0,0.58fr)]">
          <Reveal y={12} blur={4} delay={0.35} duration={0.9} ease="tween" stagger={0.07} targets="[data-slot=accordion-item]">
            <Accordion
              value={[active]}
              onValueChange={(value) => {
                if (value.length) setActive(value[0] as number);
              }}
              className="gap-1 p-2"
            >
              {TRACKS.map((t, i) => (
                <AccordionItem
                  key={t.title}
                  value={i}
                  className="rounded-[8px] not-last:border-b-0 transition-colors duration-200 not-data-open:hover:bg-v-card-2 data-open:bg-v-card-3"
                >
                  <AccordionTrigger className="cursor-pointer items-center gap-3 px-4 py-4 text-base font-normal text-v-fg hover:no-underline tab:px-5 tab:py-5 **:data-[slot=accordion-trigger-icon]:text-v-muted">
                    <span className="flex min-w-0 flex-1 items-center gap-3">
                      <span className={cn("transition-colors duration-200", i === active ? "text-v-fg" : "text-v-muted")}>
                        <Icon icon={t.icon} />
                      </span>
                      <span className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                        <span>{t.name}</span>
                        <span className="font-mono text-xs leading-4 tracking-[0.06em] text-v-muted uppercase">{t.prize}</span>
                      </span>
                    </span>
                  </AccordionTrigger>
                  <AccordionContent className="px-4 pb-2 tab:px-5 tab:pb-3">
                    <div className="flex max-w-[44ch] flex-col gap-2 pl-8 text-sm leading-[1.55]">
                      <p className="text-v-fg/80">{t.description}</p>
                      <p className="text-v-muted">{t.details}</p>
                    </div>
                    <div className="relative mt-4 h-[300px] tab:hidden">
                      {!desktop && i === active ? (
                        <>
                          <TrackArt track={t} />
                          <Sponsors track={t} />
                        </>
                      ) : null}
                    </div>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </Reveal>
          <div className="relative hidden border-l border-v-line tab:block">
            <div className="relative h-full min-h-[520px]">
              {desktop ? (
                <>
                  <TrackArt track={TRACKS[active]} />
                  <Sponsors track={TRACKS[active]} />
                </>
              ) : null}
            </div>
          </div>
        </Card>
      </Reveal>
    </Section>
  );
}
