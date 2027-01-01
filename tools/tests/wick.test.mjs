// Run from repo root: node tools/tests/wick.test.mjs  (what the crow says, and when)
import { sitDown, whereAt, guidebook, talkLines, options, LIMITS } from '../../public/table/sitting.js';
import { suggestion, comeback, remember, counting, STUCK, NEVER, GESTURES, WEEK, WHAT } from '../../public/table/hints.js';

const assert = (c, m) => { if (!c) throw Error(m); };
const star = { name: 'The Star', meaning: { keywordsUp: ['Hope', 'Manifestation', 'Renewal'], keywordsRev: ['Doubt'], upright: 'Hope returns. The Star is quiet guidance.', reversed: 'Tend your spirit.', advice: 'Move gently.' } };
const at = (n, up, over = {}) => ({ touch: true, inHand: false, shuffles: 0, moves: 0, decks: 1, fanned: false, reversed: 0, sameDeck: 0, looked: 0, dice: true, onTable: n, faceUp: up, cards: Array.from({ length: n }, (_, i) => ({ ...star, faceUp: i < up, reversed: false })), ...over });
const says = (sit, s) => whereAt(sit, s)?.text;
const heard = (sit, s) => { const all = []; for (let l; (l = whereAt(sit, s)); sit.i += 1) all.push(l); return all; };
const everything = [];

// Hello: short, because the app has already shown them how the table works
let sit = sitDown('welcome', { first: true });
let l = whereAt(sit, at(0, 0));
assert(l.line.low && l.tap && /Welcome to your table/.test(l.text), 'he welcomes them, low, and waits for a tap');
for (let i = 0; i < 2; i++) { everything.push(whereAt(sit, at(0, 0))); assert(whereAt(sit, at(0, 0)).tap, 'the hello waits for them'); sit.i += 1; }
l = whereAt(sit, at(0, 0));
assert(l.line.ask.map(([id]) => id).join() === 'tour,one', 'and then one choice, by what they want');

// One card
sit = sitDown('one', { first: true, pictures: true, shuffles: 4 });
let s = at(0, 0, { shuffles: 4 });
for (let i = 0; i < 3; i++) { assert(whereAt(sit, s).tap, 'nothing moves on by itself'); sit.i += 1; }
assert(whereAt(sit, s).line.ask.map(([id]) => id).join() === 'rev:yes,rev:no', 'then asks about reversals before anything is shuffled'); sit.i += 1;
assert(/shuffle/i.test(says(sit, s)), 'then asks for a shuffle');
assert(/set it down|Take your time/.test(says(sit, at(0, 0, { shuffles: 5, inHand: true }))), 'lets them take their time in hand');
assert(/draw one/.test(says(sit, at(0, 0, { shuffles: 5 }))), 'then one card');
assert(/Turn it over/.test(says(sit, at(1, 0, { shuffles: 5 }))), 'then turns it');
s = at(1, 1, { shuffles: 5 });
assert(whereAt(sit, s).line.ask.map(([id]) => id).join() === 'style:guide,style:pictures', 'then asks how they want to read it');
everything.push(whereAt(sit, s));
const pics = { ...sit, lines: [...sit.lines], style: 'pictures', i: sit.i + 1 };
assert(/picture/.test(says(pics, s)), 'from the pictures, without the book');
everything.push(...heard(pics, s));
sit.style = 'guide'; sit.i += 1;
assert(/Pick it up/.test(says(sit, s)), 'or with the guidebook: they pick it up, and its page comes with it');
s.looked = 1;
assert(/came in with/.test(says(sit, s)), 'and only talks again once they have looked');
const page = guidebook(star);
assert(/The Star\. The guidebook’s words for it are hope and renewal\./.test(page[0]) && page.includes('Move gently.'), 'a card read from the guidebook, with its advice: ' + page[0]);
let all = heard(sit, s);
everything.push(...all);
assert(all.at(-1).line.ask(s).map(([id]) => id).join() === 'one,three,end', 'and offers more');
assert(whereAt(sitDown('one', { first: true }), at(1, 0, { shuffles: 1 })).text.includes('Turn it over'), 'skips the opening for someone who just starts');
sit = sitDown('one', {}); whereAt(sit, at(1, 1));
assert(whereAt(sit, at(0, 0)) === null, 'steps back when the cards are gathered');

// Three, from the pictures
sit = sitDown('three', { first: true });
whereAt(sit, at(0, 0)); sit.i += 1; // past the reversals question
assert(says(sit, at(0, 0, { shuffles: 1 })) === 'Now draw three.' && says(sit, at(1, 0)) === 'Two more.' && says(sit, at(2, 0)) === 'One more.', 'counts them out');
assert(/How do you want to read them/.test(says(sit, at(3, 0))), 'then asks how to read them');
const booked = { ...sit, lines: [...sit.lines], style: 'guide', i: sit.i + 1 };
assert(heard(booked, at(3, 3)).filter((x) => x.line.do?.[0] === 'turn').every((x) => /The Star/.test(x.text)), 'with the guidebook, card by card');
sit.style = 'pictures'; sit.i += 1;
assert(whereAt(sit, at(3, 0)).line.do[0] === 'lay', 'then lays them in order');
all = heard(sit, at(3, 3));
everything.push(...all);
assert(all.slice(1, 4).map((x) => `${x.point} ${x.line.do.join(' ')}`).join() === 'card:0 turn 0,card:1 turn 1,card:2 turn 2', 'goes card to card');
assert(!all.some((x) => /hope/i.test(x.text)), 'and never says a meaning during the story');

// Talking it through
sit = sitDown('talk', { laying: true }); sit.i = 1; // past the reversals question
assert(/shuffle/.test(says(sit, at(0, 0))), 'lays cards first');
assert(!whereAt(sit, at(2, 1, { shuffles: 1 })).tap && whereAt(sit, at(2, 2)).tap, 'and waits until they are all face up');
sit = sitDown('talk', { laying: false });
assert(whereAt(sit, at(2, 2)).line.ask.map(([id]) => id).join() === 'begin,telling,end:notnow', 'asks before using a reading, and which kind');
sit.begun = true; sit.source = 'pictures';
assert(whereAt(sit, at(2, 2)).line.input === 'question', 'then starts from the cards already there');
assert(/Turn them over/.test(says(sitDown('talk', { laying: false }), at(2, 0))), 'but not from their backs');
const plan = { care: '', reply: [], cards: [{ card: 1, lines: ['a', 'b'], ask: 'c?' }, { card: 2, lines: ['d'], ask: '' }], close: { lines: ['e'], ask: 'f?' } };
let lines = talkLines(plan, { canReply: true });
assert(lines.map((x) => x.point || '-').join() === 'card:0,card:0,card:0,card:1,-,-,-', 'points at each card in turn');
assert(lines[2].input && lines[5].input && lines.at(-1).ask({ onTable: 1, cards: [] }).length === 4, 'they can answer, and there is an end');
assert(!talkLines(plan, { canReply: false }).some((x) => x.input), 'no asking once the replies are used');
assert(talkLines({ ...plan, care: 'x' }, { canReply: true }).length === 1, 'care comes alone');

// One card means one, and three means three
assert(LIMITS.one === 1 && LIMITS.three === 3 && !LIMITS.talk, 'each reading takes only the cards it uses');
// The first goodbye, and what tapping him offers
sit = sitDown('around', { opening: 'No problem.', had: 3 });
all = heard(sit, at(3, 3));
everything.push(...all);
assert(all[0].text === 'No problem.' && all.at(-1).line.ask[0][0] === 'tour', 'offers the drawer to anyone who hasn’t seen it');
assert(all.some((x) => x.point === 'dice' && x.line.do[0] === 'dice' && /clear these/.test(x.text)) && /^And I’ll set/.test(heard(sitDown('around', { had: 0 }), at(0, 0)).find((x) => x.point === 'dice').text), 'he clears the reading before the dice come out');
const seen = heard(sitDown('around', { toured: true }), at(0, 0));
everything.push(...seen);
assert(/right here/.test(seen.at(-1).text) && !seen.at(-1).line.ask.some(([id]) => id === 'tour'), 'and not to someone who has');
// The drawer, page by page, landing on the decks and letting go
all = heard(sitDown('tour', {}), at(0, 0, { drawer: true }));
everything.push(...all);
assert(all.map((x) => x.line.do?.[1]).join() === 'tools,cards,' && all.every((x) => x.tap && x.line.low && x.point === 'shelf') && all.at(-1).tap === 'Start exploring', 'ends on the decks, at their own pace');
for (const o of [options(at(0, 0)), options(at(2, 2)), options(at(0, 0), true), options({ ...at(2, 2), canTalk: true })]) { assert(o.ask.length >= 2 && o.ask.length <= 6, 'a short list'); everything.push(o, ...o.ask.map(([, text]) => ({ text }))); }

// Hints: stuck
const tries = counting();
assert(!tries.add('fan', 0) && !tries.add('fan', 5000) && tries.add('fan', 9000) === 'fan', 'three goes at the fan');
assert(!tries.add('flip', 0) && !tries.add('flip', 1000) && !tries.add('flip', 40000), 'but not spread out');
tries.solved('flip'); tries.add('flip', 41000);
assert(!tries.add('flip', 42000), 'and doing it clears the count');
// Hints: never tried, a week in, one that fits
const now = 100 * WEEK, m = remember(null, now);
assert(suggestion(at(0, 0, { sameDeck: 9 }), m, now + 1000) === null, 'leaves a new visitor alone');
assert(suggestion(at(0, 0, { sameDeck: 3 }), m, now + WEEK + 1).id === 'info', 'a week in, the story of the deck they always use');
assert(suggestion(at(3, 3, { canTalk: true }), m, now + WEEK + 1).id === 'talk', 'or talking through what is laid out');
assert(suggestion(at(0, 0), m, now + WEEK + 1).gesture, 'or a gesture');
assert(remember({ seen: ['x'], nap: true, sat: { one: 1 } }, now).since === now - WEEK, 'someone he already knew counts as settled in');
// Hints: maybe later
Object.assign(m, { later: { three: 1 }, laterAt: 4, finished: 5 });
assert(!comeback(m), 'not straight after they said it');
m.finished = 6;
assert(comeback(m).ask[0][0] === 'three', 'once, after another reading');
m.later.three = 2;
assert(!comeback(m), 'and then he drops it');

const words = [...everything.map((x) => x.text), ...guidebook(star), ...[...NEVER, ...GESTURES, ...Object.values(STUCK), ...Object.values(WHAT).map((text) => ({ text }))].map((x) => (typeof x.text === 'function' ? x.text({ touch: true }) : x.text))];
assert(guidebook({ ...star, reversed: true })[0].startsWith('The Star, upside down.'), 'reads an upside-down card as one');
assert(!words.some((t) => /\bAI\b|manifest|\brub\b|—/i.test(t)), 'voice rules');
// Piece-aware nouns: runes, tiles, cards, and mixed tables
const runeState = (n, up = n) => at(n, up, { deck: 'elder-futhark', canTalk: true, cards: Array.from({ length: n }, () => ({ ...star, faceUp: true, reversed: false, deckId: 'elder-futhark' })) });
assert(options(runeState(3)).ask.map(([, t]) => t).slice(0, 3).join('|') === 'Read these runes|Write about these runes|Share these runes', 'calls multiple runes runes');
assert(options(runeState(1)).ask.map(([, t]) => t).slice(0, 3).join('|') === 'Read this rune|Write about this rune|Share this rune', 'calls one rune this rune');
assert(options(runeState(0), true).ask[0][1] === 'One rune', 'offers one rune');
const tileState = at(2, 2, { deck: 'celestial-tiles', canTalk: true, cards: [{ ...star, faceUp: true, deckId: 'celestial-tiles' }, { ...star, faceUp: true, deckId: 'celestial-tiles' }] });
assert(options(tileState).ask.map(([, t]) => t).slice(0, 3).join('|') === 'Read these tiles|Write about these tiles|Share these tiles', 'calls tiles tiles');
const mixState = at(2, 2, { deck: 'elder-futhark', canTalk: true, cards: [{ ...star, faceUp: true, deckId: 'elder-futhark' }, { ...star, faceUp: true, deckId: 'rws-1909' }] });
assert(options(mixState).ask.map(([, t]) => t).slice(0, 3).join('|') === 'Read what’s here|Write about what’s here|Share what’s here', 'calls mixed pieces what’s here');
assert(options(at(2, 2, { deck: 'rws-1909', canTalk: true })).ask.map(([, t]) => t).slice(0, 3).join('|') === 'Read these cards|Write about these cards|Share these cards', 'still calls cards cards');
const runeThree = heard(Object.assign(sitDown('three', { first: true }), { style: 'pictures' }), at(3, 3, { deck: 'elder-futhark', cards: runeState(3).cards }));
assert(/Three runes this time/.test(says(Object.assign(sitDown('three', { first: true }), { i: 1 }), runeState(0))) && runeThree.some((x) => x.tap === 'Next rune'), 'three-rune reading uses rune nouns');
console.log('PASS: the crow waits for them, goes at their pace, helps when they are stuck, and otherwise keeps quiet');

// A clarifying card: offered once a talk ends, waits for one more, then reads it
{
  const card = { name: 'The Star', faceUp: true, reversed: false, meaning: { upright: 'Hope.' } };
  const end = talkLines(plan, { canReply: false }).at(-1);
  assert(end.ask({ onTable: 1, cards: [card] })[0][0] === 'clarify', 'offers a clarifier after talking');
  const sit = sitDown('clarify', { had: 1, shuffles: 0 });
  assert(whereAt(sit, { onTable: 1, faceUp: 1, shuffles: 0, cards: [card] }).point === 'draw', 'asks for one more');
  assert(whereAt(sit, { onTable: 2, faceUp: 1, shuffles: 0, cards: [card, { ...card, faceUp: false }] }).text === 'Turn it over.', 'then turns it');
}

{ // a used-up day: his words, the app's numbers, and membership only where it can be bought
  const { refusal } = await import('../../public/table/wick.js');
  const ids = (l) => l.ask.map((a) => a[0]).join();
  const free = refusal({ reason: 'limit', limit: 3 }, { ready: true });
  if (ids(free) !== 'member,book,end' || !free.note.includes('Members get 10')) throw new Error('free limit ' + JSON.stringify(free));
  if (ids(refusal({ reason: 'limit', limit: 3 }, null)) !== 'book,end') throw new Error('no payments, no offer');
  if (ids(refusal({ reason: 'limit', limit: 10 }, { ready: true, member: true })) !== 'book,end') throw new Error('member offered membership');
  if (ids(refusal({ reason: 'limit', limit: 1, signin: true }, null)) !== 'join,book,end') throw new Error('signed out');
  if (refusal({ reason: 'unavailable' }, null).note) throw new Error('outage is not a limit');
}
