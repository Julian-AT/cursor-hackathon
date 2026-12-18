import { ExternalLinkIcon } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AuditList } from "@/components/dashboard/AuditList";
import { CorrectAnswerDialog } from "@/components/dashboard/CorrectAnswerDialog";
import { TeamNotes } from "@/components/dashboard/help/TeamNotes";
import { EmptyLine } from "@/components/dashboard/EmptyLine";
import { PageBody, PageHeader } from "@/components/dashboard/PageHeader";
import { RelativeTime } from "@/components/dashboard/RelativeTime";
import { Section } from "@/components/dashboard/Section";
import { SubmissionStatus } from "@/components/dashboard/SubmissionStatus";
import { AssignmentActions } from "@/components/dashboard/JudgingAdmin";
import { WithdrawControl } from "@/components/dashboard/judging/Withdraw";
import { Dot } from "@/components/dashboard/StatusDots";
import { UnlockControl } from "@/components/dashboard/UnlockControl";
import { Badge } from "@/components/ui/badge";
import { can, requireStaff } from "@/lib/access";
import { getSubmission, recentAudit } from "@/lib/admin/queries";
import { getEventState } from "@/lib/event-state";
import { scorePercent } from "@/lib/judging/criteria";
import { teamEvaluations } from "@/lib/judging/queries";
import { answerKey, formatAnswer, formFields, payloadAnswers, staffLabel } from "@/lib/submission/fields";
import { clockVienna, minutesLeft } from "@/lib/vienna-time";

export const metadata: Metadata = { title: "Team" };

export default async function SubmissionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const viewer = await requireStaff({ submission: ["read"] });
  const admin = can(viewer, { submission: ["correct"] });
  const unlocks = can(viewer, { team: ["unlocks"] });
  const { id } = await params;
  const row = await getSubmission(id);
  if (!row) notFound();
  const [history, judges, state] = admin ? await Promise.all([recentAudit({ limit: 50, targetId: row.id }), teamEvaluations(row.id), getEventState()]) : [[], [], null];
  const now = new Date();
  const answers = payloadAnswers(row.payload);
  const fields = formFields(row.payload.ai.questions);
  const remaining = row.reopenedUntil ? minutesLeft(row.reopenedUntil, now) : null;
  const left = row.reopenedUntil && remaining ? `until ${clockVienna(row.reopenedUntil)} · ${remaining}` : null;
  const track = typeof row.payload.fixed.track === "string" ? row.payload.fixed.track : null;
  const name = typeof row.payload.fixed.name === "string" ? row.payload.fixed.name : "Untitled";
  const analysis = row.analysis;

  const answerList = (section: "fixed" | "ai") => (
    <dl className="flex flex-col divide-y divide-v-line">
      {fields
        .filter((entry) => entry.section === section)
        .map(({ field }) => {
          const value = answers[answerKey(section, field.id)];
          const label = section === "fixed" ? staffLabel(field) : field.prompt;
          return (
            <div
              key={field.id}
              className="group grid grid-cols-[minmax(0,1fr)_auto] gap-x-2 gap-y-0.5 py-2.5 first:pt-0 last:pb-0 sm:grid-cols-[9rem_minmax(0,1fr)_auto] sm:gap-x-4"
            >
              <dt className="col-start-1 row-start-1 text-sm text-muted-foreground">{label}</dt>
              <dd className="col-start-1 row-start-2 text-sm whitespace-pre-wrap text-foreground sm:col-start-2 sm:row-start-1">
                {value === undefined ? <span className="text-muted-foreground">—</span> : formatAnswer(field, value)}
              </dd>
              {admin ? (
                <CorrectAnswerDialog
                  label={label}
                  submissionId={row.id}
                  section={section}
                  field={field}
                  value={value}
                  className="col-start-2 row-span-2 row-start-1 -my-1 sm:col-start-3 sm:row-span-1"
                />
              ) : null}
            </div>
          );
        })}
    </dl>
  );

  return (
    <>
      <PageHeader
        title={name}
        meta={`${track ?? "No track"} · @${row.submitterLogin}`}
        actions={
          <a
            href={`https://github.com/${row.repoFullName}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-w-0 items-center gap-1 font-mono text-xs text-muted-foreground hover:text-foreground"
          >
            <span className="truncate">{row.repoFullName}</span>
            <ExternalLinkIcon className="size-3.5 shrink-0" />
          </a>
        }
      />
      <PageBody className="desk:grid desk:grid-cols-[minmax(0,1fr)_22rem] desk:grid-rows-[auto_1fr] desk:items-start">
        <div className="flex min-w-0 flex-col gap-6 desk:col-start-2 desk:row-start-1">
          <Section title="Status">
            <dl className="grid grid-cols-[6rem_minmax(0,1fr)] items-center gap-x-3 gap-y-2.5 text-sm">
              <dt className="text-muted-foreground">State</dt>
              <dd>
                <SubmissionStatus
                  status={row.status}
                  reopenedUntil={unlocks ? row.reopenedUntil : null}
                  analysis={analysis?.error === "skipped" || analysis?.error === "disabled" ? "fallback" : (analysis?.status ?? null)}
                  now={now}
                />
              </dd>
              <dt className="text-muted-foreground">Track</dt>
              <dd className="truncate">{track ?? "—"}</dd>
              <dt className="text-muted-foreground">By</dt>
              <dd className="truncate font-mono text-xs">@{row.submitterLogin}</dd>
              <dt className="text-muted-foreground">Handed in</dt>
              <dd>{row.submittedAt ? <RelativeTime date={row.submittedAt} now={now} /> : "—"}</dd>
              <dt className="text-muted-foreground">Updated</dt>
              <dd>
                <RelativeTime date={row.updatedAt} now={now} />
              </dd>
            </dl>
          </Section>
          {admin ? (
            <>
              <Section title="Judging" meta={judges.length ? `${judges.filter((j) => j.status === "final").length}/${judges.length} final` : null}>
                <div className="flex flex-col gap-3">
                  {judges.length === 0 ? (
                    <EmptyLine>No judge yet.</EmptyLine>
                  ) : (
                    <ul className="flex flex-col divide-y divide-v-line text-sm">
                      {judges.map((judge) => {
                        const score = judge.status === "final" ? scorePercent(judge.scores) : null;
                        return (
                          <li key={judge.id} className="flex min-h-10 items-center gap-2 py-1 first:pt-0 last:pb-0">
                            <Dot state={judge.status} />
                            <span className="min-w-0 flex-1 truncate">
                              {judge.judgeName}
                              {judge.round === "final" ? <span className="text-muted-foreground"> · final</span> : null}
                            </span>
                            <span className="text-muted-foreground num">{score === null ? "" : `${score.toFixed(0)}%`}</span>
                            {judge.round === "final" || !state?.finalStartedAt ? <AssignmentActions evaluationId={judge.id} final={judge.status === "final"} /> : null}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                  {state && !state.finalStartedAt && !state.results ? <WithdrawControl submissionId={row.id} withdrawn={state.withdrawn.includes(row.id)} /> : null}
                  {state && (state.finalStartedAt || state.results) && state.withdrawn.includes(row.id) ? (
                    <Badge variant="outline" className="font-normal">
                      Withdrawn from judging
                    </Badge>
                  ) : null}
                </div>
              </Section>
              <Section title="Unlock" description="Counted from the deadline, or from now if later.">
                <UnlockControl submissionId={row.id} left={left} />
              </Section>
            </>
          ) : null}
        </div>

        <div className="flex min-w-0 flex-col gap-6 desk:col-start-1 desk:row-span-2 desk:row-start-1">
          <Section title="Answers">{answerList("fixed")}</Section>
          <Section title="AI summary" meta={analysis?.commitSha ? `${analysis.status} · ${analysis.commitSha.slice(0, 7)}` : analysis?.status}>
            {analysis?.summary ? (
              <p className="text-sm whitespace-pre-wrap text-foreground">{analysis.summary}</p>
            ) : (
              <EmptyLine>{analysis?.status === "running" ? "Still running." : analysis?.status === "failed" ? `Failed: ${analysis.error ?? "no details"}` : "None yet."}</EmptyLine>
            )}
          </Section>
          <Section title="Repo Q&A">{row.payload.ai.questions.length > 0 ? answerList("ai") : <EmptyLine>None yet.</EmptyLine>}</Section>
        </div>

        {can(viewer, { note: ["read"] }) ? (
          <div className="min-w-0 desk:col-start-2">
            <TeamNotes submissionId={row.id} />
          </div>
        ) : null}
        {admin ? (
          <Section title="History" className="desk:col-start-2 desk:row-start-2">
            <AuditList entries={history} />
          </Section>
        ) : null}
      </PageBody>
    </>
  );
}
