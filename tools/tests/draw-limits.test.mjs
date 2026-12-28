import assert from 'node:assert/strict';
import { DeckModel } from '../../public/cards/engine/deck-model.js';

const manifest = { id: 'x', cards: Array.from({ length: 12 }, (_, i) => ({ id: 'c' + i, name: 'Card ' + i })) };
let spent = 0, left = 2;
globalThis.mmDraws = { closed: () => left <= 0, spent: () => { spent++; left--; } };
const m = new DeckModel(manifest);
assert.ok(m.drawTopCard());
assert.ok(m.drawTopCard());
assert.equal(spent, 2);
// Used up: no path takes another card from the deck.
assert.equal(m.drawTopCard(), null);
assert.equal(m.throwTopCard(), null);
assert.equal(m.beginHoldCard(m.deckIds.at(-1)), null);
assert.equal(m.popOrganicJumpers(2).length, 0);
m.fanDeck();
assert.equal(m.pickFromFan(m.fannedIds[0]), null);
// Cards already on the table still move, and moving one is not a new draw.
assert.ok(m.beginHoldCard(m.tableIds[0]));
m.releaseHeldToTable();
assert.equal(spent, 2);
// A saved table comes back without counting.
assert.ok(m.drawTopCard({ force: true }));
delete globalThis.mmDraws;
assert.ok(new DeckModel(manifest).drawTopCard());
console.log('draw limits ok');
