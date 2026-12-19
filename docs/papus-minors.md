# Papus Minor Arcana: acquisition plan (Dec 18, 2026)

Papus's 1909 book contained all 78 cards, not just trumps. The original French BnF record explicitly lists the 56 minors and 22 trumps; only the 22 colored plates are in the top-level Commons category. The 1912 Russian translation edited by A. V. Troyanovsky reproduces the same Goulinat designs in monochrome and all 78 are listed on Commons. The independent gallery also presents this mixed-edition approach and labels each minor by suit/rank. The French museum record is for a colored physical set, not a confirmed downloadable complete French scan.

Sources:
- https://catalogue.bnf.fr/ark:/12148/cb32993369k
- https://commons.wikimedia.org/wiki/Category:Papus_Tarot_1909
- https://commons.wikimedia.org/wiki/Category:Papus_Tarot,_translate_by_Troyanovsky,_1912
- https://www.universalfreemasonry.org/en/gallery/papus-tarot
- https://dellarte.fr/en/artwork/tarot-divinatoire-de-papus--04110025283

## Rights gate (applies to existing Papus majors too)
The US copyright term for these historical published works has expired (US Copyright Office Circular 22: https://www.copyright.gov/circs/circ22.pdf). Commons labels the Russian scan files as public domain (example: https://commons.wikimedia.org/wiki/File:Papus,_Troyanovsky,_minor_arcane_9-tref.jpg); check each file rather than extrapolating. However, museum records give the French artist Jean-Gabriel Goulinat's death as 1972. French copyright law generally protects works for life plus 70 years (https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000006278937/2026-10-25). A US PD status or the Commons Russian publication tag does not settle worldwide rights for the underlying French drawings. A rights review/permission or appropriate territorial approach is necessary before global release; do not claim worldwide PD. This is a rights flag, not a legal determination. Existing Papus majors also need review. Do not hide, remove or publish anything automatically.

## Efficient next steps
1. The mapping in tools/decks/papus-1912-minor-sources.json includes all 56 exact file titles listed in Commons (14 per suit, unique IDs). Suit suffixes: tref=clubs/wands, chervey=hearts/cups, pik=spades/swords, buben=diamonds/pentacles; p=page, r=knight, q=queen, k=king. Verify each face's rank/suit visually; file labels alone are not proof. Keep cards keyed to existing importer IDs.
2. From a normal local connection, use tools/decks/importer.py info() and get() to fetch original images into a temporary folder OUTSIDE public/. Record returned per-file rights, original URLs and artist details. Require complete 56, no missing / non-PD / ambiguous assets; preserve originals. Do not run papus() on the existing manifest: it would overwrite the current 22 bespoke meanings.
3. Make one labeled contact sheet per suit with the exact ID/name, preserve the full lower panel, and send sheets to ChatGPT for the 56 new deck-specific meanings (historical context + upright/reversed and keywords). Do not invent artwork details or colorize the Russian scans.
4. After rights review and image/content verification, expand existing papus-1909 manifest to 78 cards, preserve existing 22 meanings, update description and per-card source edition (1909 French colored majors; 1912 Russian monochrome minors), count and rights. Consider consistent framing without cropping any occult markings. Regenerate library and sitemap, then verify all 56 pages and deck count; no main until Matthew explicitly approves.
5. Wirth 1889 stays 22: later minor designs would not be part of its original 1889 edition.

Status: source mapping is complete, images/individual rights and visual mapping not yet verified, no runtime or library changes. No need to build a second deck engine.
