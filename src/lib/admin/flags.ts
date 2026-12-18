import type { SubmissionPayload } from "@/db/schema";
import { JUDGES_PER_TEAM } from "@/lib/judging/progress";
import { type Role, rolesAllow } from "@/lib/roles";
import { SUBMISSION_DEADLINE } from "@/lib/site";
import { answerKey, formFields, payloadAnswers } from "@/lib/submission/fields";

export const TEAM_FLAGS = ["draft", "analysis-failed", "unlocked", "unjudged"] as const;
export type TeamFlag = (typeof TEAM_FLAGS)[number];

export const FLAG_LABELS: Record<TeamFlag, string> = {
  draft: "Draft",
  "analysis-failed": "Analysis failed",
  unlocked: "Unlocked",
  unjudged: `Fewer than ${JUDGES_PER_TEAM} judges`,
};

/** Drafts become a problem in the last hour before the deadline. */
const DRAFT_ALERT_MS = 60 * 60_000;

export interface FlagInput {
  status: "draft" | "submitted";
  /** `analysis.status`, or "fallback" for a skipped or AI-off run. */
  analysisStatus: string | null;
  reopenedUntil: Date | null;
  /** Track-round judges assigned. */
  judges: number;
  /** Taken out of judging by an admin. */
  withdrawn?: boolean;
}

/** What needs someone about a team right now. The home page counts and the Teams filters use this one function. */
export function teamFlags(team: FlagInput, now: Date, deadline: string = SUBMISSION_DEADLINE): TeamFlag[] {
  const end = new Date(deadline).getTime();
  const flags: TeamFlag[] = [];
  if (team.status === "draft" && now.getTime() >= end - DRAFT_ALERT_MS) flags.push("draft");
  if (team.analysisStatus === "failed") flags.push("analysis-failed");
  if (team.reopenedUntil && team.reopenedUntil > now) flags.push("unlocked");
  if (team.status === "submitted" && !team.withdrawn && now.getTime() >= end && team.judges < JUDGES_PER_TEAM) flags.push("unjudged");
  return flags;
}

/** Which restricted flags a viewer sees: unlocks with `team: unlocks`, judge coverage only with `evaluation: manage`. */
export interface FlagAccess {
  unlocks: boolean;
  judging: boolean;
}

const FLAG_NEEDS: Partial<Record<TeamFlag, keyof FlagAccess>> = { unlocked: "unlocks", unjudged: "judging" };

export function flagAccess(roles: readonly Role[]): FlagAccess {
  return { unlocks: rolesAllow(roles, { team: ["unlocks"] }), judging: rolesAllow(roles, { evaluation: ["manage"] }) };
}

export function visibleFlags(flags: readonly TeamFlag[], access: FlagAccess): TeamFlag[] {
  return flags.filter((flag) => {
    const need = FLAG_NEEDS[flag];
    return need === undefined || access[need];
  });
}

export type StatusView = "submitted" | "draft" | "attention";

export interface TeamView {
  status: StatusView | null;
  flag: TeamFlag | null;
}

function single(value: string | string[] | undefined): string {
  return typeof value === "string" ? value : "";
}

/** The Teams status and flag from the URL; anything unknown, or a flag the viewer may not see, means "no filter". */
export function parseTeamView(params: Record<string, string | string[] | undefined>, access: FlagAccess): TeamView {
  const status = single(params.status);
  const flag = single(params.flag);
  const allowed = visibleFlags(TEAM_FLAGS, access);
  return {
    status: status === "submitted" || status === "draft" || status === "attention" ? status : null,
    flag: (allowed as string[]).includes(flag) ? (flag as TeamFlag) : null,
  };
}

export function matchesView(team: { status: "draft" | "submitted"; flags: readonly TeamFlag[] }, view: TeamView): boolean {
  if (view.flag && !team.flags.includes(view.flag)) return false;
  if (view.status === "attention") return team.flags.length > 0;
  return view.status === null || team.status === view.status;
}

/** Required questions answered, fixed and AI, e.g. 5 of 7. */
export function completeness(payload: SubmissionPayload): { answered: number; required: number } {
  const answers = payloadAnswers(payload);
  const required = formFields(payload.ai.questions).filter((entry) => entry.field.required);
  const answered = required.filter((entry) => {
    const value = answers[answerKey(entry.section, entry.field.id)];
    return Array.isArray(value) ? value.length > 0 : typeof value === "string" ? value.trim() !== "" : value !== undefined && value !== null;
  });
  return { answered: answered.length, required: required.length };
}
