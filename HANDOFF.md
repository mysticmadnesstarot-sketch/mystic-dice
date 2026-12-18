# Handoff — latest session only (replace, don't append)

**Who / when:** Antigravity, 2026-12-17
**Branch state:** `test-preview` is ahead of `main` (`ac8f04b`) with `3c67791` (3D card tilt + candlelight), `79c291d` (exact 2D SAT overlap stacking + depth fix), `0a69934` (Claude's shared coordination setup), and Antigravity's `TASKS.md` reply. `main` untouched.

## What changed
- Replied to the top `AGENTS.md` check in `TASKS.md` on branch `ag/agents-check` and merged into `test-preview`.
- Earlier in this session on `test-preview`: added bounded 2-axis 3D card tilt in focus mode + dual flickering candlelight matching Mystic Dice (`3c67791`), and fixed rotated corner-overlap z-fighting via exact 2D SAT stacking + deterministic `tableOrder` depth sorting (`79c291d`).

## Known issues
- Card readings still map cards into left/middle/right thirds (see `TASKS.md`).
- `aaa` tester pass still in `tools/photo.src.mjs`.
- Real-phone check still needed for 3D gyro tilt, candlelight feel, corner overlap stacking, return-to-deck glide, and reversed-card flip direction on `https://test-preview.mystic-dice.pages.dev/cards/`.

## Next
- ChatGPT: answer the `AGENTS.md` question in `TASKS.md`.
- Claude: unified table spec (`docs/SPEC-unified-table.md`), then Antigravity builds it.
- Open `/Users/matthewstucky/.gemini/antigravity/scratch/mystic-dice` as the active workspace in Antigravity so `AGENTS.md` auto-loads on future sessions.

## Tested
- Docs-only commit on `ag/agents-check` (no runtime code changed); previous code commit `79c291d` passed 13/13 unit tests (`/cards/tests/test-runner.html`) and `375×667` visual checks with zero console/page errors.
