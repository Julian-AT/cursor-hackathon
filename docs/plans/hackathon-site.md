# Cursor Hackathon Vienna site (on the Verity design)

## Done

- The Verity clone is the design template. An earlier full redesign in cursor.com style was reverted (`b69909d`).
- Hackathon content (from https://luma.com/spacexai-vienna) swapped into: nav, hero, credits strip (Stats), Features, How It Works (schedule), Benefits (tickets & teams), FAQ, CTA, footer.
- Hero gradient replaced by an animated ASCII rendering of the WU Library & Learning Center (`VenueAscii.tsx`, canvas, no dependency; CC BY 2.0 photo by Fred Romero, credited in the footer).
- Accent `#f54e00` (cursor.com `--color-theme-accent`) in `globals.css` and `theme.ts`.
- Header Submit button → `/submit` placeholder; Register → Luma.
- Native scrolling (custom smooth-wheel scrolling removed).

## Left in place (no hackathon content yet)

Use Cases, Comparison, Testimonials, Integrations, Pricing still show template content and link to the template site.

## Open

- Use Cursor fonts / button radii, or keep Verity's (Onest, 12px buttons)?
- Luma header says 10:00–21:00, its schedule says the event ends 21:30; the site uses the schedule.
- Submission flow for `/submit`.
