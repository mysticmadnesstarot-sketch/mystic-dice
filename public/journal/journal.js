// The private reading journal, in two parts. Writing is quick: a small sheet over the table, like a card's meaning
// (writeSheet). The journal is the book those entries go into, for reading back through (openJournal).
// "Keep this reading" in the reading sheet puts an entry there too.
// Everything here stays in this browser. No tracking calls, no requests.
import { journal, makeEntry, readingFrom, tableKey, findKept, mergeEntry, groupByMonth, searchEntries, repeatLine, entryText, journalText, fileName, trouble, longDate, shortDate, clock, deckNames } from './store.js?v=1';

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
const PEN = '<svg viewBox="0 0 24 24"><path d="M20.5 3.5C13 4 8 8.500 6 15.500l-2.500 5M6 15.500c4.500.500 9-1.500 11-5.500l-3 .200 4.500-2.200c1-1.500 1.700-3 2-4.500M8.500 12.500L14 8"/></svg>';
const BOOK = '<svg viewBox="0 0 24 24"><path d="M12 6.500C10 5 7 4.500 3.500 4.800v13.400c3.500-.3 6.500.2 8.500 1.700 2-1.500 5-2 8.500-1.700V4.800C17 4.500 14 5 12 6.500zM12 6.500v13.400"/></svg>';
const CREST = '<svg viewBox="0 0 160 44" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.100" stroke-linecap="round"><path d="M4 22h46M110 22h46"/><path d="M12 18.500h30M118 18.500h30" stroke-width=".600"/><circle cx="80" cy="22" r="10"/><circle cx="80" cy="22" r="7.600" stroke-width=".600"/></g><g fill="currentColor"><path d="M80 1l1.900 8.300h-3.800zM80 43l1.900-8.300h-3.800zM101 22l-8.300 1.900v-3.800zM59 22l8.300 1.900v-3.800zM94.800 7.200l-4.500 7.200-2.700-2.700zM94.800 36.800l-4.500-7.200-2.700 2.700zM65.200 7.200l4.500 7.200 2.700-2.700zM65.200 36.800l4.500-7.200 2.700 2.700z"/><path d="M82.800 16.200a6 6 0 1 0 0 11.600 4.700 4.700 0 1 1 0-11.600z"/><path d="M52 22l3-1.400 3 1.400-3 1.400zM102 22l3-1.400 3 1.400-3 1.400z"/><circle cx="4" cy="22" r="1.800"/><circle cx="156" cy="22" r="1.800"/></g></svg>';
const RULE = '<svg viewBox="0 0 220 16" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width=".900"><path d="M6 8h84M130 8h84"/></g><g fill="currentColor"><path d="M110 1l1.700 5.300L117 8l-5.300 1.700L110 15l-1.700-5.300L103 8l5.300-1.700z"/><path d="M96.500 4.500a4 4 0 1 0 0 7 3.200 3.200 0 1 1 0-7zM123.500 4.500a4 4 0 1 1 0 7 3.200 3.200 0 1 0 0-7z"/><circle cx="6" cy="8" r="1.500"/><circle cx="214" cy="8" r="1.500"/></g></svg>';
/** The Moon as it stood: 0 new, 180 full. Lit from the right as it grows. */
const moonDraw = (angle) => {
  const k = Math.cos(angle * Math.PI / 180), rx = (Math.abs(k) * 10).toFixed(2);
  return `<svg viewBox="-12 -12 24 24" aria-hidden="true"><circle r="10" fill="#3b3047"/><path transform="scale(${angle < 180 ? 1 : -1} 1)" d="M0 -10A10 10 0 0 1 0 10A${rx} 10 0 0 ${k > 0 ? 0 : 1} 0 -10Z" fill="#fbf3dd"/><circle r="10" fill="none" stroke="#6b4423" stroke-width="1"/></svg>`;
};
let sky = null;
/** Where the Moon was at a moment, or null if the planet tables can't be reached. Worked out here; nothing is sent. */
async function moonOn(at) {
  try {
    sky ||= import('../sky/ephemeris.js?v=2').then(async (m) => ({ m, A: await m.loadAstronomy() }));
    const { m, A } = await sky, t = new Date(at), angle = A.MoonPhase(t);
    return { angle, name: m.phaseNameFromAngle(angle), sign: m.SIGNS[m.signIndex(m.bodyLongitude(A, 'Moon', t))].name };
  } catch { sky = null; return null; }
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
 */
export function initJournal({ after, layer, question, collect, hasDeck, findImage, openers = [], notify = () => {} }) {
  let reading = null; // the last finished reading, with the table it was written for
  let turn = 0, keepNote = null, noteFor = '', busy = false;

  // ---------- In the reading sheet ----------
  const keepBtn = button('Keep this reading', keep), openBtn = button('Journal', () => openJournal(openBtn));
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
    status.textContent = said || (kept ? '' : d.cards.length ? 'Kept in a private journal, only on this device.' : '');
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
      await sync('Kept in your journal, only on this device.');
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
  for (const o of openers) o?.addEventListener('click', () => openJournal(o));

  // ---------- Writing: a small sheet over the table ----------
  let writing = null, unsent = ''; // words left in a sheet that was closed without saving
  const refresh = { book: null };

  /** entry: change what was written before. draft: something new, with its cards and reading ready. With neither, whatever is on the table. */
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
    const book = entry ? '' : el('button', { type: 'button', className: 'jq-book', onclick: async () => { shut(); await openJournal(opener); } });
    if (book) { book.innerHTML = BOOK; book.setAttribute('aria-label', 'Open your journal'); book.title = 'Open your journal'; }
    const strip = cards.length ? el('div', { className: 'jq-cards' }, ...cards.slice(0, 12).map((c) => picture(c))) : '';
    const sheet = el('section', { className: 'meaning-card jq' }, el('div', { className: 'meaning-card-top' }, el('div', { className: 'sheet-handle' }), el('div', { className: 'meaning-card-head' }, title, close), when), el('div', { className: 'meaning-card-body' }, strip, area, said, el('div', { className: 'jq-foot' }, book, save)));
    sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-modal', 'true'); sheet.setAttribute('aria-labelledby', 'jq-title');
    const back = writing = el('div', { className: 'sheet-backdrop jq-back' }, sheet);
    moonOn(of.at).then((m) => { if (m) when.textContent = `${shortDate(of.at)} · ${m.name} · Moon in ${m.sign}`; });
    const ready = () => { save.disabled = !area.value.trim() && !cards.length; };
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
        if (refresh.book) await refresh.book(kept?.id || ''); else notify('Saved to your journal.');
        if (!layer.hidden) { noteFor = '?'; sync(); }
      } catch (err) { said.textContent = trouble(err); save.disabled = false; }
    }
    // The phone's keyboard comes up over the page, so the sheet rides on top of it
    const vv = window.visualViewport;
    const lift = () => { sheet.style.bottom = `${vv ? Math.max(0, Math.round(innerHeight - vv.height - vv.offsetTop)) : 0}px`; };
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
      setTimeout(() => back.remove(), 340);
      back.classList.add('is-leaving');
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
    area.focus({ preventScroll: true });
    area.setSelectionRange(area.value.length, area.value.length);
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

  async function openJournal(opener, entryId = '') {
    if (sheet) return;
    await keepNote?.flush();
    if (sheet) return;
    dispatchEvent(new CustomEvent('mm:did', { detail: 'journal' }));
    const icon = (label, svg, onclick, className = '') => { const b = el('button', { type: 'button', className: `journal-icon ${className}`, onclick, title: label }); b.innerHTML = svg; b.setAttribute('aria-label', label); return b; };

    // Left page: what is in the book
    const title = el('h2', { className: 'journal-title', id: 'journal-title', textContent: 'Your Journal', tabIndex: -1 });
    const crest = el('div', { className: 'journal-crest', innerHTML: CREST });
    const search = el('input', { type: 'search', className: 'journal-search', placeholder: 'A card, a deck, a word', autocomplete: 'off', enterKeyHint: 'search', hidden: true });
    search.setAttribute('aria-label', 'Search your journal');
    const find = icon('Search your journal', '<svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/></svg>', () => { search.hidden = !search.hidden; find.setAttribute('aria-expanded', String(!search.hidden)); if (search.hidden) { search.value = ''; paint(); } else search.focus(); });
    find.setAttribute('aria-expanded', 'false');
    const pen = icon('Write a new entry', PEN, () => writeSheet({ opener: pen }), 'is-pen');
    const repeat = el('p', { className: 'journal-repeat' }), found = el('p', { className: 'vh' }), months = el('div', { className: 'journal-months' });
    found.setAttribute('role', 'status');
    const download = icon('Download everything as a text file', '<svg viewBox="0 0 24 24"><path d="M12 4v11M7.5 11l4.5 4.5 4.5-4.5M5 20h14"/></svg>', async () => {
      try { saveFile(journalText(await journal.all())); found.textContent = 'Your journal was downloaded as a text file.'; } catch (err) { found.textContent = trouble(err); }
    });
    const about = el('p', { className: 'journal-about', textContent: 'Kept only on this device, in this browser. Clearing your browser data removes it, so download a copy now and then.' });
    const keepRow = el('div', { className: 'journal-copy' }, about, download);
    const list = el('div', { className: 'journal-scroll' }, crest, title, search, months, repeat, found, keepRow);
    const contents = el('section', { className: 'journal-leaf is-contents' }, el('div', { className: 'journal-tools' }, pen, find), list);
    contents.setAttribute('aria-label', 'Contents');

    // Right page: one entry
    const page = el('section', { className: 'journal-leaf is-entry' });
    page.setAttribute('aria-label', 'Entry');
    const close = icon('Close journal', '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>', () => shut(), 'is-close');
    const book = el('div', { className: 'journal-book' }, contents, page, el('span', { className: 'journal-fold' }), el('span', { className: 'journal-ribbon' }), close);
    book.dataset.at = 'contents';
    book.setAttribute('role', 'dialog'); book.setAttribute('aria-modal', 'true'); book.setAttribute('aria-labelledby', 'journal-title');
    sheet = el('div', { className: 'sheet-backdrop journal' }, book);
    months.append(el('p', { className: 'journal-empty', textContent: 'Opening your journal…' }));
    keepRow.hidden = repeat.hidden = find.hidden = true;

    const wide = matchMedia('(min-width: 900px)');
    let all = [], confirming = null, shown = '', scroll = 0;
    const inOrder = () => [...all].sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1));
    const pageOf = (e) => inOrder().findIndex((x) => x.id === e.id) + 1;
    const named = (e) => e.question || e.note.split('\n')[0] || e.cards.map((c) => c.name).join(', ') || 'An entry';
    const drawn = (e) => (e.cards.length ? `${e.cards.length} ${e.cards.length === 1 ? 'card' : 'cards'} · ${deckNames(e)}` : 'A thought');

    const row = (e) => {
      const n = pageOf(e), day = new Date(e.at), b = el('button', { type: 'button', className: 'journal-line', onclick: () => showEntry(e, true) });
      b.dataset.id = e.id;
      b.setAttribute('aria-label', `${longDate(e.at)}. ${named(e)}. ${drawn(e)}. Page ${n}.`);
      if (e.id === shown) b.setAttribute('aria-current', 'true');
      const glyph = el('span', { className: 'journal-moon' });
      moonOn(e.at).then((m) => { if (m) glyph.innerHTML = moonDraw(m.angle); });
      b.append(glyph, el('span', { className: 'journal-day' }, el('b', { textContent: day.getDate() }), day.toLocaleDateString(undefined, { weekday: 'short' })),
        el('span', { className: 'journal-what' }, el('span', { textContent: named(e) }), el('small', { textContent: drawn(e) })), el('span', { className: 'journal-leader' }), el('span', { className: 'journal-n', textContent: n }));
      return b;
    };
    function paint() {
      const hits = searchEntries(all, search.value), asked = search.value.trim();
      find.hidden = keepRow.hidden = !all.length;
      const said = asked ? '' : repeatLine(all);
      repeat.textContent = said ? `${said}.` : ''; repeat.hidden = !said;
      found.textContent = asked ? `${hits.length} ${hits.length === 1 ? 'entry' : 'entries'} found` : '';
      months.replaceChildren(...groupByMonth(hits).map((m) => el('section', {}, el('h3', { textContent: m.label }), ...m.entries.map(row))));
      if (!hits.length) months.append(el('p', { className: 'journal-empty', textContent: all.length ? 'Nothing in your journal matches that.' : 'Nothing written yet. Tap the pen whenever something comes up, with cards on the table or without.' }));
    }
    let wait = 0;
    search.addEventListener('input', () => { clearTimeout(wait); wait = setTimeout(paint, 120); });

    async function load() {
      try { all = await journal.all(); paint(); return true; } catch {
        find.hidden = pen.hidden = keepRow.hidden = repeat.hidden = true;
        months.replaceChildren(el('p', { className: 'journal-empty', textContent: 'Your journal can’t be opened here. This browser isn’t letting Divinary use its storage. Private windows often do this, and so can a full device.' }));
        return false;
      }
    }
    function showList(focusRow) {
      confirming = null;
      book.dataset.at = 'contents';
      list.scrollTop = scroll;
      if (focusRow) (months.querySelector(`[data-id="${CSS.escape(shown)}"]`) || title).focus({ preventScroll: true });
    }
    // Nothing chosen yet: the facing page waits
    function blank() {
      shown = '';
      page.replaceChildren(el('div', { className: 'journal-blank' }, el('div', { className: 'journal-crest', innerHTML: CREST }), el('p', { textContent: 'Your first entry goes here.' })));
    }

    function showEntry(e, turn = false) {
      scroll = list.scrollTop;
      shown = e.id; confirming = null;
      const r = e.reading, gone = e.decks.filter((d) => !hasDeck(d.id)), order = inOrder(), at = order.findIndex((x) => x.id === e.id);
      const sky = el('p', { className: 'journal-sky' }), moon = el('span', { className: 'journal-moon is-big' });
      const when = [e.spread.id === 'free' ? '' : e.spread.name, deckNames(e), clock(e.at)].filter(Boolean).join(' · ');
      moonOn(e.at).then((m) => { if (m) { moon.innerHTML = moonDraw(m.angle); sky.textContent = `${m.name}, in ${m.sign}`; } });
      const cards = e.cards.length ? el('ul', { className: `journal-cards${e.cards.length > 3 ? ' is-many' : ''}` }, ...e.cards.map((c) => el('li', {}, picture(c),
        el('span', { className: 'journal-card-label' }, c.position ? el('small', { textContent: c.position }) : '', el('span', { textContent: c.name }), c.reversed ? el('small', { textContent: 'reversed' }) : '',
          e.decks.length > 1 ? el('small', { textContent: e.decks.find((d) => d.id === c.deck)?.name || '' }) : '')))) : '';
      const edit = icon(e.note ? 'Change what you wrote' : 'Write about this', PEN, () => writeSheet({ entry: e, opener: edit }), 'is-pen');
      const bin = icon('Delete this entry', '<svg viewBox="0 0 24 24"><path d="M5 7h14M10 7V4.8h4V7M7 7l.8 12.2h8.4L17 7M10.4 10.5v5.6M13.6 10.5v5.6"/></svg>', () => { foot.hidden = true; sure.hidden = false; confirming = no; cancel.focus(); }, 'is-bin');
      const no = () => { sure.hidden = true; foot.hidden = false; confirming = null; bin.focus(); };
      const cancel = button('Keep it', no), failed = el('p', { className: 'journal-status' });
      failed.setAttribute('role', 'status');
      const yes = button('Delete for good', async () => {
        try { await journal.remove(e.id); await load(); found.textContent = 'Entry deleted.'; const next = order[at + 1] || order[at - 1]; if (wide.matches && next) showEntry(next); else { blank(); showList(true); } paint(); } catch { failed.textContent = 'That didn’t work, and the entry is still here. Try again in a moment.'; }
      });
      const sure = el('div', { className: 'journal-sure', hidden: true }, el('p', { textContent: 'Delete this entry? It can’t be brought back.' }), el('div', { className: 'journal-row' }, cancel, yes), failed);
      sure.setAttribute('role', 'group'); sure.setAttribute('aria-label', 'Confirm deleting this entry');
      const step = (n, label, d) => { const to = order[at + n], b = icon(label, `<svg viewBox="0 0 24 24"><path d="${d}"/></svg>`, () => showEntry(to, true)); b.disabled = !to; return b; };
      const foot = el('div', { className: 'journal-foot' }, bin, el('span', { className: 'journal-turn' }, step(-1, 'Earlier entry', 'M14.5 5.5L8 12l6.5 6.5'), el('span', { textContent: at + 1 }), step(1, 'Later entry', 'M9.5 5.5L16 12l-6.5 6.5')), edit);
      const back = icon('Back to contents', '<svg viewBox="0 0 24 24"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>', () => showList(true), 'is-back');
      const h = el('h2', { className: 'journal-date', tabIndex: -1, textContent: longDate(e.at) });
      page.replaceChildren(back, moon, el('div', { className: 'journal-scroll' }, h, sky, el('p', { className: 'journal-meta', textContent: when }),
        ...(e.question ? [el('p', { className: 'journal-question', textContent: e.question })] : []), cards,
        ...(e.note ? [el('div', { className: 'journal-rule', innerHTML: RULE }), el('p', { className: 'journal-note-text', textContent: e.note })] : e.cards.length ? [el('button', { type: 'button', className: 'journal-invite', textContent: 'What did you see in them?', onclick: () => writeSheet({ entry: e, opener: edit }) })] : []),
        ...(r ? [el('div', { className: 'journal-rule', innerHTML: RULE }), el('div', { className: 'journal-reading' }, el('h3', { textContent: r.title && r.title !== e.spread.name ? r.title : 'The reading' }), r.summary ? el('p', { textContent: r.summary }) : '',
          ...r.sections.flatMap((x) => [el('h4', { textContent: x.title }), x.cards && x.cards !== x.title ? el('p', { className: 'journal-about', textContent: x.cards }) : '', el('p', { textContent: x.text })]),
          r.chart ? el('p', { className: 'journal-about', textContent: 'This reading drew on your birth chart. Your birth details aren’t kept in this entry, though the reading’s own words may mention your signs.' }) : '')] : []),
        ...(gone.length ? [el('p', { className: 'journal-about', textContent: `${gone.map((d) => d.name).join(' and ')} ${gone.length === 1 ? 'is' : 'are'} no longer in Divinary. Your entry stays as you kept it.` })] : [])),
        foot, sure);
      for (const b of months.querySelectorAll('.journal-line')) b.toggleAttribute('aria-current', b.dataset.id === e.id);
      if (turn) { book.dataset.at = 'entry'; page.classList.remove('is-turning'); void page.offsetWidth; page.classList.add('is-turning'); h.focus({ preventScroll: true }); }
    }

    const keys = (e) => {
      if (writing) return; // the writing sheet is on top and has its own keys
      if (e.key === 'Escape') {
        e.stopPropagation(); e.preventDefault();
        if (confirming) confirming(); else if (book.dataset.at === 'entry' && !wide.matches) showList(true); else shut();
        return;
      }
      if (e.key === 'Tab') trap(e, sheet);
    };
    function shut() {
      if (!sheet) return;
      const going = sheet;
      sheet = null; refresh.book = null;
      document.removeEventListener('keydown', keys, true);
      going.remove();
      document.body.classList.remove('journal-open');
      opener?.focus?.({ preventScroll: true });
      if (!layer.hidden) { noteFor = '?'; sync(); } // the entry may have changed or gone, so its note is laid out again
    }
    sheet.addEventListener('keydown', (e) => e.stopPropagation()); // letters typed here aren't table shortcuts
    sheet.addEventListener('click', (e) => { if (e.target === sheet) shut(); });
    document.addEventListener('keydown', keys, true);
    document.body.append(sheet);
    document.body.classList.add('journal-open');
    blank();
    title.focus({ preventScroll: true });
    refresh.book = async (id) => { await load(); const e = all.find((x) => x.id === id); if (e) showEntry(e, true); paint(); };
    if (!(await load()) || !sheet) return;
    const e = all.find((x) => x.id === entryId) || inOrder().at(-1);
    if (e) { showEntry(e, Boolean(entryId)); paint(); }
  }

  /** Opens the writing sheet on the cards on the table, with what was said about them if anything. */
  async function write(parts, opener = null) {
    const { entries, spread } = collect();
    await writeSheet({ opener, draft: parts ? makeEntry({ entries, spread, question: parts.question, reading: readingFrom(parts), id: newId(), imageOf }) : null });
  }

  return {
    sync: () => sync(),
    write,
    /** A new entry, about whatever is on the table. */
    note: (opener) => writeSheet({ opener }),
    open: (opener) => openJournal(opener),
    /** Remembers a finished reading and the cards it was written for. */
    readingDone(entries, parts) { reading = { key: tableKey(entries), kept: readingFrom(parts) }; sync(); },
  };
}
