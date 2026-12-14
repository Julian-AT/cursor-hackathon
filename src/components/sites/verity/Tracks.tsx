"use client";

import { Atom01Icon, Blockchain01Icon, Briefcase01Icon, Dna01Icon } from "@hugeicons/core-free-icons";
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
import { VenueAscii } from "./VenueAscii";

interface Track {
  title: string;
  /** Wording from the Luma event page. */
  description: string;
  /** Example directions, shown under the description when the track is open. */
  details: string;
  icon: IconSvgElement;
  /** Looping frame sheet for VenueAscii (8 frames per row). */
  art: string;
  frames: number;
  fps: number;
  artLabel: string;
}

/** Domains named on the Luma event page. */
export const TRACKS: readonly Track[] = [
  {
    title: TRACK_TITLES[0],
    description: "Agents that use tools, organize information and run entire processes on their own until the job is done.",
    details:
      "Inbox triage that answers for you, invoicing that closes itself, research that ends in a finished report. If a team does it by hand every week, an agent should be able to take it over.",
    icon: Briefcase01Icon,
    art: "/hackathon/ascii/track-business.webp",
    frames: 24,
    fps: 12,
    artLabel: "ASCII animation of two meshing gears turning",
  },
  {
    title: TRACK_TITLES[1],
    description: "Point an agent at the lab: literature, sequences, experiments. See how far it goes.",
    details:
      "Read a field overnight, design primers, plan the next experiment or turn raw data into an analysis you could publish. Real data beats toy demos.",
    icon: Dna01Icon,
    art: "/hackathon/ascii/track-life.webp",
    frames: 48,
    fps: 8,
    artLabel: "ASCII animation of a spinning DNA double helix",
  },
  {
    title: TRACK_TITLES[2],
    description: "Molecules, materials, simulations and systems. Something of value has to come out the other end.",
    details:
      "Run simulations, screen candidates, size a part or check a design against its spec. Agents that drive real tools and hand back results you can build on.",
    icon: Atom01Icon,
    art: "/hackathon/ascii/track-chem.webp",
    frames: 24,
    fps: 12,
    artLabel: "ASCII animation of a lab flask with rising bubbles",
  },
  {
    title: TRACK_TITLES[3],
    description: "Web3, and whatever else you can point an agent at.",
    details:
      "Agents that read the chain, manage wallets or audit contracts, or something no track has a name for yet. If it's ambitious and it works, it belongs here.",
    icon: Blockchain01Icon,
    art: "/hackathon/ascii/track-web3.webp",
    frames: 64,
    fps: 8,
    artLabel: "ASCII animation of a moon orbiting a ringed planet",
  },
];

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
      <SectionHeading eyebrow="Tracks" title="No pitch decks. No slideware." subtitle="Just agents that work, in any field." />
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
                    <span className="flex items-center gap-3">
                      <span className={cn("transition-colors duration-200", i === active ? "text-v-fg" : "text-v-muted")}>
                        <Icon icon={t.icon} />
                      </span>
                      {t.title}
                    </span>
                  </AccordionTrigger>
                  <AccordionContent className="px-4 pb-2 tab:px-5 tab:pb-3">
                    <div className="flex max-w-[44ch] flex-col gap-2 pl-8 text-sm leading-[1.55]">
                    <p className="text-v-fg/80">{t.description}</p>
                    <p className="text-v-muted">{t.details}</p>
                  </div>
                    <div className="relative mt-4 h-[300px] tab:hidden">{!desktop && i === active ? <TrackArt track={t} /> : null}</div>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </Reveal>
          <div className="relative hidden border-l border-v-line tab:block">
            <div className="relative h-full min-h-[520px]">{desktop ? <TrackArt track={TRACKS[active]} /> : null}</div>
          </div>
        </Card>
      </Reveal>
    </Section>
  );
}
