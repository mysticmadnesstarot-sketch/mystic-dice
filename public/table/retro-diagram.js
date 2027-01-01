// Earth and Mercury or Mars, seen from above the Sun: where Mars seems to be against the stars. Plays only when asked.
import { loadAstronomy, bodyLongitude, SIGNS, signIndex } from '../sky/ephemeris.js?v=2';

const NS = 'http://www.w3.org/2000/svg', CX = 190, CY = 300, R = 245;
const pos = (r, a) => [CX + r * Math.cos(a), CY - r * Math.sin(a)];
// Each planet: its year beside ours, the two orbits as drawn, where they line up, and the days shown either side.
const PLANETS = {
  Mercury: { years: 0.2408, us: 85, it: 40, lined: -Math.PI / 2, span: 40, step: 0.5 },
  Mars: { years: 1.881, us: 55, it: 85, lined: Math.PI / 2, span: 110, step: 1 },
};
const at = (p, d) => {
  const y = d / 365, E = pos(p.us, p.lined + 2 * Math.PI * y), M = pos(p.it, p.lined + (2 * Math.PI * y) / p.years);
  const dx = M[0] - E[0], dy = M[1] - E[1], n = Math.hypot(dx, dy), u = [dx / n, dy / n];
  const ex = E[0] - CX, ey = E[1] - CY, b = ex * u[0] + ey * u[1], rad = R - 14 + ((d + p.span) / (2 * p.span)) * 30;
  const s = -b + Math.sqrt(b * b - ex * ex - ey * ey + rad * rad);
  return { E, M, P: [E[0] + s * u[0], E[1] + s * u[1]], ang: Math.atan2(-dy, dx) };
};
const backward = (p, d) => at(p, d + p.step).ang < at(p, d - p.step).ang;
const make = (tag, attrs = {}, text = '') => {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (text) n.textContent = text;
  return n;
};

/** @returns {{ node: HTMLElement, stop(): void }} */
function passing(name) {
  const node = document.createElement('div');
  const svg = make('svg', { viewBox: '0 0 380 405', role: 'img', 'aria-label': 'A line from Earth through Mars shows where Mars appears against the stars' });
  const line = { fill: 'none', stroke: 'currentColor', 'stroke-opacity': 0.3 };
  const arc = [];
  for (let a = 55; a <= 125; a += 5) arc.push(pos(R + 24, (a * Math.PI) / 180).join(','));
  const label = (text, x, y) => make('text', { x, y, 'text-anchor': 'middle', fill: 'currentColor', 'font-size': 14 }, text);
  const trail = { fill: 'none', 'stroke-width': 3, 'stroke-linecap': 'round' };
  const fwd = make('path', { ...trail, stroke: '#5cc9a0' }), back = make('path', { ...trail, stroke: '#f0845f' });
  const sight = make('line', { stroke: 'currentColor', 'stroke-opacity': 0.7 });
  const earth = make('circle', { r: 8, fill: '#86b2e6' }), mars = make('circle', { r: 8, fill: '#e08b6f' }), seen = make('circle', { r: 6 });
  const earthName = label('Earth', 0, 0), marsName = label('Mars', 0, 0);
  const inner = make('circle', { ...line, cx: CX, cy: CY }), outer = make('circle', { ...line, cx: CX, cy: CY });
  svg.append(make('path', { ...line, d: `M${arc.join('L')}`, 'stroke-dasharray': '2 5' }), label('Background stars', CX, 18),
    inner, outer, fwd, back, sight,
    make('circle', { cx: CX, cy: CY, r: 13, fill: '#f4d078' }), label('Sun', CX - 32, CY + 5), earth, earthName, mars, marsName, seen);

  const play = document.createElement('button'), slide = document.createElement('input'), say = document.createElement('p'), row = document.createElement('div');
  play.type = 'button';
  play.textContent = 'Play';
  slide.type = 'range';
  slide.setAttribute('aria-label', 'Move through time');
  say.setAttribute('aria-live', 'polite');
  row.className = 'book-retro-row';
  row.append(play, slide);
  const p = PLANETS[name];
  node.append(svg, row, say);

  const set = (n, attrs) => { for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); };
  function draw() {
    const d = Number(slide.value), now = at(p, d);
    let f = '', k = '';
    for (let i = -p.span; i < d; i += p.step) {
      const seg = `M${at(p, i).P}L${at(p, i + p.step).P}`;
      if (backward(p, i)) k += seg; else f += seg;
    }
    fwd.setAttribute('d', f);
    back.setAttribute('d', k);
    set(earth, { cx: now.E[0], cy: now.E[1] });
    set(mars, { cx: now.M[0], cy: now.M[1] });
    // names sit on the far side of each dot from the Sun, so they don't cover it
    set(earthName, { x: now.E[0], y: now.E[1] + (now.E[1] > CY ? 22 : -12) });
    set(marsName, { x: now.M[0] + (name === 'Mercury' ? 34 : 0), y: now.M[1] + (name === 'Mercury' ? 4 : -12) });
    const retro = backward(p, d);
    set(seen, { cx: now.P[0], cy: now.P[1], fill: retro ? '#f0845f' : '#5cc9a0' });
    set(sight, { x1: now.E[0], y1: now.E[1], x2: now.P[0], y2: now.P[1] });
    const words = `${name} seems to move ${retro ? 'backward (retrograde)' : 'forward'}`;
    if (say.textContent !== words) say.textContent = words;
  }
  let timer = null;
  const stop = () => { clearInterval(timer); timer = null; play.textContent = 'Play'; };
  play.addEventListener('click', () => {
    if (timer) { stop(); return; }
    if (Number(slide.value) >= p.span) slide.value = String(-p.span);
    play.textContent = 'Pause';
    timer = setInterval(() => { slide.value = String(Number(slide.value) + p.step); draw(); if (Number(slide.value) >= p.span) stop(); }, 45);
  });
  slide.addEventListener('input', () => { stop(); draw(); });
  Object.assign(slide, { min: String(-p.span), max: String(p.span), step: String(p.step) });
  slide.value = String(-p.span);
  marsName.textContent = name;
  set(inner, { r: Math.min(p.us, p.it) });
  set(outer, { r: Math.max(p.us, p.it) });
  draw();
  return { node, stop };
}

// A whole year of Mercury, from the real positions, going round until paused. Backward stretches stay marked.
const MID = 190;
const round = (r, deg) => [MID + r * Math.cos((deg * Math.PI) / 180), MID - r * Math.sin((deg * Math.PI) / 180)];
const set = (n, attrs) => { for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); };
const short = (date) => date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

function mercuryYear(year) {
  const node = document.createElement('div');
  const say = document.createElement('p'), row = document.createElement('div'), spans = document.createElement('div');
  const play = document.createElement('button'), slide = document.createElement('input');
  const svg = make('svg', { viewBox: '0 0 380 380', role: 'img', 'aria-label': `Where Mercury appears among the signs through ${year}` });
  const line = { fill: 'none', stroke: 'currentColor', 'stroke-opacity': 0.3 };
  SIGNS.forEach((sign, i) => {
    const t = round(176, i * 30 + 15), a = round(166, i * 30), b = round(186, i * 30);
    svg.append(make('text', { x: t[0], y: t[1] + 4, 'text-anchor': 'middle', fill: 'currentColor', 'font-size': 13 }, sign.name.slice(0, 3)),
      make('line', { ...line, x1: a[0], y1: a[1], x2: b[0], y2: b[1] }));
  });
  const fwd = make('path', { fill: 'none', stroke: '#5cc9a0', 'stroke-width': 3, 'stroke-linecap': 'round' });
  const back = make('path', { fill: 'none', stroke: '#f0845f', 'stroke-width': 5, 'stroke-linecap': 'round' });
  const sight = make('line', { stroke: 'currentColor', 'stroke-opacity': 0.7 });
  const earth = make('circle', { r: 8, fill: '#86b2e6' }), merc = make('circle', { r: 6, fill: '#e08b6f' }), seen = make('circle', { r: 6 });
  const earthName = make('text', { 'text-anchor': 'middle', fill: 'currentColor', 'font-size': 13 }, 'Earth');
  svg.append(make('circle', { ...line, cx: MID, cy: MID, r: 34 }), make('circle', { ...line, cx: MID, cy: MID, r: 78 }), fwd, back, sight,
    make('circle', { cx: MID, cy: MID, r: 10, fill: '#f4d078' }), earth, earthName, merc, seen);
  play.type = 'button';
  play.textContent = 'Play';
  Object.assign(slide, { type: 'range', min: '0', max: '364', step: '1', value: '0' });
  slide.setAttribute('aria-label', 'Day of the year');
  row.className = 'book-retro-row';
  row.append(play, slide);
  spans.className = 'book-retro-pick';
  say.textContent = 'Finding Mercury…';
  node.append(say, svg, row, spans);

  let data = null, timer = null, wanted = false;
  function draw() {
    if (!data) return;
    const d = Number(slide.value), now = data[d];
    let f = '', k = '';
    for (let i = 0; i < d; i += 1) {
      const seg = `M${data[i].P}L${data[i + 1].P}`;
      if (data[i].retro) k += seg; else f += seg;
    }
    fwd.setAttribute('d', f);
    back.setAttribute('d', k);
    set(earth, { cx: now.E[0], cy: now.E[1] });
    set(merc, { cx: now.M[0], cy: now.M[1] });
    set(earthName, { x: now.E[0], y: now.E[1] + (now.E[1] > MID ? 22 : -12) });
    set(seen, { cx: now.P[0], cy: now.P[1], fill: now.retro ? '#f0845f' : '#5cc9a0' });
    set(sight, { x1: now.E[0], y1: now.E[1], x2: now.P[0], y2: now.P[1] });
    const words = `${short(now.date)} · Mercury in ${SIGNS[signIndex(now.lon)].name}${now.retro ? ' · retrograde' : ''}`;
    if (say.textContent !== words) say.textContent = words;
  }
  const stop = () => { wanted = false; clearInterval(timer); timer = null; play.textContent = 'Play'; };
  const start = () => {
    stop();
    wanted = true;
    play.textContent = 'Pause';
    if (data) timer = setInterval(() => { slide.value = String((Number(slide.value) + 1) % 365); draw(); }, 60);
  };
  play.addEventListener('click', () => (wanted ? stop() : start()));
  slide.addEventListener('input', () => { stop(); draw(); });

  loadAstronomy().then((A) => {
    const geo = (ms) => bodyLongitude(A, 'Mercury', new Date(ms));
    data = Array.from({ length: 365 }, (_, d) => {
      const date = new Date(year, 0, 1 + d, 12), ms = date.getTime();
      const E = round(78, A.EclipticLongitude('Earth', date)), M = round(34, A.EclipticLongitude('Mercury', date));
      const retro = ((geo(ms + 432e5) - geo(ms - 432e5) + 540) % 360) - 180 < 0;
      const dx = M[0] - E[0], dy = M[1] - E[1], n = Math.hypot(dx, dy), u = [dx / n, dy / n];
      const ex = E[0] - MID, ey = E[1] - MID, b = ex * u[0] + ey * u[1], rad = 112 + (d / 364) * 46;
      const reach = -b + Math.sqrt(b * b - ex * ex - ey * ey + rad * rad);
      return { date, E, M, retro, lon: geo(ms), P: [E[0] + reach * u[0], E[1] + reach * u[1]] };
    });
    // a button for each backward stretch, to jump to it
    for (let d = 0; d < 365; d += 1) {
      if (!data[d].retro || (d && data[d - 1].retro)) continue;
      let end = d;
      while (end < 364 && data[end + 1].retro) end += 1;
      const b = document.createElement('button');
      b.type = 'button';
      // the day it actually turns, to the hour, so the label matches the almanac
      const turns = (i, was) => {
        let ms = data[i].date.getTime() - 864e5;
        while (ms < data[i].date.getTime() && (((geo(ms + 36e5) - geo(ms - 36e5) + 540) % 360) - 180 < 0) === was) ms += 36e5;
        return short(new Date(ms));
      };
      b.textContent = `${turns(d, false)} – ${turns(Math.min(end + 1, 364), true)}`;
      b.addEventListener('click', () => { slide.value = String(d); draw(); start(); });
      spans.append(b);
    }
    draw();
    if (wanted) start();
  }).catch(() => { say.textContent = 'The sky couldn’t be worked out just now. Try again in a moment.'; });

  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) start();
  return { node, stop, start };
}

/** Mercury through this year, or Earth passing Mars up close. @returns {{ node: HTMLElement, stop(): void }} */
export function retroDiagram() {
  const node = document.createElement('div'), pick = document.createElement('div');
  node.className = 'book-retro';
  pick.className = 'book-retro-pick';
  const views = { Mercury: mercuryYear(new Date().getFullYear()), Mars: passing('Mars') };
  const show = (key) => {
    for (const [name, view] of Object.entries(views)) { view.stop(); view.node.hidden = name !== key; }
    for (const b of pick.children) b.setAttribute('aria-pressed', String(b.textContent === key));
    if (key === 'Mercury' && !matchMedia('(prefers-reduced-motion: reduce)').matches) views.Mercury.start();
  };
  for (const key of Object.keys(views)) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = key;
    b.addEventListener('click', () => show(key));
    pick.append(b);
  }
  node.append(pick, views.Mercury.node, views.Mars.node);
  show('Mercury');
  return { node, stop: () => Object.values(views).forEach((v) => v.stop()) };
}
