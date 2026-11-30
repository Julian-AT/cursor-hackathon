import { cn } from "@/lib/utils";
import { Reveal } from "./Reveal";
import { Eyebrow } from "./SectionHeading";

const STEPS = [
  {
    time: "10:00",
    title: "Doors open",
    description: "Come with your crew or form one on-site. Teams are locked once the build starts.",
    offset: "tab:pb-12",
  },
  {
    time: "12:00–18:00",
    title: "Build",
    description: "Six hours to build agents that work, with on-site credits for Grok, Cursor, Grok Bot and Mazed.",
    offset: "tab:pt-12",
  },
  {
    time: "18:00–21:30",
    title: "Judging, demos, winners",
    description: "Judging and food, winners announced and demos at 20:00, then networking until 21:30.",
    offset: "tab:pb-12",
  },
] as const;

export function HowItWorks() {
  return (
    <section id="how-it-works" data-framer-name="How It Works" className="flex flex-col items-center px-6 py-24 desk:px-10">
      <div className="flex w-full max-w-[1120px] flex-col items-center gap-12 tab:gap-16">
        <div className="flex w-full flex-col items-center gap-3">
          <Eyebrow>The day · Friday, December 18</Eyebrow>
          <h2 className="w-full max-w-[650px] text-center text-[38px] leading-[1.05] tracking-[-0.04em] text-white tab:text-[40px] desk:text-[48px]">
            From doors open <br />
            <span className="text-v-muted">to demos in one day.</span>
          </h2>
        </div>
        <div className="grid w-full max-w-[900px] grid-cols-1 gap-4 tab:grid-cols-3">
          {STEPS.map((step, i) => (
            <Reveal key={step.title} y={32} delay={0.2 + i * 0.2} className={cn("flex self-start", step.offset)}>
              <div className="v-border flex h-[300px] w-full flex-col items-start justify-between overflow-clip rounded-2xl bg-v-card p-6 tab:h-[320px]">
                <p className="max-w-[95%] text-lg leading-[1.4] text-v-accent">{step.time}</p>
                <div className="flex w-full flex-col gap-1.5">
                  <h3 className="text-xl leading-[1.3] tracking-[-0.02em] text-white">{step.title}</h3>
                  <p className="max-w-[95%] text-base leading-[1.45] text-v-muted">{step.description}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
