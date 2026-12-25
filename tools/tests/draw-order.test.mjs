// Run from repo root: node tools/tests/draw-order.test.mjs
import { DeckModel } from '../../public/cards/engine/deck-model.js';
import { createPlaceholderTarotDeck } from '../../public/cards/data/deck-tarot-78.js';
import { buildCardReadingRequest } from '../../public/cards/engine/tarot-reader.js';
const assert = (v, m) => { if (!v) throw Error(m); };
const m = new DeckModel(createPlaceholderTarotDeck());
const draw = () => { const before = new Set(m.tableIds); (m.drawTopCardToTable || m.drawTop || m.drawTopCard).call(m, { faceUp: true }); return m.tableIds.find((id) => !before.has(id)); };
const drawn = [draw(), draw(), draw()];
m.flipCard(drawn[0]); m.flipCard(drawn[0]); // touching a card changes the stack, not the draw
const read = (model) => buildCardReadingRequest({ frameIndex: 0, entries: model.tableIds.map((id, i) => ({ card: model.getCard(id), x: -i, y: 0, faceUp: true, slotIndex: -1 })) }).payload.sections.map((s) => s.plain).join('|');
const names = drawn.map((id) => m.getCard(id).name + (m.getCard(id).reversed ? ' (reversed)' : '')).join('|');
assert(read(m) === names, `draw order: ${read(m)} vs ${names}`);
const again = new DeckModel(createPlaceholderTarotDeck());
assert(again.restore(m.snapshot()) && read(again) === names, 'draw order survives a reload');
m.gatherAllToDeck(); assert(drawn.every((id) => !m.getCard(id).drawnAt), 'gathering clears it');
console.log('draw order ok');
