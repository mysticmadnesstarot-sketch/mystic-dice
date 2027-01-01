// The small gold chart in the journal.
import { skySnapshot } from './ephemeris.js?v=2';
import { loadNatal, chartFor } from './natal.js?v=5';
import { __draw as drawWheel } from './astrolabe.js?v=226';

/** Paints the chart on a square canvas: today's sky around the outside, their own chart within. */
const marbles = (track, hits) => hits.filter((h) => h.kind === 'body' && h.body.track === track).map((h) => ({ name: h.body.name, lon: h.body.lon, x: h.x, y: h.y }));

export function paintWheel(canvas, A, moment, size, tilt = 0.45) {
  const record = loadNatal(), natal = record ? chartFor(A, record) : null;
  const sky = skySnapshot(A, moment, { includeOuter: true });
  const dpr = Math.min(3, devicePixelRatio || 1);
  const tall = Math.round(size * tilt) + (tilt < 1 ? 8 : 0); // three-quarter view: shorter on the page, a step toward the orrery
  canvas.width = Math.round(size * dpr);
  canvas.height = Math.round(tall * dpr);
  canvas.style.width = `${size}px`;
  canvas.style.height = `${tall}px`;
  const g = canvas.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, size, tall);
  g.translate(size / 2, tall / 2); g.scale(1, tilt); g.translate(-size / 2, -size / 2);
  const { hits } = drawWheel(g, {
    cx: size / 2, cy: size / 2, R: size * 0.48, tilt, tags: false,
    mode: 'natal', natalChart: natal, vacant: !natal, skyBodies: sky.bodies,
    detail: 1, rete: 0, stoneScale: 1.08, open: true, hang: 0.999, reach: -size, // no chain: it lies flat on the page
  });
  // where everything landed, so the sky view can pick these planets up and carry them
  const houses = natal?.asc !== null && natal?.asc !== undefined;
  for (const h of hits) h.y = tall / 2 + (h.y - size / 2) * tilt; // where they show on the page
  return { tilt, sky, houses, ref: houses ? Math.floor((((natal.asc % 360) + 360) % 360) / 30) * 30 : 0, planets: marbles('transit', hits), natal: marbles('natal', hits) };
}
