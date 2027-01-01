// Brass Astrolabe & Bi-Wheel: a flat engraved Persian/Islamic-inspired planispheric wheel.
// Supports three interchangeable plates on the same tropical zodiac coordinate system:
//   - The sky: 10 planets + Mean Lunar Nodes, aspect chords, rotatable alidade ruler, rim time-scrub
//   - Your chart + Transits (bi-wheel): natal Whole Sign houses inside, descending transit ring outside
//   - Connection (synastry bi-wheel): your chart inside, partner's silver-brass plate outside (never rotated)
import {
  RAD, DAY_MS, SIGNS, HOUSES, ROMAN_HOUSES, BODY_META,
  norm, wrap, signIndex, formatDeg, houseOf,
  loadAstronomy, skySnapshot, findAspects,
} from './ephemeris.js?v=2';
import {
  ball, brassLinearGradient, silverBrassGradient, brassRadialGradient, makeBrassTextures,
  drawRivet, drawEngravedTicks, playBrassTick,
} from './brass.js?v=166';
import {
  LIFT_MS, clamp, smooth, mix, liftStage, starField, restTable,
} from './look-up.js?v=165';
import {
  dateBar, dayKey, momentOf, longDay, isReducedMotion,
  getSkyMoment, setSkyMoment, resetSkyMoment, onSkyMoment,
} from './sky-date.js?v=166';
import { drawCase, drawTrain, drawGlass, liftWatch } from './clockwork.js?v=163';
import { loadNatal, chartFor, birthForm } from './natal.js?v=5';
import * as reader from '../table/reader.js?v=47';
import { gem, girth } from './gems.js?v=46';
import { mountForecast } from './forecast.js?v=46';
import { loadOther, otherForm, contacts, contactLine } from './connection.js?v=3';
import { buildTimeFlight } from './sky-cinema.js?v=2';

const WORLD_R = 0.6; // a pocket instrument, a little bigger than the moon dial
// The works behind the star plate
const TRAIN = [
  { x: -0.36, y: 0.38, r: 0.30, teeth: 42, tone: 'copper', spokes: 5, z: 1 },
  { x: 0.12, y: 0.55, r: 0.205, teeth: 29, tone: 'brass', spokes: 5, z: 2 },
  { x: 0.51, y: 0.27, r: 0.265, teeth: 37, tone: 'steel', spokes: 6, z: 1 },
  { x: 0.41, y: -0.30, r: 0.305, teeth: 43, tone: 'brass', spokes: 5, z: 2 },
  { x: -0.11, y: -0.51, r: 0.245, teeth: 34, tone: 'copper', spokes: 4, z: 1 },
  { x: -0.55, y: -0.20, r: 0.24, teeth: 34, tone: 'brass', spokes: 6, z: 2 },
];
// The rete: a sky cut out of brass, turning over the works. Each flame grows from one of its rings and its tip marks
// a bright star. [ring, where on it, how long, which way it leans]
const OUT = { y: 0, r: 0.775 }, ROAD = { y: 0.235, r: 0.505 }; // the frame, and the Sun's road set off centre in it
const FLAMES = [
  [OUT, 3.95, -0.27, 1], [OUT, 4.45, -0.20, -1], [OUT, 5.00, -0.29, 1], [OUT, 5.55, -0.23, -1], [OUT, 3.45, -0.20, -1], [OUT, 6.00, -0.18, 1],
  [ROAD, 4.32, 0.18, -1], [ROAD, 5.10, 0.19, 1], [ROAD, 0.55, -0.24, 1], [ROAD, 2.60, -0.24, -1], [ROAD, 1.20, -0.20, -1], [ROAD, 1.95, -0.22, 1],
];
function drawRete(g, cx, cy, R, turn, alpha) {
  if (alpha <= 0.02) return;
  g.save(); g.globalAlpha *= alpha; g.translate(cx, cy); g.rotate(turn); g.lineJoin = 'round';
  const bars = () => {
    g.beginPath(); g.arc(0, 0, R * OUT.r, 0, Math.PI * 2);
    g.moveTo(R * ROAD.r, R * ROAD.y); g.arc(0, R * ROAD.y, R * ROAD.r, 0, Math.PI * 2);
    g.moveTo(R * 0.135, 0); g.arc(0, 0, R * 0.135, 0, Math.PI * 2);
    for (const way of [-1, 1]) { g.moveTo(way * R * 0.135, 0); g.lineTo(way * R * OUT.r, 0); }
    g.moveTo(0, R * 0.135); g.lineTo(0, R * OUT.r); g.moveTo(0, -R * 0.135); g.lineTo(0, -R * OUT.r);
  };
  // a slim hook: it leaves its ring square on, then leans over as it thins to a point
  const flame = ([ring, a, len, lean]) => {
    const bx = Math.cos(a) * ring.r, by = ring.y + Math.sin(a) * ring.r, nx = Math.cos(a), ny = Math.sin(a);
    const p = (k, side) => { const u = len * k * (1 - 0.18 * k * k), v = lean * (0.115 * k * k - 0.035 * Math.sin(k * Math.PI)) + side * 0.036 * (1 - k) ** 0.8 * (1 + 0.5 * Math.sin(k * Math.PI)); return [(bx + nx * u - ny * v) * R, (by + ny * u + nx * v) * R]; };
    g.beginPath();
    for (let i = 0; i <= 14; i++) g[i ? 'lineTo' : 'moveTo'](...p(i / 14, -1));
    for (let i = 14; i >= 0; i--) g.lineTo(...p(i / 14, 1));
    g.closePath();
    return p(1, 0);
  };
  const metal = brassLinearGradient(g, -R * 0.8, -R * 0.8, R * 0.8, R * 0.8);
  g.save(); g.translate(R * 0.014, R * 0.030); g.strokeStyle = g.fillStyle = 'rgba(0,0,0,.5)'; g.lineWidth = R * 0.040; bars(); g.stroke(); for (const f of FLAMES) { flame(f); g.fill(); } g.restore();
  g.lineWidth = Math.max(0.6, R * 0.012); g.strokeStyle = 'rgba(32,18,5,.95)'; g.fillStyle = metal;
  for (const f of FLAMES) { flame(f); g.stroke(); g.fill(); }
  g.lineWidth = R * 0.044; bars(); g.stroke(); g.strokeStyle = metal; g.lineWidth = R * 0.032; bars(); g.stroke();
  g.strokeStyle = 'rgba(255,240,200,.45)'; g.lineWidth = R * 0.006; bars(); g.stroke();
  for (const f of FLAMES) { const [x, y] = flame(f); ball(g, x, y, Math.max(0.9, R * 0.014), '#ffffff', '#cfd8f2', '#5a6690'); }
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; drawRivet(g, Math.cos(a) * R * ROAD.r, R * ROAD.y + Math.sin(a) * R * ROAD.r, Math.max(0.7, R * 0.011)); }
  g.restore();
}
const still = () => isReducedMotion();

// Tropical zodiac angle: refLon sits at 9 o'clock (π), increasing counter-clockwise.
const wheelAngle = (lon, refLon = 0) => Math.PI - norm(lon - refLon) * RAD;

/** Fanned visual angles so close planets (conjunctions/stelliums) never overlap unreadably. */
export function spreadMarkers(bodies, minDeg = 8.5) {
  const sorted = bodies.map((b) => ({ b, drawLon: norm(b.lon) })).sort((x, y) => x.drawLon - y.drawLon);
  for (let pass = 0; pass < 4; pass++) {
    for (let i = 0; i < sorted.length; i++) {
      const a = sorted[i];
      const b = sorted[(i + 1) % sorted.length];
      let gap = i === sorted.length - 1 ? (b.drawLon + 360) - a.drawLon : b.drawLon - a.drawLon;
      if (gap < minDeg) {
        const push = (minDeg - gap) * 0.52;
        // left unwrapped on purpose: wrapping past 0° made the next gap read as -350 and flung the marker across the wheel
        a.drawLon -= push;
        b.drawLon += push;
      }
    }
  }
  return sorted;
}

// On a tipped wheel the sides are squeezed, so markers are spread by the distance they really have on screen.
function spreadTipped(list, minDeg, refLon, tilt) {
  const sum = [0];
  for (let d = 0; d < 360; d++) { const t = wheelAngle(d + 0.5, refLon); sum.push(sum[d] + Math.hypot(Math.sin(t), tilt * Math.cos(t))); }
  const total = sum[360];
  const along = (lon) => { const l = norm(lon), d = Math.floor(l); return (sum[d] + (sum[d + 1] - sum[d]) * (l - d)) * 360 / total; };
  const back = (u) => { const want = norm(u) * total / 360; let d = 0; while (d < 359 && sum[d + 1] < want) d++; return d + (want - sum[d]) / (sum[d + 1] - sum[d]); };
  return spreadMarkers(list.map((b) => ({ ...b, lon: along(b.lon), was: b })), minDeg * 360 / total).map(({ b, drawLon }) => ({ b: b.was, drawLon: back(drawLon) }));
}

/** Draws the flat brass Astrolabe chart wheel / bi-wheel centered at (cx, cy). */
function drawAstrolabe(g, opts) {
  const {
    cx, cy, R,
    tags = true, // the little symbol discs and ℞ marks that name each planet
    tilt = 1, // below 1 the caller has squashed the canvas; stones and lettering stand back up
    mode = 'sky', // 'sky' | 'natal' | 'pair'
    skyBodies = [],
    natalChart = null,
    otherChart = null,
    showTransits = true,
    plateDrop = 1,
    alidadeLon = 0,
    selected = null,
    scrubActive = false,
    detail = 1,
    hang = 0, reach = R * 4, now = 0, swing = 0, rete = 1,
    stoneScale = 1,
    vacant = false, // the sky ring alone, the middle left open until there is a birth chart
    open = false, // separate gold rings with the page showing between them: no case, no well, no glass
  } = opts;
  if (R < 4) return { hits: [], alidadePts: null };

  const hits = [];
  const tx = makeBrassTextures(g, cx, cy, Math.max(0.28, R / 230));
  const refLon = (mode !== 'sky' && natalChart && natalChart.asc !== null)
    ? signIndex(natalChart.asc) * 30
    : 0;

  const rimW = R * 0.135;
  const zodiacIn = R - rimW;
  const biWheel = vacant || (mode === 'natal' && natalChart && showTransits) || (mode === 'pair' && natalChart && otherChart);
  const outerRingOut = zodiacIn - R * 0.015;
  const outerRingIn = biWheel ? R * 0.67 : zodiacIn;
  const innerTrackR = biWheel ? R * 0.585 : R * 0.755;
  const houseR = biWheel ? R * 0.50 : R * 0.65;
  const webR = biWheel ? R * 0.45 : R * 0.60;

  g.save();
  if (swing) { g.translate(cx, cy - R * 1.5); g.rotate(swing); g.translate(-cx, -(cy - R * 1.5)); }
  if (hang < 1 && !open) { // resting on the cloth
    const cast = g.createRadialGradient(cx + R * 0.07, cy + R * 0.10, R * 0.7, cx + R * 0.07, cy + R * 0.10, R * 1.42);
    cast.addColorStop(0, `rgba(4,2,6,${0.8 * (1 - hang)})`); cast.addColorStop(0.62, `rgba(4,2,6,${0.42 * (1 - hang)})`); cast.addColorStop(1, 'rgba(4,2,6,0)');
    g.fillStyle = cast; g.beginPath(); g.arc(cx + R * 0.07, cy + R * 0.10, R * 1.42, 0, Math.PI * 2); g.fill();
  }
  const sunNow = skyBodies.find((b) => b.name === 'Sun')?.lon ?? 277, moonNow = skyBodies.find((b) => b.name === 'Moon')?.lon ?? 0;
  const turn = -(sunNow * 13 + moonNow) * RAD; // the works turn with the days
  if (!open) drawCase(g, cx, cy, R, { hang, reach, wind: turn });

  // Outer engraved mater bezel (tropical zodiac rim — scrubs time in sky/natal modes)
  // a band of engraved brass between two radii, with nothing inside it
  const annulus = (out, inn) => { g.beginPath(); g.arc(cx, cy, out, 0, Math.PI * 2); g.arc(cx, cy, inn, 0, Math.PI * 2, true); };
  const band = (out, inn) => {
    annulus(out, inn); g.fillStyle = brassLinearGradient(g, cx - out, cy - out, cx + out, cy + out, false); g.fill('evenodd');
    tx((p) => { g.fillStyle = p; annulus(out, inn); g.fill('evenodd'); });
    g.strokeStyle = 'rgba(255,240,200,.75)'; g.lineWidth = Math.max(0.8, R * 0.004);
    for (const r of [out, inn]) { g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke(); }
  };
  g.beginPath();
  g.arc(cx, cy, R, 0, Math.PI * 2);
  if (open) g.arc(cx, cy, zodiacIn, 0, Math.PI * 2, true);
  g.fillStyle = scrubActive
    ? brassLinearGradient(g, cx - R, cy - R, cx + R, cy + R, false)
    : brassLinearGradient(g, cx - R, cy - R, cx + R, cy + R, false);
  g.fill('evenodd');
  tx((p) => { g.fillStyle = p; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); if (open) g.arc(cx, cy, zodiacIn, 0, Math.PI * 2, true); g.fill('evenodd'); });
  g.strokeStyle = 'rgba(255,244,205,.68)';
  g.lineWidth = Math.max(1, R * 0.008);
  g.beginPath();
  g.arc(cx, cy, R * 0.99, 0, Math.PI * 2);
  g.stroke();
  g.strokeStyle = 'rgba(40,24,8,.82)';
  g.lineWidth = Math.max(1, R * 0.01);
  g.beginPath();
  g.arc(cx, cy, R * 0.955, 0, Math.PI * 2);
  g.stroke();

  if (!open) {
    // The well: gears under a smoked plate, clear when it is only lying there and darker once a chart is on it
    g.beginPath();
    g.arc(cx, cy, zodiacIn, 0, Math.PI * 2);
    g.fillStyle = brassRadialGradient(g, cx, cy, zodiacIn, 'dark');
    g.fill();
    g.save(); g.beginPath(); g.arc(cx, cy, zodiacIn, 0, Math.PI * 2); g.clip();
    drawTrain(g, cx, cy, R, TRAIN, turn);
    const smoke = g.createRadialGradient(cx, cy, zodiacIn * 0.3, cx, cy, zodiacIn), dim = mix(0.80, 0.08, rete);
    smoke.addColorStop(0, `rgba(12,8,14,${dim})`); smoke.addColorStop(1, `rgba(10,5,4,${Math.min(0.9, dim + 0.35)})`);
    g.fillStyle = smoke; g.fillRect(cx - R, cy - R, R * 2, R * 2);
    g.restore();
    drawRete(g, cx, cy, R, -sunNow * RAD, rete);

  }

  // Degree ticks & 12 zodiac signs on outer rim
  const zOffset = Math.PI + refLon * RAD;
  drawEngravedTicks(g, cx, cy, zodiacIn, zodiacIn + rimW * 0.24, 5, 30, zOffset, 'rgba(42,24,8,.74)');
  drawEngravedTicks(g, cx, cy, R - rimW * 0.2, R - rimW * 0.04, 10, 30, zOffset, 'rgba(42,24,8,.62)');
  for (let i = 0; i < 12; i++) {
    const a = wheelAngle(i * 30, refLon);
    g.strokeStyle = 'rgba(42,26,8,.82)';
    g.lineWidth = Math.max(0.8, R * 0.006);
    g.beginPath();
    g.moveTo(cx + Math.cos(a) * zodiacIn, cy + Math.sin(a) * zodiacIn);
    g.lineTo(cx + Math.cos(a) * R * 0.955, cy + Math.sin(a) * R * 0.955);
    g.stroke();
    drawRivet(g, cx + Math.cos(a) * (R - rimW * 0.08), cy + Math.sin(a) * (R - rimW * 0.08), Math.max(1.1, R * 0.011));
    if (detail > 0.35) {
      const m = wheelAngle(i * 30 + 15, refLon);
      const mr = R - rimW * 0.52;
      g.save();
      g.translate(cx + Math.cos(m) * mr, cy + Math.sin(m) * mr);
      let rot = m + Math.PI / 2;
      if (Math.cos(rot) < 0) rot += Math.PI; // never upside down
      g.rotate(rot);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = `700 ${R > 120 ? Math.max(9, R * 0.044) : Math.max(7, R * 0.072)}px Georgia, serif`;
      g.fillStyle = '#241608';
      g.fillText(R > 145 ? `${SIGNS[i].glyph} ${SIGNS[i].name.slice(0, 3).toUpperCase()}` : SIGNS[i].glyph, 0, 0);
      g.restore();
    }
  }

  // Whole Sign house divisions (when natal chart is shown with known birth time)
  const hasHouses = mode !== 'sky' && natalChart && natalChart.asc !== null;
  if (open) { // the hoops the planets ride, and the house ring, each on its own
    for (const r of biWheel ? [(outerRingIn + outerRingOut) * 0.5, innerTrackR] : [innerTrackR]) band(r + R * 0.009, r - R * 0.009);
    if (hasHouses) band(R * 0.49, R * 0.415);
  }
  if (hasHouses) {
    for (let h = 0; h < 12; h++) {
      const a = wheelAngle(refLon + h * 30, refLon);
      g.strokeStyle = h === 0 || h === 6 ? 'rgba(244,212,138,.7)' : 'rgba(218,186,120,.26)';
      g.lineWidth = h === 0 || h === 6 ? Math.max(1.3, R * 0.008) : Math.max(0.7, R * 0.004);
      g.beginPath();
      if (open) g.strokeStyle = 'rgba(60,36,8,.8)';
      g.moveTo(cx + Math.cos(a) * (open ? R * 0.415 : webR), cy + Math.sin(a) * (open ? R * 0.415 : webR));
      g.lineTo(cx + Math.cos(a) * (open ? R * 0.49 : zodiacIn), cy + Math.sin(a) * (open ? R * 0.49 : zodiacIn));
      g.stroke();
      if (R > 110) {
        const mid = wheelAngle(refLon + h * 30 + 15, refLon);
        const hr = open ? R * 0.4525 : (webR + houseR) * 0.5;
        const hx = cx + Math.cos(mid) * hr;
        const hy = cy + Math.sin(mid) * hr;
        g.font = `600 ${Math.max(8, R * 0.036)}px Georgia, serif`;
        g.fillStyle = open ? '#2a1a06' : 'rgba(244,226,184,.58)';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(ROMAN_HOUSES[h], hx, hy);
        hits.push({
          x: hx, y: hy, r: Math.max(14, R * 0.06), p: 3,
          kind: 'house', house: h + 1, signIdx: signIndex(refLon + h * 30),
        });
      }
    }
  }

  // Concentric engraved plate rings
  g.strokeStyle = `rgba(220,190,126,${0.34 * (1 - rete)})`;
  g.lineWidth = Math.max(0.8, R * 0.005);
  for (const r of open ? [] : [innerTrackR, houseR, webR]) {
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.stroke();
  }

  // Central sky/aspect web background
  g.globalAlpha = 1 - rete;
  g.beginPath();
  g.arc(cx, cy, webR, 0, Math.PI * 2);
  g.fillStyle = 'rgba(10,8,16,.55)';
  if (!open) g.fill();
  if (rete >= 1) { // on the table it is only itself: no chart laid out yet
    g.globalAlpha = 1;
    drawRivet(g, cx, cy, Math.max(1.6, R * 0.055)); ball(g, cx, cy, Math.max(0.8, R * 0.026), '#ffb3b8', '#a81f34', '#3f0711');
    drawGlass(g, cx, cy, R * 0.998, 1);
    g.restore();
    return { hits: [], alidadePts: null };
  }

  // Compute bodies & aspects for the active mode
  let innerList = [];
  let outerList = [];
  let aspects = [];
  if (vacant) {
    outerList = skyBodies.map((b) => ({ ...b, track: 'transit' }));
  } else if (mode === 'sky') {
    innerList = skyBodies.map((b) => ({ ...b, track: 'sky' }));
    aspects = findAspects(innerList.filter((b) => !/Node/.test(b.name)), null, 5);
  } else if (mode === 'natal' && natalChart) {
    innerList = natalChart.bodies
      .filter((b) => !(b.name === 'Moon' && natalChart.moonUnsure))
      .map((b) => ({ ...BODY_META[b.name], ...b, track: 'natal' }));
    if (showTransits) {
      outerList = skyBodies.map((b) => ({ ...b, track: 'transit' }));
      aspects = findAspects(innerList, outerList, 4);
    } else {
      aspects = findAspects(innerList, null, 5);
    }
  } else if (mode === 'pair' && natalChart && otherChart) {
    innerList = natalChart.bodies
      .filter((b) => !(b.name === 'Moon' && natalChart.moonUnsure))
      .map((b) => ({ ...BODY_META[b.name], ...b, track: 'mine' }));
    outerList = otherChart.bodies
      .filter((b) => !(b.name === 'Moon' && otherChart.moonUnsure))
      .map((b) => ({ ...BODY_META[b.name], ...b, track: 'theirs' }));
    aspects = contacts(natalChart, otherChart, 5).map((c) => ({
      ...c,
      a: c.mine,
      b: c.theirs,
      orb: c.off,
      colour: c.angle === 0 ? '#f4d078' : c.angle === 60 ? '#8ec9c2' : c.angle === 90 ? '#e08b6f' : c.angle === 120 ? '#86b2e6' : '#d97fa3',
    }));
  }

  // Descending outer brass/silver-brass ring for bi-wheel modes
  if (biWheel && !open && detail > 0.25) {
    const dropScale = mix(1.16, 1, smooth(plateDrop));
    const dropAlpha = smooth(plateDrop);
    g.save();
    g.translate(cx, cy);
    g.scale(dropScale, dropScale);
    g.translate(-cx, -cy);
    g.globalAlpha = dropAlpha;
    g.beginPath();
    g.arc(cx, cy, outerRingOut, 0, Math.PI * 2);
    g.arc(cx, cy, outerRingIn, 0, Math.PI * 2, true);
    g.fillStyle = mode === 'pair'
      ? silverBrassGradient(g, cx - outerRingOut, cy - outerRingOut, cx + outerRingOut, cy + outerRingOut)
      : brassLinearGradient(g, cx - outerRingOut, cy - outerRingOut, cx + outerRingOut, cy + outerRingOut, true);
    g.fill('evenodd');
    tx((p) => {
      g.fillStyle = p;
      g.beginPath();
      g.arc(cx, cy, outerRingOut, 0, Math.PI * 2);
      g.arc(cx, cy, outerRingIn, 0, Math.PI * 2, true);
      g.fill('evenodd');
    });
    g.strokeStyle = mode === 'pair' ? 'rgba(225,232,245,.65)' : 'rgba(244,212,138,.55)';
    g.lineWidth = Math.max(0.8, R * 0.006);
    g.beginPath();
    g.arc(cx, cy, outerRingOut, 0, Math.PI * 2);
    g.stroke();
    g.beginPath();
    g.arc(cx, cy, outerRingIn, 0, Math.PI * 2);
    g.stroke();
    drawEngravedTicks(g, cx, cy, outerRingIn, outerRingIn + R * 0.032, 10, 30, zOffset, mode === 'pair' ? 'rgba(30,34,44,.55)' : 'rgba(244,218,154,.45)');
    g.restore();
  }

  // Aspect chords across the central well
  const innerMap = new Map(innerList.map((b) => [b.name, b]));
  const outerMap = new Map((biWheel ? outerList : innerList).map((b) => [b.name, b]));
  if (detail > 0.35) {
    const shownAspects = aspects.slice(0, 14), webEnd = open ? R * 0.41 : webR * 0.96;
    if (open) { g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = R * 0.02; }
    for (const asp of shownAspects) {
      const ba = innerMap.get(asp.a);
      const bb = outerMap.get(asp.b);
      if (!ba || !bb) continue;
      const aa = wheelAngle(ba.lon, refLon);
      const ab = wheelAngle(bb.lon, refLon);
      const x1 = cx + Math.cos(aa) * webEnd;
      const y1 = cy + Math.sin(aa) * webEnd;
      const x2 = cx + Math.cos(ab) * webEnd;
      const y2 = cy + Math.sin(ab) * webEnd;
      const isSel = selected?.kind === 'aspect' && selected.asp.a === asp.a && selected.asp.b === asp.b && selected.asp.angle === asp.angle;
      const matchBody = selected?.kind === 'body' && (selected.body.name === asp.a || selected.body.name === asp.b);
      const strong = isSel || matchBody || asp.orb < 1.5;
      g.strokeStyle = asp.colour || '#e6c882';
      g.globalAlpha = (1 - rete) * (isSel ? 1 : matchBody ? 0.9 : selected ? 0.16 : strong ? 0.78 : 0.38);
      g.lineWidth = isSel ? Math.max(2.2, R * 0.014) : strong ? Math.max(1.3, R * 0.008) : Math.max(0.8, R * 0.004);
      g.beginPath();
      g.moveTo(x1, y1);
      g.lineTo(x2, y2);
      g.stroke();
      const mx = (x1 + x2) / 2;
      const my = (y1 + y2) / 2;
      hits.push({ x: mx, y: my, r: Math.max(12, R * 0.048), p: 4, kind: 'aspect', asp });
    }
    g.shadowColor = 'transparent'; g.shadowBlur = 0;
    g.globalAlpha = 1 - rete;
  }

  // Ascendant horizon pointers
  if (mode !== 'sky' && natalChart && natalChart.asc !== null) {
    const aa = wheelAngle(natalChart.asc, refLon);
    g.strokeStyle = '#f6d586';
    g.lineWidth = Math.max(1.6, R * 0.01);
    g.beginPath();
    g.moveTo(cx + Math.cos(aa) * (open ? R * 0.49 : webR), cy + Math.sin(aa) * (open ? R * 0.49 : webR));
    g.lineTo(cx + Math.cos(aa) * zodiacIn, cy + Math.sin(aa) * zodiacIn);
    g.stroke();
    if (R > 120) {
      g.font = `700 ${Math.max(8, R * 0.036)}px Georgia, serif`;
      g.fillStyle = '#f6d586';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('ASC', cx + Math.cos(aa) * (open ? R * 0.36 : webR * 0.8), cy + Math.sin(aa) * (open ? R * 0.36 : webR * 0.8));
    }
  }
  if (mode === 'pair' && otherChart && otherChart.asc !== null && detail > 0.35) {
    const oa = wheelAngle(otherChart.asc, refLon);
    g.strokeStyle = '#cfd8ea';
    g.lineWidth = Math.max(1.3, R * 0.009);
    g.setLineDash([4, 3]);
    g.beginPath();
    g.moveTo(cx + Math.cos(oa) * outerRingIn, cy + Math.sin(oa) * outerRingIn);
    g.lineTo(cx + Math.cos(oa) * outerRingOut, cy + Math.sin(oa) * outerRingOut);
    g.stroke();
    g.setLineDash([]);
  }

  // Draw rotatable brass alidade (aspect sighting ruler) in Sky mode
  let alidadePts = null;
  if (mode === 'sky' && R > 110) {
    const a = wheelAngle(alidadeLon, refLon);
    const len = R * 0.94;
    const x0 = cx + Math.cos(a) * len;
    const y0 = cy + Math.sin(a) * len;
    const x1 = cx - Math.cos(a) * len;
    const y1 = cy - Math.sin(a) * len;
    alidadePts = { x0, y0, x1, y1, len };
    g.save();
    g.strokeStyle = 'rgba(244,212,138,.42)';
    g.lineWidth = Math.max(1.5, R * 0.011);
    g.beginPath();
    g.moveTo(x0, y0);
    g.lineTo(x1, y1);
    g.stroke();
    for (const [px, py] of [[x0, y0], [x1, y1]]) {
      ball(g, px, py, Math.max(4, R * 0.022), '#fff2cc', '#c9a054', '#3b280e');
    }
    g.restore();
  }

  const upright = (x, y, draw) => { g.save(); g.translate(x, y); g.scale(1, 1 / tilt); g.translate(-x, -y); draw(); g.restore(); };

  // Draw planet glyphs/tokens with collision-aware spacing and leader ticks to true degree
  const drawTrack = (list, trackR, tickTargetR, shape, markerScale = 1, alphaMul = 1) => {
    const minDeg = open && trackR < R * 0.65 ? 14 : R > 130 ? 11.5 : 14; // the inner hoop is tighter, so wider apart there
    const spread = tilt < 1 ? spreadTipped(list, minDeg, refLon, tilt) : spreadMarkers(list, minDeg);
    g.save();
    g.globalAlpha = alphaMul * (1 - rete);
    for (const { b, drawLon } of spread) {
      const trueA = wheelAngle(b.lon, refLon);
      const drawA = wheelAngle(drawLon, refLon);
      const x = cx + Math.cos(drawA) * trackR;
      const y = cy + Math.sin(drawA) * trackR;
      // Leader tick to exact longitude
      g.strokeStyle = shape === 'diamond' ? 'rgba(220,228,245,.5)' : 'rgba(244,216,154,.45)';
      g.lineWidth = Math.max(0.7, R * 0.004);
      g.beginPath();
      g.moveTo(cx + Math.cos(trueA) * tickTargetR, cy + Math.sin(trueA) * tickTargetR);
      g.lineTo(cx + Math.cos(drawA) * (trackR + (tickTargetR > trackR ? R * 0.036 : -R * 0.036)), cy + Math.sin(drawA) * (trackR + (tickTargetR > trackR ? R * 0.036 : -R * 0.036)));
      g.stroke();

      const base = Math.max(4.5, R * 0.054 * markerScale * stoneScale);
      const mr = open ? base * girth(b.name) : base; // on the page, each sized against the others
      const isSel = selected?.kind === 'body' && selected.body.name === b.name && selected.body.track === b.track;
      upright(x, y, () => {
      if (isSel) {
        g.strokeStyle = '#ffffff';
        g.lineWidth = Math.max(1.5, R * 0.01);
        g.beginPath();
        g.arc(x, y, mr * 1.45, 0, Math.PI * 2);
        g.stroke();
      }
      if (shape === 'diamond') { // theirs sits in silver, so the two charts never blur together
        g.strokeStyle = '#dfe5f4';
        g.lineWidth = Math.max(1.4, R * 0.011);
        g.beginPath();
        g.arc(x, y, mr * 1.1, 0, Math.PI * 2);
        g.stroke();
      }
      gem(g, x, y, mr, b.name);
      if (tags && R > 112) { // a small gold tag names the stone
        const tx2 = x + mr * 0.78, ty2 = y + mr * 0.78, tr = (open ? base : mr) * 0.56; // the tags stay one readable size
        ball(g, tx2, ty2, tr, '#34271a', '#1c140c', '#0d0905');
        g.strokeStyle = 'rgba(244,212,138,.85)';
        g.lineWidth = Math.max(0.7, R * 0.003);
        g.beginPath();
        g.arc(tx2, ty2, tr, 0, Math.PI * 2);
        g.stroke();
        g.font = `700 ${Math.max(7, tr * 1.45)}px Georgia, serif`;
        g.fillStyle = '#fbe7b4';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(BODY_META[b.name]?.glyph || b.name[0], tx2, ty2 + 0.4);
      }
      if (tags && b.retro && R > 125) {
        g.font = `700 ${Math.max(7, R * 0.028)}px Inter, system-ui, sans-serif`;
        g.fillStyle = '#f2a486';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('℞', x + mr * 1.08, y - mr * 0.9);
      }
      });
      hits.push({ x, y, r: Math.max(18, mr * 1.5), p: 1, kind: 'body', body: b });
    }
    g.restore();
  };

  drawTrack(innerList, innerTrackR, biWheel ? houseR : zodiacIn, 'circle', 1, 1);
  if (biWheel && detail > 0.25) {
    const outerMidR = (outerRingIn + outerRingOut) * 0.5;
    drawTrack(outerList, outerMidR, outerRingOut, mode === 'pair' ? 'diamond' : 'circle', 0.92, smooth(plateDrop));
  }

  // Central pivot pin (al-qutb, the pole)
  g.globalAlpha = 1;
  if (!open) { drawRivet(g, cx, cy, Math.max(3, R * 0.036)); drawGlass(g, cx, cy, R * 0.998, 0.7); }
  g.restore();
  return { hits, alidadePts };
}

export const __draw = drawAstrolabe; // for checking the drawing on its own

export function initAstrolabe() {
  const stage = document.getElementById('stage');
  if (!stage) return;

  const prop = document.createElement('canvas');
  prop.className = 'sky-prop sky-prop-astrolabe';
  prop.setAttribute('aria-hidden', 'true');
  document.body.appendChild(prop);

  const peek = document.createElement('button');
  peek.type = 'button';
  peek.className = 'sky-peek sky-peek-astrolabe';
  peek.setAttribute('aria-label', 'Open the Brass Astrolabe chart dial');
  document.body.appendChild(peek);

  let view = null;
  let anchor = null;
  let drawn = '';
  let cachedSky = null;
  let moving = null;
  let Aref = null;

  const changed = () => dispatchEvent(new Event('mm:tools'));
  const remove = () => { anchor = null; drawn = ''; prop.hidden = peek.hidden = true; changed(); };
  const ensureSky = () => {
    loadAstronomy().then((A) => {
      Aref = A;
      cachedSky = skySnapshot(A, getSkyMoment(), { includeOuter: true, includeNodes: true });
      drawn = '';
    }).catch(() => {});
  };
  onSkyMoment((date) => {
    if (Aref) {
      cachedSky = skySnapshot(Aref, date, { includeOuter: true, includeNodes: true });
      drawn = '';
    }
  });

  const defaultAnchor = (table) => {
    const rightScreen = table.screenToTable(innerWidth * 0.84, innerHeight * 0.72, 0);
    const x = rightScreen ? Math.min(rightScreen.x, 3.15) : 3.15;
    return { x, y: -1.95 };
  };
  const bring = (opts = {}) => {
    const table = window.__CARD_ENGINE__?.renderer;
    if (!table?.viewProj) return;
    const openNow = Boolean(opts?.openNow);
    if (!anchor) {
      anchor = opts?.at ? { x: opts.at.x, y: opts.at.y } : defaultAnchor(table);
      drawn = '';
      changed();
      ensureSky();
    } else if (!openNow) {
      table.camera.targetZoom = 1;
      table.camera.targetPanX = anchor.x;
      table.camera.targetPanY = anchor.y - table.baseTargetY + 0.7;
    }
    if (openNow) open();
  };

  window.__MM_ASTROLABE__ = {
    place: bring,
    remove,
    open: (mode = 'natal') => {
      if (!anchor) bring();
      setTimeout(() => open(mode), 0);
    },
    get state() { return Boolean(anchor); },
    get spot() { return view ? null : anchor; },
    slideTo(x, y) { if (anchor && !moving) { anchor = { x, y }; drawn = ''; } },
  };

  const tableSpot = () => {
    const table = window.__CARD_ENGINE__?.renderer;
    if (!table?.viewProj || !anchor) return null;
    const top = document.querySelector('.sitebar')?.getBoundingClientRect().bottom || 56;
    const q = table.projectWorldToScreen(anchor.x, anchor.y, 0);
    const e = table.projectWorldToScreen(anchor.x + WORLD_R, anchor.y, 0);
    const n = table.projectWorldToScreen(anchor.x, anchor.y + WORLD_R, 0);
    const ex = e.x - q.x, ey = e.y - q.y;
    const nx = n.x - q.x, ny = n.y - q.y;
    return { cx: q.x, cy: q.y, R: Math.hypot(ex, ey), ex, ey, nx, ny, top };
  };

  const sync = () => {
    if (view) { prop.hidden = peek.hidden = true; return; }
    const busy = stage.classList.contains('guide-lock')
      || (!moving && document.getElementById('drawer-scrim')?.classList.contains('is-open'))
      || document.body.classList.contains('dice-box-active')
      || document.body.classList.contains('box-open')
      || Boolean(document.querySelector('.sky'))
      || Boolean(window.__CARD_ENGINE__?.sim.inspectedCardId || window.__CARD_ENGINE__?.sim.isInHand);
    const spot = busy ? null : tableSpot();
    prop.hidden = peek.hidden = !spot;
    if (!spot) { drawn = ''; return; }
    const key = [spot.cx, spot.cy, spot.ex, spot.ey, spot.nx, spot.ny].map((v) => v.toFixed(1)).join()
      + `|${innerWidth}x${innerHeight}|${cachedSky ? Math.round(cachedSky.bodies[1].lon) : -1}|${Boolean(moving?.lifted)}`;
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
    const lift = moving?.lifted ? spot.R * 0.14 : 0;
    g.save();
    g.translate(spot.cx, spot.cy - lift);
    const unit = 135;
    g.transform(spot.ex / unit, spot.ey / unit, -spot.nx / unit, -spot.ny / unit, 0, 0);
    drawAstrolabe(g, { cx: 0, cy: 0, R: unit, mode: 'sky', skyBodies: cachedSky?.bodies || [], detail: 0.65 });
    g.restore();

    const w = Math.max(58, Math.hypot(spot.ex, spot.ey) * 2.1);
    const h = Math.max(52, Math.hypot(spot.nx, spot.ny) * 2.1);
    const left = Math.max(0, spot.cx - w / 2);
    const up = Math.max(spot.top, spot.cy - h / 2);
    peek.style.cssText = `left:${left}px;top:${up}px;width:${Math.max(44, spot.cx + w / 2 - left)}px;height:${Math.max(44, spot.cy + h / 2 - up)}px`;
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
    tray()?.updatePutAwayDropZone(true, e.clientY, 'astrolabe');
  });
  const letGo = (e) => {
    if (!moving || e.pointerId !== moving.pid) return;
    const { lifted, dragged } = moving;
    clearTimeout(moving.timer);
    moving = null;
    skipTap = lifted;
    drawn = '';
    if (!dragged) return;
    const away = tray()?.finishPutAwayDrag(e.clientY, { cancelled: e.type === 'pointercancel', toolId: 'astrolabe' });
    if (away) remove();
  };
  peek.addEventListener('pointerup', letGo);
  peek.addEventListener('pointercancel', letGo);
  peek.addEventListener('contextmenu', (e) => e.preventDefault());
  peek.addEventListener('click', () => { if (!skipTap) open(); skipTap = false; });

  function open(initialMode = 'natal') {
    if (view) return null;
    const from = tableSpot() || { cx: innerWidth / 2, cy: innerHeight * 0.55, R: 110 };
    const deck = document.getElementById('deck-canvas');
    const box = deck?.getBoundingClientRect();
    const el = document.createElement('div');
    el.className = 'sky sky-astrolabe';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', 'Brass Astrolabe');
    el.innerHTML = `<canvas></canvas>
      <div class="sky-top">
        <div class="sky-top-row">
          <button type="button" class="sky-back">Back to the table</button>
        </div>
      </div>
      <p class="sky-said" role="status"></p>
      <section class="meaning-card sky-card" data-state="hidden" aria-label="About the chart">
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
        <div class="meaning-card-body">
          <p class="meaning-copy"></p>
          <p class="meaning-guidance"></p>
          <p class="meaning-context"></p>
          <p class="meaning-meta"></p>
        </div>
      </section>`;
    document.body.appendChild(el);

    const canvas = el.querySelector('canvas');
    const g = canvas.getContext('2d');
    const card = el.querySelector('.sky-card');
    const head = card.querySelector('.meaning-card-top');
    const me = card.querySelector('.sky-me');
    const stars = starField();

    let record = loadNatal();
    let other = loadOther();
    let natalChart = null;
    let otherChart = null;

    const state = view = {
      t: 0, start: performance.now(), dir: 1, length: still() ? 0 : LIFT_MS,
      tall: false, moment: getSkyMoment(), sky: cachedSky,
      mode: initialMode === 'pair' ? 'pair' : 'natal',
      showTransits: true, plateDrop: 1, dropStart: 0,
      alidadeLon: 0, selected: null, hits: [], alidadePts: null, drag: null, skyAz: 0, raf: 0,
    };

    const refreshCharts = () => {
      natalChart = record && Aref ? chartFor(Aref, record) : null;
      otherChart = natalChart && other && Aref ? chartFor(Aref, other) : null;
    };

    const setTall = (tall) => { state.tall = tall; head.setAttribute('aria-expanded', String(tall)); };
    let pull = null;
    head.addEventListener('pointerdown', (e) => { pull = e.clientY; head.setPointerCapture?.(e.pointerId); });
    head.addEventListener('pointerup', (e) => {
      if (pull === null) return;
      const dy = e.clientY - pull;
      pull = null;
      setTall(Math.abs(dy) < 8 ? !state.tall : dy < 0);
    });
    head.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setTall(!state.tall); } });

    const close = () => {
      if (state.dir < 0) return;
      reader.stop();
      state.dir = -1;
      state.start = performance.now() - (1 - state.t) * Math.max(1, state.length);
      el.classList.add('is-leaving');
      if (still()) done();
    };
    el.querySelector('.sky-back').addEventListener('click', close);
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      const form = el.querySelector('.sky-birth');
      if (form) form.remove();
      else close();
    };
    addEventListener('keydown', onKey);

    const put = (sel, text) => { const n = card.querySelector(sel); n.textContent = text; n.hidden = !text; };
    const bar = dateBar(el.querySelector('.sky-top'), (day) => {
      if (day === dayKey()) resetSkyMoment('astrolabe');
      else setSkyMoment(momentOf(day), 'astrolabe');
      queueMicrotask(() => { const s = el.querySelector('.sky-forecast'); if (s && !s.hidden) el.dispatchEvent(new Event('mm:forecast-day')); });
    });
    bar.set(dayKey(state.moment));

    // The day's forecast, every aspect in plain words, over the instrument
    const { show: showForecast } = mountForecast(el, { card, getMoment: () => state.moment, chartName: 'chart' });
    showForecast(initialMode === 'forecast');

    const triggerDrop = () => {
      state.plateDrop = still() ? 1 : 0;
      state.dropStart = performance.now();
    };

    const startFlightTo = (fromDate, toDate, durationMs = null) => {
      if (!Aref || still()) { state.flight = null; return; }
      let startFrom = fromDate;
      if (state.flight) {
        const cur = state.flight.sample(performance.now());
        startFrom = cur.simDate;
        state.skyAz += cur.skyTurnDeg;
      }
      state.flight = buildTimeFlight(Aref, startFrom, toDate, {
        includeOuter: true,
        includeNodes: true,
        reducedMotion: false,
        durationMs,
      });
    };

    const editBirth = () => {
      if (el.querySelector('.sky-birth')) return;
      setTall(false);
      birthForm(el, {
        record,
        onSave: (next) => {
          record = next;
          refreshCharts();
          switchMode('natal');
          startFlightTo(new Date(next.instant), state.moment, 1850);
        },
        onForget: () => { record = null; refreshCharts(); switchMode('natal'); },
      });
    };
    const editOther = () => {
      if (el.querySelector('.sky-birth')) return;
      setTall(false);
      birthForm(el, {
        record: other, other: otherForm,
        onSave: (next) => { other = next; refreshCharts(); switchMode('pair'); },
        onForget: () => { other = null; refreshCharts(); switchMode('pair'); },
      });
    };

    const renderTabs = () => {
      bar.el.hidden = !natalChart || state.mode === 'pair' || !state.showTransits;
      const held = [...me.children].indexOf(document.activeElement);
      me.replaceChildren();
      const mkBtn = (label, pressed, go) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = label;
        if (pressed !== null) b.setAttribute('aria-pressed', String(pressed));
        b.addEventListener('click', go);
        me.appendChild(b);
      };
      if (!natalChart) {
        mkBtn('Add your birth chart', null, editBirth);
        mkBtn('See today’s sky', null, () => { close(); setTimeout(() => window.__MM_ORRERY__?.place?.({ openNow: true }), LIFT_MS + 80); });
        me.firstChild.classList.add('is-main');
        me.children[held]?.focus();
        return;
      }
      mkBtn('Your chart', state.mode === 'natal', () => { setTall(false); switchMode('natal'); });
      mkBtn('With someone else', state.mode === 'pair', () => { setTall(false); switchMode('pair'); });
      if (state.mode === 'natal') {
        mkBtn(state.showTransits ? 'This day’s sky: on' : 'This day’s sky: off', state.showTransits, () => {
          state.showTransits = !state.showTransits;
          if (state.showTransits) triggerDrop();
          renderTabs();
          updateSheet();
        });
        mkBtn('Edit', null, editBirth);
      } else mkBtn(otherChart ? `Edit ${other.name}` : 'Add someone', null, editOther);
      me.children[held]?.focus();
    };

    const switchMode = (nextMode) => {
      state.mode = nextMode;
      state.selected = null;
      if (nextMode !== 'sky') triggerDrop();
      renderTabs();
      updateSheet(true);
    };

    const placementsText = (chart, label) => {
      if (!chart) return '';
      const sure = chart.bodies.filter((b) => !(b.name === 'Moon' && chart.moonUnsure));
      const rows = sure.map((b) => {
        const h = houseOf(b.lon, chart.asc);
        return `${BODY_META[b.name].glyph} ${b.name}: ${formatDeg(b.lon, true)}${h ? ` · House ${h} (${HOUSES[h - 1]})` : ''}`;
      });
      if (chart.asc !== null) rows.push(`ASC Rising: ${formatDeg(chart.asc, true)}`);
      return `${label}\n${rows.join('\n')}`;
    };

    const updateSheet = (announce = false) => {
      if (!state.sky) {
        put('.meaning-card-title', 'Brass Astrolabe');
        put('.meaning-keywords-line', 'Setting the plate…');
        return;
      }
      const sel = state.selected;
      if (sel?.kind === 'body') {
        const b = sel.body;
        const meta = BODY_META[b.name];
        const s = SIGNS[signIndex(b.lon)];
        const trackLabel = b.track === 'natal' ? 'Your natal ' : b.track === 'mine' ? 'Your ' : b.track === 'theirs' ? `${other?.name}’s ` : b.track === 'transit' ? 'Transiting ' : '';
        const h = (b.track === 'natal' || b.track === 'transit' || b.track === 'mine') && natalChart ? houseOf(b.lon, natalChart.asc) : null;
        put('.meaning-card-title', `${trackLabel}${b.name} · ${formatDeg(b.lon)}`);
        put('.meaning-keywords-line', `${meta.glyph} ${formatDeg(b.lon, true)}${b.retro ? ' · Retrograde ℞' : ''}${h ? ` · House ${h}` : ''}`);
        put('.sky-blurb', `${meta.theme[0].toUpperCase() + meta.theme.slice(1)} in ${s.name}: ${s.theme}.`);
        put('.meaning-copy', [
          h ? `In your whole-sign houses this falls in house ${h}, the area of ${HOUSES[h - 1]}.` : '',
          b.retro ? 'Currently moving retrograde against the stars, often read as a period to review or revisit.' : '',
          meta.fact,
        ].filter(Boolean).join('\n\n'));
        put('.meaning-guidance', meta.question);
        put('.meaning-context', 'Tap any other planet, house numeral, or aspect line on the brass wheel to inspect it.');
        put('.meaning-meta', `${longDay(state.moment)} · Tropical zodiac`);
        return;
      }
      if (sel?.kind === 'aspect') {
        const asp = sel.asp;
        const text = state.mode === 'pair' && other
          ? contactLine(asp, other.name)
          : `${asp.a} ${asp.verb} ${asp.b} (${asp.angle}°, orb ${asp.orb.toFixed(1)}°): ${asp.meaning}.`;
        put('.meaning-card-title', `${asp.a} ${asp.name || ''} ${asp.b}`.trim());
        put('.meaning-keywords-line', `${asp.angle}° aspect · orb ${asp.orb.toFixed(1)}°`);
        put('.sky-blurb', text);
        put('.meaning-copy', state.mode === 'pair' ? 'Both charts share the exact same tropical zodiac coordinates — neither wheel is rotated.' : 'Tighter orbs (under 1.5°) are drawn brighter on the central web.');
        put('.meaning-guidance', 'Aspects describe conversations and tensions to notice, never fixed verdicts.');
        put('.meaning-context', '');
        put('.meaning-meta', `${longDay(state.moment)} · Tropical zodiac`);
        return;
      }
      if (sel?.kind === 'house') {
        const s = SIGNS[sel.signIdx];
        put('.meaning-card-title', `House ${ROMAN_HOUSES[sel.house - 1]} · ${s.name}`);
        put('.meaning-keywords-line', `Whole Sign house ${sel.house} · ${HOUSES[sel.house - 1]}`);
        put('.sky-blurb', `${s.name} holds your house of ${HOUSES[sel.house - 1]}.`);
        put('.meaning-copy', `In Whole Sign houses, the entire sign of your rising degree becomes House I, and each following sign forms one complete 30° house.`);
        put('.meaning-guidance', `What in ${HOUSES[sel.house - 1]} feels most alive right now?`);
        put('.meaning-context', '');
        put('.meaning-meta', 'Whole Sign houses · Tropical zodiac');
        return;
      }

      if (state.mode === 'sky') {
        const rx = state.sky.retrogrades.map((b) => b.name);
        const asp = findAspects(state.sky.bodies.filter((b) => !/Node/.test(b.name)), null, 5);
        put('.meaning-card-title', `The sky on ${longDay(state.moment)}`);
        put('.meaning-keywords-line', `10 planets + Nodes${rx.length ? ` · ℞ ${rx.join(', ')}` : ' · All direct'}`);
        put('.sky-blurb', 'Turn the outer brass rim to scrub time, drag the brass alidade ruler to line up opposite degrees, or tap any planet or chord.');
        put('.meaning-copy', [
          'Placements',
          ...state.sky.bodies.map((b) => `${b.glyph} ${b.name}: ${formatDeg(b.lon, true)}${b.retro ? ' ℞' : ''}`),
          '',
          asp.length ? 'Closest aspects' : '',
          ...asp.slice(0, 6).map((c) => `${c.a} ${c.verb} ${c.b} (${c.orb.toFixed(1)}°): ${c.meaning}`),
        ].filter(Boolean).join('\n'));
        put('.meaning-guidance', 'Inspired by medieval Persian and Islamic planispheric astrolabes, this flat dial eliminates perspective slant so zodiac degrees and aspect chords stay exact.');
        put('.meaning-context', 'Astronomy Engine computes the planetary longitudes and aspects. Astrological readings offer reflection, not fixed prediction.');
        put('.meaning-meta', `${longDay(state.moment)} · Tropical zodiac`);
      } else if (state.mode === 'natal') {
        if (!natalChart) {
          put('.meaning-card-title', 'Your birth chart');
          put('.meaning-keywords-line', 'What this astrolabe is for');
          put('.sky-blurb', 'People have held the sky in their hand with one of these for well over a thousand years. This one holds yours. Tell it when and where you were born, and it sets the sky you arrived under.');
          put('.meaning-copy', 'Once it’s set, turn the rim to see how any day touches your chart, or lay someone else’s chart beside it.\n\nYour birth details stay on this device. Only the town name is sent out, to find where it is and its time zone.');
          put('.meaning-guidance', '');
          put('.meaning-context', '');
          put('.meaning-meta', '');
        } else {
          const sun = natalChart.bodies.find((b) => b.name === 'Sun');
          const moon = natalChart.bodies.find((b) => b.name === 'Moon');
          const inner = natalChart.bodies.filter((b) => !(b.name === 'Moon' && natalChart.moonUnsure));
          const tr = state.showTransits ? findAspects(inner, state.sky.bodies, 4) : [];
          put('.meaning-card-title', state.showTransits ? 'Your chart, and this day’s sky' : 'Your birth chart');
          put('.meaning-keywords-line', [
            `Sun ${formatDeg(sun.lon)}`,
            !natalChart.moonUnsure ? `Moon ${formatDeg(moon.lon)}` : '',
            natalChart.asc !== null ? `ASC ${formatDeg(natalChart.asc)}` : 'No birth time',
          ].filter(Boolean).join(' · '));
          put('.sky-blurb', state.showTransits
            ? (tr.length ? `${tr[0].b} in the sky ${tr[0].verb} the ${tr[0].a} you were born with (${tr[0].orb.toFixed(1)}° off exact). Turn the outer ring to move through time.` : 'Nothing in the sky lines up closely with your chart on this day. Turn the outer ring to move through time.')
            : `Born in ${record.place.name}. Turn today’s sky on to see it around your chart.`);
          put('.meaning-copy', [
            placementsText(natalChart, 'Your natal placements'),
            state.showTransits && tr.length ? `\nActive transits on ${longDay(state.moment)}\n${tr.slice(0, 8).map((c) => `Transit ${c.b} ${c.verb} natal ${c.a} (${c.orb.toFixed(1)}°): ${c.meaning}`).join('\n')}` : '',
          ].filter(Boolean).join('\n'));
          put('.meaning-guidance', natalChart.timeUnknown ? 'Without a birth time there is no rising sign or house wheel, and the Moon is left out if it changed signs that day.' : '');
          put('.meaning-context', 'The inner plate is the sky you were born under. The outer ring is the sky on the date shown.');
          put('.meaning-meta', `${record.place.name} · Whole Sign houses · Tropical zodiac`);
        }
      } else if (state.mode === 'pair') {
        if (!natalChart) {
          put('.meaning-card-title', 'Your chart beside theirs');
          put('.meaning-keywords-line', 'Add your birth chart first');
          put('.sky-blurb', 'Add your own birth details first, then someone else’s.');
          put('.meaning-copy', '');
        } else if (!otherChart) {
          put('.meaning-card-title', 'Your chart beside theirs');
          put('.meaning-keywords-line', 'Two charts on one zodiac');
          put('.sky-blurb', 'Lay a second plate over yours and see where the two of you touch.');
          put('.meaning-copy', 'Add someone only if they are fine with it. Their details stay strictly on this device and never go out with a card reading.');
        } else {
          const list = contacts(natalChart, otherChart, 5);
          put('.meaning-card-title', `You and ${other.name}`);
          put('.meaning-keywords-line', `○ You (inner) · ◆ ${other.name} (outer)`);
          put('.sky-blurb', list.length ? contactLine(list[0], other.name) : `No close contacts between your planets and ${other.name}’s.`);
          put('.meaning-copy', [
            list.length ? list.slice(0, 8).map((c) => contactLine(c, other.name)).join('\n\n') : '',
            '',
            placementsText(natalChart, 'Your placements'),
            '',
            placementsText(otherChart, `${other.name}’s placements`),
          ].filter(Boolean).join('\n'));
          put('.meaning-guidance', 'These are patterns to notice and talk about, not a verdict on the two of you.');
          put('.meaning-context', 'Both plates share the exact same tropical zodiac longitude scale.');
          put('.meaning-meta', 'Device-only · Never sent with readings');
        }
      }
      if (announce) {
        el.querySelector('.sky-said').textContent = card.querySelector('.meaning-card-title').textContent;
      }
    };

    const offMoment = onSkyMoment((date, src) => {
      if (view !== state) return;
      const fromMoment = state.moment;
      state.moment = date;
      if (Aref) {
        state.sky = skySnapshot(Aref, date, { includeOuter: true, includeNodes: true });
        if (src !== 'astrolabe-scrub' && !still()) {
          startFlightTo(fromMoment, date);
          bar.set(dayKey(date), { keepFlaps: Boolean(state.flight && state.flight.absDays > 2) });
        } else {
          state.flight = null;
          bar.set(dayKey(date));
        }
      } else {
        bar.set(dayKey(date));
      }
      updateSheet(src !== 'astrolabe-scrub');
    });

    loadAstronomy().then((A) => {
      Aref = A;
      if (view !== state) return;
      state.sky = skySnapshot(A, state.moment, { includeOuter: true, includeNodes: true });
      cachedSky = state.sky;
      refreshCharts();
      renderTabs();
      updateSheet(false);
      if (state.mode !== 'sky') triggerDrop();
    }).catch(() => put('.meaning-keywords-line', 'Could not load planet tables.'));

    // Pointer interaction:
    //   - Tap any planet, aspect chord, or house numeral to inspect
    //   - Drag outer rim / transit ring circularly to scrub time
    //   - Drag alidade tip in Sky mode to rotate the brass aspect ruler
    let lastGeom = { cx: innerWidth / 2, cy: innerHeight * 0.45, R: 170 };
    let lastDayMark = dayKey(state.moment);
    const angleAt = (x, y) => Math.atan2(y - lastGeom.cy, x - lastGeom.cx);
    canvas.addEventListener('pointerdown', (e) => {
      const dist = Math.hypot(e.clientX - lastGeom.cx, e.clientY - lastGeom.cy);
      const R = lastGeom.R;
      // Check alidade handles first in Sky mode
      if (state.mode === 'sky' && state.alidadePts) {
        const d0 = Math.hypot(e.clientX - state.alidadePts.x0, e.clientY - state.alidadePts.y0);
        const d1 = Math.hypot(e.clientX - state.alidadePts.x1, e.clientY - state.alidadePts.y1);
        if (d0 < 28 || d1 < 28) {
          state.drag = { kind: 'alidade', pid: e.pointerId, lastA: angleAt(e.clientX, e.clientY), moved: false };
          canvas.setPointerCapture?.(e.pointerId);
          return;
        }
      }
      // Check outer ring scrub (available in Sky mode and Natal+Transits mode)
      const canScrub = state.mode === 'sky' || (state.mode === 'natal' && natalChart && state.showTransits);
      const scrubMinR = state.mode === 'natal' ? R * 0.66 : R * 0.84;
      if (canScrub && dist >= scrubMinR && dist <= R * 1.12) {
        state.drag = {
          kind: 'scrub', pid: e.pointerId, lastA: angleAt(e.clientX, e.clientY),
          ms: state.moment.getTime(), moved: false, sx: e.clientX, sy: e.clientY,
        };
        canvas.setPointerCapture?.(e.pointerId);
        return;
      }
      state.drag = { kind: 'tap', pid: e.pointerId, sx: e.clientX, sy: e.clientY, moved: false };
    });

    canvas.addEventListener('pointermove', (e) => {
      const d = state.drag;
      if (!d || e.pointerId !== d.pid) return;
      if (d.kind === 'tap') {
        if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 8) d.moved = true;
        return;
      }
      const curA = angleAt(e.clientX, e.clientY);
      let dA = curA - d.lastA;
      if (dA > Math.PI) dA -= Math.PI * 2;
      if (dA < -Math.PI) dA += Math.PI * 2;
      if (Math.abs(dA) < 0.002) return;
      d.lastA = curA;
      d.moved = true;
      if (d.kind === 'alidade') {
        state.alidadeLon = norm(state.alidadeLon - dA / RAD);
      } else if (d.kind === 'scrub' && Aref) {
        // One full turn counter-clockwise ≈ 60 days forward
        const deltaDays = (-dA / (Math.PI * 2)) * 60;
        d.ms += deltaDays * DAY_MS;
        const next = setSkyMoment(new Date(d.ms), 'astrolabe-scrub');
        d.ms = next.getTime();
        const dk = dayKey(next);
        if (dk !== lastDayMark) {
          lastDayMark = dk;
          playBrassTick(0.32);
        }
      }
    });

    const endDrag = (e) => {
      const d = state.drag;
      if (!d || e.pointerId !== d.pid) return;
      state.drag = null;
      if (!d.moved) {
        const hit = state.hits
          .filter((h) => Math.hypot(h.x - e.clientX, h.y - e.clientY) <= h.r)
          .sort((a, b) => a.p - b.p || Math.hypot(a.x - e.clientX, a.y - e.clientY) - Math.hypot(b.x - e.clientX, b.y - e.clientY))[0];
        if (hit) {
          state.selected = hit;
          playBrassTick(0.42);
          updateSheet(true);
        } else if (state.tall) {
          setTall(false);
        } else if (state.selected) {
          state.selected = null;
          updateSheet(false);
        }
      } else if (d.kind === 'scrub') {
        updateSheet(true);
      }
    };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);

    function frame(now) {
      const W = el.clientWidth, H = el.clientHeight, dpr = Math.min(2, devicePixelRatio || 1);
      if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
      }
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (state.length > 0) {
        state.t = clamp(state.dir > 0 ? (now - state.start) / state.length : 1 - (now - state.start) / state.length);
      } else {
        state.t = state.dir > 0 ? 1 : 0;
      }
      if (state.dir < 0 && state.t <= 0) { done(); return; }

      if (state.plateDrop < 1) {
        state.plateDrop = still() ? 1 : clamp((now - state.dropStart) / 520);
      }

      const { go, tilt } = liftStage(state.t);
      const topPad = W >= 760 ? 80 : 108;
      // clear of the card as it stands folded, however tall its words make it
      if (card.dataset.state === 'peek') state.pad = mix(state.pad || 200, card.offsetHeight + 12, 0.12);
      const bottomPad = Math.min(H * 0.46, state.pad || 200);
      const availH = Math.max(180, H - topPad - bottomPad);
      const targetR = Math.min(W * 0.405, availH * 0.385, 255);
      const targetCy = topPad + availH * 0.575;
      let drawnBodies = state.sky?.bodies || [];
      let starAz = state.skyAz;
      if (state.flight) {
        const smp = state.flight.sample(now);
        drawnBodies = smp.bodies;
        starAz = state.skyAz + smp.skyTurnDeg;
        if (smp.done) {
          state.skyAz += smp.skyTurnDeg;
          state.flight = null;
          bar.set(dayKey(smp.simDate));
        } else {
          bar.preview(smp.simDate);
        }
      }
      const geom = liftWatch(g, { W, H, from, to: { cx: W / 2, cy: targetCy, R: targetR }, go, tilt, now, stars, az: starAz, still: still(), deck, box });
      lastGeom = geom;
      // The star plate clears once there is a chart to read under it, and closes again on the way down
      const rete = natalChart && state.dir > 0 && state.t > 0.8 ? 0.1 : 1;
      state.rete = still() ? rete : mix(state.rete ?? 1, rete, 0.07);
      const drawnWheel = drawAstrolabe(g, {
        ...geom,
        mode: state.mode,
        skyBodies: drawnBodies,
        natalChart,
        otherChart,
        showTransits: state.showTransits,
        plateDrop: state.plateDrop,
        alidadeLon: state.alidadeLon,
        selected: state.selected,
        scrubActive: state.drag?.kind === 'scrub',
        detail: 1,
        reach: H, now: still() ? 0 : now,
        rete: state.rete > 0.985 ? 1 : state.rete,
      });
      state.hits = drawnWheel.hits;
      state.alidadePts = drawnWheel.alidadePts;

      el.querySelector('.sky-top').style.opacity = String(smooth(state.t));
      card.dataset.state = state.t > 0.9 && state.dir >= 0 ? (state.tall ? 'expanded' : 'peek') : 'hidden';
      state.raf = requestAnimationFrame(frame);
    }

    function done() {
      cancelAnimationFrame(state.raf);
      removeEventListener('keydown', onKey);
      offMoment();
      if (deck) restTable(deck);
      el.remove();
      view = null;
      drawn = '';
    }

    state.raf = requestAnimationFrame(frame);
    return state;
  }
}
