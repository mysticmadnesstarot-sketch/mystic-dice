// Run from repo root: node tools/tests/sky-cinema.test.mjs
import fs from 'node:fs';
import vm from 'node:vm';
import {
  ascendantLon, midheavenLon, eclipticToHorizontal, equatorialToHorizontal, buildTimeFlight,
} from '../../public/sky/sky-cinema.js';
import { chartFor, instantFrom } from '../../public/sky/natal.js';
import { wrap, DAY_MS } from '../../public/sky/ephemeris.js';

const assert = (v, m) => { if (!v) throw Error(m); };
const box = { window: {}, self: {}, Date };
box.globalThis = box;
vm.createContext(box);
vm.runInContext(fs.readFileSync('public/astronomy-engine.js', 'utf8'), box);
const A = box.Astronomy || box.window.Astronomy || box.self.Astronomy;

// 1. Ascendant matches natal.js across northern & southern latitudes, and lies right on the Eastern horizon
const places = [
  { name: 'London', lat: 51.51, lon: -0.15, zone: 'Europe/London', date: '1926-04-21', time: '02:40' },
  { name: 'Sydney', lat: -33.87, lon: 151.21, zone: 'Australia/Sydney', date: '1992-08-14', time: '14:20' },
  { name: 'Tokyo', lat: 35.68, lon: 139.65, zone: 'Asia/Tokyo', date: '2001-03-05', time: '07:15' },
  { name: 'New York', lat: 40.71, lon: -74.01, zone: 'America/New_York', date: '2026-12-26', time: '18:30' },
];
for (const p of places) {
  const inst = new Date(instantFrom(p.date, p.time, p.zone));
  const asc = ascendantLon(A, inst, p);
  const mc = midheavenLon(A, inst, p);
  const chart = chartFor(A, { place: p, instant: inst.getTime() });
  assert(Math.abs(wrap(asc - chart.asc)) < 0.05, `${p.name} asc mismatch: ${asc} vs ${chart.asc}`);
  assert(Number.isFinite(mc) && mc >= 0 && mc < 360, `${p.name} mc invalid: ${mc}`);
  const hp = eclipticToHorizontal(A, asc, 0, inst, p);
  assert(Math.abs(hp.alt) < 0.15 && hp.az > 0 && hp.az < 180, `${p.name} asc horizon: alt=${hp.alt}, az=${hp.az}`);
}

// 2. Equatorial star projection stays bounded
const st = equatorialToHorizontal(100, 20, 100, 40);
assert(st.alt > 69 && st.alt < 71, `zenith-ish meridian star alt=${st.alt}`);

// 3. Time-flight engine: short (exact ephemeris), medium, and multi-year (compressed capped revolutions)
const d0 = new Date('2026-12-26T20:00:00Z');
const d1Day = new Date(d0.getTime() + DAY_MS);
const fShort = buildTimeFlight(A, d0, d1Day, { includeOuter: true, startNow: 0 });
assert(fShort.duration > 0, 'short flight has duration');
const sEnd = fShort.sample(fShort.duration + 10);
assert(sEnd.done && sEnd.bodies.length === 10, 'short flight ends cleanly');

const d100 = new Date('1926-04-21T01:40:00Z');
const fLong = buildTimeFlight(A, d0, d100, { includeOuter: true, startNow: 0 });
assert(fLong.dir === -1 && fLong.duration > 2000, '100-year rewind');
// Verify every planet starts at snap0, ends at exact snap1, and revolutions stay capped (<= 6.5 turns)
const s0 = fLong.sample(0);
const s1 = fLong.sample(fLong.duration + 50);
for (let i = 0; i < fLong.snap0.bodies.length; i++) {
  assert(Math.abs(wrap(s0.bodies[i].lon - fLong.snap0.bodies[i].lon)) < 0.01, `start lon mismatch ${i}`);
  assert(Math.abs(wrap(s1.bodies[i].lon - fLong.snap1.bodies[i].lon)) < 0.01, `end lon mismatch ${i}`);
  assert(Math.abs(fLong.deltas[i]) <= 6.5 * 360, `turns uncapped for ${fLong.snap0.bodies[i].name}: ${fLong.deltas[i] / 360}`);
}

// 4. Reduced motion lands instantly
const fRM = buildTimeFlight(A, d0, d100, { reducedMotion: true });
assert(fRM.duration === 0 && fRM.sample(0).done, 'reduced motion immediate');

console.log('sky-cinema ok');
