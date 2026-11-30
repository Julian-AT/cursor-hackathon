import { Reveal } from "./Reveal";
import { Eyebrow } from "./SectionHeading";
import { UseCasesSlideshow } from "./UseCasesSlideshow";
import { UseCasesTabs } from "./UseCasesTabs";

export function UseCases() {
  return (
    <section id="use-cases" data-framer-name="Use Cases" className="flex flex-col items-center gap-12 px-6 py-24 desk:px-10">
      <div className="flex w-full max-w-[1120px] flex-col items-center gap-12 tab:gap-16">
        <div className="flex w-full flex-col items-start gap-3">
          <Reveal y={12} delay={0.2}>
            <Eyebrow>Use cases</Eyebrow>
          </Reveal>
          <Reveal y={12} delay={0.4} className="w-full max-w-[650px]">
            <h2 className="text-[38px] leading-[1.05] tracking-[-0.04em] text-white tab:text-[40px] desk:text-[48px]">
              One platform. <br />
              <span className="text-v-muted">Every team it touches.</span>
            </h2>
          </Reveal>
        </div>
        <Reveal y={12} delay={0.6} className="hidden w-full tab:block">
          <UseCasesTabs />
        </Reveal>
      </div>
      <div className="w-full max-w-[1120px] tab:hidden">
        <UseCasesSlideshow />
      </div>
    </section>
  );
}
