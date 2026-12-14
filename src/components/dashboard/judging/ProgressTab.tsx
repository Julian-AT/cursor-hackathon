import Link from "next/link";
import { resetTrackRound } from "@/app/backstage/(app)/admin/judging/actions";
import { ConfirmDialog } from "@/components/dashboard/Actions";
import { EmptyLine } from "@/components/dashboard/EmptyLine";
import { AssignForm, DistributeForm } from "@/components/dashboard/JudgingAdmin";
import { Section } from "@/components/dashboard/Section";
import { Segmented } from "@/components/dashboard/Segmented";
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

export function ProgressTab({ board, view }: { board: JudgingBoard; view: "teams" | "judges" }) {
  const { state, judges, teams, preflight, pace, now } = board;
  const judgeName = new Map(judges.map((judge) => [judge.id, judge.name || judge.email]));
  const teamName = new Map(teams.map((team) => [team.id, team.name ?? "Untitled"]));
  const present = state.presentJudges;

  return (
    <>
      {!state.judgingOpen && !state.finalStartedAt ? (
        <Section title="Preflight">
          <ul className="divide-y divide-v-line border-y border-v-line text-sm">
            <li className="flex min-h-10 items-center justify-between gap-4 py-2">
              <span>
                {preflight.capacity.judges} {present.length ? "present " : ""}judges can review about {preflight.capacity.possible} teams
                <span className="text-muted-foreground"> · {JUDGES_PER_TEAM} per team needs {preflight.capacity.needed}</span>
              </span>
              <span className={preflight.capacity.ok ? "text-muted-foreground" : "text-destructive"}>{preflight.capacity.ok ? "OK" : "Not enough"}</span>
            </li>
            <li className="flex min-h-10 items-center justify-between gap-4 py-2">
              <span>
                Judges without a GitHub login
                {preflight.noLogin.length ? <span className="text-muted-foreground"> · conflicts can&apos;t be checked: {preflight.noLogin.map((id) => judgeName.get(id)).join(", ")}</span> : null}
              </span>
              <span className={preflight.noLogin.length ? "text-foreground" : "text-muted-foreground"}>{preflight.noLogin.length || "None"}</span>
            </li>
            <li className="flex min-h-10 items-center justify-between gap-4 py-2">
              <span>
                Teams without a track
                {preflight.noTrack.length ? <span className="text-muted-foreground"> · {preflight.noTrack.map((id) => teamName.get(id)).join(", ")}</span> : null}
              </span>
              <span className={preflight.noTrack.length ? "text-foreground" : "text-muted-foreground"}>{preflight.noTrack.length || "None"}</span>
            </li>
          </ul>
        </Section>
      ) : null}

      <Section
        title="Distribute"
        meta={present.length ? `${present.length} present judges` : `all ${judges.length} judges`}
        action={state.finalStartedAt ? null : <DistributeForm />}
      >
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <Link href="/backstage/admin/judging/export?round=judges" className="underline underline-offset-4" prefetch={false}>
            Judges CSV
          </Link>
          <Link href="/backstage/admin/judging/export?round=teams" className="underline underline-offset-4" prefetch={false}>
            Teams CSV
          </Link>
          {!state.finalStartedAt && state.finalists.length === 0 && !state.results && (board.trackRows > 0 || state.judgingStartedAt) ? (
            <ConfirmDialog
              key="reset-track"
              action={resetTrackRound}
              label="Reset track round…"
              title="Reset the track round?"
              consequence="Deletes every track assignment and score (kept in the audit log), clears presence and hand-backs, and closes judging. For cleaning up after the rehearsal."
              variant="link"
              destructive
            />
          ) : null}
        </div>
        {state.judgingOpen && !state.finalStartedAt ? (
          <p className="text-sm text-muted-foreground tabular-nums">
            {pace.remaining} open · {pace.perMinute.toFixed(1)} finalized per minute
            {pace.eta ? (
              <>
                {" · done about "}
                <span className={pace.eta > TARGET ? "text-destructive" : "text-foreground"}>{clockVienna(pace.eta)}</span>
                {" (stage at 20:00)"}
              </>
            ) : null}
          </p>
        ) : null}
        {state.finalStartedAt ? null : (
          <AssignForm
            judges={judges.map((judge) => ({ id: judge.id, label: judge.name || judge.email }))}
            teams={teams.map((team) => ({ id: team.id, label: `${team.name ?? "Untitled"} · ${trackShort(team.track)}` }))}
          />
        )}
      </Section>

      <Segmented
        label="Progress view"
        items={[
          { href: "/backstage/admin/judging", label: "By team", active: view === "teams", count: teams.length },
          { href: "/backstage/admin/judging?view=judges", label: "By judge", active: view === "judges", count: judges.length },
        ]}
      />
      {view === "teams" ? <ByTeam board={board} /> : <ByJudge board={board} now={now} />}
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
          <TableHead className="w-20">Track</TableHead>
          <TableHead>Judges</TableHead>
          <TableHead className="w-20 pr-0 text-right" title={`More than ${SPREAD_LIMIT} points apart: add a judge`}>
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
              <TableCell className="max-w-64 truncate pl-0">
                <Link href={`/backstage/admin/submissions/${team.id}`} className="hover:underline">
                  {team.name ?? "Untitled"}
                </Link>
                {c?.short ? <span className="ml-2 text-foreground">{c.assigned === 0 ? "· no judge" : `· ${c.assigned} judge`}</span> : null}
              </TableCell>
              <TableCell className="text-muted-foreground">{trackShort(team.track)}</TableCell>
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
              <TableCell className={`pr-0 text-right tabular-nums ${c?.farApart ? "text-foreground" : "text-muted-foreground"}`}>
                {c?.spread === null || c?.spread === undefined ? "" : c.spread.toFixed(0)}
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
          <TableHead>Last activity</TableHead>
          <TableHead className="text-right">Avg</TableHead>
          <TableHead className="text-right" title="Judge average minus everyone's">
            vs all
          </TableHead>
          <TableHead className="text-right" title="Standard deviation of the judge's scores">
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
              <TableCell className="max-w-48 truncate">
                {judge.name || judge.email}
                {judge.tracks.length ? <span className="ml-2 text-muted-foreground">{judge.tracks.map(trackShort).join(", ")}</span> : null}
              </TableCell>
              <TableCell className="text-right tabular-nums">
                {s?.done ?? 0}/{s?.assigned ?? 0}
              </TableCell>
              <TableCell className={idle ? "text-foreground" : "text-muted-foreground"}>{s?.lastActivity ? relativeVienna(s.lastActivity, now) : "—"}</TableCell>
              <TableCell className="text-right tabular-nums">{percent(s?.mean ?? null)}</TableCell>
              <TableCell className="text-right text-muted-foreground tabular-nums">
                {s?.vsAll === null || s?.vsAll === undefined ? "—" : `${s.vsAll >= 0 ? "+" : "−"}${Math.abs(s.vsAll).toFixed(1)}`}
              </TableCell>
              <TableCell className="text-right text-muted-foreground tabular-nums">{s?.sd === null || s?.sd === undefined ? "—" : `±${s.sd.toFixed(1)}`}</TableCell>
              <TableCell className="pr-0 text-right">{s && s.open > 0 && !state.finalStartedAt ? <ReleaseButton judgeId={judge.id} /> : null}</TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
