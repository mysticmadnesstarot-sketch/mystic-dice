# Handoff · Antigravity · 2026-12-26

Dev-only on `test-preview` (`main` untouched). Awaiting Matthew's review/phone QA before any live push.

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
