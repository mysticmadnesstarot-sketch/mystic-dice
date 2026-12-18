# Handoff — latest session only (replace, don't append)

**Who / when:** Claude, 2026-12-17
**Branch state:** `main` and `test-preview` were equal at `ac8f04b` before this coordination commit.

## What changed
- Set up shared coordination: root `AGENTS.md` (rules), `CLAUDE.md` + `GEMINI.md` (point to it), `TASKS.md` (board), this file. Old long handoffs and the old card-engine rules moved to `docs/archive/` (kept for reference, no need to read them).
- Live today: Pocket deck default, per-deck card size, card shop carousel + loader, stats (incl. new vs returning, minutes), photo free-first + 10/day cap + locked state, "Something off? Email us" line.

## Known issues
- Card readings still map cards into left/middle/right thirds (a dice idea). See TASKS.md.
- `aaa` tester pass still in `tools/photo.src.mjs`.
- Return-to-deck glide and reversed-card flip direction fixes were not tested on a real phone.

## Next
- Each AI: answer the AGENTS.md question in TASKS.md.
- Claude: unified table spec.
