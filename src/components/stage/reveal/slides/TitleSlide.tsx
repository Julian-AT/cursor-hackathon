import Link from "next/link";
import { GrokBuildMark } from "@/components/sites/verity/Logo";
import { VenueAscii } from "@/components/sites/verity/VenueAscii";
import { RetroGrid } from "@/components/stage/effects/RetroGrid";
import { SlideShell } from "../SlideShell";

interface TitleSlideProps {
  host: string;
  /** Operator note under the title (why publishing can't happen yet), with a link to fix it. */
  note: { text: string; href?: string } | null;
}

/** Opening slide: the event, "The winners" and the Grok Build × SpaceX mark in ASCII over a scrolling floor grid. */
export function TitleSlide({ host, note }: TitleSlideProps) {
  return (
    <SlideShell host={host} kicker="Award ceremony" background={<RetroGrid />}>
      <div className="flex w-full flex-col items-center gap-[clamp(1rem,3.5vh,2.75rem)]">
        <p data-enter="" className="flex items-center gap-[0.5em] text-[clamp(1.25rem,min(2.4vw,4.2vh),3rem)] leading-none tracking-[-0.01em] text-v-fg">
          <GrokBuildMark className="h-[1.1em] w-auto" />
          Grok Build Hackathon Vienna
        </p>
        <h1 data-enter="" className="text-[clamp(3.5rem,min(12vw,21vh),17rem)] leading-[0.9] font-medium tracking-[-0.045em] text-v-fg">
          The winners
        </h1>
        {/* The swoosh's faint tail fills the right third of the art; shifting by 17.5% centres the cube, × and X. */}
        <div data-enter="" className="relative w-[min(70vw,92vh)] translate-x-[17.5%]">
          <VenueAscii
            src="/hackathon/ascii/grok-build-spacex.png"
            label="Grok Build × SpaceX in ASCII characters"
            color="#ededed"
            fit="contain"
            anchorY={0.5}
            minRows={14}
            aspectRatio={1437 / 400}
          />
        </div>
        {note ? (
          <p className="max-w-[60ch] text-[clamp(0.875rem,0.6rem+0.6vw,1.25rem)] text-balance text-destructive">
            {note.text}
            {note.href ? (
              <>
                {" "}
                <Link href={note.href} className="text-v-fg/80 underline underline-offset-4 hover:text-v-fg">
                  Open Judging
                </Link>
              </>
            ) : null}
          </p>
        ) : null}
      </div>
    </SlideShell>
  );
}
