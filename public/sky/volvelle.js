// Lunar Volvelle: a flat engraved brass Moon dial resting on the reading table.
// Features a 12-sign zodiac rim, rotating 29.53-day lunar age plate locked to the Sun,
// live cratered Moon phase aperture, brass Dragon Hand (Mean Lunar Nodes), and spin-to-scrub time.
import {
  RAD, DAY_MS, SYNODIC_DAYS, SIGNS, HOUSES, norm, wrap, signIndex, formatDeg, houseOf,
  loadAstronomy, moonDetails,
} from './ephemeris.js?v=2';
import {
  ball, brassLinearGradient, brassRadialGradient, makeBrassTextures,
  drawRivet, drawEngravedTicks, moonGlobeCanvas, playBrassTick,
} from './brass.js?v=2';
import {
  LIFT_MS, clamp, smooth, mix, liftStage, starField, paintNight, paintStars, carryTable, restTable,
} from './look-up.js?v=1';
import {
  dateBar, dayKey, momentOf, longDay, shortDateTime, isReducedMotion,
  getSkyMoment, setSkyMoment, resetSkyMoment, onSkyMoment,
} from './sky-date.js?v=2';
import { loadNatal, chartFor, birthForm } from './natal.js?v=5';
import { buildTimeFlight } from './sky-cinema.js?v=2';

const WORLD_R = 0.95; // compact palm-sized flat dial (diameter 1.90 vs Astrolabe 2.60, Orrery 4.10)
const still = () => isReducedMotion();
const lonAngle = (lon) => Math.PI - norm(lon) * RAD; // 0° Aries at 9 o'clock, counter-clockwise (matches Astrolabe)

/** Draws the flat circular brass Lunar Volvelle centered at (cx, cy) with outer radius R. */
function drawVolvelle(g, { cx, cy, R, info, detail = 1, alpha = 1, scrubActive = false }) {
  if (R < 4 || alpha <= 0) return;
  g.save();
  g.globalAlpha = alpha;
  const tx = makeBrassTextures(g, cx, cy, Math.max(0.28, R / 210));
  const rimW = R * 0.14;
  const ageR = R * 0.77;
  const ageW = R * 0.13;
  const plateR = R * 0.69;
  const apR = R * 0.34;

  // Grounded soft directional shadow + tight contact AO rim matching the candle holder
  const cast = g.createRadialGradient(cx + R * 0.055, cy + R * 0.07, R * 0.45, cx + R * 0.055, cy + R * 0.07, R * 1.18);
  cast.addColorStop(0, 'rgba(6,4,10,.50)');
  cast.addColorStop(0.68, 'rgba(6,4,10,.26)');
  cast.addColorStop(1, 'rgba(6,4,10,0)');
  g.fillStyle = cast;
  g.beginPath();
  g.arc(cx + R * 0.055, cy + R * 0.07, R * 1.18, 0, Math.PI * 2);
  g.fill();
  const ao = g.createRadialGradient(cx, cy + R * 0.015, R * 0.84, cx, cy + R * 0.015, R * 1.07);
  ao.addColorStop(0, 'rgba(4,2,6,.72)');
  ao.addColorStop(0.7, 'rgba(4,2,6,.42)');
  ao.addColorStop(1, 'rgba(4,2,6,0)');
  g.fillStyle = ao;
  g.beginPath();
  g.arc(cx, cy + R * 0.015, R * 1.07, 0, Math.PI * 2);
  g.fill();

  // Outer brass bezel (stationary zodiac ring)
  g.beginPath();
  g.arc(cx, cy, R, 0, Math.PI * 2);
  g.fillStyle = brassLinearGradient(g, cx - R, cy - R, cx + R, cy + R);
  g.fill();
  tx((p) => { g.fillStyle = p; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fill(); });

  // Outer milled edge highlight & shadow
  g.strokeStyle = 'rgba(255,244,205,.65)';
  g.lineWidth = Math.max(1, R * 0.008);
  g.beginPath();
  g.arc(cx, cy, R * 0.992, 0, Math.PI * 2);
  g.stroke();
  g.strokeStyle = 'rgba(38,24,8,.85)';
  g.lineWidth = Math.max(1.2, R * 0.012);
  g.beginPath();
  g.arc(cx, cy, R * 0.96, 0, Math.PI * 2);
  g.stroke();

  // Inner well background
  const wellR = R - rimW;
  g.beginPath();
  g.arc(cx, cy, wellR, 0, Math.PI * 2);
  g.fillStyle = brassRadialGradient(g, cx, cy, wellR, 'plate');
  g.fill();

  // Zodiac divisions & degree ticks on outer bezel
  const zMid = R - rimW * 0.52;
  drawEngravedTicks(g, cx, cy, wellR, wellR + rimW * 0.24, 5, 30, Math.PI, 'rgba(42,24,8,.72)');
  drawEngravedTicks(g, cx, cy, R - rimW * 0.2, R - rimW * 0.03, 10, 30, Math.PI, 'rgba(42,24,8,.62)');
  g.strokeStyle = 'rgba(45,28,8,.82)';
  g.lineWidth = Math.max(0.8, R * 0.006);
  for (let i = 0; i < 12; i++) {
    const a = lonAngle(i * 30);
    g.beginPath();
    g.moveTo(cx + Math.cos(a) * wellR, cy + Math.sin(a) * wellR);
    g.lineTo(cx + Math.cos(a) * R * 0.96, cy + Math.sin(a) * R * 0.96);
    g.stroke();
    if (detail >= 0.5) {
      const m = lonAngle(i * 30 + 15);
      const x = cx + Math.cos(m) * zMid;
      const y = cy + Math.sin(m) * zMid;
      g.save();
      g.translate(x, y);
      let rot = m + Math.PI / 2;
      if (Math.cos(m) < 0 && detail > 0.7) {
        // Keep labels upright around the bottom half
      }
      if (rot > Math.PI / 2 && rot < (3 * Math.PI) / 2) rot += Math.PI;
      if (rot > Math.PI / 2 && rot < (3 * Math.PI) / 2) rot -= Math.PI;
      g.rotate(rot);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      if (R > 120) {
        g.font = `700 ${Math.max(8, R * 0.043)}px Georgia, serif`;
        g.fillStyle = '#261708';
        g.fillText(`${SIGNS[i].glyph} ${SIGNS[i].name.slice(0, 3).toUpperCase()}`, 0, 0);
      } else {
        g.font = `700 ${Math.max(7, R * 0.075)}px Georgia, serif`;
        g.fillStyle = '#261708';
        g.fillText(SIGNS[i].glyph, 0, 0);
      }
      g.restore();
    }
  }

  // Twelve brass bezel rivets at sign cusps
  for (let i = 0; i < 12; i++) {
    const a = lonAngle(i * 30);
    drawRivet(g, cx + Math.cos(a) * (R - rimW * 0.09), cy + Math.sin(a) * (R - rimW * 0.09), Math.max(1.2, R * 0.013));
  }

  const sunLon = info?.sunLon ?? 275;
  const moonLon = info?.moonLon ?? 15;
  const phaseAngle = info?.phaseAngle ?? norm(moonLon - sunLon);
  const nnLon = info?.northNodeLon ?? 350;
  const snLon = norm(nnLon + 180);
  const sunA = lonAngle(sunLon);
  const moonA = lonAngle(moonLon);

  // Rotating lunar age ring (0 = New aligns directly with the Sun's longitude!)
  g.beginPath();
  g.arc(cx, cy, ageR + ageW / 2, 0, Math.PI * 2);
  g.arc(cx, cy, ageR - ageW / 2, 0, Math.PI * 2, true);
  g.fillStyle = scrubActive
    ? brassLinearGradient(g, cx - ageR, cy - ageR, cx + ageR, cy + ageR, false)
    : brassLinearGradient(g, cx - ageR, cy - ageR, cx + ageR, cy + ageR, true);
  g.fill('evenodd');
  tx((p) => {
    g.fillStyle = p;
    g.beginPath();
    g.arc(cx, cy, ageR + ageW / 2, 0, Math.PI * 2);
    g.arc(cx, cy, ageR - ageW / 2, 0, Math.PI * 2, true);
    g.fill('evenodd');
  });
  g.strokeStyle = 'rgba(244,218,154,.48)';
  g.lineWidth = Math.max(0.8, R * 0.005);
  g.beginPath();
  g.arc(cx, cy, ageR + ageW / 2, 0, Math.PI * 2);
  g.stroke();
  g.beginPath();
  g.arc(cx, cy, ageR - ageW / 2, 0, Math.PI * 2);
  g.stroke();

  // Age tick marks (0..29 days, CCW from Sun pointer so Moon pointer reads exact lunar age!)
  for (let d = 0; d < 30; d++) {
    const a = sunA - (d / SYNODIC_DAYS) * Math.PI * 2;
    const major = d === 0 || d === 7 || d === 15 || d === 22;
    const r0 = ageR + ageW * (major ? 0.45 : 0.25);
    const r1 = ageR - ageW * (major ? 0.15 : -0.02);
    g.strokeStyle = major ? '#f6e1ae' : 'rgba(244,224,174,.52)';
    g.lineWidth = major ? Math.max(1.2, R * 0.009) : Math.max(0.6, R * 0.004);
    g.beginPath();
    g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    g.stroke();
    if (R > 110 && (d === 0 || d === 4 || d === 7 || d === 11 || d === 15 || d === 19 || d === 22 || d === 26)) {
      const label = d === 0 ? 'NEW' : d === 15 ? 'FULL' : String(d);
      const lx = cx + Math.cos(a) * (ageR - ageW * 0.05);
      const ly = cy + Math.sin(a) * (ageR - ageW * 0.05);
      g.save();
      g.translate(lx, ly);
      let rot = a + Math.PI / 2;
      if (rot > Math.PI / 2 && rot < (3 * Math.PI) / 2) rot += Math.PI;
      if (rot > Math.PI / 2 && rot < (3 * Math.PI) / 2) rot -= Math.PI;
      g.rotate(rot);
      g.font = `700 ${Math.max(7, R * 0.036)}px Georgia, serif`;
      g.fillStyle = d === 0 || d === 15 ? '#fff2cc' : 'rgba(244,228,190,.88)';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(label, 0, 0);
      g.restore();
    }
  }

  // Dark inner dial plate with eclipse-zone arcs around the Lunar Nodes
  g.beginPath();
  g.arc(cx, cy, plateR, 0, Math.PI * 2);
  g.fillStyle = brassRadialGradient(g, cx, cy, plateR, 'dark');
  g.fill();

  // Concentric engraved starlight rings inside plate
  g.strokeStyle = 'rgba(218,186,120,.22)';
  g.lineWidth = Math.max(0.7, R * 0.004);
  for (const frac of [0.88, 0.72, 0.56]) {
    g.beginPath();
    g.arc(cx, cy, plateR * frac, 0, Math.PI * 2);
    g.stroke();
  }

  // Subtle stippled ±17° eclipse-season arcs around North & South Nodes
  for (const nodeLon of [nnLon, snLon]) {
    const a = lonAngle(nodeLon);
    g.strokeStyle = 'rgba(224,139,111,.42)';
    g.lineWidth = Math.max(3, R * 0.036);
    g.beginPath();
    g.arc(cx, cy, plateR * 0.89, a - 17 * RAD, a + 17 * RAD);
    g.stroke();
    g.strokeStyle = 'rgba(246,196,138,.65)';
    g.lineWidth = Math.max(0.8, R * 0.006);
    g.setLineDash([3, 3]);
    g.beginPath();
    g.arc(cx, cy, plateR * 0.89, a - 17 * RAD, a + 17 * RAD);
    g.stroke();
    g.setLineDash([]);
  }

  // Brass Dragon Hand (North Node head ↔ South Node curled tail)
  const nnA = lonAngle(nnLon);
  const snA = lonAngle(snLon);
  const handR = plateR * 0.96;
  g.save();
  g.strokeStyle = 'rgba(0,0,0,.45)';
  g.lineWidth = Math.max(2.5, R * 0.028);
  g.beginPath();
  g.moveTo(cx + Math.cos(snA) * handR * 0.95, cy + Math.sin(snA) * handR * 0.95 + 2);
  g.lineTo(cx + Math.cos(nnA) * handR, cy + Math.sin(nnA) * handR + 2);
  g.stroke();
  g.strokeStyle = brassLinearGradient(g, cx + Math.cos(snA) * handR, cy + Math.sin(snA) * handR, cx + Math.cos(nnA) * handR, cy + Math.sin(nnA) * handR);
  g.lineWidth = Math.max(2, R * 0.02);
  g.beginPath();
  g.moveTo(cx + Math.cos(snA) * handR * 0.93, cy + Math.sin(snA) * handR * 0.93);
  g.lineTo(cx + Math.cos(nnA) * handR * 0.98, cy + Math.sin(nnA) * handR * 0.98);
  g.stroke();
  // Dragon head (North Node spear)
  g.save();
  g.translate(cx + Math.cos(nnA) * handR, cy + Math.sin(nnA) * handR);
  g.rotate(nnA);
  g.fillStyle = '#e8c882';
  g.strokeStyle = '#3b280e';
  g.lineWidth = Math.max(0.7, R * 0.005);
  const hd = R * 0.048;
  g.beginPath();
  g.moveTo(hd * 1.15, 0);
  g.lineTo(-hd * 0.6, -hd * 0.52);
  g.lineTo(-hd * 0.25, 0);
  g.lineTo(-hd * 0.6, hd * 0.52);
  g.closePath();
  g.fill();
  g.stroke();
  g.restore();
  // Dragon tail (South Node crescent)
  g.save();
  g.translate(cx + Math.cos(snA) * handR * 0.93, cy + Math.sin(snA) * handR * 0.93);
  g.rotate(snA);
  g.strokeStyle = '#c8ae78';
  g.lineWidth = Math.max(1.2, R * 0.012);
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(R * 0.036, -R * 0.024);
  g.moveTo(0, 0);
  g.lineTo(R * 0.036, R * 0.024);
  g.stroke();
  g.restore();
  g.restore();

  // Central beveled Moon phase aperture
  g.beginPath();
  g.arc(cx, cy, apR + R * 0.042, 0, Math.PI * 2);
  g.fillStyle = brassLinearGradient(g, cx - apR, cy - apR, cx + apR, cy + apR);
  g.fill();
  g.beginPath();
  g.arc(cx, cy, apR + R * 0.012, 0, Math.PI * 2);
  g.fillStyle = '#070914';
  g.fill();

  const moonSize = R > 120 ? 256 : 128;
  const disc = moonGlobeCanvas(moonSize, phaseAngle, 0.2);
  g.save();
  g.beginPath();
  g.arc(cx, cy, apR, 0, Math.PI * 2);
  g.clip();
  g.drawImage(disc, cx - apR, cy - apR, apR * 2, apR * 2);
  // Subtle glass dome sheen
  const sheen = g.createRadialGradient(cx - apR * 0.35, cy - apR * 0.38, 1, cx - apR * 0.1, cy - apR * 0.1, apR * 1.15);
  sheen.addColorStop(0, 'rgba(255,255,255,.18)');
  sheen.addColorStop(0.55, 'rgba(255,255,255,0)');
  sheen.addColorStop(1, 'rgba(6,8,20,.38)');
  g.fillStyle = sheen;
  g.fillRect(cx - apR, cy - apR, apR * 2, apR * 2);
  g.restore();

  // Engraved degree markers around the aperture bezel
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    drawRivet(g, cx + Math.cos(a) * (apR + R * 0.027), cy + Math.sin(a) * (apR + R * 0.027), Math.max(1, R * 0.008));
  }

  // Sun pointer arm (extends from aperture bezel to outer zodiac ring)
  const drawPointer = (angle, len, colour, glyph, sizeFactor) => {
    const px = cx + Math.cos(angle) * len;
    const py = cy + Math.sin(angle) * len;
    const bx = cx + Math.cos(angle) * (apR + R * 0.042);
    const by = cy + Math.sin(angle) * (apR + R * 0.042);
    g.save();
    g.strokeStyle = 'rgba(0,0,0,.55)';
    g.lineWidth = Math.max(2, R * 0.022);
    g.beginPath();
    g.moveTo(bx, by + 1.5);
    g.lineTo(px, py + 1.5);
    g.stroke();
    g.strokeStyle = colour;
    g.lineWidth = Math.max(1.4, R * 0.015);
    g.beginPath();
    g.moveTo(bx, by);
    g.lineTo(px, py);
    g.stroke();
    // Tip badge
    const tipR = Math.max(5.5, R * sizeFactor);
    const badgeX = cx + Math.cos(angle) * (wellR - tipR * 0.45);
    const badgeY = cy + Math.sin(angle) * (wellR - tipR * 0.45);
    ball(g, badgeX, badgeY, tipR, '#ffffff', colour, '#3a2a12');
    if (R > 95) {
      g.font = `700 ${Math.max(9, tipR * 1.15)}px Georgia, serif`;
      g.fillStyle = '#1b1208';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(glyph, badgeX, badgeY + 0.5);
    }
    // Outer notch arrow pointing straight onto the zodiac scale
    const ox = cx + Math.cos(angle) * (wellR + rimW * 0.06);
    const oy = cy + Math.sin(angle) * (wellR + rimW * 0.06);
    g.fillStyle = colour;
    g.beginPath();
    g.moveTo(ox, oy);
    g.lineTo(ox - Math.cos(angle - 0.35) * R * 0.04, oy - Math.sin(angle - 0.35) * R * 0.04);
    g.lineTo(ox - Math.cos(angle + 0.35) * R * 0.04, oy - Math.sin(angle + 0.35) * R * 0.04);
    g.closePath();
    g.fill();
    g.restore();
  };

  drawPointer(sunA, wellR, '#f6c85f', '☉', 0.056);
  drawPointer(moonA, wellR, '#e3e8f4', '☽', 0.058);

  // Subtle scrub ring cue in close-up
  if (R > 120) {
    g.save();
    g.font = `600 ${Math.max(9, R * 0.033)}px Inter, system-ui, sans-serif`;
    g.fillStyle = 'rgba(244,228,190,.68)';
    g.textAlign = 'center';
    g.fillText(scrubActive ? 'TURNING TIME' : 'DRAG DIAL TO TURN', cx, cy + apR + R * 0.12);
    g.restore();
  }

  g.restore();
}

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
      t: 0, start: performance.now(), dir: 1, length: still() ? 0 : LIFT_MS * 0.72,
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
      put('.meaning-context', 'A volvelle is a paper or brass wheel calculator developed across medieval Islamic and European astronomy to track lunar age, phases and eclipse nodes by turning concentric discs. The Dragon Hand points from the North Node to the South Node, where the Moon’s path crosses the Sun’s. The dates and phases above are calculated; the mood notes are modern reflection.');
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
        mkBtn('Add birth details', () => {
          if (el.querySelector('.sky-birth')) return;
          setTall(false);
          birthForm(el, {
            record: null,
            onSave: () => updateSheet(true),
            onForget: () => updateSheet(true),
          });
        });
      }
      mkBtn('Open Astrolabe', () => {
        close();
        setTimeout(() => window.__MM_ASTROLABE__?.open?.('sky'), 260);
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
      const topPad = W >= 760 ? 96 : 148;
      const bottomPad = 178;
      const availH = Math.max(180, H - topPad - bottomPad);
      const targetR = Math.min(W * 0.44, availH * 0.48, 250);
      const targetCx = W / 2;
      const targetCy = topPad + availH / 2;
      const geom = {
        cx: mix(from.cx, targetCx, go),
        cy: mix(from.cy, targetCy, go),
        R: from.R * (targetR / Math.max(12, from.R)) ** go,
      };
      lastGeom = geom;

      if (deck && box && !still()) carryTable(deck, box, { x: from.cx, y: from.cy }, { x: geom.cx, y: geom.cy }, geom.R / Math.max(12, from.R));

      g.clearRect(0, 0, W, H);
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
      if (tilt > 0.01) {
        g.save();
        g.globalAlpha = tilt;
        const bg = g.createRadialGradient(W / 2, targetCy, targetR * 0.2, W / 2, targetCy, Math.max(W, H) * 0.85);
        bg.addColorStop(0, '#181424');
        bg.addColorStop(0.55, '#0b0c18');
        bg.addColorStop(1, '#05060d');
        g.fillStyle = bg;
        g.fillRect(0, 0, W, H);
        paintStars(g, stars, (a, elv) => {
          const x = W / 2 + ((a % 360) - 180) * (W / 180);
          const y = H * 0.9 - (elv + 10) * (H / 95);
          return x >= -5 && x <= W + 5 && y >= -5 && y <= H + 5 ? { x, y } : null;
        }, starAz, now, still());
        g.restore();
      }
      drawVolvelle(g, { ...geom, info: drawnInfo, detail: smooth((state.t - 0.35) / 0.65), scrubActive: Boolean(state.scrub) });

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
