import type { Metadata } from "next";
import { Freshness } from "@/components/dashboard/Freshness";
import { FinalTab } from "@/components/dashboard/judging/FinalTab";
import { PhaseControl } from "@/components/dashboard/judging/PhaseControl";
import { ProgressTab } from "@/components/dashboard/judging/ProgressTab";
import { RankingTab } from "@/components/dashboard/judging/RankingTab";
import { PageBody, PageHeader } from "@/components/dashboard/PageHeader";
import { Progress } from "@/components/ui/progress";
import { requireStaff } from "@/lib/access";
import { loadJudgingBoard } from "@/lib/judging/board";
import { eventPhase } from "@/lib/phase";

export const metadata: Metadata = { title: "Judging" };

const TABS = [
  { id: "progress", label: "Progress" },
  { id: "ranking", label: "Ranking" },
  { id: "final", label: "Final" },
] as const;
type Tab = (typeof TABS)[number]["id"];

export default async function JudgingPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireStaff({ evaluation: ["manage"] });
  const params = await searchParams;
  const tab: Tab = TABS.find((t) => t.id === params.tab)?.id ?? "progress";
  const board = await loadJudgingBoard();
  const { state, trackEvaluations, teams, cover, now } = board;
  const finals = trackEvaluations.filter((e) => e.status === "final").length;
  const full = teams.filter((team) => cover.get(team.id)?.full).length;

  return (
    <>
      <PageHeader
        title="Judging"
        meta={`${eventPhase(state, now).label} · ${finals}/${trackEvaluations.length} scores · ${full}/${teams.length} teams done`}
        actions={
          <>
            <Freshness seconds={15} renderedAt={now.toISOString()} />
            <PhaseControl next={board.next} canReopen={board.canReopen} />
          </>
        }
        tabs={TABS.map((t) => ({ href: `/backstage/admin/judging${t.id === "progress" ? "" : `?tab=${t.id}`}`, label: t.label, active: tab === t.id }))}
      />
      <Progress value={trackEvaluations.length ? (finals / trackEvaluations.length) * 100 : 0} aria-label={`${finals} of ${trackEvaluations.length} track scores final`} />
      <PageBody>
        {tab === "progress" ? <ProgressTab board={board} view={params.view === "judges" ? "judges" : "teams"} /> : null}
        {tab === "ranking" ? <RankingTab board={board} /> : null}
        {tab === "final" ? <FinalTab board={board} /> : null}
      </PageBody>
    </>
  );
}
