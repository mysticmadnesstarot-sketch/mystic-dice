import { isBag } from '../../table/bags.js';
import { CARD_ZONES } from '../engine/deck-model.js?v=280';
import { CARD_W, CARD_H } from '../engine/physics-sim.js?v=313';

/**
 * Unified pointer (touch + mouse) & keyboard gesture controller supporting:
 * - Table View: two-finger pinch-to-zoom & pan, single-touch card drag/flip,
 *   tap deck to Pick Up into In-Hand view, double-tap deck to quick-draw,
 *   press-and-hold on deck + vertical slide for live 3D depth-cut + sideways pull to split.
 * - In-Hand View: one-hand vertical or two-hand alternating swipes to shuffle at
 *   continuous speed (slow = calm shuffle, moderate->fast = speed-scaled jumpers
 *   flying down onto the table), single crisp flick or double-tap to throw top card
 *   down onto the table, tap table area to set deck back down.
 * - Two-finger double-tap anywhere (or 'B' key): 3D Bridge Shuffle.
 */
// The crow keeps track of which gestures the reader has been using
const used = (id) => typeof dispatchEvent === 'function' && dispatchEvent(new CustomEvent('mm:gesture', { detail: id }));

export class DeckGestureController {
  constructor({ canvas, model, sim, renderer, actions }) {
    this.canvas = canvas;
    this.model = model;
    this.sim = sim;
    this.renderer = renderer;
    this.actions = actions;

    this.activePointers = new Map();
    this.primaryId = null;

    this.gesture = null;
    this.multi = null;

    // Tap / double-tap & hold timers
    this.pendingDeckTapTimer = null;
    this.lastDeckTapTs = 0;
    this.lastInspectTapTs = 0;
    this.lastClothTapTs = 0;
    this.holdCutTimer = null;
    this.autoSetDownTimer = null;

    // Two-finger double-tap detector for Bridge Shuffle
    this.twoFingerDownTs = 0;
    this.twoFingerMovedPx = 0;
    this.lastTwoFingerTapTs = 0;

    this._bindEvents();
  }

  setDeck(model, sim) {
    this._clearHoldCutTimer();
    this._clearPendingDeckTap();
    this._clearAutoSetDownTimer();
    this.activePointers.clear();
    this.primaryId = null;
    this.gesture = null;
    this.multi = null;
    this.model = model;
    this.sim = sim;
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

  _clearHoldCutTimer() {
    if (this.holdCutTimer) {
      clearTimeout(this.holdCutTimer);
      this.holdCutTimer = null;
    }
  }

  fanTimer = null;

  _clearPendingDeckTap() {
    if (this.pendingDeckTapTimer) {
      clearTimeout(this.pendingDeckTapTimer);
      this.pendingDeckTapTimer = null;
    }
  }

  _clearAutoSetDownTimer() {
    if (this.autoSetDownTimer) {
      clearTimeout(this.autoSetDownTimer);
      this.autoSetDownTimer = null;
    }
  }

  _isOverDeckArea(worldPt) {
    const anchor = this.sim.getDeckAnchor();
    const dx = Math.abs(worldPt.x - anchor.x);
    const dy = Math.abs(worldPt.y - anchor.y);
    if (isBag(this.model.manifest?.id)) {
      return dx < Math.max(CARD_W * 0.85, 0.95) && dy < Math.max(CARD_H * 0.72, 1.05);
    }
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

  /** Let go of a turned card and it squares up: sideways or upright, at least one quarter from where it was. */
  _settleTurn(turn) {
    const card = this.model.getCard(turn.id);
    if (!card || card.zone !== CARD_ZONES.ON_TABLE) return;
    const quarter = Math.PI / 2;
    let to = Math.round((turn.from - turn.total) / quarter) * quarter;
    if (to === Math.round(turn.from / quarter) * quarter) to -= Math.sign(turn.total) * quarter;
    let delta = to - card.tableRotation;
    delta = Math.atan2(Math.sin(delta), Math.cos(delta)); // the short way round
    this.model.rotateCard(turn.id, delta);
    this.actions.onCardTurned?.();
  }

  _onPointerDown(e) {
    if (e.button === 2 && !this.sim.isInHand) {
      // Right-drag pans camera on desktop
      e.preventDefault();
      this.primaryId = e.pointerId;
      this.gesture = { kind: 'pan-table', lastX: e.clientX, lastY: e.clientY };
      this.canvas.style.cursor = 'move';
      return;
    }
    if (e.button === 2) return;

    e.preventDefault();
    this._clearAutoSetDownTimer();
    try {
      this.canvas.setPointerCapture(e.pointerId);
    } catch {
      // ignore if capture unsupported
    }

    this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY, lastY: e.clientY });

    // ---------- Multi-touch (2 fingers) ----------
    if (this.activePointers.size === 2) {
      this._clearHoldCutTimer();
      this._clearPendingDeckTap();
      this.sim.clearCutPreview();
      if (this.model.heldCardId) {
        this.sim.commitHeldDropPosition(this.model.heldCardId);
        this.model.releaseHeldToTable();
      }

      const pts = Array.from(this.activePointers.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const angle = Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x);
      const midX = (pts[0].x + pts[1].x) * 0.5;
      const midY = (pts[0].y + pts[1].y) * 0.5;

      this.twoFingerDownTs = performance.now();
      this.twoFingerMovedPx = 0;
      this.multi = {
        mode: this.sim.isInspectingCard
          ? 'inspect-zoom'
          : this.sim.isInHand
            ? 'two-hand-shuffle'
            : 'pan-zoom',
        lastDist: Math.max(20, dist),
        lastAngle: angle,
        didTwist: false,
        lastMidX: midX,
        lastMidY: midY,
        lastTs: performance.now(),
        recentSamples: [],
        recentReversals: [],
        smoothedSpeed: 0,
        travelPx: 0,
        reversals: 0,
        lastDirY: 0,
        lastBurstTs: 0,
        lastCheckTs: performance.now(),
        nextJumperAllowedTs: 0,
        didShuffle: false,
      };
      // Two fingers with a table card between them may be turning it. Which it is shows in the first bit of movement.
      const under = this.multi.mode === 'pan-zoom' ? this.renderer.hitTestCard(midX, midY) : null;
      const card = under && this.model.getCard(under.cardId ?? under.id ?? under);
      if (card && card.zone === CARD_ZONES.ON_TABLE) {
        this.multi.turn = { id: card.id, from: card.tableRotation || 0, total: 0, startDist: this.multi.lastDist, on: false, undecided: true };
      }
      this.gesture = null;
      return;
    }

    if (this.primaryId !== null) return;
    this.primaryId = e.pointerId;

    const hit = this.renderer.hitTestCard(e.clientX, e.clientY);
    const worldPt = this.renderer.screenToTable(e.clientX, e.clientY, 0.2);

    // ---------- SINGLE-CARD HOLD / 3D INSPECT VIEW ----------
    if (this.sim.isInspectingCard) {
      const hitInspected = hit && hit.cardId === this.sim.inspectedCardId;
      const rect = this.canvas.getBoundingClientRect();
      const centerX = rect.left + rect.width * 0.5;
      const centerY = rect.top + rect.height * 0.5;
      this.gesture = {
        kind: 'inspect-card',
        cardId: this.sim.inspectedCardId,
        startedOnCard: Boolean(hitInspected),
        startX: e.clientX,
        startY: e.clientY,
        lastX: e.clientX,
        lastY: e.clientY,
        centerX,
        centerY,
        lastDirX: 0,
        lastDirY: 0,
        reversals: 0,
        lastTs: performance.now(),
        startTs: performance.now(),
        travelPx: 0,
        didTilt: false,
      };
      return;
    }

    // ---------- IN-HAND VIEW ----------
    // Full-screen mode: swiping anywhere on screen shuffles the held deck smoothly;
    // only a clean stationary tap outside the deck (travelPx < 16) sets it down!
    if (this.sim.isInHand) {
      const hitHeldDeck =
        hit && (hit.card.zone === CARD_ZONES.IN_DECK || hit.card.zone === CARD_ZONES.CUT_PILE);

      this.gesture = {
        kind: 'inhand-deck',
        startedOnDeck: Boolean(hitHeldDeck),
        startX: e.clientX,
        startY: e.clientY,
        lastX: e.clientX,
        lastY: e.clientY,
        startTs: performance.now(),
        lastTs: performance.now(),
        lastDirY: 0,
        lastDirX: 0,
        axisX: 0,
        axisY: 1,
        reversals: 0,
        recentSamples: [], // { ts, dist } rolling window for spike-free true speed
        recentReversals: [], // timestamps of recent direction reversals
        travelPx: 0,
        smoothedSpeed: 0,
        lastBurstTs: 0,
        lastCheckTs: performance.now(),
        nextJumperAllowedTs: 0,
        isShuffling: false,
        shuffledDuringDrag: false,
      };
      return;
    }

    // ---------- TABLE VIEW ----------
    if (!hit) {
      // If the deck is fanned and the touch lands on the fan ribbon arc, start scrubbing the fan
      if (this.model.isFanned && this.model.fannedIds.length > 0) {
        const arcIdx = this.sim.getFanIndexAtWorldPoint(worldPt.x, worldPt.y, { clampToRange: false });
        if (arcIdx !== -1) {
          const arcCardId = this.model.fannedIds[arcIdx];
          this.sim.setHoveredFanIndex(arcIdx);
          this.gesture = {
            kind: 'fan-scrub',
            cardId: arcCardId,
            fanIdx: arcIdx,
            startX: e.clientX,
            startY: e.clientY,
            lastX: e.clientX,
            lastY: e.clientY,
            startTs: performance.now(),
            travelPx: 0,
            downPullPx: 0,
            startWorld: worldPt,
            pulledOut: false,
          };
          return;
        }
      }
      this.sim.setHoveredFanIndex(-1);
      // Dragging empty reading cloth with one finger (or mouse) pans the table smoothly;
      // double-tapping empty cloth toggles between Wide Spread & Close Reading zoom points.
      this.gesture = {
        kind: 'pan-table',
        startX: e.clientX,
        startY: e.clientY,
        lastX: e.clientX,
        lastY: e.clientY,
        travelPx: 0,
      };
      if (e.pointerType === 'mouse') this.canvas.style.cursor = 'grab';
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
        startTs: performance.now(),
        travelPx: 0,
        dragging: false,
        origTableX: hit.body.tableX,
        origTableY: hit.body.tableY,
        worldOffsetX: hit.body.x - worldPt.x,
        worldOffsetY: hit.body.y - worldPt.y,
      };
      return;
    }

    if (card.zone === CARD_ZONES.FANNED) {
      const arcIdx = this.sim.getFanIndexAtWorldPoint(worldPt.x, worldPt.y, { clampToRange: true });
      const fanIdx = arcIdx !== -1 ? arcIdx : this.model.fannedIds.indexOf(cardId);
      const activeId = this.model.fannedIds[fanIdx] || cardId;
      this.sim.setHoveredFanIndex(fanIdx);
      this.gesture = {
        kind: 'fan-scrub',
        cardId: activeId,
        fanIdx,
        startX: e.clientX,
        startY: e.clientY,
        lastX: e.clientX,
        lastY: e.clientY,
        startTs: performance.now(),
        travelPx: 0,
        downPullPx: 0,
        startWorld: worldPt,
        pulledOut: false,
      };
      return;
    }

    if (card.zone === CARD_ZONES.IN_DECK || card.zone === CARD_ZONES.CUT_PILE) {
      const canLiveCut = card.zone === CARD_ZONES.IN_DECK && !this.model.isCutOpen && this.model.deckIds.length >= 2;
      this.gesture = {
        kind: 'table-deck-pending',
        sourceZone: card.zone,
        startX: e.clientX,
        startY: e.clientY,
        lastX: e.clientX,
        lastY: e.clientY,
        startTs: performance.now(),
        travelPx: 0,
        lastDirX: 0,
        lastDirY: 0,
        reversals: 0,
        cutSplitIndex: Math.floor(this.model.deckIds.length * 0.5),
        cutStartY: e.clientY,
        cutPullX: 0,
      };

      // Deliberate press & hold (~480ms) on the resting deck cracks open the live 3D depth-cut seam,
      // keeping a clean separation from an instant sideways sweep to fan!
      if (canLiveCut) {
        this._clearHoldCutTimer();
        this.holdCutTimer = setTimeout(() => {
          if (this.gesture && this.gesture.kind === 'table-deck-pending' && typeof this.actions.beginDeckMove === 'function') {
            // Unified table: press & hold picks up the whole deck to move it (Matthew's call).
            this.gesture.kind = 'deck-move';
            used('move');
            this.actions.beginDeckMove(this.gesture.lastX, this.gesture.lastY);
            try { if (navigator.vibrate) navigator.vibrate(14); } catch {}
            this.canvas.style.cursor = 'grabbing';
            return;
          }
          if (this.gesture && this.gesture.kind === 'table-deck-pending') {
            this.gesture.kind = 'live-depth-cut';
            this.gesture.cutStartX = this.gesture.lastX;
            this.gesture.cutStartY = this.gesture.lastY;
            const total = this.model.deckIds.length;
            const initialSplit = Math.max(1, Math.min(total - 1, Math.round(total * 0.5)));
            this.gesture.cutSplitIndex = initialSplit;
            this.sim.setCutPreview({ active: true, splitIndex: initialSplit, pullX: 0 });
            if (typeof this.actions.onCutSeamOpen === 'function') {
              this.actions.onCutSeamOpen(initialSplit, total);
            }
            this.actions.onCutDepthPreview(initialSplit, total);
            try {
              if (navigator.vibrate) navigator.vibrate(16);
            } catch {
              // ignore if unsupported
            }
            this.canvas.style.cursor = 'ns-resize';
          }
        }, 480);
      }
    }
  }

  _onPointerMove(e) {
    const prevPtr = this.activePointers.get(e.pointerId);
    if (prevPtr) {
      prevPtr.lastX = prevPtr.x;
      prevPtr.lastY = prevPtr.y;
      prevPtr.x = e.clientX;
      prevPtr.y = e.clientY;
    }

    // ---------- Multi-touch move ----------
    if (this.multi && this.activePointers.size === 2) {
      e.preventDefault();
      const pts = Array.from(this.activePointers.values());
      const dist = Math.max(20, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
      const angle = Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x);
      const midX = (pts[0].x + pts[1].x) * 0.5;
      const midY = (pts[0].y + pts[1].y) * 0.5;
      const dxMid = midX - this.multi.lastMidX;
      const dyMid = midY - this.multi.lastMidY;
      const dDist = Math.abs(dist - this.multi.lastDist);

      this.twoFingerMovedPx += Math.hypot(dxMid, dyMid) + dDist;

      if (this.multi.mode === 'inspect-zoom') {
        const zoomFactor = dist / this.multi.lastDist;
        if (Math.abs(zoomFactor - 1) > 0.002) {
          this.sim.zoomInspectBy(zoomFactor);
        }
        let dAngle = angle - this.multi.lastAngle;
        while (dAngle > Math.PI) dAngle -= Math.PI * 2;
        while (dAngle < -Math.PI) dAngle += Math.PI * 2;
        if (Math.abs(dAngle) > 0.003) {
          this.multi.didTwist = true;
          this.sim.rotateInspectSpin(-dAngle);
        }
        this.multi.lastAngle = angle;
      } else if (this.multi.mode === 'pan-zoom' && this.multi.turn?.undecided) {
        const turn = this.multi.turn;
        let dAngle = angle - this.multi.lastAngle;
        while (dAngle > Math.PI) dAngle -= Math.PI * 2;
        while (dAngle < -Math.PI) dAngle += Math.PI * 2;
        turn.total += dAngle;
        this.multi.lastAngle = angle;
        if (Math.abs(Math.log(Math.max(20, dist) / turn.startDist)) > 0.16) this.multi.turn = null; // a pinch after all
        else if (Math.abs(turn.total) > 0.2) {
          turn.undecided = false;
          turn.on = true;
          this.model.bringToTop(turn.id);
          this.model.rotateCard(turn.id, -turn.total);
        }
      } else if (this.multi.mode === 'pan-zoom' && this.multi.turn?.on) {
        let dAngle = angle - this.multi.lastAngle;
        while (dAngle > Math.PI) dAngle -= Math.PI * 2;
        while (dAngle < -Math.PI) dAngle += Math.PI * 2;
        this.multi.turn.total += dAngle;
        this.multi.lastAngle = angle;
        this.model.rotateCard(this.multi.turn.id, -dAngle);
      } else if (this.multi.mode === 'pan-zoom') {
        const zoomFactor = dist / this.multi.lastDist;
        if (Math.abs(zoomFactor - 1) > 0.002) {
          this.renderer.zoomBy(zoomFactor);
        }
        if (Math.abs(dxMid) > 0.2 || Math.abs(dyMid) > 0.2) {
          this.renderer.panByScreenDelta(dxMid, dyMid);
        }
        this.actions.onCameraChange();
      } else if (this.multi.mode === 'two-hand-shuffle') {
        // Two-handed / two-thumb vertical shuffling in In-Hand mode (rolling-window speed)
        const now = performance.now();
        // Pointer events update just one finger at a time. Never count the other
        // finger's previous movement again (inflates two-thumb shuffle speed).
        const stepY = prevPtr ? Math.abs(prevPtr.y - prevPtr.lastY) : 0;
        this.multi.touchShuffle = e.pointerType === 'touch';
        this.multi.lastTs = now;
        this.multi.travelPx += prevPtr && this.multi.touchShuffle
          ? Math.hypot(prevPtr.x - prevPtr.lastX, prevPtr.y - prevPtr.lastY) : stepY;

        const stepDx = prevPtr ? prevPtr.x - prevPtr.lastX : 0;
        const stepDy = prevPtr ? prevPtr.y - prevPtr.lastY : 0;
        if (this.multi.touchShuffle && prevPtr) {
          this._recordTouchReversal(this.multi, prevPtr, stepDx, stepDy, now);
        } else if (Math.abs(dyMid) > 5) {
          const dir = Math.sign(dyMid);
          if (this.multi.lastDirY !== 0 && dir !== this.multi.lastDirY) {
            this.multi.reversals += 1;
            this.multi.recentReversals.push(now);
          }
          this.multi.lastDirY = dir;
        }

        const { windowSpeed, revCount, messiness } = this._recordRollingMotion(
          this.multi,
          (this.multi.touchShuffle ? Math.hypot(stepDx, stepDy) : stepY) * 0.65,
          now,
          stepDx,
          stepDy
        );
        this.multi.smoothedSpeed = windowSpeed;

        if (this.multi.travelPx > 26) {
          this.model.setShuffleActive(true);
          this.multi.didShuffle = true;
          const speedNorm = Math.max(0.08, Math.min(1, windowSpeed / (this.multi.touchShuffle ? 1400 : 2400)));
          const visualEnergy = Math.min(1, speedNorm + messiness * 0.34);
          const looseness = this._computeJumperLooseness(this.multi, speedNorm, revCount, messiness);
          const dx = this.multi.touchShuffle ? stepDx : dxMid;
          const dy = this.multi.touchShuffle ? stepDy : dyMid;
          const offsetY = Math.max(-1, Math.min(1, -dy / 28));
          const offsetX = Math.max(-1, Math.min(1, dx / 28));
          const moveLen = Math.hypot(dx, dy);
          const ax = moveLen > 0.5 ? Math.abs(dx) / moveLen * (dx * -dy < 0 ? -1 : 1) : 0;
          const ay = moveLen > 0.5 ? Math.abs(dy) / moveLen : 1;
          this.multi.axisX = ax;
          this.multi.axisY = ay;
          this.sim.setLiveScrub(offsetX * 0.85, visualEnergy, offsetY * 0.85, ax, ay, {
            jumperZone: looseness >= 0.08 ? looseness : 0,
            calmInHand: looseness < 0.08,
          });
          this._maybeTriggerSpeedScaledShuffle(this.multi, speedNorm, revCount, messiness, now);
        }
      }

      this.multi.lastDist = dist;
      this.multi.lastMidX = midX;
      this.multi.lastMidY = midY;
      return;
    }

    // Hover feedback when no button pressed (mouse)
    if (this.primaryId === null) {
      if (e.pointerType === 'mouse') {
        if (this.model.isFanned && !this.sim.isInHand) {
          const hoverPt = this.renderer.screenToTable(e.clientX, e.clientY, 0.25);
          const arcIdx = this.sim.getFanIndexAtWorldPoint(hoverPt.x, hoverPt.y, { clampToRange: false });
          if (arcIdx !== -1) {
            this.sim.setHoveredFanIndex(arcIdx);
            this.canvas.style.cursor = 'pointer';
          } else {
            const hit = this.renderer.hitTestCard(e.clientX, e.clientY);
            this.sim.setHoveredFanIndex(-1);
            this.canvas.style.cursor = hit ? 'grab' : 'default';
          }
        } else {
          const hit = this.renderer.hitTestCard(e.clientX, e.clientY);
          this.canvas.style.cursor = hit ? 'grab' : 'default';
        }
      }
      return;
    }

    if (e.pointerId !== this.primaryId || !this.gesture) return;
    e.preventDefault();

    const g = this.gesture;
    const dxTotal = e.clientX - g.startX;
    const dyTotal = e.clientY - g.startY;
    const distTotal = Math.hypot(dxTotal, dyTotal);

    // 0. Holding/inspecting a single card close up:
    //    - Drag anywhere (left/right/up/down/circles) -> smooth bounded 3D foil & Spot UV tilt (springs back on release)
    //    - Tap on card or quick crisp sideways flick  -> full card flip (face-down <-> face-up)
    //    - Quick crisp up/down flick                  -> crisp 180° flip (upright <-> reversed)
    //    - Two-finger pinch / twist                   -> zoom & 360° rotation
    //    - Tap outside card                           -> Put Down cleanly onto the table
    if (g.kind === 'inspect-card') {
      const now = performance.now();
      const dx = e.clientX - g.lastX;
      const dy = e.clientY - g.lastY;
      const dtSec = Math.max(0.008, Math.min(0.05, (now - g.lastTs) / 1000));

      g.travelPx += Math.hypot(dx, dy);
      g.lastX = e.clientX;
      g.lastY = e.clientY;
      g.lastTs = now;

      if (Math.abs(dx) > 5) {
        const dirX = Math.sign(dx);
        if (g.lastDirX !== 0 && dirX !== g.lastDirX) g.reversals += 1;
        g.lastDirX = dirX;
      }
      if (Math.abs(dy) > 5) {
        const dirY = Math.sign(dy);
        if (g.lastDirY !== 0 && dirY !== g.lastDirY) g.reversals += 1;
        g.lastDirY = dirY;
      }

      if (g.travelPx > 4) {
        this.sim.rotateInspectOrbit(dx * 0.0085, dy * 0.0085, dtSec);
        g.didTilt = true;
        this.canvas.style.cursor = 'grabbing';
      }
      return;
    }

    // 1. Pan table camera (single-finger or mouse drag on empty velvet / right-drag)
    if (g.kind === 'pan-table') {
      const dx = e.clientX - g.lastX;
      const dy = e.clientY - g.lastY;
      g.travelPx = (g.travelPx || 0) + Math.hypot(dx, dy);
      g.lastX = e.clientX;
      g.lastY = e.clientY;
      if (Math.abs(dx) > 0.2 || Math.abs(dy) > 0.2) {
        this.renderer.panByScreenDelta(dx, dy);
        this.actions.onCameraChange();
        this.canvas.style.cursor = 'grabbing';
      }
      return;
    }

    // 1b. Dragging resting deck upward toward the top drawer to put it away
    if (g.kind === 'deck-to-drawer') {
      // Straight back down again: they were shuffling
      if (this._isShake(g, e.clientX, e.clientY, performance.now() - g.startTs < 1100 ? 1 : 2)) {
        this.sim.setDeckDrawerDrag(false);
        this.actions.onDeckDrawerDragEnd?.(e.clientX, e.clientY, true);
        this._rubToShuffle(e, g, 0, 12);
        return;
      }
      const worldPt = this.renderer.screenToTable(e.clientX, e.clientY, 0.36);
      this.sim.setDeckDrawerDrag(true, worldPt.x, worldPt.y);
      if (typeof this.actions.onDeckDrawerDragMove === 'function') {
        this.actions.onDeckDrawerDragMove(e.clientX, e.clientY);
      }
      this.canvas.style.cursor = 'grabbing';
      return;
    }

    if (g.kind === 'deck-move') {
      e.preventDefault && e.preventDefault();
      // Held a moment too long before shuffling: a deck being shaken isn't being moved
      if (this._isShake(g, e.clientX, e.clientY, 2)) {
        this.actions.endDeckMove(e.clientX, e.clientY, true);
        this._rubToShuffle(e, g, 0, 12);
        return;
      }
      this.actions.moveDeck(e.clientX, e.clientY);
      return;
    }

    // 2. Live 3D Depth-Cut: slide up/down for cut depth, slide sideways to pull packet!
    if (g.kind === 'live-depth-cut') {
      const total = this.model.deckIds.length;
      if (total < 2) return;
      const dy = e.clientY - g.cutStartY;
      const dx = e.clientX - (g.cutStartX ?? g.startX);
      // Sliding down grabs deeper (fewer cards in bottom, larger top grab); sliding up grabs thinner top!
      const deltaCards = Math.round((dy / 140) * total);
      const splitIndex = Math.max(1, Math.min(total - 1, Math.round(total * 0.5) - deltaCards));
      const pullX = Math.abs(dx) > 18 ? Math.max(-1.6, Math.min(1.6, dx / 72)) : 0;

      g.cutSplitIndex = splitIndex;
      g.cutPullX = pullX;
      g.lastX = e.clientX;
      g.lastY = e.clientY;
      this.sim.setCutPreview({ active: true, splitIndex, pullX });
      this.actions.onCutDepthPreview(splitIndex, total);
      return;
    }

    // 3. In-Hand deck interaction:
    //    - Vertical up/down swiping ALWAYS shuffles (never accidentally throws a card!).
    //    - Rolling 350ms window speed + reversal cadence (immune to 120Hz frame spikes
    //      and swipe length) controls calm -> moderate -> fast jumper rate.
    //    - Deliberate crisp horizontal flick (or double-tap / Throw button) throws top card.
    if (g.kind === 'inhand-deck') {
      g.touchShuffle = e.pointerType === 'touch';
      const now = performance.now();
      const stepDx = e.clientX - g.lastX;
      const stepDy = e.clientY - g.lastY;
      const stepDist = Math.hypot(stepDx, stepDy);

      g.travelPx += stepDist;
      g.lastX = e.clientX;
      g.lastY = e.clientY;
      g.lastTs = now;

      if (g.touchShuffle) {
        this._recordTouchReversal(g, g, stepDx, stepDy, now);
      } else {
        if (Math.abs(stepDy) > 7) {
          const dirY = Math.sign(stepDy);
          if (g.lastDirY !== 0 && dirY !== g.lastDirY) {
            g.reversals += 1;
            g.recentReversals.push(now);
          }
          g.lastDirY = dirY;
        }
        if (Math.abs(stepDx) > 10) {
          const dirX = Math.sign(stepDx);
          if (g.lastDirX !== 0 && dirX !== g.lastDirX) {
            g.reversals += 1;
            g.recentReversals.push(now);
          }
          g.lastDirX = dirX;
        }
      }

      const { windowSpeed, revCount, messiness } = this._recordRollingMotion(
        g,
        stepDist,
        now,
        stepDx,
        stepDy
      );
      g.smoothedSpeed = windowSpeed;

      // Touch enters live shuffling as soon as a deliberate stroke moves 8px.
      // Mouse keeps the existing reversal/sustained-drag threshold.
      const isSustainedSlowDrag = g.touchShuffle ? g.travelPx > 8 : now - g.startTs > 240 && g.travelPx > 22;
      if (this.actions.isShuffleLocked?.()) return;
      if (!g.isShuffling && (g.reversals >= 1 || isSustainedSlowDrag)) {
        g.isShuffling = true;
        this.model.setShuffleActive(true);
        this.canvas.style.cursor = 'ns-resize';
      }

      if (g.isShuffling) {
        // Track dominant swipe direction in world XY (+X right, +Y up) so the shuffle
        // visibly parts & cascades along the exact direction the user is swiping!
        if (stepDist > (g.touchShuffle ? 0.5 : 3)) {
          const sx = Math.abs(stepDx) / stepDist;
          const sy = Math.abs(stepDy) / stepDist;
          // Preserve diagonal sign when moving diagonally (e.g., NE-SW vs NW-SE)
          const diagSign = stepDx * -stepDy < 0 ? -1 : 1;
          const dirX = sx >= 0.2 ? sx * diagSign : 0;
          const dirY = sy;
          const blend = g.touchShuffle ? 1 : 0.28;
          g.axisX = g.axisX * (1 - blend) + dirX * blend;
          g.axisY = g.axisY * (1 - blend) + dirY * blend;
        }

        const speedNorm = Math.max(0.08, Math.min(1, windowSpeed / (g.touchShuffle ? 1400 : 2400)));
        const visualEnergy = Math.min(1, speedNorm + messiness * 0.34);
        const looseness = this._computeJumperLooseness(g, speedNorm, revCount, messiness);
        const offsetX = Math.max(-1, Math.min(1, stepDx / 24));
        const offsetY = Math.max(-1, Math.min(1, -stepDy / 24));
        this.sim.setLiveScrub(offsetX, visualEnergy, offsetY, g.axisX, g.axisY, {
          jumperZone: !g.suppressJumpers && looseness >= 0.08 ? looseness : 0,
          calmInHand: !g.suppressJumpers && looseness < 0.08,
        });
        this._maybeTriggerSpeedScaledShuffle(g, speedNorm, revCount, messiness, now);
      }
      return;
    }

    // 4. Table-deck pending (before hold-cut triggers):
    //    - Rubbing back & forth (or rubbing upward) on the resting deck automatically lifts it
    //      into In-Hand mode and begins calm shuffling with ZERO jumpers flying out!
    //    - Crisp horizontal sweep spreads a 3D ribbon fan!
    //    - Steady downward pull off the deck draws the top card straight into hand for placement.
    if (g.kind === 'table-deck-pending') {
      const now = performance.now();
      const stepDx = e.clientX - g.lastX;
      const stepDy = e.clientY - g.lastY;
      const stepDist = Math.hypot(stepDx, stepDy);
      g.travelPx = (g.travelPx || 0) + stepDist;
      g.lastX = e.clientX;
      g.lastY = e.clientY;

      if (e.pointerType === 'touch') {
        this._recordTouchReversal(g, g, stepDx, stepDy, now);
      } else {
        if (Math.abs(stepDy) > 4.5) {
          const dirY = Math.sign(stepDy);
          if (g.lastDirY !== 0 && dirY !== g.lastDirY) g.reversals += 1;
          g.lastDirY = dirY;
        }
        if (Math.abs(stepDx) > 7.5) {
          const dirX = Math.sign(stepDx);
          if (g.lastDirX !== 0 && dirX !== g.lastDirX) g.reversals += 1;
          g.lastDirX = dirX;
        }
      }

      if (distTotal > 12 || g.travelPx > 16) {
        this._clearHoldCutTimer();
        const canRibbonSpread =
          g.sourceZone === CARD_ZONES.IN_DECK &&
          !this.model.isCutOpen &&
          this.model.deckIds.length >= 2;
        const isHorizontalSweep =
          canRibbonSpread &&
          g.reversals === 0 &&
          Math.abs(dxTotal) > Math.abs(dyTotal) * 1.45 &&
          Math.abs(dyTotal) < 42;

        // Instant sideways sweep (fast or gentle) immediately spreads the 3D ribbon fan!
        // It waits a blink first: a stroke that comes straight back was the start of a shuffle.
        if (isHorizontalSweep && Math.abs(dxTotal) >= 48) {
          if (Math.abs(dxTotal) > this._deckPx().w * 0.95) this._openFan();
          else this.fanTimer ??= setTimeout(() => { if (this.gesture === g) this._openFan(); }, 170);
          return;
        }

        // Dragging the resting deck straight upward toward the top drawer lifts it to put away!
        const isUpwardToDrawer =
          !this.model.isCutOpen &&
          typeof this.actions.onDeckDrawerDragMove === 'function' &&
          g.reversals === 0 &&
          dyTotal < -46 &&
          (e.clientY < (g.deckPx ??= this._deckPx()).top - 14 || dyTotal < -g.deckPx.h * 0.72) &&
          Math.abs(dyTotal) > Math.abs(dxTotal) * 1.35;

        if (isUpwardToDrawer) {
          this._clearPendingDeckTap();
          if (g.cutTimer) {
            clearTimeout(g.cutTimer);
            g.cutTimer = null;
          }
          const worldPt = this.renderer.screenToTable(e.clientX, e.clientY, 0.36);
          this.gesture = {
            kind: 'deck-to-drawer',
            startX: g.startX,
            startY: g.startY,
            startTs: g.startTs,
          };
          used('away');
          this.sim.setDeckDrawerDrag(true, worldPt.x, worldPt.y);
          this.actions.onDeckDrawerDragMove(e.clientX, e.clientY);
          this.canvas.style.cursor = 'grabbing';
          return;
        }

        // Rubbing back & forth on the resting deck seamlessly lifts into In-Hand
        // and starts shuffling immediately — staying calm (0% jumpers) when steady, while
        // speeding up or getting messy seamlessly blooms the aurora and pops jumpers!
        const isRubbingDeck =
          !this.model.isCutOpen &&
          this.model.deckIds.length >= 2 &&
          g.reversals >= 1 &&
          g.travelPx > 16;

        if (isRubbingDeck) {
          this._rubToShuffle(e, g, stepDx, stepDy);
          return;
        }

        // Let sideways sweeps finish opening the fan without accidentally drawing a card
        if (isHorizontalSweep) {
          return;
        }

        // Only draw a single card once the reader actually pulls their finger OFF the deck
        // footprint onto the open reading cloth below — so rubbing down-and-up ON the deck
        // never accidentally grabs a card!
        const curWorld = this.renderer.screenToTable(e.clientX, e.clientY, 0.2);
        const pulledOffDeck =
          g.sourceZone === CARD_ZONES.CUT_PILE
            ? !this._isOverCutPileArea(curWorld)
            : !this._isOverDeckArea(curWorld);
        const isDownwardDraw =
          pulledOffDeck &&
          dyTotal > 52 &&
          g.reversals === 0 &&
          !isHorizontalSweep;
        if (!isDownwardDraw) {
          return;
        }

        const sourceList =
          g.sourceZone === CARD_ZONES.CUT_PILE && this.model.cutPileIds.length > 0
            ? this.model.cutPileIds
            : this.model.deckIds;
        const topId = sourceList[sourceList.length - 1];
        if (topId && this.model.beginHoldCard(topId)) {
          g.kind = 'deck-draw';
          g.cardId = topId;
          g.shakeReversals = [];
          g.shakeDirX = 0;
          g.shakeDirY = 0;
          g.lastX = e.clientX;
          g.lastY = e.clientY;
          const pt = this.renderer.screenToTable(e.clientX, e.clientY, 0.72);
          this.sim.setHeldPosition(pt.x, pt.y, 0.8);
          this.canvas.style.cursor = 'grabbing';
          this.actions.onStateChange('Drawing card from deck');
        }
      }
      return;
    }

    // 5. Shift+drag rotates table card
    if (g.kind === 'rotate-table-card') {
      const dx = e.clientX - g.lastX;
      g.lastX = e.clientX;
      this.actions.rotateCard(g.cardId, dx * 0.014);
      return;
    }

    // 6. Table card drag (briefly wait ~135ms before grabbing into drag so a crisp
    //    sideways flick flips the card and an up/down flick rotates it 180° in place!)
    if (g.kind === 'table-card') {
      const stepDist = Math.hypot(e.clientX - g.lastX, e.clientY - g.lastY);
      g.travelPx += stepDist;
      g.lastX = e.clientX;
      g.lastY = e.clientY;
      const elapsed = performance.now() - g.startTs;

      if (!g.dragging && distTotal > 12 && (elapsed > 140 || distTotal > 90) && this.actions.canMoveTableCard?.(g.cardId) !== false) {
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

    // 7. Fan slide-and-pull selection:
    //    - Sliding sideways ALWAYS highlights and lifts the exact card under the finger
    //      along the mathematical fan arc (never sticks on the lifted card, never draws or scoops).
    //    - ONLY a deliberate downward pull draws the currently lifted card onto the table.
    if (g.kind === 'fan-scrub') {
      const stepDx = e.clientX - g.lastX;
      const stepDy = e.clientY - g.lastY;
      const stepDist = Math.hypot(stepDx, stepDy);
      g.travelPx += stepDist;
      g.lastX = e.clientX;
      g.lastY = e.clientY;

      const pt = this.renderer.screenToTable(e.clientX, e.clientY, 0.35);
      if (g.pulledOut && this.model.heldCardId) {
        this.sim.setHeldPosition(pt.x, pt.y, 0.8);
        return;
      }

      const isPullingDown = stepDy > 0.5 && stepDy > Math.abs(stepDx) * 1.15;

      if (isPullingDown) {
        // Lock onto the currently lifted card while pulling down so it doesn't shift mid-pull
        g.downPullPx = (g.downPullPx || 0) + stepDy;
        const idx = this.sim.hoveredFanIndex >= 0 ? this.sim.hoveredFanIndex : g.fanIdx;
        const chosenId = this.model.fannedIds[idx] || g.cardId;

        if (chosenId && g.downPullPx >= 36) {
          const picked = this.model.pickFromFan(chosenId, { hold: true, faceUp: false });
          if (picked) {
            g.pulledOut = true;
            g.cardId = chosenId;
            this.sim.setHoveredFanIndex(-1);
            this.sim.setHeldPosition(pt.x, pt.y, 0.8);
            this.actions.onStateChange('Picked card from fan');
            this.canvas.style.cursor = 'grabbing';
          }
        }
        return;
      }

      // Any sideways or upward movement resets downward-pull intent and smoothly tracks
      // the exact card directly beneath the finger across the entire fan arc!
      if (stepDist > 0.5) {
        g.downPullPx = 0;
        const nextIdx = this.sim.getFanIndexAtWorldPoint(pt.x, pt.y, { clampToRange: true });
        if (nextIdx !== -1) {
          this.sim.setHoveredFanIndex(nextIdx);
          g.fanIdx = nextIdx;
          g.cardId = this.model.fannedIds[nextIdx];
        }
      }
      return;
    }

    // 8. Active deck-draw drag — with automatic shake-to-shuffle recovery!
    //    If the reader accidentally grabbed a card when trying to rub/shake-shuffle,
    //    shaking it back & forth (>= 2 quick reversals) returns the card silently to the deck
    //    and seamlessly lifts into In-Hand shuffle mode!
    if (g.kind === 'deck-draw' && this.model.heldCardId) {
      const now = performance.now();
      const stepDx = e.clientX - g.lastX;
      const stepDy = e.clientY - g.lastY;
      const stepDist = Math.hypot(stepDx, stepDy);
      g.lastX = e.clientX;
      g.lastY = e.clientY;
      g.travelPx = (g.travelPx || 0) + stepDist;

      if (!g.shakeReversals) g.shakeReversals = [];
      if (Math.abs(stepDy) > 7) {
        const dySign = Math.sign(stepDy);
        if (g.shakeDirY && dySign !== g.shakeDirY) {
          g.shakeReversals.push(now);
        }
        g.shakeDirY = dySign;
      }
      if (Math.abs(stepDx) > 9) {
        const dxSign = Math.sign(stepDx);
        if (g.shakeDirX && dxSign !== g.shakeDirX) {
          g.shakeReversals.push(now);
        }
        g.shakeDirX = dxSign;
      }
      const cutoff = now - 540;
      while (g.shakeReversals.length > 0 && g.shakeReversals[0] < cutoff) {
        g.shakeReversals.shift();
      }

      if (g.shakeReversals.length >= 2 && this.model.deckIds.length >= 1) {
        this.model.returnCardToDeck(g.cardId);
        this.actions.enterInHandFromRub();
        const axisLen = Math.hypot(stepDx, -stepDy) || 1;
        const ax = stepDist > 2 ? Math.abs(stepDx) / axisLen : 0;
        const ay = stepDist > 2 ? Math.abs(stepDy) / axisLen : 1;
        this.gesture = {
          kind: 'inhand-deck',
          startedOnDeck: true,
          startX: g.startX,
          startY: g.startY,
          lastX: e.clientX,
          lastY: e.clientY,
          startTs: g.startTs,
          lastTs: now,
          lastDirY: g.shakeDirY || 0,
          lastDirX: g.shakeDirX || 0,
          axisX: ax,
          axisY: ay,
          reversals: 2,
          recentSamples: [{ ts: now, dist: stepDist }],
          recentReversals: [...g.shakeReversals],
          travelPx: g.travelPx,
          smoothedSpeed: 480,
          lastBurstTs: 0,
          lastCheckTs: now,
          nextJumperAllowedTs: now + 380,
          suppressJumpers: false,
          autoSetDownOnRelease: true,
          isShuffling: true,
          shuffledDuringDrag: false,
        };
        this.model.setShuffleActive(true);
        this.sim.setLiveScrub(0, 0.32, 0.25, ax, ay, { jumperZone: 0, calmInHand: true });
        this.canvas.style.cursor = 'ns-resize';
        return;
      }

      const pt = this.renderer.screenToTable(e.clientX, e.clientY, 0.72);
      this.sim.setHeldPosition(pt.x, pt.y, 0.8);
    }
  }

  /**
   * Computes the physically natural rotation direction (+1 CCW, -1 CW in world +Z-out space)
   * that a finger flick from (startX, startY) -> (endX, endY) imparts around a card center.
   */
  _computeFlickTorqueSign(startX, startY, endX, endY, centerX, centerY) {
    const dx = endX - startX;
    const dy = endY - startY;
    const midX = (startX + endX) * 0.5 - centerX;
    const midY = (startY + endY) * 0.5 - centerY;
    // Screen coords (+X right, +Y down): positive cross product = clockwise on screen = -Z world rotation
    const cross = midX * dy - midY * dx;
    if (Math.abs(cross) > 420) {
      return cross > 0 ? -1 : 1;
    }
    return dy >= 0 ? -1 : 1;
  }

  // Measure actual stroke travel, not pixels per pointer event. High-refresh
  // phones can report a deliberate 60px stroke as dozens of tiny increments.
  // An 8px opposite excursion confirms a real reversal, ignoring jitter.
  // Each thumb owns its stroke state; interleaved events cannot fake reversals.
  /** Back and forth over the deck is shuffling, whatever the first stroke looked like. The same press carries on in hand. */
  _rubToShuffle(e, g, stepDx, stepDy) {
    const now = performance.now();
    const stepDist = Math.hypot(stepDx, stepDy);
    this._clearHoldCutTimer();
    this._clearFanTimer();
    this._clearPendingDeckTap();
    used('rub');
    this.actions.enterInHandFromRub();
    const axisLen = Math.hypot(stepDx, stepDy) || 1;
    const ax = stepDist > 2 ? Math.abs(stepDx) / axisLen : 0;
    const ay = stepDist > 2 ? Math.abs(stepDy) / axisLen : 1;
    this.gesture = {
      kind: 'inhand-deck',
      startedOnDeck: true,
      startX: g.startX,
      startY: g.startY,
      lastX: e.clientX,
      lastY: e.clientY,
      startTs: g.startTs || now,
      lastTs: now,
      lastDirY: g.lastDirY || 0,
      lastDirX: g.lastDirX || 0,
      axisX: ax,
      axisY: ay,
      reversals: Math.max(1, g.reversals || 0),
      recentSamples: [{ ts: now, dist: e.pointerType === 'touch' ? stepDist : g.travelPx || stepDist }],
      recentReversals: [now],
      touchStroke: g.touchStroke,
      travelPx: g.travelPx || 0,
      smoothedSpeed: 400,
      lastBurstTs: 0,
      lastCheckTs: now,
      nextJumperAllowedTs: now + 380,
      suppressJumpers: false,
      autoSetDownOnRelease: true,
      isShuffling: true,
      shuffledDuringDrag: false,
    };
    this.model.setShuffleActive(true);
    this.sim.setLiveScrub(0, 0.28, 0.25, ax, ay, { jumperZone: 0, calmInHand: true });
    this.canvas.style.cursor = 'ns-resize';
  }

  /** While a deck is being carried: true once it is plainly being shaken, not taken anywhere. */
  _isShake(g, x, y, needed) {
    const now = performance.now();
    g.turns = (g.turns || []).filter((t) => now - t < 800);
    for (const [k, at] of [['X', x], ['Y', y]]) {
      const s = (g.sway ??= {})[k] ??= { far: at, dir: 0 };
      if (!s.dir) { if (Math.abs(at - s.far) > 14) { s.dir = Math.sign(at - s.far); s.far = at; } }
      else if ((at - s.far) * s.dir > 0) s.far = at;
      else if ((s.far - at) * s.dir > 16) { s.dir *= -1; s.far = at; g.turns.push(now); }
    }
    return g.turns.length >= needed;
  }

  _deckPx() {
    const h = this.sim.getDeckAnchor(), P = (x, y) => this.renderer.projectWorldToScreen(x, y, 0.4);
    const a = P(h.x - CARD_W / 2, h.y), b = P(h.x + CARD_W / 2, h.y), t = P(h.x, h.y + CARD_H / 2), u = P(h.x, h.y - CARD_H / 2);
    return { w: Math.abs(b.x - a.x) || 120, h: Math.abs(u.y - t.y) || 180, top: Math.min(t.y, u.y) };
  }

  _clearFanTimer() { clearTimeout(this.fanTimer); this.fanTimer = null; }

  _openFan() {
    this._clearFanTimer();
    this.gesture = null;
    this.primaryId = null;
    this.canvas.style.cursor = 'default';
    used('fan');
    this.actions.toggleFan(true);
  }

  _recordTouchReversal(tracker, finger, dx, dy, now) {
    const state = finger.touchStroke ??= {};
    let reversed = false;
    for (const [axis, delta] of [['X', dx], ['Y', dy]]) {
      const stroke = state[axis] ??= { direction: 0, excursion: 0 };
      if (!delta) continue;
      if (!stroke.direction) {
        stroke.excursion += delta;
        if (Math.abs(stroke.excursion) >= 8) {
          stroke.direction = Math.sign(stroke.excursion);
          stroke.excursion = 0;
        }
      } else {
        stroke.excursion = Math.max(0, stroke.excursion - delta * stroke.direction);
        if (stroke.excursion >= 8) {
          stroke.direction *= -1;
          stroke.excursion = 0;
          reversed = true;
        }
      }
      if (stroke.direction) tracker['lastDir' + axis] = stroke.direction;
    }
    if (reversed && now - (tracker.lastTouchReversalTs ?? -Infinity) >= 35) {
      tracker.lastTouchReversalTs = now;
      tracker.reversals += 1;
      (tracker.recentReversals ??= []).push(now);
    }
  }

  /**
   * Computes spike-free rolling-window speed (over last 350ms), reversal count
   * (over last 1200ms), and real shuffle "messiness" (direction wobble / cross-axis
   * looseness over last 550ms) — tidy linear swipes keep the deck tight while loose,
   * wobbly, or erratic swipes shake jumpers free!
   */
  _recordRollingMotion(tracker, stepDist, now, stepDx = 0, stepDy = 0) {
    tracker.recentSamples.push({ ts: now, dist: stepDist });
    const speedCutoff = now - 350;
    while (tracker.recentSamples.length > 0 && tracker.recentSamples[0].ts < speedCutoff) {
      tracker.recentSamples.shift();
    }
    let totalDist = 0;
    for (let i = 0; i < tracker.recentSamples.length; i++) {
      totalDist += tracker.recentSamples[i].dist;
    }
    const windowSpeed = totalDist / 0.35;

    const revCutoff = now - 1200;
    while (tracker.recentReversals.length > 0 && tracker.recentReversals[0] < revCutoff) {
      tracker.recentReversals.shift();
    }

    if (!tracker.recentWobbles) tracker.recentWobbles = [];
    const vectorDist = Math.hypot(stepDx, stepDy);
    if (vectorDist > (tracker.touchShuffle ? 2 : 5)) {
      const ux = stepDx / vectorDist;
      const uy = stepDy / vectorDist;
      if (tracker.prevUnit) {
        // Tidy 0° or 180° back-and-forth along one line gives |dot| ≈ 1 -> wobble 0;
        // wobbly curves, diagonal veers, or cross-direction jerks drop |dot| -> higher wobble!
        const absDot = Math.abs(ux * tracker.prevUnit[0] + uy * tracker.prevUnit[1]);
        const wobble = Math.min(1, Math.max(0, (1 - absDot) * 2.5));
        tracker.recentWobbles.push({ ts: now, wobble });
      }
      tracker.prevUnit = [ux, uy];
    }
    const wobbleCutoff = now - 550;
    while (tracker.recentWobbles.length > 0 && tracker.recentWobbles[0].ts < wobbleCutoff) {
      tracker.recentWobbles.shift();
    }
    let wobbleSum = 0;
    for (let i = 0; i < tracker.recentWobbles.length; i++) {
      wobbleSum += tracker.recentWobbles[i].wobble;
    }
    const avgWobble = tracker.recentWobbles.length > 0 ? wobbleSum / tracker.recentWobbles.length : 0;
    // Mixing both X and Y reversals inside a single shuffle loosens the stack further
    const mixedAxisBonus = tracker.lastDirX && tracker.lastDirY ? 0.14 : 0;
    const messiness = Math.min(1, avgWobble * 1.35 + mixedAxisBonus);

    return { windowSpeed, revCount: tracker.recentReversals.length, messiness };
  }

  _computeJumperLooseness(tracker, speedNorm, recentRevCount, messiness) {
    if (tracker.suppressJumpers || recentRevCount < (tracker.touchShuffle ? 3 : 2)) return 0;
    if (tracker.touchShuffle) {
      // Small thumb swipes naturally wobble. Require real speed as well as
      // reversals; wobble alone should not shed cards on a phone.
      if (speedNorm < 0.40) return 0;
      const speed = Math.max(0, Math.min(1, (speedNorm - 0.42) / 0.58));
      const mess = Math.max(0, Math.min(1, (messiness - 0.24) / 0.76));
      return Math.min(1, speed * 0.78 + mess * 0.48);
    }
    const speedFactor = Math.max(0, Math.min(1, (speedNorm - 0.32) / 0.68));
    const messFactor = Math.max(0, Math.min(1, (messiness - 0.14) / 0.62));
    return Math.max(0, Math.min(1, speedFactor * 0.74 + messFactor * 0.78));
  }

  /**
   * Organic memoryless (Poisson) jumper process driven by BOTH speed and shuffle messiness:
   * - Slow & tidy straight shuffling: 0% jumpers (deck stays square & calm).
   * - Brisk shuffling OR getting a bit messy/loose/wobbly: deck visibly loosens with
   *   near-slip peeks and pops jumpers organically (~1 every 3s at moderate, up to ~1/s
   *   when fast & messy, with occasional clinging pairs of 2).
   */
  _maybeTriggerSpeedScaledShuffle(tracker, speedNorm, recentRevCount, messiness, now) {
    const elapsedMs = now - (tracker.lastCheckTs || now);
    const dtSec = Math.min(0.12, Math.max(0.004, elapsedMs / 1000));
    if (tracker.touchShuffle && elapsedMs > 200) tracker.jumperReadySince = null;
    tracker.lastCheckTs = now;

    // Periodic quiet logical shuffle to keep deck order fresh while handling
    if (now - tracker.lastBurstTs > (tracker.touchShuffle ? 500 : 1150) && tracker.reversals >= 1) {
      tracker.lastBurstTs = now;
      tracker.shuffledDuringDrag = true;
      this.actions.gentleShuffle({ silent: true, live: true, axisX: tracker.axisX, axisY: tracker.axisY });
    }

    const looseness = this._computeJumperLooseness(tracker, speedNorm, recentRevCount, messiness);
    if (looseness < 0.08) {
      tracker.jumperReadySince = null;
      return;
    }
    if (tracker.touchShuffle) {
      // Let the deck loosen visually first; brief bursts never launch cards.
      tracker.jumperReadySince ??= now;
      if (now - tracker.jumperReadySince < 220) return;
    }

    // Subtle "near-slip" peeks rise noticeably when shuffling gets messy/loose
    const peekRate = 0.55 + looseness * 1.15;
    if (Math.random() < 1 - Math.exp(-peekRate * dtSec)) {
      this.sim.triggerNearSlipPeek();
    }

    if (now < (tracker.nextJumperAllowedTs || 0)) {
      return;
    }

    // Livelier organic Poisson rate: moderate/slightly loose (~0.34/s, ~3s avg)
    // up to brisk & messy (~1.26/s, ~0.8s avg) while staying genuinely unpredictable!
    const jumperRatePerSec = tracker.touchShuffle
      ? 0.20 + Math.pow(looseness, 1.05) * 0.55
      : 0.34 + Math.pow(looseness, 1.05) * 0.92;
    const pJump = 1 - Math.exp(-jumperRatePerSec * dtSec);

    if (Math.random() < pJump) {
      const pairChance = tracker.touchShuffle ? 0.04 + looseness * 0.08 : 0.18 + looseness * 0.16;
      const count = Math.random() < pairChance ? 2 : 1;
      const intensity = 0.54 + looseness * 0.44;
      tracker.shuffledDuringDrag = true;
      const minBreather = tracker.touchShuffle ? 1250 - looseness * 350 : 760 - looseness * 400;
      const jitterBreather = tracker.touchShuffle ? 680 - looseness * 230 : 660 - looseness * 280;
      tracker.nextJumperAllowedTs = now + minBreather + Math.random() * jitterBreather;
      this.actions.organicJumper(count, intensity);
    }
  }

  // Stops a shuffle in the hand mid-stroke; the finger can stay down and nothing more happens
  endShuffle() {
    if (this.gesture?.kind !== 'inhand-deck') return;
    this.model.setShuffleActive(false);
    this.sim.setLiveScrub(0, 0, 0);
    this.canvas.style.cursor = 'default';
    this.gesture = null;
  }

  _onPointerUp(e) {
    this._clearHoldCutTimer();
    const wasTwoFingers = this.activePointers.size === 2;
    this.activePointers.delete(e.pointerId);

    // Detect clean two-finger double-tap -> 3D Bridge Shuffle!
    if (wasTwoFingers && this.multi) {
      const elapsed = performance.now() - this.twoFingerDownTs;
      const wasQuickTwoTap = elapsed < 260 && this.twoFingerMovedPx < 24;
      if (this.multi.mode === 'inspect-zoom' && this.multi.didTwist) {
        this.sim.settleInspectSpin();
        if (typeof this.actions.onInspectCardSpun === 'function') {
          this.actions.onInspectCardSpun();
        }
        this.actions.onSelectionChange();
      }
      if (this.multi.didShuffle) {
        this.model.setShuffleActive(false);
        this.sim.setLiveScrub(0, 0, 0);
        if (!this.multi.shuffledDuringDrag) {
          this.actions.gentleShuffle();
        }
        if (typeof this.actions.onShuffleGestureEnd === 'function') {
          this.actions.onShuffleGestureEnd();
        }
      }
      if (this.multi.turn?.on) this._settleTurn(this.multi.turn);
      this.multi = null;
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

    // 0. Holding/inspecting a single card close up:
    //    - Single tap ON card           -> Full card flip (face-down <-> face-up)
    //    - Quick crisp sideways flick   -> Full card flip in swipe direction
    //    - Quick crisp up/down flick    -> Flip upright <-> reversed (180° in-plane)
    //    - Drag/rock anywhere           -> Bounded 3D foil & Spot UV tilt (springs back cleanly on release)
    //    - Tap OUTSIDE card             -> Put Down cleanly onto the table
    if (g.kind === 'inspect-card') {
      const elapsed = Math.max(16, performance.now() - g.startTs);
      const avgSpeed = (distTotal / elapsed) * 1000;
      const straightness = distTotal / Math.max(1, g.travelPx);
      const isQuickFlick =
        g.reversals === 0 &&
        distTotal > 36 &&
        elapsed < 235 &&
        avgSpeed > 320 &&
        straightness > 0.82;

      if (isQuickFlick) {
        this.sim.endInspectOrbitDrag();
        if (Math.abs(dxTotal) >= Math.abs(dyTotal)) {
          this.actions.flipInspectedCard(Math.sign(dxTotal) || 1);
        } else {
          const torqueSign = this._computeFlickTorqueSign(
            g.startX,
            g.startY,
            e.clientX,
            e.clientY,
            g.centerX,
            g.centerY
          );
          this.actions.rotateInspectedCard180(torqueSign);
        }
        return;
      }

      this.sim.endInspectOrbitDrag();

      if (g.travelPx < 16) {
        if (!g.startedOnCard) {
          this.actions.inspectCard(null);
        } else {
          this.actions.flipInspectedCard(1);
        }
      }
      return;
    }

    // 0b. Tap empty velvet cloth:
    //     - If deck is fanned -> close the fan cleanly back into a stack
    //     - Otherwise double-tap -> toggle between Wide Spread & Close Reading zoom
    if (g.kind === 'pan-table') {
      if ((g.travelPx || 0) < 14) {
        if (this.model.isFanned) {
          this.lastClothTapTs = 0;
          this.actions.toggleFan(false);
          return;
        }
        const now = performance.now();
        if (now - this.lastClothTapTs < 340) {
          this.lastClothTapTs = 0;
          const focusPt = this.renderer.screenToTable(e.clientX, e.clientY, 0);
          used('zoom');
          this.actions.toggleTableZoom(focusPt);
        } else {
          this.lastClothTapTs = now;
        }
      }
      return;
    }

    // 0c. Release deck dragged toward top drawer
    if (g.kind === 'deck-to-drawer') {
      this.sim.setDeckDrawerDrag(false);
      if (typeof this.actions.onDeckDrawerDragEnd === 'function') {
        this.actions.onDeckDrawerDragEnd(e.clientX, e.clientY, e.type === 'pointercancel');
      }
      return;
    }

    if (g.kind === 'deck-move') {
      this.actions.endDeckMove(e.clientX, e.clientY, e.type === 'pointercancel');
      this.canvas.style.cursor = '';
      this.gesture = null;
      return;
    }

    // 1. Live 3D Depth-Cut release
    if (g.kind === 'live-depth-cut') {
      const splitIndex = g.cutSplitIndex;
      const cutDx = e.clientX - (g.cutStartX ?? g.startX);
      const pulledSideways = Math.abs(cutDx) > 44;
      this.sim.clearCutPreview();
      if (pulledSideways) {
        this.actions.cutAtIndex(splitIndex);
      }
      return;
    }

    // 2. Tap empty table around held deck -> Set Deck Down!
    if (g.kind === 'inhand-table-tap') {
      if (distTotal < 18) {
        this.actions.setViewMode('table');
      }
      return;
    }

    // 3. In-Hand deck release (shuffle finish, crisp fast sideways flick to throw, or double-tap to throw)
    if (g.kind === 'inhand-deck') {
      this.model.setShuffleActive(false);
      this.sim.setLiveScrub(0, 0, 0);

      // Holding the deck never drops single cards: every stroke here is shuffling.
      // (Cards are drawn from the deck on the table, or with the Draw button.)

      if (g.isShuffling) {
        // Never trigger a surprise jumper after the user stops shuffling; finish along swipe direction
        if (!g.shuffledDuringDrag) {
          this.actions.gentleShuffle({ live: true, axisX: g.axisX, axisY: g.axisY });
        }
        if (typeof this.actions.onShuffleGestureEnd === 'function') {
          this.actions.onShuffleGestureEnd();
        }
        // If this shuffle started by rubbing the resting deck on the table, smoothly
        // set the deck right back down on the velvet once the user lifts their finger!
        if (g.autoSetDownOnRelease && this.sim.isInHand) {
          this._clearAutoSetDownTimer();
          this.autoSetDownTimer = setTimeout(() => {
            this.autoSetDownTimer = null;
            const bridging = this.sim.shuffleAnim.active && this.sim.shuffleAnim.mode === 'bridge';
            if (this.sim.isInHand && this.activePointers.size === 0 && !bridging) {
              this.actions.setViewMode('table');
            }
          }, 240);
        }
        return;
      }

      const elapsed = Math.max(16, performance.now() - g.startTs);
      const avgSpeed = (distTotal / elapsed) * 1000;
      const isCrispFlickAnyDir =
        distTotal > 52 &&
        g.reversals === 0 &&
        elapsed < 235 &&
        avgSpeed > 650;

      // A quick flick while holding the deck is just another shuffle stroke
      if (isCrispFlickAnyDir) {
        const len = distTotal || 1;
        this.actions.gentleShuffle({ axisX: dxTotal / len, axisY: Math.abs(dyTotal) / len });
        if (typeof this.actions.onShuffleGestureEnd === 'function') this.actions.onShuffleGestureEnd();
        return;
      }

      // Stationary tap outside the held deck -> Set Deck Down!
      if (!g.startedOnDeck && g.travelPx < 18) {
        this.actions.setViewMode('table');
        return;
      }

      // Double-tap top of held deck -> 3D Bridge Shuffle! (Or forgiving draw during onboarding Draw step)
      if (g.travelPx < 18) {
        const now = performance.now();
        if (now - this.lastDeckTapTs < 340) {
          this.lastDeckTapTs = 0;
          this.actions.bridgeShuffle();
        } else {
          this.lastDeckTapTs = now;
        }
      } else {
        // Any other slow single-direction drag safely counts as a calm shuffle along that direction
        const len = distTotal || 1;
        this.actions.gentleShuffle({
          axisX: Math.abs(dxTotal) / len >= 0.2 ? (dxTotal / len) : 0,
          axisY: Math.abs(dyTotal) / len,
        });
        if (typeof this.actions.onShuffleGestureEnd === 'function') {
          this.actions.onShuffleGestureEnd();
        }
      }
      return;
    }

    // 4. Table deck tap / double-tap / horizontal ribbon-spread sweep
    this._clearFanTimer();
    if (g.kind === 'table-deck-pending') {
      const canRibbonSpread =
        g.sourceZone === CARD_ZONES.IN_DECK &&
        !this.model.isCutOpen &&
        this.model.deckIds.length >= 2;
      if (
        canRibbonSpread &&
        Math.abs(dxTotal) > 42 &&
        Math.abs(dxTotal) > Math.abs(dyTotal) * 1.45
      ) {
        used('fan');
        this.actions.toggleFan(true);
        return;
      }

      if (distTotal < 14) {
        // Mixed decks: the tap that selects a deck does nothing else; tap it again to focus.
        if (this.selectOnly) {
          this.selectOnly = false;
          this._clearPendingDeckTap();
          this.lastDeckTapTs = 0;
          return;
        }
        if (this.model.isCutOpen) {
          this.actions.cutOrRejoin();
          return;
        }
        // During guided Draw step, tapping the resting deck forgivingly draws a card right away
        if (this.actions.isForgivingDrawStep && this.actions.isForgivingDrawStep()) {
          this._clearPendingDeckTap();
          this.lastDeckTapTs = 0;
          this.actions.drawTopCard();
          return;
        }
        const now = performance.now();
        if (now - this.lastDeckTapTs < 280) {
          // Double-tap resting deck -> 3D Bridge Shuffle!
          this._clearPendingDeckTap();
          this.lastDeckTapTs = 0;
          used('bridge');
          this.actions.bridgeShuffle();
        } else {
          this.lastDeckTapTs = now;
          this._clearPendingDeckTap();
          this.pendingDeckTapTimer = setTimeout(() => {
            this.pendingDeckTapTimer = null;
            if (!this.sim.isInHand && !this.model.isFanned && !this.model.isCutOpen) {
              used('pickup');
              this.actions.setViewMode('in-hand');
            }
          }, 280);
        }
      } else if (this.actions.isForgivingShuffleStep && this.actions.isForgivingShuffleStep()) {
        // Forgiving: any drag on the deck during the Shuffle ritual step counts as a shuffle
        const len = distTotal || 1;
        this.actions.gentleShuffle({
          axisX: Math.abs(dxTotal) / len >= 0.2 ? (dxTotal / len) : 0,
          axisY: Math.abs(dyTotal) / len,
        });
        if (typeof this.actions.onShuffleGestureEnd === 'function') {
          this.actions.onShuffleGestureEnd();
        }
      }
      return;
    }

    // 5. Table card release:
    //    - Clean tap                -> Hold / Inspect card close up (like holding the deck!)
    //    - Crisp sideways flick     -> Flip card face-up / face-down
    //    - Crisp up/down flick      -> Rotate card 180° (upright <-> reversed)
    //    - Drag & drop              -> Move anywhere on expanded table (or drop on deck to return)
    if (g.kind === 'table-card') {
      const elapsed = Math.max(16, performance.now() - g.startTs);
      const avgSpeed = (distTotal / elapsed) * 1000;
      const isQuickFlick = distTotal > 32 && elapsed < 235 && avgSpeed > 320;

      if (isQuickFlick) {
        if (g.dragging && this.model.heldCardId === g.cardId) {
          const b = this.sim.bodies.get(g.cardId);
          if (b) {
            b.tableX = g.origTableX;
            b.tableY = g.origTableY;
          }
          this.model.releaseHeldToTable();
        }
        if (Math.abs(dxTotal) >= Math.abs(dyTotal)) {
          used('flip');
          this.actions.flipCard(g.cardId, Math.sign(dxTotal) || 1);
        } else {
          used('spin');
          const b = this.sim.bodies.get(g.cardId);
          const centerScreen = b
            ? this.renderer.projectWorldToScreen(b.x, b.y, b.z)
            : { x: g.startX, y: g.startY };
          const torqueSign = this._computeFlickTorqueSign(
            g.startX,
            g.startY,
            e.clientX,
            e.clientY,
            centerScreen.x,
            centerScreen.y
          );
          this.actions.rotateCard(g.cardId, torqueSign * Math.PI);
        }
        return;
      }

      // Sideways across a face-down card, but too slow to turn it
      if (distTotal > 32 && elapsed < 800 && Math.abs(dxTotal) > Math.abs(dyTotal) * 1.5 && !this.model.getCard(g.cardId)?.faceUp && typeof dispatchEvent === 'function') dispatchEvent(new CustomEvent('mm:tried', { detail: 'flip' }));
      if (g.dragging && this.model.heldCardId === g.cardId) {
        const dropPt = this.renderer.screenToTable(e.clientX, e.clientY, 0.2);
        if (this._isOverDeckArea(dropPt) || this._isOverCutPileArea(dropPt)) {
          if (this.actions.canReturnTableCard?.(g.cardId) === false) {
            const b = this.sim.bodies.get(g.cardId);
            if (b) {
              b.tableX = g.origTableX;
              b.tableY = g.origTableY;
            }
            this.model.releaseHeldToTable();
            this.actions.onStateChange('Placed card on reading surface');
          } else {
            this.actions.returnCardToDeck(g.cardId);
          }
        } else {
          this.sim.commitHeldDropPosition(g.cardId);
          this.model.releaseHeldToTable();
          this.actions.onStateChange('Placed card on reading surface');
          this.actions.onTableCardMoved?.(g.cardId, g.origTableX, g.origTableY);
        }
      } else if (g.travelPx <= 14) {
        // A tap always requests inspection. The guide gates it until the real sideways flick succeeds.
        this.actions.inspectCard(g.cardId);
      }
      return;
    }

    // 6. Fan release (only draws if pulled down; sliding sideways never draws or scoops)
    if (g.kind === 'fan-scrub') {
      // With a mouse, a plain click picks the lifted card: it goes to the next place on the table
      if (!g.pulledOut && e.type === 'pointerup' && e.pointerType === 'mouse' && distTotal < 8 && this.model.isFanned) {
        const idx = this.sim.hoveredFanIndex >= 0 ? this.sim.hoveredFanIndex : g.fanIdx;
        this.actions.pickCardFromFan(this.model.fannedIds[idx] || g.cardId);
        this.sim.setHoveredFanIndex(-1);
        this.actions.onStateChange('Picked card from fan');
        return;
      }
      if (g.pulledOut && this.model.heldCardId) {
        const dropPt = this.renderer.screenToTable(e.clientX, e.clientY, 0.2);
        if (dropPt.y > this.sim.bounds.deckHomeY + 0.5) {
          this.actions.returnCardToDeck(this.model.heldCardId);
        } else {
          this.sim.commitHeldDropPosition(this.model.heldCardId);
          this.model.releaseHeldToTable();
          this.actions.onStateChange('Placed fanned card on table');
        }
      }
      this.sim.setHoveredFanIndex(-1);
      return;
    }

    // 7. Drawn card release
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
    }
  }

  _onWheel(e) {
    e.preventDefault();
    // Independent zoom while holding/inspecting a single card close up!
    if (this.sim.isInspectingCard) {
      const factor = e.deltaY < 0 ? 1.10 : 0.91;
      this.sim.zoomInspectBy(factor);
      return;
    }

    // Shift + wheel rotates selected table card; normal wheel / trackpad pinch zooms table view!
    if (e.shiftKey && this.model.selectedCardId) {
      const card = this.model.getCard(this.model.selectedCardId);
      if (card && card.zone === CARD_ZONES.ON_TABLE) {
        this.actions.rotateCard(card.id, Math.sign(e.deltaY) * (Math.PI / 12));
        return;
      }
    }

    if (!this.sim.isInHand) {
      const factor = e.deltaY < 0 ? 1.09 : 0.92;
      this.renderer.zoomBy(factor);
      this.actions.onCameraChange();
    }
  }

  _onKeyDown(e) {
    if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;

    const key = e.key.toLowerCase();
    if (key === 'h' || key === 'p') {
      e.preventDefault();
      this.actions.setViewMode(this.sim.isInHand ? 'table' : 'in-hand');
    } else if (key === 'b') {
      e.preventDefault();
      this.actions.bridgeShuffle();
    } else if (key === 't') {
      e.preventDefault();
      this.actions.throwTopCard({ dirX: 0, dirY: -1 });
    } else if (key === 's' && e.shiftKey) {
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
    } else if (key === 'x') {
      e.preventDefault();
      if (this.model.selectedCardId) this.actions.crossCard90(this.model.selectedCardId);
    } else if (key === '=' || key === '+') {
      e.preventDefault();
      if (this.sim.isInspectingCard) {
        this.sim.zoomInspectBy(1.18);
      } else if (!this.sim.isInHand) {
        this.renderer.zoomBy(1.15);
        this.actions.onCameraChange();
      }
    } else if (key === '-') {
      e.preventDefault();
      if (this.sim.isInspectingCard) {
        this.sim.zoomInspectBy(0.85);
      } else if (!this.sim.isInHand) {
        this.renderer.zoomBy(0.87);
        this.actions.onCameraChange();
      }
    } else if (key === '0' && !this.sim.isInHand) {
      e.preventDefault();
      this.actions.recenterCamera();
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
