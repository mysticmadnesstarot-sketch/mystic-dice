// Your chart beside one other person's. Their details are kept only on this device, under their own key.
// Nothing that builds a reading imports this file, so they can never go out with one.
import { loadNatal } from './natal.js?v=4';
const KEY = 'mmtc-natal-other-v1';
export const loadOther = () => { const o = loadNatal(KEY); return o?.name ? o : null; };
/** What the birth form needs to ask about someone else instead of the reader. */
export const otherForm = {
  key: KEY, title: 'Someone else’s birth details',
  intro: 'Add someone only if they are fine with it. Their details stay on this device and never go out with a reading. Only the town name is sent out, to find it on the map.',
  submit: 'Compare our charts', forget: 'Remove their details',
};

const PERSONAL = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars'], SHOWN = [...PERSONAL, 'Jupiter', 'Saturn'];
const ANGLES = [
  [0, 'meets', 'tend to run together'],
  [60, 'is sextile', 'can help each other along when you both make room'],
  [90, 'squares', 'may rub at times, which patience and talk can ease'],
  [120, 'trines', 'tend to flow easily side by side'],
  [180, 'opposes', 'may pull in different ways and balance each other'],
];
const MINE = { Sun: 'your sense of self', Moon: 'your feelings', Mercury: 'how you think', Venus: 'what you love', Mars: 'how you act', Jupiter: 'where you grow', Saturn: 'your commitments' };
const THEIRS = { Sun: (n) => `${n}’s sense of self`, Moon: (n) => `${n}’s feelings`, Mercury: (n) => `how ${n} thinks`, Venus: (n) => `what ${n} loves`, Mars: (n) => `how ${n} acts`, Jupiter: (n) => `where ${n} grows`, Saturn: (n) => `${n}’s commitments` };

// Without a birth time the Moon can be out by several degrees, too far to call any contact close.
const steady = (chart) => chart.bodies.filter((b) => SHOWN.includes(b.name) && !(b.name === 'Moon' && (chart.timeUnknown || chart.moonUnsure)));

/** The aspects between two charts: Sun to Mars on both sides first, closest first within that. */
export function contacts(mine, theirs, orb = 5) {
  const found = [];
  for (const a of steady(mine)) for (const b of steady(theirs)) {
    const apart = Math.abs(((a.lon - b.lon + 540) % 360) - 180);
    for (const [angle, verb, meaning] of ANGLES) {
      const off = Math.abs(apart - angle);
      if (off <= orb) found.push({ mine: a.name, theirs: b.name, angle, verb, meaning, off, near: PERSONAL.includes(a.name) && PERSONAL.includes(b.name) });
    }
  }
  return found.sort((a, b) => b.near - a.near || a.off - b.off);
}
export const contactLine = (c, name) => `Your ${c.mine} ${c.verb} ${name}’s ${c.theirs}: ${MINE[c.mine]} and ${THEIRS[c.theirs](name)} ${c.meaning}.`;

// ---- on the orrery: a ring for you, a solid diamond for them, so shape tells you apart. When the two share
// a place the diamond sits inside the ring and both can still be read.
export function drawPair(g, { mine, theirs, on, radius, S, skin, alpha }) {
  const size = Math.max(6, S * 0.032), marks = [];
  const put = (list, yours) => list.forEach((b) => marks.push({ ...on(b.lon, radius(b.name)), name: b.name, yours }));
  put(mine, true); put(theirs, false);
  for (const m of marks) {
    if (m.yours) {
      for (const [w, c] of [[size * 0.8, 'rgba(12,10,24,.95)'], [size * 0.42, skin[m.name][0]]]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.arc(m.x, m.y, size, 0, 7); g.stroke(); }
    } else {
      const d = size * 0.85;
      g.beginPath(); g.moveTo(m.x, m.y - d); g.lineTo(m.x + d, m.y); g.lineTo(m.x, m.y + d); g.lineTo(m.x - d, m.y); g.closePath();
      g.lineWidth = size * 0.4; g.lineJoin = 'miter'; g.strokeStyle = 'rgba(12,10,24,.95)'; g.stroke(); g.fillStyle = skin[m.name][0]; g.fill();
    }
  }
  // Names go wherever there is room around each mark.
  g.save(); g.globalAlpha = alpha; g.font = '600 12px Inter, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 3; g.lineJoin = 'round'; g.strokeStyle = 'rgba(10,8,18,.85)'; g.fillStyle = '#fff';
  const taken = marks.map((m) => ({ x: m.x, y: m.y, w: size, h: size }));
  for (const m of marks) {
    if (marks.some((o) => o.labelled && o.name === m.name && Math.hypot(o.x - m.x, o.y - m.y) < size * 1.5)) continue; // same place, one name
    const w = g.measureText(m.name).width / 2 + 2, up = size + 11, out = size + w + 5;
    const spot = [[0, -up], [0, up], [out, 0], [-out, 0]].map(([dx, dy]) => ({ x: m.x + dx, y: m.y + dy, w, h: 6 }))
      .find((s) => !taken.some((t) => Math.abs(t.x - s.x) < t.w + s.w && Math.abs(t.y - s.y) < t.h + s.h));
    if (!spot) continue;
    taken.push(spot); m.labelled = true;
    g.strokeText(m.name, spot.x, spot.y); g.fillText(m.name, spot.x, spot.y);
  }
  g.restore();
}
