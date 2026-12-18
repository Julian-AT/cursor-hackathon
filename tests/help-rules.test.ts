import { describe, expect, it } from "vitest";
import {
  firstName,
  HELP_MESSAGE_MAX,
  helpBlock,
  helpStatusLine,
  isOverdue,
  matchesQueueFilter,
  parseHelpInput,
  parseNote,
  parseQueueFilter,
  queueSegments,
  waitLabel,
} from "@/lib/help/rules";

const at = (clock: string) => new Date(`2026-12-18T${clock}+01:00`);

describe("parseHelpInput", () => {
  it("collapses whitespace and drops an empty location", () => {
    expect(parseHelpInput("  our agent\n\nloops  ", "   ")).toEqual({ ok: true, value: { message: "our agent loops", location: null } });
  });

  it("requires a message", () => {
    expect(parseHelpInput(" \n ", "table 3")).toMatchObject({ ok: false });
    expect(parseHelpInput(undefined, undefined)).toMatchObject({ ok: false });
  });

  it("enforces both limits after trimming", () => {
    expect(parseHelpInput(`  ${"a".repeat(HELP_MESSAGE_MAX)}  `, null)).toMatchObject({ ok: true });
    expect(parseHelpInput("a".repeat(HELP_MESSAGE_MAX + 1), null)).toMatchObject({ ok: false });
    expect(parseHelpInput("help", "x".repeat(61))).toMatchObject({ ok: false });
  });
});

describe("parseNote", () => {
  it("keeps line breaks, trims, and refuses empty or long notes", () => {
    expect(parseNote(" first\r\nsecond ")).toEqual({ ok: true, value: "first\nsecond" });
    expect(parseNote("   ")).toMatchObject({ ok: false });
    expect(parseNote("a".repeat(1001))).toMatchObject({ ok: false });
  });
});

describe("helpBlock", () => {
  it("lets a team without requests ask", () => {
    expect(helpBlock(null, at("12:00:00"))).toBeNull();
  });

  it("refuses while a request is open or claimed, however old", () => {
    expect(helpBlock({ status: "open", createdAt: at("09:00:00") }, at("12:00:00"))).toMatch(/already/);
    expect(helpBlock({ status: "claimed", createdAt: at("09:00:00") }, at("12:00:00"))).toMatch(/already/);
  });

  it("waits two minutes after the last request, cancelled or done", () => {
    expect(helpBlock({ status: "cancelled", createdAt: at("12:00:00") }, at("12:01:30"))).toBe("You asked a moment ago. Try again in 30 s.");
    expect(helpBlock({ status: "done", createdAt: at("12:00:00") }, at("12:02:00"))).toBeNull();
  });
});

describe("waiting time", () => {
  it("labels minutes and hours", () => {
    expect(waitLabel(at("12:00:00"), at("12:00:59"))).toBe("<1 min");
    expect(waitLabel(at("12:00:00"), at("12:04:10"))).toBe("4 min");
    expect(waitLabel(at("12:00:00"), at("13:05:00"))).toBe("1 h 5 min");
    expect(waitLabel(at("12:00:00"), at("14:00:00"))).toBe("2 h");
  });

  it("treats a clock running behind as no wait", () => {
    expect(waitLabel(at("12:00:00"), at("11:59:00"))).toBe("<1 min");
  });

  it("turns overdue at ten minutes", () => {
    expect(isOverdue(at("12:00:00"), at("12:09:59"))).toBe(false);
    expect(isOverdue(at("12:00:00"), at("12:10:00"))).toBe(true);
  });
});

describe("helpStatusLine", () => {
  it("says how long the team has waited, then who is coming", () => {
    expect(helpStatusLine({ status: "open", createdAt: at("12:00:00"), mentorName: null }, at("12:04:00"))).toBe("Waiting for a mentor · 4 min");
    expect(helpStatusLine({ status: "claimed", createdAt: at("12:00:00"), mentorName: "Ana Silva" }, at("12:04:00"))).toBe("Ana is on the way");
  });

  it("falls back when the mentor has no name", () => {
    expect(firstName("  ")).toBe("A mentor");
    expect(firstName(null)).toBe("A mentor");
  });
});

describe("queue filter", () => {
  const mine = ["Open (1st place only)", "Crypto challenge"];

  it("starts mentors with tracks on their tracks and everyone else on all", () => {
    expect(parseQueueFilter(undefined, mine)).toBe("mine");
    expect(parseQueueFilter(undefined, [])).toBe("all");
    expect(parseQueueFilter("mine", [])).toBe("all");
    expect(parseQueueFilter("all", mine)).toBe("all");
    expect(parseQueueFilter("Crypto challenge", [])).toBe("Crypto challenge");
    expect(parseQueueFilter("Nonsense", mine)).toBe("mine");
  });

  it("matches tracks, and leaves teams without a track out of 'mine'", () => {
    expect(matchesQueueFilter("Open (1st place only)", "mine", mine)).toBe(true);
    expect(matchesQueueFilter(null, "mine", mine)).toBe(false);
    expect(matchesQueueFilter(null, "all", mine)).toBe(true);
    expect(matchesQueueFilter("Crypto challenge", "Open (1st place only)", mine)).toBe(false);
  });

  it("counts every segment, 'My tracks' only for mentors with tracks", () => {
    const tracks = ["Open (1st place only)", "Open (1st place only)", "Imploa: Beyond the Terminal", null];
    const segments = queueSegments(tracks, mine);
    expect(segments.map((segment) => [segment.label, segment.count])).toEqual([
      ["My tracks", 2],
      ["All", 4],
      ["Open", 2],
      ["Mazed", 0],
      ["Imploa", 1],
      ["Crypto", 0],
    ]);
    expect(queueSegments(tracks, [])[0].label).toBe("All");
  });
});
