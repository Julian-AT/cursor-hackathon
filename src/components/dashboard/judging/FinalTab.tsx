import Link from "next/link";
import type { ReactNode } from "react";
import { publishResults, resetFinal, startFinal, unpublishResults } from "@/app/backstage/(app)/admin/judging/actions";
import { ActionButton, ConfirmDialog } from "@/components/dashboard/Actions";
import { EmptyLine } from "@/components/dashboard/EmptyLine";
import { FinalistsForm } from "@/components/dashboard/JudgingAdmin";
import { Dot } from "@/components/dashboard/StatusDots";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { JudgingBoard } from "@/lib/judging/board";
import { topPerTrack } from "@/lib/judging/results";
import { TRACK_TITLES, trackShort } from "@/lib/tracks";
import { cn } from "@/lib/utils";
import { relativeVienna } from "@/lib/vienna-time";
import { PitchOrder } from "./JudgeControls";

function Step({ n, title, meta, done, action, children }: { n: number; title: string; meta?: ReactNode; done?: boolean; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="grid grid-cols-[1.75rem_minmax(0,1fr)] gap-x-3 gap-y-2">
      <span
        aria-hidden="true"
        className={cn("flex size-6 items-center justify-center rounded-full text-xs tabular-nums ring-1", done ? "bg-foreground text-background ring-foreground" : "text-muted-foreground ring-v-line")}
      >
        {n}
      </span>
      <div className="flex min-h-6 flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <h2 className="flex items-baseline gap-2 text-sm font-medium">
          {title}
          {meta ? <span className="font-normal text-muted-foreground tabular-nums">{meta}</span> : null}
        </h2>
        {action}
      </div>
      <div className="col-start-2 flex min-w-0 flex-col gap-3">{children}</div>
    </section>
  );
}

export function FinalTab({ board }: { board: JudgingBoard }) {
  const { state, judges, finalists, finalEvaluations, finalRank, finalCover, trackRanks, teamById, cover, ready, now } = board;
  const started = state.finalStartedAt !== null;
  const ordered = finalists.map((id) => teamById.get(id)).filter((team) => team !== undefined);
  const finalScores = finalEvaluations.filter((e) => e.status === "final").length;
  const judgesInFinal = judges.filter((judge) => finalEvaluations.some((e) => e.judgeId === judge.id));

  return (
    <div className="flex max-w-5xl flex-col gap-10">
      <Step n={1} title="Finalists" meta={`${finalists.length} picked${started ? " · fixed" : ""}`} done={finalists.length > 0}>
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
              label: `${teamById.get(row.submissionId)?.name ?? "Untitled"}${row.average === null ? "" : ` · ${row.average.toFixed(1)}%`}`,
            })),
          )}
        />
      </Step>

      <Step n={2} title="Pitch order" meta="judges' final queue and the MC sheet follow it" done={finalists.length > 0}>
        {ordered.length === 0 ? (
          <EmptyLine>Pick finalists first.</EmptyLine>
        ) : (
          <PitchOrder key={finalists.join(",")} finalists={ordered.map((team) => ({ id: team.id, name: team.name ?? "Untitled", track: trackShort(team.track) }))} />
        )}
      </Step>

      <Step
        n={3}
        title="Start final"
        meta={started && state.finalStartedAt ? `started ${relativeVienna(new Date(state.finalStartedAt), now)} · ${finalEvaluations.length} assignments` : null}
        done={started}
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
              disabled={finalists.length === 0 || state.judgingOpen}
            />
            {state.judgingOpen ? <span className="text-sm text-muted-foreground">Close judging first.</span> : null}
          </div>
        )}
      </Step>

      <Step n={4} title="Final scoring" meta={started ? `${finalScores}/${finalEvaluations.length} scores · ${state.judgingOpen ? "open" : "closed"}` : null} done={started && finalScores === finalEvaluations.length && finalScores > 0}>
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
                    <TableCell className="max-w-56 truncate pl-0">
                      {team.name ?? "Untitled"}
                      <span className="ml-2 text-muted-foreground">{finalCover.get(team.id)?.done ?? 0}/{finalCover.get(team.id)?.assigned ?? 0}</span>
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
      </Step>

      <Step
        n={5}
        title="Final ranking"
        done={finalRank.some((row) => row.rank !== null)}
        action={
          <Link href="/backstage/admin/judging/export?round=final" className="text-xs text-muted-foreground underline underline-offset-4" prefetch={false}>
            Final CSV
          </Link>
        }
      >
        {finalRank.length === 0 ? (
          <EmptyLine>No finalists yet.</EmptyLine>
        ) : (
          <Table className="text-[13px]">
            <TableBody>
              {finalRank.map((row) => {
                const team = teamById.get(row.submissionId);
                return (
                  <TableRow key={row.submissionId} className="h-10">
                    <TableCell className="w-10 pl-0 tabular-nums">{row.rank ?? "—"}</TableCell>
                    <TableCell>{team?.name ?? "Untitled"}</TableCell>
                    <TableCell className="text-muted-foreground">{trackShort(team?.track)}</TableCell>
                    <TableCell className="text-muted-foreground tabular-nums">
                      {row.done}/{row.assigned}
                    </TableCell>
                    <TableCell className="pr-0 text-right tabular-nums">{row.average === null ? "—" : `${row.average.toFixed(1)}%`}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </Step>

      <Step
        n={6}
        title="Publish to /results"
        meta={state.results ? `live since ${relativeVienna(new Date(state.results.publishedAt), now)}` : null}
        done={state.results !== null}
        action={
          <span className="flex gap-4 text-xs text-muted-foreground">
            <Link href="/backstage/admin/judging/preview" className="underline underline-offset-4">
              Preview
            </Link>
            <Link href="/backstage/mc" className="underline underline-offset-4">
              MC sheet
            </Link>
            <Link href="/backstage/reveal" className="underline underline-offset-4">
              Reveal
            </Link>
          </span>
        }
      >
        {ready.blocker ? <p className="text-sm text-muted-foreground">{ready.blocker}</p> : ready.summary ? <p className="text-sm text-foreground">{ready.summary}</p> : null}
        <div className="flex flex-wrap items-center gap-3">
          <ConfirmDialog
            key={state.results ? "republish" : "publish"}
            action={publishResults.bind(null, false)}
            label={state.results ? "Publish again" : "Publish results"}
            title={state.results ? "Replace the published results?" : "Publish the results?"}
            consequence={state.results ? "/results switches to the winners from the current scores." : "/results shows the track winners and the final's top three to everyone."}
            disabled={ready.blocker !== null || !ready.complete}
          />
          {!ready.blocker && !ready.complete ? (
            <ConfirmDialog
              key="anyway"
              action={publishResults.bind(null, true)}
              label="Publish anyway…"
              title="Publish with scores missing?"
              consequence={`${ready.summary}. The winners come from the scores that are final now.`}
              variant="link"
            />
          ) : null}
          {state.results ? (
            <>
              <ConfirmDialog key="unpublish" action={unpublishResults} label="Unpublish…" title="Unpublish the results?" consequence="/results shows “coming” again." variant="ghost" destructive />
              <Link href="/results" className="text-sm text-muted-foreground underline underline-offset-4">
                /results
              </Link>
            </>
          ) : null}
        </div>
      </Step>
    </div>
  );
}
