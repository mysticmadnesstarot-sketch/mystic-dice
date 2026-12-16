# Current handoff

Status: **Milestone 1 implemented and verified locally** on branch `card-engine`. Live Mystic Dice app, `main`, and `test-preview` remain untouched.

Branch: `card-engine`
Last code commit: `721cdfd06987801255668a135910b55ab7f4ec4e` (`feat(card-engine): implement Milestone 1 tactile 3D tarot deck prototype`)
Prototype page: `public/cards-prototype/index.html`
Unit test page: `public/cards-prototype/tests/test-runner.html`
Dependencies added: **none** (zero external runtime or build dependencies; pure browser ES modules + WebGL 1.0).

## Implemented features (Milestone 1)

- **Deck-agnostic data & state architecture:**
  - `public/cards-prototype/data/deck-tarot-78.js` — full logical 78-card Tarot manifest (22 Major Arcana + 56 Minor Arcana) with stable unique IDs, dimensions (`70 × 120 × 0.36 mm` ratio), and motif metadata; swappable with non-78-card oracle decks.
  - `public/cards-prototype/engine/deck-model.js` — pure JS state machine tracking card zones (`in-deck`, `cut-pile`, `fanned`, `held`, `jumper-air`, `on-table`), unbiased Fisher–Yates shuffle (`crypto.getRandomValues` fallback to injectable RNG), shuffle-lock draw prevention, cut/rejoin order inversion, fan/pick, bounded intensity-gated aggressive jumper generation (non-guaranteed, capped at 1–3 per burst), gather, reset, and strict 78-card conservation `assertInvariants()`.
- **3D physical simulation & rendering:**
  - `public/cards-prototype/engine/physics-sim.js` — continuous 3D spring-damper animation and ballistic flight physics: 78-card stack with organic micro-offsets, multi-phase gentle riffle/cascade shuffle, high-energy agitation shudder, ballistic tumbling jumpers with gravity/bounce/friction and table boundary clamping, curved 3D fan with pointer-ripple lift and neighboring card parting, smooth 3D flip lift arcs, and responsive viewport bounds.
  - `public/cards-prototype/render/webgl-renderer.js` — zero-dependency WebGL 1.0 renderer with 6-face 3D card mesh (front, back, 4 individually shaded gilded parchment cardstock edges), directional + specular lighting, dynamic height-projected drop shadows on the velvet reading surface, lazy front-texture generation, and exact 3D ray-OBB picking.
  - `public/cards-prototype/render/card-artwork.js` — 100% original runtime procedural canvas placeholder artwork (celestial card back, 78 distinct fronts with Major Arcana geometric emblems & Minor Arcana suit pips/crowns, midnight velvet reading cloth).
- **Unified tactile input, phone motion, and accessibility:**
  - `public/cards-prototype/input/gesture-controller.js` — unified Pointer Events (`touch-action: none`) for touch & mouse: drag back-and-forth on deck to shuffle gently or vigorously (locked against accidental draws), swipe sideways to cut and tap/swipe to rejoin, pull down off deck (or double-tap) to draw, two-finger spread/pinch to fan/stack, slide across fan to peek and tap/pull to select, tap table cards to flip, two-finger twist / Shift+drag / scroll wheel to rotate, drag table card back onto deck to return, plus full keyboard shortcuts (`S`, `Shift+S`/`A`, `C`, `F`, `←`/`→`, `D`, `Space`/`Enter`, `Q`/`E`, `G`, `R`, `Esc`).
  - `public/cards-prototype/input/motion-sensor.js` — opt-in `DeviceMotionEvent` shake controller (handles iOS 13+ `requestPermission()` on explicit button tap, high-pass gravity filter, gentle vs aggressive shake thresholds, graceful fallback when unavailable or denied).
  - `public/cards-prototype/index.html`, `styles.css`, `app.js` — full-viewport (`100dvh`, `overflow: hidden`, `overscroll-behavior: none`) UI with top status bar, shuffle intensity gauge, selected-card quick controls (`Flip`, `↺`, `↻`, `Return`), responsive bottom action dock, gesture help popover (`?`), and `prefers-reduced-motion` + manual Reduced Motion toggle.

## Asset provenance & licensing

- **Bundled third-party images:** none.
- **Placeholder artwork (`public/cards-prototype/render/card-artwork.js`):** 100% original procedural artwork generated client-side on HTML5 `<canvas>` for Mystic Madness Tarot Co. No external image files or third-party artwork are used.

## Local test commands & exact results

Serve locally from repository root (no Node.js required):

```bash
python3 -m http.server 8765 --bind 127.0.0.1 --directory public
```

Open:
- Prototype: `http://127.0.0.1:8765/cards-prototype/index.html`
- Unit tests: `http://127.0.0.1:8765/cards-prototype/tests/test-runner.html`

Exact verification results recorded on commit `721cdfd`:
1. **Unit test suite (`/cards-prototype/tests/test-runner.html`):** **8/8 passed (0 failed)**, HTTP 200, zero console/page errors:
   - 78-card placeholder deck uniqueness (22 Major + 56 Minor)
   - Unbiased Fisher–Yates shuffle distribution across 3,000 trials
   - Active shuffle blocks accidental draws
   - Cut & rejoin preserves 78 unique cards and inverts packet order
   - Fan, pick, stack remaining, and combined shuffle preserves table cards
   - Aggressive shuffle jumpers are intensity-gated, bounded (`<= 3`), non-guaranteed, and never duplicate
   - Gather and Reset restore exact 78-card state from mixed zones
   - Deck-agnostic compatibility verified with a custom 12-card oracle manifest
2. **Browser verification across viewports (`/cards-prototype/index.html`, zero console/page errors):**
   - **Desktop (`1280×800`):** Zero overflow (`1280×800`); verified WebGL 3D stack, gentle shuffle (`Shuffle` button + pointer scrub without accidental draw), `Cut` (39/39) + `Rejoin`, `Fan` + fan card pick + `Stack`, table card `Flip` + rotate (`↻`), repeated `Agitate` producing jumper cards (`★` origin badge, landed cleanly with zero duplicates), spacing clearance above selection bar, and `Reset` back to `Deck 78 · Table 0`.
   - **Tablet (`768×1024`):** Zero overflow (`768×1024`); verified `Fan`, `Draw`, `Flip`, and `Reset`.
   - **Narrow phone (`375×812`):** Zero horizontal or vertical overflow (`375×812`); verified `#deck-canvas { touch-action: none; }`, all top-bar and 2-row bottom-dock controls fit inside viewport without clipping; verified `Cut`, `Rejoin`, `Fan`, `Draw`, `Flip`, and `Reset`.

## Known issues & testing caveats

- **Physical phone motion NOT yet tested:** `DeviceMotionEvent` / iOS permission flow and shake thresholds (`motion-sensor.js`) have not been verified on a real smartphone yet (desktop/headless browser emulation cannot verify real accelerometer physics). Test on actual iOS Safari (HTTPS required for `DeviceMotionEvent.requestPermission()`) and Android Chrome in Milestone 2.
- **Real touch feel on hardware:** Multi-touch two-finger spread/pinch (fan/stack) and two-finger twist (rotate) were implemented via Pointer Events and verified in logic, but should be physically playtested on phone/tablet touchscreens for threshold tuning.
- **Desktop vertical gap between full 76+ card stack and center reading card:** After spacing polish, drawn cards sit cleanly above the selection bar with zero overlap, though the bottom 3D edge of a nearly full deck still sits fairly close to the top edge of a card drawn into the center slot on `1280×800`. Fine-tuning camera angle / reading-row placement is a good Milestone 2 tactile polish item.

## Immediate next action (Milestone 2)

1. Have Matt and Jerry playtest `public/cards-prototype/index.html` on desktop and real phones (over HTTPS for iOS motion sensors) and gather feedback on shuffle feel, cut ergonomics, fan curve, jumper frequency/physics, and table spacing.
2. Iterate on Milestone 2 tactile refinements (edge bevels/foil detail, overhand vs riffle timing, optional soft cardstock audio & haptic vibration, real-phone shake tuning, and reversible orientation toggle).
