// What the crow says when he sits with someone, and when each line is over.
//   welcome  what this place is and how the table works, then: look through the decks, or a guided reading
//   tour     a quick look in the drawer, page by page, ending on the decks and letting go
//   around   once, after their first reading: what else is here, and that he stays
//   one      one card, and its page from the guidebook
//   three    three cards, read as a story from the pictures alone
//   book     after a story: what the guidebook would have said
//   talk     he goes card to card and the two of them talk it over (AI, public/table/talk.js)
// Nothing on the table is locked. A line ends when the reader does what it asks (`until`) or taps on;
// nothing moves on by itself. Lines whose moment has already gone are skipped (`skip`).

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

const shuffling = (words) => ({ point: 'deck', text: (s) => (s.inHand ? 'Swipe up and down on it. Take your time.' : words), until: handled });
const settle = { skip: (s) => !s.inHand, until: (s) => !s.inHand, text: 'Keep going as long as you like. When it feels done, tap the table to set it down.' };
const facedown = (s) => `card:${Math.max(0, s.cards.findIndex((c) => !c.faceUp))}`;
const turning = (n, words) => ({ point: facedown, until: (s) => s.faceUp >= n, text: words });

const WELCOME = [
  { first: true, low: true, tap: true, text: 'Hi. Welcome to your table.' },
  { first: true, tap: true, text: 'This is your space. Use your cards however you like. Mix your decks, bring in dice or a candle, look up at the sky.' },
  { first: true, tap: true, text: 'If something’s new to you, you can learn it here. Go at your own pace, and make this place sacred in your own way.' },
  { first: true, tap: true, text: 'Divinary’s still new, so there’s more on the way. Let me show you around the table, and then it’s yours.' },
  { point: 'deck', spot: true, until: (s, sit) => s.moves !== sit.moves || s.shuffles !== sit.base || s.onTable > sit.had, // or they'd rather get going
    text: (s) => `Let’s make some room. ${s.touch ? 'Press and hold' : 'Click and hold'} the deck, then slide it up out of the way.` },
  shuffling('Now shuffle. Slide back and forth across the deck, or tap Shuffle.'),
  settle,
  { point: 'draw', until: (s) => s.onTable > 0, text: 'Tap Draw to take a card.' },
  { point: facedown, until: (s, sit) => s.faceUp > 0 || (sit.laid && !s.onTable), text: (s) => (s.touch ? 'Swipe across it to turn it over.' : 'Hover over it, then use the flip icon to turn it over.') },
  { point: 'gather', until: (s) => !s.onTable, text: 'And Gather takes everything back to the deck.' },
  { tap: true, text: 'That’s all you need to get started, though there’s plenty more to explore.' },
  { text: 'Want to take a quick look at the drawer and the tools, or shall I guide you through a reading? If divination’s new to you, start with a reading.',
    ask: [['one', 'Guide me through a reading'], ['tour', 'Show me the drawer']] },
];

// One card, and one only: the table deals no more while he is reading it (LIMITS).
const ONE = [
  { first: true, tap: true, skip: handled, text: 'Take a moment before we start. What do you want to take away from the cards?' },
  { first: true, tap: true, skip: handled, text: 'Some guidance, some clarity, a new way to look at something. No need to tell me. Just hold it.' },
  { first: true, tap: true, skip: handled, text: 'The cards don’t control you. They help you hear what you already know.' },
  { first: true, ...shuffling('When you’re ready, shuffle.') },
  { first: false, ...shuffling('One card. Hold what you want to take away from it, and shuffle.') },
  settle,
  { point: 'draw', until: (s) => s.onTable > 0, text: 'When it feels right, draw one.' },
  turning(1, (s) => (s.cards[0]?.jumped ? 'That one jumped out on its own. Turn it over.' : 'There it is. Turn it over.')),
  // Its meaning opens the way it always does, so they know how to find it on their own. He waits while they read.
  { point: 'card:0', until: (s) => s.looked > 0, text: (s) => `Now ${s.touch ? 'tap' : 'click'} it to pick it up. Its page from the guidebook comes with it.` },
  { point: 'card:0', tap: true, text: 'Hold that up against what you came in with. Where do they touch?' },
  { first: true, tap: true, text: 'Nothing here is set in stone. It’s one more way to see where you are, and what you do with it is yours.' },
  { first: true, tap: true, text: 'That’s the simplest way to read. The guidebook speaks, and you trust it found you at the right time.' },
  { pictures: true, text: 'Some people read from the pictures alone, no guidebook. Ever tried it?', ask: [['answer:yes', 'Yes'], ['answer:no', 'Not yet']] },
  { pictures: true, text: (s, sit) => (sit.answer === 'yes' ? 'Then you know the feeling. Want to do one together?' : 'Want to try one? It only takes a few minutes.'), ask: [['three', 'Let’s do it'], ['later:three', 'Maybe later']] },
  { pictures: false, text: 'Want to keep going?', ask: [['one', 'One more card'], ['three', 'Three, from the pictures'], ['end', 'That’s all for now']] },
];

const left = (s) => 3 - s.onTable;
// He sets the three in the order they came and turns each one as they reach it, so the story opens a card at a time.
const THREE = [
  shuffling('Three cards this time. Hold what you came with, and shuffle.'),
  settle,
  { point: 'draw', until: (s) => s.onTable >= 3, text: (s) => (left(s) > 2 ? 'Now draw three.' : left(s) > 1 ? 'Two more.' : 'One more.') },
  { do: ['lay'], tap: true, text: 'That’s three. I’ll set them in the order they came to you, and turn each one as we get to it.' },
  { point: 'card:0', do: ['turn', 0], tap: 'Next card', text: 'Leave the guidebook shut. You don’t need it to read a picture. What’s happening in this one?' },
  { point: 'card:1', do: ['turn', 1], tap: 'Next card', text: 'Now this one’s beside it. Does the story carry on, or turn?' },
  { point: 'card:2', do: ['turn', 2], tap: true, text: 'And the last. Where does it end up?' },
  { tap: true, text: 'Tell yourself the whole thing, first card to last. What does it have to do with what you came in with?' },
  { text: 'That’s a reading too, and you didn’t need to know a single meaning.', ask: [['book', 'What does the book say?'], ['keep', 'Write it down'], ['end', 'Done']] },
];

// Before he leaves them to it the first time: what else is here, and where he'll be.
const AROUND = [
  { tap: true, text: (s, sit) => sit.opening || 'Good sitting with you. The rest is yours to explore.' },
  { point: 'dice', do: ['dice'], tap: true, text: (s, sit) => (sit.had ? 'I’ll clear these, and set some dice out for you too. They’re another way to ask.' : 'And I’ll set some dice out for you. They’re another way to ask.') },
  { toured: false, text: 'There’s a lot more in the drawer. Want a quick look?', ask: [['tour', 'Show me the drawer'], ['end', 'I’ll look around']] },
  { toured: true, text: 'I’ll be right here at the edge of the table. Tap me any time, for an idea or a hand.', ask: [['dice', 'Open the dice'], ['end', 'I’ll look around']] },
];

// The drawer is open the whole way through, and he looks up into it from the bottom corner. It ends with it open on the decks.
const TOUR = [
  { do: ['drawer', 'today'], text: 'This is your drawer. Everything in it is a way to ask, and some of these ways are very old.' },
  { do: ['drawer', 'other'], text: 'People have cast dice, coins and tiles to ask for guidance for thousands of years. The journal’s for what comes up when you do.' },
  { do: ['drawer', 'sky'], text: 'And they’ve always looked up. Astronomers read the stars with an astrolabe. Yours holds the sky you were born under, and the moon dial keeps time with the Moon.' },
  { do: ['drawer', 'cards'], text: 'Then the cards. Tarot started as a game in Italy, almost six hundred years ago. Every deck in here has its own story and its own way of speaking.' },
  { tap: 'Start exploring', text: 'That’s plenty to explore, so I’ll let you get to it. Take out anything that calls to you.' },
].map((l) => ({ point: 'shelf', low: true, tap: true, ...l }));

/** What he offers when someone taps him. more: they asked for a reading, so which kind. */
export function options(s, more = false) {
  const talk = (words) => (s.canTalk ? [['talk', words]] : []);
  const look = s.toured ? ['decks', 'Look through the decks'] : ['tour', 'A quick look at the drawer and tools'];
  if (more) return { text: 'What kind?', ask: [['one', 'One card, with the guidebook'], ['three', 'Three, from the pictures'], ...talk('Talk a spread through')] };
  if (s.onTable > 0) return { text: 'What next?', ask: [...(s.faceUp ? talk('Talk these cards through') : []), ['sheet', 'Read these cards'], ['keep', 'Keep them in my journal'], ['more', 'Start a new reading'], look] };
  return { text: 'What would you like to do?', ask: [['more', 'A reading, with you'], look, ['dice', 'Cast some dice'], ['journal', 'Open my journal'], ['welcome', 'Show me how the table works']] };
}

/** How many cards each of his readings uses. */
export const LIMITS = { welcome: 1, one: 1, three: 3 };

const BOOK = [
  { expand: (s) => s.cards.map((c, i) => [c, i]).filter(([c]) => c.faceUp).slice(0, 10).map(([c, i], n, all) => ({ text: guidebook(c, { brief: true })[0], point: `card:${i}`, tap: n < all.length - 1 ? 'Next card' : true })) },
  { text: 'Does that change your story, or back it up? Either one’s worth knowing.', ask: [['keep', 'Write it down'], ['end', 'Done']] },
];

const allUp = (s) => s.onTable > 0 && s.faceUp === s.onTable;
const TALK = [
  { laying: true, ...shuffling('Hold what’s on your mind, and shuffle.') },
  { laying: true, ...settle },
  { laying: true, point: (s) => (s.onTable && !allUp(s) ? facedown(s) : 'draw'), tap: (s) => (allUp(s) ? 'That’s all of them' : false),
    text: (s) => (!s.onTable ? 'Draw as many as you like. One is plenty.' : allUp(s) ? 'Draw another, or we can look at what’s here.' : 'Turn them over whenever you’re ready.') },
  { input: 'question', pass: 'Keep it to myself', hint: 'A question, or what’s going on', text: 'What are we looking at? Tell me, or keep it to yourself.' },
  { wait: 'start', text: 'Let me have a look.' },
];
const TALK_END = { text: 'Good talking it through with you.', ask: [['keep', 'Keep this'], ['end', 'Done']] };

/** Lines for what came back from the AI: his answer (still on the card they spoke about), the cards still to come, then the whole of it. */
export function talkLines(talk, { canReply, from = {} }) {
  if (talk.care) return [{ text: talk.care, care: true, ask: [['end', 'Close']] }];
  const asking = (text, more) => (canReply ? { text, input: 'said', pass: 'Go on', hint: 'What you see, or feel', ...more } : { text, tap: true, ...more });
  const out = talk.reply.map((text) => ({ text, tap: true, ...from }));
  for (const c of talk.cards) {
    const at = { point: `card:${c.card - 1}`, card: c.card };
    out.push(...c.lines.map((text) => ({ text, tap: true, ...at })));
    if (c.ask) out.push(asking(c.ask, at));
  }
  out.push(...talk.close.lines.map((text) => ({ text, tap: true, whole: true })));
  if (talk.close.ask) out.push(asking(talk.close.ask, { pass: 'That’s enough for now', whole: true }));
  return [...out, TALK_END];
}

const SCRIPTS = { welcome: WELCOME, tour: TOUR, around: AROUND, one: ONE, three: THREE, book: BOOK, talk: TALK };

/**
 * A fresh run of one script. first: their first time, so he explains more. pictures: offer the picture reading after.
 * laying: the cards for a talk aren't down yet.
 */
export function sitDown(kind, { first = false, pictures = false, laying = true, shuffles, moves = 0, had = 0, opening = '', toured = false } = {}) {
  const fits = (l) => (l.first === undefined || l.first === first) && (l.pictures === undefined || l.pictures === pictures) && (l.toured === undefined || l.toured === toured) && (!l.laying || laying);
  return { kind, first, base: shuffles, moves, had, opening, i: 0, lines: SCRIPTS[kind].filter(fits), laid: kind === 'book', answer: '', said: [], question: '' };
}

const value = (v, s, sit) => (typeof v === 'function' ? v(s, sit) : v);

/** Where the sitting stands now: the line to say, or null when it is over. Moves past anything already done. */
export function whereAt(sit, s) {
  sit.base ??= s.shuffles;
  if (s.onTable > 0) sit.laid = true;
  else if (sit.laid && !['welcome', 'around'].includes(sit.kind)) return null; // the cards were gathered: the reader has moved on
  for (;;) {
    const l = sit.lines[sit.i];
    if (!l) return null;
    if (l.expand) { sit.lines.splice(sit.i, 1, ...l.expand(s)); continue; }
    if (l.skip?.(s, sit) || l.until?.(s, sit)) { sit.i += 1; continue; }
    return { line: l, text: value(l.text, s, sit), point: value(l.point, s, sit) || null, tap: value(l.tap, s, sit) || false };
  }
}
