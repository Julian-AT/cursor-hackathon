import { beforeEach, describe, expect, it, vi } from "vitest";
import { cleanPrizes, closesDrafts, deadlineDay, deadlineInputValue, effectiveDeadline, parseDeadlineInput, prizeFor } from "@/lib/event-settings";
import { submissionDeadline } from "@/lib/event-state";
import { eventPhase } from "@/lib/phase";
import { SUBMISSION_DEADLINE } from "@/lib/site";

const rows = vi.hoisted(() => ({ current: [] as { value: unknown }[] }));
vi.mock("@/db", () => ({ db: { select: () => ({ from: () => ({ where: async () => rows.current }) }) } }));

beforeEach(() => {
  rows.current = [];
});

describe("cleanPrizes", () => {
  it("keeps named prizes, trims them and drops empty slots", () => {
    expect(
      cleanPrizes({
        "Open (1st place only)": { name: "  Golden Keyboard ", description: " A mechanical keyboard " },
        "Crypto challenge": { name: " ", description: "" },
        "Overall winner": { name: "Grand prize" },
      }),
    ).toEqual({
      ok: true,
      value: { "Open (1st place only)": { name: "Golden Keyboard", description: "A mechanical keyboard" }, "Overall winner": { name: "Grand prize", description: "" } },
    });
  });

  it("refuses unknown slots, a description without a name, long text and malformed input", () => {
    expect(cleanPrizes({ "Best hat": { name: "Hat" } })).toEqual({ ok: false, error: "Unknown prize." });
    expect(cleanPrizes({ "Crypto challenge": { name: "", description: "Ledger" } })).toEqual({ ok: false, error: "Give the Crypto challenge prize a name." });
    expect(cleanPrizes({ "Crypto challenge": { name: "x".repeat(81) } }).ok).toBe(false);
    expect(cleanPrizes({ "Crypto challenge": { name: "Ledger", description: "x".repeat(201) } }).ok).toBe(false);
    expect(cleanPrizes({ "Crypto challenge": { name: 5 } }).ok).toBe(false);
    expect(cleanPrizes([]).ok).toBe(false);
    expect(cleanPrizes(null).ok).toBe(false);
  });
});

describe("prizeFor", () => {
  it("finds a track's prize and ignores unknown or missing tracks", () => {
    const prizes = { "Open (1st place only)": { name: "Golden Keyboard", description: "" } };
    expect(prizeFor(prizes, "Open (1st place only)")?.name).toBe("Golden Keyboard");
    expect(prizeFor(prizes, "Crypto challenge")).toBeNull();
    expect(prizeFor(prizes, "toString")).toBeNull();
    expect(prizeFor(prizes, null)).toBeNull();
  });
});

describe("the deadline", () => {
  it("is the override when set, else the planned one", () => {
    expect(effectiveDeadline(null)).toBe(SUBMISSION_DEADLINE);
    expect(effectiveDeadline("2026-12-18T18:30:00+01:00")).toBe("2026-12-18T18:30:00+01:00");
  });

  it("reads a datetime-local value as Vienna time, within the week before the event and its end", () => {
    expect(parseDeadlineInput("2026-12-18T18:30")).toEqual({ ok: true, value: "2026-12-18T18:30:00+01:00" });
    expect(parseDeadlineInput("2026-12-11T10:00")).toEqual({ ok: true, value: "2026-12-11T10:00:00+01:00" });
    expect(parseDeadlineInput("2026-12-18T22:00").ok).toBe(false);
    expect(parseDeadlineInput("2026-12-01T18:00").ok).toBe(false);
    expect(parseDeadlineInput("2026-12-18").ok).toBe(false);
    expect(parseDeadlineInput(15).ok).toBe(false);
  });

  it("round-trips through the input value and names its day", () => {
    expect(deadlineInputValue(SUBMISSION_DEADLINE)).toBe("2026-12-18T18:00");
    expect(deadlineDay(SUBMISSION_DEADLINE)).toBe("Friday, December 18");
  });

  it("asks for a confirm only when a past deadline would close drafts", () => {
    const now = new Date("2026-12-18T17:00:00+01:00");
    expect(closesDrafts("2026-12-18T16:30:00+01:00", now, 3)).toBe(true);
    expect(closesDrafts("2026-12-18T17:00:00+01:00", now, 1)).toBe(true);
    expect(closesDrafts("2026-12-18T16:30:00+01:00", now, 0)).toBe(false);
    expect(closesDrafts("2026-12-18T17:30:00+01:00", now, 3)).toBe(false);
  });

  it("moves the build phase with the override", () => {
    const state = { judgingOpen: false, judgingStartedAt: null, finalStartedAt: null, results: null };
    const at = new Date("2026-12-18T18:15:00+01:00");
    expect(eventPhase(state, at).phase).toBe("judging");
    expect(eventPhase({ ...state, deadlineOverride: "2026-12-18T18:30:00+01:00" }, at).phase).toBe("build");
  });
});

describe("submissionDeadline", () => {
  it("is the planned deadline without a stored override", async () => {
    await expect(submissionDeadline()).resolves.toBe(SUBMISSION_DEADLINE);
    rows.current = [{ value: null }];
    await expect(submissionDeadline()).resolves.toBe(SUBMISSION_DEADLINE);
  });

  it("is the stored override", async () => {
    rows.current = [{ value: "2026-12-18T18:30:00+01:00" }];
    await expect(submissionDeadline()).resolves.toBe("2026-12-18T18:30:00+01:00");
  });
});
