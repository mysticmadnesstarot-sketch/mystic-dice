# Current handoff

Status: **Milestone 1 + Tactile In-Hand/Bridge/Depth-Cut upgrade + Image Deck Manifest Loader & 1909 Traditional Tarot (Roses & Lilies) deck implemented and verified locally** on branch `card-engine`. Live Mystic Dice app, `main`, and `test-preview` remain untouched.

Branch: `card-engine`
Last code commit: `b10a496` (`fix(card-engine): flip held card around true tilted spine axis with smooth slerp blend (zero snap)`)
Prototype page: `public/cards-prototype/index.html`
Unit test page: `public/cards-prototype/tests/test-runner.html`
Dependencies added: **none** (zero external runtime or build dependencies; pure browser ES modules + WebGL 1.0).

## Implemented features (Milestone 1 + tactile ritual upgrade)

- **Deck-agnostic data, image manifest loader & state architecture:**
  - `public/cards-prototype/data/deck-registry.js` — loads manifest-backed image decks (`decks/<deck-id>/manifest.json`) or procedural placeholder decks and resolves card front/back URLs & cardstock edge colors.
  - `public/cards-prototype/decks/rws-1909/` — verified historical 1909 *Roses & Lilies* 78-card deck (`manifest.json`, `back.webp`, `cards/*.webp`, **4.15 MB total** WebP at 400px width) loaded by default with top-bar deck switcher (`1909 Tarot` ↔ `Placeholder`).
  - `public/cards-prototype/data/deck-tarot-78.js` — procedural 78-card placeholder Tarot manifest (22 Major + 56 Minor Arcana) with stable unique IDs, dimensions (`70 × 120 × 0.36 mm` ratio), and motif metadata; swappable with any Mystic Madness or non-78-card oracle deck.
  - `public/cards-prototype/engine/deck-model.js` — pure JS state machine tracking card zones (`in-deck`, `cut-pile`, `fanned`, `held`, `jumper-air`, `on-table`), unbiased Fisher–Yates shuffle (`crypto.getRandomValues` fallback to injectable RNG), shuffle-lock draw prevention, exact-index `cutDeckAtIndex()` & `cutDeck()` with order inversion on rejoin, `throwTopCard()` from hand to table, fan/pick, bounded intensity-gated aggressive jumper generation (non-guaranteed, capped at 1–3 per burst), gather, reset, and strict 78-card conservation `assertInvariants()`.
- **3D physical simulation & rendering:**
  - `public/cards-prototype/engine/physics-sim.js` — continuous 3D spring-damper animation and ballistic flight physics:
    - **In-Hand ↔ Table View (`viewMode`):** lifts the full 78-card deck (or a tapped single card) physically up along the camera sightline into hero foreground framing while keeping the camera grounded (~6% subtle breathing nudge) so the background reading table stays calm and un-zoomed. When holding the deck In-Hand, it sits slightly rotated (~27°) and tilted in a 3/4 view (stacking strictly along exact local basis `(uX, uY, uZ)` with zero card clipping) so the full 78-card edge stack thickness is richly visible — and smoothly squares up level during a Bridge shuffle. Pinch-zooming a held card pulls *only the card itself* closer to your eyes.
    - **4-phase concentric-parabola Short-Edge Riffle + Bridge Waterfall:** splits & quarter-turns halves `90°` → bottom-to-top short-edge zipper riffle (40% overlap) → exact concentric-parabola curved `/‾‾‾\` 3D bridge arch (`Z(X) = Z₀ + i·t − A·X²` via `uBend` parabolic vertex shader + curved normals so no lower card can ever cross over the top card) → bottom-up waterfall cascade peeling cards one-by-one down onto the growing flat stack before quarter-turning upright.
    - **Live-Depth Cut Seam (`cutPreview`):** opens a visible glowing 3D split gap inside the 78-card stack that moves shallower/deeper in real time and pulls sideways before committing the cut.
    - **Continuous-speed shuffling & ballistic throw/jumpers:** slow one-/two-handed vertical swiping stays calm and gentle; moderate-to-fast speed scales jumper launch pace continuously, launching tumbling jumpers (or flicked/double-tapped thrown cards) down from the held deck onto the velvet cloth below with realistic gravity, bounce, and friction.
    - **Overhand chunk-peeling & subtle cardstock flex (`uBend`):** normal directional shuffles (both timed bursts and live continuous scrubbing) break the deck into irregular 5–12 card mini-packets that peel & cascade sequentially along your swipe direction instead of moving as two uniform halves. Subtle cardstock flex (`uBend`) also bends cards naturally on flips, airborne flicks/jumpers, brisk table drags, and hovered fan peeks.
    - **Physical card-on-card stacking & cast shadows:** table cards sort by `tableOrder` and physically rest atop overlapped lower cards (`supportZ = lowerTopZ + CARD_T * 0.65`) with a crisp soft contact shadow projected directly onto the lower card surface (ideal for Celtic Cross crossings and clarifier piles).
    - **Curved 3D fan** with pointer-ripple hover lift, neighboring card parting, subtle hover flex, and smooth 3D flip lift arcs.
  - `public/cards-prototype/render/webgl-renderer.js` — zero-dependency WebGL 1.0 renderer with 20-strip flexible **3D rounded-corner card prism mesh** (`uBend` parabolic vertex shader + curved normals + smooth cardstock edge skirt), directional + specular lighting, rounded height-projected drop shadows (both onto the velvet cloth and onto overlapped lower cards), lazy async WebP/procedural front-texture loading, exact 3D ray-OBB picking, smooth Table View **zoom/pan camera** (`0.42×..2.5×`), and In-Hand / Close-Up Card Inspect framing.
  - `public/cards-prototype/render/card-artwork.js` — 100% original runtime procedural canvas placeholder artwork (celestial card back, 78 distinct fronts with Major Arcana geometric emblems & Minor Arcana suit pips/crowns, midnight velvet reading cloth).
- **Unified tactile input, phone motion, and accessibility:**
  - `public/cards-prototype/input/gesture-controller.js` — unified Pointer Events (`touch-action: none`):
    - **Table View:** single-finger drag on empty velvet cloth (or two-finger drag) pans smoothly across the unlocked expanded tabletop (`±13.5 × [-10.5, +8.5]`); **double-tap empty cloth** toggles between two primary zoom points (**Wide Spread `0.58×`** ↔ **Close Reading `1.20×`**); two-finger **pinch-to-zoom** (`0.42×..2.5×`, desktop: scroll wheel / `+`/`-`/`0`) zooms freely anywhere. Single tap deck to **Pick Up** into In-Hand view; double-tap deck to quick-draw; **horizontal sweep across resting deck** spreads the 3D ribbon fan directly; **fast wide horizontal scoop across an open fan** scoops it back into a squared stack; press & hold resting deck (~220ms) + slide up/down for **live 3D depth-cut** + pull sideways to split; pull downward off top to draw/place. On **table cards**: **tap** to **Hold & Inspect in 3D** (full-screen focus with minimal `Put Down` pill: hold & drag uses a screen-space quaternion trackball to spin & tilt freely in 3D regardless of upright/reversed/face state; quick **sideways flick** snaps a clean 180° **Flip**; quick **up/down flick** snaps a clean 180° **Rotate**; **double-tap** smoothly squares the card back flat to whichever face & orientation is closest and resets zoom to `1×`; independent two-finger pinch-to-zoom / wheel pulls the card itself closer `0.72×..2.55×` without zooming the background table; tap outside or click `Put Down` to lay it back down); on the table itself, quick **sideways flick** flips in place, quick **up/down flick** rotates 180° in place, **90°** button (or `X` key) crosses a card 90° and lifts it to top `tableOrder`, and press & drag moves freely across the unlocked zoomed-out reading space (or onto another card to stack with shadows, or back onto the deck to return).
    - **In-Hand View (full-screen handheld mode):** immersive hero framing centered directly on the lifted 3D stack (zero top/bottom cropping across `1280×720` desktop and `375×667` short iPhone Safari) with edge vignette and minimal 4-pill floating bar (`Set Down · Bridge · Fan · Throw`). Swiping back & forth **anywhere on screen in any direction** (up/down, sideways, or diagonal; one thumb or two hands) dynamically orients the packet split & cascade along the exact swipe direction and uses a spike-free 350ms rolling-window speed + reversal-rate tracker: slow (`< ~1120 px/s` or `< 2` reversals) stays calm with 0% jumpers; moderate-to-fast enters an organic memoryless (Poisson) slip model (~1 jumper every ~6s at moderate pace, ramping responsively up to ~1.5s at peak agitation, with occasional clinging pairs of 2, subtle near-slip card peeks, and a randomized speed-scaled breather after any jump). A single crisp flick in **any direction** (`< 235ms`, `0` reversals, `> 650 px/s`), double-tap on the deck, or **Throw** tosses the top card down onto the table (while slow drags and back-and-forth swipes stay in shuffle mode). Stationary tap outside the deck (or **Set Down** / `Esc`) sets the deck down.
    - **Bridge Shuffle:** two-finger double-tap anywhere (or **Bridge** / `B`).
    - Full keyboard shortcuts (`H`/`P`, `B`, `S`, `Shift+S`/`A`, `T`, `C`, `F`, `←`/`→`, `D`, `Space`/`Enter`, `X`, `Q`/`E`, `+`/`-`/`0`, `G`, `R`, `Esc`).
  - `public/cards-prototype/audio/card-audio.js` — zero-dependency procedural Web Audio API cardstock & velvet foley engine (shuffle whispers, flicks, flips, muffled felt landing thuds, fan sweeps, and timed zipper-riffle + waterfall bridge foley), with a top-bar `♪` mute toggle and automatic iOS Safari touch unlock.
  - `public/cards-prototype/input/motion-sensor.js` — opt-in `DeviceMotionEvent` shake controller (handles iOS 13+ `requestPermission()` on explicit button tap, high-pass gravity filter, gentle vs aggressive shake thresholds, graceful fallback when unavailable or denied).
  - `public/cards-prototype/index.html`, `styles.css`, `app.js` — full-viewport (`100dvh`, `overflow: hidden`, `overscroll-behavior: none`) **achromatic liquid-glass** reading table (zero colored tints or strokes; directional specular glass rims + pure white light glows for hover/active/open states so the tarot cards are the sole color on screen):
    - **Ultra-clean top bar:** zero left-side clutter (no card counter and no Recenter pill) — only a single circular **Settings (`⚙`)** glass button in the upper-right, while double-tapping empty velvet both toggles Wide Spread / Close Reading zoom *and* smoothly recenters the reading table. Settings houses **Tarot Deck** switcher, **Card Sounds**, **Phone Shake**, **Motion**, **Guided First Pull** replay/toggle, and **Gestures & Shortcuts** guide.
    - **Thumb-ergonomic bottom buttons:** slightly larger centered **Draw / Throw** hero glass button, **Shuffle** glass button just to its right (**single tap shuffles directly**; **press-and-hold** or glide upward unfolds *Pick Up, Bridge, Agitate, Cut, Fan* above it), and **Gather** in the bottom-right corner (press-and-hold unfolds *Reset*; switches to *Set Down* while In-Hand).
    - **Adaptive 2-beat Guided First Pull onboarding (zero external assets):** walks first-time users through an actual initial reading across 7 adaptive milestones (`pickUp`, `shuffle`, `throwCard`, `flipCard`, `inspectCard`, `fanPick`, `gather`), branching cleanly from whichever path they take and inviting unexplored paths until they've tried every core move. Uses 10 bespoke inline SVG hand + motion-arrow scenes (`tap-deck`, `sweep-fan`, `inhand-shuffle`, `inhand-bridge`, `inhand-flick`, `set-down`, `fan-pick`, `card-flip`, `card-tap-hold`, `card-orbit`) plus a luminous halo on **Gather** at the end, repeating each suggested gesture cleanly **twice** before smoothly rotating to the next option. Persists completion in `localStorage` (`mm_tarot_first_pull_v1`), can be skipped (`×`) or replayed anytime from **Settings → Guided First Pull**, and respects `prefers-reduced-motion`.
    - **Pure gesture table:** no popup card selection bar on Table View; tapping a card to hold in 3D displays only a minimal glass bottom pill (`Card Name · 90° · Put Down`). Includes a pure white luminous top shuffle-intensity beam and `prefers-reduced-motion` support.

## Asset provenance & licensing

- **1909 Traditional Tarot (`public/cards-prototype/decks/rws-1909/`):** 78 fronts + 1 *Roses & Lilies* back (79 WebP files, 4.15 MB total). Sourced from Wikimedia Commons `Category:Rider-Waite tarot deck (Roses & Lilies)` (Pamela Colman Smith & Arthur Edward Waite, William Rider & Son, London, 1909 first-edition scans; **not** modern recolorings or restorations). Every individual file was verified via Wikimedia Commons API `extmetadata` as **`Public domain`** (`0` non-PD files). Exact per-card Wikimedia Commons source URL and license are recorded in `public/cards-prototype/decks/rws-1909/manifest.json`.
- **Placeholder artwork (`public/cards-prototype/render/card-artwork.js`):** 100% original procedural artwork generated client-side on HTML5 `<canvas>` for Mystic Madness Tarot Co.

## Local test commands & exact results

Serve locally from repository root (no Node.js required):

```bash
python3 -m http.server 8765 --bind 127.0.0.1 --directory public
```

Open:
- Prototype: `http://127.0.0.1:8765/cards-prototype/index.html`
- Unit tests: `http://127.0.0.1:8765/cards-prototype/tests/test-runner.html`

Exact verification results recorded on commit `1f61dc6` (with 9/9 unit tests on `2ae60a1`):
1. **Unit test suite (`/cards-prototype/tests/test-runner.html`):** **9/9 passed (0 failed)**, HTTP 200, zero console/page errors:
   - 78-card placeholder deck uniqueness (22 Major + 56 Minor)
   - Unbiased Fisher–Yates shuffle distribution across 3,000 trials
   - Active shuffle blocks accidental draws
   - Cut & rejoin preserves 78 unique cards and inverts packet order
   - Fan, pick, stack remaining, and combined shuffle preserves table cards
   - Aggressive shuffle jumpers are intensity-gated, bounded (`<= 3`), non-guaranteed, and never duplicate
   - Gather and Reset restore exact 78-card state from mixed zones
   - Exact custom grab-depth `cutDeckAtIndex()` and In-Hand `throwTopCard()` transitions
   - Deck-agnostic compatibility verified with a custom 12-card oracle manifest
2. **Browser verification across viewports (`/cards-prototype/index.html`, zero console/page errors):**
   - **Mobile Phone (`375×667`):** Zero horizontal or vertical overflow (`375×667`); verified counter-free top bar (only `36×36` circular `#btn-settings`), 2-beat automatic rotation from `tap-deck` (`1/7`) → `sweep-fan` (`1/7`) after ~3.6s, Shuffle quick-tap shuffling directly without opening `#tray-actions` while press-and-hold (`~300ms`) unfolds `#tray-actions`, smart-branching In-Hand `inhand-flick` (`3/7`) over the centered 3/4 tilted 78-card stack with full margins on all four sides, and Table Card `card-flip` (`4/7`).
   - **Desktop (`1280×800`):** Zero overflow (`1280×800`); verified counter-free top bar (`38×38` `#btn-settings`), frosted achromatic `#settings-popover` with `Guided First Pull`, and prior Bridge shuffle leveling from 3/4 In-Hand tilt.
   - **Tablet (`768×1024`, prior pass):** Zero overflow (`768×1024`); verified `Fan`, `Draw`, `Flip`, and `Reset`.

## Known issues & testing caveats

- **Physical phone motion NOT yet tested:** `DeviceMotionEvent` / iOS permission flow and shake thresholds (`motion-sensor.js`) have not been verified on a real smartphone yet (desktop/headless browser emulation cannot verify real accelerometer physics). Test on actual iOS Safari (HTTPS required for `DeviceMotionEvent.requestPermission()`) and Android Chrome in Milestone 2.
- **Real touch feel on hardware:** Multi-touch two-finger spread/pinch (fan/stack) and two-finger twist (rotate) were implemented via Pointer Events and verified in logic, but should be physically playtested on phone/tablet touchscreens for threshold tuning.
- **Desktop vertical gap between full 76+ card stack and center reading card:** After spacing polish, drawn cards sit cleanly above the selection bar with zero overlap, though the bottom 3D edge of a nearly full deck still sits fairly close to the top edge of a card drawn into the center slot on `1280×800`. Fine-tuning camera angle / reading-row placement is a good Milestone 2 tactile polish item.

## Immediate next action (Milestone 2)

1. Have Matt and Jerry playtest `public/cards-prototype/index.html` on desktop and real phones (over HTTPS for iOS motion sensors) and gather feedback on shuffle feel, cut ergonomics, fan curve, jumper frequency/physics, and table spacing.
2. Iterate on Milestone 2 tactile refinements (edge bevels/foil detail, overhand vs riffle timing, optional soft cardstock audio & haptic vibration, real-phone shake tuning, and reversible orientation toggle).
