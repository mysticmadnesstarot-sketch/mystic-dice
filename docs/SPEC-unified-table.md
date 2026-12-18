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
- **The drawer is a literal wooden drawer** (Matthew, after trying step 1): it slides down from the top like a real drawer pulled toward you, in the same procedural wood as the dice boxes, with a front edge and a small pull handle.
- **Inside: cubbies, each cut to the size of the tool it holds**, laid out like a fitted tray. Every tool has its own cubby and is always visible in it, dice boxes included (show the boxes now even before step 2 makes them playable):
  - Decks: Oz & Wonderland Pocket (poker size), Oz & Wonderland (tarot size), 1909 Tarot
  - Dice boxes: Visions of the Arcane, Tarot Dice, Zodiac Dice
  - Later: Celestial tiles, Animal Arcana, other creators' decks (leave room; the drawer can get deeper or scroll)
  - A taken-out tool leaves its cubby empty until it's put back.
- **Take as many tools out as you like.** No limit on how many are on the table at once (load each tool's textures only when it's first taken out; if performance suffers, tell Matthew rather than quietly capping it).
- Drag a tool from its cubby onto the cloth, or tap it to place it in an open spot. Drag it back into its cubby to put it away.
- **Press and hold any tool on the table to pick it up and move it**, deck or dice box alike (a short hold so it doesn't fight with normal gestures like shuffling or tapping a box to focus). It lifts slightly with a shadow, follows the finger, and settles where it's dropped.
- The table remembers what's out (localStorage) and restores it on return.
- First visit with no link: the Pocket deck and the Tarot Dice box are already out.
- Cards drawn from different decks can share the table; each card remembers its deck.

## The first 30 seconds (the bar for everything)
Someone opening this for the first time should think "woah, this is like a free video game" and "I need to remember this." Build every step toward that, not as polish at the end.
- **Instant and alive:** no loading screen, popups or sign-up. The table appears with something already moving (candle flicker, dust drifting in the light).
- **One clear invitation:** the drawer handle glows softly ("Pull me"). Nothing else asks for attention.
- **The drawer opening is the hero moment:** wood slides, a soft thunk as it stops, tools settled in their cubbies.
- **Every touch answers back:** sound on every action (wood knocks, card riffles, dice rattle, lid lifting); on by default, quiet, easy mute in Settings. Haptic taps where the browser allows (Android; iPhone web can't). Things lift with a shadow and land with a small settle.
- **Secrets to find, never explained:** e.g. knock twice on a box lid, flick a card to spin it, jumpers mid-shuffle. Add a few; they're what people talk about.
- **Ask at the peak, not the start:** right after the first reading lands, a soft "Keep your table: add it to your Home Screen." Never on arrival.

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
1. **Table + wooden drawer with cubbies for all six tools** (boxes visible, not playable yet), multiple tools out at once, press-and-hold to move. Deep link `/cards/` → table.
2. **Box object + focus mode** with Tarot Dice only: rendering, physics, cast, settle.
3. **Dice readings + photo** inside focus; then Arcane and Zodiac.
4. **Deep links + swap:** the table becomes `/`; old dice page and `/cards/` redirect into it with the right tool out.

## Done when
- From a fresh phone: open `/`, pull the drawer, drag out the Arcane box, focus, cast, get a reading, close, draw a card from the Pocket deck beside it, all in one place.
- `/?utm_source=qr`, `/?set=zodiac`, `/?box`, `/cards/` and the three SEO pages all land correctly.
- No visible clipping between dice, boxes and cards; no second WebGL context.
