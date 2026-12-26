// A look at the paid version, for Matthew. Dev and local copies only; nothing is charged or enforced.
// Turn on with ?locks=1, see a deck whose weekly draws are used up with ?locks=empty, off with ?locks=0.
import { accessFor, weekOf, WEEKLY_FREE_DRAWS } from './access.js';

// Always free: scans whose commercial terms aren't settled (BnF, British Museum) and the starter decks.
const FREE = new Set(['egyptian-pantheon', 'etteilla-i-1789', 'etteilla', 'french-bonne-aventure', 'grand-lenormand', 'jeu-de-la-main', 'ladies-oracle', 'lenormand-daveluy', 'lenormand-dondorf', 'lenormand-reutlingen', 'livre-du-destin', 'marseille-dodal', 'minchiate-baragioli', 'minchiate', 'oracle-des-dames', 'pairraud', 'petit-etteilla', 'petit-oracle', 'petit-sorcier', 'sibylle-salons', 'wirth-1889', 'game-of-hope-1799', 'kuniyoshi-heroes', 'jtow-pocket', 'rws-1909', 'tarot']);
// Sample names, groupings and prices, none approved yet.
const BUNCHES = {
  'Tarot Through Time': ['sola-busca', 'visconti-sforza', 'cary-yale', 'mantegna-tarocchi', 'papus-1909', 'etteilla-ii-1890', 'etteilla-iii-1865', 'besancon-renault', 'hofamterspiel-1455', 'cloisters-1475', 'falconnier-1896', 'caraglio-gods'],
  'Wild Things': ['haeckel-forms', 'audubon-birds', 'merian-insects', 'koson-animals', 'fearsome-creatures', 'aesop-fables'],
  'Orchard and Garden': ['temple-flora', 'grandville-flowers', 'redoute-roses', 'mucha-panels', 'beardsley-line'],
  'Sky and Alchemy': ['hevelius-sky', 'cellarius-harmonia', 'urania-mirror', 'leiden-aratea', 'splendor-solis', 'lambspring', 'atalanta-fugiens'],
  'Magick and Legend': ['dulac-tales', 'rackham-tales', 'bauer-folklore', 'night-parade', 'yoshitoshi-ghosts', 'infernal-dictionary', 'dance-of-death', 'spirit-photographs', 'thought-forms', 'halloween-cards', 'sascha-schneider'],
  'Sacred Stories': ['blake-job', 'dore-bible', 'dore-comedy', 'bamberg-apocalypse', 'tres-riches-heures', 'book-of-wonders', 'prophets-sibyls', 'christmas-carol'],
  'World Traditions': ['borbonicus', 'aztec-daysigns', 'tsakli', 'ravi-varma', 'iching', 'geomancy', 'ogham', 'hiroshige-provinces', 'hokusai-fuji', 'yoshitoshi-moon'],
};
const PRICE = { deck: '$1.99', bunch: '$4.99', member: '$4.99 a month' };

// The preview counts no draws, so a few decks pretend some are used.
const SAMPLE_USED = { 'visconti-sforza': 3, 'besancon-renault': 8, 'jtow-2e': 1 };

const mode = (() => {
  try {
    if (!/^(test-preview\.|localhost$|127\.0\.0\.1$)/.test(location.hostname)) return null;
    const asked = new URLSearchParams(location.search).get('locks');
    if (asked !== null) localStorage.setItem('mm_locks_preview', asked === '0' ? '' : asked);
    return localStorage.getItem('mm_locks_preview') || null;
  } catch { return null; }
})();

const icon = (paths) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths + '</svg>';
const LOCK = '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>';
const UNLOCK = '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.5-2"/>';
const CLOCK = '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>';

function state(item, featured) {
  if (!mode || item.kind !== 'deck' || item.pile) return null;
  const used = { week: weekOf(), decks: { [item.id]: mode === 'empty' ? WEEKLY_FREE_DRAWS : SAMPLE_USED[item.id] || 0 } };
  const access = accessFor(item.id, { premium: FREE.has(item.id) ? [] : [item.id], featured, used });
  return access.state === 'free' ? null : access;
}

export function markTile(tile, item, featured) {
  const access = state(item, featured);
  if (!access) return;
  const badge = document.createElement('span');
  // Sits across the foot of the deck, clear of the New tag.
  badge.className = 'drawer-lock is-' + access.state;
  const open = access.state === 'featured';
  // Draws to use: an open lock, joined by a count once any are used. None left: a lit lock and a clock.
  badge.innerHTML = open ? icon(UNLOCK) : (access.left ? icon(UNLOCK) + (access.left < WEEKLY_FREE_DRAWS ? '<b>×' + access.left + '</b>' : '') : icon(LOCK) + icon(CLOCK));
  (tile.querySelector('.cubby-well') || tile).appendChild(badge);
  tile.setAttribute('aria-label', item.label + (open ? ', open today' : access.left ? ', ' + access.left + ' free draws left' : ', locked, free draws return Monday'));
}

// Returns true when it showed the locked sheet in place of opening the deck.
export function offerDeck(item, featured, open) {
  const access = state(item, featured);
  if (!access || access.state === 'featured') return false;
  const bunch = Object.entries(BUNCHES).find(([, ids]) => ids.includes(item.id));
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
    el.addEventListener('click', act);
    return el;
  };
  add('h2', item.label);
  add('p', access.left
    ? access.left + ' free draws each week, one deck at a time. Draws come back Monday.'
    : 'You’ve used this week’s ' + WEEKLY_FREE_DRAWS + ' free draws with this deck. They come back next Monday, and your spread stays on the table.');
  const buy = () => { note.textContent = 'Preview only. Nothing is charged.'; };
  if (access.left) button('Draw with it (' + access.left + ' left)', () => { sheet.close(); open(); }, 'is-main');
  button('Keep this deck · ' + PRICE.deck, buy);
  if (bunch) button(bunch[0] + ' · ' + bunch[1].length + ' decks · ' + PRICE.bunch, buy);
  button('Membership · every deck · ' + PRICE.member, buy);
  const note = add('p', 'Sample prices', 'lock-sheet-note');
  button('Close', () => sheet.close(), 'is-close');
  sheet.addEventListener('close', () => sheet.remove());
  document.body.appendChild(sheet);
  sheet.showModal();
  return true;
}
