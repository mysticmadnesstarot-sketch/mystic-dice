# Handoff (latest only)

**ChatGPT, Dec 19: two-tap drawer preview**
- Tap occupied deck/tile cubby once to fan/scatter five curated faces; preview persists. Tap same cubby again to place; tap another deck to preview it instead; tap empty drawer/scrim or Escape to dismiss. A second scrim tap closes the drawer. Dice/empty cubby taps and direct drag unchanged.
- White glass label with a short second-tap hint and selected cubby outline. Keyboard Enter/Space uses same two-step behavior, no hold timer. Prefetch remains on pointerdown.
- 14 real-controller gesture scenarios and all 13 sets across 4 viewport sizes and 5 cubby positions passed via JavaScriptCore; no physical phone/browser visual QA yet. Cache bumped drawer-preview v2, drawer v107, app v151, CSS v110.
- Curated data still in drawer-preview-data.js (65 verified paths, including Minchiate); registry/manifest consolidation is a separate refinement.
- Based on latest test-preview (prior hold-preview and Minchiate). ag/unified-table is divergent; coordinate branch sync before merging rather than overwriting other work. No server changes; no main push.
- Minchiate: 97 meanings and 98 SEO pages, 609 historical cards across 9 decks. BnF commercial digitization caveat in docs/minchiate.md, review before production.
