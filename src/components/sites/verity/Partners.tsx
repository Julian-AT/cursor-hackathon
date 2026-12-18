import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";
import { PartnersTicker } from "./PartnersTicker";
import { Reveal } from "./Reveal";

interface Partner {
  name: string;
  href: string;
  /** Silhouette PNG under /hackathon/partners (white on transparent), drawn as a mask in the text colour. */
  logo?: { file: string; aspect: number };
  /** Shown next to mark-only logos, or alone when there is no logo. */
  label?: string;
}

/** Logos taken from each partner's own website; Red Bull and WU Ignite Ventures are set as text. */
export const PARTNERS: readonly Partner[] = [
  { name: "SpaceXSI", href: "https://spacexsi.com", logo: { file: "spacexsi", aspect: 783 / 96 } },
  { name: "Mazed", href: "https://www.mazed.ai", logo: { file: "mazed", aspect: 488 / 96 } },
  { name: "Crypto Club Vienna", href: "https://www.linkedin.com/company/crypto-club-vienna/", logo: { file: "crypto-club-vienna", aspect: 157 / 35 } },
  { name: "Imploa AI", href: "https://imploa.ai", logo: { file: "imploa", aspect: 371 / 96 } },
  { name: "Avalanche Team1", href: "https://team1.network", logo: { file: "team1", aspect: 143 / 40 } },
  { name: "Apify", href: "https://apify.com", logo: { file: "apify", aspect: 350 / 96 } },
  { name: "Olostep", href: "https://www.olostep.com", logo: { file: "olostep", aspect: 135 / 40 } },
  { name: "LabLabs", href: "https://lablab.ai", logo: { file: "lablabs", aspect: 161 / 27 } },
  { name: "Red Bull", href: "https://www.redbull.com", label: "Red Bull" },
  { name: "ABC Research", href: "https://abc-research.at", logo: { file: "abc-research", aspect: 1 }, label: "ABC Research" },
  { name: "Daytona", href: "https://www.daytona.io", logo: { file: "daytona", aspect: 432 / 96 } },
  { name: "Langfuse", href: "https://langfuse.com", logo: { file: "langfuse", aspect: 495 / 96 } },
  {
    name: "WU Ignite Ventures",
    href: "https://www.wu.ac.at/universitaet/news-und-events/news/details-news/detail/wu-ignite-ventures",
    label: "WU Ignite Ventures",
  },
  { name: "brutkasten", href: "https://brutkasten.com", logo: { file: "brutkasten", aspect: 205 / 25 } },
];

const ROWS = [PARTNERS.slice(0, 5), PARTNERS.slice(5, 9), PARTNERS.slice(9)] as const;

/** Logos start 24px low inside a 48px clip, so the ticker copies sit at exactly 50% visibility. */
const TICKER_THRESHOLD = 0.4;

/** One partner's logo (and label), linked; `size="lg"` is for the projector slides. */
export function PartnerLogo({ partner, size = "md" }: { partner: Partner; size?: "md" | "lg" }) {
  return (
    <a
      href={partner.href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={partner.name}
      className="flex items-center gap-2 text-v-fg transition-opacity duration-150 hover:opacity-70"
    >
      {partner.logo ? (
        <span
          aria-hidden="true"
          className={cn(
            "shrink-0 bg-current [mask-position:center] [mask-repeat:no-repeat] [mask-size:contain]",
            size === "lg" ? (partner.logo.aspect > 6 ? "h-[clamp(1.25rem,3vh,2.25rem)]" : "h-[clamp(1.5rem,3.8vh,2.75rem)]") : partner.logo.aspect > 6 ? "h-5" : "h-6",
          )}
          style={{ aspectRatio: partner.logo.aspect, maskImage: `url(/hackathon/partners/${partner.logo.file}.webp)` } as CSSProperties}
        />
      ) : null}
      {partner.label ? (
        <span className={cn("leading-[1.2] font-medium tracking-[-0.03em] whitespace-pre", size === "lg" ? "text-[clamp(1.125rem,2.6vh,2rem)]" : "text-lg")}>{partner.label}</span>
      ) : null}
    </a>
  );
}

/** One row of logos; each fades up 24px as it enters, like the template's logo rows. */
function LogoRow({ partners, threshold }: { partners: readonly Partner[]; threshold?: number }) {
  return (
    <div className="flex h-[35px] items-center justify-center gap-16">
      {partners.map((partner, i) => (
        <Reveal
          key={partner.name}
          y={24}
          duration={1.5}
          ease="tween"
          delay={i === 0 ? 0 : 0.1}
          threshold={threshold}
          className="flex shrink-0 items-center"
        >
          <PartnerLogo partner={partner} />
        </Reveal>
      ))}
    </div>
  );
}

/** Partner logos directly under the hero, in the template's "Powering automation for modern teams" layout. */
export function Partners() {
  return (
    <section aria-label="Partners" className="flex flex-col items-center px-6 pt-12 pb-2 tab:pt-14 desk:px-10">
      <div className="flex w-full max-w-[1120px] flex-col items-center gap-8">
        <Reveal y={12} delay={0.2} className="w-full">
          <p className="text-center text-base leading-[1.4] text-v-muted tab:text-lg">Made possible by our partners</p>
        </Reveal>
        <div className="flex w-full flex-col items-center gap-6">
          <Reveal y={12} delay={0.4} className="w-full tab:hidden">
            <PartnersTicker>
              <LogoRow partners={PARTNERS} threshold={TICKER_THRESHOLD} />
            </PartnersTicker>
          </Reveal>
          {ROWS.map((partners, i) => (
            <Reveal key={i} y={12} delay={0.4 + i * 0.2} className="hidden w-full tab:block">
              <div className="flex h-12 justify-center overflow-hidden">
                <LogoRow partners={partners} />
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
