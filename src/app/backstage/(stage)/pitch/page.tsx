import type { Metadata } from "next";
import { PitchDeck } from "@/components/stage/pitch/PitchDeck";
import { pitchSecondsFromParam } from "@/components/stage/pitch/timer";
import type { PitchFinalist } from "@/components/stage/pitch/types";
import { requireStaff } from "@/lib/access";
import { getEventState } from "@/lib/event-state";
import { submittedTeams } from "@/lib/judging/queries";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = { title: "Pitch deck" };

const FINAL_TAB = "/backstage/admin/judging?tab=final";

function slideFromParam(raw: string | string[] | undefined): number {
  const value = Number(Array.isArray(raw) ? raw[0] : raw);
  return Number.isInteger(value) && value > 0 ? value - 1 : 0;
}

/** The projector deck for the final pitches, in the MC sheet's pitch order. `?minutes=` sets the pitch length. */
export default async function PitchDeckPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireStaff({ results: ["publish"] });
  const [state, teams, params] = await Promise.all([getEventState(), submittedTeams(), searchParams]);
  const byId = new Map(teams.map((team) => [team.id, team]));
  const finalists: PitchFinalist[] = state.finalists
    .map((id) => byId.get(id))
    .filter((team) => team !== undefined)
    .map((team) => ({
      id: team.id,
      name: team.name ?? team.repoFullName.split("/").pop() ?? "Untitled",
      pitch: team.pitch,
      track: team.track,
      members: [team.submitterLogin, ...team.teammates],
    }));

  return (
    <PitchDeck
      finalists={finalists}
      durationSeconds={pitchSecondsFromParam(params.minutes)}
      initialSlide={slideFromParam(params.slide)}
      host={new URL(SITE_URL).host}
      finalTab={FINAL_TAB}
    />
  );
}
