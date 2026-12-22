// Download the collected emails as a CSV, ready to import into a mailing list.
// Only works when an EXPORT_KEY secret is set in Cloudflare: /api/emails?key=THAT_SECRET
export default async (req) => {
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
