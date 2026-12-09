import { describe, expect, it } from "vitest";
import { toSuggestions } from "@/lib/submission/suggest";
import { SUGGEST_CLAIM_MS, suggestionRest, suggestionState } from "@/lib/submission/suggestions";
import { TRACK_TITLES } from "@/lib/tracks";

describe("suggestionRest", () => {
  it("is the whole suggestion while nothing is typed", () => {
    expect(suggestionRest("Lab Agent", "")).toBe("Lab Agent");
  });

  it("completes a typed prefix", () => {
    expect(suggestionRest("Lab Agent", "Lab")).toBe(" Agent");
  });

  it("is empty once the typing diverges, matches fully, or there is no suggestion", () => {
    expect(suggestionRest("Lab Agent", "lab")).toBe("");
    expect(suggestionRest("Lab Agent", "Lab Agent")).toBe("");
    expect(suggestionRest("Lab", "Lab Agent")).toBe("");
    expect(suggestionRest(undefined, "")).toBe("");
  });
});

describe("suggestionState", () => {
  const now = 1_000_000;

  it("is free for no suggestions or another repo's", () => {
    expect(suggestionState(undefined, "a/b", now)).toBe("free");
    expect(suggestionState({ repo: "a/c", values: { name: "C" }, startedAt: now }, "a/b", now)).toBe("free");
  });

  it("is done once values are written", () => {
    expect(suggestionState({ repo: "a/b", values: { name: "B" }, startedAt: 0 }, "a/b", now)).toBe("done");
  });

  it("is running while a fresh claim is empty, and free again once it expires", () => {
    expect(suggestionState({ repo: "a/b", values: {}, startedAt: now - 1000 }, "a/b", now)).toBe("running");
    expect(suggestionState({ repo: "a/b", values: {}, startedAt: now - SUGGEST_CLAIM_MS }, "a/b", now)).toBe("free");
    expect(suggestionState({ repo: "a/b", values: {} }, "a/b", now)).toBe("free");
  });
});

describe("toSuggestions", () => {
  const base = { complete: false, contributors: [], submitterLogin: "me", homepage: null };

  it("keeps the gap after a word while streaming and trims it when complete", () => {
    expect(toSuggestions({ name: "Lab " }, base).name).toBe("Lab ");
    expect(toSuggestions({ name: "  Lab  Agent " }, { ...base, complete: true }).name).toBe("Lab Agent");
  });

  it("cuts text to the field's limit and drops empty or non-string values", () => {
    expect(toSuggestions({ pitch: "x".repeat(500) }, base).pitch).toHaveLength(140);
    expect(toSuggestions({ name: "  ", what: 3 }, base)).toEqual({});
  });

  it("only offers a real track title", () => {
    expect(toSuggestions({ track: TRACK_TITLES[0] }, base).track).toBe(TRACK_TITLES[0]);
    expect(toSuggestions({ track: TRACK_TITLES[0].slice(0, 4) }, base).track).toBeUndefined();
  });

  it("suggests up to three contributors as teammates, never the submitter", () => {
    const contributors = ["Me", "ana", "ben", "cy", "dee"];
    expect(toSuggestions({}, { ...base, contributors }).teammates).toEqual(["ana", "ben", "cy"]);
  });

  it("offers a demo link only when complete, never a GitHub link, falling back to the homepage", () => {
    const raw = { demo: "https://lab.example.com" };
    expect(toSuggestions(raw, base).demo).toBeUndefined();
    expect(toSuggestions(raw, { ...base, complete: true }).demo).toBe("https://lab.example.com");
    expect(toSuggestions({ demo: "https://github.com/a/b" }, { ...base, complete: true }).demo).toBeUndefined();
    expect(toSuggestions({ demo: null }, { ...base, complete: true, homepage: "https://b.example.org" }).demo).toBe("https://b.example.org");
  });
});
