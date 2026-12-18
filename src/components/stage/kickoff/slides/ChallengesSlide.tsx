import { PARTNERS, PartnerLogo } from "@/components/sites/verity/Partners";
import { Reveal } from "@/components/sites/verity/Reveal";
import { TRACKS } from "@/components/sites/verity/Tracks";
import { VenueAscii } from "@/components/sites/verity/VenueAscii";
import { GridPattern } from "../../pitch/effects/GridPattern";
import { SlideShell } from "../../pitch/SlideShell";

export function ChallengesSlide({ host }: { host: string }) {
  return (
    <SlideShell title="Challenges" host={host} background={<GridPattern className="opacity-20" />} className="justify-center">
      <Reveal onMount y={16} blur={6} duration={1.2}>
        <p className="kd-eyebrow">Challenges · EUR 4,000 in prizes</p>
        <h1 className="kd-title mt-[1.6vh] text-v-fg">
          Everyone competes for 1st. <span className="text-v-muted">Pick a challenge on top.</span>
        </h1>
      </Reveal>
      <Reveal onMount stagger={0.1} y={24} blur={6} delay={0.3} duration={1.1} className="mt-[5vh] grid grid-cols-4 gap-[1.2vw]">
        {TRACKS.map((track) => {
          const sponsors = track.sponsors.map((name) => PARTNERS.find((partner) => partner.name === name)).filter((partner) => partner !== undefined);
          return (
            <article key={track.title} className="flex min-w-0 flex-col overflow-hidden rounded-[0.7vw] border border-v-line bg-v-card/70">
              <div className="relative h-[24vh] border-b border-v-line">
                <VenueAscii src={track.art} label={track.artLabel} color="#ededed" fit="contain" anchorY={0.5} revealSpeed={1.5} frames={track.frames} fps={track.fps} />
              </div>
              <div className="flex flex-1 flex-col gap-[1vh] p-[1.3vw]">
                <div className="flex flex-wrap items-baseline justify-between gap-x-[1vw] gap-y-[0.5vh]">
                  <h2 className="kd-lead text-v-fg">{track.name}</h2>
                  <p className="kd-eyebrow text-v-muted">{track.prize}</p>
                </div>
                <p className="kd-meta text-pretty text-v-muted">{track.description}</p>
                {sponsors.length ? (
                  <div inert className="mt-auto flex items-center gap-[1vw] pt-[1.5vh] text-v-fg/60">
                    {sponsors.map((partner) => (
                      <PartnerLogo key={partner.name} partner={partner} />
                    ))}
                  </div>
                ) : null}
              </div>
            </article>
          );
        })}
      </Reveal>
    </SlideShell>
  );
}
