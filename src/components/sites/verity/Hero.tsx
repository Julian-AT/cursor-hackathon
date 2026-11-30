import { HeroBackground } from "./HeroBackground";
import { Reveal } from "./Reveal";

export function Hero() {
  return (
    <section className="relative flex h-svh min-h-[560px] flex-col items-center justify-center overflow-hidden px-6 desk:px-10">
      <div className="relative z-[1] flex w-full -translate-y-[10%] justify-center">
        <Reveal onMount y={12} delay={0.4}>
          <h1 className="text-[56px] leading-[1.05] tracking-[-0.04em] text-[#fafafa] tab:text-[72px] desk:text-[88px]">
            Cursor
          </h1>
        </Reveal>
      </div>
      <HeroBackground />
    </section>
  );
}
