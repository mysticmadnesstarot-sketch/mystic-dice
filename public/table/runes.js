// Runes aren't dealt like cards. They live in a bag: hold it to gather a handful, flick to cast them onto a
// white cloth. They stay where they land; drag one back onto the bag, or Gather them all.
const RUNES = 'elder-futhark';
const MAX_HANDFUL = 9;

const BAG = `<svg viewBox="0 0 120 130" aria-hidden="true">
<ellipse cx="60" cy="118" rx="46" ry="8" fill="#000" opacity=".38"/>
<path d="M40 40C18 56 9 82 17 101c7 16 27 19 43 19s36-3 43-19c8-19-1-45-23-61z" fill="#6b4a32"/>
<path d="M40 40C22 58 18 84 27 104c-9-4-13-13-13-23 0-16 9-31 26-41z" fill="#000" opacity=".22"/>
<path d="M41 41C36 29 31 24 34 17c5 6 9 3 13-1 4 7 8 6 13 0 5 6 9 7 13 0 4 4 8 7 13 1 3 7-2 12-7 24z" fill="#7d573b"/>
<path d="M39 41c13 5 29 5 42 0" fill="none" stroke="#d9c7a3" stroke-width="4" stroke-linecap="round"/>
<path d="M74 43c6 9 7 17 3 25M72 43c-1 10 3 17 10 21" fill="none" stroke="#d9c7a3" stroke-width="2.4" stroke-linecap="round"/></svg>`;

export function createRuneCast({ state, renderer, audio, onChange }) {
  const style = document.createElement('style');
  style.textContent = `
.rune-bag{position:fixed;left:0;top:0;z-index:6;padding:0;border:0;background:none;touch-action:none;cursor:grab;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
.rune-bag svg{width:100%;height:100%;display:block;transition:transform .16s ease}
.rune-bag.is-held{cursor:grabbing}
.rune-bag.is-held svg{transform:rotate(-7deg) scale(1.08)}
.rune-count{position:absolute;right:2%;top:2%;min-width:26px;height:26px;border-radius:13px;background:#f4efe4;color:#3b1d16;font:600 14px/26px system-ui,sans-serif;text-align:center}
.rune-note{position:fixed;left:0;top:0;z-index:6;transform:translate(-50%,0);display:flex;gap:8px;align-items:center;white-space:nowrap;font:500 13px/1.3 system-ui,sans-serif;color:#f4efe4;text-shadow:0 1px 3px #000}
.rune-note button{font:inherit;color:#f4efe4;background:rgba(28,22,52,.7);border:1px solid rgba(255,255,255,.35);border-radius:16px;padding:6px 14px;cursor:pointer}
.rune-bag[hidden],.rune-note[hidden],.rune-count[hidden],.rune-note [hidden]{display:none}`;
  document.head.append(style);

  const bag = document.createElement('button');
  bag.type = 'button';
  bag.className = 'rune-bag';
  bag.setAttribute('aria-label', 'Rune bag. Hold to gather a handful, then flick to cast.');
  bag.innerHTML = `${BAG}<span class="rune-count" hidden></span>`;
  bag.hidden = true;
  const note = document.createElement('div');
  note.className = 'rune-note';
  note.innerHTML = '<span></span><button type="button">Gather</button>';
  note.hidden = true;
  document.body.append(bag, note);
  const count = bag.querySelector('.rune-count');
  const [hint, gatherBtn] = note.children;

  let held = null; // { id, n, x0, y0, dx, dy, trail, timer }
  let cloth = null; // where this cast's cloth lies
  let sweeping = false;
  let inTheAir = 0; // stones leaving the hand but not yet on the model's books
  const vibrate = (ms) => { try { navigator.vibrate?.(ms); } catch {} };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // The cloth and its stones always land where they can be seen, whatever the throw or the zoom
  const onTable = (x, y) => renderer.screenToTable(x, y, 0.05);
  function view() {
    const w = window.innerWidth, h = window.innerHeight;
    const half = Math.min(w * 0.43, h * 0.26, 300);
    return { w, h, half, minX: half + 4, maxX: w - half - 4, minY: h * 0.17 + half * 0.8, maxY: Math.max(h * 0.17 + half * 0.8, h * 0.8 - half * 0.8) };
  }

  function cast(n, clientX, clientY, speed) {
    const { model, sim } = state();
    const stone = sim.cardSize();
    const v = view();
    if (!cloth || !model.tableIds.length) {
      const sx = clamp(clientX, v.minX, Math.max(v.minX, v.maxX));
      const sy = clamp(clientY, v.minY, v.maxY);
      const mid = onTable(sx, sy);
      const hw = Math.abs(onTable(sx + v.half, sy).x - mid.x);
      const hh = Math.abs(onTable(sx, sy - v.half * 0.8).y - onTable(sx, sy + v.half * 0.8).y) / 2;
      cloth = { x: mid.x, y: mid.y, hw, hh, alpha: cloth?.alpha || 0 };
    }
    const inX = [cloth.x - Math.max(0, cloth.hw - stone.w * 1.1), cloth.x + Math.max(0, cloth.hw - stone.w * 1.1)];
    const inY = [cloth.y - Math.max(0, cloth.hh - stone.h * 0.9), cloth.y + Math.max(0, cloth.hh - stone.h * 0.9)];
    const aim = onTable(clientX, clientY);
    const at = { x: clamp(aim.x, ...inX), y: clamp(aim.y, ...inY) };
    // a handful spreads with its size, and further the harder it is thrown
    const spread = stone.w * (0.9 + 0.62 * Math.sqrt(n)) * (1 + Math.min(1, speed / 2.2) * 0.7);
    const taken = model.tableIds.map((id) => sim.bodies.get(id)).filter(Boolean).map((b) => ({ x: b.tableX, y: b.tableY }));
    // shake the bag
    const ids = model.deckIds;
    for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
    const from = renderer.screenToTable(clamp(clientX, 30, v.w - 30), clamp(clientY, v.h * 0.15, v.h * 0.75), 1.4);
    for (let k = 0; k < n; k++) {
      let best = null;
      for (let t = 0; t < 30; t++) {
        const r = spread * Math.sqrt(Math.random());
        const a = Math.random() * Math.PI * 2;
        const p = { x: clamp(at.x + r * Math.cos(a), ...inX), y: clamp(at.y + r * Math.sin(a), ...inY) };
        const gap = taken.reduce((m, q) => Math.min(m, Math.hypot(p.x - q.x, (p.y - q.y) * (stone.w / stone.h))), 99);
        if (!best || gap > best.gap) best = { ...p, gap };
        if (gap > stone.w * 1.02) break;
      }
      taken.push(best);
      inTheAir += 1;
      setTimeout(() => {
        inTheAir -= 1;
        const s = state();
        if (s.model !== model) return;
        const card = model.throwTopCard({ faceUp: Math.random() < 0.55 });
        if (!card) return;
        s.sim.castStone(card.id, { from, to: best, rz: Math.random() * Math.PI * 2 });
        audio.playCardLand(false);
        onChange();
      }, k * 45);
    }
    vibrate(20);
    audio.playCardThrow();
  }

  function drop() {
    if (!held) return;
    clearInterval(held.timer);
    held = null;
    bag.classList.remove('is-held');
    count.hidden = true;
  }
  bag.addEventListener('pointerdown', (e) => {
    const { model } = state();
    if (held || sweeping || !model.deckIds.length) return;
    e.preventDefault();
    audio.unlock?.();
    try { bag.setPointerCapture(e.pointerId); } catch {}
    const h = held = { id: e.pointerId, n: 1, x0: e.clientX, y0: e.clientY, dx: 0, dy: 0, trail: [{ x: e.clientX, y: e.clientY, t: performance.now() }] };
    bag.classList.add('is-held');
    count.textContent = '1';
    count.hidden = false;
    h.timer = setInterval(() => {
      if (h.n >= Math.min(MAX_HANDFUL, state().model.deckIds.length)) return;
      h.n += 1;
      count.textContent = String(h.n);
      audio.playCardLand(false);
      vibrate(8);
    }, 260);
  });
  bag.addEventListener('pointermove', (e) => {
    if (held?.id !== e.pointerId) return;
    held.dx = e.clientX - held.x0;
    held.dy = e.clientY - held.y0;
    const t = performance.now();
    held.trail.push({ x: e.clientX, y: e.clientY, t });
    while (held.trail.length > 2 && t - held.trail[0].t > 100) held.trail.shift();
  });
  bag.addEventListener('pointerup', (e) => {
    if (held?.id !== e.pointerId) return;
    const h = held;
    const last = h.trail[0];
    const dt = Math.max(16, performance.now() - last.t);
    const vx = (e.clientX - last.x) / dt, vy = (e.clientY - last.y) / dt; // px per ms
    const speed = Math.hypot(vx, vy);
    drop();
    let x = e.clientX + vx * 160, y = e.clientY + vy * 160;
    // let go without moving it: the handful is tipped out just above the bag
    if (Math.hypot(h.dx, h.dy) < 24) { x = window.innerWidth / 2; y = window.innerHeight * 0.64; }
    cast(h.n, x, y, speed);
  });
  bag.addEventListener('pointercancel', drop);
  // keyboard: Enter or space casts three
  bag.addEventListener('click', (e) => {
    if (e.detail !== 0 || sweeping) return;
    cast(Math.min(3, state().model.deckIds.length), window.innerWidth / 2, window.innerHeight * 0.45, 0.6);
  });
  gatherBtn.addEventListener('click', () => {
    const { model, sim } = state();
    if (sweeping) return;
    sweeping = true;
    const home = sim.getDeckAnchor();
    for (const id of model.tableIds) { const b = sim.bodies.get(id); if (b) { b.tableX = home.x; b.tableY = home.y; } }
    audio.playCardThrow();
    setTimeout(() => {
      sweeping = false;
      if (state().model !== model) return;
      model.gatherAllToDeck();
      onChange();
    }, 380);
  });

  function frame() {
    requestAnimationFrame(frame);
    const { model, sim } = state();
    const live = model.manifest?.id === RUNES && renderer.deckVisible && !sim.isInHand && !sim.isInspectingCard;
    const out = live ? model.tableIds.length + model.jumperAirIds.length + (model.heldCardId ? 1 : 0) : 0;
    if (cloth) {
      cloth.alpha = Math.max(0, Math.min(1, cloth.alpha + ((out || inTheAir) && !sweeping ? 0.09 : -0.06)));
      if (!out && !inTheAir && cloth.alpha === 0) cloth = null;
    }
    renderer.runeCloth = model.manifest?.id === RUNES && cloth?.alpha > 0 ? cloth : null;
    bag.hidden = note.hidden = !live;
    if (!live) return drop();
    const home = sim.getDeckAnchor();
    const stone = sim.cardSize();
    const mid = renderer.projectWorldToScreen(home.x, home.y, 0.2);
    const side = renderer.projectWorldToScreen(home.x + stone.w, home.y, 0.2);
    const size = clamp(Math.abs(side.x - mid.x) * 2.3, 84, 150);
    bag.style.width = `${size}px`;
    bag.style.height = `${size * 1.08}px`;
    bag.style.transform = `translate(${mid.x - size / 2 + (held?.dx || 0)}px,${mid.y - size * 0.6 + (held?.dy || 0)}px)`;
    note.style.transform = `translate(calc(${mid.x}px - 50%),${mid.y - size * 0.6 - 40}px)`;
    hint.textContent = held ? 'Flick to cast' : 'Hold the bag, then flick';
    hint.hidden = Boolean(out) && !held;
    gatherBtn.hidden = !out || Boolean(held);
  }
  requestAnimationFrame(frame);
}
