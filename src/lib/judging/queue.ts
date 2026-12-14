import type { Round } from "./queries";

export interface QueueItem {
  id: string;
  round: Round;
  status: "assigned" | "draft" | "final";
  submissionId?: string;
}

export interface QueueRound<T extends QueueItem> {
  round: Round;
  open: T[];
  done: T[];
}

/**
 * A judge's teams as they see them: the final round on top once it has started (hidden before) and in pitch order
 * (`pitchOrder`, the finalists' submission ids), each round split into open and done, and the next team to score.
 */
export function scoringQueue<T extends QueueItem>(items: readonly T[], finalStarted: boolean, pitchOrder: readonly string[] = []) {
  const position = (item: T) => {
    const index = item.submissionId ? pitchOrder.indexOf(item.submissionId) : -1;
    return index === -1 ? Number.MAX_SAFE_INTEGER : index;
  };
  const finals = finalStarted
    ? items
        .filter((item) => item.round === "final")
        .map((item, index) => ({ item, index }))
        .sort((a, b) => position(a.item) - position(b.item) || a.index - b.index)
        .map(({ item }) => item)
    : [];
  const tracks = items.filter((item) => item.round === "track");
  const rounds: QueueRound<T>[] = [
    { round: "final" as const, open: finals.filter((item) => item.status !== "final"), done: finals.filter((item) => item.status === "final") },
    { round: "track" as const, open: tracks.filter((item) => item.status !== "final"), done: tracks.filter((item) => item.status === "final") },
  ].filter((round) => round.open.length + round.done.length > 0);
  // Once the final has started the track round is frozen: its open teams can't be scored, so they aren't work left.
  const active = finalStarted ? finals : tracks;
  const next = (finalStarted ? finals : tracks).find((item) => item.status !== "final") ?? null;
  return { rounds, next, done: active.filter((item) => item.status === "final").length, total: active.length };
}

/** The team to score after `currentId`. */
export function nextAfter<T extends QueueItem>(items: readonly T[], currentId: string, finalStarted: boolean, pitchOrder: readonly string[] = []): T | null {
  const round = finalStarted ? "final" : "track";
  return (
    scoringQueue(items, finalStarted, pitchOrder)
      .rounds.filter((entry) => entry.round === round)
      .flatMap((entry) => entry.open)
      .find((item) => item.id !== currentId) ?? null
  );
}
