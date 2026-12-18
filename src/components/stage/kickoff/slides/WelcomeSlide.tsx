import { GrokBuildMark } from "@/components/sites/verity/Logo";
import { Reveal } from "@/components/sites/verity/Reveal";
import { VenueAscii } from "@/components/sites/verity/VenueAscii";
import { deadlineDay } from "@/lib/event-settings";
import { EVENT_START, SITE_NAME, VENUE } from "@/lib/site";
import { GridPattern } from "../../pitch/effects/GridPattern";
import { Spotlight } from "../../pitch/effects/Spotlight";
import { SlideShell } from "../../pitch/SlideShell";

export function WelcomeSlide({ host }: { host: string }) {
  return (
    <SlideShell
      title="Welcome"
      host={host}
      background={
        <>
          <GridPattern className="opacity-60" />
          <Spotlight />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[min(40vw,42vh)]">
            <VenueAscii
              src="/hackathon/wu-library-banner.webp"
              label={`ASCII rendering of the ${VENUE} in Vienna`}
              color="#ffffff"
              anchorX={0.75}
              anchorY={0}
              keySky
              glyphPx={5}
            />
            <div className="absolute inset-0 bg-gradient-to-b from-v-bg via-v-bg/50 to-v-bg/10" />
          </div>
        </>
      }
      className="items-center justify-center pb-[18vh] text-center"
    >
      <Reveal onMount stagger={0.16} y={28} blur={8} duration={1.4} className="flex flex-col items-center">
        <div className="pd-breathe">
          <GrokBuildMark className="h-[clamp(56px,13vh,150px)] w-auto text-v-fg" />
        </div>
        <p className="stage-eyebrow mt-[4vh]">Welcome to the</p>
        <h1 className="pd-shine stage-display mt-[1.5vh] max-w-[16ch] pb-[0.08em] text-balance">{SITE_NAME}</h1>
        <p className="stage-lead mt-[2.5vh] text-v-fg">
          {deadlineDay(EVENT_START)}
          <span className="text-v-muted"> · {VENUE}</span>
        </p>
      </Reveal>
    </SlideShell>
  );
}
