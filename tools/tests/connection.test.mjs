// Run from repo root: node tools/tests/connection.test.mjs
import fs from 'node:fs'; import vm from 'node:vm';
import { instantFrom, chartFor, loadNatal } from '../../public/sky/natal.js';
import { contacts, contactLine, loadOther, otherForm } from '../../public/sky/connection.js';
import { addChart } from '../../public/sky/chart-reading.js';
const assert = (v, m) => { if (!v) throw Error(m); };
const box = { window: {}, self: {}, Date }; box.globalThis = box; vm.createContext(box);
vm.runInContext(fs.readFileSync('public/astronomy-engine.js', 'utf8'), box);
const A = box.Astronomy || box.window.Astronomy || box.self.Astronomy;
const born = (name, date, time, zone, lat, lon) => ({ name, place: { name, lat, lon, zone }, instant: instantFrom(date, time, zone) });
// Two published charts. The longitudes below come from the Swiss Ephemeris for the same moments.
const liz = born('Elizabeth', '1926-04-21', '02:40', 'Europe/London', 51.51, -0.15), phil = born('Philip', '1921-06-10', '21:46', 'Europe/Athens', 39.62, 19.92);
const a = chartFor(A, liz), b = chartFor(A, phil), lon = (c, n) => c.bodies.find((x) => x.name === n).lon;
const NAMES = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'];
for (const [c, wants] of [[a, [30.21, 132.12, 4.66, 343.96, 320.87, 322.51, 234.45]], [b, [79.35, 142.25, 103.53, 35.72, 84.59, 160.78, 168.34]]])
  wants.forEach((want, i) => assert(Math.abs(lon(c, NAMES[i]) - want) < 0.03, `${NAMES[i]} ${lon(c, NAMES[i])} not ${want}`));
const list = contacts(a, b), has = (m, t, angle) => list.find((c) => c.mine === m && c.theirs === t && c.angle === angle);
assert(has('Mars', 'Moon', 180) && has('Mars', 'Sun', 120) && !has('Sun', 'Venus', 0), JSON.stringify(list));
const firstFar = list.findIndex((c) => !c.near); assert(firstFar < 0 || list.slice(firstFar).every((c) => !c.near), 'Sun to Mars lead');
assert(list.filter((c) => c.near).every((c, i, l) => !i || l[i - 1].off <= c.off), 'closest first');
for (const c of list) { const line = contactLine(c, 'Philip'); assert(!/undefined|\d|score|compatib/.test(line) && line.split('. ').length === 1, line); }
// No birth time: no rising sign, and that Moon makes no contacts, on either side
const vague = chartFor(A, { ...phil, timeUnknown: true });
assert(vague.asc === null && !contacts(a, vague).some((c) => c.theirs === 'Moon') && !contacts(vague, a).some((c) => c.mine === 'Moon'), 'unknown time');
// The other person has a separate place on the device and never goes out with a reading
const store = { 'mmtc-natal-v1': JSON.stringify(liz), [otherForm.key]: JSON.stringify(phil), 'mmtc-chart-reading': 'on' };
globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: (k) => { delete store[k]; } };
globalThis.window = { Astronomy: A };
assert(otherForm.key !== 'mmtc-natal-v1' && loadNatal().name === 'Elizabeth' && loadOther().name === 'Philip', 'separate keys');
const withOther = await addChart({ sections: [] }, []); assert(withOther.chart, 'own chart still goes with the reading');
delete store[otherForm.key]; assert(loadOther() === null, 'removable');
assert(JSON.stringify(withOther) === JSON.stringify(await addChart({ sections: [] }, [])), 'a reading is the same with or without the other person');
for (const f of ['public/sky/chart-reading.js', 'public/cards/app.js']) assert(!/connection\.js|natal-other/.test(fs.readFileSync(f, 'utf8')), f);
console.log('connection ok', list.slice(0, 5).map((c) => contactLine(c, 'Philip')).join(' '));
