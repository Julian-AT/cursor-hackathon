import type { ReactNode } from "react";
import { Reveal } from "./Reveal";
import { StatsTicker } from "./StatsTicker";

type LogoName = "Corebit" | "Lumen Labs" | "Aerix" | "Driftwave";

const LOGO_MARKS: Record<LogoName, ReactNode> = {
  Corebit: (
    <svg viewBox="0 0 21 28" className="h-7 w-[21px]" fill="#fff" aria-hidden="true">
      <path d="M 10.5 0 L 14.318 3.733 L 0 17.733 L 0 10.267 Z" />
      <path d="M 2.036 19.724 L 10.5 28 L 21 17.733 L 21 10.267 L 14.318 3.733 L 0 17.733 L 0.003 17.736 L 14.318 3.733 L 14.318 14.467 L 7.875 20.767 L 7.875 14.093 Z" />
    </svg>
  ),
  "Lumen Labs": (
    <svg viewBox="0 0 26 26" className="size-[26px]" fill="#fff" aria-hidden="true">
      <path d="M 10.828 26 L 9.998 26 C 7.842 26 6.545 26 5.555 25.815 L 11.288 18.222 Z" />
      <path d="M 20.311 25.838 C 19.338 25.999 18.062 26 16.002 26 L 15.021 26 L 14.558 18.22 Z" />
      <path d="M 25.786 20.586 C 25.745 20.785 25.695 20.973 25.635 21.153 C 25.242 22.332 24.551 23.369 23.651 24.179 L 17.186 16.929 Z" />
      <path d="M 2.266 24.101 C 1.407 23.303 0.746 22.295 0.365 21.153 C 0.299 20.955 0.244 20.749 0.2 20.527 L 8.661 16.93 Z" />
      <path d="M 26 16.002 C 26 16.733 25.998 17.365 25.991 17.92 L 18.312 14.954 L 26 14.954 Z" />
      <path d="M 7.538 14.954 L 0.007 17.862 C 0 17.321 0 16.708 0 16.002 L 0 14.954 Z" />
      <path d="M 16.002 0 C 18.707 0 20.06 0 21.153 0.365 C 23.269 1.071 24.929 2.731 25.635 4.847 C 26 5.94 26 7.293 26 9.998 L 26 13.01 L 17.881 13.01 L 23.737 10.521 L 22 9.368 L 16.318 11.562 L 18.985 8.033 L 17.067 7.508 L 14.122 10.808 L 13.903 7.091 L 11.949 7.091 L 11.726 10.808 L 8.783 7.508 L 6.866 8.033 L 9.53 11.561 L 3.851 9.368 L 2.114 10.521 L 7.969 13.01 L 0 13.01 L 0 9.998 C 0 7.293 0 5.94 0.365 4.847 C 1.071 2.731 2.731 1.071 4.847 0.365 C 5.94 0 7.293 0 9.998 0 Z" />
    </svg>
  ),
  Aerix: (
    <svg viewBox="0 0 29 24" className="h-6 w-[29px]" fill="#fff" aria-hidden="true">
      <path d="M 22.132 24 C 25.939 23.921 29 20.764 29 16.883 C 29 14.996 28.261 13.186 26.945 11.851 L 15.263 0 L 15.263 7.366 C 15.263 8.598 15.746 9.78 16.604 10.651 L 19.341 13.427 L 19.348 13.434 L 23.937 18.089 C 24.086 18.241 24.086 18.486 23.937 18.637 C 23.788 18.788 23.546 18.788 23.397 18.637 L 21.816 17.032 L 7.184 17.032 L 5.603 18.637 C 5.454 18.788 5.212 18.788 5.063 18.637 C 4.914 18.486 4.914 18.241 5.063 18.089 L 9.652 13.434 L 9.659 13.427 L 12.396 10.651 C 13.254 9.78 13.737 8.598 13.737 7.366 L 13.737 0 L 2.055 11.851 C 0.739 13.186 0 14.996 0 16.883 C 0 20.764 3.061 23.921 6.868 24 Z" />
    </svg>
  ),
  Driftwave: (
    <svg viewBox="0 0 33.531 24.386" className="h-[25px] w-[34px]" fill="#fff" aria-hidden="true">
      <path d="M 14.407 0.365 C 12.156 1.077 10.323 3.342 6.657 7.873 C 2.134 13.462 -0.127 16.256 0.005 18.623 C 0.095 20.216 0.798 21.71 1.966 22.786 C 3.702 24.386 7.279 24.386 14.433 24.386 L 14.831 24.386 C 16.581 24.386 18.237 23.593 19.337 22.233 C 22.961 17.754 24.773 15.515 27.114 15.178 C 27.683 15.096 28.26 15.096 28.83 15.178 C 30.399 15.404 31.731 16.485 33.531 18.523 C 30.652 13.123 25.366 2.34 19.125 0.365 C 17.589 -0.122 15.943 -0.122 14.407 0.365 Z" />
    </svg>
  ),
};

const ROWS: readonly (readonly LogoName[])[] = [
  ["Corebit", "Lumen Labs", "Aerix", "Driftwave"],
  ["Aerix", "Driftwave", "Corebit", "Lumen Labs"],
];

/** Logos start 24px low inside a 48px clip, so the marquee copies sit at exactly 50% visibility. */
const TICKER_THRESHOLD = 0.4;

function LogoRow({ logos, threshold }: { logos: readonly LogoName[]; threshold?: number }) {
  return (
    <div className="flex h-[35px] items-center justify-center gap-16">
      {logos.map((name) => (
        <Reveal
          key={name}
          y={24}
          duration={1.5}
          ease="tween"
          delay={name === "Corebit" ? 0 : 0.1}
          threshold={threshold}
          className="flex shrink-0 items-center gap-2"
        >
          {LOGO_MARKS[name]}
          <span className="font-inter text-lg leading-[1.2] font-medium tracking-[-0.03em] whitespace-pre text-white">
            {name}
          </span>
        </Reveal>
      ))}
    </div>
  );
}

export function Stats() {
  return (
    <section data-framer-name="Stats" className="flex flex-col items-center px-6 py-24 desk:px-10">
      <div className="flex w-full max-w-[1120px] flex-col items-center gap-8">
        <Reveal y={12} delay={0.2} className="w-full">
          <p className="text-center text-lg leading-[1.4] text-v-muted">Powering automation for modern teams</p>
        </Reveal>
        <div className="flex w-full flex-col items-center gap-6">
          <Reveal y={12} delay={0.4} className="w-full tab:hidden">
            <StatsTicker>
              <LogoRow logos={ROWS[0]} threshold={TICKER_THRESHOLD} />
            </StatsTicker>
          </Reveal>
          {ROWS.map((logos, i) => (
            <Reveal key={i} y={12} delay={0.4 + i * 0.2} className="hidden w-full tab:block">
              <div className="flex h-12 justify-center overflow-hidden">
                <LogoRow logos={logos} />
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
