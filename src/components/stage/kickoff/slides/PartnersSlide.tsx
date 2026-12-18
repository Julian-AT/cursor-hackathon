import { PARTNERS, PartnerLogo } from "@/components/sites/verity/Partners";
import { Reveal } from "@/components/sites/verity/Reveal";
import { GridPattern } from "../../pitch/effects/GridPattern";
import { SlideShell } from "../../pitch/SlideShell";

/** Even rows read as one block on a 16:9 screen; a wrapping flex row leaves a lone logo at the end. */
const ROW_COUNT = 3;
const PER_ROW = Math.ceil(PARTNERS.length / ROW_COUNT);
const ROWS = Array.from({ length: ROW_COUNT }, (_, row) => PARTNERS.slice(row * PER_ROW, (row + 1) * PER_ROW)).filter((row) => row.length > 0);

export function PartnersSlide({ host }: { host: string }) {
  return (
    <SlideShell title="Partners" host={host} background={<GridPattern className="opacity-20" />} className="items-center justify-center text-center">
      <Reveal onMount y={16} blur={6} duration={1.2}>
        <p className="kd-eyebrow">Partners</p>
        <h1 className="kd-title mt-[1.6vh] text-v-fg">
          Thank you to our partners. <span className="text-v-muted">They made today possible.</span>
        </h1>
      </Reveal>
      {/* inert: the logos link out on the website; on the projector a click advances the deck instead. */}
      <Reveal onMount stagger={0.05} targets="[data-logo]" y={16} blur={6} delay={0.3} duration={1} className="mt-[7vh] flex flex-col items-center gap-[5vh]">
        {ROWS.map((row) => (
          <div key={row[0].name} className="flex items-center justify-center gap-x-[4vw] text-v-fg/85">
            {row.map((partner) => (
              <div key={partner.name} data-logo="" inert className="flex items-center">
                <PartnerLogo partner={partner} size="lg" />
              </div>
            ))}
          </div>
        ))}
      </Reveal>
    </SlideShell>
  );
}
