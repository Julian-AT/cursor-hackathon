import { ChevronRightIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { EmptyLine } from "@/components/dashboard/EmptyLine";
import { Freshness } from "@/components/dashboard/Freshness";
import { PageBody, PageHeader } from "@/components/dashboard/PageHeader";
import { Section } from "@/components/dashboard/Section";
import { SignOutButton } from "@/components/dashboard/SignOutButton";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button-variants";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemTitle } from "@/components/ui/item";
import { Progress } from "@/components/ui/progress";
import { requireStaff } from "@/lib/access";
import { getEventState } from "@/lib/event-state";
import { CRITERIA, scorePercent } from "@/lib/judging/criteria";
import { judgeQueue } from "@/lib/judging/queries";
import { scoringQueue } from "@/lib/judging/queue";
import { isJudgeOnly } from "@/lib/roles";
import { trackShort } from "@/lib/tracks";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Score teams" };

type Row = Awaited<ReturnType<typeof judgeQueue>>[number];

function TeamRow({ row, next = false }: { row: Row; next?: boolean }) {
  const percent = row.status === "final" ? scorePercent(row.scores) : null;
  return (
    <Item variant={next ? "muted" : "outline"} render={<Link href={`/backstage/judging/${row.id}`} />} className={cn(next && "ring-1 ring-foreground/20")}>
      <ItemContent className="min-w-0">
        <ItemTitle className="w-full min-w-0">
          {next ? <Badge>Next</Badge> : null}
          <span className="truncate">{row.teamName ?? "Untitled"}</span>
          <span className="shrink-0 text-xs font-normal text-muted-foreground">{trackShort(row.track)}</span>
        </ItemTitle>
        {row.pitch ? <ItemDescription className="truncate">{row.pitch}</ItemDescription> : null}
      </ItemContent>
      <ItemActions>
        {percent !== null ? (
          <Badge variant="secondary" className="num">
            {percent.toFixed(0)}%
          </Badge>
        ) : row.status === "draft" ? (
          <Badge variant="outline">Draft</Badge>
        ) : null}
        <ChevronRightIcon className="size-4 text-muted-foreground" />
      </ItemActions>
    </Item>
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
        title="Score teams"
        meta={`${queue.done} of ${queue.total}`}
        actions={
          <>
            <Freshness seconds={25} renderedAt={now.toISOString()} />
            {judgeOnly ? <SignOutButton className="md:hidden" /> : null}
          </>
        }
      />
      <PageBody className="max-w-5xl">
        <div className="grid items-start gap-6 lg:grid-cols-3">
          <div className="flex min-w-0 flex-col gap-6 lg:col-span-2 lg:row-span-2">
            {queue.total === 0 ? (
              <Section title="Your teams">
                <EmptyLine>No teams yet. You get them once the build ends.</EmptyLine>
              </Section>
            ) : null}
            {queue.rounds.map((round) => (
              <Section
                key={round.round}
                title={round.round === "final" ? "Final" : "Track round"}
                meta={`${round.done.length}/${round.open.length + round.done.length}`}
                description={round.round === "final" ? "The finalists pitch live; score each one after their pitch." : "Score each team from its submission, repo and demo."}
              >
                <div className="flex flex-col gap-4">
                  {round.open.length > 0 ? (
                    <ItemGroup className="gap-2">
                      {round.open.map((row) => (
                        <TeamRow key={row.id} row={row} next={row.id === queue.next?.id} />
                      ))}
                    </ItemGroup>
                  ) : (
                    <EmptyLine>All done in this round. Thank you!</EmptyLine>
                  )}
                  {round.done.length > 0 ? (
                    <details className="group">
                      <summary className="flex h-9 cursor-pointer list-none items-center gap-2 text-sm text-muted-foreground hover:text-foreground [&::-webkit-details-marker]:hidden">
                        <ChevronRightIcon className="size-4 transition-transform duration-150 group-open:rotate-90" />
                        <span className="num">Scored · {round.done.length}</span>
                      </summary>
                      <ItemGroup className="mt-2 gap-2">
                        {round.done.map((row) => (
                          <TeamRow key={row.id} row={row} />
                        ))}
                      </ItemGroup>
                    </details>
                  ) : null}
                </div>
              </Section>
            ))}
          </div>
          <div className="order-first flex min-w-0 flex-col gap-6 lg:order-none">
            <Section title="Your progress" action={<Badge variant={state.judgingOpen ? "default" : "outline"}>{state.judgingOpen ? "Open" : "Closed"}</Badge>}>
              <div className="flex flex-col gap-3">
                <p className="num text-3xl font-semibold tracking-tight">
                  {queue.done}
                  <span className="text-lg font-normal text-muted-foreground">/{queue.total}</span>
                </p>
                <Progress value={queue.total ? (queue.done / queue.total) * 100 : 0} aria-label={`${queue.done} of ${queue.total} final`} />
                <p className="text-sm text-muted-foreground">{stateLine}</p>
                {queue.next ? (
                  <Link href={`/backstage/judging/${queue.next.id}`} className={buttonVariants({ className: "w-full" })}>
                    Score {queue.next.teamName ?? "the next team"}
                    <ChevronRightIcon data-icon="inline-end" />
                  </Link>
                ) : null}
                <Link href="/backstage/judging/stats" className={buttonVariants({ variant: "outline", className: "w-full" })}>
                  My stats
                  <ChevronRightIcon data-icon="inline-end" />
                </Link>
              </div>
            </Section>
          </div>
          <div className="flex min-w-0 flex-col gap-6">
            <Section title="How you score" description="Each criterion from 1 to 10; the weights make the total.">
              <ul className="flex flex-col gap-3">
                {CRITERIA.map((criterion) => (
                  <li key={criterion.id} className="flex flex-col gap-0.5">
                    <span className="flex items-center justify-between gap-2 text-sm font-medium">
                      {criterion.label}
                      <Badge variant="outline" className="num">
                        {criterion.weight}%
                      </Badge>
                    </span>
                    <span className="text-xs text-muted-foreground">{criterion.help}</span>
                  </li>
                ))}
              </ul>
            </Section>
          </div>
        </div>
      </PageBody>
    </>
  );
}
