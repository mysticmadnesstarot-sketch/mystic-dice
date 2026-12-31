// Planets as glass marbles, each painted as the real world looks. Drawn once, then stamped.
const cache = new Map();

const WORLDS = {
  Sun: ['#fff6c8', '#ffb321', '#c2500a'], Moon: ['#eeeeea', '#b4b3ae', '#55544f'],
  Mercury: ['#d9d3ca', '#948d84', '#46413c'], Venus: ['#fff3d2', '#e3bd7a', '#8a6230'],
  Mars: ['#f0a070', '#bd5327', '#4f1c0a'], Jupiter: ['#f6e6cc', '#cfa878', '#6a4426'],
  Saturn: ['#f8ebc4', '#d6bb80', '#6e5630'], Uranus: ['#dcf8f8', '#93d6da', '#37757e'],
  Neptune: ['#9fc0ff', '#3d67d6', '#13205c'], Pluto: ['#ead9c2', '#b4916f', '#4f3a2b'],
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
    blot(name === 'Moon' ? 7 : 4, name === 'Moon' ? '#4a494699' : '#5c554d55', 0.3, 0.8);
    for (let i = 0; i < 16; i++) {
      const x = c + (rand() - 0.5) * r * 1.6, y = c + (rand() - 0.5) * r * 1.6, s = r * (0.04 + rand() * 0.1);
      g.fillStyle = '#36332f66'; disc(g, x, y, s); g.fill();
      g.strokeStyle = '#ffffff77'; g.lineWidth = r * 0.025; g.beginPath(); g.arc(x, y, s, 0.2, Math.PI * 0.9); g.stroke();
    }
  } else if (name === 'Sun') { blot(34, '#fff1a344', 0.13); blot(18, '#e2610a55', 0.12); }
  else if (name === 'Uranus') bands([[-0.4, 0.16, '#d8fbff55'], [0.12, 0.3, '#2f96a844'], [0.55, 0.12, '#d8fbff44']]);
  else if (name === 'Neptune') { bands([[-0.42, 0.14, '#a9bfff66'], [0.1, 0.22, '#23357d66'], [0.5, 0.1, '#c9d8ff55']]); g.fillStyle = '#101a4acc'; g.beginPath(); g.ellipse(c - r * 0.3, c + r * 0.22, r * 0.2, r * 0.13, 0, 0, Math.PI * 2); g.fill(); }
  else if (name === 'Pluto') { blot(9, '#6b412788', 0.28, 0.7); g.fillStyle = '#f6ead6dd'; g.beginPath(); g.ellipse(c + r * 0.18, c + r * 0.2, r * 0.38, r * 0.3, -0.5, 0, Math.PI * 2); g.fill(); }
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
  const g = canvas.getContext('2d'), c = size / 2, r = px; // the rest of the sprite is room for Saturn's ring and the shadow
  const [light, mid, dark] = WORLDS[name] || NODE;

  if (name === 'Sun') {
    const glow = g.createRadialGradient(c, c, r * 0.8, c, c, r * 1.8);
    glow.addColorStop(0, '#ffb32199'); glow.addColorStop(1, '#ffb32100');
    g.fillStyle = glow; disc(g, c, c, r * 1.8); g.fill();
  }
  const cast = g.createRadialGradient(c + r * 0.18, c + r * 0.3, r * 0.4, c + r * 0.18, c + r * 0.3, r * 1.3);
  cast.addColorStop(0, 'rgba(6,4,8,.45)'); cast.addColorStop(1, 'rgba(6,4,8,0)');
  g.fillStyle = cast; disc(g, c + r * 0.18, c + r * 0.3, r * 1.3); g.fill();

  if (name === 'Saturn') ring(g, c, r * 0.92, false);
  const body = name === 'Saturn' ? r * 0.92 : r;
  g.save(); disc(g, c, c, body); g.clip();
  g.fillStyle = mid; g.fillRect(c - r, c - r, r * 2, r * 2);
  surface(g, name, c, body);
  // round it: light from the upper left, night gathering at the far edge
  const shade = g.createRadialGradient(c - body * 0.35, c - body * 0.4, body * 0.05, c - body * 0.1, c - body * 0.12, body * 1.25);
  shade.addColorStop(0, `${light}99`); shade.addColorStop(0.38, `${light}00`); shade.addColorStop(0.68, `${dark}33`); shade.addColorStop(1, `${dark}ee`);
  g.fillStyle = shade; g.fillRect(c - r, c - r, r * 2, r * 2);
  // glass: a soft window of light up top, a thin bounce along the bottom
  g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(c - body * 0.36, c - body * 0.48, body * 0.3, body * 0.17, -0.6, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#ffffff'; disc(g, c - body * 0.42, c - body * 0.5, body * 0.08); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = body * 0.07; g.beginPath(); g.arc(c, c, body * 0.9, Math.PI * 0.18, Math.PI * 0.62); g.stroke();
  g.restore();
  if (name === 'Saturn') ring(g, c, body, true);
  return canvas;
}

/** Stamps a planet marble of radius r at (x, y) in the current drawing space. */
// Bigger worlds draw bigger, in the right order but squeezed together so none is a speck or a giant.
const GIRTH = { Sun: 1.3, Jupiter: 1.22, Saturn: 1.14, Uranus: 1.02, Neptune: 1, Venus: 0.92, Mars: 0.84, Moon: 0.82, Mercury: 0.77, Pluto: 0.72 };
export const girth = (name) => GIRTH[name] || 0.78;

export function gem(g, x, y, r, name) {
  const m = g.getTransform?.(), dpr = m ? Math.hypot(m.a, m.b) : 1;
  const px = Math.max(12, Math.min(96, Math.ceil((r * dpr) / 8) * 8)); // one sprite per size step, sharp enough for the screen
  const key = `${name}:${px}`;
  let sprite = cache.get(key);
  if (!sprite) { sprite = cut(name, px); cache.set(key, sprite); }
  g.drawImage(sprite, x - r * 2, y - r * 2, r * 4, r * 4);
}
