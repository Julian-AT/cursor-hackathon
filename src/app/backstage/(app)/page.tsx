import { ChevronRightIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { EmptyLine } from "@/components/dashboard/EmptyLine";
import { Figures } from "@/components/dashboard/Figures";
import { Freshness } from "@/components/dashboard/Freshness";
import { NoticeForm } from "@/components/dashboard/Notice";
import { PageBody, PageHeader } from "@/components/dashboard/PageHeader";
import { PhaseStrip } from "@/components/dashboard/PhaseStrip";
import { Section } from "@/components/dashboard/Section";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { can, requireStaff } from "@/lib/access";
import { loadTeams } from "@/lib/admin/teams";
import { getEventState } from "@/lib/event-state";
import { idleJudges, JUDGES_PER_TEAM, SPREAD_LIMIT } from "@/lib/judging/progress";
import { eventPhase } from "@/lib/phase";
import { homeFor } from "@/lib/roles";
import { SUBMISSION_DEADLINE } from "@/lib/site";
import { timeLeft } from "@/lib/time-ago";
import { TRACK_TITLES } from "@/lib/tracks";
import { minutesLeft } from "@/lib/vienna-time";

export const metadata: Metadata = { title: { absolute: "Now · Backstage" } };

const TEAMS = "/backstage/admin/submissions";
const JUDGING = "/backstage/admin/judging";

interface AttentionRow {
  label: string;
  n: number;
  href: string;
  detail?: string | null;
  adminOnly?: boolean;
}

export default async function NowPage() {
  const viewer = await requireStaff();
  const home = homeFor(viewer.roles);
  if (home !== "/backstage") redirect(home);
  const now = new Date();
  const admin = can(viewer, { evaluation: ["manage"] });
  const [state, { teams, evaluations }] = await Promise.all([getEventState(), loadTeams({ q: "", track: null }, admin, now)]);
  const phase = eventPhase(state, now);
  const buildLeft = timeLeft(new Date(SUBMISSION_DEADLINE), now);

  const handedIn = teams.filter((team) => team.status === "submitted");
  // Withdrawn teams count as handed in, but not towards judging.
  const judged = handedIn.filter((team) => !team.withdrawn);
  const drafts = teams.filter((team) => team.status === "draft");
  const finals = evaluations.filter((e) => e.status === "final").length;
  const fullyJudged = judged.filter((team) => team.judges.full).length;
  const flagged = (flag: (typeof teams)[number]["flags"][number]) => teams.filter((team) => team.flags.includes(flag));
  const unlocked = flagged("unlocked");
  const nextUnlockEnd = unlocked.map((team) => team.reopenedUntil).filter((d): d is Date => d !== null).sort((a, b) => a.getTime() - b.getTime())[0];
  const idle = state.judgingOpen && !state.finalStartedAt ? idleJudges(evaluations, now) : [];
  const farApart = judged.filter((team) => team.judges.farApart);
  const otherTrack = teams.filter((team) => !(TRACK_TITLES as readonly (string | null)[]).includes(team.track));

  const attention: AttentionRow[] = [
    { label: "Drafts", n: flagged("draft").length, href: `${TEAMS}?flag=draft` },
    { label: "Analysis failed", n: flagged("analysis-failed").length, href: `${TEAMS}?flag=analysis-failed` },
    { label: "Unlocked", n: unlocked.length, href: `${TEAMS}?flag=unlocked`, detail: nextUnlockEnd ? `next ends: ${minutesLeft(nextUnlockEnd, now)}` : null, adminOnly: true },
    { label: `Fewer than ${JUDGES_PER_TEAM} judges`, n: flagged("unjudged").length, href: `${TEAMS}?flag=unjudged`, adminOnly: true },
    { label: "Judges idle 20 min", n: idle.length, href: `${JUDGING}?view=judges`, adminOnly: true },
    { label: `Scores more than ${SPREAD_LIMIT} points apart`, n: farApart.length, href: `${JUDGING}?tab=ranking`, adminOnly: true },
  ].filter((row) => row.n > 0 && (admin || !row.adminOnly));

  const phaseDetail = phase.phase === "build" ? (buildLeft ? `ends in ${buildLeft}` : null) : null;

  return (
    <>
      <PageHeader title="Now" meta={phase.label} actions={<Freshness seconds={15} renderedAt={now.toISOString()} />} />
      <PageBody className="max-w-5xl">
        <PhaseStrip phase={phase} detail={phaseDetail} />
        {admin ? <NoticeForm key={state.notice?.at ?? "none"} current={state.notice?.text ?? null} /> : null}
        <Figures
          items={[
            { label: "handed in", value: `${handedIn.length}/${teams.length}`, href: `${TEAMS}?status=submitted` },
            { label: "drafts", value: drafts.length, href: `${TEAMS}?status=draft` },
            ...(admin
              ? [
                  { label: "scores final", value: `${finals}/${evaluations.length}`, href: JUDGING },
                  { label: "teams fully judged", value: `${fullyJudged}/${judged.length}`, href: `${JUDGING}?tab=ranking` },
                ]
              : []),
          ]}
        />
        <Section title="Needs attention">
          {attention.length === 0 ? (
            <EmptyLine>Nothing needs you.</EmptyLine>
          ) : (
            <ul className="divide-y divide-v-line border-y border-v-line text-sm">
              {attention.map((row) => (
                <li key={row.label}>
                  <Link href={row.href} className="flex h-10 items-center justify-between gap-4 transition-colors duration-150 hover:bg-muted/40">
                    <span>
                      {row.label}
                      {row.detail ? <span className="ml-2 text-muted-foreground">{row.detail}</span> : null}
                    </span>
                    <span className="flex items-center gap-2 tabular-nums">
                      {row.n}
                      <ChevronRightIcon className="size-4 text-muted-foreground" />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Section>
        <Section title="Per track">
          <Table className="text-[13px]">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="pl-0">Track</TableHead>
                <TableHead className="text-right">Handed in</TableHead>
                <TableHead className="text-right">Draft</TableHead>
                {admin ? <TableHead className="pr-0 text-right">Fully judged</TableHead> : null}
              </TableRow>
            </TableHeader>
            <TableBody>
              {TRACK_TITLES.map((track) => {
                const inTrack = teams.filter((team) => team.track === track);
                const q = `track=${encodeURIComponent(track)}`;
                const submitted = inTrack.filter((team) => team.status === "submitted");
                const inJudging = submitted.filter((team) => !team.withdrawn);
                return (
                  <TableRow key={track} className="h-10">
                    <TableCell className="pl-0">{track}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      <Link href={`${TEAMS}?${q}&status=submitted`} className="hover:underline">
                        {submitted.length}
                      </Link>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      <Link href={`${TEAMS}?${q}&status=draft`} className="hover:underline">
                        {inTrack.length - submitted.length}
                      </Link>
                    </TableCell>
                    {admin ? (
                      <TableCell className="pr-0 text-right text-muted-foreground tabular-nums">
                        {inJudging.filter((team) => team.judges.full).length}/{inJudging.length}
                      </TableCell>
                    ) : null}
                  </TableRow>
                );
              })}
              {otherTrack.length > 0 ? (
                <TableRow className="h-10 text-muted-foreground">
                  <TableCell className="pl-0">No track</TableCell>
                  <TableCell className="text-right tabular-nums">{otherTrack.filter((team) => team.status === "submitted").length}</TableCell>
                  <TableCell className="text-right tabular-nums">{otherTrack.filter((team) => team.status === "draft").length}</TableCell>
                  {admin ? <TableCell className="pr-0" /> : null}
                </TableRow>
              ) : null}
            </TableBody>
          </Table>
        </Section>
      </PageBody>
    </>
  );
}
