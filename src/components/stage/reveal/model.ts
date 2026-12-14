import type { ResultTeam, RevealStep } from "@/lib/judging/results";

/** A finalist as the overview slide shows it. */
export interface Finalist {
  submissionId: string;
  name: string;
  track: string | null;
}

export type Slide =
  | { id: string; kind: "title" }
  | { id: string; kind: "track-intro"; track: string; number: number; of: number }
  | { id: string; kind: "track-reveal"; track: string; winners: ResultTeam[] }
  | { id: string; kind: "finalists"; finalists: readonly Finalist[] }
  | { id: string; kind: "place"; place: number; teams: ResultTeam[] }
  | { id: string; kind: "closing" };

/**
 * The deck for the reveal steps: a title, each track's intro and winner, the finalists, the overall places from last to
 * first, and a closing slide. Ids are stable across renders so a refresh after publishing keeps the current slide.
 */
export function buildSlides(steps: readonly RevealStep[], finalists: readonly Finalist[]): Slide[] {
  const tracks = steps.filter((step) => step.kind === "track");
  const places = steps.filter((step) => step.kind === "place");
  const inFinal = finalists.length
    ? finalists
    : places.flatMap((step) => step.teams).map((team) => ({ submissionId: team.submissionId, name: team.name, track: team.track }));
  return [
    { id: "title", kind: "title" },
    ...tracks.flatMap((step, index): Slide[] => [
      { id: `track-intro:${step.track}`, kind: "track-intro", track: step.track, number: index + 1, of: tracks.length },
      { id: `track-reveal:${step.track}`, kind: "track-reveal", track: step.track, winners: step.winners },
    ]),
    ...(places.length && inFinal.length ? [{ id: "finalists", kind: "finalists" as const, finalists: inFinal }] : []),
    ...places.map((step): Slide => ({ id: `place:${step.place}`, kind: "place", place: step.place, teams: step.teams })),
    { id: "closing", kind: "closing" },
  ];
}

/** Index of the slide that shows the last reveal step: publishing is offered from there on. */
export function lastRevealIndex(slides: readonly Slide[]): number {
  return slides.findLastIndex((slide) => slide.kind === "track-reveal" || slide.kind === "place");
}
