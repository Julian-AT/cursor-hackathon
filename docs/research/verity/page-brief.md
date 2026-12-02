# Verity clone — page brief

Source: https://verity-template.framer.website/ (Framer). Local route: `/` (`src/app/page.tsx` → `VerityPage`).
Only the homepage is cloned; every other source page (blog, changelog, contact, sign-in, legal, waitlist, design-system) stays linked to the source origin via `sourceUrl()` in `src/components/sites/verity/links.ts`.

## Global

- Background `#0d0d0f`; noise PNG overlay over the whole page at 5% opacity (`.v-noise`).
- Fonts: Onest 400/500 (headings and body), Inter 500 (customer logo wordmarks only). Loaded with `next/font/local` from `public/sites/verity/fonts/`.
- Breakpoints (Framer): mobile `< 810px`, tablet `810–1199px`, desktop `≥ 1200px`. Tailwind variants: `tab:` (≥810) and `desk:` (≥1200); base styles are mobile.
- Section shell: `padding: 96px 40px` (desktop), `96px 24px` (tablet and mobile); inner container `max-width: 1120px`; header to content gap 64px (48px on mobile).
- Section heading: cyan eyebrow (12×6 pill + 12px/500 uppercase, tracking 0.72px) above a two-tone h2 — 48/50.4px, tracking −1.92px (tablet 40px, mobile 38/39.9px, −1.52px), first line white, second line `#b0b0b0`.
- Cards: `#111113`, radius 16px, 1px inner border `rgba(255,255,255,0.06)` (`.v-border`).
- Colors: accent `#21d2ed`, muted text `#b0b0b0`, white-button text `#0d0d0d`, footer `#111113`.

## Shared components (`src/components/sites/verity/`)

| File | Purpose |
|---|---|
| `DispersionBands.tsx` + `dispersionShaders.ts` | WebGL2 port of the source's "DispersionBands" Framer shader (GLSL copied verbatim). Props mirror the source uniforms. |
| `Reveal.tsx` | Scroll/appear fade-slide. Mirrors Framer `__framer__enter` (threshold 0.5, once). |
| `RollButton.tsx` | 44px CTA, `white` or `outline`; label rolls to a duplicate on hover. |
| `SectionHeading.tsx` | `Eyebrow` + two-tone `SectionHeading`. |
| `Logo.tsx`, `Nav.tsx`, `Hero.tsx`, `HeroBackground.tsx` | Fixed nav (blur 10px, `rgba(13,13,15,.1)`; mobile menu `rgba(5,5,5,.5)`), hero with parallax shader. |

## Motion (from the page bundle)

- Appear: nav y −12; hero title/subtitle/buttons y 12 → 0, spring 1.2s, delays 0.4 / 0.6 / 0.8 / 0.9s; hero shader opacity 0 + scale 1.1 → 1, spring 2.4s, delay 0.2s; hero shader parallax at 80% of scroll speed.
- Scroll-in variants used on the page (`Reveal` props in brackets):
  - y 12, spring 1.2s, delay 0.2/0.4/0.6 (`y={12} delay={…}`)
  - y 24, tween 1.5s `cubic-bezier(.12,.23,.17,.99)`, delay 0/0.1 (`y={24} ease="tween" duration={1.5}`)
  - y 32, spring(bounce .2) 1.2s, delay 0.2/0.4/0.6
  - y 40, tween 1s, delay 0.2/0.4
  - x 128, spring 1.2s, delay 0.2 (one element)
- Springs are approximated with `cubic-bezier(0.22,1,0.36,1)`; no animation library was added.

## Shader instances

All use `lensRadius .1, lensSpacingX .4, lensSpacingY .01, edgeDisp 5, ephemeralAmp 0, dispersionStrength 0`.

| Where | colors | seed | speed | lensScale | wrapper |
|---|---|---|---|---|---|
| Hero | `#0d0d0f,#21d2ed,#0d0d0f` | 748 | .25 | 10 | mask `radial-gradient(98% 89% at 50% 4.9%, transparent 60.64%, #000)` |
| Features cards (Small 1/2/3) | same | 748 / 483 / 270 | .1 | 4.5 | mask `linear-gradient(0deg, transparent, #000 50%, transparent)` |
| Use-cases large panel (Large 1–3) | same | 748 / 483 / 270 | .1 | 4.5 | see `YhiUOrCGG` bundle |
| Benefits tall card | same | 501 | .25 | 10 | appears with scale 1.1 → 1 |
| CTA | `#111113,#21d2ed,#141416` | 748 | .25 | 3.5 | mask `radial-gradient(65% 138% at -3.7% 50%, transparent 60.64%, #000)` at every width (the component's mobile variant is never used on the homepage) |

## Out of scope

- Framer's "Get Template" / "Made in Framer" badge (platform chrome, not site content).
- Analytics, Framer auth SDK.

Assets: `asset-map.json` maps each source URL to its local path under `public/sites/verity/`.
