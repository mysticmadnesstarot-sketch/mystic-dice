# Spec: the unified table

Owner: Matthew. Spec: Claude, 2026-12-17. Build: best fit Antigravity (anyone may). Follow `/AGENTS.md`.

## Goal
One table instead of separate dice and card pages. A drawer pulls down from the top holding every MMTC tool; drag one onto the cloth to use it. Shared features (readings, daily card, shop row, stats, limits, reminders) are built once for the table, not per tool.

## Decisions (already made)
- **The card engine is the base** (`public/cards/`: renderer, cloth, lighting, gestures). The dice move into it. Don't rebuild the card engine on three.js.
- **Dice keep cannon.js for physics**; only their drawing moves into the card renderer (textured, rounded dice; box floor/walls/rim/lid as meshes). One WebGL context total.
- **Speed over protecting the old pages.** Old pages stay up only until the table replaces them; don't spend effort keeping them in sync.
- **Must keep working:** printed QR inserts (`/?utm_source=qr`), the buyer-message link (`/`), `?set=arcane|tarot|zodiac`, `?box` (photo), the SEO pages (`/divination-dice`, `/tarot-dice`, `/zodiac-dice`, which link into the app), `/cards/`. Each lands on the table with the right tool already out (and a box already in focus where the link was about a box).

## The table
- Full screen cloth as now. Header slims to: logo · drawer handle · Shop · Share. The set tabs go away (the drawer replaces them).
- **Drawer** (pull down from the top, or tap the handle): a row of real-looking items with names:
  - Decks: Oz & Wonderland Pocket, Oz & Wonderland (tarot size), 1909 Tarot
  - Dice boxes: Visions of the Arcane, Tarot Dice, Zodiac Dice
  - Later: Celestial tiles, Animal Arcana, other creators' decks (design the drawer for ~12 items, scrolling)
- Drag an item onto the cloth, or tap it to place it in a sensible spot. Drag it back into the drawer to put it away.
- v1 limit: **one deck + up to two boxes** on the table at once (performance). Placing a second deck swaps the first.
- The table remembers what's out (localStorage) and restores it on return.
- First visit with no link: the Pocket deck and the Tarot Dice box are already out.

## Dice boxes on the table
- A box sits closed on the cloth at real proportion to the cards (box ~ 160 × 125 mm, the Tarot box is 6.3 × 4.9 × 1.8 in).
- **Tap → focus mode:** the camera glides down over the box, the lid lifts away, and it plays exactly like today's dice app: "Tap to start", "Hold your question or intention in mind.", press · swirl · let go, settle, reading, Listen, photo of your own cast, editor to correct a die. Same per-set art (floor, lid, rim), wood, accent color.
- **Close focus** (swipe down or ×): the lid goes back on, the dice stay as cast under the lid; camera returns to the table.
- Port, don't rewrite, the dice logic from `public/index.html`: set definitions (faces, labels, meanings), cast physics, settle detection, `place()`/cast-to-text, reading request, photo flow, limits UI. Move non-drawing logic into modules under `public/table/dice/` so it's testable.

## Shared layer (built once)
- **Readings:** one reading sheet for any tool (question box, Read as / spread, Read button, Listen, readings-left line, locked state with why + when it returns). Dice send `set: arcane|tarot|zodiac`, cards send `set: cards` (contract unchanged).
- **Shop row** under readings and meanings, led by whatever tool is in use.
- **Stats:** keep current event names (`cast:<set>`, `draw:<deck>`, `reading`, `cardReading`, `shop:<product>`, `new`, `back`, `mins`); add `drawer:<item>` when something is taken out.
- **Owner unlock, limits, "Something off? Email us"** move to the table's Settings.

## Performance
- Target: smooth on an iPhone 11-class phone. Physics for a box only runs while it's in focus or its dice are moving. Load each item's textures only when it's first taken out of the drawer.

## Build order (each step is pushable to its own preview for Matthew to try)
1. **Table + drawer with the three decks** (no dice yet). Deep link `/cards/` → table.
2. **Box object + focus mode** with Tarot Dice only: rendering, physics, cast, settle.
3. **Dice readings + photo** inside focus; then Arcane and Zodiac.
4. **Deep links + swap:** the table becomes `/`; old dice page and `/cards/` redirect into it with the right tool out.

## Done when
- From a fresh phone: open `/`, pull the drawer, drag out the Arcane box, focus, cast, get a reading, close, draw a card from the Pocket deck beside it, all in one place.
- `/?utm_source=qr`, `/?set=zodiac`, `/?box`, `/cards/` and the three SEO pages all land correctly.
- No visible clipping between dice, boxes and cards; no second WebGL context.
