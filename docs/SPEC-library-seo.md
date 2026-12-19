# Library SEO: deck and card pages

Dec 18 — Matthew approved this approach; implementation follows meanings and provenance review. Production publication only on Matthew's explicit instruction. The current app and free-reading limits must remain unchanged.

## Purpose
Build an evergreen discoverable reference library that leads people to the interactive divination tools and physical decks rather than treating the SEO pages as filler. Distinct search intents: library discovery, deck-specific art/history, specific card interpretations. Keyword volumes not yet measured; use Search Console impressions and clicks after launch rather than promising rankings.

## Information architecture (proposed relative paths, confirm final host and preserve existing URLs)
- `/library/`: browse/filter actual available decks; human-readable links to every deck; future dice, runes and tiles.
- `/library/tarot/`: tarot deck directory if useful and distinct from library home, otherwise omit rather than duplicate.
- `/library/tarot/<deck-id>/`: deck name, original artist/date, history, provenance, card gallery with crawlable links to individual card pages, explicit "Try this deck" link to `/?deck=<deck-id>`.
- `/library/tarot/<deck-id>/<card-id>/`: full licensed/public-domain artwork, deck-specific card name/number, historical context, upright/reversed meanings and keywords, artwork attribution/provenance, previous/next, deck breadcrumb, direct play link opening the correct deck. Distinguish actual printed number/title from generic IDs (Dodal/Wirth/Papus VIII Justice, XI Strength; Sola Busca named trumps).
- Existing shop and editorial pages may link to these, but avoid publishing competing copies of the full meanings on Squarespace as well.

## Implementation
- One content source: existing `public/cards/decks/<deck-id>/manifest.json` and catalog/provenance, with original meaning JSON maintained in `tools/decks/meanings/`. Generate static crawlable HTML at build time (no heavy interactive JS required for library content). Use an idempotent generator and document the run/build command. Do not duplicate the editorial content by hand or change the card engine.
- Unique descriptive title, description, H1, accessible alt text, descriptive links, canonical absolute URL on selected production hostname, OG image where licensed. Real HTML links, clean 200 URLs, meaningful 404 for unknown IDs, mobile-friendly light pages; no misleading Rich Results markup.
- Deck pages provide independent historical overview and browseable gallery, not 78 pasted complete card essays. Card pages provide real distinct substance tied to image and history; exclude incomplete, duplicative or not-yet-approved rights from index/sitemap. Optional numbered/suit directory navigation; only create additional categories if valuable. No fake reviews, keyword stuffing or arbitrary word-count padding.
- Maintain a production sitemap of canonical eligible URLs, preserving existing SEO URLs; align robots and canonical host. Keep Cloudflare preview hosts (test-preview, agent branches, pages.dev duplicates) out of indexing with host-aware X-Robots-Tag/noindex while allowing crawling of noindex URLs; test actual preview headers. Never apply blanket noindex to the production domain or rely on robots.txt alone to hide previews. Only submit production sitemap to Search Console after release.
- Human review: preserve plain-spoken, agency-centered MMTC voice; no prohibited wording. Compare samples to actual artwork, printed historical correspondences and authoritative references. Where identity or meaning is disputed, label uncertainty; never imply modern meanings were original historical divination meanings. Keep rights documented per artwork; obtain Matthew's decision on Wirth/BnF commercial scan rights BEFORE exposing Wirth card pages publicly. Exclude any unresolved artwork until cleared.
- Future indie decks must record artwork permissions, creator attribution, authorized preview scope, shop/affiliate links with proper disclosure. Support full decks or approved subsets without generating absent cards.

## Claude handoff / release checklist
1. Pull latest ag/unified-table and test-preview; read AGENTS, TASKS and HANDOFF. Work on claude/* only, no force push.
2. Sample-check all four decks (especially Sola Busca named trumps and Wirth/Papus correspondences; review source notes). Confirm rights with Matthew. Fix flagged content in raw JSON then regenerate manifests using existing scripts.
3. Build generator and library template; use verified deck IDs, produce only complete and approved pages. Confirm old app deep links including box QR links remain intact. Test actual desktop/mobile preview and HTML source, internal links, image paths, unique titles/canonicals, sitemap, 404 and noindex behavior. No server edits unless needed; if edited run tools/cf.py.
4. Merge into test-preview and ag/unified-table as appropriate, update TASKS/HANDOFF, give Matthew preview links and report exact eligible page count, any deferred rights/content, and test results.
5. Only after Matthew says "push", merge tested changes into main and verify public URLs, robots headers and sitemap; submit sitemap from Search Console if access available. Monitor organic impressions and clicks, and conversion to deck play / shop, without intrusive tracking.

Google guidance: https://developers.google.com/search/docs/fundamentals/seo-starter-guide ; https://developers.google.com/search/docs/essentials/spam-policies ; https://developers.google.com/search/docs/crawling-indexing/canonicalization . The target is useful reference content, not a promise of 200 indexed/ranking pages.
