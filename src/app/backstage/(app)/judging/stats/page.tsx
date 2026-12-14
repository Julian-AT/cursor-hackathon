import { ArrowLeftIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Figures } from "@/components/dashboard/Figures";
import { Freshness } from "@/components/dashboard/Freshness";
import { AreaTimeline, Bars, type Series } from "@/components/dashboard/insights/Charts";
import { ScoredTeamList } from "@/components/dashboard/judging-stats/ScoredTeamList";
import { PageBody, PageHeader } from "@/components/dashboard/PageHeader";
import { Section } from "@/components/dashboard/Section";
import { Segmented } from "@/components/dashboard/Segmented";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button-variants";
import { requireStaff } from "@/lib/access";
import { getEventState } from "@/lib/event-state";
import { comparisonsRevealed, FIELD_MIN_JUDGES, FIELD_MIN_SCORES, myScoredTeams, myStats, pickRound, statsRounds } from "@/lib/judging/my-stats";
import { roundEvaluations } from "@/lib/judging/queries";
import { minutesLeft } from "@/lib/vienna-time";

export const metadata: Metadata = { title: "My stats" };

const ROUND_LABELS = { track: "Track round", final: "Final" } as const;
const MINE: Series = { key: "mine", label: "You", color: "var(--chart-1)" };
const FIELD: Series = { key: "field", label: "All judges", color: "var(--chart-5)" };
const GATED = `All judges' numbers appear once ${FIELD_MIN_SCORES} final scores from ${FIELD_MIN_JUDGES} judges are in.`;

const signed = (value: number) => `${value >= 0 ? "+" : "−"}${Math.abs(value).toFixed(1)}`;

export default async function MyStatsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const viewer = await requireStaff({ evaluation: ["score"] });
  const [params, state, track, final] = await Promise.all([searchParams, getEventState(), roundEvaluations("track"), roundEvaluations("final")]);
  const finalStarted = state.finalStartedAt !== null;
  const rounds = statsRounds(final.some((e) => e.judgeId === viewer.id) ? ["track", "final"] : ["track"], finalStarted);
  const round = pickRound(params.round, rounds);
  const evaluations = round === "final" ? final : track;
  const scoringOpen = state.judgingOpen && (round === "final") === finalStarted;
  const now = new Date();
  const stats = myStats(evaluations, viewer.id, now, scoringOpen);
  const revealed = comparisonsRevealed(state);
  const teams = myScoredTeams(evaluations, viewer.id, revealed);
  const showField = stats.fieldMean !== null;
  const series = showField ? [MINE, FIELD] : [MINE];

  const paceHint =
    stats.etaMinutes !== null
      ? `${minutesLeft(new Date(now.getTime() + stats.etaMinutes * 60_000), now)} at this pace`
      : stats.assigned === 0
        ? "No teams assigned"
        : stats.open === 0
          ? "All your teams are scored"
          : !scoringOpen
            ? "Scoring is closed"
            : "Finals in the last hour";

  return (
    <>
      <PageHeader
        title="My stats"
        meta={ROUND_LABELS[round]}
        actions={
          <>
            <Freshness seconds={30} renderedAt={now.toISOString()} />
            <Link href="/backstage/judging" className={buttonVariants({ variant: "ghost", size: "sm" })}>
              <ArrowLeftIcon data-icon="inline-start" />
              Your teams
            </Link>
          </>
        }
      />
      <PageBody className="max-w-5xl">
        {rounds.length > 1 ? (
          <Segmented
            label="Round"
            items={rounds.map((r) => ({ href: `/backstage/judging/stats?round=${r}`, label: ROUND_LABELS[r], active: r === round }))}
          />
        ) : null}
        <Figures
          items={[
            { label: "Teams scored", value: stats.assigned ? `${stats.done}/${stats.assigned}` : "–", hint: stats.open ? `${stats.open} still open` : "None open" },
            {
              label: "My average",
              value: stats.mean === null ? "–" : `${stats.mean.toFixed(0)}%`,
              badge:
                stats.mean !== null && stats.fieldMean !== null ? (
                  <Badge variant="outline" className="num">
                    {signed(stats.mean - stats.fieldMean)}
                  </Badge>
                ) : null,
              hint: stats.fieldMean === null ? "All judges' average shows later" : `All judges: ${stats.fieldMean.toFixed(0)}%`,
            },
            { label: "My spread", value: stats.sd === null ? "–" : `±${stats.sd.toFixed(1)}`, hint: "Standard deviation, in points" },
            { label: "My pace", value: stats.perHour ? `${stats.perHour}/h` : "–", hint: paceHint },
          ]}
        />
        {showField ? null : <p className="text-sm text-muted-foreground">{GATED}</p>}
        <div className="grid gap-6 lg:grid-cols-2">
          <Section title="Score distribution" description="Share of final scores in steps of ten, in %.">
            <Bars data={stats.distribution.map((row) => ({ ...row }))} category="range" series={series} empty="No final score yet." />
          </Section>
          <Section title="Criteria" description="Average of each criterion, 1–10.">
            <Bars
              data={stats.criteria.map((row) => ({ ...row }))}
              category="criterion"
              series={series}
              horizontal
              domain={[0, 10]}
              empty="No final score yet."
            />
          </Section>
          <Section title="My finals over time" description="Your final scores, running total.">
            <AreaTimeline data={stats.timeline.map((row) => ({ ...row }))} series={[{ key: "n", label: "Final scores", color: "var(--chart-1)" }]} empty="No final score yet." />
          </Section>
          <Section
            title="Scored teams"
            meta={teams.length}
            description={revealed ? "Your score against the average of the team's other judges." : "How you compare per team shows once judging is closed."}
            contentClassName="flex flex-1 flex-col"
          >
            <ScoredTeamList teams={teams} />
          </Section>
        </div>
      </PageBody>
    </>
  );
}
