import { TABLE_TOOLS, isNewTool } from './tools.js?v=143';
import { DrawerPreview, TAP_SLOP } from './drawer-preview.js?v=17';
import { readRecents, recentBlock } from './recents.js?v=3';
import { featuredDeck, dayKey, dayCard, BLURBS } from './daily.js?v=3';
import { getDiceBoxCanvases } from './wood.js?v=75';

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
// Curate the entry page rather than grouping exclusively by brand. The
// featured slot is static for now; a daily selection can replace it later.
const FEATURED_DECK_ID = 'sola-busca';
const FRONT_CARD_IDS = ['jtow-pocket', 'rws-1909', FEATURED_DECK_ID, 'marseille-dodal', 'wirth-1889'];
const FRONT_LOWER_IDS = ['papus-1909', 'tarot', 'arcane'];
// The first page can open on today's deck (its own column) and two columns of recent tools,
// with the catalog carrying on beside them.
function planFirst(items, recentIds, todayId, { maxCount, maxMm }, planRest) {
  const today = items.find(item => item.id === todayId);
  const others = items.filter(item => item !== today);
  const rows = recentBlock(recentIds, others);
  const recentIdsShown = new Set(rows.flat().map(item => item.id));
  if (!recentIdsShown.size && !today) return null;
  const byId = new Map(others.map(item => [item.id, item]));
  const front = [...FRONT_CARD_IDS, ...FRONT_LOWER_IDS].map(id => byId.get(id)).filter(Boolean);
  const queue = [...new Set([...front, ...others])].filter(item => !recentIdsShown.has(item.id));
  const mm = item => (item.kind === 'deck' ? 70 : 160);
  // Today's column takes two cards' room from each row.
  const count = today ? maxCount - 2 : maxCount, room = today ? maxMm - 140 : maxMm;
  const first = rows.map(recent => {
    const row = [...recent];
    let used = row.reduce((sum, item) => sum + mm(item), 0);
    for (let i = 0; i < queue.length && row.length < count;) {
      if (used + mm(queue[i]) > room) { i += 1; continue; }
      used += mm(queue[i]);
      row.push(...queue.splice(i, 1));
    }
    return row;
  }).filter(row => row.length);
  if (recentIdsShown.size) first.recent = recentIdsShown;
  if (today) first.today = today;
  return [first, ...planRest(queue)];
}
function planTail(cards, boxes) {
  const pages = [];
  // One box can share a page with nine decks: five above, four alongside. Start the lower row with the box so it
  // peeks immediately after the boxes on the previous page.
  while (boxes.length && cards.length) {
    // Avoid leaving a lone tool on the final slide as the library grows.
    const remainingPageCount = Math.ceil((cards.length + boxes.length) / 10);
    const take = Math.min(9, Math.max(1, Math.ceil((cards.length + boxes.length) / remainingPageCount) - 1));
    const group = cards.splice(0, take);
    const split = Math.ceil((group.length + 1) / 2);
    pages.push([group.slice(0, split), [boxes.shift(), ...group.slice(split)]].filter(row => row.length));
  }
  const count = Math.ceil(cards.length / 10);
  for (let i = 0; i < count; i++) {
    const start = Math.floor(i * cards.length / count);
    const end = Math.floor((i+1) * cards.length / count);
    const group = cards.slice(start, end);
    const split = Math.ceil(group.length / 2);
    pages.push([group.slice(0, split), group.slice(split)].filter(row => row.length));
  }
  while (boxes.length) pages.push([boxes.splice(0, 3), boxes.splice(0, 3)].filter(row => row.length));
  return pages;
}
function planDesktopTail(cards, boxes) {
  const pages = [];
  while (cards.length) {
    const group = cards.splice(0, 14);
    const split = Math.ceil(group.length / 2);
    pages.push([group.slice(0, split), group.slice(split)].filter(row => row.length));
  }
  while (boxes.length) pages.push([boxes.splice(0,3), boxes.splice(0,3)].filter(row=>row.length));
  return pages;
}
export function planDrawerPages(items, recentIds = [], todayId = null) {
  const opening = planFirst(items, recentIds, todayId, { maxCount: 5, maxMm: 440 },
    rest => planTail(rest.filter(item => item.row !== 'boxes'), rest.filter(item => item.row === 'boxes')));
  if (opening) return opening;
  const byId = new Map(items.map(item => [item.id, item]));
  const pick = ids => ids.map(id => byId.get(id)).filter(Boolean);
  const first = [pick(FRONT_CARD_IDS), pick(FRONT_LOWER_IDS)].filter(row => row.length);
  const placed = new Set(first.flat().map(item => item.id));
  const cards = items.filter(item => !placed.has(item.id) && item.row !== 'boxes');
  const boxes = items.filter(item => !placed.has(item.id) && item.row === 'boxes');
  return [...(first.length ? [first] : []), ...planTail(cards, boxes)];
}

// Wider mouse-driven drawer: reveal a larger curated selection on the first page.
export function planDesktopDrawerPages(items, recentIds = [], todayId = null) {
  const opening = planFirst(items, recentIds, todayId, { maxCount: 7, maxMm: 620 },
    rest => planDesktopTail(rest.filter(item => item.row !== 'boxes'), rest.filter(item => item.row === 'boxes')));
  if (opening) return opening;
  const byId = new Map(items.map(item => [item.id, item]));
  const top = [...FRONT_CARD_IDS, 'papus-1909', 'etteilla-i-1789'].map(id => byId.get(id)).filter(Boolean);
  const boxes = items.filter(item => item.row === 'boxes');
  const firstBoxes = boxes.splice(0, 3);
  const used = new Set([...top, ...firstBoxes].map(item => item.id));
  const cards = items.filter(item => item.row !== 'boxes' && !used.has(item.id));
  // Bring more historic artwork onto the first page rather than duplicating our Oz artwork.
  const extras = cards.filter(item => item.row === 'vintage').slice(0, 2);
  const moreUsed = new Set(extras.map(item => item.id));
  const rest = cards.filter(item => !moreUsed.has(item.id));
  const pages = [[top, [...firstBoxes, ...extras]].filter(row => row.length)].filter(page => page.length);
  return [...pages, ...planDesktopTail(rest, boxes)];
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
  const widest = Math.max(0, ...pages.flat().map(row =>
    row.reduce((width, item) => width + Math.max(86, item.dimensionsMm.width) * scale + 8, 0)
    + Math.max(0, row.length - 1) * gap));
  const buttonWidth = Math.min(38, gutter - 6);
  return Math.max(3, Math.floor((pageWidth - widest) / 2 - buttonWidth - 18));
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
    this._bindCarousel();
    this._bindEvents();
    // Avoid competing with startup art; warm the first visible page only after load/idle.
    const warm = () => {
      if (this.pageIndex === 0) this._warmCurrentPage();
    };
    const schedule = () => {
      if (window.requestIdleCallback) window.requestIdleCallback(warm, { timeout: 2000 });
      else setTimeout(warm, 400);
    };
    if (document.readyState === 'complete') schedule();
    else window.addEventListener('load', schedule, { once: true });
  }

  // What the first page depends on: the date and the recent tools.
  _shelfKey() { return `${dayKey()} ${Boolean(dayCard())} ${readRecents().join()}`; }

  _warmCurrentPage() {
    const page = this.pages?.[this.pageIndex] || [];
    const ids = [page.today, ...page.flat()].filter(Boolean)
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
    this.isOpen = true;
    this._sizeCarousel?.();
    this.drawerEl.classList.remove('is-dragging', 'is-dragging-out');
    this.drawerEl.style.transform = '';
    this.drawerEl.classList.add('is-open');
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

  updatePutAwayDropZone(active, clientY = 999, toolId = null) {
    if (!active) {
      this.returnOpenedDrawer = false;
      this.dropZoneEl?.classList.remove('is-visible', 'is-armed');
      return false;
    }
    const armed = this.isInPutAwayZone(clientY);
    // Stay shut while another deck is still out; only putting away the last one opens the drawer.
    if (armed && !this.isOpen && !this.handleEl.disabled && !this.stayClosedFor?.(toolId)) {
      this.open();
      this.returnOpenedDrawer = this.isOpen;
      if (this.isOpen) this._showReturnPage(toolId);
    } else if (!armed && this.returnOpenedDrawer) {
      this.close();
      this.returnOpenedDrawer = false;
    }
    this.dropZoneEl?.classList.toggle('is-visible', !this.isOpen);
    this.dropZoneEl?.classList.toggle('is-armed', armed && !this.isOpen);
    return armed;
  }

  _showReturnPage(toolId) {
    const index = this.pages.findIndex(rows => rows.today?.id === toolId || rows.some(row => row.some(item => item.id === toolId)));
    if (index >= 0 && index !== this.pageIndex) this._goToPage(index);
  }

  isInPutAwayZone(clientY) {
    const bottom = this.isOpen ? this.drawerEl.offsetHeight : this.getHeaderBottom() + 74;
    return Number.isFinite(clientY) && clientY >= 0 && clientY <= bottom;
  }

  finishPutAwayDrag(clientY, { cancelled = false, toolId = null } = {}) {
    let away = !cancelled && !this.handleEl.disabled && this.isInPutAwayZone(clientY);
    if (away && !this.isOpen && !this.stayClosedFor?.(toolId)) {
      this.open();
      away = this.isOpen;
    }
    if (away) this._showReturnPage(toolId);
    else if (this.returnOpenedDrawer) this.close();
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
    const recentIds = readRecents();
    const plan = this.desktopMedia?.matches ? planDesktopDrawerPages : planDrawerPages;
    this.pages = plan(this.items, recentIds, featuredDeck(this.items));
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
      pageEl.setAttribute('aria-label', `Page ${pageIndex + 1} of ${this.pages.length}`);
      this.pageEls.push(pageEl);
      const makeLabel = text => {
        const label = document.createElement('div');
        label.className = 'drawer-page-label';
        label.textContent = text;
        return label;
      };
      const makeTile = (item, grow = 1) => {
        const dm = item.dimensionsMm;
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
            <div class="cubby-tool ${item.kind === 'deck' ? 'is-deck' : 'is-box'}${item.pile ? ' is-pile' : ''}" style="--deck-edge:${item.edgeColor || '#6b4524'}"></div>
          </div>
          <div class="drawer-item-title">${item.shortLabel || item.label}</div>
          ${isNewTool(item) ? '<span class="cubby-new">New</span>' : ''}`;
        const tool = tile.querySelector('.cubby-tool');
        tool.appendChild(this._toolFace(item, w, h));
        this._bindItemInteractions(tile, item);
        return tile;
      };
      let bodyEl = pageEl;
      if (rows.today) {
        pageEl.classList.add('has-today');
        const todayEl = document.createElement('div');
        todayEl.className = 'drawer-today';
        const blurb = document.createElement('p');
        blurb.className = 'drawer-today-blurb';
        blurb.textContent = BLURBS[rows.today.id] || '';
        todayEl.append(makeLabel('Today’s featured deck'), makeTile(rows.today, Math.min(155 / rows.today.dimensionsMm.height, 100 / rows.today.dimensionsMm.width)), blurb);
        if (!dayCard()) {
          const pull = document.createElement('button');
          pull.type = 'button';
          pull.className = 'drawer-today-pull';
          pull.textContent = 'Pull card';
          pull.setAttribute('aria-label', 'Pull your card of the day');
          pull.addEventListener('click', () => globalThis.dispatchEvent(new Event('mm:daycard')));
          todayEl.appendChild(pull);
        }
        bodyEl = document.createElement('div');
        bodyEl.className = 'drawer-page-body';
        pageEl.append(todayEl, bodyEl);
      }
      if (rows.recent) bodyEl.appendChild(makeLabel('Recent'));
      for (const row of rows) {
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
          if (rows.recent?.has(item.id) && !rows.recent.has(row[row.indexOf(item) + 1]?.id)) tile.classList.add('is-last-recent');
          rowEl.appendChild(tile);
        }
        bodyEl.appendChild(rowEl);
      }
      this.trackEl.appendChild(pageEl);
    }
    this.pipsEl = document.createElement('div');
    this.pipsEl.className = 'drawer-carousel-pips';
    this.pipsEl.setAttribute('role', 'group');
    this.pipsEl.setAttribute('aria-label', 'Choose drawer page');
    for (let i = 0; i < this.pages.length; i++) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'drawer-carousel-pip';
      button.setAttribute('aria-label', `Drawer page ${i+1} of ${this.pages.length}`);
      button.addEventListener('click', () => this._goToPage(i));
      this.pipEls.push(button);
      this.pipsEl.appendChild(button);
    }
    this.pipsEl.hidden = this.pages.length < 2;
    this.shelfEl.after(this.pipsEl);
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
    this._goToPage(0);
    this.setOnTable([...this.onTable]);
  }

  _sizeCarousel() {
    if (!this.trackEl) return;
    const width = this.shelfEl.clientWidth || Math.min(680, window.innerWidth || 375);
    const height = window.visualViewport?.height || window.innerHeight || 860;
    const metrics = drawerMetrics(width, height, this.getHeaderBottom(), Boolean(this.pointerMedia?.matches));
    this.carouselMetrics = metrics;
    this.shelfEl.style.setProperty('--drawer-peek', metrics.peek + 'px');
    this.shelfEl.style.setProperty('--drawer-gutter', metrics.gutter + 'px');
    this.shelfEl.style.setProperty('--drawer-nav-inset', (this.pointerMedia?.matches ? drawerArrowInset(this.pages, metrics) : 3) + 'px');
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
    this.pipEls.forEach((pip, i) => pip.setAttribute('aria-current', i === this.pageIndex ? 'true' : 'false'));
    if (this.navButtons) {
      this.navButtons[0].disabled = this.pageIndex === 0;
      this.navButtons[1].disabled = this.pageIndex === this.pages.length - 1;
      this.navButtons.forEach(b => b.hidden = this.pages.length < 2);
    }
    if (this.isOpen) this._warmCurrentPage();
  }

  _bindCarousel() {
    let swipe = null;
    this._finishCarousel = () => {
      swipe = null;
      this.trackEl.classList.remove('is-swiping');
      this.drawerEl.classList.remove('is-carousel-swiping');
      this._positionCarousel();
    };
    this.drawerEl.addEventListener('pointerdown', e => {
      if (!this.isOpen || e.isPrimary === false || (e.pointerType === 'mouse' && e.button !== 0)
          || e.target.closest('button, .drawer-bottom-grip')) return;
      swipe = { id:e.pointerId, x:e.clientX, y:e.clientY, axis:null, time:performance.now() };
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
    let wheelTotal = 0, wheelTime = 0, wheelTurned = false;
    this.drawerEl.addEventListener('wheel', e => {
      if (!this.isOpen || this.handleEl.disabled || !(this.pointerMedia?.matches || this.desktopMedia?.matches) || this.pages.length < 2) return;
      // Small diagonal trackpad gestures are usually intended to page sideways.
      const horizontal = Math.abs(e.deltaX) > 0 && Math.abs(e.deltaX) >= Math.abs(e.deltaY) * .65;
      const delta = horizontal ? e.deltaX : e.deltaY;
      if (!delta || e.ctrlKey) return;
      e.preventDefault();
      const now = performance.now();
      if (now - wheelTime > 120) { wheelTotal = 0; wheelTurned = false; }
      wheelTime = now;
      if (wheelTurned) return;
      wheelTotal += delta * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 120 : 1);
      if (Math.abs(wheelTotal) >= (horizontal ? 14 : 30)) {
        this._goToPage(this.pageIndex + Math.sign(wheelTotal));
        wheelTurned = true;
      }
    }, {passive:false});
    window.visualViewport?.addEventListener('resize', () => { this._finishCarousel(); this._sizeCarousel(); });
    this.drawerEl.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        this._goToPage(this.pageIndex + (e.key === 'ArrowRight' ? 1 : -1));
        this.pipEls[this.pageIndex]?.focus();
      }
    });
  }

  /** The face you see in the cubby: deck back, or the box lid art. */
  _toolFace(item, w, h) {
    if (item.kind === 'deck') {
      const img = document.createElement('img');
      img.src = item.thumbUrl;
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

  _activateItem(tile, item, tapY = null, tapX = null) {
    if (!this.isOpen) return;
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
      };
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
        if (dy > 14 && Math.abs(dy) > Math.abs(dx) * 1.15) {
          dragState.draggingOut = true;
          this.drawerEl.classList.add('is-dragging-out');
          if (this.ghostEl) {
            const gw0 = item.kind === 'deck' ? 66 : 150;
            const gh0 = Math.round(gw0 * (item.dimensionsMm.height / item.dimensionsMm.width));
            this.ghostEl.innerHTML = `<div class="cubby-tool ${item.kind === 'deck' ? 'is-deck' : 'is-box'} is-ghost" style="width:${gw0}px;height:${gh0}px;--deck-edge:${item.edgeColor || '#6b4524'}"></div>`;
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
      if (e.target.closest('.drawer-item, button')) return;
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
