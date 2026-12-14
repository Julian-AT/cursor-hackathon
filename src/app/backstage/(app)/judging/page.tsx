import { ChevronRightIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { EmptyLine } from "@/components/dashboard/EmptyLine";
import { Freshness } from "@/components/dashboard/Freshness";
import { PageBody, PageHeader } from "@/components/dashboard/PageHeader";
import { Section } from "@/components/dashboard/Section";
import { SignOutButton } from "@/components/dashboard/SignOutButton";
import { Progress } from "@/components/ui/progress";
import { requireStaff } from "@/lib/access";
import { getEventState } from "@/lib/event-state";
import { scorePercent } from "@/lib/judging/criteria";
import { judgeQueue } from "@/lib/judging/queries";
import { scoringQueue } from "@/lib/judging/queue";
import { isJudgeOnly } from "@/lib/roles";
import { trackShort } from "@/lib/tracks";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Scoring" };

type Row = Awaited<ReturnType<typeof judgeQueue>>[number];

function TeamRow({ row, next = false }: { row: Row; next?: boolean }) {
  const percent = row.status === "final" ? scorePercent(row.scores) : null;
  return (
    <li>
      <Link
        href={`/backstage/judging/${row.id}`}
        className={cn("flex min-h-16 items-center gap-3 py-2 transition-colors duration-150 hover:bg-muted/40", next && "-mx-3 rounded-lg bg-muted/50 px-3")}
      >
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline gap-2">
            {next ? <span className="text-xs font-medium text-foreground">Next</span> : null}
            <span className="truncate text-foreground">{row.teamName ?? "Untitled"}</span>
            <span className="shrink-0 text-xs text-muted-foreground">{trackShort(row.track)}</span>
          </span>
          {row.pitch ? <span className="block truncate text-sm text-muted-foreground">{row.pitch}</span> : null}
        </span>
        <span className="shrink-0 text-sm text-muted-foreground tabular-nums">{percent !== null ? `${percent.toFixed(0)}%` : row.status === "draft" ? "Draft" : ""}</span>
        <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground" />
      </Link>
    </li>
  );
}

export default async function ScoringPage() {
  const viewer = await requireStaff({ evaluation: ["score"] });
  const [rows, state] = await Promise.all([judgeQueue(viewer.id), getEventState()]);
  const finalStarted = state.finalStartedAt !== null;
  const queue = scoringQueue(rows, finalStarted, state.finalists);
  const judgeOnly = isJudgeOnly(viewer.roles);
  const finalCount = rows.filter((row) => row.round === "final").length;
  const stateLine = finalStarted
    ? `Final started: ${finalCount} ${finalCount === 1 ? "team" : "teams"}${state.judgingOpen ? "" : " · scoring closed"}`
    : state.judgingOpen
      ? "Judging open"
      : "Judging closed";
  const now = new Date();

  return (
    <>
      <PageHeader
        bare={judgeOnly}
        title="Scoring"
        meta={`${queue.done} of ${queue.total}`}
        actions={
          <>
            <Freshness seconds={25} renderedAt={now.toISOString()} />
            {judgeOnly ? <SignOutButton className="md:hidden" /> : null}
          </>
        }
      />
      <PageBody className="mx-auto w-full max-w-2xl gap-6">
        <div className="flex flex-col gap-2">
          <Progress value={queue.total ? (queue.done / queue.total) * 100 : 0} aria-label={`${queue.done} of ${queue.total} final`} />
          <p className="text-sm text-muted-foreground">{stateLine}</p>
        </div>
        {queue.total === 0 ? <EmptyLine>No teams yet. You get them after 18:00.</EmptyLine> : null}
        {queue.rounds.map((round) => (
          <Section key={round.round} title={round.round === "final" ? "Final" : "Track round"} meta={`${round.done.length}/${round.open.length + round.done.length}`}>
            {round.open.length > 0 ? (
              <ul className="flex flex-col divide-y divide-v-line">
                {round.open.map((row) => (
                  <TeamRow key={row.id} row={row} next={row.id === queue.next?.id} />
                ))}
              </ul>
            ) : null}
            {round.done.length > 0 ? (
              <details className="group">
                <summary className="flex h-10 cursor-pointer list-none items-center gap-2 text-sm text-muted-foreground [&::-webkit-details-marker]:hidden">
                  <ChevronRightIcon className="size-4 transition-transform duration-150 group-open:rotate-90" />
                  Done · {round.done.length}
                </summary>
                <ul className="flex flex-col divide-y divide-v-line">
                  {round.done.map((row) => (
                    <TeamRow key={row.id} row={row} />
                  ))}
                </ul>
              </details>
            ) : null}
          </Section>
        ))}
      </PageBody>
    </>
  );
}
