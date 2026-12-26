// Run from repo root: node tools/tests/ephemeris.test.mjs
import fs from 'node:fs';
import vm from 'node:vm';
import {
  norm, wrap, signIndex, formatDeg, meanNorthNode, bodyLongitude, dailyMotion,
  skySnapshot, nextStation, moonDetails, findAspects, SYNODIC_DAYS,
} from '../../public/sky/ephemeris.js';
import {
  getSkyMoment, setSkyMoment, resetSkyMoment, onSkyMoment, dayKey,
} from '../../public/sky/sky-date.js';

const assert = (v, m) => { if (!v) throw Error(m); };
const box = { window: {}, self: {}, Date };
box.globalThis = box;
vm.createContext(box);
vm.runInContext(fs.readFileSync('public/astronomy-engine.js', 'utf8'), box);
const A = box.Astronomy || box.window.Astronomy || box.self.Astronomy;

// Angle normalization
assert(norm(-10) === 350 && norm(370) === 10 && Math.abs(wrap(359) + 1) < 1e-9, 'angle helpers');
assert(signIndex(0) === 0 && signIndex(29.99) === 0 && signIndex(30) === 1 && signIndex(359.5) === 11, 'signIndex');
assert(formatDeg(30.5) === 'Taurus 0°', 'formatDeg');

// Reference date: Queen Elizabeth II, 1926-04-21 01:40 UTC (BST)
const liz = new Date('1926-04-21T01:40:00Z');
const snap = skySnapshot(A, liz, { includeOuter: true, includeNodes: true });
assert(snap.bodies.length === 12, `expected 12 bodies, got ${snap.bodies.length}`);
const lonOf = (n) => bodyLongitude(A, n, liz);
assert(Math.abs(lonOf('Sun') - 30.21) < 0.05, 'Sun lon');
assert(Math.abs(lonOf('Moon') - 132.12) < 0.08, 'Moon lon');
assert(signIndex(lonOf('Uranus')) === 11 && signIndex(lonOf('Neptune')) === 4 && signIndex(lonOf('Pluto')) === 3, 'outer signs');
const nn = meanNorthNode(liz), sn = lonOf('South Node');
assert(Math.abs(Math.abs(wrap(sn - nn)) - 180) < 0.001, 'nodes opposite');
assert(signIndex(nn) === 3, `North Node should be in Cancer in Apr 1926, got ${formatDeg(nn)}`);

// Mercury retrograde April 2024: stations retrograde ~Apr 1-2, direct ~Apr 25
const preRx = new Date('2024-03-25T12:00:00Z');
const midRx = new Date('2024-04-12T12:00:00Z');
assert(dailyMotion(A, 'Mercury', preRx) > 0, 'Mercury direct on 2024-03-25');
assert(dailyMotion(A, 'Mercury', midRx) < 0, 'Mercury retrograde on 2024-04-12');
const stRx = nextStation(A, 'Mercury', preRx);
assert(stRx && stRx.turnsTo === 'retrograde' && stRx.at > new Date('2024-03-31T00:00Z') && stRx.at < new Date('2024-04-03T00:00Z'), `Mercury Rx station ${stRx?.at?.toISOString()}`);
const stDir = nextStation(A, 'Mercury', midRx);
assert(stDir && stDir.turnsTo === 'direct' && stDir.at > new Date('2024-04-24T00:00Z') && stDir.at < new Date('2024-04-27T00:00Z'), `Mercury direct station ${stDir?.at?.toISOString()}`);
assert(nextStation(A, 'Sun', midRx) === null && nextStation(A, 'Moon', midRx) === null, 'luminaries never station');

// Moon details & eclipses around April 2024 total solar eclipse (2024-04-08 18:17 UT)
const preEcl = new Date('2024-04-01T12:00:00Z');
const md = moonDetails(A, preEcl);
assert(md.ageDays >= 0 && md.ageDays <= SYNODIC_DAYS, `ageDays bounds ${md.ageDays}`);
assert(md.nextPhases.length === 4, 'all 4 quarter phases');
assert(md.nextIngress && md.nextIngress.at > preEcl, 'next ingress in future');
assert(md.nextSolarEclipse && Math.abs(md.nextSolarEclipse.at - Date.parse('2024-04-08T18:17Z')) < 10 * 6e4, `total solar eclipse ${md.nextSolarEclipse?.at?.toISOString()}`);
assert(md.nextSolarEclipse.kind === 'total', `eclipse kind ${md.nextSolarEclipse.kind}`);
assert(md.nextLunarEclipse && md.nextLunarEclipse.at > preEcl, 'next lunar eclipse found');

// Aspects (intra & cross)
const listA = [{ name: 'Sun', lon: 10 }, { name: 'Moon', lon: 130.5 }, { name: 'Mars', lon: 101 }];
const intra = findAspects(listA, null, 5);
assert(intra.some((c) => c.a === 'Sun' && c.b === 'Moon' && c.angle === 120), 'Sun trine Moon');
assert(intra.some((c) => c.a === 'Sun' && c.b === 'Mars' && c.angle === 90), 'Sun square Mars');
const cross = findAspects([{ name: 'Sun', lon: 15 }], [{ name: 'Venus', lon: 196 }], 3);
assert(cross.length === 1 && cross[0].angle === 180, 'cross-chart opposition');

// Shared sky moment bus
const seen = [];
const off = onSkyMoment((d, src) => seen.push([dayKey(d), src]));
setSkyMoment(new Date(2025, 5, 15, 12, 0), 'volvelle');
assert(dayKey(getSkyMoment()) === '2025-06-15' && seen[0][0] === '2025-06-15' && seen[0][1] === 'volvelle', 'shared bus set');
resetSkyMoment('today');
assert(seen[1][1] === 'today', 'shared bus reset');
off();

console.log('ephemeris ok');
