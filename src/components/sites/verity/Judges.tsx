import { Linkedin01Icon } from "@hugeicons/core-free-icons";
import Image from "next/image";
import { Icon } from "./Icon";
import { Reveal } from "./Reveal";
import { Section } from "./Section";
import { SectionHeading } from "./SectionHeading";
import { SpotlightGrid } from "./SpotlightGrid";

interface Judge {
  name: string;
  affiliation: string;
  linkedin: string;
  /** File under /hackathon/judges, taken from the judge's LinkedIn profile photo. */
  photo: string;
}

export const JUDGES: readonly Judge[] = [
  {
    name: "Alex Naumov",
    affiliation: "Founder in Stealth, ex unreallabs.ai",
    linkedin: "https://www.linkedin.com/in/aleksei-naumov-",
    photo: "alex-naumov",
  },
  {
    name: "Andrii Horiachko",
    affiliation: "Softermii / Coordwell",
    linkedin: "https://www.linkedin.com/in/horiachko",
    photo: "andrii-horiachko",
  },
  {
    name: "Christian Niedermüller",
    affiliation: "LianLian - LDC EU",
    linkedin: "https://www.linkedin.com/in/christian-niedermueller-47080211",
    photo: "christian-niedermueller",
  },
  { name: "Dmitry Kuznetsov", affiliation: "Philips / WU", linkedin: "https://www.linkedin.com/in/dm-k", photo: "dmitry-kuznetsov" },
  {
    name: "Dominik Fluch",
    affiliation: "TU Wien, Effractor",
    linkedin: "https://www.linkedin.com/in/dominikfluch",
    photo: "dominik-fluch",
  },
  { name: "Ersoy Soyer", affiliation: "Nexrone Global", linkedin: "https://www.linkedin.com/in/ersoysoyer", photo: "ersoy-soyer" },
  {
    name: "Felix Slama",
    affiliation: "Stealth Cybersecurity Startup (YC W27)",
    linkedin: "https://www.linkedin.com/in/felixslama",
    photo: "felix-slama",
  },
  { name: "Hamza Ali", affiliation: "Olostep", linkedin: "https://www.linkedin.com/in/hamza-ali-b8057a20b", photo: "hamza-ali" },
  { name: "Julian Fella", affiliation: "Good Fella", linkedin: "https://www.linkedin.com/in/julianfella", photo: "julian-fella" },
  { name: "Lucas Marinus", affiliation: "Parahelp", linkedin: "https://www.linkedin.com/in/lucasmarinus", photo: "lucas-marinus" },
  { name: "Markus Nissl", affiliation: "datAInsights GmbH", linkedin: "https://www.linkedin.com/in/nisslmarkus", photo: "markus-nissl" },
  { name: "Nadir Harouak", affiliation: "Trenon", linkedin: "https://www.linkedin.com/in/harouak", photo: "nadir-harouak" },
  { name: "Turker Ince", affiliation: "Al Jazeera Media Network", linkedin: "https://www.linkedin.com/in/turkerince", photo: "turker-ince" },
  {
    name: "Valentin Schmid",
    affiliation: "ingenters.com & WU Wien",
    linkedin: "https://www.linkedin.com/in/valentin-schmid-a8742142b",
    photo: "valentin-schmid",
  },
  {
    name: "Vsevolod Voropaev",
    affiliation: "Arcus Labs",
    linkedin: "https://www.linkedin.com/in/vsevolodvv",
    photo: "vsevolod-voropaev",
  },
  {
    name: "Will Knottenbelt",
    affiliation: "Recurrent Research",
    linkedin: "https://www.linkedin.com/in/william-d-knottenbelt",
    photo: "will-knottenbelt",
  },
];

function JudgeCard({ judge }: { judge: Judge }) {
  return (
    <a
      href={judge.linkedin}
      target="_blank"
      rel="noopener noreferrer"
      className="group/judge v-border v-spotlight-card relative flex w-full items-center gap-3.5 overflow-hidden rounded-[10px] bg-v-card p-3.5 transition-colors duration-150 hover:bg-v-card-2"
    >
      <span aria-hidden="true" className="v-spotlight-fill" />
      <Image
        src={`/hackathon/judges/${judge.photo}.webp`}
        alt=""
        width={44}
        height={44}
        className="relative size-11 shrink-0 rounded-[8px] bg-v-card-3 object-cover grayscale transition-[filter] duration-300 group-hover/judge:grayscale-0"
      />
      <div className="relative flex min-w-0 flex-1 flex-col gap-0.5">
        <h3 className="truncate text-[15px] leading-[1.35] text-v-fg">{judge.name}</h3>
        <p className="line-clamp-2 text-[13px] leading-[1.4] text-v-muted">{judge.affiliation}</p>
      </div>
      <span className="relative shrink-0 self-start text-v-faint transition-colors duration-150 group-hover/judge:text-v-fg">
        <Icon icon={Linkedin01Icon} size={16} />
      </span>
    </a>
  );
}

export function Judges() {
  return (
    <Section id="judges">
      <SectionHeading eyebrow="Judges" title="Sixteen judges pick the winners." subtitle="Founders, engineers and researchers." />
      <SpotlightGrid className="grid grid-cols-1 gap-2 tab:grid-cols-2 desk:grid-cols-4">
        {JUDGES.map((judge, i) => (
          <Reveal key={judge.name} y={24} scale={0.97} blur={6} duration={1.4} delay={0.05 + (i % 4) * 0.06} ease="tween" className="flex">
            <JudgeCard judge={judge} />
          </Reveal>
        ))}
      </SpotlightGrid>
    </Section>
  );
}
