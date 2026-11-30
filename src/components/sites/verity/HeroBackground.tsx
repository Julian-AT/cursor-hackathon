import { Reveal } from "./Reveal";
import { VenueAscii } from "./VenueAscii";
import { ACCENT } from "./theme";

const PHOTO_ASPECT = 1200 / 782;

/**
 * The venue art: in flow below the title on mobile, filling the hero behind it from tablet up.
 * The curved top edge mirrors the template's radial mask instead of a straight cut.
 */
export function HeroBackground() {
  return (
    <div
      className="relative mt-6 w-full tab:pointer-events-none tab:absolute tab:inset-0 tab:mt-0"
      style={{ aspectRatio: PHOTO_ASPECT }}
    >
      <Reveal onMount y={0} scale={1.1} delay={0.2} duration={2.4} className="absolute inset-0">
        <div className="absolute inset-0 [mask-image:radial-gradient(90%_55%_at_50%_0%,transparent_30%,#000_70%)] tab:[mask-image:radial-gradient(55%_38%_at_50%_0%,transparent_45%,#000_100%)]">
          <VenueAscii
            src="/hackathon/wu-library-learning-center.jpg"
            label="ASCII rendering of the WU Library & Learning Center in Vienna"
            color="#ffffff"
            accent={ACCENT}
            fit="contain"
            className="pointer-events-auto"
          />
        </div>
      </Reveal>
    </div>
  );
}
