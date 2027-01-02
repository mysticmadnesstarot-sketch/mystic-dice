import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { onRequest } from '../../functions/api/account/reading.js';
import '../../public/table/reading-copy.js';
const sql = new DatabaseSync(':memory:');
sql.exec('CREATE TABLE counters (key TEXT PRIMARY KEY, value TEXT, expires INTEGER)');
const COUNTERS = { prepare: q => ({ bind: (...a) => ({
  first: async col => { const r = sql.prepare(q).get(...a); return r ? (col ? r[col] : r) : null; },
  run: async () => sql.prepare(q).run(...a), all: async () => ({ results: sql.prepare(q).all(...a) })
}) }) };
const env = { COUNTERS, ANTHROPIC_API_KEY: 'test' };
const oldFetch = globalThis.fetch;
let sent, reply = { summary: 'The Fool opens a possibility.', sections: { focus: 'Explore the next step.' } };
globalThis.fetch = async (url, o) => {
  sent = JSON.parse(o.body);
  return new Response(JSON.stringify({ content: [{ text: JSON.stringify(reply) }] }));
};
const call = async (body, ip = '1.2.3.4') => (await onRequest({ env, request: new Request('https://test-preview.x.pages.dev/api/account/reading', {
  method: 'POST', headers: { 'content-type': 'application/json', 'CF-Connecting-IP': ip }, body: JSON.stringify(body)
}) })).json();
const payload = { set: 'cards', q: 'What can I learn?', castText: 'The Fool', sections: [{ id: 'focus', title: 'Focus', plain: 'The Fool' }] };
try {
  let r = await call(payload);
  assert.equal(r.mode, 'ai');
  assert.equal(r.reading.summary, reply.summary);
  assert.match(sent.system, /everyone can develop their intuitive gift/i);
  assert.match(sent.system, /care/);
  assert.equal(r.signin, true);
  assert.equal(r.resetAt, null);
  reply = { care: 'Please reach out to someone you trust.', summary: 'Should not appear', sections: { focus: 'Should not appear' } };
  r = await call(payload, '1.2.3.5');
  assert.equal(r.reading.care, reply.care);
  assert.equal(r.reading.summary, '');
  assert.deepEqual(r.reading.sections, {});
  const now = new Date('2027-01-02T12:00:00Z');
  const budget = { left: 2, limit: 3, resetAt: '2027-01-03T00:00:00Z' };
  assert.match(mmReadingCopy.allowanceText(budget, false, now), /^2 of 3 AI readings left · Resets (today|tomorrow) at /);
  assert.equal(mmReadingCopy.allowanceText({ signin: true, limit: 1, left: 0 }), 'Create a free account for 3 AI readings a day.');
  assert.equal(mmReadingCopy.resetLabel({ signin: true }), '');
  console.log('PASS: common reading philosophy, care-only response and allowance copy');
} finally { globalThis.fetch = oldFetch; }
