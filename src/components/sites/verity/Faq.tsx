import { FaqItem } from "./FaqItem";
import { Reveal } from "./Reveal";
import { Eyebrow } from "./SectionHeading";

const LEFT = [
  {
    question: "How is Verity different from a general AI tool?",
    answer:
      "Verity is built for team operations — with agent workflows, run tracking, and integrations built in. General AI tools answer questions. Verity does the work.",
  },
  {
    question: "How much can my team automate?",
    answer:
      "Pro and Teams plans are unlimited. Starter includes 500 runs per month — enough to see the difference immediately.",
  },
  {
    question: "Can I cancel anytime?",
    answer: "Absolutely. No contracts, no cancellation fees. Cancel or downgrade whenever you want.",
  },
] as const;

const RIGHT = [
  {
    question: "Will it actually adapt to how we work?",
    answer:
      "That's the point. Verity learns your team's processes and patterns, so every agent runs the way you'd do it yourself.",
  },
  {
    question: "What kind of workflows does Verity support?",
    answer:
      "Operations, reporting, lead handoff, onboarding, support triage, and more. New workflow types are added regularly.",
  },
  {
    question: "Is my data private?",
    answer:
      "Yes. Everything is fully encrypted and never shared with third parties or used to train models. Your data is yours — always.",
  },
] as const;

export function Faq() {
  return (
    <section id="faq" data-framer-name="FAQ" className="flex scroll-mt-10 flex-col items-center px-6 py-24 desk:px-10">
      <div className="flex w-full max-w-[1120px] flex-col gap-12 tab:gap-16">
        <div className="flex flex-col items-start gap-3">
          <Reveal y={32} delay={0.2}>
            <Eyebrow>FAQ</Eyebrow>
          </Reveal>
          <Reveal y={40} delay={0.4} duration={1} ease="tween" className="w-full max-w-[650px]">
            <h2 className="text-[38px] leading-[1.05] tracking-[-0.04em] text-white tab:text-[40px] desk:text-[48px]">
              You have questions. <br />
              <span className="text-v-muted">We have answers.</span>
            </h2>
          </Reveal>
        </div>
        <Reveal y={40} delay={0.2} threshold={0}>
          <div className="flex flex-col items-start gap-4 tab:flex-row">
            {[LEFT, RIGHT].map((column) => (
              <div key={column[0].question} className="flex w-full flex-col gap-4 tab:flex-1">
                {column.map((item) => (
                  <FaqItem key={item.question} question={item.question} answer={item.answer} />
                ))}
              </div>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
