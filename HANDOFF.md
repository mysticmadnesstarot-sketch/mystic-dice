# Handoff · Antigravity · 2026-12-26

Dev-only on `test-preview` (`main` untouched). Awaiting Matthew's review/phone QA before any live push.

## What changed (latest polish)
- **Drawer slots & updated `orrery-prop.webp`**: moved silhouette recess `::before` rules (`orrery-slot.webp`, `astrolabe-slot.webp`, `volvelle-slot.webp`) from `.cubby-tool` onto `.cubby-well` so empty carved recesses stay visible when `.is-out` hides the tool; re-rendered `public/sky/orrery-prop.webp` (76 KB) straight from `renderOrreryProp()` so the drawer art has the rounded stem collar, ~60% softened satin brass, and smooth shadow; matched `astrolabe-slot.webp` & `volvelle-slot.webp` to the dark-walnut carved recess tone of `orrery-slot.webp`.
- **Rounded Orrery stem collar & softened satin brass (`observatory.js`, `brass.js`)**: stem base now closes in an elliptical arc matching the pedestal slant with a subtle dark collar line; brushed grain & wear overlays softened by ~60% across Orrery, Volvelle, and Astrolabe.
- **Grounded brass shadows (`observatory.js`, `volvelle.js`, `astrolabe.js`)**: replaced stepped/flat circles with smooth radial directional cast shadow + tight contact ambient occlusion ring matching `candle-prop.js`. Orrery pedestal base also gets a darkened lower skirt, bottom contact rim stroke, outer edge vignette, and stem occlusion on both tiers.
- **Mat-relative placement & direct cosmos open**: tapping the Orrery, Lunar Volvelle, or Brass Astrolabe from the drawer opens straight into the cosmos/instrument close-up (`place({ openNow: true })`); backing out leaves it resting in its mat-flanking spot (Orrery upper-left at `{-3.55, 2.35}` beside the diamond mat, Volvelle lower-left, Astrolabe lower-right; dragging from the drawer still drops at release spot without opening).
- **Live sky callout (`public/sky/sky-callout.js`)**: compact midnight-velvet & fine-brass banner at the top of the Astrology drawer shelf with live Moon phase canvas, pulsing gold dot, timely event priority (eclipse ≤72h → New/Full Moon ≤48h → station ≤3d → tight aspect ≤1.5° → Moon phase/sign), retrograde count, and optional local birth-chart hook. Tapping the Moon badge opens Lunar Volvelle; tapping the banner opens The Orrery straight into cosmos view.

## Earlier in this session
- Shared `ephemeris.js` (10 planets + Nodes, stations, lunar age/ingress/eclipses, `\uFE0E` engraved zodiac glyphs), `brass.js`, `sky-date.js` moment bus; `volvelle.js`, `astrolabe.js` bi-wheel, upgraded `observatory.js` (`2.2` radius, outer planets toggle, Retrogrades tab, rim scrub, Astrolabe handoff); cross-listed `Celestial tools` shelf; `candle.js` autonomous match shake-out/char/smoke/fade.

## Tests & QA
- Added `tools/tests/sky-callout.test.mjs`; all **23** Node test suites in `tools/tests/` pass via `/Applications/ChatGPT.app/Contents/Resources/node`.
- Browser QA on `localhost:8765` (desktop `1280×800` & mobile `390×844`): zero JS console errors; verified live callout (`SKY ASPECT | Mercury square Neptune · exact today`), direct cosmos open on tap, grounded Orrery base vs. Clarity Candle base side-by-side, and engraved monochrome zodiac glyphs on Volvelle & Astrolabe.

## Open / Next
- Phone QA on `test-preview` for touch spin-to-scrub feel, live sky callout spacing, and candle smoke timing.
- Note: when multiple instruments are placed in one session, `make-room` may slide the Orrery from upper-left to upper-right to keep clear of the deck; fine as-is unless Matthew wants Orrery pinned left.
- Still open: remove `public/deck-fetch*.html` before any `main` push.
