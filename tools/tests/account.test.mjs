import { DatabaseSync } from 'node:sqlite';
import { onRequest } from '../../functions/api/account.js';
import { mergeRecents } from '../../public/table/recents.js';
import { TABLE_TOOLS } from '../../public/table/tools.js';
const assert = (ok, msg) => { if (!ok) { console.log('FAIL', msg); process.exitCode = 1; } };
const sql = new DatabaseSync(':memory:');
sql.exec('CREATE TABLE counters (key TEXT PRIMARY KEY, value TEXT, expires INTEGER)');
const COUNTERS = { prepare: (q) => ({ bind: (...a) => ({
  first: async (col) => { const r = sql.prepare(q).get(...a); return r ? (col ? r[col] : r) : null; },
  run: async () => sql.prepare(q).run(...a) }) }) };
let mail;
globalThis.fetch = async (url, o) => { mail = JSON.parse(o.body); return new Response('{}'); };
const call = async (body, cookie, env = { COUNTERS, RESEND_API_KEY: 'x' }) => {
  const headers = { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) };
  const r = await onRequest({ env, request: new Request('https://t.dev/api/account', body ? { method: 'POST', headers, body: JSON.stringify(body) } : { headers }) });
  return { s: r.status, j: await r.json(), c: (r.headers.get('set-cookie') || '').split(';')[0] };
};
assert((await call(null, '', { COUNTERS })).j.ready === false, 'hidden without key');
assert((await call({ action: 'start', email: 'nope' })).s === 400, 'bad email');
assert((await call({ action: 'start', email: 'A@b.co' })).j.sent, 'sends');
assert((await call({ action: 'start', email: 'a@b.co' })).s === 429, 'one a minute');
let code = mail.subject.slice(0, 6);
const wrong = code === '000000' ? '111111' : '000000';
for (let i = 0; i < 5; i++) assert((await call({ action: 'verify', email: 'a@b.co', code: wrong })).s === 400, 'wrong');
assert((await call({ action: 'verify', email: 'a@b.co', code })).s === 400, 'locked after five tries');
sql.exec("DELETE FROM counters WHERE key LIKE 'acct:limit:%'");
await call({ action: 'start', email: 'a@b.co' }); code = mail.subject.slice(0, 6);
const ok = await call({ action: 'verify', email: 'a@b.co', code });
assert(ok.s === 200 && ok.j.email === 'a@b.co' && ok.c.length > 40, 'signs in');
assert((await call({ action: 'verify', email: 'a@b.co', code })).s === 400, 'code is single use');
await call({ action: 'save', recents: ['tarot', '<x>'], at: 5 }, ok.c);
assert((await call(null, ok.c)).j.recents.join() === 'tarot', 'saves clean recents');
assert((await call({ action: 'save', recents: [] })).s === 401, 'needs session');
assert((await call({ action: 'delete' }, ok.c)).s === 200, 'delete');
assert((await call(null, ok.c)).j.email === null, 'gone');
assert(mergeRecents(['rws-1909'], ['arcane', 'rws-1909'], TABLE_TOOLS).join() === 'rws-1909,arcane', 'merge');
console.log('account ok');
