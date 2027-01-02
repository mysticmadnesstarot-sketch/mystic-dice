// The sets that live in a bag rather than a stack: one pouch each on the table, cast by the handful.
export const BAGS = {
  'elder-futhark': { noun: 'runes', one: 'rune', name: 'Rune bag' },
  'celestial-tiles': { noun: 'tiles', one: 'tile', name: 'Celestial tile bag', label: '/cards/decks/celestial-tiles/bag-label.webp' },
  'animal-arcana': { noun: 'tiles', one: 'tile', name: 'Animal Arcana bag', label: '/cards/decks/animal-arcana/bag-label.webp' },
};
export const isBag = (id) => Object.hasOwn(BAGS, id);
