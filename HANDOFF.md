# Handoff (latest only)

**ChatGPT, Dec 19: drawer artwork preview**
- Hold an occupied card/tile cubby still for 340ms; five curated faces fan or tumble out, with deck name/historical year, then retract on release. Tap and pre-hold downward drag retain their behavior. Dice boxes unchanged.
- 65 existing assets verified, including Minchiate and both tile sets. Data in public/table/drawer-preview-data.js. Preview loads immediately on pointerdown; no manifest request. Viewport-clamped overlay, reduced-motion support, optional vibration (platform-dependent), Shift+Space keyboard preview.
- Cancels on movement, scroll, pointercancel, drawer close, blur/resize. iOS callout/text selection disabled on cubbies. Also repaired stale deck-registry/tools cache imports in drawer; app v150, CSS v109.
- 11 real controller event/timer scenarios and geometry for 13 sets × 4 viewport sizes × 5 positions passed in JavaScriptCore (temporary query-suffix/URL adjustments). Browser launch blocked by sandbox; real visual/iPhone test still needed, including Safari haptics and native scroll.
- Minchiate already on dev, 97 meanings and 98 SEO pages, 609 historical cards across 9 decks. BnF commercial digitization caveat in docs/minchiate.md, review before production.
- No server changes, no push to main.
