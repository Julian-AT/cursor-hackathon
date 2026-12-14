import Link from "next/link";
import type { CSSProperties } from "react";
import { preload } from "react-dom";
import { cn } from "@/lib/utils";
import { HeroBackground } from "./HeroBackground";
import { HeroBirds } from "./HeroBirds";
import { LUMA_URL } from "./links";
import { Parallax } from "./Parallax";
import { Reveal } from "./Reveal";

/** Banner height: the photo's natural height at full width, so nothing is cropped unless the screen is wider than 2.2:1. */
const BANNER_HEIGHT = "min(calc(100vw * 899 / 2000), 100%)";

/** cursor.com hero sizes (dark theme): 16px text, 43px fully rounded pills, 420px column. */
export const HERO_PILL =
  "pointer-events-auto inline-flex items-center justify-center rounded-full border px-[21.6px] pt-[12.48px] pb-[12.8px] text-base leading-4 tracking-[0.08px] whitespace-nowrap transition-colors duration-150";
/** The light, primary hero pill. */
export const HERO_PILL_PRIMARY = "border-[#ededed] bg-[#ededed] text-[#0d0d0f] hover:border-[#d4d4d4] hover:bg-[#d4d4d4]";

/** First frame of the lockup animation: painted at once and the page's LCP element, before the video has loaded. */
const LOCKUP_POSTER = "/hackathon/grok-build-lockup-poster.webp";

export function Hero() {
  preload(LOCKUP_POSTER, { as: "image", fetchPriority: "high" });
  return (
    <section
      className="relative h-svh min-h-[560px] overflow-hidden [--banner-h:40%] tab:[--banner-h:var(--banner-h-wide)]"
      style={{ "--banner-h-wide": BANNER_HEIGHT } as CSSProperties}
    >
      {/* Depth on scroll: the campus lags behind the page, the birds a little less, the text drifts up and fades. */}
      <Parallax speed={0.35} fadeAt={1.6} dissolveAt={0.7} className="absolute inset-0">
        <HeroBackground />
      </Parallax>
      <Parallax speed={0.18} className="pointer-events-none absolute inset-0 z-[1]">
        <HeroBirds />
      </Parallax>
      <Parallax
        speed={-0.12}
        fadeAt={0.65}
        className="pointer-events-none absolute inset-0 z-[1] flex items-center justify-center px-4 pb-[16svh] tab:pb-[22svh]"
      >
        <Reveal
          onMount
          y={12}
          delay={0.4}
          className="flex w-full max-w-[420px] flex-col items-center text-center"
        >
          <h1 className="h-11">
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
              poster={LOCKUP_POSTER}
              className="block h-full w-auto invert-[0.95]"
            >
              <source src="/hackathon/grok-build-lockup.webm" type="video/webm" />
              <source src="/hackathon/grok-build-lockup.mp4" type="video/mp4" />
            </video>
          </h1>
          <div className="mt-4 max-w-[340px] text-base leading-6 tracking-[0.08px] text-balance text-white/60">
            <p className="text-white">Hackathon Vienna. 300 builders, one day.</p>
            <p>Agents that work. Friday, December 18 at the WU Library &amp; Learning Center.</p>
          </div>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <a
              href={LUMA_URL}
              className={cn(HERO_PILL, HERO_PILL_PRIMARY)}
            >
              Register on Luma
            </a>
            <Link href="#tracks" className={cn(HERO_PILL, "border-white/[0.025] bg-[#232326] text-[#ededed] hover:bg-[#2a2a2e]")}>
              Learn more
            </Link>
          </div>
        </Reveal>
      </Parallax>
    </section>
  );
}
