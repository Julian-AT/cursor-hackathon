interface SubmissionStatusProps {
  status: "draft" | "submitted";
  reopenedUntil: Date | null;
  /** `analysis.status`, or "fallback" when the team skipped the repo questions or AI was off. */
  analysis: string | null;
  now: Date;
}

/** Exceptions only: a handed-in team with nothing unusual shows nothing. */
export function SubmissionStatus({ status, reopenedUntil, analysis, now }: SubmissionStatusProps) {
  const flags = [
    status === "draft" ? { text: "Draft", tone: "text-foreground" } : null,
    reopenedUntil && reopenedUntil > now ? { text: "Unlocked", tone: "text-foreground" } : null,
    analysis === "failed" ? { text: "Analysis failed", tone: "text-destructive" } : null,
    analysis === "fallback" ? { text: "General questions", tone: "text-muted-foreground" } : null,
  ].filter((flag) => flag !== null);
  if (flags.length === 0) return null;
  return (
    <span className="flex flex-wrap gap-x-2 text-[13px]">
      {flags.map((flag) => (
        <span key={flag.text} className={flag.tone}>
          {flag.text}
        </span>
      ))}
    </span>
  );
}
