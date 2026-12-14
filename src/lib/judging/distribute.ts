import { type ConflictTeam, hasConflict } from "./conflict";

export interface JudgeInput {
  id: string;
  /** Tracks the judge covers; empty means every track. */
  tracks: readonly string[];
  githubLogin: string | null;
}

export interface TeamInput extends ConflictTeam {
  id: string;
  track: string | null;
}

export interface Assignment {
  judgeId: string;
  submissionId: string;
}

interface DistributeInput {
  /** Judges who can take new teams (e.g. those present). */
  judges: readonly JudgeInput[];
  /** Judges whose existing assignments still cover their teams (every current judge); defaults to `judges`. */
  covering?: readonly string[];
  teams: readonly TeamInput[];
  existing: readonly Assignment[];
  /** Judge–team pairs that must not happen, e.g. a judge who handed the team back ("I know this team"). */
  excluded?: readonly Assignment[];
  perTeam: number;
}

const byId = (a: { id: string }, b: { id: string }) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

/**
 * Fills each team up to `perTeam` current judges without touching existing assignments. Teams with the fewest eligible
 * judges go first; each slot goes to the least-loaded eligible judge, ties broken by id, so reruns are stable.
 */
export function distribute({ judges, covering, teams, existing, excluded = [], perTeam }: DistributeInput): { assignments: Assignment[]; short: { submissionId: string; missing: number }[] } {
  const load = new Map(judges.map((judge) => [judge.id, 0]));
  const covers = new Set(covering ?? judges.map((judge) => judge.id));
  const assigned = new Map<string, Set<string>>();
  // An assignment of someone who is no longer a judge doesn't cover its team; the admin revokes it separately.
  for (const { judgeId, submissionId } of existing.filter((a) => covers.has(a.judgeId))) {
    if (load.has(judgeId)) load.set(judgeId, (load.get(judgeId) ?? 0) + 1);
    assigned.set(submissionId, (assigned.get(submissionId) ?? new Set()).add(judgeId));
  }

  const barred = new Set(excluded.map((pair) => `${pair.judgeId}\u0000${pair.submissionId}`));
  const eligible = (team: TeamInput) =>
    [...judges]
      .sort(byId)
      .filter(
        (judge) =>
          (judge.tracks.length === 0 || (team.track !== null && judge.tracks.includes(team.track))) &&
          !hasConflict(judge, team) &&
          !barred.has(`${judge.id}\u0000${team.id}`),
      );
  const order = teams.map((team) => ({ team, candidates: eligible(team) })).sort((a, b) => a.candidates.length - b.candidates.length || byId(a.team, b.team));

  const assignments: Assignment[] = [];
  const short: { submissionId: string; missing: number }[] = [];
  for (const { team, candidates } of order) {
    const taken = assigned.get(team.id) ?? new Set<string>();
    let missing = perTeam - taken.size;
    const free = candidates.filter((judge) => !taken.has(judge.id));
    while (missing > 0 && free.length > 0) {
      free.sort((a, b) => (load.get(a.id) ?? 0) - (load.get(b.id) ?? 0) || byId(a, b));
      const judge = free.shift() as JudgeInput;
      assignments.push({ judgeId: judge.id, submissionId: team.id });
      load.set(judge.id, (load.get(judge.id) ?? 0) + 1);
      missing--;
    }
    if (missing > 0) short.push({ submissionId: team.id, missing });
  }
  return { assignments, short };
}
