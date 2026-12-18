import { DECK_CATALOG } from '../cards/data/deck-registry.js?v=60';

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
    id: 'rws-1909',
    kind: 'deck',
    row: 'decks',
    label: '1909 Tarot',
    shortLabel: '1909 Tarot',
    subtitle: 'Tarot · Classic',
    dimensionsMm: { width: 70, height: 120, depth: 28 },
    thumbUrl: DECKS_BY_ID['rws-1909'] ? DECKS_BY_ID['rws-1909'].thumbUrl : '/cards/decks/rws-1909/back.webp',
    edgeColor: '#e4d5b7',
    shopId: null,
  },
  // Row 2: Maple Wood Casting Boxes (~160 × 125 × 46 mm — 6.3 × 4.9 × 1.8 in)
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
    { id: 'jtow-pocket', x: -1.65, y: 2.05 },
    { id: 'tarot', x: 1.32, y: 2.05 },
  ];
}

/**
 * Finds an open spot on the cloth that doesn't sit on top of tools already placed out.
 */
export function findOpenTableSpot(toolId, existingItems) {
  const tool = getToolById(toolId);
  const sz = getToolWorldSize(tool);
  const candidates =
    tool && tool.kind === 'dice-box'
      ? [
          { x: 1.32, y: 2.05 },
          { x: -1.55, y: 2.05 },
          { x: 0.0, y: 2.15 },
          { x: 1.55, y: -1.05 },
          { x: -1.55, y: -1.05 },
          { x: 0.0, y: -1.2 },
          { x: 2.45, y: 0.45 },
          { x: -2.45, y: 0.45 },
        ]
      : [
          { x: -1.65, y: 2.05 },
          { x: 0.0, y: 2.25 },
          { x: 1.65, y: 2.05 },
          { x: -2.55, y: 0.35 },
          { x: 2.55, y: 0.35 },
          { x: -1.65, y: -1.35 },
          { x: 1.65, y: -1.35 },
          { x: 0.0, y: -1.35 },
        ];

  for (const cand of candidates) {
    let collides = false;
    for (const item of existingItems) {
      const other = getToolById(item.id);
      const osz = getToolWorldSize(other);
      const minDx = (sz.w + osz.w) * 0.5 + 0.35;
      const minDy = (sz.h + osz.h) * 0.5 + 0.35;
      if (Math.abs(cand.x - item.x) < minDx && Math.abs(cand.y - item.y) < minDy) {
        collides = true;
        break;
      }
    }
    if (!collides) return cand;
  }

  // Fallback spiral offset if the table is crowded
  const n = existingItems.length;
  const angle = n * 1.45;
  return {
    x: Math.max(-2.7, Math.min(2.7, Math.cos(angle) * 2.1)),
    y: Math.max(-2.1, Math.min(2.4, Math.sin(angle) * 1.6 + 0.4)),
  };
}
