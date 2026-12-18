# Handoff (latest only)

**Claude, Dec 17: unified table step 1 redo, branch ag/unified-table**
Preview: https://ag-unified-table.mystic-dice.pages.dev/table/

Done:
- Wooden drawer: tray, fitted cubbies sized from dimensionsMm, brass pull, glowing handle until first open, wood open/close sounds.
- All 6 tools in cubbies; a tool on the table leaves its cubby empty. Tap a tool in the drawer to place, tap again to put away.
- Any number of tools out: one live deck (playable) + resting deck stacks and dice boxes drawn as 3D props (renderer.setProps).
- Hold (300ms) or drag any prop to move it, clamped to the cloth; drop in the top zone to put it away. Hold on the live deck moves it (gesture 'deck-move').
- Tap a resting deck = make it live. Double-tap a box = knock. Single tap = toast (opening boxes is step 2).
- State saved in localStorage mm_table_tools_v1.

Dec 17 later (Claude):
- Launch line agreed with Matthew: ONE tool at a time (const ONE_TOOL in cards/app.js; flip to false when mixed decks land). Taking a tool out puts the current one back.
- Boxes: real interior (rim, inner walls, sunken floor) + see-through acrylic lid (wood.js floorCanvas/glassCanvas/rimCanvas).
- Tap a box = camera glides in, then the dice page opens over the table in an iframe: `/?set=<id>&embed=1` (index.html hides header, set tabs, shop, footer in .embed). "Table" button closes.
- Routing done: `/` = table, dice page moved to `/dice` (noindex). `?set=` opens that box, `?deck=` / `/cards/` open that deck, first visit = last used box (mmtc-set) else Arcane.
- Card table stops rendering while a box is open. Stats: table = 'cards' sessions; embedded dice page counts only casts/readings/shop (no visit/new/mins).
- LIVE Dec 17 ~10pm: main = test-preview = ag/unified-table = 4257cd1. Photo readings still to be tested by Matthew on live.

Not done / known:
- Depth cut moved off hold; the two-finger-hold cut is NOT implemented yet.
- Switching the live deck gathers its drawn cards.
- Only tested in headless Chromium, not on a phone.
