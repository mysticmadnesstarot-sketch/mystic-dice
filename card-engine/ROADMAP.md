# Mystic Madness virtual cards: roadmap

## Goal
Build a playful, tactile, realistic virtual deck experience that makes readers want to return, before exploring a library or business model. Support desktop and mobile. Prioritize interaction quality over decorative UI.

## Milestone 1 — tactile deck prototype
- Build an isolated page at public/cards-prototype/index.html with a realistically stacked deck (card thickness, shadows, perspective, believable movement) on an original reading surface.
- Maintain a full logical 78-card deck with stable unique IDs; separate card data, simulation, rendering and interaction. Original placeholder fronts/backs are acceptable for the first pass.
- Model the deck and card state (in deck, held, fanned, on table). Implement unbiased shuffle using Fisher–Yates, preserve uniqueness, and avoid accidental draws during shuffling.
- Gentle shuffle: drag/swipe/shake gestures animate a believable shuffle; then cut/rejoin the deck and grab cards, or fan and choose a card. Cards can be dragged, flipped, rotated and gathered again.
- Aggressive shuffling can produce random jumpers: probability depends on intensity, is bounded and not guaranteed per gesture; cards visibly leave the deck and settle without duplicating. Allow changing between gentle, fan/cut and jumper interaction naturally.
- Touch and mouse parity. Start with a pointer-driven gesture and keyboard-accessible controls; add opt-in phone motion input only when supported and permission is granted, with a touch fallback. Include a reset/reassemble action and reduced-motion support.
- Aim for smooth animation on everyday phones. Test desktop, typical narrow phone (375px), and tablet (768px); verify no overflow, duplicate cards, accidental page scrolling during intentional shuffle gestures, and reset correctness. Test motion on a real phone later; do not claim verification from emulation alone.
- No AI calls, reading prompts, creator library, signups, or monetization yet. Do not change the live app.

## Milestone 2 — refinements
Iterate on physical feel based on Matt and Jerry's feedback. Card edges, stack depth, realistic shuffle/release timing, optional sound and vibration, intuitive gestures, accessibility. Confirm phone shake on actual devices. Add reversible card orientation if approved.

## Milestone 3 — reusable deck format
Define a manifest: deck ID/name/creator, metadata and card dimensions, backs, unique card IDs, artwork, optional keywords/meanings, per-asset rights and source, optional shop/creator URLs. Support non-78-card oracle decks. Start with Mystic Madness original assets and validated historical public-domain art (candidate: original Rider–Waite–Smith Roses & Lilies scans on Wikimedia Commons; verify individual source/license and territory before use).

## Future, not part of the prototype
Catalog and SEO landing pages, deck creator permissions and artwork limits (e.g. majors only or full deck), creator submission and affiliate models (direct, TikTok/Amazon where eligible and permitted), purchase links with disclosure, and optional AI readings. Keep existing dice functionality stable. No monetization assumption is locked in.
