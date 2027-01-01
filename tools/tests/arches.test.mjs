import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
globalThis.self = globalThis.window = globalThis;
vm.runInThisContext(fs.readFileSync(new URL('../../public/astronomy-engine.js', import.meta.url), 'utf8'));
const { activeAspects } = await import('../../public/sky/arches.js');

const now = new Date('2027-01-01T21:00Z');
const list = activeAspects(globalThis.Astronomy, now);
const square = list.find((x) => x.a === 'Venus' && x.b === 'Jupiter');
assert.equal(square.angle, 90);
assert.ok(Math.abs(square.peak - new Date('2027-01-03T17:55Z')) < 20 * 60e3, square.peak.toISOString());
assert.ok(square.start < now && square.end > square.peak && !square.passed && square.exact);
assert.ok(square.motion[[square.a, square.b].indexOf('Venus')] > 0 && square.motion[[square.a, square.b].indexOf('Jupiter')] < 0, 'Jupiter is retrograde');
// coming peaks first, soonest at the top; then those just past, latest first
const coming = list.filter((x) => !x.passed), past = list.filter((x) => x.passed);
assert.deepEqual(list, [...coming, ...past]);
assert.ok(coming.every((x, i) => !i || x.peak >= coming[i - 1].peak));
assert.ok(past.every((x, i) => !i || x.peak <= past[i - 1].peak));
// a full moon is an opposition, and its peak is found
const full = activeAspects(globalThis.Astronomy, new Date('2027-01-22T06:00Z')).find((x) => x.angle === 180 && [x.a, x.b].includes('Moon') && [x.a, x.b].includes('Sun'));
assert.ok(Math.abs(full.peak - new Date('2027-01-22T12:17Z')) < 20 * 60e3, full.peak.toISOString());
console.log(`arches: ${list.length} active on Jan 1, checks pass`);
