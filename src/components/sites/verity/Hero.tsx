import type { CSSProperties } from "react";
import { HeroBackground } from "./HeroBackground";
import { Reveal } from "./Reveal";

/** Banner height: the photo's natural height at full width, capped so the text area above keeps at least 28%. */
const BANNER_HEIGHT = "min(calc(100vw * 899 / 2000), 72%)";

export function Hero() {
  return (
    <section
      className="relative h-svh min-h-[560px] overflow-hidden [--banner-h:40%] tab:[--banner-h:var(--banner-h-wide)]"
      style={{ "--banner-h-wide": BANNER_HEIGHT } as CSSProperties}
    >
      <div className="absolute inset-x-0 top-[76px] bottom-[var(--banner-h)] z-[1] flex items-center justify-center px-6 desk:px-10">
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
