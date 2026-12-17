// Generated from tools/feedback.src.mjs by tools/cf.py. Edit that file, then rerun the script.
function make(ENV) {
const Netlify = { env: { get: (k) => ENV[k] } };
const getStore = ({ name }) => { if (!ENV.STORE) throw new Error('no store'); const P = name + ':'; return {
  get: (k) => ENV.STORE.get(P + k),
  set: (k, v) => ENV.STORE.put(P + k, v, (name === 'emails' || name === 'feedback') ? {} : { expirationTtl: 3456000 }),
  list: async (cursor) => { const r = await ENV.STORE.list({ prefix: P, cursor }); return { keys: r.keys.map((x) => x.name.slice(P.length)), cursor: r.list_complete ? null : r.cursor }; } }; };
// Beta feedback from the app. POST saves a note; GET lists them for the owner (owner cookie or ?key=EXPORT_KEY).
const OWNER_COOKIE = 'mmtc_owner_reset';
const ownerKey = () => String(Netlify.env.get('OWNER_RESET_KEY') || '');
const ownerReady = () => ownerKey().length >= 8 && Boolean(Netlify.env.get('ANTHROPIC_API_KEY'));
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
async function secureEqual(a, b) {
  const [ah, bh] = await Promise.all([a, b].map((x) => crypto.subtle.digest('SHA-256', new TextEncoder().encode(x))));
  let diff = 0; for (let i = 0; i < 32; i++) diff |= new Uint8Array(ah)[i] ^ new Uint8Array(bh)[i]; return diff === 0;
}
async function ownerSign(value) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(Netlify.env.get('ANTHROPIC_API_KEY')), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode('mmtc-owner-reset-v2:' + ownerKey() + ':' + value)));
}
async function isOwner(req) {
  if (!ownerReady()) return false;
  const token = (req.headers.get('cookie') || '').split(';').map((x) => x.trim()).find((x) => x.startsWith(OWNER_COOKIE + '='))?.slice(OWNER_COOKIE.length + 1) || '';
  const [expire, sig, extra] = token.split('.');
  if (extra || !/^\d{10}$/.test(expire || '') || !/^\w{64}$/.test(sig || '') || Number(expire) <= Math.floor(Date.now() / 1000)) return false;
  return secureEqual(sig, await ownerSign(expire));
}
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const S = (v, n) => String(v || '').replace(/[\u0000-\u0008\u000b-\u001f]/g, '').slice(0, n);

return async (req, context) => {
  let store;
  try { store = getStore({ name: 'feedback' }); } catch { return json({ error: 'Feedback is resting right now. Please try again later.' }, 503); }
  if (req.method === 'POST') {
    const origin = req.headers.get('origin');
    if (origin && origin !== new URL(req.url).origin) return json({ error: 'Not authorized.' }, 403);
    let b; try { b = await req.json(); } catch { return json({ error: 'That did not come through.' }, 400); }
    const text = S(b.text, 2000).trim();
    if (text.length < 3) return json({ error: 'Tell us a little more.' }, 400);
    const email = S(b.email, 254).trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email)) return json({ error: 'That email doesn\u2019t look right (or leave it blank).' }, 400);
    // light flood guard: 10 notes per connection per day
    const day = new Date().toISOString().slice(0, 10);
    const h = hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('mmtc-fb:' + ((context && context.ip) || 'unknown')))).slice(0, 24);
    const lim = getStore({ name: 'reading-limits' }), lk = 'fb:' + day + '/' + h;
    const n = Number(await lim.get(lk)) || 0;
    if (n >= 10) return json({ error: 'Thanks! That\u2019s plenty for today.' }, 429);
    await lim.set(lk, String(n + 1));
    const at = new Date().toISOString();
    await store.set(at + ':' + h.slice(0, 6), JSON.stringify({ at, text, email, page: S(b.page, 20), set: S(b.set, 20), url: S(b.url, 200), ua: S(req.headers.get('user-agent'), 160) }));
    return json({ ok: true });
  }
  const want = Netlify.env.get('EXPORT_KEY'), got = new URL(req.url).searchParams.get('key') || '';
  if (!(await isOwner(req)) && !(want && got === want)) return new Response('Not found', { status: 404 });
  const out = [];
  let cursor;
  do {
    const page = await store.list(cursor);
    for (const k of page.keys) { try { const v = JSON.parse((await store.get(k)) || 'null'); if (v) out.push(v); } catch {} }
    cursor = page.cursor;
  } while (cursor);
  out.sort((a, b) => (a.at < b.at ? 1 : -1));
  return json({ notes: out.slice(0, 200) });
};
}
export const onRequest = (ctx) => make(ctx.env)(ctx.request, { ip: ctx.request.headers.get('CF-Connecting-IP') });
