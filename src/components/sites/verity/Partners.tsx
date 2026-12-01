import type { CSSProperties } from "react";
import { Reveal } from "./Reveal";

interface Partner {
  name: string;
  href: string;
  /** Silhouette PNG under /hackathon/partners (white on transparent), drawn as a grey mask. */
  logo?: { file: string; aspect: number };
  /** Shown next to mark-only logos, or alone when there is no logo. */
  label?: string;
}

/** Logos taken from each partner's own website; WU Ignite Ventures publishes no logo, so it is set as text. */
const PARTNERS: readonly Partner[] = [
  { name: "SpaceXSI", href: "https://spacexsi.com", logo: { file: "spacexsi", aspect: 251 / 96 }, label: "SpaceXSI" },
  { name: "Mazed", href: "https://www.mazed.ai", logo: { file: "mazed", aspect: 488 / 96 } },
  { name: "Imploa AI", href: "https://imploa.ai", logo: { file: "imploa", aspect: 371 / 96 } },
  { name: "Apify", href: "https://apify.com", logo: { file: "apify", aspect: 350 / 96 } },
  { name: "ABC Research", href: "https://abc-research.at", logo: { file: "abc-research", aspect: 1 }, label: "ABC Research" },
  { name: "Daytona", href: "https://www.daytona.io", logo: { file: "daytona", aspect: 432 / 96 } },
  { name: "Langfuse", href: "https://langfuse.com", logo: { file: "langfuse", aspect: 495 / 96 } },
  {
    name: "WU Ignite Ventures",
    href: "https://www.wu.ac.at/universitaet/news-und-events/news/details-news/detail/wu-ignite-ventures",
    label: "WU Ignite Ventures",
  },
];

function PartnerLogo({ partner }: { partner: Partner }) {
  return (
    <span className="flex items-center gap-2.5">
      {partner.logo ? (
        <span
          aria-hidden="true"
          className="h-[22px] shrink-0 bg-current [mask-position:center] [mask-repeat:no-repeat] [mask-size:contain]"
          style={
            {
              aspectRatio: partner.logo.aspect,
              maskImage: `url(/hackathon/partners/${partner.logo.file}.png)`,
            } as CSSProperties
          }
        />
      ) : null}
      {partner.label ? <span className="text-[17px] leading-none font-medium tracking-[-0.01em] whitespace-nowrap">{partner.label}</span> : null}
    </span>
  );
}

/** Partner strip directly under the hero (replaces the template's "Powering automation for modern teams"). */
export function Partners() {
  return (
    <section aria-label="Partners" className="px-5 pt-14 pb-6 tab:pt-20">
      <div className="mx-auto flex w-full max-w-[1300px] flex-col items-center gap-8">
        <Reveal y={12} delay={0.2} duration={1} ease="tween">
          <p className="text-center text-sm leading-5 text-v-muted">Made possible by our partners</p>
        </Reveal>
        <Reveal y={12} delay={0.3} duration={1} ease="tween" className="w-full">
          <ul className="grid w-full grid-cols-2 gap-2 tab:grid-cols-4">
            {PARTNERS.map((partner) => (
              <li key={partner.name}>
                <a
                  href={partner.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={partner.name}
                  className="v-border relative flex h-20 items-center justify-center rounded-[10px] bg-v-card px-4 text-v-muted transition-colors duration-150 hover:bg-v-card-2 hover:text-v-fg tab:h-24"
                >
                  <PartnerLogo partner={partner} />
                </a>
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}
