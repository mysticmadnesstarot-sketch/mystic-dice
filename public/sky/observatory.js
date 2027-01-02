// The sky above the table: a brass orrery stands on the cloth; tap it or drag toward it
// and the view travels over and tilts up into today's sky. Positions are real (Astronomy Engine, MIT).
// The ring of signs is a chart of the zodiac (tropical), not your local horizon; the star figures are real constellations.
// With your birth details (sky/natal.js) it also marks where each planet stood then and how the active date meets it.
import { dragSheet } from './sheet-drag.js?v=1';
import {
  RAD, DAY_MS, HOUR_MS, SIGNS, HOUSES, CLASSICAL_NAMES, OUTER_NAMES, BODY_META,
  norm, wrap, signIndex, loadAstronomy, skySnapshot, nextStation, formatDeg, houseOf,
} from './ephemeris.js?v=2';
import {
  ball, grainTile, wearTile, makeBrassTextures, brassLinearGradient, playBrassTick,
} from './brass.js?v=212';
import { loadNatal, forgetNatal, chartFor, transits, birthForm, natalAspects } from './natal.js?v=5';
import { loadOther, otherForm, contacts, contactLine, drawPair } from './connection.js?v=3';
import { LIFT_MS, clamp, smooth, mix, liftStage, skyCamera, starField, paintNight, paintStars, paintCloth, carryTable, restTable } from './look-up.js?v=209';
import {
  dateBar, dayKey, momentOf, longDay, nextMoons, isReducedMotion,
  getSkyMoment, setSkyMoment, resetSkyMoment, onSkyMoment,
} from './sky-date.js?v=210';
import {
  siderealDeg, ascendantLon, midheavenLon, eclipticToHorizontal, equatorialToHorizontal,
  loadSkyPlace, forgetSkyPlace, buildTimeFlight,
} from './sky-cinema.js?v=4';
import { mountForecast } from './forecast.js?v=91';
import { gem, girth } from './gems.js?v=91';

const ORDER_BASE = ['Moon', 'Mercury', 'Venus', 'Sun', 'Mars', 'Jupiter', 'Saturn'];
const ORDER_ALL = [...ORDER_BASE, ...OUTER_NAMES];
const SKIN = Object.fromEntries(Object.entries(BODY_META).map(([k, v]) => [k, v.skin]));
const WORLD_RADIUS = 2.2; // centerpiece tabletop scale (clearly bigger than Astrolabe 1.30 and Volvelle 0.95)
const RISE = 1.15; // how far above the table the instrument sits, in its own radius units
const still = () => isReducedMotion();
const cap = (s) => s[0].toUpperCase() + s.slice(1);

// ---- the great orrery: brass rings seen at a slant, cropped by the screen.
// Each planet rides its own ring at its real zodiac longitude; ring sizes are for reading, not real distances.
function orrery(g, { cx, cy, S, az, bodies, natal = null, natalAlpha = 1, natalPulse = 0, pair = null, slant = 0.55, labels = 1, showOuter = false, scrubActive = false, archAlpha = 1 }) {
  const k = slant;
  const order = showOuter ? ORDER_ALL : ORDER_BASE;
  const tx = makeBrassTextures(g, cx, cy, Math.max(0.3, S / 260));
  const brass = (x0, x1, dark = false) => brassLinearGradient(g, x0, cy - S * 0.6, x1, cy + S * 0.4, dark);
  const band = (r, w, dy, fill) => {
    g.beginPath();
    g.ellipse(cx, cy + dy, r + w / 2, (r + w / 2) * k, 0, 0, Math.PI * 2);
    g.ellipse(cx, cy + dy, Math.max(1, r - w / 2), Math.max(1, (r - w / 2) * k), 0, 0, Math.PI * 2);
    g.fillStyle = fill;
    g.fill('evenodd');
  };
  const ring = (r, w, dark = false) => {
    band(r, w, w * 0.55, 'rgba(0,0,0,.45)');
    for (let d = Math.ceil(w * 0.3); d > 0; d -= 1) band(r, w, d, dark ? '#2d2010' : '#4a3419');
    band(r, w, 0, brass(cx - r, cx + r, dark));
    tx((p) => band(r, w, 0, p));
    band(r + w * 0.32, 1, 0, dark ? 'rgba(220,196,150,.38)' : 'rgba(255,244,205,.7)');
    band(r - w * 0.3, 1, 0, 'rgba(50,32,12,.65)');
  };
  const on = (lon, r, lift = 0) => {
    const a = wrap(lon - az) * RAD;
    return { x: cx - Math.sin(a) * r, y: cy - Math.cos(a) * r * k - lift, depth: -Math.cos(a) };
  };

  // Two great arches behind everything, side to side
  const arch = (rx, ry, tilt, w) => {
    g.lineCap = 'round';
    for (const [dw, style, dy] of [[w + 3, '#2a1c0c', 3], [w, brass(cx - rx, cx + rx), 0], [1.2, 'rgba(255,244,205,.65)', -w * 0.28]]) {
      g.lineWidth = dw; g.strokeStyle = style; g.beginPath(); g.ellipse(cx, cy + dy, rx, ry, tilt, Math.PI, Math.PI * 2); g.stroke();
    }
    tx((p) => { g.lineWidth = w; g.strokeStyle = p; g.beginPath(); g.ellipse(cx, cy, rx, ry, tilt, Math.PI, Math.PI * 2); g.stroke(); });
    for (let i = 1; i < 36; i++) {
      const a = Math.PI + (i / 36) * Math.PI, x = Math.cos(a) * rx, y = Math.sin(a) * ry;
      ball(g, cx + x * Math.cos(tilt) - y * Math.sin(tilt), cy + x * Math.sin(tilt) + y * Math.cos(tilt), i % 3 ? w * 0.13 : w * 0.24, '#fff0c4', '#b88f4e', '#3c2a12');
    }
  };
  g.save();
  g.globalAlpha *= archAlpha;
  arch(S * 1.04, S * 1.12, -0.16, S * 0.042);
  arch(S * 1.14, S * 0.9, 0.2, S * 0.028);
  g.restore();

  // Outer engraved zodiac dial (turn this rim to scrub time!)
  const dial = S * (showOuter ? 1.14 : 1.04), dw = S * 0.15;
  ring(dial, dw, false);
  if (scrubActive) {
    band(dial, dw * 1.02, 0, 'rgba(255,232,165,.18)');
  }
  g.strokeStyle = 'rgba(45,28,8,.7)';
  g.lineWidth = 1;
  for (let d = 0; d < 360; d += 5) {
    const long = d % 10 ? 0.09 : 0.16;
    for (const [from, to] of [[dial - dw * 0.46, dial - dw * (0.46 - long)], [dial + dw * 0.46, dial + dw * (0.46 - long)]]) {
      const a = on(d, from), b = on(d, to);
      g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
    }
  }
  SIGNS.forEach((_, i) => {
    const q = on(i * 30, dial);
    ball(g, q.x, q.y, Math.max(1, S * 0.014), '#fff3cc', '#a98449', '#2e1f0b');
  });
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  if (S > 150) SIGNS.forEach((s, i) => {
    const a = on(i * 30, dial - dw / 2), b = on(i * 30, dial + dw / 2);
    g.strokeStyle = 'rgba(45,28,8,.8)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
    const m = on(i * 30 + 15, dial), l = on(i * 30 + 11, dial), r = on(i * 30 + 19, dial);
    let turn = Math.atan2(r.y - l.y, r.x - l.x);
    if (Math.abs(turn) > Math.PI / 2) turn -= Math.sign(turn) * Math.PI;
    g.save(); g.translate(m.x, m.y); g.rotate(turn);
    g.font = `700 ${Math.max(9, S * 0.032)}px Georgia, serif`;
    g.fillStyle = '#2b1a07';
    g.fillText(s.name.toUpperCase(), 0, 0);
    g.restore();
  });

  const step = showOuter ? 0.072 : 0.096;
  const radius = (i) => S * (showOuter ? 0.29 + i * step : 0.31 + i * step);
  for (let i = order.length - 1; i >= 0; i--) {
    ring(radius(i), S * (showOuter ? 0.023 : 0.028), i >= 7);
  }

  const born = []; // where each birth ring sits, so it can be tapped
  // Birth-chart markers left as small golden rings on each track (bloom in during Act II of birth sequence)
  if (!pair && natal?.length && natalAlpha > 0.01) {
    g.save();
    for (const b of natal) {
      const idx = order.indexOf(b.name);
      if (idx < 0) continue;
      const q = on(b.lon, radius(idx)), size = S * 0.024;
      born.push({ x: q.x, y: q.y, r: Math.max(18, size * 1.8), name: b.name });
      if (natalPulse > 0.01) {
        const pr = size * (1.2 + natalPulse * 2.2);
        const halo = g.createRadialGradient(q.x, q.y, size * 0.4, q.x, q.y, pr);
        halo.addColorStop(0, `rgba(255,222,140,${0.65 * (1 - natalPulse)})`);
        halo.addColorStop(1, 'rgba(255,222,140,0)');
        g.globalAlpha = 1;
        g.fillStyle = halo; g.beginPath(); g.arc(q.x, q.y, pr, 0, Math.PI * 2); g.fill();
      }
      g.globalAlpha = natalAlpha;
      g.strokeStyle = 'rgba(12,10,24,.9)'; g.lineWidth = size * 0.75; g.beginPath(); g.arc(q.x, q.y, size, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = natalPulse > 0.01 ? '#ffe49e' : SKIN[b.name][0]; g.lineWidth = size * 0.44; g.beginPath(); g.arc(q.x, q.y, size, 0, Math.PI * 2); g.stroke();
    }
    g.restore();
  }

  const pairUp = () => pair && drawPair(g, {
    mine: natal.filter((b) => order.includes(b.name)),
    theirs: pair.filter((b) => order.includes(b.name)),
    on,
    radius: (name) => radius(order.indexOf(name)),
    S,
    skin: SKIN,
    alpha: labels,
  });

  // Arms, then planets from far to near
  const list = (bodies || []).filter((b) => order.includes(b.name)).map((b) => {
    const r = radius(order.indexOf(b.name));
    return { b, r, foot: on(b.lon, r), top: on(b.lon, r, S * 0.11) };
  }).sort((a, b) => a.foot.depth - b.foot.depth);
  for (const { foot } of list) {
    g.strokeStyle = '#3a2810'; g.lineWidth = S * 0.012; g.beginPath(); g.moveTo(cx, cy); g.lineTo(foot.x, foot.y); g.stroke();
    g.strokeStyle = '#b58f52'; g.lineWidth = S * 0.006; g.stroke();
  }
  const earth = { x: cx, y: cy - S * 0.14, r: S * 0.082 };
  const hub = () => {
    for (let d = 0; d < 3; d++) {
      const w = S * (0.2 - d * 0.045);
      g.fillStyle = d === 2 ? '#d8b877' : brass(cx - w, cx + w);
      g.beginPath(); g.ellipse(cx, cy - d * S * 0.022, w / 2, (w / 2) * k, 0, 0, Math.PI * 2); g.fill();
    }
    ball(g, earth.x, earth.y, earth.r, '#cfe6ff', '#4b7bb0', '#0d1a30');
  };
  const hits = [], names = [];
  let hubDrawn = false;
  for (const { b, foot, top } of list) {
    if (!hubDrawn && foot.depth >= 0) { hub(); hubDrawn = true; }
    const size = S * 0.044 * girth(b.name); // the same proportions as on the journal chart
    g.strokeStyle = '#caa45f'; g.lineWidth = S * 0.01; g.beginPath(); g.moveTo(foot.x, foot.y); g.lineTo(top.x, top.y); g.stroke();
    ball(g, foot.x, foot.y, S * 0.013, '#fff0c4', '#b88f4e', '#3c2a12');
    gem(g, top.x, top.y, size * 1.18, b.name); // the same stones as on the flat chart
    names.push({ text: b.retro ? `${b.name} ℞` : b.name, x: top.x, y: top.y - size - 10, retro: b.retro });
    hits.push({ x: top.x, y: top.y, r: Math.max(24, size * 1.6), p: 0, b });
  }
  if (!hubDrawn) hub();
  pairUp();
  g.font = '600 12px Inter, system-ui, sans-serif';
  g.lineWidth = 3; g.lineJoin = 'round'; g.strokeStyle = 'rgba(10,8,18,.85)';
  g.globalAlpha = labels;
  for (const n of labels > 0.01 ? names : []) {
    g.strokeText(n.text, n.x, n.y);
    g.fillStyle = n.retro ? '#ffc0a6' : '#fff';
    g.fillText(n.text, n.x, n.y);
  }
  g.globalAlpha = 1;
  g.textBaseline = 'alphabetic';
  return { hits, born: natalAlpha > 0.5 ? born : [], earth, dial, dw };
}

// Shear about the foot, so the foot stays planted and the top follows the table's perspective.
const leanOver = (g, lean, footY) => g.transform(1, 0, -lean, 1, lean * footY, 0);

function stand(g, { cx, cy, S, slant }, alpha) {
  if (alpha <= 0) return;
  g.save();
  g.globalAlpha = alpha;
  const gold = (w) => {
    const f = g.createLinearGradient(cx - w, 0, cx + w, 0);
    ['#34230e', '#e7cb8b', '#937035', '#cfa963', '#2a1c0b'].forEach((c, i) => f.addColorStop(i / 4, c));
    return f;
  };
  const metal = (path) => {
    path(); g.fill();
    g.save(); path(); g.clip();
    const baseAlpha = g.globalAlpha;
    g.globalCompositeOperation = 'overlay';
    g.globalAlpha = baseAlpha * 0.38;
    const pinned = new DOMMatrix().translate(cx, cy).scale(Math.max(0.3, S / 260));
    const grainFill = g.createPattern(grainTile(), 'repeat'); grainFill.setTransform(pinned);
    g.fillStyle = grainFill;
    g.fillRect(cx - S * 1.2, cy - S * 1.6, S * 2.4, S * 2.4);
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = baseAlpha * 0.38;
    const wearFill = g.createPattern(wearTile(), 'repeat'); wearFill.setTransform(pinned);
    g.fillStyle = wearFill;
    g.fillRect(cx - S * 1.2, cy - S * 1.6, S * 2.4, S * 2.4);
    g.restore();
  };
  // Smooth directional cast shadow (matching the candle's soft cloth shadow)
  g.save();
  g.translate(cx + S * 0.11, cy + S * 0.055);
  g.scale(1, slant);
  const cast = g.createRadialGradient(0, 0, S * 0.18, 0, 0, S * 1.12);
  cast.addColorStop(0, 'rgba(6,4,10,.52)');
  cast.addColorStop(0.55, 'rgba(6,4,10,.30)');
  cast.addColorStop(0.82, 'rgba(6,4,10,.12)');
  cast.addColorStop(1, 'rgba(6,4,10,0)');
  g.fillStyle = cast;
  g.beginPath(); g.arc(0, 0, S * 1.12, 0, Math.PI * 2); g.fill();
  g.restore();
  // Tight contact ambient occlusion ring sealing the base onto the velvet cloth
  g.save();
  g.translate(cx, cy + S * 0.012);
  g.scale(1, slant);
  const ao = g.createRadialGradient(0, 0, S * 0.44, 0, 0, S * 0.80);
  ao.addColorStop(0, 'rgba(4,2,6,.76)');
  ao.addColorStop(0.76, 'rgba(4,2,6,.62)');
  ao.addColorStop(0.92, 'rgba(4,2,6,.28)');
  ao.addColorStop(1, 'rgba(4,2,6,0)');
  g.fillStyle = ao;
  g.beginPath(); g.arc(0, 0, S * 0.80, 0, Math.PI * 2); g.fill();
  g.restore();

  const tier = (r, y, thick, groundSkirt = false) => {
    const ry = r * slant;
    const skirt = () => { g.beginPath(); g.ellipse(cx, y, r, ry, 0, 0, Math.PI); g.ellipse(cx, y - thick, r, ry, 0, Math.PI, 0, true); g.closePath(); };
    g.fillStyle = gold(r);
    metal(skirt);
    if (groundSkirt) {
      // Darken lower edge touching the cloth so the pedestal reads heavy and seated
      g.save(); skirt(); g.clip();
      const shade = g.createLinearGradient(0, y - thick, 0, y + ry);
      shade.addColorStop(0, 'rgba(14,9,4,0)');
      shade.addColorStop(0.55, 'rgba(12,7,3,.26)');
      shade.addColorStop(1, 'rgba(8,5,2,.62)');
      g.fillStyle = shade; g.fillRect(cx - r, y - thick, r * 2, thick + ry + 2);
      g.restore();
      g.strokeStyle = 'rgba(8,5,2,.72)'; g.lineWidth = Math.max(1.2, S * 0.008);
      g.beginPath(); g.ellipse(cx, y, r, ry, 0, 0.06, Math.PI - 0.06); g.stroke();
    }
    const topPath = () => { g.beginPath(); g.ellipse(cx, y - thick, r, ry, 0, 0, Math.PI * 2); };
    g.fillStyle = gold(r);
    metal(topPath);
    // Quiet edge vignette on the base top so brass blends naturally against dark velvet
    g.save(); topPath(); g.clip();
    const vig = g.createRadialGradient(cx, y - thick, r * 0.35, cx, y - thick, r * 1.05);
    vig.addColorStop(0, 'rgba(20,12,4,0)');
    vig.addColorStop(0.75, 'rgba(20,12,4,.10)');
    vig.addColorStop(1, 'rgba(16,10,4,.36)');
    g.fillStyle = vig; g.fillRect(cx - r, y - thick - ry, r * 2, ry * 2);
    g.restore();
    // Stem/upper-tier contact occlusion shadow on the top face
    g.save();
    g.translate(cx + S * 0.015, y - thick + S * 0.012);
    g.scale(1, slant);
    const stemAo = g.createRadialGradient(0, 0, r * 0.08, 0, 0, r * 0.68);
    stemAo.addColorStop(0, 'rgba(18,10,4,.48)');
    stemAo.addColorStop(0.65, 'rgba(18,10,4,.18)');
    stemAo.addColorStop(1, 'rgba(18,10,4,0)');
    g.fillStyle = stemAo; g.beginPath(); g.arc(0, 0, r * 0.68, 0, Math.PI * 2); g.fill();
    g.restore();
    g.strokeStyle = 'rgba(255,236,190,.42)'; g.lineWidth = 1; g.beginPath(); g.ellipse(cx, y - thick, r * 0.93, ry * 0.93, 0, 0, Math.PI * 2); g.stroke();
  };
  tier(S * 0.72, cy, S * 0.09, true);
  tier(S * 0.44, cy - S * 0.09, S * 0.08, false);
  const stem = () => {
    const y0 = cy - S * 0.17, y1 = cy - S * RISE, at = (k) => y0 + (y1 - y0) * k;
    g.beginPath(); g.moveTo(cx - S * 0.19, y0);
    g.bezierCurveTo(cx - S * 0.04, at(0.18), cx - S * 0.2, at(0.45), cx - S * 0.07, at(0.68));
    g.lineTo(cx - S * 0.1, y1); g.lineTo(cx + S * 0.1, y1); g.lineTo(cx + S * 0.07, at(0.68));
    g.bezierCurveTo(cx + S * 0.2, at(0.45), cx + S * 0.04, at(0.18), cx + S * 0.19, y0);
    g.ellipse(cx, y0, S * 0.19, S * 0.19 * slant, 0, 0, Math.PI);
    g.closePath();
  };
  g.fillStyle = gold(S * 0.19);
  metal(stem);
  // Subtle rounded collar contact line where the stem meets the base tier
  g.strokeStyle = 'rgba(20,12,4,.42)';
  g.lineWidth = Math.max(1, S * 0.008);
  g.beginPath();
  g.ellipse(cx, cy - S * 0.17, S * 0.19, S * 0.19 * slant, 0, 0.08, Math.PI - 0.08);
  g.stroke();
  g.restore();
}

/** Renders the standing Orrery (with rounded stem collar, softened brass & grounded shadow) for drawer prop art. */
export function renderOrreryProp(canvas, { bodies, az = 18, S = 166, slant = 0.62 } = {}) {
  const W = 393, H = 520;
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext('2d');
  g.clearRect(0, 0, W, H);
  const cx = W / 2, cyRing = 212, cyFoot = cyRing + S * RISE;
  stand(g, { cx, cy: cyFoot, S, slant }, 1);
  orrery(g, { cx, cy: cyRing, S, az, bodies, labels: 0, slant, showOuter: false });
  return canvas;
}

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
    const lon = Math.atan2(Math.sin(a) * Math.cos(e) + Math.tan(d) * Math.sin(e), Math.cos(a)) / RAD + 0.37;
    return { lon, lat: Math.asin(Math.sin(d) * Math.cos(e) - Math.cos(d) * Math.sin(e) * Math.sin(a)) / RAD };
  };
  return (figures = window.MMTCCONSTELLATIONS.filter((f) => f.id !== 'Oph').map((f) => f.geometry.coordinates.map((line) => line.map(place))));
}

// Between the journal's flat chart and the orrery: the same rings and planets, travelling. k is 0 on the page, 1 in the sky.
function ferry(g, k, flat, made, { cx, cy, S, az, slant }) {
  const fx = flat.rect.left + flat.rect.width / 2, fy = flat.rect.top + flat.rect.height / 2, R = flat.rect.width * 0.48;
  g.save(); // it leaves from under the date header, and opens up as it goes
  g.beginPath(); g.rect(0, (flat.top || 0) * (1 - smooth(k / 0.15)), g.canvas.width, g.canvas.height); g.clip();
  const x0 = mix(fx, cx, k), y0 = mix(fy, cy, k), lay = flat.tilt || 1, sl = mix(lay, slant, k);
  const turn = wrap(90 + az - flat.ref) * RAD * k; // the wheel comes round to face the way the orrery does
  const flatAngle = (lon) => Math.PI - wrap(lon - flat.ref) * RAD;
  const tx = makeBrassTextures(g, x0, y0, Math.max(0.3, S / 260));
  const ring = (r, w, alpha = 1) => {
    if (alpha <= 0) return;
    const path = (dy) => { g.beginPath(); g.ellipse(x0, y0 + dy, r + w / 2, (r + w / 2) * sl, 0, 0, Math.PI * 2); g.ellipse(x0, y0 + dy, Math.max(1, r - w / 2), Math.max(1, (r - w / 2) * sl), 0, 0, Math.PI * 2); };
    g.save(); g.globalAlpha = alpha;
    // thickness grows as the flat drawing tips over into a solid thing
    for (let d = Math.ceil(w * 0.3 * k); d > 0; d -= 1) { path(d); g.fillStyle = '#4a3419'; g.fill('evenodd'); }
    path(0); g.fillStyle = brassLinearGradient(g, x0 - r, y0 - S * 0.6, x0 + r, y0 + S * 0.4, false); g.fill('evenodd');
    tx((p) => { path(0); g.fillStyle = p; g.fill('evenodd'); });
    g.strokeStyle = 'rgba(255,244,205,.7)'; g.lineWidth = 1; g.beginPath(); g.ellipse(x0, y0, r + w * 0.4, (r + w * 0.4) * sl, 0, 0, Math.PI * 2); g.stroke();
    g.restore();
  };
  // the birth chart's own hoop and houses stay behind, fading
  const stay = 1 - smooth(k / 0.45);
  ring(R * 0.585, R * 0.018, stay);
  if (flat.houses) ring(R * 0.4525, R * 0.075, stay);
  // the zodiac band becomes the outer dial
  const dial = mix(R * 0.9325, made.dial, k), dw = mix(R * 0.135, made.dw, k);
  ring(dial, dw);
  g.save();
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#2b1a07'; g.strokeStyle = 'rgba(45,28,8,.8)'; g.lineWidth = 1.2;
  g.font = `700 ${mix(R * 0.044, Math.max(9, S * 0.032), k)}px Georgia, serif`;
  SIGNS.forEach((s, i) => {
    const edge = flatAngle(i * 30) + turn, mid = flatAngle(i * 30 + 15) + turn;
    g.beginPath(); g.moveTo(x0 + Math.cos(edge) * (dial - dw / 2), y0 + Math.sin(edge) * (dial - dw / 2) * sl); g.lineTo(x0 + Math.cos(edge) * (dial + dw / 2), y0 + Math.sin(edge) * (dial + dw / 2) * sl); g.stroke();
    let lean = Math.atan2(Math.cos(mid) * sl, -Math.sin(mid));
    if (Math.abs(lean) > Math.PI / 2) lean -= Math.sign(lean) * Math.PI;
    g.save(); g.translate(x0 + Math.cos(mid) * dial, y0 + Math.sin(mid) * dial * sl); g.rotate(lean); g.fillText(s.name.slice(0, 3).toUpperCase(), 0, 0); g.restore();
  });
  g.restore();
  // one hoop of planets opens out into a ring for each of them
  // the planets you were born with leave their hoop for those rings too, turning into the small gold circles
  const moving = ORDER_ALL.map((name, i) => ({ name, r: mix(R * 0.76, S * (0.29 + i * 0.072), k) }));
  for (let i = moving.length - 1; i >= 0; i--) ring(moving[i].r, mix(R * 0.018, S * 0.023, k));
  for (const h of made.hits) {
    const was = flat.planets.find((p) => p.name === h.b.name), lane = moving.find((m) => m.name === h.b.name);
    if (!was || !lane) continue;
    const from = Math.atan2((was.y - fy) / lay, was.x - fx), true_ = flatAngle(h.b.lon);
    const a = from + (turn / (k || 1) + Math.atan2(Math.sin(true_ - from), Math.cos(true_ - from))) * k;
    const size = mix(R * 0.058 * girth(h.b.name), S * 0.044 * girth(h.b.name) * 1.18, k);
    gem(g, x0 + Math.cos(a) * lane.r, y0 + Math.sin(a) * lane.r * sl - S * 0.11 * k, size, h.b.name);
  }
  for (const was of flat.natal || []) {
    const lane = moving.find((m) => m.name === was.name);
    if (!lane) continue;
    const from = Math.atan2((was.y - fy) / lay, was.x - fx), real = flatAngle(was.lon);
    const a = from + (turn / (k || 1) + Math.atan2(Math.sin(real - from), Math.cos(real - from))) * k;
    const r = mix(R * 0.585, lane.r, k), x = x0 + Math.cos(a) * r, y = y0 + Math.sin(a) * r * sl;
    const ringed = smooth((k - 0.45) / 0.4), size = S * 0.024;
    if (ringed < 1) { g.save(); g.globalAlpha = 1 - ringed; gem(g, x, y, mix(R * 0.058 * girth(was.name), size, k), was.name); g.restore(); }
    if (ringed > 0) {
      g.save(); g.globalAlpha = ringed;
      g.strokeStyle = 'rgba(12,10,24,.9)'; g.lineWidth = size * 0.75; g.beginPath(); g.arc(x, y, size, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = SKIN[was.name][0]; g.lineWidth = size * 0.44; g.beginPath(); g.arc(x, y, size, 0, Math.PI * 2); g.stroke();
      g.restore();
    }
  }
  // the chart exactly as it was on the page, giving way in the first moments
  const page = 1 - smooth(k / 0.18);
  if (page > 0) { g.save(); g.globalAlpha = page; g.drawImage(flat.canvas, flat.rect.left, flat.rect.top, flat.rect.width, flat.rect.height); g.restore(); }
  g.restore();
}

export function initObservatory() {
  const stage = document.getElementById('stage');
  if (!stage) return;
  const skyParams = new URLSearchParams(window.location.search);
  const wantFreshSky = skyParams.get('fresh-sky') === '1';
  const wantOpenSky = skyParams.get('sky');
  if (wantFreshSky) {
    forgetNatal();
    forgetNatal(otherForm.key);
    forgetSkyPlace();
    try {
      localStorage.removeItem('mmtc-chart-reading');
    } catch { /* ignore */ }
    resetSkyMoment('fresh');
  }
  if (wantFreshSky || wantOpenSky) {
    skyParams.delete('fresh-sky');
    skyParams.delete('sky');
    const qs = skyParams.toString();
    history.replaceState(null, '', `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`);
  }
  const css = document.createElement('link');
  css.rel = 'stylesheet'; css.href = new URL('./observatory.css?v=230', import.meta.url);
  document.head.appendChild(css);

  const prop = document.createElement('canvas');
  prop.className = 'sky-prop'; prop.setAttribute('aria-hidden', 'true'); document.body.appendChild(prop);
  const peek = document.createElement('button');
  peek.type = 'button'; peek.className = 'sky-peek'; peek.setAttribute('aria-label', 'Look up at today’s sky');
  document.body.appendChild(peek);
  let view = null, anchor = null, drawn = '', data = null, moving = null, Aref = null;
  const showOuter = true; // every planet, always
  const changed = () => dispatchEvent(new Event('mm:tools'));
  const remove = () => { anchor = null; drawn = ''; prop.hidden = peek.hidden = true; changed(); };
  const defaultAnchor = (table) => {
    // Upper-left beside the diamond altar mat (matching Matthew's screenshot), clamped softly on narrow screens.
    const leftScreen = table.screenToTable(innerWidth * 0.16, innerHeight * 0.36, 0);
    const x = leftScreen ? Math.max(leftScreen.x, -3.55) : -3.55;
    return { x, y: 2.35 };
  };
  const bring = (opts = {}) => {
    const table = window.__CARD_ENGINE__?.renderer;
    if (!table?.viewProj) return;
    const openNow = Boolean(opts?.openNow);
    if (opts?.loose && !anchor) { open(opts); return; }
    const isFresh = !anchor;
    if (isFresh) {
      anchor = opts?.at ? { x: opts.at.x, y: opts.at.y } : defaultAnchor(table);
      drawn = '';
      changed();
      loadAstronomy().then((A) => { Aref = A; data = skySnapshot(A, getSkyMoment(), { includeOuter: showOuter }); drawn = ''; }).catch(() => {});
    } else if (!openNow) {
      table.camera.targetZoom = 1;
      table.camera.targetPanX = anchor.x;
      table.camera.targetPanY = anchor.y - table.baseTargetY + 1.25;
    }
    if (openNow) open(opts);
  };
  onSkyMoment((date) => {
    if (Aref && !view) {
      data = skySnapshot(Aref, date, { includeOuter: showOuter });
      drawn = '';
    }
  });
  window.__MM_ORRERY__ = {
    place: bring,
    remove,
    get state() { return Boolean(anchor); },
    get spot() { return view ? null : anchor; },
    slideTo(x, y) { if (anchor && !moving) anchor = { x, y }; },
  };
  if (wantOpenSky === 'orrery' || wantOpenSky === '1') {
    const startAt = performance.now();
    const waitReady = () => {
      if (window.__CARD_ENGINE__?.renderer?.viewProj && !stage.classList.contains('guide-lock')) {
        bring({ openNow: true });
      } else if (performance.now() - startAt < 6000) {
        requestAnimationFrame(waitReady);
      }
    };
    requestAnimationFrame(waitReady);
  }

  const tableSpot = () => {
    const table = window.__CARD_ENGINE__?.renderer;
    if (!table?.viewProj || !anchor) return null;
    const top = document.querySelector('.sitebar')?.getBoundingClientRect().bottom || 56;
    const q = table.projectWorldToScreen(anchor.x, anchor.y, 0);
    const east = table.projectWorldToScreen(anchor.x + 1, anchor.y, 0);
    const up = table.projectWorldToScreen(anchor.x, anchor.y, WORLD_RADIUS * RISE);
    const lean = Math.max(-0.06, Math.min(0.06, (up.x - q.x) / Math.max(1, q.y - up.y)));
    return { cx: q.x, cy: q.y, S: Math.hypot(east.x - q.x, east.y - q.y) * WORLD_RADIUS, lean, slant: 0.62, top };
  };
  const az0 = () => data?.bodies[1]?.lon ?? 105;

  const sync = () => {
    if (view) { prop.hidden = true; return; }
    const busy = stage.classList.contains('guide-lock')
      || (!moving && document.getElementById('drawer-scrim')?.classList.contains('is-open'))
      || document.body.classList.contains('dice-box-active')
      || document.body.classList.contains('box-open')
      || Boolean(document.querySelector('.sky'))
      || Boolean(window.__CARD_ENGINE__?.sim.inspectedCardId || window.__CARD_ENGINE__?.sim.isInHand);
    const spot = busy ? null : tableSpot();
    peek.hidden = prop.hidden = !spot;
    if (!spot) { drawn = ''; return; }
    const key = [spot.cx, spot.cy, spot.S, spot.lean * 100].map((v) => v.toFixed(2)).join()
      + [innerWidth, innerHeight, Boolean(data), Boolean(moving?.lifted), showOuter].join();
    if (key === drawn) return;
    drawn = key;
    const dpr = Math.min(2, devicePixelRatio || 1);
    if (prop.width !== Math.round(innerWidth * dpr) || prop.height !== Math.round(innerHeight * dpr)) {
      prop.width = Math.round(innerWidth * dpr);
      prop.height = Math.round(innerHeight * dpr);
    }
    const g = prop.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, prop.width, prop.height);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const lift = moving?.lifted ? spot.S * 0.14 : 0;
    leanOver(g, spot.lean, spot.cy);
    stand(g, { ...spot, cy: spot.cy - lift }, 1);
    orrery(g, { ...spot, cy: spot.cy - spot.S * RISE - lift, az: az0(), bodies: data?.bodies, labels: 0, showOuter });
    const hit = Math.max(84, spot.S * 2.05), mid = spot.cy - spot.S * RISE * 0.7;
    const left = Math.max(0, spot.cx - hit / 2), up = Math.max(spot.top, mid - hit / 2);
    peek.style.cssText = `left:${left}px;top:${up}px;width:${Math.max(48, spot.cx + hit / 2 - left)}px;height:${Math.max(72, mid + hit / 2 - up)}px`;
  };
  addEventListener('mm:frame', sync);
  const idle = () => { requestAnimationFrame(idle); sync(); };
  idle();
  addEventListener('resize', () => { drawn = ''; });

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

  function open(opts = {}) {
    if (view) return null;
    // Opened from the journal there is nothing on the table: it comes up from the middle, and nothing is left behind
    const spot = tableSpot();
    const loose = !spot && Boolean(opts?.loose);
    const from = spot || (loose ? { cx: innerWidth / 2, cy: innerHeight * 0.86, S: Math.min(innerWidth, innerHeight) * 0.2, lean: 0, slant: 0.62 } : null);
    if (!from) return null;
    let spare = null;
    const deck = document.getElementById('deck-canvas'), box = deck.getBoundingClientRect();
    const el = document.createElement('div');
    el.className = 'sky';
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Today’s sky');
    el.innerHTML = `<canvas></canvas>
      <div class="sky-top">
        <div class="sky-top-row"><button type="button" class="sky-back">Back to the ${opts?.back ? 'journal' : 'table'}</button></div>
        <div class="sky-hours" hidden role="group" aria-label="Time of day">
          <button type="button" data-hr="-2" aria-label="Two hours earlier">−2h</button>
          <span class="sky-hour-label"></span>
          <button type="button" data-hr="2" aria-label="Two hours later">+2h</button>
        </div>
        <div class="sky-cinema-hud" hidden aria-live="polite"><span class="sky-cinema-text"></span><button type="button" class="sky-cinema-skip" hidden>Skip</button></div>
      </div>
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
    const flat = loose ? opts.flat || null : null; // the chart on the journal page, if that's what they tapped
    const length = flat ? LIFT_MS * 1.6 : LIFT_MS;
    const initialMoment = getSkyMoment();
    const state = view = {
      t: opts?.arrived ? 1 : 0, start: performance.now() - (opts?.arrived ? length : 0), dir: 1, length, az: az0(), up: 0, goal: null, hits: [],
      raf: 0, tall: false, moment: initialMoment, day: dayKey(initialMoment), sky: null,
      flight: null, skyBaseAz: null, skyTurnGoal: 0,
      horizonMode: false, horizonAz: 98, lastHorizonY: null,
      natalAlpha: 1, natalPulse: 0, seq: null,
      rise: 0, lastInst: null, scrubActive: false,
    };
    const cinemaHud = el.querySelector('.sky-cinema-hud');
    const cinemaText = el.querySelector('.sky-cinema-text');
    const cinemaSkip = el.querySelector('.sky-cinema-skip');
    const hoursBar = el.querySelector('.sky-hours');
    const hourLabel = el.querySelector('.sky-hour-label');
    let skyPlace = loadSkyPlace();
    const activePlace = () => ((showing === 'chart' || Boolean(state.seq)) && record?.place) ? record.place : (skyPlace || record?.place || null);
    const fmtClock = (date, place) => {
      try {
        return new Intl.DateTimeFormat(undefined, { timeZone: place?.zone || undefined, hour: 'numeric', minute: '2-digit', month: 'short', day: 'numeric' }).format(date);
      } catch { return longDay(date); }
    };
    const fmtMonthYear = (date) => {
      try { return new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' }).format(date); }
      catch { return longDay(date); }
    };
    const updateHoursBar = (simDate = state.moment) => {
      const p = activePlace();
      hoursBar.hidden = !(state.horizonMode && p && !state.pair);
      if (!hoursBar.hidden) hourLabel.textContent = `${fmtClock(simDate, p)} · ${p.name.split(',')[0]}`;
    };
    const endSequence = (announce = true) => {
      if (!state.seq) return;
      const dest = state.seq.returnTo;
      state.seq = null;
      state.flight = null;
      state.natalAlpha = 1;
      state.natalPulse = 0;
      state.horizonMode = false;
      cinemaHud.hidden = true;
      cinemaSkip.hidden = true;
      state.moment = dest;
      state.day = dayKey(dest);
      if (Aref) state.sky = skySnapshot(Aref, dest, { includeOuter: showOuter });
      bar.set(state.day);
      updateHoursBar();
      if (chart) showYou();
      else showSky();
      if (announce) el.querySelector('.sky-said').textContent = 'Returned to today with your birth rings set on the brass tracks.';
    };
    cinemaSkip.addEventListener('click', () => endSequence(true));
    const close = () => {
      if (state.dir < 0) return;
      state.seq = null;
      state.pair = null;
      state.dir = -1;
      state.start = performance.now() - (1 - state.t) * length;
      el.classList.add('is-leaving');
      if (still()) done();
    };
    el.querySelector('.sky-back').addEventListener('click', close);
    const forecast = mountForecast(el, { card, getMoment: () => state.moment, into: card.querySelector('.meaning-card-body') });
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      const form = el.querySelector('.sky-birth');
      if (form) form.remove();
      else if (state.seq) endSequence(true);
      else close();
    };
    addEventListener('keydown', onKey);

    const setTall = (tall) => { state.tall = tall; head.setAttribute('aria-expanded', String(tall)); };
    dragSheet(card, { head, isTall: () => state.tall, setTall });
    head.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setTall(!state.tall); } });

    const say = ({ title, keys, blurb = '', copy, ask = '', note = '', meta = '' }) => {
      if (showing !== 'sky') forecast.show(false); // the forecast belongs to the sky view alone
      const put = (sel, text) => { const n = card.querySelector(sel); n.textContent = text; n.hidden = !text; };
      put('.meaning-card-title', title); put('.meaning-keywords-line', keys); put('.sky-blurb', blurb); put('.meaning-copy', copy);
      put('.meaning-guidance', ask); put('.meaning-context', note); put('.meaning-meta', meta);
      card.querySelector('.meaning-card-body').scrollTop = 0;
    };
    const sign = (lon) => {
      const s = SIGNS[signIndex(lon)];
      return [s.name, s.kind, s.theme];
    };
    const drawnSample = (now = performance.now()) => {
      if (!state.sky) return null;
      if (!state.flight) {
        return { done: true, simDate: state.moment, bodies: state.sky.bodies, phaseAngle: state.sky.phaseAngle, lit: state.sky.lit, skyTurnDeg: 0 };
      }
      const smp = state.flight.sample(now);
      if (smp.done) {
        if (!state.seq) {
          state.flight = null;
          state.skyBaseAz = null;
          cinemaHud.hidden = true;
          bar.set(dayKey(smp.simDate));
        }
      }
      return smp;
    };
    const startFlightTo = (date, { durationMs = null, fromMoment = state.moment } = {}) => {
      if (!Aref) return;
      const startFrom = state.flight ? state.flight.sample(performance.now()).simDate : fromMoment;
      state.flight = buildTimeFlight(Aref, startFrom, date, {
        includeOuter: showOuter,
        reducedMotion: still(),
        durationMs,
      });
      state.skyBaseAz = state.az;
      if (!state.seq) {
        cinemaHud.hidden = true;
        cinemaSkip.hidden = true;
      }
    };
    const isToday = () => state.day === dayKey();
    const shownDay = () => longDay(state.moment);
    const refreshCurrentView = (announce = false) => {
      updateHoursBar();
      if (showing === 'you') showYou();
      else if (showing === 'sky') showSky();
      else if (showing === 'retro') showRetrogrades();
      else if (showing === 'chart') showChart();
      else if (showing === 'pair') tabs();
      else if (showing === 'planet' && read) {
        const b = state.sky?.bodies.find((x) => x.name === read);
        if (b) showBody(b, false); else showSky();
      } else tabs();
      if (announce) {
        el.querySelector('.sky-said').textContent = `The planets now show ${isToday() ? 'today, ' : ''}${shownDay()}.`;
      }
    };

    const applyMoment = (date, animate = true, announce = false) => {
      if (!Aref) return;
      const fromMoment = state.moment;
      state.moment = date;
      state.day = dayKey(date);
      state.sky = skySnapshot(Aref, date, { includeOuter: showOuter });
      if (animate && !still() && !state.seq) {
        state.goal = null;
        startFlightTo(date, { fromMoment });
        bar.set(state.day, { keepFlaps: Boolean(state.flight && state.flight.absDays > 2) });
      } else {
        if (!animate) {
          state.flight = null;
          state.skyBaseAz = null;
          if (!state.seq) cinemaHud.hidden = true;
        }
        bar.set(state.day);
      }
      refreshCurrentView(announce);
    };

    const bar = dateBar(el.querySelector('.sky-top'), (day) => {
      state.seq = null;
      cinemaSkip.hidden = true;
      if (day === dayKey()) resetSkyMoment('orrery');
      else setSkyMoment(momentOf(day), 'orrery');
    });
    bar.el.hidden = true;
    bar.set(state.day);
    // Hour buttons on the Local Horizon bar
    hoursBar.addEventListener('click', (e) => {
      const b = e.target.closest('[data-hr]');
      if (!b || !Aref) return;
      const deltaH = Number(b.dataset.hr);
      const next = new Date(state.moment.getTime() + deltaH * HOUR_MS);
      state.seq = null;
      applyMoment(next, true, true);
    });

    const offMoment = onSkyMoment((date, src) => {
      if (view !== state || state.seq) return;
      applyMoment(date, src !== 'orrery-scrub', src !== 'orrery-scrub');
    });

    let record = loadNatal(), chart = null, other = loadOther(), theirs = null, showing = 'sky';
    const me = card.querySelector('.sky-me');
    const onRings = (c) => c?.bodies.filter((b) => (showOuter ? ORDER_ALL : ORDER_BASE).includes(b.name) && !(b.name === 'Moon' && c.moonUnsure)) || null;
    const readChart = () => {
      chart = record && Aref ? chartFor(Aref, record) : null;
      state.natal = onRings(chart);
      theirs = chart && other && Aref ? chartFor(Aref, other) : null;
    };
    const button = (text, pressed, go) => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = text;
      if (pressed !== null) b.setAttribute('aria-pressed', String(pressed));
      b.addEventListener('click', go); me.appendChild(b);
    };
    // 3-Act cinematic birth sequence: Rewind -> Horizon & Golden Ring Imprint -> Return to Today
    const startBirthSequence = () => {
      if (!record || !Aref) return;
      if (still()) {
        state.natalAlpha = 1;
        showYou();
        return;
      }
      setTall(false);
      const returnTo = getSkyMoment();
      const birthMs = record.instant;
      const preBirth = new Date(record.timeUnknown ? birthMs : birthMs - 2 * HOUR_MS);
      state.goal = null;
      state.pair = null;
      state.natalAlpha = 0;
      state.natalPulse = 0;
      state.horizonMode = false;
      state.seq = { act: 1, returnTo, birthMs, place: record.place, startNow: performance.now() };
      state.flight = buildTimeFlight(Aref, state.moment, preBirth, {
        includeOuter: showOuter,
        reducedMotion: false,
        durationMs: 2600,
      });
      state.skyBaseAz = state.az;
      cinemaHud.hidden = false;
      cinemaSkip.hidden = false;
      cinemaText.textContent = `Rewinding to ${longDay(new Date(birthMs))}…`;
      updateHoursBar();
      tabs();
    };

    const tabs = () => {
      state.pair = showing === 'pair' && theirs ? onRings(theirs) : null;
      bar.el.hidden = Boolean(state.pair);
      updateHoursBar();
      const held = [...me.children].indexOf(document.activeElement);
      me.replaceChildren();
      // On the forecast the two buttons say what you get, one to a line
      const wide = showing === 'sky', when = isToday() ? 'today' : 'that day';
      me.classList.toggle('is-wide', wide);
      button(wide ? (isToday() ? 'What’s retrograde now' : 'What’s retrograde that day') : 'Retrogrades', showing === 'retro', () => { if (showing === 'retro') { setTall(false); showSky(); } else { showRetrogrades(); setTall(true); } });
      const mine = ['chart', 'you', 'pair'].includes(showing);
      button(wide ? `Your birth chart: how ${when} meets it` : 'Your birth chart', showing === 'chart', () => {
        if (!chart) editBirth();
        else if (wide) { setTall(false); showYou(); }
        else { setTall(false); if (showing === 'chart') showSky(); else showChart(); }
      });
      if (mine && chart) {
        button(isToday() ? 'You today' : 'You that day', showing === 'you', () => { setTall(false); showYou(); });
        button('With someone else', showing === 'pair', () => { setTall(false); showPair(); });
        button('The sky you were born under', null, startBirthSequence);
        if (showing === 'pair') button(theirs ? `Edit ${other.name}` : 'Add someone', null, editOther);
        else button('Edit', null, editBirth);
      }
      me.children[held]?.focus();
    };
    const editBirth = () => {
      if (!state.sky || el.querySelector('.sky-birth')) return;
      setTall(false);
      birthForm(el, {
        record,
        onSave: (next, kept) => {
          record = next;
          readChart();
          showYou(kept ? '' : 'This browser would not save your details, so they last until you close the page.');
          startBirthSequence();
        },
        onForget: () => {
          record = null;
          state.seq = null;
          state.natalAlpha = 1;
          readChart();
          showSky();
        },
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
    const showRetrogrades = () => {
      showing = 'retro';
      tabs();
      if (!Aref) return;
      const all = skySnapshot(Aref, state.moment, { includeOuter: true });
      const rxList = all.bodies.filter((b) => b.retro);
      const rxLines = rxList.map((b) => {
        const st = nextStation(Aref, b.name, state.moment, 260);
        const turn = st ? `stations direct around ${longDay(st.at)}` : 'direct date beyond 8 months';
        return `${b.glyph} ${b.name} ℞ in ${formatDeg(b.lon)} — ${turn}`;
      });
      const upcoming = all.bodies
        .filter((b) => !b.retro && b.name !== 'Sun' && b.name !== 'Moon')
        .map((b) => nextStation(Aref, b.name, state.moment, 260))
        .filter(Boolean)
        .sort((a, b) => a.at - b.at)
        .slice(0, 4)
        .map((st) => `${BODY_META[st.name].glyph} ${st.name}: stations retrograde around ${longDay(st.at)}`);
      say({
        title: rxList.length ? `${rxList.length} planet${rxList.length === 1 ? '' : 's'} retrograde` : 'All planets direct',
        keys: rxList.length ? rxList.map((b) => `${b.name} ℞`).join(' · ') : 'No planet is moving backward now',
        blurb: rxList.length
          ? `${rxList.map((b) => b.name).join(', ')} appear${rxList.length === 1 ? 's' : ''} to drift backward against the stars from Earth’s view.`
          : 'Every planet from Mercury through Pluto is moving forward in the zodiac right now.',
        copy: [
          rxLines.length ? `Currently retrograde\n${rxLines.join('\n')}` : '',
          upcoming.length ? `Upcoming retrograde stations\n${upcoming.join('\n')}` : '',
        ].filter(Boolean).join('\n\n'),
        ask: 'Astrologers read retrograde periods as a season to revisit, edit, or slow down rather than a reason to panic.',
        note: 'Calculated across all 10 planets (Mercury through Pluto). Apparent retrograde motion happens when Earth and another planet pass each other along their orbits.',
        meta: `${shownDay()} · Tropical zodiac`,
      });
    };
    const showPair = (warning = '') => {
      showing = 'pair'; tabs();
      if (!theirs) {
        say({
          title: 'Connection', keys: 'Your chart beside one other person’s',
          blurb: 'See where your planets and theirs meet on the same zodiac. Add someone only if they are fine with it. Their details stay on this device and never go out with a reading.',
          copy: '',
        });
        return;
      }
      const name = other.name, list = contacts(chart, theirs).slice(0, 5);
      const spot = (c, planet) => {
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
        ask: 'These are leanings to notice and talk about, not a verdict on the two of you.',
        note: [`Side by side, you then ${name}`, ...CLASSICAL_NAMES.map((p) => `${p}: ${spot(chart, p)} · ${spot(theirs, p)}`), `Rising: ${rise(chart)} · ${rise(theirs)}`,
          untimed ? `Without ${untimed} birth time there is no rising sign or houses, and the Moon is left out of the contacts because it moves too far in a day.` : '', warning].filter(Boolean).join('\n'),
        meta: 'Rings mark where your planets stood at birth, diamonds mark theirs, on the same tropical zodiac.',
      });
      if (!state.flight) state.goal = { az: chart.bodies.find((b) => b.name === (list[0]?.mine || 'Sun')).lon, up: 0 };
    };
    const onDay = () => isToday() ? 'today' : 'on this day';
    const showYou = (warning = '') => {
      showing = 'you';
      const at = (name) => chart.bodies.find((b) => b.name === name);
      const moonNow = state.sky.bodies[1], hits = transits(state.sky.bodies, chart), first = hits[0];
      const house = houseOf(moonNow.lon, chart.asc);
      const line = (h) => `${isToday() ? 'Today’s ' : h.now === 'Sun' || h.now === 'Moon' ? 'The ' : ''}${h.now} ${h.verb} your ${h.then}, touching ${BODY_META[h.then]?.natalTheme || h.then}: ${h.meaning}.`;
      say({
        title: isToday() ? 'You today' : `You on ${shownDay()}`,
        keys: [`Sun ${sign(at('Sun').lon)[0]}`, chart.moonUnsure ? '' : `Moon ${sign(at('Moon').lon)[0]}`, chart.asc === null ? '' : `${sign(chart.asc)[0]} rising`].filter(Boolean).join(' · '),
        blurb: first ? line(first) : house ? `No close contacts ${onDay()}. The Moon is moving through your area of ${HOUSES[house - 1]}.` : `No close contacts to your chart ${onDay()}. A quiet sky for you.`,
        copy: hits.slice(1, 4).map(line).join(' ') || (first ? `That is the one close contact ${onDay()}.` : ''),
        ask: house ? `The Moon is in your house of ${HOUSES[house - 1]}. What there wants your care?` : BODY_META.Moon.question,
        note: [chart.timeUnknown ? 'Without a birth time there is no rising sign or houses.' : '', chart.moonUnsure ? 'The Moon changed signs on your birth day, so it is left out.' : '', 'The small rings on the orrery mark where each planet was when you were born.', warning].filter(Boolean).join(' '),
        meta: `${shownDay()} · Born in ${record.place.name} · Tropical zodiac, whole sign houses`,
      });
      tabs();
      if (!state.flight) state.goal = { az: moonNow.lon, up: 0 };
    };
    const showChart = () => {
      showing = 'chart';
      const sure = chart.bodies.filter((b) => !(b.name === 'Moon' && chart.moonUnsure));
      const at = (name) => sure.find((b) => b.name === name);
      const placed = sure.map((b) => {
        const house = houseOf(b.lon, chart.asc);
        return `${b.name} in ${sign(b.lon)[0]} ${Math.floor(b.lon % 30)}°${house ? ` · house ${house}, ${HOUSES[house - 1]}` : ''}`;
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
    const moonDates = () => nextMoons(Aref, state.day)
      .map((m) => `the next ${m.name} Moon is ${m.at.toLocaleDateString(undefined, { month: 'long', day: 'numeric' })}`).join(' and ');
    const showSky = () => {
      showing = 'sky'; tabs();
      forecast.show(true);
      const moon = state.sky.bodies[1], sun = state.sky.bodies[0];
      const rx = state.sky.retrogrades.map((b) => b.name);
      say({
        title: isToday() ? 'The sky today' : `The sky on ${shownDay()}`,
        keys: `${state.sky.phaseName} · Moon in ${sign(moon.lon)[0]} · Sun in ${sign(sun.lon)[0]}${rx.length ? ` · ℞ ${rx.length}` : ''}`,
        blurb: `The Moon is in ${sign(moon.lon)[0]}, a mood of ${sign(moon.lon)[2]}. ${cap(moonDates())}.`,
        copy: 'This is an orrery, a model of the planets on turning brass rings. Ours puts Earth in the middle, the way a birth chart sees the sky. Drag the outer engraved zodiac rim to scrub through time, or drag the sky to look around.',
        ask: 'Turn the rings to bring a planet to the middle, tap one, or see what’s retrograde for station dates.',
        note: 'The faint star figures are the real constellations. Over about two thousand years they have drifted roughly one place from the signs that share their names. The orrery is named for the 4th Earl of Orrery, who had one made in the early 1700s.',
        meta: `${shownDay()} · Tropical zodiac · Ring sizes are not real distances`,
      });
    };
    let read = null;
    const showBorn = (name) => {
      const b = chart?.bodies.find((n) => n.name === name);
      if (!b) return;
      showing = 'born'; tabs();
      const [signName] = sign(b.lon), house = houseOf(b.lon, chart.asc);
      say({
        title: `Your birth ${name}`,
        keys: `${signName} ${Math.floor(b.lon % 30)}°${house ? ` · your house of ${HOUSES[house - 1]}` : ''}`,
        blurb: `This ring marks where ${name === 'Sun' || name === 'Moon' ? `the ${name}` : name} stood when you were born. The planet on the same track shows where it is ${isToday() ? 'now' : 'that day'}.`,
        copy: name === 'Moon' && chart.moonUnsure ? 'Without a birth time, the Moon may have been in the sign beside this one.' : '',
        ask: '', note: '', meta: 'From your birth chart',
      });
    };
    const showBody = (b, turn = true) => {
      showing = 'planet'; read = b.name; tabs();
      const born = chart && !(b.name === 'Moon' && chart.moonUnsure) ? chart.bodies.find((n) => n.name === b.name) : null;
      const house = born ? houseOf(born.lon, chart.asc) : null;
      const yours = born ? ` When you were born it was in ${sign(born.lon)[0]} ${Math.floor(born.lon % 30)}°${house ? `, your house of ${HOUSES[house - 1]}` : ''}.` : '';
      const [name, kind, about] = sign(b.lon);
      let movingNote = '';
      if (b.name === 'Moon') movingNote = ` It is a ${state.sky.phaseName.toLowerCase()}, ${state.sky.lit}% lit.`;
      else if (b.retro && Aref) {
        const st = nextStation(Aref, b.name, state.moment, 260);
        movingNote = ` It is retrograde${st ? ` and stations direct around ${longDay(st.at)}` : ''}. Astrologers treat retrograde seasons as a time to revisit.`;
      }
      say({
        title: `${b.name} in ${name} ${Math.floor(b.lon % 30)}°${b.retro ? ' ℞' : ''}`,
        keys: `${b.theme} and ${about}`.split(' and ').map(cap).join(' · '),
        blurb: `Astrologers link the ${b.name === 'Sun' || b.name === 'Moon' ? b.name : `planet ${b.name}`} with ${b.theme}. In ${name} that leans toward ${about}.`,
        copy: `${name} is ${/^[aeiou]/i.test(kind) ? 'an' : 'a'} ${kind.toLowerCase()} sign.${movingNote}${yours}`,
        ask: isToday() ? b.question : b.question.replace(' today', ''),
        note: b.fact,
        meta: `${shownDay()} · Tropical zodiac`,
      });
      if (turn) state.goal = { az: b.lon, up: 0 };
    };
    const readMiddle = () => {
      if (!state.sky || state.pair) return;
      const off = (b) => Math.abs(wrap(b.lon - state.az));
      const near = state.sky.bodies.reduce((a, b) => (off(b) < off(a) ? b : a));
      const held = showing === 'planet' && state.sky.bodies.find((b) => b.name === read);
      if (!held || off(near) + 3 < off(held)) showBody(near, false);
    };
    const showSign = (i) => {
      showing = 'planet'; read = null; tabs();
      say({ title: SIGNS[i].name, keys: `${SIGNS[i].kind} · ${cap(SIGNS[i].theme)}`, copy: `${SIGNS[i].name} is traditionally tied to ${SIGNS[i].theme}.`, meta: 'Tropical zodiac: Aries begins at the March equinox.' });
    };

    loadFigures().catch(() => {});
    say({ title: 'The sky today', keys: 'Finding the planets…', copy: '' });
    loadAstronomy().then((A) => {
      Aref = A;
      data = skySnapshot(A, state.moment, { includeOuter: showOuter });
      if (view !== state) return;
      state.sky = data;
      bar.el.hidden = false;
      state.az = az0();
      readChart();
      showSky(); // it opens on the sky
      if (opts?.forecast) setTall(true);
      if (opts?.chart) { if (chart) showChart(); else editBirth(); }
    }).catch(() => say({ title: 'The sky is out of reach', keys: 'Check your connection and try again.', copy: 'The planet tables did not load.' }));

    // Pointer handling: outer zodiac rim = spin-to-scrub time; elsewhere = pan sky & rings.
    let drag = null;
    let lastDayMark = state.day;
    const isOnRim = (x, y) => {
      const li = state.lastInst;
      if (!li || state.t < 0.7 || state.pair) return false;
      const dx = x - li.cx;
      const dy = (y - li.cy) / li.slant;
      const dist = Math.hypot(dx, dy);
      return dist >= li.dial - li.dw * 0.85 && dist <= li.dial + li.dw * 0.85;
    };
    const rimAngle = (x, y) => {
      const li = state.lastInst;
      return Math.atan2((y - li.cy) / li.slant, x - li.cx);
    };

    canvas.addEventListener('pointerdown', (e) => {
      if (state.seq) return;
      if (state.horizonMode && state.lastHorizonY !== null && Math.abs(e.clientY - state.lastHorizonY) <= 32 && Aref) {
        // Dragging along the horizon band scrubs hours of the day live
        drag = { kind: 'hours', x: e.clientX, y: e.clientY, ms: state.moment.getTime(), moved: false };
      } else if (isOnRim(e.clientX, e.clientY) && Aref) {
        drag = { kind: 'scrub', x: e.clientX, y: e.clientY, lastA: rimAngle(e.clientX, e.clientY), ms: state.moment.getTime(), moved: false };
        state.scrubActive = true;
      } else {
        drag = { kind: 'pan', x: e.clientX, y: e.clientY, az: state.horizonMode ? state.horizonAz : state.az, up: state.up, moved: false };
      }
      state.goal = null;
      canvas.setPointerCapture?.(e.pointerId);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!drag) return;
      if (drag.kind === 'hours' && Aref) {
        const dx = e.clientX - drag.x;
        if (Math.abs(dx) > 4) drag.moved = true;
        // Full width drag = ±12 hours around the starting moment
        const hoursDelta = (dx / Math.max(240, innerWidth)) * 24;
        const next = new Date(drag.ms + hoursDelta * HOUR_MS);
        state.flight = null;
        state.moment = next;
        state.day = dayKey(next);
        state.sky = skySnapshot(Aref, next, { includeOuter: showOuter });
        bar.set(state.day);
        updateHoursBar(next);
        return;
      }
      if (drag.kind === 'scrub') {
        const curA = rimAngle(e.clientX, e.clientY);
        let dA = curA - drag.lastA;
        if (dA > Math.PI) dA -= Math.PI * 2;
        if (dA < -Math.PI) dA += Math.PI * 2;
        if (Math.abs(dA) < 0.002) return;
        drag.lastA = curA;
        drag.moved = true;
        drag.ms += (-dA / (Math.PI * 2)) * 30 * DAY_MS;
        const next = setSkyMoment(new Date(drag.ms), 'orrery-scrub');
        drag.ms = next.getTime();
        const dk = dayKey(next);
        if (dk !== lastDayMark) {
          lastDayMark = dk;
          playBrassTick(0.32);
        }
        return;
      }
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.hypot(dx, dy) > 8) drag.moved = true;
      if (drag.moved) {
        if (state.horizonMode) {
          state.horizonAz = norm(drag.az - dx * 0.28);
        } else {
          state.az = drag.az + dx * 0.3;
          readMiddle();
        }
        state.up = Math.max(-8, Math.min(22, drag.up + dy * 0.1));
      }
    });
    const endDrag = (e) => {
      if (!drag) return;
      const was = drag;
      drag = null;
      state.scrubActive = false;
      if (!was.moved) {
        const hit = state.hits.filter((h) => Math.hypot(h.x - e.clientX, h.y - e.clientY) < h.r).sort((a, b) => a.p - b.p || Math.hypot(a.x - e.clientX, a.y - e.clientY) - Math.hypot(b.x - e.clientX, b.y - e.clientY))[0];
        if (state.tall) setTall(false);
        else hit?.go();
      } else if (was.kind === 'scrub' || was.kind === 'hours') {
        refreshCurrentView(true);
      }
    };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);

    const stars = starField();

    function frame(now) {
      const W = el.clientWidth, H = el.clientHeight, dpr = Math.min(2, devicePixelRatio || 1);
      if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
      }
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (flat && state.dir > 0 && !state.sky) state.start = now; // hold on the page until the planets are known
      if (state.dir) state.t = still() ? (state.dir > 0 ? 1 : 0) : clamp(state.dir > 0 ? (now - state.start) / length : 1 - (now - state.start) / length);
      if (state.dir < 0 && state.t <= 0) return done();
      const { go, tilt } = liftStage(state.t);
      const smp = drawnSample(now);
      const simDate = smp?.simDate || state.moment;
      const bodies = smp?.bodies || data?.bodies;

      // Advance 3-Act cinematic birth sequence
      if (state.seq && Aref) {
        if (state.seq.act === 1) {
          cinemaText.textContent = `${fmtMonthYear(simDate)} · travelling to ${record.place.name.split(',')[0]}`;
          bar.preview(simDate);
          if (smp?.done) {
            state.seq.act = 2;
            state.seq.actStart = now;
            bar.set(dayKey(new Date(state.seq.birthMs)));
            if (!record.timeUnknown) {
              state.horizonMode = true;
              state.horizonAz = record.place.lat < 0 ? 68 : 98;
              state.flight = buildTimeFlight(Aref, new Date(state.seq.birthMs - 2 * HOUR_MS), new Date(state.seq.birthMs), {
                includeOuter: showOuter,
                reducedMotion: false,
                durationMs: 2100,
              });
            } else {
              state.flight = null;
            }
            updateHoursBar(simDate);
          }
        } else if (state.seq.act === 2) {
          const p2 = clamp((now - state.seq.actStart) / 2200);
          state.natalAlpha = smooth(p2 / 0.65);
          state.natalPulse = Math.sin(clamp((p2 - 0.15) / 0.8) * Math.PI);
          const asc = !record.timeUnknown ? ascendantLon(Aref, new Date(state.seq.birthMs), record.place) : null;
          cinemaText.textContent = asc !== null
            ? `${SIGNS[signIndex(asc)].name} rises on the eastern horizon — House 1 begins`
            : `The sky over ${record.place.name.split(',')[0]} on the day you were born`;
          bar.set(dayKey(new Date(state.seq.birthMs)));
          updateHoursBar(simDate);
          if (p2 >= 1) {
            state.seq.act = 3;
            state.natalAlpha = 1;
            state.natalPulse = 0;
            state.horizonMode = false;
            state.flight = buildTimeFlight(Aref, new Date(state.seq.birthMs), state.seq.returnTo, {
              includeOuter: showOuter,
              reducedMotion: false,
              durationMs: 2000,
            });
            state.skyBaseAz = state.az;
            updateHoursBar();
          }
        } else if (state.seq.act === 3) {
          cinemaText.textContent = `Your birth rings stay etched in gold → ${fmtMonthYear(simDate)}`;
          bar.preview(simDate);
          if (smp?.done) endSequence(true);
        }
      } else if (state.flight && !smp?.done) {
        bar.preview(simDate);
      }

      // Spin starry vault smoothly along with active date flight (when not manually dragging)
      if (!drag && !state.horizonMode && state.flight && state.skyBaseAz !== null && smp) {
        state.az = state.skyBaseAz + smp.skyTurnDeg;
      } else if (state.goal) {
        state.az += wrap(state.goal.az - state.az) * 0.09;
        state.up += (state.goal.up - state.up) * 0.09;
      }
      const az = az0() + wrap(state.az - az0()) * go;
      // lift the orrery clear of the drawer while it's only peeking
      if (card.dataset.state === 'peek') state.peekH = card.offsetHeight;
      const widest = Math.min(W * (W < 520 ? (showOuter ? 0.39 : 0.42) : (showOuter ? 0.78 : 0.84)), H * (state.horizonMode ? 0.43 : 0.5));
      // on a wide, short window it also shrinks to fit between the date and the drawer
      const size = state.horizonMode || state.tall ? widest : Math.min(widest, (H - (state.peekH || 200) - 100) / 1.35);
      const clear = state.horizonMode || state.tall ? 0 : Math.min(0.34, 0.73 - (H - (state.peekH || 200) - size * 0.72) / H);
      const rise = Math.max(state.pair ? 0.07 : 0, clear);
      state.rise = still() || (flat && state.t < 1) ? rise : mix(state.rise, rise, 0.1);
      state.size = still() || !state.size || (flat && state.t < 1) ? size : mix(state.size, size, 0.1);
      const inst = {
        cx: mix(from.cx, W / 2, go),
        cy: mix(from.cy - from.S * RISE, H * ((state.horizonMode ? 0.78 : 0.73) - state.rise), go),
        S: from.S * ((state.size / from.S) ** go),
        slant: mix(from.slant, 0.55, go),
      };
      if (flat) { // the orrery waits where it will end up; the ferry does the travelling
        inst.cx = W / 2; inst.cy = H * (0.73 - state.rise); inst.slant = 0.55;
        inst.S = state.size;
      }
      const s = inst.S / from.S, foot = inst.cy + inst.S * RISE * (1 - go);
      if (flat) { /* the table stays put; the sky simply closes over it */ }
      else if (loose) carryTable(deck, box, { x: W / 2, y: H / 2 }, { x: W / 2, y: H / 2 + H * 0.4 * go }, 1); // the table drops away as they look up
      else carryTable(deck, box, { x: from.cx, y: from.cy }, { x: inst.cx, y: foot }, s);

      // Gently lift the sky pitch slightly when in Local Horizon view so the Eastern horizon ridge,
      // compass bearings, and gleaming ASC marker sit cleanly above the Orrery rings.
      const skyPitch = ((state.horizonMode ? 9 : 17) + state.up) * RAD;
      // from the journal chart, the sky that's coming fades in where it will sit, so the rings cross open space
      state.opened ??= now; // the fade starts with the tap, whether or not the planets are in yet
      const veil = !flat || still() ? 1 : state.dir < 0 ? smooth(state.t / 0.3) : smooth((now - state.opened) / 260);
      if (flat?.covered && veil >= 1 && state.dir >= 0) { flat.covered(); flat.covered = null; }
      // on the way home the journal opens behind the sky, so the fade lands on it and not on the table
      if (flat && state.dir < 0 && state.t < 0.9) state.backed ??= Promise.resolve(opts.back?.());
      const { far, settled, horizon } = skyCamera(W, H, skyPitch, flat ? 1 : tilt);
      g.clearRect(0, 0, W, H);
      state.hits = [];
      state.lastHorizonY = null;
      const place = activePlace();
      if (horizon > 0) {
        g.save();
        g.beginPath(); g.rect(0, 0, W, horizon); g.clip();
        paintNight(g, W, H, horizon);
        const shift = horizon - settled;
        g.translate(0, shift);

        if (state.horizonMode && place && Aref) {
          // ---- LOCAL HORIZON PERSPECTIVE ----
          const lst = siderealDeg(Aref, simDate, place.lon);
          const projH = (azDeg, altDeg) => far(wrap(azDeg - state.horizonAz), altDeg + 15);
          const hPt = projH(state.horizonAz, 0);
          if (hPt) state.lastHorizonY = hPt.y + shift;

          // Subtle twilight band right along the local horizon
          if (hPt) {
            const tw = g.createLinearGradient(0, hPt.y - 120, 0, hPt.y + 50);
            tw.addColorStop(0, 'rgba(72,56,110,0)');
            tw.addColorStop(0.65, 'rgba(130,86,98,.26)');
            tw.addColorStop(1, 'rgba(30,22,38,.55)');
            g.fillStyle = tw; g.fillRect(0, hPt.y - 120, W, 170);
          }
          // Stars wheeled around the celestial pole for this exact time & latitude
          for (const star of stars) {
            const hp = equatorialToHorizontal(star.az, Math.min(82, star.el * 1.4 - 45), lst, place.lat);
            if (hp.alt < -4) continue;
            const q = projH(hp.az, hp.alt); if (!q) continue;
            g.globalAlpha = star.a * smooth((hp.alt + 4) / 14) * (still() ? 1 : 0.8 + 0.2 * Math.sin(now / 700 + star.tw));
            g.fillStyle = '#eef0ff'; g.beginPath(); g.arc(q.x, q.y, star.size, 0, Math.PI * 2); g.fill();
          }
          g.globalAlpha = 1;

          // Ecliptic curve tilted to this latitude & time
          g.strokeStyle = 'rgba(244,212,138,.42)'; g.lineWidth = 1.2; g.beginPath();
          let pen = false;
          for (let lon = 0; lon <= 360; lon += 4) {
            const hp = eclipticToHorizontal(Aref, lon, 0, simDate, place);
            if (hp.alt < -6 || Math.abs(wrap(hp.az - state.horizonAz)) > 95) { pen = false; continue; }
            const q = projH(hp.az, hp.alt);
            if (!q) { pen = false; continue; }
            pen ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y);
            pen = true;
          }
          g.stroke();

          // Zodiac constellations projected onto local horizon
          g.lineWidth = 1; g.lineJoin = 'round';
          for (const figure of zodiacFigures()) {
            for (const line of figure) {
              const points = line.map((star) => {
                const hp = eclipticToHorizontal(Aref, star.lon, star.lat, simDate, place);
                return (hp.alt < -4 || Math.abs(wrap(hp.az - state.horizonAz)) > 92) ? null : projH(hp.az, hp.alt);
              });
              g.strokeStyle = 'rgba(178,190,255,.30)'; g.beginPath();
              let down = false;
              for (const q of points) {
                if (!q) { down = false; continue; }
                down ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y);
                down = true;
              }
              g.stroke();
            }
          }

          // Sign labels along the tilted ecliptic
          g.textAlign = 'center';
          SIGNS.forEach((sg, i) => {
            const hp = eclipticToHorizontal(Aref, i * 30 + 15, 0, simDate, place);
            if (hp.alt < 0 || Math.abs(wrap(hp.az - state.horizonAz)) > 82) return;
            const q = projH(hp.az, hp.alt + 4); if (!q) return;
            g.font = '600 11.5px Inter, system-ui, sans-serif';
            g.fillStyle = 'rgba(244,230,200,.82)';
            g.fillText(sg.name.toUpperCase(), q.x, q.y);
            state.hits.push({ x: q.x, y: q.y + shift, r: 28, p: 2, go: () => showSign(i) });
          });

          // Planets above (bright) and just below (softly dimmed) the local horizon
          for (const b of (!state.pair && bodies) || []) {
            const hp = eclipticToHorizontal(Aref, b.lon, 0, simDate, place);
            if (hp.alt < -12 || Math.abs(wrap(hp.az - state.horizonAz)) > 86) continue;
            const q = projH(hp.az, hp.alt); if (!q) continue;
            g.globalAlpha = hp.alt >= 0 ? 1 : 0.35;
            const halo = g.createRadialGradient(q.x, q.y, 0, q.x, q.y, b.size * 2.5);
            halo.addColorStop(0, '#fff'); halo.addColorStop(0.25, b.colour); halo.addColorStop(1, `${b.colour}00`);
            g.fillStyle = halo; g.beginPath(); g.arc(q.x, q.y, b.size * 2.5, 0, Math.PI * 2); g.fill();
            g.font = '600 11px Inter, system-ui, sans-serif'; g.fillStyle = '#fff';
            g.fillText(b.name, q.x, q.y - b.size - 6);
            g.globalAlpha = 1;
          }

          // Horizon ridge silhouette & compass ticks
          if (hPt) {
            g.fillStyle = 'rgba(14,11,20,.88)';
            g.beginPath(); g.moveTo(0, hPt.y + 80); g.lineTo(0, hPt.y);
            for (let x = 0; x <= W; x += 18) {
              const ridge = Math.sin(x * 0.011 + state.horizonAz * 0.05) * 6 + Math.sin(x * 0.029) * 3;
              g.lineTo(x, hPt.y + ridge);
            }
            g.lineTo(W, hPt.y + 80); g.closePath(); g.fill();
            g.strokeStyle = 'rgba(232,202,138,.48)'; g.lineWidth = 1;
            g.beginPath(); g.moveTo(0, hPt.y); g.lineTo(W, hPt.y); g.stroke();
            for (const [deg, lbl] of [[0, 'N'], [45, 'NE'], [90, 'E'], [135, 'SE'], [180, 'S'], [225, 'SW'], [270, 'W'], [315, 'NW']]) {
              if (Math.abs(wrap(deg - state.horizonAz)) > 75) continue;
              const q = projH(deg, 0); if (!q) continue;
              g.fillStyle = lbl === 'E' ? '#f4d282' : 'rgba(244,234,218,.68)';
              g.font = lbl === 'E' ? '700 12px Georgia, serif' : '600 10.5px Inter, system-ui, sans-serif';
              g.fillText(lbl, q.x, hPt.y + 16);
            }
            // Gleaming ASC Rising marker right where the ecliptic meets the Eastern horizon
            const asc = ascendantLon(Aref, simDate, place);
            if (asc !== null) {
              const hpAsc = eclipticToHorizontal(Aref, asc, 0, simDate, place);
              const qa = Math.abs(wrap(hpAsc.az - state.horizonAz)) < 80 ? projH(hpAsc.az, 0) : null;
              if (qa) {
                g.strokeStyle = '#f8d882'; g.lineWidth = 2;
                g.beginPath(); g.moveTo(qa.x, hPt.y - 24); g.lineTo(qa.x, hPt.y + 8); g.stroke();
                ball(g, qa.x, hPt.y, 4.5, '#fff8dc', '#f2c762', '#6b4915');
                g.font = '700 11.5px Georgia, serif'; g.fillStyle = '#f8d882';
                g.fillText(`ASC · ${SIGNS[signIndex(asc)].name} ${Math.floor(asc % 30)}°`, qa.x, hPt.y - 31);
              }
            }
            // Subtle MC marker near the upper meridian
            const mc = midheavenLon(Aref, simDate, place);
            if (mc !== null) {
              const hpMc = eclipticToHorizontal(Aref, mc, 0, simDate, place);
              if (hpMc.alt > 6 && Math.abs(wrap(hpMc.az - state.horizonAz)) < 75) {
                const qm = projH(hpMc.az, hpMc.alt);
                if (qm) {
                  g.font = '600 10.5px Inter, system-ui, sans-serif'; g.fillStyle = 'rgba(244,218,154,.85)';
                  g.fillText(`MC · ${SIGNS[signIndex(mc)].name}`, qm.x, qm.y - 14);
                }
              }
            }
          }
        } else {
          // ---- COLLECTIVE ZODIAC SKY VIEW ----
          paintStars(g, stars, far, state.az, now, still());
          const skyAt = (lon) => [-wrap(lon - state.az), 27 + 9 * Math.cos(wrap(lon - state.az) * RAD)];
          g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 1; g.beginPath();
          let pen = false;
          for (let lon = -90; lon <= 90; lon += 3) {
            const q = far(...skyAt(state.az + lon));
            if (!q) { pen = false; continue; }
            pen ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y);
            pen = true;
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
              for (const q of points) {
                if (!q) { down = false; continue; }
                down ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y);
                down = true;
              }
              g.stroke();
              g.fillStyle = 'rgba(238,240,255,.9)';
              for (const q of points) if (q) { g.beginPath(); g.arc(q.x, q.y, 1.6, 0, Math.PI * 2); g.fill(); }
            }
          }
          g.textAlign = 'center';
          SIGNS.forEach((sg, i) => {
            const [a, elv] = skyAt(i * 30), edge = far(a, elv), mid = skyAt(i * 30 + 15), q = far(mid[0], mid[1] - 4.5);
            if (edge) { g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(edge.x - 0.5, edge.y - 7, 1, 14); }
            if (!q || Math.abs(mid[0]) > 80) return;
            g.font = '600 13px Inter, system-ui, sans-serif'; g.fillStyle = 'rgba(232,226,255,.85)'; g.fillText(sg.name.toUpperCase(), q.x, q.y);
            state.hits.push({ x: q.x, y: q.y - 4 + shift, r: 34, p: 2, go: () => showSign(i) });
          });
          for (const b of (!state.pair && bodies) || []) {
            const [a, elv] = skyAt(b.lon);
            if (Math.abs(a) > 80) continue;
            const q = far(a, elv + 4); if (!q) continue;
            const halo = g.createRadialGradient(q.x, q.y, 0, q.x, q.y, b.size * 2.4);
            halo.addColorStop(0, '#fff'); halo.addColorStop(0.2, b.colour); halo.addColorStop(1, `${b.colour}00`);
            g.fillStyle = halo; g.beginPath(); g.arc(q.x, q.y, b.size * 2.4, 0, Math.PI * 2); g.fill();
          }
        }
        g.restore();
      }
      paintCloth(g, W, H, horizon, flat ? 1 : state.t);
      if (veil < 1) { g.save(); g.globalCompositeOperation = 'destination-in'; g.globalAlpha = 1; g.fillStyle = `rgba(0,0,0,${veil})`; g.fillRect(0, 0, W, H); g.restore(); }
      g.save();
      leanOver(g, (from.lean || 0) * (1 - go), foot);
      const ride = flat ? smooth(state.t) : 1; // 0 on the page, 1 in the sky
      if (flat && ride < 1) { if (!spare) spare = document.createElement('canvas'); }
      else if (loose) g.globalAlpha = smooth(go);
      else stand(g, { ...inst, cy: foot }, 1 - go);
      let pen = g;
      if (ride < 1) { // drawn off to one side, to be faded in as the rings arrive
        if (spare.width !== canvas.width || spare.height !== canvas.height) { spare.width = canvas.width; spare.height = canvas.height; }
        pen = spare.getContext('2d'); pen.setTransform(1, 0, 0, 1, 0, 0); pen.clearRect(0, 0, spare.width, spare.height); pen.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      const made = orrery(pen, {
        ...inst, az, bodies: state.pair ? [] : bodies || data?.bodies,
        natal: state.natal, natalAlpha: state.natalAlpha, natalPulse: state.natalPulse,
        pair: state.pair, labels: smooth((state.t - 0.7) / 0.3),
        showOuter, scrubActive: state.scrubActive, archAlpha: state.horizonMode ? 0.16 : 1,
      });
      if (ride < 1) {
        ferry(g, ride, flat, made, { ...inst, az });
        const arrive = smooth((ride - 0.8) / 0.2);
        if (arrive > 0) { g.globalAlpha = arrive; g.drawImage(spare, 0, 0, W, H); }
      }
      g.restore();
      state.lastInst = { ...inst, dial: made.dial, dw: made.dw };
      for (const h of made.hits) state.hits.push({ ...h, go: () => showBody(state.sky.bodies.find((b) => b.name === h.b.name)) });
      for (const h of made.born) state.hits.push({ x: h.x, y: h.y, r: h.r, p: 0, go: () => showBorn(h.name) });
      state.hits.push({ x: made.earth.x, y: made.earth.y, r: made.earth.r * 1.4, p: 1, go: () => state.sky && showSky() });
      el.querySelector('.sky-top').style.opacity = String(flat ? smooth((state.t - 0.6) / 0.4) : tilt);
      card.dataset.state = state.t > 0.94 && state.dir >= 0 ? (state.tall || card.matches('.is-dragging, .is-settling') ? 'expanded' : 'peek') : 'hidden';
      state.raf = requestAnimationFrame(frame);
    }
    function done() {
      cancelAnimationFrame(state.raf);
      removeEventListener('keydown', onKey);
      offMoment();
      restTable(deck);
      el.remove();
      view = null;
      drawn = '';
      if (!opts?.back) return;
      // the chart stays put where it landed while the journal comes back up behind it
      const flat = loose ? opts.flat : null;
      if (flat) {
        Object.assign(flat.canvas.style, { position: 'fixed', left: `${flat.rect.left}px`, top: `${flat.rect.top}px`, width: `${flat.rect.width}px`, height: `${flat.rect.height}px`, zIndex: 200, clipPath: `inset(${Math.max(0, (flat.top || 0) - flat.rect.top)}px -40px -40px -40px)`, pointerEvents: 'none', visibility: 'visible', margin: 0, filter: 'drop-shadow(0 2px 0 #5a4020) drop-shadow(0 2px 0 #35250f) drop-shadow(0 8px 7px rgba(0,0,0,.35))' });
        document.body.appendChild(flat.canvas);
      }
      Promise.resolve(state.backed || opts.back()).finally(() => {
        if (!flat) return;
        setTimeout(() => flat.canvas.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards' }).finished.then(() => flat.canvas.remove()), 450);
      });
    }
    state.raf = requestAnimationFrame(frame);
    return state;
  }
}
