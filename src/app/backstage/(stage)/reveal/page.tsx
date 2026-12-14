import type { Metadata } from "next";
import { RevealStage } from "@/components/dashboard/RevealStage";
import { requireStaff } from "@/lib/access";
import { currentResults } from "@/lib/judging/board";
import { resultsFingerprint, revealSteps } from "@/lib/judging/results";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = { title: "Reveal" };

/** The staged reveal: the published winners if they are live, otherwise exactly what publishing would show. */
export default async function RevealPage() {
  await requireStaff({ results: ["publish"] });
  const { state, results, ready, teams } = await currentResults();
  const steps = revealSteps(state.results ?? results);
  const byId = new Map(teams.map((team) => [team.id, team]));
  const finalists = state.finalists.flatMap((id) => {
    const team = byId.get(id);
    return team ? [{ submissionId: team.id, name: team.name ?? "Untitled", track: team.track }] : [];
  });
  const shown = steps.flatMap((step) => (step.kind === "track" ? step.winners : step.teams));
  const pitches = Object.fromEntries(shown.flatMap((team) => {
    const pitch = byId.get(team.submissionId)?.pitch;
    return pitch ? [[team.submissionId, pitch]] : [];
  }));
  return (
    <RevealStage
      steps={steps}
      published={state.results !== null}
      prizes={state.prizes}
      fingerprint={resultsFingerprint(results)}
      blocker={ready.blocker}
      missing={ready.summary}
      finalists={finalists}
      pitches={pitches}
      host={new URL(SITE_URL).host}
    />
  );
}
