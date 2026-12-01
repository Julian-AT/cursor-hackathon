import { FaqItem } from "./FaqItem";
import { Reveal } from "./Reveal";
import { Section } from "./Section";
import { SectionHeading } from "./SectionHeading";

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
    <Section id="faq">
      <SectionHeading eyebrow="FAQ" title="Questions." subtitle="Answers, straight from the event page." />
      <Reveal y={16} delay={0.15} duration={1} ease="tween" threshold={0}>
        <div className="grid items-start gap-3 tab:grid-cols-2">
          {[LEFT, RIGHT].map((column) => (
            <div key={column[0].question} className="flex flex-col gap-3">
              {column.map((item) => (
                <FaqItem key={item.question} question={item.question} answer={item.answer} />
              ))}
            </div>
          ))}
        </div>
      </Reveal>
    </Section>
  );
}
