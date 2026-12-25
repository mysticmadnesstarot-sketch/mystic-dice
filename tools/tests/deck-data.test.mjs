// Every deck manifest parses, its card ids and names are unique, and every image it names exists.
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';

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
console.log(`deck data ok (${decks} decks)`);
