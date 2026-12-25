// Run from repo root: node tools/tests/chart.test.mjs
import { createRequire } from 'node:module';
import { instantFrom, chartFor, natalAspects, signIndex, houseOf } from '../../public/sky/natal.js';
import { chartFacts, SIGN_NAMES } from '../../public/sky/chart-reading.js';
import fs from 'node:fs'; import vm from 'node:vm';
const assert = (v, m) => { if (!v) throw Error(m); };
const box = { window: {}, self: {}, Date }; box.globalThis = box; vm.createContext(box);
vm.runInContext(fs.readFileSync('public/astronomy-engine.js', 'utf8'), box);
const A = box.Astronomy || box.window.Astronomy || box.self.Astronomy;
// Queen Elizabeth II, 21 April 1926, 2:40 London: Sun 0 Taurus, Moon 12 Leo, Capricorn rising (21 Capricorn)
const record = { place: { lat: 51.51, lon: -0.15, zone: 'Europe/London', name: 'London' }, instant: instantFrom('1926-04-21', '02:40', 'Europe/London') };
const chart = chartFor(A, record), at = (n) => chart.bodies.find((b) => b.name === n).lon;
assert(Math.abs(at('Sun') - 30.2) < .3, 'Sun ' + at('Sun')); assert(Math.abs(at('Moon') - 132.1) < .5, 'Moon ' + at('Moon'));
assert(Math.abs(chart.asc - 291.4) < 1, 'rising ' + chart.asc);
assert(SIGN_NAMES[signIndex(at('Uranus'))] === 'Pisces' && SIGN_NAMES[signIndex(at('Neptune'))] === 'Leo' && SIGN_NAMES[signIndex(at('Pluto'))] === 'Cancer', 'outer planets');
assert(houseOf(at('Sun'), chart.asc) === 5, 'whole sign house'); assert(natalAspects(chart).length > 3, 'natal aspects');
const f = chartFacts(A, record, [{ arcana: 'major', name: 'The Hierophant' }, { arcana: 'major', name: 'Strength' }, { arcana: 'minor', name: 'Two of Cups', suitName: 'Cups' }, { arcana: 'oracle', name: 'The Sun' }]);
assert(f.line === 'Taurus Sun · Leo Moon · Capricorn rising', f.line);
assert(f.links.length === 2 && /Taurus.*Sun/.test(f.links[0]) && /Leo.*Moon/.test(f.links[1]), f.links.join('; '));
assert(!JSON.stringify(f).match(/1926|London|51\.5/), 'no birth date or place leaves the device');
const g = chartFacts(A, { ...record, timeUnknown: true });
assert(!/rising/.test(g.line) && !g.placed.some((p) => /house|rising/.test(p)), 'no houses without a birth time');
console.log('chart ok', f.placed.join('; '));
