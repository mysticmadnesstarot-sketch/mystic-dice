// When the crow speaks up outside a sitting. Three reasons, in this order:
//   stuck     the same thing over and over without the usual result, then a pause: he helps, whenever it happens
//   finished  a reading just ended, and they had said "maybe later" to something: he offers it once more
//   never     a week in, something they've never tried that fits how they use the table: once a visit at most
// Otherwise he leaves people alone. Plain rules, nothing sent anywhere.

export const WEEK = 7 * 24 * 3600 * 1000;
export const QUIET_MS = 15000; // a still table, before he suggests anything
export const PAUSE_MS = 1800;  // hands off the table, before he helps

const RUNE_SETS = new Set(['elder-futhark']);
const TILE_SETS = new Set(['celestial-tiles', 'animal-arcana']);
const noun = (s) => (RUNE_SETS.has(s?.deck) ? 'rune' : TILE_SETS.has(s?.deck) ? 'tile' : 'card');
const setWord = (s) => (RUNE_SETS.has(s?.deck) || TILE_SETS.has(s?.deck) ? 'set' : 'deck');

/** `n` tries inside `within` ms. Doing the thing it was for clears the count (see `solved`). */
export const STUCK = {
  fan: { n: 3, within: 30000, point: 'deck', text: (s) => (s.touch ? `Slide along the fan, then pull down on the ${noun(s)} you want.` : `Slide along the fan and click the ${noun(s)} you want.`) },
  jumper: { n: 8, within: 60000, point: 'draw', text: 'Waiting for one to jump? Shuffle faster, or hold Shuffle and pick Agitate. You can also just draw.' },
  full: { n: 2, within: 120000, point: 'deck', text: 'Table’s full. Drag a deck up to the top to put it away, then bring in the new one.' },
  flip: { n: 3, within: 25000, point: 'card', text: (s) => (s.touch ? `Quick swipe, side to side, right across the ${noun(s)}. It’ll turn.` : `Hover over the ${noun(s)} and the flip icon turns it.`) },
  unturned: { n: 3, within: 120000, text: (s) => `You can turn them over before you gather. ${s.touch ? `Swipe across a ${noun(s)}.` : `Use the flip icon on a ${noun(s)}.`}` },
  lost: { n: 2, within: 600000, text: 'Want me to show you around the table?', ask: [['walk', 'Show me'], ['end', 'I’m fine']] },
};

/** Counts tries. `add` returns the id once it adds up to being stuck. */
export function counting() {
  const at = {};
  return {
    add(id, now) {
      const rule = STUCK[id];
      if (!rule) return null;
      at[id] = [...(at[id] || []).filter((t) => now - t < rule.within), now];
      return at[id].length >= rule.n ? id : null;
    },
    solved(id) { delete at[id]; },
  };
}

// Never tried. `s` is the table now, `m` is what he remembers about this reader.
export const NEVER = [
  { id: 'talk', when: (s, m) => s.canTalk && s.faceUp >= 3 && !m.sat.talk, text: 'That’s a good spread. Want to talk it through?', ask: [['talk', 'Let’s do it'], ['end', 'Not now']] },
  { id: 'three', when: (s, m) => !s.canTalk && m.threes >= 2 && !m.sat.three && !m.later.three && s.onTable === 0, text: 'You like threes. Ever read them as a story, just from the pictures?', ask: [['three', 'Show me'], ['later:three', 'Maybe later']] },
  { id: 'one', when: (s, m) => m.visits >= 3 && !m.finished && !m.sat.one && s.onTable === 0, text: 'Want me to walk you through a reading? It’s quick.', ask: [['one', 'Sure'], ['end', 'Not now']] },
  { id: 'info', point: 'deck', when: (s, m) => s.sameDeck >= 3 && !m.did.info, text: (s) => `There’s a story behind this ${setWord(s)}. Pick it up, then pull the panel up to read it.` },
  { id: 'decks', point: 'drawer', when: (s) => s.sameDeck >= 5, text: (s) => `You’ve been with this ${setWord(s)} a while. There are others in the drawer if you want a change.` },
  { id: 'candle', point: 'candle', when: (s, m) => s.candleUnlit && !m.did.candle, text: 'The candle’s yours if you like. Tap it, then strike a match.' },
  { id: 'journal', when: (s, m) => m.finished >= 2 && !m.did.journal, text: 'Your readings are landing in your journal. It’s the little book at the bottom, with room to write what you saw.' },
  { id: 'dice', point: 'drawer', when: (s, m) => m.finished >= 2 && !m.did.dice, text: 'There are dice in that drawer too. Tap a box and cast.' },
];

// The first time something is set out: what it is, and what to do with it.
const DICE = 'Dice for divination. Ask something, cast them, and read which ones land and where. Tap the box to open it.';
export const WHAT = {
  orrery: 'That’s an orrery, a little machine of the heavens. It shows where the planets are, tonight or any night you like. Tap it and look up.',
  astrolabe: 'That’s an astrolabe. People carried them for well over a thousand years to read the sky. This one draws your birth chart.',
  volvelle: 'That’s a volvelle, a wheel for keeping time with the moon. It knows her phase, her sign, and when she’s next full.',
  'intention-candle': 'That candle’s for letting something go. Tap it, name what you’re done with, and strike a match.',
  'candle-clarity': 'That candle’s for clarity. Tap it, name what you want to see more clearly, and strike a match.',
  'iching-coins': 'Three coins for the I Ching, the old Chinese Book of Changes. Toss them six times and they build a figure to read.',
  arcane: DICE, tarot: DICE, zodiac: DICE,
  iching: 'The I Ching as cards: sixty-four figures from the old Chinese Book of Changes. Draw one and sit with it.',
  'elder-futhark': 'Runes, cut into wood and stone by the old Germanic peoples. Each one’s a letter and a word, like hail, gift or day. Cast a few.',
  ogham: 'Ogham, the first writing in Ireland, cut along the edges of stones. Tradition gives each letter a tree. Draw a few.',
  geomancy: 'Geomancy: sixteen figures made of dots, once drawn in sand to answer a question. Draw one, or a few.',
};

export const GESTURES = [
  { id: 'fan', point: 'deck', when: (s) => s.decks > 0 && !s.fanned, text: 'Swipe sideways across the deck to fan it out.' },
  { id: 'spin', point: 'card', touch: true, when: (s) => s.onTable > 0, text: (s) => `Swipe up or down on a ${noun(s)} to turn it the other way up.` },
  { id: 'zoom', when: () => true, text: 'Double-tap the bare cloth to zoom out, and again to come back.' },
  { id: 'bridge', point: 'deck', when: (s) => s.decks > 0, text: 'Double-tap the deck for a bridge shuffle.' },
  { id: 'hold', point: 'shuffle', when: (s) => s.decks > 0, text: 'Press and hold Draw, Shuffle or Gather for more.' },
  { id: 'sweep', when: (s) => s.decks > 0, text: 'Hold the bare cloth until the decks lift, then flick up. They all go back to the drawer.' },
  { id: 'gatherOne', point: 'deck', touch: true, when: (s) => s.onTable > 0 || s.decks > 1, text: 'Tap a deck with two fingers to take back just its cards.' },
  { id: 'away', point: 'deck', when: (s) => s.decks > 0, text: 'Drag a deck up to the top to put it away.' },
  { id: 'pickup', point: 'deck', when: (s) => s.decks > 0, text: 'Tap the deck to pick it up.' },
  { id: 'move', point: 'deck', when: (s) => s.decks > 0, text: 'Press and hold the deck to move it.' },
  { id: 'rub', point: 'deck', when: (s) => s.decks > 0 && !s.fanned, text: 'Slide back and forth across the deck to shuffle it.' },
  { id: 'flip', point: 'card', touch: true, when: (s) => s.onTable > s.faceUp, text: (s) => `Swipe side to side across a ${noun(s)} to turn it over.` },
];

/** Something for a quiet table, or null: first what fits them, then the gesture they've gone longest without. */
export function suggestion(s, m, now) {
  if (now - m.since < WEEK) return null;
  const never = NEVER.find((n) => !m.seen.includes(n.id) && n.when(s, m));
  if (never) return never;
  const last = (g) => Math.max(m.used[g.id] || 0, m.tipped[g.id] || 0, m.since);
  const g = GESTURES.filter((x) => (!x.touch || s.touch) && x.when(s) && now - last(x) > WEEK).sort((a, b) => last(a) - last(b))[0];
  return g ? { ...g, gesture: true } : null;
}

/** What "maybe later" was said to, when a reading has just ended. Not the same reading they said it after. */
export const comeback = (m) => (m.later.three === 1 && !m.sat.three && m.finished >= m.laterAt + 2
  ? { id: 'later', text: 'Good one. Want to try reading three from the pictures now?', ask: [['three', 'Let’s do it'], ['later:three', 'Maybe later']] } : null);

/** A clean memory, or an old one brought up to date. */
export function remember(old, now) {
  const m = { seen: [], used: {}, tipped: {}, sat: {}, did: {}, later: {}, laterAt: 0, finished: 0, threes: 0, visits: 0, ...(old || {}) };
  m.since ||= old ? now - WEEK : now; // someone he already knew has been here a while
  m.visits += 1;
  m.met ||= {};
  delete m.nap; delete m.level;
  return m;
}
