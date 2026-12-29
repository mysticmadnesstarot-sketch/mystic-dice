import { TABLE_TOOLS, isNewTool } from './tools.js?v=366';
import { buildSkyCallout } from '../sky/sky-callout.js?v=1';
import { markTile, offerDeck, bundleList } from './paid-preview.js?v=89';
import { showDeckIntro } from './deck-intro.js?v=10';
import { DECK_CATALOG } from '../cards/data/deck-registry.js?v=260';
import { DrawerPreview, TAP_SLOP } from './drawer-preview.js?v=30';
import { DRAWER_PREVIEWS } from './drawer-preview-data.js?v=68';
import { PREVIEW_ASSETS } from './drawer-preview-assets.js?v=77';
import { readRecents } from './recents.js?v=119';
import { featuredDeck, dayKey, dayCard } from './daily.js?v=120';
import { readFavorites } from './favorites.js?v=1';
import { getDiceBoxCanvases } from './wood.js?v=76';

/**
 * Top pull-down tool drawer for the unified table.
 * Two-row pages keep the growing catalog readable; swipe to the next
 * or previous page, or choose a pip.
 *
 * Interactions:
 * - Tap the header drawer handle or pull down from the top header -> open drawer
 * - Tap scrim, tap handle, or swipe up on drawer -> close drawer
 * - Tap an occupied tool cubby -> preview; tap again -> place on table
 * - Tap another cubby to preview it instead; tap outside the cubby to dismiss
 * - Drag downward off any deck tile -> drag a floating deck ghost straight onto the cloth
 * - Tap "Put away" on the active deck tile (or drag resting 3D deck upward into the top zone) -> put away
 */
// Decks that are not tarot. Everything else that is a deck files under Tarot; boxes and tile piles are Objects.
const ORACLE_IDS = new Set(['petit-sorcier', 'livre-du-destin', 'lenormand-reutlingen', 'lenormand-dondorf', 'petit-oracle', 'petit-etteilla', 'jeu-de-la-main', 'celestial-tiles', 'game-of-hope-1799', 'hofamterspiel-1455', 'cloisters-1475', 'haeckel-forms', 'splendor-solis', 'iching', 'urania-mirror', 'blake-job', 'hokusai-fuji', 'koson-animals', 'sascha-schneider', 'halloween-cards', 'thought-forms', 'spirit-photographs', 'fearsome-creatures', 'night-parade', 'dance-of-death', 'infernal-dictionary', 'seals-and-spirits', 'rackham-ink', 'blake-dante', 'hilma-af-klint', 'svyatki-oracle', 'harry-clarke', 'simeon-solomon', 'posada-street', 'aldrovandi-monsters', 'lilac-fairy', 'bloch-fishes', 'redoute-lilies', 'wonder-clock', 'bamberg-apocalypse', 'leiden-aratea', 'dore-bible', 'pairraud', 'lenormand-daveluy', 'prophets-sibyls', 'aztec-daysigns', 'tres-riches-heures', 'book-of-wonders', 'ravi-varma', 'tsakli', 'borbonicus', 'jeu-de-la-main', 'petit-etteilla', 'petit-oracle', 'oracle-des-dames', 'lenormand-dondorf', 'lenormand-reutlingen', 'livre-du-destin', 'petit-sorcier', 'ladies-oracle', 'minchiate', 'etteilla', 'grand-lenormand', 'sibylle-salons', 'falconnier-1896', 'french-bonne-aventure', 'elder-futhark', 'ogham', 'geomancy', 'atalanta-fugiens', 'cellarius-harmonia', 'rackham-tales', 'dulac-tales', 'grandville-flowers', 'temple-flora', 'lambspring', 'mucha-panels', 'hevelius-sky', 'kuniyoshi-heroes', 'hiroshige-provinces', 'yoshitoshi-ghosts', 'redoute-roses', 'audubon-birds', 'merian-insects', 'dore-comedy', 'mantegna-tarocchi', 'caraglio-gods',
  'egyptian-pantheon', 'yoshitoshi-moon', 'aesop-fables', 'bauer-folklore']);
// Shown under the featured deck to someone with no history yet.
const STARTER_IDS = ['jtow-pocket', 'rws-1909', 'tarot', 'marseille-dodal'];
// Mock-up of deck shelves (system tabs, filter chips, years, search). Test and local builds only for now.
const SHELVES = true;
const LENORMAND = new Set(['lenormand-daveluy', 'game-of-hope-1799', 'grand-lenormand', 'lenormand-reutlingen', 'lenormand-dondorf']);
const FORTUNE = new Set(['pairraud', 'french-bonne-aventure', 'sibylle-salons', 'etteilla', 'ladies-oracle', 'petit-sorcier', 'livre-du-destin', 'petit-oracle', 'petit-etteilla', 'jeu-de-la-main', 'oracle-des-dames', 'falconnier-1896']);
const MMTC = new Set(['jtow-pocket', 'jtow-2e']);
// Every deck is in exactly one kind; these are the headings in the Cards list.
const KINDS = [
  ['Tarot', (i) => i.id === 'minchiate' || !ORACLE_IDS.has(i.id)],
  ['Lenormand', (i) => LENORMAND.has(i.id)],
  ['Fortune telling', (i) => FORTUNE.has(i.id)],
  ['Oracle', (i) => ORACLE_IDS.has(i.id) && i.id !== 'minchiate' && !LENORMAND.has(i.id) && !FORTUNE.has(i.id)],
];
// Years for decks whose name and subtitle do not give one.
const YEARS = { 'rws-1909': 1909, 'wirth-1889': 1889, 'papus-1909': 1909, 'minchiate-baragioli': 1860, 'cellarius-harmonia': 1660, 'atalanta-fugiens': 1617, 'grand-lenormand': 1845, etteilla: 1850, minchiate: 1850, 'rackham-tales': 1910, 'splendor-solis': 1582 };
// Search reads past accents, curly quotes and capitals, and knows a deck's full name too.
const plain = text => String(text).normalize('NFD').replace(/\p{M}/gu, '').replace(/[’‘]/g, "'").toLowerCase();
const FULL_NAMES = new Map(DECK_CATALOG.map(d => [d.id, d.fullName]));
const searchText = item => plain([item.label, item.shortLabel, item.subtitle, FULL_NAMES.get(item.id) || '', yearOf(item)].join(' '));
const yearOf = item => YEARS[item.id] || Number(`${item.shortLabel} ${item.subtitle}`.match(/1[4-9]\d\d|20[0-2]\d/)?.[0]) || 9999;
const oursFirst = item => MMTC.has(item.id) ? 0 : yearOf(item);
const byYear = list => [...list].sort((a, b) => oursFirst(a) - oursFirst(b));
export const CATEGORIES = SHELVES ? [['sky', 'Astrology'], ['today', 'Today'], ['other', 'Objects'], ['cards', 'Cards'], ['bundles', 'Bundles']]
  : [['favorites', 'Favorites'], ['sky', 'Astrology'], ['today', 'Today'], ['other', 'Objects'], ['tarot', 'Tarot'], ['oracle', 'Oracle']];
const SKY_INSTRUMENTS = new Set(['orrery', 'astrolabe', 'volvelle']);
const SKY_COMPANIONS = ['zodiac', 'celestial-tiles', 'urania-mirror', 'hevelius-sky', 'cellarius-harmonia', 'leiden-aratea', 'yoshitoshi-moon'];
const SKY_ORDER_DESKTOP = { astrolabe: 0, orrery: 1, volvelle: 2 };
const SKY_ORDER_MOBILE = { orrery: 0, astrolabe: 1, volvelle: 2 };
// How much larger than shelf scale the two showcase pieces stand.
const SHOWCASE = 1;
export const categoryOf = item => SKY_INSTRUMENTS.has(item.id) ? 'sky' : item.kind !== 'deck' || item.pile ? 'other'
  : SHELVES ? 'cards' : ORACLE_IDS.has(item.id) ? 'oracle' : 'tarot';

const widthMm = item => (item.kind === 'deck' ? 70 : item.kind === 'ritual' ? item.dimensionsMm.width : 160);

/** Pages left to right: Favorites (one swipe back from home), Today (featured deck over recents), Dice, Tarot, Oracle. Category pages list every tool. */
export function planShelf(items, { recentIds = [], todayId = null, desktop = false, pulled = false, favoriteIds = [], bundles = [] } = {}) {
  const byId = new Map(items.map(item => [item.id, item]));
  const page = (category, rows) => Object.assign(rows.filter(row => row.length), { category });
  // Rows that fit across the drawer; a section is one page that scrolls, however long it gets.
  const fit = (list, most = desktop ? 7 : 5, roomMm = desktop ? 620 : 440) => {
    const rows = [];
    let row = [], used = 0;
    for (const item of list) {
      if (row.length && (apart(item) !== apart(row[0]) || row.length >= most || used + widthMm(item) > roomMm)) { rows.push(row); row = []; used = 0; }
      row.push(item);
      used += widthMm(item);
    }
    if (row.length) rows.push(row);
    return rows;
  };
  const library = category => {
    const order = category === 'sky' ? (desktop ? SKY_ORDER_DESKTOP : SKY_ORDER_MOBILE) : null;
    const list = items.filter(item => categoryOf(item) === category)
      .sort((a, b) => (order ? (order[a.id] ?? 9) - (order[b.id] ?? 9) : 0)
        || shelfOrder(a) - shelfOrder(b) // Objects: dice boxes, then candles and coins, then tile piles, then altar mats
        || (SHELVES && category !== 'other' && category !== 'sky' ? oursFirst(a) - oursFirst(b) : 0));
    if (!list.length) return [];
    const made = page(category, category === 'other' ? fit(list, 5, desktop ? 620 : 480) : category === 'sky' ? fit(list, 7, desktop ? 620 : 460) : fit(list));
    if (category === 'sky') {
      const companions = SKY_COMPANIONS.map(id => byId.get(id)).filter(Boolean);
      if (companions.length) made.companions = fit(companions, desktop ? 7 : 5, desktop ? 620 : 440);
    }
    return [made];
  };
  const featured = byId.get(todayId) || null;
  // Favorites, most recently used first; ones not used lately keep the order they were starred in.
  const rank = id => { const at = recentIds.indexOf(id); return at < 0 ? recentIds.length : at; };
  const starred = [...favoriteIds].sort((a, b) => rank(a) - rank(b)).map(id => byId.get(id)).filter(Boolean);
  const shown = starred.length ? starred : STARTER_IDS.map(id => byId.get(id)).filter(item => item && item !== featured);
  const today = page('today', starred.length ? fit(shown) : fit(shown).slice(0, 1));
  today.featured = featured;
  today.label = starred.length ? 'Favorites' : 'Start here';
  // Each bundle is its own short run of rows under its name and price.
  const sets = bundles.map(b => ({ name: b.name, cents: b.cents, rows: fit(b.decks.map(id => byId.get(id)).filter(Boolean)) }));
  const shop = sets.length ? [Object.assign(page('bundles', sets.flatMap(set => set.rows)), { sets })] : [];
  return [...library('sky'), today, ...library('other'), ...library('cards'), ...library('tarot'), ...library('oracle'), ...shop];
}

// The drawer shows no deck taller than a standard tarot card. A few old decks are far
// bigger than that; they keep their real size once they are on the table.
export const SHELF_MAX_MM = 120;
export function shelfSize({ width, height }) {
  const k = Math.min(1, SHELF_MAX_MM / height);
  return { width: width * k, height: height * k };
}

const shelfOrder = item => item.mat ? 3 : item.kind === 'dice-box' ? 0 : item.kind === 'ritual' ? 1 : 2;
// Dice boxes and altar mats each keep rows of their own.
const apart = item => item.mat ? 'mat' : item.kind === 'dice-box' ? 'box' : '';
function ritualSize({ width, height }, most) {
  const k = Math.min(1, most / height);
  return { width: width * k, height: height * k };
}

export function drawerMetrics(width, height, headerHeight = 56, desktop = false) {
  const peek = desktop ? 0 : width < 360 ? 20 : Math.min(60, 26 + Math.round(Math.max(0, width - 430) * .136));
  const pageWidth = width - 2 * peek;
  const gutter = desktop ? Math.min(52, Math.max(20, Math.floor(width * .075))) : 0;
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
  return { peek, pageWidth, scale, gutter };
}

// Anchor navigation to the widest compact row across all pages, not the current slide.
export function drawerArrowInset(pages, { pageWidth, scale, gutter }) {
  const gap = Math.max(4, Math.min(12, scale * 12));
  // Today's showcases need some room, so the column never gets narrower than this.
  const widest = Math.max(Math.min(600, pageWidth - 2 * gutter), ...pages.flat().map(row =>
    row.reduce((width, item) => width + Math.max(86, item.dimensionsMm.width) * scale + 8, 0)
    + Math.max(0, row.length - 1) * gap));
  const buttonWidth = Math.min(38, gutter - 6);
  return Math.max(3, Math.floor((pageWidth - widest) / 2 - buttonWidth - 18));
}

// Desktop: every page sits in one centered column, with the arrows just outside it.
export function drawerColumnWidth(metrics, inset) {
  const buttonWidth = Math.min(38, metrics.gutter - 6);
  return Math.min(metrics.pageWidth - 2 * metrics.gutter, metrics.pageWidth - 2 * (inset + buttonWidth + 18));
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

  _homeIndex() { return Math.max(0, this.pages?.findIndex(page => page.category === 'today') ?? 0); }

  // The drawer opens on the section you were last looking at, and on Today the first time.
  _openIndex() {
    let last = this.lastSection;
    if (!last) try { last = localStorage.getItem('mm_drawer_section'); } catch (_) {}
    const index = last ? this.pages?.findIndex(page => page.category === last) ?? -1 : -1;
    return index >= 0 ? index : this._homeIndex();
  }

  // The first rows only: touching any other deck starts loading its faces before the tap is done.
  _warmCurrentPage() {
    const page = this.pages?.[this.pageIndex] || [];
    const ids = [page.featured, ...page.flat().slice(0, 12)].filter(Boolean)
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
    this.drawerEl.setAttribute('aria-hidden', 'false');
    this.scrimEl.classList.add('is-open');
    this.handleEl.setAttribute('aria-expanded', 'true');
    this._warmCurrentPage();
    if (this.pages?.[this.pageIndex]?.category === 'sky') this.skyCallout?.refresh();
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
      pulled: Boolean(dayCard()), favoriteIds: readFavorites(), bundles: bundleList(),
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
        const dm = item.kind === 'ritual' ? ritualSize(item.dimensionsMm, rows.category === 'sky' && SKY_INSTRUMENTS.has(item.id) ? 400 : 165) : shelfSize(item.dimensionsMm);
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
          <div class="drawer-item-title">${item.shortLabel || item.label}</div>
          ${rows.category === 'cards' && yearOf(item) < 9999 && !/\d{4}/.test(item.shortLabel) ? `<div class="drawer-item-year">${yearOf(item)}</div>` : ''}
          ${isNewTool(item) ? '<span class="cubby-new">New</span>' : ''}`;
        const tool = tile.querySelector('.cubby-tool');
        tool.appendChild(this._toolFace(item, w, h, rows.category !== 'today'));
        this._bindItemInteractions(tile, item);
        markTile(tile, item, this.items && featuredDeck(this.items));
        return tile;
      };
      if (rows.featured) {
        pageEl.classList.add('is-today');
      }
      if (rows.category === 'sky') {
        this.skyCallout = buildSkyCallout({
          onOpenOrrery: () => { this.close(); window.__MM_ORRERY__?.place({ openNow: true }); },
          onOpenVolvelle: () => { this.close(); window.__MM_VOLVELLE__?.place({ openNow: true }); },
        });
        pageEl.appendChild(this.skyCallout.el);
      }
      // Today: the day's pull and the featured deck side by side, recents on the shelf below.
      let rowHome = pageEl;
      if (rows.featured) {
        const grid = document.createElement('div');
        grid.className = 'drawer-today';
        const daily = document.createElement('div');
        daily.className = 'drawer-today-daily';
        daily.append(makeLabel('Daily pull'), this._dayCardSlot(rows.featured, pxPerMm));
        const spot = document.createElement('div');
        spot.className = 'drawer-today-featured';
        spot.append(makeLabel('Today’s featured deck'), this._featuredShelf(rows.featured, makeTile(rows.featured, SHOWCASE), pxPerMm));
        grid.append(daily, spot);
        rowHome = document.createElement('div');
        rowHome.className = 'drawer-today-recent';
        rowHome.style.setProperty('--fav-cols', Math.max(5, ...rows.map(r => r.length)));
        pageEl.append(grid, rowHome);
      }
      if (rows.label) rowHome.appendChild(makeLabel(rows.label));
      if (rows.category === 'favorites' && !rows.length) {
        const empty = document.createElement('p');
        empty.className = 'drawer-empty';
        empty.textContent = 'Pick up a deck and tap its star to keep it here.';
        rowHome.appendChild(empty);
      }
      if (rows.category === 'today' && rows.label === 'Start here') {
        const hint = document.createElement('p');
        hint.className = 'drawer-hint';
        hint.textContent = 'Tap a deck’s star and your favorites land here.';
        pageEl.appendChild(hint);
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
      if (rows.category === 'cards') this._shelfFilters(pageEl, rows, addRow);
      else if (rows.sets) this._bundleShelves(pageEl, rows.sets, addRow);
      else for (const row of rows) addRow(row, rowHome);
      if (rows.companions?.length) {
        const sub = makeLabel('Celestial tools');
        sub.classList.add('drawer-sky-companions-label');
        rowHome.appendChild(sub);
        for (const row of rows.companions) addRow(row, rowHome);
      }
      this.trackEl.appendChild(pageEl);
    }
    // One shelf edge for the whole drawer, at the height Today needs; it stays put while the sections slide.
    this.shelfSizer?.disconnect();
    const grid = this.trackEl.querySelector('.drawer-today');
    if (grid && window.ResizeObserver) {
      this.shelfSizer = new ResizeObserver(() => {
        const recent = this.trackEl.querySelector('.drawer-today-recent');
        if (!recent?.offsetHeight) return; // drawer not laid out yet
        const top = recent.getBoundingClientRect().top - this.shelfEl.getBoundingClientRect().top;
        this.shelfEl.style.setProperty('--shelf', Math.round(top) + 'px');
      });
      this.shelfSizer.observe(grid);
    }
    // Named tabs stand where the page dots were.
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
    // The section names sit in the drawer's bottom lip.
    const lip = this.drawerEl?.querySelector?.('.drawer-bottom-grip');
    if (lip) lip.prepend(this.pipsEl);
    else this.shelfEl.after(this.pipsEl);
    this.navButtons = [-1, 1].map(direction => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'drawer-nav-arrow ' + (direction < 0 ? 'is-prev' : 'is-next');
      button.setAttribute('aria-label', direction < 0 ? 'Previous tools' : 'Next tools');
      button.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="' + (direction < 0 ? 'M15 5 8 12l7 7' : 'M9 5l7 7-7 7') + '" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      button.addEventListener('click', () => this._goToPage(this.pageIndex + direction));
      this.shelfEl.appendChild(button);
      return button;
    });
    this._goToPage(this._openIndex());
    this.setOnTable([...this.onTable]);
  }

  // Every bundle with its price and the decks inside it, in one scrolling list.
  _bundleShelves(pageEl, sets, addRow) {
    pageEl.classList.add('is-cards');
    const home = document.createElement('div');
    home.className = 'drawer-page-body';
    pageEl.scroller = home;
    for (const set of sets) {
      const label = document.createElement('div');
      label.className = 'drawer-page-label';
      label.textContent = `${set.name.replace(/ bundle$/, '')} · ${set.rows.flat().length} decks · $${(set.cents / 100).toFixed(2)}`;
      home.appendChild(label);
      for (const row of set.rows) addRow(row, home);
    }
    pageEl.append(home);
  }

  // Search box and section names above the cards. The decks run in one list under a heading for each kind;
  // a name scrolls to its heading, and you can carry on browsing from there.
  _shelfFilters(pageEl, rows, addRow) {
    const all = rows.flat();
    // Runes and tiles live under Objects, but someone searching for them here should find them.
    const searchable = [...all, ...this.items.filter(item => item.pile)];
    pageEl.classList.add('is-cards');
    const bar = document.createElement('div');
    bar.className = 'drawer-filters';
    const search = document.createElement('input');
    search.type = 'search';
    search.className = 'drawer-search';
    search.placeholder = 'Search decks';
    search.setAttribute('aria-label', 'Search decks');
    search.addEventListener('keydown', e => e.stopPropagation());
    const chips = document.createElement('div');
    chips.className = 'drawer-chips';
    chips.setAttribute('role', 'group');
    chips.setAttribute('aria-label', 'Jump to a kind of deck');
    const home = document.createElement('div');
    home.className = 'drawer-page-body';
    pageEl.scroller = home; // search and section names stay put while the decks scroll
    const most = this.desktopMedia?.matches ? 7 : 5;
    const lay = list => { for (let i = 0; i < list.length; i += most) addRow(list.slice(i, i + most), home); };
    const headings = [];
    // How far the list must scroll to put a heading at the top
    const offsetOf = label => label.getBoundingClientRect().top - home.getBoundingClientRect().top + home.scrollTop;
    let current = null;
    const mark = () => {
      let at = headings.length ? 0 : -1;
      if (home.clientHeight) headings.forEach((label, i) => { if (offsetOf(label) <= home.scrollTop + 40) at = i; }); // not laid out yet: the top
      if (at >= 0 && home.scrollTop > 0 && home.scrollTop + home.clientHeight >= home.scrollHeight - 2) at = headings.length - 1;
      const button = chips.children[at] || null;
      if (button === current) return;
      current = button;
      for (const other of chips.children) other.setAttribute('aria-current', String(other === button));
      if (button) chips.scrollTo?.({ left: button.offsetLeft - (chips.clientWidth - button.offsetWidth) / 2, behavior: 'smooth' });
    };
    const show = () => {
      const words = plain(search.value.trim());
      this.cancelPreviewGesture?.();
      this._dismissPreview();
      this.facePreview.remove?.();
      home.innerHTML = '';
      headings.length = 0;
      const found = words ? searchable.filter(item => words.split(/\s+/).every(word => searchText(item).includes(word))) : null;
      if (found) lay(found);
      else for (const [name, fits] of KINDS) {
        const label = document.createElement('div');
        label.className = 'drawer-page-label';
        label.textContent = name;
        headings.push(label);
        home.appendChild(label);
        lay(all.filter(fits));
      }
      if (found && !found.length) home.innerHTML = '<p class="drawer-empty">No deck matches that.</p>';
      home.scrollTop = 0;
      current = undefined;
      mark();
      this.setOnTable([...this.onTable]);
    };
    KINDS.forEach(([name], i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'drawer-chip';
      button.textContent = name;
      button.addEventListener('click', () => {
        if (search.value) { search.value = ''; show(); }
        this.cancelPreviewGesture?.();
        this._dismissPreview();
        const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        home.scrollTo({ top: i ? offsetOf(headings[i]) : 0, behavior: calm ? 'auto' : 'smooth' });
      });
      chips.appendChild(button);
    });
    home.addEventListener('scroll', mark, { passive: true });
    search.addEventListener('input', show);
    bar.append(search, chips);
    pageEl.append(bar, home);
    show();
  }

  _sizeCarousel() {
    if (!this.trackEl) return;
    const width = this.shelfEl.clientWidth || Math.min(680, window.innerWidth || 375);
    const height = window.visualViewport?.height || window.innerHeight || 860;
    const metrics = drawerMetrics(width, height, this.getHeaderBottom(), Boolean(this.pointerMedia?.matches));
    this.carouselMetrics = metrics;
    this.shelfEl.style.setProperty('--drawer-peek', metrics.peek + 'px');
    this.shelfEl.style.setProperty('--drawer-gutter', metrics.gutter + 'px');
    const inset = this.pointerMedia?.matches ? drawerArrowInset(this.pages, metrics) : 3;
    this.shelfEl.style.setProperty('--drawer-nav-inset', inset + 'px');
    this.shelfEl.style.setProperty('--drawer-column', drawerColumnWidth(metrics, inset) + 'px');
    this.shelfEl.style.setProperty('--px-mm', metrics.scale.toFixed(4));
    this.drawerEl.style.setProperty('--drawer-wood-extra', ((this.pages.length - 1) * metrics.pageWidth + 180) + 'px');
    this._positionCarousel();
    return metrics;
  }

  _positionCarousel(dx = 0) {
    if (!this.trackEl || !this.carouselMetrics) return;
    const { peek, pageWidth } = this.carouselMetrics;
    const travel = -this.pageIndex * pageWidth + dx;
    this.trackEl.style.transform = `translate3d(${peek + travel}px,0,0)`;
    // Same travel as the tools, but on a separately clipped compositor layer.
    this.drawerEl.style.setProperty('--drawer-wood-x', travel + 'px');
  }

  // Onboarding previews the real lid and tray, but can never place a tool.
  showDicePage() { this._showReturnPage('tarot'); }

  showTodayPage() { this._goToPage(this._homeIndex()); }
  showPage(category) { const at = this.pages.findIndex(page => page.category === category); if (at >= 0) this._goToPage(at); }
  showDecksPage() { this._goToPage(this.pages.findIndex(page => page.category === 'cards')); }

  // Scroll the deck list on its own, for the guide
  scrollDecks(to, ms, done) {
    const page = this.pageEls[this.pageIndex];
    const el = page?.querySelector('.drawer-page-body') || page;
    if (!el) { done?.(); return; }
    const from = el.scrollTop, goal = to === 'end' ? Math.max(0, el.scrollHeight - el.clientHeight) : 0;
    const began = performance.now();
    const step = (now) => {
      if (!this.isOpen) return; // the guide was skipped
      const t = Math.min(1, (now - began) / ms);
      el.scrollTop = from + (goal - from) * (0.5 - Math.cos(Math.PI * t) / 2);
      if (t < 1) requestAnimationFrame(step); else done?.();
    };
    requestAnimationFrame(step);
  }

  showDiceDemo() {
    if (!this.isOpen) return false;
    const tile = this.pageEls[this.pageIndex]?.querySelector('[data-deck-id="tarot"]');
    if (!tile || this.onTable.has('tarot')) return false;
    this._dismissPreview();
    if (!this.facePreview.show('tarot', tile)) return false;
    this.previewTile = tile;
    tile.classList.add('is-previewing');
    tile.setAttribute('aria-expanded', 'true');
    return true;
  }

  dismissDiceDemo() { this._dismissPreview(); }

  visibleDiceBounds() {
    const tiles = this.pageEls[this.pageIndex]?.querySelectorAll('[data-kind="dice-box"]') || [];
    const rects = [...tiles].map(tile => tile.getBoundingClientRect()).filter(r => r.width && r.height);
    if (!rects.length) return null;
    const left = Math.max(0, Math.min(...rects.map(r => r.left)));
    const right = Math.min(window.innerWidth, Math.max(...rects.map(r => r.right)));
    const top = Math.min(...rects.map(r => r.top));
    const bottom = Math.max(...rects.map(r => r.bottom));
    return { left, right, top, bottom, width: right - left, height: bottom - top };
  }

  // A programmatic page turn uses the same track, wood, pips and asset warming as a swipe.
  advancePage() {
    if (this.pages.length < 2) return;
    this._goToPage(this.pageIndex < this.pages.length - 1 ? this.pageIndex + 1 : this.pageIndex - 1);
  }

  _goToPage(index) {
    if (!this.pages?.length) return;
    this.cancelPreviewGesture?.();
    this._dismissPreview();
    this.facePreview.remove?.();
    this.pageIndex = Math.max(0, Math.min(this.pages.length - 1, index));
    this.trackEl.classList.remove('is-swiping');
    this.drawerEl.classList.remove('is-carousel-swiping');
    this._positionCarousel();
    this.pageEls.forEach((page, i) => {
      const active = i === this.pageIndex;
      page.inert = !active;
      page.setAttribute('aria-hidden', String(!active));
      page.classList.toggle('is-current', active);
    });
    const category = this.pages[this.pageIndex].category;
    this.shelfEl.classList.toggle('is-today', category === 'today');
    this.pipEls.forEach(tab => tab.setAttribute('aria-current', tab.tabCategory === category ? 'true' : 'false'));
    if (this.navButtons) {
      this.navButtons[0].disabled = this.pageIndex === 0;
      this.navButtons[1].disabled = this.pageIndex === this.pages.length - 1;
      this.navButtons.forEach(b => b.hidden = this.pages.length < 2);
    }
    if (!this.isOpen) return;
    this.lastSection = category;
    try { localStorage.setItem('mm_drawer_section', category); } catch (_) {}
    this._warmCurrentPage();
    if (category === 'sky') this.skyCallout?.refresh();
  }

  _bindCarousel() {
    let swipe = null, coasting = 0;
    this._finishCarousel = () => {
      swipe = null;
      this.trackEl.classList.remove('is-swiping');
      this.drawerEl.classList.remove('is-carousel-swiping');
      this._positionCarousel();
    };
    this.drawerEl.addEventListener('pointerdown', e => {
      if (!this.isOpen || e.isPrimary === false || (e.pointerType === 'mouse' && e.button !== 0)
          || e.target.closest('button, input, .drawer-chips, .drawer-bottom-grip')) return;
      globalThis.cancelAnimationFrame?.(coasting);
      const page = this.pageEls[this.pageIndex]?.scroller || this.pageEls[this.pageIndex];
      swipe = { id:e.pointerId, x:e.clientX, y:e.clientY, axis:null, time:performance.now(), page, top: page?.scrollTop || 0,
        scrolls: Boolean(page && page.scrollHeight > page.clientHeight + 4), trail: [] };
    });
    window.addEventListener('pointermove', e => {
      if (!swipe || swipe.id !== e.pointerId) return;
      const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y;
      if (!swipe.axis && Math.hypot(dx,dy) > 12) {
        if (Math.abs(dx) > Math.abs(dy)*1.05) {
          swipe.axis = 'x';
          this.cancelPreviewGesture?.();
          this._dismissPreview();
          this.facePreview.remove?.();
          this.trackEl.classList.add('is-swiping');
          this.drawerEl.classList.add('is-carousel-swiping');
        } else if (Math.abs(dy) > Math.abs(dx)*1.05) swipe.axis = 'y';
      }
      if (swipe.axis === 'y' && swipe.scrolls && !this.drawerEl.classList.contains('is-dragging-out')) {
        e.preventDefault();
        swipe.page.scrollTop = swipe.top - dy;
        swipe.trail.push({ y: e.clientY, t: performance.now() });
        if (swipe.trail.length > 4) swipe.trail.shift();
        return;
      }
      if (swipe.axis !== 'x') return;
      e.preventDefault();
      // Elastic resistance at the beginning and end, no wraparound.
      const edge = (this.pageIndex === 0 && dx > 0) || (this.pageIndex === this.pages.length-1 && dx < 0);
      const limit = this.carouselMetrics.pageWidth;
      this._positionCarousel(edge ? Math.max(-80,Math.min(80,dx*.24)) : Math.max(-limit, Math.min(limit, dx)));
    }, { passive:false });
    window.addEventListener('pointerup', e => {
      if (!swipe || swipe.id !== e.pointerId) return;
      const st = swipe, dx = e.clientX - st.x;
      this._finishCarousel();
      if (st.axis === 'y' && st.scrolls && st.trail.length > 1 && performance.now() - st.trail.at(-1).t < 80) {
        let speed = (st.trail[0].y - st.trail.at(-1).y) / Math.max(1, st.trail.at(-1).t - st.trail[0].t) * 16; // carry on after a flick
        const coast = () => {
          st.page.scrollTop += speed;
          speed *= 0.93;
          if (Math.abs(speed) > 0.5) coasting = requestAnimationFrame(coast);
        };
        coasting = requestAnimationFrame(coast);
      }
      if (st.axis === 'x') {
        const threshold = Math.min(65, this.carouselMetrics.pageWidth*.18);
        const flick = Math.abs(dx) > 24 && Math.abs(dx) / Math.max(1,performance.now()-st.time) > .45;
        if (Math.abs(dx) >= threshold || flick) this._goToPage(this.pageIndex + (dx<0 ? 1 : -1));
      } else if (!st.axis && Math.hypot(dx,e.clientY-st.y) <= TAP_SLOP) {
        // Tap the visible neighbor instead of swiping.
        const rect = this.shelfEl.getBoundingClientRect();
        if (st.y>=rect.top && st.y<=rect.bottom) {
          if (st.x<rect.left+this.carouselMetrics.peek && this.pageIndex>0) this._goToPage(this.pageIndex-1);
          else if (st.x>rect.right-this.carouselMetrics.peek && this.pageIndex<this.pages.length-1) this._goToPage(this.pageIndex+1);
        }
      }
    });
    window.addEventListener('pointercancel', e => { if (swipe?.id === e.pointerId) this._finishCarousel(); });
    this.desktopMedia?.addEventListener?.('change', () => {
      this._finishCarousel();
      this._renderShelf();
    });
    this.pointerMedia?.addEventListener?.('change', () => { this._finishCarousel(); this._sizeCarousel(); });
    window.addEventListener('resize', () => { this._finishCarousel(); this._sizeCarousel(); });
    // A wheel or trackpad gesture keeps the direction it starts in: drifting sideways while
    // scrolling down a list must not turn the page.
    let wheelTotal = 0, wheelTime = 0, wheelTurned = false, wheelAxis = null, driftX = 0, driftY = 0;
    this.drawerEl.addEventListener('wheel', e => {
      if (!this.isOpen || this.handleEl.disabled || !(this.pointerMedia?.matches || this.desktopMedia?.matches) || this.pages.length < 2) return;
      if ((!e.deltaX && !e.deltaY) || e.ctrlKey) return;
      e.preventDefault();
      const now = performance.now();
      if (now - wheelTime > 180) { wheelTotal = driftX = driftY = 0; wheelTurned = false; wheelAxis = null; }
      wheelTime = now;
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 120 : 1;
      if (!wheelAxis) {
        driftX += Math.abs(e.deltaX) * unit; driftY += Math.abs(e.deltaY) * unit;
        if (driftX + driftY >= 10) wheelAxis = driftX > driftY * 2 ? 'x' : 'y'; // sideways has to be clearly meant
      }
      const horizontal = wheelAxis === 'x';
      const page = this.pageEls[this.pageIndex]?.scroller || this.pageEls[this.pageIndex];
      if (!horizontal && page && page.scrollHeight > page.clientHeight + 4) { page.scrollTop += e.deltaY * unit; return; }
      if (!wheelAxis || wheelTurned) return;
      wheelTotal += (horizontal ? e.deltaX : e.deltaY) * unit;
      if (Math.abs(wheelTotal) >= (horizontal ? 40 : 30)) {
        this._goToPage(this.pageIndex + Math.sign(wheelTotal));
        wheelTurned = true;
      }
    }, {passive:false});
    window.visualViewport?.addEventListener('resize', () => { this._finishCarousel(); this._sizeCarousel(); });
    this.drawerEl.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        this._goToPage(this.pageIndex + (e.key === 'ArrowRight' ? 1 : -1));
        this.pipEls.find(tab => tab.tabCategory === this.pages[this.pageIndex].category)?.focus();
      }
    });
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
      const dx = e.clientX - dragState.startX;
      const dy = e.clientY - dragState.startY;
      if (Math.hypot(dx, dy) > TAP_SLOP) {
        dragState.moved = true;
        this._dismissPreview();
      }

      if (!dragState.draggingOut && !dragState.canceledForScroll) {
        if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.05) {
          // Horizontal swipes belong to the whole drawer carousel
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
    // Tap or pull-down on header handle to open/close drawer 1:1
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
      if (handleDrag.moved) {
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
      if (st.wasOpen) {
        if (dy < -36) this.close();
        else this.open();
      } else {
        if (dy > 36) this.open();
        else this.close();
      }
    };

    this.handleEl.addEventListener('pointerup', finishHandleDrag);
    this.handleEl.addEventListener('pointercancel', finishHandleDrag);

    // Swipe up on bottom grip or empty area of drawer to close
    let drawerSwipe = null;
    this.drawerEl.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.drawer-item, button:not(.drawer-tab)')) return;
      const page = e.target.closest?.('.drawer-carousel-page');
      if (page && page.scrollHeight > page.clientHeight + 4) return; // an upward swipe here scrolls the list
      drawerSwipe = {
        pointerId: e.pointerId,
        startY: e.clientY,
        startX: e.clientX,
        height: this.drawerEl.offsetHeight || 220,
        moved: false,
        horizontal: false,
      };
    });
    window.addEventListener('pointermove', (e) => {
      if (!drawerSwipe || e.pointerId !== drawerSwipe.pointerId) return;
      const dy = e.clientY - drawerSwipe.startY;
      const dx = e.clientX - drawerSwipe.startX;
      if (!drawerSwipe.moved && Math.abs(dx)>12 && Math.abs(dx)>Math.abs(dy)*1.05) drawerSwipe.horizontal=true;
      if (!drawerSwipe.horizontal && dy < -8 && Math.abs(dy)>Math.abs(dx)*1.05) {
        drawerSwipe.moved = true;
        this.drawerEl.classList.add('is-dragging');
        const nextY = Math.max(-drawerSwipe.height, Math.min(0, dy));
        this.drawerEl.style.transform = `translate3d(0, ${Math.round(nextY)}px, 0)`;
      }
    });
    window.addEventListener('pointerup', (e) => {
      if (!drawerSwipe || e.pointerId !== drawerSwipe.pointerId) return;
      const dy = e.clientY - drawerSwipe.startY;
      const moved = drawerSwipe.moved;
      drawerSwipe = null;
      this.drawerEl.classList.remove('is-dragging');
      if (moved) {
        if (dy < -36) this.close();
        else this.open();
      }
    });

    window.addEventListener('pointercancel', () => {
      if (drawerSwipe?.moved) this.open();
      drawerSwipe = null;
    });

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
