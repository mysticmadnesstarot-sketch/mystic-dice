import { TABLE_TOOLS, isNewTool } from './tools.js?v=422';
import { markTile, offerDeck, bundleList } from './paid-preview.js?v=91';
import { showDeckIntro } from './deck-intro.js?v=66';
import { DECK_CATALOG } from '../cards/data/deck-registry.js?v=316';
import { DrawerPreview, TAP_SLOP } from './drawer-preview.js?v=31';
import { DRAWER_PREVIEWS } from './drawer-preview-data.js?v=69';
import { PREVIEW_ASSETS } from './drawer-preview-assets.js?v=134';
import { readRecents } from './recents.js?v=119';
import { featuredDeck, dayKey, dayCard } from './daily.js?v=121';
import { readFavorites } from './favorites.js?v=2';
import { getDiceBoxCanvases } from './wood.js?v=98';

/**
 * The top drawer: Cards and Tools. Only their names switch between them. Sideways swipes are left to what is
 * inside: the journal turns its days with them, and the deck names slide along.
 * Cards opens first, with the day's pull and the featured deck over one long list of decks.
 *
 * Interactions:
 * - Tap the header drawer handle or pull down from the top header -> open drawer
 * - Tap scrim or tap handle -> close drawer (no swipe closes it)
 * - Tap an occupied tool cubby -> preview; tap again -> place on table
 * - Tap another cubby to preview it instead; tap outside the cubby to dismiss
 * - Drag downward off any deck tile -> drag a floating deck ghost straight onto the cloth
 * - Tap "Put away" on the active deck tile (or drag resting 3D deck upward into the top zone) -> put away
 */
// Decks that are not tarot. Everything else that is a deck files under Tarot; boxes, tile piles and the rest are Tools.
const ORACLE_IDS = new Set(['petit-sorcier', 'livre-du-destin', 'lenormand-reutlingen', 'lenormand-dondorf', 'petit-oracle', 'petit-etteilla', 'jeu-de-la-main', 'celestial-tiles', 'game-of-hope-1799', 'hofamterspiel-1455', 'cloisters-1475', 'haeckel-forms', 'splendor-solis', 'iching', 'urania-mirror', 'blake-job', 'hokusai-fuji', 'koson-animals', 'sascha-schneider', 'halloween-cards', 'thought-forms', 'spirit-photographs', 'fearsome-creatures', 'night-parade', 'dance-of-death', 'infernal-dictionary', 'seals-and-spirits', 'rackham-ink', 'blake-dante', 'hilma-af-klint', 'svyatki-oracle', 'harry-clarke', 'simeon-solomon', 'posada-street', 'aldrovandi-monsters', 'lilac-fairy', 'bloch-fishes', 'redoute-lilies', 'wonder-clock', 'bamberg-apocalypse', 'leiden-aratea', 'dore-bible', 'pairraud', 'lenormand-daveluy', 'prophets-sibyls', 'aztec-daysigns', 'tres-riches-heures', 'book-of-wonders', 'ravi-varma', 'tsakli', 'borbonicus', 'oracle-des-dames', 'ladies-oracle', 'minchiate', 'etteilla', 'grand-lenormand', 'sibylle-salons', 'falconnier-1896', 'french-bonne-aventure', 'elder-futhark', 'ogham', 'geomancy', 'atalanta-fugiens', 'cellarius-harmonia', 'rackham-tales', 'dulac-tales', 'grandville-flowers', 'temple-flora', 'lambspring', 'mucha-panels', 'hevelius-sky', 'kuniyoshi-heroes', 'hiroshige-provinces', 'yoshitoshi-ghosts', 'redoute-roses', 'audubon-birds', 'merian-insects', 'dore-comedy', 'mantegna-tarocchi', 'caraglio-gods',
  'egyptian-pantheon', 'yoshitoshi-moon', 'aesop-fables', 'bauer-folklore']);
// Shown where favorites go, to someone who hasn't starred a deck or tool yet.
const STARTER_IDS = ['jtow-pocket', 'rws-1909', 'tarot', 'intention-candle'];
const LENORMAND = new Set(['lenormand-daveluy', 'game-of-hope-1799', 'grand-lenormand', 'lenormand-reutlingen', 'lenormand-dondorf']);
const FORTUNE = new Set(['pairraud', 'french-bonne-aventure', 'sibylle-salons', 'etteilla', 'ladies-oracle', 'petit-sorcier', 'livre-du-destin', 'petit-oracle', 'petit-etteilla', 'jeu-de-la-main', 'oracle-des-dames', 'falconnier-1896']);
const MMTC = new Set(['jtow-pocket', 'jtow-2e']);
const isCard = item => item.kind === 'deck' && !item.pile;
const SKY_INSTRUMENTS = new Set(['orrery', 'astrolabe', 'volvelle']);
// Every tool/deck is in exactly one section; these are the headings and sticky pills in the unified drawer.
const isTarot = i => isCard(i) && (i.id === 'minchiate' || !ORACLE_IDS.has(i.id));
const isLenormand = i => isCard(i) && LENORMAND.has(i.id);
const isFortune = i => isCard(i) && FORTUNE.has(i.id);
const isOracle = i => isCard(i) && ORACLE_IDS.has(i.id) && i.id !== 'minchiate' && !LENORMAND.has(i.id) && !FORTUNE.has(i.id);
const isDiceBox = i => i.kind === 'dice-box';
const isCastingSet = i => Boolean(i.pile) || i.id === 'iching-coins';
const isSky = i => SKY_INSTRUMENTS.has(i.id);
const isCandle = i => i.kind === 'ritual' && !i.mat && !SKY_INSTRUMENTS.has(i.id) && i.id !== 'iching-coins';
const isMat = i => Boolean(i.mat);
const sectionKeywords = item => {
  if (isDiceBox(item)) return 'dice casting box';
  if (isCastingSet(item)) return 'tiles runes coins casting';
  if (isSky(item)) return 'astrology sky astronomy brass';
  if (isCandle(item)) return 'candle ritual flame';
  if (isMat(item)) return 'altar mat cloth';
  if (isTarot(item)) return 'tarot deck cards';
  if (isLenormand(item)) return 'lenormand deck cards';
  if (isFortune(item)) return 'fortune telling deck cards';
  return 'oracle deck cards';
};
// Years for decks whose name and subtitle do not give one.
const YEARS = { 'rws-1909': 1909, 'wirth-1889': 1889, 'papus-1909': 1909, 'minchiate-baragioli': 1860, 'cellarius-harmonia': 1660, 'atalanta-fugiens': 1617, 'grand-lenormand': 1845, etteilla: 1850, minchiate: 1850, 'rackham-tales': 1910, 'splendor-solis': 1582 };
// Search reads past accents, curly quotes and capitals, and knows a deck's full name and section too.
const plain = text => String(text).normalize('NFD').replace(/\p{M}/gu, '').replace(/[’‘]/g, "'").toLowerCase();
const FULL_NAMES = new Map(DECK_CATALOG.map(d => [d.id, d.fullName]));
const searchText = item => plain([item.label, item.shortLabel, item.subtitle, FULL_NAMES.get(item.id) || '', yearOf(item), sectionKeywords(item)].join(' '));
const yearOf = item => YEARS[item.id] || Number(`${item.shortLabel} ${item.subtitle}`.match(/1[4-9]\d\d|20[0-2]\d/)?.[0]) || 9999;
// On the shelf a deck reads name, then year, always in that order and always on two lines
const YEAR_AT_END = / (1[4-9]|20)\d\ds?$/;
const yearLine = item => item.shortLabel?.match(YEAR_AT_END)?.[0].trim() || (yearOf(item) < 9999 && !/\d{4}/.test(item.shortLabel) ? yearOf(item) : '');
const oursFirst = item => MMTC.has(item.id) ? 0 : yearOf(item);
const byYear = list => [...list].sort((a, b) => oursFirst(a) - oursFirst(b));
export const CATEGORIES = [['tools', 'Tools'], ['bundles', 'Bundles']];
// The tabs people had before, and where those things are now
const MOVED = { today: 'tools', sky: 'tools', other: 'tools', cards: 'tools' };
// How much larger than shelf scale the two showcase pieces stand.
const SHOWCASE = 1;
export const categoryOf = item => item.kind !== 'deck' || item.pile ? 'tools' : 'cards';

const widthMm = item => (item.kind === 'deck' ? 70 : item.kind === 'ritual' ? item.dimensionsMm.width : 160);

/** Packs items into rows without exceeding count or physical width limits. */
function fitItems(list, most, roomMm) {
  const rows = [];
  let row = [], used = 0;
  for (const item of list) {
    if (row.length && (row.length >= most || used + widthMm(item) > roomMm)) { rows.push(row); row = []; used = 0; }
    row.push(item);
    used += widthMm(item);
  }
  if (row.length) rows.push(row);
  return rows;
}

/** One unified Tools drawer page (with Bundles as an optional second page when active). */
export function planShelf(items, { recentIds = [], todayId = null, desktop = false, favoriteIds = [], bundles = [] } = {}) {
  const byId = new Map(items.map(item => [item.id, item]));
  const fitCards = list => fitItems(list, desktop ? 7 : 5, desktop ? 620 : 440);
  const fitTools = list => fitItems(list, 5, desktop ? 620 : 480);
  const sections = [
    { name: 'Tarot', id: 'tarot', pureCards: true, items: byYear(items.filter(isTarot)), rows: fitCards(byYear(items.filter(isTarot))) },
    { name: 'Dice & Casting', id: 'dice', pureCards: false, items: [...items.filter(isDiceBox), ...items.filter(isCastingSet)], rows: [...fitTools(items.filter(isDiceBox)), ...fitTools(items.filter(isCastingSet))] },
    { name: 'Ritual', id: 'ritual', pureCards: false, items: items.filter(isCandle), rows: fitTools(items.filter(isCandle)) },
    { name: 'Lenormand', id: 'lenormand', pureCards: true, items: byYear(items.filter(isLenormand)), rows: fitCards(byYear(items.filter(isLenormand))) },
    { name: 'Fortune telling', id: 'fortune', pureCards: true, items: byYear(items.filter(isFortune)), rows: fitCards(byYear(items.filter(isFortune))) },
    { name: 'Oracle', id: 'oracle', pureCards: true, items: byYear(items.filter(isOracle)), rows: fitCards(byYear(items.filter(isOracle))) },
    { name: 'Mats', id: 'mats', pureCards: false, items: items.filter(isMat), rows: fitTools(items.filter(isMat)) },
    { name: 'Astrology', id: 'astrology', pureCards: false, items: items.filter(isSky), rows: fitTools(items.filter(isSky)) },
  ].filter(section => section.rows.length);
  const tools = Object.assign(sections.flatMap(section => section.rows), { category: 'tools', sections });
  tools.featured = byId.get(todayId) || null;
  // Favorites, most recently used first; ones not used lately keep the order they were starred in.
  const rank = id => { const at = recentIds.indexOf(id); return at < 0 ? recentIds.length : at; };
  const starred = [...favoriteIds].sort((a, b) => rank(a) - rank(b)).map(id => byId.get(id)).filter(Boolean);
  tools.label = starred.length ? 'Favorites' : 'Start here';
  tools.favorites = starred.length ? starred : STARTER_IDS.map(id => byId.get(id)).filter(item => item && item !== tools.featured);
  // Each bundle is its own short run of rows under its name and price.
  const sets = bundles.map(b => ({ name: b.name, cents: b.cents, rows: fitCards(b.decks.map(id => byId.get(id)).filter(Boolean)) }));
  const shop = sets.length ? [Object.assign(sets.flatMap(set => set.rows), { category: 'bundles', sets })] : [];
  return [tools, ...shop];
}

// The drawer shows no deck taller than a standard tarot card. A few old decks are far
// bigger than that; they keep their real size once they are on the table.
export const SHELF_MAX_MM = 120;
export function shelfSize({ width, height }) {
  const k = Math.min(1, SHELF_MAX_MM / height);
  return { width: width * k, height: height * k };
}

function ritualSize({ width, height }, most) {
  const k = Math.min(1, most / height);
  return { width: width * k, height: height * k };
}

export function drawerMetrics(width, height, headerHeight = 56, desktop = false) {
  const pageWidth = width; // each tab has the drawer to itself; nothing shows from the ones beside it
  const gutter = desktop ? Math.min(52, Math.max(20, Math.floor(width * .075))) : 14;
  const contentWidth = pageWidth - 2 * gutter;
  // Keep two rows, labels, grip, pips and the floating install button above
  // a usable landing area. Short landscape viewports use compact CSS too.
  const compact = height <= 480;
  const reserve = Math.min(150, Math.max(64, (height - headerHeight)*.26));
  const overhead = compact ? 140 : 206 + (width <= 360 ? 24 : 0);
  const vintageColumn = (contentWidth - 10 - 4 * 4) / 5;
  const desktopFit = desktop ? (contentWidth - (width >= 900 ? 56 : 40)) / (width >= 900 ? 674 : 552) : Infinity;
  const scale = Math.max(.19, Math.min(.9, (contentWidth - 42) / 480, (vintageColumn - 8) / 70, (contentWidth - 66) / 440,
    (height - headerHeight - overhead - reserve) / 250, desktopFit));
  return { pageWidth, scale, gutter };
}

// Every tab sits in one centered column, as wide as the widest row on any of them.
export function drawerColumnWidth(pages, { pageWidth, scale, gutter }) {
  const gap = Math.max(4, Math.min(12, scale * 12));
  const widest = Math.max(600, ...pages.flat().map(row =>
    row.reduce((width, item) => width + Math.max(86, item.dimensionsMm.width) * scale + 8, 0)
    + Math.max(0, row.length - 1) * gap));
  return Math.min(pageWidth - 2 * gutter, widest);
}

export class TableDrawerController {
  constructor({
    headerEl,
    handleEl,
    drawerEl,
    scrimEl,
    shelfEl,
    ghostEl,
    dropZoneEl,
    emptyPromptEl,
    onPlaceDeck,
    onPutAwayDeck,
    onPlaceTool,
    onPutAwayTool,
  }) {
    this.headerEl = headerEl;
    this.handleEl = handleEl;
    this.drawerEl = drawerEl;
    this.scrimEl = scrimEl;
    this.shelfEl = shelfEl;
    this.ghostEl = ghostEl;
    this.dropZoneEl = dropZoneEl;
    this.emptyPromptEl = emptyPromptEl;
    this.onPlaceDeck = onPlaceTool || onPlaceDeck;
    this.onPutAwayDeck = onPutAwayDeck;
    this.onPutAwayTool = onPutAwayTool;
    this.onTable = new Set();

    this.isOpen = false;
    this.activeDeckId = null;
    this.items = TABLE_TOOLS;
    this.facePreview = new DrawerPreview();
    this.cancelPreviewGesture = null;
    this.previewTile = null;
    this.pageIndex = 0;
    this.pointerMedia = window.matchMedia('(hover: hover) and (pointer: fine)');
    this.desktopMedia = window.matchMedia('(min-width: 1000px) and (hover: hover) and (pointer: fine)');

    this._renderShelf();
    // Bundles arrive with the payment details; a shut drawer can take the new tab at once.
    // Starred somewhere else while the drawer is open behind it: put it on the shelf without losing their place
    window.addEventListener?.('mm:favorites', () => {
      if (!this.isOpen || this.recentKey === this._shelfKey()) return;
      const at = this.pageEls?.[this.pageIndex]?.scroller?.scrollTop || 0;
      this._renderShelf();
      const list = this.pageEls?.[this.pageIndex]?.scroller;
      if (list) list.scrollTop = at;
    });
    window.addEventListener?.('mm:pay', () => { if (!this.isOpen && this.recentKey !== this._shelfKey()) this._renderShelf(); });
    this._bindCarousel();
    this._bindEvents();
    // Avoid competing with startup art; warm the first visible page only after load/idle.
    const warm = () => {
      if (this.pageIndex === this._openIndex()) this._warmCurrentPage();
    };
    const schedule = () => {
      if (window.requestIdleCallback) window.requestIdleCallback(warm, { timeout: 2000 });
      else setTimeout(warm, 400);
    };
    if (document.readyState === 'complete') schedule();
    else window.addEventListener('load', schedule, { once: true });
  }

  // What the first page depends on: the date and the recent tools.
  _shelfKey() { const c = dayCard(); return `${dayKey()} ${c?.deck} ${c?.id} ${c?.reversed} ${readRecents().join()} ${readFavorites().join()} ${bundleList().length}`; }

  _homeIndex() { return Math.max(0, this.pages?.findIndex(page => page.category === 'tools') ?? 0); }

  // The drawer opens on the section you were last looking at, and on Cards the first time.
  _openIndex() {
    let last = this.lastSection;
    if (!last) try { last = localStorage.getItem('mm_drawer_section'); } catch (_) {}
    last = MOVED[last] || last;
    const index = last ? this.pages?.findIndex(page => page.category === last) ?? -1 : -1;
    return index >= 0 ? index : this._homeIndex();
  }

  // The first rows only: touching any other deck starts loading its faces before the tap is done.
  _warmCurrentPage() {
    const page = this.pages?.[this.pageIndex] || [];
    const ids = [page.featured, ...(page.favorites || []).slice(0, 5), ...page.flat().slice(0, 12)].filter(Boolean)
      .filter(item => !this.onTable.has(item.id)).map(item => item.id);
    this.facePreview.warm?.(ids);
  }

  getHeaderBottom() {
    return this.headerEl ? this.headerEl.getBoundingClientRect().bottom : 56;
  }

  /** Which tools are out on the table: their cubbies show empty. */
  setOnTable(ids) {
    this.onTable = new Set(ids || []);
    if (this.previewTile && this.onTable.has(this.previewTile.dataset.deckId)) this._dismissPreview();
    for (const tile of this.shelfEl.querySelectorAll('.drawer-item')) {
      const id = tile.dataset.deckId;
      if (this.placingId === id && this.onTable.has(id)) this.placingId = null;
      const out = this.onTable.has(id) || this.placingId === id;
      tile.classList.toggle('is-out', out);
      tile.setAttribute('aria-label', `${tile.dataset.label}${out ? ', on the table' : ''}`);
    }
    if (this.emptyPromptEl) this.emptyPromptEl.hidden = this.onTable.size > 0;
  }

  setActiveDeck(deckId) {
    this.activeDeckId = deckId || null;
    const tiles = this.shelfEl.querySelectorAll('.drawer-item');
    for (const tile of tiles) {
      const id = tile.dataset.deckId;
      const isActive = id === this.activeDeckId;
      tile.classList.toggle('is-active', isActive);
      const statusBtn = tile.querySelector('.drawer-item-status');
      if (statusBtn) {
        statusBtn.hidden = !isActive;
      }
    }
    if (this.emptyPromptEl) {
      this.emptyPromptEl.hidden = Boolean(this.activeDeckId);
    }
  }

  open() {
    // Rebuild only between openings, so tools never move under a finger.
    if (!this.isOpen && this.recentKey !== undefined && this.recentKey !== this._shelfKey()) this._renderShelf();
    if (!this.isOpen && this.pages?.length) this._goToPage(this._openIndex());
    this.isOpen = true;
    this._sizeCarousel?.();
    this.drawerEl.classList.remove('is-dragging', 'is-dragging-out');
    this.drawerEl.style.transform = '';
    this.drawerEl.classList.add('is-open');
    for (const p of this.pages || []) p.syncFade?.();
    this.drawerEl.setAttribute('aria-hidden', 'false');
    this.scrimEl.classList.add('is-open');
    this.handleEl.setAttribute('aria-expanded', 'true');
    this._warmCurrentPage();
  }

  close() {
    this._finishCarousel?.();
    this.cancelPreviewGesture?.();
    this._dismissPreview();
    this.facePreview.remove?.();
    this.isOpen = false;
    this.drawerEl.classList.remove('is-dragging', 'is-dragging-out', 'is-open');
    this.drawerEl.style.transform = '';
    this.drawerEl.setAttribute('aria-hidden', 'true');
    this.scrimEl.classList.remove('is-open');
    this.handleEl.setAttribute('aria-expanded', 'false');
  }

  toggle() {
    if (this.isOpen) this.close();
    else this.open();
  }

  // Putting a tool away never opens the drawer; an empty table shows its Open Drawer button.
  updatePutAwayDropZone(active, clientY = 999) {
    if (!active) {
      this.dropZoneEl?.classList.remove('is-visible', 'is-armed');
      return false;
    }
    const armed = this.isInPutAwayZone(clientY);
    this.dropZoneEl?.classList.toggle('is-visible', !this.isOpen);
    this.dropZoneEl?.classList.toggle('is-armed', armed && !this.isOpen);
    return armed;
  }

  _showReturnPage(toolId) {
    const has = page => page.featured?.id === toolId || page.some(row => row.some(item => item.id === toolId));
    if (this.pages[this.pageIndex] && has(this.pages[this.pageIndex])) return;
    const home = this._homeIndex();
    const index = this.pages[home] && has(this.pages[home]) ? home : this.pages.findIndex(has);
    if (index >= 0) this._goToPage(index);
  }

  isInPutAwayZone(clientY) {
    const bottom = this.isOpen ? this.drawerEl.offsetHeight : this.getHeaderBottom() + 74;
    return Number.isFinite(clientY) && clientY >= 0 && clientY <= bottom;
  }

  finishPutAwayDrag(clientY, { cancelled = false, toolId = null } = {}) {
    const away = !cancelled && !this.handleEl.disabled && this.isInPutAwayZone(clientY);
    if (away && this.isOpen) this._showReturnPage(toolId);
    this.updatePutAwayDropZone(false);
    return away;
  }

  _renderShelf() {
    // A fitted wooden tray: every tool sits in a cubby cut to its real size (mm).
    this.cancelPreviewGesture?.();
    this._dismissPreview();
    this.facePreview.remove?.();
    this.itemEventController?.abort();
    this.itemEventController = new AbortController();
    this.cancelPreviewGesture = null;
    if (this.ghostEl) { this.ghostEl.hidden = true; this.ghostEl.innerHTML = ''; }
    this.drawerEl.classList.remove('is-dragging-out');
    this.pipsEl?.remove();
    this.shelfEl.innerHTML = '';
    this.pageIndex = 0;
    this.pages = planShelf(this.items, {
      recentIds: readRecents(), todayId: featuredDeck(this.items), desktop: Boolean(this.desktopMedia?.matches),
      favoriteIds: readFavorites(), bundles: bundleList(),
    });
    this.recentKey = this._shelfKey();
    this.pageEls = [];
    this.pipEls = [];
    this.trackEl = document.createElement('div');
    this.trackEl.className = 'drawer-carousel-track';
    this.shelfEl.appendChild(this.trackEl);
    this.shelfEl.setAttribute('role', 'region');
    this.shelfEl.setAttribute('aria-label', 'Tool drawer pages');
    const metrics = this._sizeCarousel();
    const pxPerMm = metrics.scale;
    for (const [pageIndex, rows] of this.pages.entries()) {
      const pageEl = document.createElement('div');
      pageEl.className = 'drawer-carousel-page';
      pageEl.setAttribute('role', 'group');
      pageEl.setAttribute('aria-label', `${CATEGORIES.find(c => c[0] === rows.category)[1]}, page ${pageIndex + 1} of ${this.pages.length}`);
      this.pageEls.push(pageEl);
      const makeLabel = text => {
        const label = document.createElement('div');
        label.className = 'drawer-page-label';
        label.textContent = text;
        return label;
      };
      const makeTile = (item, grow = 1) => {
        // The small pieces keep their own height; only the Astrology brass instruments stand tall.
        const dm = item.kind === 'ritual' ? ritualSize(item.dimensionsMm, item.id === 'orrery' ? 200 : 165) : shelfSize(item.dimensionsMm);
        const w = Math.round(dm.width * pxPerMm * grow);
        const h = Math.round(dm.height * pxPerMm * grow);
        const tile = document.createElement('div');
        tile.className = 'drawer-item cubby';
        tile.style.setProperty('--cubby-mm', dm.width * grow);
        tile.dataset.deckId = item.id;
        tile.dataset.kind = item.kind;
        tile.dataset.label = item.label;
        tile.setAttribute('role', 'button');
        tile.setAttribute('tabindex', '0');
        tile.setAttribute('aria-label', item.label);
        tile.innerHTML = `
          <div class="cubby-well" style="--tool-w:${dm.width * grow};--tool-h:${dm.height * grow}">
            <div class="cubby-tool ${item.kind === 'deck' ? 'is-deck' : 'is-box'}${item.pile ? ' is-pile' : ''}${item.kind === 'ritual' ? ' is-prop' : ''}" style="--deck-edge:${item.edgeColor || '#6b4524'}"></div>
          </div>
          <div class="drawer-item-title">${isCard(item) ? (item.shortLabel || item.label).replace(YEAR_AT_END, '') : item.mat ? (item.shortLabel || item.label).replace(/ mat$/i, '') : item.shortLabel || item.label}</div>
          ${isCard(item) ? `<div class="drawer-item-year">${yearLine(item)}</div>` : ''}
          ${isNewTool(item) ? '<span class="cubby-new">New</span>' : ''}`;
        const tool = tile.querySelector('.cubby-tool');
        tool.appendChild(this._toolFace(item, w, h, item !== rows.featured));
        this._bindItemInteractions(tile, item);
        markTile(tile, item, this.items && featuredDeck(this.items));
        return tile;
      };
      // The day's pull and the featured deck side by side, at the top of the cards.
      let showcase = null;
      if (rows.featured) {
        showcase = document.createElement('div');
        showcase.className = 'drawer-today';
        const daily = document.createElement('div');
        daily.className = 'drawer-today-daily';
        daily.append(makeLabel('Daily pull'), this._dayCardSlot(rows.featured, pxPerMm));
        const spot = document.createElement('div');
        spot.className = 'drawer-today-featured';
        spot.append(makeLabel('Today’s featured deck'), this._featuredShelf(rows.featured, makeTile(rows.featured, SHOWCASE), pxPerMm));
        showcase.append(daily, spot);
      }
      const addRow = (row, home) => {
        const rowEl = document.createElement('div');
        rowEl.className = 'drawer-row';
        rowEl.dataset.row = row[0].row;
        rowEl.dataset.count = row.length;
        rowEl.style.setProperty('--drawer-cols', row.length);
        // Mixed rows retain a full-size box without squeezing card wells.
        if (row.some(t => t.row === 'boxes') && row.some(t => t.row !== 'boxes')) {
          rowEl.style.gridTemplateColumns = row.map(t =>
            `minmax(calc(${t.row === 'boxes' ? 160 : 70} * var(--px-mm) * 1px + 8px), 1fr)`
          ).join(' ');
        }
        for (const item of row) {
          const tile = makeTile(item);
          rowEl.appendChild(tile);
        }
        home.appendChild(rowEl);
      };
      if (rows.sections) this._shelfFilters(pageEl, rows, addRow, showcase);
      else if (rows.sets) this._shelves(pageEl, rows.sets.map(set => ({ ...set, name: `${set.name.replace(/ bundle$/, '')} · ${set.rows.flat().length} decks · $${(set.cents / 100).toFixed(2)}` })), addRow);
      this.trackEl.appendChild(pageEl);
    }
    // Only show bottom tabs when there are multiple top-level pages (e.g., Bundles enabled).
    if (this.pages.length > 1) {
      this.pipsEl = document.createElement('div');
      this.pipsEl.className = 'drawer-tabs';
      this.pipsEl.setAttribute('role', 'group');
      this.pipsEl.setAttribute('aria-label', 'Choose a drawer section');
      for (const [category, name] of CATEGORIES) {
        const first = this.pages.findIndex(page => page.category === category);
        if (first < 0) continue;
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'drawer-tab';
        button.textContent = name;
        button.tabCategory = category;
        button.addEventListener('click', () => this._goToPage(first));
        this.pipEls.push(button);
        this.pipsEl.appendChild(button);
      }
      if (this.pipsKeys) this.pipsEl.addEventListener('keydown', this.pipsKeys);
      const lip = this.drawerEl?.querySelector?.('.drawer-bottom-grip');
      if (lip) lip.prepend(this.pipsEl);
      else this.shelfEl.after(this.pipsEl);
    } else {
      this.pipsEl = null;
    }
    this._goToPage(this._openIndex());
    this.setOnTable([...this.onTable]);
  }

  // Named shelves in one scrolling list: the tools, or the bundles with their prices.
  _shelves(pageEl, shelves, addRow) {
    pageEl.classList.add('is-cards');
    const home = document.createElement('div');
    home.className = 'drawer-page-body';
    pageEl.scroller = home;
    for (const shelf of shelves) {
      const label = document.createElement('div');
      label.className = 'drawer-page-label';
      label.textContent = shelf.name;
      home.appendChild(label);
      for (const row of shelf.rows) addRow(row, home);
    }
    pageEl.append(home);
    const syncFade = () => {
      const y = home.scrollTop;
      const fadeT = Math.round(Math.min(32, y * 1.6));
      const fadeB = home.clientHeight > 0 ? Math.round(Math.min(38, Math.max(0, home.scrollHeight - home.clientHeight - y) * 1.5)) : 38;
      pageEl.style.setProperty('--fade-t', `${fadeT}px`);
      pageEl.style.setProperty('--fade-b', `${fadeB}px`);
    };
    home.addEventListener('scroll', syncFade, { passive: true });
    pageEl.syncFade = syncFade;
    syncFade();
  }

  // Unified drawer: showcase, headroom sticky search + section pills (hide on scroll down, reveal on scroll up),
  // then every deck and tool in one scrolling list under section headings.
  _shelfFilters(pageEl, rows, addRow, showcase = null) {
    const searchable = rows.sections.flatMap(section => section.items);
    pageEl.classList.add('is-cards');
    const bar = document.createElement('div');
    bar.className = 'drawer-filters';
    const search = document.createElement('input');
    search.type = 'search';
    search.className = 'drawer-search';
    search.placeholder = 'Search tools & decks';
    search.setAttribute('aria-label', 'Search tools & decks');
    search.addEventListener('keydown', e => e.stopPropagation());
    const chips = document.createElement('div');
    chips.className = 'drawer-chips';
    chips.setAttribute('role', 'group');
    chips.setAttribute('aria-label', 'Jump to a section');
    const home = document.createElement('div');
    home.className = 'drawer-page-body';
    const listEl = document.createElement('div');
    listEl.className = 'drawer-list';
    pageEl.scroller = home;
    const sections = [{ name: rows.label, id: 'start', isFavorites: true, items: rows.favorites }, ...rows.sections];
    const top = () => (showcase && !showcase.hidden ? showcase.offsetHeight : 0); // where the bar comes to rest
    const isDesktop = () => Boolean(this.desktopMedia?.matches);
    const mostCards = () => (isDesktop() ? 9 : 5);
    const roomMm = () => (isDesktop() ? 620 : 480);
    const layCards = list => { const m = mostCards(); for (let i = 0; i < list.length; i += m) addRow(list.slice(i, i + m), listEl); };
    const layMixed = list => { for (const row of fitItems(list, isDesktop() ? 7 : 5, roomMm())) addRow(row, listEl); };
    const headings = [];
    // How far the list must scroll to put a heading at the top
    const offsetOf = label => label.getBoundingClientRect().top - home.getBoundingClientRect().top + home.scrollTop;
    let current = null;
    let lastY = 0, tucked = 0, pinUntil = 0; // tucked: how far up the bar has slid, in pixels
    const tuck = (px) => {
      tucked = px;
      bar.style.transform = px > 0 ? `translate3d(0, ${-px}px, 0)` : '';
    };
    const mark = () => {
      const y = home.scrollTop;
      const stuck = y > top();
      const dy = y - lastY;
      lastY = y;
      // The bar rides with the list, pixel for pixel: it leaves and returns at the speed of the scroll
      const forceShow = !stuck || document.activeElement === search || search.value.trim().length > 0 || performance.now() < pinUntil;
      const full = bar.offsetHeight + 12;
      tuck(forceShow ? 0 : Math.max(0, Math.min(full, y - top(), tucked + dy)));
      const barHidden = tucked >= full - 1;
      if (stuck && !bar.classList.contains('is-stuck')) this._matchWood(bar, home);
      bar.classList.toggle('is-stuck', stuck);
      bar.classList.toggle('is-hidden', stuck && barHidden);
      const cut = stuck && !barHidden ? Math.max(0, Math.ceil((home.getBoundingClientRect().top + bar.offsetHeight - tucked) - listEl.getBoundingClientRect().top)) : 0;
      listEl.classList.toggle('is-clipped', cut > 0);
      if (cut > 0) {
        listEl.style.setProperty('--cut-a', `${Math.max(0, cut - 8)}px`);
        listEl.style.setProperty('--cut-b', `${cut + Math.min(6, cut)}px`);
      }
      const fadeT = stuck ? Math.round(Math.min(32, tucked * 1.6)) : Math.round(Math.min(32, y * 1.6));
      const fadeB = home.clientHeight > 0 ? Math.round(Math.min(38, Math.max(0, home.scrollHeight - home.clientHeight - y) * 1.5)) : 38;
      pageEl.style.setProperty('--fade-t', `${fadeT}px`);
      pageEl.style.setProperty('--fade-b', `${fadeB}px`);
      const probe = y + (barHidden ? 24 : bar.offsetHeight - tucked + 40);
      let at = headings.length ? 0 : -1;
      if (home.clientHeight) headings.forEach((label, i) => { if (offsetOf(label) <= probe) at = i; });
      if (at >= 0 && y > 0 && y + home.clientHeight >= home.scrollHeight - 2) at = headings.length - 1;
      const button = chips.children[at] || null;
      if (button === current) return;
      current = button;
      for (const other of chips.children) other.setAttribute('aria-current', String(other === button));
      if (button) chips.scrollTo?.({ left: button.offsetLeft - (chips.clientWidth - button.offsetWidth) / 2, behavior: 'smooth' });
    };
    this._markFilters = mark;
    pageEl.syncFade = mark;
    const jumpTo = (i) => {
      if (i < 0 || !headings[i]) return;
      if (search.value) { search.value = ''; show(); }
      this.cancelPreviewGesture?.();
      this._dismissPreview();
      pinUntil = performance.now() + 1400;
      tuck(0);
      bar.classList.remove('is-hidden');
      const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      home.scrollTo({ top: Math.max(0, offsetOf(headings[i]) - bar.offsetHeight), behavior: calm ? 'auto' : 'smooth' });
      mark();
    };
    this._jumpToSection = (id) => {
      if (id === 'top') {
        if (search.value) { search.value = ''; show(); }
        pinUntil = performance.now() + 500;
        tuck(0);
        bar.classList.remove('is-hidden');
        home.scrollTop = 0;
        lastY = 0;
        mark();
        return;
      }
      const idx = sections.findIndex(s => s.id === id);
      if (idx >= 0) jumpTo(idx);
    };
    const show = () => {
      const words = plain(search.value.trim());
      this.cancelPreviewGesture?.();
      this._dismissPreview();
      this.facePreview.remove?.();
      listEl.replaceChildren();
      headings.length = 0;
      const found = words ? searchable.filter(item => words.split(/\s+/).every(word => searchText(item).includes(word))) : null;
      if (showcase) showcase.hidden = Boolean(found);
      if (found) layMixed(found);
      else for (const section of sections) {
        const label = document.createElement('div');
        label.className = 'drawer-page-label';
        label.textContent = section.name;
        label.dataset.section = section.id;
        headings.push(label);
        listEl.appendChild(label);
        if (section.isFavorites) {
          layMixed(section.items);
          if (rows.label === 'Start here') {
            const hint = document.createElement('p');
            hint.className = 'drawer-hint';
            hint.textContent = 'Tap a star on any deck or tool to pin it here.';
            listEl.appendChild(hint);
          }
        } else if (section.pureCards) {
          layCards(section.items);
        } else {
          for (const row of section.rows) addRow(row, listEl);
        }
      }
      if (found && !found.length) {
        const none = document.createElement('p');
        none.className = 'drawer-empty';
        none.textContent = 'No tool or deck matches that.';
        listEl.appendChild(none);
      }
      home.scrollTop = 0;
      lastY = 0;
      tuck(0);
      current = undefined;
      mark();
      this.setOnTable([...this.onTable]);
    };
    sections.forEach((section, i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'drawer-chip';
      button.textContent = section.name;
      button.addEventListener('click', () => jumpTo(i));
      chips.appendChild(button);
    });
    search.addEventListener('focus', () => { tuck(0); bar.classList.remove('is-hidden'); mark(); });
    home.addEventListener('wheel', () => { pinUntil = 0; }, { passive: true });
    home.addEventListener('pointerdown', () => { pinUntil = 0; }, { passive: true });
    home.addEventListener('scroll', mark, { passive: true });
    search.addEventListener('input', show);
    bar.append(search, chips);
    home.append(...(showcase ? [showcase, bar, listEl] : [bar, listEl]));
    pageEl.append(home);
    show();
  }

  /** The rail behind search is the drawer's own wood, lined up grain for grain with the wood around it. */
  _matchWood(bar, home) {
    const box = this.drawerEl.getBoundingClientRect(), rail = home.getBoundingClientRect(), tile = 760;
    const travel = parseFloat(this.drawerEl.style.getPropertyValue('--drawer-wood-x')) || 0;
    bar.style.setProperty('--rail-x', `${Math.round(travel - 180 - (box.width - bar.offsetWidth) / 2)}px`);
    bar.style.setProperty('--rail-y', `${Math.round((box.height - tile) / 2 - (rail.top - box.top) + 4)}px`);
    bar.style.setProperty('--rail-left', `${Math.round((bar.offsetWidth - box.width) / 2)}px`);
    bar.style.setProperty('--rail-wide', `${Math.round(box.width)}px`);
    bar.style.setProperty('--rail-top', `${Math.round(box.top - rail.top) + 4}px`);
    bar.style.setProperty('--rail-tall', `${Math.round(box.height)}px`);
  }

  _sizeCarousel() {
    if (!this.trackEl) return;
    const width = this.shelfEl.clientWidth || Math.min(680, window.innerWidth || 375);
    const height = window.visualViewport?.height || window.innerHeight || 860;
    const metrics = drawerMetrics(width, height, this.getHeaderBottom(), Boolean(this.pointerMedia?.matches));
    this.carouselMetrics = metrics;
    this.shelfEl.style.setProperty('--drawer-gutter', metrics.gutter + 'px');
    this.shelfEl.style.setProperty('--drawer-column', drawerColumnWidth(this.pages, metrics) + 'px');
    this.shelfEl.style.setProperty('--px-mm', metrics.scale.toFixed(4));
    this.drawerEl.style.setProperty('--drawer-wood-extra', ((this.pages.length - 1) * metrics.pageWidth + 180) + 'px');
    this._positionCarousel();
    this._markFilters?.();
    return metrics;
  }

  _positionCarousel() {
    if (!this.trackEl || !this.carouselMetrics) return;
    const travel = -this.pageIndex * this.carouselMetrics.pageWidth;
    this.trackEl.style.transform = `translate3d(${travel}px,0,0)`;
    // Same travel as the tools, but on a separately clipped compositor layer.
    this.drawerEl.style.setProperty('--drawer-wood-x', travel + 'px');
  }

  showPage(category) {
    if (category === 'bundles') {
      const at = this.pages.findIndex(page => page.category === 'bundles');
      if (at >= 0) this._goToPage(at);
      return;
    }
    this._goToPage(this._homeIndex());
    if (category === 'tools') this._jumpToSection?.('dice');
    else if (category === 'cards') this._jumpToSection?.('tarot');
    else this._jumpToSection?.('top');
  }
  showDecksPage() {
    this._goToPage(this._homeIndex());
    this._jumpToSection?.('top');
  }

  _goToPage(index) {
    if (!this.pages?.length) return;
    this.cancelPreviewGesture?.();
    this._dismissPreview();
    this.facePreview.remove?.();
    this.pageIndex = Math.max(0, Math.min(this.pages.length - 1, index));
    this._positionCarousel();
    this.pageEls.forEach((page, i) => {
      const active = i === this.pageIndex;
      page.inert = !active;
      page.setAttribute('aria-hidden', String(!active));
      page.classList.toggle('is-current', active);
    });
    const category = this.pages[this.pageIndex].category;
    this.pipEls.forEach(tab => tab.setAttribute('aria-current', tab.tabCategory === category ? 'true' : 'false'));
    if (!this.isOpen) return;
    this.lastSection = category;
    try { localStorage.setItem('mm_drawer_section', category); } catch (_) {}
    this._warmCurrentPage();
  }

  // The lists scroll by hand here, not by the browser, because pulling down on a tool lifts it out of the drawer.
  _bindCarousel() {
    let drag = null, coasting = 0;
    this._finishCarousel = () => { drag = null; this._positionCarousel(); };
    this.drawerEl.addEventListener('pointerdown', e => {
      if (!this.isOpen || e.isPrimary === false || (e.pointerType === 'mouse' && e.button !== 0)
          || e.target.closest('button, input, .drawer-chips, .drawer-bottom-grip')) return;
      globalThis.cancelAnimationFrame?.(coasting);
      const page = this.pageEls[this.pageIndex]?.scroller || this.pageEls[this.pageIndex];
      if (!page || page.scrollHeight <= page.clientHeight + 4) return;
      drag = { id: e.pointerId, y: e.clientY, page, top: page.scrollTop, moving: false, trail: [] };
    });
    window.addEventListener('pointermove', e => {
      if (!drag || drag.id !== e.pointerId || this.drawerEl.classList.contains('is-dragging-out')) return;
      if (e.buttons === 0) { drag = null; return; } // let go somewhere we could not see: stop following
      const dy = e.clientY - drag.y;
      if (!drag.moving && Math.abs(dy) < 8) return;
      drag.moving = true;
      e.preventDefault();
      drag.page.scrollTop = drag.top - dy;
      drag.trail.push({ y: e.clientY, t: performance.now() });
      if (drag.trail.length > 4) drag.trail.shift();
    }, { passive: false });
    window.addEventListener('pointerup', e => {
      if (!drag || drag.id !== e.pointerId) return;
      const { page, trail } = drag;
      drag = null;
      if (trail.length < 2 || performance.now() - trail.at(-1).t > 80) return;
      let speed = (trail[0].y - trail.at(-1).y) / Math.max(1, trail.at(-1).t - trail[0].t) * 16; // carry on after a flick
      const coast = () => {
        page.scrollTop += speed;
        speed *= 0.95;
        if (Math.abs(speed) > 0.4) coasting = requestAnimationFrame(coast);
      };
      coasting = requestAnimationFrame(coast);
    });
    window.addEventListener('pointercancel', e => { if (drag?.id === e.pointerId) drag = null; });
    this.desktopMedia?.addEventListener?.('change', () => { this._finishCarousel(); this._renderShelf(); });
    this.pointerMedia?.addEventListener?.('change', () => { this._finishCarousel(); this._sizeCarousel(); });
    window.addEventListener('resize', () => { this._finishCarousel(); this._sizeCarousel(); });
    window.visualViewport?.addEventListener('resize', () => { this._finishCarousel(); this._sizeCarousel(); });
    this.drawerEl.addEventListener('wheel', e => {
      if (!this.isOpen || e.ctrlKey || !e.deltaY) return;
      const page = this.pageEls[this.pageIndex]?.scroller || this.pageEls[this.pageIndex];
      if (!page || page.scrollHeight <= page.clientHeight + 4) return;
      e.preventDefault();
      page.scrollTop += e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 120 : 1);
    }, { passive: false });
    // Arrow keys walk along the tab names
    this.pipsKeys = e => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      this._goToPage(this.pageIndex + (e.key === 'ArrowRight' ? 1 : -1));
      this.pipEls.find(tab => tab.tabCategory === this.pages[this.pageIndex].category)?.focus();
    };
    this.pipsEl?.addEventListener('keydown', this.pipsKeys);
  }

  // Today's deck: the deck in its slot, three of its cards fanned beside it, and its name.
  _featuredShelf(item, tile, pxPerMm) {
    const el = document.createElement('div');
    el.className = 'drawer-featured';
    const data = DRAWER_PREVIEWS[item.id];
    const fan = document.createElement('button');
    fan.type = 'button';
    fan.className = 'drawer-featured-fan';
    fan.setAttribute('aria-label', `Open ${item.label}`);
    fan.style.setProperty('--card-aspect', data?.aspect || item.dimensionsMm.width / item.dimensionsMm.height);
    // Fanned cards are cut to the size of the deck they came from.
    fan.style.setProperty('--card-w', Math.round(shelfSize(item.dimensionsMm).width * pxPerMm * SHOWCASE) + 'px');
    fan.style.setProperty('--card-h', Math.round(shelfSize(item.dimensionsMm).height * pxPerMm * SHOWCASE) + 'px');
    for (const src of (data?.faces || []).slice(0, 3)) {
      const img = document.createElement('img');
      img.src = PREVIEW_ASSETS[src] || src;
      img.alt = '';
      img.draggable = false;
      img.decoding = 'async';
      fan.appendChild(img);
    }
    fan.addEventListener('click', () => {
      if (!this.isOpen) return;
      if (this.onTable.has(item.id)) return this.close(); // already out: just show the table
      this._introduceFeatured(item);
    });
    const name = document.createElement('div');
    name.className = 'drawer-featured-name';
    const year = item.id.match(/-(\d{4})$/)?.[1];
    name.textContent = year && !item.label.includes(year) ? `${item.label} · ${year}` : item.label;
    // One wide lit slot, the same height as the daily one, holds the deck and its sample cards.
    const slot = document.createElement('div');
    slot.className = 'drawer-featured-slot';
    slot.style.setProperty('--card-h', Math.round(shelfSize(item.dimensionsMm).height * pxPerMm * SHOWCASE) + 'px');
    slot.append(tile, fan);
    el.append(slot, name);
    return el;
  }

  // Before the pull, a card-shaped button. After it, the card itself, from whichever deck it was drawn.
  _dayCardSlot(item, pxPerMm) {
    const pulled = dayCard();
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'drawer-daycard';
    const shown = pulled ? this.items.find(tool => tool.id === pulled.deck) || item : item;
    const { width, height } = shelfSize(shown.dimensionsMm);
    // Cut to the same size as the featured deck beside it.
    const tall = Math.round(shelfSize(item.dimensionsMm).height * pxPerMm * SHOWCASE);
    card.style.setProperty('--card-h', tall + 'px');
    card.style.setProperty('--card-w', Math.round(tall * (DRAWER_PREVIEWS[shown.id]?.aspect || width / height)) + 'px');
    const face = document.createElement('span');
    face.className = 'drawer-daycard-face';
    const caption = document.createElement('span');
    caption.className = 'drawer-daycard-name';
    if (!pulled) {
      face.classList.add('is-empty'); // our black diamond back, pulsing until it is pulled
      face.innerHTML = '<svg viewBox="0 0 40 60" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke="#fff" stroke-width=".9"><rect x="3" y="3" width="34" height="54" rx="3" opacity=".55"/><path d="M20 8 35 30 20 52 5 30Z"/><path d="M20 17 29 30 20 43 11 30Z" opacity=".7"/></g><path d="M20 25 23.5 30 20 35 16.5 30Z" fill="#fff"/></svg>';
      card.setAttribute('aria-label', 'Pull your card of the day');
    } else {
      const img = document.createElement('img');
      img.src = pulled.image ? `/cards/decks/${pulled.deck}/${pulled.image}` : PREVIEW_ASSETS[shown.thumbUrl] || shown.thumbUrl;
      img.alt = '';
      img.draggable = false;
      if (pulled.reversed) img.className = 'is-reversed';
      face.appendChild(img);
      caption.textContent = pulled.name;
      card.setAttribute('aria-label', `Your card of the day: ${pulled.name}`);
    }
    // The card stands in its own lit slot, with its name (or the invitation) underneath.
    const slot = document.createElement('span');
    slot.className = 'drawer-daycard-slot';
    slot.appendChild(face);
    card.append(slot, caption);
    if (!pulled) {
      caption.classList.add('is-invite');
      caption.textContent = 'Draw your card';
    }
    card.addEventListener('click', () => globalThis.dispatchEvent(new Event('mm:daycard')));
    return card;
  }

  /** The face you see in the cubby: deck back, or the box lid art. */
  _toolFace(item, w, h, lazy = false) {
    if (item.kind === 'deck' || item.kind === 'ritual') {
      const img = document.createElement('img');
      if (lazy) img.loading = 'lazy'; // decks on the other pages load when they come into view
      img.src = PREVIEW_ASSETS[item.thumbUrl] || item.thumbUrl;
      // A dropped request on a weak signal would leave the cubby blank; ask once or twice more.
      let tries = 0;
      img.addEventListener('error', () => {
        if (tries++ < 2) setTimeout(() => { img.src = `${item.thumbUrl}?retry=${tries}`; }, 1500 * tries);
      });
      img.alt = '';
      img.draggable = false;
      img.decoding = 'async';
      return img;
    }
    const c = document.createElement('canvas');
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = Math.round(w * dpr);
    c.height = Math.round(h * dpr);
    const paint = () => {
      try {
        const art = getDiceBoxCanvases(item.id);
        c.getContext('2d').drawImage(art.drawerCanvas || art.lidCanvas, 0, 0, c.width, c.height);
      } catch (_) {}
    };
    paint();
    try { getDiceBoxCanvases(item.id).onUpdate(paint); } catch (_) {}
    return c;
  }

  _dismissPreview() {
    if (!this.previewTile) return;
    this.previewTile.classList.remove('is-previewing');
    this.previewTile.setAttribute('aria-expanded', 'false');
    this.previewTile = null;
    this.facePreview.hide();
  }

  // Second tap: the fan folds closed face-up and is gone; the cubby is left empty.
  _placeFromPreview(tile, item) {
    const focus = Boolean(tile.closest?.('.drawer-featured'));
    tile.classList.remove('is-previewing');
    tile.setAttribute('aria-expanded', 'false');
    this.previewTile = null;
    this.placingId = item.id; // stays empty while the deck loads
    tile.classList.add('is-out');
    (this.facePreview.place || this.facePreview.hide).call(this.facePreview);
    if (this.onPlaceDeck?.(item.id, { via: 'tap' }) === false) { // table is full
      this.placingId = null;
      tile.classList.remove('is-out');
    }
  }

  _introduceFeatured(item) {
    const open = () => this.onPlaceDeck?.(item.id, { via: 'tap', focus: true });
    showDeckIntro({ id: item.id, name: item.label, note: 'Today’s featured deck.', actions: [{ label: 'Put it on the table', run: open, main: true }] });
  }

  _activateItem(tile, item, tapY = null, tapX = null) {
    if (!this.isOpen) return;
    // The featured deck introduces itself instead of showing a card preview.
    if (tile.closest?.('.drawer-featured') && !this.onTable.has(item.id)) {
      this._dismissPreview();
      this._introduceFeatured(item);
      return;
    }
    if (!this.onTable.has(item.id)) {
      const open = () => this.onPlaceDeck?.(item.id, { via: 'tap' });
      if (offerDeck(item, this.items && featuredDeck(this.items), open)) { this._dismissPreview(); return; }
    }
    if (this.previewTile === tile) {
      if (!this.onTable.has(item.id)) return this._placeFromPreview(tile, item);
      this._dismissPreview();
    } else if (!this.onTable.has(item.id)) {
      this._dismissPreview();
      if (this.facePreview.show(item.id, tile, tapY, tapX)) {
        this.previewTile = tile;
        tile.classList.add('is-previewing');
        tile.setAttribute('aria-expanded', 'true');
        return;
      }
    } else {
      this._dismissPreview();
      if (this.onPutAwayTool) {
        this.onPutAwayTool(item.id);
        return;
      }
    }
    this.onPlaceDeck?.(item.id, { via: 'tap' });
  }

  _lookAt(item) {
    const open = () => this.onPlaceDeck?.(item.id, { via: 'tap' });
    if (offerDeck(item, this.items && featuredDeck(this.items), open)) return;
    const out = this.onTable.has(item.id);
    showDeckIntro({ id: item.id, name: item.label, actions: [{ label: out ? 'Put it back in the drawer' : 'Put it on the table', run: out ? () => this.onPutAwayTool?.(item.id) : open, main: true }] });
  }

  _bindItemInteractions(tile, item) {
    let dragState = null;
    const cancelPreview = () => {
      if (dragState) dragState.canceledForScroll = true;
      this._dismissPreview();
    };
    tile.addEventListener('contextmenu', (e) => e.preventDefault());
    tile.setAttribute('aria-expanded', 'false');

    const cleanupGhost = () => {
      if (this.ghostEl) {
        this.ghostEl.hidden = true;
        this.ghostEl.innerHTML = '';
        this.ghostEl.style.transform = 'translate3d(-999px, -999px, 0)';
      }
      this.drawerEl.classList.remove('is-dragging-out');
    };

    tile.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      if (e.isPrimary === false || !this.isOpen) return;
      if (e.target.closest('[data-action="put-away"]')) return;
      this.cancelPreviewGesture?.();
      this.cancelPreviewGesture = cancelPreview;
      dragState = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        draggingOut: false,
        canceledForScroll: false,
        moved: false,
        at: performance.now(),
        scrolled: ((tile.closest?.('.is-cards .drawer-page-body') || tile.closest?.('.drawer-carousel-page'))?.scrollTop || 0) > 2,
      };
      // Press and hold a deck: a look at its cards and where it comes from.
      const press = dragState;
      press.hold = item.kind === 'deck' ? setTimeout(() => {
        if (dragState !== press || press.moved || press.draggingOut || press.canceledForScroll) return;
        press.canceledForScroll = true; // letting go now is not a tap
        this._dismissPreview();
        try { navigator.vibrate?.(12); } catch (_) {}
        this._lookAt(item);
      }, 460) : 0;
      // Start loading before the tap is released. The second tap reuses the images.
      if (!this.onTable.has(item.id)) this.facePreview.prepare(item.id);
    });

    const onMove = (e) => {
      if (!dragState || e.pointerId !== dragState.pointerId) return;
      if (e.buttons === 0) { clearTimeout(dragState.hold); dragState = null; cleanupGhost(); return; }
      const dx = e.clientX - dragState.startX;
      const dy = e.clientY - dragState.startY;
      if (Math.hypot(dx, dy) > TAP_SLOP) {
        dragState.moved = true;
        this._dismissPreview();
      }

      if (!dragState.draggingOut && !dragState.canceledForScroll) {
        if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.05) {
          // Sideways is not a pull: leave the tool where it is
          dragState.canceledForScroll = true;
          return;
        }
        // Partway down a list, a quick downward swipe scrolls back up; hold a moment first to lift the tool.
        if (dragState.scrolled && dy > 14 && performance.now() - dragState.at < 280) { dragState.canceledForScroll = true; return; }
        if (dy > 14 && Math.abs(dy) > Math.abs(dx) * 1.15) {
          dragState.draggingOut = true;
          this.drawerEl.classList.add('is-dragging-out');
          if (this.ghostEl) {
            const gw0 = item.kind === 'deck' ? 66 : 150;
            const gh0 = Math.round(gw0 * (item.dimensionsMm.height / item.dimensionsMm.width));
            this.ghostEl.innerHTML = `<div class="cubby-tool ${item.kind === 'deck' ? 'is-deck' : 'is-box'} is-ghost${item.kind === 'ritual' ? ' is-prop' : ''}" style="width:${gw0}px;height:${gh0}px;--deck-edge:${item.edgeColor || '#6b4524'}"></div>`;
            this.ghostEl.firstChild.appendChild(this._toolFace(item, gw0, gh0));
            this.ghostEl.dataset.w = gw0;
            this.ghostEl.dataset.h = gh0;
            this.ghostEl.hidden = false;
          }
          try {
            tile.setPointerCapture(e.pointerId);
          } catch (_) {}
        }
      }

      if (dragState.draggingOut && this.ghostEl) {
        e.preventDefault();
        const gw = Number(this.ghostEl.dataset.w) || 66;
        const gh = Number(this.ghostEl.dataset.h) || 92;
        this.ghostEl.style.transform = `translate3d(${Math.round(e.clientX - gw * 0.5)}px, ${Math.round(e.clientY - gh * 0.5)}px, 0)`;
      }
    };

    const onUp = (e) => {
      if (!dragState || e.pointerId !== dragState.pointerId) return;
      const st = dragState;
      dragState = null;
      if (this.cancelPreviewGesture === cancelPreview) this.cancelPreviewGesture = null;
      if (st.draggingOut) {
        cleanupGhost();
        const droppedOnCloth = e.clientY > this.getHeaderBottom() + 28;
        if (droppedOnCloth && this.isOpen && !st.canceledForScroll) {
          if (typeof this.onPlaceDeck === 'function') {
            this.onPlaceDeck(item.id, { clientX: e.clientX, clientY: e.clientY, via: 'drag' });
          }
        }
        return;
      }

      if (!st.canceledForScroll && !st.moved && this.isOpen) {
        const dist = Math.hypot(e.clientX - st.startX, e.clientY - st.startY);
        if (dist <= TAP_SLOP) this._activateItem(tile, item, e.clientY, e.clientX);
      }
    };

    const signal = this.itemEventController?.signal;
    window.addEventListener('pointermove', onMove, { passive: false, signal });
    window.addEventListener('pointerup', onUp, { signal });
    window.addEventListener('pointercancel', (e) => {
      if (dragState && e.pointerId === dragState.pointerId) {
        cancelPreview();
        dragState = null;
        if (this.cancelPreviewGesture === cancelPreview) this.cancelPreviewGesture = null;
        cleanupGhost();
      }
    }, { signal });

    tile.addEventListener('keydown', (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
        e.preventDefault();
        this._activateItem(tile, item);
      }
    });

    const putAwayBtn = tile.querySelector('[data-action="put-away"]');
    if (putAwayBtn) {
      putAwayBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (this.onPutAwayTool) this.onPutAwayTool(item.id);
        else if (typeof this.onPutAwayDeck === 'function') {
          this.onPutAwayDeck();
        }
      });
    }
  }

  _bindEvents() {
    // Tap the header handle to open or close the drawer; pulling down on it opens it too
    let handleDrag = null;

    this.handleEl.addEventListener('pointerdown', (e) => {
      if (this.handleEl.disabled) return;
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      handleDrag = {
        pointerId: e.pointerId,
        startY: e.clientY,
        moved: false,
        wasOpen: this.isOpen,
        height: this.drawerEl.offsetHeight || 220,
      };
      try {
        this.handleEl.setPointerCapture(e.pointerId);
      } catch (_) {}
    });

    this.handleEl.addEventListener('pointermove', (e) => {
      if (this.handleEl.disabled || !handleDrag || e.pointerId !== handleDrag.pointerId) return;
      const dy = e.clientY - handleDrag.startY;
      if (!handleDrag.moved && Math.abs(dy) > 8) {
        handleDrag.moved = true;
        this.drawerEl.classList.add('is-dragging');
        this.scrimEl.classList.add('is-open');
      }
      if (handleDrag.moved && !handleDrag.wasOpen) {
        const h = handleDrag.height;
        const baseY = handleDrag.wasOpen ? 0 : -h;
        const nextY = Math.max(-h, Math.min(0, baseY + dy));
        this.drawerEl.style.transform = `translate3d(0, ${Math.round(nextY)}px, 0)`;
      }
    });

    const finishHandleDrag = (e) => {
      if (!handleDrag || e.pointerId !== handleDrag.pointerId) return;
      if (this.handleEl.disabled) { handleDrag = null; this.close(); return; }
      const st = handleDrag;
      handleDrag = null;
      this.drawerEl.classList.remove('is-dragging');
      if (!st.moved) {
        this.toggle();
        return;
      }
      const dy = e.clientY - st.startY;
      if (st.wasOpen) this.open(); // swiping up doesn't close it; a tap does
      else {
        if (dy > 36) this.open();
        else this.close();
      }
    };

    this.handleEl.addEventListener('pointerup', finishHandleDrag);
    this.handleEl.addEventListener('pointercancel', finishHandleDrag);

    // Outside taps dismiss the fan without closing the drawer. Another cubby
    // switches the preview; explicit drawer controls still close the drawer.
    this.drawerEl.addEventListener('pointerdown', (e) => {
      if (!e.target.closest('.drawer-item')) this._dismissPreview();
    });
    // Native scroll and app interruptions cancel pending taps and visible fans.
    const interruptPreview = () => {
      this.cancelPreviewGesture?.();
      this._dismissPreview();
    };
    window.addEventListener('scroll', interruptPreview, { capture: true, passive: true });
    window.addEventListener('resize', interruptPreview);
    window.addEventListener('blur', interruptPreview);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) interruptPreview();
    });

    this.scrimEl.addEventListener('click', () => {
      if (this.previewTile) this._dismissPreview();
      else this.close();
    });

    if (this.emptyPromptEl) {
      this.emptyPromptEl.addEventListener('click', () => this.open());
    }

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.isOpen) {
        if (this.previewTile) this._dismissPreview();
        else this.close();
      }
    });
  }
}
