# Grok Build rebrand

## Done
- Event name is **Grok Build Hackathon Vienna** everywhere it is shown: site metadata and keywords, manifest, header and
  footer, submit and results pages, Backstage MC sheet, reveal and pitch slides, emails, and the AI prompts in
  `src/lib/submission/`.
- Header and footer logo (`Logo.tsx`) is the cube plus a GROK BUILD wordmark built in the lockup's lettering; no
  HACKATHON. The cube mark (`GrokBuildMark`, formerly `CursorMark`) is unchanged: the Grok Build lockup uses the same cube.
- The hero animation still swaps between the Cursor and Grok Build lockups, on purpose.
- Grok Build replaces Cursor as the product: on-site credits (Benefits, FAQ), judging criterion "Use of Grok Build",
  submission questions and the question-generation prompt (plan mode, parallel subagents, AGENTS.md and skills, MCP,
  hooks, headless runs, editor use).
- Cursor plugins section removed with its logos and `docs/research/plugins.json`.
- Footer socials: Grok on X, Grok Build product page, SpaceXSI Vienna.
- Share images `public/og/hero.png` and `hero.gif`: the CURSOR frame is replaced by the GROK BUILD frame of the same
  animation (95% invert, 44px tall, centred at y 148), on all 60 GIF frames.
- ASCII art renamed to `grok-build-spacex.png`; emails use `public/email/grok-build-tile.png`.

## Decided
- Stored ids stay: criterion id `cursor` and fixed question ids `cursor_features`, `cursor_moment`. Scores and answers
  already saved are keyed by them; only labels and prompts changed.
- `public/email/cursor-tile.png` stays next to the new tile, so invitation emails already sent still show their image.
- Not renamed: the domain `cursor.julianschmidt.cv`, the repo and package name, `CursorButton`, and code comments
  that cite cursor.com as the design reference.

## Open
- `docs/assets/readme/hero.webp` (README screenshot) still shows the old header logo.
- Older plan docs in `docs/plans/` describe the Cursor branding as it was.
