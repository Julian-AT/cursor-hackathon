import { HeroBackground } from "./HeroBackground";
import { Reveal } from "./Reveal";

export function Hero() {
  return (
    <section className="relative flex flex-col items-center overflow-hidden pt-[104px] tab:h-screen tab:pt-[100px]">
      <div className="relative z-[1] flex w-full flex-col items-center px-6 desk:px-10">
        <Reveal onMount y={12} delay={0.4}>
          <h1 className="text-[56px] leading-[1.05] tracking-[-0.04em] text-[#fafafa] tab:text-[72px]">Cursor</h1>
        </Reveal>
      </div>
      <HeroBackground />
    </section>
  );
}
