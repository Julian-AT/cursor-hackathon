import { describe, expect, it } from "vitest";
import { nextAfter, scoringQueue } from "@/lib/judging/queue";

const item = (id: string, round: "track" | "final", status: "assigned" | "draft" | "final") => ({ id, round, status });

describe("scoringQueue", () => {
  const items = [item("t1", "track", "final"), item("t2", "track", "draft"), item("t3", "track", "assigned"), item("f1", "final", "assigned")];

  it("hides the final round until it starts", () => {
    const queue = scoringQueue(items, false);
    expect(queue.rounds.map((round) => round.round)).toEqual(["track"]);
    expect(queue).toMatchObject({ done: 1, total: 3 });
    expect(queue.next?.id).toBe("t2");
  });

  it("puts the final first once it starts, and the next team comes from it", () => {
    const queue = scoringQueue(items, true);
    expect(queue.rounds.map((round) => round.round)).toEqual(["final", "track"]);
    expect(queue.next?.id).toBe("f1");
    // Progress counts the final only: the track round is frozen.
    expect(queue).toMatchObject({ done: 0, total: 1 });
  });

  it("splits each round into open and done, keeping the given order", () => {
    const [track] = scoringQueue(items, false).rounds;
    expect(track.open.map((row) => row.id)).toEqual(["t2", "t3"]);
    expect(track.done.map((row) => row.id)).toEqual(["t1"]);
  });

  it("has no next team when everything is final", () => {
    expect(scoringQueue([item("t1", "track", "final")], false).next).toBeNull();
  });
});

describe("nextAfter", () => {
  const items = [item("t1", "track", "assigned"), item("t2", "track", "final"), item("t3", "track", "draft")];

  it("is the first open team other than the current one", () => {
    expect(nextAfter(items, "t1", false)?.id).toBe("t3");
    expect(nextAfter(items, "t3", false)?.id).toBe("t1");
  });

  it("is null when nothing else is open", () => {
    expect(nextAfter([item("t1", "track", "draft")], "t1", false)).toBeNull();
  });
});

describe("pitch order", () => {
  it("orders the final round by the finalists' pitch order", () => {
    const items = [{ ...item("f1", "final", "assigned"), submissionId: "b" }, { ...item("f2", "final", "assigned"), submissionId: "a" }];
    const [final] = scoringQueue(items, true, ["a", "b"]).rounds;
    expect(final.open.map((row) => row.id)).toEqual(["f2", "f1"]);
  });
});

describe("frozen track round", () => {
  it("keeps open track teams out of Next and the count once the final has started", () => {
    const items = [item("t1", "track", "draft"), item("f1", "final", "final")];
    const queue = scoringQueue(items, true);
    expect(queue.next).toBeNull();
    expect(queue).toMatchObject({ done: 1, total: 1 });
    expect(nextAfter(items, "f1", true)).toBeNull();
  });

  it("sorts final teams by pitch order even when rounds are interleaved", () => {
    const items = [
      { ...item("fb", "final", "assigned"), submissionId: "b" },
      { ...item("t", "track", "final"), submissionId: "x" },
      { ...item("fa", "final", "assigned"), submissionId: "a" },
    ];
    const [final] = scoringQueue(items, true, ["a", "b"]).rounds;
    expect(final.open.map((row) => row.id)).toEqual(["fa", "fb"]);
  });
});
