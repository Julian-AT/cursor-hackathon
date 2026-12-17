import { GrokBuildMark } from "@/components/sites/verity/Logo";
import { Reveal } from "@/components/sites/verity/Reveal";
import { Marquee } from "../effects/Marquee";
import { Ripples } from "../effects/Ripples";
import { SlideShell } from "../SlideShell";

export function DeliberationSlide({ names, host }: { names: string[]; host: string }) {
  return (
    <SlideShell
      title="Deliberation"
      host={host}
      background={<Ripples />}
      footer={
        <Reveal onMount y={16} delay={1} duration={1.6}>
          <Marquee items={names} seconds={Math.max(24, names.length * 7)} className="stage-lead text-v-muted" />
        </Reveal>
      }
      className="items-center justify-center text-center"
    >
      <Reveal onMount stagger={0.2} y={24} blur={10} duration={1.6} className="flex flex-col items-center">
        <div className="pd-breathe">
          <GrokBuildMark className="h-[clamp(64px,14vh,160px)] w-auto text-v-fg" />
        </div>
        <h1 className="stage-title mt-[4vh] text-balance text-v-fg">
          The jury is deliberating
          <span aria-hidden="true" className="inline-flex w-[1.1em] justify-start">
            {[0, 1, 2].map((dot) => (
              <span key={dot} className="pd-dot" style={{ animationDelay: `${dot * 0.25}s` }}>
                .
              </span>
            ))}
          </span>
        </h1>
        <p className="stage-lead mt-[1.5vh] max-w-[36ch] text-pretty text-v-muted">
          Thank you to every finalist. The winners are announced right after.
        </p>
      </Reveal>
    </SlideShell>
  );
}
