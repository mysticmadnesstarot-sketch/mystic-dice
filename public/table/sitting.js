// What the crow says when he sits with someone, and when each line is over.
//   welcome  hello, once the app has shown them how the table works, then: a guided reading, or the drawer
//   tour     a quick look in the drawer, page by page: what each kind of thing is for and where it comes from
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

const RUNE_DECKS = new Set(['elder-futhark']);
const TILE_DECKS = new Set(['celestial-tiles', 'animal-arcana']);
const kindOf = (id) => (RUNE_DECKS.has(id) ? 'rune' : TILE_DECKS.has(id) ? 'tile' : 'card');

/** What the crow calls whatever is currently in hand or on the cloth. */
export function pieceOf(s) {
  const ids = s?.onTable > 0 && s.cards?.some((c) => c.deckId)
    ? [...new Set(s.cards.map((c) => kindOf(c.deckId)))]
    : [kindOf(s?.deck)];
  const k = ids.length === 1 ? ids[0] : 'mix';
  if (k === 'rune') return { one: 'rune', many: 'runes', set: 'runes', mixed: false };
  if (k === 'tile') return { one: 'tile', many: 'tiles', set: 'tiles', mixed: false };
  if (k === 'mix') return { one: 'piece', many: 'pieces', set: 'table', mixed: true };
  return { one: 'card', many: 'cards', set: 'deck', mixed: false };
}

const these = (s) => {
  const p = pieceOf(s);
  if (p.mixed) return 'what’s here';
  return s.onTable === 1 ? `this ${p.one}` : `these ${p.many}`;
};

// He never explains a control. `hand` is the move the app shows, without words, if they stall (app.js, showHand).
const shuffling = (words) => ({ point: 'deck', hand: 'shuffle', text: (s, sit) => (s.inHand ? 'Take your time with it.' : value(words, s, sit)), until: handled });
const settle = { hand: 'set', skip: (s) => !s.inHand, until: (s) => !s.inHand, text: 'Keep going as long as you like. When it feels done, set it down.' };
const facedown = (s) => `card:${Math.max(0, s.cards.findIndex((c) => !c.faceUp))}`;
const turning = (n, words) => ({ point: facedown, hand: 'turn', until: (s) => s.faceUp >= n, text: words });

// By now the app has shown them how the table works, so he comes in for the part that is his.
const WELCOME = [
  { low: true, tap: true, text: 'Hi. Welcome to your table. Make it sacred in your own way.' },
  { tap: true, text: 'I know the cards and the tools, and where they come from. The intuition’s already yours.' },
  { text: 'Your drawer up top holds decks, dice, and divination and ritual tools from around the world. Want a quick look inside, or would you rather start with a guided reading?',
    ask: [['tour', 'Show me the drawer'], ['one', 'Guide me through a reading']] },
];

// Asked before anything is shuffled: reversals are optional, and best chosen ahead
const REVERSALS = { skip: handled, text: (s) => `Before we start: are we reading reversals, the ${pieceOf(s).many} that land upside down? It’s your choice, and it’s best made now.`,
  ask: [['rev:yes', 'Read reversals'], ['rev:no', 'Upright only']] };

// The two ways of reading, asked once the cards are down
function styled(it) {
  return { text: `How do you want to read ${it}?`, ask: [['style:guide', 'With the guidebook'], ['style:pictures', 'From the pictures']] };
}

// One card, and one only: the table deals no more while he is reading it (LIMITS).
const ONE = [
  { first: true, tap: true, skip: handled, text: (s) => `Take a moment before we start. What do you want to take away from the ${pieceOf(s).many}?` },
  { first: true, tap: true, skip: handled, text: 'Some guidance, some clarity, a new way to look at something. No need to tell me. Just hold it.' },
  { first: true, tap: true, skip: handled, text: (s) => `The ${pieceOf(s).many} don’t control you. They help you hear what you already know.` },
  REVERSALS,
  { first: true, ...shuffling('When you’re ready, shuffle.') },
  { first: false, ...shuffling((s) => `One ${pieceOf(s).one}. Hold what you want to take away from it, and shuffle.`) },
  settle,
  { point: 'draw', until: (s) => s.onTable > 0, text: 'When it feels right, draw one.' },
  turning(1, (s) => (s.cards[0]?.jumped ? 'That one jumped out on its own. Turn it over.' : 'There it is. Turn it over.')),
  // How to read it comes after it is down, so either way works for one card or for three
  styled('it'),
  // Its meaning opens the way it always does. He waits while they read.
  { style: 'guide', point: 'card:0', hand: 'open', until: (s) => s.looked > 0, text: (s) => (pieceOf(s).one === 'card' ? 'Pick it up and stay with it a minute. Its page from the guidebook comes with it.' : 'Pick it up and stay with it a minute. Its meaning comes with it.') },
  { style: 'guide', point: 'card:0', tap: true, text: 'Hold that up against what you came in with. Where do they touch?' },
  { style: 'guide', first: true, tap: true, text: 'Nothing here is set in stone. It’s one more way to see where you are, and what you do with it is yours.' },
  { style: 'guide', first: true, tap: true, text: (s) => (pieceOf(s).one === 'card' ? 'That’s the simplest way to read. The guidebook speaks, and you trust it found you at the right time.' : 'That’s the simplest way to read. You hear what the tradition says, and trust it found you at the right time.') },
  { style: 'guide', text: 'Want to keep going?', ask: (s) => [['one', `One more ${pieceOf(s).one}`], ['three', `Three ${pieceOf(s).many}`], ['end', 'That’s all for now']] },
  { style: 'pictures', point: 'card:0', tap: true, text: (s) => (pieceOf(s).one === 'card' ? 'Leave the guidebook shut. You don’t need it to read a picture. What’s happening in this one?' : 'Don’t look it up yet. You don’t need notes to feel what’s here. What stands out in this one?') },
  { style: 'pictures', point: 'card:0', tap: true, text: 'Hold that up against what you came in with. Where do they touch?' },
  { style: 'pictures', text: 'That’s a reading too, and you didn’t need to know a single meaning.', ask: [['book', 'What does the book say?'], ['keep', 'Write it down'], ['end', 'Done']] },
];

const left = (s) => 3 - s.onTable;
const told = (i) => ({ style: 'guide', point: `card:${i}`, do: ['turn', i], tap: i < 2 ? (s) => `Next ${pieceOf(s).one}` : true, text: (s) => (s.cards[i] ? guidebook(s.cards[i], { brief: true })[0] : '') });
// He sets the three in the order they came and turns each one as they reach it, so the story opens a card at a time.
const THREE = [
  REVERSALS,
  shuffling((s) => `Three ${pieceOf(s).many} this time. Hold what you came with, and shuffle.`),
  settle,
  { point: 'draw', until: (s) => s.onTable >= 3, text: (s) => (left(s) > 2 ? 'Now draw three.' : left(s) > 1 ? 'Two more.' : 'One more.') },
  styled('them'),
  { do: ['lay'], tap: true, text: 'That’s three. I’ll set them in the order they came to you, and turn each one as we get to it.' },
  { style: 'pictures', point: 'card:0', do: ['turn', 0], tap: (s) => `Next ${pieceOf(s).one}`, text: (s) => (pieceOf(s).one === 'card' ? 'Leave the guidebook shut. You don’t need it to read a picture. What’s happening in this one?' : 'Don’t look it up yet. You don’t need notes to feel what’s here. What stands out in this one?') },
  { style: 'pictures', point: 'card:1', do: ['turn', 1], tap: (s) => `Next ${pieceOf(s).one}`, text: 'Now this one’s beside it. Does the story carry on, or turn?' },
  { style: 'pictures', point: 'card:2', do: ['turn', 2], tap: true, text: 'And the last. Where does it end up?' },
  { style: 'pictures', tap: true, text: (s) => `Tell yourself the whole thing, first ${pieceOf(s).one} to last. What does it have to do with what you came in with?` },
  { style: 'pictures', text: 'That’s a reading too, and you didn’t need to know a single meaning.', ask: [['book', 'What does the book say?'], ['keep', 'Write it down'], ['end', 'Done']] },
  told(0), told(1), told(2),
  { style: 'guide', text: 'Put the three side by side with what you came in with. What’s the story?', ask: [['keep', 'Write it down'], ['end', 'Done']] },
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
  { do: ['drawer', 'tools'], text: 'This is your drawer. In here are other ways to ask. People have cast dice, coins and tiles for guidance for thousands of years, and they’ve always looked up at the sky.' },
  { do: ['drawer', 'cards'], text: 'Then the cards. Tarot started as a game in Italy, almost six hundred years ago. Every deck in here has its own story and its own way of speaking.' },
  { tap: 'Start exploring', text: 'Your journal lives on the Journal button below. It tracks today’s sky, and your readings land there.' },
].map((l) => ({ point: 'shelf', low: true, tap: true, ...l }));

/** What he offers when someone taps him. more: they asked for a reading, so which kind. */
export function options(s, more = false) {
  const p = pieceOf(s);
  const talk = (words) => (s.canTalk ? [['talk', words]] : []);
  // Showing them round is said until it's done once: after that they know where things are
  const look = s.toured ? [] : [['tour', 'A quick look at the drawer and tools']];
  const walk = s.walked ? [] : [['walk', 'Show me how the table works']];
  if (more) return { text: 'What kind?', ask: [['one', `One ${p.one}`], ['three', `Three ${p.many}`], ...talk(p.one === 'card' ? 'Talk a spread through' : 'Talk a reading through')] };
  if (s.onTable > 0) {
    const it = these(s);
    // Where he can talk, he does the reading himself: one "Read", no panel
    if (s.canTalk) return { text: 'What next?', again: true, ask: [['talk', `Read ${it}`], ['keep', `Write about ${it}`], ...(s.faceUp ? [['share', `Share ${it}`]] : []), ['more', 'Start a new reading'], ...look] };
    return { text: 'What next?', again: true, ask: [['sheet', `Read ${it}`], ['keep', `Write about ${it}`], ['more', 'Start a new reading'], ...look] };
  }
  return { text: 'What would you like to do?', ask: [['more', 'A reading, with you'], ...look, ['dice', 'Cast some dice'], ...walk, ['treat', 'Give the bird a treat'], ['lantern', 'I’m good for now']] };
}

/** How many cards each of his readings uses. */
export const LIMITS = { one: 1, three: 3 };

/** Their birth chart, switched where the question is asked. */
export const chartLabel = (on) => (on ? 'With my birth chart ✓' : 'Add my birth chart');

const BOOK = [
  { expand: (s) => s.cards.map((c, i) => [c, i]).filter(([c]) => c.faceUp).slice(0, 10).map(([c, i], n, all) => ({ text: guidebook(c, { brief: true })[0], point: `card:${i}`, tap: n < all.length - 1 ? `Next ${pieceOf(s).one}` : true })) },
  { text: 'Does that change your story, or back it up? Either one’s worth knowing.', ask: (s) => [...clarifier(s), ['keep', 'Write it down'], ['end', 'Done']] },
];

const allUp = (s) => s.onTable > 0 && s.faceUp === s.onTable;
const TALK = [
  { ...REVERSALS, laying: true },
  { laying: true, ...shuffling('Hold what’s on your mind, and shuffle.') },
  { laying: true, ...settle },
  { laying: true, point: (s) => (s.onTable && !allUp(s) ? facedown(s) : 'draw'), tap: (s) => (allUp(s) ? 'That’s all of them' : false),
    text: (s) => (!s.onTable ? 'Draw as many as you like. One is plenty.' : allUp(s) ? 'Draw another, or we can look at what’s here.' : 'Draw more if you like, and turn them over when you’re ready.') },
  // cards that were already down, still face down: he can't read the backs
  { point: (s) => facedown(s), until: (s) => allUp(s), text: 'Turn them over, and I’ll read them.' },
  // A reading is one of the day's few, so nothing is used until they say so (the app's voice, not the bird's)
  { skip: (s, sit) => sit.begun || Boolean(s.reads && !(s.reads.left > 0)), text: (s) => (s.reads ? `You have ${s.reads.left} of ${s.reads.limit} readings left today. How shall we read ${these(s)} on the table?` : `How shall we read ${these(s)} on the table?`),
    ask: [['begin', 'Guided reading'], ['telling', 'The bird’s telling'], ['end:notnow', 'Not now']] },
  // What the bird reads from: the art as it lies, or each card's page
  { skip: (s, sit) => !sit.begun || Boolean(sit.source) || !s.cards.every((c) => !c.faceUp || c.image), text: 'From the pictures, or with the guidebook?',
    ask: [['pictures', 'From the pictures'], ['guidebook', 'With the guidebook']] },
  { input: 'question', pass: 'Keep it to myself', hint: 'A question, or what’s going on', text: 'What are we looking at? Tell me, or keep it to yourself.',
    ask: (s) => (s.chart === null || s.chart === undefined ? [] : [['chart', chartLabel(s.chart)]]) },
  { wait: 'start', text: 'Let me have a look.' },
];
// Once they've talked it over, one more card to shed light on it (while the cloth has room)
const clarifier = (s) => (s.onTable < 10 ? [['clarify', `Draw a clarifying ${pieceOf(s).one}`]] : []);
const TALK_END = { text: 'Good talking it through with you.', ask: (s) => [...clarifier(s), ['keep', 'Keep this'], ['share', 'Share this'], ['end', 'Done']] };
const newest = (s) => Math.max(0, s.cards.length - 1);
const CLARIFY = [
  { point: 'draw', until: (s, sit) => s.onTable > sit.had, text: (s) => `Ask what you're still unsure of, then draw one more ${pieceOf(s).one}.` },
  { point: (s) => `card:${newest(s)}`, hand: 'turn', until: (s) => s.faceUp >= s.onTable, text: 'Turn it over.' },
  { point: (s) => `card:${newest(s)}`, text: (s) => guidebook(s.cards[newest(s)], { brief: true })[0], tap: true },
  { text: 'What does it add to what you had?', ask: (s) => [...(s.canTalk ? [['clarifytalk', 'Talk it through']] : []), ['keep', 'Keep this'], ['end', 'Done']] },
];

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

const SCRIPTS = { welcome: WELCOME, tour: TOUR, around: AROUND, one: ONE, three: THREE, book: BOOK, talk: TALK, clarify: CLARIFY };

/**
 * A fresh run of one script. first: their first time, so he explains more. pictures: offer the picture reading after.
 * laying: the cards for a talk aren't down yet.
 */
export function sitDown(kind, { first = false, pictures = false, laying = true, shuffles, moves = 0, had = 0, opening = '', toured = false } = {}) {
  const fits = (l) => (l.first === undefined || l.first === first) && (l.pictures === undefined || l.pictures === pictures) && (l.toured === undefined || l.toured === toured) && (!l.laying || laying);
  return { kind, first, base: shuffles, moves, had, opening, i: 0, lines: SCRIPTS[kind].filter(fits), laid: kind === 'book', answer: '', said: [], question: '' };
}

export const value = (v, s, sit) => (typeof v === 'function' ? v(s, sit) : v);

/** Where the sitting stands now: the line to say, or null when it is over. Moves past anything already done. */
export function whereAt(sit, s) {
  sit.base ??= s.shuffles;
  if (s.onTable > 0) sit.laid = true;
  else if (sit.laid && !['welcome', 'around'].includes(sit.kind)) return null; // the cards were gathered: the reader has moved on
  for (;;) {
    const l = sit.lines[sit.i];
    if (!l) return null;
    if (l.style && l.style !== sit.style) { sit.i += 1; continue; }
    if (l.expand) { sit.lines.splice(sit.i, 1, ...l.expand(s)); continue; }
    if (l.skip?.(s, sit) || l.until?.(s, sit)) { sit.i += 1; continue; }
    return { line: l, text: value(l.text, s, sit), point: value(l.point, s, sit) || null, tap: value(l.tap, s, sit) || false };
  }
}
