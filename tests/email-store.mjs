// Email records: written to D1, old KV records still read, export lists each address once.
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { onRequest as photo } from '../functions/api/photo.js';
import { onRequest as emails } from '../functions/api/emails.js';
const sql = new DatabaseSync(':memory:');
sql.exec(readFileSync(new URL('../tools/counters.sql', import.meta.url), 'utf8'));
const db = { prepare: q => ({ bind: (...a) => ({
  first: async col => { const r = sql.prepare(q).get(...a); return r ? (col ? r[col] : r) : null; },
  run: async () => sql.prepare(q).run(...a),
  all: async () => ({ results: sql.prepare(q).all(...a) }) }) }) };
const kv = new Map([['emails:old@example.com', JSON.stringify({ email: 'old@example.com', first: '2026-01-01', optin: true, photos: 4 })],
  ['emails:kvonly@example.com', JSON.stringify({ email: 'kvonly@example.com', optin: false })]]);
let puts = 0;
const env = { COUNTERS: db, EXPORT_KEY: 'k', STORE: {
  get: async k => kv.get(k) ?? null, put: async () => { puts++; throw new Error('KV daily put limit'); },
  list: async ({ prefix }) => ({ keys: [...kv.keys()].filter(k => k.startsWith(prefix)).map(name => ({ name })), list_complete: true }) } };
const save = email => photo({ env, request: new Request('https://divinary.app/api/photo', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'email', email }) }) });
await save('new@example.com'); await save('old@example.com');
const csv = await (await emails({ env, request: new Request('https://divinary.app/api/emails?key=k') })).text();
for (const e of ['new', 'old', 'kvonly']) assert.equal(csv.split(`"${e}@example.com"`).length - 1, 1, e);
assert.match(csv, /"old@example.com","yes","","2026-01-01",.*"4"/);
assert.equal(puts, 0);
console.log('PASS: emails save to D1 without KV writes, old records kept, export has no duplicates.');
