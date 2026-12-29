// Generated from tools/account.src.mjs by tools/cf.py. Edit that file, then rerun the script.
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
// Optional sign-in: an emailed 6-digit code, no passwords. Keeps Recent tools and the journal across devices.
// The journal is people's private writing: each entry is encrypted with the JOURNAL_KEY secret before it is stored, and
// without that secret the live site won't take journals at all. Dev copies may run without it.
// Needs the RESEND_API_KEY secret and the COUNTERS D1 database. MAIL_FROM overrides the sender
// (Resend's test sender only delivers to the Resend account owner until a domain is verified).
// Public identifier, not a secret. Google sign-in needs no client secret.
const GOOGLE_ID = '544246282627-fi400sjfa4qmh6ap37f3njmum9tb4mrc.apps.googleusercontent.com';
const unb64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
// Returns the claims of a genuine, unexpired Google ID token made for this app, else null.
const googleClaims = async (jwt) => {
  try {
    const [h, p, sig] = String(jwt || '').split('.');
    const part = (s) => JSON.parse(new TextDecoder().decode(unb64(s)));
    const head = part(h), c = part(p);
    if (head.alg !== 'RS256') return null;
    const { keys } = await (await fetch('https://www.googleapis.com/oauth2/v3/certs')).json();
    const jwk = keys.find((k) => k.kid === head.kid);
    if (!jwk) return null;
    const alg = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };
    const key = await crypto.subtle.importKey('jwk', jwk, alg, false, ['verify']);
    if (!(await crypto.subtle.verify(alg, key, unb64(sig), new TextEncoder().encode(h + '.' + p)))) return null;
    const ok = c.aud === GOOGLE_ID && ['accounts.google.com', 'https://accounts.google.com'].includes(c.iss) && c.exp > Date.now() / 1000;
    return ok ? c : null;
  } catch { return null; }
};
const COOKIE = 'mm_session', YEAR = 31536000, FOREVER = 253402300799;
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const sha = async (s) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
const random = (n) => hex(crypto.getRandomValues(new Uint8Array(n)));
const code6 = () => { const a = new Uint32Array(1); do crypto.getRandomValues(a); while (a[0] >= 4294000000); return String(a[0] % 1000000).padStart(6, '0'); };
const json = (o, s = 200, headers = {}) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers } });
const cookie = (v, age) => `${COOKIE}=${v}; Path=/api/account; Max-Age=${age}; HttpOnly; Secure; SameSite=Lax`;
const cleanIds = (a) => (Array.isArray(a) ? a.filter((x) => typeof x === 'string' && /^[a-z0-9-]{1,40}$/.test(x)).slice(0, 10) : []);

return async (req, context) => {
  const db = ENV.COUNTERS;
  if (!db) return json({ error: 'Accounts are unavailable.' }, 503);
  const now = Math.floor(Date.now() / 1000);
  const get = async (k) => JSON.parse((await db.prepare('SELECT value FROM counters WHERE key = ? AND expires > ?').bind('acct:' + k, now).first('value')) || 'null');
  const put = (k, v, expires) => db.prepare('INSERT INTO counters (key,value,expires) VALUES (?,?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value, expires=excluded.expires').bind('acct:' + k, JSON.stringify(v), expires).run();
  const del = (k) => db.prepare('DELETE FROM counters WHERE key = ?').bind('acct:' + k).run();
  // Fixed-window limit: the window starts at the first hit and isn't extended by later ones.
  const allow = async (k, limit, seconds) => Boolean(await db.prepare('INSERT INTO counters (key,value,expires) VALUES (?,?,?) ON CONFLICT(key) DO UPDATE SET value=CASE WHEN expires <= ? THEN 1 ELSE CAST(value AS INTEGER)+1 END, expires=CASE WHEN expires <= ? THEN excluded.expires ELSE expires END WHERE expires <= ? OR CAST(value AS INTEGER) < ? RETURNING value').bind('acct:limit:' + k, '1', now + seconds, now, now, now, limit).first());

  const token = (req.headers.get('cookie') || '').split(';').map((x) => x.trim()).find((x) => x.startsWith(COOKIE + '='))?.slice(COOKIE.length + 1) || '';
  const session = async () => {
    if (!/^[a-f0-9]{64}$/.test(token)) return null;
    const s = await get('s:' + await sha(token));
    const user = s && await get('u:' + s.u);
    return user && user.id === s.id ? { key: s.u, user } : null;
  };
  const host = new URL(req.url).hostname;
  const keepsJournals = Boolean(ENV.JOURNAL_KEY) || /^(test-preview\.|localhost$|127\.0\.0\.1$|t\.dev$)/.test(host);
  const view = (user) => ({ email: user.email, recents: user.recents || [], at: user.at || 0, journal: keepsJournals });

  // ---------- The journal: one row an entry, under the account's own id ----------
  const pagesOf = (user) => `acct:j:${user.id}:`;
  const secretFor = async (user) => {
    if (!ENV.JOURNAL_KEY) return null;
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(ENV.JOURNAL_KEY), 'HKDF', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(16), info: new TextEncoder().encode('journal:' + user.id) }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  };
  const b64 = (buf) => { let out = ''; for (const x of new Uint8Array(buf)) out += String.fromCharCode(x); return btoa(out); };
  const seal = async (key, entry) => {
    const words = JSON.stringify(entry);
    if (!key) return { p: words };
    const iv = crypto.getRandomValues(new Uint8Array(12));
    return { iv: b64(iv), c: b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(words))) };
  };
  const unseal = async (key, v) => {
    if (v.p) return JSON.parse(v.p);
    if (!v.c || !key) return null;
    try { return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(v.iv) }, key, unb64(v.c)))); } catch { return null; }
  };

  // Both sign-in routes land here, so one email address is one account.
  const signIn = async (address, key) => {
    let user = await get('u:' + key);
    if (!user) { user = { id: random(8), email: address, recents: [], at: 0, created: new Date().toISOString() }; await put('u:' + key, user, FOREVER); }
    const fresh = random(32);
    await put('s:' + await sha(fresh), { u: key, id: user.id }, now + YEAR);
    return json(view(user), 200, { 'set-cookie': cookie(fresh, YEAR) });
  };

  if (req.method === 'GET') {
    const s = await session();
    return json(s ? view(s.user) : { email: null, ready: Boolean(ENV.RESEND_API_KEY), google: GOOGLE_ID, journal: keepsJournals });
  }
  if (req.method !== 'POST') return json({ error: 'Not allowed.' }, 405);
  const origin = req.headers.get('origin');
  if (origin && origin !== new URL(req.url).origin) return json({ error: 'Not allowed.' }, 403);
  if (!(req.headers.get('content-type') || '').startsWith('application/json')) return json({ error: 'Not allowed.' }, 415);
  let b; try { b = await req.json(); } catch { b = null; }
  if (!b) return json({ error: 'Bad request.' }, 400);
  const email = String(b.email || '').trim().toLowerCase();
  const validEmail = email.length <= 120 && /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email);

  if (b.action === 'start') {
    if (!ENV.RESEND_API_KEY) return json({ error: 'Sign-in isn’t switched on yet.' }, 503);
    if (!validEmail) return json({ error: 'Check that email address.' }, 400);
    const key = await sha(email), ip = await sha('ip:' + (context?.ip || ''));
    if (!(await allow('ip:' + ip, 20, 3600))) return json({ error: 'Too many tries. Wait an hour.' }, 429);
    if (!(await allow('wait:' + key, 1, 60))) return json({ error: 'A code was just sent. Wait a minute.' }, 429);
    if (!(await allow('hour:' + key, 5, 3600))) return json({ error: 'Too many codes. Wait an hour.' }, 429);
    const code = code6();
    await put('code:' + key, { h: await sha(key + ':' + code), tries: 0 }, now + 600);
    let sent = false;
    try {
      const r = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { authorization: 'Bearer ' + ENV.RESEND_API_KEY, 'content-type': 'application/json' },
        body: JSON.stringify({ from: ENV.MAIL_FROM || 'Divinary <onboarding@resend.dev>', to: [email], subject: code + ' is your Divinary code', text: `Your Divinary sign-in code is ${code}\n\nIt works for 10 minutes. If you didn't ask for it, you can ignore this email.` }),
      });
      sent = r.ok;
      if (!r.ok) console.log('resend', r.status, await r.text());
    } catch (e) { console.log('resend', String(e)); }
    if (!sent) { await del('limit:wait:' + key); return json({ error: 'We couldn’t send that email. Try again later.' }, 502); }
    return json({ sent: true });
  }

  if (b.action === 'verify') {
    const bad = () => json({ error: 'That code didn’t work. Check it or send a new one.' }, 400);
    const code = String(b.code || '').replace(/\D/g, '');
    if (!validEmail || code.length !== 6) return bad();
    const key = await sha(email);
    // Count the try in the same statement that reads the code, so parallel guesses can't skip the limit.
    const row = await db.prepare("UPDATE counters SET value=json_set(value,'$.tries',json_extract(value,'$.tries')+1) WHERE key=? AND expires>? AND json_extract(value,'$.tries')<5 RETURNING value").bind('acct:code:' + key, now).first();
    if (!row || JSON.parse(row.value).h !== await sha(key + ':' + code)) return bad();
    await del('code:' + key);
    return signIn(email, key);
  }

  if (b.action === 'google') {
    if (!(await allow('gip:' + await sha('ip:' + (context?.ip || '')), 30, 3600))) return json({ error: 'Too many tries. Wait an hour.' }, 429);
    const c = await googleClaims(b.credential);
    if (!c) return json({ error: 'Google sign-in didn’t work. Try again.' }, 400);
    const address = String(c.email || '').toLowerCase();
    // Google only vouches for Gmail and Workspace addresses; anyone else proves ownership with a code.
    if (!c.email_verified || !(address.endsWith('@gmail.com') || c.hd)) return json({ error: 'Use the emailed code for this address.' }, 400);
    return signIn(address, await sha(address));
  }

  const s = await session();
  if (b.action === 'delete' && s) {
    // Deleting the account would not stop the billing, so the membership has to be ended first.
    const sub = await get('sub:' + s.key);
    if (sub && !sub.ending && ['active', 'trialing', 'past_due'].includes(sub.status)) return json({ error: 'Cancel your membership first, under Membership, then delete your account.' }, 409);
  }
  if (b.action === 'signout' || (b.action === 'delete' && s)) {
    if (b.action === 'delete') {
      await del('u:' + s.key); await del('code:' + s.key);
      await db.prepare('DELETE FROM counters WHERE key >= ? AND key < ?').bind(pagesOf(s.user), pagesOf(s.user) + '\uffff').run();
    }
    if (token) await del('s:' + await sha(token));
    return json({ email: null }, 200, { 'set-cookie': cookie('', 0) });
  }
  if (!s) return json({ error: 'Please sign in again.' }, 401);
  if (b.action === 'save') {
    const user = { ...s.user, recents: cleanIds(b.recents), at: Math.min(Date.now(), Math.max(0, Number(b.at) || 0)) };
    await put('u:' + s.key, user, FOREVER);
    return json(view(user));
  }
  // { put: entries changed here, gone: ids deleted here, since: when we last asked, after: carry on from this id }
  // answers { rows: [{ id, entry }] or { id, gone }, kept, now, more }. The newest change to an entry wins.
  if (b.action === 'journal') {
    if (!keepsJournals) return json({ error: 'Journals can’t be saved to an account yet.' }, 503);
    if (!(await allow('j:' + s.user.id, 900, 3600))) return json({ error: 'Too many saves at once. Your entries are safe on this device and will be sent later.' }, 429);
    const pre = pagesOf(s.user), at = Date.now(), okId = (id) => typeof id === 'string' && /^[\w-]{1,64}$/.test(id);
    const key = await secretFor(s.user);
    const put = (Array.isArray(b.put) ? b.put : []).slice(0, 25).filter((e) => e && okId(e.id) && JSON.stringify(e).length <= 120000);
    const gone = (Array.isArray(b.gone) ? b.gone : []).slice(0, 200).filter((g) => g && okId(g.id));
    if (put.length) {
      const held = await db.prepare('SELECT COUNT(*) AS n FROM counters WHERE key >= ? AND key < ?').bind(pre, pre + '\uffff').first('n');
      if (held + put.length > 20000) return json({ error: 'Your journal is full. Write to us and we’ll sort it out.' }, 409);
    }
    // up is when the reader changed it, at is when it got here
    const write = (id, up, v) => db.prepare("INSERT INTO counters (key,value,expires) VALUES (?,?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value WHERE CAST(json_extract(counters.value,'$.up') AS INTEGER) <= ?").bind(pre + id, JSON.stringify({ at, up, ...v }), FOREVER, up).run();
    const when = (up) => Math.min(at, Math.max(0, Math.floor(Number(up)) || 0));
    const kept = [];
    for (const e of put) { const up = when(e.up); await write(e.id, up, await seal(key, { ...e, up })); kept.push({ id: e.id, up }); }
    for (const g of gone) await write(g.id, when(g.up), { gone: true });
    // a little overlap, so nothing another device sent in the same moment is missed
    const since = Math.max(0, (Number(b.since) || 0) - 10000), after = okId(b.after) ? b.after : '';
    const found = await db.prepare("SELECT key, value FROM counters WHERE key > ? AND key < ? AND CAST(json_extract(value,'$.at') AS INTEGER) >= ? ORDER BY key LIMIT 100").bind(pre + after, pre + '\uffff', since).all();
    const rows = [];
    for (const r of found.results) {
      const v = JSON.parse(r.value), id = r.key.slice(pre.length);
      if (v.gone) rows.push({ id, gone: true, up: v.up }); else { const entry = await unseal(key, v); if (entry) rows.push({ id, entry }); }
    }
    return json({ rows, now: at, more: found.results.length === 100 ? found.results.at(-1).key.slice(pre.length) : '', kept });
  }
  return json({ error: 'Bad request.' }, 400);
};
}
export const onRequest = (ctx) => make(ctx.env)(ctx.request, { ip: ctx.request.headers.get('CF-Connecting-IP') });
