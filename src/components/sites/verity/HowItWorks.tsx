import { CodeSquareIcon, Door01Icon, Award01Icon } from "@hugeicons/core-free-icons";
import type { IconSvgElement } from "@hugeicons/react";
import { cn } from "@/lib/utils";
import { Icon } from "./Icon";
import { Reveal } from "./Reveal";
import { Card, Section } from "./Section";
import { SectionHeading } from "./SectionHeading";

interface Phase {
  time: string;
  title: string;
  icon: IconSvgElement;
  /** Schedule entries from the Luma event page. */
  entries: readonly { time: string; label: string }[];
  offset: string;
}

export const PHASES: readonly Phase[] = [
  {
    time: "10:00",
    title: "Arrive & form teams",
    icon: Door01Icon,
    entries: [
      { time: "10:00", label: "Doors open" },
      { time: "12:00", label: "Teams lock" },
    ],
    offset: "tab:mb-12",
  },
  {
    time: "12:00 – 18:00",
    title: "Build",
    icon: CodeSquareIcon,
    entries: [
      { time: "12:00", label: "Build starts" },
      { time: "18:00", label: "Build ends" },
    ],
    offset: "tab:mt-12",
  },
  {
    time: "18:00 – 21:30",
    title: "Judging, demos, winners",
    icon: Award01Icon,
    entries: [
      { time: "18:00", label: "Judging and food" },
      { time: "20:00", label: "Winners and demos" },
      { time: "20:00", label: "Networking" },
      { time: "21:30", label: "Event ends" },
    ],
    offset: "tab:mb-12",
  },
];

export function HowItWorks() {
  return (
    <Section id="schedule">
      <SectionHeading eyebrow="Schedule · Friday, December 18" title="From doors open to demos." subtitle="One day, six hours of building." />
      <div className="grid grid-cols-1 gap-3 tab:grid-cols-3">
        {PHASES.map((phase, i) => (
          <Reveal key={phase.title} y={32} scale={0.97} blur={6} duration={1.4} delay={0.1 + i * 0.12} ease="tween" className={cn("flex", phase.offset)}>
            <Card className="flex min-h-[340px] w-full flex-col justify-between gap-10 p-6 tab:min-h-[400px]">
              <div className="flex items-start justify-between">
                <span className="flex size-11 items-center justify-center rounded-[8px] bg-v-card-3 text-v-fg">
                  <Icon icon={phase.icon} size={22} />
                </span>
                <span className="font-mono text-sm leading-5 text-v-accent">{phase.time}</span>
              </div>
              <div className="flex flex-col gap-5">
                <h3 className="text-[22px] leading-[1.25] tracking-[-0.01em] text-v-fg">{phase.title}</h3>
                <ol className="flex flex-col border-t border-v-line">
                  {phase.entries.map((entry) => (
                    <li key={`${entry.time}-${entry.label}`} className="flex items-baseline gap-4 border-b border-v-line py-2.5 text-sm leading-5">
                      <span className="w-11 shrink-0 font-mono text-v-faint">{entry.time}</span>
                      <span className="text-v-muted">{entry.label}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </Card>
          </Reveal>
        ))}
      </div>
    </Section>
  );
}
