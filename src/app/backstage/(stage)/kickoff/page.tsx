import type { Metadata } from "next";
import { buildStartOf } from "@/components/stage/kickoff/countdown";
import { KickoffDeck } from "@/components/stage/kickoff/KickoffDeck";
import { requireStaff } from "@/lib/access";
import { effectiveDeadline } from "@/lib/event-settings";
import { getEventState } from "@/lib/event-state";
import { DEFAULT_RUN_OF_SHOW } from "@/lib/schedule";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = { title: "Kickoff deck" };

function slideFromParam(raw: string | string[] | undefined): number {
  const value = Number(Array.isArray(raw) ? raw[0] : raw);
  return Number.isInteger(value) && value > 0 ? value - 1 : 0;
}

/** The projector deck that opens the day: welcome, partners, challenges, schedule, rules, judging, and a countdown to the build. */
export default async function KickoffDeckPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireStaff({ results: ["publish"] });
  const [state, params] = await Promise.all([getEventState(), searchParams]);

  return (
    <KickoffDeck
      initialSlide={slideFromParam(params.slide)}
      host={new URL(SITE_URL).host}
      buildStart={buildStartOf(state.runOfShow ?? DEFAULT_RUN_OF_SHOW)}
      deadline={effectiveDeadline(state.deadlineOverride)}
      exitHref="/backstage"
    />
  );
}
