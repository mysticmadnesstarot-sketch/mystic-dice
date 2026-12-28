// Run from repo root: node tools/tests/wick.test.mjs
import { TIPS, nextTip } from '../../public/table/wick.js';
import { sitDown, whereAt, guidebook } from '../../public/table/sitting.js';

const assert = (c, m) => { if (!c) throw Error(m); };
const table = { onTable: 0, faceUp: 0, reversed: 0, fanned: false, candleUnlit: true, readings: 0, gathers: 0, idle: 0, sameDeck: 0 };
assert(nextTip({ ...table, idle: 20000 }, []) === null, 'nothing to say to an untouched table');
assert(nextTip({ ...table, idle: 20000, sameDeck: 5 }, []).id === 'decks', 'other decks after a while with one');
assert(nextTip({ ...table, idle: 20000, sameDeck: 5 }, TIPS.map((t) => t.id)) === null, 'each line is said once');

// Walks a sitting the way a reader would, collecting what he says
const star = { name: 'The Star', meaning: { keywordsUp: ['Hope', 'Manifestation', 'Renewal'], keywordsRev: ['Doubt'], upright: 'Hope returns. The Star is quiet guidance.', reversed: 'Tend your spirit.', advice: 'Move gently.' } };
const at = (n, up, over = {}) => ({ ...table, touch: true, inHand: false, shuffles: 0, onTable: n, faceUp: up, cards: Array.from({ length: n }, (_, i) => ({ ...star, faceUp: i < up, reversed: false })), ...over });
const says = (sit, s) => whereAt(sit, s)?.text;

let sit = sitDown('one', true, 4);
let s = at(0, 0, { shuffles: 4 });
assert(/take away from the cards/.test(says(sit, s)), 'opens on their intention');
sit.i += 3;
assert(/shuffle/i.test(says(sit, s)), 'then asks for a shuffle');
s = at(0, 0, { shuffles: 5, inHand: true });
assert(/set it down/.test(says(sit, s)), 'lets them take their time in hand');
s = at(0, 0, { shuffles: 5 });
assert(/draw one/.test(says(sit, s)), 'then one card');
assert(/Turn it over/.test(says(sit, at(1, 0, { shuffles: 5 }))), 'then turns it');
s = at(1, 1, { shuffles: 5 });
const first = says(sit, s);
assert(/The Star\. The guidebook’s words for it are hope and renewal\./.test(first), 'reads the card from the guidebook: ' + first);
let heard = [];
for (let l; (l = whereAt(sit, s)); sit.i += 1) heard.push(l);
assert(heard.some((l) => l.text === 'Move gently.'), 'with its advice');
assert(heard.at(-1).line.ask.some(([id]) => id === 'three'), 'and offers three cards');
assert(whereAt(sitDown('one', true, 0), at(1, 0, { shuffles: 1 })).text.includes('Turn it over'), 'skips the opening for someone who just starts');
sit = sitDown('one', false, 0); whereAt(sit, at(1, 1));
assert(whereAt(sit, at(0, 0)) === null, 'steps back when the cards are gathered');

sit = sitDown('three', true, 0);
whereAt(sit, at(0, 0));
assert(says(sit, at(0, 0, { shuffles: 1 })) === 'Now draw three.' && says(sit, at(1, 0)) === 'Two more.' && says(sit, at(2, 0)) === 'One more.', 'counts them out');
s = at(3, 3);
heard = [];
for (let l; (l = whereAt(sit, s)); sit.i += 1) heard.push(l);
assert(heard.slice(0, 3).map((l) => l.point).join() === 'card:0,card:1,card:2', 'goes card to card');
assert(!heard.some((l) => /hope/i.test(l.text)), 'and never says a meaning during the story');
assert(guidebook({ ...star, reversed: true })[0].startsWith('The Star, upside down.'), 'reads an upside-down card as one');
const voice = [...TIPS.map((t) => t.text), ...heard.map((l) => l.text), ...guidebook(star)];
assert(!voice.some((t) => /\bAI\b|manifest/i.test(t)), 'voice rules');
console.log('PASS: the crow sits with them, waits for them, and otherwise keeps quiet');
