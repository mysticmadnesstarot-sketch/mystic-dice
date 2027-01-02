// The journal. Every day is one spread of an old book: the left page is that day's sky, already filled in, and the
// right page is the reader's, with the cards they turned and what they wrote. It lies open in the drawer in miniature
// (mini) and comes up full size when tapped (openBook). Writing happens in a small sheet over the table, like a card's
// meaning (writeSheet), and lands on the day's page. Readings land there by themselves (watch).
// Nothing in this file makes a request: entries are kept on the device (store.js) and, once someone signs in, with
// their account (sync.js). No tracking calls.
import { journal, makeEntry, readingFrom, tableKey, findKept, mergeEntry, growEntry, isNewAsk, groupByMonth, searchEntries, repeatLine, comebacks, tally, entryText, journalText, fileName, trouble, longDate, shortDate, clock, deckNames, dayOf, dayFrom, momentOn, entriesOn, daysIn, dayNumber, patterns } from './store.js?v=4';
import { loadNatal } from '../sky/natal.js?v=7';

const newId = () => (globalThis.crypto?.randomUUID ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter((k) => k !== null && k !== undefined && k !== '')); return n; };
const button = (text, onclick, className = 'chart-add') => el('button', { type: 'button', textContent: text, onclick, className });
const imageOf = (card) => { try { const u = new URL(card.imageUrl, location.href); return u.origin === location.origin ? u.pathname + u.search : ''; } catch { return ''; } };

function saveFile(text) {
  const url = URL.createObjectURL(new Blob(['\uFEFF', text], { type: 'text/plain;charset=utf-8' }));
  const a = el('a', { href: url, download: fileName() });
  document.body.append(a); a.click(); a.remove();
  setTimeout(URL.revokeObjectURL, 30000, url);
}

let noteCount = 0;
const openNotes = new Set();
/** A note that saves itself a moment after the typing stops. */
function noteField(entry) {
  const id = `journal-note-${++noteCount}`;
  const area = el('textarea', { id, rows: 3, maxLength: 20000, value: entry.note, placeholder: 'What do you see in these cards?' });
  const status = el('p', { className: 'journal-status' });
  status.setAttribute('role', 'status');
  const box = el('div', { className: 'journal-note' }, el('label', { htmlFor: id, textContent: 'Your note' }), area, status);
  let timer = 0, saved = entry.note, queue = Promise.resolve();
  const flush = () => {
    clearTimeout(timer);
    return (queue = queue.then(async () => {
      const text = area.value;
      if (text === saved) return;
      try {
        const now = await journal.change(entry.id, (e) => ({ ...e, note: text }));
        if (now) { saved = entry.note = text; status.textContent = 'Note saved.'; }
        else status.textContent = 'This entry was deleted, so the note has nowhere to go.';
      } catch (err) { status.textContent = `${trouble(err)} Copy your note before you close this.`; }
    }));
  };
  area.addEventListener('input', () => { status.textContent = ''; clearTimeout(timer); timer = setTimeout(flush, 600); });
  area.addEventListener('blur', flush);
  box.flush = flush;
  openNotes.add(box);
  return box;
}
const dropNote = async (box) => { if (!box) return; openNotes.delete(box); await box.flush(); };
addEventListener('pagehide', () => openNotes.forEach((n) => n.flush()));
document.addEventListener('visibilitychange', () => { if (document.hidden) openNotes.forEach((n) => n.flush()); });

// ---------- Drawings and the Moon ----------
const PEN = '<svg viewBox="0 0 24 24"><path d="M20.5 3.5C13 4 8 8.500 6 15.5l-2.500 5M6 15.5c4.5.500 9-1.500 11-5.5l-3 .200 4.5-2.200c1-1.500 1.700-3 2-4.5M8.500 12.500L14 8"/></svg>';
const BOOK = '<svg viewBox="0 0 24 24"><path d="M12 6.5C10 5 7 4.5 3.500 4.800v13.400c3.500-.3 6.5.2 8.500 1.700 2-1.500 5-2 8.500-1.700V4.800C17 4.5 14 5 12 6.5zM12 6.5v13.400"/></svg>';
/** The Moon as it stood, in 3D: 24 phases in one strip (tools/art/journal3d/things.py). 0 new, 180 full. */
// One small mark per kind of angle, in that aspect's own colour, plus the Moon and retrograde lines
const MARKS = {
  meets: ['#f4d078', '<circle cx="9.5" cy="12" r="5"/><circle cx="14.5" cy="12" r="5"/>'],
  'is sextile': ['#8ec9c2', '<path d="M12 4v16M5 8l14 8M19 8L5 16"/>'],
  squares: ['#e08b6f', '<rect x="5.5" y="5.5" width="13" height="13" rx="1"/>'],
  trines: ['#86b2e6', '<path d="M12 4.5l7.500 13.500h-15z"/>'],
  opposes: ['#d97fa3', '<circle cx="7" cy="17" r="3"/><circle cx="17" cy="7" r="3"/><path d="M9.2 14.8l5.600-5.600"/>'],
  moon: ['#dbe7ff', '<path d="M19 14.5A8 8 0 019.500 5a7.500 7.500 0 109.500 9.500z"/>'],
  back: ['#c9b6f2', '<path d="M8 5L4.500 8.500 8 12M4.500 8.500h9a5.500 5.500 0 010 11H9"/>'],
};
const mark = (kind) => { const [ink, d] = MARKS[kind] || MARKS.meets; const n = document.createElement('span'); n.className = 'dash-mark'; n.style.color = ink; n.setAttribute('aria-hidden', 'true'); n.innerHTML = `<svg viewBox="0 0 24 24">${d}</svg>`; return n; };
const moonPic = (angle) => `<span class="moon-pic" aria-hidden="true" style="background-position:${((Math.round(angle / 15) % 24) / 23) * 100}% 0"></span>`;
const AREA_ICON = Object.fromEntries(['Love', 'Work', 'Mind', 'Energy', 'Intuition'].map((k) => [k, `<img src="/journal/charms/${k.toLowerCase()}.webp" alt="" draggable="false">`]));
const CARD_BACK = '<span class="card-back"><svg viewBox="0 0 40 60" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke="#fff" stroke-width=".9"><rect x="3" y="3" width="34" height="54" rx="3" opacity=".55"/><path d="M20 8 35 30 20 52 5 30Z"/><path d="M20 17 29 30 20 43 11 30Z" opacity=".7"/></g><path d="M20 25 23.5 30 20 35 16.5 30Z" fill="#fff"/></svg></span>';
let sky = null;
const skyTables = () => (sky ||= Promise.all([import('../sky/ephemeris.js?v=2'), import('../sky/today.js?v=155'), import('../sky/day.js?v=157')]).then(async ([m, t, k]) => ({ m, t, k, A: await m.loadAstronomy() })).catch((err) => { sky = null; throw err; }));
/** Where the Moon was at a moment, or null if the planet tables can't be reached. Worked out here; nothing is sent. */
async function moonOn(at) {
  try {
    const { m, A } = await skyTables(), t = new Date(at), angle = A.MoonPhase(t);
    return { angle, name: m.phaseNameFromAngle(angle), sign: m.SIGNS[m.signIndex(m.bodyLongitude(A, 'Moon', t))].name };
  } catch { return null; }
}
/** A day, read (sky/today.js). Kept once worked out: the same day with the same birth details never changes. */
const dayKey = (day) => `${day}|${JSON.stringify(loadNatal())}`;
const daysRead = new Map();
async function readDay(day) {
  const key = dayKey(day);
  if (!daysRead.has(key)) { const { t, A } = await skyTables(); daysRead.set(key, t.dayPage(A, day, { natal: loadNatal() })); }
  return daysRead.get(key);
}
/** Straight away if it is already known, a moment later if not. */
const withDay = (day, fill, fail = () => {}) => { const got = daysRead.get(dayKey(day)); if (got) fill(got); else readDay(day).then(fill, fail); };
const FEATHER = '<img src="/journal/quill.webp" alt="" draggable="false">'; // painted by tools/art/quill.py
/**
 * The quill at work, behind the edge of the bottom drawer. It is not tied to the keys: it comes out of the ink and
 * starts writing when they do, keeps going through the small pauses, holds still a moment after they stop, and if
 * nothing more comes slips back down under the sheet and fades. Closing the sheet sends it back to its ink.
 */
const HOLD_MS = 700; // how long after the last key its hand stops
function quillPen() {
  const calm = !Element.prototype.animate || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pen = el('div', { className: 'jq-quill' }), feather = el('div', { innerHTML: FEATHER });
  pen.setAttribute('aria-hidden', 'true');
  pen.append(feather);
  let hop = null, along = null, dance = null, holding = 0, out = false, span = 200, tucked = '';
  const where = (x) => getComputedStyle(x).transform;
  const stop = () => { hop?.cancel(); along?.cancel(); dance?.cancel(); hop = along = dance = null; };
  const home = () => [...document.querySelectorAll('.quill-home')].filter((q) => q.getClientRects().length && !q.closest('[inert]')).at(-1) || null;
  /** How far, how turned and how big to be to sit exactly where it does in its ink. */
  const inInk = (q) => {
    const was = pen.style.transform, a = q.getBoundingClientRect(); pen.style.transform = 'none';
    const b = pen.getBoundingClientRect(); pen.style.transform = was;
    const m = new DOMMatrix(where(q)), turn = Math.atan2(m.b, m.a) * 180 / Math.PI;
    return `translate(${a.left + a.width / 2 - b.left - b.width / 2}px, ${a.top + a.height / 2 - b.top - b.height / 2}px) rotate(${turn}deg) scale(${q.offsetWidth / pen.offsetWidth})`;
  };
  const show = (on) => { out = on; pen.style.opacity = on ? '1' : '0'; for (const q of document.querySelectorAll('.quill-home')) q.style.visibility = on ? 'hidden' : ''; };
  // Its hand stops, right where it got to
  const hold = () => {
    if (!dance) return;
    const bent = where(feather);
    along?.pause();
    dance.cancel(); dance = null;
    feather.animate([{ transform: bent }, { transform: 'none' }], { duration: 460, easing: 'ease-out' });
  };
  // When they leave the writing it slips back down under the sheet, fading as it goes
  async function tuckAway() {
    if (!out) return;
    const from = where(pen);
    stop();
    tucked = `translate(${new DOMMatrix(from).m41}px, 130px)`;
    const mine = hop = pen.animate([{ transform: from, opacity: 1 }, { transform: tucked, opacity: 0 }], { duration: 800, easing: 'cubic-bezier(.45,.05,.4,1)', fill: 'forwards' });
    try { await mine.finished; } catch { return; } // they started typing again on the way down
    if (hop !== mine) return;
    show(false); mine.cancel(); hop = null;
  }
  async function goHome() {
    clearTimeout(holding);
    if (!out) return;
    const q = home(), from = where(pen);
    stop();
    if (q) {
      const mine = hop = pen.animate([{ transform: from }, { transform: inInk(q) }], { duration: 680, easing: 'cubic-bezier(.45,.05,.25,1)', fill: 'forwards' });
      try { await mine.finished; } catch { return; } // called back to work on the way
      if (hop !== mine) return;
      show(false); mine.cancel(); hop = null;
    } else show(false);
  }
  return {
    pen, goHome,
    /** They've left the writing: it goes back under the sheet. */
    rest() { clearTimeout(holding); tuckAway(); },
    /** Behind the edge of the drawer, and across the page being written on when the journal is in sight. */
    stand(sheet) {
      const left = innerWidth > sheet.offsetWidth + 4 && sheet.style.left ? parseFloat(sheet.style.left) - sheet.offsetWidth / 2 : (innerWidth - sheet.offsetWidth) / 2;
      const page = [...document.querySelectorAll('.journal-book > .is-yours')].filter((x) => x.getClientRects().length && !x.parentElement.closest('[inert]')).at(-1)?.getBoundingClientRect(); // the small journal's own leaves are inert
      const from = Math.max(left + 14, page ? page.left + page.width * .1 : 0), to = Math.min(left + sheet.offsetWidth - 14, page ? page.right - page.width * .06 : Infinity);
      span = Math.max(40, to - from - 12); // the nib keeps to the page; the feather leans past it
      pen.style.setProperty('--at', `${Math.round(from)}px`);
      pen.style.setProperty('--edge', `${sheet.offsetHeight + (parseFloat(sheet.style.bottom) || 0)}px`);
    },
    /** They are typing. */
    write(sheet) {
      this.stand(sheet);
      if (calm) return;
      clearTimeout(holding);
      holding = setTimeout(hold, HOLD_MS);
      if (dance) return;
      const pose = (x, y, r, offset) => ({ transform: `translate(${x}px, ${y}px) rotate(${r}deg)`, offset });
      // Small loops and strokes, never quite even
      dance = feather.animate([pose(0, 0, 0, 0), pose(3, -6, -5, .13), pose(5, -1, 2, .26), pose(9, -8, -7, .41), pose(8, -1, 1, .55), pose(3, -5, -4, .7), pose(1, -2, 3, .85), pose(0, 0, 0, 1)], { duration: 980, iterations: Infinity, easing: 'ease-in-out' });
      if (along) { along.play(); return; } // only a pause: it carries on along the line
      const q = home(), from = out ? where(pen) : tucked || (q ? inInk(q) : 'translate(0px, 130px)'), far = span;
      const faded = out ? getComputedStyle(pen).opacity : tucked || !q ? 0 : 1;
      tucked = '';
      hop?.cancel();
      show(true);
      const mine = hop = pen.animate([{ transform: from, opacity: faded }, { transform: 'translate(0px, 0px)', opacity: 1 }], { duration: 560, easing: 'cubic-bezier(.4,.1,.25,1)', fill: 'forwards' });
      mine.finished.then(() => {
        if (hop !== mine) return;
        // Across the page, then up and back to the margin for the next line
        along = pen.animate([{ transform: 'translate(0px, 0px)', offset: 0 }, { transform: `translate(${far}px, 0px)`, offset: .87 }, { transform: `translate(${far / 2}px, -18px)`, offset: .94, easing: 'ease-out' }, { transform: 'translate(0px, 0px)', offset: 1 }], { duration: 900 + far * 22, iterations: Infinity });
        if (!dance) along.pause();
        mine.cancel(); hop = null;
      }, () => {});
    },
  };
}
/** Keeps Tab inside a sheet. */
function trap(e, box) {
  const stops = [...box.querySelectorAll('button, input, textarea')].filter((b) => !b.disabled && b.getClientRects().length);
  const first = stops[0], last = stops.at(-1), at = document.activeElement;
  if (!first) return;
  if (!box.contains(at) || at === (e.shiftKey ? first : last) || (e.shiftKey && at.tabIndex < 0)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
}

/**
 * after: the "Keep" row goes right below this element (the reading sheet's lens). layer: the reading sheet's
 * backdrop. collect() → { entries, spread }. hasDeck(id) and findImage(deckId, cardId) look up today's library.
 * keeping() says whose account it is being kept with, if any, and whether signing in is on offer; signIn() opens that.
 * openSky(what, day) opens the sky tool behind a line on the left page: 'moon', 'sky' or 'you'.
 */
export function initJournal({ after, layer, question, collect, hasDeck, findImage, openers = [], notify = () => {}, openSky = () => {}, keeping = () => ({}), signIn = () => {}, dayCard = () => null, dayMeaning = async () => null, beforeOpen = () => {}, twelve = () => null }) {
  let reading = null; // the last finished reading, with the table it was written for
  let turn = 0, keepNote = null, noteFor = '', busy = false;

  // ---------- In the reading sheet ----------
  const keepBtn = button('Keep this reading', keep), openBtn = button('Journal', () => openBook({ opener: openBtn }));
  openBtn.setAttribute('aria-haspopup', 'dialog'); openBtn.setAttribute('aria-label', 'Open your journal');
  const status = el('p', { className: 'journal-status' }), noteSpot = el('div');
  const fileBtn = button('Save it as a file instead', () => saveFile(entryText(draft())));
  status.setAttribute('role', 'status');
  fileBtn.hidden = true;
  after.after(el('section', { className: 'journal-keep' }, el('div', { className: 'journal-row' }, keepBtn, openBtn), status, fileBtn, noteSpot));

  function draft() {
    const { entries, spread } = collect();
    const showing = reading && after.classList.contains('is-complete') && reading.key === tableKey(entries) ? reading.kept : null;
    return makeEntry({ entries, spread, question: question.value, reading: showing, id: newId(), imageOf });
  }
  function showNote(entry) {
    if ((entry?.id || '') === noteFor) return;
    dropNote(keepNote);
    noteFor = entry?.id || '';
    keepNote = entry ? noteField(entry) : null;
    noteSpot.replaceChildren(...(keepNote ? [keepNote] : []));
  }
  /** Matches the button to what is on the table and what the journal already holds. */
  async function sync(said = '') {
    const mine = ++turn, d = draft();
    keepBtn.hidden = !d.cards.length;
    fileBtn.hidden = true;
    let kept = null;
    if (d.cards.length) { try { kept = findKept(await journal.all(), d); } catch { /* said when they press Keep */ } }
    if (mine !== turn) return;
    keepBtn.disabled = Boolean(kept && !kept.news);
    keepBtn.textContent = !kept ? 'Keep this reading' : kept.news ? 'Update your journal' : 'In your journal';
    status.textContent = said || '';
    showNote(kept?.entry);
  }
  async function keep() {
    if (busy) return;
    busy = true;
    try {
      const d = draft();
      if (!d.cards.length) return;
      await keepNote?.flush();
      const kept = findKept(await journal.all(), d);
      if (!kept || !(await journal.change(kept.entry.id, (e) => mergeEntry(e, d)))) await journal.add(d);
      const storage = keeping();
      await sync(storage.who && storage.able ? (storage.saved ? 'Saved to your journal.' : 'Saved on this device. Account sync will follow when available.') : 'Saved to your journal on this device.');
      keepNote?.querySelector('textarea').focus({ preventScroll: true });
    } catch (err) {
      turn++;
      status.textContent = trouble(err);
      fileBtn.hidden = false;
    } finally { busy = false; }
  }
  let typing = 0;
  const later = () => { clearTimeout(typing); typing = setTimeout(sync, 250); };
  question.addEventListener('input', later);
  document.getElementById('qclr')?.addEventListener('click', later);
  for (const o of openers) o?.addEventListener('click', () => openBook({ opener: o }));

  // ---------- Readings land by themselves ----------
  // One table, from the first card turned until it is cleared, is one entry that grows as they go.
  let table = { id: '', key: '', gone: false }, landing = 0, waitingFor = '';
  const landed = () => { refresh.mini?.(); if (!layer.hidden) sync(); };
  async function land() {
    clearTimeout(landing); landing = 0; waitingFor = '';
    const mine = table, d = draft(), key = tableKey(collect().entries);
    if (!d.cards.length || mine.gone) return;
    mine.key = key;
    try {
      const all = await journal.all();
      const old = mine.id ? all.find((e) => e.id === mine.id) : findKept(all, d)?.entry;
      if (mine.id && !old) { mine.gone = true; return; } // they took it out of the journal, so it stays out
      const kept = old && !isNewAsk(old, d) ? await journal.change(old.id, (e) => growEntry(e, d)) : await journal.add(d).then(() => d);
      mine.id = kept?.id || '';
      landed();
      mention(d);
    } catch { /* storage is off here: they are told if they try to write */ }
  }
  // A card that keeps turning up is said once at the table, so the journal's count doesn't go unnoticed
  const mentioned = new Set();
  async function mention(d) {
    try {
      const back = comebacks(await journal.all()).find((x) => x.draws.length >= 3 && !mentioned.has(x.name) && d.cards.some((c) => c.name === x.name));
      if (!back) return;
      mentioned.add(back.name);
      notify(`${back.name}: ${back.draws.length} times in 30 days. Your journal is keeping count.`);
    } catch { /* storage is off here */ }
  }
  /** A draw that is its own entry, such as one of the twelve nights: kept at once, apart from the table's. */
  async function record({ entries, spread }) {
    const d = makeEntry({ entries, spread, question: '', id: newId(), imageOf });
    if (!d.cards.length) return;
    try { await journal.add(d); landed(); } catch { /* storage is off here */ }
  }
  /** Called whenever the table changes. Waits for a moment of quiet, so a card turned by accident can be put back. */
  function watch() {
    if (collect().spread?.id === 'twelve-nights') { clearTimeout(landing); landing = 0; waitingFor = ''; table = { id: '', key: '', gone: false }; return; } // record() keeps those
    const key = tableKey(collect().entries);
    if (!key) { if (table.id || table.key || landing) { clearTimeout(landing); landing = 0; waitingFor = ''; table = { id: '', key: '', gone: false }; } return; }
    if (key === table.key || key === waitingFor) return;
    clearTimeout(landing);
    waitingFor = key;
    landing = setTimeout(land, 3000);
  }

  // ---------- Writing: a small sheet over the table ----------
  let writing = null, unsent = ''; // words left in a sheet that was closed without saving
  const refresh = { mini: null };

  /** entry: change what was written before. draft: something new, with its cards and reading ready. With neither, whatever is on the table. */
  let keysTall = 0; // how tall this phone's keyboard was last time
  async function writeSheet({ entry = null, draft: fresh = null, opener = null } = {}) {
    if (writing) return;
    const d = entry ? null : fresh || draft();
    let was = entry, broken = '';
    if (d?.cards.length) { try { was = findKept(await journal.all(), d)?.entry || null; } catch (err) { broken = trouble(err); } }
    const of = entry || d, cards = of.cards;
    const title = el('h2', { className: 'meaning-card-title', id: 'jq-title', textContent: entry ? 'Change this entry' : 'New entry' });
    const close = el('button', { type: 'button', className: 'jq-close', textContent: '×', onclick: () => shut() });
    close.setAttribute('aria-label', 'Close without saving');
    const when = el('p', { className: 'meaning-keywords-line', textContent: shortDate(of.at) });
    const area = el('textarea', { id: 'jq-note', maxLength: 20000, rows: 4, value: entry ? entry.note : d.note ? [was?.note?.includes(d.note) ? '' : was?.note, d.note].filter(Boolean).join('\n\n') : unsent || was?.note || '', placeholder: cards.length ? `What do you see in ${cards.length === 1 ? 'this card' : 'these cards'}?` : 'What’s on your mind?' });
    area.setAttribute('aria-label', 'Your entry');
    const said = el('p', { className: 'jq-said', textContent: broken });
    said.setAttribute('role', 'status');
    const save = el('button', { type: 'button', className: 'jq-save', textContent: 'Save to journal', onclick: keepIt });
    const book = entry || opener?.closest?.('.journal-sheet') ? '' : el('button', { type: 'button', className: 'jq-book', onclick: async () => { shut(); await openBook({ opener }); } });
    if (book) { book.innerHTML = BOOK; book.setAttribute('aria-label', 'Open your journal'); book.title = 'Open your journal'; }
    const strip = cards.length ? el('div', { className: 'jq-cards' }, ...cards.slice(0, 12).map((c) => picture(c))) : '';
    const sheet = el('section', { className: 'meaning-card jq' }, el('div', { className: 'meaning-card-top' }, el('div', { className: 'sheet-handle' }), el('div', { className: 'meaning-card-head' }, title, close), when), el('div', { className: 'meaning-card-body' }, strip, area, said, el('div', { className: 'jq-foot' }, book, save)));
    sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-modal', 'true'); sheet.setAttribute('aria-labelledby', 'jq-title');
    const quill = quillPen(), back = writing = el('div', { className: 'sheet-backdrop jq-back' }, quill.pen, sheet);
    moonOn(of.at).then((m) => { if (m) when.textContent = `${shortDate(of.at)} · ${m.name} · Moon in ${m.sign}`; });
    const ready = () => { save.disabled = !area.value.trim() && !cards.length; };
    area.addEventListener('input', (e) => { if (!e.inputType?.startsWith('delete')) quill.write(sheet); }); // a quill writes; it doesn't rub out
    area.addEventListener('blur', () => quill.rest()); // it stays up for as long as the box has them
    area.addEventListener('input', () => { said.textContent = ''; ready(); });
    ready();

    async function keepIt() {
      save.disabled = true;
      const note = area.value.trim();
      try {
        let kept = null;
        if (entry) kept = await journal.change(entry.id, (e) => ({ ...e, note }));
        else {
          if (was) kept = await journal.change(was.id, (e) => ({ ...mergeEntry(e, d), note }));
          if (!kept) { kept = { ...d, note }; await journal.add(kept); }
        }
        unsent = '';
        dispatchEvent(new CustomEvent('mm:did', { detail: 'journal' }));
        shut(true);
        refresh.mini?.(kept?.id);
        if (!opener?.closest?.('.journal-sheet')) notify(keeping().offered ? 'Saved on this device. Sign in to keep it with you.' : 'Saved to your journal.');
        if (!layer.hidden) { noteFor = '?'; sync(); }
      } catch (err) { said.textContent = trouble(err); save.disabled = false; }
    }
    // The phone's keyboard comes up over the page, so the sheet rides on top of it. It goes there before the keyboard
    // does: a phone that finds the words hidden pushes the whole page up, and the journal and quill with it.
    const vv = window.visualViewport;
    let guess = vv && matchMedia('(pointer: coarse)').matches ? keysTall || Math.round(innerHeight * .42) : 0;
    const lift = () => {
      const k = vv ? Math.max(0, Math.round(innerHeight - vv.height - vv.offsetTop)) : 0;
      if (k > 80) { keysTall = k; guess = 0; }
      const up = k > 80 ? k : guess;
      sheet.style.bottom = `${up}px`;
      back.classList.toggle('is-tight', up > 80 && innerHeight - up < 560);
      if (vv?.offsetTop > 0 && k > 80) scrollTo(0, 0);
      quill.stand(sheet);
    };
    const keys = (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); shut(); return; }
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && !save.disabled) { e.preventDefault(); keepIt(); return; }
      if (e.key === 'Tab') trap(e, sheet);
    };
    function shut(kept = false) {
      if (writing !== back) return;
      writing = null;
      if (!kept && !entry) unsent = area.value;
      document.removeEventListener('keydown', keys, true);
      vv?.removeEventListener('resize', lift);
      vv?.removeEventListener('scroll', lift);
      sheet.dataset.state = 'hidden';
      Promise.all([quill.goHome(), new Promise((done) => { setTimeout(done, 340); })]).then(() => back.remove());
      back.classList.add('is-leaving');
      opener?.focus?.({ preventScroll: true });
    }
    let pull = null;
    const top = sheet.querySelector('.meaning-card-top');
    top.addEventListener('pointerdown', (e) => { if (!e.target.closest('button')) { pull = e.clientY; top.setPointerCapture?.(e.pointerId); } });
    top.addEventListener('pointermove', (e) => { if (pull !== null) { sheet.style.transition = 'none'; sheet.style.translate = `0 ${Math.max(0, e.clientY - pull)}px`; } });
    const drop = (e) => { if (pull === null) return; const far = e.type === 'pointerup' && e.clientY - pull > 90; pull = null; sheet.style.transition = ''; if (far) shut(); else sheet.style.translate = ''; };
    top.addEventListener('pointerup', drop);
    top.addEventListener('pointercancel', drop);
    back.addEventListener('keydown', (e) => e.stopPropagation()); // letters typed here aren't table shortcuts
    back.addEventListener('click', (e) => { if (e.target === back) shut(); });
    document.addEventListener('keydown', keys, true);
    vv?.addEventListener('resize', lift);
    vv?.addEventListener('scroll', lift);
    document.body.append(back);
    sheet.dataset.state = 'hidden';
    void sheet.offsetWidth;
    sheet.dataset.state = 'expanded';
    lift();
    area.focus({ preventScroll: true });
    area.setSelectionRange(area.value.length, area.value.length);
    if (guess) setTimeout(() => { if (guess && writing === back) { guess = 0; lift(); } }, 1100); // no keyboard came
  }

  // ---------- What goes on a page ----------

  function picture(card) {
    const box = el('span', { className: `journal-card${card.reversed ? ' is-reversed' : ''}` });
    const words = () => box.replaceChildren(el('span', { className: 'journal-card-name', textContent: card.name }));
    if (!card.image) { words(); return box; }
    let tried = false;
    const img = el('img', { alt: '', loading: 'lazy', decoding: 'async', draggable: false });
    img.onerror = async () => {
      if (tried) { words(); return; }
      tried = true; // the art may have moved since: ask today's deck before falling back to the name
      const now = hasDeck(card.deck) ? await findImage(card.deck, card.id).catch(() => '') : '';
      if (now) img.src = now; else words();
    };
    img.src = card.image;
    box.append(img);
    return box;
  }

  const icon = (label, svg, onclick, className = '') => { const b = el('button', { type: 'button', className: `journal-icon ${className}`, onclick, title: label }); b.innerHTML = svg; b.setAttribute('aria-label', label); return b; };
  const today = () => dayOf(Date.now());
  const named = (e) => e.question || e.note.split('\n')[0] || e.cards.map((c) => c.name).join(', ') || 'An entry';
  const drawn = (e) => (e.cards.length ? `${e.cards.length} ${e.cards.length === 1 ? 'card' : 'cards'} · ${deckNames(e)}` : 'A thought');
  const read = async () => { try { return await journal.all(); } catch { return null; } };

  // ---------- The two pages of a day ----------
  const bubble = (name) => el('span', { className: 'area-icon', innerHTML: AREA_ICON[name] });
  const list = (title, kids, className) => el('div', { className }, el('h3', { textContent: title }), el('ul', {}, ...kids.map((k) => el('li', { textContent: k }))));
  const lost = 'The sky can’t be worked out just now.';
  const dateLine = (at, opts) => new Date(at).toLocaleDateString('en-US', opts);

  /** The day's own card: today's from the table, an earlier day's from what was kept. */
  function cardOf(day, all) {
    if (day === today()) { const c = dayCard(); return c ? { name: c.seen ? c.name : '', text: c.seen ? c.text : '', image: c.seen ? c.image : '', reversed: c.reversed, waiting: !c.seen, deck: c.deck, id: c.id } : null; }
    const kept = entriesOn(all, day), e = kept.find((x) => x.spread.id === 'daily' && x.cards.length) || kept.find((x) => x.spread.id !== 'twelve-nights' && x.cards.length);
    return e ? { name: e.cards[0].name, text: '', image: e.cards[0].image, reversed: e.cards[0].reversed, deck: e.cards[0].deck, id: e.cards[0].id } : null;
  }
  const faceOf = (c) => {
    const face = el('span', { className: `face${c?.reversed && c.image ? ' is-reversed' : ''}` });
    if (c?.image) face.append(el('img', { src: c.image, alt: '', draggable: false, onerror: () => { face.innerHTML = CARD_BACK; } })); else face.innerHTML = CARD_BACK;
    return face;
  };
  const pullCard = () => dispatchEvent(new Event('mm:daycard'));

  // ---------- A card up close, with its meaning, over the journal ----------
  let viewing = null;
  async function showCard(c, opener) {
    if (viewing) return;
    const close = el('button', { type: 'button', className: 'jq-close', textContent: '×', onclick: () => shut() });
    close.setAttribute('aria-label', 'Close card');
    const keywords = el('p', { className: 'meaning-keywords-line' }), words = el('p', { textContent: c.text || '' }), advice = el('p', { className: 'jc-advice' });
    const sheet = el('section', { className: 'meaning-card jq jc' }, el('div', { className: 'meaning-card-top' }, el('div', { className: 'sheet-handle' }), el('div', { className: 'meaning-card-head' }, el('h2', { className: 'meaning-card-title', id: 'jc-title', textContent: c.name }), close), keywords), el('div', { className: 'meaning-card-body' }, words, advice));
    sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-modal', 'true'); sheet.setAttribute('aria-labelledby', 'jc-title');
    const face = el('div', { className: 'jc-card' }, faceOf(c));
    const back = viewing = el('div', { className: 'sheet-backdrop jq-back jc-back' }, face, sheet);
    const keys = (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); shut(); return; }
      if (e.key === 'Tab') trap(e, sheet);
    };
    function shut() {
      if (viewing !== back) return;
      viewing = null;
      document.removeEventListener('keydown', keys, true);
      sheet.dataset.state = 'hidden';
      back.classList.add('is-leaving');
      opener?.closest?.('.journal-back')?.classList.remove('is-tucked');
      setTimeout(() => back.remove(), 340);
      opener?.focus?.({ preventScroll: true });
    }
    back.addEventListener('keydown', (e) => e.stopPropagation());
    back.addEventListener('click', (e) => { if (e.target === back || e.target === face) shut(); });
    document.addEventListener('keydown', keys, true);
    document.body.append(back);
    const under = opener?.closest?.('.journal-back'); // it steps down out of the way, and comes back as it was
    under?.classList.add('is-tucked');
    sheet.dataset.state = 'hidden';
    void sheet.offsetWidth;
    sheet.dataset.state = 'expanded';
    face.style.bottom = `${sheet.offsetHeight}px`;
    close.focus({ preventScroll: true });
    try {
      const m = await dayMeaning(c.deck, c.id);
      if (!m || viewing !== back) return;
      const rev = c.reversed, kws = rev ? m.keywordsRev : m.keywordsUp;
      keywords.textContent = [rev ? 'Reversed' : '', ...(Array.isArray(kws) ? kws : [])].filter(Boolean).join(' · ');
      words.textContent = (rev ? m.reversed : m.upright) || c.text || '';
      advice.textContent = m.advice || '';
      face.style.bottom = `${sheet.offsetHeight}px`;
    } catch { /* the line kept with the card stays */ }
  }

  /** The day's own card, and the question about it. It sits under "You" in the day's summary. */
  function cardBlock(day, all) {
    const isToday = day === today(), list = entriesOn(all, day);
    const c = cardOf(day, all), seen = Boolean(c?.name), cardTile = isToday || c ? el(isToday || seen ? 'button' : 'div', { className: `day-card tile${seen ? ' is-drawn' : ''}`, ...(isToday || seen ? { type: 'button', onclick: (ev) => { if (seen) return showCard(c, ev.currentTarget); desk?.shut(); pullCard(); } } : {}) }, faceOf(c), el('span', {}, el('small', { textContent: 'Card of the day' }), el('b', { textContent: c?.name || (c?.waiting ? 'Turn it over' : 'Draw today’s card') }), c?.text ? el('p', { textContent: c.text }) : '')) : '';
    // Once it's turned, the day's card asks what they saw, until they've said
    let invite = '';
    if (seen) {
      const is = (k) => k.deck === c.deck && k.id === c.id;
      const solo = list.find((e) => e.cards.length === 1 && is(e.cards[0])), from = solo || list.find((e) => e.cards.some(is));
      if (!solo?.note) {
        invite = el('button', { type: 'button', className: 'journal-invite day-invite', textContent: 'What did you see in it?', onclick: () => {
          if (solo) return writeSheet({ entry: solo, opener: invite });
          const card = from?.cards.find(is) || { deck: c.deck, id: c.id, name: c.name, position: '', reversed: Boolean(c.reversed), drawn: 0, image: c.image };
          const blank = makeEntry({ entries: [], spread: { id: 'daily', name: 'Card of the Day' }, question: '', now: isToday ? Date.now() : momentOn(day), id: newId() });
          return writeSheet({ opener: invite, draft: { ...blank, decks: from?.decks.filter((d) => d.id === c.deck) || [{ id: c.deck, name: '' }], cards: [card] } });
        } });
      }
    }
    return cardTile ? el('div', { className: 'dash-card' }, cardTile, invite) : null;
  }

  /** Midwinter: the twelve nights, each month's card in its place. */
  function nightsTile(day) {
    const tw = day === today() && twelve();
    if (!tw) return null;
    const slot = (month, i) => {
      const kept = tw.nights[i + 1], face = el('span', { className: 'face' });
      if (kept && !kept.seen) face.innerHTML = CARD_BACK;
      if (kept?.seen && hasDeck(kept.deck || tw.deck)) {
        const img = el('img', { alt: '', draggable: false, decoding: 'async', onerror: () => { face.innerHTML = CARD_BACK; } });
        if (kept.reversed) face.classList.add('is-reversed');
        findImage(kept.deck || tw.deck, kept.id).then((src) => { if (src) { img.src = src; face.append(img); } }, () => { face.innerHTML = CARD_BACK; });
      } else if (kept?.seen) face.innerHTML = CARD_BACK;
      return el('span', { className: `twelve-slot${kept ? ' is-drawn' : i < tw.night ? ' is-open' : ''}` }, face, el('i', { textContent: month.slice(0, 3) }));
    };
    return el('button', { type: 'button', className: 'twelve-tile tile', onclick: () => { desk?.shut(); dispatchEvent(new Event('mm:twelve')); } },
      el('small', { textContent: `Twelve Nights · night ${tw.night}` }),
      el('b', { textContent: tw.next ? `Draw ${tw.months[tw.next - 1]}’s card` : 'Caught up for tonight' }),
      el('span', { className: 'twelve-slots' }, ...tw.months.map(slot)));
  }

  let leftAt; // where they were on the page when they tapped through to the forecast

  /** Left: the day itself, with everything behind it. Filled in before they write a word. */
  function skyPage(day, all, ready = () => {}) {
    const noon = momentOn(day, new Date(2000, 0, 1, 12)), isToday = day === today();
    const page = el('div', { className: 'day' }), card = cardBlock(day, all), nights = nightsTile(day);
    // The card and the nights are up at once; the sky fills in around them
    const dash = el('div', { className: 'day-dash' }, ...[card, nights].filter(Boolean));
    const row = (name, text, more = '', what = '') => el(what ? 'button' : 'div', { className: 'day-row', ...(what ? { type: 'button', onclick: () => openSky(what, day) } : {}) }, el('span', { textContent: name }), el('span', {}, el('b', { textContent: text }), more ? el('small', { textContent: more }) : ''));
    withDay(day, (d) => {
      const soon = el('section', { className: 'day-rows' });
      // what today is about sits up in the summary; down here is only what's ahead
      page.replaceChildren(soon);
      setTimeout(() => summary(day, d, dash, card, nights).catch(() => dash.replaceChildren(...[card, nights, el('p', { className: 'journal-quiet', textContent: lost })].filter(Boolean))).finally(ready), 60);
      // The dates take a little longer to find, so they come in after the page is up
      if (isToday) setTimeout(async () => {
        try {
          const { t, A } = await skyTables(), { toExpect } = await import('../sky/weather.js?v=97');
          const next = t.comingUp(A, day, { most: 3 });
          if (next.length) { soon.classList.add('tile'); soon.append(el('h3', { textContent: 'Coming up for everyone' }), ...next.map((x) => row(dateLine(momentOn(x.day), { weekday: 'short', day: 'numeric' }), x.text, toExpect(x)))); }
        } catch { soon.append(el('p', { className: 'journal-quiet', textContent: lost })); }
      }, 60);
    }, () => { page.replaceChildren(el('p', { className: 'journal-quiet', textContent: lost })); ready(); });
    return [el('div', { className: 'journal-scroll' }, dash, page)];
  }

  /** The day at a glance: the sky everyone is under, then what it does to their own chart. */
  async function summary(day, mine, dash, card, nights) {
    const { t, A } = await skyTables(), natal = loadNatal(), isToday = day === today();
    const dates = t.skyDates(A, day);
    const line = (text, what, className = '', kind = '') => el('button', { type: 'button', className: `dash-line ${className}`, onclick: () => openSky(what, day) }, kind ? mark(kind) : '', el('span', { textContent: text }));
    const label = (text) => el('h3', { textContent: text });
    const weather = (await import('../sky/weather.js?v=97')).dayWeather(A, day, { natal });
    const chart = await import('../sky/chart-wheel.js?v=96');
    const moment = isToday ? new Date() : momentOn(day);
    // High level only: the chart, the day's word and one thing to do. The rest is in the orrery.
    const canvas = el('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    const drawn = chart.paintWheel(canvas, A, moment, Math.max(260, Math.min(560, (dash.closest('.journal-body')?.clientWidth || dash.clientWidth || 360) - 16))); // nearly edge to edge
    const face = el('button', { type: 'button', className: 'dash-wheel', onclick: () => {
      const rect = canvas.getBoundingClientRect(), k = rect.width / parseFloat(canvas.style.width);
      const flat = { canvas, rect: { left: rect.left, top: rect.top, width: rect.width, height: rect.height }, ref: drawn.ref, tilt: drawn.tilt, houses: drawn.houses, planets: drawn.planets.map((p) => ({ name: p.name, x: rect.left + p.x * k, y: rect.top + p.y * k })), natal: drawn.natal.map((p) => ({ name: p.name, lon: p.lon, x: rect.left + p.x * k, y: rect.top + p.y * k })), scroll: face.closest('.journal-body')?.scrollTop, top: face.closest('.journal-body')?.getBoundingClientRect().top || 0 };
      canvas.style.visibility = 'hidden'; // the sky view draws it from here on
      openSky('wheel', day, flat);
    } }, canvas);
    face.setAttribute('aria-label', 'Open this day’s sky');
    const report = weather.you || weather.everyone, [first] = report.items;
    const until = dates.moon.until;
    // The chart, then today’s check-in; their card and entries follow
    const moonTo = until ? `Moon into ${dates.moon.next} ${dayOf(until) === day ? clock(until) : dateLine(until, { weekday: 'short', hour: 'numeric' })}` : `Moon in ${dates.moon.sign}`;
    const ahead = [['○', 'New', dates.newMoon], ['●', 'Full', dates.fullMoon]].filter(([, , x]) => x).sort((a, b) => a[2] - b[2]) // on a dark page the lit moon is the filled one
      .map(([icon, name, x]) => el('span', {}, el('i', { textContent: icon, ariaHidden: 'true' }), `${name} ${dateLine(x, { weekday: 'short', month: 'short', day: 'numeric' })}`));
    // A quick check-in: the word, one line, and a tap for the rest
    const today_ = el('button', { type: 'button', className: 'tile dash sky-day', onclick: () => { leftAt = today_.closest('.journal-body')?.scrollTop; openSky('forecast', day); } },
      label(weather.you ? 'Your day, from your birth chart' : 'Today’s sky, for everyone'),
      el('b', { className: 'dash-word', textContent: report.sky }),
      el('p', { className: 'dash-one', textContent: first ? first.weather : 'Nothing is pulling hard today. Go at your own pace.' }),
      first ? el('p', { className: 'dash-why is-angle', textContent: `${first.exact} · ${first.when}`, onclick: (e) => { e.stopPropagation(); import('../table/bird-book.js?v=2').then((m) => m.showBirdBook()); } }) : '',
      el('p', { className: 'dash-why', textContent: 'Full forecast ›' }));
    dash.replaceChildren(...[
      el('section', { className: 'tile dash sky-chart' },
        el('p', { className: 'dash-moons' }, el('button', { type: 'button', onclick: () => openSky('moon', day) }, mark('moon'), moonTo), ...ahead),
        face,
        ...(weather.you ? [] : [line('Add your birth chart to fill in the middle ›', 'you', 'is-link')])),
      today_,
      el('section', { className: 'day-lists' }, list('Keep', mine.dos, 'day-do'), list('Toss', mine.donts, 'day-dont')),
      card, nights].filter(Boolean));
  }

  /** What keeps coming up, from their own pages. */
  /** Members also see when each repeat fell and what was asked; everyone else sees that it is there. */
  function fell(all) {
    const back = comebacks(all).slice(0, 5), t = tally(all);
    if (!t) return [];
    const head = el('h4', { textContent: 'Your last 30 days' });
    if (window.mmPay?.ready && !window.mmPay.member) {
      return [head, el('p', {}, el('small', { textContent: 'Members see the suits that lead, how often cards land upside down, and when each repeat card fell and what you asked.' })),
        el('button', { type: 'button', className: 'journal-invite', textContent: 'Membership ›', onclick: () => dispatchEvent(new CustomEvent('mm:buy')) })];
    }
    const most = Math.max(1, ...t.suits.map(([, n]) => n));
    const bars = t.suits.sort((a, b) => b[1] - a[1]).map(([name, n]) => {
      const bar = el('i', { ariaHidden: 'true' });
      bar.style.width = `${(n / most) * 100}%`;
      return el('p', { className: 'lately-suit' }, el('span', { textContent: name }), el('span', {}, bar), el('span', { textContent: String(n) }));
    });
    const many = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
    return [head, el('p', {}, el('small', { textContent: `${many(t.cards, 'card')} over ${many(t.days, 'day')}. ${t.turned} upside down.${t.deck ? ` You reach for ${t.deck} most.` : ''}` })), ...bars,
      ...(back.length ? [el('h4', { textContent: 'When the repeats fell' })] : []), ...back.map((x) => el('details', {}, el('summary', { textContent: `${x.name} · ${x.draws.length}` }),
      ...x.draws.map((d) => el('p', {}, el('small', { textContent: [shortDate(d.at), d.reversed ? 'reversed' : '', d.question].filter(Boolean).join(' · ') })))))];
  }
  function lately(all) {
    const found = patterns(all).slice(0, 4), n = all.length;
    const box = el('section', { className: 'day-lately tile' }, el('h3', { textContent: 'Lately' }), ...(found.length ? found.map((x) => el('p', {}, el('b', { textContent: x.text }), el('small', { textContent: x.more }))) : [el('p', {}, el('small', { textContent: n ? `Patterns show up after a few readings. You’ve kept ${n}.` : 'Keep a few days here and your patterns show up: cards that repeat, suits that follow you around, when you come here.' }))]));
    box.append(...fell(all));
    return box;
  }

  /** Right: theirs. Every reading and note from the day, and room for more. */
  function writeButton(of) {
    const write = el('button', { type: 'button', className: 'jq-save', textContent: 'Write', onclick: () => { const day = typeof of === 'function' ? of() : of; writeSheet({ opener: write, draft: day === today() ? null : makeEntry({ entries: [], spread: null, question: '', now: momentOn(day), id: newId(), imageOf }) }); } });
    return write;
  }
  function yourPage(day, all, { changed = () => {} } = {}) {
    const isToday = day === today(), list = entriesOn(all, day);
    // One Write button: it floats at the foot of the sheet, then comes to rest here, where the kept pages begin
    const dock = el('div', { className: 'journal-dock' }, writeButton(day));
    const item = (e) => {
      const r = e.reading, gone = e.decks.filter((d) => !hasDeck(d.id)), box = el('article', { className: 'journal-item tile' });
      box.dataset.id = e.id;
      const edit = icon(e.note ? 'Change what you wrote' : 'Write about this', PEN, () => writeSheet({ entry: e, opener: edit }), 'is-pen');
      const cancel = button('Keep it', () => no()), failed = el('p', { className: 'journal-status' });
      const no = () => { sure.hidden = true; confirming = null; bin.focus(); };
      const bin = icon('Take this out of your journal', '<svg viewBox="0 0 24 24"><path d="M5 7h14M10 7V4.8h4V7M7 7l.8 12.2h8.4L17 7M10.4 10.5v5.6M13.6 10.5v5.6"/></svg>', () => { sure.hidden = false; confirming = no; cancel.focus(); sure.scrollIntoView?.({ block: 'nearest' }); }, 'is-bin');
      failed.setAttribute('role', 'status');
      const yes = button('Delete for good', async () => { try { await journal.remove(e.id); confirming = null; changed(e); refresh.mini?.(); } catch { failed.textContent = 'That didn’t work, and the entry is still here. Try again in a moment.'; } });
      const sure = el('div', { className: 'journal-sure', hidden: true }, el('p', { textContent: 'Delete this entry? It can’t be brought back.' }), el('div', { className: 'journal-row' }, cancel, yes), failed);
      sure.setAttribute('role', 'group'); sure.setAttribute('aria-label', 'Confirm deleting this entry');
      const cards = e.cards.length ? el('ul', { className: `journal-cards${e.cards.length > 3 ? ' is-many' : ''}` }, ...e.cards.map((c) => el('li', {}, picture(c),
        el('span', { className: 'journal-card-label' }, c.position ? el('small', { textContent: c.position }) : '', el('span', { textContent: c.name }), c.reversed ? el('small', { textContent: 'reversed' }) : '',
          e.decks.length > 1 ? el('small', { textContent: e.decks.find((d) => d.id === c.deck)?.name || '' }) : '')))) : '';
      const more = r ? el('details', { className: 'journal-reading' }, el('summary', { textContent: r.title && r.title !== e.spread.name ? r.title : 'The reading' }), r.summary ? el('p', { textContent: r.summary }) : '',
        ...r.sections.flatMap((x) => [el('h4', { textContent: x.title }), x.cards && x.cards !== x.title ? el('p', { className: 'journal-about', textContent: x.cards }) : '', el('p', { textContent: x.text })]),
        r.chart ? el('p', { className: 'journal-about', textContent: 'This reading drew on your birth chart. Your birth details aren’t kept in this entry, though the reading’s own words may mention your signs.' }) : '') : '';
      box.append(el('div', { className: 'journal-head' }, bin, el('p', { className: 'journal-meta' }, el('span', { textContent: clock(e.at) }), el('span', { textContent: [e.spread.id === 'free' ? '' : e.spread.name, deckNames(e)].filter(Boolean).join(' · ') })), edit), sure,
        ...(e.question ? [el('p', { className: 'journal-question', textContent: e.question })] : []), cards,
        ...(e.note ? [el('p', { className: 'journal-note-text', textContent: e.note })] : e.cards.length ? [el('button', { type: 'button', className: 'journal-invite', textContent: e.cards.length === 1 ? 'What did you see in it?' : 'What did you see in them?', onclick: () => writeSheet({ entry: e, opener: edit }) })] : []),
        more, ...(gone.length ? [el('p', { className: 'journal-about', textContent: `${gone.map((d) => d.name).join(' and ')} ${gone.length === 1 ? 'is' : 'are'} no longer in Divinary. Your entry stays as you kept it.` })] : []));
      return box;
    };
    // Signed out, the page says plainly where this is being kept (the app's voice, docs/VOICE.md)
    const ask = keeping().offered && (isToday || list.length) ? el('div', { className: 'journal-signin tile' }, el('p', { textContent: 'Sign in to keep your journal. Until then it’s only on this device, and it can be lost.' }), button('Sign in', () => signIn())) : '';
    return [el('div', { className: 'journal-scroll' }, el('h2', { className: 'journal-title', tabIndex: -1, textContent: isToday ? 'Your day' : 'That day' }),
      isToday ? lately(all) : '', ask, dock,
      list.length || isToday ? '' : el('p', { className: 'journal-empty', textContent: 'Nothing kept from this day.' }), ...list.map(item).reverse())];
  }
  let confirming = null;

  // ---------- The journal: a sheet that comes up from the bottom ----------
  // One day at a time (its sky, then your page), with every kept day behind the list button.
  let desk = null;
  async function openBook({ opener = null, day: at = today() } = {}) {
    if (desk) { if (opener?.id === 'btn-fab-journal') desk.shut(); else desk.show(at); return; }
    await keepNote?.flush();
    if (desk) return;
    dispatchEvent(new CustomEvent('mm:did', { detail: 'journal' }));
    beforeOpen();
    let day = at, all = [], turned = 0, wait = 0;
    const left = el('section', { className: 'journal-leaf is-sky' }), right = el('section', { className: 'journal-leaf is-yours' });
    left.setAttribute('aria-label', 'The day'); right.setAttribute('aria-label', 'Your page');

    const title = el('h2', { className: 'journal-title', textContent: 'Your Journal', tabIndex: -1 });
    const search = el('input', { type: 'search', className: 'journal-search', placeholder: 'A card, a deck, a word', autocomplete: 'off', enterKeyHint: 'search' });
    search.setAttribute('aria-label', 'Search your journal');
    const repeat = el('p', { className: 'journal-repeat' }), found = el('p', { className: 'vh' }), months = el('div', { className: 'journal-months' });
    found.setAttribute('role', 'status');
    const download = icon('Download everything as a text file', '<svg viewBox="0 0 24 24"><path d="M12 4v11M7.5 11l4.5 4.5 4.5-4.5M5 20h14"/></svg>', async () => {
      try { saveFile(journalText(await journal.all())); found.textContent = 'Your journal was downloaded as a text file.'; } catch (err) { found.textContent = trouble(err); }
    });
    const about = el('p', { className: 'journal-about' });
    const contents = el('section', { className: 'journal-leaf is-contents' }, el('div', { className: 'journal-scroll' }, title, search, months, repeat, found, el('div', { className: 'journal-copy' }, about, download)));
    contents.setAttribute('aria-label', 'Contents');

    const list = icon('Every day you’ve kept', '<svg viewBox="0 0 24 24"><path d="M9.5 6.5H20M9.5 12H20M9.5 17.5H20M4.5 6.5h.01M4.5 12h.01M4.5 17.5h.01"/></svg>', () => (book.dataset.at === 'contents' ? showDay(day) : showContents()), 'is-list');
    const back = icon('The day before', '<svg viewBox="0 0 24 24"><path d="M14.5 5.5L8 12l6.5 6.5"/></svg>', () => go(-1));
    const on = icon('The day after', '<svg viewBox="0 0 24 24"><path d="M9.5 5.5L16 12l-6.5 6.5"/></svg>', () => go(1));
    const label = el('div', { className: 'glance-title' });
    const body = el('div', { className: 'journal-body' }, left, right, contents);
    const book = el('div', { className: 'journal-book is-desk' }, el('div', { className: 'desk-bar' }, back, label, on), body);
    const close = el('button', { type: 'button', className: 'jq-close', textContent: '×', onclick: () => shut() });
    close.setAttribute('aria-label', 'Close journal');
    const write = writeButton(() => day);
    const top = el('div', { className: 'meaning-card-top' }, el('div', { className: 'sheet-handle' }), el('div', { className: 'meaning-card-head' }, list, el('h2', { className: 'meaning-card-title', id: 'journal-title', textContent: 'Journal' }), close));
    const sheet = el('section', { className: 'meaning-card journal-sheet' }, top, book, el('div', { className: 'journal-footer' }, write));
    sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-modal', 'true'); sheet.setAttribute('aria-labelledby', 'journal-title');
    const back_ = el('div', { className: 'sheet-backdrop journal-back' }, sheet);
    const heading = () => {
      const t = today();
      if (book.dataset.at === 'contents') label.replaceChildren(el('b', { textContent: 'Every day' }));
      else {
        const noon = momentOn(day, new Date(2000, 0, 1, 12)), old = new Date(noon).getFullYear() !== new Date().getFullYear();
        const name = day === t ? 'Today' : day === dayFrom(t, -1) ? 'Yesterday' : dateLine(noon, { weekday: 'long' });
        const moon = el('span', { className: 'journal-orb' }), phase = el('span', { className: 'journal-sky' });
        label.replaceChildren(moon, el('span', {}, el('b', { className: 'journal-date', tabIndex: -1, textContent: `${name}, ${dateLine(noon, { month: 'short', day: 'numeric', year: old ? 'numeric' : undefined })}` }), phase));
        withDay(day, (d) => { moon.innerHTML = moonPic(d.moon.angle); phase.textContent = `${d.moon.name} in ${d.moon.sign}`; });
      }
      on.disabled = day >= t;
    };
    function showDay(to, focusId = '', keepPlace = false) {
      const at = keepPlace ? [body.scrollTop, left.scrollTop, right.scrollTop] : [0, 0, 0];
      confirming = null; day = to; book.dataset.at = 'day';
      list.setAttribute('aria-expanded', 'false');
      // The day is shown whole, once the sky has been worked out, so nothing slides under a thumb as it arrives.
      // If that is slow, what is here shows anyway.
      let slow = 0;
      const ready = () => {
        clearTimeout(slow);
        if (!body.classList.contains('is-arriving')) return;
        body.classList.replace('is-arriving', 'is-arrived');
        setTimeout(() => body.classList.remove('is-arrived'), 900); // once only: later redraws don't replay it
      };
      if (!keepPlace) { body.classList.remove('is-arrived'); body.classList.add('is-arriving'); slow = setTimeout(ready, 6000); }
      left.replaceChildren(...skyPage(day, all, ready));
      right.replaceChildren(...yourPage(day, all, { changed: async () => { await load(); showDay(day, '', true); } }));
      [body.scrollTop, left.scrollTop, right.scrollTop] = at;
      if (focusId) right.querySelector(`[data-id="${CSS.escape(focusId)}"]`)?.scrollIntoView?.({ block: 'nearest' });
      heading();
    }
    function go(n) {
      const to = book.dataset.at === 'contents' ? day : dayFrom(day, n);
      if (writing || viewing || to > today() || performance.now() < turned) return;
      turned = performance.now() + 200;
      showDay(to);
    }
    const row = (d) => {
      const list = entriesOn(all, d), date = new Date(momentOn(d)), b = el('button', { type: 'button', className: 'journal-line', onclick: () => showDay(d, search.value.trim() ? searchEntries(list, search.value)[0]?.id : '') });
      const readings = list.filter((e) => e.cards.length).length, notes = list.length - readings;
      const what = list.length ? named(list.find((e) => e.question || e.note) || list[0]) : 'Today';
      const sub = list.length === 1 ? drawn(list[0]) : list.length ? [readings && `${readings} ${readings === 1 ? 'reading' : 'readings'}`, notes && `${notes} ${notes === 1 ? 'note' : 'notes'}`].filter(Boolean).join(', ') : 'Still being written';
      b.dataset.day = d;
      b.setAttribute('aria-label', `${longDate(date)}. ${what}. ${sub}.`);
      b.toggleAttribute('aria-current', d === day);
      const glyph = el('span', { className: 'journal-moon' });
      moonOn(date).then((m) => { if (m) glyph.innerHTML = moonPic(m.angle); });
      b.append(glyph, el('span', { className: 'journal-day' }, el('b', { textContent: date.getDate() }), date.toLocaleDateString('en-US', { weekday: 'short' })),
        el('span', { className: 'journal-what' }, el('span', { textContent: what }), el('small', { textContent: sub })));
      return b;
    };
    function paintList() {
      const asked = search.value.trim(), hits = searchEntries(all, search.value), days = daysIn(hits), t = today();
      if (!asked && !days.includes(t)) days.unshift(t);
      search.hidden = download.parentElement.hidden = !all.length;
      const said = asked ? '' : repeatLine(all);
      repeat.textContent = said ? `${said}.` : ''; repeat.hidden = !said;
      found.textContent = asked ? `${days.length} ${days.length === 1 ? 'day' : 'days'} found` : '';
      months.replaceChildren(...groupByMonth(days.map((d) => ({ at: momentOn(d), day: d }))).map((m) => el('section', {}, el('h3', { textContent: m.label }), ...m.entries.map((x) => row(x.day)))));
      if (!days.length) months.append(el('p', { className: 'journal-empty', textContent: 'Nothing in your journal matches that.' }));
    }
    function showContents() {
      confirming = null; book.dataset.at = 'contents';
      list.setAttribute('aria-expanded', 'true');
      body.scrollTop = 0;
      paintList(); heading(); on.disabled = true;
    }
    search.addEventListener('input', () => { clearTimeout(wait); wait = setTimeout(paintList, 120); });
    search.addEventListener('keydown', (e) => e.stopPropagation()); // letters typed here aren't table shortcuts
    async function load() {
      const got = await read();
      all = got || [];
      about.textContent = !got ? 'This browser isn’t letting Divinary use its storage, so nothing can be kept here. Private windows often do this, and so can a full device.'
        : keeping().who ? 'Kept with your account, on every device you sign in on. You can download a copy any time.' : 'Kept only on this device, in this browser. Clearing your browser data removes it.';
    }
    // A sideways swipe turns to the day before or after
    let from = null;
    body.addEventListener('pointerdown', (e) => { from = { x: e.clientX, y: e.clientY }; });
    body.addEventListener('pointercancel', () => { from = null; });
    body.addEventListener('pointerup', (e) => {
      if (!from || book.dataset.at === 'contents') return;
      const dx = e.clientX - from.x, dy = e.clientY - from.y;
      from = null;
      if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(dy) * 1.4) go(dx < 0 ? 1 : -1);
    });
    const paint = async (id = '') => {
      await load();
      if (book.dataset.at === 'contents') { paintList(); return; }
      const e = id && all.find((x) => x.id === id);
      showDay(e ? dayOf(e.at) : day, e ? id : '', !id);
    };
    const keys = (e) => {
      if (writing || viewing) return; // the sheet on top has its own keys
      if (e.key === 'Escape') {
        e.stopPropagation(); e.preventDefault();
        if (confirming) confirming(); else if (book.dataset.at === 'contents') showDay(day); else shut();
        return;
      }
      if (e.key === 'Tab') trap(e, sheet);
    };
    function shut() {
      if (desk !== mine) return;
      desk = null; refresh.mini = null; confirming = null;
      document.removeEventListener('keydown', keys, true);
      sheet.dataset.state = 'hidden';
      back_.classList.add('is-leaving');
      setTimeout(() => back_.remove(), 340);
      opener?.focus?.({ preventScroll: true });
      if (!layer.hidden) { noteFor = '?'; sync(); } // the entry may have changed or gone, so its note is laid out again
    }
    // Pull the top of the sheet down to put it away, like the others
    let pull = null;
    top.addEventListener('pointerdown', (e) => { if (!e.target.closest('button')) { pull = e.clientY; top.setPointerCapture?.(e.pointerId); } });
    top.addEventListener('pointermove', (e) => { if (pull !== null) { sheet.style.transition = 'none'; sheet.style.translate = `0 ${Math.max(0, e.clientY - pull)}px`; } });
    const drop = (e) => { if (pull === null) return; const far = e.type === 'pointerup' && e.clientY - pull > 90; pull = null; sheet.style.transition = ''; if (far) shut(); else sheet.style.translate = ''; };
    top.addEventListener('pointerup', drop);
    top.addEventListener('pointercancel', drop);
    back_.addEventListener('keydown', (e) => e.stopPropagation()); // letters typed here aren't table shortcuts
    back_.addEventListener('click', (e) => { if (e.target === back_) shut(); });
    document.addEventListener('keydown', keys, true);
    const mine = desk = { shut, show: async (on) => { await load(); showDay(on); } };
    refresh.mini = paint;
    document.body.append(back_);
    sheet.dataset.state = 'hidden';
    void sheet.offsetWidth;
    sheet.dataset.state = 'expanded';
    await desk?.show(at);
  }

  /** Opens the writing sheet on the cards on the table, with what was said about them if anything. */
  async function write(parts, opener = null) {
    const { entries, spread } = collect();
    const draft = parts ? makeEntry({ entries, spread, question: parts.question, reading: readingFrom(parts), id: newId(), imageOf }) : null;
    if (parts?.note) draft.note = parts.note; // words already there to edit, such as a talk with the crow
    await writeSheet({ opener, draft });
  }

  return {
    sync: () => sync(),
    record,
    write,
    watch,
    /** The table is about to be cleared: anything still waiting lands now. */
    settle: () => { if (landing) land(); },
    /** A new entry, about whatever is on the table. */
    note: (opener) => writeSheet({ opener }),
    open: (opener) => openBook({ opener }),
    // Coming back from the sky: the same day, at the chart they left from
    async back(day, scroll) {
      await openBook({ day });
      await new Promise((done) => {
        let tries = 40;
        const find = () => {
          const at = document.querySelector('.journal-sheet .dash-wheel');
          if (!at) { if (tries--) setTimeout(find, 150); else done(); return; }
          const body = at.closest('.journal-body');
          const to = scroll ?? leftAt;
          if (to !== undefined && body) body.scrollTop = to; else at.scrollIntoView({ block: 'center' });
          leftAt = undefined;
          done();
        };
        find();
      });
    },
    close: () => desk?.shut(),
    /** Something arrived from the account, or they signed in or out. */
    refresh: () => { refresh.mini?.(); if (!layer.hidden) sync(); },
    /** Remembers a finished reading and the cards it was written for. */
    readingDone(entries, parts) { reading = { key: tableKey(entries), kept: readingFrom(parts) }; land().then(() => sync()); },
  };
}
