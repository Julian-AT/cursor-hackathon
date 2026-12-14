import { staffViewer } from "@/lib/access";
import { CRITERIA, scorePercent } from "@/lib/judging/criteria";
import { toCsv } from "@/lib/judging/csv";
import { teamsCsvRows, judgesCsvRows } from "@/lib/admin/exports";
import { teamDirectory } from "@/lib/admin/queries";
import { getEventState } from "@/lib/event-state";
import { judgeStats } from "@/lib/judging/progress";
import { listJudges, type Round, roundEvaluations } from "@/lib/judging/queries";
import { rank } from "@/lib/judging/ranking";

function csv(body: string, name: string): Response {
  const stamp = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, "");
  return new Response(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${name}-${stamp}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}

/**
 * Snapshots for spreadsheets and backups: `round=track|final` (every evaluation with its team's average and rank),
 * `round=teams` (every team with members and contact) or `round=judges` (progress per judge).
 */
export async function GET(request: Request): Promise<Response> {
  if (!(await staffViewer({ evaluation: ["manage"] }))) return new Response("Not allowed", { status: 403 });
  const kind = new URL(request.url).searchParams.get("round");
  if (kind === "teams") return csv(toCsv(teamsCsvRows(await teamDirectory({ q: "", track: null }))), "teams");
  if (kind === "judges") {
    const [judges, evaluations, state] = await Promise.all([listJudges(), roundEvaluations("track"), getEventState()]);
    const stats = judgeStats(
      judges.map((judge) => judge.id),
      evaluations,
    );
    return csv(toCsv(judgesCsvRows(judges, stats, state.presentJudges)), "judges");
  }
  const round: Round = kind === "final" ? "final" : "track";

  const evaluations = await roundEvaluations(round);
  const groups = new Map<string, string[]>();
  for (const e of evaluations) {
    const key = round === "final" ? "final" : (e.track ?? "");
    const ids = groups.get(key) ?? [];
    if (!ids.includes(e.submissionId)) ids.push(e.submissionId);
    groups.set(key, ids);
  }
  const ranked = new Map([...groups.values()].flatMap((ids) => rank(ids, evaluations.filter((e) => ids.includes(e.submissionId))).map((row) => [row.submissionId, row])));

  const header = [
    "round",
    "track",
    "rank",
    "team_average",
    "team",
    "judge",
    "status",
    ...CRITERIA.map((c) => c.id),
    "score",
    "note",
    "evaluation_id",
    "submission_id",
    "judge_id",
    "finalized_at",
    "updated_at",
  ];
  const rows = evaluations.map((e) => {
    const team = ranked.get(e.submissionId);
    const score = e.status === "final" ? scorePercent(e.scores) : null;
    return [
      round,
      e.track,
      team?.rank ?? null,
      team?.average === null || team?.average === undefined ? null : Number(team.average.toFixed(2)),
      e.teamName,
      e.judgeName,
      e.status,
      ...CRITERIA.map((c) => e.scores[c.id] ?? null),
      score === null ? null : Number(score.toFixed(2)),
      e.note,
      e.id,
      e.submissionId,
      e.judgeId,
      e.finalizedAt?.toISOString() ?? null,
      e.updatedAt.toISOString(),
    ];
  });

  return csv(toCsv([header, ...rows]), `judging-${round}`);
}
