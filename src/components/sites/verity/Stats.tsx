import { Reveal } from "./Reveal";
import { StatsTicker } from "./StatsTicker";

type CreditName = "Grok models" | "Cursor" | "Grok Bot" | "Mazed";

const ROWS: readonly (readonly CreditName[])[] = [
  ["Grok models", "Cursor", "Grok Bot", "Mazed"],
  ["Grok Bot", "Mazed", "Grok models", "Cursor"],
];

/** Logos start 24px low inside a 48px clip, so the marquee copies sit at exactly 50% visibility. */
const TICKER_THRESHOLD = 0.4;

function LogoRow({ logos, threshold }: { logos: readonly CreditName[]; threshold?: number }) {
  return (
    <div className="flex h-[35px] items-center justify-center gap-16">
      {logos.map((name, i) => (
        <Reveal
          key={name}
          y={24}
          duration={1.5}
          ease="tween"
          delay={i === 0 ? 0 : 0.1}
          threshold={threshold}
          className="flex shrink-0 items-center gap-2"
        >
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
          <p className="text-center text-lg leading-[1.4] text-v-muted">Credits on-site for</p>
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
