import { ArrowLeftIcon, ExternalLinkIcon, VideoOffIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { PageBody, PageHeader } from "@/components/dashboard/PageHeader";
import { RecuseDialog } from "@/components/dashboard/Recuse";
import { ScoreForm } from "@/components/dashboard/ScoreForm";
import { buttonVariants } from "@/components/ui/button-variants";
import { requireStaff } from "@/lib/access";
import { getEventState } from "@/lib/event-state";
import { judgeQueue, ownEvaluation } from "@/lib/judging/queries";
import { nextAfter, scoringQueue } from "@/lib/judging/queue";
import { answerKey, formatAnswer, formFields, payloadAnswers } from "@/lib/submission/fields";
import { trackShort } from "@/lib/tracks";

export const metadata: Metadata = { title: "Score" };

function text(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value : null;
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-1.5">
      <h2 className="text-xs text-muted-foreground">{title}</h2>
      <div className="text-[15px] leading-relaxed text-foreground">{children}</div>
    </section>
  );
}

export default async function ScorePage({ params }: { params: Promise<{ evaluationId: string }> }) {
  const viewer = await requireStaff({ evaluation: ["score"] });
  const { evaluationId } = await params;
  const [row, state, queueRows] = await Promise.all([ownEvaluation(evaluationId, viewer.id), getEventState(), judgeQueue(viewer.id)]);
  const finalStarted = state.finalStartedAt !== null;
  if (!row || (row.evaluation.round === "final" && !finalStarted)) notFound();
  const { evaluation, submission } = row;
  const fixed = submission.payload.fixed;
  const answers = payloadAnswers(submission.payload);
  const aiFields = formFields(submission.payload.ai.questions).filter((entry) => entry.section === "ai");
  const name = text(fixed.name) ?? "Untitled";
  const demo = text(fixed.demo);
  const notes = text(fixed.notes);
  const queue = scoringQueue(queueRows, finalStarted, state.finalists);
  const next = nextAfter(queueRows, evaluation.id, finalStarted, state.finalists);

  return (
    <>
      <PageHeader
        title={name}
        meta={`${trackShort(text(fixed.track))}${evaluation.round === "final" ? " · Final" : ""} · ${queue.done}/${queue.total}`}
        actions={
          <Link href="/backstage/judging" className={buttonVariants({ variant: "ghost", size: "sm" })}>
            <ArrowLeftIcon data-icon="inline-start" />
            Your teams
          </Link>
        }
      />
      <PageBody className="max-w-6xl">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_25rem] lg:items-start">
          <article className="flex min-w-0 flex-col gap-6 lg:rounded-xl lg:bg-card lg:p-6 lg:ring-1 lg:ring-foreground/10">
            {text(fixed.pitch) ? <p className="text-lg leading-snug text-foreground">{text(fixed.pitch)}</p> : null}
            <div className="flex flex-wrap gap-2">
              {demo ? (
                <a href={demo} target="_blank" rel="noreferrer" className={buttonVariants({ size: "lg" })}>
                  Demo
                  <ExternalLinkIcon data-icon="inline-end" />
                </a>
              ) : (
                <span className="inline-flex h-10 items-center gap-2 rounded-lg px-3 text-sm text-foreground ring-1 ring-border">
                  <VideoOffIcon className="size-4 text-muted-foreground" />
                  No demo
                </span>
              )}
              <a href={`https://github.com/${submission.repoFullName}`} target="_blank" rel="noreferrer" className={buttonVariants({ variant: "outline", size: "lg" })}>
                Repo
                <ExternalLinkIcon data-icon="inline-end" />
              </a>
            </div>
            <Block title="How it works">
              <p className="whitespace-pre-wrap">{text(fixed.what) ?? "—"}</p>
            </Block>
            <Block title="AI summary">
              <p className="whitespace-pre-wrap">{submission.analysis?.summary ?? "None for this repo."}</p>
            </Block>
            {aiFields.length > 0 ? (
              <Block title="Repo Q&A">
                <dl className="flex flex-col gap-3">
                  {aiFields.map(({ field }) => {
                    const value = answers[answerKey("ai", field.id)];
                    return (
                      <div key={field.id} className="flex flex-col gap-0.5">
                        <dt className="text-sm text-muted-foreground">{field.prompt}</dt>
                        <dd>{value === undefined ? "—" : formatAnswer(field, value)}</dd>
                      </div>
                    );
                  })}
                </dl>
              </Block>
            ) : null}
            {notes ? (
              <Block title="Notes for judges">
                <p className="whitespace-pre-wrap">{notes}</p>
              </Block>
            ) : null}
            {evaluation.status !== "final" && (evaluation.round === "final" || !finalStarted) ? (
              <div className="border-t border-border pt-3">
                <RecuseDialog evaluationId={evaluation.id} team={name} />
              </div>
            ) : null}
          </article>

          <div className="lg:sticky lg:top-20">
            <ScoreForm
              // Remount only when final-ness changes: "assigned" → "draft" after the first autosave must not reset taps.
              key={evaluation.status === "final" ? "final" : "open"}
              evaluationId={evaluation.id}
              final={evaluation.status === "final"}
              open={state.judgingOpen && (evaluation.round === "final" || !finalStarted)}
              initialScores={evaluation.scores}
              initialNote={evaluation.note ?? ""}
              next={next ? { href: `/backstage/judging/${next.id}`, name: next.teamName ?? "Untitled" } : null}
            />
          </div>
        </div>
      </PageBody>
    </>
  );
}
