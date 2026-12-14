import Link from "next/link";
import { EmptyLine } from "@/components/dashboard/EmptyLine";
import { Section } from "@/components/dashboard/Section";
import { StatusDots } from "@/components/dashboard/StatusDots";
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
          <Section key={track} title={track} meta={rows.length}>
            {rows.length === 0 ? (
              <EmptyLine>No team handed in.</EmptyLine>
            ) : (
              <Table className="text-[13px]">
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="w-10 pl-0">#</TableHead>
                    <TableHead>Team</TableHead>
                    <TableHead className="w-24">Scores</TableHead>
                    <TableHead className="w-28 text-right" title={`More than ${SPREAD_LIMIT} points apart: add a judge`}>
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
                        <TableCell className={`pl-0 tabular-nums ${c?.full ? "text-foreground" : "text-muted-foreground"}`} title={c?.full ? undefined : "Not fully scored"}>
                          {row.rank ?? "—"}
                        </TableCell>
                        <TableCell className="max-w-72 truncate">
                          <Link href={`/backstage/admin/submissions/${row.submissionId}`} className="hover:underline">
                            {team?.name ?? "Untitled"}
                          </Link>
                        </TableCell>
                        <TableCell>
                          <StatusDots states={c?.states ?? []} />
                        </TableCell>
                        <TableCell className={`text-right tabular-nums ${c?.farApart ? "text-foreground" : "text-muted-foreground"}`}>
                          {c?.spread === null || c?.spread === undefined ? "" : c.farApart ? `${c.spread.toFixed(0)} · add a judge` : c.spread.toFixed(0)}
                        </TableCell>
                        <TableCell className="pr-0 text-right tabular-nums">{row.average === null ? "—" : `${row.average.toFixed(1)}%`}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </Section>
        );
      })}
      <p className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>Weights: {CRITERIA.map((c) => `${c.label} ${c.weight}`).join(" · ")}. Each criterion 1–10; only final scores count.</span>
        <Link href="/backstage/admin/judging/export?round=track" className="underline underline-offset-4" prefetch={false}>
          Track CSV
        </Link>
      </p>
    </>
  );
}
