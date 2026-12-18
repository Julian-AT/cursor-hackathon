import { PHASES } from "@/components/sites/verity/HowItWorks";
import { Reveal } from "@/components/sites/verity/Reveal";
import { GridPattern } from "../../pitch/effects/GridPattern";
import { SlideShell } from "../../pitch/SlideShell";

export function TimelineSlide({ host }: { host: string }) {
  return (
    <SlideShell title="Today" host={host} background={<GridPattern className="opacity-30" />} className="justify-center">
      <Reveal onMount y={20} blur={6} duration={1.2}>
        <h1 className="stage-title text-v-fg">
          Today. <span className="text-v-muted">From doors open to demos.</span>
        </h1>
      </Reveal>
      <Reveal onMount stagger={0.14} x={-40} y={0} blur={6} delay={0.3} duration={1.2} className="mt-[6vh] grid grid-cols-3 gap-[3vw]">
        {PHASES.map((phase) => (
          <section key={phase.title} className="flex min-w-0 flex-col border-t border-v-fg/40 pt-[2.5vh]">
            <p className="stage-eyebrow num">{phase.time}</p>
            <h2 className="stage-title mt-[1.5vh] text-balance text-v-fg">{phase.title}</h2>
            <ol className="mt-[3vh] flex flex-col border-t border-v-line">
              {phase.entries.map((entry) => (
                <li key={`${entry.time}-${entry.label}`} className="stage-body flex items-baseline gap-[1em] border-b border-v-line py-[1.2vh]">
                  <span className="num w-[3em] shrink-0 font-mono text-v-faint">{entry.time}</span>
                  <span className="text-v-muted">{entry.label}</span>
                </li>
              ))}
            </ol>
          </section>
        ))}
      </Reveal>
    </SlideShell>
  );
}
