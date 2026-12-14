import { Reveal } from "@/components/sites/verity/Reveal";
import { cn } from "@/lib/utils";
import { GridPattern } from "../effects/GridPattern";
import { SplitReveal } from "../effects/SplitReveal";
import { PitchTimer } from "../PitchTimer";
import { SlideShell } from "../SlideShell";
import type { PitchClock } from "../timer";
import type { PitchFinalist } from "../types";

/** Names longer than this drop from display to title size, so they stay within three lines beside the timer. */
const DISPLAY_NAME_MAX = 30;

export interface PitchSlideProps {
  finalist: PitchFinalist;
  position: number;
  total: number;
  /** Name of the next finalist, or null when the jury goes next. */
  next: string | null;
  clock: PitchClock;
  durationSeconds: number;
  host: string;
}

export function PitchSlide({ finalist, position, total, next, clock, durationSeconds, host }: PitchSlideProps) {
  return (
    <SlideShell
      title="Now pitching"
      host={host}
      background={<GridPattern className="opacity-40" />}
      footer={
        <Reveal onMount y={12} delay={0.7} className="stage-lead flex items-baseline gap-[0.6em] border-t border-v-line pt-[2vh]">
          <span className="shrink-0 text-v-muted">Up next</span>
          <span className="truncate text-v-fg">{next ?? "The jury deliberates"}</span>
        </Reveal>
      }
      className="justify-center"
    >
      <div className="grid min-h-0 items-center gap-[4vh] tab:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] tab:gap-[4vw]">
        <div className="flex min-w-0 flex-col">
          <Reveal onMount y={16} className="stage-eyebrow flex items-center gap-[0.8em]">
            <span className="relative flex size-[0.6em]">
              <span className="pd-pulse absolute inset-0 rounded-full bg-red-500" />
            </span>
            <span>Now pitching</span>
            <span className="text-v-muted">
              {String(position).padStart(2, "0")} / {String(total).padStart(2, "0")}
            </span>
          </Reveal>
          <SplitReveal
            as="h1"
            delay={0.1}
            className={cn("mt-[1.5vh] text-balance break-words text-v-fg", finalist.name.length > DISPLAY_NAME_MAX ? "stage-title" : "stage-display")}
          >
            {finalist.name}
          </SplitReveal>
          {finalist.pitch ? (
            <Reveal onMount y={20} delay={0.45} className="mt-[1.5vh]">
              <p className="stage-body line-clamp-3 max-w-[40ch] text-pretty text-v-muted">{finalist.pitch}</p>
            </Reveal>
          ) : null}
          <Reveal onMount y={16} delay={0.6} className="stage-body mt-[4vh] flex flex-wrap items-center gap-x-[1em] gap-y-[0.5em]">
            {finalist.track ? <span className="rounded-full border border-v-line-strong bg-v-card-2/80 px-[0.8em] py-[0.35em] text-v-fg">{finalist.track}</span> : null}
            {finalist.members.length > 0 ? (
              <span className="min-w-0 font-mono break-words text-v-muted">{finalist.members.map((login) => `@${login}`).join("  ")}</span>
            ) : null}
          </Reveal>
        </div>
        <Reveal onMount scale={0.92} y={0} blur={10} delay={0.3} duration={1.4} className="flex justify-center tab:justify-end">
          <PitchTimer
            clock={clock}
            durationSeconds={durationSeconds}
            className="w-[min(38vw,58vh)] [--pd-timer:min(9.5vw,15vh)] max-tab:w-[min(70vw,34vh)] max-tab:[--pd-timer:min(16vw,7vh)]"
          />
        </Reveal>
      </div>
    </SlideShell>
  );
}
