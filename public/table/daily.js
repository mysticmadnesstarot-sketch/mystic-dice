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

// The day's one card, kept so it is still there on return.
const CARD_KEY = 'mm_daily_card_v1';
export function dayCard() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(CARD_KEY) || 'null');
    return saved && saved.day === dayKey() ? saved : null;
  } catch (_) { return null; }
}
export function saveDayCard(card) {
  try { window.localStorage.setItem(CARD_KEY, JSON.stringify({ day: dayKey(), ...card })); } catch (_) {}
}

// One line about each deck, shown under it in the drawer's Today column.
export const BLURBS = {
  'jtow-pocket': 'Our Oz & Wonderland deck in pocket size.',
  'jtow-2e': 'Our Oz & Wonderland deck, second edition.',
  'celestial-tiles': '33 tiles of zodiac, moon and planets.',
  'animal-arcana': 'The Major Arcana as animals, on maple wood.',
  'rws-1909': 'Pamela Colman Smith\u2019s art, first printed in 1909.',
  'sola-busca': 'An Italian Renaissance deck from around 1491.',
  'marseille-dodal': 'Jean Dodal\u2019s Tarot de Marseille, from Lyon.',
  'wirth-1889': 'Oswald Wirth\u2019s 22 trumps of 1889.',
  'papus-1909': '22 trumps from Papus\u2019s 1909 book on divination.',
  'etteilla-i-1789': 'Etteilla\u2019s Book of Thoth, made for fortune-telling.',
  'etteilla-ii-1890': 'A later printing of Etteilla\u2019s Book of Thoth.',
  'etteilla-iii-1865': 'Etteilla\u2019s oracle for ladies, in 78 cards.',
  'minchiate-baragioli': 'A 97-card deck in the Florentine tradition.',
  'mantegna-tarocchi': 'Renaissance engravings, from daily life to the heavens.',
  'caraglio-gods': 'Classical gods, engraved in Renaissance Italy.',
  'egyptian-pantheon': 'Egyptian gods from Champollion\u2019s color plates.',
  'game-of-hope-1799': 'A 1799 game, early ancestor of Lenormand cards.',
  'yoshitoshi-moon': 'Japanese woodblock tales under the moon.',
  'aesop-fables': 'Old fables, one to a card.',
  'bauer-folklore': 'John Bauer\u2019s Swedish forests and trolls.',
  'besancon-renault': 'Hand-colored French trumps with Juno and Jupiter.',
};
