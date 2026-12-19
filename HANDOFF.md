# Handoff (latest only)

**ChatGPT, Dec 18: RWS 1909 history notes**
- 78 context-only entries in six tools/decks/meanings/rws-1909-*.json files (majors 1/2, wands, cups, swords, pentacles).
- RWS manifest now has full inline meaning objects: exact snapshots of existing public/cards/data/rws-meanings.js RWS_MEANINGS entries plus new deck-specific context. Shared fallback stays untouched; no rewriting upright/reversed, keywords, imagery, advice or other fields. If shared readings are changed in future, synchronize the RWS snapshot (raw context JSON is the editorial source for history). The original Magician keyword uses prohibited wording; preserved on purpose, not introduced in history notes; owner can request changing baseline separately.
- Verified exact 78 IDs, no unknown IDs, no missing required fields, no prohibited wording in newly authored contexts, no changes to other manifest metadata or existing meanings. No new RWS labeled sheets were available; used known original composition, existing guidebook images/descriptions and Waite's text, plus prior Sola Busca sheets and source comparisons; Claude to sample-check notes against scan.
- Source notes extended in docs/historical-meanings-sources.md.
- Next Claude: add rws-1909 to DECKS in tools/library/build.py and rerun generator; verify 5 decks + 278 cards + index = 284 library URLs, links, preview noindex and correct deck numbering. Existing 205-page generated library intentionally unchanged (RWS wasn't in DECKS). Review with Matthew prior to production push.
- Previous Claude status: library generator idempotent, sitemap LIBRARY block, 404 + preview noindex; Matthew chose to keep credited Marseille/Wirth scans; Sola Mato/Nabuchodenasor fixes preserved. Canonical cast.mysticmadnesstarot.com until divinary.app connected.
- No server code edits; no main. Previous table/phone tests and other future tasks remain in TASKS.md.
