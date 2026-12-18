/** Canonical origin: `NEXT_PUBLIC_SITE_URL`, else Vercel's production domain, else the local dev server. */
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

export const SITE_NAME = "Grok Build Hackathon Vienna";

export const SITE_TITLE = "Grok Build Hackathon Vienna 2026 — Build AI Agents in One Day";

export const SITE_DESCRIPTION =
  "300 builders, one day, AI agents that work. Free tickets for the Grok Build Hackathon on Friday, December 18, 2026 at the WU Library & Learning Center in Vienna.";

export const SITE_KEYWORDS = [
  "Grok Build hackathon",
  "Grok Build Hackathon Vienna",
  "AI hackathon Vienna",
  "AI agents hackathon",
  "hackathon Vienna 2026",
  "hackathon Austria",
  "Wien Hackathon",
  "KI Hackathon Wien",
  "SpaceXAI Vienna",
  "xAI Grok",
  "WU Wien",
  "WU Library & Learning Center",
  "agentic AI",
  "Grok Build",
] as const;

export const VENUE = "WU Library & Learning Center";

/** Event times in Vienna (CET, UTC+1), from the Luma schedule. */
export const EVENT_START = "2026-12-18T10:00:00+01:00";
/** The kickoff talk; the kickoff deck counts down to it, then hands the screen back to the homepage. */
export const KICKOFF_START = "2026-12-18T11:30:00+01:00";
export const EVENT_END = "2026-12-18T21:30:00+01:00";

/** Browsers keep the dark page colour; Discord uses the last `theme-color` as the embed accent. */
export const PAGE_COLOR = "#0d0d0f";
export const EMBED_COLOR = "#ededed";

export const OG_IMAGE = { url: "/og/hero.gif", width: 1200, height: 630, type: "image/gif" } as const;
export const OG_IMAGE_STATIC = { url: "/og/hero.png", width: 1200, height: 630, type: "image/png" } as const;
export const OG_IMAGE_ALT =
  "Grok Build Hackathon Vienna: the WU Library & Learning Center drawn in ASCII characters under the Grok Build logo, with ASCII birds flying overhead.";

/** Submissions close when the build ends (18:00 Vienna). Checked on the server in every submission action. */
export const SUBMISSION_DEADLINE = "2026-12-18T18:00:00+01:00";
