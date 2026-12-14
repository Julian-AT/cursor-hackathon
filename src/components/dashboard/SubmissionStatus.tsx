import { Badge } from "@/components/ui/badge";

interface SubmissionStatusProps {
  status: "draft" | "submitted";
  reopenedUntil: Date | null;
  /** `analysis.status`, or "fallback" when the team skipped the repo questions or AI was off. */
  analysis: string | null;
  now: Date;
}

interface Flag {
  text: string;
  tone: "secondary" | "outline" | "destructive";
}

/** The team's state as badges: handed in or draft, then any exception (unlocked, analysis failed, general questions). */
export function SubmissionStatus({ status, reopenedUntil, analysis, now }: SubmissionStatusProps) {
  const candidates: (Flag | null)[] = [
    status === "draft" ? { text: "Draft", tone: "outline" } : { text: "Handed in", tone: "secondary" },
    reopenedUntil && reopenedUntil > now ? { text: "Unlocked", tone: "secondary" } : null,
    analysis === "failed" ? { text: "Analysis failed", tone: "destructive" } : null,
    analysis === "fallback" ? { text: "General questions", tone: "outline" } : null,
  ];
  const flags = candidates.filter((flag) => flag !== null);
  return (
    <span className="flex flex-wrap gap-1.5">
      {flags.map((flag) => (
        <Badge key={flag.text} variant={flag.tone} className="font-normal">
          {flag.text}
        </Badge>
      ))}
    </span>
  );
}
