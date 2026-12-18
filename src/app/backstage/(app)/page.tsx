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
import { Badge } from "@/components/ui/badge";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemTitle } from "@/components/ui/item";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { can, requireStaff } from "@/lib/access";
import { flagAccess } from "@/lib/admin/flags";
import { loadTeams } from "@/lib/admin/teams";
import { navAllows } from "@/lib/backstage-nav";
import { RunOfShow } from "@/components/dashboard/RunOfShow";
import { buttonVariants } from "@/components/ui/button-variants";
import { effectiveDeadline } from "@/lib/event-settings";
import { getEventState } from "@/lib/event-state";
import { DEFAULT_RUN_OF_SHOW } from "@/lib/schedule";
import { idleJudges, JUDGES_PER_TEAM, SPREAD_LIMIT } from "@/lib/judging/progress";
import { eventPhase } from "@/lib/phase";
import { homeFor } from "@/lib/roles";
import { timeLeft } from "@/lib/time-ago";
import { TRACK_TITLES, trackShort } from "@/lib/tracks";
import { cn } from "@/lib/utils";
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
  if (!navAllows(viewer.roles, "/backstage")) redirect(homeFor(viewer.roles));
  const now = new Date();
  const admin = can(viewer, { evaluation: ["manage"] });
  const [state, { teams, evaluations }] = await Promise.all([getEventState(), loadTeams({ q: "", track: null }, flagAccess(viewer.roles), now)]);
  const phase = eventPhase(state, now);
  const buildLeft = timeLeft(new Date(effectiveDeadline(state.deadlineOverride)), now);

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
    { label: "Unlocked", n: unlocked.length, href: `${TEAMS}?flag=unlocked`, detail: nextUnlockEnd ? `Next ends: ${minutesLeft(nextUnlockEnd, now)}` : null, adminOnly: true },
    { label: `Fewer than ${JUDGES_PER_TEAM} judges`, n: flagged("unjudged").length, href: `${TEAMS}?flag=unjudged`, adminOnly: true },
    { label: "Judges idle 20 min", n: idle.length, href: `${JUDGING}?view=judges`, adminOnly: true },
    { label: `Scores more than ${SPREAD_LIMIT} points apart`, n: farApart.length, href: `${JUDGING}?tab=ranking`, adminOnly: true },
  ].filter((row) => row.n > 0 && (admin || !row.adminOnly));

  const phaseDetail = phase.phase === "build" ? (buildLeft ? `ends in ${buildLeft}` : null) : null;

  const pct = (part: number, whole: number) => (whole > 0 ? `${Math.round((part / whole) * 100)}%` : "–");

  return (
    <>
      <PageHeader title="Now" meta={phase.label} actions={<Freshness seconds={15} renderedAt={now.toISOString()} />} />
      <PageBody>
        <Figures
          items={[
            {
              label: "Handed in",
              value: `${handedIn.length}/${teams.length}`,
              href: `${TEAMS}?status=submitted`,
              badge: <Badge variant="outline">{pct(handedIn.length, teams.length)}</Badge>,
              hint: phase.phase === "build" && buildLeft ? `Build ends in ${buildLeft}` : `${teams.length} teams started`,
            },
            { label: "Drafts", value: drafts.length, href: `${TEAMS}?status=draft`, hint: "Started, not handed in" },
            ...(admin
              ? [
                  {
                    label: "Scores final",
                    value: `${finals}/${evaluations.length}`,
                    href: JUDGING,
                    badge: <Badge variant="outline">{pct(finals, evaluations.length)}</Badge>,
                    hint: state.judgingOpen ? "Judging is open" : "Judging is closed",
                  },
                  {
                    label: "Teams fully judged",
                    value: `${fullyJudged}/${judged.length}`,
                    href: `${JUDGING}?tab=ranking`,
                    badge: <Badge variant="outline">{pct(fullyJudged, judged.length)}</Badge>,
                    hint: `${JUDGES_PER_TEAM} judges each`,
                  },
                ]
              : []),
          ]}
        />
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="flex min-w-0 flex-col gap-6 lg:col-span-2">
            <Section
              title="Needs attention"
              meta={attention.length > 0 ? attention.reduce((sum, row) => sum + row.n, 0) : null}
              description={admin ? "Open items in teams and judging." : "Open items in teams."}
            >
              {attention.length === 0 ? (
                <EmptyLine>Nothing needs you.</EmptyLine>
              ) : (
                <ItemGroup className="gap-2">
                  {attention.map((row) => (
                    <Item key={row.label} variant="outline" size="sm" render={<Link href={row.href} />}>
                      <ItemContent>
                        <ItemTitle>{row.label}</ItemTitle>
                        {row.detail ? <ItemDescription className="num">{row.detail}</ItemDescription> : null}
                      </ItemContent>
                      <ItemActions>
                        <Badge variant="destructive" className="num">
                          {row.n}
                        </Badge>
                        <ChevronRightIcon className="size-4 text-muted-foreground" />
                      </ItemActions>
                    </Item>
                  ))}
                </ItemGroup>
              )}
            </Section>
            <Section title="Per track" description={admin ? "Hand-ins and judging progress per track." : "Hand-ins and drafts per track."}>
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>Track</TableHead>
                    <TableHead className="text-right">Handed in</TableHead>
                    <TableHead className={cn("text-right", admin && "hidden md:table-cell")}>Draft</TableHead>
                    {admin ? <TableHead className="text-right md:w-40">Fully judged</TableHead> : null}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {TRACK_TITLES.map((track) => {
                    const inTrack = teams.filter((team) => team.track === track);
                    const q = `track=${encodeURIComponent(track)}`;
                    const submitted = inTrack.filter((team) => team.status === "submitted");
                    const inJudging = submitted.filter((team) => !team.withdrawn);
                    const full = inJudging.filter((team) => team.judges.full).length;
                    return (
                      <TableRow key={track}>
                        <TableCell className="font-medium">
                          <span className="md:hidden">{trackShort(track)}</span>
                          <span className="hidden md:inline">{track}</span>
                        </TableCell>
                        <TableCell className="num text-right">
                          <Link href={`${TEAMS}?${q}&status=submitted`} className="hover:underline">
                            {submitted.length}
                          </Link>
                        </TableCell>
                        <TableCell className={cn("num text-right", admin && "hidden md:table-cell")}>
                          <Link href={`${TEAMS}?${q}&status=draft`} className="hover:underline">
                            {inTrack.length - submitted.length}
                          </Link>
                        </TableCell>
                        {admin ? (
                          <TableCell>
                            <div className="flex items-center justify-end gap-2">
                              <Progress value={inJudging.length ? (full / inJudging.length) * 100 : 0} className="hidden w-16 md:flex" aria-label={`${track} fully judged`} />
                              <span className="num text-right text-muted-foreground md:w-12">
                                {full}/{inJudging.length}
                              </span>
                            </div>
                          </TableCell>
                        ) : null}
                      </TableRow>
                    );
                  })}
                  {otherTrack.length > 0 ? (
                    <TableRow className="text-muted-foreground">
                      <TableCell>No track</TableCell>
                      <TableCell className="num text-right">{otherTrack.filter((team) => team.status === "submitted").length}</TableCell>
                      <TableCell className={cn("num text-right", admin && "hidden md:table-cell")}>{otherTrack.filter((team) => team.status === "draft").length}</TableCell>
                      {admin ? <TableCell /> : null}
                    </TableRow>
                  ) : null}
                </TableBody>
              </Table>
            </Section>
          </div>
          <div className="flex min-w-0 flex-col gap-6">
            <RunOfShow
              items={state.runOfShow ?? DEFAULT_RUN_OF_SHOW}
              now={now}
              action={
                admin ? (
                  <Link href="/backstage/admin/settings" className={buttonVariants({ variant: "ghost", size: "sm" })}>
                    Edit
                  </Link>
                ) : undefined
              }
            />
            <Section title="Event phase">
              <PhaseStrip phase={phase} detail={phaseDetail} />
            </Section>
            {admin ? (
              <Section title="Staff notice" description="Shown on top of every backstage page.">
                <NoticeForm key={state.notice?.at ?? "none"} current={state.notice?.text ?? null} />
              </Section>
            ) : null}
          </div>
        </div>
      </PageBody>
    </>
  );
}
