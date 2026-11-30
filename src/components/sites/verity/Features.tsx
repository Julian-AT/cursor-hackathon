import Image from "next/image";
import { DispersionBands } from "./DispersionBands";
import { Reveal } from "./Reveal";
import { Eyebrow } from "./SectionHeading";

const SHADER_COLORS = ["#0d0d0f", "#21d2ed", "#0d0d0f"] as const;

const CARDS = [
  {
    title: "Build agents in minutes",
    description: "Describe what you need in plain language. Verity builds the AI agent that does it — no code, no flowcharts.",
    image: "/sites/verity/images/eFYwRAJkNQcJldASYiyyh1BKJPA.png",
    alt: "Verity create-agent form with agent name, description, and a create and deploy button.",
    seed: 748,
  },
  {
    title: "Connect every tool",
    description: "Slack, Gmail, Notion, your CRM. Verity plugs into your stack and moves work where it needs to go.",
    image: "/sites/verity/images/AVdEjuxTZoz2r159FmBSFCeeI.png",
    alt: "Verity connected integrations list showing Slack, GitHub, and Notion connected.",
    seed: 483,
  },
  {
    title: "Run on autopilot",
    description: "Set the trigger and walk away. Your agents run around the clock, without supervision.",
    image: "/sites/verity/images/0zIfzevKe7kX7KexviVpRJVCQ.png",
    alt: "Verity live agents panel showing three running automations with their triggers.",
    seed: 270,
  },
] as const;

function FeatureCard({ card }: { card: (typeof CARDS)[number] }) {
  return (
    <div className="v-border flex h-full flex-col gap-6 rounded-2xl bg-v-card px-3 pt-3 pb-6">
      <div className="relative flex h-[336px] w-full items-center justify-center overflow-hidden rounded-[10px] p-6">
        <div className="absolute inset-0 z-0 [mask-image:linear-gradient(0deg,transparent_0%,#000_50%,transparent_100%)]">
          <div className="absolute inset-px">
            <DispersionBands colors={SHADER_COLORS} seed={card.seed} speed={0.1} lensScale={4.5} />
          </div>
        </div>
        <Image src={card.image} alt={card.alt} width={288} height={288} className="relative z-[1] size-[288px] max-w-none shrink-0 object-cover" />
      </div>
      <div className="flex flex-col gap-1.5 px-3">
        <h3 className="text-xl leading-[1.3] tracking-[-0.02em] text-white">{card.title}</h3>
        <p className="text-base leading-[1.45] text-v-muted">{card.description}</p>
      </div>
    </div>
  );
}

export function Features() {
  return (
    <section id="features" data-framer-name="Features" className="flex flex-col items-center px-6 py-24 desk:px-10">
      <div className="flex w-full max-w-[1120px] flex-col items-center gap-12 tab:gap-16">
        <div className="flex w-full flex-col items-start gap-4">
          <Reveal y={32} delay={0.2}>
            <Eyebrow>What Verity does</Eyebrow>
          </Reveal>
          <Reveal y={32} delay={0.4} className="w-full max-w-[600px]">
            <h2 className="text-[38px] leading-[1.05] tracking-[-0.04em] text-white tab:text-[40px] desk:text-[48px]">
              Three ways Verity <br />
              <span className="text-v-muted">runs your busywork.</span>
            </h2>
          </Reveal>
        </div>
        <div className="flex w-full flex-col gap-4 tab:grid tab:grid-cols-2 desk:grid-cols-3">
          {CARDS.map((card, i) => (
            <Reveal key={card.title} y={32} delay={0.2 + i * 0.2} className="w-full">
              <FeatureCard card={card} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
