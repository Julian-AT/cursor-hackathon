import { ArrowLink, Button } from "./Button";
import { CREDITS, DOMAINS, EVENT, LUMA_URL, SCHEDULE, SPONSOR_FORM_URL, TICKET_ROLES } from "./event";
import { Card, Lead, Section } from "./Section";

export function About() {
  return (
    <Section id="about">
      <Card className="grid gap-10 p-6 tab:p-10 desk:grid-cols-[1fr_1.1fr] desk:gap-16 desk:p-14">
        <div className="flex flex-col gap-6">
          <Lead title="No pitch decks. No slideware.">Just agents that work.</Lead>
          <p className="max-w-[46ch] font-serif text-[19px] leading-[1.45] text-c-sec">
            AI agents have come a long way. They use tools, organize information and run entire processes on their
            own until the job is done and something of value comes out the other end.
          </p>
          <p className="max-w-[46ch] text-base leading-6 text-c-sec">
            On {EVENT.dateLong}, {EVENT.seats} builders take over the {EVENT.venue} for one day to see how far that
            goes.
          </p>
        </div>
        <div className="flex flex-col gap-3">
          <p className="text-sm text-c-sec">Point an agent at</p>
          <ul className="grid grid-cols-2 gap-2 tab:grid-cols-3">
            {DOMAINS.map((d) => (
              <li key={d} className="rounded-[8px] bg-c-card-3 px-4 py-6 text-[15px]">
                {d}
              </li>
            ))}
          </ul>
          <p className="text-sm text-c-sec">…and whatever else you can point an agent at.</p>
        </div>
      </Card>
    </Section>
  );
}

export function Schedule() {
  return (
    <Section id="schedule">
      <div className="grid gap-8 desk:grid-cols-[1fr_1.4fr] desk:gap-16">
        <div className="flex flex-col gap-4">
          <Lead title="The day.">{EVENT.dateLong}. Networking and good vibes all day long.</Lead>
          <p className="text-sm text-c-sec">Six hours of building, from 12:00 to 18:00.</p>
        </div>
        <ol className="border-t border-c-border">
          {SCHEDULE.map((s) => (
            <li
              key={`${s.time}-${s.label}`}
              className="grid grid-cols-[120px_1fr] items-baseline gap-4 border-b border-c-border py-4 tab:grid-cols-[160px_1fr]"
            >
              <span className="font-mono text-sm text-c-sec">{s.time}</span>
              <span className="flex items-center gap-2.5 text-[17px]">
                {"highlight" in s && s.highlight ? (
                  <span aria-hidden="true" className="size-1.5 rounded-full bg-c-accent" />
                ) : null}
                {s.label}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </Section>
  );
}

export function Credits() {
  return (
    <Section id="credits">
      <div className="flex flex-col gap-8">
        <Lead title="Credits, handed out on-site.">Spend them all. That&apos;s the point.</Lead>
        <ul className="grid grid-cols-2 gap-2 tab:grid-cols-4">
          {CREDITS.map((c) => (
            <li key={c} className="flex h-28 items-center justify-center rounded-[10px] bg-c-card text-xl tracking-[-0.01em]">
              {c}
            </li>
          ))}
        </ul>
      </div>
    </Section>
  );
}

export function Join() {
  return (
    <Section id="join">
      <div className="grid gap-3 desk:grid-cols-2">
        <Card className="flex flex-col justify-between gap-10 p-6 tab:p-10">
          <Lead title={`Solo or teams of up to ${EVENT.maxTeamSize}.`}>
            Come with your crew or form one on-site, but teams are locked once the build starts at 12:00.
          </Lead>
          <p className="font-mono text-sm text-c-sec">teams.lock(&quot;12:00&quot;)</p>
        </Card>
        <Card className="flex flex-col gap-6 p-6 tab:p-10">
          <Lead title="Pick your ticket.">Every ticket is free and needs approval.</Lead>
          <ul className="border-t border-c-border">
            {TICKET_ROLES.map((role) => (
              <li key={role} className="flex items-center justify-between border-b border-c-border py-3.5">
                <span className="text-[17px]">{role}</span>
                <span className="text-sm text-c-sec">Free · Approval required</span>
              </li>
            ))}
          </ul>
          <ArrowLink href={LUMA_URL}>Request to join on Luma</ArrowLink>
        </Card>
      </div>
    </Section>
  );
}

export function Prizes() {
  return (
    <Section id="prizes">
      <Card className="flex flex-col items-start gap-6 p-6 tab:p-10 desk:p-14">
        <p className="max-w-[24ch] font-serif text-[32px] leading-[1.15] italic tab:text-[44px]">
          The winning team gets a flying car.
        </p>
        <Lead title="Just kidding.">Prizes to be revealed soon. More on prizes, partners and judges coming soon.</Lead>
        <ArrowLink href={SPONSOR_FORM_URL}>Sponsor the event</ArrowLink>
      </Card>
    </Section>
  );
}

const FAQ = [
  {
    q: "How do I get a ticket?",
    a: `Request one on Luma as a Hacker, Judge, Mentor or Volunteer. Every ticket is free and needs approval. There are ${EVENT.seats} seats; when they're gone, it's the waitlist.`,
  },
  {
    q: "How big can teams be?",
    a: `Solo or up to ${EVENT.maxTeamSize} people. Come with your crew or form one on-site, but teams are locked once the build starts at 12:00.`,
  },
  {
    q: "What should we build?",
    a: "Agents that work. Business workflows, sure. But also life sciences, biology, chemistry, engineering, Web3 and whatever else you can point an agent at. No pitch decks, no slideware.",
  },
  {
    q: "Which tools can we use?",
    a: "Credits for all Grok models, Cursor, Grok Bot and Mazed are distributed on-site during the event.",
  },
  {
    q: "Where exactly is it?",
    a: `At the ${EVENT.venue} in Vienna. Luma shows the exact address once you register.`,
  },
  {
    q: "How can we sponsor the event?",
    a: "Fill out the sponsor form linked below. More on prizes, partners and judges is coming soon.",
  },
] as const;

export function Faq() {
  return (
    <Section id="faq">
      <div className="grid gap-8 desk:grid-cols-[1fr_1.4fr] desk:gap-16">
        <div className="flex flex-col gap-4">
          <Lead title="Questions.">Answers, straight from the event page.</Lead>
          <ArrowLink href={SPONSOR_FORM_URL}>Sponsor form</ArrowLink>
        </div>
        <div className="border-t border-c-border">
          {FAQ.map((f) => (
            <details key={f.q} className="group border-b border-c-border">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-4 text-[17px] [&::-webkit-details-marker]:hidden">
                {f.q}
                <span aria-hidden="true" className="font-mono text-c-sec transition-transform group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="max-w-[60ch] pb-5 text-base leading-6 text-c-sec">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </Section>
  );
}

export function FinalCta() {
  return (
    <Section className="pb-20 tab:pb-28">
      <div className="flex flex-col items-center gap-6 py-10 text-center tab:py-16">
        <p className="text-[36px] leading-[1.1] tracking-[-0.03em] tab:text-[52px]">{EVENT.seats} seats. That&apos;s it.</p>
        <p className="text-lg text-c-sec">When they&apos;re gone, it&apos;s the waitlist.</p>
        <div className="flex flex-wrap justify-center gap-2">
          <Button href={LUMA_URL}>Register now</Button>
          <Button href="/submit" variant="secondary">
            Submit your project
          </Button>
        </div>
      </div>
    </Section>
  );
}
