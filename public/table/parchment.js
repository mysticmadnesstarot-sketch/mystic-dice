// The crow's torn parchment, drawn in code: three ragged layers and a few creases that
// crumple open from a wad and shut again. No image assets.

const NS = 'http://www.w3.org/2000/svg';
const PAD = 18, IN_MS = 260, OUT_MS = 190;

const rand = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// Points round a w×h strip, torn: small teeth with the odd long one
function torn(w, h, grow, tooth, r) {
  const pts = [];
  const side = (x0, y0, x1, y1, nx, ny) => {
    const len = Math.hypot(x1 - x0, y1 - y0), n = Math.max(3, Math.round(len / 11));
    for (let i = 0; i < n; i++) {
      const k = (i + (i ? (r() - 0.5) * 0.7 : 0)) / n;
      const d = grow + (r() - 0.5) * tooth + (r() > 0.86 ? tooth * 0.8 : 0);
      pts.push([x0 + (x1 - x0) * k + nx * d, y0 + (y1 - y0) * k + ny * d]);
    }
  };
  side(0, 0, w, 0, 0, -1);
  side(w, 0, w, h, 0.5, 0);
  side(w, h, 0, h, 0, 1);
  side(0, h, 0, 0, -0.5, 0);
  return pts;
}

/** Puts the parchment behind `box`'s content. open() plays it in; close(done) plays it out. */
export function initParchment(box) {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'wick-sheet');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = '<linearGradient id="wickTan" x1="0" x2="1" y1="0" y2="0.25"><stop offset="0" stop-color="#d9b98e"/><stop offset=".45" stop-color="#eedab5"/><stop offset=".8" stop-color="#f0dcb6"/><stop offset="1" stop-color="#d8b88d"/></linearGradient>';
  Object.assign(svg.style, { position: 'absolute', overflow: 'visible', pointerEvents: 'none' });
  box.prepend(svg);
  const paint = [['#f8eed8', 0.72], ['#f0ddbb', 0.85], ['url(#wickTan)', 1]];
  const creases = [['#fff6e2', 0.16], ['#a9814f', 0.08], ['#fff6e2', 0.12], ['#a9814f', 0.06], ['#fff6e2', 0.1]];
  const shape = () => { const p = document.createElementNS(NS, 'polygon'); svg.appendChild(p); return p; };
  const layers = paint.map(([fill, o]) => { const p = shape(); p.setAttribute('fill', fill); p.setAttribute('fill-opacity', o); return p; });
  const folds = creases.map(([fill]) => { const p = shape(); p.setAttribute('fill', fill); return p; });
  let w = 0, h = 0, sheets = [], tris = [], at = 0, run = 0, seed = 7;

  const measure = () => {
    w = box.offsetWidth; h = box.offsetHeight;
    const r = rand(seed);
    sheets = [torn(w, h, 8, 11, r), torn(w, h, 4, 10, r), torn(w, h, -1, 7, r)];
    const core = sheets[2], any = () => core[Math.floor(r() * core.length)];
    tris = creases.map(() => [any(), any(), [w * (0.15 + r() * 0.7), h * (0.2 + r() * 0.6)]]);
    Object.assign(svg.style, { left: -PAD + 'px', top: -PAD + 'px', width: w + PAD * 2 + 'px', height: h + PAD * 2 + 'px' });
  };

  // t: 0 a wad, 1 flat
  const render = (t) => {
    at = t;
    const e = 1 - (1 - t) ** 3, frame = Math.round(t * 7); // jumps in steps, like paper crackling
    const move = ([x, y], i) => {
      const r = rand(1 + ((i * 131 + frame * 7919) % 100000));
      r(); r();
      const wad = 0.1 + r() * 0.3, loose = (1 - e) * 26 + Math.sin(Math.PI * t) * 7;
      const px = w / 2 + (x - w / 2) * (wad + (1 - wad) * e) + (r() - 0.5) * loose;
      const py = h / 2 + (y - h / 2) * (wad + (1 - wad) * e) + (r() - 0.5) * loose;
      return `${(px + PAD).toFixed(1)},${(py + PAD).toFixed(1)}`;
    };
    layers.forEach((p, i) => p.setAttribute('points', sheets[i].map((q, j) => move(q, j + i * 301)).join(' ')));
    folds.forEach((p, i) => {
      p.setAttribute('points', tris[i].map((q, j) => move(q, 900 + i * 5 + j)).join(' '));
      p.setAttribute('fill-opacity', (creases[i][1] + (1 - e) * 0.45).toFixed(2));
    });
    box.style.setProperty('--ink', Math.max(0, (t - 0.55) / 0.45).toFixed(2));
    svg.style.opacity = Math.min(1, t * 3);
  };

  const play = (to, ms, done) => {
    cancelAnimationFrame(run);
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) { render(to); done?.(); return; }
    const from = at, t0 = performance.now();
    const step = (now) => {
      const k = Math.min(1, Math.max(0, (now - t0) / ms));
      render(from + (to - from) * k);
      if (k < 1) run = requestAnimationFrame(step); else done?.();
    };
    run = requestAnimationFrame(step);
  };

  new ResizeObserver(() => { if (box.offsetWidth && (box.offsetWidth !== w || box.offsetHeight !== h)) { measure(); render(at); } }).observe(box);
  return {
    open() { seed += 1; at = 0; measure(); render(0); play(1, IN_MS); },
    close(done) { play(0, OUT_MS, done); },
  };
}
