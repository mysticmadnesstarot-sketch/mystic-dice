// The I Ching, cast with three coins on the reading table. Six tosses build the hexagram from the bottom up.
const KEY = 'mm_coins_v1';
const R = 0.42; // coin radius, in table units
const SEATS = [[-0.62, 0.12], [0.62, 0.2], [0.02, -0.5]];
const TOSS_MS = 900;
const FLICK_MS = 450; // an upward swipe quicker than this tosses; anything slower drags the set
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const flip = () => (crypto.getRandomValues(new Uint8Array(1))[0] & 1 ? 3 : 2); // 3 plain side, 2 written side
const yang = (sum) => sum === 7 || sum === 9;
const changing = (sum) => sum === 6 || sum === 9;

export function initTableCoins({ renderer, drawer, audio }) {
  const css = document.createElement('link');
  css.rel = 'stylesheet'; css.href = new URL('./coins.css?v=1', import.meta.url);
  document.head.appendChild(css);
  const canvas = document.getElementById('deck-canvas'), stage = document.getElementById('stage');
  const layer = document.createElement('canvas');
  layer.className = 'coin-layer'; layer.setAttribute('aria-hidden', 'true'); document.body.appendChild(layer);
  const prompt = document.createElement('button');
  prompt.type = 'button'; prompt.className = 'coin-prompt'; prompt.hidden = true; document.body.appendChild(prompt);

  let state = null, changed = null, toss = null, press = null, card = null, drawn = '', book = null;
  try { state = JSON.parse(localStorage.getItem(KEY)); } catch { /* a fresh table */ }
  const write = () => { try { state ? localStorage.setItem(KEY, JSON.stringify(state)) : localStorage.removeItem(KEY); } catch { /* stays for this visit */ } };
  const done = () => state?.throws.length === 6;
  const hexagrams = () => (book ||= fetch('/cards/decks/iching/manifest.json').then((r) => r.json()).then((m) => new Map(m.cards.map((c) => [c.lines, c])))
    .catch((e) => { book = null; throw e; }));

  const seats = () => state.seats || SEATS;
  function throwCoins(power = 1) {
    if (!state || toss) return;
    if (!state || toss) return;
    if (done()) { read(); return; }
    const faces = SEATS.map(flip);
    const start = performance.now();
    // each cast scatters them somewhere new, still within their own patch of cloth
    const to = SEATS.map(([x, y]) => [x + (Math.random() - 0.5) * 0.36, y + (Math.random() - 0.5) * 0.36]);
    const origin = seats().map(([x, y]) => [x, y, 0]);
    audio?.playCoin(0.6);
    toss = { start, power, faces, to, origin, from: state.faces, turns: SEATS.map(() => 3 + Math.floor(Math.random() * 3)), spin: SEATS.map(() => (Math.random() - 0.5) * 2.4) };
    navigator.vibrate?.(12);
  }
  function land() {
    state.faces = toss.faces;
    state.seats = toss.to;
    [0, 0.07, 0.16].forEach((when) => audio?.playCoin(1, when));
    state.angles = state.angles.map((a, i) => a + toss.spin[i]);
    state.throws.push(toss.faces.reduce((a, b) => a + b, 0));
    toss = null; write(); navigator.vibrate?.(18);
    if (done()) setTimeout(read, 500);
  }

  function closeCard() { card?.remove(); card = null; }
  function read() {
    if (!done() || card) return;
    hexagrams().then((map) => {
      if (!done() || card) return;
      const now = map.get(state.throws.map((s) => (yang(s) ? '1' : '0')).join(''));
      const moving = state.throws.map((s, i) => (changing(s) ? i + 1 : 0)).filter(Boolean);
      const next = moving.length ? map.get(state.throws.map((s) => (yang(s) !== changing(s) ? '1' : '0')).join('')) : null;
      card = document.createElement('section');
      card.className = 'meaning-card coin-card'; card.dataset.state = 'peek'; card.setAttribute('aria-label', 'Your hexagram');
      card.innerHTML = `<div class="meaning-card-top" role="button" tabindex="0" aria-expanded="false">
          <div class="sheet-handle" aria-hidden="true"></div>
          <div class="meaning-card-head"><div class="meaning-title-row"><h2 class="meaning-card-title"></h2></div>
            <span class="meaning-chevron" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M6 15l6-6 6 6" /></svg></span></div>
          <p class="meaning-keywords-line"></p>
        </div>
        <div class="meaning-card-body"><p class="meaning-copy"></p><p class="meaning-guidance"></p><p class="meaning-context"></p><p class="meaning-meta"></p>
          <div class="coin-actions"><button type="button" data-act="again">Ask again</button><button type="button" data-act="close">Close</button></div></div>`;
      const put = (sel, text) => { const n = card.querySelector(sel); n.textContent = text; n.hidden = !text; };
      put('.meaning-card-title', `${now.name} · ${now.character} ${now.pinyin}`);
      put('.meaning-keywords-line', now.meaning.keywordsUp.join(' · '));
      put('.meaning-copy', now.meaning.upright);
      put('.meaning-guidance', next ? `Changing line${moving.length > 1 ? 's' : ''} ${moving.join(', ')}, counted from the bottom. This is moving toward ${next.name}: ${next.meaning.upright}` : 'No changing lines. Stay with this one.');
      put('.meaning-context', now.meaning.context);
      put('.meaning-meta', 'Three coins: the written side counts 2, the plain side 3. Short notes by MMTC, not a translation.');
      document.body.appendChild(card);
      const head = card.querySelector('.meaning-card-top');
      const tall = (on) => { card.dataset.state = on ? 'expanded' : 'peek'; head.setAttribute('aria-expanded', String(on)); };
      let pull = null;
      head.addEventListener('pointerdown', (e) => { pull = e.clientY; head.setPointerCapture?.(e.pointerId); });
      head.addEventListener('pointerup', (e) => {
        if (pull === null) return;
        const dy = e.clientY - pull; pull = null;
        if (dy > 30 && card.dataset.state === 'peek') closeCard(); else tall(Math.abs(dy) < 8 ? card.dataset.state === 'peek' : dy < 0);
      });
      head.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tall(card.dataset.state === 'peek'); } });
      card.querySelector('.coin-actions').addEventListener('click', (e) => {
        const act = e.target.closest('button')?.dataset.act;
        if (act === 'again') { state.throws = []; write(); }
        if (act) closeCard();
      });
    }).catch(() => { prompt.textContent = 'The book did not load. Tap to try again.'; });
  }

  // Drawing: everything lies on the cloth, so it is mapped through the table's own camera.
  const flat = (g, dpr, x, y, z = 0) => {
    const o = renderer.projectWorldToScreen(x, y, z), u = renderer.projectWorldToScreen(x + 1, y, z), v = renderer.projectWorldToScreen(x, y + 1, z);
    g.setTransform(dpr * (u.x - o.x), dpr * (u.y - o.y), dpr * (v.x - o.x), dpr * (v.y - o.y), dpr * o.x, dpr * o.y);
  };
  function face(g, written) { // drawn at radius 100
    const metal = g.createLinearGradient(-90, -90, 90, 90);
    ['#f3d89a', '#a57c3a', '#e2bf78', '#7d5a26', '#c9a05a'].forEach((c, i) => metal.addColorStop(i / 4, c));
    g.fillStyle = metal; g.beginPath(); g.arc(0, 0, 100, 0, 7); g.rect(24, -24, -48, 48); g.fill('evenodd');
    g.lineWidth = 9; g.strokeStyle = '#d9b46c'; g.beginPath(); g.arc(0, 0, 93, 0, 7); g.stroke(); g.strokeRect(-28, -28, 56, 56);
    g.lineWidth = 2; g.strokeStyle = 'rgba(60,36,8,.7)'; g.beginPath(); g.arc(0, 0, 86, 0, 7); g.stroke();
    g.strokeStyle = 'rgba(255,240,200,.35)'; g.lineWidth = 1;
    for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 32 + ((i * 37) % 54); g.beginPath(); g.moveTo(Math.cos(a) * r, Math.sin(a) * r); g.lineTo(Math.cos(a + 0.12) * (r + 9), Math.sin(a + 0.12) * (r + 9)); g.stroke(); }
    if (written) { // Kaiyuan tongbao, read top, bottom, right, left
      g.fillStyle = '#4a2f0c'; g.font = '700 40px "Noto Serif SC", "Songti SC", serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('開', 0, -57); g.fillText('元', 0, 60); g.fillText('通', 58, 2); g.fillText('寶', -58, 2);
    }
  }
  function paint(now) {
    const dpr = Math.min(2, devicePixelRatio || 1);
    if (layer.width !== Math.round(innerWidth * dpr) || layer.height !== Math.round(innerHeight * dpr)) { layer.width = Math.round(innerWidth * dpr); layer.height = Math.round(innerHeight * dpr); }
    const g = layer.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, layer.width, layer.height);
    const { x, y } = state, lift = press?.moving ? 0.18 : 0;
    // the hexagram, line one nearest you
    for (let i = 0; i < 6; i++) {
      const s = state.throws[i], ly = y - 2.05 + i * 0.19;
      flat(g, dpr, x, ly);
      g.fillStyle = s ? '#e9cf94' : 'rgba(255,255,255,.1)';
      const bar = (from, to) => { g.fillRect(from, -0.055, to - from, 0.11); };
      if (!s || yang(s)) bar(-0.95, 0.95); else { bar(-0.95, -0.18); bar(0.18, 0.95); }
      if (s && changing(s)) { // old lines are marked: a ring on yang, a cross on yin
        g.strokeStyle = '#e9cf94'; g.lineWidth = 0.035; g.beginPath();
        if (s === 9) g.arc(1.14, 0, 0.08, 0, 7); else { g.moveTo(1.07, -0.07); g.lineTo(1.21, 0.07); g.moveTo(1.07, 0.07); g.lineTo(1.21, -0.07); }
        g.stroke();
      }
    }
    const k = toss ? Math.min(1, (now - toss.start) / (still ? 1 : TOSS_MS)) : 0;
    seats().forEach((seat, i) => {
      let [dx, dy] = seat;
      let up = press?.flick ? 0.22 : 0;
      if (toss) { // from where they lay to where they land, over an arc; a harder flick goes higher
        const [ox, oy, oz] = toss.origin[i], [tx, ty] = toss.to[i];
        dx = ox + (tx - ox) * k; dy = oy + (ty - oy) * k;
        up = oz * (1 - k) + 1.7 * toss.power * 4 * k * (1 - k) * (1 - i * 0.12);
      }
      let side = state.faces[i], squash = 1;
      if (toss) { // an even number of half turns keeps the old side; odd shows the other
        const halves = toss.turns[i] * 2 + (toss.faces[i] === toss.from[i] ? 0 : 1), c = Math.cos(k * halves * Math.PI);
        squash = Math.max(0.08, Math.abs(c)); side = c >= 0 ? toss.from[i] : (toss.from[i] === 2 ? 3 : 2);
      }
      const turn = state.angles[i] + (toss ? toss.spin[i] * k : 0);
      flat(g, dpr, x + dx + 0.08 + up * 0.12, y + dy - 0.07);
      g.fillStyle = `rgba(0,0,0,${0.45 - up * 0.14})`; g.beginPath(); g.arc(0, 0, R * (1 + up * 0.12), 0, 7); g.fill();
      for (const [z, edge] of [[0.02, true], [0.045, true], [0.07, false]]) {
        flat(g, dpr, x + dx, y + dy, z + up + lift);
        g.scale(1, squash); g.rotate(turn); g.scale(R / 100, -R / 100);
        if (edge) { g.fillStyle = '#5c411a'; g.beginPath(); g.arc(0, 0, 100, 0, 7); g.rect(24, -24, -48, 48); g.fill('evenodd'); } else face(g, side === 2);
      }
    });
    if (toss && k >= 1) land();
  }

  const busy = () => {
    const engine = window.__CARD_ENGINE__;
    return stage?.classList.contains('guide-lock') || document.body.classList.contains('dice-box-active') || document.body.classList.contains('box-open')
      || document.querySelector('.sky') || engine?.sim.inspectedCardId || engine?.sim.isInHand
      || (!press?.moving && document.getElementById('drawer-scrim')?.classList.contains('is-open'));
  };
  function follow(now) {
    requestAnimationFrame(follow);
    const show = state && renderer.viewProj && !busy();
    layer.hidden = !show; prompt.hidden = !show || Boolean(card);
    if (!show) { drawn = ''; return; }
    const at = renderer.projectWorldToScreen(state.x, state.y + 1.05, 0);
    prompt.style.left = `${at.x}px`; prompt.style.top = `${at.y}px`;
    const text = toss ? '…' : done() ? 'Read your hexagram' : `Flick the coins up to toss · ${state.throws.length + 1} of 6`;
    if (prompt.textContent !== text) prompt.textContent = text;
    const key = [at.x, at.y, state.throws.length, innerWidth, innerHeight, Boolean(press?.moving), Boolean(press?.flick)].join();
    if (key === drawn && !toss) return;
    drawn = key;
    paint(now);
  }

  const hit = (cx, cy) => {
    const p = state && !layer.hidden && renderer.screenToTable(cx, cy, 0);
    return Boolean(p) && Math.abs(p.x - state.x) < 1.25 && p.y - state.y < 0.75 && p.y - state.y > -2.45;
  };
  addEventListener('pointerdown', (e) => {
    if (e.target !== canvas || !e.isPrimary || !hit(e.clientX, e.clientY)) return;
    e.stopImmediatePropagation(); e.preventDefault();
    const pt = renderer.screenToTable(e.clientX, e.clientY, 0);
    press = { pid: e.pointerId, sx: e.clientX, sy: e.clientY, ox: pt.x - state.x, oy: pt.y - state.y, moving: false, flick: false, at: performance.now() };
  }, true);
  addEventListener('pointermove', (e) => {
    if (!press || e.pointerId !== press.pid) return;
    e.stopImmediatePropagation();
    const dx = e.clientX - press.sx, dy = e.clientY - press.sy;
    if (!press.moving) {
      if (Math.hypot(dx, dy) < 10) return;
      const quick = performance.now() - press.at < FLICK_MS;
      if (quick && !done() && (press.flick || (dy < 0 && -dy > Math.abs(dx)))) { press.flick = true; return; }
    }
    press.flick = false; press.moving = true; closeCard();
    const pt = renderer.screenToTable(e.clientX, e.clientY, 0);
    if (!pt) return;
    state.x = pt.x - press.ox; state.y = pt.y - press.oy;
    drawer?.()?.updatePutAwayDropZone(true, e.clientY, 'iching-coins');
  }, true);
  const up = (e) => {
    if (!press || e.pointerId !== press.pid) return;
    e.stopImmediatePropagation();
    const { moving: moved, sx, sy, at } = press; press = null; drawn = '';
    if (!moved) {
      if (e.type !== 'pointerup') return;
      const ms = Math.max(30, performance.now() - at), rise = sy - e.clientY;
      if (done()) read();
      else if (rise > 30 && rise > Math.abs(e.clientX - sx) && ms < FLICK_MS * 1.5) throwCoins(Math.min(1.6, Math.max(0.7, rise / ms))); // px per ms
      return;
    }
    const away = drawer?.()?.finishPutAwayDrag(e.clientY, { cancelled: e.type === 'pointercancel', toolId: 'iching-coins' });
    if (away) remove(); else write();
  };
  addEventListener('pointerup', up, true);
  addEventListener('pointercancel', up, true);
  prompt.addEventListener('click', () => throwCoins());
  addEventListener('contextmenu', (e) => { if (press) e.preventDefault(); }, true);
  addEventListener('keydown', (e) => { if (e.key === 'Escape') closeCard(); });

  function remove() { closeCard(); toss = null; state = null; drawn = ''; write(); layer.hidden = prompt.hidden = true; changed?.(); }
  requestAnimationFrame(follow);
  return {
    place(x, y) {
      if (!state) { state = { x, y, throws: [], faces: [2, 2, 3], angles: [0.2, -0.35, 0.1] }; write(); }
      drawn = ''; hexagrams().catch(() => {}); changed?.();
    },
    remove,
    onChange(fn) { changed = fn; },
    get state() { return state; },
  };
}
