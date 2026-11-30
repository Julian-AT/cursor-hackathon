import { HeroBackground } from "./HeroBackground";
import { LUMA_URL } from "./links";
import { Reveal } from "./Reveal";
import { RollButton } from "./RollButton";

function AnnouncementPill() {
  return (
    <a
      href={LUMA_URL}
      className="v-border flex items-center gap-2 rounded-full py-[7px] pr-3 pl-2.5 transition-colors duration-300 hover:bg-white/6"
    >
      <span className="rounded-full bg-v-accent px-1.5 pt-[3px] pb-0.5 text-[11px] leading-[11px] font-medium text-[#050608] uppercase">
        Dec 18
      </span>
      <span className="flex items-center gap-1.5 text-[13px] leading-[13px] text-white capitalize">
        WU Library & Learning Center, Vienna
        <svg viewBox="0 0 24 24" className="size-3" aria-hidden="true">
          <path
            d="M 0 7 L 18 7 M 18 7 L 11 0 M 18 7 L 11 14"
            transform="translate(3 5)"
            fill="none"
            stroke="#fff"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
    </a>
  );
}

export function Hero() {
  return (
    <section className="relative flex h-screen flex-col items-center overflow-hidden px-6 pt-[120px] pb-20 tab:pt-[140px] desk:px-10">
      <div className="relative z-[1] flex w-full max-w-[1200px] flex-col items-center gap-8">
        <div className="flex flex-col items-center gap-4 text-center">
          <AnnouncementPill />
          <Reveal onMount y={12} delay={0.4}>
            <h1 className="max-w-[800px] text-[46px] leading-[1.05] tracking-[-0.04em] text-[#fafafa] tab:text-5xl desk:text-[60px]">
              Cursor Hackathon <br />
              Vienna
            </h1>
          </Reveal>
          <Reveal onMount y={12} delay={0.6}>
            <p className="max-w-[400px] text-lg leading-[1.4] text-white">
              300 builders. One day. No pitch decks, no slideware. Just agents that work.
            </p>
          </Reveal>
        </div>
        <div className="flex items-center justify-center gap-3">
          <Reveal onMount y={12} delay={0.8}>
            <RollButton href={LUMA_URL}>Register on Luma</RollButton>
          </Reveal>
          <Reveal onMount y={12} delay={0.9}>
            <RollButton href="#features" variant="outline">
              Learn more
            </RollButton>
          </Reveal>
        </div>
      </div>
      <HeroBackground />
    </section>
  );
}
