// Run from repo root: node tools/tests/sky-day.test.mjs
process.env.TZ = 'America/Los_Angeles';
import fs from 'node:fs';
import vm from 'node:vm';
const { daySky } = await import('../../public/sky/day.js');
const { instantFrom } = await import('../../public/sky/natal.js');
const assert = (v, m) => { if (!v) throw Error(m); };
const box = { window: {}, self: {}, Date }; box.globalThis = box; vm.createContext(box);
vm.runInContext(fs.readFileSync('public/astronomy-engine.js', 'utf8'), box);
const A = box.Astronomy || box.window.Astronomy || box.self.Astronomy;
const on = (day, opts) => daySky(A, day, { now: new Date('2026-12-28T23:00:00-08:00'), ...opts });
const words = (d) => d.sky.map((x) => x.text).join(' | ');

let d = on('2024-04-08');
assert(/Total solar eclipse in Aries/.test(d.sky[0].text), `eclipse day leads with it: ${words(d)}`);
d = on('2026-12-23');
assert(/Full Moon in Cancer/.test(d.sky[0].text) && d.moon.name === 'Full Moon', `full Moon on its own day: ${words(d)}`);
assert(!/Full Moon/.test(words(on('2026-12-22'))) && !/Full Moon/.test(words(on('2026-12-24'))), 'and only on that day');
assert(/Sun moves into Capricorn/.test(words(on('2026-12-21'))), `solstice: ${words(on('2026-12-21'))}`);
d = on('2026-12-28');
assert(d.today && d.sky.length <= 2 && d.you === null, 'today, short, and no chart yet');
assert(!on('2026-12-27').today, 'yesterday is not today');
for (let i = 1; i <= 28; i++) for (const x of on(`2026-02-${String(i).padStart(2, '0')}`).sky) assert(x.text && !/undefined|NaN|null/.test(x.text + x.more), `plain words: ${x.text}`);
console.log('sky-day ok:', words(d), '|', d.moon.name, d.moon.sign);
