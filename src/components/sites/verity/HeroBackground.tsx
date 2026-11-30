import { Reveal } from "./Reveal";
import { VenueAscii } from "./VenueAscii";
import { ACCENT } from "./theme";

/**
 * Full-width ASCII banner of the WU Library & Learning Center along the bottom edge of the first screen.
 * Its height comes from the hero's `--banner-h`; narrow screens crop towards the library on the right, short ones trim the plaza at the bottom so the skyline is never cut.
 */
export function HeroBackground() {
  return (
    <div className="absolute inset-x-0 bottom-0 h-[var(--banner-h)]">
      <Reveal onMount y={24} delay={0.2} duration={2.4} className="absolute inset-0">
        <VenueAscii
          src="/hackathon/wu-library-banner.webp"
          label="ASCII rendering of the WU Library & Learning Center in Vienna"
          color="#ffffff"
          accent={ACCENT}
          anchorX={0.75}
          anchorY={0}
        />
      </Reveal>
    </div>
  );
}
