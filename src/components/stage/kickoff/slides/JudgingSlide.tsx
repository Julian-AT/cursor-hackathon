import { Reveal } from "@/components/sites/verity/Reveal";
import { CRITERIA, SCORE_MAX, SCORE_MIN } from "@/lib/judging/criteria";
import { GridPattern } from "../../pitch/effects/GridPattern";
import { SlideShell } from "../../pitch/SlideShell";

const TOP_WEIGHT = Math.max(...CRITERIA.map((criterion) => criterion.weight));

export function JudgingSlide({ host }: { host: string }) {
  return (
    <SlideShell title="Judging" host={host} background={<GridPattern className="opacity-20" />} className="justify-center">
      <Reveal onMount y={16} blur={6} duration={1.2}>
        <p className="kd-eyebrow">Judging</p>
        <h1 className="kd-title mt-[1.6vh] text-v-fg">
          A round per challenge, <span className="text-v-muted">then the finalists pitch live.</span>
        </h1>
      </Reveal>
      <Reveal onMount stagger={0.08} y={16} blur={6} delay={0.3} duration={1} as="ol" className="mt-[5vh] flex max-w-[68vw] flex-col">
        {CRITERIA.map((criterion, index) => (
          <li key={criterion.id} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_4ch] items-center gap-x-[2.5vw] border-t border-v-line py-[1.6vh]">
            <h2 className="kd-body min-w-0 text-v-fg">{criterion.label}</h2>
            <div aria-hidden="true" className="h-[3px] overflow-hidden rounded-full bg-v-line">
              <div
                className="kd-grow h-full origin-left rounded-full bg-v-fg/80"
                style={{ width: `${(criterion.weight / TOP_WEIGHT) * 100}%`, animationDelay: `${0.5 + index * 0.08}s` }}
              />
            </div>
            <p className="kd-body num text-right text-v-fg">
              {criterion.weight}
              <span className="text-v-muted">%</span>
            </p>
          </li>
        ))}
      </Reveal>
      <Reveal onMount y={12} delay={0.9}>
        <p className="kd-meta mt-[3vh] text-v-muted">
          Every criterion is scored {SCORE_MIN} to {SCORE_MAX}.
        </p>
      </Reveal>
    </SlideShell>
  );
}
