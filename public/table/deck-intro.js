// A look at a deck before it goes on the table: its cards, where it comes from, and what opening it takes.
// Used for today's featured deck and for locked decks; anything else that introduces a deck can call it.
import { isFavorite, toggleFavorite } from './favorites.js?v=2';

const el = (tag, className = '', text = '') => {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
};

// note: why the sheet is up. actions: [{ label, run, main }]. Close is always offered.
export function showDeckIntro({ id, name, note = '', why = null, actions = [] }) {
  if (document.querySelector('.deck-intro')) return;
  // Shaped like the meaning sheet, with sample cards fanned out from behind its top edge.
  const sheet = el('dialog', 'deck-intro');
  const fan = el('div', 'deck-intro-fan');
  const panel = el('div', 'deck-intro-panel');
  const head = el('div', 'deck-intro-head');
  const byline = el('p', 'deck-intro-byline');
  const story = el('div', 'deck-intro-story');
  const foot = el('div', 'deck-intro-foot');
  const close = el('button', 'is-close', '✕');
  close.type = 'button';
  close.setAttribute('aria-label', 'Close');
  close.addEventListener('click', () => dismiss());
  // Leaving is arriving played backwards: the cards tuck in, then the sheet slides down.
  const dismiss = (then) => {
    if (sheet.classList.contains('is-closing')) return;
    const done = () => { if (sheet.open) sheet.close(); sheet.remove(); then?.(); };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { done(); return; }
    sheet.style.setProperty('--sink', `${panel.offsetHeight}px`);
    sheet.classList.add('is-closing');
    fan.classList.remove('is-out');
    setTimeout(done, 450);
  };
  // Anyone can keep a deck for later, whether or not they can open it today
  const fav = el('button', 'deck-intro-fav');
  fav.type = 'button';
  const paintFav = () => {
    const on = isFavorite(id);
    fav.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1.1 5.8L12 16.8l-5.3 2.8 1.1-5.8-4.3-4.1 5.9-.8z"/></svg>';
    fav.setAttribute('aria-pressed', String(on));
    fav.setAttribute('aria-label', on ? `Take ${name} out of your favorites` : `Add ${name} to your favorites`);
  };
  fav.addEventListener('click', () => { toggleFavorite(id); paintFav(); });
  paintFav();
  head.append(el('div', 'sheet-handle'), el('h2', '', name), close, byline, fav);
  if (note) foot.append(el('p', '', note));
  for (const { label, run, main } of actions) {
    const button = el('button', main ? 'is-main' : '', label);
    button.type = 'button';
    button.addEventListener('click', () => dismiss(run));
    foot.append(button);
  }
  panel.append(head, ...(why ? [why] : []), story, foot);
  sheet.append(fan, panel);
  // Pull the top up for more of the story; pull it down to shrink, then to close.
  let from = null;
  head.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    from = e.clientY;
    head.setPointerCapture(e.pointerId);
  });
  head.addEventListener('pointerup', (e) => {
    if (from === null) return;
    const dy = e.clientY - from;
    from = null;
    if (dy < -30) sheet.classList.add('is-tall');
    else if (dy > 40 && !sheet.classList.contains('is-tall')) dismiss();
    else if (dy > 40) sheet.classList.remove('is-tall');
    else if (Math.abs(dy) < 8) sheet.classList.toggle('is-tall');
  });
  sheet.addEventListener('click', (e) => { if (e.target === sheet || e.target === fan) dismiss(); });
  sheet.addEventListener('cancel', (e) => { e.preventDefault(); dismiss(); }); // Escape
  sheet.addEventListener('close', () => sheet.remove());
  // Touches here are not touches on the drawer or table underneath. A press that began under this sheet
  // (holding a deck is what opens it) must still end down there, or the list keeps following the pointer.
  const mine = new Set();
  sheet.addEventListener('pointerdown', (e) => { mine.add(e.pointerId); e.stopPropagation(); });
  sheet.addEventListener('pointerup', (e) => { if (mine.delete(e.pointerId)) e.stopPropagation(); });
  sheet.addEventListener('pointercancel', (e) => mine.delete(e.pointerId));
  sheet.addEventListener('keydown', (e) => e.stopPropagation());
  document.body.appendChild(sheet);
  sheet.showModal();
  close.blur();

  const dir = `/cards/decks/${id}/`;
  fetch(dir + 'manifest.json').then((r) => (r.ok ? r.json() : null)).then((deck) => {
    if (!deck || !sheet.isConnected || sheet.classList.contains('is-closing')) return;
    const all = deck.cards || [];
    const picks = [0.2, 0, 0.55].map((part) => all[Math.floor(all.length * part)]?.image);
    for (const src of picks) {
      if (!src) continue;
      const img = el('img');
      img.src = dir + src;
      img.alt = '';
      fan.append(img);
    }
    // Fan them out once they can be drawn, so none pops in halfway.
    Promise.all([...fan.children].map((img) => img.decode().catch(() => {}))).then(() => {
      requestAnimationFrame(() => requestAnimationFrame(() => { if (!sheet.classList.contains('is-closing')) fan.classList.add('is-out'); }));
    });
    byline.textContent = [all.length ? `${all.length} cards` : '', deck.about?.byline].filter(Boolean).join(' · ');
    for (const text of deck.about?.history || []) story.append(el('p', '', text));
  }).catch(() => {});
}
