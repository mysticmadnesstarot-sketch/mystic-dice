// A look at a deck before it goes on the table: its cards, where it comes from, and what opening it takes.
// Used for today's featured deck and for locked decks; anything else that introduces a deck can call it.
const el = (tag, className = '', text = '') => {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
};

// note: why the sheet is up. actions: [{ label, run, main }]. Close is always offered.
export function showDeckIntro({ id, name, note = '', actions = [] }) {
  if (document.querySelector('.deck-intro')) return;
  const sheet = el('dialog', 'deck-intro');
  const cards = el('div', 'deck-intro-cards');
  const byline = el('p', 'deck-intro-byline');
  const story = el('div', 'deck-intro-story');
  sheet.append(el('h2', '', name), byline, cards);
  if (note) sheet.append(el('p', 'deck-intro-note', note));
  for (const { label, run, main } of [...actions, { label: 'Close', run: () => {} }]) {
    const button = el('button', main ? 'is-main' : label === 'Close' ? 'is-close' : '', label);
    button.type = 'button';
    button.addEventListener('click', () => { sheet.close(); run(); });
    sheet.append(button);
  }
  sheet.append(story);
  sheet.addEventListener('click', (e) => { if (e.target === sheet) sheet.close(); });
  sheet.addEventListener('close', () => sheet.remove());
  // Touches here are not touches on the drawer or table underneath.
  for (const type of ['pointerdown', 'pointerup', 'keydown']) sheet.addEventListener(type, (e) => e.stopPropagation());
  document.body.appendChild(sheet);
  sheet.showModal();
  sheet.scrollTop = 0;

  const dir = `/cards/decks/${id}/`;
  fetch(dir + 'manifest.json').then((r) => (r.ok ? r.json() : null)).then((deck) => {
    if (!deck || !sheet.isConnected) return;
    const all = deck.cards || [];
    const picks = [all[0]?.image, deck.back?.image, all[Math.floor(all.length / 2)]?.image];
    for (const src of picks) {
      if (!src) continue;
      const img = el('img');
      img.src = dir + src;
      img.alt = '';
      cards.append(img);
    }
    byline.textContent = [all.length ? `${all.length} cards` : '', deck.about?.byline].filter(Boolean).join(' · ');
    for (const text of deck.about?.history || []) story.append(el('p', '', text));
  }).catch(() => {});
}
