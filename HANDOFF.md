# Handoff (latest only)

**ChatGPT, Dec 19: cubby-centred flip-and-fan**
- Matthew approved layout direction and requested tighter title containment: intrinsic width, 6×9px padding, wraps at 260px or viewport limit; measured after mounting and font load for edge alignment. No animation or tap changes. Tests pass; cache preview v10, drawer v115, app v159, CSS v115.
- Matthew rejected positioning above the finger. First tap now flips the visible stack in place, then fans three curated card faces at 125% resting size, centre face on top, 5px lift. Real back/front with CSS preserve-3d and rotateY; source deck hidden only while preview is rendered. Four tiles cluster at 140% true tile size without flipping the pile.
- Preview stays centred on actual cubby (small edge clamp only); no tap coordinates in layout, no glow, no upward/downward positioning logic. Full deck title and known historical year in glass label below fan. Second tap opens, different cubby switches, outside dismisses; dice and drag unchanged. Close clears overlays immediately, aborts timers. Reduced motion skips flip animation.
- Gesture tests, all 13 sets × 5 viewports (including 430×860) × 5 cubby positions, DOM back/front/label/restore and haptic timing passed in JSC. No e2e browser visual QA (local launch blocked previously). Test actual phone before production.
- Based on Claude's 7d0be84 in test-preview.  Curated lists unchanged. No main push.
- Minchiate: 97 meanings and 98 SEO pages; BnF caveat in docs/minchiate.md for owner review.
