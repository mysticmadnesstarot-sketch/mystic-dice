import { CARD_ZONES } from './deck-model.js';

export const CARD_W = 1.4;
export const CARD_H = 2.4;
export const CARD_T = 0.0115;

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function lerpAngle(a, b, t) {
  let diff = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
  return a + diff * t;
}

function hashFloat(str, salt = 0) {
  let h = 2166136261 ^ salt;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10000) / 10000;
}

export class DeckPhysicsSim {
  constructor(deckModel) {
    this.model = deckModel;
    this.bodies = new Map();
    this.reducedMotion = false;

    // Dynamic layout bounds updated by renderer whenever viewport resizes
    this.bounds = {
      halfW: 5.8,
      halfH: 3.9,
      minY: -2.6,
      maxY: 3.6,
      isPortrait: false,
      deckHomeX: 0,
      deckHomeY: 1.65,
    };

    // Active shuffle animation state
    this.shuffleAnim = {
      active: false,
      mode: 'gentle', // 'gentle' | 'aggressive'
      elapsed: 0,
      duration: 0.85,
      intensity: 0,
      seed: 1,
      liveDragOffset: 0,
      liveScrubEnergy: 0,
    };

    // Cut preview drag offset (when user drags upper packet)
    this.cutVisualOffset = 0;

    // Fan hover / keyboard focus index (-1 = none)
    this.hoveredFanIndex = -1;

    // Live pointer drag tracking for held card
    this.heldTarget = { x: 0, y: 0, z: 0.7 };
    this.heldVelocity = { x: 0, y: 0 };

    // Time accumulator for subtle motion
    this.time = 0;

    this._initBodies();
  }

  _initBodies() {
    this.bodies.clear();
    const ids = this.model.initialOrder;
    for (let i = 0; i < ids.length; i++) {
      const id = ids[i];
      const jitterX = (hashFloat(id, 1) - 0.5) * 0.036;
      const jitterY = (hashFloat(id, 2) - 0.5) * 0.036;
      const jitterRz = (hashFloat(id, 3) - 0.5) * 0.045;

      this.bodies.set(id, {
        id,
        x: this.bounds.deckHomeX + jitterX,
        y: this.bounds.deckHomeY + jitterY,
        z: CARD_T * 0.5 + i * CARD_T,
        vx: 0,
        vy: 0,
        vz: 0,
        rx: 0,
        ry: 0, // 0 = face down, Math.PI = face up
        rz: jitterRz,
        vrx: 0,
        vry: 0,
        vrz: 0,
        targetX: this.bounds.deckHomeX + jitterX,
        targetY: this.bounds.deckHomeY + jitterY,
        targetZ: CARD_T * 0.5 + i * CARD_T,
        targetRx: 0,
        targetRy: 0,
        targetRz: jitterRz,
        jitterX,
        jitterY,
        jitterRz,
        tableX: 0,
        tableY: -1.1,
        flipProgress: 0,
        flipping: false,
        jumper: null, // ballistic state when in JUMPER_AIR
        shufflePhaseOffset: hashFloat(id, 7),
        shuffleSide: i % 2 === 0 ? -1 : 1,
      });
    }
  }

  setReducedMotion(enabled) {
    this.reducedMotion = Boolean(enabled);
  }

  updateViewportBounds({ halfW, halfH, minY, maxY, isPortrait }) {
    this.bounds.halfW = halfW;
    this.bounds.halfH = halfH;
    this.bounds.minY = typeof minY === 'number' ? minY : -halfH;
    this.bounds.maxY = typeof maxY === 'number' ? maxY : halfH;
    this.bounds.isPortrait = isPortrait;
    this.bounds.deckHomeX = 0;
    this.bounds.deckHomeY = isPortrait ? this.bounds.maxY * 0.48 : this.bounds.maxY * 0.54;

    // Keep any already-placed table cards within the visible cloth bounds
    const padX = CARD_W * 0.62;
    const padY = CARD_H * 0.54;
    for (const id of this.model.tableIds) {
      const b = this.bodies.get(id);
      if (b) {
        b.tableX = clamp(b.tableX, -halfW + padX, halfW - padX);
        b.tableY = clamp(b.tableY, this.bounds.minY + padY, this.bounds.maxY - padY);
      }
    }
  }

  getDeckAnchor() {
    if (this.model.isCutOpen) {
      const sep = this.getCutSeparation();
      return { x: this.bounds.deckHomeX - sep, y: this.bounds.deckHomeY };
    }
    return { x: this.bounds.deckHomeX, y: this.bounds.deckHomeY };
  }

  getCutPileAnchor() {
    const sep = this.getCutSeparation();
    return { x: this.bounds.deckHomeX + sep, y: this.bounds.deckHomeY };
  }

  getCutSeparation() {
    return this.bounds.isPortrait ? 0.98 : 1.28;
  }

  getShuffleIntensity() {
    const animEnergy = this.shuffleAnim.active ? this.shuffleAnim.intensity : 0;
    return clamp(Math.max(animEnergy, this.shuffleAnim.liveScrubEnergy), 0, 1);
  }

  /**
   * Feeds continuous gesture scrubbing energy from pointer drag or phone motion.
   */
  setLiveScrub(offsetNorm, energy) {
    this.shuffleAnim.liveDragOffset = clamp(offsetNorm, -1, 1);
    this.shuffleAnim.liveScrubEnergy = clamp(energy, 0, 1);
  }

  /**
   * Triggers a timed gentle or aggressive shuffle choreography.
   */
  triggerShuffleAnimation(mode = 'gentle', intensity = 0.45) {
    this.shuffleAnim.active = true;
    this.shuffleAnim.mode = mode;
    this.shuffleAnim.elapsed = 0;
    this.shuffleAnim.duration = this.reducedMotion ? 0.28 : mode === 'aggressive' ? 0.92 : 0.82;
    this.shuffleAnim.intensity = clamp(intensity, 0.2, 1.0);
    this.shuffleAnim.seed += 1;

    // Re-roll organic stack jitter and riffle halves
    const ids = this.model.deckIds;
    for (let i = 0; i < ids.length; i++) {
      const b = this.bodies.get(ids[i]);
      if (!b) continue;
      const spread = mode === 'aggressive' ? 1.55 : 1.0;
      b.jitterX = (hashFloat(b.id, this.shuffleAnim.seed * 13 + 1) - 0.5) * 0.042 * spread;
      b.jitterY = (hashFloat(b.id, this.shuffleAnim.seed * 13 + 2) - 0.5) * 0.042 * spread;
      b.jitterRz = (hashFloat(b.id, this.shuffleAnim.seed * 13 + 3) - 0.5) * 0.058 * spread;
      b.shuffleSide = i < ids.length * 0.5 ? -1 : 1;
      b.shufflePhaseOffset = (i % Math.max(1, Math.floor(ids.length / 2))) / Math.max(1, ids.length / 2);
    }
  }

  /**
   * Computes a neat open landing spot on the reading cloth for a newly drawn
   * or jumped card so cards spread organically instead of stacking identically.
   */
  chooseTableLandingSpot({ isJumper = false, indexOffset = 0 } = {}) {
    const { halfW, minY: boundMinY, maxY: boundMaxY, isPortrait, deckHomeY } = this.bounds;
    const count = this.model.tableIds.length + this.model.jumperAirIds.length + indexOffset;
    const padX = CARD_W * 0.68;
    const padY = CARD_H * 0.54;

    const minY = boundMinY + padY;
    const maxY = Math.max(minY + 0.15, Math.min(deckHomeY - CARD_H * 0.9, boundMaxY - padY));
    const readingCenterY = (minY + maxY) * 0.5;

    if (isJumper) {
      // Jumpers land organically in the open cloth below/beside the deck
      const angleSpread = (Math.random() - 0.5) * 1.45;
      const dist = (isPortrait ? 2.1 : 2.3) + Math.random() * 1.05;
      const rawX = Math.sin(angleSpread) * dist * (isPortrait ? 0.72 : 1.35);
      const rawY = deckHomeY - Math.cos(angleSpread) * dist * 0.85;
      return {
        x: clamp(rawX, -halfW + padX, halfW - padX),
        y: clamp(rawY, minY, maxY),
      };
    }

    // Standard draw: neat spread arc/row in the reading space
    const cols = isPortrait ? 3 : 5;
    const slot = count % (cols * 2);
    const row = Math.floor(slot / cols);
    const col = slot % cols;
    const spacingX = Math.min(CARD_W * 1.18, ((halfW - padX) * 2) / Math.max(1, cols - 0.6));
    const totalRowW = (cols - 1) * spacingX;
    const baseX = -totalRowW * 0.5 + col * spacingX + (Math.random() - 0.5) * 0.12;
    const rowShift = (row - 0.15) * (isPortrait ? -0.75 : -0.45);
    const baseY = readingCenterY + rowShift + (Math.random() - 0.5) * 0.12;

    return {
      x: clamp(baseX, -halfW + padX, halfW - padX),
      y: clamp(baseY, minY, maxY),
    };
  }

  /**
   * Assigns a physical landing slot when a card is drawn via button/tap.
   */
  placeDrawnCard(cardId, spot = null) {
    const body = this.bodies.get(cardId);
    const card = this.model.getCard(cardId);
    if (!body || !card) return;

    const landing = spot || this.chooseTableLandingSpot({ isJumper: false });
    body.tableX = landing.x;
    body.tableY = landing.y;
    body.flipping = card.faceUp;
    body.flipProgress = 0;
  }

  /**
   * Launches one or more jumping cards with true ballistic flight & 3D spin.
   */
  launchJumpers(jumperIds, intensity = 0.85) {
    const anchor = this.getDeckAnchor();
    for (let idx = 0; idx < jumperIds.length; idx++) {
      const id = jumperIds[idx];
      const body = this.bodies.get(id);
      const card = this.model.getCard(id);
      if (!body || !card) continue;

      const landing = this.chooseTableLandingSpot({ isJumper: true, indexOffset: idx });
      const flightTime = this.reducedMotion ? 0.35 : 0.68 + Math.random() * 0.24;
      const gravity = -15.5;

      // Start from upper third of the deck stack
      const startZ = Math.max(0.35, this.model.deckIds.length * CARD_T * 0.78);
      body.x = anchor.x + (Math.random() - 0.5) * 0.35;
      body.y = anchor.y + (Math.random() - 0.5) * 0.25;
      body.z = startZ;

      const vx = (landing.x - body.x) / flightTime;
      const vy = (landing.y - body.y) / flightTime;
      const vz = (0.04 - startZ - 0.5 * gravity * flightTime * flightTime) / flightTime;

      const finalRz = (card.reversed ? Math.PI : 0) + (Math.random() - 0.5) * 0.42;
      const finalRy = card.faceUp ? Math.PI : 0;

      body.vx = vx;
      body.vy = vy;
      body.vz = Math.max(3.6, vz);
      body.tableX = landing.x;
      body.tableY = landing.y;

      body.jumper = {
        age: 0,
        maxAge: flightTime + 0.55,
        bounces: 0,
        gravity,
        finalRy,
        finalRz,
        spinX: this.reducedMotion ? 0 : (Math.random() > 0.5 ? 1 : -1) * (4.5 + intensity * 4.5),
        spinY: this.reducedMotion ? 0 : (card.faceUp ? 1 : -1) * (5.2 + Math.random() * 3.5),
        spinZ: this.reducedMotion ? 0 : (Math.random() - 0.5) * 7.0,
      };
    }
  }

  /**
   * Begins smooth flip arc for a table card.
   */
  triggerFlipAnimation(cardId) {
    const body = this.bodies.get(cardId);
    if (!body) return;
    body.flipping = true;
    body.flipProgress = 0;
  }

  setHeldPosition(x, y, z = 0.78) {
    const { halfW, minY, maxY } = this.bounds;
    const clampedX = clamp(x, -halfW + CARD_W * 0.35, halfW - CARD_W * 0.35);
    const clampedY = clamp(y, minY + CARD_H * 0.35, maxY - CARD_H * 0.35);
    this.heldVelocity.x = clampedX - this.heldTarget.x;
    this.heldVelocity.y = clampedY - this.heldTarget.y;
    this.heldTarget.x = clampedX;
    this.heldTarget.y = clampedY;
    this.heldTarget.z = z;
  }

  commitHeldDropPosition(cardId) {
    const body = this.bodies.get(cardId);
    if (!body) return;
    const { halfW, minY, maxY } = this.bounds;
    const padX = CARD_W * 0.56;
    const padY = CARD_H * 0.52;
    body.tableX = clamp(body.x, -halfW + padX, halfW - padX);
    body.tableY = clamp(body.y, minY + padY, maxY - padY);
  }

  setHoveredFanIndex(index) {
    this.hoveredFanIndex = index;
  }

  /**
   * Computes target pose of a fanned card at index `i` out of `count`.
   */
  getFanCardPose(i, count) {
    const { halfW, halfH, isPortrait } = this.bounds;
    const t = count <= 1 ? 0 : (i / (count - 1)) * 2 - 1; // -1 .. +1

    const usableW = Math.max(2.4, (halfW - CARD_W * 0.72) * 1.9);
    const maxAngle = isPortrait ? 0.62 : 0.72;
    const angle = t * maxAngle;
    const arcRadius = clamp(usableW / (2 * Math.sin(maxAngle)), 2.9, isPortrait ? 4.4 : 6.4);
    const centerY = (isPortrait ? halfH * 0.56 : halfH * 0.44) - arcRadius;

    let x = Math.sin(angle) * arcRadius;
    let y = centerY + Math.cos(angle) * arcRadius;
    let z = 0.03 + i * 0.0046;
    let rx = -0.06;
    let ry = 0;
    let rz = -angle * 0.92;

    if (this.hoveredFanIndex >= 0 && this.hoveredFanIndex < count) {
      const dist = i - this.hoveredFanIndex;
      const absDist = Math.abs(dist);
      if (absDist === 0) {
        const liftOut = this.reducedMotion ? 0.2 : 0.42;
        x += Math.sin(angle) * liftOut;
        y += Math.cos(angle) * liftOut;
        z += this.reducedMotion ? 0.16 : 0.36;
        rx = -0.18;
      } else if (absDist <= 4) {
        // Gentle parting ripple on neighboring cards
        const falloff = 1 - absDist / 5;
        const spreadShift = Math.sign(dist) * falloff * (this.reducedMotion ? 0.04 : 0.13);
        x += Math.cos(angle) * spreadShift;
        y -= Math.sin(angle) * spreadShift;
        z += falloff * 0.03;
      }
    }

    return { x, y, z, rx, ry, rz };
  }

  /**
   * Advances all 78 card bodies by `dt` seconds.
   */
  step(dt) {
    const safeDt = Math.min(0.05, Math.max(0.001, dt));
    this.time += safeDt;

    // Advance timed shuffle choreography
    if (this.shuffleAnim.active) {
      this.shuffleAnim.elapsed += safeDt;
      if (this.shuffleAnim.elapsed >= this.shuffleAnim.duration) {
        this.shuffleAnim.active = false;
        this.shuffleAnim.elapsed = 0;
        this.shuffleAnim.intensity = 0;
      }
    }

    // Smooth decay of live scrub energy when pointer/motion stops
    this.shuffleAnim.liveScrubEnergy = Math.max(0, this.shuffleAnim.liveScrubEnergy - safeDt * 1.9);
    this.shuffleAnim.liveDragOffset *= Math.pow(0.06, safeDt);
    this.heldVelocity.x *= Math.pow(0.02, safeDt);
    this.heldVelocity.y *= Math.pow(0.02, safeDt);

    const followRate = this.reducedMotion ? 26 : 15;
    const alpha = 1 - Math.exp(-followRate * safeDt);

    // 1. Main deck stack
    const deckAnchor = this.getDeckAnchor();
    const deckLen = this.model.deckIds.length;
    const animP = this.shuffleAnim.active
      ? clamp(this.shuffleAnim.elapsed / this.shuffleAnim.duration, 0, 1)
      : 0;
    const scrubEnergy = this.shuffleAnim.liveScrubEnergy;
    const isAggro = this.shuffleAnim.mode === 'aggressive' || scrubEnergy > 0.58;

    for (let i = 0; i < deckLen; i++) {
      const id = this.model.deckIds[i];
      const b = this.bodies.get(id);
      if (!b) continue;

      let tx = deckAnchor.x + b.jitterX;
      let ty = deckAnchor.y + b.jitterY;
      let tz = CARD_T * 0.5 + i * CARD_T;
      let trx = 0;
      let tryAng = 0;
      let trz = b.jitterRz;

      // Apply shuffle animation offsets
      if (!this.reducedMotion && (this.shuffleAnim.active || scrubEnergy > 0.04)) {
        const halfSplit = b.shuffleSide;
        if (this.shuffleAnim.active) {
          const intensity = this.shuffleAnim.intensity;
          if (animP < 0.34) {
            // Part into left/right packets
            const u = animP / 0.34;
            const ease = Math.sin(u * Math.PI * 0.5);
            tx += halfSplit * ease * (0.95 + intensity * 0.42);
            tz += ease * (0.24 + intensity * 0.16);
            tryAng += -halfSplit * ease * 0.16;
            trz += halfSplit * ease * 0.08;
          } else if (animP < 0.8) {
            // Staggered riffle cascade back to center
            const localStart = 0.34 + b.shufflePhaseOffset * 0.24;
            const localU = clamp((animP - localStart) / 0.24, 0, 1);
            const inv = 1 - localU;
            const arc = Math.sin(localU * Math.PI);
            tx += halfSplit * inv * (0.95 + intensity * 0.42);
            tz += arc * (0.45 + intensity * 0.28) + inv * 0.18;
            trx += arc * (isAggro ? 0.22 : 0.11) * (i % 2 === 0 ? 1 : -1);
            tryAng += -halfSplit * inv * 0.14;
            trz += halfSplit * inv * 0.07;
          }
          if (isAggro) {
            const vib = Math.sin(this.time * 48 + i * 0.9) * intensity;
            tx += vib * 0.14;
            ty += Math.cos(this.time * 41 + i * 1.1) * intensity * 0.1;
            trz += vib * 0.09;
          }
        } else if (scrubEnergy > 0.04) {
          // Live continuous scrubbing across the deck while finger/mouse moves
          const wave = Math.sin(this.time * 24 + b.shufflePhaseOffset * 6.28);
          const packetBias = i > deckLen * 0.48 ? 1 : -1;
          tx += this.shuffleAnim.liveDragOffset * packetBias * (0.48 + scrubEnergy * 0.45);
          ty += wave * scrubEnergy * 0.14 * packetBias;
          tz += scrubEnergy * 0.22 * Math.abs(wave);
          trz += this.shuffleAnim.liveDragOffset * packetBias * 0.12;
          if (scrubEnergy > 0.55) {
            tx += Math.sin(this.time * 52 + i) * (scrubEnergy - 0.5) * 0.24;
            trz += Math.cos(this.time * 46 + i) * (scrubEnergy - 0.5) * 0.15;
          }
        }
      }

      b.x = lerp(b.x, tx, alpha);
      b.y = lerp(b.y, ty, alpha);
      b.z = lerp(b.z, tz, alpha);
      b.rx = lerp(b.rx, trx, alpha);
      b.ry = lerpAngle(b.ry, tryAng, alpha);
      b.rz = lerpAngle(b.rz, trz, alpha);
    }

    // 2. Cut pile (right-side split packet)
    const cutAnchor = this.getCutPileAnchor();
    const cutLen = this.model.cutPileIds.length;
    for (let i = 0; i < cutLen; i++) {
      const id = this.model.cutPileIds[i];
      const b = this.bodies.get(id);
      if (!b) continue;

      const tx = cutAnchor.x + b.jitterX;
      const ty = cutAnchor.y + b.jitterY;
      const tz = CARD_T * 0.5 + i * CARD_T;
      b.x = lerp(b.x, tx, alpha);
      b.y = lerp(b.y, ty, alpha);
      b.z = lerp(b.z, tz, alpha);
      b.rx = lerp(b.rx, 0, alpha);
      b.ry = lerpAngle(b.ry, 0, alpha);
      b.rz = lerpAngle(b.rz, b.jitterRz, alpha);
    }

    // 3. Fanned cards
    const fanLen = this.model.fannedIds.length;
    for (let i = 0; i < fanLen; i++) {
      const id = this.model.fannedIds[i];
      const b = this.bodies.get(id);
      if (!b) continue;

      const pose = this.getFanCardPose(i, fanLen);
      b.x = lerp(b.x, pose.x, alpha);
      b.y = lerp(b.y, pose.y, alpha);
      b.z = lerp(b.z, pose.z, alpha);
      b.rx = lerp(b.rx, pose.rx, alpha);
      b.ry = lerpAngle(b.ry, pose.ry, alpha);
      b.rz = lerpAngle(b.rz, pose.rz, alpha);
    }

    // 4. Mid-air jumping cards (real ballistic flight + bounce + settle)
    const { halfW, minY: boundMinY, maxY: boundMaxY } = this.bounds;
    const padX = CARD_W * 0.58;
    const padY = CARD_H * 0.54;
    for (const id of [...this.model.jumperAirIds]) {
      const b = this.bodies.get(id);
      const card = this.model.getCard(id);
      if (!b || !card || !b.jumper) continue;

      const j = b.jumper;
      j.age += safeDt;

      b.vz += j.gravity * safeDt;
      b.x += b.vx * safeDt;
      b.y += b.vy * safeDt;
      b.z += b.vz * safeDt;

      // Soft boundary reflection so jumpers stay on the reading cloth
      if (b.x < -halfW + padX) {
        b.x = -halfW + padX;
        b.vx = Math.abs(b.vx) * 0.45;
      } else if (b.x > halfW - padX) {
        b.x = halfW - padX;
        b.vx = -Math.abs(b.vx) * 0.45;
      }
      if (b.y < boundMinY + padY) {
        b.y = boundMinY + padY;
        b.vy = Math.abs(b.vy) * 0.45;
      } else if (b.y > boundMaxY - padY) {
        b.y = boundMaxY - padY;
        b.vy = -Math.abs(b.vy) * 0.45;
      }

      if (j.bounces === 0) {
        b.rx += j.spinX * safeDt;
        b.ry += j.spinY * safeDt;
        b.rz += j.spinZ * safeDt;
      } else {
        b.rx = lerp(b.rx, 0, Math.min(1, safeDt * 14));
        b.ry = lerpAngle(b.ry, j.finalRy, Math.min(1, safeDt * 12));
        b.rz = lerpAngle(b.rz, j.finalRz, Math.min(1, safeDt * 9));
      }

      const floorZ = CARD_T * 0.5 + 0.02;
      if (b.z <= floorZ) {
        b.z = floorZ;
        if (Math.abs(b.vz) > 1.2 && j.bounces < 2 && !this.reducedMotion) {
          b.vz = -b.vz * 0.28;
          b.vx *= 0.58;
          b.vy *= 0.58;
          j.bounces += 1;
        } else {
          b.vz = 0;
          b.vx *= Math.pow(0.03, safeDt);
          b.vy *= Math.pow(0.03, safeDt);
          j.bounces = Math.max(j.bounces, 1);
          const speedSq = b.vx * b.vx + b.vy * b.vy;
          if (speedSq < 0.05 || j.age >= j.maxAge) {
            b.tableX = clamp(b.x, -halfW + padX, halfW - padX);
            b.tableY = clamp(b.y, boundMinY + padY, boundMaxY - padY);
            b.rx = 0;
            b.ry = j.finalRy;
            b.rz = j.finalRz;
            b.vx = b.vy = b.vz = 0;
            b.jumper = null;
            this.model.settleJumper(id, {
              faceUp: card.faceUp,
              tableRotation: j.finalRz,
            });
          }
        }
      }
    }

    // 5. Held card (responsive pointer follow with subtle velocity tilt)
    if (this.model.heldCardId) {
      const b = this.bodies.get(this.model.heldCardId);
      const card = this.model.getCard(this.model.heldCardId);
      if (b && card) {
        const heldAlpha = 1 - Math.exp(-26 * safeDt);
        b.x = lerp(b.x, this.heldTarget.x, heldAlpha);
        b.y = lerp(b.y, this.heldTarget.y, heldAlpha);
        b.z = lerp(b.z, this.heldTarget.z, heldAlpha);

        const tiltScale = this.reducedMotion ? 0 : 1;
        const targetRx = clamp(-this.heldVelocity.y * 0.45, -0.28, 0.28) * tiltScale;
        const baseRy = card.faceUp ? Math.PI : 0;
        const targetRy = baseRy + clamp(this.heldVelocity.x * 0.35, -0.22, 0.22) * tiltScale;

        b.rx = lerp(b.rx, targetRx, heldAlpha);
        b.ry = lerpAngle(b.ry, targetRy, heldAlpha);
        b.rz = lerpAngle(b.rz, card.tableRotation, heldAlpha);
      }
    }

    // 6. Settled table cards (smooth placement + 3D flip lift arc)
    const tableIds = this.model.tableIds;
    for (let i = 0; i < tableIds.length; i++) {
      const id = tableIds[i];
      const b = this.bodies.get(id);
      const card = this.model.getCard(id);
      if (!b || !card) continue;

      let flipLift = 0;
      if (b.flipping) {
        const flipDur = this.reducedMotion ? 0.16 : 0.42;
        b.flipProgress += safeDt / flipDur;
        if (b.flipProgress >= 1) {
          b.flipProgress = 1;
          b.flipping = false;
        } else {
          flipLift = Math.sin(b.flipProgress * Math.PI) * (this.reducedMotion ? 0.25 : 0.68);
        }
      }

      const targetZ = CARD_T * 0.5 + 0.008 + i * 0.0055 + flipLift;
      const targetRy = card.faceUp ? Math.PI : 0;
      const flipAlpha = b.flipping ? 1 - Math.exp(-13 * safeDt) : alpha;

      b.x = lerp(b.x, b.tableX, alpha);
      b.y = lerp(b.y, b.tableY, alpha);
      b.z = lerp(b.z, targetZ, flipAlpha);
      b.rx = lerp(b.rx, b.flipping ? Math.sin(b.flipProgress * Math.PI) * 0.14 : 0, flipAlpha);
      b.ry = lerpAngle(b.ry, targetRy, flipAlpha);
      b.rz = lerpAngle(b.rz, card.tableRotation, alpha);
    }
  }

  /**
   * Returns all card bodies ordered for drawing (lowest Z first for translucent shadows).
   */
  getAllBodies() {
    return Array.from(this.bodies.values());
  }

  /**
   * Snap bodies cleanly on full deck reset.
   */
  resetBodies() {
    this.shuffleAnim.active = false;
    this.shuffleAnim.elapsed = 0;
    this.shuffleAnim.intensity = 0;
    this.shuffleAnim.liveScrubEnergy = 0;
    this.hoveredFanIndex = -1;
    const ids = this.model.deckIds;
    for (let i = 0; i < ids.length; i++) {
      const b = this.bodies.get(ids[i]);
      if (!b) continue;
      b.jumper = null;
      b.flipping = false;
      b.vx = b.vy = b.vz = 0;
      if (this.reducedMotion) {
        b.x = this.bounds.deckHomeX + b.jitterX;
        b.y = this.bounds.deckHomeY + b.jitterY;
        b.z = CARD_T * 0.5 + i * CARD_T;
        b.rx = 0;
        b.ry = 0;
        b.rz = b.jitterRz;
      }
    }
  }
}
