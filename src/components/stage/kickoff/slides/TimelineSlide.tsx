import { PHASES } from "@/components/sites/verity/HowItWorks";
import { Reveal } from "@/components/sites/verity/Reveal";
import { GridPattern } from "../../pitch/effects/GridPattern";
import { SlideShell } from "../../pitch/SlideShell";

export function TimelineSlide({ host }: { host: string }) {
  return (
    <SlideShell title="Today" host={host} background={<GridPattern className="opacity-20" />} className="justify-center">
      <Reveal onMount y={16} blur={6} duration={1.2}>
        <p className="kd-eyebrow">Today · Friday, December 18</p>
        <h1 className="kd-title mt-[1.6vh] text-v-fg">
          From doors open to demos. <span className="text-v-muted">Six hours of building.</span>
        </h1>
      </Reveal>
      <Reveal onMount stagger={0.12} y={20} blur={6} delay={0.3} duration={1.1} className="mt-[6vh] grid grid-cols-3 gap-[2.5vw]">
        {PHASES.map((phase) => (
          <section key={phase.title} className="flex min-w-0 flex-col border-t border-v-line-strong pt-[2.2vh]">
            <p className="kd-eyebrow num">{phase.time}</p>
            <h2 className="kd-lead mt-[1.2vh] text-v-fg">{phase.title}</h2>
            <ol className="mt-[2.5vh] flex flex-col">
              {phase.entries.map((entry) => (
                <li key={`${entry.time}-${entry.label}`} className="kd-body flex items-baseline gap-[1em] border-t border-v-line py-[1vh]">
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
