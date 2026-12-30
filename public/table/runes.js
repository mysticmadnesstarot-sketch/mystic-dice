// Runes aren't dealt like cards. They live in a leather pouch:
// - Drag smoothly to move the pouch anywhere on the table (or up to the top strip to put it away).
// - Hold still to gather a handful (up to 9), then flick to cast onto a white linen cloth (or release to tip out).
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
.rune-bag{position:fixed;left:0;top:0;z-index:6;padding:0;border:0;background:none;touch-action:none;cursor:grab;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;will-change:transform}
.rune-bag .rb-shadow{position:absolute;left:10%;right:10%;bottom:2%;height:22%;border-radius:50%;background:radial-gradient(ellipse at center,rgba(0,0,0,.64) 0%,rgba(0,0,0,.30) 56%,transparent 82%);pointer-events:none;transition:transform .16s ease,opacity .16s ease}
.rune-bag .rb-body{position:relative;z-index:1;display:block;width:100%;height:100%;pointer-events:none;filter:drop-shadow(0 8px 11px rgba(0,0,0,.52));transition:transform .16s cubic-bezier(.22,1,.36,1),filter .16s ease}
.rune-bag .rb-img{position:relative;z-index:1;width:100%;height:100%;object-fit:contain;display:block;pointer-events:none;-webkit-user-drag:none}
.rune-bag .rb-tassels{position:absolute;inset:0;width:100%;height:100%;z-index:2;pointer-events:none;overflow:visible}
.rune-bag.is-held .rb-body{transform:rotate(-5deg) scale(1.06)}
.rune-bag.is-moving{cursor:grabbing}
.rune-bag.is-moving .rb-body{transform:translateY(-7px) scale(1.08);filter:drop-shadow(0 18px 16px rgba(0,0,0,.48))}
.rune-bag.is-moving .rb-shadow{opacity:.42;transform:scale(1.16)}
.rune-bag.is-jostle .rb-body{animation:runeJostle .19s ease}
@keyframes runeJostle{0%{transform:rotate(-5deg) scale(1.06)}38%{transform:rotate(-9deg) translateY(-3px) scale(1.10)}72%{transform:rotate(-2deg) scale(1.05)}100%{transform:rotate(-5deg) scale(1.06)}}
@media (prefers-reduced-motion: reduce){.rune-bag .rb-body,.rune-bag .rb-shadow,.rune-bag.is-jostle .rb-body{transition:none;animation:none}}
.rune-count{position:absolute;z-index:3;right:4%;top:4%;min-width:28px;height:28px;padding:0 7px;box-sizing:border-box;border-radius:999px;background:linear-gradient(155deg,rgba(240,246,255,.26),rgba(31,45,92,.62));border:1px solid rgba(238,245,255,.68);box-shadow:inset 0 1px 0 rgba(255,255,255,.8),0 6px 16px rgba(8,13,30,.42);-webkit-backdrop-filter:blur(16px) saturate(1.7);backdrop-filter:blur(16px) saturate(1.7);color:#f8fbff;font:600 14px/26px var(--font-ui,"DM Sans",system-ui,sans-serif);text-align:center;text-shadow:0 1px 2px rgba(8,13,30,.55);pointer-events:none}
.rune-note{position:fixed;left:0;top:0;z-index:6;display:flex;gap:8px;align-items:center;white-space:nowrap;font:500 12.5px/1.3 var(--font-ui,"DM Sans",system-ui,sans-serif);color:#f8fbff;text-shadow:0 1px 4px rgba(0,0,0,.85);pointer-events:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
.rune-note button{pointer-events:auto;font:600 12.5px/1 var(--font-ui,"DM Sans",system-ui,sans-serif);letter-spacing:.02em;color:#f8fbff;background:linear-gradient(155deg,rgba(240,246,255,.22),rgba(31,45,92,.46));border:1px solid rgba(238,245,255,.54);box-shadow:inset 0 1px 0 rgba(248,251,255,.72),0 6px 16px rgba(8,13,30,.36);-webkit-backdrop-filter:blur(16px) saturate(1.7);backdrop-filter:blur(16px) saturate(1.7);border-radius:999px;padding:7px 15px;cursor:pointer;touch-action:manipulation}
.rune-note button:active{transform:scale(.96)}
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
  const [hint, gatherBtn] = note.children;
  const tEls = {};
  for (const el of bag.querySelectorAll('[data-t]')) tEls[el.dataset.t] = el;
  const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const tasselL = { a: KNOT_L.rest, v: 0 };
  const tasselR = { a: KNOT_R.rest, v: 0 };
  let bagMotion = null; // { x, y, vx, vy }

  // Prevent iOS Safari long-press callout/context menus over the pouch & buttons
  const blockMenu = (e) => e.preventDefault();
  bag.addEventListener('contextmenu', blockMenu);
  note.addEventListener('contextmenu', blockMenu);

  let held = null; // { id, mode: 'pending'|'gather'|'move', n, t0, x0, y0, dx, dy, trail, holdTimer, tickTimer, parkedTap }
  let cloth = null; // { x, y, hw, hh, alpha }
  let sweeping = false;
  let inTheAir = 0;
  let pendingTimers = [];
  let gatherTimer = null;
  let lastFrameTs = performance.now();
  const vibrate = (ms) => { try { navigator.vibrate?.(ms); } catch {} };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function clearPendingCast() {
    for (const id of pendingTimers) clearTimeout(id);
    pendingTimers = [];
    inTheAir = 0;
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
    bag.classList.remove('is-jostle');
    void bag.offsetWidth;
    bag.classList.add('is-jostle');
    impulseTassels(-2.9 - Math.random() * 1.4, 3.2 + Math.random() * 1.6);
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

  function pickClothCenter(aimX, aimY, v, obs) {
    const sx0 = clamp(aimX, v.minX, Math.max(v.minX, v.maxX));
    const sy0 = clamp(aimY, v.minY, Math.max(v.minY, v.maxY));
    const cands = [{ x: sx0, y: sy0 }];
    const stepX = Math.max(36, (v.maxX - v.minX) * 0.25);
    const stepY = Math.max(30, (v.maxY - v.minY) * 0.25);
    for (let ring = 1; ring <= 2; ring++) {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        cands.push({
          x: clamp(sx0 + Math.cos(a) * stepX * ring, v.minX, Math.max(v.minX, v.maxX)),
          y: clamp(sy0 + Math.sin(a) * stepY * ring, v.minY, Math.max(v.minY, v.maxY)),
        });
      }
    }
    let best = null;
    for (const c of cands) {
      const mid = onTable(c.x, c.y);
      const hw = Math.abs(onTable(c.x + v.half, c.y).x - mid.x);
      const hh = Math.abs(onTable(c.x, c.y - v.half * 0.78).y - onTable(c.x, c.y + v.half * 0.78).y) / 2;
      let pen = 0;
      for (const o of obs) {
        // Softly penalize placing cloth center on top of decks, bag, or candle
        const dx = Math.max(0, Math.abs(o.x - mid.x) - hw * 0.75);
        const dy = Math.max(0, Math.abs(o.y - mid.y) - hh * 0.75);
        const dist = Math.hypot(dx, dy);
        if (dist < o.r * 1.1) pen += (o.r * 1.1 - dist) ** 2;
      }
      // Prefer closer to where the reader threw when overlap is tied
      const score = pen * 8 + Math.hypot(c.x - sx0, c.y - sy0) * 0.0005;
      if (!best || score < best.score) best = { x: mid.x, y: mid.y, hw, hh, score };
    }
    return best;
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

  function cast(n, clientX, clientY, speed, vx = 0) {
    const entry = activeRunesEntry();
    if (!entry || entry.isParked) return;
    const { model, sim } = entry;
    if (n <= 0 || !model.deckIds.length) return;
    const stone = sim.cardSize();
    const v = view();
    const obs = obstacles() || [];
    const bagAnchor = sim.getDeckAnchor();
    const allObs = [...obs, { x: bagAnchor.x, y: bagAnchor.y, r: stone.w * 1.15 }];

    if (!cloth || !model.tableIds.length) {
      const chosen = pickClothCenter(clientX, clientY, v, allObs);
      cloth = { x: chosen.x, y: chosen.y, hw: chosen.hw, hh: chosen.hh, alpha: cloth?.alpha || 0 };
    }
    const inX = [cloth.x - Math.max(0, cloth.hw - stone.w * 1.05), cloth.x + Math.max(0, cloth.hw - stone.w * 1.05)];
    const inY = [cloth.y - Math.max(0, cloth.hh - stone.h * 0.85), cloth.y + Math.max(0, cloth.hh - stone.h * 0.85)];
    const aim = onTable(clientX, clientY);
    const at = { x: clamp(aim.x, ...inX), y: clamp(aim.y, ...inY) };
    // A handful spreads with its size, and further the harder it is flicked
    const spread = stone.w * (0.95 + 0.65 * Math.sqrt(n)) * (1 + Math.min(1, speed / 2.0) * 0.65);
    const taken = model.tableIds.map((id) => sim.bodies.get(id)).filter(Boolean).map((b) => ({ x: b.tableX, y: b.tableY }));
    // Shake the bag
    const ids = model.deckIds;
    for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
    const from = renderer.screenToTable(clamp(clientX, v.left + 30, v.left + v.w - 30), clamp(clientY, v.top + v.h * 0.14, v.top + v.h * 0.76), 1.45);
    const countToCast = Math.min(n, ids.length);
    for (let k = 0; k < countToCast; k++) {
      let best = null;
      for (let t = 0; t < 48; t++) {
        const r = spread * Math.sqrt(Math.random());
        const a = Math.random() * Math.PI * 2;
        const p = { x: clamp(at.x + r * Math.cos(a), ...inX), y: clamp(at.y + r * Math.sin(a), ...inY) };
        const stoneGap = taken.reduce((m, q) => Math.min(m, Math.hypot(p.x - q.x, (p.y - q.y) * (stone.w / stone.h))), 99);
        const obsGap = allObs.reduce((m, o) => Math.min(m, Math.hypot(p.x - o.x, p.y - o.y) - (o.r + stone.w * 0.55)), 99);
        const score = obsGap < 0 ? obsGap * 10 - 10 : Math.min(stoneGap, obsGap + stone.w * 0.35);
        if (!best || score > best.score) best = { ...p, score, stoneGap, obsGap };
        if (stoneGap > stone.w * 1.05 && obsGap > 0.15) break;
      }
      taken.push(best);
      inTheAir += 1;
      const tid = setTimeout(() => {
        pendingTimers = pendingTimers.filter((id) => id !== tid);
        inTheAir = Math.max(0, inTheAir - 1);
        const cur = activeRunesEntry();
        if (!cur || cur.model !== model) return;
        const card = model.throwTopCard({ faceUp: Math.random() < 0.55 });
        if (!card) return;
        cur.sim.castStone(card.id, {
          from,
          to: best,
          rz: Math.random() * Math.PI * 2,
          onLand: (bounce) => audio.playStoneLand ? audio.playStoneLand(bounce > 0) : audio.playCardLand(bounce > 0),
        });
        onChange();
      }, k * 48);
      pendingTimers.push(tid);
    }
    vibrate(20);
    const whip = clamp(vx !== 0 ? -vx * 6.5 : speed * 3.8, -9.5, 9.5);
    impulseTassels(whip - 2.4, whip + 3.1);
    if (audio.playStoneRattle) audio.playStoneRattle(1.0, Math.min(4, Math.max(2, countToCast)));
    else audio.playCardThrow();
  }

  function startGather(h) {
    if (!h || h.mode !== 'pending') return;
    const entry = activeRunesEntry();
    if (!entry || entry.isParked || !entry.model.deckIds.length) return;
    h.mode = 'gather';
    h.n = 1;
    bag.classList.add('is-held');
    jostle();
    count.textContent = '1';
    count.hidden = false;
    if (audio.playStoneRattle) audio.playStoneRattle(0.8, 2 + (h.n > 3 ? 1 : 0));
    else if (audio.playStoneClick) audio.playStoneClick(0.95);
    else audio.playCardLand(false);
    vibrate(8);
    h.tickTimer = setInterval(() => {
      const cur = activeRunesEntry();
      if (!cur || cur.isParked || h.n >= Math.min(MAX_HANDFUL, cur.model.deckIds.length)) return;
      h.n += 1;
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
    if (!held) return;
    clearTimeout(held.holdTimer);
    clearInterval(held.tickTimer);
    if (held.mode === 'move') endMoveBag?.(held.x0 + held.dx, held.y0 + held.dy, true);
    held = null;
    bag.classList.remove('is-held', 'is-moving', 'is-jostle');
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
    audio.unlock?.();
    try { bag.setPointerCapture(e.pointerId); } catch {}
    const now = performance.now();
    const h = held = {
      id: e.pointerId,
      mode: 'pending',
      parkedTap: entry.isParked,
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
    h.dx = e.clientX - h.x0;
    h.dy = e.clientY - h.y0;
    const now = performance.now();
    h.trail.push({ x: e.clientX, y: e.clientY, t: now });
    while (h.trail.length > 2 && now - h.trail[0].t > 120) h.trail.shift();
    const dist = Math.hypot(h.dx, h.dy);

    if (h.mode === 'pending' && dist >= 14) {
      if (h.parkedTap) {
        startMove(h);
        activateBag?.();
        return;
      }
      const { speed } = releaseVelocity(h.trail, e.clientX, e.clientY, now);
      if (speed >= 0.72 && dist >= 18 && activeRunesEntry()?.model.deckIds.length) {
        clearTimeout(h.holdTimer);
        startGather(h);
      } else {
        startMove(h);
      }
    }
    if (h.mode === 'move') moveBag?.(e.clientX, e.clientY);
    if ((h.mode === 'move' || h.mode === 'gather') && !h.parkedTap) {
      const cur = activeRunesEntry();
      if (cur && cur.model.deckIds.length > 1) {
        const { speed } = releaseVelocity(h.trail, e.clientX, e.clientY, now);
        if (speed > 0.10) audio.playBagShake?.(Math.min(1, speed / 1.0));
      }
    }
  });

  bag.addEventListener('pointerup', (e) => {
    if (held?.id !== e.pointerId) return;
    const h = held;
    const now = performance.now();
    const { vx, vy, speed } = releaseVelocity(h.trail, e.clientX, e.clientY, now);
    const dist = Math.hypot(e.clientX - h.x0, e.clientY - h.y0);
    clearTimeout(h.holdTimer);
    clearInterval(h.tickTimer);
    held = null;
    bag.classList.remove('is-held', 'is-moving', 'is-jostle');
    count.hidden = true;

    if (h.mode === 'move') {
      endMoveBag?.(e.clientX, e.clientY, false);
      audio.playBagSet ? audio.playBagSet() : audio.playDeckPickOrSet?.(false);
      return;
    }
    if (h.mode === 'pending') {
      if (h.parkedTap) activateBag?.();
      return;
    }
    // Safety valve: if the reader held briefly then gently slid the bag somewhere else, move it instead of casting.
    if (dist >= 28 && speed < 0.24) {
      endMoveBag?.(e.clientX, e.clientY, false);
      audio.playBagSet ? audio.playBagSet() : audio.playDeckPickOrSet?.(false);
      return;
    }
    // Flicked or held-and-tipped
    let x = e.clientX + vx * 150;
    let y = e.clientY + vy * 150;
    if (dist < 28) {
      const v = view();
      x = v.left + v.w / 2;
      y = v.top + v.h * 0.56;
    }
    cast(h.n, x, y, speed, vx);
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

    if (cloth) {
      const want = entry && (out || inTheAir) && !sweeping ? 1 : 0;
      const rate = want ? 4.8 : 3.2; // delta-time smooth across 60Hz & 120Hz ProMotion Safari
      cloth.alpha = clamp(cloth.alpha + (want ? rate : -rate) * dt, 0, 1);
      if (!out && !inTheAir && cloth.alpha === 0) cloth = null;
    }
    renderer.runeCloth = entry && cloth?.alpha > 0 ? cloth : null;

    bag.hidden = note.hidden = !live;
    if (!live) { bagMotion = null; return drop(); }

    const { model, sim } = entry;
    const home = sim.getDeckAnchor();
    const stone = sim.cardSize();
    const mid = renderer.projectWorldToScreen(home.x, home.y, 0.2);
    const side = renderer.projectWorldToScreen(home.x + stone.w, home.y, 0.2);
    const fullness = 0.88 + 0.12 * clamp(model.deckIds.length / 24, 0, 1);
    const size = clamp(Math.abs(side.x - mid.x) * 2.2 * fullness, 84, 150);
    const ox = held?.mode === 'move' ? 0 : (held?.dx || 0);
    const oy = held?.mode === 'move' ? 0 : (held?.dy || 0);
    const tx = Math.round(mid.x - size / 2 + ox);
    const ty = Math.round(mid.y - size * 0.68 + oy);
    bag.style.width = `${size}px`;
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

    if (reduceMotion()) {
      tasselL.a = KNOT_L.rest; tasselL.v = 0;
      tasselR.a = KNOT_R.rest; tasselR.v = 0;
    } else {
      const zeta = 3.5;
      const tiltComp = held?.mode === 'gather' ? 0.085 : 0;
      for (const [st, cfg] of [[tasselL, KNOT_L], [tasselR, KNOT_R]]) {
        const rest = cfg.rest + tiltComp;
        const drive = (-ax * Math.cos(st.a) + ay * Math.sin(st.a)) * 0.0024;
        const acc = -(cfg.omega * cfg.omega) * (st.a - rest) - zeta * st.v + drive;
        st.v = clamp(st.v + acc * dt, -16, 16);
        st.a = clamp(st.a + st.v * dt, -1.15, 1.15);
      }
    }
    renderTassel('l', KNOT_L, tasselL);
    renderTassel('r', KNOT_R, tasselR);

    const v = view();
    const aboveY = Math.round(mid.y - size * 0.68 - 40);
    const noteY = aboveY < v.top + 66 ? Math.round(mid.y + size * 0.60 + 8) : aboveY;
    const noteX = Math.round(clamp(mid.x, v.left + 84, v.left + v.w - 84));
    note.style.transform = `translate3d(${noteX}px,${noteY}px,0) translateX(-50%)`;

    if (held?.mode === 'gather') hint.textContent = 'Flick to cast · hold for more';
    else if (held?.mode === 'move') hint.textContent = 'Drag to move · top strip puts away';
    else hint.textContent = 'Hold to cast · drag to move';
    hint.hidden = entry.isParked || (Boolean(out) && !held);
    gatherBtn.hidden = entry.isParked || !out || Boolean(held);

    // If switched to another deck while runes sit parked with stones out, cancel stale cast timers
    if (!s.active && entry.isParked && pendingTimers.length) clearPendingCast();
  }
  requestAnimationFrame(frame);

  return { gather: sweepBack };
}
