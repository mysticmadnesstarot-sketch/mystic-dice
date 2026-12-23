import { planDrawerPages, planDesktopDrawerPages } from '../../public/table/drawer.js';
import { addRecent, recentBlock, systemOf } from '../../public/table/recents.js';
import { TABLE_TOOLS } from '../../public/table/tools.js';
const assert = (ok, msg) => { if (!ok) { console.log('FAIL', msg); process.exitCode = 1; } };
let ids = addRecent([], 'arcane', TABLE_TOOLS);
const decks = TABLE_TOOLS.filter(t => t.kind === 'deck').map(t => t.id);
for (const id of decks) ids = addRecent(ids, id, TABLE_TOOLS);
assert(ids.length === 10 && ids.includes('arcane'), 'dice box survives many decks');
assert(ids[0] === decks.at(-1), 'newest first');
assert(ids.some(id => systemOf(TABLE_TOOLS.find(t => t.id === id)) === 'tarot'), 'tarot kept');
assert(addRecent(ids, 'nope', TABLE_TOOLS) === ids, 'unknown ignored');
const rows = recentBlock(['arcane', ...decks], TABLE_TOOLS);
assert(rows.length === 2 && rows[0][0].id === 'arcane' && rows[1].length === 2, 'two columns: a box fills a row');
const page = planDrawerPages(TABLE_TOOLS, ids)[0];
assert(page.recent.size && page.every((r, i) => r[0].id === recentBlock(ids, TABLE_TOOLS)[i][0].id && r.length >= 3), 'recents lead and the catalog carries on');
for (const plan of [planDrawerPages, planDesktopDrawerPages]) {
  for (const history of [['arcane'], ['arcane', 'tarot', 'zodiac'], ids, []]) {
    const all = plan(TABLE_TOOLS, history).flat(2);
    assert(all.length === TABLE_TOOLS.length && new Set(all.map(t => t.id)).size === all.length, 'each tool once');
  }
}
assert(!planDrawerPages(TABLE_TOOLS)[0].recent, 'new visitors get the curated page');
const featured = planDrawerPages(TABLE_TOOLS, ids, 'rws-1909');
assert(featured[0].today.id === 'rws-1909' && !featured.flat(2).some(t => t.id === 'rws-1909'), 'today has its own column only');
assert(featured[0].every(r => r.length <= 4) && featured.flat(2).length === TABLE_TOOLS.length - 1, 'rows make room for it');
console.log('recents ok');
