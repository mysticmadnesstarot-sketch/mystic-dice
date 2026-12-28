// Generated from tools/track.src.mjs by tools/cf.py. Edit that file, then rerun the script.
function make(ENV) {
const Netlify = { env: { get: (k) => ENV[k] } };
const getStore = ({ name }) => {
  const P = name + ':', db = ENV.COUNTERS;
  const now = () => Math.floor(Date.now() / 1000);
  // Counters and email records live in D1; older KV entries are still read.
  // Email rows share the counters table, with a far-future expiry so they are never treated as expired.
  const keep = ['emails', 'preview-emails'].includes(name), until = () => keep ? 253402300799 : now() + 3456000;
  if (db && ['reading-limits', 'voice-usage', 'events', 'emails', 'preview-emails'].includes(name)) {
    const legacy = ENV.STORE;
    return {
      get: async k => {
        const v = await db.prepare('SELECT value FROM counters WHERE key = ? AND expires > ?').bind(P+k, now()).first('value');
        return v ?? (legacy ? await legacy.get(P+k) : null);
      },
      set: async (k,v) => db.prepare('INSERT INTO counters (key,value,expires) VALUES (?,?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value, expires=excluded.expires').bind(P+k,v,until()).run(),
      reserve: async (k,used,limit) => {
        const t = now();
        const row = await db.prepare('INSERT INTO counters (key,value,expires) VALUES (?,?,?) ON CONFLICT(key) DO UPDATE SET value=CASE WHEN expires <= ? THEN excluded.value ELSE CAST(CAST(value AS INTEGER)+1 AS TEXT) END, expires=excluded.expires WHERE expires <= ? OR CAST(value AS INTEGER) < ? RETURNING value').bind(P+k,String(used+1),t+3456000,t,t,limit).first();
        return row ? Number(row.value) : null;
      },
      refund: async k => db.prepare('UPDATE counters SET value=CAST(MAX(0,CAST(value AS INTEGER)-1) AS TEXT) WHERE key=? AND expires>?').bind(P+k,now()).run(),
      list: async cursor => {
        if (cursor?.phase === 'kv') {
          const r = await legacy.list({prefix:P,cursor:cursor.after});
          return {keys:r.keys.map(x=>x.name.slice(P.length)),cursor:r.list_complete?null:{phase:'kv',after:r.cursor}};
        }
        const r = await db.prepare('SELECT key FROM counters WHERE key >= ? AND key < ? AND key > ? AND expires > ? ORDER BY key LIMIT 500').bind(P,P+'￿',cursor?.after||P,now()).all();
        const keys = r.results.map(x=>x.key.slice(P.length));
        return {keys,cursor:keys.length===500?{phase:'d1',after:r.results[499].key}:legacy?{phase:'kv'}:null};
      }
    };
  }
  if (!ENV.STORE) throw new Error('no store'); return {
  get: (k) => ENV.STORE.get(P + k),
  set: (k, v) => ENV.STORE.put(P + k, v, name === 'emails' ? {} : { expirationTtl: 3456000 }),
  list: async (cursor) => { const r = await ENV.STORE.list({ prefix: P, cursor }); return { keys: r.keys.map((x) => x.name.slice(P.length)), cursor: r.list_complete ? null : r.cursor }; } }; };
// Anonymous usage counts for the app (no cookies, no personal data).
// POST: one record per browser tab session per page, overwritten as the session goes on.
// GET:  daily totals, owner only (owner cookie from the reading unlock, or ?key=EXPORT_KEY).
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
const EVENTS = new Set(['visit', 'cast', 'reading', 'photo', 'draw', 'cardReading', 'shop', 'share', 'homescreen', 'new', 'back', 'mins', 'drawer', 'openbox', 'homeask', 'homeadd', 'daily', 'used']);

return async (req) => {
  const host = new URL(req.url).hostname;
  const prefix = host.startsWith('test-preview.') || (host.endsWith('.pages.dev') && host !== 'mystic-dice.pages.dev') ? 'preview:' : '';
  let store;
  try { store = getStore({ name: 'events' }); } catch { return json({ error: 'unavailable' }, 503); }

  if (req.method === 'POST') {
    if (await isOwner(req)) return new Response(null, { status: 204 }); // don't count Matthew's own testing
    let b; try { b = await req.json(); } catch { return new Response(null, { status: 400 }); }
    const sid = String((b && b.sid) || '').replace(/[^a-z0-9]/gi, '').slice(0, 24);
    const page = (b && b.p) === 'cards' ? 'cards' : 'dice';
    if (sid.length < 8) return new Response(null, { status: 400 });
    const c = {};
    for (const [k, v] of Object.entries((b && b.c) || {}).slice(0, 60)) {
      const key = String(k).slice(0, 60), n = Math.min(500, Math.max(0, Math.floor(Number(v) || 0)));
      if (n && /^[a-zA-Z]+(:[a-z0-9-]+)?$/.test(key) && EVENTS.has(key.split(':')[0])) c[key] = n;
    }
    const src = String((b && b.src) || '').replace(/[^a-z0-9_-]/gi, '').slice(0, 30);
    const day = new Date().toISOString().slice(0, 10);
    await store.set(prefix + day + ':' + sid + ':' + page, JSON.stringify({ p: page, src, c }));
    return new Response(null, { status: 204 });
  }

  const want = Netlify.env.get('EXPORT_KEY'), got = new URL(req.url).searchParams.get('key') || '';
  if (!(await isOwner(req)) && !(want && got === want)) return new Response('Not found', { status: 404 });
  const days = {};
  let cursor;
  const seen = new Set();
  do {
    const page = await store.list(cursor);
    for (const k of page.keys) {
      if (prefix ? !k.startsWith(prefix) : k.startsWith('preview:')) continue;
      if (seen.has(k)) continue;
      seen.add(k);
      const day = k.slice(prefix.length, prefix.length + 10);
      let v; try { v = JSON.parse((await store.get(k)) || 'null'); } catch {}
      if (!v) continue;
      const d = days[day] || (days[day] = { sessions: { dice: 0, cards: 0 }, sources: {}, counts: {} });
      d.sessions[v.p] = (d.sessions[v.p] || 0) + 1;
      if (v.src) d.sources[v.src] = (d.sources[v.src] || 0) + 1;
      for (const [ek, n] of Object.entries(v.c || {})) d.counts[ek] = (d.counts[ek] || 0) + n;
    }
    cursor = page.cursor;
  } while (cursor);
  // Accounts have their own database per environment, so no prefix is needed. Counts only, no addresses.
  let accounts = null;
  try {
    const week = new Date(Date.now() - 7 * 86400000).toISOString();
    const r = await ENV.COUNTERS.prepare("SELECT count(*) AS total, sum(json_extract(value,'$.created') >= ?) AS week FROM counters WHERE key >= 'acct:u:' AND key < 'acct:u;'").bind(week).first();
    accounts = { total: r.total || 0, week: r.week || 0 };
  } catch {}
  // Emails left at photo readings: how many, and how many ticked updates. Counts only.
  let emails = null;
  try {
    const list = getStore({ name: 'emails' }), found = new Map();
    let at;
    do {
      const page = await list.list(at);
      for (const k of page.keys) if (!found.has(k)) { try { found.set(k, JSON.parse((await list.get(k)) || 'null')); } catch {} }
      at = page.cursor;
    } while (at);
    const all = [...found.values()].filter(Boolean);
    emails = { total: all.length, optin: all.filter((v) => v.optin).length };
  } catch {}
  return json({ days, accounts, emails });
};
}
export const onRequest = (ctx) => make(ctx.env)(ctx.request, { ip: ctx.request.headers.get('CF-Connecting-IP') });
