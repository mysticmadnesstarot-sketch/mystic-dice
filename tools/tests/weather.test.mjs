// The day's weather: every pair of planets has words, the same day reads the same, and a chart adds a second forecast.
import fs from 'node:fs';
import vm from 'node:vm';
const { dayWeather, forecast, pairKey, SKIES } = await import('../../public/sky/weather.js');
const assert = (c, m) => { if (!c) throw Error(m); };
const box = { window: {}, self: {}, Date }; box.globalThis = box; vm.createContext(box);
vm.runInContext(fs.readFileSync('public/astronomy-engine.js', 'utf8'), box);
const A = box.Astronomy || box.window.Astronomy || box.self.Astronomy;

const P = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto'];
for (const a of P) for (const b of P) {
  const f = forecast([{ a, b, verb: 'squares', size: 1 }, { a, b, verb: 'trines', size: 0.5 }], 7);
  assert(f.items.length === 2 && f.items.every((x) => x.weather && x.handle && x.example), `words for ${pairKey(a, b)}`);
}
assert(forecast([], 1).sky === 'Quiet' && SKIES.length === 5, 'a quiet day says so');

const natal = { instant: Date.parse('1990-05-17T21:30:00Z'), place: { lat: 46.2, lon: -119.2, zone: 'America/Los_Angeles' } };
const one = dayWeather(A, '2026-12-30', { natal }), again = dayWeather(A, '2026-12-30', { natal });
assert(JSON.stringify(one) === JSON.stringify(again), 'the same day reads the same');
assert(one.everyone.items.length && one.you, 'a chart adds their own');
assert(dayWeather(A, '2026-12-30').you === null, 'no chart, no personal forecast');
for (const it of [...one.everyone.items, ...one.you.items]) assert(/(peak|Peak|closest|Closest|close as)/.test(it.when) && /(gone after|long while)/.test(it.when), `each angle says its dates: ${it.when}`);
for (const it of [...one.everyone.items, ...one.you.items]) assert(/ in (Aries|Taurus|Gemini|Cancer|Leo|Virgo|Libra|Scorpio|Sagittarius|Capricorn|Aquarius|Pisces) .* in [A-Z][a-z]+\. .*may lean toward /.test(it.signs), `each angle names its signs: ${it.signs}`);
let quiet = 0;
for (let i = 1; i <= 28; i++) if (!dayWeather(A, `2027-02-${String(i).padStart(2, '0')}`).everyone.items.length) quiet++;
assert(quiet < 3, 'almost every day has something to say');
console.log('PASS: the weather has words for every pair, holds still for a day, and reads a chart when there is one');
