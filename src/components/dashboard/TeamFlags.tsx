import { Badge } from "@/components/ui/badge";
import type { TeamRow } from "@/lib/admin/teams";
import { minutesLeft } from "@/lib/vienna-time";

type Tone = "outline" | "secondary" | "destructive";

/** Exceptions only, as badges: a handed-in team with its judges shows nothing. */
export function TeamFlags({ team, now }: { team: TeamRow; now: Date }) {
  const parts: { text: string; tone: Tone }[] = [];
  if (team.status === "draft") {
    const done = team.completeness ? ` · ${team.completeness.answered}/${team.completeness.required}` : "";
    parts.push({ text: `Draft${done}`, tone: team.flags.includes("draft") ? "secondary" : "outline" });
  }
  if (team.withdrawn) parts.push({ text: "Withdrawn", tone: "outline" });
  if (team.flags.includes("analysis-failed")) parts.push({ text: "Analysis failed", tone: "destructive" });
  if (team.analysisStatus === "fallback") parts.push({ text: "General questions", tone: "outline" });
  if (team.flags.includes("unlocked") && team.reopenedUntil) parts.push({ text: `Unlocked · ${minutesLeft(team.reopenedUntil, now)}`, tone: "secondary" });
  if (team.flags.includes("unjudged")) parts.push({ text: team.judges.assigned === 0 ? "No judge" : `${team.judges.assigned} judge`, tone: "destructive" });
  if (parts.length === 0) return null;
  return (
    <span className="flex flex-wrap justify-end gap-1.5 md:justify-start">
      {parts.map((part) => (
        <Badge key={part.text} variant={part.tone} className="num font-normal">
          {part.text}
        </Badge>
      ))}
    </span>
  );
}
