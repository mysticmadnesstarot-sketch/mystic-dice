import { TABLE_TOOLS, isNewTool } from './tools.js?v=107';
import { DrawerPreview, HOLD_MS, HOLD_SLOP } from './drawer-preview.js?v=1';
import { getDiceBoxCanvases, getDrawerWoodUrls } from './wood.js?v=74';

/**
 * Top pull-down tool drawer for the unified table.
 * Step 1: displays the three real tarot decks; designed to scroll cleanly for ~12 items
 * once dice boxes and future decks/tiles are added.
 *
 * Interactions:
 * - Tap the header drawer handle or pull down from the top header -> open drawer
 * - Tap scrim, tap handle, or swipe up on drawer -> close drawer
 * - Tap any deck -> place on table (swapping active deck) & close drawer
 * - Drag downward off any deck tile -> drag a floating deck ghost straight onto the cloth
 * - Tap "Put away" on the active deck tile (or drag resting 3D deck upward into the top zone) -> put away
 */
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
    this._applyWood();

    this._renderShelf();
    this._bindEvents();
  }

  getHeaderBottom() {
    return this.headerEl ? this.headerEl.getBoundingClientRect().bottom : 56;
  }

  /** Which tools are out on the table: their cubbies show empty. */
  setOnTable(ids) {
    this.onTable = new Set(ids || []);
    for (const tile of this.shelfEl.querySelectorAll('.drawer-item')) {
      const out = this.onTable.has(tile.dataset.deckId);
      tile.classList.toggle('is-out', out);
      tile.setAttribute('aria-label', `${tile.dataset.label}${out ? ', on the table' : ''}`);
    }
    if (this.emptyPromptEl) this.emptyPromptEl.hidden = this.onTable.size > 0;
  }

  _applyWood() {
    try {
      const w = getDrawerWoodUrls();
      this.drawerEl.style.setProperty('--wood-tray', `url(${w.tray})`);
      this.drawerEl.style.setProperty('--wood-front', `url(${w.front})`);
      this.drawerEl.style.setProperty('--wood-well', `url(${w.well})`);
    } catch (_) {}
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
    this.isOpen = true;
    this.drawerEl.classList.remove('is-dragging', 'is-dragging-out');
    this.drawerEl.style.transform = '';
    this.drawerEl.classList.add('is-open');
    this.drawerEl.setAttribute('aria-hidden', 'false');
    this.scrimEl.classList.add('is-open');
    this.handleEl.setAttribute('aria-expanded', 'true');
  }

  close() {
    this.cancelPreviewGesture?.();
    this.facePreview.hide();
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

  updatePutAwayDropZone(active, clientY = 999) {
    if (!this.dropZoneEl) return;
    if (!active) {
      this.dropZoneEl.classList.remove('is-visible', 'is-armed');
      return false;
    }
    const armed = clientY <= this.getHeaderBottom() + 74;
    this.dropZoneEl.classList.add('is-visible');
    this.dropZoneEl.classList.toggle('is-armed', armed);
    return armed;
  }

  isInPutAwayZone(clientY) {
    return clientY <= this.getHeaderBottom() + 74;
  }

  _renderShelf() {
    // A fitted wooden tray: every tool sits in a cubby cut to its real size (mm).
    this.shelfEl.innerHTML = '';
    const rows = [
      { key: 'decks', label: 'Decks' },
      { key: 'vintage', label: 'Vintage decks' },
      { key: 'boxes', label: 'Dice boxes' },
    ];
    const avail = Math.min(560, Math.max(280, (window.innerWidth || 375) - 40));
    const boxRowMm = 3 * 160 + 2 * 10;
    const pxPerMm = Math.min(0.9, (avail - 24) / boxRowMm);
    this.shelfEl.style.setProperty('--px-mm', pxPerMm.toFixed(4));
    for (const row of rows) {
      const rowEl = document.createElement('div');
      rowEl.className = 'drawer-row';
      rowEl.dataset.row = row.key;
      for (const item of this.items.filter((t) => t.row === row.key)) {
        const dm = item.dimensionsMm;
        const w = Math.round(dm.width * pxPerMm);
        const h = Math.round(dm.height * pxPerMm);
        const tile = document.createElement('div');
        tile.className = 'drawer-item cubby';
        tile.dataset.deckId = item.id;
        tile.dataset.kind = item.kind;
        tile.dataset.label = item.label;
        tile.setAttribute('role', 'button');
        tile.setAttribute('tabindex', '0');
        tile.setAttribute('aria-label', item.label);
        tile.innerHTML = `
          <div class="cubby-well" style="width:${w + 8}px;height:${h + 8}px">
            <div class="cubby-tool ${item.kind === 'deck' ? 'is-deck' : 'is-box'}${item.pile ? ' is-pile' : ''}" style="width:${w}px;height:${h}px;--deck-edge:${item.edgeColor || '#6b4524'}"></div>
          </div>
          <div class="drawer-item-title">${item.shortLabel || item.label}</div>
          ${isNewTool(item) ? '<span class="cubby-new">New</span>' : ''}`;
        const tool = tile.querySelector('.cubby-tool');
        tool.appendChild(this._toolFace(item, w, h));
        this._bindItemInteractions(tile, item);
        rowEl.appendChild(tile);
      }
      this.shelfEl.appendChild(rowEl);
    }
    this.setOnTable([...this.onTable]);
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

  _bindItemInteractions(tile, item) {
    let dragState = null;
    let keyboardPreview = false;

    const cancelHold = (state) => {
      clearTimeout(state.holdTimer);
      state.holdTimer = null;
    };
    const cancelPreview = () => {
      if (dragState) {
        cancelHold(dragState);
        // Once the drawer closes or scrolls, a release cannot select a tool.
        dragState.canceledForScroll = true;
      }
      keyboardPreview = false;
      this.facePreview.hide();
    };
    if (item.kind === 'deck') {
      tile.addEventListener('contextmenu', (e) => e.preventDefault());
      tile.setAttribute('aria-keyshortcuts', 'Shift+Space');
    }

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
        previewOpened: false,
        holdTimer: null,
      };
      const st = dragState;
      // Only occupied card/tile cubbies have a face preview. Dice boxes keep
      // their original tap and drag interactions.
      if (item.kind === 'deck' && !this.onTable.has(item.id) && this.facePreview.prepare(item.id)) {
        st.holdTimer = setTimeout(() => {
          st.holdTimer = null;
          if (dragState !== st || st.draggingOut || st.canceledForScroll || !this.isOpen) return;
          st.previewOpened = this.facePreview.show(item.id, tile);
        }, HOLD_MS);
      }
    });

    const onMove = (e) => {
      if (!dragState || e.pointerId !== dragState.pointerId) return;
      const dx = e.clientX - dragState.startX;
      const dy = e.clientY - dragState.startY;
      const moved = Math.hypot(dx, dy) > HOLD_SLOP;
      if (moved) cancelHold(dragState);
      if (dragState.previewOpened) {
        // Holding is a peek, not a draw. Moving after it opens dismisses the
        // preview and consumes the release instead of selecting/dragging.
        if (moved) this.facePreview.hide();
        return;
      }

      if (!dragState.draggingOut && !dragState.canceledForScroll) {
        if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.05) {
          // Horizontal scroll across the shelf — leave native scroll untouched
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
      cancelHold(st);
      if (this.cancelPreviewGesture === cancelPreview) this.cancelPreviewGesture = null;
      if (st.previewOpened) {
        this.facePreview.hide();
        return;
      }

      if (st.draggingOut) {
        cleanupGhost();
        const droppedOnCloth = e.clientY > this.getHeaderBottom() + 28;
        if (droppedOnCloth) {
          if (typeof this.onPlaceDeck === 'function') {
            this.onPlaceDeck(item.id, { clientX: e.clientX, clientY: e.clientY, via: 'drag' });
          }
        }
        return;
      }

      if (!st.canceledForScroll) {
        const dist = Math.hypot(e.clientX - st.startX, e.clientY - st.startY);
        if (dist < 14) {
          if (typeof this.onPlaceDeck === 'function') {
            this.onPlaceDeck(item.id, { via: 'tap' });
          }
        }
      }
    };

    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', (e) => {
      if (dragState && e.pointerId === dragState.pointerId) {
        cancelPreview();
        dragState = null;
        if (this.cancelPreviewGesture === cancelPreview) this.cancelPreviewGesture = null;
        cleanupGhost();
      }
    });

    tile.addEventListener('keydown', (e) => {
      if (e.key === ' ' && e.shiftKey && item.kind === 'deck' && !this.onTable.has(item.id)) {
        e.preventDefault();
        if (!e.repeat && this.isOpen) {
          this.cancelPreviewGesture?.();
          this.cancelPreviewGesture = cancelPreview;
          keyboardPreview = this.facePreview.show(item.id, tile);
        }
        return;
      }
      if ((e.key === 'Enter' || e.key === ' ') && !e.repeat && !keyboardPreview) {
        e.preventDefault();
        if (typeof this.onPlaceDeck === 'function') {
          this.onPlaceDeck(item.id, { via: 'tap' });
        }
      }
    });
    tile.addEventListener('keyup', (e) => {
      if (e.key === ' ' && keyboardPreview) {
        e.preventDefault();
        cancelPreview();
        if (this.cancelPreviewGesture === cancelPreview) this.cancelPreviewGesture = null;
      }
    });
    tile.addEventListener('blur', () => {
      if (keyboardPreview) {
        cancelPreview();
        if (this.cancelPreviewGesture === cancelPreview) this.cancelPreviewGesture = null;
      }
    });

    const putAwayBtn = tile.querySelector('[data-action="put-away"]');
    if (putAwayBtn) {
      putAwayBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.close();
        if (typeof this.onPutAwayDeck === 'function') {
          this.onPutAwayDeck();
        }
      });
    }
  }

  _bindEvents() {
    // Tap or pull-down on header handle to open/close drawer 1:1
    let handleDrag = null;

    this.handleEl.addEventListener('pointerdown', (e) => {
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
      if (!handleDrag || e.pointerId !== handleDrag.pointerId) return;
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
      if (e.target.closest('.drawer-item')) return;
      drawerSwipe = {
        pointerId: e.pointerId,
        startY: e.clientY,
        height: this.drawerEl.offsetHeight || 220,
        moved: false,
      };
    });
    window.addEventListener('pointermove', (e) => {
      if (!drawerSwipe || e.pointerId !== drawerSwipe.pointerId) return;
      const dy = e.clientY - drawerSwipe.startY;
      if (dy < -8) {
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

    // Native scroll, viewport changes and app interruption dismiss a pending
    // hold or visible fan. Capture catches scrolls from any drawer ancestor.
    const interruptPreview = () => this.cancelPreviewGesture?.();
    window.addEventListener('scroll', interruptPreview, { capture: true, passive: true });
    window.addEventListener('resize', interruptPreview);
    window.addEventListener('blur', interruptPreview);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) interruptPreview();
    });

    this.scrimEl.addEventListener('click', () => this.close());

    if (this.emptyPromptEl) {
      this.emptyPromptEl.addEventListener('click', () => this.open());
    }

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.isOpen) {
        this.close();
      }
    });
  }
}
