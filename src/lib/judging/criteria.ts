export interface Criterion {
  id: string;
  label: string;
  weight: number;
  help: string;
}

/** The judging criteria, each scored 1–10. Weights sum to 100. */
export const CRITERIA: readonly Criterion[] = [
  { id: "agent", label: "Agent capability", weight: 30, help: "How much real work the agent does on its own, and how well it's built." },
  { id: "impact", label: "Usefulness & impact", weight: 25, help: "Would someone use this next week? How big is the problem?" },
  { id: "cursor", label: "Use of Grok Build", weight: 15, help: "How well the team used Grok Build to build it." },
  { id: "creativity", label: "Creativity", weight: 15, help: "Original idea or a fresh take on a known one." },
  { id: "demo", label: "Demo & pitch", weight: 15, help: "Clear story, working demo, honest about limits." },
];

export const SCORE_MIN = 1;
export const SCORE_MAX = 10;
export const NOTE_MAX = 2000;

export type Scores = Record<string, number>;

const IDS = new Set(CRITERIA.map((criterion) => criterion.id));
const TOTAL_WEIGHT = CRITERIA.reduce((sum, criterion) => sum + criterion.weight, 0);

export function isComplete(scores: Scores): boolean {
  return CRITERIA.every((criterion) => typeof scores[criterion.id] === "number");
}

/** Σ wᵢ·sᵢ / (10·Σw) · 100, or null while any criterion is unscored. */
export function scorePercent(scores: Scores): number | null {
  if (!isComplete(scores)) return null;
  const weighted = CRITERIA.reduce((sum, criterion) => sum + criterion.weight * scores[criterion.id], 0);
  return (weighted / (SCORE_MAX * TOTAL_WEIGHT)) * 100;
}

/** Scores from a client: known criteria only, whole numbers 1–10; null or missing leaves a criterion unscored. */
export function cleanScores(raw: unknown): { ok: true; value: Scores } | { ok: false; error: string } {
  if (typeof raw !== "object" || raw === null || Object.getPrototypeOf(raw) !== Object.prototype) return { ok: false, error: "Scores are missing." };
  const value: Scores = {};
  for (const [id, score] of Object.entries(raw)) {
    if (!IDS.has(id)) return { ok: false, error: "Unknown criterion." };
    if (score === null || score === undefined) continue;
    if (typeof score !== "number" || !Number.isInteger(score) || score < SCORE_MIN || score > SCORE_MAX) {
      return { ok: false, error: `Scores are whole numbers from ${SCORE_MIN} to ${SCORE_MAX}.` };
    }
    value[id] = score;
  }
  return { ok: true, value };
}
