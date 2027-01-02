// One aspect, drawn on the back of a tilted ring, as the header of its block in the forecast. The fine lines
// are where the two planets stand at the exact moment, opened to the aspect's own angle; the marbles are
// where they are now, with a tail for the way they are moving. Scrolled to the middle, it plays its last two days.
// The look was worked out with Matthew in chat, 2027-01-01.
import { ASPECT_DEFS, bodyLongitude, wrap } from './ephemeris.js?v=2';
import { gem, girth } from './gems.js?v=95';

const NAMES = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto'];
const HOUR = 36e5, DAY = 864e5, BACK = 2 * DAY, SAMPLES = 24;
const orbFor = (a, b) => (a === 'Moon' || b === 'Moon' ? 5 : 2.5);
const stepFor = (a, b) => (a === 'Moon' || b === 'Moon' ? HOUR : ['Sun', 'Mercury', 'Venus', 'Mars'].some((n) => n === a || n === b) ? 6 * HOUR : DAY);

/** When one aspect began, peaks and lets go. `fixed` is a birth position: `b` is then yours and never moves. */
export function solveAspect(A, when, { a, b, angle, orb = orbFor(a, b), fixed = null }) {
  const now = when.getTime(), lon = (n, ms) => bodyLongitude(A, n, new Date(ms));
  const speed = (n) => wrap(lon(n, now + DAY / 2) - lon(n, now - DAY / 2));
  let motion = [speed(a), fixed === null ? speed(b) : 0];
  // the faster one leads
  if (fixed === null && Math.abs(motion[1]) > Math.abs(motion[0])) { [a, b] = [b, a]; motion = [motion[1], motion[0]]; }
  const other = (ms) => fixed ?? lon(b, ms);
  // which side of the other the first one is on; it decides left or right, and makes "exact" a crossing of zero
  const side = angle === 0 || angle === 180 ? 1 : Math.sign(wrap(lon(a, now) - other(now))) || 1;
  const off = (ms) => wrap(lon(a, ms) - other(ms) - side * angle);
  const step = stepFor(a, fixed === null ? b : a), crossings = [];
  let closest = now, low = Math.abs(off(now));
  const walk = (dir) => {
    let last = off(now);
    for (let k = 1; k <= 900; k++) {
      const ms = now + dir * k * step, value = off(ms);
      if (Math.abs(value) < low) { low = Math.abs(value); closest = ms; }
      if (Math.sign(value) !== Math.sign(last) && Math.abs(value - last) < 90) {
        let lo = ms - dir * step, hi = ms; // halve until it is good to the minute
        const from = Math.sign(off(lo));
        while (Math.abs(hi - lo) > 6e4) { const mid = (lo + hi) / 2; if (Math.sign(off(mid)) === from) lo = mid; else hi = mid; }
        crossings.push((lo + hi) / 2);
      }
      if (Math.abs(value) > orb && Math.abs(value) >= Math.abs(last)) return ms; // out of reach and still leaving
      last = value;
    }
    return null; // longer than we look
  };
  const start = walk(-1), end = walk(1);
  const ahead = crossings.filter((t) => t >= now).sort((x, y) => x - y)[0];
  const behind = crossings.filter((t) => t < now).sort((x, y) => y - x)[0];
  const peak = ahead ?? behind ?? closest;
  return { a, b, angle, side, fixed, peak: new Date(peak), exact: crossings.length > 0, passed: peak < now,
    start: start === null ? null : new Date(start), end: end === null ? null : new Date(end), motion };
}

/** Every aspect in the sky at `when`. Soonest peak first, then those just past. */
export function activeAspects(A, when) {
  const lon = Object.fromEntries(NAMES.map((n) => [n, bodyLongitude(A, n, when)]));
  const found = [];
  for (let i = 0; i < NAMES.length; i++) {
    for (let j = i + 1; j < NAMES.length; j++) {
      const a = NAMES[i], b = NAMES[j], apart = Math.abs(wrap(lon[a] - lon[b]));
      const def = ASPECT_DEFS.find((d) => Math.abs(apart - d.angle) <= orbFor(a, b));
      if (def) found.push({ ...solveAspect(A, when, { a, b, angle: def.angle }), name: def.name });
    }
  }
  return found.sort((x, y) => x.passed - y.passed || (x.passed ? y.peak - x.peak : x.peak - y.peak));
}

const TAIL = { Sun: '#ffb547', Moon: '#dad8cf', Mercury: '#c6b7ac', Venus: '#f0ce8a', Mars: '#e4744c', Jupiter: '#e0ae86', Saturn: '#e6cf94', Uranus: '#9adfe2', Neptune: '#7c9df0', Pluto: '#d0b196' };
const W = 380, H = 150, CX = 190, CY = 112, RX = 174, RY = 74, RAD = Math.PI / 180;
const at = (deg, k = 1) => [CX + RX * k * Math.cos(deg * RAD), CY - RY * k * Math.sin(deg * RAD)];
// Degrees away from the line are drawn at one scale for the whole card, so the speed on screen is the real
// speed (Matthew, 2027-01-01). The scale fits the furthest either planet gets, and never more than 60 to one.
const REACH = 70, MOST = 60;

function arc(g, from, to, k = 1) {
  g.beginPath();
  for (let i = 0; i <= 48; i++) g[i ? 'lineTo' : 'moveTo'](...at(from + (to - from) * i / 48, k));
}

function earth(g) {
  const shade = g.createRadialGradient(CX - 3, CY - 3, 1, CX, CY, 9);
  shade.addColorStop(0, '#cde8ff'); shade.addColorStop(0.5, '#3c86d0'); shade.addColorStop(1, '#123a6b');
  g.fillStyle = shade; g.beginPath(); g.arc(CX, CY, 8, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(110,180,120,.8)';
  for (const [x, y, rx, ry] of [[-2.5, -2, 3, 2], [2.5, 2.5, 2.5, 1.8]]) { g.beginPath(); g.ellipse(CX + x, CY + y, rx, ry, 0.5, 0, Math.PI * 2); g.fill(); }
}

/** One card's picture at `p` of the way through its two days (1 = now). */
function paint(canvas, card, p) {
  const width = canvas.clientWidth;
  if (!width) return;
  const scale = width / W * Math.min(3, window.devicePixelRatio || 1);
  if (canvas.width !== Math.round(W * scale)) { canvas.width = Math.round(W * scale); canvas.height = Math.round(H * scale); }
  const g = canvas.getContext('2d');
  g.setTransform(scale, 0, 0, scale, 0, 0);
  g.clearRect(0, 0, W, H);
  const { x, bodies } = card;

  // the ring's far side, trimmed before it turns down, fading at the ends
  const fade = g.createLinearGradient(26, 0, 354, 0);
  fade.addColorStop(0, 'rgba(255,255,255,0)'); fade.addColorStop(0.2, 'rgba(238,245,255,.3)'); fade.addColorStop(0.8, 'rgba(238,245,255,.3)'); fade.addColorStop(1, 'rgba(255,255,255,0)');
  g.strokeStyle = fade; g.lineWidth = 1; arc(g, 22, 158); g.stroke();

  const left = 90 + x.angle / 2, right = 90 - x.angle / 2;
  // the exact moment: hairlines of moonlight rising out of Earth
  g.lineCap = 'round'; g.lineWidth = 1;
  for (const d of x.angle ? [left, right] : [90]) {
    const [tx, ty] = at(d, x.angle === 180 ? 0.96 : 1.3), beam = g.createLinearGradient(CX, CY, tx, ty);
    beam.addColorStop(0, 'rgba(238,245,255,.08)'); beam.addColorStop(0.75, 'rgba(238,245,255,.6)'); beam.addColorStop(1, 'rgba(238,245,255,0)');
    g.strokeStyle = beam; g.beginPath(); g.moveTo(CX, CY); g.lineTo(tx, ty); g.stroke();
  }
  if (x.angle) { g.strokeStyle = 'rgba(238,245,255,.45)'; arc(g, right, left, 0.27); g.stroke(); }
  g.fillStyle = '#f8fbff'; g.font = 'italic 500 17px "Cormorant Garamond", Georgia, serif'; g.textAlign = 'center';
  g.fillText(`${x.angle}°`, x.angle ? CX : CX + 16, CY - (x.angle ? 25 : 14));

  const index = p * SAMPLES, i = Math.min(SAMPLES - 1, Math.floor(index));
  const placed = bodies.map((body) => {
    const off = body.path[i] + (body.path[i + 1] - body.path[i]) * (index - i);
    return { ...body, deg: body.line + off * card.scale };
  });

  for (const body of placed) {
    if (!body.tail) continue; // a birth position has nowhere to go
    const length = Math.max(8, body.tail * p);
    for (let s = 0; s < 16; s++) {
      g.strokeStyle = TAIL[body.name]; g.globalAlpha = 0.05 + s * 0.05; g.lineWidth = 0.5 + s * 0.35;
      arc(g, body.deg - body.way * length * (1 - s / 16), body.deg - body.way * length * (1 - (s + 1) / 16)); g.stroke();
    }
    g.globalAlpha = 1;
  }
  earth(g);
  for (const body of [...placed].reverse()) { // overlapping is fine: both stay on the ring, the quicker one in front
    const [px, py] = at(body.deg), r = 9 * girth(body.name);
    gem(g, px, py, r, body.name);
    g.fillStyle = 'rgba(248,251,255,.72)'; g.font = '11.5px "DM Sans", system-ui, sans-serif';
    const label = body.label;
    const onLeft = body.side > 0, stacked = !x.angle;
    g.textAlign = onLeft ? 'right' : 'left';
    const tx = px + (stacked ? (onLeft ? -(r + 11) : r + 11) : (onLeft ? -6 : 6));
    g.fillText(label, Math.max(onLeft ? 44 : 4, Math.min(onLeft ? W - 4 : W - 52, tx)), stacked ? py + 4 : Math.max(12, py - r - 6));
  }
}

const span = (ms) => {
  const h = Math.abs(ms) / HOUR;
  const say = (n, unit) => `${n} ${unit}${n === 1 ? '' : 's'}`;
  if (h < 1) return 'under an hour';
  if (h < 36) return say(Math.round(h), 'hour');
  const d = h / 24;
  return d < 60 ? say(Math.round(d), 'day') : say(Math.round(d / 30.4), 'month');
};
const node = (tag, text = '', className = '') => Object.assign(document.createElement(tag), { textContent: text, className });

function cardFor(A, x, now) {
  const times = Array.from({ length: SAMPLES + 1 }, (_, i) => now - BACK + (BACK * i) / SAMPLES);
  const bodies = [x.a, x.b].map((name, n) => {
    const yours = n === 1 && x.fixed !== null;
    const side = n === 0 ? x.side : -x.side, there = yours ? x.fixed : bodyLongitude(A, name, x.peak);
    const path = times.map((t) => (yours ? 0 : wrap(bodyLongitude(A, name, new Date(t)) - there)));
    const travel = Math.abs(wrap(path[SAMPLES] - path[0])), way = x.motion[n] < 0 ? -1 : 1;
    return { name, side, line: x.angle ? 90 + side * x.angle / 2 : 90, path, way,
      label: yours ? `your ${name}` : way < 0 ? `${name} ℞` : name, tail: yours ? 0 : Math.min(46, 8 + 14 * Math.sqrt(travel)) };
  });

  const box = node('div', '', 'sky-arch');
  const until = x.peak - now;
  const lead = Math.abs(until) < HOUR / 2 && x.exact ? 'At its peak' : x.passed ? `${x.exact ? 'Peaked' : 'Was closest'} ${span(until)} ago` : `${x.exact ? 'Peaks' : 'Closest'} in ${span(until)}`;
  const canvas = node('canvas');
  const moment = x.peak.toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', `${x.a} and ${x.fixed === null ? '' : 'your '}${x.b}, ${x.angle} degrees, ${x.exact ? 'exact' : 'closest'} ${moment}. Tap to play the last two days.`);
  const lasts = x.start && x.end ? `Lasts ${span(x.end - x.start)} · ${span(now - x.start)} in · ${span(x.end - now)} left` : 'A long one: months either side';
  // in the empty sky at the picture's upper right: where it is in its life, and the moment under that
  const peaked = node('div', '', 'sky-arch-when');
  peaked.append(node('span', lead), node('span', moment));
  box.append(peaked, canvas, node('div', lasts, 'sky-arch-lasts'));
  const furthest = Math.max(...bodies.flatMap((body) => body.path.map(Math.abs)));
  return { box, canvas, x, bodies, scale: Math.min(MOST, REACH / (furthest || 1)), p: 1, frame: 0, seen: false };
}

function play(card) {
  cancelAnimationFrame(card.frame);
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { card.p = 1; paint(card.canvas, card, 1); return; }
  const began = performance.now();
  const tick = (t) => {
    const k = Math.min(1, (t - began) / 2200);
    card.p = k; // steady: no easing
    paint(card.canvas, card, card.p);
    if (k < 1 && card.canvas.isConnected) card.frame = requestAnimationFrame(tick);
  };
  card.frame = requestAnimationFrame(tick);
}

/** Makes the drawings for one forecast: give it an aspect, get the picture and its dates. */
export function archMaker(A, when) {
  const now = when.getTime(), byCanvas = new Map();
  // each plays once, when it reaches the middle of the screen
  const middle = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const card = byCanvas.get(e.target);
      if (e.isIntersecting && !card.seen) { card.seen = true; play(card); }
    }
  }, { rootMargin: '-25% 0px -25% 0px', threshold: 0.6 });
  const sized = new ResizeObserver((entries) => { for (const e of entries) { const card = byCanvas.get(e.target); paint(card.canvas, card, card.p); } });
  return ({ a, b, verb, reach, fixed = null }) => {
    const angle = ASPECT_DEFS.find((d) => d.verb === verb).angle;
    const card = cardFor(A, solveAspect(A, when, { a, b, angle, orb: reach, fixed }), now);
    byCanvas.set(card.canvas, card);
    card.canvas.addEventListener('click', () => play(card));
    middle.observe(card.canvas);
    sized.observe(card.canvas);
    return card.box;
  };
}
