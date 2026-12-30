// Runes aren't dealt like cards. They live in a leather pouch:
// - Drag smoothly to move the pouch anywhere on the table (or up to the top strip to put it away).
// - Hold still to gather a handful (up to 9) while the pouch mixes with a full-bodied jiggle, then flick to cast straight onto the table and altar mat.
// - Drag a cast stone back onto the pouch, or tap Gather to sweep them all back in.
const RUNES = 'elder-futhark';
const MAX_HANDFUL = 9;

// Painterly-3D weathered leather/suede rune pouch cutout (403x512, lossless alpha WebP) with live swinging tassels.
const KNOT_L = { x: 48.0, y: 46.8, len: 20.5, rest: -0.32, omega: 11.5 };
const KNOT_R = { x: 51.0, y: 46.8, len: 23.5, rest: 0.28, omega: 13.2 };
const TASSEL_SVG = `<svg class="rb-tassels" viewBox="0 0 100 127" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
  <defs>
    <radialGradient id="rbBeadGrad" cx="35%" cy="32%" r="70%">
      <stop offset="0%" stop-color="#8d623b"/>
      <stop offset="52%" stop-color="#4e311d"/>
      <stop offset="100%" stop-color="#211209"/>
    </radialGradient>
  </defs>
  <g class="rb-tassel-shadow" opacity="0.42">
    <path data-t="ls-cord" fill="none" stroke="#1b0e07" stroke-width="2.6" stroke-linecap="round"/>
    <ellipse data-t="ls-bead" rx="2.3" ry="2.7" fill="#1b0e07"/>
    <path data-t="ls-tuft" fill="none" stroke="#1b0e07" stroke-width="4.4" stroke-linecap="round"/>
  </g>
  <g class="rb-tassel-shadow" opacity="0.42">
    <path data-t="rs-cord" fill="none" stroke="#1b0e07" stroke-width="2.6" stroke-linecap="round"/>
    <ellipse data-t="rs-bead" rx="2.3" ry="2.7" fill="#1b0e07"/>
    <path data-t="rs-tuft" fill="none" stroke="#1b0e07" stroke-width="4.4" stroke-linecap="round"/>
  </g>
  <g class="rb-tassel-l">
    <path data-t="l-cord-edge" fill="none" stroke="#47321c" stroke-width="2.65" stroke-linecap="round"/>
    <path data-t="l-cord-base" fill="none" stroke="#9e8457" stroke-width="1.9" stroke-linecap="round"/>
    <path data-t="l-cord-braid" fill="none" stroke="#cbb384" stroke-width="1.15" stroke-dasharray="1.3 1.4" stroke-linecap="round"/>
    <g data-t="l-end">
      <g data-t="l-tuft">
        <path d="M-1.5,2.4 L-3.1,8.6 M-0.5,2.6 L-1.2,9.4 M0.5,2.6 L0.9,9.5 M1.5,2.4 L2.9,8.7" stroke="#5b4328" stroke-width="1.25" stroke-linecap="round"/>
        <path d="M-1.2,2.5 L-2.4,8.2 M0,2.7 L-0.1,9.2 M1.2,2.5 L2.2,8.3" stroke="#b39869" stroke-width="0.95" stroke-linecap="round"/>
        <path d="M-0.4,2.6 L-0.8,7.9 M0.6,2.6 L1.3,8.0" stroke="#d4bd91" stroke-width="0.6" stroke-linecap="round"/>
      </g>
      <rect x="-1.9" y="1.7" width="3.8" height="1.3" rx="0.6" fill="#47321c"/>
      <ellipse cx="0" cy="0" rx="2.3" ry="2.7" fill="url(#rbBeadGrad)" stroke="#1e1008" stroke-width="0.45"/>
      <ellipse cx="-0.65" cy="-0.85" rx="0.65" ry="0.9" fill="#b48356" opacity="0.45"/>
    </g>
  </g>
  <g class="rb-tassel-r">
    <path data-t="r-cord-edge" fill="none" stroke="#47321c" stroke-width="2.65" stroke-linecap="round"/>
    <path data-t="r-cord-base" fill="none" stroke="#9e8457" stroke-width="1.9" stroke-linecap="round"/>
    <path data-t="r-cord-braid" fill="none" stroke="#cbb384" stroke-width="1.15" stroke-dasharray="1.3 1.4" stroke-linecap="round"/>
    <g data-t="r-end">
      <g data-t="r-tuft">
        <path d="M-1.5,2.4 L-3.1,8.8 M-0.5,2.6 L-1.1,9.7 M0.5,2.6 L0.9,9.6 M1.5,2.4 L3.0,8.9" stroke="#5b4328" stroke-width="1.25" stroke-linecap="round"/>
        <path d="M-1.2,2.5 L-2.3,8.4 M0,2.7 L0.1,9.4 M1.2,2.5 L2.3,8.5" stroke="#b39869" stroke-width="0.95" stroke-linecap="round"/>
        <path d="M-0.5,2.6 L-0.7,8.1 M0.6,2.6 L1.3,8.1" stroke="#d4bd91" stroke-width="0.6" stroke-linecap="round"/>
      </g>
      <rect x="-1.9" y="1.7" width="3.8" height="1.3" rx="0.6" fill="#47321c"/>
      <ellipse cx="0" cy="0" rx="2.3" ry="2.7" fill="url(#rbBeadGrad)" stroke="#1e1008" stroke-width="0.45"/>
      <ellipse cx="-0.65" cy="-0.85" rx="0.65" ry="0.9" fill="#b48356" opacity="0.45"/>
    </g>
  </g>
</svg>`;
const BAG = `<span class="rb-shadow" aria-hidden="true"></span><span class="rb-body" aria-hidden="true"><img class="rb-img" src="/table/rune-bag.webp?v=2" alt="" draggable="false">${TASSEL_SVG}</span>`;

export function createRuneCast({
  state,
  renderer,
  audio,
  onChange,
  obstacles = () => [],
  moveBag = null,
  endMoveBag = null,
  activateBag = null,
  isOverlayOpen = () => false,
}) {
  const style = document.createElement('style');
  style.textContent = `
.rune-bag{position:fixed;left:0;top:0;z-index:6;padding:0;border:0;background:none;perspective:620px;touch-action:none;cursor:grab;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;will-change:transform}
.rune-bag .rb-shadow{position:absolute;left:10%;right:2%;bottom:1%;height:28%;border-radius:50%;background:radial-gradient(ellipse at center,rgba(0,0,0,.68) 0%,rgba(0,0,0,.34) 56%,transparent 82%);pointer-events:none;transition:transform .16s ease,opacity .16s ease;will-change:transform,opacity}
.rune-bag .rb-body{position:relative;z-index:1;display:block;width:100%;height:100%;pointer-events:none;transform-origin:50% 40%;will-change:transform;filter:drop-shadow(5px 9px 10px rgba(0,0,0,.46));transition:filter .16s ease}
.rune-bag .rb-img{position:relative;z-index:1;width:100%;height:100%;object-fit:contain;display:block;pointer-events:none;-webkit-user-drag:none}
.rune-bag .rb-tassels{position:absolute;inset:0;width:100%;height:100%;z-index:2;pointer-events:none;overflow:visible}
.rune-bag.is-moving{cursor:grabbing}
.rune-bag.is-moving .rb-body{filter:drop-shadow(10px 18px 16px rgba(0,0,0,.42))}
.rune-bag.is-moving .rb-shadow{opacity:.36;transform:translate3d(6px,8px,0) scale(1.12)}
@media (prefers-reduced-motion: reduce){
  .rune-bag .rb-body,.rune-bag .rb-shadow{transition:none;animation:none}
  .rune-bag .rb-body{transform:rotateX(14deg) scale(1.07,0.91)}
  .rune-bag.is-held .rb-body{transform:rotateX(14deg) scale(1.09,0.95)}
  .rune-bag.is-moving .rb-body{transform:translateY(-6px) rotateX(14deg) scale(1.11,0.97)}
}
.rune-count{position:absolute;z-index:3;right:4%;top:4%;min-width:28px;height:28px;padding:0 7px;box-sizing:border-box;border-radius:999px;background:linear-gradient(155deg,rgba(240,246,255,.26),rgba(31,45,92,.62));border:1px solid rgba(238,245,255,.68);box-shadow:inset 0 1px 0 rgba(255,255,255,.8),0 6px 16px rgba(8,13,30,.42);-webkit-backdrop-filter:blur(16px) saturate(1.7);backdrop-filter:blur(16px) saturate(1.7);color:#f8fbff;font:600 14px/26px var(--font-ui,"DM Sans",system-ui,sans-serif);text-align:center;text-shadow:0 1px 2px rgba(8,13,30,.55);pointer-events:none}
.rune-note{position:fixed;left:0;top:0;z-index:6;display:flex;gap:8px;align-items:center;white-space:nowrap;font:500 12.5px/1.3 var(--font-ui,"DM Sans",system-ui,sans-serif);color:#f8fbff;text-shadow:0 1px 2px rgba(8,13,30,.65);pointer-events:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
.rune-note > span{padding:5px 12px;border-radius:999px;background:linear-gradient(155deg,rgba(240,246,255,.16),rgba(18,26,54,.68));border:1px solid rgba(238,245,255,.32);box-shadow:inset 0 1px 0 rgba(255,255,255,.42),0 4px 14px rgba(8,13,30,.42);-webkit-backdrop-filter:blur(14px) saturate(1.6);backdrop-filter:blur(14px) saturate(1.6)}
.rune-note button{pointer-events:auto;font:600 12.5px/1 var(--font-ui,"DM Sans",system-ui,sans-serif);letter-spacing:.02em;color:#f8fbff;background:linear-gradient(155deg,rgba(240,246,255,.22),rgba(31,45,92,.46));border:1px solid rgba(238,245,255,.54);box-shadow:inset 0 1px 0 rgba(248,251,255,.72),0 6px 16px rgba(8,13,30,.36);-webkit-backdrop-filter:blur(16px) saturate(1.7);backdrop-filter:blur(16px) saturate(1.7);border-radius:999px;padding:7px 15px;cursor:pointer;touch-action:manipulation}
.rune-note button:active{transform:scale(.96)}
.rune-note.is-pulse{animation:runeNotePulse .38s cubic-bezier(.22,1,.36,1)}
@keyframes runeNotePulse{0%{scale:1}40%{scale:1.09}100%{scale:1}}
@media (prefers-reduced-motion: reduce){.rune-note.is-pulse{animation:none}}
.rune-bag[hidden],.rune-note[hidden],.rune-count[hidden],.rune-note [hidden]{display:none}`;
  document.head.append(style);

  const bag = document.createElement('button');
  bag.type = 'button';
  bag.className = 'rune-bag';
  bag.setAttribute('aria-label', 'Rune bag. Drag to move, or hold still to gather runes and flick to cast.');
  bag.innerHTML = `${BAG}<span class="rune-count" hidden></span>`;
  bag.hidden = true;
  const note = document.createElement('div');
  note.className = 'rune-note';
  note.innerHTML = '<span></span><button type="button">Gather</button>';
  note.hidden = true;
  document.body.append(bag, note);
  const count = bag.querySelector('.rune-count');
  const rbBody = bag.querySelector('.rb-body');
  const rbShadow = bag.querySelector('.rb-shadow');
  const [hint, gatherBtn] = note.children;
  const tEls = {};
  for (const el of bag.querySelectorAll('[data-t]')) tEls[el.dataset.t] = el;
  const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const tasselL = { a: KNOT_L.rest, v: 0 };
  const tasselR = { a: KNOT_R.rest, v: 0 };
  const jiggle = { x: 0, vx: 0, y: 0, vy: 0, rot: 0, vrot: 0, skew: 0, vskew: 0, sq: 0, vsq: 0 };
  const tilt = { x: 14, y: 0 };
  let prevJigX = 0;
  let prevJigRot = 0;
  let prevJigVx = 0;
  let bagMotion = null; // { x, y, vx, vy }

  // Prevent iOS Safari long-press callout/context menus over the pouch & buttons
  const blockMenu = (e) => e.preventDefault();
  bag.addEventListener('contextmenu', blockMenu);
  note.addEventListener('contextmenu', blockMenu);

  let held = null; // { id, mode: 'pending'|'gather'|'move', n, t0, x0, y0, dx, dy, trail, holdTimer, tickTimer, parkedTap, startAnchor, shook, lastMoveDir, reversals, lastShakeTickTs }
  let spill = null; // { t, holdDur, returnDur, startOx, startOy, tipDeg, tipRx, pourDir }
  let shakeTimers = [];
  let pulseTimer = null;
  const lastBagPos = { x: 0, y: 0, size: 110 };
  let sweeping = false;
  let pendingTimers = [];
  let gatherTimer = null;
  let lastFrameTs = performance.now();
  const vibrate = (ms) => { try { navigator.vibrate?.(ms); } catch {} };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function clearPendingCast() {
    for (const id of pendingTimers) clearTimeout(id);
    pendingTimers = [];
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
      jiggle.vy += 32;
      jiggle.vsq += 0.42;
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
          jiggle.vx += side * 48;
          jiggle.vy -= 32;
          jiggle.vrot += side * 110;
          jiggle.vsq += 0.40;
        }
        impulseTassels(i % 2 === 0 ? -4.2 : 3.2, i % 2 === 0 ? 3.2 : -4.2);
        if (audio.playStoneRattle) audio.playStoneRattle(0.85, 2 + (i === 1 ? 1 : 0));
        else if (audio.playStoneClick) audio.playStoneClick(0.95 + i * 0.06);
      }, i * 110);
      shakeTimers.push(tid);
    }
    vibrate(14);
  }

  function renderTassel(prefix, cfg, st) {
    const a = st.a;
    const sinA = Math.sin(a), cosA = Math.cos(a);
    const ex = cfg.x + sinA * cfg.len;
    const ey = cfg.y + cosA * cfg.len;
    // Slight natural outward bow + inertia whip perpendicular to the cord
    const bend = reduceMotion() ? 0 : clamp(-st.v * 1.15, -5.5, 5.5);
    const bow = Math.sign(cfg.rest) * 1.1 + bend;
    const cx = cfg.x + sinA * cfg.len * 0.52 + cosA * bow;
    const cy = cfg.y + cosA * cfg.len * 0.52 - sinA * bow;
    const d = `M${cfg.x.toFixed(2)},${cfg.y.toFixed(2)} Q${cx.toFixed(2)},${cy.toFixed(2)} ${ex.toFixed(2)},${ey.toFixed(2)}`;
    tEls[`${prefix}-cord-edge`]?.setAttribute('d', d);
    tEls[`${prefix}-cord-base`]?.setAttribute('d', d);
    tEls[`${prefix}-cord-braid`]?.setAttribute('d', d);
    const deg = (-a * 180) / Math.PI;
    tEls[`${prefix}-end`]?.setAttribute('transform', `translate(${ex.toFixed(2)},${ey.toFixed(2)}) rotate(${deg.toFixed(2)})`);
    const tx = ex + sinA * 6.8;
    const ty = ey + cosA * 6.8;
    const sd = `M${(cfg.x + 1.1).toFixed(2)},${(cfg.y + 1.5).toFixed(2)} Q${(cx + 1.3).toFixed(2)},${(cy + 1.9).toFixed(2)} ${(ex + 1.4).toFixed(2)},${(ey + 2.0).toFixed(2)}`;
    tEls[`${prefix}s-cord`]?.setAttribute('d', sd);
    tEls[`${prefix}s-bead`]?.setAttribute('transform', `translate(${(ex + 1.4).toFixed(2)},${(ey + 2.0).toFixed(2)}) rotate(${deg.toFixed(2)})`);
    tEls[`${prefix}s-tuft`]?.setAttribute('d', `M${(ex + 1.4).toFixed(2)},${(ey + 2.3).toFixed(2)} L${(tx + 1.5).toFixed(2)},${(ty + 2.0).toFixed(2)}`);
  }

  function impulseTassels(dl, dr) {
    if (reduceMotion()) return;
    tasselL.v = clamp(tasselL.v + dl, -14, 14);
    tasselR.v = clamp(tasselR.v + dr, -14, 14);
  }

  function jostle() {
    if (!reduceMotion()) {
      const side = Math.random() < 0.5 ? -1 : 1;
      jiggle.vx += side * (42 + Math.random() * 18);
      jiggle.vy -= 32 + Math.random() * 14;
      jiggle.vrot += side * (95 + Math.random() * 35);
      jiggle.vsq += 0.38;
    }
    impulseTassels(-3.6 - Math.random() * 1.8, 3.8 + Math.random() * 1.9);
  }
  renderTassel('l', KNOT_L, tasselL);
  renderTassel('r', KNOT_R, tasselR);

  // Use the canvas rect rather than raw window.inner* so iOS Safari's dynamic chrome never shifts coordinates.
  const onTable = (x, y) => renderer.screenToTable(x, y, 0.05);
  function view() {
    const r = renderer.canvas.getBoundingClientRect();
    const w = r.width || window.innerWidth;
    const h = r.height || window.innerHeight;
    const half = Math.min(w * 0.43, h * 0.25, 290);
    return {
      left: r.left,
      top: r.top,
      w,
      h,
      half,
      minX: r.left + half + 6,
      maxX: r.left + Math.max(half + 6, w - half - 6),
      minY: r.top + h * 0.16 + half * 0.78,
      maxY: r.top + Math.max(h * 0.16 + half * 0.78, h * 0.78 - half * 0.78),
    };
  }

  function activeRunesEntry() {
    const s = state();
    if (s.active && s.model?.manifest?.id === RUNES) return { model: s.model, sim: s.sim, isParked: false };
    if (s.parkedRunes) return { model: s.parkedRunes.model, sim: s.parkedRunes.sim, isParked: true };
    return null;
  }

  function releaseVelocity(trail, x, y, now) {
    // Filter out duplicate/stationary pointerup points common on iOS Safari
    let ref = trail[0];
    for (let i = trail.length - 1; i >= 0; i--) {
      const p = trail[i];
      if (now - p.t >= 12 || Math.hypot(x - p.x, y - p.y) >= 4) {
        ref = p;
        break;
      }
    }
    // Walk back further within ~90ms for smoother speed measurement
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

  function cast(n, clientX, clientY, speed, vx = 0, releaseOx = 0, releaseOy = 0) {
    const entry = activeRunesEntry();
    if (!entry || entry.isParked) return;
    const { model, sim } = entry;
    if (n <= 0 || !model.deckIds.length) return;
    const stone = sim.cardSize();
    const v = view();
    const obs = obstacles() || [];
    const bagAnchor = sim.getDeckAnchor();
    const allObs = [...obs, { x: bagAnchor.x, y: bagAnchor.y, r: stone.w * 2.15 }];

    const mid = renderer.projectWorldToScreen(bagAnchor.x, bagAnchor.y, 0.2);
    const size = lastBagPos.size || 110;
    const bagScreenX = mid.x + releaseOx;
    const bagScreenY = mid.y + releaseOy;

    let aimScreenX = clientX;
    let aimScreenY = clientY;
    if (Math.hypot(aimScreenX - bagScreenX, aimScreenY - bagScreenY) < 42) {
      const smart = smartSpillAim(bagScreenX, bagScreenY, size, v);
      aimScreenX = smart.x;
      aimScreenY = smart.y;
    }

    const pourDir = aimScreenX >= bagScreenX ? 1 : -1;
    const tipDeg = pourDir * 58;
    const tipRx = 22;
    const tipRad = (tipDeg * Math.PI) / 180;
    const mouthScreenX = bagScreenX + Math.sin(tipRad) * size * 0.42;
    const mouthScreenY = bagScreenY - Math.cos(tipRad) * size * 0.34;
    const from = renderer.screenToTable(
      clamp(mouthScreenX, v.left + 20, v.left + v.w - 20),
      clamp(mouthScreenY, v.top + 20, v.top + v.h - 20),
      0.72
    );

    const xA = onTable(v.left + 44, v.top + v.h * 0.5).x;
    const xB = onTable(v.left + v.w - 44, v.top + v.h * 0.5).x;
    const yA = onTable(v.left + v.w * 0.5, v.top + v.h * 0.80).y;
    const yB = onTable(v.left + v.w * 0.5, v.top + v.h * 0.16).y;
    const inX = [Math.min(xA, xB), Math.max(xA, xB)];
    const inY = [Math.min(yA, yB), Math.max(yA, yB)];
    const aim = onTable(aimScreenX, aimScreenY);
    const at = { x: clamp(aim.x, ...inX), y: clamp(aim.y, ...inY) };
    // A handful spreads with its size, and further the harder it is flicked
    const minClear = Math.hypot(stone.w, stone.h) * 1.02;
    const spread = Math.max(stone.w * (1.15 + 0.78 * Math.sqrt(n)), minClear * 0.72 * Math.sqrt(n)) * (1 + Math.min(1, speed / 2.0) * 0.65);
    const taken = model.tableIds.map((id) => sim.bodies.get(id)).filter(Boolean).map((b) => ({ x: b.tableX, y: b.tableY }));
    // Shake the bag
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
    // Pour closest-to-mouth first with slight natural scatter so the stones tumble out in a cascade
    spots.sort((a, b) => (Math.hypot(a.x - from.x, a.y - from.y) + (Math.random() - 0.5) * 0.35) - (Math.hypot(b.x - from.x, b.y - from.y) + (Math.random() - 0.5) * 0.35));
    const headStart = reduceMotion() ? 0 : 55;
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
        returnDur: 0.34,
        startOx: releaseOx,
        startOy: releaseOy,
        tipDeg,
        tipRx,
        pourDir,
      };
      jiggle.vrot += clamp(vx * 55, -135, 135);
      jiggle.vy -= 34;
      jiggle.vsq -= 0.42;
    }
    const whip = clamp(vx !== 0 ? -vx * 6.5 : -pourDir * 4.2, -9.5, 9.5);
    impulseTassels(whip - 2.2, whip + 2.8);
    if (audio.playStoneRattle) audio.playStoneRattle(1.0, Math.min(4, Math.max(2, countToCast)));
    else audio.playCardThrow();
  }

  function startGather(h, initialCount = 1) {
    if (!h || h.mode !== 'pending') return;
    const entry = activeRunesEntry();
    if (!entry || entry.isParked || !entry.model.deckIds.length) return;
    h.mode = 'gather';
    h.n = Math.min(initialCount, MAX_HANDFUL, entry.model.deckIds.length);
    h.lastShakeTickTs = performance.now();
    bag.classList.add('is-held');
    jostle();
    count.textContent = String(h.n);
    count.hidden = false;
    if (audio.playStoneRattle) audio.playStoneRattle(0.8, 2 + (h.n > 3 ? 1 : 0));
    else if (audio.playStoneClick) audio.playStoneClick(0.95);
    else audio.playCardLand(false);
    vibrate(8);
    h.tickTimer = setInterval(() => {
      const cur = activeRunesEntry();
      if (!cur || cur.isParked || h.n >= Math.min(MAX_HANDFUL, cur.model.deckIds.length)) return;
      const tNow = performance.now();
      if (tNow - (h.lastShakeTickTs || 0) < 240) return;
      h.n += 1;
      h.lastShakeTickTs = tNow;
      count.textContent = String(h.n);
      jostle();
      if (audio.playStoneRattle) audio.playStoneRattle(0.82, 2 + (h.n > 3 ? 1 : 0));
      else if (audio.playStoneClick) audio.playStoneClick(0.95 + h.n * 0.04);
      else audio.playCardLand(false);
      vibrate(8);
    }, 260);
  }

  function startMove(h) {
    if (!h || h.mode === 'move') return;
    clearTimeout(h.holdTimer);
    clearInterval(h.tickTimer);
    h.holdTimer = null;
    h.tickTimer = null;
    h.mode = 'move';
    bag.classList.remove('is-held');
    bag.classList.add('is-moving');
    count.hidden = true;
    audio.playDeckPickOrSet?.(true);
    vibrate(6);
  }

  function drop() {
    spill = null;
    if (!held) return;
    clearTimeout(held.holdTimer);
    clearInterval(held.tickTimer);
    if (held.mode === 'move') endMoveBag?.(held.x0 + held.dx, held.y0 + held.dy, true);
    held = null;
    bag.classList.remove('is-held', 'is-moving');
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
      jiggle.vy += 42;
      jiggle.vsq += 0.45;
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
      trail: [{ x: e.clientX, y: e.clientY, t: now }],
      holdTimer: null,
      tickTimer: null,
    };
    if (!entry.isParked && entry.model.deckIds.length) {
      h.holdTimer = setTimeout(() => startGather(h), 220);
    }
  });

  bag.addEventListener('pointermove', (e) => {
    if (held?.id !== e.pointerId) return;
    const h = held;
    const prevPt = h.trail[h.trail.length - 1];
    h.dx = e.clientX - h.x0;
    h.dy = e.clientY - h.y0;
    const now = performance.now();
    h.trail.push({ x: e.clientX, y: e.clientY, t: now });
    while (h.trail.length > 2 && now - h.trail[0].t > 120) h.trail.shift();
    const dist = Math.hypot(h.dx, h.dy);
    const { speed } = releaseVelocity(h.trail, e.clientX, e.clientY, now);

    // Detect sharp back-and-forth shaking direction reversals (> ~110°)
    let shookAccent = false;
    if (prevPt) {
      const stepX = e.clientX - prevPt.x;
      const stepY = e.clientY - prevPt.y;
      const stepLen = Math.hypot(stepX, stepY);
      if (stepLen >= 6) {
        const ux = stepX / stepLen;
        const uy = stepY / stepLen;
        if (h.lastMoveDir && ux * h.lastMoveDir.x + uy * h.lastMoveDir.y < -0.35) {
          h.reversals.push(now);
          while (h.reversals.length && now - h.reversals[0] > 550) h.reversals.shift();
          if (h.mode === 'pending' && !h.parkedTap && activeRunesEntry()?.model.deckIds.length) {
            clearTimeout(h.holdTimer);
            h.shook = true;
            startGather(h);
          } else if (h.mode === 'gather') {
            h.shook = true;
            if (!reduceMotion()) {
              jiggle.vsq += clamp(speed * 0.45, 0.2, 0.55);
              impulseTassels(-ux * 2.2 - 1.2, -ux * 2.2 + 1.2);
            }
            const curShake = activeRunesEntry();
            if (curShake && !curShake.isParked && speed >= 0.24 && now - (h.lastShakeTickTs || 0) >= 180 && h.n < Math.min(MAX_HANDFUL, curShake.model.deckIds.length)) {
              h.n += 1;
              h.lastShakeTickTs = now;
              count.textContent = String(h.n);
              shookAccent = true;
              vibrate(8);
            }
          }
        }
        h.lastMoveDir = { x: ux, y: uy };
      }
    }

    if (h.mode === 'pending') {
      if (h.parkedTap && dist >= 20) {
        startMove(h);
        activateBag?.();
        return;
      }
      if (!h.parkedTap && speed >= 0.65 && dist >= 16 && activeRunesEntry()?.model.deckIds.length) {
        clearTimeout(h.holdTimer);
        startGather(h);
      } else if (dist >= 20) {
        startMove(h);
      }
    }

    // Grabbing and shaking back and forth promotes move -> gather while leaving calm drags untouched
    const cur = activeRunesEntry();
    if (h.mode === 'move' && !h.parkedTap && h.reversals.length >= 2 && speed >= 0.28 && e.clientY > 110 && cur?.model.deckIds.length) {
      cur.sim.setDeckHome(h.startAnchor.x, h.startAnchor.y, true);
      endMoveBag?.(e.clientX, e.clientY, true);
      h.mode = 'pending';
      h.shook = true;
      startGather(h, 2);
    }

    if (h.mode === 'move') moveBag?.(e.clientX, e.clientY);
    if ((h.mode === 'move' || h.mode === 'gather') && !h.parkedTap) {
      if (cur && cur.model.deckIds.length > 1 && (shookAccent || speed > 0.10)) {
        const shakeInt = shookAccent ? Math.min(1, Math.max(0.7, speed / 0.85)) : Math.min(1, speed / 1.0);
        audio.playBagShake?.(shakeInt);
      }
    }
  });

  bag.addEventListener('pointerup', (e) => {
    if (held?.id !== e.pointerId) return;
    const h = held;
    const now = performance.now();
    const { vx, vy, speed } = releaseVelocity(h.trail, e.clientX, e.clientY, now);
    const dist = Math.hypot(e.clientX - h.x0, e.clientY - h.y0);
    const releaseOx = h.dx;
    const releaseOy = h.dy;
    clearTimeout(h.holdTimer);
    clearInterval(h.tickTimer);
    held = null;
    bag.classList.remove('is-held', 'is-moving');
    count.hidden = true;

    if (h.mode === 'move') {
      endMoveBag?.(e.clientX, e.clientY, false);
      if (!reduceMotion()) {
        jiggle.vy += 36;
        jiggle.vsq += 0.42;
      }
      audio.playBagSet ? audio.playBagSet() : audio.playDeckPickOrSet?.(false);
      return;
    }
    if (h.mode === 'pending') {
      if (h.parkedTap) activateBag?.();
      else poke();
      return;
    }
    // Safety valve: if the reader held briefly then gently slid the bag somewhere else (without shaking), move it instead of casting.
    if (dist >= 28 && speed < 0.24 && !h.shook) {
      endMoveBag?.(e.clientX, e.clientY, false);
      if (!reduceMotion()) {
        jiggle.vy += 36;
        jiggle.vsq += 0.42;
      }
      audio.playBagSet ? audio.playBagSet() : audio.playDeckPickOrSet?.(false);
      return;
    }
    // Aim along a clear toss, or spill cleanly onto open mat beside/ahead of the bag
    const v = view();
    const bagScreenX = lastBagPos.x || e.clientX;
    const bagScreenY = lastBagPos.y || e.clientY;
    let x;
    let y;
    if (speed >= 0.45) {
      x = bagScreenX + vx * 165;
      y = bagScreenY + vy * 165;
    } else {
      const smart = smartSpillAim(bagScreenX, bagScreenY, lastBagPos.size || 110, v);
      x = smart.x;
      y = smart.y;
    }
    cast(h.n, x, y, speed, vx, releaseOx, releaseOy);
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

  gatherBtn.addEventListener('click', sweepBack);

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTs) / 1000));
    lastFrameTs = now;
    const entry = activeRunesEntry();
    const s = state();
    const overlay = Boolean(isOverlayOpen());
    const live = Boolean(
      entry &&
      !overlay &&
      (entry.isParked || (renderer.deckVisible && !entry.sim.isInHand && !entry.sim.isInspectingCard))
    );
    const out = entry ? entry.model.tableIds.length + entry.model.jumperAirIds.length + (entry.model.heldCardId ? 1 : 0) : 0;

    bag.hidden = note.hidden = !live;
    if (!live) {
      spill = null;
      bagMotion = null;
      prevJigX = prevJigRot = prevJigVx = 0;
      jiggle.vx = jiggle.vy = jiggle.vrot = jiggle.vskew = jiggle.vsq = 0;
      tilt.x = 14; tilt.y = 0;
      return drop();
    }

    let spillOx = 0;
    let spillOy = 0;
    let spillRot = 0;
    let spillRx = 0;
    let spillSq = 0;
    if (!held && spill) {
      spill.t += dt;
      if (spill.t < spill.holdDur) {
        const u = clamp(spill.t / 0.14, 0, 1);
        const ease = 1 - Math.pow(1 - u, 3);
        spillOx = spill.startOx + spill.pourDir * 10 * ease;
        spillOy = spill.startOy - 6 * ease;
        spillRot = spill.tipDeg * ease;
        spillRx = spill.tipRx * ease;
        spillSq = -0.025 * ease;
      } else if (spill.t < spill.holdDur + spill.returnDur) {
        const u = clamp((spill.t - spill.holdDur) / spill.returnDur, 0, 1);
        const ease = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
        const k = 1 - ease;
        spillOx = (spill.startOx + spill.pourDir * 10) * k;
        spillOy = (spill.startOy - 6) * k;
        spillRot = spill.tipDeg * k;
        spillRx = spill.tipRx * k;
        spillSq = -0.025 * k;
      } else {
        spill = null;
        if (!reduceMotion()) {
          jiggle.vy += 28;
          jiggle.vsq += 0.35;
        }
      }
    }

    const v = view();
    const { sim } = entry;
    const home = sim.getDeckAnchor();
    const stone = sim.cardSize();
    const mid = renderer.projectWorldToScreen(home.x, home.y, 0.2);
    const side = renderer.projectWorldToScreen(home.x + stone.w, home.y, 0.2);
    const pxPerStone = Math.abs(side.x - mid.x);
    const size = clamp(pxPerStone * 3.15, 96, Math.min(v.w * 0.42, 320));
    const ox = held ? (held.mode === 'move' ? 0 : (held.dx || 0)) : spillOx;
    const oy = held ? (held.mode === 'move' ? 0 : (held.dy || 0)) : spillOy;
    lastBagPos.x = mid.x + ox;
    lastBagPos.y = mid.y + oy;
    lastBagPos.size = size;
    const tx = Math.round(mid.x - size / 2 + ox);
    const ty = Math.round(mid.y - size * 0.64 + oy);
    bag.style.width = `${Math.round(size)}px`;
    bag.style.height = `${Math.round(size * 1.27)}px`;
    bag.style.transform = `translate3d(${tx}px,${ty}px,0)`;

    const bagCx = mid.x + ox;
    const bagCy = mid.y + oy;
    if (!bagMotion) bagMotion = { x: bagCx, y: bagCy, vx: 0, vy: 0 };
    const instVx = clamp((bagCx - bagMotion.x) / dt, -2600, 2600);
    const instVy = clamp((bagCy - bagMotion.y) / dt, -2600, 2600);
    const ax = clamp((instVx - bagMotion.vx) / dt, -18000, 18000);
    const ay = clamp((instVy - bagMotion.vy) / dt, -18000, 18000);
    bagMotion.x = bagCx;
    bagMotion.y = bagCy;
    bagMotion.vx = bagMotion.vx * 0.55 + instVx * 0.45;
    bagMotion.vy = bagMotion.vy * 0.55 + instVy * 0.45;

    let jigAx = 0;
    let jigRotDelta = 0;
    if (reduceMotion()) {
      tasselL.a = KNOT_L.rest; tasselL.v = 0;
      tasselR.a = KNOT_R.rest; tasselR.v = 0;
      jiggle.vx = jiggle.vy = jiggle.vrot = jiggle.vskew = jiggle.vsq = 0;
      tilt.x = 14; tilt.y = 0;
      if (rbBody) rbBody.style.transform = '';
      if (rbShadow) { rbShadow.style.transform = ''; rbShadow.style.opacity = ''; }
    } else {
      // Weighty 3D-feel inertial physics driven by hand acceleration (no rubber squash or 2D cartwheel)
      const rotK = 18.0 * 18.0;
      const rotZeta = 6.4;
      const bodyK = 21.0 * 21.0;
      const bodyZeta = 6.8;
      const activeMode = held?.mode === 'gather' || held?.mode === 'move';
      const driveScale = held?.mode === 'gather' ? 1.0 : (held?.mode === 'move' ? 0.65 : 0);
      const targetY = held?.mode === 'move' ? -7 : (held?.mode === 'gather' ? -5 : 0);
      const liftScale = held?.mode === 'move' ? 1.07 : (held?.mode === 'gather' ? 1.06 : 1);
      const baseRx = 14;
      const baseScaleX = 1.07;
      const baseScaleY = 0.91;

      if (activeMode) {
        jiggle.vrot += clamp(ax * 0.028 * driveScale, -360, 360) * dt;
        jiggle.vskew += clamp(-ax * 0.004 * driveScale, -75, 75) * dt;
        jiggle.vsq += clamp(ay * 0.00014 * driveScale, -2.2, 2.2) * dt;
        jiggle.vx += clamp(-ax * 0.0038 * driveScale, -140, 140) * dt;
        jiggle.vy += clamp(-ay * 0.0038 * driveScale, -140, 140) * dt;
      }

      const txTilt = baseRx + (held ? clamp(-bagMotion.vy * 0.008, -10, 10) : 0) + spillRx;
      const tyTilt = held ? clamp(bagMotion.vx * 0.010, -12, 12) : 0;
      const tiltLerp = 1 - Math.exp(-14 * dt);
      tilt.x += (txTilt - tilt.x) * tiltLerp;
      tilt.y += (tyTilt - tilt.y) * tiltLerp;

      jiggle.vx += (-bodyK * jiggle.x - bodyZeta * jiggle.vx) * dt;
      jiggle.vy += (-bodyK * (jiggle.y - targetY) - bodyZeta * jiggle.vy) * dt;
      jiggle.vrot += (-rotK * jiggle.rot - rotZeta * jiggle.vrot) * dt;
      jiggle.vskew += (-rotK * jiggle.skew - rotZeta * jiggle.vskew) * dt;
      jiggle.vsq += (-bodyK * jiggle.sq - bodyZeta * jiggle.vsq) * dt;

      jiggle.x = clamp(jiggle.x + jiggle.vx * dt, -22, 22);
      jiggle.y = clamp(jiggle.y + jiggle.vy * dt, -24, 22);
      jiggle.rot = clamp(jiggle.rot + jiggle.vrot * dt, -18, 18);
      jiggle.skew = clamp(jiggle.skew + jiggle.vskew * dt, -3.5, 3.5);
      jiggle.sq = clamp(jiggle.sq + jiggle.vsq * dt, -0.038, 0.038);

      const totalRot = jiggle.rot + spillRot;
      const totalSq = clamp(jiggle.sq + spillSq, -0.055, 0.055);
      const sx = liftScale * baseScaleX * (1 + totalSq);
      const sy = liftScale * baseScaleY * (1 - totalSq * 0.85);
      if (rbBody) {
        rbBody.style.transform = `translate3d(${jiggle.x.toFixed(2)}px,${jiggle.y.toFixed(2)}px,0) rotateX(${tilt.x.toFixed(2)}deg) rotateY(${tilt.y.toFixed(2)}deg) rotateZ(${totalRot.toFixed(2)}deg) skewX(${jiggle.skew.toFixed(2)}deg) scale(${sx.toFixed(4)},${sy.toFixed(4)})`;
      }
      if (rbShadow && held?.mode !== 'move') {
        const liftFactor = clamp(-jiggle.y / 14, -0.35, 1);
        rbShadow.style.transform = `translate3d(${(jiggle.x * 0.45 + liftFactor * 5).toFixed(2)}px,${(liftFactor * 7).toFixed(2)}px,0) scale(${(1 + liftFactor * 0.12 + Math.max(0, totalSq) * 0.28).toFixed(3)})`;
        rbShadow.style.opacity = String(clamp(1 - liftFactor * 0.38, 0.42, 1).toFixed(3));
      } else if (rbShadow) {
        rbShadow.style.transform = '';
        rbShadow.style.opacity = '';
      }

      // Feed both hand acceleration and pouch body swing directly into the 2-pendulum tassels
      const jigVx = clamp((jiggle.x - prevJigX) / dt, -1400, 1400);
      jigAx = clamp((jigVx - prevJigVx) / dt, -18000, 18000);
      jigRotDelta = clamp((totalRot - prevJigRot) * (Math.PI / 180), -0.35, 0.35);
      prevJigX = jiggle.x;
      prevJigVx = jigVx;
      prevJigRot = totalRot;

      const zeta = 3.5;
      const gravityComp = clamp(-((totalRot * Math.PI) / 180) * 0.92, -2.35, 2.35);
      for (const [st, cfg] of [[tasselL, KNOT_L], [tasselR, KNOT_R]]) {
        const rest = cfg.rest + gravityComp;
        const drive = (-(ax + jigAx * 1.15) * Math.cos(st.a) + ay * Math.sin(st.a)) * 0.0024 - (jigRotDelta / dt) * 0.65;
        const acc = -(cfg.omega * cfg.omega) * (st.a - rest) - zeta * st.v + drive;
        st.v = clamp(st.v + acc * dt, -16, 16);
        st.a = clamp(st.a + st.v * dt, rest - 1.15, rest + 1.15);
      }
    }
    renderTassel('l', KNOT_L, tasselL);
    renderTassel('r', KNOT_R, tasselR);

    const aboveY = Math.round(mid.y - size * 0.64 - 38);
    const noteY = aboveY < v.top + 66 ? Math.round(mid.y + size * 0.60 + 8) : aboveY;
    const padX = Math.min(132, v.w * 0.36);
    const noteX = Math.round(clamp(mid.x, v.left + padX, v.left + v.w - padX));
    note.style.transform = `translate3d(${noteX}px,${noteY}px,0) translateX(-50%)`;

    if (held?.mode === 'gather') hint.textContent = 'Shake & release to spill · hold for more';
    else if (held?.mode === 'move') hint.textContent = 'Drag to move · top strip puts away';
    else hint.textContent = 'Shake or hold to spill · drag to move';
    hint.hidden = entry.isParked || (Boolean(out) && !held);
    gatherBtn.hidden = entry.isParked || !out || Boolean(held);

    // If switched to another deck while runes sit parked with stones out, cancel stale cast timers
    if (!s.active && entry.isParked && pendingTimers.length) clearPendingCast();
  }
  requestAnimationFrame(frame);

  return {
    gather: sweepBack,
    spill(n = 1) {
      const entry = activeRunesEntry();
      if (!entry || entry.isParked || !entry.model.deckIds.length) return;
      const v = view();
      const smart = smartSpillAim(lastBagPos.x || v.left + v.w * 0.5, lastBagPos.y || v.top + v.h * 0.35, lastBagPos.size || 110, v);
      cast(Math.min(n, entry.model.deckIds.length), smart.x, smart.y, 0.45, 0, 0, 0);
    },
    shakeBag,
    catchStone,
    poke,
  };
}
