// Generated from tools/pay.src.mjs by tools/cf.py. Edit that file, then rerun the script.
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
// Buying and membership through Stripe Checkout. Served at /api/account/pay so the sign-in cookie reaches it.
// Secrets (Cloudflare only): STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET. A live key is refused until
// STRIPE_LIVE_OK is "yes". Without a key the app shows nothing to buy. STRIPE_MANAGED="0" turns off
// Managed Payments (Stripe as merchant of record). Nothing in the app is locked by this file.

// DRAFT: names and prices are placeholders until Matthew approves them.
const CATALOG = {
  member: { name: 'Divinary membership', blurb: 'Access to included decks and tools, plus 10 AI readings a day.', cents: 499, month: true, tax: 'txcd_10103000' },
};
// Decks sold together, offered under the single-deck price on each deck they hold.
// DRAFT: the grouping and price are stand-ins until Matthew approves them.
const BUNDLES = {
  'batch:sky': { name: 'Sky charts bundle', decks: ['leiden-aratea', 'cellarius-harmonia', 'hevelius-sky', 'urania-mirror'], cents: 899, tax: 'txcd_10505001' },
  'batch:renaissance': { name: 'Renaissance Italy bundle', decks: ['visconti-sforza', 'cary-yale', 'sola-busca', 'mantegna-tarocchi', 'caraglio-gods', 'prophets-sibyls'], cents: 1299, tax: 'txcd_10505001' },
  'batch:early-cards': { name: 'Early playing cards bundle', decks: ['hofamterspiel-1455', 'cloisters-1475', 'besancon-renault'], cents: 699, tax: 'txcd_10505001' },
  'batch:paris-occult': { name: 'Occult Paris bundle', decks: ['etteilla-ii-1890', 'etteilla-iii-1865', 'falconnier-1896', 'papus-1909'], cents: 899, tax: 'txcd_10505001' },
  'batch:alchemy': { name: 'Alchemy and grimoires bundle', decks: ['atalanta-fugiens', 'lambspring', 'splendor-solis', 'seals-and-spirits', 'infernal-dictionary'], cents: 999, tax: 'txcd_10505001' },
  'batch:ghosts': { name: 'Ghosts and monsters bundle', decks: ['yoshitoshi-ghosts', 'night-parade', 'spirit-photographs', 'aldrovandi-monsters', 'fearsome-creatures'], cents: 999, tax: 'txcd_10505001' },
  'batch:japan': { name: 'Japanese woodblocks bundle', decks: ['hokusai-fuji', 'hiroshige-provinces', 'koson-animals', 'yoshitoshi-moon'], cents: 899, tax: 'txcd_10505001' },
  'batch:storybook': { name: 'Storybooks bundle', decks: ['aesop-fables', 'bauer-folklore', 'dulac-tales', 'lilac-fairy', 'rackham-tales', 'rackham-ink', 'wonder-clock', 'harry-clarke'], cents: 1499, tax: 'txcd_10505001' },
  'batch:nature': { name: 'Natural history bundle', decks: ['audubon-birds', 'bloch-fishes', 'merian-insects', 'haeckel-forms'], cents: 899, tax: 'txcd_10505001' },
  'batch:flowers': { name: 'Flowers bundle', decks: ['redoute-lilies', 'redoute-roses', 'temple-flora', 'grandville-flowers'], cents: 899, tax: 'txcd_10505001' },
  'batch:manuscripts': { name: 'Illuminated manuscripts bundle', decks: ['bamberg-apocalypse', 'tres-riches-heures', 'book-of-wonders'], cents: 699, tax: 'txcd_10505001' },
  'batch:visionaries': { name: 'Visionary artists bundle', decks: ['blake-dante', 'blake-job', 'dore-bible', 'dore-comedy', 'simeon-solomon', 'sascha-schneider', 'thought-forms', 'mucha-panels'], cents: 1499, tax: 'txcd_10505001' },
  'batch:street': { name: 'Festivals and street prints bundle', decks: ['halloween-cards', 'svyatki-oracle', 'posada-street', 'dance-of-death'], cents: 899, tax: 'txcd_10505001' },
  'batch:traditions': { name: 'Signs and traditions bundle', decks: ['iching', 'elder-futhark', 'ogham', 'geomancy', 'aztec-daysigns', 'borbonicus', 'tsakli', 'ravi-varma'], cents: 1499, tax: 'txcd_10505001' },
  'batch:mmtc': { name: 'Mystic Madness originals bundle', decks: ['jtow-2e', 'jtow-pocket', 'animal-arcana', 'celestial-tiles'], cents: 899, tax: 'txcd_10505001' },
};
// One deck bought on its own, kept for good. Same draft price for every deck until Matthew sets it.
const DECK_CENTS = 299;
// Never sold: the always-free decks. Must match FREE in public/table/paid-preview.js (a test checks).
const FREE_DECKS = new Set(['egyptian-pantheon', 'hilma-af-klint', 'etteilla-i-1789', 'etteilla', 'french-bonne-aventure', 'grand-lenormand', 'jeu-de-la-main', 'ladies-oracle', 'lenormand-daveluy', 'lenormand-dondorf', 'lenormand-reutlingen', 'livre-du-destin', 'marseille-dodal', 'minchiate-baragioli', 'minchiate', 'oracle-des-dames', 'pairraud', 'petit-etteilla', 'petit-oracle', 'petit-sorcier', 'sibylle-salons', 'wirth-1889', 'game-of-hope-1799', 'kuniyoshi-heroes', 'rws-1909', 'tarot']);
// label only names the line on the buyer's own receipt; the price never comes from the app.
const forSale = (id, label) => {
  if (Object.hasOwn(CATALOG, id)) return CATALOG[id];
  if (Object.hasOwn(BUNDLES, id)) return BUNDLES[id];
  const deck = /^deck:([a-z0-9-]{1,40})$/.exec(id || '')?.[1];
  if (!deck || FREE_DECKS.has(deck)) return null;
  return { name: 'Divinary deck: ' + (String(label || '').replace(/[^\p{L}\p{N} .,:;'’&()-]/gu, '').slice(0, 80) || deck), cents: DECK_CENTS, tax: 'txcd_10505001' };
};
const API = 'https://api.stripe.com/v1/', VERSION = '2026-04-22.dahlia', FOREVER = 253402300799, COOKIE = 'mm_session';
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const sha = async (s) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
// Stripe takes form fields, with brackets for nesting.
const form = (o, prefix, out = new URLSearchParams()) => {
  for (const [k, v] of Object.entries(o)) {
    if (v === undefined || v === null) continue;
    const key = prefix ? `${prefix}[${k}]` : k;
    if (typeof v === 'object') form(v, key, out); else out.append(key, String(v));
  }
  return out;
};
const signedByStripe = async (body, header, secret) => {
  const parts = String(header || '').split(',').map((x) => x.split('='));
  const t = parts.find((p) => p[0] === 't')?.[1];
  if (!t || Math.abs(Date.now() / 1000 - Number(t)) > 300) return false;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const want = hex(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(t + '.' + body)));
  return parts.some(([k, v]) => k === 'v1' && v?.length === want.length && [...want].reduce((d, c, i) => d | (c.charCodeAt(0) ^ v.charCodeAt(i)), 0) === 0);
};

return async (req) => {
  const db = ENV.COUNTERS, secret = ENV.STRIPE_SECRET_KEY || '';
  const test = /^(sk|rk)_test_/.test(secret);
  // A test key never opens the live site: test cards would hand out real memberships there.
  const liveHost = /(^|\.)divinary\.app$|^cast\.mysticmadnesstarot\.com$|^mystic-dice\.pages\.dev$/.test(new URL(req.url).hostname);
  const ready = Boolean(db && secret && ((test && !liveHost) || ENV.STRIPE_LIVE_OK === 'yes'));
  const now = Math.floor(Date.now() / 1000);
  const get = async (k) => JSON.parse((await db.prepare('SELECT value FROM counters WHERE key = ? AND expires > ?').bind('acct:' + k, now).first('value')) || 'null');
  const put = (k, v) => db.prepare('INSERT INTO counters (key,value,expires) VALUES (?,?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value, expires=excluded.expires').bind('acct:' + k, JSON.stringify(v), FOREVER).run();
  const stripe = async (path, params) => {
    const res = await fetch(API + path, {
      method: params ? 'POST' : 'GET',
      headers: { authorization: 'Bearer ' + secret, 'stripe-version': VERSION, ...(params ? { 'content-type': 'application/x-www-form-urlencoded' } : {}) },
      ...(params ? { body: form(params).toString() } : {}),
    });
    const data = await res.json();
    if (!res.ok) { console.log('stripe', res.status, data.error?.message); throw new Error('stripe'); }
    return data;
  };
  // Always ask Stripe for the subscription's state: notices can arrive late or out of order.
  const saveSub = async (id, user) => {
    const s = await stripe('subscriptions/' + encodeURIComponent(id));
    const who = user || s.metadata?.user;
    if (!who) return;
    const until = s.current_period_end || s.items?.data?.[0]?.current_period_end || 0;
    const old = await get('sub:' + who);
    const live = (x) => ['active', 'trialing', 'past_due'].includes(x);
    // An ended old membership must not replace a newer one.
    if (old && old.id !== s.id && live(old.status) && !live(s.status)) return;
    await put('sub:' + who, { id: s.id, status: s.status, until, ending: Boolean(s.cancel_at_period_end || s.cancel_at) });
    await put('cust:' + who, s.customer);
  };
  const grant = async (session) => {
    const who = session.metadata?.user, item = session.metadata?.item;
    if (!who || !forSale(item) || session.status !== 'complete') return;
    if (session.customer) await put('cust:' + who, session.customer);
    if (session.mode === 'subscription') return saveSub(session.subscription, who);
    if (session.payment_status !== 'paid') return;
    const pi = session.payment_intent || session.id;
    if ((await get('pi:' + pi))?.refunded) return;
    await put('item:' + who + ':' + item, { at: now });
    await put('pi:' + pi, { who, item });
  };
  const owned = async (who) => {
    const from = 'acct:item:' + who + ':';
    const r = await db.prepare('SELECT key FROM counters WHERE key >= ? AND key < ? AND expires > ?').bind(from, from + '~', now).all();
    return r.results.map((x) => x.key.slice(from.length));
  };
  // Free members (testers): addresses listed in the MEMBER_EMAILS setting in Cloudflare, never in this repo.
  const comped = (email) => Boolean(email) && String(ENV.MEMBER_EMAILS || '').toLowerCase().split(/[\s,;]+/).includes(email);
  const isMember = (sub) => Boolean(sub && ['active', 'trialing', 'past_due'].includes(sub.status) && sub.until > now - 3 * 86400);

  // Stripe's notices. Trusted only when signed with our webhook secret.
  const signature = req.headers.get('stripe-signature');
  if (req.method === 'POST' && signature) {
    if (!ready || !ENV.STRIPE_WEBHOOK_SECRET) return json({ error: 'Not set up.' }, 503);
    const body = await req.text();
    if (!(await signedByStripe(body, signature, ENV.STRIPE_WEBHOOK_SECRET))) return json({ error: 'Bad signature.' }, 400);
    const event = JSON.parse(body), o = event.data.object;
    if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') await grant(o);
    else if (event.type.startsWith('customer.subscription.')) await saveSub(o.id);
    else if (event.type === 'charge.refunded' && o.refunded && o.payment_intent) {
      const bought = await get('pi:' + o.payment_intent);
      if (bought?.who) await db.prepare('DELETE FROM counters WHERE key = ?').bind('acct:item:' + bought.who + ':' + bought.item).run();
      await put('pi:' + o.payment_intent, { ...bought, refunded: true });
    }
    return json({ received: true });
  }

  if (!ready) return json({ ready: false });
  const token = (req.headers.get('cookie') || '').split(';').map((x) => x.trim()).find((x) => x.startsWith(COOKIE + '='))?.slice(COOKIE.length + 1) || '';
  const s = /^[a-f0-9]{64}$/.test(token) ? await get('s:' + await sha(token)) : null;
  const user = s && await get('u:' + s.u);
  const me = user && user.id === s.id ? { key: s.u, email: user.email } : null;
  // Weekly free draws follow the account. The week is the Monday on the person's own calendar.
  const monday = (w) => /^\d{4}-\d{2}-\d{2}$/.test(w || '') && new Date(w + 'T00:00:00Z').getUTCDay() === 1 && Math.abs(now - Date.parse(w + 'T00:00:00Z') / 1000 - 3.5 * 86400) < 5 * 86400;
  const draws = async (week) => {
    if (!me || !monday(week)) return {};
    const from = 'acct:draws:' + me.key + ':' + week + ':';
    const r = await db.prepare('SELECT key, value FROM counters WHERE key >= ? AND key < ? AND expires > ?').bind(from, from + '~', now).all();
    return Object.fromEntries(r.results.map((x) => [x.key.slice(from.length), Number(x.value)]));
  };
  // Membership only for now (Matthew 12-28). SELL_SINGLES=1 puts single decks and bundles back on sale.
  const singles = ENV.SELL_SINGLES === '1';
  const catalog = Object.entries(CATALOG).filter(([, x]) => singles || x.month).map(([id, x]) => ({ id, name: x.name, blurb: x.blurb, cents: x.cents, month: Boolean(x.month) }));
  if (req.method === 'GET') {
    const sub = me && await get('sub:' + me.key);
    return json({ ready: true, test, signedIn: Boolean(me), catalog, deckCents: singles ? DECK_CENTS : 0, bundles: Object.entries(singles ? BUNDLES : {}).map(([id, x]) => ({ id, name: x.name, cents: x.cents, decks: x.decks })), owned: me ? await owned(me.key) : [], member: isMember(sub) || comped(me?.email), comp: !isMember(sub) && comped(me?.email), ending: Boolean(sub?.ending), until: sub?.until || 0, draws: await draws(new URL(req.url).searchParams.get('week')) });
  }
  if (req.method !== 'POST') return json({ error: 'Not allowed.' }, 405);
  const origin = new URL(req.url).origin;
  if (req.headers.get('origin') && req.headers.get('origin') !== origin) return json({ error: 'Not allowed.' }, 403);
  if (!(req.headers.get('content-type') || '').startsWith('application/json')) return json({ error: 'Not allowed.' }, 415);
  let b; try { b = await req.json(); } catch { b = null; }
  if (!b) return json({ error: 'Bad request.' }, 400);
  if (!me) return json({ error: 'Sign in first, so your purchase follows you.' }, 401);
  if (b.action === 'draw') {
    if (!/^[a-z0-9-]{1,40}$/.test(b.deck || '') || !monday(b.week)) return json({ error: 'Bad request.' }, 400);
    await db.prepare('INSERT INTO counters (key,value,expires) VALUES (?,?,?) ON CONFLICT(key) DO UPDATE SET value=CAST(value AS INTEGER)+1').bind('acct:draws:' + me.key + ':' + b.week + ':' + b.deck, '1', now + 14 * 86400).run();
    return json({ counted: true });
  }
  try {
    const customer = await get('cust:' + me.key);
    if (b.action === 'checkout') {
      const item = forSale(b.item, b.name);
      if (!item || (!singles && !item.month)) return json({ error: 'That isn’t for sale.' }, 400);
      if (item.month && isMember(await get('sub:' + me.key))) return json({ error: 'You’re already a member.' }, 409);
      if (!item.month && (await owned(me.key)).includes(b.item)) return json({ error: 'You already own that.' }, 409);
      const metadata = { user: me.key, item: b.item };
      const session = await stripe('checkout/sessions', {
        mode: item.month ? 'subscription' : 'payment',
        line_items: { 0: { quantity: 1, price_data: { currency: 'usd', unit_amount: item.cents, product_data: { name: item.name, tax_code: item.tax }, ...(item.month ? { recurring: { interval: 'month' } } : {}) } } },
        ...(ENV.STRIPE_MANAGED === '0' ? {} : { managed_payments: { enabled: true } }),
        ...(customer ? { customer } : { customer_email: me.email }),
        client_reference_id: me.key, metadata,
        ...(item.month ? { subscription_data: { metadata } } : {}),
        success_url: origin + '/?paid={CHECKOUT_SESSION_ID}', cancel_url: origin + '/',
      });
      return json({ url: session.url });
    }
    if (b.action === 'confirm') {
      // Coming back from Checkout: unlock now rather than waiting for the notice.
      if (!/^cs_[A-Za-z0-9_]{8,200}$/.test(b.session || '')) return json({ error: 'Bad request.' }, 400);
      const session = await stripe('checkout/sessions/' + b.session);
      if (session.metadata?.user !== me.key) return json({ error: 'Not allowed.' }, 403);
      await grant(session);
      return json({ done: session.status === 'complete' });
    }
    if (b.action === 'manage') {
      if (!customer) return json({ error: 'Nothing to manage yet.' }, 400);
      const portal = await stripe('billing_portal/sessions', { customer, return_url: origin + '/' });
      return json({ url: portal.url });
    }
  } catch { return json({ error: 'Checkout didn’t answer. Try again in a minute.' }, 502); }
  return json({ error: 'Bad request.' }, 400);
};
}
export const onRequest = (ctx) => make(ctx.env)(ctx.request, { ip: ctx.request.headers.get('CF-Connecting-IP') });
