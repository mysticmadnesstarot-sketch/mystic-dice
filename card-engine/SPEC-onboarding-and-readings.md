# Spec: card onboarding + shared readings

Owner: Matthew. Card side built by Antigravity. Reading service (`/api/reading`) built by Claude.
Goal: the cards feel like a sibling of Mystic Dice, not a separate app. Same ritual, same reading, same voice.

Ground rules
- Work on `test-preview` only. Pull before you start. Never force-push.
- Nothing goes to `main` (live) until Matthew says "push".
- Update ONE handoff note at the end of a session, not after every commit.

---

## Part 1 — Onboarding (card side)

### Principle
Teach the ritual, not the controls. A first-time visitor gets a card turned over and its meaning in under 30 seconds. Everything else is discovered by playing or taught once, at the moment it's useful.

### Guided first pull (replaces the current ~25-step guide)
One step on screen at a time. Each step advances on ANY reasonable action, never on one exact gesture.

1. **Start screen** — deck resting, no hands/arrows. Text: `Tap to start` (same heartbeat shimmer as the dice).
2. **Shuffle** — `Hold your question in mind.` / `Shuffle the deck.` Any rub, fan, bridge or drag counts. Advance ~1s after the shuffle stops.
3. **Draw** — `Draw a card.` A tap on the deck must also draw (forgiving). One hand hint only.
4. **Turn** — `Turn it over.` Tap or swipe flips.
5. **Meaning** — the card's free Meaning panel opens. Guide ends. Small line under it: `Draw more cards, then read them together.`

Remove: the "Ways to begin 1 of 3" loop, the held-card flip/reverse/spin lessons, table zoom, rearrange, Gather and spread lessons from the guided flow.

### One-time tips (show once each, then never again; store in localStorage)
| Trigger | Tip |
|---|---|
| Second card drawn | `Drag cards to arrange them, left to right.` |
| Third card on the table | Show the Read button (Part 2). Tip: `Ready? Read your cards.` |
| First card picked up | `Swipe up or down to reverse it.` |
| First hard shuffle | none — jumpers teach themselves |
| Deck empty-ish / 10+ cards out | `Tap Gather to restack the deck.` |

Bridge shuffle, spin, zoom, throws: no tips. Discovery is the reward.

Settings keeps "Replay guide".

### UI cleanup bundled with this
- Same site header as the dice (`.sitebar` with logo, set tabs incl. Tarot Cards, Shop, Share). Tarot Cards tab active.
- Bottom buttons get short text labels under the icons: `Draw`, `Shuffle`, `Gather`.
- Caption pill: each line must fit on one line at 375px. Shorten copy rather than shrink type.
- Rename: page title `Tarot Cards · Mystic Dice`; move `/cards-prototype/` to `/cards/` (keep a redirect).

---

## Part 2 — Shared reading flow

### What matches the dice exactly
- Optional question box (same placeholder as dice).
- `Read as` lens dropdown with the same three lenses: `Past · Present · Future`, `Field · Advice · Outcome`, `Mind · Body · Spirit`.
- Button: `Read my cards` (dice says `Read my cast`). Same style, same disabled state `Readings return tomorrow`.
- Result: same titled reading (title = lens, e.g. `Past · Present · Future`), same sections, same `Listen` voice button, same `N of 3 deep readings left today` line.
- Limit is SHARED with the dice: 3 deep readings a day total. At the limit: no stand-in reading, same "That's today's readings…" message.
- Reuse the dice page's reading CSS/markup where possible so they look identical.

### How the lens maps onto cards
Cards on the table are read left to right in thirds, exactly like the dice field:
- Left third → lens column 1 (e.g. Past), middle → 2, right → 3.
- A three-card row is therefore the same reading as a dice cast.
- Cards close together are read together; a card far from the others is "apart".
- Reversed cards are noted as reversed.

Traditional spreads (Single, Three-Card, Cross, Celtic Cross) stay as an extra under "Spreads". When a spread is active, its position names replace the lens columns and the `Read as` dropdown is hidden.

### Free card Meaning (no AI, no limit)
Tapping a face-up card shows its meaning (the existing RWS meaning drawer). Label it `Meaning`. Nothing in the UI may say "AI" unless it actually came from `/api/reading`. The in-browser `tarot-reader.js` synthesis is NOT shown as a reading; remove its "AI Reading" label. It may be kept only as internal structure for the request.

### Request to `/api/reading` (contract)
Same endpoint and shape as the dice, with `set: 'cards'`:
```json
{
  "set": "cards",
  "deck": "rws",
  "q": "optional question",
  "frame": ["Past", "Present", "Future"],
  "castText": "Plain text, one line per card: name, upright/reversed, which third, and what it's near. Spread position names instead of thirds when a spread is active.",
  "sections": [{ "id": "c0", "title": "Past", "plain": "The Tower (reversed)" }]
}
```
Response: identical to the dice reading response. Render it with the same code path.

---

## Part 3 — Reading service (Claude does this)
- Accept `set: 'cards'`, add a card guide alongside the Arcane / Tarot dice guides.
- Same MMTC voice and rules as the dice readings. Spiritual beliefs stated plainly. Never the word "manifestation".
- Shared daily limit across dice and cards (same key).
- Owner/tester bypass works the same.

## Done when
- A new visitor on a 375px phone gets: tap to start → shuffle → draw → turn → meaning, in under 30s, without reading more than 5 lines of guidance.
- Three cards in a row + `Read my cards` returns a reading that looks and sounds like a dice reading.
- Doing 2 dice readings leaves 1 card reading for the day.
