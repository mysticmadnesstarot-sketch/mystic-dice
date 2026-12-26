import { accessFor, spendDraw, weekOf, WEEKLY_FREE_DRAWS } from '../../public/table/access.js';
const assert = (ok, msg) => { if (!ok) { console.log('FAIL', msg); process.exitCode = 1; } };
const mon = new Date(2026, 11, 28), sun = new Date(2027, 0, 3), next = new Date(2027, 0, 4);
assert(weekOf(mon) === '2026-12-28' && weekOf(sun) === '2026-12-28' && weekOf(next) === '2027-01-04', 'weeks start Monday');
assert(accessFor('a').state === 'free', 'everything is free by default');
let used = null;
for (let i = 0; i < WEEKLY_FREE_DRAWS; i++) { assert(accessFor('a', { premium: ['a'], used, date: mon }).canDraw, 'ten draws'); used = spendDraw(used, 'a', mon); }
assert(accessFor('a', { premium: ['a'], used, date: sun }).state === 'used-up', 'runs out');
assert(accessFor('a', { premium: ['a'], used, date: next }).left === WEEKLY_FREE_DRAWS, 'comes back');
assert(accessFor('b', { premium: ['a', 'b'], used, date: mon }).left === WEEKLY_FREE_DRAWS, 'per deck');
for (const [o, state] of [[{ member: true }, 'member'], [{ owned: ['a'] }, 'owned'], [{ featured: 'a' }, 'featured']]) assert(accessFor('a', { premium: ['a'], used, date: mon, ...o }).state === state, state);
