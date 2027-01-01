// The 24 hours before a new or full Moon: the ritual (moon-rite.js) is set out on the table, and a small stone Moon,
// in its true phase, lies at the edge. Tap it and the view
// lifts to the sky the way the orrery does; the matching intention candle can be brought back down to the table.
// It gives way to everything else on the cloth and is painted under the cards. Nothing leaves the device.
import { nearMoon, moonFor, previewTime, exactLine, previewHost, WORDS, ourRitual, HOUSES, pickSpot, isClear } from './moon-days.js?v=1';
import { initMoonRite } from './moon-rite.js?v=3';
import { loadNatal, chartFor, houseOf } from '../sky/natal.js?v=5';
import { LIFT_MS, clamp, smooth, mix, liftStage, skyCamera, starField, paintNight, paintStars, paintCloth, carryTable, restTable } from '../sky/look-up.js?v=158';

const KEY = 'mm_moon_v1'; // { id, away, done, paper, bowl }: what was put away, and where things lie. Never any words.
const SIZE = 1.05, HALF = SIZE * 0.4;
const BOX = { l: HALF, r: HALF, b: HALF, t: HALF };
const PITCH = 41 * Math.PI / 180; // high enough that the table leaves the view

let lib = null;
const loadLib = () => (window.Astronomy ? Promise.resolve(window.Astronomy) : (lib ||= new Promise((ok, no) => {
  const s = document.createElement('script');
  s.src = new URL('../astronomy-engine.js', import.meta.url);
  s.onload = () => ok(window.Astronomy);
  s.onerror = () => { lib = null; s.remove(); no(); };
  document.head.appendChild(s);
})));

// The near side: the dark plains and brightest craters roughly where they are. x to the right, y up, in Moon radii.
const SEAS = [[-0.3, 0.52, 0.32, 0.28], [0.28, 0.44, 0.19, 0.17], [0.46, 0.14, 0.24, 0.17], [0.8, 0.28, 0.08, 0.11], [0.74, -0.08, 0.12, 0.19],
  [0.53, -0.26, 0.1, 0.1], [-0.68, 0.22, 0.2, 0.42], [-0.45, 0.02, 0.24, 0.18], [-0.22, -0.34, 0.2, 0.17], [-0.6, -0.4, 0.11, 0.11], [0.05, 0.05, 0.1, 0.08]];
const CRATERS = [[-0.12, -0.68, 0.05, 0.55], [-0.33, 0.17, 0.045, 0.2], [-0.6, 0.14, 0.03, 0.13], [-0.67, 0.4, 0.025, 0.06]];
function surface(n) {
  const c = document.createElement('canvas'); c.width = c.height = n;
  const g = c.getContext('2d', { willReadFrequently: true }), R = n / 2, at = (x, y) => [R + x * R, R - y * R];
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  g.fillStyle = '#dcdbd8'; g.fillRect(0, 0, n, n);
  const blot = (x, y, rx, ry, colour, a) => {
    const [px, py] = at(x, y);
    g.save(); g.translate(px, py); g.scale(rx * R, ry * R);
    const f = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    f.addColorStop(0, `rgba(${colour},${a})`); f.addColorStop(0.6, `rgba(${colour},${a * 0.8})`); f.addColorStop(1, `rgba(${colour},0)`);
    g.fillStyle = f; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore();
  };
  for (const [x, y, rx, ry] of SEAS) {
    blot(x, y, rx * 1.25, ry * 1.25, '104,108,120', 0.5);
    for (let i = 0; i < 9; i++) blot(x + (rnd() - 0.5) * rx * 1.5, y + (rnd() - 0.5) * ry * 1.5, rx * (0.25 + rnd() * 0.4), ry * (0.25 + rnd() * 0.4), '92,96,110', 0.22);
  }
  for (let i = 0; i < 260; i++) { // the old, crowded highlands
    const x = rnd() * 2 - 1, y = rnd() * 2 - 1, r = 0.006 + rnd() ** 3 * 0.035;
    blot(x, y, r, r, '120,120,126', 0.2); blot(x - r * 0.4, y + r * 0.4, r * 0.7, r * 0.7, '250,250,248', 0.18);
  }
  for (const [x, y, r, ray] of CRATERS) {
    const [px, py] = at(x, y);
    for (let i = 0; i < 16; i++) {
      const a = i * 0.41 + rnd() * 0.3, len = ray * (0.4 + rnd() * 0.6) * R, w = r * R * 0.35;
      const f = g.createRadialGradient(px, py, 0, px, py, len); f.addColorStop(0, 'rgba(250,249,246,.5)'); f.addColorStop(1, 'rgba(250,249,246,0)');
      g.fillStyle = f; g.beginPath(); g.moveTo(px - Math.sin(a) * w, py + Math.cos(a) * w); g.lineTo(px + Math.cos(a) * len, py + Math.sin(a) * len); g.lineTo(px + Math.sin(a) * w, py - Math.cos(a) * w); g.fill();
    }
    blot(x, y, r * 1.5, r * 1.5, '252,251,248', 0.9); blot(x, y, r * 0.6, r * 0.6, '150,150,156', 0.5);
  }
  return g.getImageData(0, 0, n, n);
}
/** The Moon as a globe lit at this phase angle: 0 new, 90 first quarter, 180 full. The unlit part keeps a little earthlight. */
function moonDisc(n, angle, earth) {
  const img = surface(n), d = img.data, R = n / 2, a = angle * Math.PI / 180, lx = Math.sin(a), lz = -Math.cos(a);
  const dark = (1 - Math.cos(a + Math.PI)) / 2; // 1 at new Moon: the rim shows only then
  for (let j = 0, i = 0; j < n; j++) for (let k = 0; k < n; k++, i += 4) {
    const x = (k + 0.5 - R) / R, y = (j + 0.5 - R) / R, q = x * x + y * y, z = Math.sqrt(Math.max(0, 1 - q));
    const sun = smooth((x * lx + z * lz + 0.02) / 0.22) * (0.8 + 0.2 * z);
    const rim = dark * 0.5 * smooth((Math.sqrt(q) - 0.9) / 0.1), night = earth * (0.6 + 0.4 * z) + rim;
    d[i] = d[i] * Math.min(1, sun + night * 0.8); d[i + 1] = d[i + 1] * Math.min(1, sun + night * 0.9); d[i + 2] = d[i + 2] * Math.min(1, sun * 0.97 + night * 1.15);
    d[i + 3] = 255 * clamp((1 - Math.sqrt(q)) * R);
  }
  const c = document.createElement('canvas'); c.width = c.height = n; c.getContext('2d').putImageData(img, 0, 0);
  return c;
}
// On the table: the same Moon cut from stone, set in a dark pewter dish, with the thin shadow of something lying flat.
function tokenArt(angle) {
  const n = 256, c = document.createElement('canvas'); c.width = c.height = n;
  const g = c.getContext('2d'), m = n / 2, disc = (r, fill) => { g.fillStyle = fill; g.beginPath(); g.arc(m, m, r, 0, 7); g.fill(); };
  g.save(); g.shadowColor = 'rgba(0,0,0,.75)'; g.shadowBlur = 9; g.shadowOffsetX = 3; g.shadowOffsetY = 6; disc(103, '#22252d'); g.restore();
  const ring = g.createLinearGradient(50, 40, 200, 215);
  ring.addColorStop(0, '#d5d9e2'); ring.addColorStop(0.3, '#80869a'); ring.addColorStop(0.65, '#4a4f60'); ring.addColorStop(1, '#9ba1b1');
  disc(103, ring);
  const well = g.createLinearGradient(60, 50, 195, 205); well.addColorStop(0, '#14161d'); well.addColorStop(1, '#565c6e');
  disc(93, well);
  g.drawImage(moonDisc(256, angle, 0.24), m - 87, m - 87, 174, 174);
  const shine = g.createRadialGradient(m - 34, m - 40, 2, m - 34, m - 40, 62); shine.addColorStop(0, 'rgba(255,255,255,.34)'); shine.addColorStop(1, 'rgba(255,255,255,0)');
  disc(87, shine);
  const round = g.createRadialGradient(m - 14, m - 18, 52, m, m, 88); round.addColorStop(0, 'rgba(10,12,24,0)'); round.addColorStop(1, 'rgba(10,12,24,.42)');
  disc(87, round);
  return c;
}

export function initMoonRitual({ renderer, read, reducedMotion, candleApi, drawer, canDraw, draw }) {
  const candle = () => candleApi()?.state;
  const asked = previewHost(location.hostname) ? new URLSearchParams(location.search).get('moon') : null;
  const css = document.createElement('link');
  css.rel = 'stylesheet'; css.href = new URL('./moon.css?v=3', import.meta.url);
  document.head.appendChild(css);
  const btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'moon-token'; btn.hidden = true;
  document.body.appendChild(btn);

  let moon = null, A = null, spot = null, slide = null, art = null, angle = 0, view = null, alpha = 0, memo = {}, pretend = null, began = Date.now();
  const nowIs = () => pretend ? new Date(+pretend + Date.now() - began) : new Date();
  // A preview keeps nothing, so it can be tried again on the next load.
  if (!asked) try { memo = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* a fresh Moon */ }
  const save = (more) => { if (!moon) return; memo = { ...(memo.id === moon.id ? memo : { id: moon.id }), ...more }; if (!asked) try { localStorage.setItem(KEY, JSON.stringify(memo)); } catch { /* lasts until the page reloads */ } };
  const mine = (id) => memo.id === id ? memo : {};

  async function look() { // is there a Moon to mark today?
    if (view) return;
    if (!asked && !rite.busy && !nearMoon(Date.now())) { over(); return; }
    try { A = await loadLib(); } catch { return; }
    if (asked && !pretend) { pretend = previewTime(A, asked); if (!pretend) return; }
    if (view) return;
    const next = moonFor(A, nowIs());
    if (!next && moon && rite.busy) return; // the exact moment came in the middle of it: take your time
    if (!next || mine(next.id).away) { over(); return; }
    moon = next;
    rite.set(moon, Date.now() + (moon.at - nowIs()));
    angle = A.MoonPhase(nowIs());
    const key = `moon:${Math.round(angle / 2)}`;
    if (art?.key !== key) art = { key, canvas: tokenArt(angle) };
    btn.setAttribute('aria-label', `A small Moon on the table: ${WORDS[moon.name].title} in ${moon.sign}. Look up at it`);
  }
  const over = () => { if (rite.out) rite.clear(true); moon = null; };

  // ---- its place: the edge of what the screen shows, wherever nothing else is
  const fingers = new Set();
  addEventListener('pointerdown', (e) => fingers.add(e.pointerId), true);
  for (const type of ['pointerup', 'pointercancel']) addEventListener(type, (e) => fingers.delete(e.pointerId), true);
  addEventListener('blur', () => fingers.clear());
  const uncovered = (s, w = HALF, h = w) => [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h], [w, -h], [-w, -h]].every(([dx, dy]) => {
    const p = renderer.projectWorldToScreen(s.x + dx, s.y + dy, 0);
    if (p.x < 4 || p.y < 4 || p.x > innerWidth - 4 || p.y > innerHeight - 4) return false;
    const over = document.elementFromPoint(p.x, p.y);
    return over === renderer.canvas || over === btn || Boolean(over?.classList.contains('moon-thing'));
  });
  function edgeSpots(v, box) {
    const out = [], x0 = v.minX + box.l, x1 = v.maxX - box.r, y0 = v.minY + box.b, y1 = v.maxY - box.t, low = mix(y0, y1, 0.3);
    for (let i = 0; i <= 14; i++) for (let j = 0; j <= 14; j++) {
      const x = mix(x0, x1, i / 14), y = mix(y0, y1, j / 14);
      out.push({ x, y, cost: Math.min(x - x0, x1 - x) * 2 + Math.abs(y - low) * 0.5 + (x < 0 ? 0.1 : 0) });
    }
    return out.sort((a, b) => a.cost - b.cost);
  }
  const roomy = (table) => ({ items: table.items, keepClear: table.keepClear.map((k) => ({ ...k, box: { l: k.box.l + 0.32, r: k.box.r + 0.32, b: k.box.b + 0.32, t: k.box.t + 0.32 } })) });
  const busy = () => Boolean(view || document.querySelector('.sky') || document.getElementById('drawer-scrim')?.classList.contains('is-open')
    || document.body.classList.contains('dice-box-active') || document.body.classList.contains('box-open')
    || window.__CARD_ENGINE__?.sim.inspectedCardId || window.__CARD_ENGINE__?.sim.isInHand);
  const rite = initMoonRite({ renderer, candle: candleApi, drawer, reducedMotion, read, busy, uncovered, save, onBurned: () => open(true) });
  look();
  setInterval(look, 60e3);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) look(); });
  let nextLook = 0, full = false, nextTry = 0;
  function settle(now) {
    if (now < nextLook || fingers.size || slide) return;
    nextLook = now + 150;
    if (busy()) return;
    const table = read();
    if (!table) return;
    const still = Math.abs((renderer.camera?.targetZoom ?? 1) - (renderer.camera?.zoom ?? 1)) < 0.01;
    const box = roomy(table);
    if (spot && isClear(spot, BOX, box, 0)) { full = false; return; }
    if (!still) return;
    const to = pickSpot(edgeSpots(table.view, BOX), BOX, box, uncovered) || pickSpot(edgeSpots(table.view, BOX), BOX, table, uncovered);
    full = !to; // no room: it waits out of sight until there is some
    if (!to) return;
    if (!spot || alpha < 0.05 || reducedMotion()) spot = { x: to.x, y: to.y };
    else slide = { from: spot, to: { x: to.x, y: to.y }, start: now };
  }

  const tokenOnScreen = () => {
    const q = renderer.projectWorldToScreen(spot.x, spot.y, 0), e = renderer.projectWorldToScreen(spot.x + HALF, spot.y, 0), n = renderer.projectWorldToScreen(spot.x, spot.y + HALF, 0);
    return { cx: q.x, cy: q.y, S: Math.hypot(e.x - q.x, e.y - q.y), flat: Math.min(1, Math.hypot(n.x - q.x, n.y - q.y) / Math.max(1, Math.hypot(e.x - q.x, e.y - q.y))) };
  };
  let last = 0;
  addEventListener('mm:frame', () => {
    const now = performance.now(), dt = Math.min(100, now - last); last = now;
    const guide = window.__CARD_ENGINE__?.getGuideStep?.() !== 'done';
    if (moon && !guide && !rite.out && !mine(moon.id).done && now > nextTry && !fingers.size && !busy() && !document.querySelector('.candle-sheet, .cr-focus')) {
      nextTry = now + 400; // the ritual is set out first, then the Moon finds an edge
      const table = read();
      if (table) rite.arrive(mine(moon.id));
    }
    if (moon && !guide) settle(now);
    if (slide) {
      const k = clamp((now - slide.start) / 340), e = 1 - (1 - k) ** 3;
      spot = { x: mix(slide.from.x, slide.to.x, e), y: mix(slide.from.y, slide.to.y, e) };
      if (k >= 1) slide = null;
    }
    const want = moon && spot && !guide && !full && !view?.moving ? 1 : 0;
    alpha = view?.moving || reducedMotion() ? want : clamp(alpha + Math.sign(want - alpha) * dt / 600);
    if (renderer.mats) renderer.mats.loose = [...(spot && art && alpha > 0 ? [{ slot: 'moon', ...art, x: spot.x, y: spot.y, w: SIZE, h: SIZE, alpha }] : []), ...rite.step(now, guide)];
    btn.hidden = !want || Boolean(slide) || busy();
    if (btn.hidden) return;
    const t = tokenOnScreen(), w = Math.max(44, t.S * 2.1), h = Math.max(44, t.S * t.flat * 2.1);
    btn.style.cssText = `left:${(t.cx - w / 2).toFixed(1)}px;top:${(t.cy - h / 2).toFixed(1)}px;width:${w.toFixed(1)}px;height:${h.toFixed(1)}px`;
  });
  btn.addEventListener('click', () => open());

  // ---- looking up
  function houseLine() {
    try {
      const saved = loadNatal(), chart = saved && chartFor(A, saved), house = chart && houseOf(moon.lon, chart.asc);
      return house ? `In your birth chart it falls in house ${house}, the part of life about ${HOUSES[house - 1]}.` : '';
    } catch { return ''; }
  }
  function open(burned = false) {
    if (view || !moon) return;
    if (!spot) { if (!burned) return; spot = { x: 0, y: 0 }; full = true; }
    document.querySelector('.candle-sheet .cr-close')?.click();
    const from = tokenOnScreen(), still = reducedMotion(), w = WORDS[moon.name], kind = w.candle, out = candle(), ready = rite.out;
    const deck = renderer.canvas, box = deck.getBoundingClientRect();
    const el = document.createElement('div');
    el.className = 'sky moon-sky' + (still ? ' is-faded' : '');
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', `${w.title} in ${moon.sign}`);
    el.innerHTML = `<canvas aria-hidden="true"></canvas>
      <div class="sky-top"><button type="button" class="sky-back">Back to the table</button></div>
      <div class="moon-words"><h2 tabindex="-1"></h2><p class="moon-when"></p><p class="moon-line"></p><p class="moon-house"></p>
        <button type="button" class="moon-main"></button><button type="button" class="moon-draw">Draw one card</button>
        <details><summary>How people mark this Moon</summary><p class="moon-copy"></p><p class="moon-ours"></p><p class="moon-links"></p></details>
        <button type="button" class="moon-away">Put this Moon away</button></div>`;
    const q = (sel) => el.querySelector(sel), put = (sel, text) => { q(sel).textContent = text; q(sel).hidden = !text; };
    put('h2', `${w.title} in ${moon.sign}`); put('.moon-when', exactLine(moon, nowIs())); put('.moon-line', burned ? w.after : w.line);
    put('.moon-house', houseLine()); put('.moon-copy', w.copy); put('.moon-ours', ourRitual(kind));
    q('.moon-links').append('Read more: ', ...w.links.flatMap(([name, href], i) => {
      const a = document.createElement('a'); a.href = href; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = name;
      return i ? [' · ', a] : [a];
    }));
    // A candle that is already burning is left alone.
    const keep = out?.lit && out.kind !== kind ? out.kind : null;
    put('.moon-main', ready ? 'Go to the paper' : keep ? `Go to your burning ${keep} candle` : out?.kind === kind ? `Go to your ${kind} candle` : out ? `Swap in the ${kind} candle` : `Bring out the ${kind} candle`);
    q('.moon-draw').hidden = ready || !canDraw();
    if (burned) { for (const sel of ['.moon-main', '.moon-draw', '.moon-away', 'details', '.moon-house']) q(sel).remove(); }
    document.body.appendChild(el);
    const words = q('.moon-words'), canvas = q('canvas'), g = canvas.getContext('2d'), stars = starField(), disc = moonDisc(512, angle, moon.name === 'new' ? 0.17 : 0.07), little = art.canvas;
    const state = view = { t: still ? 1 : 0, dir: 1, start: performance.now(), moving: !still, after: null };
    const lit = (1 - Math.cos(angle * Math.PI / 180)) / 2;
    if (still) requestAnimationFrame(() => el.classList.remove('is-faded'));
    const finish = () => {
      removeEventListener('keydown', onKey); cancelAnimationFrame(state.raf); restTable(deck);
      el.remove(); view = null;
      look();
      if (burned) rite.settleAsh();
      if (state.after) state.after(); else if (burned) document.getElementById('btn-draw')?.focus({ preventScroll: true }); else { btn.hidden = !moon; btn.focus({ preventScroll: true }); }
    };
    const close = (after = null) => {
      if (state.dir < 0) return;
      state.after = after; state.dir = -1; state.start = performance.now() - (1 - state.t) * LIFT_MS;
      el.classList.add('is-leaving'); words.inert = true;
      if (still) { el.classList.add('is-faded'); setTimeout(finish, 360); }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); close(); }
      if (e.key !== 'Tab') return;
      const all = [...el.querySelectorAll('button, summary, a')].filter((n) => n.getClientRects().length), first = all[0], end = all.at(-1);
      if (e.shiftKey ? document.activeElement === first : document.activeElement === end) { e.preventDefault(); (e.shiftKey ? end : first).focus(); }
    };
    addEventListener('keydown', onKey);
    q('.sky-back').addEventListener('click', () => close());
    // After the paper has burned the view comes back down by itself, once there has been time to read and look.
    if (burned && !still) setTimeout(() => close(), LIFT_MS + 9500);
    q('.moon-main')?.addEventListener('click', () => close(() => {
      if (ready) { rite.write(); return; }
      const have = candle();
      if (have) candleApi()?.place(have.x, have.y, keep || kind);
      else { const at = rite.candleSpot || spot; candleApi()?.place(at.x, at.y, kind); }
    }));
    q('.moon-draw')?.addEventListener('click', () => close(() => { if (canDraw()) draw(); }));
    q('.moon-away')?.addEventListener('click', () => {
      save({ away: true, done: true }); rite.clear(true); moon = null; close(() => document.getElementById('btn-draw')?.focus({ preventScroll: true }));
    });

    let focused = false;
    function frame(now) {
      const W = el.clientWidth, H = el.clientHeight, dpr = Math.min(2, devicePixelRatio || 1);
      if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); }
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!still) state.t = clamp(state.dir > 0 ? (now - state.start) / LIFT_MS : 1 - (now - state.start) / LIFT_MS);
      if (!still && state.dir < 0 && state.t <= 0) { finish(); return; }
      const { go, tilt } = liftStage(state.t), big = Math.min(W * 0.31, H * 0.185);
      const at = { x: mix(from.cx, W / 2, go), y: mix(from.cy, H * 0.29, go) - Math.sin(Math.PI * go) * H * 0.02, r: from.S * (big / from.S) ** go };
      const { far, settled, horizon } = skyCamera(W, H, PITCH, tilt);
      const s = 1 + go * 1.2, side = s * from.cx; // the table grows with the view, and its cloth always fills the width
      if (!still) carryTable(deck, box, { x: from.cx, y: from.cy }, { x: Math.max(side + W * (1 - s), Math.min(side, at.x)), y: from.cy + tilt * H * 0.5 }, s);
      g.clearRect(0, 0, W, H);
      if (horizon > 0) {
        g.save(); g.beginPath(); g.rect(0, 0, W, horizon); g.clip();
        paintNight(g, W, H, horizon);
        g.translate(0, horizon - settled); paintStars(g, stars, far, angle, now, still);
        g.restore();
      }
      paintCloth(g, W, H, horizon, state.t);
      const glow = at.r * 2.6, halo = g.createRadialGradient(at.x, at.y, at.r * 0.9, at.x, at.y, glow);
      const strong = (0.1 + 0.3 * lit) * go;
      halo.addColorStop(0, `rgba(214,222,255,${strong})`); halo.addColorStop(0.4, `rgba(190,202,255,${strong * 0.3})`); halo.addColorStop(1, 'rgba(190,202,255,0)');
      g.fillStyle = halo; g.beginPath(); g.arc(at.x, at.y, glow, 0, 7); g.fill();
      // It leaves its dish as it rises, turning from a stone lying flat to a globe that faces you.
      const bend = mix(from.flat, 1, smooth(go * 1.6)), real = smooth(state.t / 0.45);
      g.save(); g.translate(at.x, at.y); g.scale(1, bend);
      if (real < 1) { g.globalAlpha = real > 0.5 ? 2 - real * 2 : 1; const s = at.r * SIZE / HALF / 2; g.drawImage(little, -s, -s, s * 2, s * 2); }
      if (real > 0) { const s = at.r * mix(174 / 256 * SIZE / HALF / 2, 1, real); g.globalAlpha = Math.min(1, real * 2); g.beginPath(); g.arc(0, 0, s * 0.985, 0, 7); g.fillStyle = '#080a16'; g.fill(); g.drawImage(disc, -s, -s, s * 2, s * 2); }
      g.restore();
      const shown = smooth((state.t - 0.74) / 0.26);
      q('.sky-top').style.opacity = String(tilt); words.style.opacity = String(shown); words.style.visibility = shown > 0.02 ? 'visible' : 'hidden';
      if (shown > 0.05 && !focused) { focused = true; q('h2').focus({ preventScroll: true }); }
      state.raf = requestAnimationFrame(frame);
    }
    state.raf = requestAnimationFrame(frame);
  }
  return { get items() { return rite.items; }, move: rite.move, keep: rite.keep };
}
