import Link from "next/link";
import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";
import { HeroBackground } from "./HeroBackground";
import { HeroBirds } from "./HeroBirds";
import { LUMA_URL } from "./links";
import { Reveal } from "./Reveal";

/** Banner height: the photo's natural height at full width, so nothing is cropped unless the screen is wider than 2.2:1. */
const BANNER_HEIGHT = "min(calc(100vw * 899 / 2000), 100%)";

/**
 * The hero block is sized in em from one fluid font size (16px on phones, 18px at 1440, 22px from ~1760),
 * so logo, text and buttons keep one ratio: logo 3.2em, pills cursor.com's 0.78em/1.35em padding.
 */
const PILL =
  "pointer-events-auto inline-flex items-center justify-center rounded-full border px-[1.35em] pt-[0.78em] pb-[0.8em] text-[1em] leading-none tracking-[0.005em] whitespace-nowrap transition-colors duration-150";

export function Hero() {
  return (
    <section
      className="relative h-svh min-h-[560px] overflow-hidden [--banner-h:40%] tab:[--banner-h:var(--banner-h-wide)]"
      style={{ "--banner-h-wide": BANNER_HEIGHT } as CSSProperties}
    >
      <HeroBackground />
      <HeroBirds />
      <div className="pointer-events-none absolute inset-0 z-[1] flex items-center justify-center px-4 pb-[16svh] tab:pb-[22svh]">
        <Reveal
          onMount
          y={12}
          delay={0.4}
          className="flex w-full max-w-[30em] flex-col items-center text-center text-[clamp(16px,1.25vw,22px)]"
        >
          <h1 className="h-[3.2em]">
            <span className="sr-only">Cursor (Grok Build) Hackathon Vienna</span>
            {/* cursor.com's lockup animation is black on white; a 95% invert turns the white into the page background (#0d0d0d). */}
            <video
              aria-hidden="true"
              autoPlay
              loop
              muted
              playsInline
              width={816}
              height={120}
              className="block h-full w-auto invert-[0.95]"
            >
              <source src="/hackathon/grok-build-lockup.webm" type="video/webm" />
              <source src="/hackathon/grok-build-lockup.mp4" type="video/mp4" />
            </video>
          </h1>
          <div className="mt-[1.1em] max-w-[24em] text-[1em] leading-[1.5] tracking-[0.005em] text-balance text-white/60">
            <p className="text-white">Hackathon Vienna. 300 builders, one day.</p>
            <p>Agents that work. Friday, December 18 at the WU Library &amp; Learning Center.</p>
          </div>
          <div className="mt-[1.4em] flex flex-wrap justify-center gap-[0.5em]">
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
