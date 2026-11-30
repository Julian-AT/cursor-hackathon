import { Reveal } from "./Reveal";
import { VenueAscii } from "./VenueAscii";
import { ACCENT } from "./theme";

const PHOTO_ASPECT = 1600 / 656;

/**
 * ASCII campus art entering from the sides: the photo is scaled to the hero height and shifted right so the
 * library's cantilever runs off the right edge, the campus blocks sit on the left, and an elliptical mask keeps
 * the centre clear for the hero text. Pinned to the bottom edge of the first screen.
 */
export function HeroBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 [mask-image:linear-gradient(to_bottom,transparent_0%,transparent_45%,#000_75%)] tab:[mask-image:radial-gradient(34%_42%_at_50%_42%,transparent_45%,#000_100%)]"
    >
      <div
        className="pointer-events-auto absolute right-0 bottom-0 h-[42%] translate-x-[20%] tab:h-[92%]"
        style={{ aspectRatio: PHOTO_ASPECT }}
      >
        <Reveal onMount y={0} x={48} delay={0.2} duration={2.4} className="absolute inset-0">
          <VenueAscii
            src="/hackathon/wu-library-banner.webp"
            label="ASCII rendering of the WU Library & Learning Center and the surrounding campus"
            color="#ffffff"
            accent={ACCENT}
          />
        </Reveal>
      </div>
    </div>
  );
}
