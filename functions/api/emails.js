// Generated from tools/emails.src.mjs by tools/cf.py. Edit that file, then rerun the script.
function make(ENV) {
const Netlify = { env: { get: (k) => ENV[k] } };
const getStore = ({ name }) => { if (!ENV.STORE) throw new Error('no store'); const P = name + ':'; return {
  get: (k) => ENV.STORE.get(P + k),
  set: (k, v) => ENV.STORE.put(P + k, v, (name === 'emails' || name === 'feedback') ? {} : { expirationTtl: 3456000 }),
  list: async (cursor) => { const r = await ENV.STORE.list({ prefix: P, cursor }); return { keys: r.keys.map((x) => x.name.slice(P.length)), cursor: r.list_complete ? null : r.cursor }; } }; };
// Download the collected emails as a CSV, ready to import into a mailing list.
// Only works when an EXPORT_KEY secret is set in Cloudflare: /api/emails?key=THAT_SECRET
return async (req) => {
  const want = Netlify.env.get('EXPORT_KEY'), got = new URL(req.url).searchParams.get('key') || '';
  if (!want || got !== want) return new Response('Not found', { status: 404 });
  const store = getStore({ name: 'emails' }), rows = [['Email', 'Opted in to updates', 'Opted in at', 'First seen', 'Last seen', 'Photo readings']];
  let cursor;
  do {
    const page = await store.list(cursor);
    for (const k of page.keys) {
      try { const v = JSON.parse((await store.get(k)) || 'null'); if (v) rows.push([v.email, v.optin ? 'yes' : 'no', v.optinAt || '', v.first || '', v.last || '', v.photos || 0]); } catch {}
    }
    cursor = page.cursor;
  } while (cursor);
  const csv = rows.map((r) => r.map((c) => '"' + String(c).replace(/"/g, '""') + '"').join(',')).join('\n');
  return new Response(csv, { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': 'attachment; filename="cast-emails.csv"' } });
};
}
export const onRequest = (ctx) => make(ctx.env)(ctx.request, { ip: ctx.request.headers.get('CF-Connecting-IP') });
