// Run from repo root: node tools/tests/make-room.test.mjs
import { planRoom, planLift } from '../../public/table/make-room.js';
const assert = (v, m) => { if (!v) throw Error(m); };
const box = { l: .7, r: .7, b: 1.2, t: 1.2 }, surface = { minX: -9, maxX: 9, minY: -8, maxY: 7 };
const deck = (id, x, y) => ({ id, x, y, box });
const apart = (a, b) => Math.abs(a.x - b.x) >= 1.4 || Math.abs(a.y - b.y) >= 2.4;
const settle = (items, moved, opts) => { const m = new Map(planRoom(items, moved, { surface, ...opts }).map((i) => [i.id, i])); return items.map((i) => ({ ...i, ...m.get(i.id) })); };

assert(!planRoom([deck('a', 0, 0), deck('b', 3, 0)], ['b'], { surface }).length, 'nothing moves when there is room');
let out = settle([deck('a', 0, 0), deck('b', .5, .2)], ['b']);
assert(out[1].x === .5 && out[1].y === .2, 'what was just set down stays put');
assert(apart(out[0], out[1]), 'what it landed on moves aside');
out = settle([deck('a', 0, 0), deck('b', 1.6, 0), deck('c', -.6, 0)], ['c']);
for (const [i, j] of [[0, 1], [0, 2], [1, 2]]) assert(apart(out[i], out[j]), 'a crowd of three ends up clear of each other');
out = settle([deck('a', 0, 0), deck('b', .3, 0)], ['b'], { view: { minX: -2, maxX: 2, minY: -1.3, maxY: 1.3 } });
assert(out[0].x - .7 >= -2.01 && out[0].x + .7 <= 2.01, 'stays on the visible cloth when it fits');
console.log('make-room ok');

// An open fan: what it covers goes straight up, stacking, even past the view; the rest stays.
{
  const up = planLift([deck('a', 0, 0), deck('b', 0, 2), deck('c', 8, -2)], { surface, fixed: [deck('f', 0, 0)] });
  const at = new Map(up.map((m) => [m.id, m]));
  assert(at.get('a').x === 0 && at.get('b').x === 0 && at.get('b').y > at.get('a').y && at.get('a').y > 0 && !at.has('c'), 'covered decks lift straight up');
}
