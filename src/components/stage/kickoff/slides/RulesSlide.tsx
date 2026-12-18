import { FACTS } from "@/components/sites/verity/Benefits";
import { Reveal } from "@/components/sites/verity/Reveal";
import { STEPS } from "@/components/submit/SignInScreen";
import { clockVienna } from "@/lib/vienna-time";
import { GridPattern } from "../../pitch/effects/GridPattern";
import { SlideShell } from "../../pitch/SlideShell";

/** The homepage facts this slide repeats, by title; a renamed fact drops out instead of showing stale copy. */
const RULE_TITLES = ["Solo or teams of up to 4", "Teams lock at 12:00"] as const;

export function RulesSlide({ host, deadline }: { host: string; deadline: string }) {
  const rules = FACTS.filter((fact) => (RULE_TITLES as readonly string[]).includes(fact.title));

  return (
    <SlideShell title="Rules" host={host} background={<GridPattern className="opacity-30" />} className="justify-center">
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-center gap-[5vw]">
        <Reveal onMount stagger={0.14} y={24} blur={6} duration={1.2} className="flex flex-col gap-[5vh]">
          {rules.map((rule) => (
            <div key={rule.title} className="flex flex-col gap-[1vh] border-t border-v-line pt-[2.5vh]">
              <h2 className="stage-title text-v-fg">{rule.title}</h2>
              <p className="stage-body text-pretty text-v-muted">{rule.body}</p>
            </div>
          ))}
        </Reveal>
        <Reveal onMount y={32} scale={0.97} blur={8} delay={0.35} duration={1.3}>
          <div className="flex flex-col gap-[3vh] rounded-[1.2vw] border border-v-line-strong bg-v-card/80 p-[2.5vw]">
            <p className="stage-eyebrow">Submit by {clockVienna(new Date(deadline))}</p>
            <div className="flex flex-col gap-[1vh]">
              <h2 className="stage-title text-v-fg">Sign in with GitHub.</h2>
              <p className="stage-lead break-words text-v-muted">{host}/submit</p>
            </div>
            <ol className="flex flex-col border-t border-v-line">
              {STEPS.map((step, index) => (
                <li key={step} className="stage-body flex items-baseline gap-[1em] border-b border-v-line py-[1.4vh]">
                  <span className="num w-[1em] shrink-0 text-v-faint">{index + 1}</span>
                  <span className="text-v-fg/85">{step}</span>
                </li>
              ))}
            </ol>
            <p className="stage-meta text-v-muted">One submission per team.</p>
          </div>
        </Reveal>
      </div>
    </SlideShell>
  );
}
