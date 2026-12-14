import { DownloadIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { resetTrackRound } from "@/app/backstage/(app)/admin/judging/actions";
import { ConfirmDialog } from "@/components/dashboard/Actions";
import { EmptyLine } from "@/components/dashboard/EmptyLine";
import { Figures } from "@/components/dashboard/Figures";
import { AssignForm, DistributeForm } from "@/components/dashboard/JudgingAdmin";
import { Section } from "@/components/dashboard/Section";
import { Segmented } from "@/components/dashboard/Segmented";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button-variants";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { JudgingBoard } from "@/lib/judging/board";
import { scorePercent } from "@/lib/judging/criteria";
import { IDLE_MINUTES, JUDGES_PER_TEAM, SPREAD_LIMIT } from "@/lib/judging/progress";
import { trackShort } from "@/lib/tracks";
import { clockVienna, relativeVienna } from "@/lib/vienna-time";
import { JudgeChip } from "./JudgeChip";
import { PresenceToggle, ReleaseButton } from "./JudgeControls";

/** Judges' results are wanted on stage at 20:00. */
const TARGET = new Date("2026-12-18T20:00:00+01:00");

function percent(value: number | null): string {
  return value === null ? "—" : `${value.toFixed(0)}%`;
}

function pct(part: number, whole: number): string {
  return whole > 0 ? `${Math.round((part / whole) * 100)}%` : "—";
}

function Check({ label, detail, children }: { label: string; detail?: ReactNode; children: ReactNode }) {
  return (
    <li className="flex min-h-11 items-center justify-between gap-4 py-2">
      <span className="min-w-0">
        {label}
        {detail ? <span className="block text-muted-foreground">{detail}</span> : null}
      </span>
      {children}
    </li>
  );
}

export function ProgressTab({ board, view }: { board: JudgingBoard; view: "teams" | "judges" }) {
  const { state, judges, teams, cover, trackEvaluations, preflight, pace, now } = board;
  const judgeName = new Map(judges.map((judge) => [judge.id, judge.name || judge.email]));
  const teamName = new Map(teams.map((team) => [team.id, team.name ?? "Untitled"]));
  const present = state.presentJudges;
  const finals = trackEvaluations.filter((e) => e.status === "final").length;
  const full = teams.filter((team) => cover.get(team.id)?.full).length;
  const live = state.judgingOpen && !state.finalStartedAt;
  const late = pace.eta !== null && pace.eta > TARGET;

  return (
    <>
      <Figures
        items={[
          {
            label: "Scores final",
            value: `${finals}/${trackEvaluations.length}`,
            badge: <Badge variant="outline">{pct(finals, trackEvaluations.length)}</Badge>,
            hint: state.judgingOpen ? "Judging is open" : "Judging is closed",
          },
          {
            label: "Teams fully judged",
            value: `${full}/${teams.length}`,
            badge: <Badge variant="outline">{pct(full, teams.length)}</Badge>,
            hint: `${JUDGES_PER_TEAM} judges each`,
          },
          {
            label: present.length ? "Judges present" : "Judges",
            value: present.length ? `${present.length}/${judges.length}` : judges.length,
            hint: present.length ? "Distribute uses these" : "Tick who's here under By judge",
          },
          live
            ? {
                label: "Done about",
                value: pace.eta ? clockVienna(pace.eta) : "—",
                alert: late,
                badge: late ? <Badge variant="destructive">Late</Badge> : null,
                hint: `${pace.remaining} open · ${pace.perMinute.toFixed(1)}/min · stage at 20:00`,
              }
            : { label: "Still open", value: pace.remaining, hint: "Assigned, not final" },
        ]}
      />

      {!state.judgingOpen && !state.finalStartedAt ? (
        <Section title="Preflight" description="Check these before you open judging.">
          <ul className="divide-y divide-border text-sm">
            <Check
              label={`${preflight.capacity.judges} ${present.length ? "present " : ""}judges can review about ${preflight.capacity.possible} teams`}
              detail={`${JUDGES_PER_TEAM} per team needs ${preflight.capacity.needed}`}
            >
              <Badge variant={preflight.capacity.ok ? "secondary" : "destructive"}>{preflight.capacity.ok ? "OK" : "Not enough"}</Badge>
            </Check>
            <Check
              label="Judges without a GitHub login"
              detail={preflight.noLogin.length ? `Conflicts can't be checked: ${preflight.noLogin.map((id) => judgeName.get(id)).join(", ")}` : undefined}
            >
              <Badge variant={preflight.noLogin.length ? "outline" : "secondary"} className="num">
                {preflight.noLogin.length || "None"}
              </Badge>
            </Check>
            <Check label="Teams without a track" detail={preflight.noTrack.length ? preflight.noTrack.map((id) => teamName.get(id)).join(", ") : undefined}>
              <Badge variant={preflight.noTrack.length ? "outline" : "secondary"} className="num">
                {preflight.noTrack.length || "None"}
              </Badge>
            </Check>
          </ul>
        </Section>
      ) : null}

      <Section
        title="Distribute"
        meta={present.length ? `${present.length} present` : `${judges.length} judges`}
        description="Assign judges to teams in bulk, or one by one."
        contentClassName="flex flex-col gap-4"
      >
        {state.finalStartedAt ? null : (
          <>
            <DistributeForm />
            <AssignForm
              judges={judges.map((judge) => ({ id: judge.id, label: judge.name || judge.email }))}
              teams={teams.map((team) => ({ id: team.id, label: `${team.name ?? "Untitled"} · ${trackShort(team.track)}` }))}
            />
          </>
        )}
        <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
          <Link href="/backstage/admin/judging/export?round=judges" className={buttonVariants({ variant: "outline", size: "sm" })} prefetch={false}>
            <DownloadIcon data-icon="inline-start" />
            Judges CSV
          </Link>
          <Link href="/backstage/admin/judging/export?round=teams" className={buttonVariants({ variant: "outline", size: "sm" })} prefetch={false}>
            <DownloadIcon data-icon="inline-start" />
            Teams CSV
          </Link>
          {!state.finalStartedAt && state.finalists.length === 0 && !state.results && (board.trackRows > 0 || state.judgingStartedAt) ? (
            <span className="ml-auto">
              <ConfirmDialog
                key="reset-track"
                action={resetTrackRound}
                label="Reset track round…"
                title="Reset the track round?"
                consequence="Deletes every track assignment and score (kept in the audit log), clears presence and hand-backs, and closes judging. For cleaning up after the rehearsal."
                variant="ghost"
                destructive
              />
            </span>
          ) : null}
        </div>
      </Section>

      <Section
        title={view === "teams" ? "Teams" : "Judges"}
        description={view === "teams" ? "Each team's judges and how far apart their scores are." : "Load, pace and leniency per judge."}
        action={
          <Segmented
            label="Progress view"
            items={[
              { href: "/backstage/admin/judging", label: "By team", active: view === "teams", count: teams.length },
              { href: "/backstage/admin/judging?view=judges", label: "By judge", active: view === "judges", count: judges.length },
            ]}
          />
        }
      >
        {view === "teams" ? <ByTeam board={board} /> : <ByJudge board={board} now={now} />}
      </Section>
    </>
  );
}

function ByTeam({ board }: { board: JudgingBoard }) {
  const { teams, cover, trackEvaluations, state } = board;
  if (teams.length === 0) return <EmptyLine>No team has handed in yet.</EmptyLine>;
  const severity = (id: string) => {
    const c = cover.get(id);
    return c?.short ? 0 : c?.farApart ? 1 : c?.full ? 3 : 2;
  };
  const rows = [...teams].sort((a, b) => severity(a.id) - severity(b.id));
  return (
    <Table className="text-[13px]">
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead className="pl-0">Team</TableHead>
          <TableHead className="hidden w-20 md:table-cell">Track</TableHead>
          <TableHead>Judges</TableHead>
          <TableHead className="hidden w-36 pr-0 text-right md:table-cell" title={`More than ${SPREAD_LIMIT} points apart: add a judge`}>
            Spread
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((team) => {
          const c = cover.get(team.id);
          const mine = trackEvaluations.filter((e) => e.submissionId === team.id);
          return (
            <TableRow key={team.id} className="h-11">
              <TableCell className="max-w-36 pl-0 md:max-w-64">
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <Link href={`/backstage/admin/submissions/${team.id}`} className="block min-w-0 truncate hover:underline">
                    {team.name ?? "Untitled"}
                  </Link>
                  {c?.short ? <Badge variant="destructive">{c.assigned === 0 ? "No judge" : `${c.assigned} judge`}</Badge> : null}
                </span>
                <span className="mt-1 flex items-center gap-2 text-xs text-muted-foreground md:hidden">
                  {trackShort(team.track)}
                  {c?.farApart ? <Badge variant="destructive">Add a judge</Badge> : null}
                </span>
              </TableCell>
              <TableCell className="hidden text-muted-foreground md:table-cell">{trackShort(team.track)}</TableCell>
              <TableCell>
                <span className="flex flex-wrap gap-1.5">
                  {mine.map((e) => (
                    <JudgeChip
                      key={e.id}
                      evaluationId={e.id}
                      judge={e.judgeName}
                      state={e.status}
                      score={e.status === "final" ? percent(scorePercent(e.scores)) : null}
                      canReopen={!state.finalStartedAt}
                    />
                  ))}
                </span>
              </TableCell>
              <TableCell className="hidden pr-0 text-right md:table-cell">
                <span className="inline-flex items-center justify-end gap-2">
                  {c?.farApart ? <Badge variant="destructive">Add a judge</Badge> : null}
                  <span className={`num ${c?.farApart ? "text-foreground" : "text-muted-foreground"}`}>{c?.spread === null || c?.spread === undefined ? "" : c.spread.toFixed(0)}</span>
                </span>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}

function ByJudge({ board, now }: { board: JudgingBoard; now: Date }) {
  const { judges, stats, state } = board;
  if (judges.length === 0) return <EmptyLine>No judges yet. Invite them in People.</EmptyLine>;
  return (
    <Table className="text-[13px]">
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead className="w-12 pl-0">Here</TableHead>
          <TableHead>Judge</TableHead>
          <TableHead className="text-right">Done</TableHead>
          <TableHead className="hidden md:table-cell">Last activity</TableHead>
          <TableHead className="hidden text-right md:table-cell">Avg</TableHead>
          <TableHead className="hidden text-right md:table-cell" title="Judge average minus everyone's">
            vs all
          </TableHead>
          <TableHead className="hidden text-right md:table-cell" title="Standard deviation of the judge's scores">
            Spread
          </TableHead>
          <TableHead className="pr-0 text-right">
            <span className="sr-only">Actions</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {judges.map((judge) => {
          const s = stats.get(judge.id);
          const idle = state.judgingOpen && !state.finalStartedAt && s && s.open > 0 && s.lastActivity && now.getTime() - s.lastActivity.getTime() > IDLE_MINUTES * 60_000;
          return (
            <TableRow key={judge.id} className="h-10">
              <TableCell className="pl-0">
                <PresenceToggle judgeId={judge.id} judge={judge.name} present={state.presentJudges.includes(judge.id)} />
              </TableCell>
              <TableCell className="max-w-36 md:max-w-56">
                <span className="flex items-center gap-2">
                  <span className="min-w-0 truncate">{judge.name || judge.email}</span>
                  {idle ? <Badge variant="destructive">Idle</Badge> : null}
                </span>
                {judge.tracks.length ? <span className="block truncate text-xs text-muted-foreground">{judge.tracks.map(trackShort).join(", ")}</span> : null}
              </TableCell>
              <TableCell className="text-right num">
                {s?.done ?? 0}/{s?.assigned ?? 0}
              </TableCell>
              <TableCell className={`hidden md:table-cell ${idle ? "text-foreground" : "text-muted-foreground"}`}>{s?.lastActivity ? relativeVienna(s.lastActivity, now) : "—"}</TableCell>
              <TableCell className="hidden text-right num md:table-cell">{percent(s?.mean ?? null)}</TableCell>
              <TableCell className="hidden text-right text-muted-foreground num md:table-cell">
                {s?.vsAll === null || s?.vsAll === undefined ? "—" : `${s.vsAll >= 0 ? "+" : "−"}${Math.abs(s.vsAll).toFixed(1)}`}
              </TableCell>
              <TableCell className="hidden text-right text-muted-foreground num md:table-cell">{s?.sd === null || s?.sd === undefined ? "—" : `±${s.sd.toFixed(1)}`}</TableCell>
              <TableCell className="pr-0 text-right">{s && s.open > 0 && !state.finalStartedAt ? <ReleaseButton judgeId={judge.id} /> : null}</TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
