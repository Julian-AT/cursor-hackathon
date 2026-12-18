import { Reveal } from "@/components/sites/verity/Reveal";
import { TRACKS_TAGLINE, TRACKS_TITLE } from "@/components/sites/verity/Tracks";
import { Spotlight } from "../../pitch/effects/Spotlight";
import { SlideShell } from "../../pitch/SlideShell";

export function IdeaSlide({ host }: { host: string }) {
  return (
    <SlideShell title="The idea" host={host} background={<Spotlight />} className="justify-center">
      <Reveal onMount stagger={0.2} y={20} blur={6} duration={1.3}>
        <p className="kd-eyebrow">The idea</p>
        <h1 className="kd-display mt-[2vh] max-w-[18ch] text-balance text-v-fg">{TRACKS_TITLE}</h1>
        <p className="kd-display mt-[1vh] text-v-muted">{TRACKS_TAGLINE}</p>
      </Reveal>
    </SlideShell>
  );
}
