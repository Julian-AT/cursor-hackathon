import { ChevronLeftIcon, ChevronRightIcon, DownloadIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { ActivitySearch, ActorSelect } from "@/app/backstage/(app)/admin/activity/ActivityFilters";
import { EmptyLine } from "@/components/dashboard/EmptyLine";
import { PageBody, PageHeader } from "@/components/dashboard/PageHeader";
import { RelativeTime } from "@/components/dashboard/RelativeTime";
import { Segmented } from "@/components/dashboard/Segmented";
import { buttonVariants } from "@/components/ui/button-variants";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireStaff } from "@/lib/access";
import {
  ACTIVITY_KINDS,
  ACTIVITY_PAGE_SIZE,
  ACTIVITY_RANGES,
  type ActivityEntry,
  type ActivityFilters,
  activityActors,
  activityPage,
  activityQuery,
  activityTarget,
  auditDetail,
  pageCount,
  parseActivityFilters,
} from "@/lib/admin/activity";
import { actionLabel } from "@/lib/audit-actions";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Activity" };

const BASE = "/backstage/admin/activity";

function href(filters: ActivityFilters, change: Partial<ActivityFilters>): string {
  return `${BASE}${activityQuery(filters, change)}`;
}

function Target({ entry }: { entry: ActivityEntry }): ReactNode {
  const target = activityTarget(entry);
  if (!target) return null;
  if (target.kind === "person")
    return (
      <span title={target.label} className="truncate">
        {target.label}
      </span>
    );
  return (
    <Link href={`/backstage/admin/submissions/${target.id}`} className="underline underline-offset-4">
      {target.name}
    </Link>
  );
}

function Detail({ entry }: { entry: ActivityEntry }): ReactNode {
  const detail = auditDetail(entry.action, entry.data);
  if (!detail && !entry.reason) return null;
  return (
    <>
      {detail}
      {detail && entry.reason ? " · " : null}
      {entry.reason ? <>“{entry.reason}”</> : null}
    </>
  );
}

export default async function ActivityPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireStaff({ evaluation: ["manage"] });
  const filters = parseActivityFilters(await searchParams);
  const now = new Date();
  const [{ entries, total, kindCount }, actors] = await Promise.all([activityPage(filters, now), activityActors()]);
  const pages = pageCount(total);
  const filtered = Boolean(filters.kind || filters.actor || filters.q || filters.range !== "all");
  const first = (filters.page - 1) * ACTIVITY_PAGE_SIZE + 1;

  return (
    <>
      <PageHeader
        title="Activity"
        meta={`${total} ${total === 1 ? "entry" : "entries"}`}
        actions={
          <Link
            href={`${BASE}/export${activityQuery(filters, { page: 1 })}`}
            prefetch={false}
            aria-label="Download CSV"
            className={buttonVariants({ variant: "outline", size: "sm", className: "max-sm:w-8 max-sm:px-0" })}
          >
            <DownloadIcon data-icon="inline-start" />
            <span className="hidden sm:inline">CSV</span>
          </Link>
        }
      />
      <PageBody className="gap-4">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <Segmented
            label="Kind"
            items={[
              { href: href(filters, { kind: null }), label: "All", count: kindCount(null), active: !filters.kind },
              ...ACTIVITY_KINDS.map((kind) => ({ href: href(filters, { kind: kind.id }), label: kind.label, count: kindCount(kind.id), active: filters.kind === kind.id })),
            ]}
          />
          <Segmented label="Time" items={ACTIVITY_RANGES.map((range) => ({ href: href(filters, { range: range.id }), label: range.label, active: filters.range === range.id }))} />
          <div className="flex w-full min-w-0 gap-2 sm:w-auto">
            <ActorSelect actors={actors} actor={filters.actor} />
            <ActivitySearch key={filters.q} q={filters.q} />
          </div>
        </div>

        {entries.length === 0 ? (
          <EmptyLine>
            {filters.page > 1 && total > 0 ? (
              <>
                This page is past the end ·{" "}
                <Link href={href(filters, { page: 1 })} className="underline underline-offset-4">
                  Back to the newest
                </Link>
              </>
            ) : filtered ? (
              <>
                Nothing matches ·{" "}
                <Link href={BASE} className="underline underline-offset-4">
                  Clear filters
                </Link>
              </>
            ) : (
              "Nothing logged yet. Every admin change shows up here."
            )}
          </EmptyLine>
        ) : (
          <Card className="gap-0 py-0">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="hidden w-28 pl-4 md:table-cell">When</TableHead>
                  <TableHead className="hidden w-36 md:table-cell">Who</TableHead>
                  <TableHead className="pl-4 md:pl-2">What</TableHead>
                  <TableHead className="hidden md:table-cell">Target</TableHead>
                  <TableHead className="hidden pr-4 lg:table-cell">Detail</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {entries.map((entry) => (
                  <TableRow key={entry.id} className="align-top">
                    <TableCell className="hidden pl-4 text-muted-foreground md:table-cell">
                      <RelativeTime date={entry.createdAt} now={now} />
                    </TableCell>
                    <TableCell className="hidden max-w-36 truncate md:table-cell">{entry.actorName ?? "Someone"}</TableCell>
                    <TableCell className="w-full max-w-0 pl-4 whitespace-normal md:w-auto md:max-w-none md:pl-2">
                      <div className="flex min-w-0 flex-col gap-0.5">
                        <span className="text-xs text-muted-foreground md:hidden">
                          <RelativeTime date={entry.createdAt} now={now} /> · {entry.actorName ?? "Someone"}
                        </span>
                        <span>
                          {actionLabel(entry.action)}
                          <span className="md:hidden">
                            {activityTarget(entry) ? " · " : null}
                            <Target entry={entry} />
                          </span>
                        </span>
                        <span className="text-xs text-muted-foreground lg:hidden">
                          <Detail entry={entry} />
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="hidden max-w-56 truncate md:table-cell">
                      <Target entry={entry} />
                    </TableCell>
                    <TableCell className="hidden max-w-md pr-4 whitespace-normal text-muted-foreground lg:table-cell">
                      <Detail entry={entry} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        )}

        {pages > 1 ? (
          <nav aria-label="Pages" className="flex items-center justify-between gap-2">
            <span className="num text-sm text-muted-foreground">
              {Math.min(first, total)}–{Math.min(first + entries.length - 1, total)} of {total}
            </span>
            <div className="flex items-center gap-2">
              <PageLink href={filters.page > 1 ? href(filters, { page: filters.page - 1 }) : null}>
                <ChevronLeftIcon data-icon="inline-start" />
                Newer
              </PageLink>
              <span className="num text-sm text-muted-foreground">
                {filters.page} / {pages}
              </span>
              <PageLink href={filters.page < pages ? href(filters, { page: filters.page + 1 }) : null}>
                Older
                <ChevronRightIcon data-icon="inline-end" />
              </PageLink>
            </div>
          </nav>
        ) : null}
      </PageBody>
    </>
  );
}

function PageLink({ href, children }: { href: string | null; children: ReactNode }) {
  const className = buttonVariants({ variant: "outline", size: "sm" });
  if (href) return <Link href={href} className={className}>{children}</Link>;
  return (
    <span aria-disabled="true" className={cn(className, "pointer-events-none opacity-50")}>
      {children}
    </span>
  );
}
