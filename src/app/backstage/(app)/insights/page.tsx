import type { Metadata } from "next";
import { AuditList } from "@/components/dashboard/AuditList";
import { EmptyLine } from "@/components/dashboard/EmptyLine";
import { Figures } from "@/components/dashboard/Figures";
import { Freshness } from "@/components/dashboard/Freshness";
import { AreaTimeline, Bars } from "@/components/dashboard/insights/Charts";
import { PageBody, PageHeader } from "@/components/dashboard/PageHeader";
import { Section } from "@/components/dashboard/Section";
import { HelpStatsCard } from "@/components/dashboard/help/HelpStatsCard";
import { RepoInsights } from "@/components/dashboard/participants/RepoInsights";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { can, requireStaff } from "@/lib/access";
import { recentAudit } from "@/lib/admin/queries";
import { submissionDeadline } from "@/lib/event-state";
import { actionLabel } from "@/lib/audit-actions";
import { loadRepoInsights } from "@/lib/github-facts";
import { helpStatRequests } from "@/lib/help/queries";
import { helpStats } from "@/lib/help/stats";
import { analysisSummary, analysisTimeline } from "@/lib/insights/analysis";
import { criterionAverages, evaluationStates, scoreHistogram } from "@/lib/insights/judging";
import { analysisRuns, auditTimes, insightTeams } from "@/lib/insights/queries";
import { analysisOutcomes, averageTeamSize, handInTimeline, statusByTrack, teamSizes } from "@/lib/insights/submissions";
import { countBy, median, timeline } from "@/lib/insights/time";
import { loadJudgingBoard } from "@/lib/judging/board";
import { scorePercent } from "@/lib/judging/criteria";
import { JUDGES_PER_TEAM, SPREAD_LIMIT } from "@/lib/judging/progress";
import { EVENT_START } from "@/lib/site";
import { TRACK_TITLES, trackShort } from "@/lib/tracks";

export const metadata: Metadata = { title: "Insights" };

/**
 * Scores, judge leniency and the audit log (with emails) are for admins; repos link to team pages, so they need
 * `submission: read`; every staff member sees the rest.
 */
const TABS = [
  { id: "submissions", label: "Submissions", need: null },
  { id: "judging", label: "Judging", need: "admin" },
  { id: "repos", label: "Repos", need: "submissions" },
  { id: "help", label: "Help", need: null },
  { id: "analysis", label: "AI analysis", need: null },
  { id: "activity", label: "Activity", need: "admin" },
] as const;
type Tab = (typeof TABS)[number]["id"];

const pct = (part: number, whole: number) => (whole > 0 ? `${Math.round((part / whole) * 100)}%` : "–");

export default async function InsightsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const viewer = await requireStaff();
  const admin = can(viewer, { evaluation: ["manage"] });
  const readsTeams = can(viewer, { submission: ["read"] });
  const teamsList = can(viewer, { team: ["read"] }) ? "/backstage/admin/submissions" : null;
  const visible = TABS.filter((t) => t.need === null || (t.need === "admin" ? admin : readsTeams));
  const params = await searchParams;
  const tab: Tab = visible.find((t) => t.id === params.tab)?.id ?? "submissions";
  const now = new Date();

  return (
    <>
      <PageHeader
        title="Insights"
        meta="Live numbers from the event"
        actions={<Freshness seconds={30} renderedAt={now.toISOString()} />}
        tabs={visible.map((t) => ({ href: t.id === "submissions" ? "/backstage/insights" : `/backstage/insights?tab=${t.id}`, label: t.label, active: t.id === tab }))}
      />
      <PageBody>
        {tab === "submissions" ? <SubmissionsTab teamsList={teamsList} /> : null}
        {tab === "judging" ? <JudgingTab now={now} /> : null}
        {tab === "repos" ? <RepoInsights data={await loadRepoInsights(now)} canRefresh={admin} /> : null}
        {tab === "help" ? <HelpStatsCard stats={helpStats(await helpStatRequests(), now)} /> : null}
        {tab === "analysis" ? <AnalysisTab teamsList={teamsList} /> : null}
        {tab === "activity" ? <ActivityTab now={now} /> : null}
      </PageBody>
    </>
  );
}

/** `teamsList` is the Teams page for roles that may open it; without it the figures have no links. */
async function SubmissionsTab({ teamsList }: { teamsList: string | null }) {
  const teams = await insightTeams();
  const handedIn = teams.filter((team) => team.status === "submitted").length;
  const drafts = teams.length - handedIn;
  const average = averageTeamSize(teams);
  const sizes = teamSizes(teams);
  const people = teams.reduce((sum, team) => sum + 1 + Math.min(3, team.teammates), 0);
  const { points, deadlineLabel } = handInTimeline(teams, new Date(await submissionDeadline()), new Date(EVENT_START));

  return (
    <>
      <Figures
        items={[
          { label: "Teams started", value: teams.length, href: teamsList ?? undefined, hint: `${people} builders in total` },
          {
            label: "Handed in",
            value: handedIn,
            href: teamsList ? `${teamsList}?status=submitted` : undefined,
            badge: <Badge variant="outline">{pct(handedIn, teams.length)}</Badge>,
            hint: "of the teams that started",
          },
          { label: "Drafts", value: drafts, href: teamsList ? `${teamsList}?status=draft` : undefined, hint: "Started, not handed in" },
          {
            label: "Team size",
            value: average === null ? "–" : average.toFixed(1),
            hint: `${sizes[0].teams} solo · ${sizes[3].teams} of four`,
          },
        ]}
      />
      <Section title="Hand-ins over time" description="Teams started and handed in, running total, in event time.">
        <AreaTimeline
          data={points.map((point) => ({ ...point }))}
          series={[
            { key: "started", label: "Started", color: "var(--chart-2)" },
            { key: "handedIn", label: "Handed in", color: "var(--chart-1)" },
          ]}
          marker={deadlineLabel ? { x: deadlineLabel, label: "Deadline" } : null}
          empty="No team has started yet."
          className="h-72"
        />
      </Section>
      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="By track" description="Handed in and drafts per track.">
          <Bars
            data={statusByTrack(teams).map((row) => ({ ...row }))}
            category="track"
            series={[
              { key: "handedIn", label: "Handed in", color: "var(--chart-1)" },
              { key: "draft", label: "Draft", color: "var(--chart-5)" },
            ]}
            stacked
            empty="No team has started yet."
          />
        </Section>
        <Section title="Team size" description="People per team, the submitter included.">
          <Bars data={sizes.map((row) => ({ ...row }))} category="size" series={[{ key: "teams", label: "Teams", color: "var(--chart-3)" }]} empty="No team has started yet." />
        </Section>
      </div>
    </>
  );
}

async function JudgingTab({ now }: { now: Date }) {
  const board = await loadJudgingBoard(now);
  const evaluations = board.trackEvaluations;
  const finals = evaluations.filter((e) => e.status === "final");
  const percents = finals.flatMap((e) => scorePercent(e.scores) ?? []);
  const medianScore = median(percents);
  const fullyJudged = board.teams.filter((team) => board.cover.get(team.id)?.full).length;
  const farApart = board.teams.filter((team) => board.cover.get(team.id)?.farApart);
  const activeJudges = board.judges.filter((judge) => (board.stats.get(judge.id)?.done ?? 0) > 0).length;
  const judgeName = new Map(board.judges.map((judge) => [judge.id, judge.name || judge.email]));
  const statesByTrack = TRACK_TITLES.map((track) => {
    const inTrack = evaluations.filter((e) => e.track === track);
    return { track: trackShort(track), ...Object.fromEntries(evaluationStates(inTrack).map((s) => [s.state, s.n])) };
  });
  const judgeRows = board.judges
    .map((judge) => ({ id: judge.id, name: judgeName.get(judge.id) ?? "", stats: board.stats.get(judge.id) }))
    .filter((row) => row.stats && row.stats.assigned > 0)
    .sort((a, b) => (b.stats?.vsAll ?? -Infinity) - (a.stats?.vsAll ?? -Infinity));

  return (
    <>
      <Figures
        items={[
          {
            label: "Scores final",
            value: `${finals.length}/${evaluations.length}`,
            href: "/backstage/admin/judging",
            badge: <Badge variant="outline">{pct(finals.length, evaluations.length)}</Badge>,
            hint: board.state.judgingOpen ? "Judging is open" : "Judging is closed",
          },
          {
            label: "Teams fully judged",
            value: `${fullyJudged}/${board.teams.length}`,
            href: "/backstage/admin/judging?tab=ranking",
            hint: `${JUDGES_PER_TEAM} final scores each`,
          },
          { label: "Median score", value: medianScore === null ? "–" : `${medianScore.toFixed(0)}%`, hint: `over ${finals.length} final scores` },
          {
            label: "Scores far apart",
            value: farApart.length,
            alert: farApart.length > 0,
            href: "/backstage/admin/judging?tab=ranking",
            hint: `${activeJudges} of ${board.judges.length} judges have scored`,
          },
        ]}
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Progress per track" description="Every assignment: final, saved as draft, or not started.">
          <Bars
            data={statesByTrack}
            category="track"
            series={[
              { key: "final", label: "Final", color: "var(--chart-1)" },
              { key: "draft", label: "Draft", color: "var(--chart-4)" },
              { key: "assigned", label: "Not started", color: "var(--chart-5)" },
            ]}
            stacked
            empty="No judge is assigned yet."
          />
        </Section>
        <Section title="Finalized over time" description="Final scores, running total.">
          <AreaTimeline
            data={timeline(
              finals.flatMap((e) => (e.finalizedAt ? [e.finalizedAt] : [])),
              "cumulative",
            ).map((row) => ({ ...row }))}
            series={[{ key: "n", label: "Final scores", color: "var(--chart-1)" }]}
            empty="No final score yet."
          />
        </Section>
        <Section title="Score distribution" description="Final weighted scores, in steps of ten.">
          <Bars data={scoreHistogram(evaluations).map((row) => ({ ...row }))} category="range" series={[{ key: "scores", label: "Scores", color: "var(--chart-1)" }]} empty="No final score yet." />
        </Section>
        <Section title="Criteria" description="Average of each criterion, 1–10, over the final scores.">
          <Bars
            data={criterionAverages(evaluations).map((row) => ({ criterion: row.criterion, average: row.average }))}
            category="criterion"
            series={[{ key: "average", label: "Average", color: "var(--chart-3)" }]}
            horizontal
            domain={[0, 10]}
            empty="No final score yet."
          />
        </Section>
      </div>
      <Section title="Judges" meta={judgeRows.length} description="Load and leniency: each judge's mean against everyone's, most generous first.">
        {judgeRows.length === 0 ? (
          <EmptyLine>No judge has an assignment yet.</EmptyLine>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Judge</TableHead>
                <TableHead className="text-right md:w-48 md:text-left">Done</TableHead>
                <TableHead className="text-right">Mean</TableHead>
                <TableHead className="text-right">vs. all</TableHead>
                <TableHead className="hidden text-right md:table-cell">Spread</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {judgeRows.map(({ id, name, stats }) => (
                <TableRow key={id}>
                  <TableCell className="max-w-32 truncate font-medium sm:max-w-none">{name}</TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-2 md:justify-start">
                      <Progress value={stats && stats.assigned ? (stats.done / stats.assigned) * 100 : 0} className="hidden w-24 md:flex" aria-label={`${name} progress`} />
                      <span className="num text-muted-foreground">
                        {stats?.done}/{stats?.assigned}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="num text-right">{stats?.mean === null || stats?.mean === undefined ? "–" : `${stats.mean.toFixed(0)}%`}</TableCell>
                  <TableCell className="num text-right">
                    {stats?.vsAll === null || stats?.vsAll === undefined ? (
                      "–"
                    ) : (
                      <Badge variant={Math.abs(stats.vsAll) >= 10 ? "destructive" : "outline"}>
                        {stats.vsAll > 0 ? "+" : ""}
                        {stats.vsAll.toFixed(0)}
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="num hidden text-right text-muted-foreground md:table-cell">{stats?.sd === null || stats?.sd === undefined ? "–" : `±${stats.sd.toFixed(0)}`}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Section>
      {farApart.length > 0 ? (
        <Section title="Scores far apart" meta={farApart.length} description={`Teams whose judges are more than ${SPREAD_LIMIT} points apart: worth a third judge.`}>
          <Table>
            <TableBody>
              {farApart.map((team) => (
                <TableRow key={team.id}>
                  <TableCell className="max-w-36 truncate font-medium sm:max-w-none">{team.name ?? "Untitled"}</TableCell>
                  <TableCell className="text-muted-foreground">{trackShort(team.track)}</TableCell>
                  <TableCell className="num text-right">{board.cover.get(team.id)?.spread?.toFixed(0)} points</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Section>
      ) : null}
    </>
  );
}

async function AnalysisTab({ teamsList }: { teamsList: string | null }) {
  const [runs, teams] = await Promise.all([analysisRuns(), insightTeams()]);
  const summary = analysisSummary(runs);
  const failureRate = summary.failureRate;
  return (
    <>
      <Figures
        items={[
          { label: "Analyses run", value: summary.total, hint: summary.running ? `${summary.running} running now` : "One per repo hand-in or switch" },
          {
            label: "Failure rate",
            value: failureRate === null ? "–" : `${Math.round(failureRate * 100)}%`,
            alert: failureRate !== null && failureRate > 0.2,
            href: teamsList ? `${teamsList}?flag=analysis-failed` : undefined,
            hint: `${summary.failed} failed · ${summary.ready} ready`,
          },
          { label: "Median time", value: summary.medianSeconds === null ? "–" : `${Math.round(summary.medianSeconds)} s`, hint: "From start to questions" },
          { label: "Tokens", value: new Intl.NumberFormat("en", { notation: "compact" }).format(summary.tokens), hint: "Spent on repo analysis" },
        ]}
      />
      <Section title="Runs over time" description="Repo analyses started, by outcome.">
        <Bars
          data={analysisTimeline(runs).map((row) => ({ ...row }))}
          category="label"
          series={[
            { key: "ready", label: "Ready", color: "var(--chart-1)" },
            { key: "failed", label: "Failed", color: "var(--destructive)" },
          ]}
          stacked
          empty="No analysis has run yet."
        />
      </Section>
      <Section title="Per team" description="Each team's current analysis. General questions: the AI was skipped or off.">
        <Bars
          data={analysisOutcomes(teams).map((row) => ({ ...row }))}
          category="state"
          series={[{ key: "teams", label: "Teams", color: "var(--chart-1)" }]}
          horizontal
          empty="No team has started yet."
        />
      </Section>
    </>
  );
}

async function ActivityTab({ now }: { now: Date }) {
  const [times, latest] = await Promise.all([auditTimes(), recentAudit({ limit: 50 })]);
  const byAction = countBy(times.map((entry) => entry.action)).slice(0, 8);
  const lastHour = times.filter((entry) => now.getTime() - entry.createdAt.getTime() < 3_600_000).length;
  return (
    <>
      <Figures
        items={[
          { label: "Changes", value: times.length, hint: "Every admin and judging action" },
          { label: "Last hour", value: lastHour, hint: "Changes in the last 60 minutes" },
          { label: "Most frequent", value: byAction[0] ? byAction[0].n : "–", hint: byAction[0] ? actionLabel(byAction[0].key) : "Nothing yet" },
          { label: "Kinds of change", value: new Set(times.map((entry) => entry.action)).size, hint: "Distinct actions" },
        ]}
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Changes over time" description="Audit entries per time step.">
          <AreaTimeline
            data={timeline(
              times.map((entry) => entry.createdAt),
              "per-bucket",
            ).map((row) => ({ ...row }))}
            series={[{ key: "n", label: "Changes", color: "var(--chart-1)" }]}
            empty="No change yet."
          />
        </Section>
        <Section title="By action" description="The eight most frequent kinds of change.">
          <Bars data={byAction.map((row) => ({ action: actionLabel(row.key), n: row.n }))} category="action" series={[{ key: "n", label: "Changes", color: "var(--chart-1)" }]} horizontal empty="No change yet." />
        </Section>
      </div>
      <Section title="Latest changes" meta={latest.length} description="Who changed what, newest first.">
        <AuditList entries={latest} linkTargets />
      </Section>
    </>
  );
}
