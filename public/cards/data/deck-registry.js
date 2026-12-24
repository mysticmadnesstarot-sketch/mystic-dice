import { createPlaceholderTarotDeck } from './deck-tarot-78.js';

const DECKS_ROOT = new URL('../decks/', import.meta.url).href;

export const DECK_CATALOG = [
  {
    id: 'jtow-pocket',
    label: 'Oz & Wonderland Pocket',
    shortLabel: 'Oz & Wonderland Pocket',
    subtitle: 'Poker size · Linen',
    fullName: 'Journey to Oz & Wonderland · Pocket Edition (Poker Size)',
    manifestUrl: `${DECKS_ROOT}jtow-pocket/manifest.json`,
    baseUrl: `${DECKS_ROOT}jtow-pocket/`,
    thumbUrl: `${DECKS_ROOT}jtow-pocket/back.webp`,
    aspect: 63 / 88,
    edgeColor: '#1b1d1e',
  },
  {
    id: 'jtow-2e',
    label: 'Oz & Wonderland',
    shortLabel: 'Oz & Wonderland',
    subtitle: 'Tarot size · Rose-Gold Foil',
    fullName: 'Journey to Oz & Wonderland · 2nd Edition (Rose-Gold Foil)',
    manifestUrl: `${DECKS_ROOT}jtow-2e/manifest.json`,
    baseUrl: `${DECKS_ROOT}jtow-2e/`,
    thumbUrl: `${DECKS_ROOT}jtow-2e/back.webp`,
    aspect: 70 / 120,
    edgeColor: '#e2ad90',
  },
  {
    id: 'rws-1909',
    label: '1909 Tarot',
    shortLabel: '1909 Tarot',
    subtitle: 'Traditional · Public Domain',
    fullName: '1909 Traditional Tarot (Public Domain)',
    manifestUrl: `${DECKS_ROOT}rws-1909/manifest.json`,
    baseUrl: `${DECKS_ROOT}rws-1909/`,
    thumbUrl: `${DECKS_ROOT}rws-1909/back.webp`,
    aspect: 70 / 120,
    edgeColor: '#dfd2b4',
  },
  {
    id: 'marseille-dodal',
    label: 'Marseille Tarot',
    shortLabel: 'Marseille 1701',
    subtitle: 'Jean Dodal · c. 1701 · Public Domain',
    fullName: 'Tarot de Marseille · Jean Dodal (Public Domain)',
    manifestUrl: `${DECKS_ROOT}marseille-dodal/manifest.json`,
    baseUrl: `${DECKS_ROOT}marseille-dodal/`,
    thumbUrl: `${DECKS_ROOT}marseille-dodal/back.webp`,
    aspect: 62 / 113,
    edgeColor: '#e8dcc0',
  },
  {
    id: 'celestial-tiles',
    label: 'Celestial Tiles',
    shortLabel: 'Celestial',
    subtitle: 'Engraved maple wood tiles',
    fullName: 'Celestial Tiles · Mystic Madness Tarot Co.',
    manifestUrl: `${DECKS_ROOT}celestial-tiles/manifest.json`,
    baseUrl: `${DECKS_ROOT}celestial-tiles/`,
    thumbUrl: `${DECKS_ROOT}celestial-tiles/back.webp`,
    aspect: 25.4 / 34.9,
    edgeColor: '#c9925a',
  },
  {
    id: 'animal-arcana',
    label: 'Animal Arcana Tiles',
    shortLabel: 'Animal Arcana',
    subtitle: 'Engraved maple wood tiles',
    fullName: 'Animal Arcana Tiles · Mystic Madness Tarot Co.',
    manifestUrl: `${DECKS_ROOT}animal-arcana/manifest.json`,
    baseUrl: `${DECKS_ROOT}animal-arcana/`,
    thumbUrl: `${DECKS_ROOT}animal-arcana/back-v3.webp`,
    aspect: 25.4 / 34.9,
    edgeColor: '#c98f52',
  },
  {
    id: 'sola-busca',
    label: 'Sola Busca Tarot',
    shortLabel: 'Sola Busca 1491',
    subtitle: 'c. 1491 · Public Domain',
    fullName: 'Sola Busca Tarot (Public Domain)',
    manifestUrl: `${DECKS_ROOT}sola-busca/manifest.json`,
    baseUrl: `${DECKS_ROOT}sola-busca/`,
    thumbUrl: `${DECKS_ROOT}sola-busca/back.webp`,
    aspect: 55 / 97,
    edgeColor: '#e9dcc0',
  },
  {
    id: 'wirth-1889',
    label: 'Wirth Tarot',
    shortLabel: 'Wirth 1889',
    subtitle: '22 Major Arcana · Public Domain',
    fullName: 'Oswald Wirth Tarot, 1889 (Public Domain)',
    manifestUrl: `${DECKS_ROOT}wirth-1889/manifest.json`,
    baseUrl: `${DECKS_ROOT}wirth-1889/`,
    thumbUrl: `${DECKS_ROOT}wirth-1889/back-v4.webp`,
    aspect: 70 / 120,
    edgeColor: '#e9dfc6',
  },
  {
    id: 'papus-1909',
    label: 'Papus Tarot',
    shortLabel: 'Papus 1909',
    subtitle: '22 Major Arcana · Public Domain',
    fullName: 'Papus Tarot, 1909 (Public Domain)',
    manifestUrl: `${DECKS_ROOT}papus-1909/manifest.json`,
    baseUrl: `${DECKS_ROOT}papus-1909/`,
    thumbUrl: `${DECKS_ROOT}papus-1909/back-v3.webp`,
    aspect: 70 / 110,
    edgeColor: '#efe6cf',
  },
  {
    id: 'placeholder',
    label: 'Placeholder',
    shortLabel: 'Placeholder',
    subtitle: 'Procedural fallback',
    fullName: 'Mystic Madness Placeholder Tarot',
    manifestUrl: null,
    baseUrl: null,
    thumbUrl: null,
    aspect: 70 / 120,
    edgeColor: '#dfc99b',
    hiddenInDrawer: true,
  },
  {
    id: 'etteilla-i-1789',
    label: "Etteilla I: Livre de Thot",
    shortLabel: 'Etteilla 1789',
    subtitle: 'c. 1789 · Public Domain',
    fullName: "Etteilla I: Livre de Thot (Public Domain)",
    manifestUrl: `${DECKS_ROOT}etteilla-i-1789/manifest.json`,
    baseUrl: `${DECKS_ROOT}etteilla-i-1789/`,
    thumbUrl: `${DECKS_ROOT}etteilla-i-1789/back.webp`,
    aspect: 62 / 120,
    edgeColor: '#e6dcc4',
  },
  {
    id: 'etteilla-ii-1890',
    label: "Etteilla II: Livre de Thot",
    shortLabel: 'Etteilla 1890',
    subtitle: '1890 · Public Domain',
    fullName: "Etteilla II: Livre de Thot (Public Domain)",
    manifestUrl: `${DECKS_ROOT}etteilla-ii-1890/manifest.json`,
    baseUrl: `${DECKS_ROOT}etteilla-ii-1890/`,
    thumbUrl: `${DECKS_ROOT}etteilla-ii-1890/back.webp`,
    aspect: 78 / 127,
    edgeColor: '#e8dcb5',
  },
  {
    id: 'minchiate-baragioli',
    label: 'Minchiate Fiorentine',
    shortLabel: 'Minchiate',
    subtitle: '97 cards · c. 1860–1890',
    fullName: 'Minchiate Fiorentine (Baragioli, c. 1860–1890)',
    manifestUrl: `${DECKS_ROOT}minchiate-baragioli/manifest.json`,
    baseUrl: `${DECKS_ROOT}minchiate-baragioli/`,
    thumbUrl: `${DECKS_ROOT}minchiate-baragioli/back.webp`,
    aspect: 57 / 97,
    edgeColor: '#dfd1af',
  },
  {
    id: 'game-of-hope-1799',
    label: 'The Game of Hope',
    shortLabel: 'Game of Hope',
    subtitle: 'c. 1799 · 36 cards · Lenormand',
    fullName: 'The Game of Hope (Hechtel, c. 1799)',
    manifestUrl: `${DECKS_ROOT}game-of-hope-1799/manifest.json`,
    baseUrl: `${DECKS_ROOT}game-of-hope-1799/`,
    thumbUrl: `${DECKS_ROOT}game-of-hope-1799/back-v2.webp`,
    aspect: 58 / 80,
    edgeColor: '#d9caa6',
  },
  {
    id: 'hofamterspiel-1455',
    label: 'Courtly Household Cards',
    shortLabel: 'Courts 1455',
    subtitle: 'c. 1455 · 48 cards · four courts',
    fullName: 'Courtly Household Cards (Hofämterspiel, c. 1455)',
    manifestUrl: `${DECKS_ROOT}hofamterspiel-1455/manifest.json`,
    baseUrl: `${DECKS_ROOT}hofamterspiel-1455/`,
    thumbUrl: `${DECKS_ROOT}hofamterspiel-1455/back-silhouette.webp`,
    aspect: 500 / 692,
    edgeColor: '#d8c49a',
  },
  {
    id: 'cloisters-1475',
    label: 'Cloisters Playing Cards',
    shortLabel: 'Cloisters 1475',
    subtitle: 'c. 1475 · 52 cards · hunting suits',
    fullName: 'The Cloisters Playing Cards (South Netherlandish, c. 1475)',
    manifestUrl: `${DECKS_ROOT}cloisters-1475/manifest.json`,
    baseUrl: `${DECKS_ROOT}cloisters-1475/`,
    thumbUrl: `${DECKS_ROOT}cloisters-1475/back-silhouette.webp`,
    aspect: 500 / 940,
    edgeColor: '#d9c7a3',
  },
  {
    id: 'besancon-renault',
    label: 'Besançon Tarot',
    shortLabel: 'Besançon 1820',
    subtitle: '22 trumps · c. 1820–1830',
    fullName: 'Besançon Tarot (Renault, c. 1820–1830)',
    manifestUrl: `${DECKS_ROOT}besancon-renault/manifest.json`,
    baseUrl: `${DECKS_ROOT}besancon-renault/`,
    thumbUrl: `${DECKS_ROOT}besancon-renault/back.webp`,
    aspect: 62 / 116,
    edgeColor: '#d7c8a9',
  },
  {
    id: 'mantegna-tarocchi',
    label: 'Mantegna Tarocchi',
    shortLabel: 'Mantegna',
    subtitle: 'Before 1467 · 50 engravings',
    fullName: 'Mantegna Tarocchi (E-series, before 1467)',
    manifestUrl: `${DECKS_ROOT}mantegna-tarocchi/manifest.json`,
    baseUrl: `${DECKS_ROOT}mantegna-tarocchi/`,
    thumbUrl: `${DECKS_ROOT}mantegna-tarocchi/back.webp`,
    aspect: 72 / 100,
    edgeColor: '#d8c9a9',
  },
  {
    id: 'caraglio-gods',
    label: "Gods & Goddesses",
    shortLabel: "Gods 1526",
    subtitle: "1526 · 19 cards",
    fullName: "Gods & Goddesses · 1526",
    manifestUrl: `${DECKS_ROOT}caraglio-gods/manifest.json`,
    baseUrl: `${DECKS_ROOT}caraglio-gods/`,
    thumbUrl: `${DECKS_ROOT}caraglio-gods/back-motif.webp`,
    aspect: 57 / 100,
    edgeColor: '#d8c9a9',
  },
  {
    id: 'egyptian-pantheon',
    label: "Egyptian Pantheon",
    shortLabel: "Egyptian Gods",
    subtitle: "1820s · 9 cards",
    fullName: "Egyptian Pantheon · 1820s",
    manifestUrl: `${DECKS_ROOT}egyptian-pantheon/manifest.json`,
    baseUrl: `${DECKS_ROOT}egyptian-pantheon/`,
    thumbUrl: `${DECKS_ROOT}egyptian-pantheon/back-motif.webp`,
    aspect: 73 / 100,
    edgeColor: '#d8c9a9',
  },
  {
    id: 'yoshitoshi-moon',
    label: "One Hundred Aspects of the Moon",
    shortLabel: "Moon 1885",
    subtitle: "1885–1892 · 41 cards",
    fullName: "One Hundred Aspects of the Moon · 1885–1892",
    manifestUrl: `${DECKS_ROOT}yoshitoshi-moon/manifest.json?v=moonback5`,
    baseUrl: `${DECKS_ROOT}yoshitoshi-moon/`,
    thumbUrl: `${DECKS_ROOT}yoshitoshi-moon/back-vector-emblem5.webp`,
    aspect: 70 / 100,
    edgeColor: '#d8c9a9',
  },
  {
    id: 'aesop-fables',
    label: "Aesop’s Fables",
    shortLabel: "Aesop 1919",
    subtitle: "1919 · 50 cards",
    fullName: "Aesop’s Fables · 1919",
    manifestUrl: `${DECKS_ROOT}aesop-fables/manifest.json?v=story2`,
    baseUrl: `${DECKS_ROOT}aesop-fables/`,
    thumbUrl: `${DECKS_ROOT}aesop-fables/back-vector-emblem.webp`,
    aspect: 72 / 100,
    edgeColor: '#d8c9a9',
  },
  {
    id: 'bauer-folklore',
    label: "Among Gnomes & Trolls",
    shortLabel: "Forest Folklore",
    subtitle: "1907–1915 · 37 cards",
    fullName: "Among Gnomes & Trolls · 1907–1915",
    manifestUrl: `${DECKS_ROOT}bauer-folklore/manifest.json?v=diamond2`,
    baseUrl: `${DECKS_ROOT}bauer-folklore/`,
    thumbUrl: `${DECKS_ROOT}bauer-folklore/back-vector-emblem17.webp`,
    aspect: 82 / 100,
    edgeColor: '#d8c9a9',
  },
  {
    id: 'etteilla-iii-1865',
    label: "Etteilla III: Oracle des Dames",
    shortLabel: 'Etteilla 1865',
    subtitle: 'c. 1865 · Public Domain',
    fullName: "Etteilla III: Oracle des Dames (Public Domain)",
    manifestUrl: `${DECKS_ROOT}etteilla-iii-1865/manifest.json`,
    baseUrl: `${DECKS_ROOT}etteilla-iii-1865/`,
    thumbUrl: `${DECKS_ROOT}etteilla-iii-1865/back.webp`,
    aspect: 64 / 128,
    edgeColor: '#e9d9bf',
  },
];

function hexToRgbNorm(hex, fallback = [0.87, 0.79, 0.61]) {
  if (typeof hex !== 'string') return fallback;
  const clean = hex.trim().replace(/^#/, '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return fallback;
  return [
    parseInt(clean.slice(0, 2), 16) / 255,
    parseInt(clean.slice(2, 4), 16) / 255,
    parseInt(clean.slice(4, 6), 16) / 255,
  ];
}

function resolveRelative(baseUrl, relPath) {
  if (!relPath) return null;
  if (/^https?:\/\//i.test(relPath) || relPath.startsWith('./') || relPath.startsWith('/')) {
    return relPath;
  }
  return `${baseUrl}${relPath}`;
}

export async function loadDeckManifest(deckId = 'jtow-pocket') {
  const entry = DECK_CATALOG.find((d) => d.id === deckId) || DECK_CATALOG[DECK_CATALOG.length - 1];

  if (!entry.manifestUrl) {
    const manifest = createPlaceholderTarotDeck();
    return {
      ...manifest,
      backImageUrl: null,
      backFoilUrl: null,
      backSpotUvUrl: null,
      foilConfig: null,
      edgeRgb: [0.87, 0.79, 0.61],
    };
  }

  const resp = await fetch(entry.manifestUrl);
  if (!resp.ok) {
    throw new Error(`Failed to load deck manifest (${resp.status}): ${entry.manifestUrl}`);
  }
  const raw = await resp.json();
  const baseUrl = entry.baseUrl || './';

  const foilConfig = raw.foil
    ? {
        colorRgb: hexToRgbNorm(raw.foil.color, [0.95, 0.75, 0.63]),
        shadowRgb: hexToRgbNorm(raw.foil.shadow, [0.48, 0.29, 0.20]),
        highlightRgb: hexToRgbNorm(raw.foil.highlight, [1.0, 0.96, 0.92]),
        intensity: typeof raw.foil.intensity === 'number' ? raw.foil.intensity : 1.0,
      }
    : null;

  return {
    ...raw,
    backImageUrl: raw.back && raw.back.image ? resolveRelative(baseUrl, raw.back.image) : null,
    backFoilUrl: raw.back && raw.back.foil ? resolveRelative(baseUrl, raw.back.foil) : null,
    backSpotUvUrl: raw.back && raw.back.spotUv ? resolveRelative(baseUrl, raw.back.spotUv) : null,
    foilConfig,
    edgeRgb: hexToRgbNorm(raw.edgeColor, [0.87, 0.82, 0.70]),
    cards: (raw.cards || []).map((c) => ({
      ...c,
      imageUrl: c.image ? resolveRelative(baseUrl, c.image) : null,
      backUrl: c.back ? resolveRelative(baseUrl, c.back) : null,
      foilUrl: c.foil ? resolveRelative(baseUrl, c.foil) : null,
    })),
  };
}
