import { PricingPlans } from "./PricingPlans";
import { PricingTicker } from "./PricingTicker";
import { Reveal } from "./Reveal";
import { Eyebrow } from "./SectionHeading";

export function Pricing() {
  return (
    <section
      id="pricing"
      data-framer-name="Pricing"
      className="flex scroll-mt-10 flex-col items-center px-6 py-24 desk:px-10"
    >
      <div className="flex w-full max-w-[1120px] flex-col gap-12 tab:gap-16">
        <div className="flex flex-col items-center gap-3">
          <Reveal y={32} delay={0.2}>
            <Eyebrow>Pricing</Eyebrow>
          </Reveal>
          <Reveal y={32} delay={0.4} className="w-full max-w-[650px]">
            <h2 className="text-center text-[38px] leading-[1.05] tracking-[-0.04em] text-white tab:text-[40px] desk:text-[48px]">
              Start free, <br />
              <span className="text-v-muted">scale when ready.</span>
            </h2>
          </Reveal>
        </div>
        <Reveal y={32} delay={0.2}>
          <PricingPlans />
        </Reveal>
        <Reveal y={32} delay={0.2} className="flex flex-col items-center gap-3 overflow-hidden">
          <p className="text-center text-base leading-[1.45] text-v-muted">Used by 1,200+ teams worldwide</p>
          <PricingTicker />
        </Reveal>
      </div>
    </section>
  );
}
