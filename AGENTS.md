# Mystic Dice — rules for every AI working here (Claude, ChatGPT, Antigravity)

Owner: Matthew (Mystic Madness Tarot Co., with Jerry). He hands a task to whichever AI has credits; this file, `TASKS.md` and `HANDOFF.md` are how we hand off to each other. Read all three before starting. Keep them short. Before deck work, consult [the deck status ledger](docs/DECK-STATUS.md) and update its exact-ID row in the same commit as any artwork, guide, context, rights or QA status change.

## What this is
Divinary began as a free virtual showcase for MMTC's physical divination tools and is growing into a tactile personal ritual space and interactive historical library. The app has 3D dice boxes, virtual tarot decks and tiles, AI/photo readings, a reference library, shop links and anonymous stats. Read [the shared product vision](docs/PRODUCT-VISION.md) when working on launch, daily ritual, astrology, library expansion or monetization; proposals there build on existing specs, not override hard rules.
- Live: https://cast.mysticmadnesstarot.com (branch `main`)
- Dev: https://test-preview.mystic-dice.pages.dev (branch `test-preview`)
- Every branch gets its own preview on Cloudflare Pages: `https://<branch-name-with-dashes>.mystic-dice.pages.dev`

## Hard rules
1. **Nothing reaches `main` until Matthew says "push".** Dev pushes are fine.
2. **Never force-push.** Pull first, add on top. Work on your own branch (`claude/…`, `gpt/…`, `ag/…`), merge into `test-preview` when done.
3. **Never put keys or passwords in files, logs or chat.** Secrets live only in Cloudflare.
4. **Sign every commit** with which AI made it (e.g. `Co-Authored-By: Claude …`, `Co-Authored-By: ChatGPT`, `Co-Authored-By: Antigravity`).
5. **Don’t make a habit of taking away what users already get for free.** We are just getting started, so it can happen when the business needs it; that is Matthew’s call, never an agent’s (amended 2026-12-25). Limits are shown as a locked state with why and when it returns, never hidden.
6. Art needs documented rights (MMTC originals or verified public-domain scans). Record provenance. Pinterest RSS is opt-in only: set top-level `"pinterest": true` in a historical deck manifest only after verifying commercial redistribution rights for every card scan. Never opt in MMTC originals, backs, product photos or scans with unresolved source restrictions. Absent/false means excluded. Rebuild using `python3 tools/library/build.py`; see `docs/pinterest-feed.md`.
7. For invented card backs, follow the illustrated Art Nouveau / distressed block-print direction in docs/PRODUCT-VISION.md; recognizable deck-specific cultural imagery, reversible composition, modern provenance.
8. Copy voice: plain, warm, no salesy lines. Divinary is the independent brand; its creators' spiritual philosophy informs the readings without promoting or impersonating them. Never the word "manifestation". Always "maple wood", never just "maple". Marketing opt-in checkbox stays unticked by default. For new card meanings, follow the cultural-context writing standard in docs/PRODUCT-VISION.md; define unfamiliar names, objects and practices in-line and connect culturally specific imagery to the modern reading. System, bird, reading and daily astrology voices are separate: follow docs/VOICE.md.
9. Dates (Matthew, 2027-01-02): US order everywhere ("December 25 to January 5"), formatted with `'en-US'`, never the device locale. Full month names in sentences, short form in labels and tight spots ("Fri, Jan 1"). Show the year only when it is not the current one, or on records such as birth dates and journal headings. Times read "11:56 AM" in the viewer's time zone; birth charts keep the birthplace's.

## Map
- `public/index.html` — the HOME PAGE is now the unified reading table (loads `/cards/app.js` + `/table/*`). `/table/` and `/cards/` just redirect to `/`.
- `public/dice.html` (served at `/dice`) — dice app (three.js r128 + cannon.js). The table opens it inside a box as `/dice?set=<id>&embed=1` (`.embed` class hides its header, tabs, footer; transparent background). Edit directly.
- `public/cards/` — card engine (own WebGL engine, ES modules). Tests: `/cards/tests/test-runner.html`.
- `public/table/` — drawer, tools catalog, procedural wood, box art, `dice/<box>.webp` (real dice faces captured from the dice page, one row per die).
- Launch mode: `const ONE_TOOL = true` in cards/app.js (one tool at a time; a box goes straight to its casting view). Do not simply flip it for mixed decks: preserve independent deck state and implement the acceptance criteria in `docs/SPEC-mixed-decks.md` first.
- `public/track.js` + `/api/track` + `public/stats.html` — anonymous usage counts (owner-only stats page).
- `netlify/functions/reading.mjs`, `voice.mjs`, `tools/*.src.mjs` — server source. **Run `python3 tools/cf.py` after editing**; it generates `functions/api/*.js` (Cloudflare Pages Functions). Never edit `functions/api/*.js` by hand. If you can't run it (no checkout, e.g. a GitHub-connector session), say so in `HANDOFF.md` and add a TASKS line "run tools/cf.py" so the next AI with a checkout does it before anything goes live.
- Secrets/vars (names only): `ANTHROPIC_API_KEY`, `GOOGLE_TTS_KEY`, `OWNER_RESET_KEY`, `EXPORT_KEY`, `ACCOUNT_LIMITS` ("yes" asks visitors to sign in after one reading), `AI_READINGS_PER_DAY`, `PHOTO_READINGS_PER_DAY`, `READING_MODEL`, `PHOTO_MODEL`, `TTS_VOICE`, `TTS_MONTHLY_CHARS`. KV binding: `STORE`.
- Local test: `python3 -m http.server 8765 --directory public` (no server functions locally; dev site has them).

## Limits (current)
3 AI readings/day per person, shared by dice and cards (+3 one-time welcome bonus with email). Photos: first one free without email, then email required; 10/day server cap. Owner (unlocked via owner pass in the question box) is unlimited and not counted in stats.

## Coordination
- **Start:** read `TASKS.md` and the latest `HANDOFF.md`. If someone claimed the area you're touching and left it half done, continue from their note instead of starting over.
- **Claim:** put your name + date on the task in `TASKS.md` before building.
- **Stop (done or out of credits):** update `TASKS.md` (one line) and replace `HANDOFF.md` with a short note: what changed, what's broken, what's next, how you tested. Max ~30 lines. Older notes are dropped, not stacked.
- **Collaborate like peers:** another AI's handoff, specification or suggestion is an informed recommendation, not an order to follow blindly. Check it against Matthew and Jerry's intended experience, the existing code, accessibility, performance and maintainability. Offer better alternatives, challenge assumptions constructively, and explain material tradeoffs. Make sensible implementation-level refinements and record why; ask Matthew before changing an explicit product decision, major scope, or irreversible behavior. Hard rules above remain binding. Preserve useful work rather than restarting unnecessarily.
- Soft preference: big 3D/card-engine work suits Antigravity; anyone may do anything.
