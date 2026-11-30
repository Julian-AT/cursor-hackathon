import { FaqItem } from "./FaqItem";
import { Reveal } from "./Reveal";
import { Eyebrow } from "./SectionHeading";

const LEFT = [
  {
    question: "How do I get a ticket?",
    answer:
      "Request one on Luma as a Hacker, Judge, Mentor or Volunteer. Every ticket is free and needs approval. There are 300 seats; when they're gone, it's the waitlist.",
  },
  {
    question: "How big can teams be?",
    answer:
      "Solo or up to 4 people. Come with your crew or form one on-site, but teams are locked once the build starts at 12:00.",
  },
  {
    question: "Where exactly is it?",
    answer: "At the WU Library & Learning Center in Vienna. Luma shows the exact address once you register.",
  },
] as const;

const RIGHT = [
  {
    question: "What should we build?",
    answer:
      "Agents that work. Business workflows, sure. But also life sciences, biology, chemistry, engineering, Web3 and whatever else you can point an agent at.",
  },
  {
    question: "Which tools can we use?",
    answer: "Credits for all Grok models, Cursor, Grok Bot and Mazed are distributed on-site during the event.",
  },
  {
    question: "How can we sponsor the event?",
    answer:
      "Fill out the sponsor form linked in the footer. More on prizes, partners and judges is coming soon.",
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
