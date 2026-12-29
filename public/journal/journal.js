// The journal. Every day is one spread of an old book: the left page is that day's sky, already filled in, and the
// right page is the reader's, with the cards they turned and what they wrote. It lies open in the drawer in miniature
// (mini) and comes up full size when tapped (openBook). Writing happens in a small sheet over the table, like a card's
// meaning (writeSheet), and lands on the day's page. Readings land there by themselves (watch).
// Nothing in this file makes a request: entries are kept on the device (store.js) and, once someone signs in, with
// their account (sync.js). No tracking calls.
import { journal, makeEntry, readingFrom, tableKey, findKept, mergeEntry, growEntry, isNewAsk, groupByMonth, searchEntries, repeatLine, entryText, journalText, fileName, trouble, longDate, shortDate, clock, deckNames, dayOf, dayFrom, momentOn, entriesOn, daysIn, dayNumber, patterns } from './store.js?v=4';
import { loadNatal } from '../sky/natal.js?v=5';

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
/** The Moon as it stood: 0 new, 180 full. Lit from the right as it grows. */
// The Moon as it really is that day: the lit part of a circle of the given size
const lit = (angle, r) => { const k = Math.cos(angle * Math.PI / 180), rx = (Math.abs(k) * r).toFixed(2); return `<path transform="scale(${angle < 180 ? 1 : -1} 1)" d="M0 ${-r}A${r} ${r} 0 0 1 0 ${r}A${rx} ${r} 0 0 ${k > 0 ? 0 : 1} 0 ${-r}Z" fill="#ffefb8"/>`; };
const moonDraw = (angle) => `<svg viewBox="-12 -12 24 24" aria-hidden="true"><circle r="10" fill="#a9b8e4"/>${lit(angle, 10).replace('#ffefb8', '#f9dc8c')}<circle r="10" fill="none" stroke="#1f2d5c" stroke-width="1.6"/></svg>`;
const STAR = 'M0-5C.6-1.400 1.400-.6 5 0 1.400.6.6 1.400 0 5-.6 1.400-1.400.6-5 0-1.400-.6-.6-1.400 0-5Z'.replaceAll('.400', '.4');
// Rays all round, long and short, the way an old almanac cuts its sun and moon
const RAYS = Array.from({ length: 32 }, (_, i) => { const a = i * Math.PI / 16, long = i % 4 === 0, r2 = long ? 58 : i % 2 ? 46 : 51, w = long ? 0.062 : 0.04, p = (r, t) => `${(r * Math.cos(t)).toFixed(1)} ${(r * Math.sin(t)).toFixed(1)}`; return i % 2 ? `<path d="M${p(41, a)}L${p(r2, a)}" fill="none"/>` : `<path d="M${p(40, a - w * 1.6)}L${p(r2, a)}L${p(40, a + w * 1.6)}Z" fill="${long ? '#ee7f79' : '#f9dc8c'}"/>`; }).join('');
/** The same Moon with a face. It sleeps through the new Moon, wakes as it grows and grins when it is full. */
const moonFace = (angle) => {
  const round = Math.abs(((angle + 180) % 360) - 180) < 20 ? 'new' : Math.abs(angle - 180) < 26 ? 'full' : angle < 180 ? 'up' : 'down';
  const shut = '<path d="M-15-1q4 4 8 0M7-1q4 4 8 0"/>', open = '<g fill="#1f2d5c" stroke="none"><circle cx="-11" cy="-1" r="2.6"/><circle cx="11" cy="-1" r="2.6"/></g>';
  const mouth = round === 'full' ? '<path d="M-6 8q6 8 12 0Z" fill="#c2506a"/>' : round === 'new' ? '<circle cx="0" cy="10" r="1.8" fill="#1f2d5c" stroke="none"/>' : '<path d="M-4 8.5q4 4 8 0"/>';
  return `<svg class="moon-face" viewBox="-62 -62 124 124" aria-hidden="true"><g class="rays" stroke="#1f2d5c" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round">${RAYS}</g><circle r="34" fill="#a9b8e4"/>${lit(angle, 34).replace('#ffefb8', '#fbe3a0')}<g fill="none" stroke="#1f2d5c" stroke-opacity=".28" stroke-width="1.2" stroke-linecap="round"><path d="M-23-20q5-5 11-6M-27-13q3-3 6-4M21 17q5-4 7-9M14 24q5-2 8-5"/></g><circle r="34" fill="none" stroke="#1f2d5c" stroke-width="2.4"/><g fill="#ee7f79" opacity=".62"><ellipse cx="-20" cy="6.500" rx="5" ry="3.400"/><ellipse cx="20" cy="6.500" rx="5" ry="3.400"/></g><g fill="none" stroke="#1f2d5c" stroke-width="2.300" stroke-linecap="round" stroke-linejoin="round">${round === 'new' || round === 'down' ? shut : open}<path d="M0 0v3.500" stroke-width="1.700"/>${mouth}</g></svg>`.replaceAll('.500', '.5').replaceAll('.400', '.4').replaceAll('.300', '.3').replaceAll('.700', '.7');
};
const AREA_ICON = Object.fromEntries(Object.entries({
  Love: '<path d="M12 20S4 15 4 9.300A4.300 4.300 0 0 1 12 7a4.300 4.300 0 0 1 8 2.300C20 15 12 20 12 20Z"/>',
  Work: '<rect x="4" y="8" width="16" height="11" rx="2.500"/><path d="M9 8V6.500A1.500 1.500 0 0 1 10.500 5h3A1.500 1.500 0 0 1 15 6.500V8M4 13h16"/>',
  Mind: '<path d="M9.500 17.500h5M10.500 20.500h3M8.500 14.500a6 6 0 1 1 7 0c-.7.500-1 1.300-1 2h-5c0-.7-.3-1.500-1-2Z"/>',
  Energy: '<path d="M13 3.500 5.500 13.500H12L11 20.500 18.500 10.500H12Z"/>',
  Intuition: '<path d="M3 12s3.300-5.500 9-5.500S21 12 21 12s-3.300 5.500-9 5.500S3 12 3 12Z"/><circle cx="12" cy="12" r="2.500"/>',
}).map(([k, v]) => [k, `<svg viewBox="0 0 24 24">${v.replaceAll('.500', '.5').replaceAll('.300', '.3')}</svg>`]));
const CARD_BACK = '<span class="card-back"><svg viewBox="-20 -20 40 40" aria-hidden="true"><circle r="11" fill="#fbe3a0"/><g fill="none" stroke="#1f2d5c" stroke-width="1.6" stroke-linecap="round"><path d="M-6 0q2 2 4 0M2 0q2 2 4 0M-2 4q2 2 4 0"/></g><g fill="#fff"><path transform="translate(14 -13) scale(.7)" d="' + STAR + '"/><path transform="translate(-15 12) scale(.5)" d="' + STAR + '"/></g></svg></span>';
let sky = null;
const skyTables = () => (sky ||= Promise.all([import('../sky/ephemeris.js?v=2'), import('../sky/today.js?v=1')]).then(async ([m, t]) => ({ m, t, A: await m.loadAstronomy() })).catch((err) => { sky = null; throw err; }));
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
const POT = '<svg viewBox="0 0 120 120"><defs><radialGradient id="jqg" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#3c4163"/><stop offset=".6" stop-color="#23263f"/><stop offset="1" stop-color="#171929"/></radialGradient></defs><circle cx="60" cy="60" r="56" fill="url(#jqg)"/><circle cx="60" cy="60" r="55" fill="none" stroke="rgba(255,255,255,.16)" stroke-width="2"/><circle cx="60" cy="60" r="33" fill="#343957"/><circle cx="60" cy="60" r="26" fill="#0b0c16"/><path fill="none" stroke="rgba(255,255,255,.5)" stroke-width="4" stroke-linecap="round" d="M20 45A43 43 0 0 1 42 21"/></svg>'; // a plain round bottle of ink, from above (Matthew, 12-29: less character)
/** The ink and quill on the wood above the journal, seen from above like the journal is. The well stays put; the quill is taken out of it to write. */
const inkAndQuill = () => { const q = el('div', { className: 'quill-rest' }, el('span', { className: 'quill-home', innerHTML: FEATHER }), el('span', { className: 'quill-pot', innerHTML: POT })); q.setAttribute('aria-hidden', 'true'); return q; };
/**
 * The quill at work, behind the edge of the bottom drawer. It is not tied to the keys: it comes out of the ink and
 * starts writing when they do, keeps going through the small pauses, holds still a second after they stop, and if
 * nothing more comes goes back up to its ink above the journal. Closing the bottom drawer sends it back too.
 */
const HOLD_MS = 1000, HOME_MS = 2600;
function quillPen() {
  const calm = !Element.prototype.animate || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pen = el('div', { className: 'jq-quill' }), feather = el('div', { innerHTML: FEATHER });
  pen.setAttribute('aria-hidden', 'true');
  pen.append(feather);
  let hop = null, along = null, dance = null, holding = 0, leaving = 0, out = false, span = 200;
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
  async function goHome() {
    clearTimeout(holding); clearTimeout(leaving);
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
      clearTimeout(holding); clearTimeout(leaving);
      holding = setTimeout(hold, HOLD_MS); leaving = setTimeout(goHome, HOME_MS);
      if (dance) return;
      const pose = (x, y, r, offset) => ({ transform: `translate(${x}px, ${y}px) rotate(${r}deg)`, offset });
      // Small loops and strokes, never quite even
      dance = feather.animate([pose(0, 0, 0, 0), pose(3, -6, -5, .13), pose(5, -1, 2, .26), pose(9, -8, -7, .41), pose(8, -1, 1, .55), pose(3, -5, -4, .7), pose(1, -2, 3, .85), pose(0, 0, 0, 1)], { duration: 980, iterations: Infinity, easing: 'ease-in-out' });
      if (along) { along.play(); return; } // only a pause: it carries on along the line
      const q = home(), from = out ? where(pen) : q ? inInk(q) : 'translate(0px, 90px)', far = span;
      hop?.cancel();
      show(true);
      const mine = hop = pen.animate([{ transform: from }, { transform: 'translate(0px, 0px)' }], { duration: 560, easing: 'cubic-bezier(.4,.1,.25,1)', fill: 'forwards' });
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
export function initJournal({ after, layer, question, collect, hasDeck, findImage, openers = [], notify = () => {}, openSky = () => {}, keeping = () => ({}), signIn = () => {}, dayCard = () => null }) {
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
    status.textContent = said || (kept ? '' : d.cards.length ? `Kept in your private journal${keeping().who ? '' : ', only on this device'}.` : '');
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
      await sync(`Kept in your journal${keeping().who ? '' : ', only on this device'}.`);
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
  const landed = () => { refresh.mini?.(); refresh.book?.(); if (!layer.hidden) sync(); };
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
    } catch { /* storage is off here: they are told if they try to write */ }
  }
  /** Called whenever the table changes. Waits for a moment of quiet, so a card turned by accident can be put back. */
  function watch() {
    const key = tableKey(collect().entries);
    if (!key) { if (table.id || table.key || landing) { clearTimeout(landing); landing = 0; waitingFor = ''; table = { id: '', key: '', gone: false }; } return; }
    if (key === table.key || key === waitingFor) return;
    clearTimeout(landing);
    waitingFor = key;
    landing = setTimeout(land, 3000);
  }

  // ---------- Writing: a small sheet over the table ----------
  let writing = null, unsent = ''; // words left in a sheet that was closed without saving
  const refresh = { book: null, mini: null };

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
    const area = el('textarea', { id: 'jq-note', maxLength: 20000, rows: 4, value: entry ? entry.note : unsent || was?.note || '', placeholder: cards.length ? `What do you see in ${cards.length === 1 ? 'this card' : 'these cards'}?` : 'What’s on your mind?' });
    area.setAttribute('aria-label', 'Your entry');
    const said = el('p', { className: 'jq-said', textContent: broken });
    said.setAttribute('role', 'status');
    const save = el('button', { type: 'button', className: 'jq-save', textContent: 'Save to journal', onclick: keepIt });
    const book = entry || refresh.book ? '' : el('button', { type: 'button', className: 'jq-book', onclick: async () => { shut(); await openBook({ opener }); } });
    if (book) { book.innerHTML = BOOK; book.setAttribute('aria-label', 'Open your journal'); book.title = 'Open your journal'; }
    const strip = cards.length ? el('div', { className: 'jq-cards' }, ...cards.slice(0, 12).map((c) => picture(c))) : '';
    const sheet = el('section', { className: 'meaning-card jq' }, el('div', { className: 'meaning-card-top' }, el('div', { className: 'sheet-handle' }), el('div', { className: 'meaning-card-head' }, title, close), when), el('div', { className: 'meaning-card-body' }, strip, area, said, el('div', { className: 'jq-foot' }, book, save)));
    sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-modal', 'true'); sheet.setAttribute('aria-labelledby', 'jq-title');
    const quill = quillPen(), back = writing = el('div', { className: 'sheet-backdrop jq-back' }, quill.pen, sheet);
    moonOn(of.at).then((m) => { if (m) when.textContent = `${shortDate(of.at)} · ${m.name} · Moon in ${m.sign}`; });
    const ready = () => { save.disabled = !area.value.trim() && !cards.length; };
    area.addEventListener('input', () => quill.write(sheet));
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
        if (refresh.book) await refresh.book(kept?.id || ''); else notify(keeping().offered ? 'Saved on this device. Sign in to keep it with you.' : 'Saved to your journal.');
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
      const page = refresh.book && document.querySelector('.sheet-backdrop.journal .journal-book > .is-yours');
      const r = page && page.getClientRects().length && page.getBoundingClientRect();
      sheet.style.left = r && r.width < innerWidth * .6 && r.width > 380 ? `${Math.round(r.left + r.width / 2)}px` : ''; // both pages open: under the one being written on
      quill.stand(sheet);
      reach();
    };
    // In the book, the page slides up so the spot being written in sits right above the drawer, under the pen
    const paper = refresh.book && opener?.closest?.('.journal-scroll');
    const reach = () => {
      if (!paper) return;
      const tall = sheet.offsetHeight + (parseFloat(sheet.style.bottom) || 0);
      paper.style.paddingBottom = `${tall + 40}px`;
      const spot = opener.getBoundingClientRect(), line = opener.classList.contains('journal-lines') ? spot.top + 36 : spot.bottom;
      paper.scrollBy?.({ top: line - (innerHeight - tall) + 14, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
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
      if (paper) paper.style.paddingBottom = '';
      opener?.focus?.({ preventScroll: true });
    }
    let pull = null;
    const top = sheet.querySelector('.meaning-card-top');
    top.addEventListener('pointerdown', (e) => { if (!e.target.closest('button')) { pull = e.clientY; top.setPointerCapture?.(e.pointerId); } });
    top.addEventListener('pointerup', (e) => { if (pull !== null && e.clientY - pull > 50) shut(); pull = null; });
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

  // ---------- The book ----------
  let sheet = null;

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
  const dateLine = (at, opts) => new Date(at).toLocaleDateString(undefined, opts);

  /** The day's own card: today's from the table, an earlier day's from what was kept. */
  function cardOf(day, all) {
    if (day === today()) { const c = dayCard(); return c ? { name: c.seen ? c.name : '', text: c.seen ? c.text : '', image: c.seen ? c.image : '', reversed: c.reversed, waiting: !c.seen } : null; }
    const kept = entriesOn(all, day), e = kept.find((x) => x.spread.id === 'daily' && x.cards.length) || kept.find((x) => x.cards.length);
    return e ? { name: e.cards[0].name, text: '', image: e.cards[0].image, reversed: e.cards[0].reversed } : null;
  }
  const faceOf = (c) => {
    const face = el('span', { className: `face${c?.reversed && c.image ? ' is-reversed' : ''}` });
    if (c?.image) face.append(el('img', { src: c.image, alt: '', draggable: false, onerror: () => { face.innerHTML = CARD_BACK; } })); else face.innerHTML = CARD_BACK;
    return face;
  };
  const pullCard = () => dispatchEvent(new Event('mm:daycard'));

  /** Left: the day itself, with everything behind it. Filled in before they write a word. */
  function skyPage(day) {
    const noon = momentOn(day, new Date(2000, 0, 1, 12)), isToday = day === today();
    const moon = el('div', { className: 'journal-orb' }), phase = el('p', { className: 'journal-sky' }), page = el('div', { className: 'day' });
    const row = (name, text, more = '', what = '') => el(what ? 'button' : 'div', { className: 'day-row', ...(what ? { type: 'button', onclick: () => openSky(what, day) } : {}) }, el('span', { textContent: name }), el('span', {}, el('b', { textContent: text }), more ? el('small', { textContent: more }) : ''));
    withDay(day, (d) => {
      moon.innerHTML = moonFace(d.moon.angle);
      phase.textContent = `${d.moon.name} in ${d.moon.sign}`;
      const rows = el('section', { className: 'day-rows tile' }, el('h3', { textContent: isToday ? 'In the sky' : 'In the sky that day' })), soon = el('section', { className: 'day-rows' });
      page.replaceChildren(el('p', { className: 'day-head', textContent: d.headline }), el('p', { className: 'day-behind', textContent: [`${d.behind}.`, d.plain || d.mood].join(' ') }),
        el('section', { className: 'day-areas' }, ...d.areas.map((a) => { const box = el('article', { className: `day-area is-${a.band}` }, bubble(a.name), el('header', {}, el('h3', { textContent: a.name }), el('span', { className: 'day-word', textContent: a.word })), el('div', {}, el('p', { textContent: a.line }), el('p', { className: 'day-because', textContent: `${a.why}${a.exact ? ` ${a.exact}.` : ''}` }))); box.dataset.area = a.name; return box; })),
        el('section', { className: 'day-lists' }, list('Do', d.dos, 'day-do'), list('Don’t', d.donts, 'day-dont')),
        d.personal ? '' : el('section', { className: 'day-yours tile' }, el('p', { textContent: 'This is everyone’s sky. Add when and where you were born and it’s about you.' }), button('Add birth details', () => openSky('you', day))),
        rows, soon);
      // The dates take a little longer to find, so they come in after the page is up
      setTimeout(async () => {
        try {
          const { t, A } = await skyTables(), k = t.skyDates(A, day), short = { weekday: 'short', month: 'short', day: 'numeric' }, until = k.moon.until;
          rows.append(...(d.standout ? [row(isToday ? 'Today' : 'That day', d.standout.text, d.standout.more, /Moon|eclipse/.test(d.standout.text) ? 'moon' : 'sky')] : []),
            row('Moon', `In ${k.moon.sign}`, until ? `Until ${dayOf(until) === day ? clock(until) : dateLine(until, { weekday: 'short', hour: 'numeric', minute: '2-digit' })}, then ${k.moon.next}` : '', 'moon'),
            row('Moonlight', `${k.lit}% lit`, k.waxing ? 'Growing' : 'Shrinking', 'moon'),
            ...[['New Moon', k.newMoon], ['Full Moon', k.fullMoon]].filter(([, x]) => x).sort((a, b) => a[1] - b[1]).map(([n, x]) => row(n, dateLine(x, short), '', 'moon')),
            row('Retrograde', k.back.length ? k.back.map((b) => b.name).join(', ') : 'Nothing', k.back.length ? k.back.filter((b) => b.until).map((b) => `${b.name} until ${dateLine(b.until, { month: 'short', day: 'numeric' })}`).join(', ') : 'Enjoy it.', 'sky'));
          if (!isToday) return;
          const next = t.comingUp(A, day);
          if (next.length) { soon.classList.add('tile'); soon.append(el('h3', { textContent: 'Coming up' }), ...next.map((x) => row(dateLine(momentOn(x.day), { weekday: 'short', day: 'numeric' }), x.text))); }
        } catch { rows.append(el('p', { className: 'journal-quiet', textContent: lost })); }
      }, 60);
    }, () => page.replaceChildren(el('p', { className: 'journal-quiet', textContent: lost })));
    return [el('div', { className: 'journal-scroll' }, el('div', { className: 'day-top' }, moon, el('h2', { className: 'journal-date', tabIndex: -1, textContent: `${isToday ? 'Today, ' : ''}${dateLine(noon, { weekday: 'long', month: 'long', day: 'numeric', year: new Date(noon).getFullYear() === new Date().getFullYear() ? undefined : 'numeric' })}` }), phase), page)];
  }

  // ---------- The same day at a glance, on the two open pages in the drawer ----------
  function glanceLeft(day, nav, open) {
    const page = el('div', { className: 'glance-sky' }), pills = el('div', { className: 'glance-pills' });
    withDay(day, (d) => {
      const by = [...d.areas].sort((a, b) => b.score - a.score), pick = [by[0], by.at(-1)];
      page.replaceChildren(el('span', { className: 'glance-moon', innerHTML: moonFace(d.moon.angle) }), el('p', { className: 'glance-sign', textContent: `Moon in ${d.moon.sign}` }), el('p', { className: 'day-head', textContent: d.headline }));
      pills.replaceChildren(...pick.map((a) => { const b = el('button', { type: 'button', className: `area-pill is-${a.band}`, onclick: () => open('sky', a.name) }, bubble(a.name), el('span', { textContent: a.name }), el('span', { textContent: a.word })); b.setAttribute('aria-label', `${a.name}: ${a.word}. ${a.line}`); return b; }));
    }, () => page.replaceChildren(el('p', { className: 'journal-quiet', textContent: lost })));
    return [nav, page, pills];
  }
  function glanceRight(day, all, open) {
    const isToday = day === today(), c = cardOf(day, all);
    const card = el('button', { type: 'button', className: 'glance-card', onclick: () => (isToday && (!c || c.waiting) ? pullCard() : open('yours')) }, faceOf(c), el('b', { textContent: c?.name || (c?.waiting ? 'Turn it over' : isToday ? 'Tap to pull' : 'No card') }));
    // Theirs, newest first. A quiet today shows the last few days instead of a blank.
    const said = (e) => e.question || e.note.split('\n')[0] || (e.cards.length === 1 ? e.cards[0].name : `${e.cards.length} cards`);
    const mine = entriesOn(all, day).reverse(), rest = isToday ? [...all].filter((e) => dayOf(e.at) < day).sort((a, b) => b.at - a.at) : [];
    const shown = [...mine, ...rest].slice(0, 2);
    const rows = shown.map((e) => { const on = dayOf(e.at); return el('button', { type: 'button', className: 'glance-entry', onclick: () => open('yours', '', on) }, el('small', { textContent: on === day ? (isToday ? 'Today' : clock(e.at)) : dateLine(e.at, Date.now() - e.at < 6 * 864e5 ? { weekday: 'short' } : { month: 'short', day: 'numeric' }) }), el('span', { textContent: said(e) })); });
    return [el('p', { className: 'glance-title', textContent: 'Card of the day' }), card, el('div', { className: `glance-list${rows.length ? '' : ' is-empty'}` }, ...(rows.length ? rows : [el('p', { textContent: isToday ? 'Write your first entry' : 'Nothing written' })]))];
  }

  /** What keeps coming up, from their own pages. */
  function lately(all) {
    const found = patterns(all).slice(0, 4), n = all.length;
    return el('section', { className: 'day-lately tile' }, el('h3', { textContent: 'Lately' }), ...(found.length ? found.map((x) => el('p', {}, el('b', { textContent: x.text }), el('small', { textContent: x.more }))) : [el('p', {}, el('small', { textContent: n ? `Patterns show up after a few readings. You’ve kept ${n}.` : 'Keep a few days here and your patterns show up: cards that repeat, suits that follow you around, when you come here.' }))]));
  }

  /** Right: theirs. Every reading and note from the day, and room for more. */
  function yourPage(day, all, { changed = () => {} } = {}) {
    const isToday = day === today(), list = entriesOn(all, day);
    const add = el('button', { type: 'button', className: 'journal-lines', onclick: () => writeSheet({ opener: add, draft: makeEntry({ entries: [], spread: null, question: '', now: isToday ? Date.now() : momentOn(day), id: newId() }) }) },
      el('span', { textContent: list.length ? 'Write something more…' : isToday ? 'What’s on your mind today?' : 'What do you remember of this day?' }));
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
    const c = cardOf(day, all), cardTile = isToday || c ? el(isToday ? 'button' : 'div', { className: 'day-card tile', ...(isToday ? { type: 'button', onclick: () => { shutBook?.(); pullCard(); } } : {}) }, faceOf(c), el('span', {}, el('small', { textContent: 'Card of the day' }), el('b', { textContent: c?.name || (c?.waiting ? 'Turn it over' : 'Tap to pull') }), c?.text ? el('p', { textContent: c.text }) : '')) : '';
    return [el('div', { className: 'journal-scroll' }, el('h2', { className: 'journal-title', tabIndex: -1, textContent: isToday ? 'Your day' : 'That day' }), cardTile, add, ...list.map(item).reverse(),
      list.length || isToday ? '' : el('p', { className: 'journal-empty', textContent: 'Nothing kept from this day.' }), isToday ? lately(all) : '', ask)];
  }
  let confirming = null;

  /** Turns a page over between two spreads. Both sides of the leaf are real pages, so nothing changes under the turn. */
  function turnLeaf(book, left, right, next, back) {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || !book.animate;
    if (calm) { left.replaceChildren(...next.left); right.replaceChildren(...next.right); return; }
    const front = (back ? left : right).cloneNode(true), under = el('section', { className: (back ? right : left).className });
    const leaf = el('div', { className: `journal-turning ${back ? 'is-back' : 'is-on'}` }, front, under);
    leaf.setAttribute('aria-hidden', 'true'); leaf.inert = true;
    if (back) { under.append(...next.right.map((n) => n.cloneNode(true))); left.replaceChildren(...next.left); } else { under.append(...next.left.map((n) => n.cloneNode(true))); right.replaceChildren(...next.right); }
    book.append(leaf);
    const settle = () => { leaf.remove(); if (back) right.replaceChildren(...next.right); else left.replaceChildren(...next.left); };
    leaf.animate([{ transform: 'rotateY(0deg)' }, { transform: `rotateY(${back ? 180 : -180}deg)` }], { duration: 620, easing: 'cubic-bezier(.45,.05,.3,1)', fill: 'forwards' }).finished.then(settle, settle);
  }

  // ---------- Lying open in the drawer ----------
  /** The journal open at a day, filling the drawer: the day on the left, theirs on the right. Swipe or use the arrows for other days, tap a page for all of it. */
  let miniGone = null;
  function mini(host) {
    miniGone?.abort(); miniGone = new AbortController(); // the drawer lays its pages out again now and then
    const { signal } = miniGone;
    let day = today(), all = [], busyTurn = 0;
    const left = el('section', { className: 'journal-leaf is-sky' }), right = el('section', { className: 'journal-leaf is-yours' });
    left.setAttribute('aria-label', 'The day'); right.setAttribute('aria-label', 'Your page');
    const book = el('div', { className: 'journal-book is-mini' }, left, right, el('span', { className: 'journal-fold' }));
    const stand = el('div', { className: 'journal-stand' }, book);
    const write = el('button', { type: 'button', className: 'journal-write', onclick: () => writeSheet({ opener: write, draft: day === today() ? null : makeEntry({ entries: [], spread: null, question: '', now: momentOn(day), id: newId() }) }) });
    write.innerHTML = PEN; write.setAttribute('aria-label', 'Write in your journal'); write.title = 'Write';
    host.replaceChildren(inkAndQuill(), stand, write);
    const nav = () => {
      const t = today(), d = momentOn(day);
      const label = el('p', { className: 'glance-title', textContent: day === t ? 'Today' : day === dayFrom(t, -1) ? 'Yesterday' : dateLine(d, { weekday: 'short', month: 'short', day: 'numeric' }) });
      const later = icon('The day after', '<svg viewBox="0 0 24 24"><path d="M9.5 5.5L16 12l-6.500 6.500"/></svg>'.replaceAll('.500', '.5'), () => go(1));
      later.disabled = day >= t;
      return el('div', { className: 'glance-nav' }, icon('The day before', '<svg viewBox="0 0 24 24"><path d="M14.5 5.500L8 12l6.500 6.500"/></svg>'.replaceAll('.500', '.5'), () => go(-1)), label, later);
    };
    const open = (side, area = '', on = day) => { if (!moved) openBook({ opener: stand, day: on, side, area }); };
    const pages = () => ({ left: glanceLeft(day, nav(), open), right: glanceRight(day, all, open) });
    async function go(n) {
      const to = dayFrom(day, n);
      if (to > today() || performance.now() < busyTurn) return;
      busyTurn = performance.now() + 700;
      await readDay(to).catch(() => {}); // the page has to be written before it turns
      if (signal.aborted) return;
      day = to;
      turnLeaf(book, left, right, pages(), n < 0);
      setTimeout(() => readDay(dayFrom(day, -1)).catch(() => {}), 900);
    }
    const paint = async (id) => {
      all = (await read()) || [];
      const e = id && all.find((x) => x.id === id);
      if (e) day = dayOf(e.at);
      const p = pages(); left.replaceChildren(...p.left); right.replaceChildren(...p.right);
      setTimeout(() => readDay(dayFrom(day, -1)).catch(() => {}), 1500);
    };
    // The vial and quill keep their size against the book
    const fit = () => { const w = stand.clientWidth; if (w) host.style.setProperty('--wide', `${Math.min(w, 560)}px`); };
    if (window.ResizeObserver) { const seen = new ResizeObserver(fit); seen.observe(host); signal.addEventListener('abort', () => seen.disconnect()); }
    addEventListener('resize', fit, { signal });
    fit();
    // A sideways swipe on the book turns its pages
    let from = null, moved = false;
    stand.addEventListener('pointerdown', (e) => { from = { x: e.clientX, y: e.clientY }; moved = false; });
    stand.addEventListener('pointermove', (e) => { if (from && Math.hypot(e.clientX - from.x, e.clientY - from.y) > 10) moved = true; });
    addEventListener('pointerup', (e) => {
      if (!from) return;
      const dx = e.clientX - from.x, dy = e.clientY - from.y;
      from = null;
      if (Math.abs(dx) > 28 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
    }, { signal });
    addEventListener('pointercancel', () => { from = null; }, { signal });
    // Anywhere on a page that isn't already a button brings that page up
    stand.addEventListener('click', (e) => { if (moved) { moved = false; e.stopPropagation(); return; } if (e.target.closest('button')) return; const r = stand.getBoundingClientRect(); open(e.clientX < r.left + r.width / 2 ? 'sky' : 'yours'); });
    refresh.mini = (id) => paint(id);
    refresh.miniDay = (d) => { if (d !== day) { day = d; paint(); } };
    paint();
    /** Each time the drawer opens it is lying open at today again. */
    return () => { day = today(); paint(); };
  }

  // ---------- Picked up ----------
  async function openBook({ opener = null, day = today(), side = 'yours', area = '' } = {}) {
    if (sheet) return;
    await keepNote?.flush();
    if (sheet) return;
    dispatchEvent(new CustomEvent('mm:did', { detail: 'journal' }));
    const wide = matchMedia('(min-width: 900px)');
    const left = el('section', { className: 'journal-leaf is-sky' }), right = el('section', { className: 'journal-leaf is-yours' });
    left.setAttribute('aria-label', 'The day'); right.setAttribute('aria-label', 'Your page');

    // The contents, over the left page
    const title = el('h2', { className: 'journal-title', id: 'journal-title', textContent: 'Your Journal', tabIndex: -1 });
    const search = el('input', { type: 'search', className: 'journal-search', placeholder: 'A card, a deck, a word', autocomplete: 'off', enterKeyHint: 'search' });
    search.setAttribute('aria-label', 'Search your journal');
    const repeat = el('p', { className: 'journal-repeat' }), found = el('p', { className: 'vh' }), months = el('div', { className: 'journal-months' });
    found.setAttribute('role', 'status');
    const download = icon('Download everything as a text file', '<svg viewBox="0 0 24 24"><path d="M12 4v11M7.5 11l4.5 4.5 4.5-4.5M5 20h14"/></svg>', async () => {
      try { saveFile(journalText(await journal.all())); found.textContent = 'Your journal was downloaded as a text file.'; } catch (err) { found.textContent = trouble(err); }
    });
    const about = el('p', { className: 'journal-about' });
    const where = () => { about.textContent = keeping().who ? 'Kept with your account, on every device you sign in on. You can download a copy any time.' : 'Kept only on this device, in this browser. Clearing your browser data removes it, so download a copy now and then.'; };
    where();
    const keepRow = el('div', { className: 'journal-copy' }, about, download);
    const contents = el('section', { className: 'journal-leaf is-contents' }, el('div', { className: 'journal-scroll' }, el('div', { className: 'journal-crest', innerHTML: moonFace(180) }), title, search, months, repeat, found, keepRow));
    contents.setAttribute('aria-label', 'Contents');

    const close = icon('Close journal', '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>', () => shut(), 'is-close');
    const list = icon('Every day you’ve kept', '<svg viewBox="0 0 24 24"><path d="M5 6.5h14M5 12h14M5 17.5h9"/></svg>', () => (book.dataset.at === 'contents' ? showDay(shown.day, shown.side) : showContents()), 'is-list');
    const back = icon('Earlier', '<svg viewBox="0 0 24 24"><path d="M14.5 5.5L8 12l6.5 6.5"/></svg>', () => step(-1)), on = icon('Later', '<svg viewBox="0 0 24 24"><path d="M9.5 5.5L16 12l-6.5 6.5"/></svg>', () => step(1));
    const which = el('span', { className: 'journal-dots' }, el('i', {}), el('i', {}));
    const book = el('div', { className: 'journal-book' }, contents, left, right, el('span', { className: 'journal-fold' }), el('span', { className: 'journal-ribbon' }), list, close, el('div', { className: 'journal-foot' }, back, which, on));
    book.setAttribute('role', 'dialog'); book.setAttribute('aria-modal', 'true'); book.setAttribute('aria-label', 'Your journal');
    sheet = el('div', { className: 'sheet-backdrop journal' }, inkAndQuill(), book);
    let all = [], shown = { day, side };

    const entered = (part, from) => { if (!from) return; part.classList.remove('is-turning', 'from-left'); void part.offsetWidth; part.classList.add('is-turning'); part.classList.toggle('from-left', from < 0); };
    /** from: which way they came, so the page arrives from that side. */
    function showDay(to, toSide = 'yours', from = 0, focusId = '') {
      const other = to !== shown.day || !left.firstChild;
      confirming = null;
      book.dataset.at = 'day'; book.dataset.side = toSide;
      list.setAttribute('aria-expanded', 'false');
      if (other || focusId) {
        const next = { left: skyPage(to), right: yourPage(to, all, { changed: async () => { await load(); showDay(shown.day, shown.side, 0, '-'); } }) };
        if (wide.matches && from && left.firstChild && !focusId) turnLeaf(book, left, right, next, from < 0);
        else { left.replaceChildren(...next.left); right.replaceChildren(...next.right); }
      }
      shown = { day: to, side: toSide };
      if (!wide.matches) entered(toSide === 'sky' ? left : right, from);
      back.setAttribute('aria-label', wide.matches ? 'The day before' : toSide === 'sky' ? 'The day before' : 'This day’s sky');
      on.setAttribute('aria-label', wide.matches || toSide === 'yours' ? 'The day after' : 'Your page');
      on.disabled = to >= today() && (wide.matches || toSide === 'yours');
      if (focusId && focusId !== '-') right.querySelector(`[data-id="${CSS.escape(focusId)}"]`)?.scrollIntoView?.({ block: 'start' });
      for (const b of months.querySelectorAll('.journal-line')) b.toggleAttribute('aria-current', b.dataset.day === to);
    }
    // On a phone the pages run on: the sky, your page, the next day's sky. With both pages in view a step is a day.
    let turned = 0;
    function step(n) {
      if (writing || performance.now() < turned) return;
      if (book.dataset.at === 'contents') { if (n > 0) showDay(shown.day, shown.side, 1); return; }
      let to = shown.day, s = shown.side;
      if (wide.matches) to = dayFrom(to, n);
      else if (n > 0) { if (s === 'sky') s = 'yours'; else { s = 'sky'; to = dayFrom(to, 1); } } else if (s === 'yours') s = 'sky'; else { s = 'yours'; to = dayFrom(to, -1); }
      if (to > today()) return;
      turned = performance.now() + (wide.matches ? 640 : 200);
      showDay(to, s, n);
      refresh.miniDay?.(to);
    }

    const row = (d) => {
      const list = entriesOn(all, d), date = new Date(momentOn(d)), b = el('button', { type: 'button', className: 'journal-line', onclick: () => showDay(d, 'yours', 1, search.value.trim() ? searchEntries(list, search.value)[0]?.id || '' : '') });
      const readings = list.filter((e) => e.cards.length).length, notes = list.length - readings;
      const what = list.length ? named(list.find((e) => e.question || e.note) || list[0]) : 'Today';
      const sub = list.length === 1 ? drawn(list[0]) : list.length ? [readings && `${readings} ${readings === 1 ? 'reading' : 'readings'}`, notes && `${notes} ${notes === 1 ? 'note' : 'notes'}`].filter(Boolean).join(', ') : 'Still being written';
      b.dataset.day = d;
      b.setAttribute('aria-label', `${longDate(date)}. ${what}. ${sub}.`);
      b.toggleAttribute('aria-current', d === shown.day);
      const glyph = el('span', { className: 'journal-moon' });
      moonOn(date).then((m) => { if (m) glyph.innerHTML = moonDraw(m.angle); });
      b.append(glyph, el('span', { className: 'journal-day' }, el('b', { textContent: date.getDate() }), date.toLocaleDateString(undefined, { weekday: 'short' })),
        el('span', { className: 'journal-what' }, el('span', { textContent: what }), el('small', { textContent: sub })), el('span', { className: 'journal-leader' }), el('span', { className: 'journal-n', textContent: dayNumber(all, d) || 1 }));
      return b;
    };
    function paint() {
      const asked = search.value.trim(), hits = searchEntries(all, search.value), days = daysIn(hits), t = today();
      if (!asked && !days.includes(t)) days.unshift(t);
      search.hidden = keepRow.hidden = !all.length;
      const said = asked ? '' : repeatLine(all);
      repeat.textContent = said ? `${said}.` : ''; repeat.hidden = !said;
      found.textContent = asked ? `${days.length} ${days.length === 1 ? 'day' : 'days'} found` : '';
      const groups = groupByMonth(days.map((d) => ({ at: momentOn(d), day: d })));
      months.replaceChildren(...groups.map((m) => el('section', {}, el('h3', { textContent: m.label }), ...m.entries.map((x) => row(x.day)))));
      if (!days.length) months.append(el('p', { className: 'journal-empty', textContent: 'Nothing in your journal matches that.' }));
    }
    function showContents() {
      confirming = null;
      book.dataset.at = 'contents';
      list.setAttribute('aria-expanded', 'true');
      on.disabled = false;
      paint();
      title.focus({ preventScroll: true });
    }
    let wait = 0;
    search.addEventListener('input', () => { clearTimeout(wait); wait = setTimeout(paint, 120); });
    async function load() {
      const got = await read();
      all = got || [];
      where();
      if (!got) about.textContent = 'This browser isn’t letting Divinary use its storage, so nothing can be kept here. Private windows often do this, and so can a full device.';
    }

    const keys = (e) => {
      if (writing) return; // the writing sheet is on top and has its own keys
      if (e.key === 'Escape') {
        e.stopPropagation(); e.preventDefault();
        if (confirming) confirming(); else if (book.dataset.at === 'contents') showDay(shown.day, shown.side); else shut();
        return;
      }
      if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && document.activeElement !== search) { e.preventDefault(); step(e.key === 'ArrowRight' ? 1 : -1); return; }
      if (e.key === 'Tab') trap(e, sheet);
    };
    function shut() {
      if (!sheet) return;
      const going = sheet;
      sheet = null; refresh.book = null; confirming = null; shutBook = null;
      document.removeEventListener('keydown', keys, true);
      going.remove();
      document.body.classList.remove('journal-open');
      opener?.focus?.({ preventScroll: true });
      if (!layer.hidden) { noteFor = '?'; sync(); } // the entry may have changed or gone, so its note is laid out again
    }
    shutBook = shut;
    // Swipe through the pages; up and down still scrolls them
    let swipe = null;
    book.addEventListener('pointerdown', (e) => { swipe = e.isPrimary === false ? null : { x: e.clientX, y: e.clientY, at: performance.now() }; });
    book.addEventListener('pointercancel', () => { swipe = null; });
    book.addEventListener('touchend', (e) => { const t = e.changedTouches[0]; if (swipe && t) { const dx = t.clientX - swipe.x, dy = t.clientY - swipe.y; swipe = null; if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(dy) * 1.4) step(dx < 0 ? 1 : -1); } }, { passive: true });
    sheet.addEventListener('keydown', (e) => e.stopPropagation()); // letters typed here aren't table shortcuts
    sheet.addEventListener('click', (e) => { if (e.target === sheet) shut(); });
    document.addEventListener('keydown', keys, true);
    document.body.append(sheet);
    document.body.classList.add('journal-open');
    refresh.book = async (id = '') => { await load(); if (!sheet) return; const e = all.find((x) => x.id === id); if (book.dataset.at === 'contents') { paint(); return; } showDay(e ? dayOf(e.at) : shown.day, e ? 'yours' : shown.side, 0, id || '-'); };
    await load();
    if (!sheet) return;
    showDay(day, side);
    if (area) setTimeout(() => { const at = left.querySelector(`[data-area="${area}"]`); at?.scrollIntoView?.({ block: 'center' }); at?.classList.add('is-asked'); }, 80); // they pressed one part of the day: go to it
    (side === 'sky' && !wide.matches ? left : right).querySelector('h2')?.focus({ preventScroll: true });
  }
  let shutBook = null;

  /** Opens the writing sheet on the cards on the table, with what was said about them if anything. */
  async function write(parts, opener = null) {
    const { entries, spread } = collect();
    await writeSheet({ opener, draft: parts ? makeEntry({ entries, spread, question: parts.question, reading: readingFrom(parts), id: newId(), imageOf }) : null });
  }

  return {
    sync: () => sync(),
    write,
    watch,
    /** The table is about to be cleared: anything still waiting lands now. */
    settle: () => { if (landing) land(); },
    /** Lays the book open in the drawer. Returns what to call each time the drawer opens. */
    mini,
    /** A new entry, about whatever is on the table. */
    note: (opener) => writeSheet({ opener }),
    open: (opener) => openBook({ opener }),
    close: () => shutBook?.(),
    /** Something arrived from the account, or they signed in or out. */
    refresh: () => { refresh.mini?.(); refresh.book?.(); if (!layer.hidden) sync(); },
    /** Remembers a finished reading and the cards it was written for. */
    readingDone(entries, parts) { reading = { key: tableKey(entries), kept: readingFrom(parts) }; land().then(() => sync()); },
  };
}
