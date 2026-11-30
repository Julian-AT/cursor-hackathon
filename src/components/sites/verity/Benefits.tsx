import { DispersionBands } from "./DispersionBands";
import { LUMA_URL } from "./links";
import { Reveal } from "./Reveal";
import { RollButton } from "./RollButton";
import { Eyebrow } from "./SectionHeading";
import { ACCENT } from "./theme";

interface Benefit {
  title: string;
  body: string;
  icon: { d: string; x: number; y: number };
}

const BENEFITS: readonly Benefit[] = [
  {
    title: "Free tickets",
    body: "Hacker, Judge, Mentor or Volunteer. Every ticket is free and needs approval.",
    icon: { d: "M 0 3 L 0 15 M 18 3 L 18 15 M 15 18 L 3 18 M 15 0 L 3 0", x: 3, y: 3 },
  },
  {
    title: "Teams lock at 12:00",
    body: "Form your team before the build starts. After that, teams are locked.",
    icon: {
      d: "M 10 5 L 10 10 L 13 13 M 15 16 L 17 18 L 21 14 M 20 10 C 20 4.477 15.523 0 10 0 C 4.477 0 0 4.477 0 10 C 0 15.523 4.477 20 10 20 C 11.045 20 12.053 19.84 13 19.542",
      x: 2,
      y: 2,
    },
  },
  {
    title: "Credits on-site",
    body: "For all Grok models, Cursor, Grok Bot and Mazed. Spend them all. That's the point.",
    icon: {
      d: "M 6 16 C 2.686 16 0 13.314 0 10 L 0 5 L 12 5 L 12 10 C 12 13.314 9.314 16 6 16 Z M 6 16 L 6 20 M 9 0 L 9 5 M 3 0 L 3 5",
      x: 6,
      y: 2,
    },
  },
  {
    title: "Solo or teams of up to 4",
    body: "Come with your crew or form one on-site.",
    icon: {
      d: "M 0 18 L 0 14 C 0 12.895 0.895 12 2 12 L 12 12 C 13.105 12 14 12.895 14 14 L 14 18 M 14 0 C 14.86 0.22 15.623 0.721 16.168 1.422 C 16.712 2.124 17.008 2.987 17.008 3.875 C 17.008 4.763 16.712 5.626 16.168 6.328 C 15.623 7.029 14.86 7.53 14 7.75 M 17 12 L 18 12 C 19.105 12 20 12.895 20 14 L 20 18 M 11 4 C 11 6.209 9.209 8 7 8 C 4.791 8 3 6.209 3 4 C 3 1.791 4.791 0 7 0 C 9.209 0 11 1.791 11 4 Z",
      x: 2,
      y: 3,
    },
  },
  {
    title: "300 seats. That's it.",
    body: "When they're gone, it's the waitlist.",
    icon: { d: "M 0 0 L 0 18 L 18 18 M 4 13 L 9.25 7.75 L 12.75 11.25 L 18 6", x: 3, y: 3 },
  },
  {
    title: "Prizes",
    body: "The winning team gets a flying car. (Just kidding. Prizes to be revealed soon.)",
    icon: {
      d: "M 5 10 L 7.5 12.5 L 13 7 M 0 2.222 L 0 11 C 0 15.971 4.029 20 9 20 C 13.971 20 18 15.971 18 11 L 18 2.222 L 16.056 2.072 C 14.363 1.942 12.701 1.542 11.133 0.889 L 9 0 L 6.867 0.889 C 5.299 1.542 3.637 1.942 1.944 2.072 Z",
      x: 3,
      y: 2,
    },
  },
];

function BenefitCard({ title, body, icon }: Benefit) {
  return (
    <div className="v-border flex flex-col justify-center gap-12 overflow-hidden rounded-2xl bg-v-card p-6">
      <div className="v-border flex size-10 items-center justify-center rounded-lg bg-v-card-2 p-2.5">
        <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
          <path
            d={icon.d}
            transform={`translate(${icon.x} ${icon.y})`}
            fill="none"
            stroke={ACCENT}
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      <div className="flex flex-col gap-1.5">
        <h4 className="text-xl leading-[1.3] tracking-[-0.02em] text-white">{title}</h4>
        <p className="max-w-[95%] text-base leading-[1.45] text-v-muted">{body}</p>
      </div>
    </div>
  );
}

function TeamCard() {
  return (
    <div className="v-border relative flex h-[400px] w-full flex-col overflow-hidden rounded-2xl bg-v-bg px-5 py-8 [--v-border-color:rgba(255,255,255,0.1)] tab:px-6 tab:overflow-visible desk:h-auto desk:w-[365px] desk:flex-none desk:self-stretch">
      <div className="absolute inset-0 z-[1] overflow-hidden bg-v-card [mask-image:linear-gradient(0deg,transparent_0%,#000_50%,transparent_100%)] tab:inset-px tab:rounded-[15px] desk:rounded-2xl">
        <Reveal
          onMount
          y={0}
          scale={1.1}
          delay={0.2}
          duration={2.4}
          className="absolute inset-px [mask-image:radial-gradient(143%_78%_at_50%_89.3%,transparent_60.6384%,#000_100%)] tab:[mask-image:radial-gradient(98%_59%_at_50%_89.3%,transparent_60.6384%,#000_100%)] desk:[mask-image:radial-gradient(136%_32%_at_50%_89.3%,transparent_60.6384%,#000_100%)]"
        >
          <DispersionBands colors={["#0d0d0f", ACCENT, "#0d0d0f"]} seed={501} speed={0.25} lensScale={10} />
        </Reveal>
      </div>
      <div className="relative z-[4] flex flex-1 flex-col justify-end gap-8 overflow-hidden">
        <h3 className="text-[32px] leading-[1.15] text-balance tracking-[-0.04em] text-white desk:text-4xl desk:leading-[1.15]">
          300 builders. One day.
        </h3>
        <RollButton href={LUMA_URL} className="w-full">
          Register on Luma
        </RollButton>
      </div>
    </div>
  );
}

export function Benefits() {
  return (
    <section
      id="benefits"
      data-framer-name="Benefits"
      className="flex scroll-mt-10 flex-col items-center px-6 py-24 desk:px-10"
    >
      <div className="flex w-full max-w-[1120px] flex-col items-center gap-12 tab:gap-16">
        <div className="flex w-full flex-col items-start gap-3">
          <Eyebrow>Tickets &amp; teams</Eyebrow>
          <h2 className="max-w-[650px] text-[38px] leading-[1.05] tracking-[-0.04em] text-white tab:text-[40px] desk:text-5xl desk:leading-[1.05]">
            Everything you need <br />
            <span className="text-v-muted">to know before the build.</span>
          </h2>
        </div>
        <div className="flex w-full flex-col items-center gap-4 desk:flex-row">
          <div className="grid w-full grid-cols-1 gap-4 overflow-hidden tab:grid-cols-2 desk:w-auto desk:min-w-0 desk:flex-1">
            {BENEFITS.map((benefit) => (
              <BenefitCard key={benefit.title} {...benefit} />
            ))}
          </div>
          <TeamCard />
        </div>
      </div>
    </section>
  );
}
