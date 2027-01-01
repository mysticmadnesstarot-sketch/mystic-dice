// Clockwork for the pocket instruments: cut brass gears, a watch case with its crown and bow, and a chain.
// Shared by the moon dial and the astrolabe, so both look like they came off one watchmaker's bench.
import { ball, brassLinearGradient, makeBrassTextures, drawRivet } from './brass.js?v=144';
import { smooth, mix, skyCamera, paintNight, paintStars, paintCloth, carryTable } from './look-up.js?v=143';

const TAU = Math.PI * 2;
const TONES = {
  brass: ['#f3d695', '#bd9350', '#6d4c22', '#2f1f0c'],
  copper: ['#eab48a', '#ad6c42', '#653719', '#2b1509'],
  steel: ['#c9cdd6', '#838995', '#474c57', '#1c1f26'],
};
const cut = new Map();
/** One gear, cut once and then only turned. The light on it stays put: it is laid on after turning. */
function gearCut(r, teeth, tone, spokes) {
  const key = `${Math.round(r)}:${teeth}:${tone}:${spokes}`;
  if (cut.has(key)) return cut.get(key);
  const S = 2, half = Math.ceil(r * 1.08 + 3), c = document.createElement('canvas');
  c.width = c.height = half * 2 * S;
  const g = c.getContext('2d'), [light, mid, dark, line] = TONES[tone];
  g.scale(S, S); g.translate(half, half);
  const root = r * (1 - 1.9 / Math.max(9, teeth)), step = TAU / teeth, rim = root * (spokes ? 0.80 : 0);
  g.beginPath();
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    g.lineTo(Math.cos(a - step * 0.30) * root, Math.sin(a - step * 0.30) * root);
    g.lineTo(Math.cos(a - step * 0.15) * r, Math.sin(a - step * 0.15) * r);
    g.lineTo(Math.cos(a + step * 0.15) * r, Math.sin(a + step * 0.15) * r);
    g.lineTo(Math.cos(a + step * 0.30) * root, Math.sin(a + step * 0.30) * root);
  }
  g.closePath();
  // the windows between the spokes
  const hub = r * 0.27;
  for (let i = 0; i < spokes; i++) {
    const a0 = (i / spokes) * TAU, a1 = ((i + 1) / spokes) * TAU, o = 0.10 * r / rim, n = 0.10 * r / hub;
    g.moveTo(Math.cos(a0 + o) * rim, Math.sin(a0 + o) * rim);
    g.arc(0, 0, rim, a0 + o, a1 - o);
    g.lineTo(Math.cos(a1 - n) * hub, Math.sin(a1 - n) * hub);
    g.arc(0, 0, hub, a1 - n, a0 + n, true);
    g.closePath();
  }
  const f = g.createRadialGradient(0, 0, r * 0.1, 0, 0, r);
  f.addColorStop(0, mid); f.addColorStop(0.7, mid); f.addColorStop(0.86, light); f.addColorStop(1, dark);
  g.fillStyle = f; g.fill('evenodd');
  g.save(); g.clip('evenodd');
  const tx = makeBrassTextures(g, 0, 0, Math.max(0.35, r / 90));
  tx((p) => { g.fillStyle = p; g.fillRect(-r * 1.1, -r * 1.1, r * 2.2, r * 2.2); });
  g.strokeStyle = 'rgba(40,24,8,.35)'; g.lineWidth = Math.max(0.5, r * 0.012);
  for (const q of [0.92, 0.87]) { g.beginPath(); g.arc(0, 0, root * q, 0, TAU); g.stroke(); }
  g.restore();
  g.strokeStyle = line; g.lineWidth = Math.max(0.6, r * 0.018); g.stroke();
  const out = { c, half };
  if (cut.size > 60) cut.delete(cut.keys().next().value);
  cut.set(key, out);
  return out;
}

export function drawGear(g, x, y, r, { teeth = 24, angle = 0, tone = 'brass', spokes = 5, jewel = true, shadow = true } = {}) {
  if (r < 2) return;
  const { c, half } = gearCut(r, teeth, tone, spokes);
  if (shadow) {
    g.fillStyle = 'rgba(0,0,0,.38)';
    g.beginPath(); g.arc(x + r * 0.05, y + r * 0.10, r * 1.02, 0, TAU); g.fill();
  }
  g.save(); g.translate(x, y); g.rotate(angle); g.drawImage(c, -half, -half, half * 2, half * 2); g.restore();
  // light from the upper left, over the turning teeth
  g.save(); g.globalCompositeOperation = 'soft-light';
  const s = g.createLinearGradient(x - r, y - r, x + r, y + r);
  s.addColorStop(0, 'rgba(255,248,224,.75)'); s.addColorStop(0.5, 'rgba(255,248,224,0)'); s.addColorStop(1, 'rgba(0,0,0,.65)');
  g.fillStyle = s; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.restore();
  if (jewel) { drawRivet(g, x, y, Math.max(1.2, r * 0.15)); ball(g, x, y, Math.max(0.7, r * 0.075), '#ffb3b8', '#a81f34', '#3f0711'); }
}

/** Wheels that mesh: each turns against the one before it, by its count of teeth. `turn` is the first wheel's angle. */
export function drawTrain(g, cx, cy, R, wheels, turn) {
  let last = null;
  const laid = wheels.map((w) => {
    const x = cx + w.x * R, y = cy + w.y * R, r = w.r * R;
    let angle = w.free ? turn * w.free : turn;
    if (last && !w.free) {
      const way = Math.atan2(y - last.y, x - last.x), half = Math.PI / w.teeth;
      angle = way + Math.PI + half - (last.angle - way) * (last.teeth / w.teeth);
    }
    const it = { ...w, x, y, r, angle };
    if (!w.free) last = it;
    return it;
  });
  for (const w of [...laid].sort((a, b) => (a.z || 0) - (b.z || 0))) drawGear(g, w.x, w.y, w.r, w);
}

/** The balance wheel, swinging back and forth: the beat of the watch. */
export function drawBalance(g, x, y, r, swing) {
  g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(x + r * 0.05, y + r * 0.09, r, 0, TAU); g.fill();
  g.save(); g.translate(x, y); g.rotate(swing);
  g.strokeStyle = '#d6ab63'; g.lineWidth = Math.max(1, r * 0.16); g.beginPath(); g.arc(0, 0, r * 0.88, 0, TAU); g.stroke();
  g.strokeStyle = 'rgba(54,34,12,.8)'; g.lineWidth = Math.max(0.5, r * 0.03);
  for (const q of [0.96, 0.80]) { g.beginPath(); g.arc(0, 0, r * q, 0, TAU); g.stroke(); }
  g.strokeStyle = '#c89a52'; g.lineWidth = Math.max(0.8, r * 0.12); g.beginPath(); g.moveTo(-r * 0.86, 0); g.lineTo(r * 0.86, 0); g.stroke();
  for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + 0.2; drawRivet(g, Math.cos(a) * r * 0.98, Math.sin(a) * r * 0.98, Math.max(0.7, r * 0.07)); }
  // the hairspring, breathing with it
  g.strokeStyle = '#7f93c4'; g.lineWidth = Math.max(0.5, r * 0.03); g.beginPath();
  for (let i = 0; i <= 90; i++) { const k = i / 90, a = k * TAU * 3.2 - swing * k * 1.1, q = r * (0.10 + 0.50 * k); g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
  g.stroke(); g.restore();
  ball(g, x, y, Math.max(0.9, r * 0.10), '#ffb3b8', '#a81f34', '#3f0711');
}

function link(g, x, y, a, len, w, flat) {
  g.save(); g.translate(x, y); g.rotate(a);
  const draw = (colour, lw) => { g.strokeStyle = colour; g.lineWidth = lw; g.beginPath(); g.ellipse(0, 0, len / 2, flat ? w * 0.16 : w / 2, 0, 0, TAU); g.stroke(); };
  draw('rgba(24,13,4,.9)', w * 0.42); draw('#a77c3e', w * 0.28);
  g.strokeStyle = 'rgba(255,238,190,.85)'; g.lineWidth = w * 0.09; g.beginPath(); g.ellipse(0, 0, len / 2, flat ? w * 0.16 : w / 2, 0, Math.PI * 1.05, Math.PI * 1.8); g.stroke();
  g.restore();
}
/** Links laid along a path. `at(k)` gives the point k of the way along it, 0 to 1. */
export function drawChain(g, at, size) {
  const pts = []; let last = at(0), run = 0; pts.push(last);
  for (let i = 1; i <= 400; i++) {
    const p = at(i / 400); run += Math.hypot(p.x - last.x, p.y - last.y); last = p;
    if (run >= size * 0.74) { pts.push(p); run = 0; }
  }
  const seg = pts.slice(1).map((p, i) => ({ x: (p.x + pts[i].x) / 2, y: (p.y + pts[i].y) / 2, a: Math.atan2(p.y - pts[i].y, p.x - pts[i].x), flat: i % 2 === 1 }));
  for (const s of seg.filter((q) => q.flat)) link(g, s.x, s.y, s.a, size * 1.02, size * 0.62, true);
  for (const s of seg.filter((q) => !q.flat)) link(g, s.x, s.y, s.a, size * 1.02, size * 0.62, false);
}

/**
 * The case around a dial of radius R: a milled edge, a winding crown and the bow the chain hangs from.
 * hang: 0 lying on the cloth, with its chain trailing off beside it; 1 held up by it.
 */
export function drawCase(g, cx, cy, R, { hang = 0, reach = R * 4, wind = 0 } = {}) {
  const C = R * 1.13, top = cy - C, neck = R * 0.10, crownW = R * 0.125, crownY = top - R * 0.135, bow = R * 0.185, bowY = crownY - R * 0.07;
  // chain first, so it runs out from behind the bow
  const size = Math.max(5, R * 0.155), y0 = bowY - bow * 0.92;
  drawChain(g, (k) => {
    const up = { x: cx, y: y0 - k * reach };
    const lay = { x: cx + R * (0.02 + 1.95 * k * k * 0.9 + 0.35 * Math.sin(k * 3.1)), y: y0 - R * (0.30 * Math.sin(k * 3.0) - 0.95 * k * k) };
    return { x: mix(lay.x, up.x, hang), y: mix(lay.y, up.y, hang) };
  }, size);
  // bow
  const ring = (colour, w) => { g.strokeStyle = colour; g.lineWidth = w; g.beginPath(); g.ellipse(cx, bowY, bow * 0.98, bow, 0, 0, TAU); g.stroke(); };
  ring('rgba(22,12,4,.92)', R * 0.074); ring(brassLinearGradient(g, cx - bow, bowY - bow, cx + bow, bowY + bow), R * 0.052);
  g.strokeStyle = 'rgba(255,242,204,.75)'; g.lineWidth = R * 0.012; g.beginPath(); g.ellipse(cx, bowY, bow * 0.98, bow, 0, Math.PI * 1.05, Math.PI * 1.75); g.stroke();
  // neck and crown
  g.fillStyle = brassLinearGradient(g, cx - neck, 0, cx + neck, 0, true); g.fillRect(cx - neck, crownY, neck * 2, R * 0.16);
  g.save(); g.beginPath(); g.roundRect(cx - crownW, crownY - R * 0.052, crownW * 2, R * 0.115, R * 0.03);
  g.fillStyle = brassLinearGradient(g, cx - crownW, 0, cx + crownW, 0); g.fill(); g.strokeStyle = 'rgba(30,17,5,.9)'; g.lineWidth = Math.max(0.7, R * 0.009); g.stroke(); g.clip();
  for (let i = -8; i <= 8; i++) { const a = (i / 8) * 1.35 + ((wind * 3) % 0.169), x = cx + Math.sin(a) * crownW; g.strokeStyle = 'rgba(38,22,7,.62)'; g.lineWidth = Math.max(0.6, R * 0.011 * Math.cos(a)); g.beginPath(); g.moveTo(x, crownY - R * 0.06); g.lineTo(x, crownY + R * 0.07); g.stroke(); }
  g.restore();
  // the case band: older and darker than the dial, with a coin edge
  g.beginPath(); g.arc(cx, cy, C, 0, TAU); g.fillStyle = brassLinearGradient(g, cx - C, cy - C, cx + C, cy + C, true); g.fill();
  const n = Math.max(60, Math.round(R * 0.9)), inner = R * 1.075;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, lit = 0.5 - 0.5 * Math.cos(a - Math.PI * 1.25 + Math.PI);
    g.strokeStyle = i % 2 ? `rgba(20,11,3,${0.55})` : `rgba(255,232,180,${0.10 + 0.50 * lit})`; g.lineWidth = Math.max(0.6, (C * TAU) / n * 0.52);
    g.beginPath(); g.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner); g.lineTo(cx + Math.cos(a) * C * 0.992, cy + Math.sin(a) * C * 0.992); g.stroke();
  }
  // a polished bezel rolls down to the dial
  const lip = g.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
  ['#fbe7b4', '#b68b48', '#5e421c', '#c79b57', '#f0d293'].forEach((c, i) => lip.addColorStop(i / 4, c));
  g.strokeStyle = lip; g.lineWidth = R * 0.066; g.beginPath(); g.arc(cx, cy, R * 1.037, 0, TAU); g.stroke();
  g.strokeStyle = 'rgba(24,13,3,.85)'; g.lineWidth = Math.max(0.8, R * 0.010);
  for (const q of [1.072, 1.003]) { g.beginPath(); g.arc(cx, cy, R * q, 0, TAU); g.stroke(); }
  g.strokeStyle = 'rgba(255,248,222,.8)'; g.lineWidth = Math.max(0.7, R * 0.010); g.beginPath(); g.arc(cx, cy, R * 1.047, Math.PI * 1.02, Math.PI * 1.62); g.stroke();
  // verdigris where the damp got in
  for (const [a, s, o] of [[2.35, 0.20, 0.34], [0.52, 0.13, 0.26], [4.02, 0.10, 0.2]]) { g.strokeStyle = `rgba(78,142,122,${o})`; g.lineWidth = R * 0.022; g.lineCap = 'round'; g.beginPath(); g.arc(cx, cy, R * 1.075, a, a + s); g.stroke(); }
  g.lineCap = 'butt';
}

/** The glass over the dial: a soft window of light, and a dark edge. */
export function drawGlass(g, cx, cy, R, strength = 1) {
  g.save(); g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.clip();
  const v = g.createRadialGradient(cx, cy, R * 0.72, cx, cy, R); v.addColorStop(0, 'rgba(10,5,0,0)'); v.addColorStop(1, 'rgba(10,5,0,.42)');
  g.fillStyle = v; g.fillRect(cx - R, cy - R, R * 2, R * 2);
  g.globalAlpha *= strength;
  const s = g.createLinearGradient(cx - R * 0.8, cy - R, cx - R * 0.1, cy + R * 0.1); s.addColorStop(0, 'rgba(255,255,255,.22)'); s.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = s; g.beginPath(); g.ellipse(cx - R * 0.26, cy - R * 0.40, R * 0.74, R * 0.44, -0.62, 0, TAU); g.fill();
  g.restore();
}

/**
 * Picking an instrument up. It rises off the cloth toward you on its chain while the table drops away and the view
 * tips back to the night, the way the orrery does. Paints everything behind the instrument and says where it now is.
 */
export function liftWatch(g, { W, H, from, to, go, tilt, now, stars, az = 0, still = false, deck = null, box = null }) {
  const pitch = 17 * Math.PI / 180, { far, settled, horizon } = skyCamera(W, H, pitch, tilt);
  g.clearRect(0, 0, W, H);
  // its place on the table slides down and out of view under it
  if (deck && box && !still) carryTable(deck, box, { x: from.cx, y: from.cy }, { x: from.cx, y: mix(from.cy, H * 1.35, tilt) }, 1 + 0.5 * go + 0.5 * tilt);
  if (horizon > 0) {
    g.save(); g.beginPath(); g.rect(0, 0, W, horizon); g.clip();
    paintNight(g, W, H, horizon);
    g.translate(0, horizon - settled);
    paintStars(g, stars, far, az, now, still);
    g.restore();
  }
  paintCloth(g, W, H, horizon, tilt);
  const up = Math.sin(Math.min(1, go) * Math.PI) * H * 0.02;
  return { cx: mix(from.cx, to.cx, go), cy: mix(from.cy, to.cy, go) - up, R: from.R * (to.R / Math.max(12, from.R)) ** go, hang: smooth((go - 0.25) / 0.6), swing: still ? 0 : Math.sin(now / 900) * 0.012 * go + (1 - go) * go * 0.10 };
}
