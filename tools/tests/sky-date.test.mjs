// Run from repo root: node tools/tests/sky-date.test.mjs
process.env.TZ = 'America/Los_Angeles';
import fs from 'node:fs'; import vm from 'node:vm';
const { dayKey, momentOf, stepDay, stepMonth, stepYear, splitFlapParts, inRange, nextMoons } = await import('../../public/sky/sky-date.js');
const assert = (v, m) => { if (!v) throw Error(m); };
const box = { window: {}, self: {}, Date }; box.globalThis = box; vm.createContext(box);
vm.runInContext(fs.readFileSync('public/astronomy-engine.js', 'utf8'), box);
const A = box.Astronomy || box.window.Astronomy || box.self.Astronomy;
const near = (at, iso, m) => assert(Math.abs(at - Date.parse(iso)) < 2 * 6e4, `${m}: ${at?.toISOString()}`);
// Published times (USNO), UT
let m = nextMoons(A, '2024-03-20'); // full 25 March 07:00 UT, new 8 April 18:21 UT
assert(m[0].name === 'full' && m[1].name === 'new', 'soonest first');
near(m[0].at, '2024-03-25T07:00Z', 'full Moon'); near(m[1].at, '2024-04-08T18:21Z', 'new Moon');
near(nextMoons(A, '2024-03-25')[0].at, '2024-03-25T07:00Z', 'a full Moon early in the shown day still counts');
m = nextMoons(A, '1999-12-20'); near(m[0].at, '1999-12-22T17:31Z', 'full 1999'); near(m[1].at, '2000-01-06T18:14Z', 'new 2000');
assert(nextMoons(A, '1900-01-01').length === 2 && nextMoons(A, '2100-12-31').length === 2, 'both ends of the range');
assert(stepDay('2024-02-28', 1) === '2024-02-29' && stepDay('2023-12-31', 1) === '2024-01-01' && stepDay('2024-03-11', -1) === '2024-03-10', 'steps');
assert(stepDay('1900-01-01', -1) === null && stepDay('2100-12-31', 1) === null, 'range ends');
assert(!inRange('0019-05-05') && !inRange('') && !inRange('2023-02-30') && inRange('1900-01-01') && inRange('2100-12-31'), 'range');
for (let d = '2024-01-01'; d < '2024-12-31'; d = stepDay(d, 1)) assert(dayKey(momentOf(d)) === d, d);
const now = new Date(2026, 11, 24, 21, 5); assert(momentOf('2026-12-24', now) === now, 'today is this moment');
// Split-flap parts & month/year stepping
const sf = splitFlapParts('2026-05-06');
assert(sf.month === 'MAY' && sf.day === '06' && sf.year === '2026', 'splitFlapParts');
assert(stepMonth('2026-01-31', 1) === '2026-02-28', 'stepMonth clamps non-leap Feb');
assert(stepMonth('2024-01-31', 1) === '2024-02-29', 'stepMonth keeps leap Feb 29');
assert(stepMonth('2026-01-15', -1) === '2025-12-15', 'stepMonth wraps year back');
assert(stepMonth('1900-01-01', -1) === null && stepMonth('2100-12-31', 1) === null, 'stepMonth bounds');
assert(stepYear('2024-02-29', 1) === '2025-02-28', 'stepYear clamps leap day');
assert(stepYear('2024-02-29', 4) === '2028-02-29', 'stepYear preserves leap day');
assert(stepYear('1900-01-01', -1) === null && stepYear('2100-12-31', 1) === null, 'stepYear bounds');
console.log('sky dates ok');
