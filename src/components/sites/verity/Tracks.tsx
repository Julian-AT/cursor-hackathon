"use client";

import { Atom01Icon, Blockchain01Icon, Briefcase01Icon, Dna01Icon } from "@hugeicons/core-free-icons";
import type { IconSvgElement } from "@hugeicons/react";
import { useState } from "react";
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
  art: string;
  artLabel: string;
}

/** Domains named on the Luma event page. */
const TRACKS: readonly Track[] = [
  {
    title: "Business workflows",
    description: "Agents that use tools, organize information and run entire processes on their own until the job is done.",
    icon: Briefcase01Icon,
    art: "/hackathon/ascii/track-business.png",
    artLabel: "ASCII drawing of interlocking gears",
  },
  {
    title: "Life sciences & biology",
    description: "Point an agent at the lab: literature, sequences, experiments. See how far it goes.",
    icon: Dna01Icon,
    art: "/hackathon/ascii/track-life.png",
    artLabel: "ASCII drawing of a DNA double helix",
  },
  {
    title: "Chemistry & engineering",
    description: "Molecules, materials, simulations and systems. Something of value has to come out the other end.",
    icon: Atom01Icon,
    art: "/hackathon/ascii/track-chem.png",
    artLabel: "ASCII drawing of a lab flask with rising bubbles",
  },
  {
    title: "Web3 & beyond",
    description: "Web3, and whatever else you can point an agent at.",
    icon: Blockchain01Icon,
    art: "/hackathon/ascii/track-web3.png",
    artLabel: "ASCII drawing of a ringed planet and its moon",
  },
];

export function Tracks() {
  const [active, setActive] = useState(0);
  const track = TRACKS[active];

  return (
    <Section id="tracks">
      <SectionHeading eyebrow="Tracks" title="No pitch decks. No slideware." subtitle="Just agents that work, in any field." />
      <Reveal y={16} delay={0.15} duration={1} ease="tween">
        <Card className="grid overflow-hidden tab:grid-cols-[minmax(0,0.42fr)_minmax(0,0.58fr)]">
          <div role="tablist" aria-label="Tracks" className="flex gap-2 overflow-x-auto p-3 tab:flex-col tab:gap-0 tab:p-2">
            {TRACKS.map((t, i) => {
              const selected = i === active;
              return (
                <button
                  key={t.title}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls="track-panel"
                  onClick={() => setActive(i)}
                  className={cn(
                    "flex shrink-0 cursor-pointer items-start gap-3 rounded-[8px] px-4 py-3 text-left transition-colors duration-150 tab:px-5 tab:py-5",
                    selected ? "bg-v-card-3" : "hover:bg-v-card-2",
                  )}
                >
                  <span className={cn("mt-0.5 transition-colors", selected ? "text-v-fg" : "text-v-muted")}>
                    <Icon icon={t.icon} />
                  </span>
                  <span className="flex flex-col gap-1.5">
                    <span className="text-base leading-6 whitespace-nowrap text-v-fg tab:whitespace-normal">{t.title}</span>
                    <span
                      className={cn(
                        "hidden max-w-[36ch] text-sm leading-[1.5] text-v-muted tab:block",
                        !selected && "tab:hidden",
                      )}
                    >
                      {t.description}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
          <div id="track-panel" role="tabpanel" className="relative border-t border-v-line tab:border-t-0 tab:border-l">
            <p className="px-5 pt-4 text-sm leading-[1.5] text-v-muted tab:hidden">{track.description}</p>
            <div className="relative h-[300px] tab:h-full tab:min-h-[520px]">
              <VenueAscii key={track.art} src={track.art} label={track.artLabel} color="#ededed" fit="contain" anchorY={0.5} revealSpeed={2.5} />
            </div>
          </div>
        </Card>
      </Reveal>
    </Section>
  );
}
