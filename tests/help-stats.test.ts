import { describe, expect, it } from "vitest";
import { type HelpStatRequest, helpStats } from "@/lib/help/stats";

const at = (clock: string) => new Date(`2026-12-18T${clock}:00+01:00`);

function request(overrides: Partial<HelpStatRequest> = {}): HelpStatRequest {
  return { track: "Open (1st place only)", status: "open", createdAt: at("12:00"), claimedAt: null, closedAt: null, ...overrides };
}

describe("helpStats", () => {
  it("is empty without requests", () => {
    expect(helpStats([], at("12:00"))).toEqual({
      open: 0,
      claimed: 0,
      done: 0,
      total: 0,
      oldestOpenMinutes: null,
      medianWaitMinutes: null,
      medianToDoneMinutes: null,
      perTrack: [],
      perHour: [],
    });
  });

  it("counts states and how long the oldest open request has waited", () => {
    const stats = helpStats(
      [
        request({ createdAt: at("12:10") }),
        request({ createdAt: at("12:02") }),
        request({ status: "claimed", createdAt: at("11:00"), claimedAt: at("11:05") }),
        request({ status: "done", createdAt: at("10:00"), claimedAt: at("10:02"), closedAt: at("10:20") }),
        request({ status: "cancelled", createdAt: at("09:00"), closedAt: at("09:01") }),
      ],
      at("12:20"),
    );
    expect(stats).toMatchObject({ open: 2, claimed: 1, done: 1, total: 4, oldestOpenMinutes: 18 });
  });

  it("takes the median wait over claimed and done requests, and time to done over done ones", () => {
    const stats = helpStats(
      [
        request({ status: "claimed", createdAt: at("11:00"), claimedAt: at("11:04") }),
        request({ status: "done", createdAt: at("10:00"), claimedAt: at("10:02"), closedAt: at("10:20") }),
        request({ status: "done", createdAt: at("10:30"), claimedAt: at("10:40"), closedAt: at("10:50") }),
        request({ status: "open", createdAt: at("11:30") }),
      ],
      at("12:00"),
    );
    expect(stats.medianWaitMinutes).toBe(4);
    expect(stats.medianToDoneMinutes).toBe(20);
  });

  it("leaves cancelled requests out of every count", () => {
    const stats = helpStats([request({ status: "cancelled", claimedAt: at("12:01"), closedAt: at("12:02") })], at("13:00"));
    expect(stats).toMatchObject({ total: 0, medianWaitMinutes: null, perTrack: [], perHour: [] });
  });

  it("counts per track, teams without one as 'No track'", () => {
    const stats = helpStats([request(), request(), request({ track: "Crypto challenge" }), request({ track: null })], at("13:00"));
    expect(stats.perTrack).toEqual([
      { track: "Open (1st place only)", n: 2 },
      { track: "Crypto challenge", n: 1 },
      { track: "No track", n: 1 },
    ]);
  });

  it("counts per event-time hour with empty hours in between", () => {
    const stats = helpStats([request({ createdAt: at("10:59") }), request({ createdAt: at("10:00") }), request({ createdAt: at("12:30") })], at("13:00"));
    expect(stats.perHour).toEqual([
      { hour: "10:00", n: 2 },
      { hour: "11:00", n: 0 },
      { hour: "12:00", n: 1 },
    ]);
  });

  it("keeps at most the last 48 hours", () => {
    const stats = helpStats([request({ createdAt: new Date("2026-12-10T10:00:00Z") }), request({ createdAt: new Date("2026-12-18T10:00:00Z") })], at("13:00"));
    expect(stats.perHour).toHaveLength(48);
    expect(stats.perHour.at(-1)?.n).toBe(1);
    expect(stats.perHour.reduce((sum, row) => sum + row.n, 0)).toBe(1);
  });
});
