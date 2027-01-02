// Weekly free draws. Nothing is limited until payments are open (the server's `ready`).
// Dev and local copies only: ?locks=empty shows every limited deck used up, ?locks=0 turns limits off.
import { accessFor, weekOf, WEEKLY_FREE_DRAWS } from './access.js';
import { showDeckIntro } from './deck-intro.js?v=263';

// Always free: scans whose commercial terms aren't settled (BnF, British Museum) and the starter decks.
const FREE = new Set(['egyptian-pantheon', 'hilma-af-klint', 'etteilla-i-1789', 'etteilla', 'french-bonne-aventure', 'grand-lenormand', 'jeu-de-la-main', 'ladies-oracle', 'lenormand-daveluy', 'lenormand-dondorf', 'lenormand-reutlingen', 'livre-du-destin', 'marseille-dodal', 'minchiate-baragioli', 'minchiate', 'oracle-des-dames', 'pairraud', 'petit-etteilla', 'petit-oracle', 'petit-sorcier', 'sibylle-salons', 'wirth-1889', 'game-of-hope-1799', 'kuniyoshi-heroes', 'rws-1909', 'tarot']);
const PILES = new Set(['elder-futhark', 'celestial-tiles', 'animal-arcana']);
const DEV = /^(test-preview\.|localhost$|127\.0\.0\.1$)/.test(globalThis.location?.hostname || '');
let pay = null, today = null;

const mode = (() => {
  try {
    if (!DEV) return globalThis.location ? 'on' : null;
    const asked = new URLSearchParams(location.search).get('locks');
    if (asked !== null) localStorage.setItem('mm_locks_preview', asked);
    return localStorage.getItem('mm_locks_preview') || 'on';
  } catch { return null; }
})();

const access = (id, featured = today) => {
  if (!mode || mode === '0' || !pay?.ready || PILES.has(id)) return null;
  const used = mode === 'empty' ? { week: weekOf(), decks: { [id]: WEEKLY_FREE_DRAWS } } : { week: pay.week, decks: pay.draws || {} };
  const bought = pay.owned || [];
  const owned = [...bought.filter((x) => x.startsWith('deck:')).map((x) => x.slice(5)), ...(pay.bundles || []).filter((b) => bought.includes(b.id)).flatMap((b) => b.decks)];
  const a = accessFor(id, { premium: FREE.has(id) ? [] : [id], member: pay.member, owned, featured, used, signedIn: pay.signedIn });
  return ['free', 'member', 'owned'].includes(a.state) ? null : a;
};

const money = (cents) => '$' + (cents / 100).toFixed(2);
const offers = (id, name) => (pay?.deckCents ? [
  { label: 'Buy this deck · ' + money(pay.deckCents), detail: { item: 'deck:' + id, name } },
  ...(pay.bundles || []).filter((b) => b.decks.includes(id)).map((b) => ({ label: b.name + ' · ' + b.decks.length + ' decks · ' + money(b.cents), detail: { item: b.id } })),
] : []).map(({ label, detail }) => ({ label, run: () => window.dispatchEvent(new CustomEvent('mm:buy', { detail })) }));

// The bundles on sale, for the drawer's Bundles tab. None where payments are off.
export const bundleList = () => (mode && pay?.ready && pay.bundles) || [];

// The line under a deck's name: what's left this week, or when it comes back.
function paint(tile) {
  const a = access(tile.dataset.limitDeck);
  tile.querySelector('.drawer-lock')?.remove();
  tile.setAttribute('aria-label', tile.dataset.limitName);
  if (!a) return;
  const badge = document.createElement('span');
  badge.className = 'drawer-lock is-' + a.state;
  badge.textContent = a.state === 'featured' ? 'Open today' : a.state === 'sign-in' ? '🔒 Sign in' : a.left ? '🔒 ' + a.left + ' free' : '🔒 Monday';
  tile.appendChild(badge);
  tile.setAttribute('aria-label', tile.dataset.limitName + (a.state === 'featured' ? ', open today' : a.state === 'sign-in' ? ', sign in to draw' : a.left ? ', ' + a.left + ' free draws left' : ', locked, free draws return Monday'));
}
const repaint = () => document.querySelectorAll('[data-limit-deck]').forEach(paint);

export function markTile(tile, item, featured) {
  today = featured?.id || featured || today;
  if (item.kind !== 'deck' || item.pile) return;
  tile.dataset.limitDeck = item.id;
  tile.dataset.limitName = item.label;
  paint(tile);
}

// The reason, said first and in plain words: what ran out, and the day it comes back.
function reason(a) {
  if (a.state === 'sign-in') return { title: 'Sign in to draw from this deck', text: 'Sign in with a free account for ' + WEEKLY_FREE_DRAWS + ' draws each week from this deck.' };
  const d = new Date();
  d.setDate(d.getDate() + ((8 - d.getDay()) % 7 || 7));
  const back = d.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
  if (a.left) return { title: a.left + ' of ' + WEEKLY_FREE_DRAWS + ' free draws left', text: 'With this deck, this week. You get ' + WEEKLY_FREE_DRAWS + ' again on ' + back + '.' };
  return { title: 'You’ve used all ' + WEEKLY_FREE_DRAWS + ' free draws', text: 'That’s this week’s limit for this deck. They come back ' + back + ', and your spread stays on the table.' };
}
function reasonBlock(a) {
  const { title, text } = reason(a), box = document.createElement('div'), head = document.createElement('strong'), body = document.createElement('span');
  box.className = 'deck-why';
  head.textContent = title; body.textContent = text;
  box.append(head, body);
  return box;
}
// Says why a deck is locked and when it returns. open, when given, still lets them see the deck.
function lockSheet(id, name, open) {
  const a = access(id) || { state: 'used-up', left: 0 }, actions = [];
  if (window.mmApp) { if (!pay.signedIn) actions.push({ label: 'Sign in', run: () => window.dispatchEvent(new Event('mm:signin')), main: true }); }
  else if (pay.signedIn) {
    const item = pay.catalog?.find((x) => x.id === 'member');
    const cost = item && Number.isFinite(item.cents) ? '$' + (item.cents / 100).toFixed(2) + ' a month' : '';
    actions.push({ label: cost ? 'Join · ' + cost : 'See membership options', run: () => window.dispatchEvent(new Event(cost ? 'mm:buy' : 'mm:membership')), main: true });
  }
  else actions.push({ label: 'Create a free account', run: () => window.dispatchEvent(new Event('mm:signin')), main: true });
  if (!window.mmApp) actions.push(...offers(id, name));
  if (open) actions.push({ label: 'About this deck', run: open });
  showDeckIntro({ id, name, why: reasonBlock(a), actions });
}

// Returns true when it showed the locked sheet in place of opening the deck.
export function offerDeck(item, featured, open) {
  today = featured?.id || featured || today;
  if (item.kind !== 'deck' || item.pile || !['used-up', 'sign-in'].includes(access(item.id)?.state)) return false;
  lockSheet(item.id, item.label, open);
  return true;
}

if (mode) {
  // The card table asks here before a card leaves a deck.
  globalThis.mmDraws = {
    // For the deck's info card: a buy button for a limited deck not yet owned, else nothing.
    buyButton(id, name) {
      const a = access(id);
      if (!a || a.state === 'featured') return null;
      const set = document.createElement('div');
      set.className = 'deck-buy';
      set.append(reasonBlock(a));
      for (const { label, run } of offers(id, name)) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = label;
        button.addEventListener('click', (e) => { e.stopPropagation(); run(); });
        set.append(button);
      }
      for (const type of ['pointerdown', 'keydown']) set.addEventListener(type, (e) => e.stopPropagation());
      return set;
    },
    // For the tag on a deck out on the table: what's left this week (null when it has no limit), and why.
    allowance(id) { const a = access(id); return a && ['trial', 'used-up'].includes(a.state) ? a.left : null; },
    explain(id, name) { lockSheet(id, name); },
    closed(manifest, quiet) {
      const a = access(manifest.id);
      if (!['used-up', 'sign-in'].includes(a?.state)) return false;
      if (!quiet) lockSheet(manifest.id, manifest.name || 'This deck');
      return true;
    },
    spent(manifest) {
      if (mode !== 'on' || access(manifest.id)?.state !== 'trial') return;
      const week = weekOf();
      if (pay.week !== week) { pay.week = week; pay.draws = {}; }
      pay.draws = { ...pay.draws, [manifest.id]: (pay.draws?.[manifest.id] || 0) + 1 };
      fetch('/api/account/pay', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'draw', deck: manifest.id, week }) }).catch(() => {});
      repaint();
    },
  };
  window.addEventListener('mm:pay', (e) => { pay = e.detail; repaint(); });
}
