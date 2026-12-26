# Handoff · Antigravity · 2026-12-26

Dev-only on `test-preview` (`main` untouched). Awaiting Matthew's review/phone QA before any live push.

## What changed
- **Shared sky foundation**: `public/sky/ephemeris.js` (10 planets + Mean North/South Lunar Nodes, retrograde/exact station dates, lunar age/ingress/eclipses, aspect finder; `\uFE0E` text selector on zodiac glyphs so they render monochrome/engraved instead of purple emoji), `public/sky/brass.js` (shared patina/grain/wear, rivets, ticks, cratered Moon globe cache, quiet detent tick), and `public/sky/sky-date.js` (shared session moment bus across all three instruments).
- **Lunar Volvelle (`public/sky/volvelle.js`)**: compact flat brass Moon dial (`120×120 mm` drawer, `0.95` radius on cloth) with zodiac bezel, Sun-locked 29.53-day lunar age ring, live cratered Moon aperture, Dragon Hand (Nodes + ±17° eclipse arcs), circular spin-to-scrub, Next New / Full / Eclipse jumps, and pull-up sheet (incl. natal Moon house if saved).
- **Brass Astrolabe (`public/sky/astrolabe.js`)**: medium flat Persian-inspired dial (`165×165 mm` drawer, `1.30` radius on cloth) with `The sky` (10 planets + Nodes + rotatable alidade), `Your chart` (Whole Sign natal plate + descending outer transit ring, spin-to-scrub), and `Connection` (synastry bi-wheel on the exact same tropical zodiac; device-only privacy preserved).
- **Orrery upgrades (`public/sky/observatory.js`)**: enlarged tabletop centerpiece (`1.6 → 2.2` world radius, initial placement lowered to `innerHeight * 0.78` to clear header), opt-in `Outer: on/off` (`Uranus`, `Neptune`, `Pluto`), `Retrogrades` tab with exact station dates, outer-rim spin-to-scrub, shared date sync, and `Open flat Astrolabe` handoff.
- **Astrology drawer shelf & props**: `tools/sky/make_props.py` generated `volvelle-prop/slot.webp` and `astrolabe-prop/slot.webp`. `tools.js`, `drawer.js`, `table.css`, `cards/app.js`, and `index.html` wire the 3 instruments (Orrery tallest centerpiece) + cross-listed `Celestial tools` section underneath (`zodiac`, `celestial-tiles`, `urania-mirror`, `hevelius-sky`, `cellarius-harmonia`, `leiden-aratea`, `yoshitoshi-moon`).
- **Intention candle (`public/ritual/candle.js`, `candle.css`)**: after lighting the candle, the match automatically detaches from pointer control, pulls slightly away, shakes itself out, chars with a cooling ember, emits 5 curling smoke wisps + quiet puff audio, and fades away cleanly.
- **Merged from `origin/test-preview`**: Divinary app icon (`icon-180/192/512.png`), branding (`logo.svg`, `logo-mark.svg`, `og.png`), and updated Praying Hands mat (`palm`).

## Tests & QA
- Added `tools/tests/ephemeris.test.mjs`; all **22** Node test suites in `tools/tests/` pass via `/Applications/ChatGPT.app/Contents/Resources/node`.
- Browser QA on `localhost:8765` (desktop `1280×800` & mobile `390×844`): zero JS console errors; verified drawer layout & recesses, tabletop proportions, Volvelle Next Full & sheet, Astrolabe Sky + Elizabeth/Philip bi-wheels, Orrery outer planets & Retrogrades, and candle match autonomous shake-out/smoke/removal.

## Open / Next
- Phone QA on `test-preview` for touch spin-to-scrub feel, engraved zodiac glyphs, and candle smoke timing.
- Still open from earlier handoff: remove `public/deck-fetch*.html` before any `main` push.
