import { Add01Icon } from "@hugeicons/core-free-icons";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Icon } from "./Icon";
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
    answer: "Credits for all Grok models, Grok Build, Grok Bot and Mazed are distributed on-site during the event.",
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
      <Reveal y={24} scale={0.98} blur={6} delay={0.1} duration={1.3} ease="tween" threshold={0} stagger={0.07} targets="[data-slot=accordion-item]">
        <div className="grid items-start gap-3 tab:grid-cols-2">
          {[LEFT, RIGHT].map((column) => (
            <Accordion key={column[0].question} multiple className="gap-3">
              {column.map((item) => (
                <AccordionItem
                  key={item.question}
                  value={item.question}
                  className="v-border rounded-[10px] bg-v-card px-5 transition-colors duration-150 not-last:border-b-0 hover:bg-v-card-2 data-open:bg-v-card-2"
                >
                  <AccordionTrigger className="cursor-pointer items-center gap-5 py-5 text-base font-normal text-v-fg hover:no-underline **:data-[slot=accordion-trigger-icon]:hidden">
                    <h3 className="flex-1">{item.question}</h3>
                    <span className="flex-none text-v-muted transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-aria-expanded/accordion-trigger:rotate-45">
                      <Icon icon={Add01Icon} size={18} />
                    </span>
                  </AccordionTrigger>
                  <AccordionContent className="pr-8 pb-5">
                    <p className="text-sm leading-[1.6] text-v-muted">{item.answer}</p>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          ))}
        </div>
      </Reveal>
    </Section>
  );
}
