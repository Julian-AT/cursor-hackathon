import { Reveal } from "@/components/sites/verity/Reveal";
import { TRACKS_TAGLINE, TRACKS_TITLE } from "@/components/sites/verity/Tracks";
import { Spotlight } from "../../pitch/effects/Spotlight";
import { SplitReveal } from "../../pitch/effects/SplitReveal";
import { SlideShell } from "../../pitch/SlideShell";

export function IdeaSlide({ host }: { host: string }) {
  return (
    <SlideShell title="The idea" host={host} background={<Spotlight />} className="justify-center">
      <Reveal onMount y={16} className="stage-eyebrow">
        The idea
      </Reveal>
      <SplitReveal as="h1" delay={0.1} className="stage-display mt-[2vh] max-w-[14ch] text-balance text-v-fg">
        {TRACKS_TITLE}
      </SplitReveal>
      <Reveal onMount y={24} blur={8} delay={1.1} duration={1.4}>
        <p className="pd-shine stage-display mt-[3vh] pb-[0.08em]">{TRACKS_TAGLINE}</p>
      </Reveal>
    </SlideShell>
  );
}
