# Clone: verity-template.framer.website

> Superseded on 2026-11-30 by `docs/plans/hackathon-site.md`: the Verity clone code and assets were removed when the site became the Cursor Hackathon Vienna page.

## Done

- Homepage `https://verity-template.framer.website/` rebuilt at `/` (`src/app/page.tsx` → `src/components/sites/verity/VerityPage.tsx`).
- All 13 sections: nav (with mobile menu), hero, stats, features, use cases, how it works, benefits, comparison, testimonials, integrations, pricing, FAQ, CTA, footer.
- Real text, the source's images/fonts (`public/sites/verity/`, map in `docs/research/verity/asset-map.json`), the source's WebGL shader ported verbatim (`DispersionBands`).
- Interactions: use-case tabs (desktop) / swipe carousel (mobile), testimonial slideshow, monthly/yearly pricing, FAQ accordions, logo/integration tickers, count-up stats, button text roll, scroll reveals, hero parallax, Lenis-equivalent smooth wheel scrolling.
- Verified: page height matches the source exactly at 1440 (9520px) and within 1px at 390; full-page side-by-sides align section by section at both widths. `npm run check` passes.

## Decided

- No animation or smooth-scroll dependency: Framer springs are approximated with CSS curves; smooth scrolling is a ~50-line port of the source's Lenis settings.
- Other source pages are out of scope and linked to the source origin (`links.ts`).
- Framer's "Get Template / Made in Framer" badge is omitted.

## Open

- Shaders are time-based, so frames never match pixel-for-pixel.
- Spring easing has no overshoot; bounce 0.1 vs 0.2 isn't distinguished.
- Mobile use-case carousel only mounts a shader for the active slide (WebGL context budget), so neighbouring slivers show no bands while dragging.
- The Comparison "Verity" panel and mobile stats-ticker logos use a lower reveal threshold than Framer's 0.5 to avoid never-triggering cases.

## Next

- Clone further source pages (blog, changelog, contact, auth) if wanted, then point `links.ts` at local routes.
