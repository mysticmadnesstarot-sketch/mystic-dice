/**
 * Things on the cloth make room for each other. Whatever was just set down stays where it was put;
 * anything it landed on slides to the nearest open cloth.
 *
 * An item is { id, x, y, box: { l, r, b, t } }: how far it reaches left, right, toward the reader
 * and away from the reader, measured from its own position.
 */
const GAP = 0.14;
const MOVED = 0.06; // smaller than this is settling, not a move

function overlap(a, ax, ay, b, bx, by, gap = GAP) {
  const w = Math.min(ax + a.r, bx + b.r) - Math.max(ax - a.l, bx - b.l) + gap;
  const h = Math.min(ay + a.t, by + b.t) - Math.max(ay - a.b, by - b.b) + gap;
  return w > 0 && h > 0 ? w * h : 0;
}
const outside = (box, x, y, v) => Math.max(0, v.minX - (x - box.l)) + Math.max(0, x + box.r - v.maxX)
  + Math.max(0, v.minY - (y - box.b)) + Math.max(0, y + box.t - v.maxY);

/** Where each item should go. Returns only the ones that have to move. */
export function planRoom(items, movedIds, { surface, view = surface, keepClear = [], fixed = [] }) {
  const moved = new Set(movedIds);
  const order = [...items.filter((i) => moved.has(i.id)), ...items.filter((i) => !moved.has(i.id))];
  const settled = [...fixed], moves = []; // fixed (an open fan) never moves
  // True when something here would sit on the reader's side of the fan: decks are safer beyond it.
  const nearSide = (box, x, y) => fixed.some((f) => x + box.r > f.x - f.box.l && x - box.l < f.x + f.box.r && y - box.b < f.y + f.box.t);
  order.forEach((item, n) => {
    const later = order.slice(n + 1);
    const hits = (x, y) => settled.reduce((sum, o) => sum + overlap(item.box, x, y, o.box, o.x, o.y), 0);
    let at = { x: item.x, y: item.y };
    if (hits(at.x, at.y) > 0.02) {
      let best = null;
      const { l, r, b, t } = item.box;
      const x0 = surface.minX + l, x1 = surface.maxX - r, y0 = surface.minY + b, y1 = surface.maxY - t;
      const cols = Math.max(1, Math.round((x1 - x0) / 0.15)), rows = Math.max(1, Math.round((y1 - y0) / 0.15));
      for (let i = 0; i <= cols; i++) for (let j = 0; j <= rows; j++) {
        const x = x0 + (x1 - x0) * i / cols, y = y0 + (y1 - y0) * j / rows;
        let cost = Math.hypot(x - item.x, y - item.y) + (fixed.length ? 14 : 6) * outside(item.box, x, y, view)
          + (nearSide(item.box, x, y) ? 12 : 0);
        if (best && cost >= best.cost) continue;
        cost += 100 * hits(x, y); // never on top of something already in its place, if there is any other cloth
        for (const o of later) cost += 2 * overlap(item.box, x, y, o.box, o.x, o.y);
        for (const c of keepClear) cost += 1.5 * overlap(item.box, x, y, c.box, c.x, c.y, 0);
        if (!best || cost < best.cost) best = { x, y, cost };
      }
      if (best) {
        at = { x: best.x, y: best.y };
        moves.push({ id: item.id, x: at.x, y: at.y });
      }
    }
    settled.push({ ...item, ...at });
  });
  return moves;
}

/** An open fan stays on its deck; whatever it covers goes straight up the cloth, off the screen if it must. */
export function planLift(items, { surface, fixed }) {
  const settled = fixed.map((f) => ({ ...f, fan: true })), moves = [];
  for (const item of [...items].sort((a, b) => a.y - b.y)) {
    const top = surface.maxY - item.box.t;
    let y = item.y, hit;
    while (y < top && (hit = settled.find((o) => overlap(item.box, item.x, y, o.box, o.x, o.y, o.fan ? GAP : 0) > 0.02))) {
      y = Math.min(top, Math.max(y + 0.05, hit.y + hit.box.t + item.box.b + GAP));
    }
    if (y - item.y > MOVED) moves.push({ id: item.id, x: item.x, y });
    settled.push({ ...item, y });
  }
  return moves;
}

/**
 * Watches the table and slides things apart once a hand is off it.
 * `read()` returns { items, surface, view, keepClear }, or null while the table is busy.
 */
export function initMakeRoom({ read, move, done, reducedMotion = () => false }) {
  let last = new Map(), sliding = null, down = 0, next = 0, fan = '';
  const aside = new Map(); // who stepped out of the fan's way, and from where
  const pointers = new Set();
  const finish = () => {
    if (!sliding) return;
    for (const s of sliding.items) move(s.id, s.to.x, s.to.y);
    sliding = null;
    done?.();
    last = null; // read the resting places afresh
  };
  addEventListener('pointerdown', (e) => { pointers.add(e.pointerId); finish(); }, true);
  const lift = (e) => { pointers.delete(e.pointerId); down = performance.now(); };
  addEventListener('pointerup', lift, true);
  addEventListener('pointercancel', lift, true);
  addEventListener('blur', () => pointers.clear());

  return function step(now) {
    if (sliding) {
      const k = Math.min(1, Math.max(0, (now - sliding.start) / 340)), e = 1 - (1 - k) ** 3;
      if (k >= 1) { finish(); return; }
      for (const s of sliding.items) move(s.id, s.from.x + (s.to.x - s.from.x) * e, s.from.y + (s.to.y - s.from.y) * e);
      return;
    }
    if (pointers.size || now < next || now - down < 60) return;
    next = now + 90;
    const table = read();
    if (!table) return;
    const spots = new Map(table.items.map((i) => [i.id, i]));
    const slide = (moves, wait = 0) => {
      if (!moves.length) return;
      sliding = { start: now + wait, items: moves.map((m) => ({ id: m.id, from: { x: spots.get(m.id).x, y: spots.get(m.id).y }, to: { x: m.x, y: m.y } })) };
      if (reducedMotion()) finish();
    };
    const open = table.fixed?.[0], key = open ? `${open.x.toFixed(1)},${open.y.toFixed(1)}` : '';
    if (key !== fan) {
      fan = key;
      last = spots;
      let moves;
      if (key) {
        moves = planLift(table.items, table);
        for (const m of moves) aside.set(m.id, { from: aside.get(m.id)?.from || { x: spots.get(m.id).x, y: spots.get(m.id).y }, to: m });
      } else {
        // the fan is closed: go back, unless someone has since moved them
        moves = [...aside].filter(([id, a]) => spots.has(id) && Math.hypot(spots.get(id).x - a.to.x, spots.get(id).y - a.to.y) <= MOVED)
          .map(([id, a]) => ({ id, ...a.from }));
        aside.clear();
      }
      slide(moves, key ? 0 : 420); // going home waits for the fan to fold
      return;
    }
    if (!last) { last = spots; return; }
    const movedIds = table.items.filter((i) => {
      const was = last.get(i.id);
      return !was || Math.hypot(was.x - i.x, was.y - i.y) > MOVED;
    }).map((i) => i.id);
    last = spots;
    if (!movedIds.length) return;
    slide(planRoom(table.items, movedIds, table));
  };
}
