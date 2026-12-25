// Run from repo root: node tools/tests/moon-days.test.mjs
import fs from 'node:fs'; import vm from 'node:vm';
const { moonFor, nearMoon, previewTime, previewHost, exactLine, pickSpot, WORDS, ourRitual } = await import('../../public/ritual/moon-days.js');
const assert = (v, m) => { if (!v) throw Error(m); };
const box = { window: {}, self: {}, Date }; box.globalThis = box; vm.createContext(box);
vm.runInContext(fs.readFileSync('public/astronomy-engine.js', 'utf8'), box);
const A = box.Astronomy || box.window.Astronomy || box.self.Astronomy;
const zone = (tz) => { process.env.TZ = tz; new Date().getTimezoneOffset(); };
const MIN = 6e4, HOUR = 60 * MIN;
// The next two of each (UT). The window is the same 24 hours in every time zone.
const MOONS = [['new', '2027-01-07T20:24Z', 'Capricorn'], ['full', '2027-01-22T12:17Z', 'Leo'], ['new', '2027-02-06T15:56Z', 'Aquarius'], ['full', '2027-02-20T23:24Z', 'Virgo']];
for (const tz of ['America/Los_Angeles', 'Pacific/Honolulu', 'UTC', 'Europe/Berlin', 'Asia/Tokyo', 'Pacific/Kiritimati']) {
  zone(tz);
  for (const [name, iso, sign] of MOONS) {
    const peak = Date.parse(iso), at = (ms) => moonFor(A, new Date(peak + ms)), tag = `${tz} ${iso}`;
    assert(!at(-24 * HOUR - 3 * MIN), `${tag}: not yet`);
    for (const ms of [-24 * HOUR + 3 * MIN, -12 * HOUR, -3 * MIN]) {
      const got = at(ms);
      assert(got?.name === name && got.sign === sign && Math.abs(got.at - peak) < 2 * MIN && got.id === `${name}-${iso.slice(0, 10)}`, `${tag}: ${JSON.stringify(got)}`);
    }
    assert(!at(3 * MIN) && !at(5 * 24 * HOUR), `${tag}: over at the exact moment`);
    const exact = +at(-3 * MIN).at;
    assert(moonFor(A, new Date(exact - 1000)) && !moonFor(A, new Date(exact + 1000)) && moonFor(A, new Date(exact - 24 * HOUR + 1000)) && !moonFor(A, new Date(exact - 24 * HOUR - 1000)), `${tag}: edges`);
  }
}
// The day named is the reader's own, either side of midnight.
const feb = (tz) => { zone(tz); const now = new Date('2027-02-20T20:00Z'); return exactLine(moonFor(A, now), now, 'en-US'); };
for (const [tz, want] of [['Europe/Berlin', /^Exact tomorrow at 12:2[34] AM.*Sunday, February 21$/], ['America/Los_Angeles', /^Exact today at 3:2[34] PM.*Saturday, February 20$/], ['Asia/Tokyo', /^Exact today at 8:2[34] AM.*Sunday, February 21$/]]) assert(want.test(feb(tz)), feb(tz));
zone('America/Los_Angeles');
const m = moonFor(A, new Date('2027-01-22T12:00Z'));
assert(/^It was exact today at 4:1\d AM/.test(exactLine(m, new Date('2027-01-22T13:00Z'), 'en-US')), 'afterwards, for someone still in the middle of it');
// The cheap check that decides whether to load the tables never misses a window.
let on = 0;
for (let t = Date.UTC(2026, 11, 1); t < Date.UTC(2032, 0, 1); t += 5 * HOUR) if (moonFor(A, new Date(t))) { on++; assert(nearMoon(t), new Date(t).toISOString()); }
assert(on > 550, 'enough Moons were checked');
for (const kind of ['new', 'full']) assert(moonFor(A, previewTime(A, kind))?.name === kind, `preview ${kind}`);
assert(!moonFor(A, previewTime(A, '2027-01-15')) && moonFor(A, previewTime(A, '2027-01-21T20:00')).name === 'full' && !previewTime(A, 'cheese') && !previewTime(A, ''), 'preview dates');
assert(previewHost('localhost') && previewHost('127.0.0.1') && previewHost('test-preview.mystic-dice.pages.dev') && !previewHost('cast.mysticmadnesstarot.com') && !previewHost('divinary.app') && !previewHost('mystic-dice.pages.dev'), 'preview hosts');
// It takes a clear place or none.
const unit = { l: 0.5, r: 0.5, b: 0.5, t: 0.5 }, spots = [{ x: 0, y: 0 }, { x: 3, y: 0 }], thing = (x) => ({ x, y: 0, box: unit });
assert(pickSpot(spots, unit, { items: [], keepClear: [] }) === spots[0] && pickSpot(spots, unit, { items: [thing(0.5)], keepClear: [] }) === spots[1], 'moves along');
assert(pickSpot(spots, unit, { items: [thing(0)], keepClear: [thing(3)] }) === null, 'a full table is left alone');
assert(!/manifest/i.test(JSON.stringify(WORDS) + ourRitual('Clarity')), 'copy');
console.log('moon days ok');
