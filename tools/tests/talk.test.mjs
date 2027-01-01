// Run from repo root: node tools/tests/talk.test.mjs  (the crow's conversation, server side; no real AI call)
import { DatabaseSync } from 'node:sqlite';
import { onRequest } from '../../functions/api/account/reading.js';
const assert = (c, m) => { if (!c) throw Error(m); };
const sql = new DatabaseSync(':memory:');
sql.exec('CREATE TABLE counters (key TEXT PRIMARY KEY, value TEXT, expires INTEGER)');
const COUNTERS = { prepare: (q) => ({ bind: (...a) => ({
  first: async (col) => { const r = sql.prepare(q).get(...a); return r ? (col ? r[col] : r) : null; },
  run: async () => sql.prepare(q).run(...a), all: async () => ({ results: sql.prepare(q).all(...a) }) }) }) };
let sent, reply, status = 200;
globalThis.fetch = async (url, o) => { sent = JSON.parse(o.body); return new Response(JSON.stringify({ content: [{ text: JSON.stringify(reply) }] }), { status }); };
const env = { COUNTERS, ANTHROPIC_API_KEY: 'test' };
const call = async (body, host = 'test-preview.x.pages.dev') => {
  const r = await onRequest({ env, request: new Request(`https://${host}/api/account/reading`, { method: 'POST', headers: { 'content-type': 'application/json', 'CF-Connecting-IP': '1.2.3.4' }, body: JSON.stringify(body) }) });
  return { s: r.status, j: await r.json() };
};
const cards = [{ name: 'The Fool', about: 'A dog leaps at his heels.', means: 'Beginnings.' }, { name: 'The Star', reversed: true }];
const plan = { care: '', cards: [{ card: 1, lines: ['He’s looking up — not down.'], ask: 'What’s the dog doing?' }, { card: 2, lines: ['Water, both ways.'], ask: '' }, { card: 9, lines: ['no such card'] }], close: { lines: ['One thought.'], ask: 'What now?' } };
reply = plan;
assert((await call({ talk: { step: 'start' }, cards }, 'divinary.app')).s === 404, 'not on the live site');
let r = await call({ talk: { step: 'start' }, cards, q: 'Should I go?', deckName: '1909 Tarot' });
assert(r.j.mode === 'talk' && r.j.left === 0 && /^[a-f0-9]{32}$/.test(r.j.id), 'starts, and counts as the one free reading');
assert(r.j.talk.cards.length === 2 && r.j.talk.cards[0].lines[0] === 'He’s looking up, not down.', 'tidies what came back');
assert(sent.messages[0].content.includes('2. The Star (upside down)') && sent.messages[0].content.includes('Should I go?'), 'sends the cards and the question');
assert(/Never refer to "the guidebook"/.test(sent.system) && /runes for runes/.test(sent.system), 'system prompt forbids guidebook talk and keeps piece nouns');
assert(sent.messages[0].content.includes('Traditional meaning: Beginnings.') && !/This deck's guidebook/i.test(sent.messages[0].content), 'labels meanings without guidebook phrasing');
const id = r.j.id;
assert((await call({ talk: { step: 'start' }, cards })).j.reason === 'limit', 'a second one waits');
reply = { reply: ['That fits.'], cards: [{ card: 1, lines: ['again'] }, { card: 2, lines: ['Next.'] }], close: { lines: [], ask: '' } };
r = await call({ talk: { step: 'reply', id, at: 1, said: [{ who: 'crow', text: 'What’s the dog doing?' }, { who: 'reader', text: 'Warning him' }] }, cards });
assert(r.j.mode === 'talk' && r.j.turns === 7 && r.j.talk.cards.length === 1 && r.j.talk.cards[0].card === 2, 'answers, then goes on from where they were');
assert(sent.messages[0].content.includes('Reader: Warning him'), 'hears them');
status = 400;
assert((await call({ talk: { step: 'reply', id, at: 1, said: [] }, cards })).j.reason === 'unavailable', 'a failed call');
status = 200;
for (let i = 0; i < 7; i++) r = await call({ talk: { step: 'reply', id, at: 2, said: [] }, cards });
assert(r.j.mode === 'talk' && r.j.turns === 0, 'the failed call was not counted');
assert((await call({ talk: { step: 'reply', id, at: 2, said: [] }, cards })).j.reason === 'over', 'replies have an end');
assert((await call({ talk: { step: 'reply', id: 'f'.repeat(32), said: [] }, cards })).j.reason === 'over', 'no replies without a talk');
sql.exec('DELETE FROM counters');
reply = { care: 'I’m worried about you.', ...plan, care: 'I’m worried about you.' };
r = await call({ talk: { step: 'start' }, cards, q: 'x' });
assert(r.j.talk.care && !r.j.talk.cards.length, 'care comes alone');
sql.exec('DELETE FROM counters');
reply = { care: '', cards: [{ card: 1, lines: ['An open torch.'], ask: '' }], close: { lines: ['Warmth.'], ask: '' } };
r = await call({ talk: { step: 'start' }, cards: [{ name: 'Kenaz', means: 'Light and craft.' }], deckName: 'Elder Futhark Runes' });
assert(r.j.mode === 'talk' && sent.messages[0].content.includes('Set: Elder Futhark Runes') && sent.messages[0].content.includes('Runes on the table'), 'uses rune phrasing for Elder Futhark Runes');
// From the pictures: the art goes, the names and meanings don't
sql.exec('DELETE FROM counters');
reply = plan;
r = await call({ talk: { step: 'start' }, picture: '/9j/AAAA', cards: [{ name: 'The Fool', means: 'Beginnings.' }, { name: 'The Star', reversed: true }], deckName: '1909 Tarot' });
const [img, words] = sent.messages[0].content;
assert(r.j.mode === 'talk' && img.type === 'image' && img.source.data === '/9j/AAAA', 'sends the picture');
assert(!/The Fool|The Star|Beginnings|1909/.test(words.text) && words.text.includes('Upside down: 2.'), 'and only how the cards lie');
sql.exec('DELETE FROM counters');
r = await call({ talk: { step: 'start' }, picture: 'not a picture<', cards });
assert(typeof sent.messages[0].content === 'string', 'anything else is not sent as a picture');
console.log('PASS: the conversation starts, answers, ends, and never runs on the live site');
