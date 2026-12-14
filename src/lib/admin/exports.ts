import type { SubmissionPayload } from "@/db/schema";
import type { JudgeStats } from "@/lib/judging/progress";

export interface TeamExportRow {
  id: string;
  name: string | null;
  track: string | null;
  status: "draft" | "submitted";
  repoFullName: string;
  submitterLogin: string;
  submitterEmail: string | null;
  payload: SubmissionPayload;
  withdrawn: boolean;
}

function texts(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function text(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value : null;
}

/** Every team for prizes, sponsors and a backup: members, repo, demo, track, status and who to email. */
export function teamsCsvRows(teams: readonly TeamExportRow[]): (string | number | null)[][] {
  return [
    ["team", "track", "status", "members", "repo", "demo", "one_liner", "submitter_email", "submission_id"],
    ...teams.map((team) => [
      team.name,
      team.track,
      team.withdrawn ? "withdrawn" : team.status === "submitted" ? "handed in" : "draft",
      [team.submitterLogin, ...texts(team.payload.fixed.teammates)].join(", "),
      `https://github.com/${team.repoFullName}`,
      text(team.payload.fixed.demo),
      text(team.payload.fixed.pitch),
      team.submitterEmail,
      team.id,
    ]),
  ];
}

interface JudgeExportRow {
  id: string;
  name: string;
  email: string;
  tracks: string[];
}

/** Every judge's track-round progress and calibration, as a snapshot. */
export function judgesCsvRows(judges: readonly JudgeExportRow[], stats: ReadonlyMap<string, JudgeStats>, present: readonly string[]): (string | number | null)[][] {
  const round = (value: number | null) => (value === null ? null : Math.round(value * 100) / 100);
  return [
    ["judge", "email", "tracks", "present", "assigned", "final", "open", "last_activity", "average", "vs_all"],
    ...judges.map((judge) => {
      const s = stats.get(judge.id);
      return [
        judge.name,
        judge.email,
        judge.tracks.length ? judge.tracks.join(", ") : "all",
        present.length === 0 ? "not tracked" : present.includes(judge.id) ? "yes" : "no",
        s?.assigned ?? 0,
        s?.done ?? 0,
        s?.open ?? 0,
        s?.lastActivity?.toISOString() ?? null,
        round(s?.mean ?? null),
        round(s?.vsAll ?? null),
      ];
    }),
  ];
}
