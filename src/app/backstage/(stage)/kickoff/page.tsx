import type { Metadata } from "next";
import { KickoffDeck } from "@/components/stage/kickoff/KickoffDeck";
import { requireStaff } from "@/lib/access";
import { effectiveDeadline } from "@/lib/event-settings";
import { getEventState } from "@/lib/event-state";
import { KICKOFF_START, SITE_URL } from "@/lib/site";

export const metadata: Metadata = { title: "Kickoff deck" };

function slideFromParam(raw: string | string[] | undefined): number {
  const value = Number(Array.isArray(raw) ? raw[0] : raw);
  return Number.isInteger(value) && value > 0 ? value - 1 : 0;
}

/** The projector deck that opens the day: welcome, partners, challenges, schedule, rules, judging, and a countdown to the kickoff. */
export default async function KickoffDeckPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireStaff({ results: ["publish"] });
  const [state, params] = await Promise.all([getEventState(), searchParams]);

  return (
    <KickoffDeck
      initialSlide={slideFromParam(params.slide)}
      host={new URL(SITE_URL).host}
      kickoffAt={KICKOFF_START}
      homeHref="/"
      deadline={effectiveDeadline(state.deadlineOverride)}
      exitHref="/backstage"
    />
  );
}
