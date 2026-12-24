// The sky above the table: an armillary sphere peeks in from the top-left corner; tap it and the view
// goes to it and tilts up into today's sky. Positions are real (Astronomy Engine, MIT, sky/astronomy.min.js).
// The ring of signs is a chart of the zodiac (tropical), not your local horizon; the faint stars are decoration.
// No birth details or location yet.
const SIGNS = [
  ['Aries', 'Fire, cardinal', 'beginnings and nerve'], ['Taurus', 'Earth, fixed', 'patience and the senses'],
  ['Gemini', 'Air, mutable', 'curiosity and talk'], ['Cancer', 'Water, cardinal', 'home and care'],
  ['Leo', 'Fire, fixed', 'warmth and being seen'], ['Virgo', 'Earth, mutable', 'craft and attention'],
  ['Libra', 'Air, cardinal', 'balance and partnership'], ['Scorpio', 'Water, fixed', 'depth and change'],
  ['Sagittarius', 'Fire, mutable', 'travel and meaning'], ['Capricorn', 'Earth, cardinal', 'work and long horizons'],
  ['Aquarius', 'Air, fixed', 'ideas and community'], ['Pisces', 'Water, mutable', 'dreams and compassion'],
];
const BODIES = [
  ['Sun', '#ffd36b', 11, 'identity and vitality', 'Its light takes about eight minutes to reach you.'],
  ['Moon', '#e9edf5', 10, 'feeling and habit', 'It keeps the same face turned toward Earth.'],
  ['Mercury', '#b9c4cc', 5, 'thought and messages', 'A year there lasts 88 of our days.'],
  ['Venus', '#f3d6c4', 7, 'love and taste', 'It takes longer to turn once than to circle the Sun.'],
  ['Mars', '#e0795a', 6, 'drive and conflict', 'It holds Olympus Mons, the tallest known volcano.'],
  ['Jupiter', '#d9b48c', 9, 'growth and good fortune', 'It outweighs all the other planets put together, twice over.'],
  ['Saturn', '#d8c690', 8, 'limits and staying power', 'On average it is less dense than water.'],
];
const RAD = Math.PI / 180;
const wrap = (d) => ((d % 360) + 540) % 360 - 180;
const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

let lib = null;
const loadLib = () => (lib ||= new Promise((ok, no) => {
  const s = document.createElement('script');
  s.src = new URL('../astronomy-engine.js', import.meta.url);
  s.onload = () => ok(window.Astronomy);
  s.onerror = () => { lib = null; s.remove(); no(); };
  document.head.appendChild(s);
}));

function skyNow(A, date = new Date()) {
  const lonOf = (name, d) => name === 'Sun' ? A.SunPosition(d).elon
    : name === 'Moon' ? A.EclipticGeoMoon(d).lon
    : A.Ecliptic(A.GeoVector(name, d, true)).elon;
  const next = new Date(date.getTime() + 864e5);
  const bodies = BODIES.map(([name, colour, size, theme, fact]) => {
    const lon = lonOf(name, date);
    return { name, colour, size, theme, fact, lon, retro: wrap(lonOf(name, next) - lon) < 0 };
  });
  const angle = A.MoonPhase(date);
  const lit = Math.round(A.Illumination('Moon', date).phase_fraction * 100);
  const names = ['New Moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full Moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'];
  return { bodies, lit, phase: names[Math.floor(((angle + 22.5) % 360) / 45)] };
}

// ---- the armillary sphere, drawn from real circles in space ----
const rot = (p, ax, a) => {
  const c = Math.cos(a), s = Math.sin(a), [x, y, z] = p;
  return ax === 'x' ? [x, y * c - z * s, y * s + z * c] : ax === 'y' ? [x * c + z * s, y, -x * s + z * c] : [x * c - y * s, x * s + y * c, z];
};
function armillary(g, project, centre, R, spin, bodies, up = 'y') {
  const parts = [];
  const at = (p) => project(up === 'z'
    ? [centre[0] + p[0] * R, centre[1] + p[2] * R, centre[2] + p[1] * R]
    : [centre[0] + p[0] * R, centre[1] + p[1] * R, centre[2] + p[2] * R]);
  const ring = (r, place, width, tone) => {
    let prev = null;
    for (let i = 0; i <= 72; i++) {
      const a = (i / 72) * Math.PI * 2, p = place([Math.cos(a) * r, 0, Math.sin(a) * r]), q = at(p);
      if (prev && q && prev.q) {
        const from = prev.q; // held now: these draw later, after sorting
        const light = 0.55 + 0.45 * Math.max(0, Math.cos(a - 2.3));
        parts.push({ z: (q.z + from.z) / 2, draw: () => {
          const w = Math.max(1, (width * R * q.s));
          g.lineCap = 'round';
          g.strokeStyle = '#1a120a'; g.lineWidth = w + 1.5; g.beginPath(); g.moveTo(from.x, from.y); g.lineTo(q.x, q.y); g.stroke();
          g.strokeStyle = `rgb(${tone.map((v) => Math.round(v * light)).join(',')})`; g.lineWidth = w; g.stroke();
        } });
      }
      prev = { q };
    }
  };
  const brass = [224, 184, 112], dim = [176, 142, 92];
  const equator = (p) => rot(p, 'x', -45 * RAD);
  const ecliptic = (p) => equator(rot(rot(p, 'x', 23.44 * RAD), 'y', spin));
  ring(1.08, (p) => p, 0.075, dim);                        // horizon
  ring(1.02, (p) => rot(rot(p, 'x', 90 * RAD), 'y', 90 * RAD), 0.06, brass); // meridian
  ring(0.94, equator, 0.035, dim);
  ring(0.94, ecliptic, 0.11, brass);
  const dot = (p, r, colour, glow) => {
    const q = at(p); if (!q) return;
    parts.push({ z: q.z - 0.01, draw: () => {
      const rr = Math.max(1.5, r * R * q.s);
      const fill = g.createRadialGradient(q.x - rr * 0.35, q.y - rr * 0.35, rr * 0.1, q.x, q.y, rr);
      fill.addColorStop(0, '#fff'); fill.addColorStop(0.3, colour); fill.addColorStop(1, glow);
      g.fillStyle = fill; g.beginPath(); g.arc(q.x, q.y, rr, 0, 7); g.fill();
    } });
  };
  dot([0, 0, 0], 0.17, '#5b7fa8', '#14202f');              // the Earth at the middle
  for (const b of bodies || []) dot(ecliptic([Math.cos(b.lon * RAD) * 0.94, 0, Math.sin(b.lon * RAD) * 0.94]), 0.012 + b.size * 0.006, b.colour, b.colour);
  // stand
  const post = [[0, -1.08, 0], [0, -1.62, 0]].map(at);
  if (post[0] && post[1]) parts.push({ z: post[1].z + 0.02, draw: () => {
    g.strokeStyle = '#8d6e42'; g.lineWidth = 0.13 * R * post[0].s; g.lineCap = 'round';
    g.beginPath(); g.moveTo(post[0].x, post[0].y); g.lineTo(post[1].x, post[1].y); g.stroke();
  } });
  ring(0.55, (p) => [p[0], -1.62, p[2]], 0.12, dim);
  parts.sort((a, b) => b.z - a.z).forEach((p) => p.draw());
}

// ---- the great orrery: the close-up instrument. Brass rings seen at a slant, cropped by the screen.
// Each planet rides its own ring at its real zodiac longitude; ring sizes are for reading, not real distances.
const ORDER = ['Moon', 'Mercury', 'Venus', 'Sun', 'Mars', 'Jupiter', 'Saturn'];
function ball(g, x, y, r, light, mid, dark) {
  const f = g.createRadialGradient(x - r * 0.38, y - r * 0.42, r * 0.08, x, y, r);
  f.addColorStop(0, light); f.addColorStop(0.45, mid); f.addColorStop(1, dark);
  g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
}
const SKIN = {
  Sun: ['#fffbe2', '#ffc94d', '#b9650f'], Moon: ['#ffffff', '#c9cdd8', '#5d6273'], Mercury: ['#e6ebee', '#98a5ae', '#3d474e'],
  Venus: ['#fff2e6', '#e6bfa0', '#86573c'], Mars: ['#ffc0a0', '#c9603f', '#5d2314'], Jupiter: ['#fff0da', '#cfa377', '#6d4a2c'],
  Saturn: ['#fff6d2', '#cdb676', '#6b5a2e'],
};
function orrery(g, { cx, cy, S, az, bodies, lit }) {
  const k = 0.55;                                   // the slant
  const brass = (x0, x1) => {
    const f = g.createLinearGradient(x0, cy - S * 0.6, x1, cy + S * 0.4);
    ['#6e5129', '#f1d79a', '#a98449', '#e4c27e', '#5a4020'].forEach((c, i) => f.addColorStop(i / 4, c));
    return f;
  };
  const band = (r, w, dy, fill) => {
    g.beginPath();
    g.ellipse(cx, cy + dy, r + w / 2, (r + w / 2) * k, 0, 0, Math.PI * 2);
    g.ellipse(cx, cy + dy, Math.max(1, r - w / 2), Math.max(1, (r - w / 2) * k), 0, 0, Math.PI * 2);
    g.fillStyle = fill; g.fill('evenodd');
  };
  const ring = (r, w) => {
    band(r, w, w * 0.55, 'rgba(0,0,0,.45)');
    for (let d = Math.ceil(w * 0.3); d > 0; d -= 1) band(r, w, d, '#4a3419');
    band(r, w, 0, brass(cx - r, cx + r));
    band(r + w * 0.32, 1, 0, 'rgba(255,244,205,.7)');
    band(r - w * 0.3, 1, 0, 'rgba(50,32,12,.65)');
  };
  const on = (lon, r, lift = 0) => {
    const a = wrap(lon - az) * RAD;
    return { x: cx - Math.sin(a) * r, y: cy - Math.cos(a) * r * k - lift, depth: -Math.cos(a) };
  };

  // two great arches behind everything, side to side
  const arch = (rx, ry, tilt, w) => {
    g.lineCap = 'round';
    for (const [dw, style, dy] of [[w + 3, '#2a1c0c', 3], [w, brass(cx - rx, cx + rx), 0], [1.2, 'rgba(255,244,205,.65)', -w * 0.28]]) {
      g.lineWidth = dw; g.strokeStyle = style; g.beginPath(); g.ellipse(cx, cy + dy, rx, ry, tilt, Math.PI, Math.PI * 2); g.stroke();
    }
    for (let i = 1; i < 36; i++) {
      const a = Math.PI + (i / 36) * Math.PI, x = Math.cos(a) * rx, y = Math.sin(a) * ry;
      ball(g, cx + x * Math.cos(tilt) - y * Math.sin(tilt), cy + x * Math.sin(tilt) + y * Math.cos(tilt), i % 3 ? w * 0.13 : w * 0.24, '#fff0c4', '#b88f4e', '#3c2a12');
    }
  };
  arch(S * 1.04, S * 1.12, -0.16, S * 0.042);
  arch(S * 1.14, S * 0.9, 0.2, S * 0.028);

  // the zodiac dial, engraved, turning with the view
  const dial = S * 1.04, dw = S * 0.15;
  ring(dial, dw);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  SIGNS.forEach(([name], i) => {
    const a = on(i * 30, dial - dw / 2), b = on(i * 30, dial + dw / 2);
    g.strokeStyle = 'rgba(45,28,8,.8)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
    const m = on(i * 30 + 15, dial), l = on(i * 30 + 11, dial), r = on(i * 30 + 19, dial);
    let turn = Math.atan2(r.y - l.y, r.x - l.x);
    if (Math.abs(turn) > Math.PI / 2) turn -= Math.sign(turn) * Math.PI; // never upside down
    g.save(); g.translate(m.x, m.y); g.rotate(turn);
    g.font = `700 ${Math.max(9, S * 0.032)}px Georgia, serif`; g.fillStyle = '#2b1a07'; g.fillText(name.toUpperCase(), 0, 0); g.restore();
  });

  const radius = (i) => S * (0.31 + i * 0.096);
  for (let i = ORDER.length - 1; i >= 0; i--) ring(radius(i), S * 0.028);

  // arms, then planets from far to near
  const list = (bodies || []).map((b) => {
    const r = radius(ORDER.indexOf(b.name));
    return { b, r, foot: on(b.lon, r), top: on(b.lon, r, S * 0.085) };
  }).sort((a, b) => a.foot.depth - b.foot.depth);
  for (const { foot } of list) {
    g.strokeStyle = '#3a2810'; g.lineWidth = S * 0.012; g.beginPath(); g.moveTo(cx, cy); g.lineTo(foot.x, foot.y); g.stroke();
    g.strokeStyle = '#b58f52'; g.lineWidth = S * 0.006; g.stroke();
  }
  // the hub and the Earth
  for (let d = 0; d < 3; d++) { const w = S * (0.2 - d * 0.045); g.fillStyle = d === 2 ? '#d8b877' : brass(cx - w, cx + w); g.beginPath(); g.ellipse(cx, cy - d * S * 0.022, w / 2, w / 2 * k, 0, 0, 7); g.fill(); }
  const earth = { x: cx, y: cy - S * 0.15, r: S * 0.095 };
  ball(g, earth.x, earth.y, earth.r, '#cfe6ff', '#4b7bb0', '#0d1a30');

  const hits = [];
  for (const { b, foot, top } of list) {
    const size = S * (0.028 + b.size * 0.0028);
    g.strokeStyle = '#caa45f'; g.lineWidth = S * 0.01; g.beginPath(); g.moveTo(foot.x, foot.y); g.lineTo(top.x, top.y); g.stroke();
    ball(g, foot.x, foot.y, S * 0.013, '#fff0c4', '#b88f4e', '#3c2a12');
    if (b.name === 'Sun') {
      const halo = g.createRadialGradient(top.x, top.y, size * 0.7, top.x, top.y, size * 2.6);
      halo.addColorStop(0, 'rgba(255,196,80,.55)'); halo.addColorStop(1, 'rgba(255,196,80,0)');
      g.fillStyle = halo; g.beginPath(); g.arc(top.x, top.y, size * 2.6, 0, 7); g.fill();
    }
    const saturnRing = (from, to) => { g.strokeStyle = '#e9d8a4'; g.lineWidth = size * 0.22; g.beginPath(); g.ellipse(top.x, top.y, size * 1.8, size * 0.6, -0.25, from, to); g.stroke(); };
    if (b.name === 'Saturn') saturnRing(Math.PI, Math.PI * 2);
    ball(g, top.x, top.y, size, ...SKIN[b.name]);
    if (b.name === 'Jupiter') {
      g.save(); g.beginPath(); g.arc(top.x, top.y, size, 0, 7); g.clip(); g.fillStyle = 'rgba(120,70,35,.4)';
      for (const d of [-0.45, 0.05, 0.5]) g.fillRect(top.x - size, top.y + d * size, size * 2, size * 0.18);
      g.restore();
    }
    if (b.name === 'Saturn') saturnRing(0, Math.PI);
    g.font = '600 12px Inter, system-ui, sans-serif'; g.lineWidth = 3; g.lineJoin = 'round'; g.strokeStyle = 'rgba(10,8,18,.85)'; g.fillStyle = '#fff';
    const label = b.retro ? `${b.name} ℞` : b.name, ly = top.y - size - 10;
    g.strokeText(label, top.x, ly); g.fillText(label, top.x, ly);
    hits.push({ x: top.x, y: top.y, r: Math.max(24, size * 1.6), p: 0, b });
  }
  g.textBaseline = 'alphabetic';
  return { hits, earth };
}

export function initObservatory() {
  const stage = document.getElementById('stage');
  if (!stage) return;
  const css = document.createElement('link');
  css.rel = 'stylesheet'; css.href = new URL('./observatory.css?v=3', import.meta.url);
  document.head.appendChild(css);

  // The sphere stands on the reading table at the top-left corner, drawn with the table's own camera,
  // so mostly its foot shows. It stays put on the cloth when the view zooms or pans.
  const prop = document.createElement('canvas');
  prop.className = 'sky-prop'; prop.setAttribute('aria-hidden', 'true'); document.body.appendChild(prop);
  const peek = document.createElement('button');
  peek.type = 'button'; peek.className = 'sky-peek'; peek.setAttribute('aria-label', 'Look up at today’s sky');
  document.body.appendChild(peek);
  const R = 0.62;
  let view = null, anchor = null, drawn = '';

  const place = () => {
    const busy = stage.classList.contains('guide-lock') || document.getElementById('drawer-scrim')?.classList.contains('is-open')
      || document.body.classList.contains('dice-box-active');
    const table = window.__CARD_ENGINE__?.renderer;
    peek.hidden = prop.hidden = busy || Boolean(view) || !table?.viewProj;
    if (prop.hidden) { drawn = ''; return; }
    const top = document.querySelector('.sitebar')?.getBoundingClientRect().bottom || 56;
    anchor ||= table.screenToTable(4, top + 30, 0);
    const project = (p) => {
      const q = table.projectWorldToScreen(p[0], p[1], p[2]), side = table.projectWorldToScreen(p[0] + 1, p[1], p[2]);
      const e = table.eyePos;
      return { x: q.x, y: q.y, z: Math.hypot(p[0] - e[0], p[1] - e[1], p[2] - e[2]), s: Math.hypot(side.x - q.x, side.y - q.y) };
    };
    const foot = project([anchor.x, anchor.y, 0]);
    const key = [foot.x, foot.y, foot.s, innerWidth, innerHeight].map(Math.round).join();
    if (key === drawn) return;
    drawn = key;
    const dpr = Math.min(2, devicePixelRatio || 1);
    prop.width = Math.round(innerWidth * dpr); prop.height = Math.round(innerHeight * dpr);
    const g = prop.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const disc = (r, z, fill, dx = 0, dy = 0) => {
      g.beginPath();
      for (let i = 0; i <= 48; i++) {
        const a = (i / 48) * Math.PI * 2, q = project([anchor.x + dx + Math.cos(a) * r, anchor.y + dy + Math.sin(a) * r, z]);
        i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y);
      }
      g.fillStyle = fill; g.fill();
    };
    for (let i = 0; i < 5; i++) disc(R * (1.0 - i * 0.07), 0.002, 'rgba(0,0,0,.13)', R * 0.16, -R * 0.14); // shadow on the cloth
    const brass = g.createLinearGradient(foot.x - foot.s * R, foot.y - foot.s * R, foot.x + foot.s * R, foot.y + foot.s * R);
    brass.addColorStop(0, '#e8c98a'); brass.addColorStop(0.45, '#a27d46'); brass.addColorStop(1, '#4e3a1f');
    for (let i = 0; i <= 6; i++) disc(R * 0.72, i * 0.022, i < 6 ? '#3d2d18' : brass);
    disc(R * 0.56, 0.15, '#5c4526'); disc(R * 0.5, 0.17, brass); disc(R * 0.2, 0.22, '#3d2d18'); disc(R * 0.16, 0.26, brass);
    armillary(g, project, [anchor.x, anchor.y, R * 1.62 + 0.26], R, -0.6, null, 'z');
    const hit = Math.max(72, foot.s * R * 1.7);
    peek.style.cssText = `left:${foot.x - hit / 2}px;top:${Math.max(top, foot.y - hit / 2)}px;width:${hit}px;height:${hit}px`;
  };
  setInterval(place, 120); place();
  addEventListener('resize', () => { anchor = null; drawn = ''; });
  peek.addEventListener('click', open);

  async function open() {
    if (view) return;
    const el = document.createElement('div');
    el.className = 'sky';
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Today’s sky');
    el.innerHTML = `<canvas></canvas>
      <div class="sky-top"><button type="button" class="sky-back">Back to the table</button></div>
      <div class="sky-sheet" hidden><h2></h2><p></p><p class="sky-small"></p></div>`;
    document.body.appendChild(el);
    const canvas = el.querySelector('canvas'), g = canvas.getContext('2d');
    const state = view = { t: 0, start: performance.now(), dir: 1, az: 0, up: 0, goal: null, hits: [], raf: 0, data: null };
    place();
    const close = () => { if (state.dir < 0) return; state.dir = -1; state.start = performance.now() - (1 - state.t) * 1400; el.classList.add('is-leaving'); };
    el.querySelector('.sky-back').addEventListener('click', close);
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    addEventListener('keydown', onKey);

    const say = (title, text, small = '') => {
      el.querySelector('.sky-sheet').hidden = false;
      el.querySelector('h2').textContent = title;
      el.querySelector('p').textContent = text;
      el.querySelector('.sky-small').textContent = small;
    };
    const sign = (lon) => SIGNS[Math.floor(lon / 30) % 12];
    const showBody = (b) => {
      const [name, , about] = sign(b.lon);
      const extra = b.name === 'Moon' ? ` ${state.data.phase}, ${state.data.lit}% lit.` : b.retro ? ' It looks to be moving backward (retrograde).' : '';
      say(`${b.name} in ${name} ${Math.floor(b.lon % 30)}°`, `Today astrologers would point your ${b.theme} toward ${about}.${extra}`, b.fact);
      state.goal = { az: b.lon, up: 0 };
    };
    const showSign = (i) => say(SIGNS[i][0], `${SIGNS[i][1]}. Traditionally tied to ${SIGNS[i][2]}.`, 'Tropical zodiac: Aries begins at the March equinox.');
    const showOrrery = () => say('The orrery', 'Earth sits in the middle. Each ring carries one planet to where it is in the zodiac today.', 'Drag to turn it. Ring sizes are not real distances.');

    loadLib().then((A) => {
      if (view !== state) return;
      state.data = skyNow(A);
      const moon = state.data.bodies[1];
      state.az = moon.lon;
    }).catch(() => say('The sky is out of reach', 'The planet tables did not load. Check your connection and try again.'));

    let drag = null;
    canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, az: state.az, up: state.up, moved: false }; state.goal = null; canvas.setPointerCapture?.(e.pointerId); });
    canvas.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.hypot(dx, dy) > 8) drag.moved = true;
      if (drag.moved) { state.az = drag.az + dx * 0.3; state.up = Math.max(-8, Math.min(22, drag.up + dy * 0.1)); }
    });
    canvas.addEventListener('pointerup', (e) => {
      if (drag && !drag.moved) {
        const hit = state.hits.filter((h) => Math.hypot(h.x - e.clientX, h.y - e.clientY) < h.r).sort((a, b) => a.p - b.p)[0];
        hit?.go();
      }
      drag = null;
    });

    const stars = Array.from({ length: 620 }, (_, i) => {
      const r = (n) => { const v = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return v - Math.floor(v); };
      return { az: r(1) * 360, el: r(2) * 95 - 8, size: 0.4 + r(3) ** 4 * 1.8, a: 0.25 + r(4) * 0.6, tw: r(5) * 9 };
    });

    function frame(now) {
      const W = el.clientWidth, H = el.clientHeight, dpr = Math.min(2, devicePixelRatio || 1);
      if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); }
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const raw = still ? (state.dir > 0 ? 1 : 0) : Math.max(0, Math.min(1, state.dir > 0 ? (now - state.start) / 1400 : 1 - (now - state.start) / 1400));
      state.t = raw;
      if (state.dir < 0 && raw <= 0) return done();
      const k = raw * raw * (3 - 2 * raw);
      el.style.opacity = String(Math.min(1, raw * 4));
      if (state.goal) { state.az += wrap(state.goal.az - state.az) * 0.09; state.up += (state.goal.up - state.up) * 0.09; }
      // the camera walks up to the sphere (it starts off to the upper left) and tilts to the sky
      const pitch = (-45 + 62 * k + state.up * k) * RAD, yaw = 24 * (1 - k) * RAD;
      const f = (H / 2) / Math.tan(40 * RAD), eye = [0, 1.5, 0];
      const cam = (p) => rot(rot(p, 'y', -yaw), 'x', pitch);
      const project = (p) => {
        const c = cam([p[0] - eye[0], p[1] - eye[1], p[2] - eye[2]]);
        return c[2] > 0.3 ? { x: W / 2 + f * c[0] / c[2], y: H / 2 - f * c[1] / c[2], z: c[2], s: f / c[2] } : null;
      };
      const far = (az, elv) => {
        const c = cam([Math.sin(az * RAD) * Math.cos(elv * RAD), Math.sin(elv * RAD), Math.cos(az * RAD) * Math.cos(elv * RAD)]);
        return c[2] > 0.25 ? { x: W / 2 + f * c[0] / c[2], y: H / 2 - f * c[1] / c[2] } : null;
      };
      const horizon = H / 2 + f * Math.tan(pitch);
      const night = g.createLinearGradient(0, horizon - H * 1.2, 0, horizon);
      night.addColorStop(0, '#05060f'); night.addColorStop(0.6, '#101330'); night.addColorStop(1, '#3a2a48');
      g.fillStyle = night; g.fillRect(0, 0, W, H);
      for (const s of stars) {
        const q = far(s.az + state.az * 0.999, s.el); if (!q) continue;
        g.globalAlpha = s.a * (still ? 1 : 0.8 + 0.2 * Math.sin(now / 700 + s.tw));
        g.fillStyle = '#eef0ff'; g.beginPath(); g.arc(q.x, q.y, s.size, 0, 7); g.fill();
      }
      g.globalAlpha = 1;
      if (horizon < H) {
        const cloth = g.createLinearGradient(0, horizon, 0, H);
        cloth.addColorStop(0, '#1b1420'); cloth.addColorStop(1, '#2e232f');
        g.fillStyle = cloth; g.fillRect(0, horizon, W, H - horizon);
      }
      state.hits = [];
      // the ring of signs: longitude runs leftward, as it does across a northern sky
      const skyAt = (lon) => [-wrap(lon - state.az), 27 + 9 * Math.cos(wrap(lon - state.az) * RAD)];
      g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 1; g.beginPath();
      let pen = false;
      for (let lon = -90; lon <= 90; lon += 3) {
        const q = far(...skyAt(state.az + lon));
        if (!q) { pen = false; continue; }
        pen ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y); pen = true;
      }
      g.stroke();
      g.textAlign = 'center';
      SIGNS.forEach(([name], i) => {
        const [az, elv] = skyAt(i * 30), edge = far(az, elv), mid = skyAt(i * 30 + 15), q = far(mid[0], mid[1] - 4.5);
        if (edge) { g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(edge.x - 0.5, edge.y - 7, 1, 14); }
        if (!q || Math.abs(mid[0]) > 80) return;
        g.font = '600 13px Inter, system-ui, sans-serif'; g.fillStyle = 'rgba(232,226,255,.85)'; g.fillText(name.toUpperCase(), q.x, q.y);
        state.hits.push({ x: q.x, y: q.y - 4, r: 34, p: 2, go: () => showSign(i) });
      });
      // the same planets, faint and far off overhead
      for (const b of state.data?.bodies || []) {
        const [az, elv] = skyAt(b.lon);
        if (Math.abs(az) > 80) continue;
        const q = far(az, elv + 4); if (!q) continue;
        const halo = g.createRadialGradient(q.x, q.y, 0, q.x, q.y, b.size * 2.4);
        halo.addColorStop(0, '#fff'); halo.addColorStop(0.2, b.colour); halo.addColorStop(1, `${b.colour}00`);
        g.fillStyle = halo; g.beginPath(); g.arc(q.x, q.y, b.size * 2.4, 0, 7); g.fill();
      }
      // the orrery rises to meet the reader, larger than the screen
      const S = Math.min(W * 0.84, H * 0.5) * (0.45 + 0.55 * k);
      const made = orrery(g, { cx: W / 2, cy: H * 0.77 + (1 - k) * H * 0.4, S, az: state.az, bodies: state.data?.bodies });
      for (const h of made.hits) state.hits.push({ ...h, go: () => showBody(h.b) });
      state.hits.push({ x: made.earth.x, y: made.earth.y, r: made.earth.r * 1.4, p: 1, go: showOrrery });
      state.raf = requestAnimationFrame(frame);
    }
    function done() {
      removeEventListener('keydown', onKey);
      el.remove(); view = null; place();
    }
    state.raf = requestAnimationFrame(frame);
  }
}
