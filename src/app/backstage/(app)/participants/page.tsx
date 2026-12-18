import { DownloadIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { EmptyLine } from "@/components/dashboard/EmptyLine";
import { Figures } from "@/components/dashboard/Figures";
import { Freshness } from "@/components/dashboard/Freshness";
import { PageBody, PageHeader } from "@/components/dashboard/PageHeader";
import { ParticipantSearch } from "@/components/dashboard/participants/ParticipantSearch";
import { Segmented } from "@/components/dashboard/Segmented";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button-variants";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { can, requireStaff } from "@/lib/access";
import { ADMIN_USER_IDS } from "@/lib/auth";
import {
  filterParticipants,
  loadParticipants,
  type Participant,
  type ParticipantFilters,
  parseParticipantFilters,
  participantStats,
  participantStatus,
  STATUS_LABELS,
} from "@/lib/participants";
import { TRACK_SHORT, TRACK_TITLES, trackShort } from "@/lib/tracks";

export const metadata: Metadata = { title: "Participants" };

const BASE = "/backstage/participants";

function query(filters: ParticipantFilters, change: Partial<ParticipantFilters> = {}): string {
  const merged = { ...filters, ...change };
  const params = new URLSearchParams();
  if (merged.q) params.set("q", merged.q);
  if (merged.track) params.set("track", merged.track);
  if (merged.status) params.set("status", merged.status);
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export default async function ParticipantsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const viewer = await requireStaff({ team: ["read"] });
  const filters = parseParticipantFilters(await searchParams);
  const admin = can(viewer, { evaluation: ["manage"] });
  const canOpen = can(viewer, { submission: ["read"] });
  const emails = can(viewer, { participant: ["email"] });
  const now = new Date();
  const everyone = await loadParticipants(ADMIN_USER_IDS);
  const rows = filterParticipants(everyone, filters);
  const stats = participantStats(everyone);
  const shown = participantStats(rows);
  const count = (status: ParticipantFilters["status"]) => participantStats(filterParticipants(everyone, { ...filters, status })).participants;
  const filtered = Boolean(filters.q || filters.track || filters.status);

  return (
    <>
      <PageHeader
        title="Participants"
        meta={filtered ? `${shown.participants} of ${stats.participants}` : stats.participants}
        actions={
          <>
            <span className="hidden sm:contents">
              <Freshness seconds={30} renderedAt={now.toISOString()} />
            </span>
            {admin ? (
              <Link
                href={`${BASE}/export${query(filters)}`}
                prefetch={false}
                aria-label="Download CSV"
                className={buttonVariants({ variant: "outline", size: "sm", className: "max-sm:w-8 max-sm:px-0" })}
              >
                <DownloadIcon data-icon="inline-start" />
                <span className="hidden sm:inline">CSV</span>
              </Link>
            ) : null}
          </>
        }
      />
      <PageBody className="gap-4">
        <Figures
          items={[
            { label: "Participants", value: stats.participants, hint: "Signed in with GitHub or listed on a team" },
            { label: "Teams", value: stats.teams, hint: "With at least one participant" },
            { label: "Solo builders", value: stats.solo, hint: "On a team of one" },
            { label: "Signed in now", value: stats.signedInNow, hint: "With a live session" },
          ]}
        />
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <Segmented
            label="Status"
            items={[
              { href: `${BASE}${query(filters, { status: null })}`, label: "All", count: count(null), active: !filters.status },
              ...(["submitted", "draft", "none"] as const).map((status) => ({
                href: `${BASE}${query(filters, { status })}`,
                label: STATUS_LABELS[status],
                count: count(status),
                active: filters.status === status,
              })),
            ]}
          />
          <Segmented
            label="Track"
            items={[
              { href: `${BASE}${query(filters, { track: null })}`, label: "All tracks", active: !filters.track },
              ...TRACK_TITLES.map((track) => ({ href: `${BASE}${query(filters, { track })}`, label: TRACK_SHORT[track], active: filters.track === track })),
            ]}
          />
          <ParticipantSearch key={filters.q} q={filters.q} />
        </div>

        {rows.length === 0 ? (
          <EmptyLine>
            {filtered ? (
              <>
                No participant matches ·{" "}
                <Link href={BASE} className="underline underline-offset-4">
                  Clear filters
                </Link>
              </>
            ) : (
              "Nobody has signed in yet."
            )}
          </EmptyLine>
        ) : (
          <Card className="gap-0 py-0">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-4">Name</TableHead>
                  {emails ? <TableHead className="hidden lg:table-cell">Email</TableHead> : null}
                  <TableHead className="hidden md:table-cell">Team</TableHead>
                  <TableHead className="hidden w-24 md:table-cell">Role</TableHead>
                  <TableHead className="pr-4 text-right md:pr-2 md:text-left">Status</TableHead>
                  <TableHead className="hidden w-28 pr-4 text-right md:table-cell">Signed in</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={`${row.key}:${row.team?.id ?? "none"}`} className="h-12">
                    <TableCell className="w-full max-w-0 pl-4 md:w-auto md:max-w-[18rem]">
                      <div className="flex min-w-0 flex-col">
                        <span className="truncate font-medium text-foreground">{row.name ?? (row.login ? `@${row.login}` : "Unknown")}</span>
                        <span className="truncate text-xs text-muted-foreground">
                          {row.login ? (row.name ? <span className="font-mono">@{row.login}</span> : null) : "Login unknown"}
                          <span className="md:hidden">
                            {row.name || !row.login ? " · " : null}
                            <TeamLabel row={row} canOpen={canOpen} />
                          </span>
                        </span>
                      </div>
                    </TableCell>
                    {emails ? <TableCell className="hidden max-w-[16rem] truncate text-muted-foreground lg:table-cell">{row.email ?? "—"}</TableCell> : null}
                    <TableCell className="hidden max-w-[16rem] md:table-cell">
                      <div className="flex min-w-0 flex-col">
                        <span className="truncate">
                          <TeamLabel row={row} canOpen={canOpen} />
                        </span>
                        {row.team ? <span className="truncate text-xs text-muted-foreground">{trackShort(row.team.track)}</span> : null}
                      </div>
                    </TableCell>
                    <TableCell className="hidden text-muted-foreground md:table-cell">{row.teamRole === "submitter" ? "Submitter" : row.teamRole === "teammate" ? "Teammate" : "—"}</TableCell>
                    <TableCell className="pr-4 text-right md:pr-2 md:text-left">
                      <StatusBadge row={row} />
                    </TableCell>
                    <TableCell className="hidden pr-4 text-right md:table-cell">
                      <SignedIn row={row} />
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

function TeamLabel({ row, canOpen }: { row: Participant; canOpen: boolean }) {
  if (!row.team) return <span className="text-muted-foreground">No team</span>;
  const name = row.team.name ?? "Untitled";
  if (!canOpen) return <>{name}</>;
  return (
    <Link href={`/backstage/admin/submissions/${row.team.id}`} className="underline-offset-4 hover:underline">
      {name}
    </Link>
  );
}

function StatusBadge({ row }: { row: Participant }) {
  const status = participantStatus(row);
  if (status === "submitted") return <Badge variant="secondary">Handed in</Badge>;
  if (status === "draft") return <Badge variant="outline">Draft</Badge>;
  return <span className="text-sm text-muted-foreground">No team</span>;
}

function SignedIn({ row }: { row: Participant }) {
  if (row.signedInNow) return <Badge variant="secondary">Now</Badge>;
  if (row.source === "handle") return <span title="Listed by a teammate; no account matches this handle" className="text-sm text-muted-foreground">By handle</span>;
  return <span className="text-sm text-muted-foreground">Not now</span>;
}
