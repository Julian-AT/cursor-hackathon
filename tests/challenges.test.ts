import { describe, expect, it } from "vitest";
import { CRYPTO_HUB, CRYPTO_TRACK, needsHubSubmission } from "@/lib/challenges";
import { FIXED_FIELDS } from "@/lib/submission/fields";
import { TRACK_TITLES } from "@/lib/tracks";

describe("needsHubSubmission", () => {
  it("is true for the Crypto challenge", () => {
    expect(CRYPTO_TRACK).toBe("Crypto challenge");
    expect(needsHubSubmission(CRYPTO_TRACK)).toBe(true);
  });

  it("is false for every other challenge", () => {
    for (const track of TRACK_TITLES.filter((title) => title !== CRYPTO_TRACK)) expect(needsHubSubmission(track)).toBe(false);
  });

  it("is false for missing or malformed answers", () => {
    for (const value of [undefined, null, "", "crypto challenge", [CRYPTO_TRACK], 3]) expect(needsHubSubmission(value)).toBe(false);
  });
});

describe("CRYPTO_HUB", () => {
  it("links to the event's page on the Team1 Ecosystem Hub", () => {
    expect(CRYPTO_HUB.url).toBe("https://hub.team1.network/events/grok-build-hackathon-vienna-3o0w");
    expect(CRYPTO_HUB.sponsorUrl).toBe("https://team1.network");
  });

  it("names a track the form offers", () => {
    expect(FIXED_FIELDS.find((field) => field.id === "track")?.options).toContain(CRYPTO_TRACK);
  });
});
