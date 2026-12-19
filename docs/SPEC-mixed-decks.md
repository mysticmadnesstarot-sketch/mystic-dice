# Mixed-deck tabletop — Matthew's next major milestone (2026-12-19)

**Queued for Antigravity when credits refresh; Matthew may assign another AI sooner.** Review this proposal independently and improve implementation details when warranted. Do not start until assigned. The goal is a tactile shared ritual table, not a special mixed-deck mode or a combined shuffle.

## Milestone 1: mechanics first
- Open drawer and drag down at least two independent tarot decks (target three if mobile performance permits) and a closed dice box. The drawer stays open between placements; allow browsing/swiping to add another tool. Preserve tap preview then place and existing QR/set deep links.
- Arrange stacks independently. Shuffle, cut, fan, draw, flip, inspect and place cards from the intended deck using existing gestures. User can shuffle every deck before drawing, or draw clarifiers from another deck after an initial spread.
- Switching attention must not destroy earlier cards, positions, orientations, draw order, remaining stacks, or shuffle state. Every card remains associated with its source deck, including duplicate card IDs across decks. Gather/put away returns cards to their own deck, not another stack. No merged shuffles.
- Closed dice boxes can sit alongside cards; do not throw dice directly onto cloth yet. Preserve casting box access and existing functionality. Tiles should not regress.
- Preserve useful tabletop space on phone, natural touch targeting, reduced-motion behavior, single-deck flows, and sensible performance. Avoid changing current free access or implementing payments.

## Engineering notes (recommendations, verify before implementation)
- Renderer already has deckEntries scaffolding; app's switchDeck currently creates a new model and physics sim. ONE_TOOL=false alone would only enable resting props and lose state when activating another deck. Evaluate independent per-deck instances with a shared render/hit-test layer, holding source identity as (deckId, cardId).
- Physics has mutable module-global CARD_W/H/T in addition to per-instance fields; audit geometry so different deck sizes cannot interfere. Route interactions to the deck touched and keep one active gesture at a time. Avoid duplicate IDs when gathering, inspecting, rendering and interpreting.
- Stage work / commit small testable slices to own branch and merge test-preview only. Confirm two simultaneous decks, different card dimensions, identical card IDs, drawing clarifiers while prior cards remain, returning a single deck, resting dice box, swipe/drag/reload behavior and mobile responsiveness. Single-deck regression tests must pass.

## Later milestones
2. Polish multi-deck gestures, arrangement, collisions/overlap behavior, gathering, saved table state, mobile performance and accessibility based on actual phone testing.
3. Mixed-deck reading: include correct deck/source identity and deck-specific meanings for each revealed card in one AI request. Update payload/server validation, guidebook selection and tracking; run server generator if needed. Preserve current credit limits. No new paywalls or checkout in this project.
