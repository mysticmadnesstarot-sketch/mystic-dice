// Recently used tools, saved on this device. The newest tool of each system
// (tarot, oracle, dice) is never pushed out by heavy use of another.
const KEY = 'mm_recent_tools_v1';
const AT = 'mm_recent_at'; // when this device's list last changed
export const RECENT_MAX = 10;
const ORACLE = new Set(['celestial-tiles', 'animal-arcana', 'game-of-hope-1799', 'hofamterspiel-1455', 'cloisters-1475', 'haeckel-forms', 'splendor-solis', 'iching', 'urania-mirror', 'blake-job', 'hokusai-fuji', 'koson-animals', 'sascha-schneider', 'halloween-cards', 'christmas-carol', 'thought-forms', 'spirit-photographs', 'fearsome-creatures', 'night-parade', 'dance-of-death', 'infernal-dictionary', 'seals-and-spirits', 'hilma-af-klint', 'svyatki-oracle', 'harry-clarke', 'simeon-solomon', 'posada-street', 'aldrovandi-monsters', 'lilac-fairy', 'bloch-fishes', 'redoute-lilies', 'wonder-clock', 'bamberg-apocalypse', 'leiden-aratea', 'dore-bible', 'pairraud', 'lenormand-daveluy', 'prophets-sibyls', 'aztec-daysigns', 'tres-riches-heures', 'book-of-wonders', 'ravi-varma', 'tsakli', 'borbonicus', 'jeu-de-la-main', 'petit-etteilla', 'petit-oracle', 'oracle-des-dames', 'lenormand-dondorf', 'lenormand-reutlingen', 'livre-du-destin', 'petit-sorcier', 'ladies-oracle', 'minchiate', 'etteilla', 'grand-lenormand', 'sibylle-salons', 'falconnier-1896', 'french-bonne-aventure', 'elder-futhark', 'ogham', 'geomancy', 'atalanta-fugiens', 'cellarius-harmonia', 'rackham-tales', 'dulac-tales', 'grandville-flowers', 'temple-flora', 'lambspring', 'beardsley-line', 'mucha-panels', 'hevelius-sky', 'kuniyoshi-heroes', 'hiroshige-provinces', 'yoshitoshi-ghosts', 'redoute-roses', 'audubon-birds', 'merian-insects', 'dore-comedy', 'mantegna-tarocchi',
  'caraglio-gods', 'egyptian-pantheon', 'yoshitoshi-moon', 'aesop-fables', 'bauer-folklore']);
export function systemOf(item) {
  if (item.kind !== 'deck') return 'dice';
  return ORACLE.has(item.id) ? 'oracle' : 'tarot';
}

export function addRecent(ids, id, items, max = RECENT_MAX) {
  const byId = new Map(items.map(t => [t.id, t]));
  if (!byId.has(id)) return ids;
  const next = [id, ...ids.filter(x => x !== id && byId.has(x))];
  while (next.length > max) {
    // Drop the oldest tool that isn't the only trace of its system.
    const seen = new Set();
    const keep = next.map(x => { const s = systemOf(byId.get(x)); const first = !seen.has(s); seen.add(s); return first; });
    next.splice(keep.lastIndexOf(false), 1);
  }
  return next;
}

export function readRecents() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(v) ? v.filter(x => typeof x === 'string') : [];
  } catch { return []; }
}

export function recentsAt() {
  try { return Number(localStorage.getItem(AT)) || 0; } catch { return 0; }
}

export function writeRecents(ids, at = Date.now()) {
  try { localStorage.setItem(KEY, JSON.stringify(ids)); localStorage.setItem(AT, String(at)); } catch {}
}

export function recordRecent(id, items) {
  const before = readRecents(), next = addRecent(before, id, items);
  if (next.join() === before.join()) return;
  writeRecents(next);
  globalThis.dispatchEvent?.(new Event('mm:recents'));
}

/** Combine two devices' lists; the newer one keeps the front. */
export function mergeRecents(newer, older, items) {
  let out = [];
  for (const id of [...older].reverse()) out = addRecent(out, id, items);
  for (const id of [...newer].reverse()) out = addRecent(out, id, items);
  return out;
}
