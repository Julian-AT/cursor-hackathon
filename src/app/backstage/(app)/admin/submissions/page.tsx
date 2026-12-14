import { XIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { BulkUnlockDialog } from "@/components/dashboard/BulkUnlock";
import { EmptyLine } from "@/components/dashboard/EmptyLine";
import { Freshness } from "@/components/dashboard/Freshness";
import { PageBody, PageHeader } from "@/components/dashboard/PageHeader";
import { RelativeTime } from "@/components/dashboard/RelativeTime";
import { Segmented } from "@/components/dashboard/Segmented";
import { StatusDots } from "@/components/dashboard/StatusDots";
import { TeamSearch } from "@/components/dashboard/SubmissionFilters";
import { TeamFlags } from "@/components/dashboard/TeamFlags";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { can, requireStaff } from "@/lib/access";
import { FLAG_LABELS, parseTeamView, type TeamView } from "@/lib/admin/flags";
import { parseSubmissionFilters, type SubmissionFilters } from "@/lib/admin/submissions";
import { submissionStats } from "@/lib/admin/queries";
import { filterTeams, loadTeams } from "@/lib/admin/teams";
import { TRACK_SHORT, TRACK_TITLES, trackShort } from "@/lib/tracks";

export const metadata: Metadata = { title: "Teams" };

const BASE = "/backstage/admin/submissions";

function href(filters: SubmissionFilters, view: TeamView, change: Partial<SubmissionFilters & TeamView>): string {
  const merged = { ...filters, ...view, ...change };
  const query = new URLSearchParams();
  if (merged.q) query.set("q", merged.q);
  if (merged.track) query.set("track", merged.track);
  if (merged.status) query.set("status", merged.status);
  if (merged.flag) query.set("flag", merged.flag);
  const qs = query.toString();
  return qs ? `${BASE}?${qs}` : BASE;
}

export default async function TeamsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const viewer = await requireStaff({ team: ["read"] });
  const params = await searchParams;
  const filters = parseSubmissionFilters(params);
  const admin = can(viewer, { evaluation: ["manage"] });
  const view = parseTeamView(params, admin);
  const now = new Date();
  const [{ teams }, stats] = await Promise.all([loadTeams(filters, admin, now), admin ? submissionStats() : null]);
  const rows = filterTeams(teams, view);
  const canOpen = can(viewer, { submission: ["read"] });
  const count = (status: TeamView["status"]) => filterTeams(teams, { status, flag: null }).length;
  const drafts = count("draft");

  return (
    <>
      <PageHeader
        title="Teams"
        meta={rows.length === teams.length ? teams.length : `${rows.length} of ${teams.length}`}
        actions={
          <>
            <Freshness seconds={20} renderedAt={now.toISOString()} />
            {stats ? (
              <>
                <Link href="/backstage/admin/judging/export?round=teams" className="text-xs text-muted-foreground underline underline-offset-4" prefetch={false}>
                  CSV
                </Link>
                <BulkUnlockDialog drafts={stats.total("draft")} total={stats.started} />
              </>
            ) : null}
          </>
        }
      />
      <PageBody className="gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <Segmented
            label="Status"
            items={[
              { href: href(filters, view, { status: null, flag: null }), label: "All", count: teams.length, active: !view.status && !view.flag },
              { href: href(filters, view, { status: "submitted", flag: null }), label: "Handed in", count: count("submitted"), active: view.status === "submitted" },
              { href: href(filters, view, { status: "draft", flag: null }), label: "Draft", count: drafts, active: view.status === "draft" },
              { href: href(filters, view, { status: "attention", flag: null }), label: "Needs attention", count: count("attention"), active: view.status === "attention" },
            ]}
          />
          <Segmented
            label="Track"
            items={[
              { href: href(filters, view, { track: null }), label: "All tracks", active: !filters.track },
              ...TRACK_TITLES.map((track) => ({ href: href(filters, view, { track }), label: TRACK_SHORT[track], active: filters.track === track })),
            ]}
          />
          <TeamSearch key={filters.q} q={filters.q} />
          {view.flag ? (
            <Link href={href(filters, view, { flag: null })} className="inline-flex h-8 items-center gap-1 rounded-md bg-muted px-2.5 text-[13px]">
              {FLAG_LABELS[view.flag]}
              <XIcon aria-label="Clear" className="size-3.5" />
            </Link>
          ) : null}
        </div>

        {rows.length === 0 ? (
          <EmptyLine>
            {teams.length > 0 || filters.q || filters.track ? (
              <>
                No teams match ·{" "}
                <Link href={BASE} className="underline underline-offset-4">
                  Clear filters
                </Link>
              </>
            ) : (
              "No team has started yet."
            )}
          </EmptyLine>
        ) : (
          <Table className="text-[13px]">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="pl-0">Project</TableHead>
                {filters.track ? null : <TableHead className="w-24">Track</TableHead>}
                {admin ? <TableHead className="w-24">Judges</TableHead> : null}
                <TableHead>Flags</TableHead>
                <TableHead className="w-24 pr-0 text-right">Updated</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((team) => (
                <TableRow key={team.id} className={canOpen ? "relative h-10" : "h-10"}>
                  <TableCell className="max-w-[28rem] truncate pl-0">
                    {canOpen ? (
                      <Link href={`${BASE}/${team.id}`} className="text-foreground after:absolute after:inset-0">
                        {team.name ?? "Untitled"}
                      </Link>
                    ) : (
                      <span className="text-foreground">{team.name ?? "Untitled"}</span>
                    )}
                    <span className="ml-2 font-mono text-xs text-muted-foreground">{team.repoFullName}</span>
                  </TableCell>
                  {filters.track ? null : <TableCell className="text-muted-foreground">{trackShort(team.track)}</TableCell>}
                  {admin ? <TableCell>{team.status === "submitted" ? <StatusDots states={team.judges.states} /> : null}</TableCell> : null}
                  <TableCell>
                    <TeamFlags team={team} now={now} />
                  </TableCell>
                  <TableCell className="pr-0 text-right text-muted-foreground">
                    <RelativeTime date={team.updatedAt} now={now} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </PageBody>
    </>
  );
}
