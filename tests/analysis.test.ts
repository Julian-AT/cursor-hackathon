import { afterEach, describe, expect, it, vi } from "vitest";
import type { Analysis } from "@/db/schema";
import { getHeadSha } from "@/lib/github";
import { ANALYSIS_STALE_MS, isStale, toAnalysisView } from "@/lib/submission/analysis";
import type { Question } from "@/lib/submission/question";

const now = new Date("2026-12-18T14:00:00Z");
const running = (ageMs: number): Analysis => ({
  status: "running",
  runId: "r1",
  commitSha: "abc",
  startedAt: new Date(now.getTime() - ageMs).toISOString(),
});
const question: Question = { id: "rules", type: "text", prompt: "Q?", help: null, options: null, min: null, max: null, required: true };

describe("toAnalysisView", () => {
  it("is idle without an analysis", () => {
    expect(toAnalysisView(null, [], now)).toEqual({ status: "idle" });
  });

  it("reports a fresh run as running and a stale one as idle, so it can restart", () => {
    expect(toAnalysisView(running(1000), [], now).status).toBe("running");
    expect(toAnalysisView(running(ANALYSIS_STALE_MS + 1), [], now)).toEqual({ status: "idle" });
    expect(isStale(running(ANALYSIS_STALE_MS - 1), now)).toBe(false);
  });

  it("returns the stored questions when finished", () => {
    expect(toAnalysisView({ ...running(0), status: "ready" }, [question], now)).toEqual({ status: "ready", questions: [question] });
    expect(toAnalysisView({ ...running(0), status: "failed" }, [question], now)).toEqual({ status: "failed", questions: [question] });
  });
});

describe("getHeadSha", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("returns the trimmed SHA", async () => {
    const fetchMock = vi.fn(async () => new Response("abc123\n", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(getHeadSha("a/b", "main", "t")).resolves.toBe("abc123");
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.github.com/repos/a/b/commits/main",
      expect.objectContaining({ headers: expect.objectContaining({ Accept: "application/vnd.github.sha" }) }),
    );
  });

  it("returns null for an empty repo and throws on other errors", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 409 })));
    await expect(getHeadSha("a/b", "main", "t")).resolves.toBeNull();
    vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 500 })));
    await expect(getHeadSha("a/b", "main", "t")).rejects.toThrow("HTTP 500");
  });
});
