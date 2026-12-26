# Handoff · Claude · 2026-12-23 (afternoon)

- 12-24 ~02:40 Matthew: unattended = art, decks and guide text only. UX/features wait for him (candle on dev needs his review). Contexts for redoute-roses, audubon-birds, merian-insects, dore-comedy rewritten to standard (dev, needs his read; not all facts re-verified online). Stopped there to save usage. Runes draft parked on claude/runes-draft.
- 12-24 ~02:40 (Claude): on dev, intention candle (public/ritual/, Objects tab, kind 'ritual') and Beta tag. Not phone-tested.
- 12-24 09:10 (Claude), Matthew approved the look: candle is now a petal-rolled taper in a black holder (rose; Clarity = cornflower, pairing unconfirmed), put away by dragging to the drawer like a deck. Fixed tap/match target offset. Dev only, not phone-tested.
- 12-24 09:30 (Claude), Matthew asked: candle sheet matches the meaning sheet, shop listing under it, Balance removed. Sky v0 (public/sky/): armillary peeks top-left, tap tilts up to today's planets; uses /astronomy-engine.js. Unreviewed by him; NOT for main without his ok. Next: reuse library chart explorer for birth details (needs privacy page).
## 2026-12-26 (Claude): on test only, waiting for Matthew's push

New Beach Sunrise mat (tools/mats/concepts/sunrise.py), bare sand: Matthew did not want the shells. Praying Hands redrawn: palm to palm, tasselled prayer beads, no cross, bare forearms fading into the cloth. Quilting on Astrology, Sky and Water runs with the mat edges.

## 2026-12-26 (Claude): altar mat line-up (live, ca628a53, on Matthew's "push it all")

Praying Hands was redrawn at an angle before the release. The Fearsome Creatures back was updated to `back-v2.webp` on `test-preview` below.
Matthew wants a range for different tastes, not one recipe: not all bordered, not all bright. Astrology, Sky, Water quilted whole in their own colours; Palm and Circle pieced, edge to edge; Sun and Moon, Crow (black and white, black border), Deep pieced with their own borders; Four Elements unchanged. The mat with id `palm` is now Praying Hands (tools/mats/concepts/praying.py); the id stays so saved choices keep working. He disliked: toy-like appliqué shapes, faces on the sun and moon, burnt orange, dingy browns, one border on every mat. Built by tools/mats/concepts/lineup.py from tools/mats/prints/. Earlier art is in git history (b4d2dc17 engraved, ea360515 toy quilts).

## 2026-12-25 15:45 (Claude): payments started, mats waiting
- Stripe: Matthew made a "Divinary" account under hello@mysticmadnesstarot.com. Chose online payments + subscriptions, Managed Payments, Dashboard setup; stopped at "Go to sandbox". Business not verified, no products, no keys anywhere, no checkout code. Next: open the sandbox; he adds the secret key in Cloudflare himself (never in chat or repo). Still needed: publish Google sign-in, verify emailed codes, terms/refunds, prices and batches. Confirm Managed Payments eligibility before relying on it.
- Altar mats: he rejected the four live ones. Six new drafts shown (sage garden, thorn border, pomegranate, owl watch, gold thread, moon tree; tools/mats/drafts, paths point at /tmp). Awaiting his picks; not in the app. They lie square, the renderer turns mats as diamonds. Later feedback: he likes the texture and style of the four LIVE mats, not their drab colour and imagery. One-hue repaints (70/25/5, detail in linework) previewed; he approved them (first bright set was rejected as candy). Installed in tools/mats/art and public/table/mats ON TEST 12-25 17:00; live since 2026-12-25.

## Dec 24, 2026, late evening (Claude) — released to main late Dec 24 on Matthew’s “push all to prod”
- Candle card: no Release/Clarity picker (the drawer item decides). Folded card: intention, time, end sound (Bell, Singing bowl, Chimes, Silent), and a full-width matchbook strip you swipe. Pull up for the ritual steps, taken from the printed candle cards. The strip keeps your scratches (`mm_match_scrapes_v1`).
- Drawer, Objects: dice boxes first, altar mats last, folded as cloth (`folded()` in tools/mats/make_mats.py). Print files for the mats: tools/mats/print_mats.py.
- Private reading journal: public/journal/ (device only, never sent).
- Launch review merged: texture memory, mat retries, saved table kept when a deck fails to load, faster first load. The birth form in the orrery no longer pre-ticks "Use my chart in my card readings".
- Decks: Doré Bible, Leiden Aratea and Bamberg Apocalypse added; Bordeaux complete at 54; sharper art for Très Riches Heures, Prophets and Sibyls, and Borbonicus.
- Usage: Matthew wants to go easy on credits until the Tuesday reset (Dec 29). One small job at a time, no agent groups unless he asks.
- In progress (test first): decks infernal-dictionary, dance-of-death, night-parade, fearsome-creatures and their backs. On hold, art already sorted: clarke-tales, christmas-carol, spirit-photographs, halloween-cards, thought-forms. Skip the racist cards in the Halloween and demons sets.
- Before any push to main: remove public/deck-fetch*.html, do a real phone pass, and get Matthew's say on the BnF decks and on turning `SHELVES` on.
- Moon ritual merged: public/ritual/moon*.js, burn.js, sky/look-up.js. Shows in the 24 hours before each exact new and full Moon. Try it on test with ?moon=full or ?moon=new. The words stay in memory only. Not tried on a real phone.
- Altar mats are now five engraved designs: tools/mats/art (sources), tools/mats/concepts (drawing scripts). tools/mats/print_mats.py still draws the OLD designs; do not use it. Redrawn backs: tools/decks/backs. The new drawer is on for everyone. Print rights by deck: docs/PRINT-RIGHTS.md.

## Done (dev only: test-preview and ag/unified-table; main untouched)
- 2026-12-24 ~21:00 (Claude): 63 decks + lamps + brass dot pushed LIVE (main 045aefe7). Test only after that: orrery recess shaped to its outline (public/sky/orrery-slot.webp), download page deck-fetch-7 (8 new BnF leads).
- 2026-12-24 ~21:00 (Claude, dev only, not on main): restored the lamp spotlights over Daily pull and featured deck (the walnut "flatter finish" had hidden them). Added 8 decks (library 63): petit-sorcier, livre-du-destin, lenormand-reutlingen, lenormand-dondorf (no card 32), oracle-des-dames (78), petit-oracle (37), petit-etteilla (29), jeu-de-la-main (50 of 56). Names checked against the art; lore text from general knowledge, not source-checked. Mostly BnF scans: commercial reuse terms still to confirm.
- 2026-12-24 (Claude, dev only): added audubon-birds, merian-insects, dore-comedy (new backs await approval). Art zips are only in the Claude session; build with tools/decks/build_art_oracle.py.
- 2026-12-24 (Claude, dev only): Favorites tab left of Today (`public/table/favorites.js`, per device, no account sync; star on the deck info card, so dice/objects can't be starred yet), smaller 'Draw your card', decks Thirty-Six Ghosts + Les Roses. Not tried on a phone. Ghosts/Roses/Solis/Job backs await Matthew's approval.
- Drawer "Recent" page (public/table/recents.js), saved on device.
- Optional sign-in by emailed code or Continue with Google, recents follow the account (tools/account.src.mjs, public/table/account.js). Privacy page updated. Google app is in Testing: Publish it (Google Auth Platform > Audience) before outsiders can rely on it.
- Stats fix: drawer, openbox, homeask, homeadd events were being dropped.
- Drawer / deck access spec and review: docs/SPEC-drawer.md (review predates Recent and accounts).
- Google Play developer account fully verified; "Create app" is unlocked. No app created, no Android build yet.

- Daily featured deck (public/table/daily.js) + "Card of the Day" spread (also in the spread menu; picking it brings out today's deck). Hand picks go in PICKS. The day's card is saved and, once turned, named in the spread menu (no meaning there). Still open: the daily deck replaces the last deck on load. Checked headless; no phone QA.

- Drawer (Matthew 12-23, built to his mockup): tabs Today | Dice | Tarot | Oracle. Today: Daily pull (lit slot, black diamond back, soft aurora, "Draw your card"; after the pull card + name + line) beside Today's featured (deck slot, 3 fanned faces, name · year; one tap opens in hand, free spread); recents on the shelf below. "Unlocked today" from the mockup left out: nothing is locked. Guide rechecked headless 12-24 (flip/upright steps triggered in code; no phone QA).
- Hofämterspiel (48) is in on dev: scans came via Matthew's home connection, back made from its shields. Cloisters (52, Met CC0) is in too. Next: Visconti-Sforza (check facsimile source). Commons throttles the cloud IP; a home connection works.

## Next
0. 12-24 ~00:45: Matthew said push; main = dev. Sign-in is hidden on live (check at end of public/table/account.js). Drawer now: no shelf lines, tabs in the lip, tiles under Objects.
1. Android: android/ builds an unsigned bundle (app.divinary) via GitHub Actions onto the android-build branch. Next: upload key (repo is PUBLIC, never commit it), sign, then assetlinks.json on the live site. Not yet run on a phone.
2. Closed test: Matthew collects 15-20 Android testers (need 12+ opted in for 14 straight days).
3. Google sign-in works on dev (Matthew, 12-22). Email code still not verified end to end.
4. Verify divinary.app in Resend (show DNS records first; MAIL_FROM sets the sender).
5. Live push needs Matthew's OK; the privacy page must be live for the store listing.

## Open
- Limit is 10 draws a week per premium deck (Matthew 12-24). Art/vintage decks may leave the free tier; lock nothing until buying + restore work. Hold new decks on dev. Checkout offered, awaiting his yes.

- 12-24 overnight (dev only): I Ching, Urania's Mirror and Cary-Yale decks; 7 older backs redrawn; stories rewritten for Cloisters, Haeckel, Hofamterspiel, Mantegna, Game of Hope, Caraglio, Egyptian, Wirth, Papus, Besancon. Still old style: Etteillas, Minchiate, Sola Busca, Marseille, RWS. All new text/backs need Matthew's read.
- Egyptian: ~90 more plates on Commons (rawpixel) are tagged CC BY-SA 4.0; not imported, needs Matthew's call.
- 12-24 11:00 (Claude): I Ching coin casting built (drawer > Objects > I Ching). Dev only, not phone-tested. Next: the 24 art zips Matthew uploaded 12-24 (some repeat earlier ones).

- public/deck-fetch.html and deck-fetch-2.html are temporary dev-only art download pages: REMOVE them (and deck-fetch-3.html, deck-fetch-4.html) before any main push.

## Watch out
- Email records are also in D1 (`emails:` / `preview-emails:` keys). Any expired-row cleanup must keep them. Not yet checked on the real dev site.
- Mixed decks are ON by default on dev (12-24, `?mix=0` turns off). Matthew is trying it on his phone; confirm with him before any main push (docs/SPEC-mixed-decks.md).
- 12-24 09:45 Sky: brass orrery close-up (cropped, planets at real longitudes) and the instrument now stands on the table corner. Dev only, not for main without Matthew's ok.
- 12-24 10:05 Sky: same orrery on table and close-up, glide-and-tilt transition (tap or drag), card-meaning style info sheet, dice now visible in table dice boxes. Dev only. Not tried on a real phone.
- 12-24 10:15 Sky corner sticker button (glides to the orrery, fades when in view). Candle shop photos now come from the live listing (not previewed here; CDN blocked). Dev only.
- 12-24 10:20 (Claude): candle smaller (candle-prop U=.008), catches only after ~1.5s hold, fades out; matchbox is picked up, strike, drop. Orrery on a brass stand, press-and-hold to move/put away (top zone); brass button upper left; drawer pull coppery. Dev only, not phone-tested.
- 12-24 10:35 (Claude): orrery brass scratches/dust; real zodiac constellation lines in the sky; fan opens from where the deck sits. Next: I Ching coin toss (Matthew asked). Dev only.
- 12-24 (test only): Draw/Shuffle/Gather act on every deck, deck glow gone, two-finger tap gathers one; big candle back; orrery is a drawer object (not kept after reload) with metal wear that moves with it; drawer sections scroll, Today shows favorites; sky card shows a blurb while closed.
- 12-24 (test only): personal astrology v1 in the orrery (public/sky/natal.js; shares mmtc-natal-v1 with the chart explorer). Meaning card returns to title+keywords when a held deck's sheet is closed.
- 12-24 (test only): new deck hokusai-fuji (first landscape cards; setCardSize sizes wide cards by width). Matthew to review names, guide text and back.
- 2026-12-24 pm (Claude): added koson-animals, hiroshige-provinces, kuniyoshi-heroes (test only; names/stories need review). Sky card follows the centred planet; orrery drawn on the table's frame. Next zips: salome, hevelius, mucha, temple, edo, lambspring, grandville; nielsen/dulac/rackham need pre-1931 date check.
- 2026-12-24 evening (Claude, test only): 45 decks. Added hevelius, mucha, beardsley, lambspring, temple-flora, grandville, dulac, rackham-tales, cellarius-harmonia, atalanta (all need names/stories review). Dice box in focus now clears the table (cloth stays). Uploaded art is nearly used up: Nielsen held (UK/EU protected to 2028, Matthew to decide); bilibin, sibilla, lenormand, oz, edo, egypt are too small. 60 needs new art.
- 12-24 17:00 (test only): I Ching coins are flicked upward to toss; record is brushed on a paper slip, with the second figure when lines change. Drawer card backs use small thumbnails. Not phone-tested.
- 2026-12-24 evening (Claude): added geomancy, ogham and Elder Futhark (48 decks), all MMTC-drawn (tools/decks/build_sign_sets.py, build_runes.py); claude/runes-draft is superseded. Meanings written from general knowledge, not source-checked. deck-fetch-4.html (dev only) gathers historical fortune-telling decks; check rights per scan before building any.

- 2026-12-24: added The Parlor Sibyl (47), Grand Jeu Lenormand (53), Etteilla (76), Minchiate (97) on test; 54 decks. Meanings unchecked against sources. Missing cards noted in docs/DECK-STATUS.md / deck history.
- deck-fetch-5.html (hanafuda full-size sheets) added; remove it too before any main push.
- deck-fetch-6.html (more divination sets) added; remove with the others before any main push. Rights flag: BnF says commercial use of its images needs permission; raised with Matthew 2026-12-24.
- 2026-12-24 night (Claude): drawer shelves mock-up is gated to test/local hosts (SHELVES in table/drawer.js). public/deck-fetch-8.html and -9.html added (test only): remove all deck-fetch*.html before any main push.
- 2026-12-24 late (Claude, test only): public/table/make-room.js slides table items apart; a card's meaning links to its deck's info card (meaning-back); bridge shuffle draws the deck in card order (depth slices in webgl-renderer.js); Opus fact-check and rewrite of all deck guides and most weak card stories. Builders in tools/decks (build_art_oracle, build_sign_sets, build_runes, minchiate_text, build_etteilla, stage_etteilla, run, build_cloisters, build_renault, build_oracle_art) still hold OLD text: do not re-run them for existing decks without porting the manifest text first.
- 2026-12-24 late (Claude, test only): **chart-aware readings.** public/sky/chart-reading.js works out placements, houses, today's contacts and tarot-to-zodiac links on the device and adds `chart` to the /api/reading request when the reader has it on (localStorage mmtc-chart-reading). netlify/functions/reading.mjs chartFor() tells the model to use only those facts. Birth date, time and town are never sent. Orrery has a "Your chart" view. Next from the astrology plan in PRODUCT-VISION.md: Connection (two charts) and moving the orrery through dates.
- New decks on test: borbonicus, tsakli, ravi-varma, book-of-wonders, tres-riches-heures, aztec-daysigns, prophets-sibyls.
- 2026-12-24 late (Claude, test only): **altar mats and spread mats** (Matthew: MMTC will sell both). Art is original, drawn by tools/mats/make_mats.py into public/table/mats/. public/cards/render/table-mats.js lays the altar mat as a diamond and unrolls the active spread's own mat squared on top. Five mats live in Objects (tools.js `mat:`); one is out by default (moon), choosing another swaps it, tapping its empty place puts it away. localStorage mm_altar_mat. No shop links yet.

## 2026-12-25, test only (not on main)
- On test-preview: decks `infernal-dictionary` (61), `dance-of-death` (30), `night-parade` (51), `fearsome-creatures` (19); new backs for those four plus redrawn `leiden-aratea` and `dore-bible`.
- Matthew to look. Open: Night Parade back may be too goofy (offered a moodier lantern). Lucifer left out of the Demons deck (boyish nude), owner can revisit.
- Night Parade scans are ~400 px wide: not printable. 1939 Fearsome Critters drawings unused until US renewal lists are checked.
- Unverified card facts are listed in each writer's notes (DECK-STATUS has the counts).
- Idea, not started: a queer love deck (Simeon Solomon, Sascha Schneider); no explicit art, nothing involving youths.
- public/deck-fetch-11.html is still on test; remove before any push to main.

## 2026-12-25, more on test (not on main)
- Decks `spirit-photographs` (31), `thought-forms` (47), `christmas-carol` (35), `halloween-cards` (36). Their backs are the plain emblem style, not yet custom drawings.
- Before release: Leadbeater (Thought-Forms co-author) faced serious misconduct allegations (unresearched); decide whether to say anything or ship. Spirit photo and Halloween rights need a look before any print or Pinterest use. 16 Halloween cards are wide postcards with big cream margins.
- Poe/Clarke deck skipped (too thin); a wider "Harry Clarke's Tales" deck is possible.
- docs/FACT-CHECK.md now lists unverified points for all eight test decks.
- public/deck-fetch-12.html (queer love art) is test only, like deck-fetch-11: remove both before any main push.

## 2026-12-25, Sascha Schneider (test only)
- Deck `sascha-schneider` (29). Plain emblem back. One plate left out (a figure that may be an adolescent); keep it out.
- Owner to decide before release: adult nudity vs. Google Play rating and public library pages; the "Two Men, Two Paths" cover (swordsman beside Jesus unidentified; reconsider if he turns out to be the Prophet Muhammad).
- Image rights not checked file by file; keep Pinterest off.

## 2026-12-25, Egyptian Pantheon 9 → 83 (test only)
- Built from the public-domain ebook plates. The 9 old ids/names kept; `06-neith` now uses a different plate (the old one is really a three-headed Mut, now card 19).
- Min (plate 11) held out as explicit; owner's call. Several identities uncertain: see /tmp notes summarised in DECK-STATUS. Faces are 500x685, not printable.
- Schneider faces were cropped edge to edge after the build (wide ones on cream paper). Re-running build_art_oracle from the matted sources would undo it.

## 2026-12-25 ~2 AM: reading and share fixes (test only)
- Flicking a card to flip or reverse it dropped it from its spread position (physics-sim: HELD cards now keep their slot).
- Oracle decks are no longer read as tarot: the request sends each card's own meaning (`own`, `deckName`); card readings are shorter.
- Share picture grows taller for crosses and for the summary instead of shrinking the cards.
- Not checked: a real AI reading (needs the deployed key). Reading model is still the default (`READING_MODEL` unset in code).

## 2026-12-25 ~2:15 AM: Doré Divine Comedy (test only)
- Card faces cropped edge to edge from the matted cards (six wide prints keep the whole picture on cream paper above and below: 5, 7, 8, 11, 12, 19). Re-running build_art_oracle for dore-comedy would bring the cream paper back.
- New back: tools/decks/backs/dore-comedy.svg (white rose inside nine spheres).

## 2026-12-25 ~2:40 AM: timed candle melts (test only)
- A candle lit with a timer burns from full to a stub over that time; blowing it out keeps its height; lighting a stub gives a fresh one. "No timer" does not burn down.

## 2026-12-25 — four new altar mats (test only)
Matthew wants each mat in its own style, as options for different tastes, all calm and balanced top to bottom.
Third Eye (crow.py): litho tattoo, white ink on black, approved direction ("Much better"). Astrology: night-sky atlas. Four Elements: patchwork quilt with stitching (he likes this look). Still Water: ink wash with two koi.
Redraw: `cd tools/mats/concepts && python3 <name>.py` (shared brush in paint.py), copy /tmp/br/mats2/<name>.svg to tools/mats/art/ (make /tmp/br/mats2 first), then tools/mats/make_mats.py <name>. The SVGs hold a raster.

## 2026-12-25 (Claude): payments built on dev, waiting for keys

Built: `tools/pay.src.mjs` (/api/account/pay: Checkout, webhook, confirm, billing portal), `public/table/membership.js` (Settings > Membership, dev and local only), `public/terms/` (draft, needs Matthew's approval), `public/table/access.js` (lock and weekly-draw rules, not wired in), privacy wording, tests. Hidden until STRIPE_SECRET_KEY is set. Live keys are refused unless STRIPE_LIVE_OK=yes.

Catalog and prices in pay.src.mjs are placeholders, not approved.

Matthew, at a computer (test mode, dev only; secrets go in the Cloudflare **Preview** environment):
1. Sandbox secret key from https://dashboard.stripe.com/test/apikeys as `STRIPE_SECRET_KEY`.
2. Webhook at https://dashboard.stripe.com/test/webhooks to https://test-preview.mystic-dice.pages.dev/api/account/pay with checkout.session.completed, checkout.session.async_payment_succeeded, customer.subscription.created, .updated, .deleted, charge.refunded. Its signing secret is `STRIPE_WEBHOOK_SECRET`.
3. Turn on Managed Payments for the sandbox and save the customer portal settings (https://dashboard.stripe.com/test/settings/billing/portal). If Managed Payments is refused, set `STRIPE_MANAGED=0` while testing and sort tax before going live.
4. Sign-in on dev (Google or emailed code), then buy with card 4242 4242 4242 4242.
5. Decide prices, batches and premium decks; verify the business; approve terms.

Still to do after that: wire access.js into DeckModel draws and the drawer (locked state says why and when it returns), decide jumper and redraw counting, remove the dev-only host check at release.

## 2026-12-25 (Claude): replacing BnF scans (research only, no art changed)
- 21 decks cite BnF, two more than the red list in docs/PRINT-RIGHTS.md: `egyptian-pantheon` and `etteilla-i-1789`.
- Matthew wants replacements searched for Marseille, Wirth and the Lenormands first; BnF email only for leftovers.
- Marseille lead: Yale (Cary) complete 78-card Grimaud c.1930, https://collections.library.yale.edu/catalog/10991686 . Different edition from Dodal. Not checked: item rights, French term for Marteau, Grimaud name. Some Beinecke pages say non-commercial; Yale's open access guide says any purpose.
- Wirth 1889: no usable replacement found (the British Museum copy it holds is licensed non-commercial).
- Lenormand: no cleared scan found. Dondorf and Daveluy appear at World of Playing Cards / museum sites with no reuse grant seen.

## 2026-12-25 (Claude): BnF decks, Matthew's call
- Keeping them; he is fine pulling them on short notice. No BnF email for now.
- Claude's advice, not yet his decision: keep them free (never locked or sold), credit BnF, swap in other scans as found.
- If BnF or an app store objects, pull first. The 21 decks: [egyptian-pantheon, etteilla-i-1789, etteilla, french-bonne-aventure, grand-lenormand, jeu-de-la-main, ladies-oracle, lenormand-daveluy, lenormand-dondorf, lenormand-reutlingen, livre-du-destin, marseille-dodal, minchiate-baragioli, minchiate, oracle-des-dames, pairraud, petit-etteilla, petit-oracle, petit-sorcier, sibylle-salons, wirth-1889]. The "BnF scans" drawer section was removed again at Matthew's request. Their library pages under public/library/ and tools/decks would need pulling too.

## 2026-12-25 (Claude): paid preview on dev
- public/table/paid-preview.js: lock labels and a buy sheet, dev/local hosts only, off unless opened with ?locks=1 (?locks=empty for used-up, ?locks=0 off). Buys nothing, counts no draws.
- Sample only, none approved: BnF, British Museum and starter decks free; the rest in seven bunches; $1.99 deck, $4.99 bunch, $4.99 a month.

## 2026-12-26 (Claude): Seals & Spirits deck and sideways cards (dev)
- New 30-card oracle `seals-and-spirits` (Magus 1801 + Wellcome MS 2000). Rebuild: `tools/decks/build_seals.py` (sources are Matthew's downloads, not in the repo; card data in tools/decks/meanings/seals-and-spirits.json).
- New card flag `sideways: true`: the face image is stored turned a quarter; `physics-sim.js` turns it upright when picked up. Same card and back for the whole deck. Library pages and share images still show these sideways (open).
- Matthew likes mixed orientation better than pillarboxing. Art queued from his uploads: Redouté Les Liliacées, Bloch fish, Ford fairy books, Wonder Clock, Aldrovandi.

## 2026-12-26 (Claude): Wonder Clock, Redoute's Lilies, home printing (dev)
- `tools/decks/build_plates.py <id> <pages dir>` builds a plate-book oracle from meanings/<id>.json + .txt. Used for `wonder-clock` (96) and `redoute-lilies` (44).
- `tools/decks/print_sheets.py <id> out.pdf [sheets]`: home-print PDF (Letter, 9 up, seamless pattern backs) for Matthew's Epson ET-8550. Selling runs need full-size art and a source-terms check (docs/PRINT-RIGHTS.md).
- Still queued from his uploads: Bloch fish, Ford fairy books, Aldrovandi. About 35 older art zips have no deck.
- Also built `bloch-fishes` (28, all sideways) and `lilac-fairy` (50). Remaining from the 2026-12-25 uploads: Aldrovandi (960-page scan, not yet inspected), Ford Green/Grey plates.
- Built `aldrovandi-monsters` (62). Matthew (2026-12-26): a bunch of prod decks may need pulling and a one-by-one review of quality and placement. Nothing pulled yet.

- 2026-12-26 (Claude): added posada-street (46) and simeon-solomon (40) on dev. Card text needs Matthew's review before live.

- 2026-12-26 (Claude): added harry-clarke (40) on dev. Titles of Poe plates follow file names; verify.
- 2026-12-26 (Claude): added svyatki-oracle (31) on dev. Card text needs Matthew's review before live.
- 2026-12-26 (Claude): added hilma-af-klint (29) on dev. Card text needs Matthew's review before live.

- 2026-12-26 (Claude): aztec-daysigns glyphs reduced to about half size and evened out (dev only). Print sources unchanged in git history.

- 2026-12-26 (Claude): new Ravi Varma back (back-v2, tools/decks/make_ravi_back.py), dev only.

- 2026-12-26 (dev only): Sascha Schneider's wide pictures are now `sideways`, edge to edge (`tools/decks/make_schneider_wide.py`, rerun it after `build_art_oracle.py`), with a new back (`make_schneider_back.py`). Drawer wheel/trackpad scrolling keeps the direction a gesture starts in; only a clearly sideways swipe turns the page.

- 2026-12-26 (dev only; Koson's Creatures IS live, so this waits for a push): faces cropped to the printed area and edge to edge (`tools/decks/make_koson_faces.py`, rerun after `build_art_oracle.py`), new crane-and-moon back (`make_koson_back.py`). Most source scans are only 280px wide: get larger scans before any print sale.

- 2026-12-26 (dev only; Mucha's Muses IS live): new back (`tools/decks/make_mucha_back.py`). Faces unchanged: Matthew is choosing how to make the cropping consistent (A: one shared frame, nothing cut, recommended; B: edge to edge).

- 2026-12-26 (dev only; Thought-Forms IS live): shapes lifted off the plates onto a colour per suit at one visual size; painted grounds run edge to edge (`tools/decks/make_thought_faces.py`, rerun after `build_art_oracle.py`). Back unchanged.
- 2026-12-26: Dulac's Tales faces now share one frame (the engraved Rubaiyat border): tools/decks/make_dulac_faces.py, rerun after build_art_oracle. Dev only.
- 2026-12-26: Koson back is now weeping blossoms from card 25, no animals (tools/decks/make_koson_back.py, back-v4), replacing the crane-and-moon back-v3. Dev only.
- 2026-12-26: Mucha faces done (option A with true cut-outs): tools/decks/make_mucha_faces.py lifts each piece off its paper, squares tilted photos, levels tone and mounts it on one ground; rerun after build_art_oracle. Nothing of the art is cut. Dev only; supersedes the 'Faces unchanged' note above.
- 2026-12-26: Halloween cards, Dore Comedy, Fearsome Creatures, Bamberg Apocalypse and Lambspring faces rebuilt to fill the card (wide art sideways, captions/margins off): tools/decks/make_wide_faces.py <deck> <source>, rerun after build_art_oracle. Dev only.
- 2026-12-26: bespoke backs for Hilma, Harry Clarke, Lilac Fairy, Simeon Solomon, Svyatki and Posada (tools/decks/make_deck_backs.py, back-v2). Dev only.
- 2026-12-26: Koson back is now his print Cherry on a Moonlit Night (Matthew chose to try it; back-v5, tools/decks/make_koson_back.py). Replaces the drawn blossom back-v4. Dev only.
- 2026-12-26: Koson back-v6 is reversible: his blossom branches from Cherry on a Moonlit Night at top and, turned, at bottom, with a moon in front (tools/decks/make_koson_back.py). Dev only.
- 2026-12-26: Wide (sideways) cards now keep their quarter turn on the table, not only in the hand (physics-sim readingTurn; tools/tests/sideways-card.test.mjs). Dev only.
- 2026-12-26: Added blake-dante (30 cards, landscape art sideways). Scripts: tools/decks/make_wide_faces.py, make_blake_back.py. Dev only.
- 2026-12-26: Split Rackham: rackham-tales is now 25 color plates; new rackham-ink has 58 drawings (tools/decks/make_rackham_ink.py). Dev only; rackham-tales is live with the old mix until the next push.
- 2026-12-26: Les Roses faces: every plate on one cream paper, no letterbox bands (tools/decks/make_rose_faces.py, run after build_art_oracle.py). Dev only.
- 2026-12-26: Doré Divine Comedy faces edge to edge: page slivers, caption remnant and the black box on the last rose plate removed (make_wide_faces.py). Dev only.
- 2026-12-26: Desktop flip/rotate buttons now sit inside the hovered card (they covered the neighbour), and stay put while the pointer is near them. Dev only.
- 2026-12-26: kuniyoshi-heroes trimmed edge to edge (tools/decks/make_kuni_faces.py) with a new reversible dragon back, back-v2 (make_kuni_back.py). Sascha Schneider ss-02 and ss-15 are now landscape. Dev only.
- 2026-12-26: Fan raised so card tops no longer sink into the cloth; a mouse click on a fanned card picks it. Dev only. Matthew does not like the kuniyoshi dragon back (back-v2); offering alternatives.
- 2026-12-26: kuniyoshi-heroes back-v3: traced waves from sk-04 with blossoms (make_kuni_back.py). Dragon back removed. Dev only.
- 2026-12-26: kuniyoshi-heroes back-v4: waves (sk-04) and peony (sk-38), make_kuni_back.py <source dir>. Matthew called v3 "better, not done". Dev only.
- 2026-12-26: Flip/rotate buttons now sit under the card, not on the art (beside it when lifted). night-parade back-v2 (make_night_back.py). Dev only; main is at 714526d1.
- 2026-12-26: night-parade back-v3 (Akashita face; v2 flame was unreadable). Dev only.
- 2026-12-26: gathered cards now lift, travel in their own layer and land lowest first (physics-sim.js arrivingToDeck). Dev only.
- 2026-12-26: night-parade back-v4, brush whirl (make_night_back.py); Matthew liked it. Dev only.
- 2026-12-26: a closing drawer preview follows its cubby when you scroll (drawer-preview.js follow). Dev only.
- 2026-12-26: an open fan is fixed ground in make-room.js: other decks/tools slide clear and return when it closes; fan sits above loose cards (getFanFloor). Dev only.
- 2026-12-26: urania-mirror: wide plates stored sideways (19), Cygnus scan cropped, new chart back-v2 (build_urania.py). Dev only.
- 2026-12-26: urania-mirror back-v3, layered chart. Dev only.
- 2026-12-26: urania-mirror back-v4, many small constellations. Dev only.
- 2026-12-26: urania-mirror back-v5, mounted like the faces (cream border, muted blue, dotted boundaries). Dev only.
- 2026-12-26: astrology mat is the default; a stored "circle" moves over once (cards/app.js). Dev only.
- 2026-12-26: closing fan slides home without the lift (was cutting through itself); with other decks out the fan opens lower and they move above it (fanLow, make-room.js v3). Dev only.
- 2026-12-26: night-parade back-v6, ink on paper like the faces. Dev only.

- 2026-12-26: Infernal Dictionary back is now back-v2 (tools/decks/make_infernal_back.py): Le Breton's Beelzebub head to tail, engraved burst, red disc, on the faces' cream. On test-preview, awaiting push.

- 2026-12-26: Codex Borbonicus back is now back-v2 (tools/decks/make_borbonicus_back.py): page 16 water frame and paper, day-glyphs head to tail, redrawn sun shield. On test-preview, awaiting push.

- 2026-12-26: Sascha Schneider back is now back-v3 (tools/decks/make_schneider_back.py): the wing from Triumph of Darkness, four times around a sun, no figures. On test-preview, awaiting push.

- 2026-12-26: Dance of Death back is now back-v2 (tools/decks/make_dance_back.py): same drawing, re-inked to match the prints. On test-preview, awaiting push.

- 2026-12-26: Sascha Schneider back-v3 (cut-out wing) rejected by Matthew. back-v4 is the original winged drawing re-toned to black, cream and grey-green. On test-preview, awaiting push.

- 2026-12-26: Sascha Schneider back-v5: the winged layout (back-v4.svg) with his painted wing from Am Stillen Ocean in place of the drawn feathers. On test-preview, awaiting push.

- 2026-12-26: Matthew dropped the winged backs for Sascha Schneider and picked the frieze rings: back-v6 (tools/decks/make_schneider_back.py, from the gilt frieze on A Vision). On test-preview, awaiting push.

- 2026-12-26: Dance of Death back-v3 replaces the drawn hourglass and skulls with Holbein's own, from the Coat of Arms of Death. On test-preview, awaiting push.

- 2026-12-26 (Antigravity): Fearsome Creatures back replaced with original MMTC illustrated lumberwoods/plaid design (back-v2.webp, 700x823); old back-v1 files removed, drawer preview rebuilt, build scripts & cache versions updated. On test-preview, awaiting push.

- New app icon (C3, sunset wavy Moon D): public/icon-180/192/512.png, links at ?v=2. On test only, waiting for Matthew's push. Logo board: artifact e6a059ae-77bd-4522-bc50-cd1850008503. Header still shows the MMTC logo.

- Branding (2026-12-26): public/logo.svg (lockup), logo-mark.svg (narrow screens), og.png (share image). Headers in index.html and dice.html use them and link home; the Shop button still goes to MMTC. On test only until Matthew says push.
