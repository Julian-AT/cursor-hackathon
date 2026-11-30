# Cursor Hackathon Vienna site

## Done

- Replaced the Verity template clone with an event site for Cursor Hackathon Vienna (Luma: https://luma.com/spacexai-vienna).
- Styling from cursor.com: warm palette (`#f7f7f4` / `#26251e`, dark `#14120b` / `#edecec`) following the system colour scheme, pill buttons, 10px cards, muted-continuation headings, accent `#f54e00`.
- Hero: animated ASCII rendering of the WU Library & Learning Center (`src/components/hackathon/VenueAscii.tsx`, canvas, no dependency) from a CC BY 2.0 photo by Fred Romero (credited in the footer).
- Sections: about, schedule, credits, teams + tickets, prizes, FAQ, final CTA, footer. All facts come from the Luma page (`event.ts`).
- Header with Register (Luma) and Submit; `/submit` is a placeholder.
- Native scrolling (the custom smooth-scroll from the Verity clone is gone).

## Decided

- Fonts: Geist / Geist Mono / EB Garamond (open licences) stand in for CursorGothic and Berkeley Mono, which are proprietary. EB Garamond is what cursor.com itself uses for serif text.
- Accent `#f54e00` is cursor.com's `--color-theme-accent` (unchanged by the Grok Build rebrand on 2026-11-30); grok.com has no accent token, its only orange (`#ff781c`) is the Grok Bot mark.
- No ASCII library: a ~250-line canvas component covers image → glyphs, edge glyphs, reveal, scan, flicker and pointer highlight.

## Open

- Luma header says 10:00–21:00, its schedule says the event ends 21:30; the site shows the schedule.
- Prizes, partners, judges: "coming soon" on Luma.
- Submission form backend for `/submit`.
- ASCII art: lower facade is still busy; a hand-traced line drawing would be crisper.

## Next

- Decide on submission flow (form, storage, deadline).
- Swap in licensed Cursor fonts/logo if the organisers have the brand kit.
