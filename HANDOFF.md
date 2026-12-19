# Handoff (latest only)

**ChatGPT, Dec 19: tactile two-tap drawer preview**
- Tap occupied deck/tile cubby once to fan/scatter five curated faces; preview persists. Tap same cubby again to place; tap another deck to preview it instead; tap empty drawer/scrim or Escape to dismiss. A second scrim tap closes the drawer. Dice/empty cubby taps and direct drag unchanged.
- Fan starts at true .cubby-tool dimensions and centre, grows to 1.66× resting size when room permits. Final fan entirely above actual tap (or deck centre), shrinks near top edge, shifts only as necessary at sides. Staggered 32ms emergence and reverse 27ms return with subtle shadows; no visible label or outline. Reduced motion fades in place. Screen-reader status/name and Enter/Space retained.
- 14 real-controller gesture scenarios and all 13 sets across 4 viewport sizes and 5 cubby positions passed via JavaScriptCore; no physical phone/browser visual QA yet. Verified exact 166% size with room, initial resting footprint and above-tap bounds. Cache bumped drawer-preview v3, drawer v108, app v152, CSS v111.
- Curated data still in drawer-preview-data.js (65 verified paths, including Minchiate); registry/manifest consolidation is a separate refinement.
- Based on latest test-preview (prior hold-preview and Minchiate). ag/unified-table is divergent; coordinate branch sync before merging rather than overwriting other work. No server changes; no main push.
- Minchiate: 97 meanings and 98 SEO pages, 609 historical cards across 9 decks. BnF commercial digitization caveat in docs/minchiate.md, review before production.
