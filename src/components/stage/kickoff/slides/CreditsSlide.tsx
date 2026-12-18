import { CREDIT_TOOLS } from "@/components/sites/verity/Benefits";
import { GrokBuildMark } from "@/components/sites/verity/Logo";
import { PARTNERS, PartnerLogo } from "@/components/sites/verity/Partners";
import { Reveal } from "@/components/sites/verity/Reveal";
import { Spotlight } from "../../pitch/effects/Spotlight";
import { SlideShell } from "../../pitch/SlideShell";

export function CreditsSlide({ host }: { host: string }) {
  return (
    <SlideShell title="Tools & credits" host={host} background={<Spotlight />} className="justify-center">
      <Reveal onMount y={20} blur={6} duration={1.2}>
        <p className="stage-eyebrow">Tools & credits</p>
        <h1 className="stage-title mt-[1.5vh] text-v-fg">
          Credits on-site. <span className="text-v-muted">Spend them all. That&apos;s the point.</span>
        </h1>
      </Reveal>
      <Reveal onMount stagger={0.12} y={32} scale={0.96} blur={8} delay={0.35} duration={1.2} className="mt-[6vh] grid grid-cols-4 gap-[1.5vw]">
        {CREDIT_TOOLS.map((tool) => {
          const partner = PARTNERS.find((entry) => entry.name === tool);
          return (
            <div key={tool} className="flex aspect-[4/3] flex-col justify-between rounded-[1vw] border border-v-line bg-v-card/70 p-[2vw]">
              {partner ? (
                <div inert className="flex h-[5vh] items-center self-start opacity-70">
                  <PartnerLogo partner={partner} size="lg" />
                </div>
              ) : (
                <GrokBuildMark className="h-[5vh] w-auto self-start text-v-fg/70" />
              )}
              <p className="stage-title text-v-fg">{tool}</p>
            </div>
          );
        })}
      </Reveal>
    </SlideShell>
  );
}
