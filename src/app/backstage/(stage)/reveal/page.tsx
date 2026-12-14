import type { Metadata } from "next";
import { RevealStage } from "@/components/dashboard/RevealStage";
import { requireStaff } from "@/lib/access";
import { currentResults } from "@/lib/judging/board";
import { resultsFingerprint, revealSteps } from "@/lib/judging/results";

export const metadata: Metadata = { title: "Reveal" };

/** The staged reveal: the published winners if they are live, otherwise exactly what publishing would show. */
export default async function RevealPage() {
  await requireStaff({ results: ["publish"] });
  const { state, results, ready } = await currentResults();
  return (
    <RevealStage
      steps={revealSteps(state.results ?? results)}
      published={state.results !== null}
      prizes={state.prizes}
      fingerprint={resultsFingerprint(results)}
      blocker={ready.blocker}
      missing={ready.summary}
    />
  );
}
