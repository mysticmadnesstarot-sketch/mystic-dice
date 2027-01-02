// Runes aren't dealt like cards. They live in a real 3D leather pouch on the table:
// - Drag smoothly to move the pouch anywhere on the table (or up to the top strip to put it away).
// - Hold still or shake back-and-forth to gather a handful (up to 9), then release/flick to spill onto the mat.
// - Drag a cast stone back onto the pouch, or tap Gather to sweep them all back in.
// The pouch itself is rendered in WebGL (rune-bag-prop.js) with the table's exact camera & lighting;
// `.rune-bag` is a transparent projected hit target carrying the accessibility label and count badge.
import { BAGS } from './bags.js';
import { RUNE_BAG, getMouthWorld, getBagWorldCorners } from '../cards/render/rune-bag-prop.js?v=6';

const MAX_HANDFUL = 9;
const KNOT_L = { rest: -0.46, omega: 11.5 };
const KNOT_R = { rest: 0.42, omega: 13.2 };

export function createRuneCast({
  kind = 'elder-futhark',
  state,
  renderer,
  audio,
  onChange,
  obstacles = () => [],
  moveBag = null,
  endMoveBag = null,
  putAwayZone = null,
  activateBag = null,
  setFocus = null,
  mixBag = null,
  isOverlayOpen = () => false,
}) {
  const style = document.createElement('style');
  style.textContent = `
.rune-bag{position:fixed;left:0;top:0;z-index:6;padding:0;border:0;background:none;touch-action:none;cursor:grab;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;will-change:transform}
.rune-bag.is-moving{cursor:grabbing}
.rune-count{position:absolute;z-index:3;right:4%;top:4%;min-width:28px;height:28px;padding:0 7px;box-sizing:border-box;border-radius:999px;background:linear-gradient(155deg,rgba(240,246,255,.26),rgba(31,45,92,.62));border:1px solid rgba(238,245,255,.68);box-shadow:inset 0 1px 0 rgba(255,255,255,.8),0 6px 16px rgba(8,13,30,.42);-webkit-backdrop-filter:blur(16px) saturate(1.7);backdrop-filter:blur(16px) saturate(1.7);color:#f8fbff;font:600 14px/26px var(--font-ui,"DM Sans",system-ui,sans-serif);text-align:center;text-shadow:0 1px 2px rgba(8,13,30,.55);pointer-events:none}
.rune-note{position:fixed;left:0;top:0;z-index:6;display:flex;gap:8px;align-items:center;white-space:nowrap;font:500 12.5px/1.3 var(--font-ui,"DM Sans",system-ui,sans-serif);color:#f8fbff;text-shadow:0 1px 2px rgba(8,13,30,.65);pointer-events:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
.rune-note > span{padding:5px 12px;border-radius:999px;background:linear-gradient(155deg,rgba(240,246,255,.16),rgba(18,26,54,.68));border:1px solid rgba(238,245,255,.32);box-shadow:inset 0 1px 0 rgba(255,255,255,.42),0 4px 14px rgba(8,13,30,.42);-webkit-backdrop-filter:blur(14px) saturate(1.6);backdrop-filter:blur(14px) saturate(1.6)}
.rune-note.is-pulse{animation:runeNotePulse .38s cubic-bezier(.22,1,.36,1)}
@keyframes runeNotePulse{0%{scale:1}40%{scale:1.09}100%{scale:1}}
@media (prefers-reduced-motion: reduce){.rune-note.is-pulse{animation:none}}
.rune-bag[hidden],.rune-note[hidden],.rune-count[hidden],.rune-note [hidden]{display:none}`;
  document.head.append(style);

  const bag = document.createElement('button');
  bag.type = 'button';
  bag.className = 'rune-bag';
  bag.setAttribute('aria-label', `${BAGS[kind].name}. Tap to inspect and pick up, double-tap to mix, slide back and forth to cast, or hold still to move.`);
  bag.innerHTML = '<span class="rune-count" hidden></span>';
  bag.hidden = true;
  const note = document.createElement('div');
  note.className = 'rune-note';
  note.innerHTML = '<span></span>';
  note.hidden = true;
  document.body.append(bag, note);
  const count = bag.querySelector('.rune-count');
  const hint = note.firstElementChild;
  const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const tasselL = { a: KNOT_L.rest, v: 0 };
  const tasselR = { a: KNOT_R.rest, v: 0 };
  // 3D spring dynamics in world units / radians
  const jiggle = {
    lift: 0, vlift: 0,
    bx: 0, vbx: 0,
    by: 0, vby: 0,
    rotZ: 0, vrotZ: 0,
    sq: 0, vsq: 0,
  };
  const tilt = { x: 0, y: 0 };
  let prevBx = 0;
  let prevRotZ = 0;
  let prevVx = 0;
  let bagMotion = null; // { wx, wy, vx, vy }

  // Prevent iOS Safari long-press callout/context menus over the pouch & buttons
  const blockMenu = (e) => e.preventDefault();
  bag.addEventListener('contextmenu', blockMenu);
  note.addEventListener('contextmenu', blockMenu);

  let held = null; // { id, mode, n, t0, x0, y0, dx, dy, wx0, wy0, dwx, dwy, travelPx, lastDirX, lastDirY, dirFlips, trail, holdTimer, tickTimer, parkedTap, startAnchor, shook, lastMoveDir, reversals, lastShakeTickTs }
  let spill = null; // { t, holdDur, returnDur, startWx, startWy, pourDirX, pourDirY }
  let shakeTimers = [];
  let pulseTimer = null;
  const lastBagPos = { x: 0, y: 0, size: 120 };
  const lastBagRect = { left: 0, right: 0, top: 0, bottom: 0 };
  let sweeping = false;
  let pendingTimers = [];
  let pendingTapTimer = null;
  let lastTapTs = 0;
  let gatherTimer = null;
  let lastFrameTs = performance.now();
  const vibrate = (ms) => { try { navigator.vibrate?.(ms); } catch {} };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function clearPendingCast() {
    for (const id of pendingTimers) clearTimeout(id);
    pendingTimers = [];
  }

  function clearPendingTap() {
    if (pendingTapTimer) {
      clearTimeout(pendingTapTimer);
      pendingTapTimer = null;
    }
  }

  function clearShakeTimers() {
    for (const id of shakeTimers) clearTimeout(id);
    shakeTimers = [];
  }

  function pulseNote() {
    clearTimeout(pulseTimer);
    note.classList.remove('is-pulse');
    void note.offsetWidth;
    note.classList.add('is-pulse');
    pulseTimer = setTimeout(() => note.classList.remove('is-pulse'), 390);
  }

  function impulseTassels(dl, dr) {
    if (reduceMotion()) return;
    tasselL.v = clamp(tasselL.v + dl, -14, 14);
    tasselR.v = clamp(tasselR.v + dr, -14, 14);
  }

  function jostle() {
    if (!reduceMotion()) {
      const side = Math.random() < 0.5 ? -1 : 1;
      jiggle.vbx += side * (0.42 + Math.random() * 0.16);
      jiggle.vlift += 0.28 + Math.random() * 0.08;
      jiggle.vrotZ += side * (0.95 + Math.random() * 0.30);
      jiggle.vsq += 0.20;
    }
    impulseTassels(-3.6 - Math.random() * 1.8, 3.8 + Math.random() * 1.9);
  }

  function poke() {
    const entry = activeRunesEntry();
    if (!entry) return;
    if (entry.model.deckIds.length > 0) {
      jostle();
      audio.playStoneClick ? audio.playStoneClick(1.0) : audio.playCardLand(false);
    } else {
      audio.playBagSet ? audio.playBagSet() : audio.playDeckPickOrSet?.(false);
    }
    pulseNote();
  }

  function catchStone() {
    if (!reduceMotion()) {
      jiggle.vsq += 0.18;
    }
    impulseTassels(-2.1, 2.4);
  }

  function shakeBag() {
    const entry = activeRunesEntry();
    if (!entry || entry.isParked || !entry.model.deckIds.length) return;
    clearShakeTimers();
    for (let i = 0; i < 3; i++) {
      const tid = setTimeout(() => {
        shakeTimers = shakeTimers.filter((id) => id !== tid);
        if (!reduceMotion()) {
          const side = i % 2 === 0 ? -1 : 1;
          jiggle.vbx += side * 0.64;
          jiggle.vlift += 0.36;
          jiggle.vrotZ += side * 1.45;
          jiggle.vsq += 0.24;
        }
        impulseTassels(i % 2 === 0 ? -5.0 : 3.8, i % 2 === 0 ? 3.8 : -5.0);
        if (audio.playStoneRattle) audio.playStoneRattle(0.9, 2 + (i === 1 ? 1 : 0));
        else if (audio.playStoneClick) audio.playStoneClick(0.95 + i * 0.06);
      }, i * 110);
      shakeTimers.push(tid);
    }
    vibrate(14);
  }

  // Use the canvas rect rather than raw window.inner* so iOS Safari's dynamic chrome never shifts coordinates.
  const onTable = (x, y, z = 0.05) => renderer.screenToTable(x, y, z);
  function view() {
    const r = renderer.canvas.getBoundingClientRect();
    const w = r.width || window.innerWidth;
    const h = r.height || window.innerHeight;
    return { left: r.left, top: r.top, w, h };
  }

  function activeRunesEntry() {
    const s = state();
    if (s.active && s.model?.manifest?.id === kind) return { model: s.model, sim: s.sim, isParked: false };
    if (s.parkedRunes) return { model: s.parkedRunes.model, sim: s.parkedRunes.sim, isParked: true };
    return null;
  }

  function releaseVelocity(trail, x, y, now) {
    let ref = trail[0];
    for (let i = trail.length - 1; i >= 0; i--) {
      const p = trail[i];
      if (now - p.t >= 12 || Math.hypot(x - p.x, y - p.y) >= 4) {
        ref = p;
        break;
      }
    }
    for (let i = 0; i < trail.length; i++) {
      if (now - trail[i].t <= 95 && now - trail[i].t >= 14) {
        ref = trail[i];
        break;
      }
    }
    const dt = Math.max(16, now - ref.t);
    const vx = (x - ref.x) / dt;
    const vy = (y - ref.y) / dt;
    return { vx, vy, speed: Math.hypot(vx, vy) };
  }

  function smartSpillAim(bagScreenX, bagScreenY, size, v) {
    const aimX = bagScreenX < v.left + v.w * 0.5
      ? clamp(bagScreenX + size * 1.25, v.left + 80, v.left + v.w - 80)
      : clamp(bagScreenX - size * 1.25, v.left + 80, v.left + v.w - 80);
    const aimY = bagScreenY < v.top + v.h * 0.5
      ? clamp(bagScreenY + size * 1.1, v.top + v.h * 0.30, v.top + v.h * 0.72)
      : clamp(bagScreenY - size * 0.9, v.top + v.h * 0.24, v.top + v.h * 0.68);
    return { x: aimX, y: aimY };
  }

  function cast(n, clientX, clientY, speed, vx = 0, releaseWx = 0, releaseWy = 0) {
    const entry = activeRunesEntry();
    if (!entry || entry.isParked) return;
    const { model, sim } = entry;
    if (n <= 0 || !model.deckIds.length) return;
    const stone = sim.cardSize();
    const v = view();
    const obs = obstacles() || [];
    const bagAnchor = sim.getDeckAnchor();
    const bagWx = bagAnchor.x + releaseWx;
    const bagWy = bagAnchor.y + releaseWy;
    const allObs = [...obs, { x: bagAnchor.x, y: bagAnchor.y, r: RUNE_BAG.r + stone.w * 0.65 }];

    const mid = renderer.projectWorldToScreen(bagWx, bagWy, 0.72);
    const size = lastBagPos.size || 120;
    let aimScreenX = clientX;
    let aimScreenY = clientY;
    if (Math.hypot(aimScreenX - mid.x, aimScreenY - mid.y) < 42) {
      const smart = smartSpillAim(mid.x, mid.y, size, v);
      aimScreenX = smart.x;
      aimScreenY = smart.y;
    }

    const xA = onTable(v.left + 44, v.top + v.h * 0.5).x;
    const xB = onTable(v.left + v.w - 44, v.top + v.h * 0.5).x;
    const yA = onTable(v.left + v.w * 0.5, v.top + v.h * 0.80).y;
    const yB = onTable(v.left + v.w * 0.5, v.top + v.h * 0.16).y;
    const inX = [Math.min(xA, xB), Math.max(xA, xB)];
    const inY = [Math.min(yA, yB), Math.max(yA, yB)];
    const aim = onTable(aimScreenX, aimScreenY);
    const at = { x: clamp(aim.x, ...inX), y: clamp(aim.y, ...inY) };

    const pdx = at.x - bagWx;
    const pdy = at.y - bagWy;
    const pLen = Math.hypot(pdx, pdy);
    const pourDirX = pLen > 0.05 ? pdx / pLen : (bagWx <= 0 ? 1 : -1);
    const pourDirY = pLen > 0.05 ? pdy / pLen : (bagWy >= 0 ? -0.35 : 0.35);
    const pNorm = Math.hypot(pourDirX, pourDirY) || 1;
    const ux = pourDirX / pNorm;
    const uy = pourDirY / pNorm;

    // Spawn stones straight out of the tipped 3D pouch mouth
    const from = getMouthWorld({
      x: bagWx,
      y: bagWy,
      liftZ: 0,
      pourDirX: ux,
      pourDirY: uy,
      pourAmt: 1,
    });

    const minClear = Math.hypot(stone.w, stone.h) * 1.02;
    const spread = Math.max(stone.w * (1.15 + 0.78 * Math.sqrt(n)), minClear * 0.72 * Math.sqrt(n)) * (1 + Math.min(1, speed / 2.0) * 0.65);
    const taken = model.tableIds.map((id) => sim.bodies.get(id)).filter(Boolean).map((b) => ({ x: b.tableX, y: b.tableY }));
    const ids = model.deckIds;
    for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
    const countToCast = Math.min(n, ids.length);
    const spots = [];
    for (let k = 0; k < countToCast; k++) {
      let best = null;
      for (let t = 0; t < 56; t++) {
        const r = spread * Math.sqrt(Math.random());
        const a = Math.random() * Math.PI * 2;
        const p = { x: clamp(at.x + r * Math.cos(a), ...inX), y: clamp(at.y + r * Math.sin(a), ...inY) };
        const stoneGap = taken.reduce((m, q) => Math.min(m, Math.hypot(p.x - q.x, p.y - q.y)), 99);
        const obsGap = allObs.reduce((m, o) => Math.min(m, Math.hypot(p.x - o.x, p.y - o.y) - (o.r + stone.w * 0.55)), 99);
        const score = obsGap < 0 ? obsGap * 10 - 10 : Math.min(stoneGap, obsGap + stone.w * 0.35);
        if (!best || score > best.score) best = { ...p, score, stoneGap, obsGap };
        if (stoneGap > minClear && obsGap > 0.15) break;
      }
      taken.push(best);
      spots.push(best);
    }
    spots.sort((a, b) => (Math.hypot(a.x - from.x, a.y - from.y) + (Math.random() - 0.5) * 0.35) - (Math.hypot(b.x - from.x, b.y - from.y) + (Math.random() - 0.5) * 0.35));
    const headStart = reduceMotion() ? 0 : 60;
    for (let k = 0; k < spots.length; k++) {
      const target = spots[k];
      const tid = setTimeout(() => {
        pendingTimers = pendingTimers.filter((id) => id !== tid);
        const cur = activeRunesEntry();
        if (!cur || cur.model !== model) return;
        const card = model.throwTopCard({ faceUp: Math.random() < 0.55 });
        if (!card) return;
        cur.sim.castStone(card.id, {
          from,
          to: target,
          rz: Math.random() * Math.PI * 2,
          onLand: (bounce) => audio.playStoneLand ? audio.playStoneLand(bounce > 0) : audio.playCardLand(bounce > 0),
        });
        onChange();
      }, headStart + k * 36);
      pendingTimers.push(tid);
    }
    vibrate(20);
    if (!reduceMotion()) {
      spill = {
        t: 0,
        holdDur: Math.min(0.48, 0.22 + countToCast * 0.036),
        returnDur: 0.36,
        startWx: releaseWx,
        startWy: releaseWy,
        pourDirX: ux,
        pourDirY: uy,
      };
      jiggle.vrotZ += clamp(vx * 1.1, -1.35, 1.35);
      jiggle.vlift += 0.28;
      jiggle.vsq -= 0.18;
    }
    const whip = clamp(vx !== 0 ? -vx * 6.5 : -ux * 4.2, -9.5, 9.5);
    impulseTassels(whip - 2.2, whip + 2.8);
    if (audio.playStoneRattle) audio.playStoneRattle(1.0, Math.min(4, Math.max(2, countToCast)));
    else audio.playCardThrow();
  }

  function armGatherSettle(h) {
    clearTimeout(h.settleTimer);
    h.settleTimer = setTimeout(() => {
      h.settleTimer = null;
      if (held !== h || h.mode !== 'gather' || h.settled) return;
      h.settled = true;
      h.n = 0;
      count.hidden = true;
      bag.classList.add('is-moving');
      if (!reduceMotion()) {
        jiggle.vsq += 0.12;
      }
      audio.playBagSet?.();
    }, 580);
  }

  function startGather(h, initialCount = 1) {
    if (!h || h.mode !== 'pending') return;
    const entry = activeRunesEntry();
    if (!entry || entry.isParked || !entry.model.deckIds.length) return;
    clearPendingTap();
    lastTapTs = 0;
    const now = performance.now();
    h.mode = 'gather';
    h.settled = false;
    h.overPutAway = Boolean(putAwayZone?.(true, h.y0 + h.dy));
    h.lastMotionTs = now;
    h.shakeTravel = 0;
    h.n = Math.min(initialCount, MAX_HANDFUL, entry.model.deckIds.length);
    h.lastShakeTickTs = now;
    jostle();
    count.textContent = String(h.n);
    count.hidden = h.overPutAway;
    if (audio.playStoneRattle) audio.playStoneRattle(0.8, 2 + (h.n > 3 ? 1 : 0));
    else if (audio.playStoneClick) audio.playStoneClick(0.95);
    else audio.playCardLand(false);
    vibrate(8);
    armGatherSettle(h);
  }

  function startMove(h) {
    if (!h || h.mode === 'move') return;
    clearPendingTap();
    lastTapTs = 0;
    clearTimeout(h.holdTimer);
    clearTimeout(h.settleTimer);
    clearInterval(h.tickTimer);
    h.holdTimer = null;
    h.settleTimer = null;
    h.tickTimer = null;
    h.mode = 'move';
    bag.classList.add('is-moving');
    count.hidden = true;
    putAwayZone?.(true, h.y0 + h.dy);
    audio.playDeckPickOrSet?.(true);
    vibrate(14);
    if (h.parkedTap) activateBag?.();
  }

  function drop() {
    spill = null;
    clearPendingTap();
    if (!held) return;
    clearTimeout(held.holdTimer);
    clearTimeout(held.settleTimer);
    clearInterval(held.tickTimer);
    if (held.mode === 'move') endMoveBag?.(held.x0 + held.dx, held.y0 + held.dy, true);
    putAwayZone?.(false);
    held = null;
    bag.classList.remove('is-moving');
    count.hidden = true;
  }

  function sweepBack() {
    const entry = activeRunesEntry();
    if (!entry || sweeping) return;
    clearPendingCast();
    sweeping = true;
    clearTimeout(gatherTimer);
    const { model, sim } = entry;
    const home = sim.getDeckAnchor();
    for (const id of model.tableIds) { const b = sim.bodies.get(id); if (b) { b.tableX = home.x; b.tableY = home.y; } }
    if (!reduceMotion()) {
      jiggle.vsq += 0.22;
    }
    impulseTassels(-3.6, 4.1);
    if (audio.playStoneRattle) audio.playStoneRattle(0.85, 3);
    else audio.playCardThrow();
    gatherTimer = setTimeout(() => {
      gatherTimer = null;
      sweeping = false;
      const cur = activeRunesEntry();
      if (!cur || cur.model !== model) return;
      model.gatherAllToDeck();
      onChange();
    }, 360);
  }

  bag.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const entry = activeRunesEntry();
    if (!entry || held || sweeping) return;
    e.preventDefault();
    spill = null;
    clearShakeTimers();
    audio.unlock?.();
    try { bag.setPointerCapture(e.pointerId); } catch {}
    const now = performance.now();
    const w0 = onTable(e.clientX, e.clientY, 0.72);
    const h = held = {
      id: e.pointerId,
      mode: 'pending',
      parkedTap: entry.isParked,
      startAnchor: { ...entry.sim.getDeckAnchor() },
      shook: false,
      lastMoveDir: null,
      reversals: [],
      n: 1,
      t0: now,
      x0: e.clientX,
      y0: e.clientY,
      dx: 0,
      dy: 0,
      wx0: w0.x,
      wy0: w0.y,
      dwx: 0,
      dwy: 0,
      travelPx: 0,
      lastDirX: 0,
      lastDirY: 0,
      dirFlips: 0,
      trail: [{ x: e.clientX, y: e.clientY, t: now }],
      holdTimer: null,
      settleTimer: null,
      tickTimer: null,
      settled: false,
      lastMotionTs: now,
      shakeTravel: 0,
      startBottom: lastBagRect.bottom,
    };
    // Card-onboarding parity: hold still to pick up and carry the resting sack across the table
    if (!entry.sim.isInHand) {
      h.holdTimer = setTimeout(() => {
        if (held === h && h.mode === 'pending') startMove(h);
      }, 380);
    }
  });

  bag.addEventListener('pointermove', (e) => {
    if (held?.id !== e.pointerId) return;
    const h = held;
    const prevPt = h.trail[h.trail.length - 1];
    h.dx = e.clientX - h.x0;
    h.dy = e.clientY - h.y0;
    const wNow = onTable(e.clientX, e.clientY, 0.72);
    h.dwx = clamp(wNow.x - h.wx0, -6.5, 6.5);
    h.dwy = clamp(wNow.y - h.wy0, -6.5, 6.5);
    const now = performance.now();
    const stepDx = prevPt ? e.clientX - prevPt.x : 0;
    const stepDy = prevPt ? e.clientY - prevPt.y : 0;
    const stepLen = Math.hypot(stepDx, stepDy);
    h.travelPx += stepLen;
    h.trail.push({ x: e.clientX, y: e.clientY, t: now });
    while (h.trail.length > 2 && now - h.trail[0].t > 120) h.trail.shift();
    const dist = Math.hypot(h.dx, h.dy);
    const { vx, speed } = releaseVelocity(h.trail, e.clientX, e.clientY, now);

    // Once the reader begins moving, cancel hold-to-move (matches card deck gesture-controller.js)
    if (h.mode === 'pending' && (dist > 12 || h.travelPx > 16)) {
      if (h.holdTimer) { clearTimeout(h.holdTimer); h.holdTimer = null; }
      clearPendingTap();
      lastTapTs = 0;
    }

    // Track reversals both by vector dot product and axis sign flips
    let shookAccent = false;
    let reversedThisStep = false;
    if (Math.abs(stepDx) > 6) {
      const dirX = Math.sign(stepDx);
      if (h.lastDirX !== 0 && dirX !== h.lastDirX) {
        h.dirFlips += 1;
        reversedThisStep = true;
      }
      h.lastDirX = dirX;
    }
    if (Math.abs(stepDy) > 5) {
      const dirY = Math.sign(stepDy);
      if (h.lastDirY !== 0 && dirY !== h.lastDirY) {
        h.dirFlips += 1;
        reversedThisStep = true;
      }
      h.lastDirY = dirY;
    }
    if (prevPt && stepLen >= 6) {
      const ux = stepDx / stepLen;
      const uy = stepDy / stepLen;
      if (h.lastMoveDir && ux * h.lastMoveDir.x + uy * h.lastMoveDir.y < -0.35) {
        reversedThisStep = true;
      }
      h.lastMoveDir = { x: ux, y: uy };
      if (reversedThisStep) {
        h.reversals.push(now);
        while (h.reversals.length && now - h.reversals[0] > 550) h.reversals.shift();
        if (h.mode === 'gather' && !reduceMotion()) {
          h.shook = true;
          jiggle.vsq += clamp(speed * 0.22, 0.12, 0.24);
          impulseTassels(-ux * 2.2 - 1.2, -ux * 2.2 + 1.2);
        }
      }
    }

    // Active motion-driven shaking: stopping clears the count so releasing sets the sack down cleanly
    if (h.mode === 'gather') {
      h.overPutAway = Boolean(putAwayZone?.(true, e.clientY));
      if (h.overPutAway) {
        count.hidden = true;
      } else {
        const curShake = activeRunesEntry();
        h.shakeTravel = (h.shakeTravel || 0) + stepLen;
        if (reversedThisStep || (stepLen >= 4 && speed >= 0.14)) {
          h.lastMotionTs = now;
          armGatherSettle(h);
          if (h.settled && (reversedThisStep && speed >= 0.20) && curShake && !curShake.isParked && curShake.model.deckIds.length) {
            h.settled = false;
            h.n = 1;
            h.shakeTravel = 0;
            h.lastShakeTickTs = now;
            bag.classList.remove('is-moving');
            count.textContent = '1';
            count.hidden = false;
            jostle();
            shookAccent = true;
            vibrate(8);
          } else if (!h.settled && curShake && !curShake.isParked && h.n < Math.min(MAX_HANDFUL, curShake.model.deckIds.length)) {
            const revInc = reversedThisStep && speed >= 0.20 && now - (h.lastShakeTickTs || 0) >= 170;
            const sustainedInc = h.shakeTravel >= 72 && speed >= 0.24 && now - (h.lastShakeTickTs || 0) >= 260;
            if (revInc || sustainedInc) {
              h.n += 1;
              h.shakeTravel = 0;
              h.lastShakeTickTs = now;
              count.textContent = String(h.n);
              shookAccent = true;
              vibrate(8);
            }
          }
        }
        if (!h.settled && h.n > 0) count.hidden = false;
      }
    }

    const cur = activeRunesEntry();
    if (h.mode === 'pending') {
      const hasStones = !h.parkedTap && Boolean(cur?.model.deckIds.length);
      const isRubbing = hasStones && (((h.reversals.length >= 1 || h.dirFlips >= 1) && h.travelPx > 16) || (speed >= 0.65 && dist >= 16 && !(h.dy > 0 && Math.abs(h.dy) > Math.abs(h.dx) * 1.15)));
      if (isRubbing) {
        h.shook = true;
        startGather(h, 1);
      } else if (h.reversals.length === 0 && h.dirFlips === 0 && h.dy < -46 && Math.abs(h.dy) > Math.abs(h.dx) * 1.35) {
        // Straight upward drag toward the top drawer puts the sack away (deck-to-drawer parity)
        startMove(h);
        moveBag?.(e.clientX, e.clientY);
        return;
      } else if (hasStones && h.reversals.length === 0 && h.dirFlips === 0 && h.dy > 52 && Math.abs(h.dy) > Math.abs(h.dx) * 1.15 && h.startBottom > 0 && e.clientY > h.startBottom + 8) {
        // Straight pull down off the sack spills 1 stone onto the mat (card downward draw parity)
        clearTimeout(h.holdTimer);
        clearTimeout(h.settleTimer);
        clearInterval(h.tickTimer);
        held = null;
        bag.classList.remove('is-moving');
        count.hidden = true;
        putAwayZone?.(false);
        try { bag.releasePointerCapture?.(e.pointerId); } catch {}
        cast(1, e.clientX, e.clientY, Math.max(0.45, speed), vx, 0, 0);
        return;
      }
    }

    // Safety valve: if they held slightly too long and entered move, shaking back & forth switches to gather
    if (h.mode === 'move' && !h.parkedTap && h.reversals.length >= 2 && speed >= 0.24 && e.clientY > 110 && cur?.model.deckIds.length) {
      cur.sim.setDeckHome(h.startAnchor.x, h.startAnchor.y, true);
      h.mode = 'pending';
      h.shook = true;
      startGather(h, 2);
    }

    if (h.mode === 'move') moveBag?.(e.clientX, e.clientY);
    if ((h.mode === 'move' || h.mode === 'gather') && !h.parkedTap) {
      if (cur && cur.model.deckIds.length > 1) {
        if (h.mode === 'gather' && h.settled && !shookAccent) {
          if (speed > 0.24) audio.playBagShake?.(Math.min(1, speed / 1.0) * 0.45);
        } else if (shookAccent || speed > 0.10) {
          const shakeInt = shookAccent ? Math.min(1, Math.max(0.7, speed / 0.85)) : Math.min(1, speed / 1.0);
          audio.playBagShake?.(shakeInt);
        }
      }
    }
  });

  bag.addEventListener('pointerup', (e) => {
    if (held?.id !== e.pointerId) return;
    const h = held;
    const now = performance.now();
    const { vx, vy, speed } = releaseVelocity(h.trail, e.clientX, e.clientY, now);
    const releaseWx = h.dwx || 0;
    const releaseWy = h.dwy || 0;
    clearTimeout(h.holdTimer);
    clearTimeout(h.settleTimer);
    clearInterval(h.tickTimer);
    held = null;
    bag.classList.remove('is-moving');
    count.hidden = true;

    if (h.mode === 'move') {
      endMoveBag?.(e.clientX, e.clientY, false);
      if (!reduceMotion()) {
        jiggle.vsq += 0.14;
        impulseTassels(-0.8, 0.9);
      }
      audio.playBagSet ? audio.playBagSet() : audio.playDeckPickOrSet?.(false);
      return;
    }
    if (h.mode === 'pending') {
      if (h.parkedTap) {
        clearPendingTap();
        lastTapTs = 0;
        activateBag?.();
        return;
      }
      if (now - lastTapTs < 280) {
        // Double-tap / double-click shakes & mixes the rune sack (bridge-shuffle parity)
        clearPendingTap();
        lastTapTs = 0;
        if (mixBag) mixBag();
        else shakeBag();
      } else {
        lastTapTs = now;
        clearPendingTap();
        pendingTapTimer = setTimeout(() => {
          pendingTapTimer = null;
          const cur = activeRunesEntry();
          if (!cur || cur.isParked) return;
          if (!cur.sim.isInHand) {
            if (setFocus) setFocus('in-hand');
            else poke();
          } else {
            poke();
          }
        }, 280);
      }
      return;
    }
    const v = view();
    const curForCast = activeRunesEntry();
    const wasInHand = Boolean(curForCast && !curForCast.isParked && curForCast.sim.isInHand);
    const inPutAway = Boolean(putAwayZone?.(true, e.clientY));
    if (inPutAway) {
      if (wasInHand) setFocus?.('table');
      endMoveBag?.(e.clientX, e.clientY, false);
      audio.playBagSet ? audio.playBagSet() : audio.playDeckPickOrSet?.(false);
      return;
    }
    putAwayZone?.(false);
    // If shaking stopped before release, clear the cast and set the sack down where it is held
    if (h.settled || h.n <= 0 || (now - (h.lastMotionTs || h.t0) > 520 && speed < 0.22)) {
      if (wasInHand) {
        if (Math.hypot(e.clientX - h.x0, e.clientY - h.y0) >= 28 || Math.hypot(releaseWx, releaseWy) >= 0.35) {
          endMoveBag?.(e.clientX, e.clientY, false);
        }
        setFocus?.('table');
      } else {
        const curHome = curForCast?.sim?.getDeckAnchor?.();
        if (curHome && (Math.abs(releaseWx) > 0.01 || Math.abs(releaseWy) > 0.01)) {
          endMoveBag?.(
            e.clientX,
            e.clientY,
            false,
            { x: curHome.x + releaseWx, y: curHome.y + releaseWy },
          );
        }
        audio.playBagSet ? audio.playBagSet() : audio.playDeckPickOrSet?.(false);
      }
      if (!reduceMotion()) {
        jiggle.vsq += 0.14;
        impulseTassels(-0.6, 0.7);
      }
      return;
    }
    const bagScreenX = lastBagPos.x || e.clientX;
    const bagScreenY = lastBagPos.y || e.clientY;
    let x;
    let y;
    if (speed >= 0.45) {
      x = bagScreenX + vx * 165;
      y = bagScreenY + vy * 165;
    } else {
      const smart = smartSpillAim(bagScreenX, bagScreenY, lastBagPos.size || 120, v);
      x = smart.x;
      y = smart.y;
    }
    if (wasInHand) setFocus?.('table');
    cast(h.n, x, y, speed, vx, releaseWx, releaseWy);
  });

  bag.addEventListener('pointercancel', drop);

  // Keyboard accessibility: Enter or Space casts three
  bag.addEventListener('click', (e) => {
    if (e.detail !== 0 || sweeping) return;
    const entry = activeRunesEntry();
    if (!entry) return;
    if (entry.isParked) { activateBag?.(); return; }
    const v = view();
    cast(Math.min(3, entry.model.deckIds.length), v.left + v.w / 2, v.top + v.h * 0.45, 0.55);
  });

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTs) / 1000));
    lastFrameTs = now;
    const entry = activeRunesEntry();
    const s = state();
    const overlay = Boolean(isOverlayOpen());
    const onTable3D = Boolean(
      entry &&
      (entry.isParked || (renderer.deckVisible && !entry.sim.isInspectingCard))
    );
    const isInHand = Boolean(entry && !entry.isParked && entry.sim.isInHand);
    const uiLive = onTable3D && !overlay;

    bag.hidden = !uiLive;
    if (!uiLive) note.hidden = true;
    if (!onTable3D) {
      spill = null;
      bagMotion = null;
      prevBx = prevRotZ = prevVx = 0;
      jiggle.vlift = jiggle.vbx = jiggle.vby = jiggle.vrotZ = jiggle.vsq = 0;
      tilt.x = 0; tilt.y = 0;
      renderer.setRuneBag?.(null, kind);
      return drop();
    }
    if (!uiLive && held) drop();

    let spillWx = 0;
    let spillWy = 0;
    let spillPour = 0;
    let pourDirX = 1;
    let pourDirY = 0;
    let spillSq = 0;
    if (!held && spill) {
      spill.t += dt;
      pourDirX = spill.pourDirX;
      pourDirY = spill.pourDirY;
      if (spill.t < spill.holdDur) {
        const u = clamp(spill.t / 0.14, 0, 1);
        const ease = 1 - Math.pow(1 - u, 3);
        spillWx = spill.startWx * (1 - ease * 0.25) + pourDirX * 0.12 * ease;
        spillWy = spill.startWy * (1 - ease * 0.25) + pourDirY * 0.12 * ease;
        spillPour = ease;
        spillSq = -0.028 * ease;
      } else if (spill.t < spill.holdDur + spill.returnDur) {
        const u = clamp((spill.t - spill.holdDur) / spill.returnDur, 0, 1);
        const ease = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
        const k = 1 - ease;
        spillWx = (spill.startWx * 0.75 + pourDirX * 0.12) * k;
        spillWy = (spill.startWy * 0.75 + pourDirY * 0.12) * k;
        spillPour = k;
        spillSq = -0.028 * k;
      } else {
        spill = null;
        if (!reduceMotion()) {
          jiggle.vsq += 0.14;
        }
      }
    }

    const { sim } = entry;
    const home = sim.getDeckAnchor();
    const ox = held ? (held.mode === 'gather' ? (held.dwx || 0) : 0) : spillWx;
    const oy = held ? (held.mode === 'gather' ? (held.dwy || 0) : 0) : spillWy;
    const bagWx = home.x + ox;
    const bagWy = home.y + oy;

    if (!bagMotion) bagMotion = { wx: bagWx, wy: bagWy, vx: 0, vy: 0 };
    const instVx = clamp((bagWx - bagMotion.wx) / dt, -18, 18);
    const instVy = clamp((bagWy - bagMotion.wy) / dt, -18, 18);
    const ax = clamp((instVx - bagMotion.vx) / dt, -140, 140);
    const ay = clamp((instVy - bagMotion.vy) / dt, -140, 140);
    bagMotion.wx = bagWx;
    bagMotion.wy = bagWy;
    bagMotion.vx = bagMotion.vx * 0.55 + instVx * 0.45;
    bagMotion.vy = bagMotion.vy * 0.55 + instVy * 0.45;

    let totalSq = 0;
    if (reduceMotion()) {
      tasselL.a = KNOT_L.rest; tasselL.v = 0;
      tasselR.a = KNOT_R.rest; tasselR.v = 0;
      jiggle.lift = held ? 0.14 : 0;
      jiggle.bx = jiggle.by = jiggle.rotZ = jiggle.sq = 0;
      jiggle.vlift = jiggle.vbx = jiggle.vby = jiggle.vrotZ = jiggle.vsq = 0;
      tilt.x = 0; tilt.y = 0;
    } else {
      // Weighty critically/heavily damped settling: stone-filled sack lands dead-solid, light tassels finish swinging
      const kLift = 16 * 16;
      const zLift = 32; // ζ = 1.0 (critically damped, zero rebound)
      const kSq = 18 * 18;
      const zSq = 34; // ζ ≈ 0.94 (single subtle thud settle, zero jello ringing)
      const kBelly = 18 * 18;
      const zBelly = 24; // ζ ≈ 0.67
      const kRot = 15 * 15;
      const zRot = 20; // ζ ≈ 0.67
      const activeMode = held?.mode === 'gather' || held?.mode === 'move';
      const driveScale = held?.mode === 'gather' ? 1.0 : (held?.mode === 'move' ? 0.45 : 0);
      const targetLift = held?.mode === 'move' ? 0.28 : (held?.mode === 'gather' ? 0.22 : 0);

      if (activeMode) {
        jiggle.vbx += clamp(-ax * 0.042 * driveScale, -3.8, 3.8) * dt;
        jiggle.vby += clamp(-ay * 0.042 * driveScale, -3.8, 3.8) * dt;
        jiggle.vrotZ += clamp(ax * 0.095 * driveScale, -7.2, 7.2) * dt;
        jiggle.vsq += clamp(-ay * 0.004 * driveScale, -1.2, 1.2) * dt;
      }

      // Smooth velocity tilt: right-hand rule around X (+rx leans neck toward -Y viewer) & Y (+ry leans toward +X)
      const txTilt = held ? clamp(bagMotion.vy * 0.030, -0.22, 0.22) : 0;
      const tyTilt = held ? clamp(-bagMotion.vx * 0.030, -0.22, 0.22) : 0;
      const tLerp = 1 - Math.exp(-14 * dt);
      tilt.x += (txTilt - tilt.x) * tLerp;
      tilt.y += (tyTilt - tilt.y) * tLerp;

      jiggle.vlift += (-kLift * (jiggle.lift - targetLift) - zLift * jiggle.vlift) * dt;
      jiggle.lift += jiggle.vlift * dt;
      if (jiggle.lift <= 0 && targetLift <= 0) {
        jiggle.lift = 0;
        if (jiggle.vlift < 0) jiggle.vlift = 0;
      }
      jiggle.lift = clamp(jiggle.lift, 0, 0.55);

      jiggle.vbx += (-kBelly * jiggle.bx - zBelly * jiggle.vbx) * dt;
      jiggle.vby += (-kBelly * jiggle.by - zBelly * jiggle.vby) * dt;
      jiggle.vrotZ += (-kRot * jiggle.rotZ - zRot * jiggle.vrotZ) * dt;
      jiggle.vsq += (-kSq * jiggle.sq - zSq * jiggle.vsq) * dt;

      jiggle.bx = clamp(jiggle.bx + jiggle.vbx * dt, -0.09, 0.09);
      jiggle.by = clamp(jiggle.by + jiggle.vby * dt, -0.09, 0.09);
      jiggle.rotZ = clamp(jiggle.rotZ + jiggle.vrotZ * dt, -0.24, 0.24);
      jiggle.sq = clamp(jiggle.sq + jiggle.vsq * dt, -0.028, 0.028);
      totalSq = clamp(jiggle.sq + spillSq, -0.036, 0.036);

      // Couple pouch body motion directly into the 2-pendulum 3D tassels
      const bvx = clamp((jiggle.bx - prevBx) / dt, -10, 10);
      const bax = clamp((bvx - prevVx) / dt, -120, 120);
      const rzDelta = clamp(jiggle.rotZ - prevRotZ, -0.35, 0.35);
      prevBx = jiggle.bx;
      prevVx = bvx;
      prevRotZ = jiggle.rotZ;

      const zeta = 4.2;
      const gravityComp = clamp(-(spillPour * pourDirX * 0.95) - jiggle.rotZ * 0.85, -1.65, 1.65);
      for (const [st, cfg] of [[tasselL, KNOT_L], [tasselR, KNOT_R]]) {
        const rest = cfg.rest + gravityComp;
        const drive = (-(ax + bax * 0.85) * Math.cos(st.a) - ay * Math.sin(st.a)) * 0.36 - (rzDelta / dt) * 0.55;
        const acc = -(cfg.omega * cfg.omega) * (st.a - rest) - zeta * st.v + drive;
        st.v = clamp(st.v + acc * dt, -16, 16);
        st.a = clamp(st.a + st.v * dt, rest - 1.15, rest + 1.15);
      }
    }

    // Blend smoothly toward the foreground focused position when picked up (matches deck in-hand view)
    const rawHl = !entry.isParked ? clamp(sim.handLift || 0, 0, 1) : 0;
    const hl = rawHl * rawHl * (3 - 2 * rawHl);
    const hp = hl > 0.001 ? sim.getInHandPose?.() : null;
    const baseZ = Math.max(0, jiggle.lift);
    const gatherOx = held?.mode === 'gather' ? (held.dwx || 0) : spillWx;
    const gatherOy = held?.mode === 'gather' ? (held.dwy || 0) : spillWy;
    const focusX = hp ? (hp.x - 0.08 + gatherOx) : bagWx;
    const focusY = hp ? (hp.y + 0.16 + gatherOy) : bagWy;
    const focusZ = hp ? Math.max(1.4, hp.z - 0.65) : baseZ;
    const renderX = bagWx + (focusX - bagWx) * hl;
    const renderY = bagWy + (focusY - bagWy) * hl;
    const renderZ = baseZ + (focusZ - baseZ) * hl;
    // Slight forward lean (~-35.5 deg around X) so the front Othala face & tassels read cleanly while revealing the gathered top rim
    const focusTiltX = -0.62 * hl;
    const shadowFade = Math.max(0, 1 - hl * 1.15);

    const bagState = {
      kind,
      visible: true,
      x: renderX,
      y: renderY,
      liftZ: renderZ,
      tiltX: tilt.x + focusTiltX,
      tiltY: tilt.y,
      rotZ: jiggle.rotZ,
      bellyX: jiggle.bx,
      bellyY: jiggle.by,
      sq: totalSq,
      pourDirX,
      pourDirY,
      pourAmt: spillPour,
      shadowFade,
      tasselL: { a: tasselL.a, v: tasselL.v },
      tasselR: { a: tasselR.a, v: tasselR.v },
    };
    renderer.setRuneBag?.(bagState, kind);

    // Project the transformed 3D pouch bounding box to align the hit target & hint pill
    const wb = getBagWorldCorners(bagState);
    const corners = wb.corners.map((p) => renderer.projectWorldToScreen(p.x, p.y, p.z));
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const c of corners) {
      if (c.x < minX) minX = c.x;
      if (c.x > maxX) maxX = c.x;
      if (c.y < minY) minY = c.y;
      if (c.y > maxY) maxY = c.y;
    }
    const mid = renderer.projectWorldToScreen(wb.center.x, wb.center.y, wb.center.z);
    const bw = Math.max(68, Math.round(maxX - minX));
    const bh = Math.max(76, Math.round(maxY - minY));
    const tx = Math.round((minX + maxX - bw) * 0.5);
    const ty = Math.round((minY + maxY - bh) * 0.5);
    lastBagPos.x = mid.x;
    lastBagPos.y = mid.y;
    lastBagPos.size = bw;
    lastBagRect.left = tx;
    lastBagRect.right = tx + bw;
    lastBagRect.top = ty;
    lastBagRect.bottom = ty + bh;

    bag.style.width = `${bw}px`;
    bag.style.height = `${bh}px`;
    bag.style.transform = `translate3d(${tx}px,${ty}px,0)`;

    const v = view();
    const belowY = Math.round(ty + bh + 6);
    const aboveY = Math.round(ty - 38);
    const bottomClear = isInHand ? 210 : 86;
    const noteY = (belowY + 34 < v.top + v.h - bottomClear) ? belowY : (aboveY >= v.top + 64 ? aboveY : Math.min(belowY, v.top + v.h - bottomClear - 34));
    const padX = Math.min(150, v.w * 0.40);
    const noteX = Math.round(clamp(mid.x, v.left + padX, v.left + v.w - padX));
    note.style.transform = `translate3d(${noteX}px,${noteY}px,0) translateX(-50%)`;

    if (held?.mode === 'gather') {
      hint.textContent = held.settled
        ? 'Release to set down · shake again to spill'
        : 'Release to spill · stop shaking to cancel';
    }
    else if (held?.mode === 'move') hint.textContent = 'Slide to move · top strip puts away';
    else if (isInHand) hint.textContent = 'Shake back & forth to spill · double-tap to mix';
    note.hidden = !uiLive || entry.isParked || Boolean(held?.mode === 'gather' && held.overPutAway) || (!isInHand && !held);

    if (!s.active && entry.isParked && pendingTimers.length) clearPendingCast();
  }
  requestAnimationFrame(frame);

  return {
    gather: sweepBack,
    spill(n = 1) {
      const entry = activeRunesEntry();
      if (!entry || entry.isParked || !entry.model.deckIds.length) return;
      const v = view();
      const smart = smartSpillAim(lastBagPos.x || v.left + v.w * 0.5, lastBagPos.y || v.top + v.h * 0.35, lastBagPos.size || 120, v);
      cast(Math.min(n, entry.model.deckIds.length), smart.x, smart.y, 0.45, 0, 0, 0);
    },
    shakeBag,
    catchStone,
    poke,
  };
}
