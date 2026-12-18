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
    <SlideShell title="Partners" host={host} background={<GridPattern className="opacity-40" />} className="items-center justify-center text-center">
      <Reveal onMount y={20} blur={6} duration={1.2}>
        <h1 className="stage-title text-v-fg">
          Thank you to our partners. <span className="text-v-muted">They made today possible.</span>
        </h1>
      </Reveal>
      {/* inert: the logos link out on the website; on the projector a click advances the deck instead. */}
      <Reveal onMount stagger={0.06} targets="[data-logo]" y={20} blur={6} delay={0.3} duration={1.1} className="mt-[8vh] flex flex-col items-center gap-[6vh]">
        {ROWS.map((row) => (
          <div key={row[0].name} className="flex items-center justify-center gap-x-[4.5vw]">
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
