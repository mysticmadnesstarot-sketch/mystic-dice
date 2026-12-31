// The small gold chart in the journal, and the way it opens: up, then tipping back into the orrery's sky.
import { skySnapshot } from './ephemeris.js?v=2';
import { loadNatal, chartFor } from './natal.js?v=5';
import { __draw as drawWheel } from './astrolabe.js?v=128';
import { gem } from './gems.js?v=8';

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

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

/**
 * The flat wheel grows to fill the screen, tips back, and its stones rise into the sky.
 * `arrive` opens the orrery underneath once the screen is covered.
 */
export function unfold(from, A, moment, arrive) {
  if (still() || !from || !document.body.animate) { arrive(); return; }
  const veil = document.createElement('div');
  veil.className = 'wheel-veil';
  const wheel = document.createElement('canvas');
  const size = Math.min(innerWidth * 0.96, innerHeight * 0.74, 720);
  const sky = paintWheel(wheel, A, moment, size);
  const left = (innerWidth - size) / 2, top = (innerHeight - size) / 2;
  Object.assign(wheel.style, { position: 'absolute', left: `${left}px`, top: `${top}px` });
  const night = document.createElement('div');
  night.className = 'wheel-night';
  veil.append(night, wheel);
  document.body.appendChild(veil);
  veil.setAttribute('aria-hidden', 'true');

  const scale = from.width / size, dx = from.left + from.width / 2 - innerWidth / 2, dy = from.top + from.height / 2 - innerHeight / 2;
  night.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 560, fill: 'forwards', easing: 'ease-out' });
  wheel.animate([{ transform: `translate(${dx}px, ${dy}px) scale(${scale})` }, { transform: 'none' }], { duration: 760, easing: 'cubic-bezier(.2,.75,.2,1)', fill: 'both' });

  let done = false, timers = [];
  const finish = () => {
    if (done) return;
    done = true;
    timers.forEach(clearTimeout);
    veil.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 520, fill: 'forwards' }).onfinish = () => veil.remove();
  };
  const rise = () => {
    arrive(); // the night is opaque now, so the sky can be set up behind it
    wheel.animate([
      { transform: 'none', opacity: 1 },
      { transform: `perspective(1100px) translateY(${size * 0.2}px) rotateX(66deg) scale(1.06)`, opacity: 0.85, offset: 0.7 },
      { transform: `perspective(1100px) translateY(${size * 0.34}px) rotateX(74deg) scale(1.12)`, opacity: 0 },
    ], { duration: 1300, fill: 'forwards', easing: 'cubic-bezier(.45,0,.3,1)' });
    // the stones leave the plate and go up to where they stand
    const dpr = Math.min(2, devicePixelRatio || 1), R = size * 0.455;
    sky.bodies.slice(0, 10).forEach((b, i) => {
      const r = Math.max(9, size * 0.027), box = r * 4;
      const stone = document.createElement('canvas');
      stone.width = stone.height = Math.round(box * dpr);
      const g = stone.getContext('2d');
      g.scale(dpr, dpr);
      gem(g, box / 2, box / 2, r, b.name);
      const a = Math.PI - ((b.lon % 360) * Math.PI) / 180;
      const x = left + size / 2 + Math.cos(a) * R * 0.76, y = top + size / 2 + Math.sin(a) * R * 0.76;
      Object.assign(stone.style, { position: 'absolute', left: `${x - box / 2}px`, top: `${y - box / 2}px`, width: `${box}px`, height: `${box}px`, opacity: '0' });
      veil.appendChild(stone);
      const lift = -(y * 0.55) - (i % 4) * 18;
      stone.animate([
        { transform: 'none', opacity: 0 },
        { transform: `translate(${(x - innerWidth / 2) * 0.06}px, ${lift * 0.3}px) scale(1.5)`, opacity: 1, offset: 0.3 },
        { transform: `translate(${(x - innerWidth / 2) * 0.35}px, ${lift}px) scale(.45)`, opacity: 0 },
      ], { duration: 1500, delay: i * 45, fill: 'both', easing: 'cubic-bezier(.35,0,.2,1)' });
    });
    timers.push(setTimeout(finish, 1500));
  };
  timers.push(setTimeout(rise, 1150)); // long enough to read the chart as a chart
  veil.addEventListener('click', () => { if (!wheel.getAnimations().some((a) => a.effect.getTiming().duration === 1300)) { timers.forEach(clearTimeout); arrive(); } finish(); });
}
