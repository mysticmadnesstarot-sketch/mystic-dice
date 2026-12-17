// Products shown at the bottom of the card Meaning and Reading sheets.
// Each deck lists its own product first; everything else follows.
const U = (path) => `https://www.mysticmadnesstarot.com/shop/p/${path}?utm_source=cards&utm_medium=app`;
const IMG = (path) => `https://images.squarespace-cdn.com/content/v1/64f139ef2b888e1779ff8ee0/${path}?format=500w`;

export const PRODUCTS = {
  ozPocket: {
    title: 'Journey to Oz & Wonderland Tarot',
    sub: 'Our original art deck, pocket edition',
    href: U('journey-to-oz-wonderland-tarot-deck-pocket-edition-1'),
    img: IMG('1790810689322-5QL2YZCMQSERUP908MUJ/https%3A%2F%2Fi.etsystatic.com%2F48336745%2Fr%2Fil%2F064487%2F7781734654%2Fil_fullxfull.7781734654_s9jw.jpg'),
  },
  tarotDice: {
    title: 'Tarot Dice Box Set',
    sub: 'The whole tarot, cast in one throw',
    href: U('tarot-dice-box-set'),
    img: IMG('3b00bce5-d1c8-489d-8282-1acb21389162/ListingImage+2.jpeg'),
  },
  arcane: {
    title: 'Visions of the Arcane Dice Box Set',
    sub: 'Engraved divination dice and box',
    href: U('arcane-divination-dice-set-handcrafted-wooden-oracle-dice-1'),
    img: IMG('1790810639078-SV8EWWYG4M4AP63KFX07/https%3A%2F%2Fi.etsystatic.com%2F48336745%2Fr%2Fil%2Ffe90b4%2F8607043235%2Fil_fullxfull.8607043235_phnu.jpg'),
  },
  animal: {
    title: 'Animal Arcana Tarot Tiles',
    sub: 'The Major Arcana in maple wood',
    href: U('wooden-tarot-cards-set-engraved-major-arcana-22-pieces-handmade-animal-arcana-1'),
    img: IMG('1790810655677-NP2F05YRK5GNSP2L5CE1/https%3A%2F%2Fi.etsystatic.com%2F48336745%2Fr%2Fil%2F59fcd0%2F8580241656%2Fil_fullxfull.8580241656_fgtl.jpg'),
  },
  celestial: {
    title: 'Celestial Divination Tiles',
    sub: '33 engraved maple wood tiles',
    href: U('celestial-tile-set-astrology-gift-wooden-tarot-deck-zodiac-divination-kit-moon-phase-reading-oracle-tiles-witchy-gift-33-wood-tiles-1'),
    img: IMG('1790810666305-3X62Z057ISAT72H2VVRH/https%3A%2F%2Fi.etsystatic.com%2F48336745%2Fr%2Fil%2Fb2372d%2F8580716342%2Fil_fullxfull.8580716342_cxzc.jpg'),
  },
};

// Deck id -> [heading, ordered product keys]
const DECK_SHOP = {
  'jtow-pocket': ['Hold the real deck', ['ozPocket', 'tarotDice', 'animal', 'celestial', 'arcane']],
  'jtow-2e': ['Hold the real deck', ['ozPocket', 'tarotDice', 'animal', 'celestial', 'arcane']],
};
const DEFAULT_SHOP = ['From our studio', ['ozPocket', 'tarotDice', 'animal', 'celestial', 'arcane']];

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export function renderDeckShop(el, deckId) {
  if (!el) return;
  const [heading, keys] = DECK_SHOP[deckId] || DEFAULT_SHOP;
  el.innerHTML =
    `<h3>${esc(heading)}</h3><div class="ds-row">` +
    keys
      .map((k) => PRODUCTS[k])
      .filter(Boolean)
      .map(
        (p) =>
          `<a class="ds-card" href="${esc(p.href)}" target="_blank" rel="noopener"><img src="${esc(p.img)}" alt="" loading="lazy" onerror="this.style.visibility='hidden'"><b>${esc(p.title)}</b><span>${esc(p.sub)}</span></a>`
      )
      .join('') +
    '</div>';
  el.hidden = false;
}
