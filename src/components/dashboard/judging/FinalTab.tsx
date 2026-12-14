import { CheckIcon } from "lucide-react";
import Link from "next/link";
import { publishResults, resetFinal, startFinal, unpublishResults } from "@/app/backstage/(app)/admin/judging/actions";
import { ActionButton, ConfirmDialog } from "@/components/dashboard/Actions";
import { EmptyLine } from "@/components/dashboard/EmptyLine";
import { FinalistsForm } from "@/components/dashboard/JudgingAdmin";
import { Section } from "@/components/dashboard/Section";
import { Dot } from "@/components/dashboard/StatusDots";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button-variants";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { JudgingBoard } from "@/lib/judging/board";
import { topPerTrack } from "@/lib/judging/results";
import { TRACK_TITLES, trackShort } from "@/lib/tracks";
import { relativeVienna } from "@/lib/vienna-time";
import { PitchOrder } from "./JudgeControls";

function Step({ n, title, done }: { n: number; title: string; done: boolean }) {
  return (
    <span className="flex items-center gap-2">
      <Badge variant={done ? "default" : "outline"} className="size-5 px-0 num">
        {done ? (
          <>
            <CheckIcon aria-hidden="true" />
            <span className="sr-only">{n}, done:</span>
          </>
        ) : (
          n
        )}
      </Badge>
      {title}
    </span>
  );
}

const LINK = buttonVariants({ variant: "outline", size: "sm" });

export function FinalTab({ board }: { board: JudgingBoard }) {
  const { state, judges, finalists, finalEvaluations, finalRank, finalCover, trackRanks, teamById, cover, ready, now } = board;
  const started = state.finalStartedAt !== null;
  const ordered = finalists.map((id) => teamById.get(id)).filter((team) => team !== undefined);
  const finalScores = finalEvaluations.filter((e) => e.status === "final").length;
  const judgesInFinal = judges.filter((judge) => finalEvaluations.some((e) => e.judgeId === judge.id));
  const startBlocker = finalists.length === 0 ? "Pick finalists first." : state.judgingOpen ? "Close judging first." : null;
  const publishable = ready.blocker === null && ready.complete;

  return (
    <>
      <Section
        title={<Step n={1} title="Finalists" done={finalists.length > 0} />}
        meta={`${finalists.length} picked`}
        description={started ? "Fixed: the final has started." : "Tick teams by hand, or take the top 1, 2 or 3 of every track. Partial: not every judge has finalized, so the rank may still move."}
      >
        <FinalistsForm
          key={`${state.finalists.join(",")}:${state.finalStartedAt ?? ""}`}
          locked={started}
          selected={finalists}
          top={{ 1: topPerTrack(trackRanks, 1), 2: topPerTrack(trackRanks, 2), 3: topPerTrack(trackRanks, 3) }}
          candidates={TRACK_TITLES.flatMap((track) =>
            trackRanks[track].map((row) => ({
              id: row.submissionId,
              track,
              rank: row.rank,
              partial: !cover.get(row.submissionId)?.full,
              label: teamById.get(row.submissionId)?.name ?? "Untitled",
              score: row.average === null ? null : `${row.average.toFixed(1)}%`,
            })),
          )}
        />
      </Section>

      <Section title={<Step n={2} title="Pitch order" done={finalists.length > 0} />} description="The judges' final queue and the MC sheet follow this order.">
        {ordered.length === 0 ? (
          <EmptyLine>Pick finalists first.</EmptyLine>
        ) : (
          <PitchOrder key={finalists.join(",")} finalists={ordered.map((team) => ({ id: team.id, name: team.name ?? "Untitled", track: trackShort(team.track) }))} />
        )}
      </Section>

      <Section
        title={<Step n={3} title="Start final" done={started} />}
        meta={started ? `${finalEvaluations.length} assignments` : null}
        description={
          started && state.finalStartedAt
            ? `Started ${relativeVienna(new Date(state.finalStartedAt), now)}.`
            : "Every present judge gets every finalist except their own team."
        }
        action={
          started || state.finalists.length ? (
            <ConfirmDialog
              key="reset"
              action={resetFinal}
              label="Reset final…"
              title="Reset the final?"
              consequence="Deletes every final-round score and clears the finalists, the start time and published results."
              variant="ghost"
              destructive
            />
          ) : null
        }
      >
        {started ? (
          <ActionButton action={startFinal}>Add missing assignments</ActionButton>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <ConfirmDialog
              key="start"
              action={startFinal}
              label="Start final"
              title="Start the final?"
              consequence="Every present judge gets every finalist except their own team; finalists and track scores are frozen. Scoring stays closed until you open it."
              variant={startBlocker ? "outline" : "default"}
              disabled={startBlocker !== null}
            />
            {startBlocker ? <span className="text-sm text-muted-foreground">{startBlocker}</span> : null}
          </div>
        )}
      </Section>

      <Section
        title={<Step n={4} title="Final scoring" done={started && finalScores === finalEvaluations.length && finalScores > 0} />}
        meta={started ? `${finalScores}/${finalEvaluations.length} final` : null}
        action={started ? <Badge variant={state.judgingOpen ? "default" : "outline"}>{state.judgingOpen ? "Open" : "Closed"}</Badge> : null}
      >
        {!started ? (
          <EmptyLine>Starts with the final.</EmptyLine>
        ) : (
          <div className="overflow-x-auto">
            <Table className="text-[13px]">
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-0">Finalist</TableHead>
                  {judgesInFinal.map((judge) => (
                    <TableHead key={judge.id} className="w-10 text-center" title={judge.name}>
                      {judge.name
                        .split(/\s+/)
                        .map((part) => part[0])
                        .join("")
                        .slice(0, 2)}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {ordered.map((team) => (
                  <TableRow key={team.id} className="h-10">
                    <TableCell className="max-w-40 truncate pl-0 md:max-w-56">
                      {team.name ?? "Untitled"}
                      <span className="ml-2 text-muted-foreground num">
                        {finalCover.get(team.id)?.done ?? 0}/{finalCover.get(team.id)?.assigned ?? 0}
                      </span>
                    </TableCell>
                    {judgesInFinal.map((judge) => {
                      const cell = finalEvaluations.find((e) => e.judgeId === judge.id && e.submissionId === team.id);
                      return (
                        <TableCell key={judge.id} className="text-center" title={cell ? `${judge.name}: ${cell.status}` : `${judge.name}: on this team`}>
                          {cell ? <Dot state={cell.status} className="align-middle" /> : <span className="text-muted-foreground">·</span>}
                        </TableCell>
                      );
                    })}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Section>

      <Section
        title={<Step n={5} title="Final ranking" done={finalRank.some((row) => row.rank !== null)} />}
        action={
          <Link href="/backstage/admin/judging/export?round=final" className={LINK} prefetch={false}>
            Final CSV
          </Link>
        }
      >
        {finalRank.length === 0 ? (
          <EmptyLine>No finalists yet.</EmptyLine>
        ) : (
          <Table className="text-[13px]">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-10 pl-0">#</TableHead>
                <TableHead>Finalist</TableHead>
                <TableHead className="hidden md:table-cell">Track</TableHead>
                <TableHead className="hidden md:table-cell">Scores</TableHead>
                <TableHead className="pr-0 text-right">Score</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {finalRank.map((row) => {
                const team = teamById.get(row.submissionId);
                return (
                  <TableRow key={row.submissionId} className="h-10">
                    <TableCell className="pl-0 num">{row.rank ?? "—"}</TableCell>
                    <TableCell className="max-w-40 truncate md:max-w-72">{team?.name ?? "Untitled"}</TableCell>
                    <TableCell className="hidden text-muted-foreground md:table-cell">{trackShort(team?.track)}</TableCell>
                    <TableCell className="hidden text-muted-foreground num md:table-cell">
                      {row.done}/{row.assigned}
                    </TableCell>
                    <TableCell className="pr-0 text-right num">{row.average === null ? "—" : `${row.average.toFixed(1)}%`}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </Section>

      <Section
        title={<Step n={6} title="Publish to /results" done={state.results !== null} />}
        description={ready.blocker ?? ready.summary ?? undefined}
        action={state.results ? <Badge>Live</Badge> : <Badge variant="outline">Not public</Badge>}
        contentClassName="flex flex-col gap-4"
      >
        <div className="flex flex-wrap items-center gap-3">
          <ConfirmDialog
            key={state.results ? "republish" : "publish"}
            action={publishResults.bind(null, false)}
            label={state.results ? "Publish again" : "Publish results"}
            title={state.results ? "Replace the published results?" : "Publish the results?"}
            consequence={state.results ? "/results switches to the winners from the current scores." : "/results shows the track winners and the final's top three to everyone."}
            variant={publishable ? "default" : "outline"}
            disabled={!publishable}
          />
          {!ready.blocker && !ready.complete ? (
            <ConfirmDialog
              key="anyway"
              action={publishResults.bind(null, true)}
              label="Publish anyway…"
              title="Publish with scores missing?"
              consequence={`${ready.summary}. The winners come from the scores that are final now.`}
              variant="ghost"
            />
          ) : null}
          {state.results ? (
            <ConfirmDialog key="unpublish" action={unpublishResults} label="Unpublish…" title="Unpublish the results?" consequence="/results shows “coming” again." variant="ghost" destructive />
          ) : null}
          {state.results ? <span className="text-sm text-muted-foreground">Live since {relativeVienna(new Date(state.results.publishedAt), now)}</span> : null}
        </div>
        <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
          <Link href="/backstage/admin/judging/preview" className={LINK}>
            Preview
          </Link>
          <Link href="/backstage/mc" className={LINK}>
            MC sheet
          </Link>
          <Link href="/backstage/reveal" className={LINK}>
            Reveal
          </Link>
          {state.results ? (
            <Link href="/results" className={LINK}>
              /results
            </Link>
          ) : null}
        </div>
      </Section>
    </>
  );
}
