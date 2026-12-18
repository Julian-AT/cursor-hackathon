import { CREDIT_TOOLS } from "@/components/sites/verity/Benefits";
import { GrokBuildMark } from "@/components/sites/verity/Logo";
import { PARTNERS, PartnerLogo } from "@/components/sites/verity/Partners";
import { Reveal } from "@/components/sites/verity/Reveal";
import { GridPattern } from "../../pitch/effects/GridPattern";
import { SlideShell } from "../../pitch/SlideShell";

export function CreditsSlide({ host }: { host: string }) {
  return (
    <SlideShell title="Tools & credits" host={host} background={<GridPattern className="opacity-20" />} className="justify-center">
      <Reveal onMount y={16} blur={6} duration={1.2}>
        <p className="kd-eyebrow">Tools & credits</p>
        <h1 className="kd-title mt-[1.6vh] text-v-fg">
          Credits on-site. <span className="text-v-muted">Spend them all. That&apos;s the point.</span>
        </h1>
      </Reveal>
      <Reveal onMount stagger={0.1} y={20} blur={6} delay={0.3} duration={1.1} className="mt-[6vh] grid grid-cols-4 gap-[1.2vw]">
        {CREDIT_TOOLS.map((tool) => {
          const partner = PARTNERS.find((entry) => entry.name === tool);
          return (
            <div key={tool} className="flex h-[22vh] flex-col justify-between rounded-[0.7vw] border border-v-line bg-v-card/70 p-[1.5vw]">
              {partner ? (
                <div inert className="flex h-[4vh] items-center self-start opacity-70">
                  <PartnerLogo partner={partner} />
                </div>
              ) : (
                <GrokBuildMark className="h-[3.6vh] w-auto self-start text-v-fg/70" />
              )}
              <p className="kd-lead text-v-fg">{tool}</p>
            </div>
          );
        })}
      </Reveal>
    </SlideShell>
  );
}
