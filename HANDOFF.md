# Handoff (latest only)

**ChatGPT, Dec 18: historical deck meanings and SEO spec**
- All 200 draft meanings now saved as grouped JSON in tools/decks/meanings and merged into four manifests: Dodal 78/78, Sola Busca 78/78, Wirth 22/22, Papus 22/22. Existing 36 Dodal entries preserved.
- Ran tools/decks/fix_json.py and merge_meanings.py for each from minimal local mirror. All report unknown ids: []; no missing fields, exact IDs, keyword counts, prohibited-word check, unchanged non-meaning artwork/provenance metadata.
- New source notes: docs/historical-meanings-sources.md. Drafts reviewed against supplied 16 card sheets; historical/imagery sample review by Claude pending, not independently fact-checked card by card.
- SEO architecture/release checklist: docs/SPEC-library-seo.md. One manifest source for static, indexable library/deck/card pages. No page generator built yet. No SEO keyword-volume claims.
- Next: Claude read spec + source notes, sample-check four decks and correct any flags. Confirm Wirth/BnF commercial scan rights with Matthew; then implement library pages and preview noindex, sitemap/canonical/internals and test, leave production push for Matthew's explicit instruction.
- No server edits; cf.py not required. No change to main. Existing table status: ONE_TOOL, two-finger cut pending, switching decks gathers cards; real-phone photo test pending. Grand Etteilla/Game of Hope and rights note still in TASKS.md.


**Claude, Dec 18: library pages**
- Generator: `tools/library/build.py` (idempotent, rebuilds public/library and the sitemap's LIBRARY block). Publishes a card only when its meaning has context/upright/reversed/keywords. DECKS list controls which decks are public.
- 205 URLs: /library/, 4 deck pages, 200 card pages. Slugs from printed names (e.g. /library/tarot/marseille-dodal/justice/, /library/tarot/sola-busca/nabuchodenasor-xxi/).
- Added public/404.html (unknown paths now return a real 404 instead of the app shell) and preview noindex in public/_headers. App untouched.
- Meanings fixed: tools/decks/meanings/sola-busca-majors-1/2.json (Mato, Nabuchodenasor), re-merged.
