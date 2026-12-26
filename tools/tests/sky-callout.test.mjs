// Run from repo root: node tools/tests/sky-callout.test.mjs
import fs from 'node:fs';
import vm from 'node:vm';
import { calloutSummary } from '../../public/sky/sky-callout.js';
import { instantFrom } from '../../public/sky/natal.js';

const assert = (v, m) => { if (!v) throw Error(m); };
const box = { window: {}, self: {}, Date };
box.globalThis = box;
vm.createContext(box);
vm.runInContext(fs.readFileSync('public/astronomy-engine.js', 'utf8'), box);
const A = box.Astronomy || box.window.Astronomy || box.self.Astronomy;

// 1. Total solar eclipse within 72h (2024-04-08T18:17Z)
const ecl = calloutSummary(A, new Date('2024-04-07T12:00:00Z'));
assert(ecl.tag === 'ECLIPSE' && /Solar Eclipse/i.test(ecl.headline), `eclipse: ${JSON.stringify(ecl)}`);

// 2. Full Moon within 48h (not an eclipse)
const fm = calloutSummary(A, new Date('2027-01-21T20:00:00Z'));
assert(fm.tag === 'FULL MOON' && /Full Moon in Leo/i.test(fm.headline), `full moon: ${JSON.stringify(fm)}`);

// 3. Planet station within 3 days (Mercury stations retrograde ~2024-04-01/02)
const st = calloutSummary(A, new Date('2024-03-31T12:00:00Z'));
assert(/STATION/.test(st.tag) && /Mercury stations retrograde/i.test(st.headline), `station: ${JSON.stringify(st)}`);

// 4. Normal day returns valid headline, subline, and illumination
const normal = calloutSummary(A, new Date('2026-12-26T22:00:00Z'));
assert(normal.headline.length > 6 && /^Sun in /.test(normal.subline) && normal.lit >= 0 && normal.lit <= 100, `normal: ${JSON.stringify(normal)}`);
assert(!/manifest/i.test(normal.headline + normal.subline + normal.personal), 'no banned words');

// 5. Personal birth chart hook (local only)
const liz = { name: 'Elizabeth', place: { name: 'London', lat: 51.51, lon: -0.15, zone: 'Europe/London' }, instant: instantFrom('1926-04-21', '02:40', 'Europe/London') };
const withNatal = calloutSummary(A, new Date('2026-12-26T22:00:00Z'), { natalRecord: liz });
assert(/Today’s|house/.test(withNatal.personal), `personal hook missing: ${JSON.stringify(withNatal)}`);

console.log('sky-callout ok:', normal.tag, '|', normal.headline, '|', normal.subline);
