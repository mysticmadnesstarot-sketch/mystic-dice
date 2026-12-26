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
  'jtow-pocket': 'Our 83-card travel deck, tarot and playing cards in one, with five bonus Majors and the Pocket guidebook meanings.',
  'jtow-2e': 'Our full-size 83-card deck with five bonus Majors, rose-gold foil fronts, glossy matte black backs and guidebook meanings.',
  'rws-1909': 'Pamela Colman Smith painted all 78 cards to A. E. Waite’s design. Most modern tarot grows from this 1909 London deck.',
  'marseille-dodal': 'Cut in wood and colored by stencil in Lyon, Jean Dodal’s deck is one of the oldest Marseille tarots to survive.',
  'sola-busca': 'The oldest tarot to survive complete: 78 cards engraved around 1491, the first with a full scene on every Minor.',
  'etteilla-i-1789': 'Etteilla reshaped tarot for divination. This hand-colored Paris edition dates to around the start of the Revolution.',
  'etteilla-ii-1890': 'A colored 1890 printing of Bloquel’s reworked Etteilla, with French meanings at the top and bottom of each card.',
  'etteilla-iii-1865': 'The Oracle des Dames keeps Etteilla’s numbers and keywords, redrawn with medieval figures, ornate leaves and bold color.',
  'besancon-renault': 'Hand-colored French trumps from the Besançon pattern, where Juno and Jupiter stand in for the Papess and the Pope.',
  'papus-1909': 'Twenty-two Egyptian-styled trumps drawn by Gabriel Goulinat for the French occultist Papus, ringed with correspondences.',
  'wirth-1889': 'Oswald Wirth redrew the 22 Marseille trumps to carry occult symbolism, giving each card a letter of the Hebrew alphabet.',
  'minchiate-baragioli': 'Florence’s 97-card expansion of tarot, made for a card game, adds the virtues, the four elements and the zodiac.',
  'mantegna-tarocchi': 'Fifty Renaissance engravings that climb from human ranks through the arts and virtues to the cosmos. Not quite tarot.',
  'game-of-hope-1799': 'A 36-card race game from around 1799 where the anchor wins. Its numbered emblems became the Lenormand deck we know.',
  'hofamterspiel-1455': 'Four royal households from around 1455: fools, cooks, falconers and physicians, up to their kings and queens.',
  'cloisters-1475': 'The oldest complete deck of playing cards known, with suits made of hunting gear: collars, horns, nooses and tethers.',
  'haeckel-forms': 'Ernst Haeckel’s plates of jellyfish, reefs, glassy plankton and mosses, published between 1899 and 1904.',
  'splendor-solis': 'Alchemy painted in gold borders: kings, queens, seven glass flasks and a red sun, from a 16th-century manuscript.',
  'blake-job': 'William Blake’s late engravings follow one man through loss, argument and a voice from the whirlwind.',
  'hiroshige-provinces': 'Hiroshige’s famous places, each with the legend, poem or pilgrimage it is known for.',
  'kuniyoshi-heroes': 'Kuniyoshi’s outlaw heroes, each with a nickname, a talent and a turning point.',
  'hevelius-sky': 'Constellations engraved for Hevelius’s atlas, each with its story.',
  'mucha-panels': 'Mucha’s posters and panels, with the stories behind them.',
  'lambspring': 'Fifteen alchemical pictures about soul, spirit and body.',
  'temple-flora': 'Thornton’s flowers, each posed like a character.',
  'grandville-flowers': 'Grandville’s flowers, each with a woman’s temper.',
  'dulac-tales': 'Fairy tales and Persian verses as Dulac painted them.',
  'rackham-tales': 'A fable, a tale, a myth',
  'cellarius-harmonia': 'Worlds, orbits and constellations',
  'atalanta-fugiens': 'Alchemical riddles',
  'geomancy': 'Sixteen figures of dots, once marked in sand.',
  'ogham': 'The early Irish letters and the trees tradition gives them.',
  'elder-futhark': 'Twenty-four rune stones and what the old poems say of their names.',
  'french-bonne-aventure': 'Old French picture cards for telling fortunes.',
  'falconnier-1896': 'Twenty-two arcana as 1890s Paris imagined Egypt.',
  'sibylle-salons': 'French parlor fortune cards: letters, visits, love and quarrels.',
  'grand-lenormand': 'A big French oracle of myths, alchemy and star charts.',
  'etteilla': 'The French fortune tarot with a word at each end.',
  'minchiate': 'The 97-card tarot of Florence, zodiac and all.',
  'ladies-oracle': 'An 1807 French oracle, two meanings to a card.',
  'petit-sorcier': 'A Paris parlor oracle from the 1870s.',
  'livre-du-destin': 'A bilingual French fortune pack from Grimaud.',
  'lenormand-reutlingen': 'A German Lenormand carrying a famous Paris name.',
  'lenormand-dondorf': 'A finely printed Lenormand from Frankfurt.',
  'oracle-des-dames': 'A complete French fortune tarot from 1867.',
  'petit-oracle': 'A hand-colored oracle from the 1790s.',
  'petit-etteilla': 'Fortune telling printed right on the cards.',
  'jeu-de-la-main': 'Palmistry and fortune cards in one, 1890.',
  'borbonicus': 'Meet the god who keeps today.',
  'tsakli': 'Sit with one image and the quality it holds.',
  'ravi-varma': 'Look at the picture for a moment, then ask what its story would have you do today.',
  'book-of-wonders': 'Draw one wonder and see what it asks of you today.',
  'tres-riches-heures': 'Open the book to one page and carry it through the day.',
  'aztec-daysigns': 'See which sign keeps you company today.',
  'prophets-sibyls': 'Ask one of the old seers what she sees.',
  'lenormand-daveluy': 'A Belgian card with its fortune printed on it.',
  'pairraud': 'Two captions, two fortunes, one French card.',
  'dore-bible': 'Open the old book and see whose story meets you today.',
  'leiden-aratea': 'See which figure is rising over your day.',
  'bamberg-apocalypse': 'Look for what this vision uncovers, and carry its hope with you.',
  'seals-and-spirits': 'Draw a seal or a spirit, and give it a name for the day.',
  'wonder-clock': 'Draw one moment from a tale, and see where you are in it.',
  'redoute-lilies': 'Draw a flower, and tend one thing the way it needs.',
  'bloch-fishes': 'Draw a fish, and notice what water you are swimming in.',
  'lilac-fairy': 'Draw a scene, and ask which character you are today.',
  'aldrovandi-monsters': 'Draw a wonder, and ask what it is warning or promising.',
  'posada-street': 'Mexico City penny broadsides: dancers, devils, saints and riders.',
  'simeon-solomon': 'Love, sleep and ritual from a queer Pre-Raphaelite painter.',
  'harry-clarke': "Harry Clarke's pictures for Poe, fairy tales and poems.",
  'svyatki-oracle': 'Candles, mirrors, wax and cards from winter divination nights.',
  'hilma-af-klint': "Hilma af Klint's spirals, spheres and trees.",
  'blake-dante': 'Blake’s watercolors for Dante, from the dark wood down and back up toward the light.',
  'rackham-ink': 'Rackham’s pen drawings for Aesop and the northern myths.',
  'infernal-dictionary': 'Which small devil is at your elbow today, and what does it want?',
  'dance-of-death': 'You have today. What is it for?',
  'night-parade': 'Something has stepped out of the parade to walk with you today.',
  'fearsome-creatures': 'Something was heard behind the cookhouse. Draw a card and we’ll say what it was.',
  'spirit-photographs': 'Who are you carrying with you today?',
  'thought-forms': 'What color is your thinking this morning?',
  'halloween-cards': 'Something small and strange may happen today. Let it.',
  'sascha-schneider': 'What are you facing today, and what light is behind it?',
  'koson-animals': 'Koson’s animals and birds, each with the story Japan tells about it.',
  'hokusai-fuji': 'Hokusai’s views of Mount Fuji, with people working, traveling and resting beneath it.',
  'yoshitoshi-ghosts': 'Yoshitoshi’s last great series: ghosts, fox spirits, demons and the people brave or foolish enough to meet them.',
  'redoute-roses': 'Roses painted by Pierre-Joseph Redouté in Paris, each plate as exact as a portrait.',
  'audubon-birds': 'Audubon painted American birds life size, caught mid-quarrel, mid-meal and mid-song.',
  'merian-insects': 'In 1699 Maria Sibylla Merian sailed to Suriname to watch caterpillars become something else.',
  'dore-comedy': 'From the dark wood to the white rose: Doré’s journey through Dante.',
  'visconti-sforza': 'The painted tarocchi of the dukes of Milan, gold leaf and all, among the oldest tarot cards that survive.',
  'cary-yale': 'A painted court tarot with six court cards to a suit, and Faith, Hope and Charity among its trumps.',
  'iching': 'Sixty-four hexagrams from the Book of Changes, one of the oldest books still consulted.',
  'urania-mirror': 'Hand-colored constellation cards from 1824, each sky figure with its old story.',
  'caraglio-gods': 'Classical gods posed in stone niches with their attributes, engraved in 1526 by Caraglio after Rosso Fiorentino.',
  'egyptian-pantheon': 'Meet the Egyptian god, goddess or sacred animal keeping you company today.',
  'yoshitoshi-moon': 'Moonlit scenes from Japanese and Chinese story, poetry and history, from Yoshitoshi’s woodblocks of 1885 to 1892.',
  'aesop-fables': 'Milo Winter’s 1919 pictures of Aesop’s animals: old stories on pride, patience and cleverness, retold for centuries.',
  'bauer-folklore': 'Shadowy forests, trolls and tiny human figures from John Bauer’s Swedish fairy-tale pictures, painted 1907 to 1915.',
  'tarot': 'Our 22 Major Arcana engraved on maple wood tiles, each drawn as a creature, from the Fool’s dog to the World’s turtle.',
  'animal-arcana': 'Our 22 Major Arcana engraved on maple wood tiles, each drawn as a creature, from the Fool’s dog to the World’s turtle.',
  'celestial-tiles': 'Our 33 maple wood tiles of zodiac signs, moon phases, planets and karmic direction, engraved in our home studio.',
};
