import { Linkedin01Icon } from "@hugeicons/core-free-icons";
import Image from "next/image";
import { Icon } from "./Icon";
import { Reveal } from "./Reveal";
import { Section } from "./Section";
import { SectionHeading } from "./SectionHeading";

interface Judge {
  name: string;
  affiliation: string;
  linkedin?: string;
  /** File under /hackathon/judges, taken from the judge's LinkedIn profile photo. */
  photo?: string;
}

const JUDGES: readonly Judge[] = [
  { name: "Alex Naumov", affiliation: "Founder in Stealth, ex unreallabs.ai" },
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
  { name: "Dmitry Kuznetsov", affiliation: "Philips / WU" },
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

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("");
}

function JudgeCard({ judge }: { judge: Judge }) {
  const body = (
    <>
      <span className="relative size-12 shrink-0 overflow-hidden rounded-full bg-v-card-3">
        {judge.photo ? (
          <Image
            src={`/hackathon/judges/${judge.photo}.webp`}
            alt=""
            width={48}
            height={48}
            className="size-full object-cover grayscale transition-[filter] duration-300 group-hover/judge:grayscale-0"
          />
        ) : (
          <span aria-hidden="true" className="flex size-full items-center justify-center font-mono text-sm text-v-muted">
            {initials(judge.name)}
          </span>
        )}
      </span>
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="text-base leading-[1.35] text-v-fg">{judge.name}</span>
        <span className="text-sm leading-[1.45] text-v-muted">{judge.affiliation}</span>
      </span>
      {judge.linkedin ? (
        <span className="ml-auto self-start text-v-faint transition-colors duration-150 group-hover/judge:text-v-fg">
          <Icon icon={Linkedin01Icon} size={18} />
        </span>
      ) : null}
    </>
  );

  const className =
    "group/judge v-border v-shine relative flex w-full items-center gap-4 overflow-hidden rounded-[10px] bg-v-card p-5 transition-colors duration-150 hover:bg-v-card-2";

  if (!judge.linkedin) return <div className={className}>{body}</div>;
  return (
    <a href={judge.linkedin} target="_blank" rel="noopener noreferrer" className={className}>
      {body}
    </a>
  );
}

export function Judges() {
  return (
    <Section id="judges">
      <SectionHeading eyebrow="Judges" title="Sixteen judges pick the winners." subtitle="Founders, engineers and researchers." />
      <div className="grid grid-cols-1 gap-3 tab:grid-cols-2 desk:grid-cols-4">
        {JUDGES.map((judge, i) => (
          <Reveal key={judge.name} y={32} scale={0.97} blur={6} duration={1.4} delay={0.05 + (i % 4) * 0.08} ease="tween" className="flex">
            <JudgeCard judge={judge} />
          </Reveal>
        ))}
      </div>
    </Section>
  );
}
