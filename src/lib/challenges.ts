import { TRACK_TITLES } from "./tracks";

/** The stored track name of the Crypto challenge. */
export const CRYPTO_TRACK = TRACK_TITLES[3];

/** The Crypto challenge's sponsor, whose Ecosystem Hub every Crypto entry must also be submitted to. */
export const CRYPTO_HUB = {
  sponsor: "Avalanche Team1",
  sponsorUrl: "https://team1.network",
  name: "Team1 Ecosystem Hub",
  url: "https://hub.team1.network/events/grok-build-hackathon-vienna-3o0w",
  /** What the sponsor calls the Crypto challenge on the hub. */
  trackName: "Onchain Agentic Economy",
  requirements: "Projects must meaningfully integrate Avalanche (mainnet or testnet) and include a working prototype or proof of concept.",
} as const;

/** Whether a stored track answer is the Crypto challenge, whose entries must also be submitted on the Team1 Ecosystem Hub. */
export function needsHubSubmission(track: unknown): boolean {
  return track === CRYPTO_TRACK;
}
