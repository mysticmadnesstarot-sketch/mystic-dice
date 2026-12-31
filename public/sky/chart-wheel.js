// The small gold chart in the journal.
import { skySnapshot } from './ephemeris.js?v=2';
import { loadNatal, chartFor } from './natal.js?v=5';
import { __draw as drawWheel } from './astrolabe.js?v=132';

/** Paints the chart on a square canvas: today's sky around the outside, their own chart within. */
export function paintWheel(canvas, A, moment, size) {
  const record = loadNatal(), natal = record ? chartFor(A, record) : null;
  const sky = skySnapshot(A, moment, { includeOuter: true });
  const dpr = Math.min(3, devicePixelRatio || 1);
  canvas.width = canvas.height = Math.round(size * dpr);
  canvas.style.width = canvas.style.height = `${size}px`;
  const g = canvas.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, size, size);
  drawWheel(g, {
    cx: size / 2, cy: size / 2, R: size * 0.455,
    mode: 'natal', natalChart: natal, vacant: !natal, skyBodies: sky.bodies,
    detail: 1, rete: 0, stoneScale: 1.25, open: true, hang: 0.999, reach: -size, // no chain: it lies flat on the page
  });
  return sky;
}
