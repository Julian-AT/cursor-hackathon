# Cursor Hackathon Vienna site (on the Verity design)

## Done

- Hero: animated ASCII campus banner (`VenueAscii.tsx`, fluid smoke hover in `asciiFluid.ts`), Grok Build / Cursor lockup video, cursor.com-sized pills, flapping ASCII birds with a subtle cursor nudge.
- Header: cursor.com layout (52px bar, centred links, single Submit pill), Cursor lockup + HACKATHON drawn in the wordmark's geometry (`Logo.tsx`).
- Page below the hero rebuilt in cursor.com's structure with **neutral greys only** (no orange, no warm tint; tokens in `globals.css` `@theme`):
  Tracks (tabs + ASCII visuals), Schedule (taller cards, HugeIcons, full Luma timeline), Tickets & teams (fact cards + ASCII "300"), Cursor plugins (18 real Marketplace plugins, logos in `public/hackathon/plugins/`, sources in `docs/research/plugins.json`), FAQ, CTA (ASCII Cursor cube), Footer.
- Removed: Stats strip, Features, Comparison, Testimonials, Pricing, WebGL shaders, RollButton, unused template images.
- Shared pieces: `CursorButton`, `Section`/`Card`, `SectionHeading`, `Icon` (HugeIcons free set), `AsciiDivider`.
- ASCII source images generated into `public/hackathon/ascii/`.

## Decided

- Colours: greys between black and white only.
- Icons: `@hugeicons/react` + `@hugeicons/core-free-icons` (MIT).
- `VenueAscii` only keys out sky for the hero photo (`keySky`); generated images rely on transparency.

## Open

- Submission flow for `/submit`.
- Prizes, partners and judges (Luma: coming soon).
- Luma header says 10:00–21:00, its schedule says 21:30; the site uses the schedule.
- No automated tests yet (no test runner in the repo).
