export interface ConflictJudge {
  id: string;
  /** From `staff_profile.github_login`; null when the admin didn't enter one. */
  githubLogin: string | null;
}

export interface ConflictTeam {
  submitterId: string;
  submitterLogin: string;
  teammates: readonly string[];
}

/** True when the judge submitted the project or is on its team by GitHub login (case-insensitive, as GitHub logins are). */
export function hasConflict(judge: ConflictJudge, team: ConflictTeam): boolean {
  if (judge.id === team.submitterId) return true;
  if (!judge.githubLogin) return false;
  const login = judge.githubLogin.toLowerCase();
  return team.submitterLogin.toLowerCase() === login || team.teammates.some((mate) => mate.toLowerCase() === login);
}

/** `payload.fixed.teammates` as stored; anything else counts as no teammates. */
export function teammatesOf(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}
