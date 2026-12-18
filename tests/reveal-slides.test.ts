import { describe, expect, it } from "vitest";
import { buildSlides, lastRevealIndex } from "@/components/stage/reveal/model";
import type { ResultTeam, RevealStep } from "@/lib/judging/results";

const team = (id: string, track = "Open (1st place only)"): ResultTeam => ({ submissionId: id, name: `Team ${id}`, repoFullName: `o/${id}`, track, members: [`${id}-lead`] });

const steps: RevealStep[] = [
  { kind: "track", track: "Open (1st place only)", winners: [team("a")] },
  { kind: "track", track: "Crypto challenge", winners: [] },
  { kind: "place", place: 3, teams: [team("c")] },
  { kind: "place", place: 2, teams: [team("b")] },
  { kind: "place", place: 1, teams: [team("a")] },
];

describe("buildSlides", () => {
  it("orders title, each track's intro and reveal, finalists, places last to first, closing", () => {
    const kinds = buildSlides(steps, [{ submissionId: "a", name: "Team a", track: null }]).map((slide) => slide.id);
    expect(kinds).toEqual([
      "title",
      "track-intro:Open (1st place only)",
      "track-reveal:Open (1st place only)",
      "track-intro:Crypto challenge",
      "track-reveal:Crypto challenge",
      "finalists",
      "place:3",
      "place:2",
      "place:1",
      "closing",
    ]);
  });

  it("numbers the track intros", () => {
    const intros = buildSlides(steps, []).filter((slide) => slide.kind === "track-intro");
    expect(intros.map((slide) => (slide.kind === "track-intro" ? `${slide.number}/${slide.of}` : ""))).toEqual(["1/2", "2/2"]);
  });

  it("falls back to the placed teams when no finalists were picked", () => {
    const finalists = buildSlides(steps, []).find((slide) => slide.kind === "finalists");
    expect(finalists?.kind === "finalists" ? finalists.finalists.map((f) => f.submissionId) : []).toEqual(["c", "b", "a"]);
  });

  it("leaves out the finalists slide without overall places", () => {
    const trackOnly = steps.filter((step) => step.kind === "track");
    expect(buildSlides(trackOnly, [{ submissionId: "a", name: "Team a", track: null }]).some((slide) => slide.kind === "finalists")).toBe(false);
  });

  it("keeps ids stable between builds, so a refresh keeps the current slide", () => {
    expect(buildSlides(steps, []).map((slide) => slide.id)).toEqual(buildSlides(steps, []).map((slide) => slide.id));
  });
});

describe("lastRevealIndex", () => {
  it("points at the last place slide, before closing", () => {
    const slides = buildSlides(steps, []);
    expect(slides[lastRevealIndex(slides)].id).toBe("place:1");
  });

  it("is -1 without any reveal", () => {
    expect(lastRevealIndex(buildSlides([], []))).toBe(-1);
  });
});
