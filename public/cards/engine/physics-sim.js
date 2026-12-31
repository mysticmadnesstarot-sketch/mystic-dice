import { CARD_ZONES } from './deck-model.js?v=175';

export let CARD_W = 1.4;
export let CARD_H = 2.4;

// Per-deck card size: tarot stock (70x120mm) keeps 1.4 x 2.4; smaller stock such as
// poker size (63x88mm) keeps its true proportions at a readable height (min 2.2).
export function setCardSize(dimensionsMm) {
  const w = Number(dimensionsMm && dimensionsMm.width) || 70;
  const h = Number(dimensionsMm && dimensionsMm.height) || 120;
  const tAt = Number(dimensionsMm && dimensionsMm.thickness) || 0;
  // Wood tiles keep true scale next to the cards (tarot 120 mm = 2.4); cards keep the 2.2 minimum.
  // A landscape card is sized by its width, so it takes about the room a tall card does.
  CARD_H = w > h ? 2.3 * (h / w) : tAt >= 1.5 ? h * 0.02 : Math.max(2.2, h * 0.02);
  CARD_W = CARD_H * (w / h);
  // Card stock stays a thin 0.0115; thick pieces (wood tiles, >= 1.5 mm) get their real thickness at the same scale.
  const t = Number(dimensionsMm && dimensionsMm.thickness) || 0;
  CARD_T = t >= 1.5 ? t * 0.02 * (CARD_H / (h * 0.02)) : 0.0115;
}
export let CARD_T = 0.0115;

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

/**
 * Exact 2D Separating Axis Theorem (SAT) overlap test between two rotated cards on the table.
 * Catches even grazing corner-to-corner overlaps (which a center-distance circle check misses!)
 * so the higher-tableOrder card always claims being cleanly on top with zero z-fighting.
 */
function cardsOverlap2D(ax, ay, aRot, bx, by, bRot, pad = 0.08, bw = CARD_W, bh = CARD_H, aw = CARD_W, ah = CARD_H) {
  const hwA = aw * 0.5 + pad;
  const hhA = ah * 0.5 + pad;
  const hwB = bw * 0.5 + pad;
  const hhB = bh * 0.5 + pad;
  const dx = bx - ax;
  const dy = by - ay;
  const maxR = Math.hypot(hwA, hhA) + Math.hypot(hwB, hhB);
  if (dx * dx + dy * dy > maxR * maxR) return false;

  const ca = Math.cos(aRot), sa = Math.sin(aRot);
  const cb = Math.cos(bRot), sb = Math.sin(bRot);
  const axes = [
    [ca, sa],
    [-sa, ca],
    [cb, sb],
    [-sb, cb],
  ];
  for (let k = 0; k < 4; k++) {
    const ux = axes[k][0];
    const uy = axes[k][1];
    const dist = Math.abs(dx * ux + dy * uy);
    const projA = hwA * Math.abs(ca * ux + sa * uy) + hhA * Math.abs(-sa * ux + ca * uy);
    const projB = hwB * Math.abs(cb * ux + sb * uy) + hhB * Math.abs(-sb * ux + cb * uy);
    if (dist > projA + projB) return false;
  }
  return true;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function lerpAngle(a, b, t) {
  let diff = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
  return a + diff * t;
}

function smoothstep(u) {
  const c = clamp(u, 0, 1);
  return c * c * (3 - 2 * c);
}

/**
 * Smooth round-trip envelope: 0 -> 1 over [a, b], holds 1 over [b, c], 1 -> 0 over [c, d].
 */
function roundTrip(t, a, b, c, d) {
  if (t <= a || t >= d) return 0;
  if (t < b) return smoothstep((t - a) / (b - a));
  if (t <= c) return 1;
  return 1 - smoothstep((t - c) / (d - c));
}

// ---------- Lightweight unit-quaternion helpers for screen-space 3D card inspection ----------
function quatNormalize(q) {
  const len = Math.hypot(q[0], q[1], q[2], q[3]) || 1;
  return [q[0] / len, q[1] / len, q[2] / len, q[3] / len];
}

function quatMultiply(a, b) {
  const [ax, ay, az, aw] = a;
  const [bx, by, bz, bw] = b;
  return [
    aw * bx + ax * bw + ay * bz - az * by,
    aw * by - ax * bz + ay * bw + az * bx,
    aw * bz + ax * by - ay * bx + az * bw,
    aw * bw - ax * bx - ay * by - az * bz,
  ];
}

function quatFromAxisAngle(ax, ay, az, angle) {
  const half = angle * 0.5;
  const s = Math.sin(half);
  return [ax * s, ay * s, az * s, Math.cos(half)];
}

/**
 * Matches card Euler convention R = Rz(rz) * Ry(ry) * Rx(rx).
 */
function quatFromEulerZYX(rx, ry, rz) {
  const qx = quatFromAxisAngle(1, 0, 0, rx);
  const qy = quatFromAxisAngle(0, 1, 0, ry);
  const qz = quatFromAxisAngle(0, 0, 1, rz);
  return quatNormalize(quatMultiply(qz, quatMultiply(qy, qx)));
}

function quatRotateVec(q, v) {
  const [qx, qy, qz, qw] = q;
  const [vx, vy, vz] = v;
  const tx = 2 * (qy * vz - qz * vy);
  const ty = 2 * (qz * vx - qx * vz);
  const tz = 2 * (qx * vy - qy * vx);
  return [
    vx + qw * tx + (qy * tz - qz * ty),
    vy + qw * ty + (qz * tx - qx * tz),
    vz + qw * tz + (qx * ty - qy * tx),
  ];
}

function quatSlerp(a, b, t) {
  let [ax, ay, az, aw] = a;
  let [bx, by, bz, bw] = b;
  let dot = ax * bx + ay * by + az * bz + aw * bw;
  if (dot < 0) {
    dot = -dot;
    bx = -bx; by = -by; bz = -bz; bw = -bw;
  }
  if (dot > 0.9995) {
    return quatNormalize([
      lerp(ax, bx, t),
      lerp(ay, by, t),
      lerp(az, bz, t),
      lerp(aw, bw, t),
    ]);
  }
  const theta = Math.acos(clamp(dot, -1, 1));
  const sinT = Math.sin(theta);
  const wa = Math.sin((1 - t) * theta) / sinT;
  const wb = Math.sin(t * theta) / sinT;
  return [wa * ax + wb * bx, wa * ay + wb * by, wa * az + wb * bz, wa * aw + wb * bw];
}

function hashFloat(str, salt = 0) {
  let h = 2166136261 ^ salt;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10000) / 10000;
}

// Wide art is printed sideways on an ordinary card. Face up, held or on the cloth, it turns a quarter to read upright.
const readingTurn = (card) => (card.faceUp && card.sideways ? -Math.PI / 2 : 0);

export class DeckPhysicsSim {
  constructor(deckModel) {
    this.model = deckModel;
    this.bodies = new Map();
    this.reducedMotion = false;

    const dm = deckModel && deckModel.manifest && deckModel.manifest.dimensionsMm;
    if (dm && Number(dm.width) && Number(dm.height)) {
      this.cardH = Number(dm.width) > Number(dm.height) ? 2.3 * (Number(dm.height) / Number(dm.width)) : Number(dm.thickness) >= 1.5 ? Number(dm.height) * 0.02 : Math.max(2.2, Number(dm.height) * 0.02);
      this.cardW = this.cardH * (Number(dm.width) / Number(dm.height));
      this.cardT = Number(dm.thickness) >= 1.5 ? Number(dm.thickness) * 0.02 : 0.0115;
    } else {
      this.cardW = CARD_W;
      this.cardH = CARD_H;
      this.cardT = CARD_T;
    }
    this.customDeckHome = null;

    // Spatial interaction mode: 'table' (deck resting on cloth) | 'in-hand' (deck lifted to foreground)
    this.viewMode = 'table';
    this.handLift = 0; // 0 = on table, 1 = held in foreground hands

    // Single table card currently held close up for 3D screen-space trackball inspection
    this.inspectedCardId = null;
    this.inspectLift = 0; // 0 = resting on cloth, 1 = lifted close to camera
    this.inspectOrbit = {
      quat: [0, 0, 0, 1],
      targetQuat: [0, 0, 0, 1],
      targetYaw: 0, // bounded left/right 3D foil tilt (±0.62 rad ≈ ±35°)
      targetPitch: 0, // bounded up/down 3D foil tilt (±0.56 rad ≈ ±32°)
      gyroYaw: 0,
      gyroPitch: 0,
      vyaw: 0,
      vpitch: 0,
      dragging: false,
      zoom: 1,
      targetZoom: 1,
      snap: null, // smooth axis-angle 180° flip/rotate animation
    };

    // Generous unlocked reading tabletop dimensions for large zoomed-out spreads
    this.tableSurface = {
      minX: -13.5,
      maxX: 13.5,
      minY: -10.5,
      maxY: 8.5,
    };

    // Dynamic foreground hero poses computed along the camera sightline so held cards
    // and the held deck physically lift toward the viewer without zooming the background table!
    this.heroPoses = {
      inHand: { x: 0, y: -1.1, z: 3.4, rx: 0.36 },
      inspect: { x: 0, y: -1.6, z: 4.5, rx: 0.36 },
    };

    // Dragging the resting deck upward toward the top drawer to put it away
    this.deckDrawerDrag = { active: false, x: 0, y: 0, lift: 0 };

    // Dynamic default-view bounds updated by renderer whenever viewport resizes
    this.bounds = {
      halfW: 5.8,
      halfH: 3.9,
      minY: -2.6,
      maxY: 3.6,
      isPortrait: false,
      deckHomeX: 0,
      deckHomeY: 1.65,
    };

    // Active shuffle animation state (with directional swipe axis & jumper-zone aura!)
    this.shuffleAnim = {
      active: false,
      mode: 'gentle', // 'gentle' | 'aggressive' | 'bridge'
      elapsed: 0,
      duration: 0.85,
      intensity: 0,
      seed: 1,
      axisX: 1, // normalized swipe direction vector
      axisY: 0,
      liveDragX: 0,
      liveDragY: 0,
      liveScrubEnergy: 0,
      jumperZone: 0,      // 0..1 live looseness/jumper readiness while In-Hand
      calmInHandScrub: false, // true when actively shuffling In-Hand below jumper threshold
      auroraPulse: 0,     // brief luminous bloom pulse when a jumper actually pops out
    };

    // Live-depth cut seam preview (shows gap moving up/down through the 3D stack)
    this.cutPreview = {
      active: false,
      splitIndex: 39,
      pullX: 0,
    };

    // Subtle "near-slip" card peek during brisk shuffling (peeks out briefly and tucks back in)
    this.teaseSlip = {
      cardId: null,
      side: 1,
      remaining: 0,
      duration: 0.34,
    };

    // Fan hover / keyboard focus index (-1 = none)
    this.hoveredFanIndex = -1;

    // Live pointer drag tracking for held card
    this.heldTarget = { x: 0, y: 0, z: 0.7 };
    this.heldVelocity = { x: 0, y: 0 };

    // Active tarot spread template & slot-to-card assignments
    this.activeSpread = null;
    this.spreadAssignments = new Map(); // slotIndex -> cardId
    this.cardSpreadLabels = new Map();  // cardId -> slot label

    // Live 3D card preview choreography synced with onboarding overlays (pure visual; never mutates state)
    this.coachDemo = {
      scene: null,
      activeScene: null,
      elapsed: 0,
      blend: 0,
    };

    // Time accumulator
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
        z: (this.cardT || CARD_T) * 0.5 + i * (this.cardT || CARD_T),
        vx: 0,
        vy: 0,
        vz: 0,
        rx: 0,
        ry: 0, // 0 = face down, Math.PI = face up
        rz: jitterRz,
        quat: null, // non-null during 3D screen-space trackball inspection
        bend: 0, // parabolic 3D cardstock flex along long axis (Y)
        bendX: 0, // parabolic cross-axis flex (X) for grounded table flips
        twist: 0, // corner-peel diagonal twist for invisible-hand realism
        jitterX,
        jitterY,
        jitterRz,
        tableX: 0,
        tableY: -1.1,
        flipProgress: 0,
        flipping: false,
        flipDir: 1,
        flipStartRy: 0,
        spinAnim: null,
        jumper: null,
        shufflePhaseOffset: hashFloat(id, 7),
        shuffleSide: i % 2 === 0 ? -1 : 1,
        chunkIndex: Math.floor(i / 8),
        chunkTotal: Math.max(1, Math.ceil(ids.length / 8)),
        bridgeRank: i / Math.max(1, ids.length - 1),
      });
    }
  }

  setReducedMotion(enabled) {
    this.reducedMotion = Boolean(enabled);
  }

  /**
   * Drives a pure-visual 3D preview on the real cards matching the active onboarding scene
   * so readers see the actual deck/cards perform each gesture live. Passing `null` blends
   * cards immediately and smoothly back to their true resting pose.
   */
  setCoachDemo(scene) {
    const next = scene || null;
    if (next === this.coachDemo.scene) return;
    this.coachDemo.scene = next;
    if (next) {
      this.coachDemo.activeScene = next;
      this.coachDemo.elapsed = 0;
    }
  }

  setViewMode(mode) {
    const next = mode === 'in-hand' ? 'in-hand' : 'table';
    this.viewMode = next;
    if (next === 'in-hand') {
      this.clearCutPreview();
      this.inspectedCardId = null;
    }
  }

  get isInHand() {
    return this.viewMode === 'in-hand';
  }

  setInspectedCard(cardId) {
    if (this.inspectedCardId) {
      const prevBody = this.bodies.get(this.inspectedCardId);
      if (prevBody) prevBody.quat = null;
    }
    if (!cardId) {
      this.inspectedCardId = null;
      this.inspectOrbit.vyaw = 0;
      this.inspectOrbit.vpitch = 0;
      this.inspectOrbit.dragging = false;
      this.inspectOrbit.targetZoom = 1;
      return;
    }
    const card = this.model.getCard(cardId);
    const body = this.bodies.get(cardId);
    if (!card || !body || card.zone !== CARD_ZONES.ON_TABLE) {
      this.inspectedCardId = null;
      return;
    }
    this.viewMode = 'table';
    this.clearCutPreview();
    this.inspectedCardId = cardId;

    // Initialize screen-space quaternion from the card's exact current table orientation
    // tilted cleanly toward the reader (handles face-up, face-down, upright, and reversed uniformly!)
    const baseQ = quatFromEulerZYX(0, card.faceUp ? Math.PI : 0, card.tableRotation + readingTurn(card));
    const tiltToViewer = quatFromAxisAngle(1, 0, 0, this.getInspectCardPose().rx);
    const startQ = quatNormalize(quatMultiply(tiltToViewer, baseQ));

    this.inspectOrbit.quat = startQ;
    this.inspectOrbit.targetQuat = startQ;
    this.inspectOrbit.targetYaw = 0;
    this.inspectOrbit.targetPitch = 0;
    this.inspectOrbit.vyaw = 0;
    this.inspectOrbit.vpitch = 0;
    this.inspectOrbit.dragging = false;
    this.inspectOrbit.zoom = 1;
    this.inspectOrbit.targetZoom = 1;
    this.inspectOrbit.snap = null;
  }

  _buildInspectTiltQuat(card, yawOffset = 0, pitchOffset = 0) {
    const tiltRx = this.getInspectCardPose().rx;
    const clampedYaw = clamp(yawOffset, -0.62, 0.62);
    const clampedPitch = clamp(pitchOffset, -0.56, 0.56);
    const baseQ = quatFromEulerZYX(0, card.faceUp ? Math.PI : 0, card.tableRotation + readingTurn(card));
    const tiltToViewer = quatFromAxisAngle(1, 0, 0, tiltRx);
    const viewerAligned = quatNormalize(quatMultiply(tiltToViewer, baseQ));
    // Apply bounded left/right yaw around the viewer-facing vertical spine, then up/down pitch around X
    const yawQ = quatFromAxisAngle(0, Math.cos(tiltRx), Math.sin(tiltRx), clampedYaw);
    const pitchQ = quatFromAxisAngle(1, 0, 0, clampedPitch);
    return quatNormalize(quatMultiply(pitchQ, quatMultiply(yawQ, viewerAligned)));
  }

  setGyroTilt(yawRad, pitchRad) {
    this.inspectOrbit.gyroYaw = clamp(yawRad || 0, -0.32, 0.32);
    this.inspectOrbit.gyroPitch = clamp(pitchRad || 0, -0.26, 0.26);
  }

  /**
   * Smoothly animates a crisp 180° flip (around screen vertical axis) or
   * 180° in-plane rotation (around camera-facing normal) while holding a card.
   */
  triggerInspectSnap(kind, dirSign = 1) {
    if (!this.inspectedCardId) return;
    const card = this.model.getCard(this.inspectedCardId);
    if (!card) return;

    this.inspectOrbit.dragging = false;
    this.inspectOrbit.targetYaw = 0;
    this.inspectOrbit.targetPitch = 0;
    this.inspectOrbit.vyaw = 0;
    this.inspectOrbit.vpitch = 0;

    // Start from the card's current visible quaternion so there's zero pop
    const startQuat = [...this.inspectOrbit.quat];
    const sign = dirSign >= 0 ? 1 : -1;
    const tiltRx = this.getInspectCardPose().rx;

    // Axis in world space aligned strictly with the held card's tilted plane so flipping or
    // rotating NEVER pitches the card upward or snaps at the end of the turn:
    // - 'flip': tilted vertical spine (0, cos(tiltRx), sin(tiltRx))
    // - 'rotate180' / 'rotate90': tilted plane normal (0, -sin(tiltRx), cos(tiltRx))
    const axis =
      kind === 'flip'
        ? [0, Math.cos(tiltRx), Math.sin(tiltRx)]
        : [0, -Math.sin(tiltRx), Math.cos(tiltRx)];

    const totalAngle = sign * (kind === 'rotate90' ? Math.PI / 2 : Math.PI);

    // Compute exact clean end quaternion from the updated logical card state, plus the
    // exact pre-rotated start quaternion so even flicking from a wild 3D orbit blends
    // seamlessly into endQuat with zero snap!
    const endBase = quatFromEulerZYX(0, card.faceUp ? Math.PI : 0, card.tableRotation + readingTurn(card));
    const tiltToViewer = quatFromAxisAngle(1, 0, 0, tiltRx);
    const endQuat = quatNormalize(quatMultiply(tiltToViewer, endBase));
    const invFullTurn = quatFromAxisAngle(axis[0], axis[1], axis[2], -totalAngle);
    const alignedStartQuat = quatNormalize(quatMultiply(invFullTurn, endQuat));

    this.inspectOrbit.snap = {
      elapsed: 0,
      duration: this.reducedMotion ? 0.14 : (kind === 'rotate90' ? 0.24 : 0.34),
      startQuat,
      alignedStartQuat,
      endQuat,
      axis,
      totalAngle,
    };
    this.inspectOrbit.targetQuat = endQuat;
  }

  /**
   * Tilts the held card smoothly in 3D (left/right yaw ±35° and up/down pitch ±32°)
   * so readers can rock the card under the light to admire foil & Spot UV shimmer.
   */
  rotateInspectOrbit(dYaw, dPitch, dtSec = 0.016) {
    if (!this.inspectedCardId) return;
    const card = this.model.getCard(this.inspectedCardId);
    if (!card) return;
    this.inspectOrbit.snap = null;
    this.inspectOrbit.dragging = true;
    const curYaw = this.inspectOrbit.targetYaw || 0;
    const curPitch = this.inspectOrbit.targetPitch || 0;
    const yawResist = Math.sign(dYaw) === Math.sign(curYaw) ? Math.max(0.22, 1 - Math.abs(curYaw) / 0.72) : 1;
    const pitchResist = Math.sign(dPitch) === Math.sign(curPitch) ? Math.max(0.22, 1 - Math.abs(curPitch) / 0.66) : 1;
    const nextYaw = clamp(curYaw + dYaw * yawResist, -0.62, 0.62);
    const nextPitch = clamp(curPitch + dPitch * pitchResist, -0.56, 0.56);
    this.inspectOrbit.targetYaw = nextYaw;
    this.inspectOrbit.targetPitch = nextPitch;
    this.inspectOrbit.targetQuat = this._buildInspectTiltQuat(card, nextYaw, nextPitch);
    const safeDt = Math.max(0.008, Math.min(0.05, dtSec));
    this.inspectOrbit.vyaw = clamp((dYaw * yawResist) / safeDt, -5, 5);
    this.inspectOrbit.vpitch = clamp((dPitch * pitchResist) / safeDt, -5, 5);
  }

  /**
   * Smoothly rotates the held card in-plane (upright <-> sideways <-> reversed)
   * from a two-finger twist gesture.
   */
  rotateInspectSpin(deltaRad) {
    if (!this.inspectedCardId || !deltaRad) return;
    const card = this.model.getCard(this.inspectedCardId);
    if (!card) return;
    this.inspectOrbit.snap = null;
    this.inspectOrbit.dragging = true;
    card.tableRotation = ((card.tableRotation + deltaRad) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
    const distToPi = Math.abs(card.tableRotation - Math.PI);
    card.reversed = distToPi < Math.PI / 2;
    this.inspectOrbit.targetQuat = this._buildInspectTiltQuat(
      card,
      this.inspectOrbit.targetYaw || 0,
      this.inspectOrbit.targetPitch || 0
    );
  }

  /**
   * Gently squares the held card's in-plane rotation if released within ~14° of
   * upright (0°), crossed (90° / 270°), or reversed (180°).
   */
  settleInspectSpin() {
    if (!this.inspectedCardId) return;
    const card = this.model.getCard(this.inspectedCardId);
    if (!card) return;
    const step = Math.PI * 0.5;
    const nearest = Math.round(card.tableRotation / step) * step;
    if (Math.abs(card.tableRotation - nearest) < 0.24) {
      card.tableRotation = ((nearest % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      card.reversed = Math.abs(card.tableRotation - Math.PI) < Math.PI / 2;
      this.inspectOrbit.targetQuat = this._buildInspectTiltQuat(
        card,
        this.inspectOrbit.targetYaw || 0,
        this.inspectOrbit.targetPitch || 0
      );
    }
  }

  endInspectOrbitDrag() {
    this.inspectOrbit.dragging = false;
  }

  zoomInspectBy(factor) {
    if (!this.inspectedCardId) return;
    this.inspectOrbit.targetZoom = clamp(this.inspectOrbit.targetZoom * factor, 0.72, 2.55);
  }

  /**
   * Returns true if the card's front face (-Z local normal) is currently pointing toward
   * the viewer (+Z world) when inspected, so setting it down preserves whichever side you turned to.
   */
  getInspectFrontFacing() {
    if (!this.inspectedCardId) return null;
    const frontNormalWorld = quatRotateVec(this.inspectOrbit.targetQuat, [0, 0, -1]);
    return frontNormalWorld[2] > 0;
  }

  /**
   * Smoothly squares the held card back to the closest clean flat front or back
   * orientation (and resets inspect zoom to 1x) on double-tap.
   */
  snapInspectToClosestFace() {
    if (!this.inspectedCardId) return null;
    const card = this.model.getCard(this.inspectedCardId);
    if (!card) return null;

    const frontNormal = quatRotateVec(this.inspectOrbit.quat, [0, 0, -1]);
    const upVec = quatRotateVec(this.inspectOrbit.quat, [0, 1, 0]);
    const isFront = frontNormal[2] > 0;
    const isReversed = upVec[1] < 0;

    card.faceUp = isFront;
    card.reversed = isReversed;
    card.tableRotation = isReversed ? Math.PI : 0;

    const tiltRx = this.getInspectCardPose().rx;
    const cleanBase = quatFromEulerZYX(0, card.faceUp ? Math.PI : 0, card.tableRotation + readingTurn(card));
    const tiltToViewer = quatFromAxisAngle(1, 0, 0, tiltRx);
    const cleanQuat = quatNormalize(quatMultiply(tiltToViewer, cleanBase));

    this.inspectOrbit.snap = null;
    this.inspectOrbit.dragging = false;
    this.inspectOrbit.targetYaw = 0;
    this.inspectOrbit.targetPitch = 0;
    this.inspectOrbit.vyaw = 0;
    this.inspectOrbit.vpitch = 0;
    this.inspectOrbit.targetQuat = cleanQuat;
    this.inspectOrbit.targetZoom = 1;
    return card;
  }

  get isInspectingCard() {
    return Boolean(this.inspectedCardId);
  }

  setHeroPoses({ inHand, inspect }) {
    if (inHand) this.heroPoses.inHand = inHand;
    if (inspect) this.heroPoses.inspect = inspect;
  }

  /**
   * World pose for a single table card lifted high into foreground for 3D inspection.
   */
  getInspectCardPose() {
    return this.heroPoses.inspect;
  }

  /**
   * World pose where the held deck floats high in foreground In-Hand view,
   * lifted toward the viewer while the table remains calm and un-zoomed below.
   */
  getInHandPose() {
    return this.heroPoses.inHand;
  }

  setCutPreview({ active, splitIndex, pullX = 0 }) {
    this.cutPreview.active = Boolean(active);
    if (typeof splitIndex === 'number') {
      const max = Math.max(1, this.model.deckIds.length - 1);
      this.cutPreview.splitIndex = clamp(Math.round(splitIndex), 1, max);
    }
    this.cutPreview.pullX = clamp(pullX, -2.0, 2.0);
  }

  clearCutPreview() {
    this.cutPreview.active = false;
    this.cutPreview.pullX = 0;
  }

  setDeckHome(x, y, snapBodies = false) {
    const padX = (this.cardW || CARD_W) * 0.55;
    const padY = (this.cardH || CARD_H) * 0.52;
    const cx = clamp(x, this.tableSurface.minX + padX, this.tableSurface.maxX - padX);
    const cy = clamp(y, this.tableSurface.minY + padY, this.tableSurface.maxY - padY);
    this.customDeckHome = { x: cx, y: cy };
    this.bounds.deckHomeX = cx;
    this.bounds.deckHomeY = cy;
    if (snapBodies) {
      const deckIds = this.model.deckIds;
      for (let i = 0; i < deckIds.length; i++) {
        const b = this.bodies.get(deckIds[i]);
        if (!b) continue;
        b.x = cx + b.jitterX;
        b.y = cy + b.jitterY;
        b.z = (this.cardT || CARD_T) * 0.5 + i * (this.cardT || CARD_T);
      }
    }
  }

  getDeckHome() {
    return { x: this.bounds.deckHomeX, y: this.bounds.deckHomeY };
  }

  setDeckDrawerDrag(active, worldX = 0, worldY = 0) {
    this.deckDrawerDrag.active = Boolean(active);
    if (active) {
      this.deckDrawerDrag.x = worldX;
      this.deckDrawerDrag.y = worldY;
    }
  }

  /**
   * Drops a freshly placed deck gently down onto the cloth from a drawer drop point.
   */
  triggerDeckDropIn(startX, startY, startZ = 2.0) {
    const anchor = this.getDeckAnchor();
    const sx = typeof startX === 'number' ? startX : anchor.x;
    const sy = typeof startY === 'number' ? startY : anchor.y + 3.4;
    const deckIds = this.model.deckIds;
    for (let i = 0; i < deckIds.length; i++) {
      const b = this.bodies.get(deckIds[i]);
      if (!b) continue;
      b.x = sx;
      b.y = sy;
      b.z = startZ + i * (this.cardT || CARD_T);
      b.rx = startZ < 1 ? 0 : -0.18;
      b.ry = 0;
      b.rz = b.jitterRz;
    }
  }

  /**
   * Briefly peeks a random card partway out of the stack side and tucks it back in,
   * mimicking the physical feel of a card almost slipping loose during a brisk shuffle.
   */
  triggerNearSlipPeek() {
    if (this.reducedMotion || this.model.deckIds.length < 6 || this.teaseSlip.remaining > 0) return;
    const minIdx = Math.floor(this.model.deckIds.length * 0.25);
    const maxIdx = Math.floor(this.model.deckIds.length * 0.9);
    const pick = minIdx + Math.floor(Math.random() * Math.max(1, maxIdx - minIdx));
    this.teaseSlip.cardId = this.model.deckIds[pick];
    this.teaseSlip.side = Math.random() > 0.5 ? 1 : -1;
    this.teaseSlip.duration = 0.32 + Math.random() * 0.14;
    this.teaseSlip.remaining = this.teaseSlip.duration;
  }

  updateViewportBounds({ halfW, halfH, minY, maxY, isPortrait }) {
    this.bounds.halfW = halfW;
    this.bounds.halfH = halfH;
    this.bounds.minY = typeof minY === 'number' ? minY : -halfH;
    this.bounds.maxY = typeof maxY === 'number' ? maxY : halfH;
    this.bounds.isPortrait = isPortrait;
    if (this.customDeckHome) {
      this.bounds.deckHomeX = this.customDeckHome.x;
      this.bounds.deckHomeY = this.customDeckHome.y;
    } else {
      this.bounds.deckHomeX = 0;
      this.bounds.deckHomeY = isPortrait ? this.bounds.maxY * 0.48 : this.bounds.maxY * 0.54;
    }

    // Keep already-placed table cards within the unlocked full tabletop surface
    const padX = CARD_W * 0.55;
    const padY = CARD_H * 0.52;
    for (const id of this.model.tableIds) {
      const b = this.bodies.get(id);
      if (b) {
        b.tableX = clamp(b.tableX, this.tableSurface.minX + padX, this.tableSurface.maxX - padX);
        b.tableY = clamp(b.tableY, this.tableSurface.minY + padY, this.tableSurface.maxY - padY);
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
   * Feeds continuous gesture scrubbing energy, swipe direction vector, and
   * live jumper-zone aura telemetry so the HUD can whisper before threshold
   * and bloom the viewport aurora once jumper conditions are met!
   */
  setLiveScrub(offsetX, energy, offsetY = 0, axisX = null, axisY = null, { jumperZone = 0, calmInHand = false } = {}) {
    this.shuffleAnim.liveDragX = clamp(offsetX, -1, 1);
    this.shuffleAnim.liveDragY = clamp(offsetY, -1, 1);
    this.shuffleAnim.liveScrubEnergy = clamp(energy, 0, 1);
    this.shuffleAnim.jumperZone = clamp(jumperZone, 0, 1);
    this.shuffleAnim.calmInHandScrub = Boolean(calmInHand);
    if (typeof axisX === 'number' && typeof axisY === 'number') {
      const len = Math.hypot(axisX, axisY);
      if (len > 0.05) {
        const nx = axisX / len;
        const ny = axisY / len;
        // Live touch owns the direction; do not blend from the last timed shuffle's axis.
        this.shuffleAnim.axisX = nx;
        this.shuffleAnim.axisY = ny;
        const sl = Math.hypot(this.shuffleAnim.axisX, this.shuffleAnim.axisY) || 1;
        this.shuffleAnim.axisX /= sl;
        this.shuffleAnim.axisY /= sl;
      }
    }
  }

  pulseJumperAurora() {
    this.shuffleAnim.auroraPulse = 1;
  }

  /**
   * Triggers a timed gentle, aggressive, or 3D bridge shuffle choreography,
   * optionally oriented along a custom swipe direction vector `(axisX, axisY)`.
   */
  triggerShuffleAnimation(mode = 'gentle', intensity = 0.45, { axisX = null, axisY = null } = {}) {
    this.shuffleAnim.active = true;
    this.shuffleAnim.mode = mode;
    this.shuffleAnim.elapsed = 0;
    if (typeof axisX === 'number' && typeof axisY === 'number') {
      const len = Math.hypot(axisX, axisY);
      if (len > 0.05) {
        this.shuffleAnim.axisX = axisX / len;
        this.shuffleAnim.axisY = axisY / len;
      }
    } else if (mode === 'bridge') {
      this.shuffleAnim.axisX = 1;
      this.shuffleAnim.axisY = 0;
    }
    if (this.reducedMotion) {
      this.shuffleAnim.duration = 0.3;
    } else if (mode === 'bridge') {
      this.shuffleAnim.duration = 1.65;
    } else if (mode === 'aggressive') {
      this.shuffleAnim.duration = 0.88;
    } else {
      this.shuffleAnim.duration = 0.78;
    }
    this.shuffleAnim.intensity = clamp(intensity, 0.2, 1.0);
    this.shuffleAnim.seed += 1;

    const ids = this.model.deckIds;
    const half = Math.max(1, Math.floor(ids.length * 0.5));

    // Build irregular organic overhand chunks (5..12 cards each) for realistic chunk-peeling!
    const chunkBounds = [];
    let cursor = 0;
    let cIdx = 0;
    while (cursor < ids.length) {
      const h = hashFloat(ids[cursor] || String(cursor), this.shuffleAnim.seed * 31 + cIdx);
      const size = 5 + Math.floor(h * 8); // 5..12 cards per irregular chunk
      chunkBounds.push({ start: cursor, end: Math.min(ids.length, cursor + size), idx: cIdx });
      cursor += size;
      cIdx += 1;
    }
    const totalChunks = Math.max(1, chunkBounds.length);

    for (let i = 0; i < ids.length; i++) {
      const b = this.bodies.get(ids[i]);
      if (!b) continue;
      const spread = mode === 'aggressive' ? 1.55 : mode === 'bridge' ? 0.65 : 1.0;
      b.jitterX = (hashFloat(b.id, this.shuffleAnim.seed * 13 + 1) - 0.5) * 0.042 * spread;
      b.jitterY = (hashFloat(b.id, this.shuffleAnim.seed * 13 + 2) - 0.5) * 0.042 * spread;
      b.jitterRz = (hashFloat(b.id, this.shuffleAnim.seed * 13 + 3) - 0.5) * 0.056 * spread;
      b.shuffleSide = mode === 'bridge' ? (i % 2 === 0 ? -1 : 1) : i < half ? -1 : 1;
      b.shufflePhaseOffset = (i % half) / half;
      b.bridgeRank = i / Math.max(1, ids.length - 1);

      let assignedChunk = 0;
      for (let c = 0; c < chunkBounds.length; c++) {
        if (i >= chunkBounds[c].start && i < chunkBounds[c].end) {
          assignedChunk = c;
          break;
        }
      }
      b.chunkIndex = assignedChunk;
      b.chunkTotal = totalChunks;
    }
  }

  /**
   * Ensures a falling card (jumper or thrown card) never lands underneath the
   * footprint where the resting deck will be set back down!
   */
  _pushOutsideDeckLandingZone(x, y, minX, maxX, minY, maxY) {
    const anchor = this.getDeckAnchor();
    const clearX = CARD_W * 1.2;
    const clearY = CARD_H * 1.15;
    const dx = x - anchor.x;
    const dy = y - anchor.y;

    if (Math.abs(dx) < clearX && Math.abs(dy) < clearY) {
      // If the card is already clearly off to the left/right side and there's room, keep it on that flank
      const sideSign = dx >= 0 ? 1 : -1;
      const sideX = anchor.x + sideSign * (clearX + 0.08);
      if (Math.abs(dx) > CARD_W * 0.55 && sideX >= minX && sideX <= maxX) {
        return { x: sideX, y: clamp(y, minY, maxY) };
      }
      // Otherwise place it cleanly below the resting deck footprint
      return {
        x: clamp(x, minX, maxX),
        y: clamp(anchor.y - clearY - 0.06, minY, maxY),
      };
    }
    return {
      x: clamp(x, minX, maxX),
      y: clamp(y, minY, maxY),
    };
  }

  /**
   * Computes a neat open landing spot on the reading cloth for a newly drawn,
   * thrown, or jumped card.
   */
  chooseTableLandingSpot({ isJumper = false, indexOffset = 0, biasX = 0, biasY = 0, forId = null } = {}) {
    const { halfW, minY: boundMinY, maxY: boundMaxY, isPortrait, deckHomeY } = this.bounds;
    const count = this.model.tableIds.length + this.model.jumperAirIds.length + indexOffset;
    const padX = CARD_W * 0.68;
    const padY = CARD_H * 0.54;

    const minX = -halfW + padX;
    const maxX = halfW - padX;
    const minY = boundMinY + padY;
    const maxY = Math.max(minY + 0.15, Math.min(deckHomeY - CARD_H * 1.16, boundMaxY - padY));
    const readingCenterY = (minY + maxY) * 0.5;

    if (isJumper) {
      // Jumpers scatter organically across the velvet reading area, never under the deck spot
      const angleSpread = (Math.random() - 0.5) * 1.65;
      const dist = (isPortrait ? 1.9 : 2.3) + Math.random() * 1.25;
      const rawX = Math.sin(angleSpread) * dist * (isPortrait ? 0.78 : 1.45) + biasX * 1.1;
      const rawY = readingCenterY + (Math.random() - 0.5) * 1.45 + biasY * 0.7;
      return this._pushOutsideDeckLandingZone(rawX, rawY, minX, maxX, minY, maxY);
    }

    const cols = isPortrait ? 3 : 5;
    const spacingX = Math.min(CARD_W * (isPortrait ? 1.1 : 1.18), // on a phone, a shade closer so the outer cards clear the screen's edges
      ((halfW - padX) * 2) / Math.max(1, cols - 0.6));
    const totalRowW = (cols - 1) * spacingX;
    const spotFor = (slot) => {
      const row = Math.floor(slot / cols);
      const x = -totalRowW * 0.5 + (slot % cols) * spacingX;
      // With the deck up at the top, hang two full rows beneath it so neither covers the other.
      const anchor = this.getDeckAnchor();
      const low = boundMinY + CARD_H * 0.45;
      if (anchor.y - CARD_H * 2.08 >= low - CARD_H * 0.1) {
        return { x: clamp(x, minX, maxX), y: Math.max(low, anchor.y - CARD_H * (1.08 + row * 1.03)) };
      }
      // just clear of the deck: a hair too close and each card would be pushed out to the side, off a phone's edge
      const y = Math.min(readingCenterY + CARD_H * (row ? -0.52 : 0.52), anchor.y - CARD_H * 1.16);
      return this._pushOutsideDeckLandingZone(x, y, minX, maxX, minY, maxY);
    };

    // Take the first place with no card on it, counting cards laid by decks resting beside this one.
    const laid = this.model.tableIds.filter((id) => id !== forId).map((id) => this.bodies.get(id))
      .filter(Boolean).map((b) => ({ x: b.tableX, y: b.tableY })).concat(this.restingSpots || []);
    // Dice boxes and instruments take up cloth too
    const boxed = (p) => (this.blocked?.() || []).some((b) => Math.abs(b.x - p.x) < (b.w + CARD_W) * 0.44 && Math.abs(b.y - p.y) < (b.h + CARD_H) * 0.44);
    const covered = (p) => (boxed(p) ? 2 : 0) + laid.filter((c) => Math.abs(c.x - p.x) < Math.min(CARD_W * 0.8, spacingX * 0.8) && Math.abs(c.y - p.y) < CARD_H * 0.62).length;
    let best = null;
    for (let slot = 0; slot < cols * 2; slot++) {
      const p = spotFor(slot);
      const n = covered(p);
      if (!best || n < best.n) best = { p, n };
      if (n === 0) break;
    }
    // all taken: stack on the emptiest, nudged so the card underneath still shows
    const nudge = best.n ? (count % 5 - 2) * 0.1 : 0;
    return {
      x: clamp(best.p.x + nudge + biasX * 0.3 + (Math.random() - 0.5) * 0.08, minX, maxX),
      y: best.p.y - Math.abs(nudge) + biasY * 0.2 + (Math.random() - 0.5) * 0.08,
    };
  }

  placeDrawnCard(cardId, spot = null) {
    const body = this.bodies.get(cardId);
    const card = this.model.getCard(cardId);
    if (!body || !card) return;

    const spreadSlot = !spot ? this.claimNextSpreadSlot(cardId) : null;
    const landing = spot || spreadSlot || this.chooseTableLandingSpot({ isJumper: false, forId: cardId });
    body.tableX = landing.x;
    body.tableY = landing.y;
    if (spreadSlot) {
      card.faceUp = false;
      if (spreadSlot.rot) {
        const baseRot = card.reversed ? Math.PI : 0;
        card.tableRotation = ((baseRot + spreadSlot.rot) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
      }
    }
    body.flipping = card.faceUp;
    body.flipProgress = 0;
  }

  /**
   * Throws/deals the top card cleanly down onto the reading table from the held deck
   * (or from the resting deck) with a crisp physical arc.
   */
  launchThrownCard(cardId, { dirX = 0, dirY = -1 } = {}) {
    const body = this.bodies.get(cardId);
    const card = this.model.getCard(cardId);
    if (!body || !card) return;

    const handPose = this.getInHandPose();
    const anchor = this.getDeckAnchor();
    const lift = this.handLift;
    const deckTopZ = Math.max(0.25, this.model.deckIds.length * (this.cardT || CARD_T));

    const startX = lerp(anchor.x, handPose.x, lift);
    const startY = lerp(anchor.y, handPose.y, lift);
    const startZ = lerp(deckTopZ, handPose.z + deckTopZ * 0.6, lift);

    const spreadSlot = this.claimNextSpreadSlot(cardId);
    if (spreadSlot) {
      card.faceUp = false;
    }

    // On Free Table, flicking in ANY direction from In-Hand sends the card flying cleanly
    // in that exact direction across the velvet cloth while always staying clear of the deck's resting spot!
    let landing = spreadSlot;
    if (!landing) {
      const len = Math.hypot(dirX, dirY) || 1;
      const nx = dirX / len;
      const ny = dirY / len;
      const { halfW, minY: boundMinY, maxY: boundMaxY, deckHomeY } = this.bounds;
      const padX = CARD_W * 0.68;
      const padY = CARD_H * 0.56;
      const minX = -halfW + padX;
      const maxX = halfW - padX;
      const minY = boundMinY + padY;
      const maxY = Math.max(minY + 0.2, boundMaxY - padY);
      const readingCenterY = (minY + Math.min(deckHomeY - CARD_H * 1.15, maxY)) * 0.5;
      const rangeX = Math.max(1.4, halfW - padX - 0.15);
      const rangeY = Math.max(1.2, (maxY - minY) * 0.46);
      // Land along the flick, measured from where the card leaves the deck, so it
      // always flies the way the finger went.
      const reach = Math.max(rangeX, rangeY) * 0.9;
      const rawX = startX + nx * reach + (Math.random() - 0.5) * 0.24;
      const rawY = startY + ny * reach + (Math.random() - 0.5) * 0.22;
      void readingCenterY;
      landing = this._pushOutsideDeckLandingZone(rawX, rawY, minX, maxX, minY, maxY);
    }

    const flightTime = this.reducedMotion ? 0.25 : 0.48;
    const gravity = -18.0;

    body.x = startX;
    body.y = startY;
    body.z = startZ;
    body.vx = (landing.x - startX) / flightTime;
    body.vy = (landing.y - startY) / flightTime;
    body.vz = (0.04 - startZ - 0.5 * gravity * flightTime * flightTime) / flightTime;
    body.tableX = landing.x;
    body.tableY = landing.y;

    const slotRot = spreadSlot ? spreadSlot.rot : 0;
    const jitterRot = spreadSlot ? (Math.random() - 0.5) * 0.05 : (Math.random() - 0.5) * 0.16;
    const finalRz = (card.reversed ? Math.PI : 0) + slotRot + jitterRot;
    const finalRy = card.faceUp ? Math.PI : 0;

    body.jumper = {
      age: 0,
      maxAge: flightTime + 0.35,
      bounces: 0,
      gravity,
      finalRy,
      finalRz,
      spreadTarget: spreadSlot ? { x: spreadSlot.x, y: spreadSlot.y } : null,
      spinX: this.reducedMotion ? 0 : -1.8,
      spinY: this.reducedMotion ? 0 : card.faceUp ? 5.8 : 0.4,
      spinZ: this.reducedMotion ? 0 : -dirX * 3.2,
    };
  }

  /** How big one piece is on the table. */
  cardSize() {
    return { w: CARD_W, h: CARD_H };
  }

  /** A rune tumbling out of the hand: heavier stone physics that comes to rest at `to`. */
  castStone(cardId, { from, to, rz, onLand = null }) {
    const body = this.bodies.get(cardId);
    const card = this.model.getCard(cardId);
    if (!body || !card) return;
    const flightTime = this.reducedMotion ? 0.16 : 0.28 + Math.random() * 0.14;
    const gravity = -29.0;
    card.reversed = Math.cos(rz) < 0;
    body.x = from.x + (Math.random() - 0.5) * CARD_W * 0.65;
    body.y = from.y + (Math.random() - 0.5) * CARD_W * 0.65;
    body.z = from.z;
    body.vx = (to.x - body.x) / flightTime;
    body.vy = (to.y - body.y) / flightTime;
    body.vz = (0.04 - from.z - 0.5 * gravity * flightTime * flightTime) / flightTime;
    body.bend = 0;
    body.tableX = to.x;
    body.tableY = to.y;
    const wild = this.reducedMotion ? 0 : 1;
    body.jumper = {
      isStone: true,
      onLand,
      age: 0,
      maxAge: flightTime + 0.34,
      bounces: 0,
      gravity,
      finalRy: card.faceUp ? Math.PI : 0,
      finalRz: rz,
      spreadTarget: { x: to.x, y: to.y },
      spinX: wild * (Math.random() - 0.5) * 16,
      spinY: wild * (Math.random() - 0.5) * 16,
      spinZ: wild * (Math.random() - 0.5) * 11,
    };
  }

  /**
   * Launches one or more jumping cards from either the lifted In-Hand deck
   * (tumbling down onto the reading table below!) or the resting deck.
   */
  launchJumpers(jumperIds, intensity = 0.85) {
    const anchor = this.getDeckAnchor();
    const handPose = this.getInHandPose();
    const lift = this.handLift;

    for (let idx = 0; idx < jumperIds.length; idx++) {
      const id = jumperIds[idx];
      const body = this.bodies.get(id);
      const card = this.model.getCard(id);
      if (!body || !card) continue;

      const spreadSlot = this.claimNextSpreadSlot(id);
      if (spreadSlot) {
        card.faceUp = false;
      }
      const landing = spreadSlot || this.chooseTableLandingSpot({ isJumper: true, indexOffset: idx });
      const flightTime = this.reducedMotion ? 0.32 : (lift > 0.3 ? 0.72 : 0.66) + Math.random() * 0.22;
      const gravity = -15.8;

      const baseStackZ = Math.max(0.35, this.model.deckIds.length * (this.cardT || CARD_T) * 0.78);
      const startX = lerp(anchor.x, handPose.x, lift) + (Math.random() - 0.5) * 0.4;
      const startY = lerp(anchor.y, handPose.y, lift) + (Math.random() - 0.5) * 0.3;
      const startZ = lerp(baseStackZ, handPose.z + baseStackZ * 0.45, lift);

      body.x = startX;
      body.y = startY;
      body.z = startZ;

      const vx = (landing.x - startX) / flightTime;
      const vy = (landing.y - startY) / flightTime;
      const vz = (0.04 - startZ - 0.5 * gravity * flightTime * flightTime) / flightTime;

      const slotRot = spreadSlot ? spreadSlot.rot : 0;
      const jitterRot = spreadSlot ? (Math.random() - 0.5) * 0.06 : (Math.random() - 0.5) * 0.46;
      const finalRz = (card.reversed ? Math.PI : 0) + slotRot + jitterRot;
      const finalRy = card.faceUp ? Math.PI : 0;

      body.vx = vx;
      body.vy = vy;
      body.vz = spreadSlot ? vz : (lift > 0.4 ? Math.max(1.1, vz) : Math.max(3.6, vz));
      body.tableX = landing.x;
      body.tableY = landing.y;

      body.jumper = {
        age: 0,
        maxAge: flightTime + 0.55,
        bounces: 0,
        gravity,
        finalRy,
        finalRz,
        spreadTarget: spreadSlot ? { x: spreadSlot.x, y: spreadSlot.y } : null,
        spinX: this.reducedMotion ? 0 : (Math.random() > 0.5 ? 1 : -1) * (4.2 + intensity * 4.8),
        spinY: this.reducedMotion ? 0 : (card.faceUp ? 1 : -1) * (5.0 + Math.random() * 3.8),
        spinZ: this.reducedMotion ? 0 : (Math.random() - 0.5) * 7.5,
      };
    }
  }

  triggerFlipAnimation(cardId, dirSign = 1) {
    const body = this.bodies.get(cardId);
    const card = this.model.getCard(cardId);
    if (!body || !card) return;
    body.flipping = true;
    body.flipProgress = 0;
    // The flip turns around the card's own axis, so a reversed (upside-down) card would
    // turn the opposite way to the finger. Mirror it so the flip always follows the swipe.
    const facingSign = Math.cos(card.tableRotation || 0) < 0 ? -1 : 1;
    body.flipDir = (dirSign >= 0 ? 1 : -1) * facingSign;
    // card.faceUp was already toggled by model.flipCard(), so start from the previous face
    body.flipStartRy = card.faceUp ? 0 : Math.PI;
  }

  /**
   * Spins a table card smoothly by `deltaRad` (e.g., +-PI) in the exact torque direction
   * of the reader's finger flick instead of taking an arbitrary shortest-path angle tie-break.
   */
  triggerTableSpinAnimation(cardId, deltaRad = Math.PI) {
    const body = this.bodies.get(cardId);
    if (!body) return;
    body.spinAnim = {
      progress: 0,
      startRz: body.rz,
      delta: deltaRad,
    };
  }

  setHeldPosition(x, y, z = 0.78) {
    const { minX, maxX, minY, maxY } = this.tableSurface;
    const clampedX = clamp(x, minX + CARD_W * 0.4, maxX - CARD_W * 0.4);
    const clampedY = clamp(y, minY + CARD_H * 0.4, maxY - CARD_H * 0.4);
    this.heldVelocity.x = clampedX - this.heldTarget.x;
    this.heldVelocity.y = clampedY - this.heldTarget.y;
    this.heldTarget.x = clampedX;
    this.heldTarget.y = clampedY;
    // Carry the card over the resting deck, not through it: near the deck, lift it
    // clear of the stack's full height (a full deck stands taller than the usual carry height).
    const nearDeck =
      !this.model.isFanned &&
      Math.abs(clampedX - this.bounds.deckHomeX) < CARD_W * 1.15 &&
      Math.abs(clampedY - this.bounds.deckHomeY) < CARD_H * 1.1;
    const deckTop = this.model.deckIds.length * (this.cardT || CARD_T);
    this.heldTarget.z = nearDeck ? Math.max(z, deckTop + 0.22) : z;
  }

  commitHeldDropPosition(cardId) {
    const body = this.bodies.get(cardId);
    const card = this.model.getCard(cardId);
    if (!body) return;
    const { minX, maxX, minY, maxY } = this.tableSurface;
    const padX = CARD_W * 0.52;
    const padY = CARD_H * 0.50;
    const clampedX = clamp(body.x, minX + padX, maxX - padX);
    const clampedY = clamp(body.y, minY + padY, maxY - padY);

    // If dropped near an open ghost spread slot, gently snap into that slot!
    this.syncSpreadAssignments();
    if (this.activeSpread) {
      let bestIdx = -1;
      let bestDist = 0.88;
      for (let i = 0; i < (this.activeSpread.open ?? this.activeSpread.slots.length); i++) {
        const occ = this.spreadAssignments.get(i);
        if (occ && occ !== cardId) continue;
        const slot = this.activeSpread.slots[i];
        const d = Math.hypot(clampedX - slot.x, clampedY - slot.y);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }
      if (bestIdx !== -1) {
        const slot = this.activeSpread.slots[bestIdx];
        // Release any previous slot held by this card
        for (const [k, v] of this.spreadAssignments.entries()) {
          if (v === cardId) this.spreadAssignments.delete(k);
        }
        this.spreadAssignments.set(bestIdx, cardId);
        this.cardSpreadLabels.set(cardId, slot.label);
        body.tableX = slot.x;
        body.tableY = slot.y;
        if (card && slot.rot) {
          const baseRot = card.reversed ? Math.PI : 0;
          card.tableRotation = ((baseRot + slot.rot) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
        }
        return;
      }
      // Put down away from every position: it leaves the one it had
      for (const [k, v] of this.spreadAssignments.entries()) {
        if (v === cardId) this.spreadAssignments.delete(k);
      }
      this.cardSpreadLabels.delete(cardId);
    }

    body.tableX = clampedX;
    body.tableY = clampedY;
  }

  setHoveredFanIndex(index) {
    this.hoveredFanIndex = index;
  }

  /**
   * Activates (or clears) a spread template. If cards are already laid out on the table,
   * they smoothly glide into the new spread's slots in reading order.
   */
  setActiveSpread(spread) {
    // A laid-out spread lets no more jumpers out than it has places for.
    this.model.openSlots = () => this.openSlots();
    this.activeSpread = spread && Array.isArray(spread.slots) && spread.slots.length > 0 ? spread : null;
    this.spreadAssignments.clear();
    this.cardSpreadLabels.clear();

    if (!this.activeSpread) return;

    const existing = [...this.model.tableIds].sort((a, b) => {
      const ca = this.model.getCard(a);
      const cb = this.model.getCard(b);
      return (ca ? ca.tableOrder : 0) - (cb ? cb.tableOrder : 0);
    });

    for (let i = 0; i < existing.length && i < this.activeSpread.slots.length; i++) {
      const cardId = existing[i];
      const slot = this.activeSpread.slots[i];
      const body = this.bodies.get(cardId);
      const card = this.model.getCard(cardId);
      if (!body || !card) continue;
      this.spreadAssignments.set(i, cardId);
      this.cardSpreadLabels.set(cardId, slot.label);
      body.tableX = slot.x;
      body.tableY = slot.y;
      const baseRot = card.reversed ? Math.PI : 0;
      card.tableRotation = ((baseRot + (slot.rot || 0)) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
    }
  }

  openSlots() {
    if (!this.activeSpread) return Infinity;
    this.syncSpreadAssignments();
    let free = 0;
    for (let i = 0; i < (this.activeSpread.open ?? this.activeSpread.slots.length); i++) if (!this.spreadAssignments.has(i) && !this.reservedSlots?.has(i)) free++;
    return free;
  }

  /**
   * Keeps spread slot occupancy synced whenever cards are returned, gathered, or reset.
   */
  syncSpreadAssignments() {
    if (!this.activeSpread) {
      this.spreadAssignments.clear();
      this.cardSpreadLabels.clear();
      return;
    }
    for (const [slotIdx, cardId] of this.spreadAssignments.entries()) {
      const card = this.model.getCard(cardId);
      // A card in the hand keeps its position until it is put down: a flick to flip or reverse picks it up first
      if (!card || ![CARD_ZONES.ON_TABLE, CARD_ZONES.JUMPER_AIR, CARD_ZONES.HELD].includes(card.zone)) {
        this.spreadAssignments.delete(slotIdx);
        this.cardSpreadLabels.delete(cardId);
      }
    }
  }

  /**
   * Claims the next open slot in the active spread for `cardId`, returning
   * `{ slotIndex, label, x, y, rot }` or `null` if no spread is active or all slots are filled.
   */
  claimNextSpreadSlot(cardId) {
    this.syncSpreadAssignments();
    if (!this.activeSpread) return null;
    const wanted = this.wantedSlot;
    this.wantedSlot = null; // a saved card going back to its own place
    for (let i = 0; i < (this.activeSpread.open ?? this.activeSpread.slots.length); i++) {
      if ((wanted == null || wanted === i) && !this.spreadAssignments.has(i) && !this.reservedSlots?.has(i)) {
        const slot = this.activeSpread.slots[i];
        this.spreadAssignments.set(i, cardId);
        this.cardSpreadLabels.set(cardId, slot.label);
        return {
          slotIndex: i,
          label: slot.label,
          x: slot.x,
          y: slot.y,
          rot: slot.rot || 0,
        };
      }
    }
    return null;
  }

  getCardSpreadLabel(cardId) {
    return this.cardSpreadLabels.get(cardId) || null;
  }

  getSpreadRenderState() {
    this.syncSpreadAssignments();
    if (!this.activeSpread) return null;
    let nextSlotIndex = -1;
    for (let i = 0; i < (this.activeSpread.open ?? this.activeSpread.slots.length); i++) {
      if (!this.spreadAssignments.has(i) && !this.reservedSlots?.has(i)) {
        nextSlotIndex = i;
        break;
      }
    }
    return {
      spread: this.activeSpread,
      slots: this.activeSpread.slots,
      // mixed decks: positions already filled by a resting deck count as taken
      occupied: this.spreadAssignments,
      reserved: this.reservedSlots || new Set(),
      nextSlotIndex,
    };
  }

  getFanArcParams() {
    const { halfW, halfH, isPortrait } = this.bounds;
    // Generous, sweeping magician's ribbon fan across the reading velvet
    const usableW = Math.max(3.4, (halfW - CARD_W * 0.36) * 2.24);
    // With other things on the cloth the fan opens flatter; they are the ones that move out of its way.
    const low = Boolean(this.fanLow);
    const maxAngle = isPortrait ? (low ? 0.70 : 0.80) : (low ? 0.72 : 0.90);
    const arcRadius = clamp(usableW / (2 * Math.sin(maxAngle)), 3.2, isPortrait ? 5.3 : 7.9);
    // the fan opens from wherever the deck is sitting: its middle card stays over the deck
    const centerX = this.bounds.deckHomeX;
    const apex = this.bounds.deckHomeY;
    const centerY = apex - arcRadius;
    return { usableW, maxAngle, arcRadius, centerX, centerY };
  }

  // Loose cards stay where they lie and the fan spreads over the top of them.
  getFanFloor() {
    let top = 0;
    // resting heights only: a card being tapped, flipped or dropped must not bob the whole fan
    for (const id of this.model.tableIds) top = Math.max(top, this.bodies.get(id)?.restZ || 0);
    for (const s of this.restingSpots || []) top = Math.max(top, s.z || 0);
    return top;
  }

  getBaseFanCardPose(i, count) {
    const { maxAngle, arcRadius, centerX, centerY } = this.getFanArcParams();
    const t = count <= 1 ? 0 : (i / (count - 1)) * 2 - 1;
    const angle = t * maxAngle;
    return {
      x: centerX + Math.sin(angle) * arcRadius,
      y: centerY + Math.cos(angle) * arcRadius,
      // high enough that the tilted top edge never sinks into the cloth (it hid the tops of the fan)
      z: 0.1 + this.getFanFloor() + i * 0.0046,
      rx: -0.06,
      ry: 0,
      rz: -angle * 0.92,
      angle,
    };
  }

  /**
   * Maps a world (wx, wy) point onto the exact card index along the un-lifted fan arc.
   * Immune to the lifted hovered card occluding neighboring cards as the finger slides across.
   */
  getFanIndexAtWorldPoint(wx, wy, { clampToRange = false } = {}) {
    const count = this.model.fannedIds.length;
    if (count === 0) return -1;
    if (count === 1) return 0;

    const { maxAngle, arcRadius, centerX, centerY } = this.getFanArcParams();
    const dx = wx - centerX;
    const dy = wy - centerY;
    const dist = Math.hypot(dx, dy);
    const angle = Math.atan2(dx, dy);

    if (!clampToRange) {
      const radialPad = CARD_H * 0.72;
      const anglePad = 0.22;
      if (Math.abs(dist - arcRadius) > radialPad || Math.abs(angle) > maxAngle + anglePad) {
        return -1;
      }
    }

    const t = clamp(angle / maxAngle, -1, 1);
    return Math.max(0, Math.min(count - 1, Math.round(((t + 1) * 0.5) * (count - 1))));
  }

  getFanCardPose(i, count) {
    const base = this.getBaseFanCardPose(i, count);
    let { x, y, z, rx, ry, rz } = base;
    const { angle } = base;

    if (this.hoveredFanIndex >= 0 && this.hoveredFanIndex < count) {
      const dist = i - this.hoveredFanIndex;
      const absDist = Math.abs(dist);
      if (absDist === 0) {
        const liftOut = this.reducedMotion ? 0.24 : 0.52;
        x += Math.sin(angle) * liftOut;
        y += Math.cos(angle) * liftOut;
        z += this.reducedMotion ? 0.18 : 0.42;
        rx = -0.22;
      } else if (absDist <= 4) {
        const falloff = 1 - absDist / 5;
        const spreadShift = Math.sign(dist) * falloff * (this.reducedMotion ? 0.04 : 0.14);
        x += Math.cos(angle) * spreadShift;
        y -= Math.sin(angle) * spreadShift;
        z += falloff * 0.03;
      }
    }

    return { x, y, z, rx, ry, rz };
  }

  step(dt) {
    const safeDt = Math.min(0.05, Math.max(0.001, dt));
    const isRigid = Boolean(this.model.manifest?.rigid || this.model.manifest?.id === 'elder-futhark');
    const myW = this.cardW || CARD_W;
    const myH = this.cardH || CARD_H;
    const myT = this.cardT || CARD_T;
    this.time += safeDt;

    // Smooth In-Hand & Single-Card Inspect lift transitions
    const targetLift = this.viewMode === 'in-hand' && !this.model.isFanned ? 1 : 0;
    const liftSpeed = this.reducedMotion ? 22 : 9.5;
    this.handLift = lerp(this.handLift, targetLift, 1 - Math.exp(-liftSpeed * safeDt));
    if (Math.abs(this.handLift - targetLift) < 0.002) this.handLift = targetLift;

    const inspectedValid =
      this.inspectedCardId &&
      this.model.getCard(this.inspectedCardId)?.zone === CARD_ZONES.ON_TABLE;
    if (!inspectedValid) this.inspectedCardId = null;
    const targetInspect = inspectedValid ? 1 : 0;
    this.inspectLift = lerp(this.inspectLift, targetInspect, 1 - Math.exp(-liftSpeed * safeDt));
    if (Math.abs(this.inspectLift - targetInspect) < 0.002) this.inspectLift = targetInspect;

    // Smooth 3D screen-space quaternion trackball inertia, crisp 180° snap, & independent zoom
    if (inspectedValid) {
      if (this.inspectOrbit.snap) {
        const s = this.inspectOrbit.snap;
        s.elapsed += safeDt;
        const t = clamp(s.elapsed / s.duration, 0, 1);
        const ease = 1 - Math.pow(1 - t, 3); // snappy ease-out
        if (t >= 1) {
          this.inspectOrbit.quat = s.endQuat;
          this.inspectOrbit.targetQuat = s.endQuat;
          this.inspectOrbit.snap = null;
        } else {
          const blendedBase = quatSlerp(s.startQuat, s.alignedStartQuat, ease);
          const rotQ = quatFromAxisAngle(s.axis[0], s.axis[1], s.axis[2], ease * s.totalAngle);
          this.inspectOrbit.quat = quatNormalize(quatMultiply(rotQ, blendedBase));
        }
      } else {
        if (!this.inspectOrbit.dragging) {
          // Gently spring back to square (or subtle phone gyro angle) after releasing a tilt drag
          // so the foil shimmer glides smoothly as the card floats back into resting alignment!
          const restYaw = this.reducedMotion ? 0 : (this.inspectOrbit.gyroYaw || 0);
          const restPitch = this.reducedMotion ? 0 : (this.inspectOrbit.gyroPitch || 0);
          const springRate = this.reducedMotion ? 16 : 5.2;
          const sAlpha = 1 - Math.exp(-springRate * safeDt);
          const nextYaw = lerp(this.inspectOrbit.targetYaw || 0, restYaw, sAlpha);
          const nextPitch = lerp(this.inspectOrbit.targetPitch || 0, restPitch, sAlpha);
          this.inspectOrbit.targetYaw = Math.abs(nextYaw - restYaw) < 0.001 ? restYaw : nextYaw;
          this.inspectOrbit.targetPitch = Math.abs(nextPitch - restPitch) < 0.001 ? restPitch : nextPitch;
          const inspectedCard = this.model.getCard(this.inspectedCardId);
          if (inspectedCard) {
            this.inspectOrbit.targetQuat = this._buildInspectTiltQuat(
              inspectedCard,
              this.inspectOrbit.targetYaw,
              this.inspectOrbit.targetPitch
            );
          }
          this.inspectOrbit.vyaw = 0;
          this.inspectOrbit.vpitch = 0;
        }
        const rotAlpha = 1 - Math.exp(-22 * safeDt);
        this.inspectOrbit.quat = quatSlerp(this.inspectOrbit.quat, this.inspectOrbit.targetQuat, rotAlpha);
      }
      const zoomAlpha = 1 - Math.exp(-16 * safeDt);
      this.inspectOrbit.zoom = lerp(this.inspectOrbit.zoom, this.inspectOrbit.targetZoom, zoomAlpha);
    } else {
      this.inspectOrbit.snap = null;
      this.inspectOrbit.zoom = lerp(this.inspectOrbit.zoom, 1, 1 - Math.exp(-12 * safeDt));
    }

    // Advance timed shuffle choreography
    if (this.shuffleAnim.active) {
      this.shuffleAnim.elapsed += safeDt;
      if (this.shuffleAnim.elapsed >= this.shuffleAnim.duration) {
        this.shuffleAnim.active = false;
        this.shuffleAnim.elapsed = 0;
        this.shuffleAnim.intensity = 0;
      }
    }

    // Decay near-slip peek animation
    if (this.teaseSlip.remaining > 0) {
      this.teaseSlip.remaining = Math.max(0, this.teaseSlip.remaining - safeDt);
      if (this.teaseSlip.remaining === 0) {
        this.teaseSlip.cardId = null;
      }
    }

    // Smooth decay of live scrub energy & jumper aurora state
    this.shuffleAnim.liveScrubEnergy = Math.max(0, this.shuffleAnim.liveScrubEnergy - safeDt * 1.85);
    this.shuffleAnim.jumperZone = Math.max(0, this.shuffleAnim.jumperZone - safeDt * 1.6);
    this.shuffleAnim.auroraPulse = Math.max(0, this.shuffleAnim.auroraPulse - safeDt * 2.1);
    if (this.shuffleAnim.liveScrubEnergy < 0.05) {
      this.shuffleAnim.calmInHandScrub = false;
    }
    this.shuffleAnim.liveDragX *= Math.pow(0.05, safeDt);
    this.shuffleAnim.liveDragY *= Math.pow(0.05, safeDt);
    this.heldVelocity.x *= Math.pow(0.02, safeDt);
    this.heldVelocity.y *= Math.pow(0.02, safeDt);

    // Advance live onboarding 3D card demo (instant release whenever the reader interacts!)
    const demoBlocked =
      this.reducedMotion ||
      this.shuffleAnim.active ||
      this.shuffleAnim.liveScrubEnergy > 0.04 ||
      this.cutPreview.active ||
      Boolean(this.model.heldCardId) ||
      this.model.jumperAirIds.length > 0 ||
      this.inspectOrbit.dragging ||
      Boolean(this.inspectOrbit.snap);
    const targetDemoBlend = !demoBlocked && this.coachDemo.scene ? 1 : 0;
    const demoRate = targetDemoBlend > this.coachDemo.blend ? 9 : 24;
    this.coachDemo.blend = lerp(this.coachDemo.blend, targetDemoBlend, 1 - Math.exp(-demoRate * safeDt));
    if (this.coachDemo.blend < 0.005 && !this.coachDemo.scene) {
      this.coachDemo.blend = 0;
      this.coachDemo.activeScene = null;
    }
    if (this.coachDemo.activeScene) {
      this.coachDemo.elapsed += safeDt;
    }
    const demoScene = this.coachDemo.blend > 0.005 ? this.coachDemo.activeScene : null;
    const demoW = this.coachDemo.blend;
    const demoT = this.coachDemo.elapsed;

    const followRate = this.reducedMotion ? 26 : 15;
    const alpha = 1 - Math.exp(-followRate * safeDt);

    // 1. Main deck stack (on table OR lifted In-Hand!)
    const deckAnchor = this.getDeckAnchor();
    const handPose = this.getInHandPose();
    const deckLen = this.model.deckIds.length;
    const animP = this.shuffleAnim.active
      ? clamp(this.shuffleAnim.elapsed / this.shuffleAnim.duration, 0, 1)
      : 0;
    const scrubEnergy = this.shuffleAnim.liveScrubEnergy;
    const isAggro = this.shuffleAnim.mode === 'aggressive' || scrubEnergy > 0.56;
    const isBridge = this.shuffleAnim.active && this.shuffleAnim.mode === 'bridge';

    // During a Bridge shuffle, smoothly level the 3/4 handheld tilt so the horizontal arch stays crisp
    const bridgeLevel = isBridge
      ? Math.sin(clamp(animP / 0.14, 0, 1) * Math.PI * 0.5) *
        (1 - clamp((animP - 0.88) / 0.12, 0, 1))
      : 0;

    // Live onboarding demo lift for 'rub-lift-set' (deck lifts up, shuffles, sets right back down!)
    const demoRubT = demoScene === 'rub-lift-set' ? (demoT % 2.4) / 2.4 : 0;
    const demoRubLift =
      demoScene === 'rub-lift-set' && this.handLift < 0.15
        ? roundTrip(demoRubT, 0.02, 0.16, 0.62, 0.84) * demoW * 0.68
        : 0;
    const effDeckLift = Math.max(this.handLift, demoRubLift);

    const targetDragLift = this.deckDrawerDrag.active ? 1 : 0;
    this.deckDrawerDrag.lift = lerp(
      this.deckDrawerDrag.lift,
      targetDragLift,
      1 - Math.exp(-16 * safeDt)
    );
    const dragW = this.deckDrawerDrag.lift;

    const baseDeckX = lerp(lerp(deckAnchor.x, this.deckDrawerDrag.x, dragW), handPose.x, effDeckLift);
    const baseDeckY = lerp(lerp(deckAnchor.y, this.deckDrawerDrag.y, dragW), handPose.y, effDeckLift);
    // A picked-up deck rises a little and tips toward you: clearly the whole deck, not one card
    const baseDeckZ = lerp(0.36 * dragW, handPose.z, effDeckLift);
    const baseDeckRx = lerp(-0.08 * dragW, handPose.rx || 0, effDeckLift);
    const baseDeckRy = lerp(0, (handPose.ry || 0) * (1 - bridgeLevel), effDeckLift);
    const baseDeckRz = lerp(0, (handPose.rz || 0) * (1 - bridgeLevel), effDeckLift);

    // Exact local basis (uX, uY, uZ) for R = Rz(baseDeckRz) * Ry(baseDeckRy) * Rx(baseDeckRx)
    // so every card in the 3/4 rotated & tilted In-Hand stack sits strictly parallel with zero clipping!
    const cx = Math.cos(baseDeckRx), sx = Math.sin(baseDeckRx);
    const cy = Math.cos(baseDeckRy), sy = Math.sin(baseDeckRy);
    const cz = Math.cos(baseDeckRz), sz = Math.sin(baseDeckRz);
    const uxX = cz * cy,                  uxY = sz * cy,                  uxZ = -sy;
    const uyX = cz * sy * sx - sz * cx,   uyY = sz * sy * sx + cz * cx,   uyZ = cy * sx;
    const uzX = cz * sy * cx + sz * sx,   uzY = sz * sy * cx - cz * sx,   uzZ = cy * cx;
    const cosRx = cx;

    // Track which cards were already in the deck last frame, so newly returned ones can glide in.
    const prevDeck = this._deckIdSet || new Set(this.model.deckIds);
    const nextDeck = new Set();
    let arrivals = 0;
    for (let i = 0; i < deckLen; i++) {
      const id = this.model.deckIds[i];
      const b = this.bodies.get(id);
      if (!b) continue;

      const stackOffset = myT * 0.5 + i * myT;
      let tx = baseDeckX + uzX * stackOffset + uxX * b.jitterX + uyX * b.jitterY;
      let ty = baseDeckY + uzY * stackOffset + uxY * b.jitterX + uyY * b.jitterY;
      let tz = baseDeckZ + uzZ * stackOffset + uxZ * b.jitterX + uyZ * b.jitterY;
      let trx = baseDeckRx;
      let tryAng = baseDeckRy;
      let trz = baseDeckRz + b.jitterRz;
      let tbend = 0;

      // Wood tiles resting on the table sit as a loose face-down pile, not a tall tower:
      // a few shallow layers of 11, each a loose 4x3 scatter; neighbours alternate height so nothing clips.
      if (this.model.manifest && this.model.manifest.rigid) {
        const restW = (1 - effDeckLift) * (1 - dragW);
        if (restW > 0.001) {
          const h = Math.abs((Math.sin((i + 1) * 12.9898 + 78.233) * 43758.5453) % 1);
          const h2 = Math.abs((Math.sin((i + 1) * 39.3468 + 11.135) * 24634.6345) % 1);
          const L = Math.floor(i / 11), k = i % 11, col = k % 4, row = Math.floor(k / 4);
          const parity = (col + row) % 2;
          const hx = deckAnchor.x + (col - 1.5 + (L % 2) * 0.5) * myW * 0.8 + (h - 0.5) * myW * 0.25;
          const hy = deckAnchor.y + (row - 1 + (L % 2) * 0.35) * myH * 0.72 + (h2 - 0.5) * myH * 0.2;
          const hz = myT * (0.5 + (L * 2 + parity) * 1.03);
          tx = lerp(tx, hx, restW);
          ty = lerp(ty, hy, restW);
          tz = lerp(tz, hz, restW);
          trz = lerp(trz, trz + (h - 0.5) * 0.7, restW);
          trx = lerp(trx, 0, restW);
        }
      }

      // Live-depth Cut Seam visualization on resting deck
      if (this.cutPreview.active && this.handLift < 0.25 && i >= this.cutPreview.splitIndex) {
        tz += 0.24;
        tx += this.cutPreview.pullX;
        trx += 0.05;
        trz += clamp(this.cutPreview.pullX * 0.06, -0.08, 0.08);
      }

      // Subtle near-slip card peek: card slides partway out the edge then tucks right back in
      if (this.teaseSlip.remaining > 0 && id === this.teaseSlip.cardId) {
        const u = 1 - this.teaseSlip.remaining / this.teaseSlip.duration;
        const peek = Math.sin(u * Math.PI);
        tx += this.teaseSlip.side * peek * 0.42;
        trz += this.teaseSlip.side * peek * 0.14;
      }

      // Shuffle animations (Bridge / Gentle / Aggressive / Live Vertical & Two-Handed Scrub)
      if (!this.reducedMotion && (this.shuffleAnim.active || scrubEnergy > 0.03)) {
        const side = b.shuffleSide;

        if (isBridge) {
          // Realistic 4-phase curved Short-Edge Riffle + Bridge Waterfall!
          // 1. Split & turn 90° so short edges face each other cleanly
          // 2. Bottom-to-top zipper riffle: alternating cards bend slightly & snap into exact interleaved Z
          // 3. Curved bridge flex: hands lift interlaced deck & bend cards smoothly upward into a real curved bridge
          // 4. Bottom-up waterfall cascade: bottom cards peel off one-by-one from underside of arch, unbend,
          //    and snap flat down into a growing stack, then quarter-turn upright.
          const turn90 = Math.PI * 0.5;
          const rank = b.bridgeRank; // 0 = bottom card, 1 = top card
          const halfIdx = Math.floor(i / 2); // layer index inside each half before interleave
          const preHalfZ = baseDeckZ + cosRx * (myT * 0.5 + halfIdx * myT);
          const flatInterleavedZ = baseDeckZ + cosRx * stackOffset;

          // Pull deck gently toward center of viewport during Table View bridge so higher magic arch never clips top edge
          const centerPull = (1 - this.handLift) * Math.sin(Math.min(1, animP) * Math.PI) * 1.55;
          ty -= centerPull;

          if (animP < 0.18) {
            // Phase 1: Split cleanly into left & right halves and turn 90° so short edges face each other
            const u = Math.sin((animP / 0.18) * Math.PI * 0.5);
            tx += side * u * 1.56;
            tz = lerp(tz, preHalfZ + u * 0.10, u);
            trz += u * turn90;
          } else if (animP < 0.46) {
            // Phase 2: Crisp bottom-to-top short-edge zipper riffle (40% overlap, zero interpenetration!)
            const riffleStart = 0.18 + rank * 0.20;
            const riffleU = clamp((animP - riffleStart) / 0.08, 0, 1);
            const ease = riffleU * riffleU * (3 - 2 * riffleU);
            const preCurl = riffleU === 0 ? -0.10 : -0.10 * (1 - ease);
            tx += side * lerp(1.56, 0.74, ease);
            const snapArc = Math.sin(ease * Math.PI) * 0.14;
            tz = lerp(preHalfZ + 0.10 + rank * 0.26, flatInterleavedZ, ease) + snapArc;
            trz += turn90;
            trx += -side * (1 - ease) * 0.16;
            tbend = preCurl;
          } else if (animP < 0.64) {
            // Phase 3: Dramatic Concentric-Parabola Magic-Trick Bridge Arch (/‾‾‾\)!
            // Every card lies on the shared parabola Z(X) = Z0 + i*spacing - A*X^2,
            // guaranteeing mathematically that adjacent cards stay strictly parallel
            // and NO lower card can ever cross over or clip through the top card!
            const u = (animP - 0.46) / 0.18;
            const flex = Math.sin(u * Math.PI * 0.5);
            const d = lerp(0.74, 0.52, flex);
            const A = 0.36 * flex; // high magician's arch curvature
            const centerDrop = -A * d * d;
            const layerSpread = i * myT * 0.28 * flex;

            tx += side * d;
            tz = flatInterleavedZ + layerSpread + flex * 1.18 + centerDrop;
            trz += turn90;
            // Exact tangent angle & curvature matching Z(X) = -A * X^2 at X = side * d:
            trx += side * Math.atan(2 * A * d);
            tbend = -A * 1.46;
          } else {
            // Phase 4: Exact Bottom-Up Arch Collapse / Waterfall Cascade!
            const dropStart = 0.64 + rank * 0.22;
            const dropU = clamp((animP - dropStart) / 0.10, 0, 1);
            const easeDrop = dropU * dropU * (3 - 2 * dropU);
            const rem = 1 - easeDrop;

            const turnBackU = clamp((animP - 0.88) / 0.12, 0, 1);
            const turnSmooth = turnBackU * turnBackU * (3 - 2 * turnBackU);

            const d = 0.52 * rem;
            const A = 0.36 * rem;
            const centerDrop = -A * d * d;
            const layerSpread = i * myT * 0.28 * rem;

            tx += side * d;
            tz = flatInterleavedZ + layerSpread + rem * 1.18 + centerDrop;
            trz += turn90 * (1 - turnSmooth);
            trx += side * Math.atan(2 * A * d);
            tbend = -A * 1.46;
          }
        } else if (this.shuffleAnim.active && scrubEnergy <= 0.03) {
          // True overhand chunk-peeling along the user's exact swipe axis (ax, ay)!
          // Irregular mini-packets of 5..12 cards peel cleanly off one side and cascade
          // sequentially across the stack with subtle cardstock flex.
          const intensity = this.shuffleAnim.intensity;
          const ax = this.shuffleAnim.axisX;
          const ay = this.shuffleAnim.axisY;
          const totalC = Math.max(2, b.chunkTotal || 8);
          const cNorm = (b.chunkIndex || 0) / Math.max(1, totalC - 1);
          const chunkSign = (b.chunkIndex % 2 === 0) ? 1 : -1;
          const peelDist = 0.88 + intensity * 0.44;

          if (b.chunkIndex === 0) {
            // Base holding chunk stays mostly anchored with slight responsive counter-shift
            const anchorPulse = Math.sin(animP * Math.PI);
            tx -= ax * anchorPulse * 0.16;
            ty -= ay * anchorPulse * 0.16;
          } else {
            // Each subsequent mini-chunk peels out, arcs over, flexes slightly, and drops onto the stack
            const startP = 0.05 + cNorm * 0.42;
            const spanP = 0.46;
            const u = clamp((animP - startP) / spanP, 0, 1);
            if (u > 0 && u < 1) {
              const outCurve = Math.sin(u * Math.PI);
              const dropArc = Math.sin(u * Math.PI) * (0.34 + intensity * 0.24);
              tx += chunkSign * ax * outCurve * peelDist;
              ty += chunkSign * ay * outCurve * peelDist;
              tz += dropArc;
              trx += chunkSign * ay * outCurve * 0.14;
              tryAng += -chunkSign * ax * outCurve * 0.15;
              trz += chunkSign * outCurve * 0.06;
              tbend = -outCurve * (0.032 + intensity * 0.028);
            }
          }
          if (isAggro) {
            const vib = Math.sin(this.time * 48 + i * 0.9) * intensity;
            tx += vib * 0.14;
            ty += Math.cos(this.time * 41 + i * 1.1) * intensity * 0.12;
            trz += vib * 0.09;
          }
        } else if (scrubEnergy > 0.03) {
          // Live continuous directional overhand chunk-peeling along swipe vector (ax, ay)!
          const ax = this.shuffleAnim.axisX;
          const ay = this.shuffleAnim.axisY;
          const cIdx = b.chunkIndex || Math.floor(i / 8);
          const chunkDir = cIdx % 2 === 0 ? 1 : -1;
          const phase = this.time * (11 + scrubEnergy * 18) - cIdx * 0.95;
          const peelWave = Math.sin(phase);
          const liftWave = Math.max(0, Math.cos(phase * 0.9));
          const signedSlide = this.shuffleAnim.liveDragX * ax + this.shuffleAnim.liveDragY * ay;

          const alongShift =
            (signedSlide * 0.68 * chunkDir) +
            (peelWave * scrubEnergy * 0.56 * chunkDir);
          const perpShift = peelWave * scrubEnergy * 0.12 * chunkDir;

          tx += ax * alongShift - ay * perpShift;
          ty += ay * alongShift + ax * perpShift;
          tz += scrubEnergy * (0.18 + liftWave * 0.22) * (cIdx === 0 ? 0.25 : 1);
          trx += ay * alongShift * 0.16;
          tryAng += -ax * alongShift * 0.15;
          trz += (signedSlide * 0.07 + peelWave * scrubEnergy * 0.08) * chunkDir;
          tbend = -liftWave * scrubEnergy * 0.042;

          if (scrubEnergy > 0.5) {
            const agg = scrubEnergy - 0.5;
            tx += Math.sin(this.time * 54 + i) * agg * 0.28;
            ty += Math.cos(this.time * 48 + i) * agg * 0.2;
            trz += Math.cos(this.time * 44 + i) * agg * 0.18;
          }
        }
      }

      // Live onboarding 3D deck demonstrations (synced 1:1 with the animated hand!)
      if (demoScene && !this.shuffleAnim.active && scrubEnergy <= 0.03) {
        if (demoScene === 'open-fan-close' && this.handLift < 0.15) {
          const t = (demoT % 2.2) / 2.2;
          const fanP = roundTrip(t, 0.06, 0.44, 0.54, 0.90) * demoW;
          if (fanP > 0.002) {
            const fp = this.getFanCardPose(i, deckLen);
            tx = lerp(tx, fp.x, fanP);
            ty = lerp(ty, fp.y, fanP);
            tz = lerp(tz, fp.z, fanP) + Math.sin(fanP * Math.PI) * 0.12;
            trx = lerp(trx, fp.rx, fanP);
            tryAng = lerpAngle(tryAng, fp.ry, fanP);
            trz = lerpAngle(trz, fp.rz, fanP);
            tbend = -Math.sin(fanP * Math.PI) * 0.02;
          }
        } else if (demoScene === 'rub-lift-set' && this.handLift < 0.15) {
          const rubEnv = roundTrip(demoRubT, 0.10, 0.18, 0.56, 0.66) * demoW;
          if (rubEnv > 0.002) {
            const cIdx = Math.floor(i / 8);
            const chunkDir = cIdx % 2 === 0 ? 1 : -1;
            const wave = Math.sin((demoRubT - 0.10) * Math.PI * 7.5 - cIdx * 0.72);
            const liftWave = Math.max(0, Math.cos((demoRubT - 0.10) * Math.PI * 7.5 - cIdx * 0.72));
            ty += wave * rubEnv * 0.46 * chunkDir;
            tz += rubEnv * (0.12 + liftWave * 0.16) * (cIdx === 0 ? 0.25 : 1);
            trx += wave * rubEnv * 0.11 * chunkDir;
            trz += wave * rubEnv * 0.05 * chunkDir;
            tbend = -liftWave * rubEnv * 0.03;
          }
        } else if (demoScene === 'drag-card-return' && this.handLift < 0.15 && i === deckLen - 1) {
          const t = (demoT % 2.3) / 2.3;
          const dragP = roundTrip(t, 0.08, 0.46, 0.56, 0.90) * demoW;
          if (dragP > 0.002) {
            const liftArc = Math.sin(dragP * Math.PI);
            ty -= dragP * 2.55;
            tz += liftArc * 0.58 + dragP * 0.16;
            trx += liftArc * 0.14;
            tbend = -liftArc * 0.032;
          }
        } else if (demoScene === 'inhand-jumper' && this.handLift > 0.5) {
          const t = (demoT % 1.25) / 1.25;
          const cIdx = Math.floor(i / 8);
          const chunkDir = cIdx % 2 === 0 ? 1 : -1;
          const wave = Math.sin(t * Math.PI * 4 - cIdx * 0.85) * demoW;
          tx += wave * 0.26 * chunkDir;
          ty += Math.cos(t * Math.PI * 4 - cIdx * 0.75) * demoW * 0.42 * chunkDir;
          tz += Math.abs(wave) * 0.16;
          trz += wave * 0.09 * chunkDir;
          // Dedicated preview jumper visibly slips halfway out the side of the deck and tucks back!
          if (i === Math.floor(deckLen * 0.74)) {
            const peek = roundTrip(t, 0.24, 0.54, 0.64, 0.92) * demoW;
            tx += peek * 1.15;
            ty -= peek * 0.62;
            tz += peek * 0.32;
            trz -= peek * 0.42;
            tbend = -peek * 0.048;
          }
        } else if (demoScene === 'inhand-flick' && this.handLift > 0.5 && i === deckLen - 1) {
          const t = (demoT % 1.7) / 1.7;
          const flickP = roundTrip(t, 0.14, 0.56, 0.64, 0.88) * demoW;
          if (flickP > 0.002) {
            ty -= flickP * 2.25;
            tz -= flickP * 0.95;
            trx -= flickP * 0.42;
            tbend = -flickP * 0.045;
          }
        } else if (demoScene === 'tap-deck' && this.handLift < 0.15) {
          const t = (demoT % 1.7) / 1.7;
          const hopP = roundTrip(t, 0.22, 0.46, 0.56, 0.84) * demoW;
          if (hopP > 0.002) {
            tz += hopP * 0.62;
            trx += hopP * 0.20;
            trz -= hopP * 0.14;
          }
        } else if (demoScene === 'inhand-bridge') {
          const t = (demoT % 1.8) / 1.8;
          const splitP = roundTrip(t, 0.16, 0.44, 0.58, 0.86) * demoW;
          if (splitP > 0.002) {
            const halfSide = i < deckLen * 0.5 ? -1 : 1;
            tx += halfSide * splitP * 0.92;
            trz += splitP * 0.52;
            tz += splitP * 0.22;
            tbend = -splitP * 0.075;
          }
        }
      }

      const cardFollow = isBridge ? 1 - Math.exp(-28 * safeDt) : alpha;

      // A card coming back to the resting deck waits its turn, lifts straight up, crosses
      // in its own layer above the stack, then settles. Lowest slot goes first, so
      // gathering cards never cut through each other or the deck.
      let rotFollow = cardFollow;
      let posFollow = cardFollow;
      let yawFollow = cardFollow;
      let liftFollow = cardFollow;
      // A closing fan is the exception: it is already stacked in deck order, so it slides home as one.
      if (!prevDeck.has(id)) { b.arrivingToDeck = !this._fanIdSet?.has(id); b.arriveAt = null; }
      nextDeck.add(id);
      if (b.arrivingToDeck) {
        const away = Math.hypot(b.x - tx, b.y - ty);
        if (isBridge || effDeckLift > 0.05 || away < myW * 0.06) {
          b.arrivingToDeck = false;
        } else {
          if (b.arriveAt == null) b.arriveAt = this.time + (this.reducedMotion ? 0 : Math.min(0.016 * arrivals++, 0.45));
          // A face-up card needs room to turn over above the stack.
          const turning = Math.abs(Math.sin((tryAng - b.ry) / 2)) > 0.5;
          const lane = deckLen * myT + 0.14 + i * myT * 0.6 + (turning ? myW * 0.5 : 0);
          tz = Math.max(tz, lane);
          tbend = 0;
          const waiting = this.time < b.arriveAt;
          liftFollow = waiting ? 0 : Math.max(cardFollow, 1 - Math.exp(-30 * safeDt));
          // Hold position and angle until it has cleared the deck.
          const clear = !waiting && b.z > lane * 0.75;
          posFollow = yawFollow = clear ? cardFollow : 0;
          rotFollow = clear ? Math.max(cardFollow, 1 - Math.exp(-16 * safeDt)) : 0;
        }
      }

      b.x = lerp(b.x, tx, posFollow);
      b.y = lerp(b.y, ty, posFollow);
      b.z = lerp(b.z, tz, liftFollow);
      b.rx = lerp(b.rx, trx, rotFollow);
      b.ry = lerpAngle(b.ry, tryAng, rotFollow);
      b.rz = lerpAngle(b.rz, trz, yawFollow);
      b.bend = lerp(b.bend || 0, tbend, rotFollow);
      b.bendX = lerp(b.bendX || 0, 0, rotFollow);
      b.twist = lerp(b.twist || 0, 0, rotFollow);
    }

    this._deckIdSet = nextDeck;

    // 2. Cut pile (right-side split packet)
    const cutAnchor = this.getCutPileAnchor();
    const cutBaseX = lerp(cutAnchor.x, handPose.x + 1.1, this.handLift);
    const cutBaseY = lerp(cutAnchor.y, handPose.y, this.handLift);
    const cutLen = this.model.cutPileIds.length;
    const cutSinRx = Math.sin(baseDeckRx);
    const cutCosRx = Math.cos(baseDeckRx);
    for (let i = 0; i < cutLen; i++) {
      const id = this.model.cutPileIds[i];
      const b = this.bodies.get(id);
      if (!b) continue;

      const stackOffset = myT * 0.5 + i * myT;
      const tx = cutBaseX + b.jitterX;
      const ty = cutBaseY - cutSinRx * stackOffset + b.jitterY * cutCosRx;
      const tz = baseDeckZ + cutCosRx * stackOffset + b.jitterY * cutSinRx;
      b.x = lerp(b.x, tx, alpha);
      b.y = lerp(b.y, ty, alpha);
      b.z = lerp(b.z, tz, alpha);
      b.rx = lerp(b.rx, baseDeckRx, alpha);
      b.ry = lerpAngle(b.ry, 0, alpha);
      b.rz = lerpAngle(b.rz, b.jitterRz, alpha);
      b.bend = lerp(b.bend || 0, 0, alpha);
    }

    // 3. Fanned cards (with subtle corner flex peel when hovered/focused + live onboarding demos!)
    const fanLen = this.model.fannedIds.length;
    this._fanIdSet = new Set(this.model.fannedIds);
    const demoFanPickT = demoScene === 'fan-pick' ? (demoT % 2.0) / 2.0 : 0;
    const demoFanSweepIdx =
      demoScene === 'fan-pick'
        ? lerp(fanLen * 0.22, fanLen * 0.58, smoothstep((demoFanPickT - 0.10) / 0.36))
        : -1;
    const demoFanTargetIdx = Math.floor(fanLen * 0.58);
    const demoFanPullP =
      demoScene === 'fan-pick' ? roundTrip(demoFanPickT, 0.46, 0.78, 0.84, 0.98) * demoW : 0;
    const demoFanScoopP =
      demoScene === 'fan-scoop'
        ? roundTrip((demoT % 1.9) / 1.9, 0.14, 0.58, 0.66, 0.92) * demoW * 0.72
        : 0;

    for (let i = 0; i < fanLen; i++) {
      const id = this.model.fannedIds[i];
      const b = this.bodies.get(id);
      if (!b) continue;

      const pose = this.getFanCardPose(i, fanLen);
      let fx = pose.x;
      let fy = pose.y;
      let fz = pose.z;
      let frx = pose.rx;
      let fry = pose.ry;
      let frz = pose.rz;
      let fbend = i === this.hoveredFanIndex && !this.reducedMotion ? -0.04 : 0;

      if (demoScene === 'fan-pick' && this.hoveredFanIndex < 0 && fanLen > 3) {
        // Gentle ripple wave glides across fanned cards as the hand peeks, then pulls one card down!
        const distFromWave = Math.abs(i - demoFanSweepIdx);
        if (demoFanPickT >= 0.08 && demoFanPickT <= 0.55 && distFromWave < 5) {
          const waveBump = Math.cos((distFromWave / 5) * Math.PI * 0.5) * demoW;
          fy += waveBump * 0.24;
          fz += waveBump * 0.22;
          fbend = Math.min(fbend, -waveBump * 0.035);
        }
        if (i === demoFanTargetIdx && demoFanPullP > 0.002) {
          fy -= demoFanPullP * 1.45;
          fz += demoFanPullP * 0.48;
          frz = lerpAngle(frz, 0, demoFanPullP * 0.8);
          fbend = -demoFanPullP * 0.04;
        }
      } else if (demoFanScoopP > 0.002) {
        const stackZ = myT * 0.5 + i * myT;
        fx = lerp(fx, deckAnchor.x, demoFanScoopP);
        fy = lerp(fy, deckAnchor.y, demoFanScoopP);
        fz = lerp(fz, stackZ, demoFanScoopP) + Math.sin(demoFanScoopP * Math.PI) * 0.10;
        frz = lerpAngle(frz, b.jitterRz, demoFanScoopP);
        fbend = -Math.sin(demoFanScoopP * Math.PI) * 0.025;
      }

      b.x = lerp(b.x, fx, alpha);
      b.y = lerp(b.y, fy, alpha);
      b.z = lerp(b.z, fz, alpha);
      b.rx = lerp(b.rx, frx, alpha);
      b.ry = lerpAngle(b.ry, fry, alpha);
      b.rz = lerpAngle(b.rz, frz, alpha);
      b.bend = lerp(b.bend || 0, fbend, alpha);
      b.bendX = lerp(b.bendX || 0, 0, alpha);
      b.twist = lerp(b.twist || 0, 0, alpha);
    }

    // 4. Mid-air jumping & thrown cards (real ballistic flight down onto table!)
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

      const wallMinX = j.spreadTarget ? this.tableSurface.minX + padX : -halfW + padX;
      const wallMaxX = j.spreadTarget ? this.tableSurface.maxX - padX : halfW - padX;
      const wallMinY = j.spreadTarget ? this.tableSurface.minY + padY : boundMinY + padY;
      const wallMaxY = j.spreadTarget ? this.tableSurface.maxY - padY : boundMaxY - padY;

      if (b.x < wallMinX) {
        b.x = wallMinX;
        b.vx = Math.abs(b.vx) * 0.45;
      } else if (b.x > wallMaxX) {
        b.x = wallMaxX;
        b.vx = -Math.abs(b.vx) * 0.45;
      }
      if (b.y < wallMinY) {
        b.y = wallMinY;
        b.vy = Math.abs(b.vy) * 0.45;
      } else if (b.y > wallMaxY) {
        b.y = wallMaxY;
        b.vy = -Math.abs(b.vy) * 0.45;
      }

      if (j.bounces === 0) {
        b.rx += j.spinX * safeDt;
        b.ry += j.spinY * safeDt;
        b.rz += j.spinZ * safeDt;
        // Stones are rigid (zero cardstock bend); cards whisper slightly in air
        b.bend = j.isStone ? 0 : lerp(b.bend || 0, this.reducedMotion ? 0 : -0.04, Math.min(1, safeDt * 12));
      } else {
        if (j.spreadTarget) {
          b.x = lerp(b.x, j.spreadTarget.x, Math.min(1, safeDt * (j.isStone ? 14 : 10)));
          b.y = lerp(b.y, j.spreadTarget.y, Math.min(1, safeDt * (j.isStone ? 14 : 10)));
        }
        b.rx = lerp(b.rx, 0, Math.min(1, safeDt * (j.isStone ? 18 : 14)));
        b.ry = lerpAngle(b.ry, j.finalRy, Math.min(1, safeDt * (j.isStone ? 16 : 12)));
        b.rz = lerpAngle(b.rz, j.finalRz, Math.min(1, safeDt * (j.isStone ? 12 : 9)));
        b.bend = j.isStone ? 0 : lerp(b.bend || 0, 0, Math.min(1, safeDt * 16));
      }

      const floorZ = myT * 0.5 + (j.isStone ? 0.008 : 0.02);
      if (b.z <= floorZ) {
        b.z = floorZ;
        if (j.onLand && j.bounces < 2) j.onLand(j.bounces);
        if (Math.abs(b.vz) > (j.isStone ? 1.0 : 1.2) && j.bounces < 2 && !this.reducedMotion) {
          b.vz = -b.vz * (j.isStone ? 0.22 : 0.28);
          b.vx *= j.isStone ? 0.46 : 0.58;
          b.vy *= j.isStone ? 0.46 : 0.58;
          j.bounces += 1;
        } else {
          b.vz = 0;
          b.vx *= Math.pow(j.isStone ? 0.008 : 0.03, safeDt);
          b.vy *= Math.pow(j.isStone ? 0.008 : 0.03, safeDt);
          j.bounces = Math.max(j.bounces, 1);
          const speedSq = b.vx * b.vx + b.vy * b.vy;
          if (speedSq < 0.05 || j.age >= j.maxAge) {
            if (j.spreadTarget) {
              b.tableX = j.spreadTarget.x;
              b.tableY = j.spreadTarget.y;
            } else {
              const safeSpot = this._pushOutsideDeckLandingZone(
                b.x,
                b.y,
                wallMinX,
                wallMaxX,
                wallMinY,
                wallMaxY
              );
              b.tableX = safeSpot.x;
              b.tableY = safeSpot.y;
            }
            b.rx = 0;
            b.ry = j.finalRy;
            b.rz = j.finalRz;
            b.bend = 0;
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

    // 5. Held card (responsive pointer follow with velocity tilt)
    if (this.model.heldCardId) {
      const b = this.bodies.get(this.model.heldCardId);
      const card = this.model.getCard(this.model.heldCardId);
      if (b && card) {
        const heldAlpha = 1 - Math.exp(-26 * safeDt);
        b.x = lerp(b.x, this.heldTarget.x, heldAlpha);
        b.y = lerp(b.y, this.heldTarget.y, heldAlpha);
        b.z = lerp(b.z, this.heldTarget.z, heldAlpha);

        const tiltScale = this.reducedMotion ? 0 : (isRigid ? 0.25 : 1);
        const targetRx = clamp(-this.heldVelocity.y * 0.45, -0.28, 0.28) * tiltScale;
        const baseRy = card.faceUp ? Math.PI : 0;
        const targetRy = baseRy + clamp(this.heldVelocity.x * 0.35, -0.22, 0.22) * tiltScale;

        b.rx = lerp(b.rx, targetRx, heldAlpha);
        b.ry = lerpAngle(b.ry, targetRy, heldAlpha);
        b.rz = lerpAngle(b.rz, card.tableRotation + readingTurn(card), heldAlpha);
        if (isRigid) {
          b.bend = 0;
          b.bendX = 0;
          b.twist = 0;
        } else {
          // Rigid heavy-stock drag whisper
          const dragSpeed = Math.hypot(this.heldVelocity.x, this.heldVelocity.y);
          const dragFlex = this.reducedMotion ? 0 : -clamp(dragSpeed * 0.09, 0, 0.036);
          b.bend = lerp(b.bend || 0, dragFlex, heldAlpha);
        }
      }
    }

    // 6. Settled table cards (physical card-on-card stacking for Celtic Cross / clarifiers + flip flex + inspect!)
    const tableIds = this.model.tableIds;
    const inspectPose = this.getInspectCardPose();
    // Sort by tableOrder so recently placed/flipped/dropped cards physically rest ON TOP of lower cards
    const orderedTable = [...tableIds].sort((a, bId) => {
      const ca = this.model.getCard(a);
      const cb = this.model.getCard(bId);
      return (ca ? ca.tableOrder : 0) - (cb ? cb.tableOrder : 0);
    });
    const placedStacks = [], strangers = this.otherCards?.() || [];

    for (let i = 0; i < orderedTable.length; i++) {
      const id = orderedTable[i];
      const b = this.bodies.get(id);
      const card = this.model.getCard(id);
      if (!b || !card) continue;

      // Compute exact physical stack level whenever ANY edge or corner overlaps a lower table card
      // (catches rotated corner overlaps, Celtic Cross 90° crossings, and dense free-table layouts!)
      let supportZ = 0.008 + i * 0.0028;
      let overlapsLower = false;
      const rot = (card.tableRotation || 0) + readingTurn(card);
      const overlapPad = isRigid ? 0.004 : 0.08;
      const stackGap = isRigid ? 0.006 : Math.max(myT * 1.45, 0.022);
      for (const lower of placedStacks) {
        if (lower.id === this.inspectedCardId) continue;
        if (cardsOverlap2D(b.tableX, b.tableY, rot, lower.x, lower.y, lower.rot, overlapPad, myW, myH, myW, myH)) {
          supportZ = Math.max(supportZ, lower.topZ + stackGap);
          overlapsLower = true;
        }
      }
      // Cards from the other decks on the table count too
      for (const lower of strangers) {
        if (lower.order < card.tableOrder && cardsOverlap2D(b.tableX, b.tableY, rot, lower.x, lower.y, lower.rot, overlapPad, lower.w || CARD_W, lower.h || CARD_H, myW, myH)) {
          supportZ = Math.max(supportZ, lower.topZ + stackGap);
          overlapsLower = true;
        }
      }
      const restingZ = supportZ + myT * 0.5;
      b.stackSupportZ = overlapsLower ? supportZ - 0.004 : 0;
      placedStacks.push({ id, x: b.tableX, y: b.tableY, rot, topZ: restingZ + myT * 0.5 });

      // Grounded invisible-hand table flip: one side stays hinged against the velvet cloth
      // while the opposite edge & corner peel upward with realistic cardstock flex before laying down!
      let flipShiftX = 0;
      let flipShiftY = 0;
      let flipLift = 0;
      let flipBend = 0;
      let flipBendX = 0;
      let flipTwist = 0;
      let flipRx = 0;
      let explicitFlipRy = null;
      if (b.flipping) {
        const flipDur = this.reducedMotion ? 0.18 : 0.50;
        b.flipProgress += safeDt / flipDur;
        if (b.flipProgress >= 1) {
          b.flipProgress = 1;
          b.flipping = false;
        } else {
          const p = b.flipProgress;
          const u = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
          const theta = u * Math.PI;
          const sinT = Math.sin(theta);
          const dir = b.flipDir || 1;
          explicitFlipRy = b.flipStartRy + dir * theta;

          // Center rises strictly by halfWidth * sin(theta) so the planted hinge edge stays right on the felt!
          const hw = CARD_W * 0.5;
          flipLift = this.reducedMotion ? sinT * 0.25 : hw * sinT + 0.025 * sinT;

          // Subtle lateral roll over the planted hinge edge (aligned with card's tableRotation)
          const localRollX = this.reducedMotion ? 0 : dir * hw * sinT * 0.34;
          const cosR = Math.cos(card.tableRotation);
          const sinR = Math.sin(card.tableRotation);
          flipShiftX = localRollX * cosR;
          flipShiftY = localRollX * sinR;

          if (!this.reducedMotion && !isRigid) {
            // Crisp thick tarot cardstock gives just a subtle, rigid bend & corner tension as it peels off the felt
            const peelEnv = Math.sin(clamp(p / 0.84, 0, 1) * Math.PI);
            const startFaceSign = b.flipStartRy === 0 ? -1 : 1;
            flipBendX = startFaceSign * peelEnv * 0.075;
            flipTwist = startFaceSign * dir * peelEnv * 0.055;
            flipBend = startFaceSign * peelEnv * 0.02;
            flipRx = sinT * 0.07;
          } else if (!this.reducedMotion && isRigid) {
            flipRx = sinT * 0.05;
          }
        }
      }

      // Directional 180° table card spin matching exact finger-flick torque
      let explicitSpinRz = null;
      if (b.spinAnim) {
        const spinDur = this.reducedMotion ? 0.16 : 0.36;
        b.spinAnim.progress += safeDt / spinDur;
        if (b.spinAnim.progress >= 1) {
          b.spinAnim = null;
        } else {
          const sp = b.spinAnim.progress;
          const su = 1 - Math.pow(1 - sp, 3);
          explicitSpinRz = b.spinAnim.startRz + b.spinAnim.delta * su;
          flipLift += Math.sin(sp * Math.PI) * (this.reducedMotion ? 0.05 : 0.16);
        }
      }

      const isInspected = id === this.inspectedCardId;
      const isDemoTableCard =
        !isInspected &&
        !this.inspectedCardId &&
        Boolean(demoScene) &&
        i === orderedTable.length - 1 &&
        !b.flipping &&
        !b.spinAnim;

      let demoShiftX = 0;
      let demoShiftY = 0;
      let demoRxAdd = 0;
      let demoRyAdd = 0;
      let demoRzAdd = 0;
      if (isDemoTableCard) {
        if (demoScene === 'card-flip-double') {
          const t = (demoT % 2.0) / 2.0;
          const flipP = roundTrip(t, 0.08, 0.44, 0.54, 0.90) * demoW;
          const theta = flipP * Math.PI;
          const sinT = Math.sin(theta);
          demoRyAdd = theta;
          flipLift += CARD_W * 0.5 * sinT + 0.02 * sinT;
          const faceSign = card.faceUp ? 1 : -1;
          flipBendX += faceSign * sinT * 0.072;
          flipTwist += faceSign * sinT * 0.052;
          demoRxAdd += sinT * 0.065;
        } else if (demoScene === 'card-reverse-double') {
          const t = (demoT % 2.0) / 2.0;
          const revP = roundTrip(t, 0.08, 0.44, 0.54, 0.90) * demoW;
          demoRzAdd = -revP * Math.PI;
          flipLift += Math.sin(revP * Math.PI) * 0.22;
        } else if (demoScene === 'card-tap-hold') {
          const t = (demoT % 1.7) / 1.7;
          const hopP = roundTrip(t, 0.22, 0.46, 0.56, 0.84) * demoW;
          flipLift += hopP * 0.68;
          demoRxAdd = hopP * 0.26;
        } else if (demoScene === 'card-arrange') {
          const t = (demoT % 2.4) / 2.4;
          const arrP = roundTrip(t, 0.08, 0.46, 0.56, 0.90) * demoW;
          const moveDir = b.tableX > 0.2 ? -1 : 1;
          demoShiftX = moveDir * arrP * 1.55;
          demoShiftY = -arrP * 0.35;
          flipLift += Math.sin(arrP * Math.PI) * 0.46 + arrP * 0.14;
          flipBend -= Math.sin(arrP * Math.PI) * 0.03;
        }
      }

      const targetX = isInspected ? inspectPose.x : b.tableX + flipShiftX + demoShiftX;
      const targetY = isInspected ? inspectPose.y : b.tableY + flipShiftY + demoShiftY;
      b.restZ = restingZ; // where it lies, whatever it is doing right now
      const targetZ = (isInspected ? inspectPose.z : restingZ) + flipLift;
      const targetRx = flipRx + demoRxAdd;
      const targetRy = (card.faceUp ? Math.PI : 0) + demoRyAdd;
      const targetRz = card.tableRotation + readingTurn(card) + demoRzAdd;
      const rotAlpha = b.flipping ? 1 - Math.exp(-26 * safeDt) : alpha;

      b.x = lerp(b.x, targetX, b.flipping ? rotAlpha : alpha);
      b.y = lerp(b.y, targetY, b.flipping ? rotAlpha : alpha);
      b.z = lerp(b.z, targetZ, isInspected ? alpha : rotAlpha);
      if (isInspected) {
        let finalQuat = this.inspectOrbit.quat;
        if (demoScene && !this.inspectOrbit.dragging && !this.inspectOrbit.snap) {
          const tiltRx = inspectPose.rx;
          if (demoScene === 'card-flip-double') {
            const t = (demoT % 2.0) / 2.0;
            const flipP = roundTrip(t, 0.08, 0.44, 0.54, 0.90) * demoW;
            const qDemo = quatFromAxisAngle(0, Math.cos(tiltRx), Math.sin(tiltRx), flipP * Math.PI);
            finalQuat = quatNormalize(quatMultiply(qDemo, finalQuat));
          } else if (demoScene === 'card-reverse-double') {
            const t = (demoT % 2.0) / 2.0;
            const revP = roundTrip(t, 0.08, 0.44, 0.54, 0.90) * demoW;
            const qDemo = quatFromAxisAngle(0, -Math.sin(tiltRx), Math.cos(tiltRx), -revP * Math.PI);
            finalQuat = quatNormalize(quatMultiply(qDemo, finalQuat));
          } else if (demoScene === 'card-spin') {
            const t = (demoT % 2.2) / 2.2;
            const qDemo = quatFromAxisAngle(0, -Math.sin(tiltRx), Math.cos(tiltRx), -t * Math.PI * 2 * demoW);
            finalQuat = quatNormalize(quatMultiply(qDemo, finalQuat));
          }
        }
        b.quat = finalQuat;
        b.bend = lerp(b.bend || 0, 0, alpha);
        b.bendX = lerp(b.bendX || 0, 0, alpha);
        b.twist = lerp(b.twist || 0, 0, alpha);
      } else {
        b.quat = null;
        b.rx = lerp(b.rx, targetRx, rotAlpha);
        if (explicitFlipRy !== null) {
          b.ry = explicitFlipRy;
        } else {
          b.ry = lerpAngle(b.ry, targetRy, rotAlpha);
        }
        if (explicitSpinRz !== null) {
          b.rz = explicitSpinRz;
        } else {
          b.rz = lerpAngle(b.rz, targetRz, alpha);
        }
        if (isRigid) {
          b.bend = 0;
          b.bendX = 0;
          b.twist = 0;
        } else {
          b.bend = lerp(b.bend || 0, flipBend, rotAlpha);
          b.bendX = lerp(b.bendX || 0, flipBendX, rotAlpha);
          b.twist = lerp(b.twist || 0, flipTwist, rotAlpha);
        }
      }
    }
  }

  getAllBodies() {
    return Array.from(this.bodies.values());
  }

  resetBodies() {
    this.viewMode = 'table';
    this.inspectedCardId = null;
    this.inspectLift = 0;
    this.clearCutPreview();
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
      b.spinAnim = null;
      b.quat = null;
      b.bend = 0;
      b.bendX = 0;
      b.twist = 0;
      b.vx = b.vy = b.vz = 0;
      if (this.reducedMotion) {
        this.handLift = 0;
        b.x = this.bounds.deckHomeX + b.jitterX;
        b.y = this.bounds.deckHomeY + b.jitterY;
        b.z = (this.cardT || CARD_T) * 0.5 + i * (this.cardT || CARD_T);
        b.rx = 0;
        b.ry = 0;
        b.rz = b.jitterRz;
      }
    }
  }
}
