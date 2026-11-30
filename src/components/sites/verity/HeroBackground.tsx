import { Reveal } from "./Reveal";
import { VenueAscii } from "./VenueAscii";
import { ACCENT } from "./theme";

const BANNER_ASPECT = 1400 / 570;

/** Full-width ASCII campus banner; the sky is transparent so the title sits in the empty space above the skyline. */
export function HeroBackground() {
  return (
    <div className="relative mt-6 w-full tab:mt-0" style={{ aspectRatio: BANNER_ASPECT }}>
      <Reveal onMount y={0} scale={1.05} delay={0.2} duration={2.4} className="absolute inset-0">
        <div className="absolute inset-0 [mask-image:radial-gradient(140%_100%_at_50%_0%,#000_88%,transparent_100%)]">
          <VenueAscii
            src="/hackathon/wu-campus-banner.webp"
            label="ASCII rendering of the WU Vienna campus with the Library & Learning Center"
            color="#ffffff"
            accent={ACCENT}
          />
        </div>
      </Reveal>
    </div>
  );
}
