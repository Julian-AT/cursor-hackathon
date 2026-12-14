"use client";

import { ArrowRightIcon, CheckIcon, LockOpenIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type KeyboardEvent, useEffect, useRef, useState, useTransition } from "react";
import { finalizeEvaluation, reopenOwnEvaluation, saveScores } from "@/app/backstage/(app)/judging/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/button-variants";
import { FieldError } from "@/components/ui/field";
import { Progress } from "@/components/ui/progress";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { CRITERIA, NOTE_MAX, type Scores, SCORE_MAX, SCORE_MIN, scorePercent } from "@/lib/judging/criteria";

const VALUES = Array.from({ length: SCORE_MAX - SCORE_MIN + 1 }, (_, index) => String(SCORE_MIN + index));

interface ScoreFormProps {
  evaluationId: string;
  final: boolean;
  /** False while judging is closed: everything is read-only. */
  open: boolean;
  initialScores: Scores;
  initialNote: string;
  /** The next open team in the judge's queue, offered once this one is final. */
  next: { href: string; name: string } | null;
}

type SaveState = "idle" | "saving" | "saved" | "failed";

/** Keeps a phone's screen on while a judge scores; a refusal (battery saver, no support) just leaves it as before. */
function useWakeLock(enabled: boolean) {
  useEffect(() => {
    if (!enabled || !("wakeLock" in navigator) || !matchMedia("(pointer: coarse)").matches) return;
    let lock: WakeLockSentinel | null = null;
    let active = true;
    const request = () => {
      if (document.hidden) return;
      navigator.wakeLock.request("screen").then(
        (sentinel) => {
          if (active) lock = sentinel;
          else void sentinel.release();
        },
        () => null,
      );
    };
    request();
    document.addEventListener("visibilitychange", request);
    return () => {
      active = false;
      document.removeEventListener("visibilitychange", request);
      void lock?.release();
    };
  }, [enabled]);
}

const REFRESH_MS = 30_000;

export function ScoreForm({ evaluationId, final, open, initialScores, initialNote, next }: ScoreFormProps) {
  const [scores, setScores] = useState<Scores>(initialScores);
  const [note, setNote] = useState(initialNote);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [error, setError] = useState<string | null>(null);
  /** The server refused because the evaluation changed elsewhere; editing on would only lose input. */
  const [locked, setLocked] = useState(false);
  const [pending, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const latest = useRef({ scores: initialScores, note: initialNote });
  /** Every edit gets a number; the form only says "saved" once the newest one is acknowledged. */
  const edits = useRef({ made: 0, saved: 0 });
  /** A debounced draft save is waiting to be sent. */
  const scheduled = useRef(false);
  // A draft save still in flight when Finalize lands is refused by the server; that refusal isn't news.
  const finalizing = useRef(false);
  const editable = open && !final && !locked && !pending;
  const percent = scorePercent(scores);
  const missing = CRITERIA.filter((criterion) => typeof scores[criterion.id] !== "number");
  const [noteOpen, setNoteOpen] = useState(initialNote !== "");
  useWakeLock(editable);
  const router = useRouter();
  const quiet = saveState !== "saving" && saveState !== "failed" && !pending;

  // Picks up a new notice, judging closing or a reopen, but never while something typed here isn't saved: a refresh that
  // fails offline turns into a full navigation, and a remount (final elsewhere) would drop the local edits.
  useEffect(() => {
    if (!quiet) return;
    const refresh = () => {
      if (!document.hidden && !scheduled.current && edits.current.saved >= edits.current.made) router.refresh();
    };
    const timer = window.setInterval(refresh, REFRESH_MS);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [quiet, router]);

  useEffect(() => {
    if (saveState !== "saving" && saveState !== "failed") return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [saveState]);

  const send = async () => {
    const edit = edits.current.made;
    const result = await saveScores(evaluationId, latest.current.scores, latest.current.note).catch(() => null);
    if (finalizing.current) return;
    if (!result) {
      setSaveState("failed");
      setError("No connection. Your scores are still here; retry when you're back online.");
      return;
    }
    if (!result.ok) {
      setSaveState("failed");
      setError(result.error);
      setLocked(true);
      return;
    }
    edits.current.saved = Math.max(edits.current.saved, edit);
    if (edits.current.saved === edits.current.made) {
      setSaveState("saved");
      setError(null);
    }
  };

  const queueSave = (next: { scores: Scores; note: string }) => {
    latest.current = next;
    edits.current.made += 1;
    clearTimeout(timer.current);
    setSaveState("saving");
    scheduled.current = true;
    timer.current = setTimeout(() => {
      scheduled.current = false;
      void send();
    }, 500);
  };

  // Leaving through the back link doesn't unload the page, so beforeunload can't warn; send the pending draft instead.
  useEffect(
    () => () => {
      // Also after a failed save or Finalize: anything the server hasn't acknowledged gets one more try.
      if (!scheduled.current && edits.current.saved >= edits.current.made) return;
      clearTimeout(timer.current);
      void saveScores(evaluationId, latest.current.scores, latest.current.note).catch(() => undefined);
    },
    [evaluationId],
  );

  // Built from the ref, not this render's state: taps faster than a re-render must not overwrite each other.
  const pick = (criterionId: string, value: string | undefined) => {
    const next = { ...latest.current.scores };
    if (value) next[criterionId] = Number(value);
    else delete next[criterionId];
    setScores(next);
    queueSave({ scores: next, note: latest.current.note });
  };

  const retry = () => {
    clearTimeout(timer.current);
    scheduled.current = false;
    setSaveState("saving");
    void send();
  };

  const showGap = () => {
    const fieldset = document.getElementById(`criterion-${missing[0]?.id}`);
    fieldset?.scrollIntoView({ behavior: "smooth", block: "center" });
    fieldset?.querySelector("button")?.focus({ preventScroll: true });
  };

  /** 1–9 and 0 (for 10) score the criterion that has focus. */
  const typeScore = (criterionId: string) => (event: KeyboardEvent<HTMLFieldSetElement>) => {
    if (!editable || event.metaKey || event.ctrlKey || event.altKey || !/^[0-9]$/.test(event.key)) return;
    event.preventDefault();
    pick(criterionId, event.key === "0" ? "10" : event.key);
  };

  const finalize = () =>
    startTransition(async () => {
      clearTimeout(timer.current);
      scheduled.current = false;
      finalizing.current = true;
      const result = await finalizeEvaluation(evaluationId, latest.current.scores, latest.current.note).catch(() => null);
      finalizing.current = result?.ok === true;
      if (result?.ok) {
        setError(null);
        setSaveState("idle");
        return;
      }
      // The cancelled draft save never went out, so these scores may exist only on this screen.
      if (edits.current.saved < edits.current.made) setSaveState("failed");
      if (!result) return setError("Couldn't confirm Finalize: no connection. Retry, or reload to see whether it counted.");
      setError(result.error);
      setLocked(true);
    });

  const reopen = () =>
    startTransition(async () => {
      const result = await reopenOwnEvaluation(evaluationId).catch(() => null);
      if (result?.ok) finalizing.current = false;
      setError(result ? (result.ok ? null : result.error) : "No connection. Try again.");
    });

  return (
    <section aria-labelledby="score-heading" className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 rounded-xl bg-card p-4 ring-1 ring-foreground/10">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="score-heading" className="text-sm font-medium text-foreground">
            Your score
          </h2>
          <p className="num text-sm text-muted-foreground">
            {CRITERIA.length - missing.length} of {CRITERIA.length} criteria
          </p>
        </div>
        <p className="num text-3xl font-semibold tracking-tight text-foreground" aria-live="polite">
          {percent === null ? <span className="text-muted-foreground">–</span> : `${percent.toFixed(1)}%`}
        </p>
        <Progress value={((CRITERIA.length - missing.length) / CRITERIA.length) * 100} aria-label="Criteria scored" />
      </div>

      {CRITERIA.map((criterion) => {
        const value = scores[criterion.id];
        return (
          <fieldset
            key={criterion.id}
            id={`criterion-${criterion.id}`}
            className="flex scroll-mt-24 flex-col gap-2 rounded-xl border border-border p-4 data-[scored=true]:border-foreground/25"
            data-scored={value !== undefined}
            disabled={!editable}
            onKeyDown={typeScore(criterion.id)}
          >
            <legend className="float-left flex w-full items-center gap-2">
              <span className="text-base font-medium text-foreground">{criterion.label}</span>
              <Badge variant="outline" className="num">
                {criterion.weight}%
              </Badge>
              <span className="num ml-auto text-xl leading-none font-semibold text-foreground" aria-hidden={value === undefined}>
                {value ?? ""}
              </span>
            </legend>
            <p className="line-clamp-2 text-[13px] text-muted-foreground">{criterion.help}</p>
            <ToggleGroup
              aria-label={criterion.label}
              value={value ? [String(value)] : []}
              onValueChange={(next) => pick(criterion.id, next[0])}
              disabled={!editable}
              spacing={1}
              className="grid w-full grid-cols-5 gap-2 sm:grid-cols-10"
            >
              {VALUES.map((score) => (
                <ToggleGroupItem
                  key={score}
                  value={score}
                  variant="outline"
                  className="num h-12 w-full text-base font-medium data-pressed:border-foreground data-pressed:bg-foreground data-pressed:text-background lg:h-10"
                >
                  {score}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </fieldset>
        );
      })}

      {noteOpen ? (
        <div className="flex flex-col gap-2">
          <label htmlFor="judge-note" className="text-sm text-foreground">
            Note <span className="text-muted-foreground">· staff only</span>
          </label>
          <Textarea
            id="judge-note"
            rows={3}
            maxLength={NOTE_MAX}
            disabled={!editable}
            value={note}
            onChange={(event) => {
              setNote(event.target.value);
              queueSave({ scores: latest.current.scores, note: event.target.value });
            }}
          />
        </div>
      ) : editable ? (
        <Button variant="link" size="sm" className="self-start px-0 text-muted-foreground" onClick={() => setNoteOpen(true)}>
          Add note
        </Button>
      ) : null}

      <FieldError>{error}</FieldError>

      <div className="sticky bottom-0 -mx-4 flex items-center justify-between gap-3 border-t border-border bg-background/95 px-4 py-3 backdrop-blur md:-mx-6 md:px-6 lg:static lg:mx-0 lg:border-t-0 lg:bg-transparent lg:px-0 lg:py-0 lg:backdrop-blur-none">
        <p className="num text-sm text-muted-foreground" role="status">
          {final
            ? `Final${percent === null ? "" : ` · ${percent.toFixed(0)}%`}`
            : !open
              ? "Judging closed"
              : locked
                ? "Reload to continue"
                : saveState === "saving"
                  ? "Saving…"
                  : saveState === "saved"
                    ? "Draft saved"
                    : saveState === "failed"
                      ? "Not saved"
                      : `${CRITERIA.length - missing.length}/${CRITERIA.length}`}
        </p>
        {saveState === "failed" && !locked && !final && open && !pending ? (
          <Button variant="outline" onClick={retry}>
            Retry
          </Button>
        ) : final ? (
          <span className="flex items-center gap-2">
            {open ? (
              <Button variant="ghost" onClick={reopen} disabled={pending}>
                {pending ? <Spinner data-icon="inline-start" /> : <LockOpenIcon data-icon="inline-start" />}
                Reopen
              </Button>
            ) : null}
            {next ? (
              <Link href={next.href} className={buttonVariants({ size: "lg" })}>
                Next: <span className="max-w-40 truncate">{next.name}</span>
                <ArrowRightIcon data-icon="inline-end" />
              </Link>
            ) : (
              <Link href="/backstage/judging" className={buttonVariants({ variant: "outline", size: "lg" })}>
                All teams
              </Link>
            )}
          </span>
        ) : missing.length > 0 ? (
          <Button size="lg" variant="outline" onClick={showGap} disabled={!editable}>
            {missing.length} left
          </Button>
        ) : (
          <Button size="lg" onClick={finalize} disabled={!editable || pending}>
            {pending ? <Spinner data-icon="inline-start" /> : <CheckIcon data-icon="inline-start" />}
            Finalize
          </Button>
        )}
      </div>
    </section>
  );
}
