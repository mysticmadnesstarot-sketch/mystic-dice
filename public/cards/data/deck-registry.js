import { createPlaceholderTarotDeck } from './deck-tarot-78.js';

export const DECK_CATALOG = [
  {
    id: 'jtow-2e',
    label: 'Journey to Oz & Wonderland',
    fullName: 'Journey to Oz & Wonderland · 2nd Edition (Rose-Gold Foil)',
    manifestUrl: './decks/jtow-2e/manifest.json',
    baseUrl: './decks/jtow-2e/',
  },
  {
    id: 'jtow-pocket',
    label: 'Oz & Wonderland Pocket',
    fullName: 'Journey to Oz & Wonderland · Pocket Edition (Poker Size)',
    manifestUrl: './decks/jtow-pocket/manifest.json',
    baseUrl: './decks/jtow-pocket/',
  },
  {
    id: 'rws-1909',
    label: '1909 Tarot',
    fullName: '1909 Traditional Tarot (Public Domain)',
    manifestUrl: './decks/rws-1909/manifest.json',
    baseUrl: './decks/rws-1909/',
  },
  {
    id: 'placeholder',
    label: 'Placeholder',
    fullName: 'Mystic Madness Placeholder Tarot',
    manifestUrl: null,
    baseUrl: null,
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
      foilUrl: c.foil ? resolveRelative(baseUrl, c.foil) : null,
    })),
  };
}
