import { VenueAscii } from "@/components/sites/verity/VenueAscii";
import { ShinyText } from "@/components/stage/effects/ShinyText";
import type { Prize } from "@/lib/event-settings";
import { trackArt } from "../content";
import { SlideShell } from "../SlideShell";

interface TrackIntroSlideProps {
  track: string;
  number: number;
  of: number;
  prize: Prize | null;
  host: string;
}

/** Announces a track before its winner: track name, its prize and the track's ASCII animation. */
export function TrackIntroSlide({ track, number, of, prize, host }: TrackIntroSlideProps) {
  const art = trackArt(track);
  return (
    <SlideShell host={host} kicker="Track winners" className="items-stretch text-left">
      <div className="grid h-full w-full items-center gap-[4vh] tab:grid-cols-2 tab:gap-[4vw]">
        <div className="flex flex-col items-start gap-[clamp(0.75rem,3vh,2.5rem)]">
          <p data-enter="" className="text-[clamp(1rem,min(2vw,3.6vh),2.5rem)] leading-none text-v-fg/80 num">
            Track {number} of {of}
          </p>
          <h2 data-enter="" className="text-[clamp(2.75rem,min(7vw,12.5vh),10rem)] leading-[0.95] font-medium tracking-[-0.04em] text-balance text-v-fg">
            {track}
          </h2>
          {prize ? (
            <p data-enter="" className="flex flex-col gap-2 text-[clamp(1.25rem,min(2.6vw,4.6vh),3.25rem)] leading-tight">
              <ShinyText className="font-medium">{prize.name}</ShinyText>
              {prize.description ? <span className="max-w-[40ch] text-[0.62em] leading-snug text-v-fg/80">{prize.description}</span> : null}
            </p>
          ) : null}
        </div>
        {art ? (
          <div data-enter="" className="relative mx-auto aspect-square h-[min(32vh,80vw)] self-center justify-self-center tab:h-auto tab:w-full tab:max-w-[min(50vw,80vh)]">
            <VenueAscii src={art.src} label={art.label} color="#ededed" fit="contain" anchorY={0.5} revealSpeed={2.5} frames={art.frames} fps={art.fps} />
          </div>
        ) : null}
      </div>
    </SlideShell>
  );
}
