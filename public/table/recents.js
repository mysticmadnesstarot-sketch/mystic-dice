// Recently used tools, saved on this device. The newest tool of each system
// (tarot, oracle, dice) is never pushed out by heavy use of another.
const KEY = 'mm_recent_tools_v1';
export const RECENT_MAX = 10;
const ORACLE = new Set(['celestial-tiles', 'animal-arcana', 'game-of-hope-1799', 'mantegna-tarocchi',
  'caraglio-gods', 'egyptian-pantheon', 'yoshitoshi-moon', 'aesop-fables', 'bauer-folklore']);
export function systemOf(item) {
  if (item.kind !== 'deck') return 'dice';
  return ORACLE.has(item.id) ? 'oracle' : 'tarot';
}

export function addRecent(ids, id, items, max = RECENT_MAX) {
  const byId = new Map(items.map(t => [t.id, t]));
  if (!byId.has(id)) return ids;
  const next = [id, ...ids.filter(x => x !== id && byId.has(x))];
  while (next.length > max) {
    // Drop the oldest tool that isn't the only trace of its system.
    const seen = new Set();
    const keep = next.map(x => { const s = systemOf(byId.get(x)); const first = !seen.has(s); seen.add(s); return first; });
    next.splice(keep.lastIndexOf(false), 1);
  }
  return next;
}

export function readRecents() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(v) ? v.filter(x => typeof x === 'string') : [];
  } catch { return []; }
}

export function recordRecent(id, items) {
  try { localStorage.setItem(KEY, JSON.stringify(addRecent(readRecents(), id, items))); } catch {}
}

/** The Recent drawer page: up to two rows, newest first. A box is as wide as two cards. */
export function recentPage(ids, items) {
  const byId = new Map(items.map(t => [t.id, t]));
  const rows = [[]];
  let used = 0;
  for (const item of ids.map(id => byId.get(id)).filter(Boolean)) {
    const mm = item.kind === 'deck' ? 70 : 160;
    if (rows.at(-1).length === 5 || used + mm > 440) {
      if (rows.length === 2) break;
      rows.push([]);
      used = 0;
    }
    rows.at(-1).push(item);
    used += mm;
  }
  return rows.filter(row => row.length);
}
