import { DispersionBands } from "./DispersionBands";
import { LUMA_URL } from "./links";
import { Reveal } from "./Reveal";
import { RollButton } from "./RollButton";
import { ACCENT } from "./theme";

const SHADER_COLORS = ["#111113", ACCENT, "#141416"] as const;

export function Cta() {
  return (
    <section data-framer-name="CTA" className="flex flex-col items-center px-10 py-24">
      <div className="v-border relative flex min-h-[400px] w-full max-w-[1120px] flex-col items-center justify-center overflow-hidden rounded-2xl px-8 py-16">
        <div className="relative z-[1] flex w-full flex-col items-start gap-6">
          <div className="flex max-w-[600px] flex-col items-start gap-3">
            <h2 className="text-[38px] leading-[1.05] tracking-[-0.04em] text-white tab:text-[40px] desk:text-[48px]">
              300 seats. That&apos;s it.
            </h2>
            <p className="max-w-[420px] text-base leading-[1.45] text-v-muted">
              When they&apos;re gone, it&apos;s the waitlist. Friday, December 18 at the WU Library &amp; Learning Center.
            </p>
          </div>
          <RollButton href={LUMA_URL}>Register now</RollButton>
        </div>
        <div aria-hidden="true" className="absolute inset-0 z-0 bg-v-card">
          <Reveal
            onMount
            y={0}
            scale={1.1}
            delay={0.2}
            duration={2.4}
            className="absolute inset-px"
            style={{
              maskImage: "radial-gradient(65% 138% at -3.7% 50%, transparent 60.64%, #000 100%)",
              WebkitMaskImage: "radial-gradient(65% 138% at -3.7% 50%, transparent 60.64%, #000 100%)",
            }}
          >
            <DispersionBands colors={SHADER_COLORS} seed={748} speed={0.25} lensScale={3.5} />
          </Reveal>
        </div>
      </div>
    </section>
  );
}
