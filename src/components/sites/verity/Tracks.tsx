"use client";

import { Atom01Icon, Blockchain01Icon, Briefcase01Icon, Dna01Icon } from "@hugeicons/core-free-icons";
import type { IconSvgElement } from "@hugeicons/react";
import { useState } from "react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { cn } from "@/lib/utils";
import { Icon } from "./Icon";
import { Reveal } from "./Reveal";
import { Card, Section } from "./Section";
import { SectionHeading } from "./SectionHeading";
import { VenueAscii } from "./VenueAscii";

interface Track {
  title: string;
  description: string;
  icon: IconSvgElement;
  /** Looping frame sheet for VenueAscii (8 frames per row). */
  art: string;
  frames: number;
  fps: number;
  artLabel: string;
}

/** Domains named on the Luma event page. */
const TRACKS: readonly Track[] = [
  {
    title: "Business workflows",
    description: "Agents that use tools, organize information and run entire processes on their own until the job is done.",
    icon: Briefcase01Icon,
    art: "/hackathon/ascii/track-business.webp",
    frames: 24,
    fps: 12,
    artLabel: "ASCII animation of two meshing gears turning",
  },
  {
    title: "Life sciences & biology",
    description: "Point an agent at the lab: literature, sequences, experiments. See how far it goes.",
    icon: Dna01Icon,
    art: "/hackathon/ascii/track-life.webp",
    frames: 24,
    fps: 10,
    artLabel: "ASCII animation of a spinning DNA double helix",
  },
  {
    title: "Chemistry & engineering",
    description: "Molecules, materials, simulations and systems. Something of value has to come out the other end.",
    icon: Atom01Icon,
    art: "/hackathon/ascii/track-chem.webp",
    frames: 24,
    fps: 12,
    artLabel: "ASCII animation of a lab flask with rising bubbles",
  },
  {
    title: "Web3 & beyond",
    description: "Web3, and whatever else you can point an agent at.",
    icon: Blockchain01Icon,
    art: "/hackathon/ascii/track-web3.webp",
    frames: 48,
    fps: 12,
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
      <Reveal y={16} delay={0.15} duration={1} ease="tween">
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
                    <p className="max-w-[40ch] pl-8 text-sm leading-[1.5] text-v-muted">{t.description}</p>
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
