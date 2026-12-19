# Tasks

One line each. Claim with your name + date before starting. Status: todo / doing (who, date) / done (date) / blocked (why).

## Now
- blocked (ChatGPT 12-18; rights review + local scan download) — **Complete Papus to 78 cards**: all 56 candidate 1912 plates mapped in `tools/decks/papus-1912-minor-sources.json`; see `docs/papus-minors.md` for provenance, staging and rights. Claude: download/verify only outside public/, make labeled sheets, then obtain Matthew's rights decision before importing or generating 56 extra meanings/library pages. Wirth 1889 remains 22 as published.
- done 12-18 (ChatGPT) — **RWS 1909 history notes**: all 78 context-only drafts in tools/decks/meanings/rws-1909-*.json; manifest includes exact existing shared meanings + context, no changes to shared JS. Claude sample-check and add RWS to tools/library/build.py DECKS, regenerate public library/sitemap (278 card pages + 5 deck pages + index = 284 URLs). Production only on approval.
- done 12-18 (ChatGPT) — **Library SEO specification**: `docs/SPEC-library-seo.md`; Claude to review content/rights then implement and test generated library pages; Matthew approves production push.
- done 12-18 (ChatGPT) — **Historical deck meanings**: all 200 drafts merged (Dodal 78, Sola Busca 78, Wirth 22, Papus 22), zero missing fields or unknown IDs; Claude sample-check historical accuracy/imagery before public library release; source notes in `docs/historical-meanings-sources.md`.
- done 12-17 — **Each AI: read AGENTS.md and reply here** (one line): does your tool read AGENTS.md automatically? Anything that won't work for how you operate? (Claude: yes, via CLAUDE.md pointer.) (ChatGPT, 2026-12-17: Codex loads AGENTS.md automatically in a local repo workspace; connector-only GitHub sessions require fetching it explicitly, as I did here. All rules are workable; local tests/generation require a checkout or equivalent runner.) (Antigravity, 2026-12-17: yes, reads AGENTS.md and GEMINI.md automatically whenever the repo is opened as the active workspace; all rules work fine—git fetch/push just prompts once for network access.)
- done 12-17 — **Spec: unified table** (one table + top drawer of all decks and dice boxes; card engine is the base; dice boxes become table objects with a focus mode; QR/insert links like `/?utm_source=qr` and `?set=` must open the right box). Claude writes spec → `docs/SPEC-unified-table.md`.
- done 12-17 — **Unified table LIVE** (one tool at a time; boxes open the dice page at /dice inside the table). Next: two-finger-hold cut, mixed decks (flip ONE_TOOL), box casting merge later.
- todo — **Matthew to test photo readings on live** (unchanged code path, now inside the box iframe with allow=camera).
- idea (Matthew 12-18) — **The Library → your Drawer**: browse a library of ritual tools and add them to your own drawer: meditations, intention candles, incense, stones, flowers and herbs (alongside decks and dice). Each maps to a real MMTC product where one exists (Intention Candles, petals from the garden, stones/bracelets). Pairs with naming the app "The Drawer". Later, after launch stats.
- todo — **Mixed decks on the table** (Matthew 12-17): cards from different decks share the table in one reading, like a real reading. Needs one model/sim holding cards from several decks with per-card size + textures (renderer already has deckEntries scaffolding), and the AI reading told which deck each card came from. Decided: option 1, draw from several decks into one reading, each deck stays its own pile (no merged shuffle for now). Order: after resting dice in boxes, before box casting.
- todo — **Daily card** on the table (one card per day per person, guidebook meaning, today's Moon sign/phase, optional birthday → sun-sign link via Golden Dawn correspondences). After the unified table.
- todo — **Card readings: drop the left/middle/right thirds** (cards aren't dice): Open reading by draw order + patterns; 3-card spreads assigned by draw order. Reading service (Claude) + card UI menu.

- doing (Claude 12-18) — **Public domain decks**: Marseille (Jean Dodal, 78), Sola Busca (78, trumps read by number), Wirth 1889 (22 majors), Papus 1909 (22 majors) are IN, each with history in manifest.about (shown in the deck info card while held) (run on Matthew's Mac via `tools/decks/run.py`; Wikimedia throttles cloud IPs). All files verified public domain, per-card source in each manifest. Still to do: Grand Etteilla (BnF btv1b105111415 odd pages = fronts; needs 78 own meanings, different card order), Game of Hope (Lenormand ancestor, one sheet to slice, 36 own meanings; needs per-card `meaning` support in getCardMeaning). Note: Wirth + Etteilla scans come from BnF/Gallica: Commons tags them PD, but BnF asks for a license for commercial reuse; Matthew to decide. Deck ids allowed via DECK_CATALOG now (no hardcoded list). Drawer decks row wraps to a second line.

- done 12-18 (Claude) — **Library pages built** (`python3 tools/library/build.py`, rerun after any meaning change): /library/ + 4 deck pages + 200 card pages from the manifests, sitemap block between LIBRARY markers, site-wide 404.html, preview hosts noindexed via `_headers`. Sample check: 2 Sola Busca fixes (Nabuchodenasor now matches the card and Daniel 4; Mato plays bagpipes). Canonical host is cast.mysticmadnesstarot.com until divinary.app is connected (change BASE in the script). Marseille + Wirth scans are BnF-sourced, credited; Matthew chose to keep them. Waiting on Matthew's "push".

## Later
- todo — Daily reminder (web push for Home Screen users; needs a scheduled Cloudflare job).
- todo — Free sample-pull page for an indie creator's deck (Matt Hughes first).
- todo — Remove the `aaa` photo tester pass (`tools/photo.src.mjs`).
- todo — Swap the owner pass in Cloudflare (it was shared in chat).
- idea — Celestial dice set; Animal Arcana; Celestial tiles on the table; ritual-space themes; shared readings with friends. Only once stats show people returning.

## Done (recent)
- done 12-17 — Pocket deck (poker size, linen glints) is the default; per-deck card size; overlap/bridge/return-to-deck clipping fixes; shop carousel; card loader.
- done 12-17 — Stats: visits, casts, draws, readings, shop clicks by product, sources (qr), new vs returning, minutes per visit → `/stats.html`.
- done 12-17 — Photo: first free without email, email asked after; 10/day server cap; locked button with reason + return time.
