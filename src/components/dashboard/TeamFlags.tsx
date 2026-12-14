import type { TeamRow } from "@/lib/admin/teams";
import { minutesLeft } from "@/lib/vienna-time";

/** Exceptions only, as text: a handed-in team with its judges shows nothing. */
export function TeamFlags({ team, now }: { team: TeamRow; now: Date }) {
  const parts: { text: string; tone: string }[] = [];
  if (team.status === "draft") {
    const done = team.completeness ? ` · ${team.completeness.answered}/${team.completeness.required}` : "";
    parts.push({ text: `Draft${done}`, tone: team.flags.includes("draft") ? "text-foreground" : "text-muted-foreground" });
  }
  if (team.withdrawn) parts.push({ text: "Withdrawn", tone: "text-muted-foreground" });
  if (team.flags.includes("analysis-failed")) parts.push({ text: "Analysis failed", tone: "text-destructive" });
  if (team.analysisStatus === "fallback") parts.push({ text: "General questions", tone: "text-muted-foreground" });
  if (team.flags.includes("unlocked") && team.reopenedUntil) parts.push({ text: `Unlocked · ${minutesLeft(team.reopenedUntil, now)}`, tone: "text-foreground" });
  if (team.flags.includes("unjudged")) parts.push({ text: team.judges.assigned === 0 ? "No judge" : `${team.judges.assigned} judge`, tone: "text-foreground" });
  if (parts.length === 0) return null;
  return (
    <span className="flex flex-wrap gap-x-3">
      {parts.map((part) => (
        <span key={part.text} className={part.tone}>
          {part.text}
        </span>
      ))}
    </span>
  );
}
