// Run from repo root: node tools/tests/journal.test.mjs
import fs from 'node:fs';
import { dayOf, dayFrom, momentOn, entriesOn, daysIn, dayNumber, growEntry, isNewAsk, makeEntry, readingFrom, findKept, mergeEntry, groupByMonth, searchEntries, repeatLine, journalText, entryText, tableKey, trouble } from '../../public/journal/store.js';
const assert = (v, m) => { if (!v) throw Error(m); };

const rws = { id: 'rws-1909', name: 'Rider-Waite-Smith' }, oz = { id: 'jtow-pocket', name: 'Oz & Wonderland Pocket' };
const three = { id: 'three-card', name: 'Three-Card' }, free = { id: 'free', name: 'Free Table' };
const lay = (id, name, drawnAt, more = {}) => ({ card: { id, name, drawnAt, imageUrl: `/x/${id}.webp` }, manifest: rws, faceUp: true, reversed: false, slotLabel: null, ...more });
const at = (y, m, d, h = 12) => new Date(y, m - 1, d, h).getTime();
const tower = (n, more) => lay('major-16-tower', 'The Tower', n, more), fool = (n, more) => lay('major-00-fool', 'The Fool', n, more);

// What goes in, and what stays out
const table = [tower(1, { slotLabel: 'Past', reversed: true }), fool(2, { slotLabel: 'Present', manifest: oz }), lay('major-17-star', 'The Star', 3, { faceUp: false })];
const own = makeEntry({ entries: table, spread: three, question: ' What now? ', now: at(2026, 12, 24), id: 'a' });
assert(own.cards.length === 2 && !JSON.stringify(own).includes('Star'), 'face-down cards stay secret');
assert(own.cards[0].id === 'major-16-tower' && own.cards[0].position === 'Past' && own.cards[0].reversed && own.question === 'What now?', 'id, position, reversal and question are kept');
assert(own.decks.length === 2 && own.reading === null && own.note === '', 'both decks, and no reading needed');

const ai = readingFrom({
  title: 'Three-Card', summary: 'A turn is here.', question: 'Asked first', chart: { placed: ['Sun in Taurus, house 4'] },
  sections: [{ id: 'c0', title: 'Past', plain: 'The Tower (reversed)' }, { id: 'c1', title: 'Present', plain: 'The Fool' }, { id: 'chart', title: 'Your birth chart', plain: 'Taurus Sun · Leo Moon' }],
  texts: { c0: 'Dust settles.', chart: 'Your chart steadies this.' },
});
const read = makeEntry({ entries: table, spread: three, question: 'Changed since', reading: ai, now: at(2026, 12, 24), id: 'b' });
assert(!/Taurus|Leo|house 4/.test(JSON.stringify(read)), 'birth chart placements are not stored');
assert(read.reading.chart === true && read.reading.sections.length === 2, 'the reading is kept, empty sections are not, and the chart is mentioned');
assert(read.question === 'Asked first', 'a reading keeps the question it answered');

// Keeping the same cards again
assert(findKept([own], { ...own, id: 'z' }).news === false, 'the same draw is already in the journal');
const noQ = { ...own, question: '', note: 'mine' }, joined = findKept([noQ], read);
assert(joined.entry === noQ && joined.news, 'a reading joins the entry kept before it');
assert(mergeEntry(noQ, read).note === 'mine' && mergeEntry(noQ, read).id === 'a' && mergeEntry(noQ, read).reading, 'and the note survives');
assert(!findKept([own], read), 'a different question is a different entry');
assert(!findKept([read], { ...read, reading: { ...read.reading, summary: 'Another' } }), 'a second reading never overwrites the first');
assert(findKept([read], { ...read, reading: null }).news === false, 'clearing the reading on screen is not news');
assert(!findKept([own], makeEntry({ entries: table.map((e) => ({ ...e, card: { ...e.card, drawnAt: e.card.drawnAt + 9 } })), spread: three, question: 'What now?', now: own.at })), 'the same cards drawn again are a new entry');
const more = makeEntry({ entries: [...table.slice(0, 2), fool(7)], spread: three, question: '', now: own.at });
assert(findKept([own], more).news && !findKept([own], { ...more, at: at(2026, 12, 26) }), 'cards added the same day join in; a later day starts fresh');
assert(tableKey(table) !== tableKey([{ ...table[0], reversed: false }, table[1]]), 'turning a card makes a reading out of date');

// Months, newest first
const e = (id, when, cards, more = {}) => ({ ...makeEntry({ entries: cards, spread: free, now: when, id }), ...more });
const book = [e('1', at(2026, 11, 30), [tower(10)]), e('2', at(2026, 12, 2), [tower(11), fool(12)]), e('3', at(2025, 12, 9), [fool(13)]), e('4', at(2026, 12, 20), [tower(14)], { note: 'Café with Ana' })];
const months = groupByMonth(book);
assert(months.map((m) => m.key).join() === '2026-12,2026-11,2025-12' && months[0].entries.map((x) => x.id).join() === '4,2', 'grouped by month, newest first');

// Search
const hits = (t, list = book) => searchEntries(list, t).map((x) => x.id).join();
assert(hits('tower fool') === '2' && hits('CAFE') === '4' && hits('waite') === '1,2,3,4' && hits('zebra') === '' && hits('  ') === '1,2,3,4', 'search by card, word, deck');
assert(hits('dust settles', [own, read]) === 'b' && hits('reversed', [own, ...book]) === 'a', 'search reads the reading and the reversals');

// Repeats: a plain count
const now = at(2026, 12, 24);
assert(repeatLine(book, now) === 'The Tower has come up 3 times in the last 30 days', `lately: ${repeatLine(book, now)}`);
const dec = [...book, e('5', at(2026, 12, 21), [tower(15, { manifest: oz })])];
assert(repeatLine(dec, now) === 'The Tower has come up 3 times this month', `month: ${repeatLine(dec, now)}`);
assert(repeatLine([...book.slice(1), e('6', at(2026, 12, 21), [tower(14)])], now) === '', 'one draw kept twice counts once');
assert(repeatLine([], now) === '' && repeatLine(book.slice(1), now) === '', 'quiet when nothing repeats');
const renamed = [e('7', at(2026, 12, 1), [tower(21)]), e('8', at(2026, 12, 2), [tower(22)]), e('9', at(2026, 12, 3), [lay('major-16-tower', 'The Falling Tower', 23)])];
assert(repeatLine(renamed, now) === 'The Falling Tower has come up 3 times this month', 'a renamed card is still one card');

// A day is a spread: its own page number, its entries in order, and days that can be stepped through
const days = [e('a1', at(2026, 12, 3), [tower(1)]), e('a2', at(2026, 12, 3) + 5e6, [tower(2)]), e('a3', at(2026, 12, 10), [tower(3)])];
assert(daysIn(days).join() === '2026-12-10,2026-12-03' && entriesOn(days, '2026-12-03').map((x) => x.id).join() === 'a1,a2', 'days with something on them, and what is on one');
assert(dayNumber(days, '2026-12-03') === 1 && dayNumber(days, '2026-12-10') === 8 && dayNumber(days, '2026-12-01') === 0 && dayNumber([], '2026-12-01') === 0, 'pages are numbered from the first day kept');
assert(dayFrom('2026-12-31', 1) === '2027-01-01' && dayFrom('2026-03-09', -1) === '2026-03-08' && dayOf(momentOn('2026-11-01')) === '2026-11-01', 'stepping over the new year and clock changes');
// Readings land by themselves: the entry grows, and a card put back stays in the record
const grown = growEntry({ ...e('g', at(2026, 12, 3), [tower(1)]), note: 'mine' }, makeEntry({ entries: [fool(2)], spread: null, question: '', id: 'x' }));
assert(grown.id === 'g' && grown.note === 'mine' && grown.cards.length === 2, 'both cards are on record and the note stays');
assert(!isNewAsk({ question: '', reading: null }, { question: 'What now?', reading: null }) && isNewAsk({ question: 'A', reading: { x: 1 } }, { question: 'B', reading: { x: 2 } }), 'a new question about the same cards is its own entry');

// The download
const text = journalText([own, { ...read, note: 'My note' }], now);
for (const part of ['Past: The Tower, reversed (Rider-Waite-Smith)', 'Question: What now?', 'Dust settles.', 'My note', 'drew on your birth chart', '2 entries']) assert(text.includes(part), `download has "${part}"`);
assert(!entryText(own).includes('undefined') && !text.includes('/x/'), 'download is plain words');
assert(/space/.test(trouble({ name: 'QuotaExceededError' })) && /Private/.test(trouble(new Error('no'))), 'full and blocked storage are told apart');

// Nothing in the journal talks to a server or counts anything
for (const f of ['store.js', 'journal.js']) {
  const src = fs.readFileSync(new URL(`../../public/journal/${f}`, import.meta.url), 'utf8');
  assert(!/fetch\(|XMLHttpRequest|sendBeacon|mmTrack|WebSocket/.test(src), `${f} sends nothing`);
}
console.log('journal: ok');
