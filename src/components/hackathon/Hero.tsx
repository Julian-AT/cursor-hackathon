import { Button } from "./Button";
import { EVENT, LUMA_URL } from "./event";
import { Card, Container } from "./Section";
import { VenueAscii } from "./VenueAscii";

const FACTS = [
  { value: "Dec 18", label: EVENT.dateLong.split(",")[0] },
  { value: "10:00", label: "Doors open" },
  { value: String(EVENT.seats), label: "Seats" },
  { value: `1–${EVENT.maxTeamSize}`, label: "People per team" },
] as const;

export function Hero() {
  return (
    <section className="pt-14 pb-12 tab:pt-24 tab:pb-16">
      <Container>
        <div className="flex items-center gap-3 text-[13px]">
          <span className="font-medium tracking-[0.08em] uppercase">Cursor Hackathon</span>
          <span aria-hidden="true" className="h-4 w-px bg-c-border-strong" />
          <span className="text-c-sec">
            {EVENT.city} · {EVENT.dateLong}
          </span>
        </div>

        <div className="mt-6 grid gap-8 desk:grid-cols-[1.35fr_1fr] desk:items-end">
          <h1 className="text-[44px] leading-[1.02] tracking-[-0.035em] tab:text-[64px] desk:text-[76px]">
            300 builders.
            <br />
            One day.
            <br />
            Agents that work.
          </h1>
          <div className="flex flex-col gap-6 desk:pb-2">
            <p className="max-w-[440px] text-lg leading-[1.55] tab:text-xl">
              Build AI agents at the {EVENT.venue}.{" "}
              <span className="text-c-sec">
                Business workflows, life sciences, engineering, Web3 and whatever else you can point an agent at.
              </span>
            </p>
            <div className="flex flex-wrap gap-2">
              <Button href={LUMA_URL}>Register on Luma</Button>
              <Button href="/submit" variant="secondary">
                Submit your project
              </Button>
            </div>
          </div>
        </div>

        <Card className="mt-12 overflow-hidden px-3 py-6 tab:mt-16 tab:px-8 tab:py-10">
          <VenueAscii
            src="/hackathon/wu-library-learning-center.jpg"
            aspectRatio={960 / 602}
            label={`ASCII rendering of the ${EVENT.venue} in Vienna`}
          />
          <p className="mt-4 font-mono text-xs text-c-tertiary tab:mt-6">
            {EVENT.venue} — Vienna, rendered in ASCII
          </p>
        </Card>

        <dl className="mt-3 grid grid-cols-2 gap-3 tab:grid-cols-4">
          {FACTS.map((f) => (
            <Card key={f.label} className="px-5 py-4">
              <dt className="text-sm text-c-sec">{f.label}</dt>
              <dd className="mt-1 font-mono text-2xl tracking-[-0.02em]">{f.value}</dd>
            </Card>
          ))}
        </dl>
      </Container>
    </section>
  );
}
