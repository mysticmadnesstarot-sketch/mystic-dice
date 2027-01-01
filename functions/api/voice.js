// Generated from netlify/functions/voice.mjs by tools/cf.py. Edit that file, then rerun the script.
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
// Speaks the reading's summary with a Google voice. Keeps the key on the server.
// GOOGLE_TTS_KEY in Netlify. Optional: TTS_VOICE (e.g. en-US-Chirp3-HD-Aoede), TTS_MONTHLY_CHARS (default 900000).
// Stays under the monthly free allowance: past the cap it answers 429 and the page uses the phone's voice.

const CAP = Number(Netlify.env.get('TTS_MONTHLY_CHARS') || 900000);

return async (req) => {
  if (req.method !== 'POST') return new Response('', { status: 405 });
  const key = Netlify.env.get('GOOGLE_TTS_KEY');
  if (!key) return new Response('', { status: 503 });
  let text = '', ask = '', rate = 0.84;
  try { const b = await req.json(); text = String(b.text || '').replace(/\s+/g, ' ').trim().slice(0, 700); ask = String(b.voice || ''); rate = Math.min(1.25, Math.max(0.8, Number(b.rate) || 0.84)); } catch { return new Response('', { status: 400 }); }
  if (!text) return new Response('', { status: 400 });

  const month = new Date().toISOString().slice(0, 7);
  let store = null, used = 0;
  try { store = getStore({ name: 'voice-usage', consistency: 'strong' }); used = Number(await store.get(month)) || 0; } catch {}
  if (used + text.length > CAP) return new Response('', { status: 429 });

  // a Chirp HD voice may be named per request (for trying voices); otherwise the set voice
  const voice = /^[a-z]{2}-[A-Z]{2}-Chirp3-HD-[A-Za-z]+$/.test(ask) ? ask : (Netlify.env.get('TTS_VOICE') || 'en-GB-Chirp3-HD-Gacrux');
  const r = await fetch('https://texttospeech.googleapis.com/v1/text:synthesize?key=' + encodeURIComponent(key), {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ input: { text }, voice: { languageCode: voice.split('-').slice(0, 2).join('-'), name: voice }, audioConfig: { audioEncoding: 'MP3', speakingRate: rate } }),
  });
  if (!r.ok) return new Response('', { status: 502 });
  const j = await r.json();
  if (store) { try { await store.set(month, String(used + text.length)); } catch {} }
  return Response.json({ audio: j.audioContent });
};
}
export const onRequest = (ctx) => make(ctx.env)(ctx.request, { ip: ctx.request.headers.get('CF-Connecting-IP') });
