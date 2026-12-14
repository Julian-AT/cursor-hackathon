import { trackShort } from "@/lib/tracks";
import { cn } from "@/lib/utils";
import type { Finalist } from "../model";
import { SlideShell } from "../SlideShell";

/** Everyone who pitched in the final, before the places are named. */
export function FinalistsSlide({ finalists, host }: { finalists: readonly Finalist[]; host: string }) {
  return (
    <SlideShell host={host} kicker="The final">
      <div className="flex w-full flex-col items-center gap-[clamp(1.5rem,6vh,4.5rem)]">
        <div data-enter="" className="flex flex-col items-center gap-[1.5vh]">
          <p className="text-[clamp(1rem,min(2vw,3.6vh),2.5rem)] leading-none text-v-fg/80 num">{finalists.length} teams pitched in the final</p>
          <h2 className="text-[clamp(2.75rem,min(6.5vw,11vh),10rem)] leading-[0.95] font-medium tracking-[-0.04em] text-v-fg">The finalists</h2>
        </div>
        <ul
          className={cn(
            "grid w-full max-w-[min(90vw,170vh)] gap-x-[4vw] gap-y-[3.5vh]",
            finalists.length <= 4 ? "tab:grid-cols-2" : "tab:grid-cols-3",
          )}
        >
          {finalists.map((finalist) => (
            <li key={finalist.submissionId} data-enter="" className="flex flex-col items-center gap-1 border-t border-v-line pt-[2vh]">
              <span className="line-clamp-2 text-[clamp(1.5rem,min(2.7vw,4.7vh),3.5rem)] leading-tight font-medium tracking-[-0.02em] text-balance [overflow-wrap:anywhere] text-v-fg">
                {finalist.name}
              </span>
              <span className="text-[clamp(0.875rem,min(1.4vw,2.5vh),1.75rem)] text-v-fg/75">{trackShort(finalist.track)}</span>
            </li>
          ))}
        </ul>
      </div>
    </SlideShell>
  );
}
