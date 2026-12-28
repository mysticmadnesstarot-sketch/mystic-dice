# Builds the Cloudflare Pages Functions (functions/api/*.js) so there is one source of truth.
# reading and voice come from netlify/functions/*.mjs; photo, emails, track and account are Cloudflare-only and live in tools/*.src.mjs.
# Edit those files, then run: python3 tools/cf.py
import re, os
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.makedirs(os.path.join(root, 'functions/api/account'), exist_ok=True)
# counters expire on their own; the email list is kept until deleted
SHIM = """const Netlify = { env: { get: (k) => ENV[k] } };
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
        const r = await db.prepare('SELECT key FROM counters WHERE key >= ? AND key < ? AND key > ? AND expires > ? ORDER BY key LIMIT 500').bind(P,P+'\uffff',cursor?.after||P,now()).all();
        const keys = r.results.map(x=>x.key.slice(P.length));
        return {keys,cursor:keys.length===500?{phase:'d1',after:r.results[499].key}:legacy?{phase:'kv'}:null};
      }
    };
  }
  if (!ENV.STORE) throw new Error('no store'); return {
  get: (k) => ENV.STORE.get(P + k),
  set: (k, v) => ENV.STORE.put(P + k, v, name === 'emails' ? {} : { expirationTtl: 3456000 }),
  list: async (cursor) => { const r = await ENV.STORE.list({ prefix: P, cursor }); return { keys: r.keys.map((x) => x.name.slice(P.length)), cursor: r.list_complete ? null : r.cursor }; } }; };
"""
reading = open(os.path.join(root, 'netlify/functions/reading.mjs')).read()
guide = re.search(r"^const ARCANE_HEAD = (`[\s\S]*?`);", reading, flags=re.M).group(1) + " + " + re.search(r"^const GUIDE_TAIL = (`[\s\S]*?`);", reading, flags=re.M).group(1)
SOURCES = {'reading': 'netlify/functions/reading.mjs', 'voice': 'netlify/functions/voice.mjs',
           'photo': 'tools/photo.src.mjs', 'emails': 'tools/emails.src.mjs', 'track': 'tools/track.src.mjs',
           'account': 'tools/account.src.mjs', 'account/pay': 'tools/pay.src.mjs',
           # Same reading function, at a path the sign-in cookie reaches.
           'account/reading': 'netlify/functions/reading.mjs'}
for n, src in SOURCES.items():
    s = open(os.path.join(root, src)).read()
    s = re.sub(r"^import \{ getStore \} from '@netlify/blobs';\n", '', s, flags=re.M)
    s = re.sub(r"^export const config = .*\n?", '', s, flags=re.M)
    s = s.replace("/*GUIDE*/''", guide)
    assert s.count('export default ') == 1
    s = s.replace('export default ', 'return ')
    out = (f"// Generated from {src} by tools/cf.py. Edit that file, then rerun the script.\n"
           "function make(ENV) {\n" + SHIM + s.rstrip() + "\n}\n"
           "export const onRequest = (ctx) => make(ctx.env)(ctx.request, { ip: ctx.request.headers.get('CF-Connecting-IP') });\n")
    open(os.path.join(root, f'functions/api/{n}.js'), 'w').write(out)
print('ok')
