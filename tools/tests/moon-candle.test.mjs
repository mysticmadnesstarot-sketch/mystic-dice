// Run from repo root: node tools/tests/moon-candle.test.mjs
const { heightOf, endFor, wake, spent, leftWords, LEAST } = await import('../../public/ritual/burn.js');
const assert = (v, m) => { if (!v) throw Error(m); };
const HOUR = 36e5, T = Date.UTC(2027, 0, 22), peak = T + 12 * HOUR, near = (a, b) => Math.abs(a - b) < 1e-6;
const c = { rite: { id: 'full', name: 'full', peak }, height: 1, lit: true, litAt: T, endsAt: endFor(peak, T) };
assert(c.endsAt === peak && near(heightOf(c, T), 1) && near(heightOf(c, T + 6 * HOUR), 0.5) && heightOf(c, peak) === 0 && heightOf(c, peak + HOUR) === 0, 'burns down to the Moon');
const out = { ...c, lit: false, endsAt: 0, height: heightOf(c, T + 6 * HOUR) };
assert(near(heightOf(out, T + 9 * HOUR), 0.5), 'put out, it keeps its height');
const again = { ...out, lit: true, litAt: T + 9 * HOUR, endsAt: endFor(peak, T + 9 * HOUR) };
assert(near(heightOf(again, T + 9 * HOUR), 0.5) && near(heightOf(again, T + 10.5 * HOUR), 0.25) && heightOf(again, peak) === 0, 'relit, it goes on from there');
assert(endFor(peak, peak - 6e4) === peak - 6e4 + LEAST && endFor(peak, peak + HOUR) === peak + HOUR + LEAST, 'never less than ten minutes');
const slept = wake({ ...c }, peak + HOUR);
assert(slept && !slept.lit && spent(slept), 'a stub waits if the app was closed');
assert(wake({ ...c }, peak + 25 * HOUR) === null && wake({ ...slept }, peak + 25 * HOUR) === null, 'and is cleared a day later');
assert(wake({ rite: c.rite, height: 1, lit: false }, peak + 1) === null && wake({ rite: c.rite, height: 1, lit: false }, peak - 1), 'one that was never lit leaves with the Moon');
// Ordinary candles, old and new, are as they were.
const old = { x: 1, y: 2, lit: true, endsAt: T + 6e5, minutes: 10, kind: 'Release', words: '' };
assert(heightOf(old, T + 5e5) === 1 && wake({ ...old }, T).lit && !wake({ ...old }, T + HOUR).lit && wake({ ...old, lit: false, endsAt: 0 }, T + 1e12) && wake({ ...old, endsAt: 0 }, T + 1e12).lit && wake(null) === null, 'ordinary candles');
assert(leftWords(20e3) === '1 minute' && leftWords(47 * 6e4) === '47 minutes' && leftWords(HOUR) === '1 hour' && leftWords(2.25 * HOUR) === '2 hours and 15 minutes' && leftWords(17.6 * HOUR) === '18 hours', 'plain words');
console.log('moon candle ok');
