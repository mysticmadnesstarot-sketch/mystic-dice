// Shared aged-brass surface textures, planetary spheres, cratered Moon aperture, and soft detent click.
// Used by the Orrery, Lunar Volvelle, and Brass Astrolabe so every instrument looks forged in one workshop.
import { clamp, smooth } from './look-up.js?v=177';

let grain = null;
export function grainTile() {
  if (grain) return grain;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  x.fillStyle = '#808080';
  x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    x.strokeStyle = rnd() < 0.5 ? `rgba(255,255,255,${0.14 + rnd() * 0.34})` : `rgba(0,0,0,${0.14 + rnd() * 0.34})`;
    x.lineWidth = 0.6 + rnd();
    const px = rnd() * 256, py = rnd() * 256;
    x.beginPath();
    x.moveTo(px, py);
    x.lineTo(px + 8 + rnd() * 30, py + (rnd() - 0.5) * 3);
    x.stroke();
  }
  for (let i = 0; i < 420; i++) {
    const px = rnd() * 256, py = rnd() * 256, r = 0.6 + rnd() * rnd() * 5;
    x.fillStyle = `rgba(0,0,0,${0.18 + rnd() * 0.3})`;
    x.beginPath();
    x.arc(px, py, r, 0, Math.PI * 2);
    x.fill();
    x.fillStyle = 'rgba(255,255,255,.25)';
    x.beginPath();
    x.arc(px - r * 0.3, py + r * 0.5, r * 0.55, 0, Math.PI * 2);
    x.fill();
  }
  return (grain = c);
}

let wear = null;
export function wearTile() {
  if (wear) return wear;
  const c = document.createElement('canvas');
  c.width = c.height = 384;
  const x = c.getContext('2d');
  let seed = 29;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  x.lineCap = 'round';
  for (let i = 0; i < 260; i++) {
    const px = rnd() * 384, py = rnd() * 384, a = rnd() * Math.PI, len = 6 + rnd() * rnd() * 90, bend = (rnd() - 0.5) * 8;
    x.strokeStyle = rnd() < 0.6 ? `rgba(255,248,226,${0.18 + rnd() * 0.5})` : `rgba(30,16,4,${0.2 + rnd() * 0.45})`;
    x.lineWidth = 0.35 + rnd() * 0.7;
    x.beginPath();
    x.moveTo(px, py);
    x.quadraticCurveTo(px + Math.cos(a) * len / 2 + bend, py + Math.sin(a) * len / 2 - bend, px + Math.cos(a) * len, py + Math.sin(a) * len);
    x.stroke();
  }
  for (let i = 0; i < 1100; i++) {
    x.fillStyle = rnd() < 0.5 ? `rgba(255,244,214,${0.15 + rnd() * 0.45})` : `rgba(34,20,6,${0.2 + rnd() * 0.5})`;
    x.beginPath();
    x.arc(rnd() * 384, rnd() * 384, 0.3 + rnd() ** 4 * 2.4, 0, Math.PI * 2);
    x.fill();
  }
  return (wear = c);
}

export function ball(g, x, y, r, light, mid, dark) {
  const f = g.createRadialGradient(x - r * 0.38, y - r * 0.42, r * 0.08, x, y, Math.max(0.5, r));
  f.addColorStop(0, light);
  f.addColorStop(0.45, mid);
  f.addColorStop(1, dark);
  g.fillStyle = f;
  g.beginPath();
  g.arc(x, y, Math.max(0.5, r), 0, Math.PI * 2);
  g.fill();
}

export function brassLinearGradient(g, x0, y0, x1, y1, dark = false) {
  const f = g.createLinearGradient(x0, y0, x1, y1);
  const stops = dark
    ? ['#3d2b15', '#7e6033', '#4f391b', '#6d5129', '#2b1e0d']
    : ['#6e5129', '#f1d79a', '#a98449', '#e4c27e', '#5a4020'];
  stops.forEach((c, i) => f.addColorStop(i / (stops.length - 1), c));
  return f;
}

export function silverBrassGradient(g, x0, y0, x1, y1) {
  const f = g.createLinearGradient(x0, y0, x1, y1);
  ['#4e5058', '#d7dce8', '#8b91a1', '#cfd4df', '#44464f'].forEach((c, i) => f.addColorStop(i / 4, c));
  return f;
}

export function brassRadialGradient(g, cx, cy, r, tone = 'dark') {
  const f = g.createRadialGradient(cx - r * 0.25, cy - r * 0.28, r * 0.05, cx, cy, r);
  if (tone === 'bright') {
    f.addColorStop(0, '#f3d99c');
    f.addColorStop(0.55, '#b89050');
    f.addColorStop(1, '#583f1d');
  } else if (tone === 'plate') {
    f.addColorStop(0, '#2a221c');
    f.addColorStop(0.6, '#1a1512');
    f.addColorStop(1, '#100d0b');
  } else {
    f.addColorStop(0, '#3a2c1c');
    f.addColorStop(0.65, '#241a11');
    f.addColorStop(1, '#130d08');
  }
  return f;
}

export function makeBrassTextures(g, cx, cy, scale = 1) {
  const worked = g.createPattern(grainTile(), 'repeat');
  worked?.setTransform(new DOMMatrix().translate(cx, cy).scale(Math.max(0.3, scale)));
  const worn = g.createPattern(wearTile(), 'repeat');
  worn?.setTransform(new DOMMatrix().translate(cx, cy).scale(Math.max(0.35, scale * 0.87)));
  return (draw) => {
    g.save();
    const prevAlpha = g.globalAlpha;
    if (worked) {
      g.globalCompositeOperation = 'overlay';
      g.globalAlpha = prevAlpha * 0.36;
      draw(worked);
      g.globalCompositeOperation = 'soft-light';
      g.globalAlpha = prevAlpha * 0.22;
      draw(worked);
    }
    if (worn) {
      g.globalCompositeOperation = 'source-over';
      g.globalAlpha = prevAlpha * 0.38;
      draw(worn);
    }
    g.restore();
  };
}

export function paintBrassFill(g, pathFn, cx, cy, scale = 1) {
  pathFn();
  g.fill();
  g.save();
  pathFn();
  g.clip();
  const tx = makeBrassTextures(g, cx, cy, scale);
  tx((p) => {
    g.fillStyle = p;
    g.fillRect(cx - 1200, cy - 1200, 2400, 2400);
  });
  g.restore();
}

export function drawRivet(g, x, y, r) {
  ball(g, x, y, r, '#fff3cc', '#b88f4e', '#3c2a12');
}

export function drawEngravedTicks(g, cx, cy, rInner, rOuter, stepDeg = 5, majorEvery = 30, offsetRad = 0, stroke = 'rgba(42,26,9,.72)') {
  g.save();
  g.strokeStyle = stroke;
  for (let d = 0; d < 360; d += stepDeg) {
    const a = offsetRad + (d * Math.PI) / 180;
    const isMajor = d % majorEvery === 0;
    const isMid = !isMajor && d % (stepDeg * 2) === 0;
    const r0 = isMajor ? rInner : isMid ? rInner + (rOuter - rInner) * 0.25 : rInner + (rOuter - rInner) * 0.5;
    g.lineWidth = isMajor ? 1.5 : 0.9;
    g.beginPath();
    g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    g.lineTo(cx + Math.cos(a) * rOuter, cy + Math.sin(a) * rOuter);
    g.stroke();
  }
  g.restore();
}

// Near-side procedural cratered Moon disc (matching public/ritual/moon.js), cached by 2° bucket.
const SEAS = [
  [-0.3, 0.52, 0.32, 0.28], [0.28, 0.44, 0.19, 0.17], [0.46, 0.14, 0.24, 0.17], [0.8, 0.28, 0.08, 0.11],
  [0.74, -0.08, 0.12, 0.19], [0.53, -0.26, 0.1, 0.1], [-0.68, 0.22, 0.2, 0.42], [-0.45, 0.02, 0.24, 0.18],
  [-0.22, -0.34, 0.2, 0.17], [-0.6, -0.4, 0.11, 0.11], [0.05, 0.05, 0.1, 0.08],
];
const CRATERS = [
  [-0.12, -0.68, 0.05, 0.55], [-0.33, 0.17, 0.045, 0.2], [-0.6, 0.14, 0.03, 0.13], [-0.67, 0.4, 0.025, 0.06],
];
const baseMoonMap = new Map();
function baseMoonPixels(n) {
  if (baseMoonMap.has(n)) return baseMoonMap.get(n);
  const c = document.createElement('canvas');
  c.width = c.height = n;
  const g = c.getContext('2d', { willReadFrequently: true });
  const R = n / 2;
  const at = (x, y) => [R + x * R, R - y * R];
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  g.fillStyle = '#dcdbd8';
  g.fillRect(0, 0, n, n);
  const blot = (x, y, rx, ry, colour, a) => {
    const [px, py] = at(x, y);
    g.save();
    g.translate(px, py);
    g.scale(rx * R, ry * R);
    const f = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    f.addColorStop(0, `rgba(${colour},${a})`);
    f.addColorStop(0.6, `rgba(${colour},${a * 0.8})`);
    f.addColorStop(1, `rgba(${colour},0)`);
    g.fillStyle = f;
    g.beginPath();
    g.arc(0, 0, 1, 0, Math.PI * 2);
    g.fill();
    g.restore();
  };
  for (const [x, y, rx, ry] of SEAS) {
    blot(x, y, rx * 1.25, ry * 1.25, '104,108,120', 0.5);
    for (let i = 0; i < 9; i++) {
      blot(x + (rnd() - 0.5) * rx * 1.5, y + (rnd() - 0.5) * ry * 1.5, rx * (0.25 + rnd() * 0.4), ry * (0.25 + rnd() * 0.4), '92,96,110', 0.22);
    }
  }
  for (let i = 0; i < 240; i++) {
    const x = rnd() * 2 - 1, y = rnd() * 2 - 1, r = 0.006 + rnd() ** 3 * 0.035;
    blot(x, y, r, r, '120,120,126', 0.2);
    blot(x - r * 0.4, y + r * 0.4, r * 0.7, r * 0.7, '250,250,248', 0.18);
  }
  for (const [x, y, r, ray] of CRATERS) {
    const [px, py] = at(x, y);
    for (let i = 0; i < 16; i++) {
      const a = i * 0.41 + rnd() * 0.3, len = ray * (0.4 + rnd() * 0.6) * R, w = r * R * 0.35;
      const f = g.createRadialGradient(px, py, 0, px, py, len);
      f.addColorStop(0, 'rgba(250,249,246,.5)');
      f.addColorStop(1, 'rgba(250,249,246,0)');
      g.fillStyle = f;
      g.beginPath();
      g.moveTo(px - Math.sin(a) * w, py + Math.cos(a) * w);
      g.lineTo(px + Math.cos(a) * len, py + Math.sin(a) * len);
      g.lineTo(px + Math.sin(a) * w, py - Math.cos(a) * w);
      g.fill();
    }
    blot(x, y, r * 1.5, r * 1.5, '252,251,248', 0.9);
    blot(x, y, r * 0.6, r * 0.6, '150,150,156', 0.5);
  }
  const data = g.getImageData(0, 0, n, n).data;
  baseMoonMap.set(n, data);
  return data;
}

const moonDiscCache = new Map();
/** Cratered Moon canvas lit at `phaseAngle` (0 new, 90 first quarter, 180 full). */
export function moonGlobeCanvas(size, phaseAngle, earthlight = 0.18) {
  const bucket = Math.round((((phaseAngle % 360) + 360) % 360) / 2) * 2 % 360;
  const key = `${size}:${bucket}:${earthlight.toFixed(2)}`;
  if (moonDiscCache.has(key)) return moonDiscCache.get(key);
  const src = baseMoonPixels(size);
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const out = g.createImageData(size, size);
  const d = out.data;
  const R = size / 2;
  const a = (bucket * Math.PI) / 180;
  const lx = Math.sin(a), lz = -Math.cos(a);
  const dark = (1 - Math.cos(a + Math.PI)) / 2;
  for (let j = 0, i = 0; j < size; j++) {
    for (let k = 0; k < size; k++, i += 4) {
      const x = (k + 0.5 - R) / R;
      const y = (j + 0.5 - R) / R;
      const q = x * x + y * y;
      const z = Math.sqrt(Math.max(0, 1 - q));
      const sun = smooth((x * lx + z * lz + 0.02) / 0.2) * (0.82 + 0.18 * z);
      const rim = dark * 0.48 * smooth((Math.sqrt(q) - 0.9) / 0.1);
      const night = earthlight * (0.6 + 0.4 * z) + rim;
      d[i] = src[i] * Math.min(1, sun + night * 0.8);
      d[i + 1] = src[i + 1] * Math.min(1, sun + night * 0.9);
      d[i + 2] = src[i + 2] * Math.min(1, sun * 0.97 + night * 1.15);
      d[i + 3] = 255 * clamp((1 - Math.sqrt(q)) * R);
    }
  }
  g.putImageData(out, 0, 0);
  if (moonDiscCache.size > 90) {
    const first = moonDiscCache.keys().next().value;
    moonDiscCache.delete(first);
  }
  moonDiscCache.set(key, c);
  return c;
}

// Quiet optional mechanical brass detent tick for spin-to-scrub dials.
let audioCtx = null;
let lastTickAt = 0;
export function playBrassTick(strength = 0.4) {
  if (typeof window === 'undefined') return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const now = performance.now();
  if (now - lastTickAt < 38) return;
  lastTickAt = now;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    if (audioCtx.state !== 'running') return;
    const t = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1180 + Math.random() * 140, t);
    osc.frequency.exponentialRampToValueAtTime(310, t + 0.028);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.028 * clamp(strength), t + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.032);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(t);
    osc.stop(t + 0.036);
  } catch { /* silent fallback */ }
}
