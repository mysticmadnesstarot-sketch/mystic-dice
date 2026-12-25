// The sky above the table: an orrery stands on the cloth at the top-left corner; tap it or drag toward it
// and the view travels over and tilts up into today's sky. Positions are real (Astronomy Engine, MIT).
// The ring of signs is a chart of the zodiac (tropical), not your local horizon; the faint stars are decoration.
// With your birth details (sky/natal.js) it also marks where each planet stood then and how today meets it.
import { loadNatal, chartFor, transits, houseOf, birthForm, natalAspects } from './natal.js?v=3';
import { loadOther, otherForm, contacts, contactLine, drawPair } from './connection.js?v=1';
import { dateBar, dayKey, momentOf, longDay, nextMoons } from './sky-date.js?v=1';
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

const rot = (p, ax, a) => {
  const c = Math.cos(a), s = Math.sin(a), [x, y, z] = p;
  return ax === 'x' ? [x, y * c - z * s, y * s + z * c] : ax === 'y' ? [x * c + z * s, y, -x * s + z * c] : [x * c - y * s, x * s + y * c, z];
};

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
let grain = null;
function grainTile() {
  if (grain) return grain;
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const x = c.getContext('2d');
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  x.fillStyle = '#808080'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) { // brushed streaks
    x.strokeStyle = rnd() < 0.5 ? `rgba(255,255,255,${0.14 + rnd() * 0.34})` : `rgba(0,0,0,${0.14 + rnd() * 0.34})`;
    x.lineWidth = 0.6 + rnd(); const px = rnd() * 256, py = rnd() * 256;
    x.beginPath(); x.moveTo(px, py); x.lineTo(px + 8 + rnd() * 30, py + (rnd() - 0.5) * 3); x.stroke();
  }
  for (let i = 0; i < 420; i++) { // pits and hammer marks
    const px = rnd() * 256, py = rnd() * 256, r = 0.6 + rnd() * rnd() * 5;
    x.fillStyle = `rgba(0,0,0,${0.18 + rnd() * 0.3})`; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill();
    x.fillStyle = 'rgba(255,255,255,.25)'; x.beginPath(); x.arc(px - r * 0.3, py + r * 0.5, r * 0.55, 0, 7); x.fill();
  }
  return (grain = c);
}
// Wear on the metal: hairline scratches and specks of dust, laid over the brass like a photo overlay.
let wear = null;
function wearTile() {
  if (wear) return wear;
  const c = document.createElement('canvas'); c.width = c.height = 384;
  const x = c.getContext('2d');
  let seed = 29;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  x.lineCap = 'round';
  for (let i = 0; i < 260; i++) {
    const px = rnd() * 384, py = rnd() * 384, a = rnd() * Math.PI, len = 6 + rnd() * rnd() * 90, bend = (rnd() - 0.5) * 8;
    x.strokeStyle = rnd() < 0.6 ? `rgba(255,248,226,${0.18 + rnd() * 0.5})` : `rgba(30,16,4,${0.2 + rnd() * 0.45})`;
    x.lineWidth = 0.35 + rnd() * 0.7;
    x.beginPath(); x.moveTo(px, py);
    x.quadraticCurveTo(px + Math.cos(a) * len / 2 + bend, py + Math.sin(a) * len / 2 - bend, px + Math.cos(a) * len, py + Math.sin(a) * len); x.stroke();
  }
  for (let i = 0; i < 1100; i++) {
    x.fillStyle = rnd() < 0.5 ? `rgba(255,244,214,${0.15 + rnd() * 0.45})` : `rgba(34,20,6,${0.2 + rnd() * 0.5})`;
    x.beginPath(); x.arc(rnd() * 384, rnd() * 384, 0.3 + rnd() ** 4 * 2.4, 0, 7); x.fill();
  }
  return (wear = c);
}
function orrery(g, { cx, cy, S, az, bodies, natal = null, pair = null, slant = 0.55, labels = 1 }) {
  const k = slant;
  const brass = (x0, x1) => {
    const f = g.createLinearGradient(x0, cy - S * 0.6, x1, cy + S * 0.4);
    ['#6e5129', '#f1d79a', '#a98449', '#e4c27e', '#5a4020'].forEach((c, i) => f.addColorStop(i / 4, c));
    return f;
  };
  const worked = g.createPattern(grainTile(), 'repeat');
  worked.setTransform(new DOMMatrix().translate(cx, cy).scale(Math.max(0.3, S / 260)));
  const worn = g.createPattern(wearTile(), 'repeat');
  worn.setTransform(new DOMMatrix().translate(cx, cy).scale(Math.max(0.35, S / 300)));
  const texture = (draw) => { g.save(); g.globalCompositeOperation = 'overlay'; draw(worked); g.globalCompositeOperation = 'soft-light'; draw(worked); g.globalCompositeOperation = 'source-over'; draw(worn); g.restore(); };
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
    texture((p) => band(r, w, 0, p));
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
    texture((p) => { g.lineWidth = w; g.strokeStyle = p; g.beginPath(); g.ellipse(cx, cy, rx, ry, tilt, Math.PI, Math.PI * 2); g.stroke(); });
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
  g.strokeStyle = 'rgba(45,28,8,.7)'; g.lineWidth = 1;
  for (let d = 0; d < 360; d += 5) { // degree marks cut into the dial's inner and outer edges
    const long = d % 10 ? 0.09 : 0.16;
    for (const [from, to] of [[dial - dw * 0.46, dial - dw * (0.46 - long)], [dial + dw * 0.46, dial + dw * (0.46 - long)]]) {
      const a = on(d, from), b = on(d, to); g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
    }
  }
  SIGNS.forEach((_, i) => { const q = on(i * 30, dial); ball(g, q.x, q.y, Math.max(1, S * 0.014), '#fff3cc', '#a98449', '#2e1f0b'); });
  g.textAlign = 'center'; g.textBaseline = 'middle';
  if (S > 150) SIGNS.forEach(([name], i) => {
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

  // where each planet stood at birth: a small ring left on its own track
  for (const b of pair ? [] : natal || []) {
    const q = on(b.lon, radius(ORDER.indexOf(b.name))), size = S * 0.026;
    g.strokeStyle = 'rgba(12,10,24,.9)'; g.lineWidth = size * 0.75; g.beginPath(); g.arc(q.x, q.y, size, 0, 7); g.stroke();
    g.strokeStyle = SKIN[b.name][0]; g.lineWidth = size * 0.4; g.beginPath(); g.arc(q.x, q.y, size, 0, 7); g.stroke();
  }

  const pairUp = () => pair && drawPair(g, { mine: natal, theirs: pair, on, radius: (name) => radius(ORDER.indexOf(name)), S, skin: SKIN, alpha: labels });

  // arms, then planets from far to near
  const list = (bodies || []).map((b) => {
    const r = radius(ORDER.indexOf(b.name));
    return { b, r, foot: on(b.lon, r), top: on(b.lon, r, S * 0.11) };
  }).sort((a, b) => a.foot.depth - b.foot.depth);
  for (const { foot } of list) {
    g.strokeStyle = '#3a2810'; g.lineWidth = S * 0.012; g.beginPath(); g.moveTo(cx, cy); g.lineTo(foot.x, foot.y); g.stroke();
    g.strokeStyle = '#b58f52'; g.lineWidth = S * 0.006; g.stroke();
  }
  const earth = { x: cx, y: cy - S * 0.14, r: S * 0.082 };
  const hub = () => { // the hub and the Earth
    for (let d = 0; d < 3; d++) { const w = S * (0.2 - d * 0.045); g.fillStyle = d === 2 ? '#d8b877' : brass(cx - w, cx + w); g.beginPath(); g.ellipse(cx, cy - d * S * 0.022, w / 2, w / 2 * k, 0, 0, 7); g.fill(); }
    ball(g, earth.x, earth.y, earth.r, '#cfe6ff', '#4b7bb0', '#0d1a30');
  };
  const hits = [], names = [];
  let hubDrawn = false;
  // far side first, then the Earth, then whatever rides in front of it
  for (const { b, foot, top } of list) {
    if (!hubDrawn && foot.depth >= 0) { hub(); hubDrawn = true; }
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
    names.push({ text: b.retro ? `${b.name} ℞` : b.name, x: top.x, y: top.y - size - 10 });
    hits.push({ x: top.x, y: top.y, r: Math.max(24, size * 1.6), p: 0, b });
  }
  if (!hubDrawn) hub();
  pairUp();
  g.font = '600 12px Inter, system-ui, sans-serif'; g.lineWidth = 3; g.lineJoin = 'round'; g.strokeStyle = 'rgba(10,8,18,.85)'; g.fillStyle = '#fff';
  g.globalAlpha = labels;
  for (const n of labels > 0.01 ? names : []) { g.strokeText(n.text, n.x, n.y); g.fillText(n.text, n.x, n.y); }
  g.globalAlpha = 1;
  g.textBaseline = 'alphabetic';
  return { hits, earth };
}

const QUESTIONS = {
  Sun: 'Where do you want to be seen today?', Moon: 'What would feel like looking after yourself?',
  Mercury: 'What needs saying, and to whom?', Venus: 'What do you want to enjoy or make beautiful?',
  Mars: 'Where is your energy asking to go?', Jupiter: 'What is ready to grow?', Saturn: 'What is worth sticking with?',
};
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const mix = (a, b, e) => a + (b - a) * e;
const clamp = (v) => Math.max(0, Math.min(1, v));
const smooth = (v) => { const c = clamp(v); return c * c * (3 - 2 * c); };

// Shear about the foot, so the foot stays planted and the top follows the table's perspective.
const leanOver = (g, lean, footY) => g.transform(1, 0, -lean, 1, lean * footY, 0);

// A turned brass pedestal, like a globe stand: the foot rests on the cloth and the rings ride above it.
const RISE = 1.15; // how far above the table the instrument sits, in its own radius units
function stand(g, { cx, cy, S, slant }, alpha) {
  if (alpha <= 0) return;
  g.save();
  g.globalAlpha = alpha;
  const disc = (r, dx, dy, fill) => { g.fillStyle = fill; g.beginPath(); g.ellipse(cx + dx, cy + dy, r, r * slant, 0, 0, 7); g.fill(); };
  const gold = (w) => {
    const f = g.createLinearGradient(cx - w, 0, cx + w, 0);
    ['#3c2a12', '#f4dc9f', '#9a7639', '#d9b76f', '#33230e'].forEach((c, i) => f.addColorStop(i / 4, c));
    return f;
  };
  const metal = (path) => {
    path(); g.fill();
    g.save(); path(); g.clip(); g.globalCompositeOperation = 'overlay';
    const pinned = new DOMMatrix().translate(cx, cy).scale(Math.max(0.3, S / 260)); // the wear rides with the metal
    const grainFill = g.createPattern(grainTile(), 'repeat'); grainFill.setTransform(pinned);
    g.fillStyle = grainFill;
    g.fillRect(cx - S * 1.2, cy - S * 1.6, S * 2.4, S * 2.4);
    g.globalCompositeOperation = 'source-over';
    const wearFill = g.createPattern(wearTile(), 'repeat'); wearFill.setTransform(pinned);
    g.fillStyle = wearFill;
    g.fillRect(cx - S * 1.2, cy - S * 1.6, S * 2.4, S * 2.4);
    g.restore();
  };
  for (let i = 0; i < 5; i++) disc(S * (0.98 - i * 0.07), S * 0.14, S * 0.14, 'rgba(0,0,0,.15)'); // shadow
  const tier = (r, y, thick) => {
    const ry = r * slant;
    g.fillStyle = gold(r);
    metal(() => { g.beginPath(); g.ellipse(cx, y, r, ry, 0, 0, Math.PI); g.ellipse(cx, y - thick, r, ry, 0, Math.PI, 0, true); g.closePath(); });
    metal(() => { g.beginPath(); g.ellipse(cx, y - thick, r, ry, 0, 0, 7); });
    g.strokeStyle = 'rgba(255,236,190,.55)'; g.lineWidth = 1; g.beginPath(); g.ellipse(cx, y - thick, r * 0.93, ry * 0.93, 0, 0, 7); g.stroke();
  };
  tier(S * 0.72, cy, S * 0.09); tier(S * 0.44, cy - S * 0.09, S * 0.08);
  const stem = () => { // turned column with a swell in the middle
    const y0 = cy - S * 0.17, y1 = cy - S * RISE, at = (k) => y0 + (y1 - y0) * k;
    g.beginPath(); g.moveTo(cx - S * 0.19, y0);
    g.bezierCurveTo(cx - S * 0.04, at(0.18), cx - S * 0.2, at(0.45), cx - S * 0.07, at(0.68));
    g.lineTo(cx - S * 0.1, y1); g.lineTo(cx + S * 0.1, y1); g.lineTo(cx + S * 0.07, at(0.68));
    g.bezierCurveTo(cx + S * 0.2, at(0.45), cx + S * 0.04, at(0.18), cx + S * 0.19, y0); g.closePath();
  };
  g.fillStyle = gold(S * 0.19); metal(stem);
  g.restore();
}
// The twelve zodiac constellations, from their catalogue positions turned into places along the Sun's path.
let figures = null;
const loadFigures = () => window.MMTCCONSTELLATIONS ? Promise.resolve() : new Promise((done, fail) => {
  const s = document.createElement('script'); s.src = '/constellation-data.js'; s.onload = done; s.onerror = fail; document.head.appendChild(s);
});
function zodiacFigures() {
  if (figures) return figures;
  if (!window.MMTCCONSTELLATIONS) return [];
  const e = 23.4393 * RAD;
  const place = ([ra, dec]) => {
    const a = ra * RAD, d = dec * RAD;
    const lon = Math.atan2(Math.sin(a) * Math.cos(e) + Math.tan(d) * Math.sin(e), Math.cos(a)) / RAD + 0.37; // precessed to today
    return { lon, lat: Math.asin(Math.sin(d) * Math.cos(e) - Math.cos(d) * Math.sin(e) * Math.sin(a)) / RAD };
  };
  return (figures = window.MMTCCONSTELLATIONS.filter((f) => f.id !== 'Oph').map((f) => f.geometry.coordinates.map((line) => line.map(place))));
}

export function initObservatory() {
  const stage = document.getElementById('stage');
  if (!stage) return;
  const css = document.createElement('link');
  css.rel = 'stylesheet'; css.href = new URL('./observatory.css?v=10', import.meta.url);
  document.head.appendChild(css);

  // The orrery lives in the drawer. Taking it out stands it on the cloth, drawn with the table's own camera
  // and redrawn every frame the table moves, so it stays where it was put.
  const prop = document.createElement('canvas');
  prop.className = 'sky-prop'; prop.setAttribute('aria-hidden', 'true'); document.body.appendChild(prop);
  const peek = document.createElement('button');
  peek.type = 'button'; peek.className = 'sky-peek'; peek.setAttribute('aria-label', 'Look up at today’s sky');
  document.body.appendChild(peek);
  let view = null, anchor = null, drawn = '', data = null, moving = null;
  const changed = () => dispatchEvent(new Event('mm:tools'));
  const remove = () => { anchor = null; drawn = ''; prop.hidden = peek.hidden = true; changed(); };
  // Take it out, or if it is already standing somewhere, carry the reader across the table to it.
  const bring = () => {
    const table = window.__CARD_ENGINE__?.renderer;
    if (!table?.viewProj) return;
    if (!anchor) {
      anchor = table.screenToTable(innerWidth / 2, innerHeight * 0.66, 0);
      drawn = '';
      changed();
      loadLib().then((A) => { data ||= skyNow(A); drawn = ''; }).catch(() => {});
      return;
    }
    table.camera.targetZoom = 1;
    table.camera.targetPanX = anchor.x;
    table.camera.targetPanY = anchor.y - table.baseTargetY + 1.1;
  };
  window.__MM_ORRERY__ = { place: bring, remove, get state() { return Boolean(anchor); }, get spot() { return view ? null : anchor; }, slideTo(x, y) { if (anchor && !moving) anchor = { x, y }; } };

  const tableSpot = () => {
    const table = window.__CARD_ENGINE__?.renderer;
    if (!table?.viewProj || !anchor) return null;
    const top = document.querySelector('.sitebar')?.getBoundingClientRect().bottom || 56;
    const q = table.projectWorldToScreen(anchor.x, anchor.y, 0);
    // sized where it stands, and leaning the way anything upright leans from this viewpoint
    const east = table.projectWorldToScreen(anchor.x + 1, anchor.y, 0), up = table.projectWorldToScreen(anchor.x, anchor.y, 1.6 * RISE);
    // Only a hint of lean: shearing the drawing any further slants its rings and planets on a wide screen.
    const lean = Math.max(-0.06, Math.min(0.06, (up.x - q.x) / Math.max(1, q.y - up.y)));
    return { cx: q.x, cy: q.y, S: Math.hypot(east.x - q.x, east.y - q.y) * 1.6, lean, slant: 0.62, top };
  };
  const az0 = () => data?.bodies[1].lon ?? 105;

  const sync = () => {
    if (view) { prop.hidden = true; return; }
    const busy = stage.classList.contains('guide-lock') || (!moving && document.getElementById('drawer-scrim')?.classList.contains('is-open'))
      || document.body.classList.contains('dice-box-active') || document.body.classList.contains('box-open')
      || Boolean(window.__CARD_ENGINE__?.sim.inspectedCardId || window.__CARD_ENGINE__?.sim.isInHand); // never over a card in hand
    const spot = busy ? null : tableSpot();
    peek.hidden = prop.hidden = !spot;
    if (!spot) { drawn = ''; return; }
    const key = [spot.cx, spot.cy, spot.S, spot.lean * 100].map((v) => v.toFixed(2)).join() + [innerWidth, innerHeight, Boolean(data), Boolean(moving?.lifted)].join();
    if (key === drawn) return;
    drawn = key;
    const dpr = Math.min(2, devicePixelRatio || 1);
    if (prop.width !== Math.round(innerWidth * dpr) || prop.height !== Math.round(innerHeight * dpr)) {
      prop.width = Math.round(innerWidth * dpr); prop.height = Math.round(innerHeight * dpr);
    }
    const g = prop.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, prop.width, prop.height); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const lift = moving?.lifted ? spot.S * 0.14 : 0;
    leanOver(g, spot.lean, spot.cy);
    stand(g, { ...spot, cy: spot.cy - lift }, 1);
    orrery(g, { ...spot, cy: spot.cy - spot.S * RISE - lift, az: az0(), bodies: data?.bodies, labels: 0 });
    const hit = Math.max(72, spot.S * 2), mid = spot.cy - spot.S * RISE * 0.7;
    const left = Math.max(0, spot.cx - hit / 2), up = Math.max(spot.top, mid - hit / 2);
    peek.style.cssText = `left:${left}px;top:${up}px;width:${Math.max(44, spot.cx + hit / 2 - left)}px;height:${Math.max(64, mid + hit / 2 - up)}px`;
  };
  // draw on the table's own frame, after its camera has moved, or the orrery trails a frame behind the cloth
  addEventListener('mm:frame', sync);
  const idle = () => { requestAnimationFrame(idle); sync(); };
  idle();
  addEventListener('resize', () => { drawn = ''; });

  // A tap looks up. Press and hold (or drag) picks it up: move it, or put it away like a deck.
  let skipTap = false;
  const tray = () => window.__CARD_ENGINE__?.drawer || null;
  peek.addEventListener('pointerdown', (e) => {
    const table = window.__CARD_ENGINE__?.renderer;
    const pt = table?.screenToTable(e.clientX, e.clientY, 0);
    if (!pt || !anchor) return;
    skipTap = false;
    peek.setPointerCapture?.(e.pointerId);
    moving = { pid: e.pointerId, sx: e.clientX, sy: e.clientY, ox: pt.x - anchor.x, oy: pt.y - anchor.y, lifted: false, dragged: false };
    moving.timer = setTimeout(() => { if (moving) { moving.lifted = true; navigator.vibrate?.(12); } }, 350);
  });
  peek.addEventListener('pointermove', (e) => {
    if (!moving || e.pointerId !== moving.pid) return;
    if (!moving.dragged && Math.hypot(e.clientX - moving.sx, e.clientY - moving.sy) < 10) return;
    moving.dragged = moving.lifted = true;
    const pt = window.__CARD_ENGINE__.renderer.screenToTable(e.clientX, e.clientY, 0);
    if (!pt) return;
    anchor = { x: pt.x - moving.ox, y: pt.y - moving.oy };
    tray()?.updatePutAwayDropZone(true, e.clientY, 'orrery');
  });
  const letGo = (e) => {
    if (!moving || e.pointerId !== moving.pid) return;
    const { lifted, dragged } = moving;
    clearTimeout(moving.timer); moving = null; skipTap = lifted; drawn = '';
    if (!dragged) return;
    const away = tray()?.finishPutAwayDrag(e.clientY, { cancelled: e.type === 'pointercancel', toolId: 'orrery' });
    if (away) remove();
  };
  peek.addEventListener('pointerup', letGo);
  peek.addEventListener('pointercancel', letGo);
  peek.addEventListener('contextmenu', (e) => e.preventDefault());
  peek.addEventListener('click', () => { if (!skipTap) open(); skipTap = false; });

  function open() {
    if (view) return null;
    const from = tableSpot();
    if (!from) return null;
    const deck = document.getElementById('deck-canvas'), box = deck.getBoundingClientRect();
    const el = document.createElement('div');
    el.className = 'sky';
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Today’s sky');
    el.innerHTML = `<canvas></canvas>
      <div class="sky-top"><button type="button" class="sky-back">Back to the table</button></div>
      <p class="sky-said" role="status"></p>
      <section class="meaning-card sky-card" data-state="hidden" aria-label="About the sky">
        <div class="meaning-card-top" role="button" tabindex="0" aria-expanded="false">
          <div class="sheet-handle" aria-hidden="true"></div>
          <div class="meaning-card-head">
            <div class="meaning-title-row"><h2 class="meaning-card-title"></h2></div>
            <span class="meaning-chevron" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M6 15l6-6 6 6" /></svg></span>
          </div>
          <p class="meaning-keywords-line"></p>
          <p class="sky-blurb"></p>
        </div>
        <div class="sky-me"></div>
        <div class="meaning-card-body"><p class="meaning-copy"></p><p class="meaning-guidance"></p><p class="meaning-context"></p><p class="meaning-meta"></p></div>
      </section>`;
    document.body.appendChild(el);
    const canvas = el.querySelector('canvas'), g = canvas.getContext('2d');
    const card = el.querySelector('.sky-card'), head = card.querySelector('.meaning-card-top');
    const length = 1900;
    const state = view = { t: 0, start: performance.now(), dir: 1, length, az: az0(), up: 0, goal: null, hits: [], raf: 0, tall: false, day: dayKey(), sky: null, was: null, moved: 0, rise: 0 };
    const close = () => {
      if (state.dir < 0) return;
      state.pair = null;
      setDay(dayKey(), false); // the table's orrery always shows today, so travel back on the way out
      state.dir = -1; state.start = performance.now() - (1 - state.t) * length; el.classList.add('is-leaving');
    };
    el.querySelector('.sky-back').addEventListener('click', close);
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      const form = el.querySelector('.sky-birth');
      if (form) form.remove(); else close();
    };
    addEventListener('keydown', onKey);

    const setTall = (tall) => { state.tall = tall; head.setAttribute('aria-expanded', String(tall)); };
    let pull = null;
    head.addEventListener('pointerdown', (e) => { pull = e.clientY; head.setPointerCapture?.(e.pointerId); });
    head.addEventListener('pointerup', (e) => {
      if (pull === null) return;
      const dy = e.clientY - pull; pull = null;
      setTall(Math.abs(dy) < 8 ? !state.tall : dy < 0);
    });
    head.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setTall(!state.tall); } });

    const say = ({ title, keys, blurb = '', copy, ask = '', note = '', meta = '' }) => {
      const put = (sel, text) => { const n = card.querySelector(sel); n.textContent = text; n.hidden = !text; };
      put('.meaning-card-title', title); put('.meaning-keywords-line', keys); put('.sky-blurb', blurb); put('.meaning-copy', copy);
      put('.meaning-guidance', ask); put('.meaning-context', note); put('.meaning-meta', meta);
      card.querySelector('.meaning-card-body').scrollTop = 0;
    };
    const sign = (lon) => SIGNS[Math.floor(lon / 30) % 12];
    // Where each planet is drawn right now: on its way from the last date to the one shown.
    const drawnBodies = (now = performance.now()) => {
      const k = smooth((now - state.moved) / 900);
      if (!state.was || k >= 1) return state.sky?.bodies;
      return state.sky.bodies.map((b, i) => ({ ...b, lon: state.was[i].lon + wrap(b.lon - state.was[i].lon) * k }));
    };
    const isToday = () => state.day === dayKey();
    const shownDay = () => longDay(momentOf(state.day));
    const setDay = (day, tell = true) => {
      if (!state.sky || day === state.day) return;
      state.was = still ? null : drawnBodies(); state.moved = performance.now();
      state.day = day; state.sky = skyNow(window.Astronomy, momentOf(day));
      if (!tell) return;
      if (showing === 'you') showYou(); else if (showing === 'sky') showSky(); else if (showing === 'pair') tabs();
      else if (showing === 'planet' && read) showBody(state.sky.bodies.find((b) => b.name === read)); else tabs();
      el.querySelector('.sky-said').textContent = `The planets now show ${isToday() ? 'today, ' : ''}${shownDay()}.`;
    };
    const bar = dateBar(el.querySelector('.sky-top'), (day) => setDay(day));
    bar.el.hidden = true; // until the planets are found
    let record = loadNatal(), chart = null, other = loadOther(), theirs = null, showing = 'sky';
    const me = card.querySelector('.sky-me');
    const onRings = (c) => c?.bodies.filter((b) => ORDER.includes(b.name) && !(b.name === 'Moon' && c.moonUnsure)) || null;
    const readChart = () => { chart = record && window.Astronomy ? chartFor(window.Astronomy, record) : null; state.natal = onRings(chart);
      theirs = chart && other ? chartFor(window.Astronomy, other) : null; };
    const button = (text, pressed, go) => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = text;
      if (pressed !== null) b.setAttribute('aria-pressed', String(pressed));
      b.addEventListener('click', go); me.appendChild(b);
    };
    const tabs = () => {
      // Two birth charts side by side: today's planets step aside, and so does the date they belong to.
      state.pair = showing === 'pair' && theirs ? onRings(theirs) : null;
      bar.el.hidden = Boolean(state.pair);
      const held = [...me.children].indexOf(document.activeElement);
      me.replaceChildren();
      if (!chart) { button('Add your birth details', null, editBirth); return; }
      button('The sky', showing === 'sky', () => { setTall(false); showSky(); });
      button(isToday() ? 'You today' : 'You then', showing === 'you', () => { setTall(false); showYou(); });
      button('Your chart', showing === 'chart', () => { showChart(); setTall(true); });
      button('Connection', showing === 'pair', () => { setTall(false); showPair(); });
      if (showing !== 'pair') button('Edit', null, editBirth);
      else button(theirs ? `Edit ${other.name}` : 'Add someone', null, editOther);
      me.children[held]?.focus(); // the buttons are rebuilt, so keep a keyboard reader's place
    };
    const editBirth = () => {
      if (!state.sky || el.querySelector('.sky-birth')) return;
      setTall(false);
      birthForm(el, {
        record,
        onSave: (next, kept) => { record = next; readChart(); showYou(kept ? '' : 'This browser would not save your details, so they last until you close the page.'); },
        onForget: () => { record = null; readChart(); showSky(); },
      });
    };
    const editOther = () => {
      if (!state.sky || el.querySelector('.sky-birth')) return;
      setTall(false);
      birthForm(el, {
        record: other, other: otherForm,
        onSave: (next, kept) => { other = next; readChart(); showPair(kept ? '' : 'This browser would not save their details, so they last until you close the page.'); },
        onForget: () => { other = null; readChart(); showPair(); },
      });
    };
    const showPair = (warning = '') => {
      showing = 'pair'; tabs();
      if (!theirs) {
        say({
          title: 'Connection', keys: 'Your chart beside one other person’s',
          blurb: 'See where your planets and theirs meet on the same zodiac. Add someone only if they are fine with it. Their details stay on this device and never go out with a reading.', copy: '',
        });
        return;
      }
      const name = other.name, list = contacts(chart, theirs).slice(0, 5), spot = (c, planet) => {
        const b = c.bodies.find((x) => x.name === planet);
        return planet === 'Moon' && c.moonUnsure ? 'left out' : `${sign(b.lon)[0]} ${planet === 'Moon' && c.timeUnknown ? '(degree not known)' : `${Math.floor(b.lon % 30)}°`}`;
      };
      const rise = (c) => c.asc === null ? 'not known' : `${sign(c.asc)[0]} ${Math.floor(c.asc % 30)}°`;
      const untimed = [chart.timeUnknown ? 'your' : '', theirs.timeUnknown ? `${name}’s` : ''].filter(Boolean).join(' and ');
      say({
        title: `You and ${name}`,
        keys: `○ You · ◆ ${name}`,
        blurb: list.length ? contactLine(list[0], name) : `No close contacts between your planets and ${name}’s. That says nothing for or against the two of you.`,
        copy: list.slice(1).map((c) => contactLine(c, name)).join('\n\n'),
        ask: 'These are leanings to notice and talk about, not a verdict on the two of you. Which one do you recognize?',
        note: [`Side by side, you then ${name}`, ...BODIES.map(([p]) => `${p}: ${spot(chart, p)} · ${spot(theirs, p)}`), `Rising: ${rise(chart)} · ${rise(theirs)}`,
          untimed ? `Without ${untimed} birth time there is no rising sign or houses, and the Moon is left out of the contacts because it moves too far in a day.` : '', warning].filter(Boolean).join('\n'),
        meta: 'Rings mark where your planets stood at birth, diamonds mark theirs, on the same tropical zodiac.',
      });
      state.goal = { az: chart.bodies.find((b) => b.name === (list[0]?.mine || 'Sun')).lon, up: 0 };
    };
    const NATAL_THEMES = { Sun: 'your sense of self', Moon: 'your feelings and habits', Mercury: 'how you think and talk', Venus: 'what you love', Mars: 'how you act', Jupiter: 'where you grow', Saturn: 'your commitments', Uranus: 'where you break the mold', Neptune: 'what you dream of', Pluto: 'what transforms you' };
    const HOUSE = ['yourself and how you come across', 'money and what you value', 'conversations and your surroundings', 'home and family', 'creativity and pleasure', 'daily work and care', 'partnership', 'what you share with others', 'learning and travel', 'work and reputation', 'friends and hopes', 'rest and what is hidden'];
    const onDay = () => isToday() ? 'today' : 'on this day';
    const showYou = (warning = '') => {
      showing = 'you';
      const at = (name) => chart.bodies.find((b) => b.name === name);
      const moonNow = state.sky.bodies[1], hits = transits(state.sky.bodies, chart), first = hits[0];
      const house = houseOf(moonNow.lon, chart.asc);
      const line = (h) => `${isToday() ? 'Today’s ' : h.now === 'Sun' || h.now === 'Moon' ? 'The ' : ''}${h.now} ${h.verb} your ${h.then}, touching ${NATAL_THEMES[h.then]}: ${h.meaning}.`;
      say({
        title: isToday() ? 'You today' : `You on ${shownDay()}`,
        keys: [`Sun ${sign(at('Sun').lon)[0]}`, chart.moonUnsure ? '' : `Moon ${sign(at('Moon').lon)[0]}`, chart.asc === null ? '' : `${sign(chart.asc)[0]} rising`].filter(Boolean).join(' · '),
        blurb: first ? line(first) : house ? `No close contacts ${onDay()}. The Moon is moving through your area of ${HOUSE[house - 1]}.` : `No close contacts to your chart ${onDay()}. A quiet sky for you.`,
        copy: hits.slice(1, 4).map(line).join(' ') || (first ? `That is the one close contact ${onDay()}.` : ''),
        ask: house ? `The Moon is in your house of ${HOUSE[house - 1]}. What there wants your care?` : QUESTIONS.Moon,
        note: [chart.timeUnknown ? 'Without a birth time there is no rising sign or houses.' : '', chart.moonUnsure ? 'The Moon changed signs on your birth day, so it is left out.' : '', 'The small rings on the orrery mark where each planet was when you were born.', warning].filter(Boolean).join(' '),
        meta: `${shownDay()} · Born in ${record.place.name} · Tropical zodiac, whole sign houses`,
      });
      tabs();
      state.goal = { az: moonNow.lon, up: 0 };
    };
    // Every placement in the birth chart, then how the planets in it speak to each other.
    const showChart = () => {
      showing = 'chart';
      const sure = chart.bodies.filter((b) => !(b.name === 'Moon' && chart.moonUnsure));
      const at = (name) => sure.find((b) => b.name === name);
      const placed = sure.map((b) => {
        const house = houseOf(b.lon, chart.asc);
        return `${b.name} in ${sign(b.lon)[0]} ${Math.floor(b.lon % 30)}°${house ? ` · house ${house}, ${HOUSE[house - 1]}` : ''}`;
      });
      if (chart.asc !== null) placed.push(`Rising in ${sign(chart.asc)[0]} ${Math.floor(chart.asc % 30)}° · how you meet the world`);
      const bonds = natalAspects(chart).slice(0, 5).map((h) => `${h.a} ${h.verb} ${h.b}: ${h.meaning}`);
      const sun = sign(at('Sun').lon);
      say({
        title: 'Your birth chart',
        keys: [`Sun ${sun[0]}`, at('Moon') ? `Moon ${sign(at('Moon').lon)[0]}` : '', chart.asc === null ? '' : `${sign(chart.asc)[0]} rising`].filter(Boolean).join(' · '),
        blurb: `The sky as it stood over ${record.place.name} when you were born. Your Sun in ${sun[0]} leans toward ${sun[2]}.`,
        copy: placed.join('\n'),
        ask: bonds.length ? `How they speak to each other\n${bonds.join('\n')}` : '',
        note: [chart.timeUnknown ? 'Add your birth time to see your rising sign and houses.' : '', chart.moonUnsure ? 'The Moon changed signs on your birth day, so it is left out.' : ''].filter(Boolean).join(' '),
        meta: 'Tropical zodiac, whole sign houses',
      });
      tabs();
    };
    const moonDates = () => nextMoons(window.Astronomy, state.day)
      .map((m) => `the next ${m.name} Moon is ${m.at.toLocaleDateString(undefined, { month: 'long', day: 'numeric' })}`).join(' and ');
    const showSky = () => {
      showing = 'sky'; tabs();
      const moon = state.sky.bodies[1], sun = state.sky.bodies[0];
      say({
        title: isToday() ? 'The sky today' : `The sky on ${shownDay()}`,
        keys: `${state.sky.phase} · Moon in ${sign(moon.lon)[0]} · Sun in ${sign(sun.lon)[0]}`,
        blurb: `The Moon is in ${sign(moon.lon)[0]}, a mood of ${sign(moon.lon)[2]}. The Sun in ${sign(sun.lon)[0]} leans toward ${sign(sun.lon)[2]}. ${cap(moonDates())}.`,
        copy: 'This is an orrery, a model of the planets on turning rings. Ours puts Earth in the middle, the way a birth chart sees the sky. Each little globe sits where that planet is in the zodiac on the date shown. Step a day at a time, or pick a date, and they travel there.',
        ask: 'Turn the rings to bring a planet to the middle, or tap one.',
        note: 'The faint star figures are the real constellations. Over about two thousand years they have drifted roughly one place from the signs that share their names. The orrery is named for the 4th Earl of Orrery, who had one made in the early 1700s.',
        meta: `${shownDay()} · Tropical zodiac · Ring sizes are not real distances`,
      });
    };
    let read = null; // the planet on the card
    const showBody = (b, turn = true) => {
      showing = 'planet'; read = b.name; tabs();
      const born = chart && !(b.name === 'Moon' && chart.moonUnsure) ? chart.bodies.find((n) => n.name === b.name) : null;
      const house = born ? houseOf(born.lon, chart.asc) : null;
      const yours = born ? ` When you were born it was in ${sign(born.lon)[0]} ${Math.floor(born.lon % 30)}°${house ? `, your house of ${HOUSE[house - 1]}` : ''}.` : '';
      const [name, kind, about] = sign(b.lon);
      const moving = b.name === 'Moon' ? ` It is a ${state.sky.phase.toLowerCase()}, ${state.sky.lit}% lit.` : b.retro ? ' It is retrograde, so from Earth it seems to move backward. Astrologers treat that as a time to revisit.' : '';
      say({
        title: `${b.name} in ${name} ${Math.floor(b.lon % 30)}°`,
        keys: `${b.theme} and ${about}`.split(' and ').map(cap).join(' · '),
        blurb: `Astrologers link the ${b.name === 'Sun' || b.name === 'Moon' ? b.name : `planet ${b.name}`} with ${b.theme}. In ${name} that leans toward ${about}.`,
        copy: `${name} is ${/^[aeiou]/i.test(kind) ? 'an' : 'a'} ${kind.toLowerCase()} sign.${moving}${yours}`,
        ask: isToday() ? QUESTIONS[b.name] : QUESTIONS[b.name].replace(' today', ''), note: b.fact, meta: `${shownDay()} · Tropical zodiac`,
      });
      if (turn) state.goal = { az: b.lon, up: 0 };
    };
    // as the rings turn, the card reads whichever planet is nearest the middle
    const readMiddle = () => {
      if (!state.sky || state.pair) return; // comparing two charts, the card stays put
      const off = (b) => Math.abs(wrap(b.lon - state.az));
      const near = state.sky.bodies.reduce((a, b) => (off(b) < off(a) ? b : a));
      const held = showing === 'planet' && state.sky.bodies.find((b) => b.name === read);
      if (!held || off(near) + 3 < off(held)) showBody(near, false); // a little give, so close pairs do not flicker
    };
    const showSign = (i) => { showing = 'planet'; read = null; tabs(); say({ title: SIGNS[i][0], keys: `${SIGNS[i][1]} · ${cap(SIGNS[i][2])}`, copy: `${SIGNS[i][0]} is traditionally tied to ${SIGNS[i][2]}.`, meta: 'Tropical zodiac: Aries begins at the March equinox.' }); };

    loadFigures().catch(() => {}); // the sky is fine without them
    say({ title: 'The sky today', keys: 'Finding the planets…', copy: '' });
    loadLib().then((A) => {
      data = skyNow(A);
      if (view !== state) return;
      state.sky = skyNow(A, momentOf(state.day)); bar.el.hidden = false;
      state.az = az0(); readChart(); if (chart) showYou(); else showSky();
    }).catch(() => say({ title: 'The sky is out of reach', keys: 'Check your connection and try again.', copy: 'The planet tables did not load.' }));

    let drag = null;
    canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, az: state.az, up: state.up, moved: false }; state.goal = null; canvas.setPointerCapture?.(e.pointerId); });
    canvas.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.hypot(dx, dy) > 8) drag.moved = true;
      if (drag.moved) { state.az = drag.az + dx * 0.3; state.up = Math.max(-8, Math.min(22, drag.up + dy * 0.1)); readMiddle(); }
    });
    canvas.addEventListener('pointerup', (e) => {
      if (drag && !drag.moved) {
        const hit = state.hits.filter((h) => Math.hypot(h.x - e.clientX, h.y - e.clientY) < h.r).sort((a, b) => a.p - b.p)[0];
        if (state.tall) setTall(false); else hit?.go();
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
      if (state.dir) state.t = still ? (state.dir > 0 ? 1 : 0) : clamp(state.dir > 0 ? (now - state.start) / length : 1 - (now - state.start) / length);
      if (state.dir < 0 && state.t <= 0) return done();
      // first we travel across the table to it, then we lift our eyes to the sky
      const go = smooth(state.t / 0.75), tilt = smooth((state.t - 0.3) / 0.7);
      if (state.goal) { state.az += wrap(state.goal.az - state.az) * 0.09; state.up += (state.goal.up - state.up) * 0.09; }
      const az = az0() + wrap(state.az - az0()) * go;
      const rise = state.pair ? 0.07 : 0; // lift the rings clear of the taller card when comparing charts
      state.rise = still ? rise : mix(state.rise, rise, 0.1);
      const inst = {
        cx: mix(from.cx, W / 2, go), cy: mix(from.cy - from.S * RISE, H * (0.73 - state.rise), go),
        S: from.S * ((Math.min(W * 0.84, H * 0.5) / from.S) ** go), slant: mix(from.slant, 0.55, go),
      };
      // the real table moves with it, so it never leaves the cloth it stands on
      const s = inst.S / from.S, foot = inst.cy + inst.S * RISE * (1 - go);
      deck.style.transformOrigin = '0 0';
      deck.style.transform = `translate(${inst.cx - box.left - s * (from.cx - box.left)}px, ${foot - box.top - s * (from.cy - box.top)}px) scale(${s})`;

      const pitch = (17 + state.up) * RAD, f = (H / 2) / Math.tan(40 * RAD);
      const settled = H / 2 + f * Math.tan(pitch), horizon = mix(-4, settled, tilt);
      const far = (a, elv) => {
        const c = rot([Math.sin(a * RAD) * Math.cos(elv * RAD), Math.sin(elv * RAD), Math.cos(a * RAD) * Math.cos(elv * RAD)], 'x', pitch);
        return c[2] > 0.25 ? { x: W / 2 + f * c[0] / c[2], y: H / 2 - f * c[1] / c[2] } : null;
      };
      g.clearRect(0, 0, W, H);
      state.hits = [];
      const bodies = drawnBodies(now);
      if (horizon > 0) {
        g.save();
        g.beginPath(); g.rect(0, 0, W, horizon); g.clip();
        const night = g.createLinearGradient(0, horizon - H * 1.2, 0, horizon);
        night.addColorStop(0, '#05060f'); night.addColorStop(0.6, '#101330'); night.addColorStop(1, '#3a2a48');
        g.fillStyle = night; g.fillRect(0, 0, W, horizon);
        const shift = horizon - settled;
        g.translate(0, shift);
        for (const star of stars) {
          const q = far(star.az + state.az * 0.999, star.el); if (!q) continue;
          g.globalAlpha = star.a * (still ? 1 : 0.8 + 0.2 * Math.sin(now / 700 + star.tw));
          g.fillStyle = '#eef0ff'; g.beginPath(); g.arc(q.x, q.y, star.size, 0, 7); g.fill();
        }
        g.globalAlpha = 1;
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
        g.lineWidth = 1; g.lineJoin = 'round';
        for (const figure of zodiacFigures()) {
          for (const line of figure) {
            const points = line.map((star) => {
              const [a, elv] = skyAt(star.lon);
              return Math.abs(a) > 95 ? null : far(a, elv + star.lat);
            });
            g.strokeStyle = 'rgba(178,190,255,.34)'; g.beginPath();
            let down = false;
            for (const q of points) { if (!q) { down = false; continue; } down ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y); down = true; }
            g.stroke();
            g.fillStyle = 'rgba(238,240,255,.9)';
            for (const q of points) if (q) { g.beginPath(); g.arc(q.x, q.y, 1.6, 0, 7); g.fill(); }
          }
        }
        g.textAlign = 'center';
        SIGNS.forEach(([name], i) => {
          const [a, elv] = skyAt(i * 30), edge = far(a, elv), mid = skyAt(i * 30 + 15), q = far(mid[0], mid[1] - 4.5);
          if (edge) { g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(edge.x - 0.5, edge.y - 7, 1, 14); }
          if (!q || Math.abs(mid[0]) > 80) return;
          g.font = '600 13px Inter, system-ui, sans-serif'; g.fillStyle = 'rgba(232,226,255,.85)'; g.fillText(name.toUpperCase(), q.x, q.y);
          state.hits.push({ x: q.x, y: q.y - 4 + shift, r: 34, p: 2, go: () => showSign(i) });
        });
        for (const b of (!state.pair && bodies) || []) { // the same planets, faint and far off overhead
          const [a, elv] = skyAt(b.lon);
          if (Math.abs(a) > 80) continue;
          const q = far(a, elv + 4); if (!q) continue;
          const halo = g.createRadialGradient(q.x, q.y, 0, q.x, q.y, b.size * 2.4);
          halo.addColorStop(0, '#fff'); halo.addColorStop(0.2, b.colour); halo.addColorStop(1, `${b.colour}00`);
          g.fillStyle = halo; g.beginPath(); g.arc(q.x, q.y, b.size * 2.4, 0, 7); g.fill();
        }
        g.restore();
      }
      if (state.t > 0.1 && horizon < H) {
        const cloth = g.createLinearGradient(0, horizon, 0, H);
        cloth.addColorStop(0, '#1b1420'); cloth.addColorStop(1, '#2e232f');
        g.globalAlpha = smooth((state.t - 0.1) / 0.5); g.fillStyle = cloth; g.fillRect(0, Math.max(0, horizon), W, H); g.globalAlpha = 1;
      }
      g.save(); leanOver(g, (from.lean || 0) * (1 - go), foot);
      stand(g, { ...inst, cy: foot }, 1 - go);
      const made = orrery(g, { ...inst, az, bodies: state.pair ? [] : bodies || data?.bodies, natal: state.natal, pair: state.pair, labels: smooth((state.t - 0.7) / 0.3) });
      g.restore();
      for (const h of made.hits) state.hits.push({ ...h, go: () => showBody(state.sky.bodies.find((b) => b.name === h.b.name)) });
      state.hits.push({ x: made.earth.x, y: made.earth.y, r: made.earth.r * 1.4, p: 1, go: () => state.sky && showSky() });
      el.querySelector('.sky-top').style.opacity = String(tilt);
      card.dataset.state = state.t > 0.94 && state.dir >= 0 ? (state.tall ? 'expanded' : 'peek') : 'hidden';
      state.raf = requestAnimationFrame(frame);
    }
    function done() {
      removeEventListener('keydown', onKey);
      deck.style.transform = ''; deck.style.transformOrigin = '';
      el.remove(); view = null; drawn = '';
    }
    state.raf = requestAnimationFrame(frame);
    return state;
  }
}
