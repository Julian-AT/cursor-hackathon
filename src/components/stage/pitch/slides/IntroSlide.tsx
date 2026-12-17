import { GrokBuildMark } from "@/components/sites/verity/Logo";
import { Reveal } from "@/components/sites/verity/Reveal";
import { VenueAscii } from "@/components/sites/verity/VenueAscii";
import { CountUp } from "../effects/CountUp";
import { GridPattern } from "../effects/GridPattern";
import { Spotlight } from "../effects/Spotlight";
import { SlideShell } from "../SlideShell";

function pitchLength(seconds: number): string {
  if (seconds % 60 === 0) return `${seconds / 60} ${seconds === 60 ? "minute" : "minutes"}`;
  return `${Math.floor(seconds / 60)} min ${seconds % 60} s`;
}

export function IntroSlide({ count, durationSeconds, host }: { count: number; durationSeconds: number; host: string }) {
  return (
    <SlideShell
      title="The final"
      host={host}
      background={
        <>
          <GridPattern className="opacity-70" />
          <Spotlight />
        </>
      }
      className="items-center justify-center text-center"
    >
      <Reveal onMount stagger={0.14} y={28} blur={8} duration={1.4} className="flex flex-col items-center">
        <p className="stage-eyebrow flex items-center gap-[0.6em]">
          <GrokBuildMark className="h-[1.3em] w-auto text-v-fg" />
          December 18 · WU Library
        </p>
        <h1 className="pd-shine stage-title mt-[1.5vh] pb-[0.08em]">The final</h1>
        <p className="stage-lead mt-[1.5vh] text-v-fg">
          <CountUp value={count} delay={0.6} /> {count === 1 ? "finalist" : "finalists"}
          <span className="text-v-muted">, {pitchLength(durationSeconds)} each</span>
        </p>
      </Reveal>
      <div className="relative mt-[4vh] h-[24vh] w-[min(72vw,120vh)]">
        <VenueAscii
          src="/hackathon/ascii/grok-build-spacex.png"
          label="Grok Build × SpaceX in ASCII characters"
          color="#ededed"
          fit="contain"
          anchorY={0.5}
          minRows={14}
          revealSpeed={0.8}
        />
      </div>
    </SlideShell>
  );
}
