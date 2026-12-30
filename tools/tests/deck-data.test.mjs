// Every deck manifest parses, its card ids and names are unique, and every image it names exists.
// Also verifies every visible catalog deck is wired into TABLE_TOOLS and DRAWER_PREVIEWS with unique IDs.
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { DECK_CATALOG } from '../../public/cards/data/deck-registry.js';
import { TABLE_TOOLS } from '../../public/table/tools.js';
import { DRAWER_PREVIEWS } from '../../public/table/drawer-preview-data.js';

const root = new URL('../../public/cards/decks/', import.meta.url);
let decks = 0;
for (const entry of readdirSync(root, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;
  const base = new URL(`${entry.name}/`, root);
  const deck = JSON.parse(readFileSync(new URL('manifest.json', base), 'utf8'));
  for (const key of ['id', 'name']) {
    const values = deck.cards.map(card => card[key]);
    assert.deepEqual(values.filter((v, i) => values.indexOf(v) !== i), [], `${entry.name}: repeated card ${key}`);
  }
  for (const image of [deck.back?.image, ...deck.cards.map(card => card.image)]) {
    if (image) assert.ok(existsSync(new URL(image, base)), `${entry.name}: missing ${image}`);
  }
  decks++;
}
assert.ok(decks > 0);

const toolIds = TABLE_TOOLS.map(t => t.id);
assert.deepEqual(toolIds.filter((v, i) => toolIds.indexOf(v) !== i), [], 'TABLE_TOOLS has duplicate ids');
const toolIdSet = new Set(toolIds);
for (const entry of DECK_CATALOG.filter(d => !d.hiddenInDrawer)) {
  assert.ok(toolIdSet.has(entry.id), `DECK_CATALOG deck missing from TABLE_TOOLS: ${entry.id}`);
  assert.ok(entry.id in DRAWER_PREVIEWS, `DECK_CATALOG deck missing from DRAWER_PREVIEWS: ${entry.id}`);
}
console.log(`deck data ok (${decks} decks, ${toolIds.length} tools)`);
