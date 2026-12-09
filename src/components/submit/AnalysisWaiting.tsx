"use client";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { EYEBROW, HEADING } from "./styles";

/** Shown after the fixed questions while the repo is still being read; the flow moves on by itself when questions arrive. */
export function AnalysisWaiting({ failed, onRetry }: { failed: boolean; onRetry: () => void }) {
  return (
    <section aria-labelledby="analysis-heading" className="flex flex-col items-start gap-8">
      <div className="flex flex-col gap-2">
        <p className={EYEBROW}>About your build</p>
        <h2 id="analysis-heading" className={HEADING}>
          {failed ? "We couldn't read your repo." : "Reading your repo…"}
        </h2>
        <p className="max-w-[56ch] text-base text-muted-foreground">
          {failed
            ? "Something went wrong while reading the code. Try again in a moment."
            : "We're reading the code to ask a few questions about your agent and how you built it with Cursor. This usually takes under a minute."}
        </p>
      </div>
      {failed ? (
        <Button variant="outline" size="lg" onClick={onRetry}>
          Try again
        </Button>
      ) : (
        <Spinner aria-hidden="true" role={undefined} aria-label={undefined} className="size-5 text-muted-foreground" />
      )}
      <p role="status" aria-live="polite" className="sr-only">
        {failed ? "Reading the repo failed." : "Reading your repo."}
      </p>
    </section>
  );
}
