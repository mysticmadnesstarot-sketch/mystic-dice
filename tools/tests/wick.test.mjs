// Run from repo root: node tools/tests/wick.test.mjs
import { TIPS, nextTip } from '../../public/table/wick.js';

const assert = (c, m) => { if (!c) throw Error(m); };
const table = { onTable: 0, faceUp: 0, reversed: 0, fanned: false, candleUnlit: true, readings: 0, gathers: 0, idle: 0 };
assert(nextTip(table, []) === null, 'says nothing while the reader is busy');
assert(nextTip({ ...table, idle: 2000 }, []).id === 'hello', 'introduces itself first');
assert(nextTip({ ...table, idle: 20000 }, ['hello']).id === 'shuffle', 'offers shuffling to a still table');
assert(nextTip({ ...table, idle: 20000, gathers: 1 }, ['hello', 'shuffle']).id === 'decks', 'decks after a first gather');
assert(nextTip(table, TIPS.map((t) => t.id), true) === null, 'each line is said once');
assert(!TIPS.some((t) => /\bAI\b|manifest/i.test(t.text)), 'voice rules');
const lesson = (over, seen = ['hello']) => nextTip({ ...table, idle: 20000, ...over }, seen, false, 'new')?.id;
assert(lesson({}) === 'n-draw', 'a first-timer is asked to draw');
assert(lesson({ onTable: 1 }) === 'n-turn', 'then to turn the card');
assert(lesson({ onTable: 1, faceUp: 1 }) === 'n-look', 'then to look before reading');
assert(nextTip({ ...table, idle: 20000 }, ['hello'], false, 'reader')?.id !== 'n-draw', 'readers get no lesson');
console.log('PASS: Wick waits, speaks once, and keeps to its lines');
