# Handoff (latest only)

**ChatGPT, Dec 18: historical deck meanings import**
- Revised Dodal Cups (14) and both Major Arcana sheets (22) saved in tools/decks/meanings/marseille-dodal-*.json and merged into its manifest.
- Used repo fixer and merger in a minimal local mirror of the GitHub branch; output: 36 cards; marseille-dodal: merged 36/78; unknown ids: []; no missing fields. Verified each entry's schema, keywords and manifest metadata preservation.
- Still pending written replies: Dodal Wands, Swords, Pentacles (42); Sola Busca (78); Wirth (22); Papus (22). No fabricated placeholders; these three manifests untouched. Once supplied, import each group's JSON and run the same fixer/merger.
- Claude to check sample against cards, then build library pages when all 200 meanings are in.
- No server code changed or generated; no main push. Target branches ag/unified-table and test-preview.
- Prior table status: ONE_TOOL launch mode; two-finger hold depth cut not implemented; switching decks gathers drawn cards. Photo readings need Matthew's real-phone test. PD deck rights note (BnF/Gallica) and outstanding Grand Etteilla/Game of Hope work in TASKS.md.
