import { DownloadIcon } from "lucide-react";
import Link from "next/link";
import { EmptyLine } from "@/components/dashboard/EmptyLine";
import { Section } from "@/components/dashboard/Section";
import { StatusDots } from "@/components/dashboard/StatusDots";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button-variants";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { JudgingBoard } from "@/lib/judging/board";
import { CRITERIA } from "@/lib/judging/criteria";
import { SPREAD_LIMIT } from "@/lib/judging/progress";
import { TRACK_TITLES } from "@/lib/tracks";

export function RankingTab({ board }: { board: JudgingBoard }) {
  const { trackRanks, teamById, rankCover: cover } = board;
  return (
    <>
      {TRACK_TITLES.map((track) => {
        const rows = trackRanks[track];
        return (
          <Section key={track} title={track} meta={`${rows.length} teams`}>
            {rows.length === 0 ? (
              <EmptyLine>No team handed in.</EmptyLine>
            ) : (
              <Table className="text-[13px]">
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="w-10 pl-0">#</TableHead>
                    <TableHead>Team</TableHead>
                    <TableHead className="w-24">Scores</TableHead>
                    <TableHead className="hidden w-36 text-right md:table-cell" title={`More than ${SPREAD_LIMIT} points apart: add a judge`}>
                      Spread
                    </TableHead>
                    <TableHead className="w-20 pr-0 text-right">Score</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((row) => {
                    const team = teamById.get(row.submissionId);
                    const c = cover.get(row.submissionId);
                    return (
                      <TableRow key={row.submissionId} className="h-10">
                        <TableCell className={`pl-0 num ${c?.full ? "text-foreground" : "text-muted-foreground"}`} title={c?.full ? undefined : "Not fully scored"}>
                          {row.rank ?? "—"}
                        </TableCell>
                        <TableCell className="max-w-36 md:max-w-72">
                          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <Link href={`/backstage/admin/submissions/${row.submissionId}`} className="block min-w-0 truncate hover:underline">
                              {team?.name ?? "Untitled"}
                            </Link>
                            {c?.farApart ? (
                              <Badge variant="destructive" className="md:hidden">
                                Add a judge
                              </Badge>
                            ) : null}
                          </span>
                        </TableCell>
                        <TableCell>
                          <StatusDots states={c?.states ?? []} />
                        </TableCell>
                        <TableCell className="hidden text-right md:table-cell">
                          <span className="inline-flex items-center justify-end gap-2">
                            {c?.farApart ? <Badge variant="destructive">Add a judge</Badge> : null}
                            <span className={`num ${c?.farApart ? "text-foreground" : "text-muted-foreground"}`}>{c?.spread === null || c?.spread === undefined ? "" : c.spread.toFixed(0)}</span>
                          </span>
                        </TableCell>
                        <TableCell className="pr-0 text-right num">{row.average === null ? "—" : `${row.average.toFixed(1)}%`}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </Section>
        );
      })}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
        <p className="num">Weights: {CRITERIA.map((c) => `${c.label} ${c.weight}`).join(" · ")}. Each criterion 1–10; only final scores count.</p>
        <Link href="/backstage/admin/judging/export?round=track" className={buttonVariants({ variant: "outline", size: "sm" })} prefetch={false}>
          <DownloadIcon data-icon="inline-start" />
          Track CSV
        </Link>
      </div>
    </>
  );
}
