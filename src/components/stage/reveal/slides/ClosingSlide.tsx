import { GrokBuildMark } from "@/components/sites/verity/Logo";
import { PARTNERS, PartnerLogo } from "@/components/sites/verity/Partners";
import { SlideShell } from "../SlideShell";

const ROWS = [PARTNERS.slice(0, 4), PARTNERS.slice(4)] as const;

/** The last slide: thanks, the partners' logos and where to find every winner. */
export function ClosingSlide({ host }: { host: string }) {
  return (
    <SlideShell host={host} kicker="Thank you">
      <div className="flex w-full flex-col items-center gap-[clamp(1rem,3.5vh,2.75rem)]">
        <span data-enter="">
          <GrokBuildMark className="h-[clamp(2.5rem,8vh,6rem)] w-auto text-v-fg" />
        </span>
        <h2 data-enter="" className="text-[clamp(3rem,min(8vw,14vh),11rem)] leading-[0.9] font-medium tracking-[-0.045em] text-v-fg">
          Thank you
        </h2>
        <div data-enter="" className="flex flex-col items-center gap-[clamp(1rem,3vh,2rem)]">
          <p className="text-[clamp(0.875rem,min(1.4vw,2.4vh),1.5rem)] text-v-fg/75">Made possible by our partners</p>
          {ROWS.map((row, index) => (
            <div key={index} className="flex flex-wrap items-center justify-center gap-x-[clamp(2rem,4vw,5rem)] gap-y-4">
              {row.map((partner) => (
                <PartnerLogo key={partner.name} partner={partner} size="lg" />
              ))}
            </div>
          ))}
        </div>
        <p data-enter="" className="flex flex-col items-center gap-1 text-[clamp(1rem,min(2vw,3.6vh),2.5rem)] leading-tight">
          <span className="text-[0.6em] text-v-fg/75">All the winners</span>
          <a href="/results" className="font-medium text-v-fg underline decoration-v-fg/30 underline-offset-[0.18em] hover:decoration-v-fg">
            {host}/results
          </a>
        </p>
      </div>
    </SlideShell>
  );
}
