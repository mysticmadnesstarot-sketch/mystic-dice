// Weekly free draws. Runs only on dev and local copies, and only where payments are set up; live has neither.
// ?locks=empty shows every limited deck used up, ?locks=0 turns limits off.
import { accessFor, weekOf, spendDraw, WEEKLY_FREE_DRAWS } from './access.js';

// Always free: scans whose commercial terms aren't settled (BnF, British Museum) and the starter decks.
const FREE = new Set(['egyptian-pantheon', 'etteilla-i-1789', 'etteilla', 'french-bonne-aventure', 'grand-lenormand', 'jeu-de-la-main', 'ladies-oracle', 'lenormand-daveluy', 'lenormand-dondorf', 'lenormand-reutlingen', 'livre-du-destin', 'marseille-dodal', 'minchiate-baragioli', 'minchiate', 'oracle-des-dames', 'pairraud', 'petit-etteilla', 'petit-oracle', 'petit-sorcier', 'sibylle-salons', 'wirth-1889', 'game-of-hope-1799', 'kuniyoshi-heroes', 'jtow-pocket', 'rws-1909', 'tarot']);
const KEY = 'mm_draws';
const DEV = /^(test-preview\.|localhost$|127\.0\.0\.1$)/.test(globalThis.location?.hostname || '');
let pay = null, today = null;

const mode = (() => {
  try {
    if (!DEV) return null;
    const asked = new URLSearchParams(location.search).get('locks');
    if (asked !== null) localStorage.setItem('mm_locks_preview', asked);
    return localStorage.getItem('mm_locks_preview') || 'on';
  } catch { return null; }
})();

const read = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
const access = (id, featured = today) => {
  if (!mode || mode === '0' || !pay?.ready) return null;
  const used = mode === 'empty' ? { week: weekOf(), decks: { [id]: WEEKLY_FREE_DRAWS } } : read();
  const a = accessFor(id, { premium: FREE.has(id) ? [] : [id], member: pay.member, owned: pay.owned, featured, used });
  return ['free', 'member', 'owned'].includes(a.state) ? null : a;
};

// The line under a deck's name: what's left this week, or when it comes back.
function paint(tile) {
  const a = access(tile.dataset.limitDeck);
  tile.querySelector('.drawer-lock')?.remove();
  tile.setAttribute('aria-label', tile.dataset.limitName);
  if (!a) return;
  const badge = document.createElement('span');
  badge.className = 'drawer-lock is-' + a.state;
  badge.textContent = a.state === 'featured' ? 'Open today' : a.left ? '🔒 ' + a.left + ' free' : '🔒 Monday';
  tile.appendChild(badge);
  tile.setAttribute('aria-label', tile.dataset.limitName + (a.state === 'featured' ? ', open today' : a.left ? ', ' + a.left + ' free draws left' : ', locked, free draws return Monday'));
}
const repaint = () => document.querySelectorAll('[data-limit-deck]').forEach(paint);

export function markTile(tile, item, featured) {
  today = featured?.id || featured || today;
  if (item.kind !== 'deck' || item.pile) return;
  tile.dataset.limitDeck = item.id;
  tile.dataset.limitName = item.label;
  paint(tile);
}

// Says why a deck is locked and when it returns. open, when given, still lets them see the deck.
function lockSheet(name, open) {
  if (document.querySelector('.lock-sheet')) return;
  const sheet = document.createElement('dialog');
  sheet.className = 'lock-sheet';
  const add = (tag, text, className = '') => {
    const el = document.createElement(tag);
    el.textContent = text;
    el.className = className;
    sheet.appendChild(el);
    return el;
  };
  const button = (text, act, className = '') => {
    const el = add('button', text, className);
    el.type = 'button';
    el.addEventListener('click', () => { sheet.close(); act(); });
  };
  add('h2', name);
  add('p', 'You’ve used this week’s ' + WEEKLY_FREE_DRAWS + ' free draws with this deck. They come back Monday, and your spread stays on the table.');
  button(pay.signedIn ? 'Membership · every deck · $4.99 a month' : 'Sign in to join · $4.99 a month', () => window.dispatchEvent(new Event('mm:buy')), 'is-main');
  if (open) button('Look at the deck', open);
  button('Close', () => {}, 'is-close');
  sheet.addEventListener('close', () => sheet.remove());
  document.body.appendChild(sheet);
  sheet.showModal();
}

// Returns true when it showed the locked sheet in place of opening the deck.
export function offerDeck(item, featured, open) {
  today = featured?.id || featured || today;
  if (item.kind !== 'deck' || item.pile || access(item.id)?.state !== 'used-up') return false;
  lockSheet(item.label, open);
  return true;
}

if (mode) {
  // The card table asks here before a card leaves a deck.
  globalThis.mmDraws = {
    closed(manifest, quiet) {
      const a = access(manifest.id);
      if (a?.state !== 'used-up') return false;
      if (!quiet) lockSheet(manifest.name || 'This deck');
      return true;
    },
    spent(manifest) {
      if (mode !== 'on' || access(manifest.id)?.state !== 'trial') return;
      try { localStorage.setItem(KEY, JSON.stringify(spendDraw(read(), manifest.id))); } catch { /* private mode */ }
      repaint();
    },
  };
  window.addEventListener('mm:pay', (e) => { pay = e.detail; repaint(); });
}
