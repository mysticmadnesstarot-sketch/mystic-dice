// Planets as cut stones: each is its own little world, set in a gold bezel. Drawn once, then stamped.
const cache = new Map();

const WORLDS = {
  Sun: ['#fffbe0', '#ffc23d', '#a34a05'], Moon: ['#ffffff', '#c3cad8', '#4b5266'],
  Mercury: ['#eef2f4', '#8fa0ab', '#2f3a42'], Venus: ['#fff4e4', '#e8b98e', '#7c4326'],
  Mars: ['#ffc3a1', '#c74a2a', '#4d1208'], Jupiter: ['#fff1da', '#cf9a68', '#5d3418'],
  Saturn: ['#fff6cf', '#d2b065', '#5f4a1c'], Uranus: ['#eaffff', '#6fc9d0', '#1d545f'],
  Neptune: ['#dfe9ff', '#5878dc', '#16245c'], Pluto: ['#f5e9fb', '#a982bd', '#3b2650'],
};
const NODE = ['#fff4d0', '#d4ac5a', '#5a3f14'];

const disc = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); };
const seeded = (name) => { let s = 7; for (const c of name) s = (s * 31 + c.charCodeAt(0)) >>> 0; return () => ((s = (s * 48271) % 2147483647) / 2147483647); };

function surface(g, name, c, r) {
  const rand = seeded(name);
  const blot = (n, colour, size, squash = 1) => {
    g.fillStyle = colour;
    for (let i = 0; i < n; i++) {
      g.beginPath(); g.ellipse(c + (rand() - 0.5) * r * 1.8, c + (rand() - 0.5) * r * 1.8, r * size * (0.4 + rand()), r * size * squash * (0.4 + rand()), rand() * 0.8 - 0.4, 0, Math.PI * 2); g.fill();
    }
  };
  const bands = (list) => {
    for (const [at, h, colour] of list) {
      g.strokeStyle = colour; g.lineWidth = r * h; g.beginPath();
      g.moveTo(c - r, c + r * at); g.bezierCurveTo(c - r * 0.3, c + r * (at + 0.1), c + r * 0.3, c + r * (at - 0.04), c + r, c + r * at); g.stroke();
    }
  };
  if (name === 'Jupiter') {
    bands([[-0.66, 0.16, '#8a5530cc'], [-0.34, 0.2, '#f7e2c0cc'], [-0.08, 0.17, '#9d5f36e0'], [0.2, 0.2, '#f3d6ab99'], [0.48, 0.14, '#8d4f2ccc'], [0.72, 0.12, '#e8c494aa']]);
    g.fillStyle = '#a93f22'; g.beginPath(); g.ellipse(c + r * 0.3, c + r * 0.3, r * 0.2, r * 0.12, 0, 0, Math.PI * 2); g.fill();
  } else if (name === 'Saturn') bands([[-0.5, 0.2, '#a98a45aa'], [-0.12, 0.16, '#fff0bd99'], [0.22, 0.2, '#9c7b38aa'], [0.6, 0.14, '#f3dc9a88']]);
  else if (name === 'Venus') { bands([[-0.45, 0.2, '#fff0da77'], [-0.02, 0.24, '#c4875c66'], [0.45, 0.18, '#fff2de66']]); blot(10, '#fff6e833', 0.3, 0.35); }
  else if (name === 'Mars') { blot(9, '#6d1f0d88', 0.24, 0.6); blot(8, '#ff9a6a44', 0.14); g.fillStyle = '#fff5eee6'; g.beginPath(); g.ellipse(c - r * 0.06, c - r * 0.86, r * 0.34, r * 0.14, 0, 0, Math.PI * 2); g.fill(); }
  else if (name === 'Moon' || name === 'Mercury') {
    blot(name === 'Moon' ? 6 : 4, '#5b628055', 0.3, 0.8);
    for (let i = 0; i < 16; i++) {
      const x = c + (rand() - 0.5) * r * 1.6, y = c + (rand() - 0.5) * r * 1.6, s = r * (0.04 + rand() * 0.1);
      g.fillStyle = '#2f364755'; disc(g, x, y, s); g.fill();
      g.strokeStyle = '#ffffff77'; g.lineWidth = r * 0.025; g.beginPath(); g.arc(x, y, s, 0.2, Math.PI * 0.9); g.stroke();
    }
  } else if (name === 'Sun') { blot(34, '#fff1a344', 0.13); blot(18, '#e2610a55', 0.12); }
  else if (name === 'Uranus') bands([[-0.4, 0.16, '#d8fbff55'], [0.12, 0.3, '#2f96a844'], [0.55, 0.12, '#d8fbff44']]);
  else if (name === 'Neptune') { bands([[-0.42, 0.14, '#a9bfff66'], [0.1, 0.22, '#23357d66'], [0.5, 0.1, '#c9d8ff55']]); g.fillStyle = '#101a4acc'; g.beginPath(); g.ellipse(c - r * 0.3, c + r * 0.22, r * 0.2, r * 0.13, 0, 0, Math.PI * 2); g.fill(); }
  else if (name === 'Pluto') { blot(8, '#4a2c5f66', 0.26, 0.7); g.fillStyle = '#f7ecffaa'; g.beginPath(); g.ellipse(c + r * 0.18, c + r * 0.2, r * 0.38, r * 0.3, -0.5, 0, Math.PI * 2); g.fill(); }
}

// half of Saturn's ring: behind the stone first, then across its face
function ring(g, c, r, front) {
  g.save(); g.translate(c, c); g.rotate(-0.36);
  for (const [w, rx, colour] of [[0.17, 1.52, '#f6dc94'], [0.07, 1.27, '#a9873f'], [0.04, 1.7, '#fff3c8aa']]) {
    g.strokeStyle = colour; g.lineWidth = r * w; g.beginPath(); g.ellipse(0, 0, r * rx, r * rx * 0.3, 0, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2); g.stroke();
  }
  g.restore();
}

function cut(name, px) {
  const size = px * 4, canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const g = canvas.getContext('2d'), c = size / 2, R = px; // R is the bezel; the rest of the sprite is glow and ring
  const [light, mid, dark] = WORLDS[name] || NODE;

  const glow = g.createRadialGradient(c, c, R * 0.7, c, c, R * 1.9);
  glow.addColorStop(0, `${mid}${name === 'Sun' ? 'cc' : '70'}`); glow.addColorStop(1, `${mid}00`);
  g.fillStyle = glow; disc(g, c, c, R * 1.9); g.fill();
  g.fillStyle = 'rgba(8,4,2,.55)'; disc(g, c + R * 0.08, c + R * 0.14, R * 1.04); g.fill();

  // gold bezel cut in facets, lit from the upper left
  const sides = 16;
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2, b = ((i + 1) / sides) * Math.PI * 2, lit = Math.cos((a + b) / 2 + Math.PI * 0.72);
    const v = Math.max(0, Math.min(1, 0.52 + lit * 0.46 + (i % 2 ? 0.08 : -0.08)));
    g.fillStyle = `rgb(${Math.round(92 + v * 163)},${Math.round(62 + v * 168)},${Math.round(20 + v * 128)})`;
    g.beginPath(); g.moveTo(c, c); g.lineTo(c + Math.cos(a) * R, c + Math.sin(a) * R); g.lineTo(c + Math.cos(b) * R, c + Math.sin(b) * R); g.closePath(); g.fill();
  }
  const r = R * 0.8;
  g.fillStyle = '#2a1a08'; disc(g, c, c, r * 1.05); g.fill();

  if (name === 'Saturn') ring(g, c, r, false);
  g.save(); disc(g, c, c, r); g.clip();
  const body = g.createRadialGradient(c - r * 0.35, c - r * 0.4, r * 0.05, c, c, r);
  body.addColorStop(0, light); body.addColorStop(0.5, mid); body.addColorStop(1, dark);
  g.fillStyle = body; g.fillRect(c - r, c - r, r * 2, r * 2);
  surface(g, name, c, r);
  // the lapidary's cut: a table in the middle and facets running out to the girdle
  const n = 8, at = (k, d) => [c + Math.cos((k / n) * Math.PI * 2 - Math.PI / 8) * r * d, c + Math.sin((k / n) * Math.PI * 2 - Math.PI / 8) * r * d];
  for (let k = 0; k < n; k++) {
    g.fillStyle = k >= 4 && k <= 6 ? 'rgba(255,255,255,.2)' : k >= 0 && k <= 2 ? 'rgba(0,0,0,.2)' : 'rgba(255,255,255,.05)';
    g.beginPath(); g.moveTo(...at(k, 0.56)); g.lineTo(...at(k + 0.5, 1)); g.lineTo(...at(k + 1, 0.56)); g.closePath(); g.fill();
  }
  g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = Math.max(0.6, r * 0.025);
  g.beginPath(); for (let k = 0; k <= n; k++) g[k ? 'lineTo' : 'moveTo'](...at(k, 0.56)); g.stroke();
  g.beginPath(); for (let k = 0; k < n; k++) { g.moveTo(...at(k, 0.56)); g.lineTo(...at(k + 0.5, 1)); g.lineTo(...at(k + 1, 0.56)); } g.stroke();
  const shine = g.createRadialGradient(c - r * 0.42, c - r * 0.48, 0, c - r * 0.42, c - r * 0.48, r * 0.6);
  shine.addColorStop(0, 'rgba(255,255,255,.85)'); shine.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = shine; g.fillRect(c - r, c - r, r * 2, r * 2);
  g.restore();
  if (name === 'Saturn') ring(g, c, r, true);

  // one glint
  const gx = c - r * 0.45, gy = c - r * 0.5, s = R * 0.34;
  g.fillStyle = '#ffffff'; g.beginPath();
  g.moveTo(gx, gy - s); g.quadraticCurveTo(gx, gy, gx + s, gy); g.quadraticCurveTo(gx, gy, gx, gy + s); g.quadraticCurveTo(gx, gy, gx - s, gy); g.quadraticCurveTo(gx, gy, gx, gy - s); g.fill();
  return canvas;
}

/** Stamps a planet-stone of bezel radius r at (x, y) in the current drawing space. */
export function gem(g, x, y, r, name) {
  const m = g.getTransform?.(), dpr = m ? Math.hypot(m.a, m.b) : 1;
  const px = Math.max(12, Math.min(96, Math.ceil((r * dpr) / 8) * 8)); // one sprite per size step, sharp enough for the screen
  const key = `${name}:${px}`;
  let sprite = cache.get(key);
  if (!sprite) { sprite = cut(name, px); cache.set(key, sprite); }
  g.drawImage(sprite, x - r * 2, y - r * 2, r * 4, r * 4);
}
