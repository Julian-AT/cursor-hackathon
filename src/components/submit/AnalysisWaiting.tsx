"use client";

import { useEffect, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { EYEBROW, HEADING } from "./styles";

/** After this long the team may skip the repo questions; near the deadline every minute counts. */
const SKIP_AFTER_MS = 20_000;

interface AnalysisWaitingProps {
  failed: boolean;
  onRetry: () => void;
  /** Resolves false when the server refused to skip (deadline passed, or questions already arrived). */
  onSkip: () => Promise<boolean>;
}

/** Shown after the fixed questions while the repo is still being read; the flow moves on by itself when questions arrive. */
export function AnalysisWaiting({ failed, onRetry, onSkip }: AnalysisWaitingProps) {
  const [slow, setSlow] = useState(false);
  const [skipFailed, setSkipFailed] = useState(false);
  const [skipping, startSkip] = useTransition();

  useEffect(() => {
    const timer = window.setTimeout(() => setSlow(true), SKIP_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, []);

  const skip = () =>
    startSkip(async () => {
      const ok = await onSkip().catch(() => false);
      setSkipFailed(!ok);
    });

  return (
    <section aria-labelledby="analysis-heading" className="flex flex-col items-start gap-8">
      <div className="flex flex-col gap-2">
        <p className={EYEBROW}>About your build</p>
        <h2 id="analysis-heading" className={HEADING}>
          {failed ? "We couldn't read your repo." : "Reading your repo…"}
        </h2>
        <p className="max-w-[56ch] text-base text-muted-foreground">
          {failed
            ? "Something went wrong while reading the code. Try again, or answer a few general questions instead."
            : "We're reading the code to ask a few questions about your agent and how you built it with Grok Build. This usually takes under a minute."}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {failed ? (
          <Button variant="outline" size="lg" onClick={onRetry} disabled={skipping}>
            Try again
          </Button>
        ) : (
          <Spinner aria-hidden="true" role={undefined} aria-label={undefined} className="size-5 text-muted-foreground" />
        )}
        {failed || slow ? (
          <Button variant={failed ? "default" : "outline"} size="lg" onClick={skip} disabled={skipping}>
            {skipping ? <Spinner data-icon="inline-start" /> : null}
            {failed ? "Use general questions" : "Taking too long? Use general questions"}
          </Button>
        ) : null}
      </div>
      {skipFailed ? <p className="text-sm text-destructive">That didn&apos;t work. Reload the page and try once more.</p> : null}
      <p role="status" aria-live="polite" className="sr-only">
        {failed ? "Reading the repo failed." : "Reading your repo."}
      </p>
    </section>
  );
}
