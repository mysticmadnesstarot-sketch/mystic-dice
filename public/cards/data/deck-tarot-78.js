/**
 * Original placeholder 78-card Tarot deck manifest for Milestone 1.
 * Structured to stay independent of the card interaction engine so
 * alternative tarot or oracle decks can be swapped in cleanly later.
 */

const MAJOR_ARCANA = [
  { num: 0, roman: '0', slug: 'fool', name: 'The Fool', motif: 'sunburst' },
  { num: 1, roman: 'I', slug: 'magician', name: 'The Magician', motif: 'infinity' },
  { num: 2, roman: 'II', slug: 'high-priestess', name: 'The High Priestess', motif: 'crescent-pillars' },
  { num: 3, roman: 'III', slug: 'empress', name: 'The Empress', motif: 'venus-crown' },
  { num: 4, roman: 'IV', slug: 'emperor', name: 'The Emperor', motif: 'throne-square' },
  { num: 5, roman: 'V', slug: 'hierophant', name: 'The Hierophant', motif: 'crossed-keys' },
  { num: 6, roman: 'VI', slug: 'lovers', name: 'The Lovers', motif: 'twin-rings' },
  { num: 7, roman: 'VII', slug: 'chariot', name: 'The Chariot', motif: 'star-canopy' },
  { num: 8, roman: 'VIII', slug: 'strength', name: 'Strength', motif: 'solar-arc' },
  { num: 9, roman: 'IX', slug: 'hermit', name: 'The Hermit', motif: 'lantern' },
  { num: 10, roman: 'X', slug: 'wheel-of-fortune', name: 'Wheel of Fortune', motif: 'wheel' },
  { num: 11, roman: 'XI', slug: 'justice', name: 'Justice', motif: 'scales' },
  { num: 12, roman: 'XII', slug: 'hanged-man', name: 'The Hanged Man', motif: 'halo-triangle' },
  { num: 13, roman: 'XIII', slug: 'death', name: 'Death', motif: 'eclipse' },
  { num: 14, roman: 'XIV', slug: 'temperance', name: 'Temperance', motif: 'chalice-flow' },
  { num: 15, roman: 'XV', slug: 'devil', name: 'The Devil', motif: 'inverted-star' },
  { num: 16, roman: 'XVI', slug: 'tower', name: 'The Tower', motif: 'lightning-spire' },
  { num: 17, roman: 'XVII', slug: 'star', name: 'The Star', motif: 'eight-star' },
  { num: 18, roman: 'XVIII', slug: 'moon', name: 'The Moon', motif: 'moon-path' },
  { num: 19, roman: 'XIX', slug: 'sun', name: 'The Sun', motif: 'radiant-sun' },
  { num: 20, roman: 'XX', slug: 'judgement', name: 'Judgement', motif: 'rising-wings' },
  { num: 21, roman: 'XXI', slug: 'world', name: 'The World', motif: 'laurel-portal' },
];

const SUITS = [
  { id: 'wands', name: 'Wands', element: 'Fire', accent: '#c96f3b', secondary: '#f2b880' },
  { id: 'cups', name: 'Cups', element: 'Water', accent: '#3d7e9a', secondary: '#96cfe3' },
  { id: 'swords', name: 'Swords', element: 'Air', accent: '#6d7f99', secondary: '#c8d4e6' },
  { id: 'pentacles', name: 'Pentacles', element: 'Earth', accent: '#56855c', secondary: '#bdd6a8' },
];

const MINOR_RANKS = [
  { rank: 1, label: 'A', slug: 'ace', name: 'Ace' },
  { rank: 2, label: 'II', slug: 'two', name: 'Two' },
  { rank: 3, label: 'III', slug: 'three', name: 'Three' },
  { rank: 4, label: 'IV', slug: 'four', name: 'Four' },
  { rank: 5, label: 'V', slug: 'five', name: 'Five' },
  { rank: 6, label: 'VI', slug: 'six', name: 'Six' },
  { rank: 7, label: 'VII', slug: 'seven', name: 'Seven' },
  { rank: 8, label: 'VIII', slug: 'eight', name: 'Eight' },
  { rank: 9, label: 'IX', slug: 'nine', name: 'Nine' },
  { rank: 10, label: 'X', slug: 'ten', name: 'Ten' },
  { rank: 11, label: 'P', slug: 'page', name: 'Page', court: true },
  { rank: 12, label: 'Kn', slug: 'knight', name: 'Knight', court: true },
  { rank: 13, label: 'Q', slug: 'queen', name: 'Queen', court: true },
  { rank: 14, label: 'K', slug: 'king', name: 'King', court: true },
];

export function createPlaceholderTarotDeck() {
  const cards = [];

  for (const major of MAJOR_ARCANA) {
    const padded = String(major.num).padStart(2, '0');
    cards.push({
      id: `major-${padded}-${major.slug}`,
      arcana: 'major',
      suit: null,
      rank: major.num,
      shortLabel: major.roman,
      name: major.name,
      motif: major.motif,
      accent: '#b68b4c',
      secondary: '#e9cf97',
    });
  }

  for (const suit of SUITS) {
    for (const r of MINOR_RANKS) {
      const padded = String(r.rank).padStart(2, '0');
      cards.push({
        id: `${suit.id}-${padded}-${r.slug}`,
        arcana: 'minor',
        suit: suit.id,
        suitName: suit.name,
        rank: r.rank,
        court: Boolean(r.court),
        shortLabel: r.label,
        name: `${r.name} of ${suit.name}`,
        motif: suit.id,
        accent: suit.accent,
        secondary: suit.secondary,
      });
    }
  }

  return {
    id: 'mystic-madness-placeholder-tarot-78',
    name: 'Mystic Madness Placeholder Tarot',
    creator: 'Mystic Madness Tarot Co.',
    cardCount: cards.length,
    dimensionsMm: { width: 70, height: 120, thickness: 0.36 },
    artworkLicense: 'Original procedural placeholder artwork generated at runtime (no external assets).',
    cards,
  };
}
