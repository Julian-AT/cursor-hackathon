import { ArrowDown01Icon } from "@hugeicons/core-free-icons";
import type { CSSProperties } from "react";
import { CursorButton } from "@/components/sites/verity/CursorButton";
import { HeroBackground } from "@/components/sites/verity/HeroBackground";
import { HeroBirds } from "@/components/sites/verity/HeroBirds";
import { Icon } from "@/components/sites/verity/Icon";
import { Parallax } from "@/components/sites/verity/Parallax";
import { Reveal } from "@/components/sites/verity/Reveal";
import { Eyebrow } from "@/components/sites/verity/SectionHeading";
import type { PublishedResults } from "@/lib/judging/results";
import { CountUp } from "./CountUp";

/** The homepage hero's banner height: the photo's natural height at full width. */
const BANNER_HEIGHT = "min(calc(100vw * 899 / 2000), 100%)";
const TITLE = "text-[36px] leading-[1.1] tracking-[-0.02em] text-balance text-v-fg tab:text-[48px]";

function Stats({ results }: { results: PublishedResults }) {
  const teams = [...results.overall.map((entry) => entry.team), ...results.tracks.flatMap((entry) => entry.winners)];
  const stats = [
    { value: new Set(teams.map((team) => team.submissionId)).size, label: "winning teams" },
    { value: new Set(teams.flatMap((team) => team.members)).size, label: "team members" },
    { value: results.tracks.length, label: "tracks" },
  ].filter((stat) => stat.value > 0);
  if (!stats.length) return null;
  return (
    <dl className="mt-8 flex items-stretch justify-center divide-x divide-v-line">
      {stats.map((stat) => (
        <div key={stat.label} className="flex flex-col-reverse items-center gap-1 px-4 tab:px-7">
          <dt className="text-sm leading-5 text-v-muted">{stat.label}</dt>
          <dd className="text-[22px] leading-[1.25] tracking-[-0.01em] text-v-fg tab:text-[26px]">
            <CountUp value={stat.value} />
          </dd>
        </div>
      ))}
    </dl>
  );
}

function Waiting() {
  return (
    <span className="mt-6 inline-flex items-center gap-2.5 rounded-full border border-v-line bg-v-card/80 px-3.5 py-1.5 text-sm leading-5 text-v-fg/80">
      <span aria-hidden="true" className="relative flex size-2">
        <span className="absolute inset-0 animate-ping rounded-full bg-v-fg/60 motion-reduce:animate-none" />
        <span className="relative size-2 rounded-full bg-v-fg" />
      </span>
      Not announced yet · updates live
    </span>
  );
}

/** First screen of /results: the venue in ASCII under the headline, as on the homepage; the winners' numbers once published. */
export function ResultsHero({ results }: { results: PublishedResults | null }) {
  const jumpTo = results?.overall.length ? "#overall" : results?.tracks.length ? "#tracks" : null;
  return (
    <section
      className="relative h-svh min-h-[640px] overflow-hidden [--banner-h:34%] tab:[--banner-h:var(--banner-h-wide)]"
      style={{ "--banner-h-wide": BANNER_HEIGHT } as CSSProperties}
    >
      <Parallax speed={0.35} fadeAt={1.6} dissolveAt={0.7} className="absolute inset-0">
        <HeroBackground />
      </Parallax>
      <Parallax speed={0.18} className="pointer-events-none absolute inset-0 z-[1] hidden tab:block">
        <HeroBirds />
      </Parallax>
      <Parallax
        speed={-0.12}
        fadeAt={0.65}
        className="pointer-events-none absolute inset-0 z-[1] flex items-center justify-center px-5 pt-[52px] pb-[24svh] tab:pb-[26svh]"
      >
        <Reveal onMount y={16} blur={6} delay={0.3} duration={1.4} className="flex w-full max-w-[720px] flex-col items-center text-center">
          <Eyebrow className="text-balance">Grok Build Hackathon Vienna · December 18, 2026</Eyebrow>
          <h1 className={`mt-5 ${TITLE}`}>{results ? "The winners" : "Results are coming."}</h1>
          <p className="mt-4 max-w-[46ch] text-base leading-6 text-balance text-v-muted">
            {results
              ? "Chosen by the jury in two rounds: a round per track, then a final where the finalists pitched live to every judge."
              : "The jury announces the winners at the closing ceremony on Friday, December 18. Check back then."}
          </p>
          {results ? <Stats results={results} /> : <Waiting />}
          <div className="pointer-events-auto mt-8 flex flex-wrap justify-center gap-2">
            {jumpTo ? (
              <CursorButton href={jumpTo}>
                See the winners
                <Icon icon={ArrowDown01Icon} size={16} />
              </CursorButton>
            ) : null}
            <CursorButton href="/" variant={results ? "secondary" : "primary"}>
              Back to the event
            </CursorButton>
          </div>
        </Reveal>
      </Parallax>
    </section>
  );
}
