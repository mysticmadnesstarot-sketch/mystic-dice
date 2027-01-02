// Lunar Volvelle: a flat engraved brass Moon dial resting on the reading table.
// Features a 12-sign zodiac rim, rotating 29.53-day lunar age plate locked to the Sun,
// live cratered Moon phase aperture, brass Dragon Hand (Mean Lunar Nodes), and spin-to-scrub time.
import {
  RAD, DAY_MS, SYNODIC_DAYS, SIGNS, HOUSES, norm, wrap, signIndex, formatDeg, houseOf,
  loadAstronomy, moonDetails,
} from './ephemeris.js?v=2';
import {
  ball, brassLinearGradient, brassRadialGradient, makeBrassTextures,
  drawEngravedTicks, moonGlobeCanvas, playBrassTick,
} from './brass.js?v=213';
import {
  LIFT_MS, clamp, smooth, mix, liftStage, starField, restTable,
} from './look-up.js?v=210';
import {
  dateBar, dayKey, momentOf, longDay, shortDateTime, isReducedMotion,
  getSkyMoment, setSkyMoment, resetSkyMoment, onSkyMoment,
} from './sky-date.js?v=211';
import { drawCase, drawTrain, drawBalance, drawGlass, liftWatch } from './clockwork.js?v=210';
import { loadNatal, chartFor, birthForm } from './natal.js?v=5';
import { buildTimeFlight } from './sky-cinema.js?v=4';

const WORLD_R = 0.56; // a pocket watch: about as wide as a card with its case on
const still = () => isReducedMotion();
const lonAngle = (lon) => Math.PI - norm(lon) * RAD; // 0° Aries at 9 o'clock, counter-clockwise (matches Astrolabe)

// The movement behind the dial. The first wheel is driven by time; the rest are turned by its teeth.
const TRAIN = [
  { x: -0.36, y: 0.33, r: 0.235, teeth: 34, tone: 'brass', spokes: 5, z: 1 },
  { x: -0.02, y: 0.535, r: 0.165, teeth: 24, tone: 'copper', spokes: 4, z: 2 },
  { x: 0.33, y: 0.40, r: 0.215, teeth: 31, tone: 'brass', spokes: 6, z: 1 },
  { x: 0.52, y: 0.10, r: 0.14, teeth: 20, tone: 'steel', spokes: 4, z: 2 },
  { x: 0.43, y: -0.30, r: 0.27, teeth: 39, tone: 'brass', spokes: 5, z: 1 },
  { x: 0.03, y: -0.52, r: 0.175, teeth: 25, tone: 'copper', spokes: 5, z: 2 },
  { x: -0.50, y: -0.10, r: 0.15, teeth: 22, tone: 'steel', spokes: 4, z: 0, free: -1.6 },
];

const annulus = (g, cx, cy, r0, r1) => { g.beginPath(); g.arc(cx, cy, r1, 0, Math.PI * 2); g.arc(cx, cy, r0, 0, Math.PI * 2, true); };
const upright = (a) => { const r = a + Math.PI / 2; return Math.cos(r) < 0 ? r + Math.PI : r; }; // never upside down

/** The moon dial, drawn as an old pocket watch: signs on the rim, the month in enamel, its own gears, and the Moon in the window. */
function drawVolvelle(g, { cx, cy, R, info, detail = 1, alpha = 1, scrubActive = false, hang = 0, reach = R * 4, now = 0, swing = 0 }) {
  if (R < 4 || alpha <= 0) return;
  g.save();
  g.globalAlpha = alpha;
  if (swing) { g.translate(cx, cy - R * 1.5); g.rotate(swing); g.translate(-cx, -(cy - R * 1.5)); }
  const at = (a, r) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  const tx = makeBrassTextures(g, cx, cy, Math.max(0.28, R / 210));
  const rimIn = R * 0.855, ageOut = R * 0.835, ageIn = R * 0.715, wellR = R * 0.70, apR = R * 0.385, close = R > 110;
  const sunLon = info?.sunLon ?? 275, moonLon = info?.moonLon ?? 15, phaseAngle = info?.phaseAngle ?? norm(moonLon - sunLon);
  const nnLon = info?.northNodeLon ?? 350, sunA = lonAngle(sunLon), moonA = lonAngle(moonLon);
  const turn = -(moonLon + sunLon * 13) * RAD; // the gears turn with the days

  if (hang < 1) { // resting on the cloth
    const cast = g.createRadialGradient(cx + R * 0.07, cy + R * 0.10, R * 0.7, cx + R * 0.07, cy + R * 0.10, R * 1.42);
    cast.addColorStop(0, `rgba(4,2,6,${0.8 * (1 - hang)})`); cast.addColorStop(0.62, `rgba(4,2,6,${0.42 * (1 - hang)})`); cast.addColorStop(1, 'rgba(4,2,6,0)');
    g.fillStyle = cast; g.beginPath(); g.arc(cx + R * 0.07, cy + R * 0.10, R * 1.42, 0, Math.PI * 2); g.fill();
  }
  drawCase(g, cx, cy, R, { hang, reach, wind: turn });

  // The well, and the movement in it
  g.beginPath(); g.arc(cx, cy, wellR + R * 0.02, 0, Math.PI * 2); g.fillStyle = brassRadialGradient(g, cx, cy, wellR, 'dark'); g.fill();
  g.save(); g.beginPath(); g.arc(cx, cy, wellR, 0, Math.PI * 2); g.clip();
  g.strokeStyle = 'rgba(222,184,112,.10)'; g.lineWidth = Math.max(0.5, R * 0.006);
  for (let q = 0.42; q < 0.7; q += 0.022) { g.beginPath(); g.arc(cx, cy, R * q, 0, Math.PI * 2); g.stroke(); }
  drawTrain(g, cx, cy, R, TRAIN, turn);
  drawBalance(g, cx - R * 0.28, cy - R * 0.475, R * 0.135, now ? Math.sin(now / 200) * 1.5 : 0.4);
  // the light falls away toward the edge of the well
  const deep = g.createRadialGradient(cx, cy, wellR * 0.62, cx, cy, wellR); deep.addColorStop(0, 'rgba(8,3,0,.10)'); deep.addColorStop(1, 'rgba(8,3,0,.62)');
  g.fillStyle = deep; g.fillRect(cx - R, cy - R, R * 2, R * 2);
  g.restore();

  // The signs, engraved round the rim
  annulus(g, cx, cy, rimIn, R); g.fillStyle = brassLinearGradient(g, cx - R, cy - R, cx + R, cy + R); g.fill('evenodd');
  tx((p) => { g.fillStyle = p; annulus(g, cx, cy, rimIn, R); g.fill('evenodd'); });
  g.strokeStyle = 'rgba(38,24,8,.85)'; g.lineWidth = Math.max(0.8, R * 0.008);
  for (const q of [rimIn, R * 0.975]) { g.beginPath(); g.arc(cx, cy, q, 0, Math.PI * 2); g.stroke(); }
  drawEngravedTicks(g, cx, cy, rimIn, rimIn + R * 0.026, 5, 30, Math.PI, 'rgba(42,24,8,.78)');
  for (let i = 0; i < 12; i++) {
    const a = lonAngle(i * 30), m = lonAngle(i * 30 + 15);
    g.strokeStyle = 'rgba(45,28,8,.85)'; g.lineWidth = Math.max(0.8, R * 0.007);
    g.beginPath(); g.moveTo(...at(a, rimIn)); g.lineTo(...at(a, R * 0.975)); g.stroke();
    if (detail < 0.4) continue;
    g.save(); g.translate(...at(m, R * 0.922)); g.rotate(upright(m)); g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `700 ${close ? Math.max(9, R * 0.052) : R * 0.088}px Georgia, serif`;
    const word = close ? `${SIGNS[i].glyph} ${SIGNS[i].name.slice(0, 3).toUpperCase()}` : SIGNS[i].glyph;
    g.fillStyle = 'rgba(255,244,208,.55)'; g.fillText(word, 0, R * 0.005); g.fillStyle = '#231405'; g.fillText(word, 0, 0);
    g.restore();
  }

  // The month, in old cream enamel: it turns so that NEW always stands with the Sun
  annulus(g, cx, cy, ageIn, ageOut); const en = g.createRadialGradient(cx - R * 0.3, cy - R * 0.35, R * 0.2, cx, cy, R * 0.86);
  en.addColorStop(0, scrubActive ? '#fffaf0' : '#f7ecd2'); en.addColorStop(1, scrubActive ? '#f3e2bd' : '#dcc598'); g.fillStyle = en; g.fill('evenodd');
  g.save(); annulus(g, cx, cy, ageIn, ageOut); g.clip('evenodd'); // hairline cracks and a stain
  g.strokeStyle = 'rgba(96,62,28,.28)'; g.lineWidth = Math.max(0.4, R * 0.0035);
  for (const [a, b, c] of [[0.5, 0.62, 0.56], [2.2, 2.38, 2.24], [3.9, 3.96, 3.88], [5.3, 5.46, 5.42]]) { g.beginPath(); g.moveTo(...at(a, ageOut)); g.lineTo(...at((a + c) / 2, (ageIn + ageOut) / 2 + R * 0.012)); g.lineTo(...at(b, ageIn)); g.stroke(); }
  g.restore();
  g.strokeStyle = 'rgba(44,25,7,.9)'; g.lineWidth = Math.max(0.8, R * 0.010);
  for (const q of [ageIn, ageOut]) { g.beginPath(); g.arc(cx, cy, q, 0, Math.PI * 2); g.stroke(); }
  for (let d = 0; d < 30; d++) {
    const a = sunA - (d / SYNODIC_DAYS) * Math.PI * 2, five = d % 5 === 0;
    g.strokeStyle = five ? '#2b1a09' : 'rgba(43,26,9,.72)'; g.lineWidth = five ? Math.max(1, R * 0.010) : Math.max(0.6, R * 0.005);
    g.beginPath(); g.moveTo(...at(a, ageOut - R * 0.004)); g.lineTo(...at(a, ageOut - R * (five ? 0.034 : 0.022))); g.stroke();
  }
  for (const [d, word] of close ? [[0, 'NEW'], [3.7, '4'], [7.38, 'HALF'], [11.1, '11'], [14.77, 'FULL'], [18.5, '18'], [22.15, 'HALF'], [25.8, '26']] : [[0, '●'], [7.38, '◐'], [14.77, '○'], [22.15, '◑']]) {
    const a = sunA - (d / SYNODIC_DAYS) * Math.PI * 2;
    g.save(); g.translate(...at(a, ageIn + R * 0.040)); g.rotate(upright(a)); g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `700 ${close ? Math.max(8, R * 0.047) : R * 0.085}px Georgia, serif`; g.fillStyle = word === 'FULL' ? '#8c1f22' : '#2b1a09'; g.fillText(word, 0, 0); g.restore();
  }

  // The dragon hand: where the Moon's path crosses the Sun's, and eclipses can fall
  const nnA = lonAngle(nnLon);
  g.save(); g.translate(cx, cy); g.rotate(nnA); g.lineCap = 'round';
  for (const [colour, w, dy] of [['rgba(0,0,0,.5)', 0.034, 0.016], ['#8a4b2c', 0.026, 0], ['#d99a6c', 0.009, -0.003]]) {
    g.strokeStyle = colour; g.lineWidth = Math.max(1, R * w); g.beginPath(); g.moveTo(-R * 0.66, R * dy); g.lineTo(R * 0.60, R * dy); g.stroke();
  }
  g.fillStyle = '#c17a4c'; g.strokeStyle = '#33170a'; g.lineWidth = Math.max(0.6, R * 0.007);
  g.beginPath(); g.moveTo(R * 0.70, 0); g.quadraticCurveTo(R * 0.62, -R * 0.05, R * 0.55, -R * 0.045); g.lineTo(R * 0.58, 0); g.lineTo(R * 0.55, R * 0.045); g.quadraticCurveTo(R * 0.62, R * 0.05, R * 0.70, 0); g.fill(); g.stroke();
  g.strokeStyle = '#c17a4c'; g.lineWidth = Math.max(1, R * 0.020); g.beginPath(); g.arc(-R * 0.62, -R * 0.034, R * 0.034, Math.PI * 0.5, Math.PI * 1.9); g.stroke();
  g.restore();

  // Sun and Moon hands, out to the signs
  const hand = (a, light, mid, dark, tip) => {
    g.save(); g.translate(cx, cy); g.rotate(a);
    for (const [fill, dy] of [['rgba(0,0,0,.42)', R * 0.016], [null, 0]]) {
      g.beginPath(); g.moveTo(apR * 0.9, dy - R * 0.022); g.quadraticCurveTo(R * 0.55, dy - R * 0.030, R * 0.63, dy - R * 0.010); g.lineTo(R * 0.875, dy); g.lineTo(R * 0.63, dy + R * 0.010); g.quadraticCurveTo(R * 0.55, dy + R * 0.030, apR * 0.9, dy + R * 0.022); g.closePath();
      if (fill) g.fillStyle = fill; else { const f = g.createLinearGradient(0, -R * 0.03, 0, R * 0.03); f.addColorStop(0, light); f.addColorStop(0.5, mid); f.addColorStop(1, dark); g.fillStyle = f; }
      g.fill();
    }
    g.strokeStyle = 'rgba(18,9,2,.8)'; g.lineWidth = Math.max(0.6, R * 0.005); g.stroke();
    g.translate(R * 0.585, 0); g.rotate(-a); tip(R * 0.068); g.restore();
  };
  const badge = (r, light, mid, dark) => { g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.arc(r * 0.1, r * 0.2, r * 1.06, 0, 7); g.fill(); ball(g, 0, 0, r, light, mid, dark); g.strokeStyle = 'rgba(20,10,2,.85)'; g.lineWidth = Math.max(0.7, r * 0.10); g.stroke(); };
  hand(sunA, '#ffeab0', '#d9a441', '#6e4711', (r) => {
    g.fillStyle = '#e0ac4a'; g.strokeStyle = 'rgba(40,22,4,.8)'; g.lineWidth = Math.max(0.5, r * 0.07); g.beginPath();
    for (let k = 0; k < 24; k++) { const q = r * (k % 2 ? 1.0 : 1.55), a = k * Math.PI / 12; g[k ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); g.fill(); g.stroke(); badge(r, '#fff3c9', '#e7b04a', '#7a4d12');
  });
  hand(moonA, '#f2f5fb', '#a8b0c2', '#4a5162', (r) => { badge(r * 1.1, '#ffffff', '#b9c0d0', '#434a5c'); g.fillStyle = '#1d2436'; g.beginPath(); g.arc(0, 0, r * 0.68, Math.PI * 0.5, Math.PI * 1.5); g.arc(r * 0.30, 0, r * 0.74, Math.PI * 1.42, Math.PI * 0.58, true); g.fill(); });

  // The window in the middle, and the Moon as it stands
  g.fillStyle = 'rgba(0,0,0,.5)'; g.beginPath(); g.arc(cx + R * 0.012, cy + R * 0.026, apR + R * 0.055, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(cx, cy, apR + R * 0.048, 0, Math.PI * 2); g.fillStyle = brassLinearGradient(g, cx - apR, cy - apR, cx + apR, cy + apR); g.fill();
  tx((p) => { g.fillStyle = p; g.beginPath(); g.arc(cx, cy, apR + R * 0.048, 0, Math.PI * 2); g.fill(); });
  g.strokeStyle = 'rgba(32,18,5,.85)'; g.lineWidth = Math.max(0.7, R * 0.008); g.beginPath(); g.arc(cx, cy, apR + R * 0.048, 0, Math.PI * 2); g.stroke();
  for (let i = 0; i < 6; i++) { // blued screws
    const a = (i * Math.PI) / 3 + 0.35, [x, y] = at(a, apR + R * 0.026), r = Math.max(1, R * 0.015);
    ball(g, x, y, r, '#9fb6f2', '#33509c', '#0c1738'); g.strokeStyle = '#070e24'; g.lineWidth = r * 0.36; g.beginPath(); g.moveTo(x - r * 0.8 * Math.cos(i * 2.1), y - r * 0.8 * Math.sin(i * 2.1)); g.lineTo(x + r * 0.8 * Math.cos(i * 2.1), y + r * 0.8 * Math.sin(i * 2.1)); g.stroke();
  }
  g.beginPath(); g.arc(cx, cy, apR + R * 0.004, 0, Math.PI * 2); g.fillStyle = '#060814'; g.fill();
  g.save(); g.beginPath(); g.arc(cx, cy, apR, 0, Math.PI * 2); g.clip();
  g.drawImage(moonGlobeCanvas(close ? 256 : 128, phaseAngle, 0.2), cx - apR * 0.97, cy - apR * 0.97, apR * 1.94, apR * 1.94); g.restore();
  drawGlass(g, cx, cy, R * 0.998, 1);
  g.restore();
}

export const __draw = drawVolvelle; // for checking the drawing on its own

export function initVolvelle() {
  const stage = document.getElementById('stage');
  if (!stage) return;

  const prop = document.createElement('canvas');
  prop.className = 'sky-prop sky-prop-volvelle';
  prop.setAttribute('aria-hidden', 'true');
  document.body.appendChild(prop);

  const peek = document.createElement('button');
  peek.type = 'button';
  peek.className = 'sky-peek sky-peek-volvelle';
  peek.setAttribute('aria-label', 'Open the Lunar Volvelle Moon dial');
  document.body.appendChild(peek);

  let view = null;
  let anchor = null;
  let drawn = '';
  let cachedInfo = null;
  let moving = null;
  let Aref = null;

  const changed = () => dispatchEvent(new Event('mm:tools'));
  const remove = () => { anchor = null; drawn = ''; prop.hidden = peek.hidden = true; changed(); };
  const ensureInfo = () => {
    loadAstronomy().then((A) => {
      Aref = A;
      cachedInfo = moonDetails(A, getSkyMoment());
      drawn = '';
    }).catch(() => {});
  };
  onSkyMoment((date) => {
    if (Aref) {
      cachedInfo = moonDetails(Aref, date);
      drawn = '';
    }
  });

  const defaultAnchor = (table) => {
    const leftScreen = table.screenToTable(innerWidth * 0.16, innerHeight * 0.72, 0);
    const x = leftScreen ? Math.max(leftScreen.x, -3.05) : -3.05;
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
      ensureInfo();
    } else if (!openNow) {
      table.camera.targetZoom = 1;
      table.camera.targetPanX = anchor.x;
      table.camera.targetPanY = anchor.y - table.baseTargetY + 0.6;
    }
    if (openNow) open();
  };

  window.__MM_VOLVELLE__ = {
    place: bring,
    remove,
    open: () => { if (!anchor) bring(); setTimeout(() => open(), 0); },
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
    if (view) { prop.hidden = true; peek.hidden = true; return; }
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
      + `|${innerWidth}x${innerHeight}|${cachedInfo ? Math.round(cachedInfo.phaseAngle) : -1}|${Boolean(moving?.lifted)}`;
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
    // Render flat in true table plane perspective
    g.save();
    g.translate(spot.cx, spot.cy - lift);
    const unit = 120;
    g.transform(spot.ex / unit, spot.ey / unit, -spot.nx / unit, -spot.ny / unit, 0, 0);
    drawVolvelle(g, { cx: 0, cy: 0, R: unit, info: cachedInfo, detail: 0.6 });
    g.restore();

    const w = Math.max(54, Math.hypot(spot.ex, spot.ey) * 2.1);
    const h = Math.max(48, Math.hypot(spot.nx, spot.ny) * 2.1);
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
    tray()?.updatePutAwayDropZone(true, e.clientY, 'volvelle');
  });
  const letGo = (e) => {
    if (!moving || e.pointerId !== moving.pid) return;
    const { lifted, dragged } = moving;
    clearTimeout(moving.timer);
    moving = null;
    skipTap = lifted;
    drawn = '';
    if (!dragged) return;
    const away = tray()?.finishPutAwayDrag(e.clientY, { cancelled: e.type === 'pointercancel', toolId: 'volvelle' });
    if (away) remove();
  };
  peek.addEventListener('pointerup', letGo);
  peek.addEventListener('pointercancel', letGo);
  peek.addEventListener('contextmenu', (e) => e.preventDefault());
  peek.addEventListener('click', () => { if (!skipTap) open(); skipTap = false; });

  function open() {
    if (view) return null;
    const from = tableSpot() || { cx: innerWidth / 2, cy: innerHeight * 0.55, R: 90 };
    const deck = document.getElementById('deck-canvas');
    const box = deck?.getBoundingClientRect();
    const el = document.createElement('div');
    el.className = 'sky sky-volvelle';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', 'Lunar Volvelle Moon dial');
    el.innerHTML = `<canvas></canvas>
      <div class="sky-top">
        <div class="sky-top-row">
          <button type="button" class="sky-back">Back to the table</button>
        </div>
        <div class="sky-jumps" role="group" aria-label="Jump to lunar event">
          <button type="button" data-jump="new">Next New</button>
          <button type="button" data-jump="full">Next Full</button>
          <button type="button" data-jump="eclipse">Next Eclipse</button>
        </div>
      </div>
      <p class="sky-said" role="status"></p>
      <section class="meaning-card sky-card" data-state="hidden" aria-label="About the Moon">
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
    const state = view = {
      t: 0, start: performance.now(), dir: 1, length: still() ? 0 : LIFT_MS,
      tall: false, moment: getSkyMoment(), info: cachedInfo, scrub: null, skyAz: 0, raf: 0,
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
      if (day === dayKey()) resetSkyMoment('volvelle');
      else setSkyMoment(momentOf(day), 'volvelle');
    });
    bar.set(dayKey(state.moment));

    const updateSheet = (announce = false) => {
      const info = state.info;
      if (!info) {
        put('.meaning-card-title', 'Lunar Volvelle');
        put('.meaning-keywords-line', 'Calculating Moon position…');
        put('.sky-blurb', '');
        return;
      }
      const mSign = SIGNS[signIndex(info.moonLon)];
      const sSign = SIGNS[signIndex(info.sunLon)];
      const record = loadNatal();
      const chart = record && Aref ? chartFor(Aref, record) : null;
      const natalHouse = chart ? houseOf(info.moonLon, chart.asc) : null;
      const nextNew = info.nextPhases.find((p) => p.name === 'New Moon');
      const nextFull = info.nextPhases.find((p) => p.name === 'Full Moon');
      const nextQ = info.nextPhases[0];
      const lines = [
        `Lunar age: ${info.ageDays.toFixed(1)} of ${SYNODIC_DAYS.toFixed(1)} days`,
        `Illumination: ${info.lit}% (${info.phaseName})`,
        `Moon: ${formatDeg(info.moonLon, true)} (${mSign.kind})`,
        `Sun: ${formatDeg(info.sunLon, true)} (${sSign.kind})`,
        `Mean North Node: ${formatDeg(info.northNodeLon)} · South Node: ${formatDeg(info.southNodeLon)}`,
        info.nextIngress ? `Next sign ingress: enters ${info.nextIngress.signName} on ${shortDateTime(info.nextIngress.at)}` : '',
        nextQ ? `Next quarter: ${nextQ.name} on ${shortDateTime(nextQ.at)}` : '',
        nextNew ? `Next New Moon: ${shortDateTime(nextNew.at)}` : '',
        nextFull ? `Next Full Moon: ${shortDateTime(nextFull.at)}` : '',
        info.nextLunarEclipse ? `Next Lunar Eclipse (${info.nextLunarEclipse.kind}): ${longDay(info.nextLunarEclipse.at)}` : '',
        info.nextSolarEclipse ? `Next Solar Eclipse (${info.nextSolarEclipse.kind}): ${longDay(info.nextSolarEclipse.at)}` : '',
      ].filter(Boolean);

      const eclipseNote = info.nodeDist < 17
        ? `The Moon is within ${Math.round(info.nodeDist)}° of the Dragon Hand (Lunar Nodes), inside the eclipse alignment zone.`
        : `The Moon is ${Math.round(info.nodeDist)}° from the nearest Lunar Node.`;
      const houseNote = natalHouse
        ? `In your birth chart, this Moon moves through house ${natalHouse}, your area of ${HOUSES[natalHouse - 1]}.`
        : chart?.timeUnknown
          ? 'Add your birth time to see which whole-sign house the Moon is transiting.'
          : '';

      put('.meaning-card-title', `${info.phaseName} · ${info.lit}% lit`);
      put('.meaning-keywords-line', `Day ${info.ageDays.toFixed(1)} of 29.5 · Moon in ${formatDeg(info.moonLon)} · Sun in ${formatDeg(info.sunLon)}`);
      put('.sky-blurb', `The Moon is in ${mSign.name}, a mood of ${mSign.theme}. Spin the brass dial to move through the lunar month.`);
      put('.meaning-copy', lines.join('\n'));
      put('.meaning-guidance', [eclipseNote, houseNote].filter(Boolean).join('\n\n'));
      put('.meaning-context', 'A volvelle is a set of turning discs that does the arithmetic of the sky for you. Medieval astronomers in the Islamic world and in Europe made them in paper and brass to follow the Moon’s age, its phases and its eclipses. The copper hand, called the dragon, points from the North Node to the South Node, where the Moon’s path crosses the Sun’s. The dates and phases above are calculated; the mood notes are modern reflection.');
      put('.meaning-meta', `${longDay(state.moment)} · Tropical zodiac · Calculated via Astronomy Engine`);

      me.replaceChildren();
      const mkBtn = (label, go) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = label;
        b.addEventListener('click', go);
        me.appendChild(b);
      };
      if (!record) {
        mkBtn('Add your birth chart', () => {
          if (el.querySelector('.sky-birth')) return;
          setTall(false);
          birthForm(el, {
            record: null,
            onSave: () => updateSheet(true),
            onForget: () => updateSheet(true),
          });
        });
      }
      mkBtn('Your birth chart', () => {
        close();
        setTimeout(() => window.__MM_ORRERY__?.place?.({ openNow: true, loose: true, chart: true }), LIFT_MS + 80);
      });
      if (announce) {
        el.querySelector('.sky-said').textContent = `${info.phaseName}, ${info.lit}% lit, ${formatDeg(info.moonLon)} on ${longDay(state.moment)}.`;
      }
    };

    const applyMoment = (date, announce = false, animate = false) => {
      const fromMoment = state.moment;
      state.moment = date;
      if (Aref) {
        state.info = moonDetails(Aref, date);
        if (animate && !still()) {
          let startFrom = fromMoment;
          if (state.flight) {
            const cur = state.flight.sample(performance.now());
            startFrom = cur.simDate;
            state.skyAz += cur.skyTurnDeg;
          }
          state.flight = buildTimeFlight(Aref, startFrom, date, {
            includeOuter: false,
            includeNodes: true,
            reducedMotion: false,
            durationMs: Math.abs(date - startFrom) > 65 * DAY_MS ? 1600 : (Math.abs(date - startFrom) <= 1.5 * DAY_MS ? 680 : 1050),
          });
          bar.set(dayKey(date), { keepFlaps: state.flight.absDays > 2 });
        } else {
          state.flight = null;
          bar.set(dayKey(date));
        }
      } else {
        bar.set(dayKey(date));
      }
      updateSheet(announce);
    };

    const offMoment = onSkyMoment((date, src) => {
      if (view !== state) return;
      const fromScrub = src === 'volvelle-scrub';
      applyMoment(date, !fromScrub, !fromScrub);
    });

    el.querySelector('.sky-jumps').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-jump]');
      if (!btn || !Aref || !state.info) return;
      const kind = btn.dataset.jump;
      let target = null;
      if (kind === 'new') target = state.info.nextPhases.find((p) => p.name === 'New Moon')?.at;
      else if (kind === 'full') target = state.info.nextPhases.find((p) => p.name === 'Full Moon')?.at;
      else if (kind === 'eclipse') {
        const cands = [state.info.nextLunarEclipse?.at, state.info.nextSolarEclipse?.at].filter(Boolean);
        target = cands.sort((a, b) => a - b)[0] || null;
      }
      if (target) {
        playBrassTick(0.65);
        setSkyMoment(target, 'volvelle');
      }
    });

    loadAstronomy().then((A) => {
      Aref = A;
      if (view !== state) return;
      state.info = moonDetails(A, state.moment);
      cachedInfo = state.info;
      updateSheet(false);
    }).catch(() => put('.meaning-keywords-line', 'Could not load planet tables.'));

    // Direct circular spin-to-scrub on the dial
    let lastGeom = { cx: innerWidth / 2, cy: innerHeight * 0.44, R: 160 };
    let lastPhaseQ = -1;
    let lastSignI = -1;
    const angleAt = (x, y) => Math.atan2(y - lastGeom.cy, x - lastGeom.cx);
    canvas.addEventListener('pointerdown', (e) => {
      const dist = Math.hypot(e.clientX - lastGeom.cx, e.clientY - lastGeom.cy);
      if (dist > lastGeom.R * 1.15) return;
      state.scrub = {
        pid: e.pointerId,
        lastA: angleAt(e.clientX, e.clientY),
        ms: state.moment.getTime(),
        moved: false,
      };
      lastPhaseQ = state.info ? Math.floor((state.info.phaseAngle % 360) / 90) : -1;
      lastSignI = state.info ? signIndex(state.info.moonLon) : -1;
      canvas.setPointerCapture?.(e.pointerId);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!state.scrub || e.pointerId !== state.scrub.pid || !Aref) return;
      const curA = angleAt(e.clientX, e.clientY);
      let dA = curA - state.scrub.lastA;
      if (dA > Math.PI) dA -= Math.PI * 2;
      if (dA < -Math.PI) dA += Math.PI * 2;
      if (Math.abs(dA) < 0.002) return;
      state.scrub.lastA = curA;
      state.scrub.moved = true;
      // Turning counter-clockwise advances forward in time along the zodiac rim
      const deltaDays = (-dA / (Math.PI * 2)) * SYNODIC_DAYS;
      state.scrub.ms += deltaDays * DAY_MS;
      const next = setSkyMoment(new Date(state.scrub.ms), 'volvelle-scrub');
      state.scrub.ms = next.getTime();
      if (state.info) {
        const pq = Math.floor((state.info.phaseAngle % 360) / 90);
        const si = signIndex(state.info.moonLon);
        if (pq !== lastPhaseQ) {
          lastPhaseQ = pq;
          playBrassTick(0.75);
          navigator.vibrate?.(8);
        } else if (si !== lastSignI) {
          lastSignI = si;
          playBrassTick(0.35);
          navigator.vibrate?.(4);
        }
      }
    });
    const endScrub = (e) => {
      if (!state.scrub || e.pointerId !== state.scrub.pid) return;
      const moved = state.scrub.moved;
      state.scrub = null;
      if (!moved && state.tall) setTall(false);
      else if (moved) updateSheet(true);
    };
    canvas.addEventListener('pointerup', endScrub);
    canvas.addEventListener('pointercancel', endScrub);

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

      const { go, tilt } = liftStage(state.t);
      const topPad = W >= 760 ? 122 : 148;
      // clear of the card as it stands folded, however tall its words make it
      if (card.dataset.state === 'peek') state.pad = mix(state.pad || 200, card.offsetHeight + 12, 0.12);
      const bottomPad = Math.min(H * 0.46, state.pad || 200);
      const availH = Math.max(180, H - topPad - bottomPad);
      const targetR = Math.min(W * 0.385, availH * 0.385, 240);
      const targetCy = topPad + availH * 0.575;
      let drawnInfo = state.info;
      let starAz = state.skyAz;
      if (state.flight && state.info) {
        const smp = state.flight.sample(now);
        const byName = new Map(smp.bodies.map((b) => [b.name, b]));
        drawnInfo = {
          ...state.info,
          sunLon: byName.get('Sun')?.lon ?? state.info.sunLon,
          moonLon: byName.get('Moon')?.lon ?? state.info.moonLon,
          northNodeLon: byName.get('North Node')?.lon ?? state.info.northNodeLon,
          phaseAngle: smp.phaseAngle,
          lit: smp.lit,
        };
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
      drawVolvelle(g, { ...geom, info: drawnInfo, detail: 1, scrubActive: Boolean(state.scrub), reach: H, now: still() ? 0 : now });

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
