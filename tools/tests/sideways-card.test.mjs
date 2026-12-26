import test from 'node:test';
import assert from 'node:assert/strict';
import { DeckPhysicsSim } from '../../public/cards/engine/physics-sim.js';
import { DeckModel } from '../../public/cards/engine/deck-model.js';

test('wide art reads upright on the table once face up, and only then', () => {
  const model = new DeckModel({ cards: [{ id: 'up', sideways: true }, { id: 'down', sideways: true }, { id: 'tall' }] });
  const sim = new DeckPhysicsSim(model);
  assert.ok(model.restore({ deck: [], table: [['up', 1, 0, 0, 1, 0, 1], ['down', 0, 0, 0, 2, 0, 2], ['tall', 1, 0, 0, 3, 0, 3]] }));
  for (let i = 0; i < 240; i++) sim.step(1 / 60);
  const rz = (id) => Math.round(sim.bodies.get(id).rz * 180 / Math.PI);
  assert.equal(rz('up'), -90);
  assert.equal(rz('down'), 0);
  assert.equal(rz('tall'), 0);
});
