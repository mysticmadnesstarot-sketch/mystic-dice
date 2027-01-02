# Handoff · Claude · 2026-12-31 late (everything pushed to live)

**2027-01-01 12:20 PT (Claude):** Matthew said push. Live has the forecast dates/degrees/signs, the bird's book (angles, retrograde with year-long Mercury loop), the longer crow tail and the new Sola Busca back. His new standing ask: discuss an app change and get his yes before building it. Crow tail and book not yet checked on a real phone.
- Matthew said "Push all" (23:44 PT). Live (main) is 65421fef, level with test-preview: the "dev only" and "test-preview only" notes below up to this date are now live.
- Not yet checked: a real AI reply for The bird's telling; censer and smoke on a real iPhone; a real purchase.

# Handoff · Claude · 2026-12-31 (payments are ON, live)

## Event intros (dev only, 2026-12-31)
Template for seasonal rituals: a story object (`id, season, title, when, object, sections, begin, resume`; see `twelveStory` in public/table/twelve.js) shown by public/table/event-intro.js as a bottom drawer. Begin = joined: the event's object lies on the table for the season (tap to reread) and the table candle is put by until it ends. Not joined: it waits in the drawer under Ritual. Twelve Nights object is a 3D brass censer with animated smoke, an original MMTC model (public/cards/render/censer-prop.js; drawer picture rendered by tools/table/make_smoke_bowl.py). Only Twelve Nights exists; drawer entry and table object are still wired to it by id, so generalise both when the next event is built.

## Dev only, waiting on Matthew's "push" (sky and journal)

- Twelve Nights (Matthew 2026-12-31): the mat holds the nights. Decks that are away show as pictures on their months (tap to keep or remove); decks out lay real cards. Nothing fetches a deck for you. A card sent back to its deck, or a new one on the month, replaces the night, as with the card of the day. No put-away warning anywhere (Matthew 2027-01-01: it breaks the flow).

- Journal order is chart, day check-in, Keep/Toss, Coming up, card of the day, Twelve Nights, entries. Chart starts at the top, lies flat (tilt 0.45), nearly edge to edge, no symbol tags. Card of the day is centered until drawn, then sits left with its words on the right. The state before the reorder is on branch save/journal-before-reorder.

- Journal chart tile and orrery are one motion: rings and planets travel between them both ways (`ferry()` in public/sky/observatory.js).
- The birth chart now lives in the orrery (chart, you today, two charts, edit). The astrolabe tool is still on the table with its own chart screen; whether to retire it is Matthew's call.

- Matthew set `STRIPE_LIVE_OK="yes"` in Cloudflare Production and redeployed `main` (1bf77279). Locks and account limits now apply on the live site. No code was pushed to `main`.
- Checked from his screenshots: live webhook active (6 events), Managed Payments ready, customer portal cancels at period end with pause off, live Checkout opens showing $4.99 a month plus sales tax.
- NOT yet checked: a real purchase (unlock on return, cancel, refund). Watch the first member.
- Open: `hilma-af-klint` is now sold as part of membership although docs/DECK-STATUS.md says to confirm rights before any sale. Recommended holding it back; Matthew has not decided.
- A local-only branch that hid paid decks from live was not pushed and is no longer needed.

# Handoff · Claude · 2026-12-30 evening

- Live (main): 1bf77279 (opening line, bird stays open while a card moves, two-finger twist, Begin step before a reading).
- test-preview only: one reading path where the bird talks (no one-or-three question); picking a mat peeks at the table; read-aloud (public/table/reader.js) on the bird and card meanings; hold-and-flick mentioned in walkthrough and help.
- test-preview only: today's weather in the journal (public/sky/weather.js: a line pair for every two planets), full forecast on the astrolabe.
- Open, from Matthew: Lilac Fairy deck needs the story behind each card; rune walkthrough (Jerry found runes clumsy); read-aloud elsewhere (journal, runes, dice).

# Handoff · Claude · 2026-12-30 (walkthrough plays itself; test-preview only)
- Matthew's call: the walkthrough now SHOWS each move (public/cards/demo.js), looping until Next; Skip always there; last card says replay is in Settings. Starts on first visit and from Settings. Not pushed to main; he wants someone to try it first.
- Matthew's phone notes applied: Back where Skip was, Skip top right; three-card spread arranging; deck-name tap for the drawer; candle steps aside whenever a deck is fanned (webgl-renderer.js, applies outside the demo too).
- The old step-by-step walkthrough code in app.js (arrange-deck … gather, guideWords, guideWatch) is now unreachable. Remove it once he approves the new one.
- Checked in headless Chromium at 414x800 and 1440x800; not on a real phone.

# Handoff · Claude · 2026-12-30 16:10 (live = ed445bd4)

`main` = `ed445bd4`, on Matthew's "yes": everything in the 14:25 entry below, plus the journal (opens in one piece with a fade, kept readings last, Write button floats then settles above them), the reading corner by the lantern (`render/books-prop.js`; the bird reads about 25s before dozing), smaller seeds, the bird no longer offering the drawer or walkthrough once done, and Settings → Help → Replay the walkthrough. Checked in headless Chromium, not on a real phone by Claude. Next: payments on live (waits on Stripe account verification).

# Handoff · Claude · 2026-12-30 (Twelve Nights live; payments next)

`main` = `54053bd0`, on Matthew's "push to prod": Twelve Nights, card of the day under "You", wax, the bird.
- Dev only: snug featured-deck panel with "Unlimited draws today", and "Give him a treat".
- Next: Matthew wants payments turned on live. The code is already on live; it opens with Cloudflare Production settings (see the payments entry below). Walk him through one step at a time. Turning it on also turns on account limits.

# Handoff · Claude · 2026-12-30 (dev pushed to live)

`main` = `d626427b` (rune pouch work included), on Matthew's "push to prod".
- Journal: card of the day leads under the date and asks what they saw; it opens over the journal (which tucks away); aspect marks and advice lines (`public/sky/advice.js`); area tabs; moon in the day bar; list button in the title row. The drawer's daily pull is gone.
- A first visitor who pulls before the walkthrough starts skips it for that visit.
- The crow reading stays dev only (`canTalk` = `window.mmDev`); live keeps the old reading panel. Turning it on for live needs Matthew's go-ahead.

# Handoff · Claude · 2026-12-29 (payments switch)

On `test-preview` only. Payments are now ONE server switch, no host gate in the client:
- Live (divinary.app, cast, mystic-dice.pages.dev) shows no locks and keeps the old reading allowance until Cloudflare Production has `STRIPE_SECRET_KEY` AND `STRIPE_LIVE_OK="yes"`. A test key never opens live.
- When open: membership row and deck limits show, signed out gets 1 reading, free account 3 a day, member 10.
- New visitors start on the 1909 deck everywhere (a push to live changes this).
- Still needed before charging: Stripe account verification, live webhook to https://divinary.app/api/account/pay, `JOURNAL_KEY`, deck art terms check.

# Handoff · Antigravity · 2026-12-29

Dev-only on `test-preview` (`main` untouched). Phases 1 & 2 applied cleanly on top of `58070aac`.

## Handoff · Claude · 2026-12-30 14:25 (live = f53bb48e · dev = e3e417a8)

On dev, waiting for Matthew's "push": featured deck star and label; seeds sized to the table; Twelve Nights intro stays up and any deck can give a night; bird asks about reversals; bird panel and options to the right; bell swing and ding; wide Aldrovandi cards turn upright (six prints rotated to `-r.webp`); Bloch history rewritten. Checked in headless Chromium at phone size, not on a real phone. Payments on live still wait on Stripe account verification.

## Handoff · Claude · 2026-12-30 13:20 (live = 5b52c98a)

Live now: the featured deck panel, "Draw" wording (docs/VOICE.md), the new opening line, and the bird's treat (seeds drawn by public/cards/render/crow-seeds.js). User-facing text calls it "the bird", never "him". Next: payments on live, one step at a time with Matthew (Stripe account verification first). Not approved: a button on the opening screen.

## Handoff · Claude · 2026-12-30 (Twelve Nights on dev)
- Twelve Nights spread (25 Dec to 5 Jan): public/table/twelve.js, a month a night, kept on the device and in the journal. Crow nudges once a day.
- Candle has wax runs. Passcode secret is trimmed server-side.
- ACCOUNT_LIMITS="yes" in Cloudflare turns on account limits without Stripe. Off until Matthew sets it; check sign-in works on live first.
- Not on main. Wax divination is a later idea.

## Claude · 2026-12-30 (runes cast from a bag) — dev only
Elder Futhark no longer behaves like a deck. `public/table/runes.js` puts a bag on the table: hold to gather (up to 9), flick to cast, stones land face up or down on a white cloth (`cards/render/rune-cloth.js`); Gather or drag a stone back to the bag. Draw, fan and shake jumpers are off for runes. Physics: `castStone`. Celestial tiles and animal arcana are unchanged.
Next (agreed with Matthew, not built): read the field (face-up stones speak; middle = heart, edges = surroundings), crow suggests handful size and where to start; ways: One rune, Three Norns, the old cast. Sandbox stays silent. Runes stay red (Hávamál).

## Antigravity · 2026-12-30 (true 3D WebGL rune pouch prop) — dev only (`ag/rune-bag-3d-webgl`)
- **Replaced 2D DOM pouch sprite with real 3D WebGL geometry (`public/cards/render/rune-bag-prop.js?v=3`):** Sculpted pleated leather pouch (`RUNE_BAG = { r: 0.90, h: 1.56 }`, `SEG = 72`) with finite-difference normals, pleat/waist/base/interior AO, wrapped braided hemp collar + front knot, live swinging 3D cords/walnut beads/tufts framing a debossed Othala (`ᛟ`) rune, integrated into `WebGLDeckRenderer` (`webgl-renderer.js?v=201`) and `runes.js?v=16` (`getMouthWorld()`, world-space shake drags, projected hit target).
- **Cinched rosette mouth fix (`rune-bag-prop.js?v=3`):** Tightened waist (`r = 0.345`) and reshaped the top from a deep black pipe into a sloped gathered suede rosette pinching closed at `z = 1.16` with warm velvety inner suede gradient (`#28140a` → `#98623a`), textured grain, and pleat AO (`0.28..0.96`).
- **Dead-solid set-down physics (`runes.js?v=17`):** Replaced underdamped jello springs (`ζ ≈ 0.17`) with critically damped vertical lift (`k=256, z=32`, floor clamp at `0`), near-critically damped squash (`k=324, z=34`, `±0.028`), heavily damped belly/twist (`ζ ≈ 0.67`), and lighter set-down kicks (`vsq=0.14`, no negative `vlift` bounce) while keeping crisp tassel follow-through (`zeta=4.2`).
- **Card-onboarding gesture parity (`runes.js?v=18`):** Aligned the rune sack directly to the card deck's gesture grammar: hold still (`380ms`, cancelled once dragging >`12px`/`16px`) picks up to move (including parked sacks); slide/rub back & forth immediately shakes/gathers (`1..9`, release to spill); straight drag up puts away; straight pull down off the projected sack rect spills 1 stone. Updated hints (`Slide back & forth to cast · hold to move`).
- **Drop shadow & Journal visibility (`rune-bag-prop.js?v=4`, `runes.js?v=19`):** Fixed `SHADOW_VERT` to normalize `renderer.shadowVbo` (`aPos / 0.65`) and added a dual-pass directional cast shadow (`1.52×1.40 r`, offset `0.48 + liftZ*0.65`) + base contact AO (`1.12×1.08 r`) matching table shadow tint `vec3(0.02, 0.015, 0.04)`. Split `onTable3D` vs `uiLive` in `runes.js` so the 3D pouch stays rendered behind the Journal/overlays while `.rune-bag`/`.rune-note` hide and cancel active drags.
- **Focused view, about/shop drawer, double-tap mix & quiet idle (`runes.js?v=21`, `rune-bag-prop.js?v=5`, `app.js?v=9734a`):** Single tap lifts the 3D sack into foreground focus (`sim.handLift` + `getInHandPose()`, shadows fading cleanly via `shadowFade`) and peeks the bottom drawer (`About these runes` + history + shop carousel). Double-tap/double-click shakes & mixes the bag (`bridgeShuffle()`). Shake instructions now stay hidden while sitting idly and appear only when picked up/focused or actively gesturing. Releasing from `gather` while focused spills stones onto the mat and returns the sack to the table. Guarded `aggressiveShuffle` for `bagged()`.
- **Stop shaking to cancel (`runes.js?v=22`):** Replaced stationary `300ms` auto-increment timer with motion-driven shaking + `580ms` `settleTimer` so stopping a shake clears `.rune-count` (`h.n = 0`, `h.settled = true`) and releasing simply sets the sack down with zero stones spilled (resuming shaking starts cleanly at `1`).
- **Front-facing focus & no floating Gather (`rune-bag-prop.js?v=6`, `runes.js?v=23`):** Removed the persistent floating `Gather` button from `.rune-note` (bottom HUD bar already has `Gather` / `Set Down`). Changed focused `focusTiltX` to `-0.94 * hl` (~`-54°`) so the front Othala face, braided knot, and swinging tassels face the camera instead of the top rosette, and exported `getBagWorldCorners()` for exact tilted hit-box projection.
- **Drop where held after count clears (`runes.js?v=25`, `app.js?v=9738a`):** Added optional `worldPos` commit to `endMoveBag()`, widened gather-drag clamp to `±6.5`, guarded settled re-arm behind back-and-forth reversals (`reversedThisStep && speed >= 0.20`) with softer repositioning audio and `is-moving` cursor, and committed the held table position on release after shaking stops so the sack drops right where held (no snap-back).
- **Focused slight forward lean (`runes.js?v=26`, `app.js?v=9739a`):** Adjusted focused `focusTiltX` from `-0.94 * hl` (~`-54°`) to `-0.62 * hl` (~`-35.5°`) so the front Othala face, knot, and tassels read cleanly with a slight forward lean revealing the gathered rim.
- **Hidden `moon-hint` on load (`moon-rite.js?v=3`, `moon.css?v=3`, `moon.js?v=4`, `app.js?v=9741a`):** Fixed momentary empty top-center pill flash while `moon.css` loads asynchronously by starting `hint.hidden = true`, managing `hidden` in `say()`, and adding `.moon-hint[hidden], .moon-hint:empty { display: none; }`.
- **Drawer top & bottom scroll fades (`table.css?v=374`, `drawer.js?v=537`, `app.js?v=9743a`):** Zeroed stale `padding-top`/`padding-bottom` (`26px`) on `.drawer-carousel-page.is-cards` so scrolling cards reach the drawer lip, and added scroll-driven vertical alpha `mask-image` (`--fade-t` up to `32px`, `--fade-b` up to `38px`) synced in `_shelfFilters()`, `_shelves()`, and `open()` so top and bottom edges dissolve smoothly into the translucent glass without hard clipping.
- **Persistent put-away while shaking runes (`runes.js?v=27`, `app.js?v=9744a`):** Wired `putAwayZone` through `startGather`, `startMove`, `move → gather` promotion, `pointermove`, `pointerup`, and `drop` so `↑ Release to put away` stays visible while shaking and releasing over the top strip puts the sack away cleanly with 0 stones spilled (hiding `.rune-count`/`.rune-note` while armed).
- **Versions (no new splits):** `app.js?v=9744a`, `table.css?v=374`, `drawer.js?v=537`, `webgl-renderer.js?v=210`, `runes.js?v=27`, `rune-bag-prop.js?v=6`, `moon.js?v=4`, `moon-rite.js?v=3`, `moon.css?v=3` (pre-existing upstream `deck-model.js` and `day.js` splits left untouched).

## Antigravity · 2026-12-30 (rune bag tabletop scale & weighty 3D motion) — dev only (`ag/rune-bag-tabletop-scale`)
- **True perspective tabletop scale (`public/table/runes.js?v=13`):** Replaced the tiny `150px` cap and `fullness` shrink with `clamp(pxPerStone * 3.15, 96, Math.min(v.w * 0.42, 320))` so the pouch holds its own beside the wooden `As Above So Below` dice box and plausibly fits 24 stones. Widened `cast()` bag clearance to `stone.w * 2.15` and `_isOverDeckArea` in `public/cards/input/gesture-controller.js?v=159` to `Math.max(CARD_W * 0.85, 0.95)` × `Math.max(CARD_H * 0.72, 1.05)`.
- **Overhead posture, directional shadow & weighty 3D movement:** Added `perspective: 620px` on `.rune-bag`, resting tabletop foreshortening (`rotateX(14deg)`, `scale(1.07, 0.91)`), down-right grounded shadow matching the dice box, and velocity-driven 3D `rotateX`/`rotateY` tilt. Dialed back rubber squash/shear (`skew ±3.5°`, `sq ±0.038`, `rot ±18°`) and replaced the flat `±116°` pinwheel pour with a natural 3D downward pour (`tipDeg ±58°`, `tipRx 22°`, mouth projected at `z=0.72`). Honors `prefers-reduced-motion: reduce`.
- **Art note:** Kept the painterly `public/table/rune-bag.webp?v=2` because `image-generator` (`gemini-nano-banana-3`) returned a temporary `503` capacity error; a freshly painted ~60° slouched pouch cutout can drop right in once capacity returns.
- **Versions (no new splits):** `app.js?v=9723a`, `runes.js?v=13`, `gesture-controller.js?v=159` (pre-existing `deck-model.js` split from `befd476f`/`09158031` left untouched).

## Antigravity · 2026-12-30 (dry noise-impulse dice/ice clack rune audio) — dev only (`ag/rune-audio-dice-ice-clack`)
- Replaced the high-pitched tonal sine/triangle stone beeps in `public/cards/audio/card-audio.js?v=63` with crisp, dry, unpitched noise-impulse clacks modeled on `public/dice.html`'s collision synthesizer (`65ms` decaying white-noise `impactBuffer`, polyphony cap 14, zero whistling oscillators or pitch slides). Bag shakes now sound like ice tumbling in a shaker / dice rattled in cupped hands (chaotic `10–42ms` micro-clacks + subtle leather swish), and landings sound like tiles slapping flat onto a table (`mat` clack + warm wood knock + optional slap-down follow-up).
- De-duplicated shake reversal audio in `public/table/runes.js?v=11` so counting up a stone on reversal boosts `playBagShake` intensity instead of double-firing `playStoneRattle` + `playBagShake`.
- **Versions (`0` splits):** `app.js?v=9720a`, `card-audio.js?v=63`, `runes.js?v=11`.

## Antigravity · 2026-12-30 (rune pouch UX polish: downward pour, smart gestures, HUD wiring) — dev only (`ag/rune-ux-polish`)
- **Downward pour & free-mat spill (`public/table/runes.js?v=8`):** Tipped pour angle increased to `±116°` (mouth pointing down toward the mat at `z=0.78`), gravity-aligned tassels clamped relative to `cfg.rest + gravityComp` (`±1.15 rad`), removed invisible `zone`/`pickCastZone` rectangle lock so stones spill naturally onto open visible mat ahead of wherever the reader pours, and widened bag clearance to `stone.w * 1.85`. Smart spill aim follows flicks (`speed >= 0.45`) or targets open mat space toward center on gentle releases.
- **Cleaner gestures & tactile tap:** Raised `pending` → `move` threshold to `20px`; sharp reversals in `pending` (or fast flicks `speed >= 0.65`) jump straight to `gather` with zero put-away strip flash; `move` → `gather` promotion starts at 2 stones; quick taps call `poke()` (leather jostle + stone click + hint pulse). Added `spill(n)`, `shakeBag()`, `catchStone()`, and `poke()` APIs.
- **Drop-back hit zone & HUD wiring:** Expanded `_isOverDeckArea` in `public/cards/input/gesture-controller.js?v=151` for `elder-futhark`. Wired `drawTopCard()` → `runeCast.spill(1)` (or empty poke + toast), `gentleShuffle()`/`bridgeShuffle()` → `runeCast.shakeBag()` (no cardstock audio), and `returnCardToDeck()` → stone click + `runeCast.catchStone()` in `public/cards/app.js?v=9715a`.
- **Browser QA fixes caught on desktop/mobile:**
  - Fixed parked `1909 Tarot` skyscraper bug in `public/cards/engine/physics-sim.js?v=144` (`initBodies`, `setDeckHome`, `triggerDeckDropIn`, `launchThrownCard`, `launchJumpers`, `setHeldTarget`, `step`, and `resetBodies` now use instance `this.cardW`/`this.cardH`/`this.cardT` instead of global `CARD_T`, which jumped to `0.12` when `elder-futhark` loaded).
  - Kept `drawFromEvery()` and `shuffleEvery()` scoped to the rune bag when `bagged()` is active so bottom `Draw` never drops a stray Tarot card underneath the pouch; updated `checkTableTips()` copy for runes (`Ready? Read your runes.`).
  - Styled `.rune-note > span` as a subtle frosted `#1f2d5c` smoked-glass pill with smart horizontal clamping so the hint reads crisply over bright mat linework on both desktop and mobile.
- **Versions (`0` splits):** `app.js?v=9717a`, `physics-sim.js?v=144`, `webgl-renderer.js?v=192`, `table-mats.js?v=192`, `gesture-controller.js?v=152`, `runes.js?v=9`.

## Antigravity · 2026-12-30 (tip-and-spill pour animation on release) — dev only (`ag/rune-bag-spill-pour`)
- Releasing from shaking/gathering in `public/table/runes.js?v=7` now physically tips the pouch (`±68°` toward pour direction), pours stones directly from the tipped open mouth (`z=0.82`) closest-to-mouth first after a `55ms` head-start (`36ms` stagger), gravity-aligns the swinging tassels downward while tipped, then eases the pouch back upright with a soft settle bounce. Re-grabbing cancels the pour cleanly; honors `prefers-reduced-motion: reduce`.
- Active sharp shake reversals (`dot < -0.35`, `speed >= 0.24`, `>=180ms` debounce) now add stones organically alongside the `260ms` stationary hold timer (`>=240ms` guard so they don't double-tick).
- Biases close releases forward out of the pouch mouth so spilled stones land visibly ahead of the bag instead of underneath it. Updated hints (`Shake or hold to spill · drag to move` / `Shake & release to spill · hold for more`).
- **Versions (`0` splits):** `app.js?v=9714a`, `runes.js?v=7`.

## Antigravity · 2026-12-30 (real hand-motion shake physics for rune bag) — dev only (`ag/rune-bag-real-shake-physics`)
- Replaced the canned continuous sine oscillator in `public/table/runes.js?v=6` with true inertial damped-spring physics driven directly by the reader's hand acceleration `(ax, ay)` (pendulum swing `rot`, leather belly shear `skew`, vertical volume-preserving squash-and-stretch `sq`, soft translational lag `x`/`y`, shadow sync, and coupled 2-pendulum tassel whip). Zero robotic wobble when held still; honors `prefers-reduced-motion: reduce`.
- Added back-and-forth reversal detection (`>=2` sharp reversals > ~110° within `550ms`, `speed >= 0.28`, below put-away strip) so grabbing and shaking the pouch promotes `move` → `gather` (restoring `startAnchor` and cancelling the put-away zone) while keeping calm one-way drags strictly move-only. Skips the gentle-slide safety valve when `h.shook` is true so shaking + releasing casts cleanly.
- Updated bag hints (`Hold or shake to cast · drag to move` / `Shake & flick to cast · hold for more`).
- **Versions (`0` splits):** `app.js?v=9713a`, `runes.js?v=6`.

## Antigravity · 2026-12-30 (grounded rune stones, no white cloth, full-bodied bag jiggle) — dev only (`ag/rune-bag-jiggle-no-cloth-ground`)
- **Fixed floating runes:** Updated `cardsOverlap2D()` in `public/cards/engine/physics-sim.js?v=142` to accept piece-B dimensions (`bw`, `bh`), lowered `floorZ` for `isStone` (`CARD_T * 0.5 + 0.008`), and switched rigid stones to tight overlap/stacking tolerances (`overlapPad = 0.004`, `stackGap = 0.006`) so nearby stones sit flush on the mat instead of falsely stacking 1.5 stone thicknesses up in the air. Updated `otherCards()` in `public/cards/app.js?v=9712a` to pass each deck's own `w`/`h`/`cardT`. Widened `cast()` scatter clearance in `public/table/runes.js?v=5` to full rotated diagonal (`Math.hypot(stone.w, stone.h) * 1.02`).
- **Removed white cloth:** Deleted `public/cards/render/rune-cloth.js`, stripped the `RuneCloth` import/draw from `public/cards/render/webgl-renderer.js?v=190`, and replaced cloth fading in `runes.js?v=5` with `pickCastZone()` so runes cast directly onto the existing table and altar mat while avoiding props.
- **Full-bodied bag jiggle:** Replaced the static hold/one-shot CSS animation on `.rb-body` (`transform-origin: 50% 35%`) with a live damped-spring + multi-harmonic mixing shake (`mixX`, `mixY`, `mixRot`, volume-preserving squash-and-stretch `mixSq`, belly-sway `mixSkew`) in `runes.js?v=5`, breathing shadow sync, impact impulses on `jostle()`/`cast()`/`sweepBack()`/set-down, and direct acceleration/rotation coupling into the 2-pendulum tassels (honoring `prefers-reduced-motion: reduce`).
- **Versions (`0` splits):** `app.js?v=9712a`, `physics-sim.js?v=142`, `webgl-renderer.js?v=190`, `gesture-controller.js?v=150`, `table-mats.js?v=190`, `runes.js?v=5`.

## Antigravity · 2026-12-30 (painterly pouch, swinging tassels, clinky stones, rigid runes) — dev only (`ag/rune-pouch-painterly-tassels`)
- **Rigid rune stones (fixed flopping):** Added `"rigid": true` to `public/cards/decks/elder-futhark/manifest.json` (matching `celestial-tiles` and `animal-arcana`), guarded `this.rigid` in `webgl-renderer.js?v=188` (`constructor` & `setDeck`), and guarded `step()` in `physics-sim.js?v=140` with `isRigid` so held drags use reduced tilt (`0.25`) and zero `bend`/`bendX`/`twist` during drag, flip, and settle.
- **Painterly-3D pouch:** Re-generated `public/table/rune-bag.webp?v=2` (`403×512`, `38 KB`, lossless alpha WebP) in Divinary's antique-craft painterly-3D prop style matching `orrery-prop.webp` / `astrolabe-prop.webp`, cleanly cut out with zero halo and no painted dangling cords/tassels below the center knot.
- **Swinging 2-pendulum tassels:** Overlaid live `<svg class="rb-tassels" viewBox="0 0 100 127">` inside a shared `.rb-body` transform wrapper in `public/table/runes.js?v=4`, anchored under the measured knot (`48.0,46.8` / `51.0,46.8`) with braided hemp cords, cast shadows, walnut wood toggle beads, and frayed tufts above the embossed Othala rune. Independent damped-spring physics (`omegaL=11.5`, `omegaR=13.2`, `zeta=3.5`) react to bag acceleration, `jostle()`, `cast()` flick whip, and `sweepBack()`, staying static under `prefers-reduced-motion: reduce`.
- **Clinky stone-tile audio:** Upgraded `public/cards/audio/card-audio.js?v=62` with `_playStoneTone()` (paired inharmonic triangle/sine partials `1950–4900 Hz` + tight `8ms` contact snap), `playStoneRattle()`, velocity-reactive `playBagShake()` (`>=82ms` cooldown), and crisper mineral `playStoneClick()` / `playStoneLand()`. Wired into `startGather`, gather tick, drag/shake `pointermove`, `cast()`, and `sweepBack()` in `runes.js?v=4`.
- **Versions (`0` splits):** `app.js?v=9710a`, `physics-sim.js?v=140`, `webgl-renderer.js?v=188`, `gesture-controller.js?v=148`, `table-mats.js?v=188`, `runes.js?v=4`, `card-audio.js?v=62`, `rune-bag.webp?v=2`.
- **Verified:** `node --check` on all 7 edited JS files, `10/10` unit test suites pass (incl. `deck-data.test.mjs`), `Splits: 0`, pouch cutout + tassel anchor preview verified visually. Live browser QA not yet re-run on `test-preview`.

## Antigravity · 2026-12-30 (rune casting bug fixes + photorealistic pouch) — dev only (`ag/rune-casting-fixes`)
- **Photorealistic pouch:** Replaced the cartoon SVG with a studio-rendered weathered dark leather/suede drawstring pouch cutout (`public/table/rune-bag.webp?v=1`, `402×512`, lossless alpha WebP, zero halo on dark mats, dynamic CSS lift shadow) + smoked crystal glass count badge and `Gather` pill.
- **Move vs. cast + Membership bug:** Exempted `PILES` (`elder-futhark`, `celestial-tiles`, `animal-arcana`) in `paid-preview.js` (`access()`) so runes/tiles never consume weekly draws or trigger Membership locks. Split `runes.js` into a 3-state gesture machine (`pending` / `gather` / `move`): smooth drag moves the bag 1:1 (plus put-away strip & `saveTools()`), hold still gathers `1..9`, fast flick casts, and gentle-release safety valve converts slow slides into moves.
- **Mixed table & obstacles:** Hid parked `IN_DECK` stones & stack shadow for `elder-futhark` in `webgl-renderer.js` (`_drawRestingDecks()`). Added obstacle-aware cloth placement and stone scatter (avoids bag, parked decks/cards, dice boxes, candle), parked-bag activation on tap, and bottom HUD `Gather` hook in `app.js`.
- **Realism & Safari/touch hardening:** Upgraded `rune-cloth.js?v=2` (outer contact shadow, anisotropic weave, stitched hem, finite-difference fold shading safe for WebGL1 Safari, live candle glow, delta-time unfurl), `castStone()` in `physics-sim.js?v=138` (rigid stones with zero bend, `-29` gravity, crisp bounce, touchdown `onLand`), and `card-audio.js?v=61` (`playStoneClick`, `playStoneLand`, `playBagSet`). Added `isPrimary`, `contextmenu` block, `canvas.getBoundingClientRect()`, duplicate-event flick filtering, `translate3d`, header-aware note flip, and timer cancellation.
- **Versions (`0` splits):** `runes.js?v=3`, `rune-cloth.js?v=2`, `physics-sim.js?v=138`, `webgl-renderer.js?v=186`, `gesture-controller.js?v=146`, `table-mats.js?v=186`, `card-audio.js?v=61`, `paid-preview.js?v=90`, `drawer.js?v=520`, `app.js?v=9708a`.
- **Verified:** `node --check` on all edited modules, `9/9` unit test suites pass, `Splits: 0`, cutout visually verified over dark table background. Live browser QA not yet run (quota reset pending on `flash`); ready for real touch/Safari testing on `test-preview`.

## 2026-12-29 (Antigravity): Unified all remaining bottom drawers (`ag/unify-all-bottom-drawers`)
- Replaced legacy opaque/charcoal bottom drawers and `Cinzel` titles with the `#1f2d5c` translucent `0.26–0.32` glass + Poetic Italic + Smoked Crystal Pill system across:
  - `public/ritual/candle.css` (`?v=8`, `candle.js?v=66`) — paper matchbook strip & flame/smoke stay tactile.
  - `public/ritual/coins.css` (`?v=2`, `coins.js?v=10`) and `public/ritual/moon.css` (`?v=2`, `moon.js?v=3`) — paper slip stays tactile.
  - `public/table/home-screen.js` (`?v=95`) — `#hsPill`, `#hsSheet`, `.hs-box`, `.hs-go`.
  - `public/dice.html` — embedded `.side`, landscape `#story`, inputs, `#readBtn`, `.pcard`, and Poetic Italic headings (inline literals since it runs in an iframe).
  - `public/cards/styles.css` (`?v=148`, `#story` card) & `public/table/table.css` (`?v=354`, transparent `.jq-back`). Bumped `app.js?v=9701a` & `index.html`.
- Verified: `5/5` targeted Node tests pass, `0` ESM/CSS version splits across 17 files, desktop (`1280×800`) screenshots of `.candle-sheet` and `dice.html?set=tarot&embed=1` confirmed frosted `#1f2d5c` glass, Poetic Italic headers, luminous handle bars, and `0` JS errors.

## 2026-12-29 (Antigravity): App-icon blue (`#1f2d5c`) translucent `0.26–0.32` glass (`ag/icon-blue-26-glass`)
- Swapped the purple/plum glass base tints, specular rims, drawer pin-lights, handle gradient, and pill/CTA shadows across `styles.css?v=147`, `table.css?v=353`, `journal.css?v=15`, `observatory.css?v=64`, `observatory.js?v=83`, `wick.js?v=145`, `app.js?v=9699a`, and `index.html` to app-icon midnight blue (`#1f2d5c` = `rgb(31, 45, 92)`) at the exact same `0.26–0.32` translucency, `blur(20px) saturate(1.85) contrast(1.05)`, and transparent scrims. Kept `KEEP` seafoam (`#d6fff4`) and `TOSS` soft rose (`#ffdfe0`) intact.
- Verified: `5/5` targeted Node tests pass, `0` ESM/CSS version splits across 9 files, `0` remaining purple/plum glass tint tokens, and mobile (`390×844` Journal + Wick floating pills) + desktop (`1280×800` open Drawer) screenshots verified with crisp `#1f2d5c` frosted refraction and `0` JS errors.

## 2026-12-29 (Antigravity): Wick Option `02` Detached Floating Pills (`ag/wick-floating-pills`)
- Updated `public/table/wick.js` (`?v=144`) from the stacked wireframe box + `>` chevron menu to **Option `02` · Detached Floating Pills** from `divinary-crow-dialogue-board.html`: compact Card `01` Crystal Dusk speech bubble (`.wick-paper`, Poetic Italic prompt on `.is-menu` + circular crystal `×`), detached Smoked Crystal reply pills (`.wick-ask button`) floating over the live mat with `✦` (fresh), `✓` dimmed (explored via `mem.sat` / `mem.did.decks` / new `mem.asked`), and separated `↩` muted ghost leave pill (`.is-leave`). Clamped desktop `is-menu` height safely above the bottom FAB dock.
- **Backdrop-filter fix**: caught during screenshot QA that `animation: wickIn ... both` and permanent `transform: translateY(0)` on `.wick-say` created a Chromium backdrop root blocking `backdrop-filter` blur on `.wick-paper` and `.wick-ask button`; moved `wickIn`/`wickOut` onto the leaf elements and applied `transform` only when the mobile keyboard is actually open.
- Bumped `app.js?v=9698a` and `index.html`. Verified: `5/5` targeted Node tests pass (+ `wick.test.mjs` re-run after blur fix), `0` version splits across 9 files, desktop (`1280×800`) + mobile (`390×844`) screenshots confirmed true frosted glass refraction over the WebGL mat, clean clearances, and `0` JS errors.

## 2026-12-29 (Antigravity): Matched Journal Card of the Day to top drawer (`ag/journal-daycard-match`)
- Swapped `CARD_BACK` in `public/journal/journal.js` (`?v=47`) from `/journal/charms/intuition.webp` to the exact black nested-diamond SVG used in `public/table/drawer.js`.
- Updated `.card-back`, `.day-card .face` (`position: relative; isolation: isolate;` + `margin-bottom: 5px` when holding `.card-back`), and `.journal-book .day-card` (`gap: 18px`) in `public/journal/journal.css` (`?v=14`) to match `.drawer-daycard-face.is-empty` verbatim (gilded stacked bottom edges + breathing teal/violet `dayPulse` halo with reduced-motion fallback). Bumped `app.js?v=9696a` & `index.html`.
- Verified: `5/5` targeted Node tests pass, `0` version splits across 9 files, mobile (`390×844`) Journal screenshot inspected with `0` JS errors — clean match, no clipping or overlap.

## 2026-12-29 (Antigravity): Fixed sticky drawer `.drawer-filters` rail (`ag/fix-sticky-drawer-filters`)
- **Root cause**: `.drawer-filters::after` painted a darker translucent purple box capped at `.drawer-page-body`'s `1240px` width inside the full-viewport `.tool-drawer`, leaving hard left/right cutoffs and a top gap; `isolation: isolate` + `mask-image` prevented `backdrop-filter` from blurring scrolled cards behind `"Search decks"` and the chips.
- **Fix (`drawer.js?v=514`, `table.css?v=351`, `app.js?v=9695a`, `index.html`)**: hid `.drawer-filters::after` (`display: none`), wrapped deck rows/labels in `.drawer-list` (with negative/matching horizontal gutter so `-7px` titles and `New` badges stay unclipped), and applied a live `mask-image` top dissolve synced to `bar.getBoundingClientRect().bottom - listEl.getBoundingClientRect().top` (and refreshed from `_sizeCarousel()`).
- **Verified**: `5/5` targeted Node tests pass, `0` version splits, `1440×900` desktop (sticky scroll + `Tarot` chip jump) and `390×844` mobile screenshots inspected with `0` JS errors — uniform edge-to-edge Card `01` glass, zero sharp text bleed behind search/chips, crisp `Tarot` heading on chip jump.

## 2026-12-29 (Antigravity): Exact verbatim Card `01` glass (`ag/exact-card-01-glass`)
- **What changed**: replaced the baked aurora / raised opacity from `258b1bca` with the exact verbatim CSS from Card `01` (`01 · Smoked Crystal Pill` on `01 · Crystal Dusk` + `Poetic · Italic` + `DM Sans 300`) in `divinary-buttons-board.html`:
  - Removed `--ui-aurora-teal` and `--ui-aurora-rose`; restored `--ui-surface` / `--ui-surface-reading` to translucent `0.26–0.32` opacity (`linear-gradient(155deg, rgba(64,34,78,0.28) 0%, rgba(28,22,52,0.26) 52%, rgba(44,30,68,0.32) 100%)` with diagonal `--ui-glare` and `blur(20px) saturate(1.85) contrast(1.05)`).
  - Made `.drawer-scrim`, `.sheet-backdrop.journal-back`, and `.journal-footer` `transparent`, and cleared `.tool-drawer::before` / `::after` so the live mat shows through cleanly without dimming.
  - Ported exact `.d-handle`, `.d-keep` (`#d6fff4`), `.d-toss` (`#ffdfe0`), `.d-sky-card/.d-guide`, `.d-well`, `.d-pin` (`#fff4ec`), `.d-lip`, `.d-search/.d-chip/.d-fab/.d-close`, `.d-tag`, and `.b1 .d-cta` values across `styles.css?v=145`, `table.css?v=350`, `journal.css?v=13`, `observatory.css?v=62`, `observatory.js?v=81`, `wick.js?v=142`, `app.js?v=9694a`, and `index.html`.
- **Verified**: `5/5` targeted Node tests pass, `0` ESM/CSS version splits, mobile (`390×844`) Journal (top + scrolled) and desktop (`1280×800`) open Drawer + Settings visually inspected via browser screenshots with `0` JS/CSS errors. Live table/mat refracts clearly behind the glass.
- **Note**: if Matthew prefers zero purple sheen after viewing it, only `rgba(64,34,78,0.28)` / `rgba(28,22,52,0.26)` / `rgba(44,30,68,0.32)` need to swap to pure neutral clear glass at the same opacity.

## 2026-12-29 (Antigravity): Exact 1:1 Crystal Aurora match (`media_1798608448436_9630b256.jpg`)
- **Why live differed before**: the mockup's luminous teal-sky top-left (`#317e8e`) → royal `#1f3a6b` icon-indigo center → sunset-rose bottom-right (`#d46ca0`) glow came from the simulated mat behind ultra-clear glass, body text used airy `DM Sans` Light (`300`), and `Write` floated over the sheet instead of an opaque footer bar.
- **Fixed (`styles.css?v=144`, `table.css?v=349`, `journal.css?v=12`, `observatory.css?v=61`, `observatory.js?v=80`, `wick.js?v=141`, `app.js?v=9693a`, `index.html`)**: baked `--ui-aurora-teal` + `--ui-aurora-rose` + `--ui-glare` into `--ui-surface` and `--ui-surface-reading`, loaded `DM Sans` weight `300`, brightened white crystal inner rims (`rgba(255,255,255,0.46–0.76)`), upgraded `.sheet-handle` to a luminous highlight, softened `.journal-back` scrim, and removed the opaque slab behind `Write`.
- **Verified**: `5/5` targeted Node tests pass, `0` version splits, mobile (`390×844`) Journal top/scrolled + desktop (`1280×800`) Drawer/Settings inspected side-by-side against the mockup with `0` JS/CSS errors.

## 2026-12-29 (Antigravity): Removed purple cast → Icon-Blue Smoked Crystal
- Replaced plum/violet/pink glass tints across `styles.css?v=143`, `table.css?v=348`, `journal.css?v=11`, `observatory.css?v=60`, `observatory.js?v=79`, `wick.js?v=140`, `app.js?v=9692a`, and `index.html` (`theme-color: #0f162b`) with neutral-cool smoked crystal tinted with `#1f2d5c` icon blue (`R < G < B`, zero plum/pink). Kept diagonal glare, Poetic Italic (`Cormorant Garamond` Italic + `DM Sans`), Smoked Crystal Pill buttons, cool starlight drawer pin-lights, and seafoam `KEEP` / coral-rose `TOSS` tiles.
- Verified: `5/5` targeted Node tests pass, `0` version splits, `0` plum tints, desktop (`1280×800`) + mobile (`390×844`) screenshots inspected with `0` JS/CSS errors.

## 2026-12-29 (Antigravity): Crystal Dusk Glass + Poetic Italic + Smoked Crystal Pills
- **Selected direction (from interactive brand boards v1–v3 + button board)**: **01 Crystal Dusk** translucent dusk-plum optical glass (`--ui-glare`, `blur(22px) saturate(1.85)`) + **Poetic Italic** (`Cormorant Garamond` Italic display + `DM Sans` UI/body & tracked kickers, replacing `Cinzel` & `Figtree`) + **01 Smoked Crystal Pill** buttons/active chips/toggles (pure translucent glass-on-glass with pearl specular top rim, zero chrome stripe, zero flat blue/gold CTAs).
- **Applied across (`styles.css?v=142`, `table.css?v=347`, `journal.css?v=10`, `observatory.css?v=59`, `observatory.js?v=78`, `wick.js?v=139`, `app.js?v=9691a`, `index.html`)**: top pull-down drawer (pearl pin-lights, Poetic Italic featured deck name, glowing pearl tab dot, deeper frosted sticky rail to reduce text bleed), Journal (`KEEP` seafoam crystal, `TOSS` sunset-rose crystal, sticky `Write` Smoked Crystal Pill), Card Meaning / Deck Info / Read sheets, Settings popover, FAB dock, Orrery UI chrome (brass split-flap calendar stays physical), and Crow prompt bubble.
- **Verified**: `5/5` targeted Node tests pass (`drawer-carousel`, `drawer-preview`, `reading-control`, `journal`, `wick`), `0` version splits, desktop (`1280×800`) + mobile (`390×844`) visual QA passed with `0` JS/CSS errors.

## 2026-12-29 (Antigravity): Smoked Midnight Glass + app-icon celestial blue & smoked-glass drawer
- **Palette shift (`styles.css?v=141`, `table.css?v=346`, `observatory.css?v=58`, `journal.css?v=9`, `wick.js?v=138`)**: replaced gold (`#ecc865`) and warm-brown smoked glass across UI chrome with **Smoked Midnight Glass** (`rgba(17, 21, 34, 0.86)`) and **app-icon celestial blue** (`#1f2d5c` family: primary CTA gradient `#324c94`→`#22346b`, highlight `#82a6f5`, border `rgba(130, 166, 245, 0.42)`, light ink `#f4f7ff`). Physical tabletop instruments (brass split-flap calendar, cards, mats, dice, candle, crow, lantern) remain tactile.
- **Smoked-glass top pull-down drawer (`table.css?v=346`)**: converted `.tool-drawer`, `.drawer-bottom-grip`, showcase wells (`.drawer-daycard-slot`, `.drawer-featured-slot`), empty prop/mat recesses, and sticky `.drawer-filters` rail from walnut wood / warm orange lamps to Smoked Midnight Glass with cool starlight (`#c8dbff`) overhead glow and a glowing celestial-blue active tab dot. Hid `.drawer-wood-clip`, `.drawer-bottom-grip::before`, and `.drawer-filters::before` via CSS so `drawer.js` stays untouched.
- **Verified**: `5/5` targeted Node tests pass (`drawer-carousel`, `drawer-preview`, `reading-control`, `journal`, `wick`), `0` version splits, `0` remaining gold tokens, desktop (`1280×800`) + mobile (`390×844`) visual QA passed with `0` JS/CSS errors.

## 2026-12-29 (Antigravity): Smoked Warm Glass unification, bug fixes & onboarding polish
- **Smoked Warm Glass UI system (`styles.css`, `table.css`, `observatory.css`, `journal.css`, `wick.js`)**: replaced flat `#212121` charcoal overrides, cool frosted glass, and competing white/cream CTAs with one canonical `:root` token set (`--ui-surface`, `--ui-surface-reading`, `--ui-surface-pill`, `--ui-surface-raised`, `--ui-blur`, `--ui-border`, `--ui-rim`, `--ui-accent: #ecc865`). Physical props (walnut drawer wood, brass split-flap calendar, cards/mats/dice/candle/crow/lantern) stay tactile; drawer search and chips use warm smoked espresso matching the wood grain. Unified circular smoked-glass `×` close buttons and small-caps `Cinzel` headers across sheets.
- **Layout fixes**: mobile `Settings` popover fits inside `390×844` without clipping over FABs; `Read` `<select>` `"General"` vertically centered; `Journal` sheet scrolls cleanly above its sticky footer; drawer pages add bottom clearance so labels/`New` badges aren't sliced by the wooden lip and filter chips fade cleanly; Orrery mobile `390×844` scales dial inward so outer zodiac labels fit inside viewport and `.sky-me` scrolls cleanly in one row.
- **Tests, previews & hygiene**: guarded `dispatchEvent` in `gesture-controller.js` (`deck-engine` 20/20); updated `tests/welcome-bonus.mjs` for preview's 1-try signed-out cap; restored all 13 missing `DRAWER_PREVIEWS` (+`cwebp` fallback in `tools/decks/build_drawer_previews.py` + coverage assertions in `tools/tests/deck-data.test.mjs`); fixed 7 sideways `/library/tarot/` covers in `tools/library/build.py`; removed unused `public/celestial-landscape.jpg` & `public/cards-prototype/` (+301 redirect); deduplicated `ORACLE_IDS`; fixed `'tarot'` copy bug in `daily.js`; added `.ds-shot` `aria-label`s in `shop.js` and `fonts.gstatic.com` preconnect in `index.html`.
- **Onboarding & crow (`app.js`, `sitting.js`)**: touch-safe walkthrough wording on `<700px`; single-tap scrim dismissal on walkthrough `setcard` step; `WELCOME` highlights the drawer's library of decks, dice, and sky tools; `TOUR` fixes stale `"little book"` copy to reference the bottom `Journal` button.

## 2026-12-29 (Claude): dice box cleanup on test
- Opening flies the box up from its spot on the mat (nothing else disappears), then the clear lid slides off to the right; closing reverses it. The closed and open box share one record of the dice (localStorage mm_box_<set>).
- (Earlier version:) The box stays on the mat until the open view is ready, then its lid lifts off. Open view: large box on the mat, charcoal drawer under it. Wide screens set the box down beside the deck, clear of the candle.
- Casting is still dice.html in an iframe over the table (physics not ported into the table renderer).
- Checked in software-rendered Chromium (390x750, 1190x640), all three boxes. NOT checked on a real phone, Safari, or landscape; the reading text itself needs the API.

## 2026-12-29 (Claude): journal restyle on test
- Matthew's brief was a UI STYLE only (polished 3D adventure journal, family-film warm, a touch of cute; quirky Co-Star-like day lines). No layout or UX changes.
- New art in public/journal/ (cover, moon strip, charms, ink) from tools/art/journal3d/things.py. Bree Serif replaces Fraunces.
- Matthew then said do it: the full-size journal is gone. The whole journal is the drawer's Journal tab (two columns when wide), and a Journal button sits in the bottom button row (he said "i think", so it may move).
- Latest (he corrected the above): the journal is a BOTTOM sheet like the other bottom sheets, not in the top drawer (Cards and Tools only). Draw, Shuffle, Gather are the large buttons; the Journal button shows a dot until the day's card is pulled. No swipe closes the top drawer. The crow's words show over Open Drawer.

## What changed (latest — split-flap flip calendar & sky sync)
- **Mechanical split-flap flip calendar (`public/sky/sky-date.js`, `observatory.css?v=13`)**: replaced the plain pill `<input type="date">` across Orrery, Lunar Volvelle, and Brass Astrolabe with a `MONTH | DAY | YEAR` split-flap calendar (dark cast frame, recessed drum wells, horizontal seam, top pin retainer tabs, knurled side thumbwheels, subtle riffle click audio respecting mute & motion settings).
  - Tap thumbwheels (or drag up/down) to step days; drag/wheel `MONTH`, `DAY`, or `YEAR` drums directly; tap the housing to open a compact jump popover (`−1 yr`, `−1 mo`, `+1 mo`, `+1 yr`, date picker + `Go`).
  - Exported Node-safe `MONTH_FLAPS`, `splitFlapParts`, `stepMonth`, `stepYear`, and `isReducedMotion()` (reads Divinary's in-app `Motion` toggle before falling back to OS `prefers-reduced-motion`).
- **Frame-by-frame flight sync (`observatory.js`, `volvelle.js`, `astrolabe.js`, `sky-cinema.js`)**:
  - `bar.preview(simDate)` cascades the flaps live alongside every planet & starfield spin (`keepFlaps` prevents premature snapping on jumps >2 days), landing with `bar.set()` on arrival.
  - Rapid clicks chain smoothly from the in-flight `simDate`. Volvelle & Astrolabe starfields now rotate in sync with flights.
  - Tuned 1-day (`±28°`) through multi-year flights so every tap feels visibly alive; dropped `.sky-cinema-hud` on normal jumps (kept for the 3-act birth sequence + `Skip`).
  - Tapping **`Your chart`** ↔ **`You today`** / **`The sky`** in The Orrery now flies between the birth moment and today.
  - Faded upper brass arches (`archAlpha: 0.16`) while **Local Horizon** is on so `ASC · <Sign>` stays readable.
- **Cache-busting (`public/index.html`)**: bumped `observatory.js?v=flip1`, `volvelle.js?v=flip1`, `astrolabe.js?v=flip1`.

## Tests & QA
- Extended `tools/tests/sky-date.test.mjs` (`splitFlapParts`, `stepMonth`, `stepYear`, leap/bounds); all **24** Node suites pass via `/Applications/ChatGPT.app/Contents/Resources/node`.
- Browser QA on `localhost:8765` (desktop `1280×800` & mobile `390×844`, `0` console errors): verified flip calendar layout with zero overlap, thumbwheel `26 → 25`, popover `−1 yr`, `1995-05-06` cascade to `MAY | 06 | 1995`, 3-act birth sequence + `Your chart` ↔ `You then`, Local Horizon arch fade, and Volvelle `Next Full`.

## Open / Next
- Phone QA on `test-preview` for touch drum scrubbing, split-flap sound & pacing, Local Horizon hour drag, birth sequence, and candle smoke.
- Note: birth calendar flaps display browser-local date while the `-2h / +2h` bar shows the birthplace clock (e.g., `Apr 20` PDT vs `Apr 21, 12:40 AM · London`).
- Still open: remove `public/deck-fetch*.html` before any `main` push.

- 2026-12-26 (Claude): first-run guide fixes: hand on held deck, one jumper then shuffle locks until deck is set down, reversals called optional, "Pull up for more" on the meaning card, press-and-hold note by the buttons, automatic Home Screen pop up removed (drawer/settings entries stay). Matthew asked for this to go live.

- 2026-12-26 (Claude), dev only: guide now asks for Gather, then slides the drawer to the decks, scrolls down and back, and says up to 3 decks; a "New reading" button sits beside Keep/Journal after a finished reading (unsaved asks for a second tap). Open: report that decks cannot be switched in the Home Screen app (not reproduced; fresh Home Screen storage reruns the guide, which locks the drawer).

- 2026-12-26 (Claude), dev only: Famous Places (Hiroshige) cards trimmed to the printed picture with one even cream border (tools/decks/trim_hiroshige.py; rerun after any rebuild).

- 2026-12-26 (Claude), dev only: the fan no longer bobs when loose cards are tapped, flipped or laid down (its floor uses resting heights, not live card height).
- 2026-12-26: Table crow guide on dev (public/table/wick.js, placeholder name and drawing): asks experience level, walks first-timers through readings, quiet otherwise; opening guide now ends after the meaning card. Pending: Matthew wants a realistic crow at card-relative size and a new name.
- 2026-12-26: Table crow is now a 3D raven-built model (public/cards/render/crow-prop.js) peeking from the upper right, walks to the view edge; credit in Settings. Name still undecided.
- 2026-12-26: Share button now sends ?deck=<current deck> (copies the link on desktop). Crow eye enlarged, lids drawn back.
- 2026-12-27: Crow: bill halves no longer cross, eye lowered, speech is an unrolling paper strip with typed text, whatever he mentions pulses. Still on dev only; push awaits Matthew.
- Crow home: lantern (public/cards/render/lantern-prop.js) past the upper right of the everyday view; he sleeps there when hushed or idle and comes to the screen edge only while speaking.
- Lantern now sits at the far upper right corner of the table surface (pan limit); only its light reaches the everyday view.
- Direction (Matthew, 2026-12-27): the crow is meant to be the helper throughout all of Divinary, not only the table. Name still undecided.
- Shuffle menu has '3 random decks': puts away the decks on the table (cards gathered) and sets out three others.

- 2026-12-27: crow speech is torn parchment that crumples open/shut (public/table/parchment.js, drawn in code). Dev only.
- 2026-12-27: Sign-in released to live (Matthew: "lets do it"). Membership/payments still dev only (host check in membership.js). Google button on divinary.app still needs his check.

2026-12-27: Stripe sandbox works on dev (buy, portal, cancel, webhook update all checked by Matthew). Live has no Stripe keys. Portal "Pause" should stay off until the app handles paused memberships (build after launch if wanted). Still open: approve names/prices (sales tax is added on top), finalize terms, business verification, live keys only with his go-ahead.

## Reading traffic stats (2026-12-28)

Open https://cast.mysticmadnesstarot.com/stats.html with Claude in Chrome: Matthew asked for agents to check it themselves, and his Chrome holds the owner unlock there (lasts up to a year). Read only. Never ask for or store the owner pass or export key. divinary.app/stats.html was not unlocked on 2026-12-28.

2026-12-28 (Claude): Matthew dropped single-deck and bundle sales for now (membership $4.99/month only; SELL_SINGLES=1 restores them) and OK'd the terms. Dev only. Next: his Stripe business verification, live keys (he adds them), then locks and membership on live with his push. Stats page on dev now counts accounts, photo-reading emails and browsers that drew or cast.

- 2026-12-28 02:2x PT: Matthew said "Push". main fast-forwarded to 22de64dd (stats, membership-only, terms, new backs, card faces). Deck locks and membership stay gated to dev hosts; live has no Stripe keys.
- 2026-12-28 (Claude), dev only: the crow now sits down with the reader at the table (public/table/sitting.js is the script, wick.js the engine). First visit opens with it in place of the gesture guide, the "have you read before" question and the first-reading lessons. Two sittings: one card read from the deck's own guidebook, and three cards read as a story from the pictures. Read on an empty cloth calls him; with cards down it opens the reading as before. Settings > Sit with the crow replays the first time. Matthew's direction: lightweight, built into the table, conversational; no panels. Outside a sitting he gives at most one hint a visit, plus a hand when a fourth deck won't fit.
- Next (Matthew, 2026-12-28): the third way, a full AI conversation where the crow goes card to card, asks what they see, folds their answers in, and sums up. Not started. If the sitting stays, the old gesture guide in app.js (guideStep steps, tour) and its tests can go.
- 1909 deck: "Manifestation" removed from the Magician's keywords. The Pocket and full-size JTOW decks still carry it from their printed guidebook; the crow skips the word.
- 2026-12-28 (Claude): /?new on dev copies opens the table as a first-time visitor (also Settings > Start as a new visitor). Keeps journal, favorites, birth charts, sign-in and reading counts; does nothing on the live hosts. When a new onboarding or table key is added to localStorage, add it to the list in public/index.html.

- 2026-12-28 (Claude), dev only: the crow's whole first-pass flow is in, waiting on Matthew's play-by-play. This replaces the two notes above on the first sitting.
  - Way in: everyone gets a quick run through the gestures (move the deck, shuffle, draw, turn, gather), then one choice: guide me through a reading, or look through the decks. Shuffling or drawing instead of moving the deck is fine; he carries on from there.
  - Nothing he says moves on by itself. Every line waits for a tap or for the thing he asked for. Never bring back timed lines.
  - The picture reading (three cards) is offered after the first one-card reading. "Maybe later" comes back once after another reading, then it lives in Settings > Guided readings.
  - public/table/hints.js: when he steps in (fan opened and shut, shuffling with no jumpers, table full, card won't turn, gathering unturned cards, guide opened twice), always after a pause, one suggestion a visit; after a week, one thing they've never tried. /?week on dev skips ahead eight days.
  - public/table/talk.js and the `talk` branch in netlify/functions/reading.mjs: the full AI conversation. Dev hosts only, 404 on live. One conversation counts as one AI reading, with 8 replies. Matthew still has to settle the free limit before this goes live. Its real voice has not been reviewed: no key in the build environment, only stand-in text was tested.
  - The candle starts upper right, off the mat. The crow looks in from whichever side the candle isn't on, settled once at load (crowFrom() in app.js, crow.side in crow-prop.js mirrors him). His beak can only aim level to straight down, so keep him above what he points at.
  - Later: building a rapport with the bird (Matthew). The old gesture guide in app.js (guideStep steps, tour) is no longer reached and can go, with its tests.

## 2026-12-28 evening (Claude): crow, journal, sky tools. Dev only, not approved for live
- **The crow is always on the right and always around.** He rests at the edge of the table; tapping him opens a short menu (`options()` in `public/table/sitting.js`). Candle defaults to the upper left. Anything older that says he leaves for the lantern, or picks a side with `crowFrom`, is out of date.
- First visit (Matthew, 21:00): `.arrival` is one sentence, his wording, don't edit or add to it. Then the app's own walkthrough (`startGuide` in app.js, steps in `guideWords`): move the deck, shuffle, draw, turn, open, set down, gather. Each step waits for its move and "Skip" is always there. Only after that does the crow come in, with a two-line hello and a choice: a reading, or the drawer. After the first reading or a "maybe later" he shows what else is around once (`around`).
- The crow is a spiritual guide (docs/VOICE.md). He never explains a control. When someone stalls in one of his readings the app shows the move with a hand and no words (`showHand`, `hand:` on a line in sitting.js). "Show me how the table works" in his menu replays the app's walkthrough.
- The old tour (settings, drawer and menu spotlights, jumper lesson, "Tap to start") is gone from app.js, drawer.js, the CSS and the tests.
- Drawer tour (`TOUR` in sitting.js): the drawer opens and he goes page by page, ending on the decks.
- On wide screens his words sit beside the cards, never over the flip and rotate buttons (`--say-top` in wick.js).
- Guided readings take only the cards they use (`LIMITS` in sitting.js, `limit`/`room()`/`onFull` in deck-model.js). The card's own meaning sheet opens in the one-card reading. He lays out and turns the three.
- First time a tool is set out he says what it is (`WHAT` in hints.js, sent by the `mm:placed` event).
- **Names (Matthew, 23:08):** the **top drawer** is the pull-down one. The **bottom drawer** is the sheet that comes up from below: card meanings, candles, writing in the journal. Easy UI for whatever is happening on the table belongs in the bottom drawer.
- **Top drawer (Matthew, 23:00):** three tabs, Journal, Cards, Tools (`planShelf` in public/table/drawer.js). Cards opens first: the day's pull and the featured deck, then search and jump names that stay put while the decks scroll, favorites first. Tools has everything else, the sky tools included. The old Today, Astrology and Objects tabs are gone. Only the tab names switch tabs: no swiping between them, nothing peeking in from the next one (Matthew, 23:27). Lists scroll up and down only.
- **Journal (public/journal/journal.js):** a day is one spread. Left page is that day's sky, worked out on the device for any date (`daySky` in public/sky/day.js); right page is the reader's. It lies open in the top drawer (`mini`), whole book in frame, and the drawer is the same height on every tab (`--page-tall`). Left is the sky at a glance (`glanceLeft`: the Moon's face in its real phase, the headline, the best and the hardest part of the day). Right is the card of the day and the latest entries (`glanceRight`), with a round Write button over the bottom right. Swiping or the arrows go through the days; pressing a page brings it up full size (`openBook`). The look is modern, light and a little cute, UX first, the old book only a hint (Matthew, 12-29: an ornate version and then a taller two-column one were both turned down). All of it is in public/journal/journal.css; no old-style type, frames or parchment. Swiping on a phone runs sky, your page, next day's sky. Readings land by themselves a few seconds after a card is turned (`watch`, `land`); a card put back stays on record. Writing opens the bottom drawer (`writeSheet`), and the quill comes out of the ink vial above the journal (seen from straight above, like the book; the quill is about as long as the open journal is wide, Matthew 12-29; art: tools/art/quill.py) to write behind the drawer's edge (`quillPen`). It is not tied to keystrokes: it keeps going through small pauses, holds still a second after they stop, then goes back to its ink, and closing the bottom drawer sends it home too. The ink lives above the journal, never in the drawer (Matthew, 12-28). The moon and icons are drawn in code; the quill by tools/art/quill.py.
- **Journal in the account** (public/journal/sync.js, `action: 'journal'` in tools/account.src.mjs): signed in, entries go to D1 under the account's id (`acct:j:<user id>:<entry id>`) and come back on every device; the newest change wins and deletes carry across. Signed out they stay on the device and the page says so, with a Sign in button. Signing out clears the device of what the account has. **Before live:** Matthew adds a `JOURNAL_KEY` secret in Cloudflare (Production). Entries are encrypted with it, and the live site refuses journals without it. If that secret is ever lost or changed, saved entries can't be read. The privacy page text has changed to match and has to go live with it.
- The crow button (`#btn-crow`, beside Settings) calls him in. Closing him with × sends him out to his lantern until he is called.
- 1909 deck: the scans were cut off-centre, so every face was re-centred with one even border (tools/decks/even_rws_borders.py, files `*-even.webp`). Rerun it after any rebuild of that deck.
- Sky tools split by job: **orrery = the sky on any day; astrolabe = your chart; moon dial = the Moon.** The chart and connection views were taken out of the orrery's buttons (its code for them is still there). Shared pocket-watch drawing and the lift to the sky: `public/sky/clockwork.js`. Calendar: brass plate and drums in sky-date.js / observatory.css.
- Next: Birds of America back (Matthew wants the two pairs of passenger pigeons, plate 62, refined; waiting on a large scan) and (his call) the dice box: today it is a picture on the table that opens the separate /dice page in a frame. The plan he was given is to rebuild it so the lid lifts and the dice land on the real table.

**Sweep, 12-29 (dev):** the vial and quill are drawn from above and much bigger. With a phone's keyboard up the writing drawer uses a short form (`.is-tight`) so the journal and quill stay in sight, and it goes to the keyboard's height before the keyboard does (`guess` in `writeSheet`). The quill writes across "Your day", never the sky page. Settings and the crow button hide while the top drawer is open. The strip behind deck search is the drawer's own wood, matched grain for grain (`_matchWood`); if the drawer's lighting in table.css changes, change `.drawer-filters::after` with it. Deck labels are always name, then year. Anything taken out leaves its slot. Drawn cards were being pushed off the side of iPhone-size screens (`spotFor` in physics-sim.js); fixed. Changing the mat dissolves the old one into wisps of its own color with the new one under it (mat-dissolve.js, `_flats` in table-mats.js, `uDissolve` in the card shader); reduced motion swaps at once. Mats are the first shelf in Tools.

**Idea, not started (Matthew, 12-29):** table themes: drawer wood, table top (woods, stone, quartz crystal) and a different writing tool, each changeable on its own, with a mat able to bring a whole matching set. Claude suggested a small "Match the whole table" button after a mat change instead of a question every time; waiting for his answer.

**The daily page, 12-29 (dev):** `public/sky/today.js` scores Love, Work, Mind, Energy and Intuition 1 to 5 from that day's real aspects at local noon (and the birth chart's transits when birth details are saved, weighted higher), picks a headline from whatever is pressing hardest, three to do and three not to, and gives the reason in plain words plus the aspect's name. Same day, same page, all day. `skyDates` and `comingUp` are slower and only run on the full page. The cut-offs (`CUTS`) were set from 500 days so every level gets used; tools/tests/today.test.mjs checks that and the wording rules. Voice: docs/VOICE.md, "The daily page". Patterns ("Lately") come from `patterns` in journal/store.js: last 30 days only, and quiet until there is something real to say. No AI is used for any of it.

**The crow's words, 12-29:** the torn parchment is gone. He talks on one pane of the same dark glass as the buttons (CSS at the top of table/wick.js); three or more choices show as plain rows with a hairline between, one or two as pills. The ink bottle is a plain round one.

**Journal look, 12-29 (final direction from Matthew: "cutsie farmers almanac and vintage cosmos maps but with modern cutie style"):** navy line on cream, flat fills from the Divinary moon (mint, butter, coral), ruled almanac edge, `starmap.svg` under the pages, the Moon with a face and cut rays (`moonFace`). Fraunces (soft) for headings, Figtree for reading. Colors are variables at the top of journal.css. The feather runs through the brand gradient, plum to cream (`BRAND` in tools/art/quill.py).

**Favorites:** every deck preview (`showDeckIntro`), open or locked, signed in or not, has the same circled star as the deck's own sheet, beside the close button. `toggleFavorite` fires `mm:favorites` and the open drawer re-shelves without losing its place. Favorites are still kept on the device, not the account.

**Aztec Day Signs, 12-29 (dev, Matthew to review):** the faces were small signs on blank paper. Each now sits on the 20-day wheel with its own day lit, in its direction's color (East red, North black, West pale, South blue-green, one common version of the old scheme; sources differ), with a setting drawn from what its meaning says. Signs are redrawn from the 193px Codex Laud scans in tools/decks/aztec-src; everything around them is ours. New file names (`-v2`) so phones don't keep the old art.

## 2026-12-30 late (dev only, not live)
- Planets drawn as gem stones (`public/sky/gems.js`) on the flat wheel and the orrery.
- Journal dashboard is now high level: chart wheel, day word, one line. Tapping the wheel unfolds into the orrery (`sky/chart-wheel.js`). Areas, moon and retrograde moved into the shared forecast sheet (`sky/forecast.js`), also on the orrery.
- Second reading kind, "The bird's telling" (`table/telling.js`, `talk.step: 'tell'` in reading.mjs): whole reading at once, card by card. Name is Claude's pick, not yet Matthew's. Checked with a faked AI reply only; try a real one on dev.

2027-01-01 13:40 PT (Claude): **dev only** — the forecast ends with "All active aspects" (public/sky/arches.js): each on a trimmed tilted arc, fine lines at the exact moment opened to the aspect's angle, marbles with tails, plays its last two days when scrolled to the middle (tap replays). Designed with Matthew in chat; his last ask was to match the app's styling, elegant, no red dotted lines. Journal stays summarized. Checked in headless Chromium at phone size; not on a real phone, animation only by code. Next: a new back for Falconnier's Egyptian Arcana (options in chat first).

2027-01-01 13:50 PT (Claude): dev only: the dice box stays put while its sheet slides over it, and the gap above the shop is gone (public/dice.html, boxSeat in cards/app.js). Seen by Matthew on the Twelve Nights: on LIVE the bird's "Read" opens the old panel, because his reading is still gated by window.mmDev; waiting for Matthew before changing that. Falconnier back options A-C shown in chat (/tmp/falc), none in the app yet.

- 2027-01-01: The bird’s book is now called the **Almanac** (Matthew’s pick). Journal and forecast sheets run nearly full height, with the buttons and date controls behind them hidden. On dev.
- Falconnier back option C applied (dev).

- 2027-01-01: Fixed: putting a deck away (to swap it) no longer ends the card of the day or hides its mat. Dev only.
- The bird-book.js sheet is called the **Codex** (Matthew, 2027-01-01). Proposed, not yet approved: a small book icon beside every link that opens it.

- 2027-01-01: Forecast blocks now carry their own aspect drawing and dates (solveAspect/archMaker in sky/arches.js); the separate “All active aspects” list is gone. Planets that overlap stay on the ring. Dev only.

- 2027-01-01: The sky sheet and journal sheets follow the finger (sky/sheet-drag.js). Aspect replay is steady and to scale (no easing, no stretching near the line). Dev only, not tried on a phone.
- Under discussion, do not build yet: compact moon lines in the forecast header, clearer Retrogrades / birth chart buttons, wording for “together” (conjunction), book icon on Codex links.

- 2027-01-01: Forecast says “in conjunction with”, not “together with”. Dev only.
- Matthew 2027-01-01: Sola Busca back should be illustrated in the deck’s own style again (checkered repeats blur together across decks); show options first. Next feature: print-on-demand proof deck. He is on wholesale outreach for ~2 weeks, so the app should run on its own.

- 2027-01-01 15:05: pushed e0104392 to live (Matthew: "Push"). Includes the new Sola Busca back (medallions), Codex name, card-of-day fix, new forecast, sheets, dice box, Falconnier back. Backs: never show negative imagery (his rule). Definition bottom sheet and Codex book icon still unapproved.

- 2027-01-01: dev only — bird talk now asks "From the pictures, or with the guidebook?". Pictures sends one JPEG of face-up cards (public/table/table-picture.js), no names or meanings. Not yet tried with the real model. Also on dev: drawer holds the 3D table still (stutter fix), Sola Busca back-v12. Open: forecast top, tap-a-word sheet, Sola Busca featured fan shows Three of Swords (Matthew: no negative imagery).

- 2027-01-01: dev — Aldrovandi back-v7 (Matthew chose it). He wants this deck printed: proof deck research in progress.

## 2027-01-01 late: live is eca81e83
Matthew approved. Drawer scroll fix, straightened Sola Busca back, Aldrovandi's Monsters back-v7, and the picture reading code (still dev hosts only) are live. Picture reading not yet tried with the real model. Monsters print proof waits on his OK for tarot size and title style.

## 2027-01-01 night (dev, not live)
Forecast top tidied; Week/Month ahead tabs (members; Today free); birth rings on the orrery are tappable; journal "Lately" keeps its place and free lines, adds a members "Your last 30 days"; table mentions a card drawn 3+ times in 30 days. Matthew has not yet looked; not approved for main.
