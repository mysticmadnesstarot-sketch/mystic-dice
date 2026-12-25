import { DECK_CATALOG } from '../cards/data/deck-registry.js?v=147';

/**
 * Unified tool catalog for the Mystic Madness reading table.
 * Combines all tarot decks and maple wood casting boxes with real physical dimensions (mm)
 * so every drawer cubby and every 3D object on the velvet cloth sits at true proportion.
 */

const DECKS_BY_ID = Object.fromEntries(DECK_CATALOG.map((d) => [d.id, d]));

export const TABLE_TOOLS = [
  // Row 1: Tarot Decks
  {
    id: 'jtow-pocket',
    addedOn: '2026-12-15', // drawer shows a "New" tag for 45 days
    kind: 'deck',
    row: 'decks',
    label: 'Oz & Wonderland Pocket',
    shortLabel: 'Oz Pocket',
    subtitle: 'Poker · Linen',
    dimensionsMm: { width: 63.5, height: 88.9, depth: 26 },
    thumbUrl: DECKS_BY_ID['jtow-pocket'] ? DECKS_BY_ID['jtow-pocket'].thumbUrl : '/cards/decks/jtow-pocket/back.webp',
    edgeColor: '#1b1d1b',
    shopId: 'pocket',
  },
  {
    id: 'jtow-2e',
    kind: 'deck',
    row: 'decks',
    label: 'Oz & Wonderland',
    shortLabel: 'Oz & Wonderland',
    subtitle: 'Tarot · Rose-Gold',
    dimensionsMm: { width: 70, height: 120, depth: 28 },
    thumbUrl: DECKS_BY_ID['jtow-2e'] ? DECKS_BY_ID['jtow-2e'].thumbUrl : '/cards/decks/jtow-2e/back.webp',
    edgeColor: '#d9a48c',
    shopId: 'oz',
  },
  {
    id: 'celestial-tiles',
    kind: 'deck',
    row: 'decks',
    label: 'Celestial Tiles',
    shortLabel: 'Celestial',
    subtitle: 'Maple wood tiles',
    dimensionsMm: { width: 70, height: 120, depth: 30 },
    thumbUrl: '/cards/decks/celestial-tiles/pile4.webp',
    pile: true, // shown as a small heap of face-down tiles in the drawer
    edgeColor: '#c9925a',
    shopId: 'celestial',
  },
  {
    id: 'animal-arcana',
    kind: 'deck',
    row: 'decks',
    label: 'Animal Arcana Tiles',
    shortLabel: 'Animal Arcana',
    subtitle: 'Maple wood tiles',
    dimensionsMm: { width: 70, height: 120, depth: 30 },
    thumbUrl: '/cards/decks/animal-arcana/pile4.webp',
    pile: true, // shown as a small heap of face-down tiles in the drawer
    edgeColor: '#c98f52',
    shopId: 'animal',
  },
  {
    id: 'rws-1909',
    kind: 'deck',
    row: 'vintage',
    label: '1909 Tarot',
    shortLabel: '1909 Tarot',
    subtitle: 'Tarot · Classic',
    dimensionsMm: { width: 70, height: 120, depth: 28 },
    thumbUrl: DECKS_BY_ID['rws-1909'] ? DECKS_BY_ID['rws-1909'].thumbUrl : '/cards/decks/rws-1909/back.webp',
    edgeColor: '#e4d5b7',
    shopId: null,
  },
  {
    id: 'sola-busca',
    kind: 'deck',
    row: 'vintage',
    label: 'Sola Busca Tarot',
    shortLabel: 'Sola Busca 1491',
    subtitle: 'Tarot · c. 1491',
    dimensionsMm: { width: 55, height: 97, depth: 26 },
    thumbUrl: '/cards/decks/sola-busca/back-v9.webp',
    edgeColor: '#e9dcc0',
    shopId: null,
  },
  {
    id: 'marseille-dodal',
    kind: 'deck',
    row: 'vintage',
    label: 'Marseille Tarot',
    shortLabel: 'Marseille 1701',
    subtitle: 'Tarot · c. 1701',
    dimensionsMm: { width: 62, height: 113, depth: 26 },
    thumbUrl: '/cards/decks/marseille-dodal/back.webp',
    edgeColor: '#e8dcc0',
    shopId: null,
  },
  {
    id: 'wirth-1889',
    kind: 'deck',
    row: 'vintage',
    label: 'Wirth Tarot',
    shortLabel: 'Wirth 1889',
    subtitle: 'Majors · 1889',
    dimensionsMm: { width: 70, height: 120, depth: 10 },
    thumbUrl: '/cards/decks/wirth-1889/back-v9.webp',
    edgeColor: '#e9dfc6',
    shopId: null,
  },
  {
    id: 'papus-1909',
    kind: 'deck',
    row: 'vintage',
    label: 'Papus Tarot',
    shortLabel: 'Papus 1909',
    subtitle: 'Majors · 1909',
    dimensionsMm: { width: 70, height: 110, depth: 10 },
    thumbUrl: '/cards/decks/papus-1909/back-v9.webp',
    edgeColor: '#efe6cf',
    shopId: null,
  },
  {
    id: 'etteilla-i-1789',
    kind: 'deck',
    row: 'vintage',
    label: "Etteilla I: Livre de Thot",
    shortLabel: 'Etteilla 1789',
    subtitle: 'Livre de Thot, c. 1789',
    dimensionsMm: { width: 70, height: 120, depth: 10 },
    thumbUrl: '/cards/decks/etteilla-i-1789/back-v9.webp',
    edgeColor: '#e6dcc4',
    shopId: null,
  },
  {
    id: 'etteilla-ii-1890',
    kind: 'deck',
    row: 'vintage',
    label: "Etteilla II: Livre de Thot",
    shortLabel: 'Etteilla 1890',
    subtitle: 'Livre de Thot · 1890',
    dimensionsMm: { width: 70, height: 120, depth: 10 },
    thumbUrl: '/cards/decks/etteilla-ii-1890/back-v9.webp',
    edgeColor: '#e8dcb5',
    shopId: null,
  },
  {
    id: 'etteilla-iii-1865',
    kind: 'deck',
    row: 'vintage',
    label: "Etteilla III: Oracle des Dames",
    shortLabel: 'Etteilla 1865',
    subtitle: 'Oracle des Dames · c. 1865',
    dimensionsMm: { width: 70, height: 120, depth: 10 },
    thumbUrl: '/cards/decks/etteilla-iii-1865/back-v9.webp',
    edgeColor: '#e9d9bf',
    shopId: null,
  },
  {
    id: 'minchiate-baragioli',
    kind: 'deck',
    row: 'vintage',
    label: 'Minchiate Fiorentine',
    shortLabel: 'Minchiate',
    subtitle: '97 cards · c. 1860–1890',
    dimensionsMm: { width: 57, height: 97, depth: 34.92 },
    thumbUrl: '/cards/decks/minchiate-baragioli/back.webp',
    edgeColor: '#dfd1af',
    shopId: null,
  },
  {
    id: 'game-of-hope-1799',
    kind: 'deck',
    row: 'vintage',
    label: 'The Game of Hope',
    shortLabel: 'Game of Hope',
    subtitle: 'Lenormand · c. 1799',
    dimensionsMm: { width: 58, height: 80, depth: 12.6 },
    thumbUrl: '/cards/decks/game-of-hope-1799/back-v2.webp',
    edgeColor: '#d9caa6',
    shopId: null,
  },
  {
    id: 'hofamterspiel-1455',
    kind: 'deck',
    row: 'vintage',
    label: 'Courtly Household Cards',
    shortLabel: 'Courts 1455',
    subtitle: 'Oracle · c. 1455',
    dimensionsMm: { width: 70, height: 97, depth: 21.6 },
    thumbUrl: '/cards/decks/hofamterspiel-1455/back-v8.webp',
    edgeColor: '#d8c49a',
    shopId: null,
  },
  {
    id: 'cloisters-1475',
    kind: 'deck',
    row: 'vintage',
    label: 'Cloisters Playing Cards',
    shortLabel: 'Cloisters 1475',
    subtitle: 'Oracle · c. 1475',
    dimensionsMm: { width: 70, height: 132, depth: 26 },
    thumbUrl: '/cards/decks/cloisters-1475/back-v3.webp',
    edgeColor: '#d9c7a3',
    shopId: null,
  },
  {
    id: 'haeckel-forms',
    kind: 'deck',
    row: 'vintage',
    label: 'Forms in Nature',
    shortLabel: 'Haeckel 1904',
    subtitle: 'Oracle · 1899–1904',
    dimensionsMm: { width: 70, height: 100, depth: 21 },
    thumbUrl: '/cards/decks/haeckel-forms/back-v3.webp',
    edgeColor: '#0f3035',
    shopId: null,
  },
  {
    id: 'splendor-solis',
    kind: 'deck',
    row: 'vintage',
    label: 'Splendor Solis',
    shortLabel: 'Solis 1582',
    subtitle: 'Oracle · 16th century',
    dimensionsMm: { width: 70, height: 102, depth: 11 },
    thumbUrl: '/cards/decks/splendor-solis/back-v1.webp',
    edgeColor: '#6d4b12',
    shopId: null,
  },
  {
    id: 'blake-job',
    kind: 'deck',
    row: 'vintage',
    label: 'The Book of Job',
    shortLabel: 'Blake 1826',
    subtitle: 'Oracle · 1826',
    dimensionsMm: { width: 80, height: 102, depth: 11 },
    thumbUrl: '/cards/decks/blake-job/back-v1.webp',
    edgeColor: '#2a2622',
    shopId: null,
  },
  {
    id: 'hiroshige-provinces',
    kind: 'deck',
    row: 'vintage',
    label: 'Famous Places',
    shortLabel: 'Places 1856',
    subtitle: 'Oracle · 1853–1856',
    dimensionsMm: { width: 70, height: 105, depth: 17 },
    thumbUrl: '/cards/decks/hiroshige-provinces/back-v1.webp',
    edgeColor: '#244a6b',
    shopId: null,
  },
  {
    id: 'kuniyoshi-heroes',
    kind: 'deck',
    row: 'vintage',
    label: 'Heroes of the Water Margin',
    shortLabel: 'Heroes 1827',
    subtitle: 'Oracle · about 1827',
    dimensionsMm: { width: 70, height: 103, depth: 17 },
    thumbUrl: '/cards/decks/kuniyoshi-heroes/back-v1.webp',
    edgeColor: '#5a1d18',
    shopId: null,
  },
  {
    id: 'hevelius-sky',
    kind: 'deck',
    row: 'vintage',
    label: 'Hevelius’s Sky',
    shortLabel: 'Sky 1690',
    subtitle: 'Oracle · 1690',
    dimensionsMm: { width: 105, height: 86, depth: 17 },
    thumbUrl: '/cards/decks/hevelius-sky/back-v1.webp',
    edgeColor: '#1c2448',
    shopId: null,
  },
  {
    id: 'mucha-panels',
    kind: 'deck',
    row: 'vintage',
    label: 'Mucha’s Muses',
    shortLabel: 'Mucha 1900',
    subtitle: 'Oracle · art nouveau',
    dimensionsMm: { width: 70, height: 126, depth: 17 },
    thumbUrl: '/cards/decks/mucha-panels/back-v1.webp',
    edgeColor: '#6b5530',
    shopId: null,
  },
  {
    id: 'beardsley-line',
    kind: 'deck',
    row: 'vintage',
    label: 'Beardsley’s Masquerade',
    shortLabel: 'Beardsley',
    subtitle: 'Oracle · 1890s',
    dimensionsMm: { width: 70, height: 105, depth: 17 },
    thumbUrl: '/cards/decks/beardsley-line/back-v1.webp',
    edgeColor: '#111111',
    shopId: null,
  },
  {
    id: 'lambspring',
    kind: 'deck',
    row: 'vintage',
    label: 'The Book of Lambspring',
    shortLabel: 'Lambspring',
    subtitle: 'Oracle · 1678',
    dimensionsMm: { width: 72, height: 99, depth: 17 },
    thumbUrl: '/cards/decks/lambspring/back-v1.webp',
    edgeColor: '#5a4326',
    shopId: null,
  },
  {
    id: 'temple-flora',
    kind: 'deck',
    row: 'vintage',
    label: 'The Temple of Flora',
    shortLabel: 'Flora 1807',
    subtitle: 'Oracle · about 1800',
    dimensionsMm: { width: 72, height: 98, depth: 17 },
    thumbUrl: '/cards/decks/temple-flora/back-v1.webp',
    edgeColor: '#2f4038',
    shopId: null,
  },
  {
    id: 'grandville-flowers',
    kind: 'deck',
    row: 'vintage',
    label: 'Flowers Come to Life',
    shortLabel: 'Flowers 1847',
    subtitle: 'Oracle · 1847',
    dimensionsMm: { width: 70, height: 105, depth: 17 },
    thumbUrl: '/cards/decks/grandville-flowers/back-v1.webp',
    edgeColor: '#7a4a55',
    shopId: null,
  },
  {
    id: 'dulac-tales',
    kind: 'deck',
    row: 'vintage',
    label: 'Dulac’s Tales',
    shortLabel: 'Dulac',
    subtitle: 'Oracle · 1909 to 1916',
    dimensionsMm: { width: 72, height: 98, depth: 17 },
    thumbUrl: '/cards/decks/dulac-tales/back-v1.webp',
    edgeColor: '#1f2a55',
    shopId: null,
  },
  {
    id: 'rackham-tales',
    kind: 'deck',
    row: 'vintage',
    label: 'Rackham’s Storybook',
    shortLabel: 'Rackham',
    subtitle: 'Fables and tales · Oracle',
    dimensionsMm: { width: 72, height: 101, depth: 17 },
    thumbUrl: '/cards/decks/rackham-tales/back-v1.webp',
    edgeColor: '#22301f',
    shopId: null,
  },
  {
    id: 'cellarius-harmonia',
    kind: 'deck',
    row: 'vintage',
    label: 'The Celestial Atlas',
    shortLabel: 'Atlas',
    subtitle: 'Star atlas · Oracle',
    dimensionsMm: { width: 105, height: 88, depth: 17 },
    thumbUrl: '/cards/decks/cellarius-harmonia/back-v1.webp',
    edgeColor: '#19233f',
    shopId: null,
  },
  {
    id: 'atalanta-fugiens',
    kind: 'deck',
    row: 'vintage',
    label: 'Atalanta Fleeing',
    shortLabel: 'Atalanta',
    subtitle: 'Alchemy emblems · Oracle',
    dimensionsMm: { width: 90, height: 90, depth: 17 },
    thumbUrl: '/cards/decks/atalanta-fugiens/back-v1.webp',
    edgeColor: '#4a2a1c',
    shopId: null,
  },
  {
    id: 'geomancy',
    kind: 'deck',
    row: 'vintage',
    label: 'Geomancy',
    shortLabel: 'Geomancy',
    subtitle: 'Oracle · 16 figures',
    dimensionsMm: { width: 70, height: 112, depth: 17 },
    thumbUrl: '/cards/decks/geomancy/back-v1.webp',
    edgeColor: '#60402a',
    shopId: null,
  },
  {
    id: 'koson-animals',
    kind: 'deck',
    row: 'vintage',
    label: 'Koson’s Creatures',
    shortLabel: 'Koson 1900s',
    subtitle: 'Oracle · early 1900s',
    dimensionsMm: { width: 62, height: 118, depth: 17 },
    thumbUrl: '/cards/decks/koson-animals/back-v1.webp',
    edgeColor: '#3d4650',
    shopId: null,
  },
  {
    id: 'hokusai-fuji',
    kind: 'deck',
    row: 'vintage',
    label: 'Views of Mount Fuji',
    shortLabel: 'Fuji 1830',
    subtitle: 'Oracle · about 1830',
    dimensionsMm: { width: 104, height: 70, depth: 17 },
    thumbUrl: '/cards/decks/hokusai-fuji/back-v1.webp',
    edgeColor: '#1f3a5f',
    shopId: null,
  },
  {
    id: 'yoshitoshi-ghosts',
    kind: 'deck',
    row: 'vintage',
    label: 'Thirty-Six Ghosts',
    shortLabel: 'Ghosts 1892',
    subtitle: 'Oracle · 1889–1892',
    dimensionsMm: { width: 70, height: 104, depth: 17 },
    thumbUrl: '/cards/decks/yoshitoshi-ghosts/back-v1.webp',
    edgeColor: '#1d1a1d',
    shopId: null,
  },
  {
    id: 'redoute-roses',
    kind: 'deck',
    row: 'vintage',
    label: 'Les Roses',
    shortLabel: 'Roses 1824',
    subtitle: 'Oracle · 1817–1824',
    dimensionsMm: { width: 70, height: 98, depth: 16 },
    thumbUrl: '/cards/decks/redoute-roses/back-v1.webp',
    edgeColor: '#6b2f3d',
    shopId: null,
  },
  {
    id: 'audubon-birds',
    kind: 'deck',
    row: 'vintage',
    label: 'Birds of America',
    shortLabel: 'Birds 1838',
    subtitle: 'Oracle · 1827–1838',
    dimensionsMm: { width: 70, height: 104, depth: 18 },
    thumbUrl: '/cards/decks/audubon-birds/back-v1.webp',
    edgeColor: '#4a5a3a',
    shopId: null,
  },
  {
    id: 'merian-insects',
    kind: 'deck',
    row: 'vintage',
    label: 'Metamorphosis',
    shortLabel: 'Merian 1705',
    subtitle: 'Oracle · 1705',
    dimensionsMm: { width: 72, height: 99, depth: 15 },
    thumbUrl: '/cards/decks/merian-insects/back-v1.webp',
    edgeColor: '#5a4a2a',
    shopId: null,
  },
  {
    id: 'dore-comedy',
    kind: 'deck',
    row: 'vintage',
    label: 'The Divine Comedy',
    shortLabel: 'Doré 1860s',
    subtitle: 'Oracle · 1861–1868',
    dimensionsMm: { width: 72, height: 98, depth: 17 },
    thumbUrl: '/cards/decks/dore-comedy/back-v1.webp',
    edgeColor: '#222222',
    shopId: null,
  },
  {
    id: 'visconti-sforza',
    kind: 'deck',
    row: 'vintage',
    label: 'Visconti-Sforza',
    shortLabel: 'Visconti 1450',
    subtitle: 'Milan · about 1450',
    dimensionsMm: { width: 87, height: 173, depth: 22 },
    thumbUrl: '/cards/decks/visconti-sforza/back-v1.webp',
    edgeColor: '#8a6a22',
    shopId: null,
  },
  {
    id: 'cary-yale',
    kind: 'deck',
    row: 'vintage',
    label: 'Cary-Yale Visconti',
    shortLabel: 'Cary-Yale',
    subtitle: 'Milan · 1440s',
    dimensionsMm: { width: 90, height: 180, depth: 20 },
    thumbUrl: '/cards/decks/cary-yale/back-v1.webp',
    edgeColor: '#7a5a1c',
    shopId: null,
  },
  {
    id: 'iching',
    kind: 'deck',
    row: 'vintage',
    label: 'I Ching',
    shortLabel: 'I Ching',
    subtitle: 'China · 64 hexagrams',
    dimensionsMm: { width: 70, height: 112, depth: 32 },
    thumbUrl: '/cards/decks/iching/back-v1.webp',
    edgeColor: '#1d2a44',
    shopId: null,
  },
  {
    id: 'urania-mirror',
    kind: 'deck',
    row: 'vintage',
    label: 'Urania’s Mirror',
    shortLabel: 'Urania',
    subtitle: 'London · 1824',
    dimensionsMm: { width: 80, height: 120, depth: 14 },
    thumbUrl: '/cards/decks/urania-mirror/back-v1.webp',
    edgeColor: '#1b2748',
    shopId: null,
  },
  {
    id: 'mantegna-tarocchi',
    kind: 'deck',
    row: 'vintage',
    label: 'Mantegna Tarocchi',
    shortLabel: 'Mantegna',
    subtitle: 'Before 1467 · 50 engravings',
    dimensionsMm: { width: 70, height: 97.2222, depth: 17.5 },
    thumbUrl: '/cards/decks/mantegna-tarocchi/back.webp',
    edgeColor: '#d8c9a9',
    shopId: null,
  },
  {
    id: 'besancon-renault',
    kind: 'deck',
    row: 'vintage',
    label: 'Besançon Tarot',
    shortLabel: 'Besançon 1820',
    subtitle: '22 trumps · c. 1820–1830',
    dimensionsMm: { width: 62, height: 116, depth: 7.7 },
    thumbUrl: '/cards/decks/besancon-renault/back-v9.webp',
    edgeColor: '#d7c8a9',
    shopId: null,
  },
  {
    id: 'caraglio-gods',
    kind: 'deck',
    row: 'vintage',
    label: "Gods & Goddesses",
    shortLabel: "Gods 1526",
    subtitle: "1526 · 19 cards",
    dimensionsMm: { width: 57, height: 100, depth: 6.65 },
    thumbUrl: '/cards/decks/caraglio-gods/back-motif.webp',
    edgeColor: '#d8c9a9',
    shopId: null,
  },
  {
    id: 'egyptian-pantheon',
    kind: 'deck',
    row: 'vintage',
    label: "Egyptian Pantheon",
    shortLabel: "Egyptian Gods",
    subtitle: "1820s · 9 cards",
    dimensionsMm: { width: 73, height: 100, depth: 3.15 },
    thumbUrl: '/cards/decks/egyptian-pantheon/back-motif.webp',
    edgeColor: '#d8c9a9',
    shopId: null,
  },
  {
    id: 'yoshitoshi-moon',
    kind: 'deck',
    row: 'vintage',
    label: "One Hundred Aspects of the Moon",
    shortLabel: "Moon 1885",
    subtitle: "1885–1892 · 41 cards",
    dimensionsMm: { width: 70, height: 100, depth: 14.35 },
    thumbUrl: '/cards/decks/yoshitoshi-moon/back-vector-emblem5.webp',
    edgeColor: '#d8c9a9',
    shopId: null,
  },
  {
    id: 'aesop-fables',
    kind: 'deck',
    row: 'vintage',
    label: "Aesop’s Fables",
    shortLabel: "Aesop 1919",
    subtitle: "1919 · 50 cards",
    dimensionsMm: { width: 72, height: 100, depth: 17.5 },
    thumbUrl: '/cards/decks/aesop-fables/back-vector-emblem.webp',
    edgeColor: '#d8c9a9',
    shopId: null,
  },
  {
    id: 'bauer-folklore',
    kind: 'deck',
    row: 'vintage',
    label: "Among Gnomes & Trolls",
    shortLabel: "Forest Folklore",
    subtitle: "1907–1915 · 37 cards",
    dimensionsMm: { width: 82, height: 100, depth: 12.95 },
    thumbUrl: '/cards/decks/bauer-folklore/back-vector-emblem17.webp',
    edgeColor: '#d8c9a9',
    shopId: null,
  },
  // Row 2: Maple Wood Casting Boxes (~160 × 125 × 46 mm — 6.3 × 4.9 × 1.8 in),
  {
    id: 'intention-candle',
    kind: 'ritual',
    row: 'boxes',
    label: 'Intention Candle',
    shortLabel: 'Candle',
    subtitle: 'A quiet few minutes',
    dimensionsMm: { width: 90, height: 125, depth: 40 },
    thumbUrl: '/ritual/candle-thumb.svg',
    edgeColor: '#3a2a20',
    shopId: null,
  },
  {
    id: 'orrery',
    kind: 'ritual',
    row: 'boxes',
    label: 'The Orrery',
    shortLabel: 'Orrery',
    subtitle: 'Today’s sky',
    dimensionsMm: { width: 90, height: 125, depth: 90 },
    thumbUrl: '/sky/orrery-thumb.svg',
    edgeColor: '#3a2a18',
    shopId: null,
  },
  {
    id: 'iching-coins',
    kind: 'ritual',
    row: 'boxes',
    label: 'I Ching Coins',
    shortLabel: 'I Ching',
    subtitle: 'Three coins, six tosses',
    dimensionsMm: { width: 90, height: 125, depth: 30 },
    thumbUrl: '/ritual/coins-thumb.svg',
    edgeColor: '#3a2a20',
    shopId: null,
  },
  {
    id: 'arcane',
    kind: 'dice-box',
    row: 'boxes',
    label: 'Visions of the Arcane',
    shortLabel: 'Arcane Dice',
    subtitle: 'Maple wood box',
    dimensionsMm: { width: 160, height: 125, depth: 46 },
    accent: '#ecc865',
    woodTone: 'arcane',
    shopId: 'arcane',
  },
  {
    id: 'tarot',
    kind: 'dice-box',
    row: 'boxes',
    label: 'Tarot Dice',
    shortLabel: 'Tarot Dice',
    subtitle: 'Maple wood box',
    dimensionsMm: { width: 160, height: 125, depth: 46 },
    accent: '#ecc865',
    woodTone: 'tarot',
    shopId: 'tarot',
  },
  {
    id: 'zodiac',
    kind: 'dice-box',
    row: 'boxes',
    label: 'Zodiac Dice',
    shortLabel: 'Zodiac Dice',
    subtitle: 'Dyed maple wood',
    dimensionsMm: { width: 160, height: 125, depth: 46 },
    accent: '#c4b3ed',
    woodTone: 'zodiac',
    shopId: 'zodiac',
  },
];

export const TOOLS_BY_ID = Object.fromEntries(TABLE_TOOLS.map((t) => [t.id, t]));

export function getToolById(id) {
  return TOOLS_BY_ID[id] || null;
}

/**
 * Converts physical mm dimensions to 3D table world units.
 * Tarot stock (70×120 mm) -> 1.40 × 2.40 world units (0.02 units/mm);
 * Dice boxes (160×125×46 mm) -> 3.20 × 2.50 × 0.88 world units (true physical proportion).
 */
export function getToolWorldSize(tool) {
  if (!tool) return { w: 1.4, h: 2.4, d: 0.85 };
  const dm = tool.dimensionsMm || { width: 70, height: 120, depth: 28 };
  if (tool.kind === 'deck') {
    const h = Math.max(2.2, dm.height * 0.02);
    const w = h * (dm.width / dm.height);
    return { w, h, d: 0.9 };
  }
  // Dice box at true 0.02 units/mm scale
  return {
    w: dm.width * 0.02,
    h: dm.height * 0.02,
    d: Math.max(0.76, (dm.depth || 44) * 0.019),
  };
}

/**
 * First-visit default layout (when no saved state and no deep-link query params):
 * Pocket deck and Tarot Dice box sitting comfortably side-by-side near the top of the cloth.
 */
export function getDefaultTableTools() {
  return [
    { id: 'jtow-pocket', x: -1.75, y: 2.15 },
    { id: 'tarot', x: 0.75, y: 2.15 },
  ];
}

/**
 * Finds an open spot on the cloth that doesn't sit on top of tools already placed out.
 */
export function findOpenTableSpot(toolId, existingItems, area, outer) {
  const tool = getToolById(toolId);
  const sz = getToolWorldSize(tool);
  const A = area || { minX: -3.2, maxX: 3.2, minY: -3.4, maxY: 3.6 };
  const overlap = (x, y) => {
    let o = 0;
    for (const item of existingItems) {
      const osz = getToolWorldSize(getToolById(item.id));
      const ox = (sz.w + osz.w) * 0.5 + 0.25 - Math.abs(x - item.x);
      const oy = (sz.h + osz.h) * 0.5 + 0.25 - Math.abs(y - item.y);
      if (ox > 0 && oy > 0) o += ox * oy;
    }
    return o;
  };
  const x0 = A.minX + sz.w / 2, x1 = A.maxX - sz.w / 2;
  const y0 = A.minY + sz.h / 2, y1 = A.maxY - sz.h / 2;
  let best = null;
  // Top rows first, left to right: fills the visible cloth like setting things down
  for (let y = y1; y >= y0 - 1e-6; y -= 0.2) {
    for (let x = x0; x <= x1 + 1e-6; x += 0.2) {
      const o = overlap(x, y);
      if (o === 0) return { x, y };
      if (!best || o < best.o) best = { x, y, o };
    }
  }
  // Visible cloth is full: set it just past the edge (zoom out to see it), nearest free spot wins
  const W = outer || { minX: -13.5, maxX: 13.5, minY: -10.5, maxY: 8.5 };
  const cx = (A.minX + A.maxX) / 2, cy = (A.minY + A.maxY) / 2;
  let near = null;
  for (let y = W.maxY - sz.h / 2; y >= W.minY + sz.h / 2; y -= 0.25) {
    for (let x = W.minX + sz.w / 2; x <= W.maxX - sz.w / 2; x += 0.25) {
      if (overlap(x, y) > 0) continue;
      const d = Math.hypot(x - cx, (y - cy) * 1.4);
      if (!near || d < near.d) near = { x, y, d };
    }
  }
  if (near) return { x: near.x, y: near.y };
  return best ? { x: best.x, y: best.y } : { x: 0, y: 0 };
}

/** True while a tool is fresh enough to wear the drawer's "New" tag. */
export function isNewTool(tool, now = Date.now()) {
  if (!tool || !tool.addedOn) return false;
  const t = Date.parse(tool.addedOn);
  return Number.isFinite(t) && now - t < 45 * 86400000;
}
