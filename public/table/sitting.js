// A sitting: the crow and the reader at the table with a deck. Two kinds so far.
//   one    one card, read from the guidebook
//   three  three cards, read as a story from the pictures alone
// Nothing on the table is locked. Each line waits for what the reader does (`until`), for a
// moment to pass (`auto`), or for a tap. Lines whose moment has already gone are skipped.

const handled = (s, sit) => s.shuffles !== sit.base || s.onTable > 0;
const join = (words) => (words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words.at(-1)}` : words[0] || '');
const sentences = (text) => (text || '').match(/[^.!?]+[.!?]+["”’)]*\s*/g)?.map((t) => t.trim()) || (text ? [text.trim()] : []);

/** A card's own guidebook words, cut into lines short enough to say. */
export function guidebook(card, { brief = false } = {}) {
  const m = card.meaning || {}, back = card.reversed;
  const words = ((back ? m.keywordsRev : m.keywordsUp) || []).filter((w) => !/manifest/i.test(w)).slice(0, 3).map((w) => w.toLowerCase());
  const said = sentences((back && m.reversed) || m.upright).filter((t) => !/^(attuned|adrift):/i.test(t));
  const name = `${card.name}${back ? ', upside down' : ''}.`;
  if (brief) return [`${name} ${said[0] || (words.length ? `The guidebook says ${join(words)}.` : '')}`.trim()];
  const lines = [words.length ? `${name} The guidebook’s words for it are ${join(words)}.` : name];
  for (const t of said) {
    const last = lines.length > 1 ? lines.at(-1) : null;
    if (last && last.length + t.length < 150) lines[lines.length - 1] = `${last} ${t}`; else lines.push(t);
  }
  const advice = !back && m.advice;
  return advice ? [...lines.slice(0, 3), advice] : lines.slice(0, 3);
}

const shuffling = (words) => ({
  point: 'deck',
  text: (s) => (s.inHand ? 'Swipe up and down on it. Take your time.' : words),
  until: (s, sit) => s.shuffles !== sit.base || s.onTable > 0,
});
const settle = { skip: (s) => !s.inHand, until: (s) => !s.inHand, text: 'Keep going as long as you like. When it feels done, tap the table to set it down.' };
const turning = (n, words) => ({ point: (s) => `card:${Math.max(0, s.cards.findIndex((c) => !c.faceUp))}`, until: (s) => s.faceUp >= n, text: words });
const swipe = (s) => (s.touch ? 'Swipe across it.' : 'The flip icon turns it.');

const ONE = [
  { first: true, auto: 5200, skip: handled, text: 'Sit with me a second. What do you want to take away from the cards?' },
  { first: true, auto: 4200, skip: handled, text: 'No need to tell me. Just hold it.' },
  { first: true, auto: 5600, skip: handled, text: 'The cards don’t control you. They help you hear what you already know.' },
  { first: true, ...shuffling('When you’re ready, shuffle. Rub the deck back and forth.') },
  { first: false, ...shuffling('One card. Hold what you want to take away from it, and shuffle.') },
  settle,
  { point: 'draw', until: (s) => s.onTable > 0, text: 'When it feels right, draw one.' },
  turning(1, (s) => `${s.cards[0]?.jumped ? 'That one jumped out on its own. Turn it over.' : 'There it is. Turn it over.'} ${swipe(s)}`),
  { expand: (s) => { const i = s.cards.findIndex((c) => c.faceUp); return [...guidebook(s.cards[i]), 'Hold that up against what you came in with. Where do they touch?'].map((text) => ({ text, point: `card:${i}`, tap: true })); } },
  { first: true, tap: true, text: 'Nothing here is set in stone. It’s one more way to see where you are, and what you do with it is yours.' },
  { first: true, tap: true, text: 'That’s the simplest way to read. The guidebook speaks, and you trust it found you at the right time.' },
  { first: true, text: 'You can also leave the book shut and read the pictures. Want to try that with three?', ask: [['three', 'Yes, three cards'], ['end', 'Not right now']] },
  { first: false, text: 'Want to keep going?', ask: [['three', 'Three cards, no book'], ['one', 'One more card'], ['end', 'That’s all for now']] },
];

const left = (s) => 3 - s.onTable;
const THREE = [
  shuffling('Three this time. Hold what you came with, and shuffle.'),
  settle,
  { point: 'draw', until: (s) => s.onTable >= 3, text: (s) => (left(s) > 2 ? 'Now draw three.' : left(s) > 1 ? 'Two more.' : 'One more.') },
  turning(3, (s) => (s.faceUp ? 'And the next.' : 'Turn them over, left to right.')),
  { point: 'card:0', tap: 'Next card', text: 'Leave the guidebook shut. You don’t need it to read a picture. What’s happening in this one?' },
  { point: 'card:1', tap: 'Next card', text: 'Now this one’s beside it. Does the story carry on, or turn?' },
  { point: 'card:2', tap: true, text: 'And the last. Where does it end up?' },
  { tap: true, text: 'Tell yourself the whole thing, first card to last. What does it have to do with what you came in with?' },
  { text: 'That’s a reading too, and you didn’t need to know a single meaning.', ask: [['book', 'What does the book say?'], ['keep', 'Write it down'], ['end', 'Done']] },
];

// After the story: what the guidebook would have said, card by card
const BOOK = [
  { expand: (s) => s.cards.slice(0, 3).map((c, i) => ({ text: guidebook(c, { brief: true })[0], point: `card:${i}`, tap: i < 2 ? 'Next card' : true })) },
  { text: 'Does that change your story, or back it up? Either one’s worth knowing.', ask: [['keep', 'Write it down'], ['end', 'Done']] },
];

const SCRIPTS = { one: ONE, three: THREE, book: BOOK };

/** A fresh run of one script. `first`: the reader's first time, so he explains more. */
export function sitDown(kind, first, shuffles = 0) {
  return { kind, first, base: shuffles, i: 0, lines: SCRIPTS[kind].filter((l) => l.first === undefined || l.first === first), laid: kind === 'book' };
}

const value = (v, s) => (typeof v === 'function' ? v(s) : v);

/** Where the sitting stands now: the line to say, or null when it is over. Moves past anything already done. */
export function whereAt(sit, s) {
  if (s.onTable > 0) sit.laid = true;
  else if (sit.laid) return null; // the cards were gathered: the reader has moved on
  for (;;) {
    const l = sit.lines[sit.i];
    if (!l) return null;
    if (l.expand) { sit.lines.splice(sit.i, 1, ...l.expand(s)); continue; }
    if (l.skip?.(s, sit) || l.until?.(s, sit)) { sit.i += 1; continue; }
    return { line: l, text: value(l.text, s), point: value(l.point, s) || null };
  }
}
