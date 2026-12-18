"use client";

import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import { CircleAlertIcon } from "lucide-react";
import { saveAnswer, submitSubmission } from "@/app/submit/actions";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { needsHubSubmission } from "@/lib/challenges";
import type { RepoPicker } from "@/lib/github";
import type { AnalysisView } from "@/lib/submission/analysis";
import { answerKey, type Answers, firstIncomplete, formFields, type SectionField, validateAnswer } from "@/lib/submission/fields";
import type { Answer } from "@/lib/submission/question";
import type { Suggestions } from "@/lib/submission/suggestions";
import { AnalysisWaiting } from "./AnalysisWaiting";
import { ChoiceAnswer } from "./ChoiceAnswer";
import { CryptoHubNote } from "./CryptoHub";
import { DoneScreen } from "./DoneScreen";
import { QuestionShell } from "./QuestionShell";
import { RepoStep } from "./RepoStep";
import { ReviewScreen } from "./ReviewScreen";
import { ScaleAnswer } from "./ScaleAnswer";
import { SubmitShell } from "./SubmitShell";
import { TextAnswer } from "./TextAnswer";
import { UserMenu } from "./UserMenu";
import { useAnalysis } from "./useAnalysis";
import { useSuggestions } from "./useSuggestions";

interface SubmitFlowProps {
  userName: string;
  /** Null until the user has picked a repo; only the repo question is reachable then. */
  repoFullName: string | null;
  /** Server-fetched for the first repo pick. */
  picker?: RepoPicker;
  initialAnalysis: AnalysisView;
  /** Stored suggestions for the current repo, empty when none were generated yet. */
  initialSuggestions: Suggestions;
  initialAnswers: Answers;
  initiallySubmitted: boolean;
  initialSubmittedAt: string | null;
  open: boolean;
  /** The effective deadline (ISO), which an admin may have moved. */
  deadline: string;
}

/**
 * Screens are addressed by id, not position, so AI questions arriving mid-flow never move anyone:
 * "repo", one answer key per question, "waiting" (until the AI questions exist), "review", "done".
 */
type ScreenId = string;
const REPO = "repo";
const WAITING = "waiting";
const REVIEW = "review";
const DONE = "done";

/** The whole submission, one question per page, under a slim back-and-progress bar. */
export function SubmitFlow(props: SubmitFlowProps) {
  const { userName, repoFullName, picker, initialAnalysis, initialAnswers, initiallySubmitted, initialSubmittedAt, open } = props;
  const { view, failed: analysisFailed, retry, skip: skipAnalysis } = useAnalysis(repoFullName, initialAnalysis);
  // The repo being picked right now, so suggestions start before the pick is saved.
  const [pickingRepo, setPickingRepo] = useState<string | null>(null);
  const suggestions = useSuggestions(pickingRepo ?? repoFullName, props.initialSuggestions);

  const aiQuestions = (view.status === "ready" || view.status === "failed") && view.questions.length ? view.questions : null;
  const fields = useMemo(() => formFields(aiQuestions ?? []), [aiQuestions]);
  const screens = useMemo<ScreenId[]>(
    () => [
      REPO,
      ...fields.filter((entry) => entry.section === "fixed").map(({ section, field }) => answerKey(section, field.id)),
      ...(aiQuestions ? fields.filter((entry) => entry.section === "ai").map(({ section, field }) => answerKey(section, field.id)) : [WAITING]),
      REVIEW,
      DONE,
    ],
    [fields, aiQuestions],
  );

  const [answers, setAnswers] = useState<Answers>(initialAnswers);
  const [screenId, setScreenId] = useState<ScreenId>(() => {
    if (!repoFullName) return REPO;
    if (!open) return REVIEW;
    if (initiallySubmitted) return DONE;
    const missing = firstIncomplete(fields, initialAnswers);
    if (missing >= 0) return answerKey(fields[missing].section, fields[missing].field.id);
    return aiQuestions ? REVIEW : WAITING;
  });
  const [trackedRepo, setTrackedRepo] = useState(repoFullName);
  const [returnToReview, setReturnToReview] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** The current screen's unconfirmed input; undefined means unchanged, so OK confirms the stored answer. */
  const [draft, setDraft] = useState<unknown>(undefined);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(initiallySubmitted);
  const [submittedAt, setSubmittedAt] = useState(initialSubmittedAt);
  const [submitting, startSubmit] = useTransition();
  const [, startSave] = useTransition();

  // Switching repo clears the AI questions and their answers on the server and reopens the draft; mirror that here.
  if (trackedRepo !== repoFullName) {
    setTrackedRepo(repoFullName);
    setSubmitted(false);
    setAnswers((prev) => Object.fromEntries(Object.entries(prev).filter(([key]) => !key.startsWith("ai:"))));
  }

  // A screen can disappear under the user: "waiting" when the AI questions land (move on to the first of them),
  // or an AI question after a repo switch (back to waiting).
  const firstAi = fields.find((entry) => entry.section === "ai");
  const activeId: ScreenId = screens.includes(screenId)
    ? screenId
    : screenId === WAITING && firstAi
      ? answerKey(firstAi.section, firstAi.field.id)
      : screens.includes(WAITING)
        ? WAITING
        : REVIEW;
  const position = screens.indexOf(activeId);

  const go = useCallback((next: ScreenId) => {
    setError(null);
    setDraft(undefined);
    setReturnToReview(false);
    setScreenId(next);
  }, []);

  const fieldIndex = (id: ScreenId) => fields.findIndex(({ section, field }) => answerKey(section, field.id) === id);
  const currentIndex = fieldIndex(activeId);
  const current = currentIndex >= 0 ? fields[currentIndex] : null;
  const missing = firstIncomplete(fields, answers);
  const isAnswered = (id: ScreenId) => answers[id] !== undefined;
  const readyForReview = aiQuestions !== null && missing < 0;

  /** The furthest screen ahead a user may move to: up to the first unanswered required question, then waiting or review. */
  const frontier = missing >= 0 ? screens.indexOf(answerKey(fields[missing].section, fields[missing].field.id)) : screens.indexOf(aiQuestions ? REVIEW : WAITING);
  const reachable = (id: ScreenId): boolean => {
    if (!repoFullName || id === DONE) return false;
    if (id === REVIEW) return readyForReview;
    const at = screens.indexOf(id);
    return at >= 0 && (at <= frontier || isAnswered(id));
  };

  const commit = (entry: SectionField, raw: unknown) => {
    const result = validateAnswer(entry.field, raw);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    const key = answerKey(entry.section, entry.field.id);
    const nextAnswers = { ...answers };
    if (result.value === null) delete nextAnswers[key];
    else nextAnswers[key] = result.value;
    setAnswers(nextAnswers);
    // Back to review only if it can still be submitted: a repo switch since may have cleared the AI questions.
    const canReview = aiQuestions !== null && firstIncomplete(fields, nextAnswers) < 0;
    go(returnToReview && canReview ? REVIEW : screens[position + 1]);
    const number = currentIndex + 2;
    startSave(async () => {
      const saved = await saveAnswer(entry.section, entry.field.id, raw);
      setSaveError(saved.ok ? null : `Question ${number} wasn't saved: ${saved.error}`);
    });
  };

  const submit = () =>
    startSubmit(async () => {
      const result = await submitSubmission();
      if (result.ok) {
        setSubmitted(true);
        setSubmittedAt(result.submittedAt);
        go(DONE);
        return;
      }
      if (!result.key || !screens.includes(result.key)) {
        setSaveError(result.error);
        return;
      }
      go(result.key);
      setReturnToReview(true);
      setError(result.error);
    });

  useEffect(() => {
    if (activeId !== REVIEW || !open || !readyForReview) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Enter" || event.repeat || submitting) return;
      if (event.target instanceof HTMLElement && event.target.closest("a, button, input, textarea")) return;
      submit();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const totalQuestions = fields.length + 1;
  const totalLabel = `${totalQuestions}${aiQuestions ? "" : "+"}`;
  const nameAnswer = answers[answerKey("fixed", "name")];
  const projectName = typeof nameAnswer === "string" ? nameAnswer : "";
  const trackKey = answerKey("fixed", "track");
  const cryptoHub = needsHubSubmission(answers[trackKey]);
  const cryptoHubNote = activeId === trackKey && needsHubSubmission(draft === undefined ? answers[trackKey] : draft);

  const isAi = current?.section === "ai";
  const step = activeId === REPO ? `1 / ${totalLabel}` : current ? `${currentIndex + 2} / ${totalLabel}` : undefined;
  // After the deadline only the read-only review is left, so Back leaves for the homepage.
  const back = !open ? null : activeId === DONE ? REVIEW : position > 0 ? screens[position - 1] : null;
  const forward = activeId === DONE || activeId === REVIEW ? null : screens[position + 1];
  const canForward = forward !== null && forward !== undefined && open && reachable(forward);
  // Where the user is, not how much is answered: going back moves the bar back.
  const reviewAt = screens.indexOf(REVIEW);
  const progress = activeId === DONE ? 1 : (position + 1) / (reviewAt + 1);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || event.defaultPrevented) return;
      const target = event.target instanceof HTMLElement ? event.target : null;
      // Arrow keys move the selection inside choice lists.
      if (target?.closest("[role=radiogroup], [role=group] [role=checkbox]")) return;
      if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
        // In a text field only "left at the very start" leaves; everything else moves the caret.
        const atStart = target.selectionStart === 0 && target.selectionEnd === 0;
        if (event.key === "ArrowRight" || !atStart) return;
      }
      if (event.key === "ArrowLeft" && back) {
        event.preventDefault();
        go(back);
      } else if (event.key === "ArrowRight" && canForward) {
        event.preventDefault();
        go(forward);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <SubmitShell
      onBack={back ? () => go(back) : undefined}
      onNext={canForward ? () => go(forward) : undefined}
      progress={progress}
      step={step}
      section={isAi ? "About your build" : undefined}
      wide={activeId === REVIEW}
    >
      {saveError ? (
        <Alert variant="destructive" className="mb-8">
          <CircleAlertIcon />
          <AlertDescription>{saveError}</AlertDescription>
        </Alert>
      ) : null}
      <div key={activeId} className="motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2 motion-safe:duration-300 flex min-h-0 flex-col">
        {activeId === REPO ? (
          <div className="flex flex-col gap-10">
            <RepoStep picker={picker} current={repoFullName} onPicking={setPickingRepo} onChosen={() => go(answerKey("fixed", fields[0].field.id))} />
            <UserMenu name={userName} />
          </div>
        ) : null}

        {current ? (
          <QuestionShell
            id={`q-${current.section}-${current.field.id}`}
            optional={!current.field.required}
            prompt={current.field.prompt}
            help={current.field.help}
            error={error}
            onOk={() => commit(current, draft === undefined ? (answers[activeId] ?? "") : draft)}
          >
            <AnswerInput
              entry={current}
              value={answers[activeId]}
              suggestion={current.section === "fixed" ? suggestions[current.field.id] : undefined}
              onChange={setDraft}
              onSubmit={(raw) => {
                // Picking an option moves straight on, so a fresh Crypto pick stays put once for the hub note to be read.
                if (activeId === trackKey && needsHubSubmission(raw) && !cryptoHubNote) return;
                commit(current, raw);
              }}
            />
            {cryptoHubNote ? <CryptoHubNote /> : null}
          </QuestionShell>
        ) : null}

        {activeId === WAITING ? <AnalysisWaiting failed={analysisFailed} onRetry={retry} onSkip={skipAnalysis} /> : null}

        {activeId === REVIEW && repoFullName ? (
          <div className="flex min-h-0 flex-col gap-10">
            <ReviewScreen
              repoFullName={repoFullName}
              fields={fields}
              answers={answers}
              onEdit={
                open
                  ? (index) => {
                      go(answerKey(fields[index].section, fields[index].field.id));
                      setReturnToReview(true);
                    }
                  : null
              }
              onEditRepo={open ? () => go(REPO) : null}
              onSubmit={open && readyForReview ? submit : null}
              submitting={submitting}
              submitted={submitted}
              error={error}
              deadline={props.deadline}
              cryptoHub={cryptoHub}
            />
            <UserMenu name={userName} />
          </div>
        ) : null}

        {activeId === DONE ? <DoneScreen projectName={projectName} submittedAt={submittedAt} onReview={() => go(REVIEW)} deadline={props.deadline} cryptoHub={cryptoHub} /> : null}
      </div>
    </SubmitShell>
  );
}

function AnswerInput({
  entry,
  value,
  suggestion,
  onChange,
  onSubmit,
}: {
  entry: SectionField;
  value: Answer | undefined;
  suggestion: Answer | undefined;
  onChange: (raw: unknown) => void;
  onSubmit: (raw: unknown) => void;
}) {
  const labelledBy = `q-${entry.section}-${entry.field.id}`;
  const { field } = entry;
  if (field.type === "single" || field.type === "multi") {
    return <ChoiceAnswer field={field} labelledBy={labelledBy} value={value} suggestion={suggestion} onSubmit={onSubmit} onChange={onChange} />;
  }
  if (field.type === "scale") return <ScaleAnswer field={field} labelledBy={labelledBy} value={value} onChange={onChange} onSubmit={onSubmit} />;
  return <TextAnswer field={field} labelledBy={labelledBy} value={value} suggestion={suggestion} onSubmit={onSubmit} onChange={onChange} />;
}
