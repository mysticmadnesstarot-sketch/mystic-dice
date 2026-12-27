# Handoff · Antigravity · 2026-12-26

Dev-only on `test-preview` (`main` untouched). Awaiting Matthew's review/phone QA before any live push.

## What changed (latest — cinematic sky & Local Horizon)
- **Shared time-flight helper (`public/sky/sky-cinema.js`)**: adds `obliquityRad`, `siderealDeg`, `ascendantLon`, `midheavenLon`, `eclipticToHorizontal`, `equatorialToHorizontal`, device-only observer storage (`mmtc-sky-place-v1`) + `placeForm()`, and `buildTimeFlight()` (exact ephemeris ≤75 days, compressed capped revolutions >75 days, instant landing for reduced motion).
- **The Orrery (`public/sky/observatory.js`, `observatory.css`)**:
  - Smooth planetary & sky spin flights on date jumps, with `.sky-cinema-hud` date readout + `Skip` button (`Escape` also skips).
  - Optional **Set location** unlocks **Local Horizon** view (`Horizon: on/off`): twilight sky, stars wheeled by LST/lat, tilted ecliptic, constellations, compass bearings, `ASC · <Sign> <deg>°` Rising marker, `MC` marker, `−2h / clock / +2h` bar, and horizon-band hour scrubbing.
  - **3-act birth sequence** (auto-plays on birth save unless reduced motion; also **`Replay birth sky`**): Act I rewind to birth → Act II East horizon rotation as Rising Sign crests & golden birth rings bloom (`natalAlpha`) → Act III etched golden birth rings stay put while solid planets travel forward to Today.
- **Lunar Volvelle & Brass Astrolabe (`volvelle.js`, `astrolabe.js`)**: wired `buildTimeFlight()` for smooth dial/ring/chord transitions on non-scrub date jumps (`Next New`/`Next Full`/`Next Eclipse`, date bar, post-birth-save wind forward).
- **Cache-busting (`public/index.html`)**: bumped `observatory.js?v=cinema2`, `observatory.css?v=12`, `volvelle.js?v=cinema1`, `astrolabe.js?v=cinema1`.

## Earlier in this session
- Drawer silhouette recesses moved to `.cubby-well`, rebuilt `orrery-prop.webp` with rounded stem collar & ~60% softened satin brass, darkened `astrolabe-slot.webp` / `volvelle-slot.webp`.
- Grounded directional shadows + contact AO across Orrery/Volvelle/Astrolabe, mat-relative default spots, direct cosmos open from drawer, live `sky-callout.js` banner, shared `ephemeris.js` (`\uFE0E` monochrome engraved glyphs), `brass.js`, `sky-date.js`, cross-listed `Celestial tools`, candle match shake-out/smoke/fade.

## Tests & QA
- Added `tools/tests/sky-cinema.test.mjs`; all **24** Node test suites in `tools/tests/` pass via `/Applications/ChatGPT.app/Contents/Resources/node`.
- Browser QA on `localhost:8765` (`1280×800`, zero JS console errors): verified date flight (`2026-12-26 → 2024-04-08 → Today`), Local Horizon (`London`, `−2h/+2h`), 3-act birth sequence + `Skip`, and Volvelle `Next Full` alignment.

## Open / Next
- Minor visual note: on `1280×800` with `Horizon: on`, the Orrery's two tall upper brass meridian arches can partially overlap the `ASC` text label (and clip `SE` slightly at the right edge). Easy follow-up to fade/lower arches in Local Horizon if Matthew wants.
- Minor pre-existing note: Volvelle entrance transition briefly flashes the table header over the top date pill before the dark backdrop settles.
- Phone QA on `test-preview` for touch spin-to-scrub, Local Horizon hour drag, birth sequence pacing, live sky callout, and candle smoke timing.
- Still open: remove `public/deck-fetch*.html` before any `main` push.
