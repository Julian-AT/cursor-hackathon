import { Reveal } from "@/components/sites/verity/Reveal";
import { PRIZE_POOL, TRACKS } from "@/components/sites/verity/Tracks";
import { VenueAscii } from "@/components/sites/verity/VenueAscii";
import { cn } from "@/lib/utils";
import { GridPattern } from "../../pitch/effects/GridPattern";
import { SlideShell } from "../../pitch/SlideShell";

export function ChallengesSlide({ host }: { host: string }) {
  return (
    <SlideShell title="Challenges & prizes" host={host} background={<GridPattern className="opacity-30" />} className="justify-center">
      <Reveal onMount y={20} blur={6} duration={1.2}>
        <p className="stage-eyebrow">Prizes · {PRIZE_POOL}</p>
        <h1 className="stage-title mt-[1.5vh] max-w-[30ch] text-balance text-v-fg">
          Every team competes for 1st place. <span className="text-v-muted">Pick a challenge on top.</span>
        </h1>
      </Reveal>
      <Reveal onMount stagger={0.12} y={32} blur={6} delay={0.35} duration={1.2} className="mt-[4vh] grid grid-cols-4 gap-[1.5vw]">
        {TRACKS.map((track, index) => {
          return (
            <article
              key={track.title}
              className={cn("flex min-w-0 flex-col overflow-hidden rounded-[1vw] border bg-v-card/70", index === 0 ? "border-v-fg/40" : "border-v-line")}
            >
              <div className="relative h-[18vh] border-b border-v-line">
                <VenueAscii src={track.art} label={track.artLabel} color="#ededed" fit="contain" anchorY={0.5} revealSpeed={1.5} frames={track.frames} fps={track.fps} />
              </div>
              <div className="flex flex-1 flex-col gap-[1.2vh] p-[1.4vw]">
                <p className="stage-lead num text-v-fg">{track.prize}</p>
                <h2 className="stage-body text-balance text-v-fg">{track.name}</h2>
                <p className="stage-meta text-pretty text-v-muted">{track.description}</p>
              </div>
            </article>
          );
        })}
      </Reveal>
    </SlideShell>
  );
}
