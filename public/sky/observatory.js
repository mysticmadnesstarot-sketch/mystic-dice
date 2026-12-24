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
function armillary(g, project, centre, R, spin, bodies) {
  const parts = [];
  const at = (p) => project([centre[0] + p[0] * R, centre[1] + p[1] * R, centre[2] + p[2] * R]);
  const ring = (r, place, width, tone) => {
    let prev = null;
    for (let i = 0; i <= 72; i++) {
      const a = (i / 72) * Math.PI * 2, p = place([Math.cos(a) * r, 0, Math.sin(a) * r]), q = at(p);
      if (prev && q && prev.q) {
        const light = 0.55 + 0.45 * Math.max(0, Math.cos(a - 2.3));
        parts.push({ z: (q.z + prev.q.z) / 2, draw: () => {
          const w = Math.max(1, (width * R * q.s));
          g.lineCap = 'round';
          g.strokeStyle = '#1a120a'; g.lineWidth = w + 1.5; g.beginPath(); g.moveTo(prev.q.x, prev.q.y); g.lineTo(q.x, q.y); g.stroke();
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

export function initObservatory() {
  const stage = document.getElementById('stage');
  if (!stage) return;
  const css = document.createElement('link');
  css.rel = 'stylesheet'; css.href = new URL('./observatory.css?v=1', import.meta.url);
  document.head.appendChild(css);

  const peek = document.createElement('button');
  peek.type = 'button'; peek.className = 'sky-peek'; peek.setAttribute('aria-label', 'Look up at today’s sky');
  const mini = document.createElement('canvas');
  mini.width = mini.height = 184; peek.appendChild(mini); document.body.appendChild(peek);
  const mg = mini.getContext('2d');
  armillary(mg, ([x, y, z]) => { const r = rot([x, y, z], 'x', -0.35), s = 4 / (4 + r[2]); return { x: 92 + r[0] * s * 64, y: 80 - r[1] * s * 64, z: r[2], s: s * 64 }; }, [0, 0, 0], 1, 0.6, null);

  const place = () => {
    const bar = document.querySelector('.sitebar')?.getBoundingClientRect();
    peek.style.top = `${(bar?.bottom || 56) + 4}px`;
    const busy = stage.classList.contains('guide-lock') || document.getElementById('drawer-scrim')?.classList.contains('is-open')
      || document.body.classList.contains('dice-box-active');
    peek.hidden = busy || Boolean(view);
  };
  let view = null;
  setInterval(place, 400); place();
  addEventListener('resize', place);
  peek.addEventListener('click', open);

  async function open() {
    if (view) return;
    const el = document.createElement('div');
    el.className = 'sky';
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Today’s sky');
    el.innerHTML = `<canvas></canvas>
      <div class="sky-top"><button type="button" class="sky-back">Back to the table</button><div class="sky-chips" role="group" aria-label="Sun, Moon and planets"></div></div>
      <div class="sky-sheet"><h2></h2><p></p><p class="sky-small"></p></div>`;
    document.body.appendChild(el);
    const canvas = el.querySelector('canvas'), g = canvas.getContext('2d');
    const state = view = { t: 0, start: performance.now(), dir: 1, az: 0, up: 0, goal: null, hits: [], raf: 0, data: null };
    place();
    const close = () => { if (state.dir < 0) return; state.dir = -1; state.start = performance.now() - (1 - state.t) * 1400; el.classList.add('is-leaving'); };
    el.querySelector('.sky-back').addEventListener('click', close);
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    addEventListener('keydown', onKey);

    const say = (title, text, small = '') => {
      el.querySelector('h2').textContent = title;
      el.querySelector('p').textContent = text;
      el.querySelector('.sky-small').textContent = small;
    };
    const today = new Date().toLocaleDateString(undefined, { month: 'long', day: 'numeric' });
    const sign = (lon) => SIGNS[Math.floor(lon / 30) % 12];
    const showBody = (b) => {
      const s = sign(b.lon)[0];
      const extra = b.name === 'Moon' ? ` ${state.data.phase}, ${state.data.lit}% lit.` : b.retro ? ' Retrograde: from Earth it seems to move backward.' : '';
      say(`${b.name} in ${s} ${Math.floor(b.lon % 30)}°`, `Astrologers link it with ${b.theme}.${extra}`, b.fact);
      state.goal = { az: b.lon, up: 0 };
    };
    const showSign = (i) => say(SIGNS[i][0], `${SIGNS[i][1]}. Traditionally tied to ${SIGNS[i][2]}.`, 'Tropical zodiac: Aries begins at the March equinox.');
    const showSphere = () => say('Armillary sphere', 'Rings for the horizon, the celestial equator and the Sun’s yearly path, with Earth at the middle.', 'Astronomers from China to Europe built these to model the sky.');

    say(`The sky today, ${today}`, 'Drag to look around. Tap a planet, a sign or the sphere.', 'Finding the planets…');
    loadLib().then((A) => {
      if (view !== state) return;
      state.data = skyNow(A);
      const moon = state.data.bodies[1];
      state.az = moon.lon;
      el.querySelector('.sky-small').textContent = `${state.data.phase}. Moon in ${sign(moon.lon)[0]}, Sun in ${sign(state.data.bodies[0].lon)[0]}.`;
      const chips = el.querySelector('.sky-chips');
      for (const b of state.data.bodies) {
        const c = document.createElement('button');
        c.type = 'button'; c.textContent = b.name; c.style.setProperty('--dot', b.colour);
        c.addEventListener('click', () => showBody(b));
        chips.appendChild(c);
      }
    }).catch(() => say('The sky is out of reach', 'The planet tables did not load. Check your connection and try again.'));

    let drag = null;
    canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, az: state.az, up: state.up, moved: false }; state.goal = null; canvas.setPointerCapture?.(e.pointerId); });
    canvas.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.hypot(dx, dy) > 8) drag.moved = true;
      if (drag.moved) { state.az = drag.az + dx * 0.14; state.up = Math.max(-8, Math.min(22, drag.up + dy * 0.1)); }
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
      // planets, lifted apart where they crowd together
      const placed = [];
      for (const b of state.data?.bodies || []) {
        const [az, elv] = skyAt(b.lon);
        if (Math.abs(az) > 80) continue;
        let lift = 0;
        while (placed.some((o) => Math.abs(o.az - az) < 9 && o.lift === lift)) lift++;
        placed.push({ az, lift });
        const q = far(az, elv + 4 + lift * 7); if (!q) continue;
        const halo = g.createRadialGradient(q.x, q.y, 0, q.x, q.y, b.size * 3);
        halo.addColorStop(0, b.colour); halo.addColorStop(0.28, b.colour); halo.addColorStop(0.34, `${b.colour}55`); halo.addColorStop(1, `${b.colour}00`);
        g.fillStyle = halo; g.beginPath(); g.arc(q.x, q.y, b.size * 3, 0, 7); g.fill();
        g.font = '500 12px Inter, system-ui, sans-serif'; g.fillStyle = '#fff';
        g.fillText(b.retro ? `${b.name} ℞` : b.name, q.x, q.y - b.size - 9);
        state.hits.push({ x: q.x, y: q.y, r: 28, p: 0, go: () => showBody(b) });
      }
      const centre = [0, 1.12, 4.2], R = 0.72, q = project(centre);
      if (q) {
        const spin = -0.6 - (1 - k) * 3.5 + (still ? 0 : Math.sin(now / 5200) * 0.12);
        armillary(g, project, centre, R, spin, state.data?.bodies);
        state.hits.push({ x: q.x, y: q.y, r: R * q.s * 1.1, p: 1, go: showSphere });
      }
      state.raf = requestAnimationFrame(frame);
    }
    function done() {
      removeEventListener('keydown', onKey);
      el.remove(); view = null; place();
    }
    state.raf = requestAnimationFrame(frame);
  }
}
