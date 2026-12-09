import { describe, expect, it, vi } from "vitest";

vi.mock("repomix", () => ({ runDefaultAction: vi.fn(), setLogLevel: vi.fn() }));

const { filesOverBudget } = await import("@/lib/repo-pack");

describe("filesOverBudget", () => {
  const counts = { "a.ts": 50, "big.md": 400, "b.ts": 100, "huge.json": 900 };

  it("drops nothing when the repo fits", () => {
    expect(filesOverBudget(counts, 2000)).toEqual([]);
  });

  it("drops the largest files first until the rest fits", () => {
    expect(filesOverBudget(counts, 600)).toEqual(["huge.json"]);
    expect(filesOverBudget(counts, 500)).toEqual(["huge.json", "big.md"]);
  });

  it("drops everything when even the smallest file is over budget", () => {
    expect(filesOverBudget(counts, 10)).toHaveLength(4);
  });
});
