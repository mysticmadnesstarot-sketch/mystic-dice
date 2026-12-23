// Today's deck: the same for everyone on a given (local) date, waiting with one pull.
const KEY = 'mm_daily_v1';
// Hand-picked days: 'YYYY-MM-DD' or 'MM-DD' (every year) → deck id.
export const PICKS = {};

export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function featuredDeck(items, date = new Date()) {
  const decks = items.filter((t) => t.kind === 'deck' && !t.hiddenInDrawer).map((t) => t.id);
  const key = dayKey(date);
  const pick = PICKS[key] || PICKS[key.slice(5)];
  if (decks.includes(pick)) return pick;
  if (!decks.length) return null;
  // Step through the catalog by a stride sharing no factor with its size, so
  // neighbouring days look different and every deck comes round before a repeat.
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  let stride = 7;
  while (gcd(stride, decks.length) !== 1) stride += 1;
  const day = Math.round(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
  return decks[(day * stride) % decks.length];
}

export function pulledToday() {
  try { return window.localStorage.getItem(KEY) === dayKey(); } catch (_) { return true; }
}
export function markPulled() {
  try { window.localStorage.setItem(KEY, dayKey()); } catch (_) {}
}
