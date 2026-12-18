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
    <SlideShell title="Rules" host={host} background={<GridPattern className="opacity-20" />} className="justify-center">
      <Reveal onMount y={16} blur={6} duration={1.2}>
        <p className="kd-eyebrow">Rules</p>
        <h1 className="kd-title mt-[1.6vh] text-v-fg">
          Build together. <span className="text-v-muted">Submit by {clockVienna(new Date(deadline))}.</span>
        </h1>
      </Reveal>
      <div className="mt-[6vh] grid grid-cols-2 gap-[4vw]">
        <Reveal onMount stagger={0.12} y={20} blur={6} delay={0.25} duration={1.1} className="flex flex-col">
          {rules.map((rule) => (
            <div key={rule.title} className="flex flex-col gap-[0.8vh] border-t border-v-line py-[2.4vh]">
              <h2 className="kd-lead text-v-fg">{rule.title}</h2>
              <p className="kd-body text-pretty text-v-muted">{rule.body}</p>
            </div>
          ))}
        </Reveal>
        <Reveal onMount y={20} blur={6} delay={0.4} duration={1.1}>
          <div className="flex flex-col gap-[2.2vh] rounded-[0.7vw] border border-v-line bg-v-card/70 p-[2vw]">
            <div className="flex flex-col gap-[0.6vh]">
              <p className="kd-eyebrow">How to submit</p>
              <h2 className="kd-lead text-v-fg">
                {host}/submit <span className="text-v-muted">· sign in with GitHub</span>
              </h2>
            </div>
            <ol className="flex flex-col">
              {STEPS.map((step, index) => (
                <li key={step} className="kd-body flex items-baseline gap-[1em] border-t border-v-line py-[1.1vh]">
                  <span className="num w-[1em] shrink-0 text-v-faint">{index + 1}</span>
                  <span className="text-v-fg/85">{step}</span>
                </li>
              ))}
            </ol>
            <p className="kd-meta text-v-muted">One submission per team.</p>
          </div>
        </Reveal>
      </div>
    </SlideShell>
  );
}
