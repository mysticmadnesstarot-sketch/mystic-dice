// The private reading journal: "Keep this reading" in the reading sheet, and the journal itself.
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

/**
 * after: the "Keep" row goes right below this element (the reading sheet's lens). layer: the reading sheet's
 * backdrop. collect() → { entries, spread }. hasDeck(id) and findImage(deckId, cardId) look up today's library.
 */
export function initJournal({ after, layer, question, collect, hasDeck, findImage, openers = [] }) {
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

  // ---------- The journal ----------
  let sheet = null;

  function picture(card, entry) {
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
    const title = el('h2', { className: 'sheet-title', id: 'journal-title', textContent: 'Your journal', tabIndex: -1 });
    const back = el('button', { type: 'button', className: 'meaning-back', hidden: true, onclick: () => showList(true) });
    back.setAttribute('aria-label', 'Back to your journal');
    back.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    const close = el('button', { type: 'button', className: 'help-close', textContent: '×', onclick: shut });
    close.setAttribute('aria-label', 'Close journal');
    const list = el('div', { className: 'sheet-body journal-list' }), page = el('div', { className: 'sheet-body journal-page', hidden: true });
    const panel = el('section', { className: 'glass-sheet dice-reading-sheet' }, el('span', { className: 'journal-ribbon' }), el('div', { className: 'sheet-header' }, back, el('div', { className: 'sheet-title-group' }, title), close), list, page);
    panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true'); panel.setAttribute('aria-labelledby', 'journal-title');
    sheet = el('div', { className: 'sheet-backdrop journal' }, panel);

    // The list
    const search = el('input', { type: 'search', className: 'journal-search', placeholder: 'Search a card, deck or word', autocomplete: 'off', enterKeyHint: 'search' });
    search.setAttribute('aria-label', 'Search your journal');
    const repeat = el('p', { className: 'journal-repeat' }), found = el('p', { className: 'vh' }), months = el('div', { className: 'journal-months' });
    found.setAttribute('role', 'status');
    const download = button('Download everything', async () => {
      try { saveFile(journalText(await journal.all())); found.textContent = 'Your journal was downloaded as a text file.'; } catch (err) { found.textContent = trouble(err); }
    });
    const about = el('p', { className: 'journal-about', textContent: 'This journal lives only on this device, in this browser. Clearing your browser data removes it.' });
    const copy = el('p', { className: 'journal-about', textContent: 'Some browsers also clear sites you haven’t opened in a while, so keep a copy now and then. It downloads as one plain text file.' });
    list.append(about, search, repeat, found, months, download, copy);
    months.append(el('p', { className: 'journal-empty', textContent: 'Opening your journal…' }));
    search.hidden = download.hidden = copy.hidden = repeat.hidden = true;
    let all = [], confirming = null, pageNote = null, openedFrom = '', scroll = 0;

    const row = (e) => {
      const b = el('button', { type: 'button', className: 'journal-entry', onclick: () => showEntry(e) });
      b.dataset.id = e.id;
      const names = e.cards.map((c) => `${c.name}${c.reversed ? ', reversed' : ''}`);
      b.setAttribute('aria-label', `${longDate(e.at)}. ${e.spread.name}. ${names.slice(0, 10).join('; ')}${names.length > 10 ? `; and ${names.length - 10} more` : ''}.${e.question ? ` ${e.question}` : ''}`);
      const strip = el('span', { className: 'journal-strip' }, ...e.cards.slice(0, 6).map((c) => picture(c, e)), e.cards.length > 6 ? el('span', { className: 'journal-more', textContent: `+${e.cards.length - 6}` }) : null);
      const line = e.question || e.note || e.reading?.summary || '';
      b.append(el('span', { className: 'journal-when' }, el('b', { textContent: shortDate(e.at) }), el('span', { textContent: `${e.spread.name} · ${deckNames(e)}` })), strip, line ? el('span', { className: 'journal-line', textContent: line }) : '');
      return b;
    };
    const paint = () => {
      const hits = searchEntries(all, search.value), asked = search.value.trim();
      search.hidden = download.hidden = copy.hidden = !all.length;
      const said = asked ? '' : repeatLine(all);
      repeat.textContent = said ? `${said}.` : ''; repeat.hidden = !said;
      found.textContent = asked ? `${hits.length} ${hits.length === 1 ? 'entry' : 'entries'} found` : '';
      months.replaceChildren(...groupByMonth(hits).map((m) => {
        const h = el('h3', { textContent: m.label });
        return el('section', {}, h, ...m.entries.map(row));
      }));
      if (!hits.length) months.append(el('p', { className: 'journal-empty', textContent: all.length ? 'Nothing in your journal matches that.' : 'Nothing here yet. Lay some cards, open Read, and choose “Keep this reading.” You don’t need an AI reading; your own words are enough.' }));
    };
    let wait = 0;
    search.addEventListener('input', () => { clearTimeout(wait); wait = setTimeout(paint, 120); });

    async function load() {
      try { all = await journal.all(); paint(); } catch {
        search.hidden = download.hidden = copy.hidden = repeat.hidden = about.hidden = true;
        months.replaceChildren(el('p', { className: 'journal-empty', textContent: `Your journal can’t be opened here. This browser isn’t letting Divinary use its storage. Private windows often do this, and so can a full device.` }));
      }
    }
    async function showList(focusRow) {
      await dropNote(pageNote); pageNote = null; confirming = null;
      await load();
      if (!sheet) return;
      page.hidden = back.hidden = true; list.hidden = false; title.textContent = 'Your journal';
      page.replaceChildren();
      list.scrollTop = scroll;
      if (focusRow) (months.querySelector(`[data-id="${CSS.escape(openedFrom)}"]`) || title).focus({ preventScroll: true });
    }

    function showEntry(e) {
      openedFrom = e.id; scroll = list.scrollTop;
      const r = e.reading, gone = e.decks.filter((d) => !hasDeck(d.id));
      const cards = el('ul', { className: 'journal-cards' }, ...e.cards.map((c) => el('li', {}, picture(c, e),
        el('span', { className: 'journal-card-label' }, c.position ? el('small', { textContent: c.position }) : '', el('span', { textContent: c.name }), c.reversed ? el('small', { textContent: 'Reversed' }) : '',
          e.decks.length > 1 ? el('small', { textContent: e.decks.find((d) => d.id === c.deck)?.name || '' }) : ''))));
      pageNote = noteField(e);
      const ask = button('', () => { foot.hidden = true; sure.hidden = false; confirming = no; cancel.focus(); }, 'journal-bin');
      ask.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M10 7V4.8h4V7M7 7l.8 12.2h8.4L17 7M10.4 10.5v5.6M13.6 10.5v5.6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      ask.setAttribute('aria-label', 'Delete this entry');
      const done = button('Done', () => (entryId ? shut() : showList(true)), 'journal-done');
      const foot = el('div', { className: 'journal-foot' }, ask, done);
      const no = () => { sure.hidden = true; foot.hidden = false; confirming = null; ask.focus(); };
      const cancel = button('Keep it', no), failed = el('p', { className: 'journal-status' });
      failed.setAttribute('role', 'status');
      const yes = button('Delete for good', async () => {
        try { openNotes.delete(pageNote); await journal.remove(e.id); pageNote = null; await showList(true); found.textContent = 'Entry deleted.'; } catch (err) { openNotes.add(pageNote); failed.textContent = 'That didn’t work, and the entry is still here. Try again in a moment.'; }
      });
      const sure = el('div', { className: 'journal-sure', hidden: true }, el('p', { textContent: 'Delete this entry and its note? It can’t be brought back.' }), el('div', { className: 'journal-row' }, cancel, yes), failed);
      sure.setAttribute('role', 'group'); sure.setAttribute('aria-label', 'Confirm deleting this entry');
      page.replaceChildren(
        el('p', { className: 'journal-meta', textContent: `${e.spread.name} · ${deckNames(e)} · ${clock(e.at)}` }),
        ...(gone.length ? [el('p', { className: 'journal-about', textContent: `${gone.map((d) => d.name).join(' and ')} ${gone.length === 1 ? 'is' : 'are'} no longer in Divinary. Your entry stays as you kept it.` })] : []),
        ...(e.question ? [el('p', { className: 'journal-question', textContent: e.question })] : []), cards, pageNote,
        ...(r ? [el('div', { className: 'journal-reading' }, el('h3', { textContent: 'The reading' }), r.summary ? el('p', { textContent: r.summary }) : '',
          ...r.sections.flatMap((s) => [el('h4', { textContent: s.title }), s.cards && s.cards !== s.title ? el('p', { className: 'journal-about', textContent: s.cards }) : '', el('p', { textContent: s.text })]),
          r.chart ? el('p', { className: 'journal-about', textContent: 'This reading drew on your birth chart. Your birth details aren’t kept in this entry, though the reading’s own words may mention your signs.' }) : '')] : []),
        foot, sure,
      );
      title.textContent = shortDate(e.at) + (new Date(e.at).getFullYear() === new Date().getFullYear() ? '' : `, ${new Date(e.at).getFullYear()}`);
      list.hidden = true; page.hidden = back.hidden = false; page.scrollTop = 0;
      title.focus({ preventScroll: true });
    }

    const keys = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation(); e.preventDefault();
        if (confirming) confirming(); else if (!page.hidden) showList(true); else shut();
        return;
      }
      if (e.key !== 'Tab') return;
      const stops = [...sheet.querySelectorAll('button, input, textarea')].filter((b) => !b.disabled && b.getClientRects().length);
      const first = stops[0], last = stops.at(-1), at = document.activeElement;
      if (!sheet.contains(at) || at === (e.shiftKey ? first : last) || (e.shiftKey && at === title)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
    };
    async function shut() {
      if (!sheet) return;
      const going = sheet;
      sheet = null;
      document.removeEventListener('keydown', keys, true);
      going.remove();
      document.body.classList.remove('journal-open');
      await dropNote(pageNote);
      opener?.focus?.({ preventScroll: true });
      if (!layer.hidden) { noteFor = '?'; sync(); } // the entry may have changed or gone, so its note is laid out again
    }
    sheet.addEventListener('keydown', (e) => e.stopPropagation()); // letters typed here aren't table shortcuts
    sheet.addEventListener('click', (e) => { if (e.target === sheet) shut(); });
    document.addEventListener('keydown', keys, true);
    layer.after(sheet);
    document.body.classList.add('journal-open');
    title.focus({ preventScroll: true });
    await load();
    const e = entryId && all.find((x) => x.id === entryId);
    if (e && sheet) { showEntry(e); page.querySelector('textarea')?.focus({ preventScroll: true }); }
  }

  /** Keeps the cards on the table, with what was said about them if anything, and opens their page for the reader's own words. */
  async function write(parts) {
    const { entries, spread } = collect();
    const d = parts ? makeEntry({ entries, spread, question: parts.question, reading: readingFrom(parts), id: newId(), imageOf }) : draft();
    if (!d.cards.length) return;
    let id = d.id;
    try {
      const kept = findKept(await journal.all(), d);
      if (kept) id = kept.entry.id; else await journal.add(d);
    } catch { id = ''; /* the journal page says why it can't be opened */ }
    await openJournal(null, id);
  }

  return {
    sync: () => sync(),
    write,
    open: (opener) => openJournal(opener),
    /** Remembers a finished reading and the cards it was written for. */
    readingDone(entries, parts) { reading = { key: tableKey(entries), kept: readingFrom(parts) }; sync(); },
  };
}
