import { Reveal } from "@/components/sites/verity/Reveal";
import { CRITERIA, SCORE_MAX, SCORE_MIN } from "@/lib/judging/criteria";
import { CountUp } from "../../pitch/effects/CountUp";
import { GridPattern } from "../../pitch/effects/GridPattern";
import { SlideShell } from "../../pitch/SlideShell";

const TOP_WEIGHT = Math.max(...CRITERIA.map((criterion) => criterion.weight));

export function JudgingSlide({ host }: { host: string }) {
  return (
    <SlideShell
      title="Judging"
      host={host}
      background={<GridPattern className="opacity-30" />}
      footer={
        <Reveal onMount y={12} delay={1.1} className="stage-lead flex items-baseline gap-[0.3em] border-t border-v-line pt-[2vh]">
          <span className="text-v-fg">One judging round per challenge,</span>
          <span className="text-v-muted">then the finalists pitch live in the final.</span>
        </Reveal>
      }
      className="justify-center"
    >
      <Reveal onMount y={20} blur={6} duration={1.2}>
        <h1 className="stage-title text-v-fg">
          How judging works. <span className="text-v-muted">Every criterion scored {SCORE_MIN} to {SCORE_MAX}.</span>
        </h1>
      </Reveal>
      <Reveal onMount stagger={0.1} x={-40} y={0} blur={6} delay={0.3} duration={1.1} as="ol" className="mt-[4vh] flex flex-col">
        {CRITERIA.map((criterion, index) => (
          <li key={criterion.id} className="grid grid-cols-[minmax(0,0.8fr)_minmax(0,1fr)_auto] items-center gap-x-[2.5vw] border-t border-v-line py-[1.8vh]">
            <h2 className="stage-lead min-w-0 text-v-fg">{criterion.label}</h2>
            <div aria-hidden="true" className="h-[0.9vh] overflow-hidden rounded-full bg-v-line">
              <div
                className="kd-grow h-full origin-left rounded-full bg-v-fg"
                style={{ width: `${(criterion.weight / TOP_WEIGHT) * 100}%`, animationDelay: `${0.5 + index * 0.1}s` }}
              />
            </div>
            <p className="stage-title num min-w-[3.2ch] text-right leading-none text-v-fg">
              <CountUp value={criterion.weight} delay={0.5 + index * 0.1} />
              <span className="text-v-muted">%</span>
            </p>
          </li>
        ))}
      </Reveal>
    </SlideShell>
  );
}
