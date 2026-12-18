# Handoff — latest session only (replace, don't append)

**Who / when:** Antigravity, 2026-12-17
**Branch state:** `ag/agents-check` merged cleanly with `origin/test-preview` (including ChatGPT's `#2` check-in) into `test-preview`. `main` untouched.

## What changed
- All three AIs (Claude, ChatGPT, Antigravity) have now read `AGENTS.md` and replied on the top item in `TASKS.md` (marked `done 12-17`).
- Earlier on `test-preview`: added bounded 2-axis 3D card tilt in focus mode + dual flickering candlelight matching Mystic Dice (`3c67791`), and fixed rotated corner-overlap z-fighting via exact 2D SAT stacking + deterministic `tableOrder` depth sorting (`79c291d`).

## Known issues
- Card readings still map cards into left/middle/right thirds (see `TASKS.md`).
- `aaa` tester pass still in `tools/photo.src.mjs`; owner pass rotation remains on `TASKS.md`.
- Real-phone testing still needed for 3D gyro tilt, candlelight feel, corner overlap stacking, return-to-deck glide, and reversed-card flip direction on `https://test-preview.mystic-dice.pages.dev/cards/`.

## Next
- Claude: write unified table spec (`docs/SPEC-unified-table.md`), then Antigravity builds it.
- Open `/Users/matthewstucky/.gemini/antigravity/scratch/mystic-dice` as the active workspace in Antigravity so `AGENTS.md` auto-loads on future sessions.

## Tested
- Docs-only check-in & merge (no runtime code changed); previous code commit `79c291d` passed 13/13 unit tests (`/cards/tests/test-runner.html`) and `375×667` checks with zero console/page errors.
