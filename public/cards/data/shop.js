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
  candle: {
    title: 'Intention Candles',
    sub: 'Soy beeswax tapers rolled in herbs',
    href: U('handcrafted-intention-candles-soy-beeswax-tapers-herb-infused-1'),
    img: IMG('1790810718806-KWX6695NBM3SEUNUNEK9/https%3A%2F%2Fi.etsystatic.com%2F48336745%2Fr%2Fil%2F210438%2F7697912248%2Fil_fullxfull.7697912248_1xlu.jpg'),
  },
  celestial: {
    title: 'Celestial Divination Tiles',
    sub: '33 engraved maple wood tiles',
    href: U('celestial-tile-set-astrology-gift-wooden-tarot-deck-zodiac-divination-kit-moon-phase-reading-oracle-tiles-witchy-gift-33-wood-tiles-1'),
    img: IMG('1790810666305-3X62Z057ISAT72H2VVRH/https%3A%2F%2Fi.etsystatic.com%2F48336745%2Fr%2Fil%2Fb2372d%2F8580716342%2Fil_fullxfull.8580716342_cxzc.jpg'),
  },
};

// Deck id -> the deck's own listing (gallery first) and the other items after it.
// gallery: listing photos, stored with the deck so they load fast (decks/<id>/shop/...).
const OZ_GALLERY = ['/cards/decks/jtow-pocket/shop/1.webp', '/cards/decks/jtow-pocket/shop/2.webp', '/cards/decks/jtow-pocket/shop/3.webp', '/cards/decks/jtow-pocket/shop/4.webp', '/cards/decks/jtow-pocket/shop/5.webp', '/cards/decks/jtow-pocket/shop/6.webp'];
const AA_GALLERY = [1, 2, 3, 4, 5].map((n) => `/cards/decks/animal-arcana/shop/${n}.webp`);
const CE_GALLERY = [1, 2, 3, 4, 5, 6].map((n) => `/cards/decks/celestial-tiles/shop/${n}.webp`);
// Listing photos, served by the shop itself: candles, both kinds, the studio, then the holder add-on
const CANDLE_GALLERY = [
  'https://images.squarespace-cdn.com/content/v1/64f139ef2b888e1779ff8ee0/1790810718806-KWX6695NBM3SEUNUNEK9/https%3A%2F%2Fi.etsystatic.com%2F48336745%2Fr%2Fil%2F210438%2F7697912248%2Fil_fullxfull.7697912248_1xlu.jpg?format=750w',
  'https://images.squarespace-cdn.com/content/v1/64f139ef2b888e1779ff8ee0/1790810721550-9NIJB7K8WF5HA1D0WA6S/https%3A%2F%2Fi.etsystatic.com%2F48336745%2Fr%2Fil%2Fadb25f%2F7697908804%2Fil_fullxfull.7697908804_dpl4.jpg?format=750w',
  'https://images.squarespace-cdn.com/content/v1/64f139ef2b888e1779ff8ee0/1790810724237-SZUJKL9SZOERT3OOVJJL/https%3A%2F%2Fi.etsystatic.com%2F48336745%2Fr%2Fil%2Fc35310%2F7697910870%2Fil_fullxfull.7697910870_6lfs.jpg?format=750w',
  'https://images.squarespace-cdn.com/content/v1/64f139ef2b888e1779ff8ee0/1790810727004-WNYWBT83T8CMNJVQAY66/https%3A%2F%2Fi.etsystatic.com%2F48336745%2Fr%2Fil%2F4c0a4c%2F7745858289%2Fil_fullxfull.7745858289_p9uw.jpg?format=750w',
  'https://images.squarespace-cdn.com/content/v1/64f139ef2b888e1779ff8ee0/1790810720116-CRJV9DOBU4FRNSCNJBO7/https%3A%2F%2Fi.etsystatic.com%2F48336745%2Fr%2Fil%2Fa9851b%2F6424574767%2Fil_fullxfull.6424574767_qwi0.jpg?format=750w',
  'https://images.squarespace-cdn.com/content/v1/64f139ef2b888e1779ff8ee0/1790810728431-6B9S3WJBD4TNSWN23CLO/https%3A%2F%2Fi.etsystatic.com%2F48336745%2Fr%2Fil%2F5196bb%2F6459585435%2Fil_fullxfull.6459585435_2ocq.jpg?format=750w',
  'https://images.squarespace-cdn.com/content/v1/64f139ef2b888e1779ff8ee0/5bfc4092-21e3-4078-acc7-8fb0484d0355/Holder-Dual.png?format=750w',
];
const DECK_SHOP = {
  'intention-candle': { product: 'candle', head: 'Hold the real candle', gallery: CANDLE_GALLERY, more: ['ozPocket', 'tarotDice', 'animal', 'celestial', 'arcane'] },
  'celestial-tiles': { product: 'celestial', gallery: CE_GALLERY, more: ['animal', 'tarotDice', 'arcane', 'ozPocket'] },
  'animal-arcana': { product: 'animal', gallery: AA_GALLERY, more: ['celestial', 'tarotDice', 'arcane', 'ozPocket'] },
  'jtow-pocket': { product: 'ozPocket', gallery: OZ_GALLERY, more: ['tarotDice', 'animal', 'celestial', 'arcane'] },
  'jtow-2e': { product: 'ozPocket', gallery: OZ_GALLERY, more: ['tarotDice', 'animal', 'celestial', 'arcane'] },
};
const DEFAULT_SHOP = { product: null, gallery: [], more: ['ozPocket', 'tarotDice', 'animal', 'celestial', 'arcane'] };

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const card = (p) =>
  `<a class="ds-card" href="${esc(p.href)}" target="_blank" rel="noopener"><img src="${esc(p.img)}" alt="" loading="lazy" onerror="this.style.visibility='hidden'"><b>${esc(p.title)}</b><span>${esc(p.sub)}</span></a>`;

export function renderDeckShop(el, deckId, baseUrl = '') {
  if (!el) return;
  const cfg = DECK_SHOP[deckId] || DEFAULT_SHOP;
  const p = cfg.product && PRODUCTS[cfg.product];
  let html = '';
  if (p) {
    const shots = cfg.gallery.map((g) => (/^(\/|https:)/.test(g) ? g : baseUrl + g));
    html +=
      `<div class="ds-head"><h3>${cfg.head || 'Hold the real deck'}</h3></div>` +
      `<div class="ds-row ds-gallery">` +
      card(p) +
      shots.map((src, i) => `<a class="ds-shot" href="${esc(p.href)}" target="_blank" rel="noopener" aria-label="${esc(p.title)} photo ${i + 1}"><img src="${esc(src)}" alt="" loading="lazy" onerror="this.parentNode.remove()"></a>`).join('') +
      `<div class="ds-more-label">More from our shop</div>` +
      cfg.more.map((k) => PRODUCTS[k]).filter(Boolean).map(card).join('') +
      `</div>`;
  } else {
    html += `<div class="ds-head"><h3>From our studio</h3></div><div class="ds-row">` + cfg.more.map((k) => PRODUCTS[k]).filter(Boolean).map(card).join('') + `</div>`;
  }
  el.innerHTML = html;
  el.hidden = false;
}
