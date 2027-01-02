// The journal's rules and its storage on the device (IndexedDB). Nothing in this file makes a request.
// Signed in, sync.js carries entries to and from the reader's account.

const DB = 'divinary-journal', DB_VERSION = 1, STORE = 'entries';
export const ENTRY_VERSION = 1;

// ---------- Rules (no page, no storage) ----------

const clean = (s) => String(s || '').trim();
const drawKey = (c) => `${c.deck}/${c.id}/${c.drawn || 0}`;
/** The local day a moment falls on, 'YYYY-MM-DD'. A day is one spread of the journal. */
export const dayOf = (at) => { const d = new Date(at); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const monthOf = (at) => dayOf(at).slice(0, 7);
export const longDate = (at) => new Date(at).toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
export const shortDate = (at) => new Date(at).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
export const clock = (at) => new Date(at).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
export const deckNames = (entry) => entry.decks.map((d) => d.name).join(' and ');

/** A finished AI reading as the journal keeps it. The chart's own line of placements is left behind. */
export function readingFrom({ title, summary, sections = [], texts = {}, chart, question }) {
  return {
    title: clean(title), summary: clean(summary), question: clean(question), chart: Boolean(chart),
    sections: sections.map((s) => ({ title: s.title, cards: s.id === 'chart' ? '' : clean(s.plain), text: clean(texts[s.id]) })).filter((s) => s.text),
  };
}

/** Turns what is on the table into an entry. Only face-up cards go in. */
export function makeEntry({ entries, spread, question, reading = null, now = Date.now(), id = '', imageOf = (c) => c.imageUrl || '' }) {
  const up = entries.filter((e) => e.faceUp);
  const { question: asked, ...kept } = reading || {};
  return {
    v: ENTRY_VERSION, id, at: now,
    spread: { id: spread?.id || 'free', name: spread?.name || 'Free Table' },
    decks: [...new Map(up.map((e) => [e.manifest.id, { id: e.manifest.id, name: e.manifest.name }])).values()],
    cards: up.map((e) => ({
      deck: e.manifest.id, id: e.card.id, name: e.card.name, position: e.slotLabel || '',
      reversed: Boolean(e.reversed), drawn: e.card.drawnAt || 0, image: imageOf(e.card),
    })),
    question: clean(reading ? asked : question), reading: reading ? kept : null, note: '',
  };
}

/** Which cards, which way up: tells whether a reading on screen still belongs to the table. */
export const tableKey = (entries) => entries.filter((e) => e.faceUp).map((e) => `${e.manifest.id}/${e.card.id}/${e.card.drawnAt || 0}/${Boolean(e.reversed)}/${e.slotLabel || ''}`).sort().join('|');

/** Adds what is new on the table to an entry already kept. The note and the first date stay. */
export function mergeEntry(old, draft) {
  return { ...old, spread: draft.spread, decks: draft.decks, cards: draft.cards, question: draft.question || old.question, reading: draft.reading || old.reading };
}
/** The same, for a reading landing by itself: cards already put back stay in the record, because they were part of it. */
export function growEntry(old, draft) {
  const here = new Set(draft.cards.map(drawKey)), away = old.cards.filter((c) => !here.has(drawKey(c)));
  const decks = [...draft.decks, ...old.decks.filter((d) => away.some((c) => c.deck === d.id) && !draft.decks.some((x) => x.id === d.id))];
  return { ...mergeEntry(old, draft), decks, cards: [...away, ...draft.cards] };
}
const gist = (e) => JSON.stringify([e.spread.id, e.cards.map((c) => [drawKey(c), c.reversed, c.position]).sort(), e.question, e.reading]);

/**
 * Finds the entry this same draw was already kept in, so keeping twice doesn't make two.
 * A second question or a second reading of the same cards is its own entry.
 */
export function findKept(all, draft) {
  const have = new Set(draft.cards.map(drawKey));
  const entry = [...all].sort((a, b) => b.at - a.at).find((e) => e.cards.length && e.spread.id === draft.spread.id
    && e.cards.every((c) => have.has(drawKey(c)))
    && (e.cards.length === draft.cards.length || dayOf(e.at) === dayOf(draft.at)) // more cards laid the same day join in
    && !(e.question && draft.question && e.question !== draft.question)
    && !(e.reading && draft.reading && JSON.stringify(e.reading) !== JSON.stringify(draft.reading)));
  return entry ? { entry, news: gist(mergeEntry(entry, draft)) !== gist(entry) } : null;
}

/** The day so many days away from another. */
export function dayFrom(day, n) { const [y, m, d] = day.split('-').map(Number); return dayOf(new Date(y, m - 1, d + n, 12)); }
/** A moment on that day, at the time it is now: where something written about an earlier day belongs. */
export function momentOn(day, now = new Date()) { const [y, m, d] = day.split('-').map(Number); return new Date(y, m - 1, d, now.getHours(), now.getMinutes(), now.getSeconds()).getTime(); }
/** Everything from one day, in the order it happened. */
export const entriesOn = (entries, day) => entries.filter((e) => dayOf(e.at) === day).sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1));
/** The days with something on them, newest first. */
export const daysIn = (entries) => [...new Set(entries.map((e) => dayOf(e.at)))].sort().reverse();
/** Pages are numbered from the first day anything was kept. */
export function dayNumber(entries, day) {
  const first = daysIn(entries).at(-1);
  if (!first || day < first) return 0;
  const noon = (k) => new Date(`${k}T12:00:00Z`).getTime();
  return Math.round((noon(day) - noon(first)) / 864e5) + 1;
}
/** Whether the same cards were asked something new, or read again: that is its own entry, not a change to the last one. */
const SUITS = [[/ of (Pentacles|Coins|Disks|Discs)$/i, 'Pentacles', 'Money, work, body, home.'], [/ of Cups$/i, 'Cups', 'Feelings, and the people attached to them.'], [/ of Swords$/i, 'Swords', 'Thoughts, words, hard talks.'], [/ of (Wands|Batons|Staves|Rods)$/i, 'Wands', 'Drive, and wanting things.']];
const TIMES = ['', 'once', 'twice', 'three times', 'four times', 'five times', 'six times'];
/** What keeps happening across the last 30 days, most telling first: { text, more }. Empty until there is something to say. */
export function patterns(entries, now = Date.now()) {
  const since = now - 30 * 864e5, kept = entries.filter((e) => e.at > since && e.at <= now).sort((a, b) => b.at - a.at), out = [];
  const seen = new Set(), draws = [];
  for (const e of kept) for (const c of e.cards) { const k = c.drawn ? drawKey(c) : `${e.id}/${c.deck}/${c.id}`; if (!seen.has(k)) { seen.add(k); draws.push({ ...c, at: e.at }); } }
  const count = new Map();
  for (const d of draws) { const k = plain(d.name); if (!count.has(k)) count.set(k, []); count.get(k).push(d); }
  const again = [...count.values()].filter((l) => l.length > 1).sort((a, b) => b.length - a.length || b[0].at - a[0].at)[0];
  if (again) {
    const days = Math.max(1, Math.round((again[0].at - again.at(-1).at) / 864e5));
    out.push({ text: `${again[0].name}, ${TIMES[again.length] || `${again.length} times`}`, more: `${days === 1 ? 'In a day' : `In ${days} days`}. It’s not being subtle.` });
  }
  const suited = draws.map((d) => SUITS.find(([re]) => re.test(d.name))).filter(Boolean);
  if (suited.length >= 5) for (const s of SUITS) { const n = suited.filter((x) => x === s).length; if (n / draws.length >= 0.4) { out.push({ text: `Mostly ${s[1]} lately`, more: `${n} of your last ${draws.length}. ${s[2]}` }); break; } }
  const turned = draws.filter((d) => d.reversed).length;
  if (draws.length >= 6 && turned / draws.length >= 0.5) out.push({ text: 'A lot of cards upside down', more: `${turned} of your last ${draws.length}. Look at what’s stuck, not what’s wrong.` });
  const days = new Set(entries.map((e) => dayOf(e.at)));
  let run = 0, d = dayOf(now); if (!days.has(d)) d = dayFrom(d, -1);
  while (days.has(d)) { run += 1; d = dayFrom(d, -1); }
  if (run >= 3) out.push({ text: `${run} days in a row`, more: 'That’s a habit. Don’t tell anyone, you’ll jinx it.' });
  const late = kept.filter((e) => { const h = new Date(e.at).getHours(); return h >= 21 || h < 4; }).length;
  if (kept.length >= 5 && late / kept.length >= 0.6) out.push({ text: 'You come here at night', more: `${late} of your last ${kept.length}, after 9 PM.` });
  return out;
}

export const isNewAsk = (old, draft) => Boolean((old.reading && draft.question && old.question !== draft.question)
  || (old.reading && draft.reading && JSON.stringify(old.reading) !== JSON.stringify(draft.reading)));

export function groupByMonth(entries) {
  const months = new Map();
  for (const e of [...entries].sort((a, b) => b.at - a.at)) {
    const k = monthOf(e.at);
    if (!months.has(k)) months.set(k, { key: k, label: new Date(e.at).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }), entries: [] });
    months.get(k).entries.push(e);
  }
  return [...months.values()];
}

const plain = (s) => String(s || '').normalize('NFD').replace(/\p{M}/gu, '').replace(/[‘’]/g, "'").toLowerCase();
/** Every word has to appear somewhere in the entry: a card, a deck, the spread, the question, the reading, the note or the date. */
export function searchEntries(entries, text) {
  const words = plain(text).split(/\s+/).filter(Boolean);
  if (!words.length) return entries;
  return entries.filter((e) => {
    const r = e.reading, hay = plain([
      ...e.cards.flatMap((c) => [c.name, c.position, c.reversed ? 'reversed' : '']), ...e.decks.map((d) => d.name), e.spread.name, e.question, e.note, longDate(e.at),
      ...(r ? [r.title, r.summary, ...r.sections.flatMap((s) => [s.title, s.text])] : []),
    ].join('\n'));
    return words.every((w) => hay.includes(w));
  });
}

/** Cards drawn more than once in the last 30 days, most often first: { name, draws: [{ at, question, reversed }] }. */
export function comebacks(entries, now = Date.now()) {
  const seen = new Set(), by = new Map();
  for (const e of [...entries].sort((a, b) => b.at - a.at)) {
    if (e.at > now || e.at <= now - 30 * 864e5) continue;
    for (const c of e.cards) {
      const draw = c.drawn ? drawKey(c) : `${e.id}/${c.deck}/${c.id}`;
      if (seen.has(draw)) continue; // one draw kept in two entries came up once
      seen.add(draw);
      const k = plain(c.name);
      if (!by.has(k)) by.set(k, { name: c.name, draws: [] });
      by.get(k).draws.push({ at: e.at, question: e.question || '', reversed: Boolean(c.reversed) });
    }
  }
  return [...by.values()].filter((x) => x.draws.length > 1).sort((a, b) => b.draws.length - a.draws.length || b.draws[0].at - a.draws[0].at);
}

/** The last 30 days in numbers: { cards, days, turned, deck, suits: [[name, n]] }, or null with nothing drawn. */
export function tally(entries, now = Date.now()) {
  const seen = new Set(), draws = [], days = new Set(), decks = new Map();
  for (const e of [...entries].sort((a, b) => b.at - a.at)) {
    if (e.at > now || e.at <= now - 30 * 864e5) continue;
    for (const c of e.cards) {
      const draw = c.drawn ? drawKey(c) : `${e.id}/${c.deck}/${c.id}`;
      if (seen.has(draw)) continue;
      seen.add(draw); draws.push(c); days.add(dayOf(e.at));
      const deck = e.decks.find((d) => d.id === c.deck)?.name;
      if (deck) decks.set(deck, (decks.get(deck) || 0) + 1);
    }
  }
  if (!draws.length) return null;
  const suits = SUITS.map(([re, name]) => [name, draws.filter((c) => re.test(c.name)).length]).filter(([, n]) => n);
  return { cards: draws.length, days: days.size, turned: draws.filter((c) => c.reversed).length, deck: [...decks].sort((a, b) => b[1] - a[1])[0]?.[0] || '', suits };
}

/** "The Tower has come up 3 times this month", or '' when nothing has. A count, and nothing about what it means. */
export function repeatLine(entries, now = Date.now(), atLeast = 3) {
  const newest = [...entries].sort((a, b) => b.at - a.at), names = new Map();
  for (const e of newest) for (const c of e.cards) if (!names.has(`${c.deck}/${c.id}`)) names.set(`${c.deck}/${c.id}`, c.name); // the latest name wins
  const top = (inside) => {
    const seen = new Set(), counts = new Map();
    for (const e of newest.filter(inside)) for (const c of e.cards) {
      const draw = c.drawn ? drawKey(c) : `${e.id}/${c.deck}/${c.id}`;
      if (seen.has(draw)) continue; // one draw kept in two entries came up once
      seen.add(draw);
      const name = names.get(`${c.deck}/${c.id}`), k = plain(name);
      counts.set(k, { name, n: (counts.get(k)?.n || 0) + 1 });
    }
    const n = Math.max(0, ...[...counts.values()].map((c) => c.n));
    return n >= atLeast ? { n, names: [...counts.values()].filter((c) => c.n === n).map((c) => c.name).slice(0, 3) } : null;
  };
  const say = (t, when) => `${t.names.length > 1 ? `${t.names.slice(0, -1).join(', ')} and ${t.names.at(-1)} have each` : `${t.names[0]} has`} come up ${t.n} times ${when}`;
  const month = top((e) => monthOf(e.at) === monthOf(now) && e.at <= now);
  if (month) return say(month, 'this month');
  const lately = top((e) => e.at <= now && e.at > now - 30 * 864e5);
  return lately ? say(lately, 'in the last 30 days') : '';
}

/** One entry, or the whole journal, as words anyone can read without this app. */
export function entryText(e) {
  const r = e.reading, out = [`${longDate(e.at)}, ${clock(e.at)}`, `${e.spread.name} · ${deckNames(e)}`];
  if (e.question) out.push('', `Question: ${e.question}`);
  out.push('', 'Cards');
  for (const c of e.cards) {
    const deck = e.decks.length > 1 ? ` (${e.decks.find((d) => d.id === c.deck)?.name || c.deck})` : '';
    out.push(`- ${c.position ? `${c.position}: ` : ''}${c.name}${c.reversed ? ', reversed' : ''}${deck}`);
  }
  if (r) {
    out.push('', 'Reading');
    if (r.summary) out.push(r.summary);
    for (const s of r.sections) out.push('', `${s.title}${s.cards && s.cards !== s.title ? ` (${s.cards})` : ''}`, s.text);
    if (r.chart) out.push('', 'This reading drew on your birth chart.');
  }
  if (e.note) out.push('', 'Your note', e.note);
  return out.join('\n');
}
export function journalText(entries, now = Date.now()) {
  const list = [...entries].sort((a, b) => b.at - a.at);
  return `Divinary reading journal\nSaved ${longDate(now)} · ${list.length} ${list.length === 1 ? 'entry' : 'entries'}, newest first\n\n${list.map((e) => `${'='.repeat(48)}\n${entryText(e)}\n`).join('\n')}`;
}
export const fileName = (now = Date.now()) => `divinary-journal-${dayOf(now)}.txt`;

/** What to tell the reader when storage says no. */
export const trouble = (err) => (/quota/i.test(`${err?.name} ${err?.message}`)
  ? 'This device is out of space for Divinary, so it couldn’t be saved.'
  : 'This browser isn’t letting Divinary save anything here. Private windows often do this, and so can a full device.');

// ---------- Storage ----------

let opening = null;
function open() {
  return (opening ||= new Promise((ok, no) => {
    let late = false;
    const timer = setTimeout(() => { late = true; no(new Error('storage did not answer')); }, 20000); // a busy phone can take a while
    const req = indexedDB.open(DB, DB_VERSION); // throws where storage is switched off
    req.onupgradeneeded = (e) => {
      // Each version adds its own step below, so an older journal is carried forward and never replaced
      if (e.oldVersion < 1) req.result.createObjectStore(STORE, { keyPath: 'id' }).createIndex('at', 'at');
    };
    req.onsuccess = () => {
      clearTimeout(timer);
      const db = req.result;
      if (late) { db.close(); return; }
      db.onversionchange = () => { db.close(); opening = null; };
      db.onclose = () => { opening = null; };
      ok(db);
    };
    req.onerror = () => { clearTimeout(timer); no(req.error); };
  }).catch((err) => { opening = null; throw err; }));
}

/** Runs one transaction and answers only once it is really written. */
async function run(mode, work) {
  const db = await open();
  return new Promise((ok, no) => {
    const tx = db.transaction(STORE, mode), box = {};
    tx.oncomplete = () => ok(box.value);
    tx.onabort = tx.onerror = () => no(tx.error || new Error('not saved'));
    work(tx.objectStore(STORE), box);
  });
}

const GONE = 'mm_journal_gone';
/** Entries deleted here that the account hasn't been told about yet: { id: when }. */
export function goneHere() { try { return JSON.parse(localStorage.getItem(GONE)) || {}; } catch { return {}; } }
export function forgetGone(ids) { try { const g = goneHere(); for (const id of ids) delete g[id]; localStorage.setItem(GONE, JSON.stringify(g)); } catch { /* nothing kept */ } }
const markGone = (id) => { try { localStorage.setItem(GONE, JSON.stringify({ ...goneHere(), [id]: Date.now() })); } catch { /* it is still gone from here */ } };
let told = () => {};
/** Calls back after anything here changes, but not for changes that came from the account. */
export const onJournalChange = (fn) => { told = fn; };

// up: when it last changed. sent: whether the account has that version.
export const journal = {
  all: () => run('readonly', (s, box) => { s.index('at').getAll().onsuccess = (e) => { box.value = e.target.result.reverse(); }; }),
  add: (entry) => run('readwrite', (s, box) => { box.value = { ...entry, up: Date.now(), sent: false }; s.add(box.value); }).then((e) => { told(); return e; }),
  /** Changes one entry in place. Answers null when it is gone, so a deleted entry never comes back. */
  change: (id, fn) => run('readwrite', (s, box) => {
    s.get(id).onsuccess = (e) => { const old = e.target.result; box.value = old ? { ...fn(old), up: Date.now(), sent: false } : null; if (old) s.put(box.value); };
  }).then((e) => { told(); return e; }),
  remove: (id) => run('readwrite', (s) => { s.delete(id); }).then(() => { markGone(id); told(); }),
  /** What the account sent back, and which of ours it now has. Our own newer changes stay. */
  settle: ({ rows = [], sent = [] }) => run('readwrite', (s, box) => {
    box.value = 0;
    for (const { id, up, was } of sent) s.get(id).onsuccess = (e) => { const old = e.target.result; if (old && old.up === was) s.put({ ...old, up, sent: true }); };
    for (const row of rows) s.get(row.id).onsuccess = (e) => {
      const old = e.target.result;
      if (row.gone) { if (old && (old.up || 0) <= row.up) { s.delete(row.id); box.value += 1; } return; }
      if (old && (old.up || 0) >= (row.entry.up || 0)) return;
      s.put({ ...row.entry, id: row.id, sent: true }); box.value += 1;
    };
  }),
  /** Clears this device of entries the account already has: for signing out, or someone else signing in. */
  leave: () => run('readwrite', (s) => { s.openCursor().onsuccess = (e) => { const c = e.target.result; if (!c) return; if (c.value.sent) c.delete(); c.continue(); }; }),
};
