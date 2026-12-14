import { describe, expect, it } from "vitest";
import { cleanRunOfShow, DEFAULT_RUN_OF_SHOW, inMinutes, type ScheduleItem, scheduleNow, viennaIso, viennaParts } from "@/lib/schedule";
import { EVENT_END, SUBMISSION_DEADLINE } from "@/lib/site";

const at = (clock: string) => new Date(`2026-12-18T${clock}:00+01:00`);
const item = (id: string, clock: string, title = id): ScheduleItem => ({ id, time: `2026-12-18T${clock}:00+01:00`, title });
const day = [item("doors", "09:30"), item("kickoff", "10:00"), item("lunch", "13:00"), item("end", "21:30")];

describe("scheduleNow", () => {
  it("is before the day until the first item, counting down to it", () => {
    expect(scheduleNow(day, at("09:00"))).toEqual({ state: "before", current: null, next: day[0], minutesToNext: 30, progress: 0 });
  });

  it("names the item that has started and the next one", () => {
    const status = scheduleNow(day, at("11:59"));
    expect(status.state).toBe("running");
    expect(status.current?.id).toBe("kickoff");
    expect(status.next?.id).toBe("lunch");
    expect(status.minutesToNext).toBe(61);
  });

  it("starts an item exactly at its time and rounds the countdown up", () => {
    expect(scheduleNow(day, at("10:00")).current?.id).toBe("kickoff");
    expect(scheduleNow(day, new Date(at("12:59").getTime() + 1_000)).minutesToNext).toBe(1);
  });

  it("measures progress from the first item to the last", () => {
    expect(scheduleNow(day, at("15:30")).progress).toBeCloseTo(0.5);
    expect(scheduleNow(day, at("23:00")).progress).toBe(1);
  });

  it("treats the last item as the end: nothing is current from then on", () => {
    expect(scheduleNow(day, at("21:30"))).toEqual({ state: "over", current: null, next: null, minutesToNext: null, progress: 1 });
  });

  it("takes items in time order, keeping the list order for ties", () => {
    const status = scheduleNow([item("b", "12:00"), item("a", "10:00"), item("c", "12:00"), item("d", "14:00")], at("12:30"));
    expect(status.current?.id).toBe("c");
    expect(status.next?.id).toBe("d");
  });

  it("is over with no items", () => {
    expect(scheduleNow([], at("12:00"))).toMatchObject({ state: "over", current: null, next: null });
  });
});

describe("DEFAULT_RUN_OF_SHOW", () => {
  it("is a valid run of show that ends the build at the deadline and the day at the event end", () => {
    expect(cleanRunOfShow(DEFAULT_RUN_OF_SHOW)).toEqual({ ok: true, value: DEFAULT_RUN_OF_SHOW });
    expect(DEFAULT_RUN_OF_SHOW.find((entry) => entry.id === "deadline")?.time).toBe(SUBMISSION_DEADLINE);
    expect(DEFAULT_RUN_OF_SHOW.at(-1)?.time).toBe(EVENT_END);
  });
});

describe("viennaIso and viennaParts", () => {
  it("reads a wall time in CET and CEST", () => {
    expect(viennaIso("2026-12-18", "09:30")).toBe("2026-12-18T09:30:00+01:00");
    expect(viennaIso("2026-07-01", "09:30")).toBe("2026-07-01T09:30:00+02:00");
  });

  it("refuses impossible dates and clocks", () => {
    expect(viennaIso("2026-02-30", "10:00")).toBeNull();
    expect(viennaIso("2026-12-18", "24:00")).toBeNull();
    expect(viennaIso("18.12.2026", "10:00")).toBeNull();
  });

  it("gives the Vienna date and clock of an instant", () => {
    expect(viennaParts(new Date("2026-12-18T23:30:00Z"))).toEqual({ date: "2026-12-19", clock: "00:30" });
  });
});

describe("cleanRunOfShow", () => {
  it("trims text, drops an empty detail and writes times with the Vienna offset", () => {
    const result = cleanRunOfShow([{ id: "a", time: "2026-12-18T08:30:00Z", title: "  Doors ", detail: " " }]);
    expect(result).toEqual({ ok: true, value: [{ id: "a", time: "2026-12-18T09:30:00+01:00", title: "Doors" }] });
  });

  it("refuses items out of time order", () => {
    expect(cleanRunOfShow([item("a", "12:00", "Lunch"), item("b", "10:00", "Kickoff")])).toEqual({
      ok: false,
      error: '"Kickoff" starts before "Lunch". Put the items in time order.',
    });
  });

  it("refuses empty lists, missing titles, bad times, duplicate ids and long text", () => {
    expect(cleanRunOfShow([]).ok).toBe(false);
    expect(cleanRunOfShow("nope").ok).toBe(false);
    expect(cleanRunOfShow([{ id: "a", time: "2026-12-18T09:30:00+01:00", title: " " }]).ok).toBe(false);
    expect(cleanRunOfShow([{ id: "a", time: "", title: "Doors" }]).ok).toBe(false);
    expect(cleanRunOfShow([item("a", "09:30"), item("a", "10:00")]).ok).toBe(false);
    expect(cleanRunOfShow([{ ...item("a", "09:30"), title: "x".repeat(81) }]).ok).toBe(false);
    expect(cleanRunOfShow([{ ...item("a", "09:30"), detail: "x".repeat(201) }]).ok).toBe(false);
    expect(cleanRunOfShow(Array.from({ length: 31 }, (_, i) => item(`i${i}`, "10:00"))).ok).toBe(false);
  });
});

describe("inMinutes", () => {
  it("says minutes, then hours and minutes", () => {
    expect(inMinutes(25)).toBe("in 25 min");
    expect(inMinutes(60)).toBe("in 1 h");
    expect(inMinutes(125)).toBe("in 2 h 5 min");
  });
});
