// Lifting your eyes from the table to the sky. Shared by the orrery (observatory.js) and the Moon ritual (ritual/moon.js).
export const LIFT_MS = 1900;
export const clamp = (v) => Math.max(0, Math.min(1, v));
export const smooth = (v) => { const t = clamp(v); return t * t * (3 - 2 * t); };
export const mix = (a, b, k) => a + (b - a) * k;
const RAD = Math.PI / 180;

/** First we travel across the table, then we lift our eyes. `t` runs 0 to 1. */
export const liftStage = (t) => ({ go: smooth(t / 0.75), tilt: smooth((t - 0.3) / 0.7) });

/** The camera looking up by `pitch` radians: where a direction (azimuth, elevation in degrees) falls on the screen. */
export function skyCamera(W, H, pitch, tilt) {
  const f = (H / 2) / Math.tan(40 * RAD), c = Math.cos(pitch), s = Math.sin(pitch);
  const settled = H / 2 + f * Math.tan(pitch);
  const far = (a, elv) => {
    const x = Math.sin(a * RAD) * Math.cos(elv * RAD), y = Math.sin(elv * RAD), z = Math.cos(a * RAD) * Math.cos(elv * RAD);
    const up = y * c - z * s, deep = y * s + z * c;
    return deep > 0.25 ? { x: W / 2 + f * x / deep, y: H / 2 - f * up / deep } : null;
  };
  return { far, settled, horizon: mix(-4, settled, tilt) };
}

export const starField = () => Array.from({ length: 620 }, (_, i) => {
  const r = (n) => { const v = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return v - Math.floor(v); };
  return { az: r(1) * 360, el: r(2) * 95 - 8, size: 0.4 + r(3) ** 4 * 1.8, a: 0.25 + r(4) * 0.6, tw: r(5) * 9 };
});

export function paintNight(g, W, H, horizon) {
  const night = g.createLinearGradient(0, horizon - H * 1.2, 0, horizon);
  night.addColorStop(0, '#05060f'); night.addColorStop(0.6, '#101330'); night.addColorStop(1, '#3a2a48');
  g.fillStyle = night; g.fillRect(0, 0, W, horizon);
}
export function paintStars(g, stars, far, az, now, still) {
  for (const star of stars) {
    const q = far(star.az + az * 0.999, star.el); if (!q) continue;
    g.globalAlpha = star.a * (still ? 1 : 0.8 + 0.2 * Math.sin(now / 700 + star.tw));
    g.fillStyle = '#eef0ff'; g.beginPath(); g.arc(q.x, q.y, star.size, 0, 7); g.fill();
  }
  g.globalAlpha = 1;
}
/** The near edge of the cloth, once the table is far enough below to blur into one colour. */
export function paintCloth(g, W, H, horizon, t) {
  if (t <= 0.1 || horizon >= H) return;
  const cloth = g.createLinearGradient(0, horizon, 0, H);
  cloth.addColorStop(0, '#1b1420'); cloth.addColorStop(1, '#2e232f');
  g.globalAlpha = smooth((t - 0.1) / 0.5); g.fillStyle = cloth; g.fillRect(0, Math.max(0, horizon), W, H); g.globalAlpha = 1;
}
/** Moves the real table with the view, so the point `from` lands on `to`, `s` times larger. Only a CSS transform. */
export function carryTable(deck, box, from, to, s) {
  deck.style.transformOrigin = '0 0';
  deck.style.transform = `translate(${to.x - box.left - s * (from.x - box.left)}px, ${to.y - box.top - s * (from.y - box.top)}px) scale(${s})`;
}
export function restTable(deck) { deck.style.transform = ''; deck.style.transformOrigin = ''; }
