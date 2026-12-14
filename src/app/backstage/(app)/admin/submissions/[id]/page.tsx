import { ExternalLinkIcon } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AuditList } from "@/components/dashboard/AuditList";
import { CorrectAnswerDialog } from "@/components/dashboard/CorrectAnswerDialog";
import { EmptyLine } from "@/components/dashboard/EmptyLine";
import { PageBody, PageHeader } from "@/components/dashboard/PageHeader";
import { RelativeTime } from "@/components/dashboard/RelativeTime";
import { Section } from "@/components/dashboard/Section";
import { SubmissionStatus } from "@/components/dashboard/SubmissionStatus";
import { AssignmentActions } from "@/components/dashboard/JudgingAdmin";
import { WithdrawControl } from "@/components/dashboard/judging/Withdraw";
import { Dot } from "@/components/dashboard/StatusDots";
import { UnlockControl } from "@/components/dashboard/UnlockControl";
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
    <dl className="flex flex-col divide-y divide-v-line border-y border-v-line">
      {fields
        .filter((entry) => entry.section === section)
        .map(({ field }) => {
          const value = answers[answerKey(section, field.id)];
          const label = section === "fixed" ? staffLabel(field) : field.prompt;
          return (
            <div key={field.id} className="group grid gap-1 py-2.5 sm:grid-cols-[9rem_minmax(0,1fr)_auto] sm:gap-4">
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="text-sm whitespace-pre-wrap text-foreground">
                {value === undefined ? <span className="text-muted-foreground">—</span> : formatAnswer(field, value)}
              </dd>
              {admin ? <CorrectAnswerDialog label={label} submissionId={row.id} section={section} field={field} value={value} /> : null}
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
          <a href={`https://github.com/${row.repoFullName}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-mono text-xs text-muted-foreground hover:text-foreground">
            {row.repoFullName}
            <ExternalLinkIcon className="size-3.5" />
          </a>
        }
      />
      <PageBody className="desk:grid desk:grid-cols-[minmax(0,1fr)_20rem] desk:items-start">
        <div className="flex min-w-0 flex-col gap-8">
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

        <div className="flex flex-col gap-8">
          <Section title="Status">
            <dl className="grid grid-cols-[6rem_1fr] gap-y-2 text-sm">
              <dt className="text-muted-foreground">State</dt>
              <dd>
                {row.status === "submitted" ? "Handed in" : null}
                <SubmissionStatus
                  status={row.status}
                  reopenedUntil={admin ? row.reopenedUntil : null}
                  analysis={analysis?.error === "skipped" || analysis?.error === "disabled" ? "fallback" : (analysis?.status ?? null)}
                  now={now}
                />
              </dd>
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
                {judges.length === 0 ? (
                  <EmptyLine>No judge yet.</EmptyLine>
                ) : (
                  <ul className="flex flex-col divide-y divide-v-line border-y border-v-line text-sm">
                    {judges.map((judge) => {
                      const score = judge.status === "final" ? scorePercent(judge.scores) : null;
                      return (
                        <li key={judge.id} className="flex min-h-10 items-center gap-2 py-1">
                          <Dot state={judge.status} />
                          <span className="min-w-0 flex-1 truncate">
                            {judge.judgeName}
                            {judge.round === "final" ? <span className="text-muted-foreground"> · final</span> : null}
                          </span>
                          <span className="text-muted-foreground tabular-nums">{score === null ? "" : `${score.toFixed(0)}%`}</span>
                          {judge.round === "final" || !state?.finalStartedAt ? <AssignmentActions evaluationId={judge.id} final={judge.status === "final"} /> : null}
                        </li>
                      );
                    })}
                  </ul>
                )}
                {state && !state.finalStartedAt && !state.results ? <WithdrawControl submissionId={row.id} withdrawn={state.withdrawn.includes(row.id)} /> : null}
                {state && (state.finalStartedAt || state.results) && state.withdrawn.includes(row.id) ? <p className="text-sm">Withdrawn from judging</p> : null}
              </Section>
              <Section title="Unlock">
                <UnlockControl submissionId={row.id} left={left} />
              </Section>
              <Section title="History">
                <AuditList entries={history} />
              </Section>
            </>
          ) : null}
        </div>
      </PageBody>
    </>
  );
}
