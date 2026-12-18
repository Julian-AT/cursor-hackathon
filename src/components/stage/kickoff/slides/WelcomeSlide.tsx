import { GrokBuildMark } from "@/components/sites/verity/Logo";
import { Reveal } from "@/components/sites/verity/Reveal";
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
          <GridPattern className="opacity-25" />
          <Spotlight />
        </>
      }
      className="items-center justify-center text-center"
    >
      <Reveal onMount stagger={0.14} y={20} blur={6} duration={1.3} className="flex flex-col items-center">
        <GrokBuildMark className="h-[max(40px,6vh)] w-auto text-v-fg" />
        <p className="kd-eyebrow mt-[4vh]">Welcome</p>
        <h1 className="kd-display mt-[1.6vh] text-balance text-v-fg">{SITE_NAME}</h1>
        <p className="kd-lead mt-[2vh] text-v-fg">
          {deadlineDay(EVENT_START)}
          <span className="text-v-muted"> · {VENUE}</span>
        </p>
      </Reveal>
    </SlideShell>
  );
}
