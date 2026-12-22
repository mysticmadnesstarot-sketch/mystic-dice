// Generated from tools/emails.src.mjs by tools/cf.py. Edit that file, then rerun the script.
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
// Download the collected emails as a CSV, ready to import into a mailing list.
// Only works when an EXPORT_KEY secret is set in Cloudflare: /api/emails?key=THAT_SECRET
return async (req) => {
  const want = Netlify.env.get('EXPORT_KEY'), got = new URL(req.url).searchParams.get('key') || '';
  if (!want || got !== want) return new Response('Not found', { status: 404 });
  const store = getStore({ name: 'emails' }), rows = [['Email', 'Opted in to updates', 'Opted in at', 'First seen', 'Last seen', 'Photo readings']];
  let cursor;
  const seen = new Set(); // an address can be in both D1 and the older KV store
  do {
    const page = await store.list(cursor);
    for (const k of page.keys) {
      if (seen.has(k)) continue;
      seen.add(k);
      try { const v = JSON.parse((await store.get(k)) || 'null'); if (v) rows.push([v.email, v.optin ? 'yes' : 'no', v.optinAt || '', v.first || '', v.last || '', v.photos || 0]); } catch {}
    }
    cursor = page.cursor;
  } while (cursor);
  const csv = rows.map((r) => r.map((c) => '"' + String(c).replace(/"/g, '""') + '"').join(',')).join('\n');
  return new Response(csv, { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': 'attachment; filename="cast-emails.csv"' } });
};
}
export const onRequest = (ctx) => make(ctx.env)(ctx.request, { ip: ctx.request.headers.get('CF-Connecting-IP') });
