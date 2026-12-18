import {
  Clock01Icon,
  Coins01Icon,
  Ticket01Icon,
  TrophyIcon,
  UserGroupIcon,
  UserMultipleIcon,
} from "@hugeicons/core-free-icons";
import type { IconSvgElement } from "@hugeicons/react";
import { CursorButton } from "./CursorButton";
import { Icon } from "./Icon";
import { LUMA_URL } from "./links";
import { Reveal } from "./Reveal";
import { Card, Section } from "./Section";
import { SectionHeading } from "./SectionHeading";
import { VenueAscii } from "./VenueAscii";

/** What the on-site credits cover. */
export const CREDIT_TOOLS = ["Grok models", "Grok Build", "Grok Bot", "Mazed"] as const;

/** Facts from the Luma event page. */
export const FACTS: readonly { title: string; body: string; icon: IconSvgElement }[] = [
  { title: "Free tickets", body: "Hacker, Judge, Mentor or Volunteer. Every ticket is free and needs approval.", icon: Ticket01Icon },
  { title: "Solo or teams of up to 4", body: "Come with your crew or form one on-site.", icon: UserGroupIcon },
  { title: "Teams lock at 12:00", body: "Form your team before the build starts. After that, teams are locked.", icon: Clock01Icon },
  { title: "Credits on-site", body: `For all ${CREDIT_TOOLS.slice(0, -1).join(", ")} and ${CREDIT_TOOLS.at(-1)}. Spend them all. That's the point.`, icon: Coins01Icon },
  { title: "300 seats", body: "When they're gone, it's the waitlist.", icon: UserMultipleIcon },
  { title: "EUR 4,000 in prizes", body: "Plus EUR 500 in Mazed credits: 1st place by SpaceXSI and the Mazed, Imploa and Crypto challenges.", icon: TrophyIcon },
];

export function Benefits() {
  return (
    <Section id="tickets">
      <SectionHeading eyebrow="Tickets & teams" title="Everything you need to know" subtitle="before the build starts." />
      <div className="grid gap-3 desk:grid-cols-[minmax(0,1fr)_380px]">
        <div className="grid grid-cols-1 gap-3 tab:grid-cols-2">
          {FACTS.map((fact, i) => (
            <Reveal key={fact.title} y={32} scale={0.97} blur={6} duration={1.4} delay={0.05 + (i % 2) * 0.1} ease="tween" className="flex">
              <Card className="flex w-full flex-col gap-8 p-6 transition-colors duration-150 hover:bg-v-card-2">
                <span className="flex size-10 items-center justify-center rounded-[8px] bg-v-card-3 text-v-fg">
                  <Icon icon={fact.icon} />
                </span>
                <div className="flex flex-col gap-1.5">
                  <h3 className="text-lg leading-[1.35] text-v-fg">{fact.title}</h3>
                  <p className="text-sm leading-[1.5] text-v-muted">{fact.body}</p>
                </div>
              </Card>
            </Reveal>
          ))}
        </div>
        <Reveal y={32} scale={0.97} blur={6} duration={1.4} delay={0.2} ease="tween" className="flex">
          <Card className="flex min-h-[420px] w-full flex-col justify-between overflow-hidden p-6">
            <div className="relative -mx-6 -mt-6 h-[260px] desk:h-[300px]">
              <VenueAscii src="/hackathon/ascii/three-hundred.png" label="300 in ASCII characters" color="#ededed" fit="contain" anchorY={0.5} />
            </div>
            <div className="flex flex-col gap-5">
              <p className="text-[22px] leading-[1.25] tracking-[-0.01em] text-v-fg">
                300 builders. One day. <span className="text-v-muted">Register before the seats are gone.</span>
              </p>
              <CursorButton href={LUMA_URL} className="self-start">
                Register on Luma
              </CursorButton>
            </div>
          </Card>
        </Reveal>
      </div>
    </Section>
  );
}
