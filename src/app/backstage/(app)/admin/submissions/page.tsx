import { DownloadIcon, XIcon } from "lucide-react";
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
import { buttonVariants } from "@/components/ui/button-variants";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { can, requireStaff } from "@/lib/access";
import { FLAG_LABELS, flagAccess, parseTeamView, type TeamView } from "@/lib/admin/flags";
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
  const access = flagAccess(viewer.roles);
  const view = parseTeamView(params, access);
  const now = new Date();
  const [{ teams }, stats] = await Promise.all([loadTeams(filters, access, now), admin ? submissionStats() : null]);
  const rows = filterTeams(teams, view);
  const canOpen = can(viewer, { submission: ["read"] });
  const count = (status: TeamView["status"]) => filterTeams(teams, { status, flag: null }).length;
  const drafts = count("draft");

  return (
    <>
      <PageHeader
        title="All teams"
        meta={rows.length === teams.length ? teams.length : `${rows.length} of ${teams.length}`}
        actions={
          <>
            <span className="hidden sm:contents">
              <Freshness seconds={20} renderedAt={now.toISOString()} />
            </span>
            {stats ? (
              <>
                <Link
                  href="/backstage/admin/judging/export?round=teams"
                  prefetch={false}
                  aria-label="Download CSV"
                  className={buttonVariants({ variant: "outline", size: "sm", className: "max-sm:w-8 max-sm:px-0" })}
                >
                  <DownloadIcon data-icon="inline-start" />
                  <span className="hidden sm:inline">CSV</span>
                </Link>
                <BulkUnlockDialog drafts={stats.total("draft")} total={stats.started} />
              </>
            ) : null}
          </>
        }
      />
      <PageBody className="gap-4">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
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
          <Card className="gap-0 py-0">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-4">Project</TableHead>
                  {filters.track ? null : <TableHead className="hidden w-24 md:table-cell">Track</TableHead>}
                  {admin ? <TableHead className="hidden w-24 md:table-cell">Judges</TableHead> : null}
                  <TableHead className="pr-4 text-right md:pr-2 md:text-left">Flags</TableHead>
                  <TableHead className="hidden w-28 pr-4 text-right md:table-cell">Updated</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((team) => (
                  <TableRow key={team.id} className={canOpen ? "relative h-12 md:h-10" : "h-12 md:h-10"}>
                    <TableCell className="w-full max-w-0 pl-4 md:w-auto md:max-w-[28rem]">
                      <div className="flex min-w-0 flex-col md:flex-row md:items-baseline md:gap-2">
                        {canOpen ? (
                          <Link href={`${BASE}/${team.id}`} className="truncate font-medium text-foreground after:absolute after:inset-0">
                            {team.name ?? "Untitled"}
                          </Link>
                        ) : (
                          <span className="truncate font-medium text-foreground">{team.name ?? "Untitled"}</span>
                        )}
                        <span className="truncate text-xs text-muted-foreground">
                          {filters.track ? null : <span className="md:hidden">{trackShort(team.track)} · </span>}
                          <span className="font-mono">{team.repoFullName}</span>
                        </span>
                      </div>
                    </TableCell>
                    {filters.track ? null : <TableCell className="hidden text-muted-foreground md:table-cell">{trackShort(team.track)}</TableCell>}
                    {admin ? <TableCell className="hidden md:table-cell">{team.status === "submitted" ? <StatusDots states={team.judges.states} /> : null}</TableCell> : null}
                    <TableCell className="pr-4 md:pr-2">
                      <TeamFlags team={team} now={now} />
                    </TableCell>
                    <TableCell className="hidden pr-4 text-right text-muted-foreground md:table-cell">
                      <RelativeTime date={team.updatedAt} now={now} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        )}
      </PageBody>
    </>
  );
}
