import { DatabaseSync } from 'node:sqlite';
import { createHmac } from 'node:crypto';
import { onRequest } from '../../functions/api/account/pay.js';
const assert = (ok, msg) => { if (!ok) { console.log('FAIL', msg); process.exitCode = 1; } };
const sql = new DatabaseSync(':memory:');
sql.exec('CREATE TABLE counters (key TEXT PRIMARY KEY, value TEXT, expires INTEGER)');
const COUNTERS = { prepare: (q) => ({ bind: (...a) => ({
  first: async (col) => { const r = sql.prepare(q).get(...a); return r ? (col ? r[col] : r) : null; },
  run: async () => sql.prepare(q).run(...a), all: async () => ({ results: sql.prepare(q).all(...a) }) }) }) };
const hash = async (s) => Buffer.from(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))).toString('hex');
const token = 'a'.repeat(64), put = (k, v) => sql.prepare('INSERT OR REPLACE INTO counters VALUES (?,?,?)').run('acct:' + k, JSON.stringify(v), 253402300799);
put('s:' + await hash(token), { u: 'U', id: '1' }); put('u:U', { id: '1', email: 'a@b.co' });
let sent, reply = {};
globalThis.fetch = async (url, o) => { sent = { url, body: new URLSearchParams(o.body || '') }; return new Response(JSON.stringify(reply[url.replace('https://api.stripe.com/v1/', '')] || { url: 'https://pay' })); };
const env = { COUNTERS, STRIPE_SECRET_KEY: 'sk_test_x', STRIPE_WEBHOOK_SECRET: 'whsec_x', SELL_SINGLES: '1' };
const call = async (body, { cookie = 'mm_session=' + token, e = env, headers = {} } = {}) => {
  const h = { cookie, ...(body ? { 'content-type': 'application/json' } : {}), ...headers };
  const r = await onRequest({ env: e, request: new Request('https://t.dev/api/account/pay', body ? { method: 'POST', headers: h, body: typeof body === 'string' ? body : JSON.stringify(body) } : { headers: h }) });
  return { s: r.status, j: await r.json() };
};
const hook = (event, secret = 'whsec_x') => { const body = JSON.stringify(event), t = Math.floor(Date.now() / 1000); return call(body, { cookie: '', headers: { 'stripe-signature': `t=${t},v1=${createHmac('sha256', secret).update(t + '.' + body).digest('hex')}` } }); };
assert((await call(null, { e: { COUNTERS } })).j.ready === false, 'hidden without key');
const only = { ...env, SELL_SINGLES: undefined }, offered = (await call(null, { e: only })).j;
assert(offered.catalog.every((x) => x.month) && offered.deckCents === 0 && offered.bundles.length === 0, 'membership only by default');
assert((await call({ action: 'checkout', item: 'batch:sky' }, { e: only })).s === 400 && (await call({ action: 'checkout', item: 'deck:sola-busca' }, { e: only })).s === 400, 'singles and bundles refused');
assert((await call(null, { e: { COUNTERS, STRIPE_SECRET_KEY: 'sk_live_x' } })).j.ready === false, 'live key refused until allowed');
assert((await call({ action: 'checkout', item: 'member' }, { cookie: '' })).s === 401, 'needs sign-in');
assert((await call({ action: 'checkout', item: 'constructor' })).s === 400, 'unknown item');
assert((await call({ action: 'checkout', item: 'member' })).j.url === 'https://pay', 'checkout');
assert(sent.body.get('mode') === 'subscription' && sent.body.get('line_items[0][price_data][unit_amount]') === '499' && sent.body.get('managed_payments[enabled]') === 'true' && sent.body.get('subscription_data[metadata][user]') === 'U', 'checkout fields');
const bought = { type: 'checkout.session.completed', data: { object: { id: 'cs_1', status: 'complete', mode: 'payment', payment_status: 'paid', payment_intent: 'pi_1', customer: 'cus_1', metadata: { user: 'U', item: 'batch:sky' } } } };
assert((await hook(bought, 'wrong')).s === 400, 'bad signature');
assert((await hook(bought)).s === 200 && (await call(null)).j.owned.join() === 'batch:sky', 'grants');
assert((await call({ action: 'checkout', item: 'batch:sky' })).s === 409, 'no double buy');
await hook({ type: 'charge.refunded', data: { object: { refunded: true, payment_intent: 'pi_1' } } });
assert((await call(null)).j.owned.length === 0, 'refund removes');
await hook(bought);
assert((await call(null)).j.owned.length === 0, 'late notice does not restore a refund');
assert((await call({ action: 'checkout', item: 'deck:tarot' })).s === 400, 'free decks are not for sale');
assert((await call({ action: 'checkout', item: 'deck:sola-busca', name: 'Sola Busca Tarot', cents: 1 })).j.url === 'https://pay', 'buy one deck');
assert(sent.body.get('mode') === 'payment' && sent.body.get('line_items[0][price_data][unit_amount]') === '299' && sent.body.get('line_items[0][price_data][product_data][name]') === 'Divinary deck: Sola Busca Tarot', 'deck price is fixed by the server');
await hook({ type: 'checkout.session.completed', data: { object: { ...bought.data.object, id: 'cs_2', payment_intent: 'pi_2', metadata: { user: 'U', item: 'deck:sola-busca' } } } });
assert((await call(null)).j.owned.join() === 'deck:sola-busca', 'owns the deck');
await hook({ type: 'charge.refunded', data: { object: { refunded: true, payment_intent: 'pi_2' } } });
reply['subscriptions/sub_1'] = { id: 'sub_1', status: 'active', customer: 'cus_1', metadata: { user: 'U' }, items: { data: [{ current_period_end: Date.now() / 1000 + 86400 }] } };
await hook({ type: 'customer.subscription.updated', data: { object: { id: 'sub_1' } } });
assert((await call(null)).j.member === true, 'member');
reply['subscriptions/sub_1'].status = 'canceled';
await hook({ type: 'customer.subscription.deleted', data: { object: { id: 'sub_1' } } });
assert((await call(null)).j.member === false, 'ends');
reply['checkout/sessions/cs_12345678'] = { status: 'complete', metadata: { user: 'someone else', item: 'member' } };
assert((await call({ action: 'confirm', session: 'cs_12345678' })).s === 403, 'only your own checkout');
assert((await call({ action: 'manage' })).j.url === 'https://pay', 'manage');
// Weekly draws follow the account.
const d = new Date(), week = new Date(d - ((d.getUTCDay() + 6) % 7) * 86400000).toISOString().slice(0, 10);
const drawsNow = async () => (await (await onRequest({ env, request: new Request('https://t.dev/api/account/pay?week=' + week, { headers: { cookie: 'mm_session=' + token } }) })).json()).draws;
assert((await call({ action: 'draw', deck: 'x', week }, { cookie: '' })).s === 401, 'draws need an account');
assert((await call({ action: 'draw', deck: 'x', week: '2000-01-03' })).s === 400, 'old week refused');
await call({ action: 'draw', deck: 'x', week }); await call({ action: 'draw', deck: 'x', week });
assert((await drawsNow()).x === 2, 'draws counted');
// Dev AI readings: one to try signed out, the daily ones with an account.
const reading = (await import('../../functions/api/account/reading.js')).onRequest;
const allow = async (host, cookie) => (await reading({ env, request: new Request('https://' + host + '/api/account/reading', { headers: cookie ? { cookie: 'mm_session=' + token } : {} }) })).json();
const out = await allow('test-preview.x.pages.dev'), inn = await allow('test-preview.x.pages.dev', true), live = await allow('divinary.app');
assert(out.limit === 1 && out.signin === true, 'one free try');
assert(inn.limit === 3 && !inn.signin, 'account gets three');
assert(live.limit === 3 && !live.signin, 'live unchanged');
reply['subscriptions/sub_1'].status = 'active';
await hook({ type: 'customer.subscription.updated', data: { object: { id: 'sub_1' } } });
assert((await allow('test-preview.x.pages.dev', true)).limit === 10, 'member gets ten');
assert((await allow('divinary.app', true)).limit === 3, 'live unchanged for members');
const account = (await import('../../functions/api/account.js')).onRequest;
const remove = async () => (await account({ env, request: new Request('https://t.dev/api/account', { method: 'POST', headers: { cookie: 'mm_session=' + token, 'content-type': 'application/json' }, body: '{"action":"delete"}' }) })).status;
// Testers on the free list are members without paying, and only they are.
reply['subscriptions/sub_1'].status = 'canceled';
await hook({ type: 'customer.subscription.deleted', data: { object: { id: 'sub_1' } } });
const listed = { ...env, MEMBER_EMAILS: 'x@y.co, A@B.co' }, free = (await call(null, { e: listed })).j;
assert(free.member === true && free.comp === true, 'listed address is a member');
assert((await call(null, { e: { ...env, MEMBER_EMAILS: 'x@y.co' } })).j.member === false, 'unlisted address is not');
const freeReads = await (await reading({ env: listed, request: new Request('https://test-preview.x.pages.dev/api/account/reading', { headers: { cookie: 'mm_session=' + token } }) })).json();
assert(freeReads.limit === 10, 'listed address gets the member readings');
reply['subscriptions/sub_2'] = { id: 'sub_2', status: 'active', customer: 'cus_1', metadata: { user: 'U' }, current_period_end: Date.now() / 1000 + 86400 };
await hook({ type: 'customer.subscription.created', data: { object: { id: 'sub_2' } } });
assert((await remove()) === 409, 'no delete while still billing');
reply['subscriptions/sub_2'].cancel_at_period_end = true;
await hook({ type: 'customer.subscription.updated', data: { object: { id: 'sub_2' } } });
assert((await remove()) === 200, 'delete once cancelled');

// Single decks: the free ones are never for sale, and the list matches the app's.
const { readFileSync } = await import('node:fs');
const list = (f, name) => new RegExp('const ' + name + ' = new Set\\((\\[.*?\\])\\)').exec(readFileSync(new URL(f, import.meta.url), 'utf8'))[1];
if (list('../pay.src.mjs', 'FREE_DECKS') !== list('../../public/table/paid-preview.js', 'FREE')) throw new Error('free deck lists differ');

// Bundles never hold a free deck, a deck twice, or a deck that isn't in the library.
const { existsSync } = await import('node:fs');
const src = readFileSync(new URL('../pay.src.mjs', import.meta.url), 'utf8');
const inBundles = [...src.matchAll(/'batch:[a-z-]+': \{[^\n]*?decks: \[([^\]]*)\]/g)].flatMap((m) => [...m[1].matchAll(/'([\w-]+)'/g)].map((x) => x[1]));
const freeDecks = list('../pay.src.mjs', 'FREE_DECKS');
for (const [i, id] of inBundles.entries()) if (inBundles.indexOf(id) !== i || freeDecks.includes(`'${id}'`) || !existsSync(new URL(`../../public/cards/decks/${id}/manifest.json`, import.meta.url))) throw new Error('bad bundle deck ' + id);
if (!inBundles.length) throw new Error('no bundles found');

// One switch: live shows no locks and keeps the old reading allowance until payments are open.
const allowanceOn = async (extra) => (await (await reading({ env: { COUNTERS, ...extra }, request: new Request('https://divinary.app/api/account/reading', { headers: { 'cf-connecting-ip': '10.0.0.9' } }) })).json());
const closed = await allowanceOn({}), held = await allowanceOn({ STRIPE_SECRET_KEY: 'sk_live_x' }), opened = await allowanceOn({ STRIPE_SECRET_KEY: 'sk_live_x', STRIPE_LIVE_OK: 'yes' });
const testKey = await allowanceOn({ STRIPE_SECRET_KEY: 'sk_test_x' });
assert(testKey.limit === 3 && !testKey.signin, 'a test key never opens live');
assert(closed.limit === 3 && !closed.signin && held.limit === 3 && !held.signin, 'live allowance unchanged until payments open');
assert(opened.limit === 1 && opened.signin === true, 'signed out gets one try once payments are open');
if (!process.exitCode) console.log('pay: one switch ok');
