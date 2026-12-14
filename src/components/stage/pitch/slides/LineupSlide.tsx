import { Reveal } from "@/components/sites/verity/Reveal";
import { cn } from "@/lib/utils";
import { GridPattern } from "../effects/GridPattern";
import { SlideShell } from "../SlideShell";
import type { PitchFinalist } from "../types";

/** More than this many finalists split into two columns. */
const ONE_COLUMN_MAX = 6;
/** More rows than this get tighter row padding, so the list still fits a 16:9 screen. */
const ROOMY_ROWS_MAX = 6;

export function LineupSlide({ finalists, host }: { finalists: PitchFinalist[]; host: string }) {
  const twoColumns = finalists.length > ONE_COLUMN_MAX;
  const rows = twoColumns ? Math.ceil(finalists.length / 2) : finalists.length;

  return (
    <SlideShell title="Line-up" host={host} background={<GridPattern className="opacity-50" />} className="justify-center">
      <Reveal onMount y={20} blur={6} duration={1.2}>
        <h1 className="stage-lead text-v-fg">
          Tonight&apos;s finalists <span className="text-v-muted">in pitch order.</span>
        </h1>
      </Reveal>
      <Reveal
        as="ol"
        onMount
        stagger={0.09}
        x={-48}
        y={0}
        blur={6}
        delay={0.25}
        duration={1.1}
        className={cn("mt-[4vh] grid gap-x-[4vw]", twoColumns && "grid-flow-col grid-cols-2")}
        style={{ gridTemplateRows: twoColumns ? `repeat(${rows}, auto)` : undefined }}
      >
        {finalists.map((finalist, index) => (
          <li
            key={finalist.id}
            className={cn("stage-title grid grid-cols-[0.8em_minmax(0,1fr)_auto] items-baseline gap-x-[0.4em] border-t border-v-line", rows > ROOMY_ROWS_MAX ? "py-[0.5vh]" : "py-[1.5vh]")}
          >
            <span className="num stage-body text-v-muted">{String(index + 1).padStart(2, "0")}</span>
            <span className="truncate text-v-fg">{finalist.name}</span>
            {twoColumns ? null : <span className="stage-body hidden text-v-muted tab:block">{finalist.track ?? ""}</span>}
          </li>
        ))}
      </Reveal>
    </SlideShell>
  );
}
