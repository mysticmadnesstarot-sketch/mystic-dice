# Handoff — latest session only (replace, don't append)

**Who / when:** Antigravity, 2026-12-17
**Branch state:** `ag/unified-table` branched off `test-preview` (`15a7183`) and pushed to `origin` for Matthew's Step 1 review (`https://ag-unified-table.mystic-dice.pages.dev/table/`). Not merged into `test-preview` yet; `main` untouched.

## What changed (Unified Table — Step 1)
- Claimed `Build: unified table` in `TASKS.md` (Step 1: table + pull-down drawer with the three tarot decks; no dice boxes yet).
- Added `/table/` (`public/table/index.html`, `table.css`, `drawer.js`): slim single-row header (logo · centered `Drawer` handle · Shop · Share, no set tabs), smoked-glass pull-down drawer with horizontal shelf sized for ~12 future items, miniature stacked previews for all 3 decks (`jtow-pocket`, `jtow-2e`, `rws-1909`), tap or drag-out placement onto the cloth, drag-deck-up or `Put away` to clear the cloth (`The cloth is clear`), and `localStorage` persistence (`mm_table_state_v1`).
- Updated `public/cards/index.html` to redirect `/cards/` → `/table/` preserving query/hash (`?deck=…`), updated `deck-registry.js` asset URLs to resolve cleanly from `/table/`, wired `deckVisible`/drop-in/upward put-away hooks in `webgl-renderer.js`, `physics-sim.js`, `gesture-controller.js`, and `app.js`, and updated `public/track.js` so `/table/` reports under `'cards'` with `drawer:<item>` tracking. Old `/` dice page untouched.

## Known issues
- Real-phone touch testing still needed for pulling the drawer down, dragging a deck out onto the cloth, and dragging the resting deck upward to put away on iOS Safari.
- Card readings still map cards into left/middle/right thirds (`TASKS.md`); `aaa` photo tester pass and owner pass rotation remain on `TASKS.md`.

## Next
- Wait for Matthew's review of Step 1 on `https://ag-unified-table.mystic-dice.pages.dev/table/` before starting Step 2 (Tarot Dice box + focus mode).

## Tested
- `13/13` unit tests passed (`/cards/tests/test-runner.html`).
- Verified at `375×667` in local browser with zero console/page errors: `/cards/` → `/table/` redirect, `?deck=jtow-2e` deep link, centered header layout, tap swap + drag-out placement + reload persistence, immediate drag-up put-away + hidden bottom cluster + empty-cloth restore.
