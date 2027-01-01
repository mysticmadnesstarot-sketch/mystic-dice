// Earth and Mercury or Mars, seen from above the Sun: where Mars seems to be against the stars. Plays only when asked.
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
export function retroDiagram() {
  const node = document.createElement('div');
  node.className = 'book-retro';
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
  const pick = document.createElement('div');
  pick.className = 'book-retro-pick';
  let name = 'Mercury', p = PLANETS[name];
  const choices = Object.keys(PLANETS).map((key) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = key;
    b.addEventListener('click', () => choose(key));
    return b;
  });
  pick.append(...choices);
  node.append(pick, svg, row, say);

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
  function choose(key) {
    stop();
    name = key;
    p = PLANETS[key];
    Object.assign(slide, { min: String(-p.span), max: String(p.span), step: String(p.step) });
    slide.value = String(-p.span);
    marsName.textContent = key;
    set(inner, { r: Math.min(p.us, p.it) });
    set(outer, { r: Math.max(p.us, p.it) });
    for (const b of choices) b.setAttribute('aria-pressed', String(b.textContent === key));
    draw();
  }
  choose(name);
  return { node, stop };
}
