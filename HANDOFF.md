# Mystic Dice casting box: developer handoff

Brief for another AI assistant taking over development. Read all of it before changing anything.

## What it is
A free web app: a 3D virtual version of Mystic Madness Tarot Co. divination dice and casting boxes. You press, swirl and release to throw the dice, and it gives an AI reading in the brand's voice.
- Live: https://cast.mysticmadnesstarot.com (Cloudflare Pages project `mystic-dice`, production branch `main`)
- Dev: https://test-preview.mystic-dice.pages.dev (branch `test-preview`). The dev site has NO API keys or KV, so its AI and photo features fall back or show errors. Test AI on live.
- Repo: https://github.com/mysticmadnesstarot-sketch/mystic-dice

## Ground rules from the owner (Matthew)
- **Never push to `main` (live) without Matthew's explicit "push".** Pushing to `test-preview` for testing is fine.
- Never ask for, paste or handle API keys. Keys live only in Cloudflare secrets.
- Keep replies short. He works from phone screenshots and is a UX designer, so visual detail matters.
- The email opt-in checkbox stays unticked by default.
- Before promoting the site, remove the "aaa" tester pass (see below).

## Files
- `public/index.html`: the whole client in one file (three.js r128 and cannon.js 0.6.2 from a CDN). It holds the UI, physics, reading layout, annotations, voice, the photo flow and the set profiles. **This is the file you'll edit most.**
- `public/assets.js`: Arcane set art as data URIs (`window.MMTC_ART`).
- `public/tarot/`: Tarot set art: `<face>.svg` (40 face icons), `floor.png` (sun and moon floor), `lid.png` (As Above So Below lid), `sun.png` (loading emblem), `rim-right.png` (right rim trim).
- `public/manifest.webmanifest` and icons: Home Screen app (short name "Mystic Dice").
- `netlify/functions/reading.mjs`: AI reading endpoint source (Anthropic API, model claude-haiku-5-5). It holds the reading guides `ARCANE_HEAD`, `TAROT_HEAD`, `GUIDE_TAIL`, a library fallback, and the daily limit (3 per visitor; unlimited on test-preview or with the aaa pass).
- `netlify/functions/voice.mjs`: Google TTS voice (en-GB-Chirp3-HD-Gacrux, speakingRate 0.84).
- `tools/photo.src.mjs`: photo reading. A Sonnet vision model finds the dice in a photo of a real cast and returns faces and positions. It has a separate prompt per set (`photoPrompt` for Arcane, `tarotPrompt` for Tarot), orientation logic, 10 photos a day, and stores emails in KV.
- `tools/emails.src.mjs`: `/api/emails?key=EXPORT_KEY` returns the email list as CSV.
- `tools/cf.py`: **generates `functions/api/*.js`** (Cloudflare Pages Functions) from the files above. Run `python3 tools/cf.py` after editing any function, and commit both the source and the generated files. It shims `Netlify.env` and `getStore` onto the KV binding `STORE`.

Cloudflare settings: secrets `ANTHROPIC_API_KEY` and `GOOGLE_TTS_KEY`, KV namespace bound as `STORE`, compatibility date 2026-12-01. Optional secrets: `EXPORT_KEY`, `PHOTO_MODEL`, `PHOTOS_PER_DAY`, `AI_READINGS_PER_DAY`.

## Deploy
```
python3 tools/cf.py                          # only if a function changed
git add -A && git commit -m "..."
git push -f origin main:test-preview         # dev
git push origin main                         # live: ONLY after Matthew says push
```
Cloudflare builds in about a minute. Phones cache aggressively, so close the tab and reopen it to see a new version.

## How the client works (public/index.html)
- **Sets/profiles:** `SETID` comes from `?set=arcane|tarot` (remembered in localStorage `mmtc-set`). `ARCANE_SET` and `TAROT_SET` define the dice (`faces` with label, key and meaning). `TAROT` is a boolean used for set-specific art: floor, walls, rim, lid (`ART.howFrame`), loading emblem and photo prompt. Colors per set are CSS variables: `:root{--accent,--accentDeep,--onAccent}`, with an override in `:root.tarot{...}` (gold). **Adding Celestial = a new dice set, a `:root.celestial{}` color block, art, a tab in the header, a reading guide head in reading.mjs and a photo prompt.**
- **Arcane:** 6 word dice and 4 green symbol dice. Box floor with a center circle (Eye of Horus, serpent) and grid lines.
- **Tarot:** 10 natural wood dice: 5 Major dice, 2 pip dice (odd/even, dots, Ten is a circle with a dot), 1 court die, 2 suit dice. Faces come from the laser jig layouts and are listed in `TAROT_SET`. A pip or court that lands beside a suit forms a card (`tarotCards()`, e.g. "Six of Cups").
- **Reading:** `settle()` reads the top faces and zones. `castText()` and `buildSections()` build the payload, POST to `/api/reading`, and the result is shown with hand-drawn circles and notes on the box.
- **Start flow:** the lid shows over an empty box with a "Tap to start" shimmer (heartbeat rhythm, `@keyframes tts`). A tap shows the waiting dice pattern (`PATS`/`GREEN`, 5 patterns) and the `#cue` directions. Grabbing hides them. Reset goes back to the lid.
- **Set switch:** on click, the page snapshots the box (`window.__snapBox`) into sessionStorage. On the new page, an early inline script inside `#fig` lays that picture over the box (`#swapOld`). Both boxes then slide as one strip using the CSS `translate` property, and the header tab underline follows.
- **Photo card** (`#real`): email, then photo, then the server places the dice, then the normal reading. The "Turn to match your box" button rotates the result. Daily count is shown under the button.
- **Tester pass:** typing `aaa` as the email skips the photo limit and the AI reading limit, and shows a green trace log under the photo button. **Remove before promoting** (client `ok()`/trace code, `tester` in photo.src.mjs, and `pass`/`tester` in reading.mjs).

## After every edit to index.html
Check that the inline scripts still parse:
```
node -e "const h=require('fs').readFileSync('public/index.html','utf8');[...h.matchAll(/<script(?![^>]*src)[^>]*>([\s\S]*?)<\/script>/g)].forEach(m=>new Function(m[1]));console.log('ok')"
```
(The original working copy lived outside the repo with private reading-library blocks stripped on sync. Edit `public/index.html` directly from now on.)

## Open items
- Tarot AI reading and Tarot photo reading need real-world testing on live.
- Remove aaa before promoting.
- Ideas not built: a box-only listing link on the photo card, a saved readings journal, a paid set unlock, the Celestial set, the Matt Hughes art box, rim art for the other Tarot sides, and moving "Add to Home Screen" closer to the box.
