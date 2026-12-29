// Run from repo root: node tools/tests/today.test.mjs
process.env.TZ = 'America/Los_Angeles';
import fs from 'node:fs';
import vm from 'node:vm';
const { dayPage, skyDates, comingUp, AREAS, LEVELS } = await import('../../public/sky/today.js');
const { patterns, dayFrom } = await import('../../public/journal/store.js');
const assert = (v, m) => { if (!v) throw Error(m); };
const box = { window: {}, self: {}, Date }; box.globalThis = box; vm.createContext(box);
vm.runInContext(fs.readFileSync('public/astronomy-engine.js', 'utf8'), box);
const A = box.Astronomy || box.window.Astronomy || box.self.Astronomy;
const natal = { instant: Date.UTC(1988, 4, 17, 14, 20), timeUnknown: true };

for (const chart of [null, natal]) {
  const levels = [0, 0, 0, 0, 0, 0]; let last = null, same = 0, n = 0;
  for (let i = 0, day = '2026-12-29'; i < 240; i++, day = dayFrom(day, 1)) {
    const d = dayPage(A, day, { natal: chart }); n += 1;
    assert(d.areas.map((a) => a.name).join() === AREAS.join() && d.areas.every((a) => a.line && a.why && a.word === LEVELS[a.level]), `every part of life has a level, a line and a reason: ${day}`);
    assert(d.dos.length === 3 && d.donts.length === 3 && new Set([...d.dos, ...d.donts]).size === 6 && [...d.dos, ...d.donts].every(Boolean), `three to do, three not to: ${day}`);
    const said = [d.headline, d.story, d.plain, d.mood, ...d.areas.flatMap((a) => [a.line, a.why]), ...d.dos, ...d.donts].join(' ');
    assert(!/undefined|null|NaN|\{|manifest|—/i.test(said) && !/(^|\s)I(\s|’)/.test(said.replace(/“[^”]*”/g, '').replace('I Ching', '')), `clean words on ${day}: ${said}`);
    assert(d.headline.length <= 62, `the headline is short: ${d.headline}`);
    assert(d.story.length >= 24 && d.story.length <= 104, `the story is a sentence or two: ${d.story.length} ${d.story}`);
    assert(!last || last.story !== d.story || last.headline === d.headline, `no story twice running: ${day}`);
    assert(d.areas.every((a) => (a.level === 1 || a.level === 2 ? a.band === 'low' : a.level === 3 ? a.band === 'mid' : a.band === 'high')), 'dots and words agree');
    if (last && last.headline === d.headline) same += 1;
    for (const a of d.areas) levels[a.level] += 1;
    last = d;
  }
  assert(same <= n * 0.03, `the headline hardly ever repeats two days running: ${same}`);
  const share = levels.map((x) => x / (n * 5));
  assert(share[1] > 0.02 && share[5] > 0.02 && share[3] < 0.55 && share[1] < 0.25 && share[5] < 0.25, `every level gets used: ${share.map((x) => x.toFixed(2))}`);
}
const a = dayPage(A, '2026-12-29'), b = dayPage(A, '2026-12-29', { now: new Date('2026-12-29T22:00:00-08:00') });
assert(a.headline === b.headline && JSON.stringify(a.areas) === JSON.stringify(b.areas), 'a day says the same thing morning and night');
assert(/Sun squares Saturn/.test(a.standout.text) && /twice a year/.test(a.standout.more), 'what stands out, and how often it comes');
assert(dayPage(A, '2026-12-29', { natal }).personal && !a.personal, 'it knows whether this is about them');
const k = skyDates(A, '2026-12-29', { now: new Date('2026-12-29T12:00:00-08:00') });
assert(k.moon.sign === 'Virgo' && k.moon.next === 'Libra' && k.lit > 55 && k.lit < 75 && !k.waxing, `the Moon: ${JSON.stringify(k.moon)} ${k.lit}`);
assert(k.back.map((x) => x.name).join() === 'Jupiter,Uranus' && k.back.every((x) => x.until > new Date('2027-01-01')), 'retrogrades and when they end');
const soon = comingUp(A, '2026-12-29');
assert(soon.length && soon.every((x) => x.day > '2026-12-29' && x.text) && /Last quarter/.test(soon[0].text), 'what is coming up');

// Patterns come only from what they kept
const now = new Date('2026-12-29T12:00:00-08:00').getTime(), card = (name, i, x = {}) => ({ deck: 'd', id: name, name, position: '', reversed: false, drawn: now - i * 1000, ...x });
const entry = (id, daysAgo, cards) => ({ v: 1, id, at: now - daysAgo * 864e5, spread: { id: 'free' }, decks: [], cards, note: '', question: '', reading: null });
assert(patterns([], now).length === 0 && patterns([entry('a', 1, [card('The Sun', 1)])], now).length === 0, 'nothing to say yet, so nothing said');
let p = patterns([entry('a', 9, [card('The Tower', 1)]), entry('b', 0, [card('The Tower', 2)])], now);
assert(p[0].text === 'The Tower, twice' && /^In 9 days/.test(p[0].more), `a card that repeats: ${JSON.stringify(p[0])}`);
p = patterns([entry('a', 2, ['Two', 'Three', 'Four'].map((x, i) => card(`${x} of Cups`, i))), entry('b', 1, ['Five', 'Six'].map((x, i) => card(`${x} of Cups`, i + 9)).concat(card('The Star', 20)))], now);
assert(p.some((x) => x.text === 'Mostly Cups lately' && /5 of your last 6/.test(x.more)), `a suit that follows them: ${JSON.stringify(p)}`);
assert(patterns([0, 1, 2].map((i) => entry(`r${i}`, i, [])), now).some((x) => x.text === '3 days in a row'), 'days running');
assert(!patterns([entry('a', 45, [card('The Tower', 1)]), entry('b', 0, [card('The Tower', 2)])], now).length, 'only the last 30 days count');
console.log('today: ok');
