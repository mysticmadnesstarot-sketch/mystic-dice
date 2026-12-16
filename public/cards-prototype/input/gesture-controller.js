import { CARD_ZONES } from '../engine/deck-model.js';
import { CARD_W, CARD_H } from '../engine/physics-sim.js';

/**
 * Unified pointer (touch + mouse) & keyboard gesture controller.
 * Keeps `touch-action: none` on the reading canvas so shuffling/fanning/dragging
 * never causes accidental page scrolling on phones or tablets.
 */
export class DeckGestureController {
  constructor({ canvas, model, sim, renderer, actions }) {
    this.canvas = canvas;
    this.model = model;
    this.sim = sim;
    this.renderer = renderer;
    this.actions = actions;

    this.activePointers = new Map();
    this.primaryId = null;

    // Active gesture state
    this.gesture = null;
    this.pinch = null;
    this.lastDeckTapTs = 0;

    this._bindEvents();
  }

  _bindEvents() {
    const c = this.canvas;
    c.addEventListener('pointerdown', (e) => this._onPointerDown(e));
    c.addEventListener('pointermove', (e) => this._onPointerMove(e));
    c.addEventListener('pointerup', (e) => this._onPointerUp(e));
    c.addEventListener('pointercancel', (e) => this._onPointerUp(e));
    c.addEventListener('wheel', (e) => this._onWheel(e), { passive: false });
    c.addEventListener('contextmenu', (e) => e.preventDefault());

    window.addEventListener('keydown', (e) => this._onKeyDown(e));
  }

  _isOverDeckArea(worldPt) {
    const anchor = this.sim.getDeckAnchor();
    const dx = Math.abs(worldPt.x - anchor.x);
    const dy = Math.abs(worldPt.y - anchor.y);
    return dx < CARD_W * 0.85 && dy < CARD_H * 0.72;
  }

  _isOverCutPileArea(worldPt) {
    if (!this.model.isCutOpen) return false;
    const anchor = this.sim.getCutPileAnchor();
    const dx = Math.abs(worldPt.x - anchor.x);
    const dy = Math.abs(worldPt.y - anchor.y);
    return dx < CARD_W * 0.85 && dy < CARD_H * 0.72;
  }

  _findClosestFanIndex(worldPt) {
    const fanIds = this.model.fannedIds;
    if (fanIds.length === 0) return -1;
    let bestIdx = -1;
    let bestDistSq = 1.65 * 1.65;
    for (let i = 0; i < fanIds.length; i++) {
      const b = this.sim.bodies.get(fanIds[i]);
      if (!b) continue;
      const dx = worldPt.x - b.x;
      const dy = worldPt.y - b.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestDistSq) {
        bestDistSq = d2;
        bestIdx = i;
      }
    }
    return bestIdx;
  }

  _onPointerDown(e) {
    if (e.button === 2) return;
    e.preventDefault();
    try {
      this.canvas.setPointerCapture(e.pointerId);
    } catch {
      // ignore if capture unsupported
    }

    this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // Multi-touch: two-finger spread/pinch (fan/stack) or two-finger twist (rotate table card)
    if (this.activePointers.size === 2) {
      const pts = Array.from(this.activePointers.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const angle = Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x);
      const midX = (pts[0].x + pts[1].x) * 0.5;
      const midY = (pts[0].y + pts[1].y) * 0.5;
      const midHit = this.renderer.hitTestCard(midX, midY);
      const rotateCardId =
        midHit && midHit.card.zone === CARD_ZONES.ON_TABLE
          ? midHit.cardId
          : this.model.heldCardId || this.model.selectedCardId;

      this.pinch = {
        startDist: dist,
        lastAngle: angle,
        triggeredFanToggle: false,
        rotateCardId:
          rotateCardId &&
          (this.model.getCard(rotateCardId)?.zone === CARD_ZONES.ON_TABLE ||
            this.model.getCard(rotateCardId)?.zone === CARD_ZONES.HELD)
            ? rotateCardId
            : null,
      };
      return;
    }

    if (this.primaryId !== null) return;
    this.primaryId = e.pointerId;

    const hit = this.renderer.hitTestCard(e.clientX, e.clientY);
    const worldPt = this.renderer.screenToTable(e.clientX, e.clientY, 0.2);

    if (!hit) {
      this.sim.setHoveredFanIndex(-1);
      this.gesture = { kind: 'empty', startX: e.clientX, startY: e.clientY };
      return;
    }

    const { card, cardId } = hit;

    if (card.zone === CARD_ZONES.ON_TABLE) {
      this.model.selectedCardId = cardId;
      this.actions.onSelectionChange();
      this.gesture = {
        kind: e.shiftKey ? 'rotate-table-card' : 'table-card',
        cardId,
        startX: e.clientX,
        startY: e.clientY,
        lastX: e.clientX,
        lastY: e.clientY,
        dragging: false,
        worldOffsetX: hit.body.x - worldPt.x,
        worldOffsetY: hit.body.y - worldPt.y,
      };
      return;
    }

    if (card.zone === CARD_ZONES.FANNED) {
      const fanIdx = this.model.fannedIds.indexOf(cardId);
      this.sim.setHoveredFanIndex(fanIdx);
      this.gesture = {
        kind: 'fan-scrub',
        cardId,
        fanIdx,
        startX: e.clientX,
        startY: e.clientY,
        startWorld: worldPt,
        pulledOut: false,
      };
      return;
    }

    if (card.zone === CARD_ZONES.IN_DECK || card.zone === CARD_ZONES.CUT_PILE) {
      this.gesture = {
        kind: 'deck-pending',
        sourceZone: card.zone,
        startX: e.clientX,
        startY: e.clientY,
        lastX: e.clientX,
        lastY: e.clientY,
        lastTs: performance.now(),
        startWorld: worldPt,
        lastDirX: 0,
        reversals: 0,
        travelPx: 0,
        peakSpeed: 0,
        lastBurstTs: 0,
        shuffledDuringDrag: false,
      };
    }
  }

  _onPointerMove(e) {
    if (this.activePointers.has(e.pointerId)) {
      this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    // Handle active two-finger multi-touch gesture
    if (this.pinch && this.activePointers.size === 2) {
      e.preventDefault();
      const pts = Array.from(this.activePointers.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const angle = Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x);
      const deltaAngle = angle - this.pinch.lastAngle;
      this.pinch.lastAngle = angle;

      if (this.pinch.rotateCardId && Math.abs(deltaAngle) > 0.01 && Math.abs(deltaAngle) < 0.8) {
        this.actions.rotateCard(this.pinch.rotateCardId, -deltaAngle);
        return;
      }

      const deltaDist = dist - this.pinch.startDist;
      if (!this.pinch.triggeredFanToggle) {
        if (deltaDist > 58 && !this.model.isFanned && this.model.getRemainingDeckCount() > 0) {
          this.pinch.triggeredFanToggle = true;
          this.actions.toggleFan(true);
        } else if (deltaDist < -58 && this.model.isFanned) {
          this.pinch.triggeredFanToggle = true;
          this.actions.toggleFan(false);
        }
      }
      return;
    }

    // Mouse hover ripple across open fan (no button held)
    if (this.primaryId === null) {
      if (this.model.isFanned && e.pointerType === 'mouse') {
        const hit = this.renderer.hitTestCard(e.clientX, e.clientY);
        if (hit && hit.card.zone === CARD_ZONES.FANNED) {
          this.sim.setHoveredFanIndex(this.model.fannedIds.indexOf(hit.cardId));
          this.canvas.style.cursor = 'pointer';
        } else {
          this.sim.setHoveredFanIndex(-1);
          this.canvas.style.cursor = hit ? 'grab' : 'default';
        }
      } else if (e.pointerType === 'mouse') {
        const hit = this.renderer.hitTestCard(e.clientX, e.clientY);
        this.canvas.style.cursor = hit ? 'grab' : 'default';
      }
      return;
    }

    if (e.pointerId !== this.primaryId || !this.gesture) return;
    e.preventDefault();

    const g = this.gesture;
    const dxTotal = e.clientX - g.startX;
    const dyTotal = e.clientY - g.startY;
    const distTotal = Math.hypot(dxTotal, dyTotal);

    // 1. Shift+drag rotates table card smoothly
    if (g.kind === 'rotate-table-card') {
      const dx = e.clientX - g.lastX;
      g.lastX = e.clientX;
      this.actions.rotateCard(g.cardId, dx * 0.014);
      return;
    }

    // 2. Table card drag
    if (g.kind === 'table-card') {
      if (!g.dragging && distTotal > 10) {
        g.dragging = true;
        this.model.beginHoldCard(g.cardId);
        this.canvas.style.cursor = 'grabbing';
      }
      if (g.dragging && this.model.heldCardId === g.cardId) {
        const pt = this.renderer.screenToTable(e.clientX, e.clientY, 0.72);
        this.sim.setHeldPosition(pt.x + g.worldOffsetX, pt.y + g.worldOffsetY, 0.78);
      }
      return;
    }

    // 3. Fan scrubbing & pull-out selection
    if (g.kind === 'fan-scrub') {
      const pt = this.renderer.screenToTable(e.clientX, e.clientY, 0.45);
      if (g.pulledOut && this.model.heldCardId) {
        this.sim.setHeldPosition(pt.x, pt.y, 0.8);
        return;
      }

      const pullDown = g.startWorld.y - pt.y;
      if (pullDown > 0.65 && Math.abs(pt.x - g.startWorld.x) < 1.35) {
        const idx = this.sim.hoveredFanIndex >= 0 ? this.sim.hoveredFanIndex : g.fanIdx;
        const chosenId = this.model.fannedIds[idx] || g.cardId;
        const picked = this.model.pickFromFan(chosenId, { hold: true, faceUp: false });
        if (picked) {
          g.pulledOut = true;
          g.cardId = chosenId;
          this.sim.setHoveredFanIndex(-1);
          this.sim.setHeldPosition(pt.x, pt.y, 0.8);
          this.actions.onStateChange('Picked card from fan');
          this.canvas.style.cursor = 'grabbing';
        }
        return;
      }

      // Slide along the fan arc to ripple/preview cards
      const hit = this.renderer.hitTestCard(e.clientX, e.clientY);
      if (hit && hit.card.zone === CARD_ZONES.FANNED) {
        const idx = this.model.fannedIds.indexOf(hit.cardId);
        if (idx !== -1) {
          this.sim.setHoveredFanIndex(idx);
          g.cardId = hit.cardId;
          g.fanIdx = idx;
        }
      } else {
        const nearIdx = this._findClosestFanIndex(pt);
        if (nearIdx !== -1) {
          this.sim.setHoveredFanIndex(nearIdx);
          g.cardId = this.model.fannedIds[nearIdx];
          g.fanIdx = nearIdx;
        }
      }
      return;
    }

    // 4. Deck interaction: dynamically distinguish Shuffle vs Cut vs Pull-to-Draw!
    if (g.kind === 'deck-pending' || g.kind === 'deck-shuffle' || g.kind === 'deck-draw') {
      const now = performance.now();
      const dtMs = Math.max(8, now - g.lastTs);
      const stepDx = e.clientX - g.lastX;
      const stepDy = e.clientY - g.lastY;
      const stepDist = Math.hypot(stepDx, stepDy);
      const speedPxPerSec = (stepDist / dtMs) * 1000;

      g.travelPx += stepDist;
      g.peakSpeed = Math.max(g.peakSpeed * 0.92, speedPxPerSec);
      g.lastX = e.clientX;
      g.lastY = e.clientY;
      g.lastTs = now;

      if (Math.abs(stepDx) > 5) {
        const dir = Math.sign(stepDx);
        if (g.lastDirX !== 0 && dir !== g.lastDirX) {
          g.reversals += 1;
        }
        g.lastDirX = dir;
      }

      if (g.kind === 'deck-draw' && this.model.heldCardId) {
        const pt = this.renderer.screenToTable(e.clientX, e.clientY, 0.72);
        this.sim.setHeldPosition(pt.x, pt.y, 0.8);
        return;
      }

      if (g.kind === 'deck-pending' && distTotal > 18) {
        // Decide gesture intent clearly so shuffling NEVER triggers accidental draws
        const isPullingDownToTable =
          dyTotal > 32 && Math.abs(dyTotal) > Math.abs(dxTotal) * 1.15 && g.reversals === 0;
        const isSidewaysCutDrag =
          !this.model.isCutOpen &&
          Math.abs(dxTotal) > 58 &&
          Math.abs(dyTotal) < 34 &&
          g.reversals === 0 &&
          speedPxPerSec < 620;

        if (isPullingDownToTable) {
          const sourceList =
            g.sourceZone === CARD_ZONES.CUT_PILE && this.model.cutPileIds.length > 0
              ? this.model.cutPileIds
              : this.model.deckIds;
          const topId = sourceList[sourceList.length - 1];
          if (topId && this.model.beginHoldCard(topId)) {
            g.kind = 'deck-draw';
            g.cardId = topId;
            const pt = this.renderer.screenToTable(e.clientX, e.clientY, 0.72);
            this.sim.setHeldPosition(pt.x, pt.y, 0.8);
            this.canvas.style.cursor = 'grabbing';
            this.actions.onStateChange('Drawing card from deck');
          }
          return;
        }

        if (isSidewaysCutDrag) {
          // Wait briefly: if the user keeps sliding cleanly sideways without reversing,
          // treat release as a Cut; if they reverse, upgrade immediately into Shuffle!
          g.possibleCut = true;
        }

        if (g.reversals >= 1 || speedPxPerSec > 480 || (Math.abs(dxTotal) > 22 && !g.possibleCut)) {
          g.kind = 'deck-shuffle';
          g.possibleCut = false;
          this.model.setShuffleActive(true);
          this.canvas.style.cursor = 'ew-resize';
        }
      }

      if (g.kind === 'deck-shuffle') {
        const energy = Math.max(0.18, Math.min(1, g.peakSpeed / 1450 + g.reversals * 0.08));
        const offsetNorm = Math.max(-1, Math.min(1, dxTotal / 120));
        this.sim.setLiveScrub(offsetNorm, energy);

        // Vigorous back-and-forth agitation triggers live aggressive bursts & potential jumpers
        if (energy > 0.64 && g.reversals >= 2 && now - g.lastBurstTs > 620) {
          g.lastBurstTs = now;
          g.shuffledDuringDrag = true;
          this.actions.aggressiveShuffle(energy);
        }
      }
    }
  }

  _onPointerUp(e) {
    this.activePointers.delete(e.pointerId);
    if (this.activePointers.size < 2) {
      this.pinch = null;
    }

    if (e.pointerId !== this.primaryId) return;
    this.primaryId = null;
    this.canvas.style.cursor = 'default';

    const g = this.gesture;
    this.gesture = null;
    if (!g) return;

    const dxTotal = e.clientX - g.startX;
    const dyTotal = e.clientY - g.startY;
    const distTotal = Math.hypot(dxTotal, dyTotal);

    if (g.kind === 'table-card') {
      if (g.dragging && this.model.heldCardId === g.cardId) {
        const dropPt = this.renderer.screenToTable(e.clientX, e.clientY, 0.2);
        if (this._isOverDeckArea(dropPt) || this._isOverCutPileArea(dropPt)) {
          this.actions.returnCardToDeck(g.cardId);
        } else {
          this.sim.commitHeldDropPosition(g.cardId);
          this.model.releaseHeldToTable();
          this.actions.onStateChange('Placed card on reading surface');
        }
      } else if (distTotal <= 10) {
        // Clean tap flips the table card
        this.actions.flipCard(g.cardId);
      }
      return;
    }

    if (g.kind === 'fan-scrub') {
      if (g.pulledOut && this.model.heldCardId) {
        const dropPt = this.renderer.screenToTable(e.clientX, e.clientY, 0.2);
        if (dropPt.y > this.sim.bounds.deckHomeY + 0.5) {
          this.actions.returnCardToDeck(this.model.heldCardId);
        } else {
          this.sim.commitHeldDropPosition(this.model.heldCardId);
          this.model.releaseHeldToTable();
          this.actions.onStateChange('Placed fanned card on table');
        }
      } else if (distTotal < 16) {
        // Tap on a fanned card draws it neatly onto the reading cloth
        const idx = this.sim.hoveredFanIndex >= 0 ? this.sim.hoveredFanIndex : g.fanIdx;
        const chosenId = this.model.fannedIds[idx] || g.cardId;
        if (chosenId) {
          this.actions.pickCardFromFan(chosenId);
        }
      }
      this.sim.setHoveredFanIndex(-1);
      return;
    }

    if (g.kind === 'deck-draw') {
      if (this.model.heldCardId) {
        const dropPt = this.renderer.screenToTable(e.clientX, e.clientY, 0.2);
        if (this._isOverDeckArea(dropPt) || this._isOverCutPileArea(dropPt)) {
          this.actions.returnCardToDeck(this.model.heldCardId);
        } else {
          this.sim.commitHeldDropPosition(this.model.heldCardId);
          this.model.releaseHeldToTable();
          this.actions.onStateChange('Drew card onto table');
        }
      }
      return;
    }

    if (g.kind === 'deck-shuffle') {
      this.model.setShuffleActive(false);
      this.sim.setLiveScrub(0, 0);
      if (!g.shuffledDuringDrag) {
        const energy = Math.max(0.25, Math.min(1, g.peakSpeed / 1450 + g.reversals * 0.08));
        if (energy >= 0.65 && g.reversals >= 2) {
          this.actions.aggressiveShuffle(energy);
        } else {
          this.actions.gentleShuffle();
        }
      }
      return;
    }

    if (g.kind === 'deck-pending') {
      this.model.setShuffleActive(false);

      // Clean sideways swipe on stacked deck cuts the deck!
      if (g.possibleCut && !this.model.isCutOpen && Math.abs(dxTotal) > 58) {
        const ratio = Math.max(0.25, Math.min(0.75, 0.5 + (dyTotal / 220)));
        this.actions.cutOrRejoin(ratio);
        return;
      }

      // If cut is open and user taps or slides across a packet, complete the cut!
      if (this.model.isCutOpen && (distTotal < 16 || Math.abs(dxTotal) > 45)) {
        this.actions.cutOrRejoin();
        return;
      }

      // Double-tap on deck draws top card; single-tap avoids accidental draw
      const now = performance.now();
      if (distTotal < 12) {
        if (now - this.lastDeckTapTs < 340) {
          this.lastDeckTapTs = 0;
          this.actions.drawTopCard();
        } else {
          this.lastDeckTapTs = now;
          this.actions.nudgeHint('Pull downward off the deck to draw, drag back & forth to shuffle, or double-tap to draw.');
        }
      }
    }
  }

  _onWheel(e) {
    if (!this.model.selectedCardId) return;
    const card = this.model.getCard(this.model.selectedCardId);
    if (!card || card.zone !== CARD_ZONES.ON_TABLE) return;
    e.preventDefault();
    const delta = Math.sign(e.deltaY) * (Math.PI / 12);
    this.actions.rotateCard(card.id, delta);
  }

  _onKeyDown(e) {
    if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;

    const key = e.key.toLowerCase();
    if (key === 's' && e.shiftKey) {
      e.preventDefault();
      this.actions.aggressiveShuffle(0.86);
    } else if (key === 's') {
      e.preventDefault();
      this.actions.gentleShuffle();
    } else if (key === 'a') {
      e.preventDefault();
      this.actions.aggressiveShuffle(0.88);
    } else if (key === 'c') {
      e.preventDefault();
      this.actions.cutOrRejoin();
    } else if (key === 'f') {
      e.preventDefault();
      this.actions.toggleFan();
    } else if (key === 'd') {
      e.preventDefault();
      this.actions.drawTopCard();
    } else if (key === 'g') {
      e.preventDefault();
      this.actions.gatherCards();
    } else if (key === 'r') {
      e.preventDefault();
      this.actions.resetDeck();
    } else if (key === 'q') {
      e.preventDefault();
      if (this.model.selectedCardId) this.actions.rotateCard(this.model.selectedCardId, -Math.PI / 6);
    } else if (key === 'e') {
      e.preventDefault();
      if (this.model.selectedCardId) this.actions.rotateCard(this.model.selectedCardId, Math.PI / 6);
    } else if (key === 'arrowleft' && this.model.isFanned) {
      e.preventDefault();
      const max = this.model.fannedIds.length - 1;
      const next = this.sim.hoveredFanIndex <= 0 ? max : this.sim.hoveredFanIndex - 1;
      this.sim.setHoveredFanIndex(next);
      this.actions.onStateChange(`Highlighted fanned card ${next + 1} of ${this.model.fannedIds.length}`);
    } else if (key === 'arrowright' && this.model.isFanned) {
      e.preventDefault();
      const max = this.model.fannedIds.length - 1;
      const next = this.sim.hoveredFanIndex < 0 || this.sim.hoveredFanIndex >= max ? 0 : this.sim.hoveredFanIndex + 1;
      this.sim.setHoveredFanIndex(next);
      this.actions.onStateChange(`Highlighted fanned card ${next + 1} of ${this.model.fannedIds.length}`);
    } else if (key === ' ' || key === 'enter') {
      if (this.model.isFanned && this.sim.hoveredFanIndex >= 0) {
        e.preventDefault();
        const chosenId = this.model.fannedIds[this.sim.hoveredFanIndex];
        if (chosenId) this.actions.pickCardFromFan(chosenId);
      } else if (this.model.selectedCardId) {
        const card = this.model.getCard(this.model.selectedCardId);
        if (card && card.zone === CARD_ZONES.ON_TABLE) {
          e.preventDefault();
          this.actions.flipCard(card.id);
        }
      }
    }
  }
}
