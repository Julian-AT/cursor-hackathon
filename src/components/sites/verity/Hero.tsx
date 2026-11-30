import Link from "next/link";
import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";
import { HeroBackground } from "./HeroBackground";
import { LUMA_URL } from "./links";
import { LogoMark } from "./Logo";
import { Reveal } from "./Reveal";

/** Banner height: the photo's natural height at full width, so nothing is cropped unless the screen is wider than 2.2:1. */
const BANNER_HEIGHT = "min(calc(100vw * 899 / 2000), 100%)";

/** cursor.com hero pill (dark theme): 16px label, 43px tall, fully rounded. */
const PILL =
  "pointer-events-auto inline-flex items-center justify-center rounded-full border px-[21.6px] pt-[12.48px] pb-[12.8px] text-base leading-4 tracking-[0.08px] whitespace-nowrap transition-colors duration-150";

export function Hero() {
  return (
    <section
      className="relative h-svh min-h-[560px] overflow-hidden [--banner-h:40%] tab:[--banner-h:var(--banner-h-wide)]"
      style={{ "--banner-h-wide": BANNER_HEIGHT } as CSSProperties}
    >
      <HeroBackground />
      <div className="pointer-events-none absolute inset-0 z-[1] flex items-center justify-center px-4">
        <Reveal onMount y={12} delay={0.4} className="flex w-full max-w-[420px] flex-col items-center text-center">
          <h1 className="flex h-[39px] items-center gap-3 text-[28px] leading-none font-medium tracking-[-0.01em] text-white uppercase">
            <LogoMark className="size-8 p-1.5 [&_svg]:size-5" />
            Cursor Hackathon
          </h1>
          <div className="mt-4 text-base leading-6 tracking-[0.08px] text-white/60">
            <p className="text-white">300 builders. One day. Agents that work.</p>
            <p>
              Friday, December 18 at the
              <br />
              WU Library &amp; Learning Center, Vienna.
            </p>
          </div>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <a
              href={LUMA_URL}
              className={cn(PILL, "border-[#edecec] bg-[#edecec] text-[#14120b] hover:border-[#d7d6d5] hover:bg-[#d7d6d5]")}
            >
              Register on Luma
            </a>
            <Link href="#features" className={cn(PILL, "border-white/[0.025] bg-[#26241e] text-[#edecec] hover:bg-[#2b2923]")}>
              Learn more
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
