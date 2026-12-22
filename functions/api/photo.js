// Generated from tools/photo.src.mjs by tools/cf.py. Edit that file, then rerun the script.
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
// Photo of a real cast: finds each die and where it sits, so the app can set the same cast in the virtual box
// and read it with the usual reading. Built into functions/api/photo.js by tools/cf.py.
const WORDS = 'Hero, Guide, Foe, Lover, Fool, Crown, Path, Clash, Rest, Break, Shift, Choice, Joy, Fear, Love, Rage, Wonder, Peace, Verge, Fork, Haven, Maze, Rise, Abyss, Storm, Feast, Loss, Find, Shade, Veil, Forge, Unite, Split, Clear, Grow, Renew';
const SYMBOLS = [
  ['Armor', 'a scorpion or lobster-like creature with claws'], ['Desire', 'a faceted diamond'], ['Reflection', 'a hand mirror'],
  ['Emotion', 'a crescent moon with a face'], ['Magic', 'a sitting black cat'], ['Illumination', 'a sun with a face and pointed rays'],
  ['Vision', 'a crystal ball on a stand'], ['Unlocking', 'an ornate key'], ['Power', 'a witch hat with sparkles'],
  ['Balance', 'scales hanging from an upright sword'], ['Pressure', 'an hourglass'], ['Message', 'a feather quill'],
  ['Protection', 'the Eye of Horus'], ['Abundance', 'an apple with a leaf'], ['Release', 'a hot air balloon'], ['Death', 'a skull'],
].map(([n, d]) => n + ' (' + d + ')').join('; ');

const S = (x, n = 200) => String(x == null ? '' : x).slice(0, n);
const okEmail = (e) => /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,24}$/i.test(e);

function zodiacPrompt() {
  return `Find the dice and their positions in this Mystic Madness Tarot Co. Zodiac casting box. It has purple and blue stained wood, a central circle and a grid. A solid hinged lid may show a solar-system engraving. A clear-lid version may also be photographed.

ORIENTATION. The upright floor is wider than it is tall, with two parallel engraved grid lines running top to bottom and a crossing line running left to right. Report "lines" as "vertical" or "horizontal" for the parallel lines as photographed, and "floor" as "wide" or "tall". If visible, the hinge/lid attachment edge marks the top of a solid box. Report that edge as "head": "top", "right", "bottom", "left", or "hidden" when it cannot be established. Report "eyeTop": "unknown". Measure positions as photographed; the app handles rotation.

DICE. Six natural wood word dice use these words: ${WORDS}.
Four symbol dice are all stained the same general blue to match the box. Each has four engraved faces and two blanks. Identify the die by its symbols, using these groups:
- Die 1: Water (a curling wave), Cancer (two opposing curls resembling 69), Virgo (an m-like glyph with an inward loop), Scorpio (an m-like glyph ending in an outward arrow).
- Die 2: Fire (a flame), Libra (a rising arc over a horizontal line), Sagittarius (a diagonal arrow crossed by a short line), Aquarius (two zigzag waves).
- Die 3: Air (wind curls), Leo (a curl with a small loop), Capricorn (a hooked n-like glyph with a loop), Pisces (two opposing curves linked across the middle).
- Die 4: Earth (a sprouting plant), Gemini (two vertical lines joined at top and bottom), Aries (curved ram horns), Taurus (a circle with horns).
Read rotated engravings by their shape. Each visible symbol must belong to a different die. For words, "kind" is "word"; for symbols and blank blue faces, it is "symbol". A blank face is "blank".

Return each die's top face and its center position on the inner floor. x goes from 0 at the photo's left inner wall to 1 at its right inner wall. y goes from 0 at the photo's top inner wall to 1 at its bottom inner wall. Outside dice may have coordinates below 0 or above 1 and "outside": true. Flag stacked, tilted and uncertain faces. Return only JSON with this shape:
{"lines":"vertical","floor":"wide","head":"hidden","eyeTop":"unknown","dice":[{"face":"Cancer","kind":"symbol","x":0.5,"y":0.5,"stacked":false,"tilted":false,"outside":false,"unsure":false}]}
If this is not a Zodiac dice cast, return {"error":"One friendly sentence explaining what to retake"}.`;
}

function photoPrompt(zodiac = false) {
  if (zodiac) return zodiacPrompt();
  return `This is a photo of someone's real cast in their Visions of the Arcane casting box. Find every die and where it sits.

STEP 1, WHICH WAY IS THE BOX TURNED? Use these clues, in this order:
(a) THE GRID LINES. Besides the circle, the floor has three long engraved lines: TWO parallel lines and ONE line crossing them. In the upright box the two parallel lines run top to bottom. Report "lines": "vertical" if the two parallel lines run up and down in this photo, or "horizontal" if they run left and right.
(b) THE BOX SHAPE. The upright floor is wider than it is tall. Report "floor": "wide" or "tall" as the floor appears in this photo.
(c) THE SERPENT'S HEAD on the circle marks the box's top. Report "head": "top", "right", "bottom" or "left" as it appears in this photo, or "hidden" if dice cover it or you cannot tell.
(d) THE EYE OF HORUS in the circle: report "eyeTop": the side of the photo its eyebrow faces ("top", "right", "bottom", "left"), or "unknown".

STEP 2, THE DICE. Six cream word dice, each face engraved with one word from: ${WORDS}. Four green symbol dice, each face engraved with one of: ${SYMBOLS}. A green face with nothing on it is blank: report it with "face": "blank". The four green dice are four different dice with these faces: die 1 Message, Power, Vision, Pressure; die 2 Desire, Abundance, Release, Reflection; die 3 Protection, Emotion, Armor, Balance; die 4 Illumination, Unlocking, Magic, Death (each also has two blank faces). So the green faces you report must all come from different dice: if two of them belong to the same die, one of them is misread, so look at it again. A symbol may be seen upside down or sideways; judge it by its shape, not its angle.

FOR EACH DIE give its top face (the exact word or symbol name from the lists, or "blank") and its position AS SEEN IN THE PHOTO, measured on the box floor: x from 0 at the box's inner wall on the photo's LEFT side to 1 at the inner wall on the photo's RIGHT side; y from 0 at the inner wall at the photo's TOP to 1 at the inner wall at the photo's BOTTOM. Do not rotate anything yourself; just measure what you see. A die outside the box gets x or y below 0 or above 1 on the side where it sits, and "outside": true. Also flag "stacked" (resting on another die) and "tilted" (not lying flat). If you are not sure of a face, give your best guess and set "unsure": true. Never list the same face twice.

Return only JSON:
{"lines": "vertical" | "horizontal", "floor": "wide" | "tall", "head": "top" | "right" | "bottom" | "left" | "hidden", "eyeTop": "top" | "right" | "bottom" | "left" | "unknown",
 "dice": [{"face": "Unite", "kind": "word", "x": 0.48, "y": 0.42, "stacked": false, "tilted": false, "outside": false, "unsure": false}]}
If the photo does not show this casting box with dice in it, return {"error": "one friendly sentence saying what to retake"}.`;
}

function tarotPrompt() {
  return `This is a photo of someone's real cast in their Mystic Madness Tarot Dice casting box ("As Above So Below"). Find every die and where it sits.

STEP 1, WHICH WAY IS THE BOX TURNED? The floor is engraved with a long horizon line (mountains and water) running across the box, a sun with a face ABOVE the horizon, and a crescent moon reflected in the water BELOW it. In the upright box the horizon runs left to right and the sun is at the top.
(a) Report "horizon": "horizontal" if the horizon line runs left to right in this photo, or "vertical" if it runs up and down.
(b) Report "floor": "wide" or "tall" as the box floor appears in this photo (the upright floor is wider than it is tall).
(c) Report "sun": the side of the photo the sun is on, relative to the horizon ("top", "right", "bottom", "left"), or "hidden" if dice cover it.

STEP 2, THE DICE. Ten natural wood dice with burned black engravings, each with some blank faces (report a blank top face as "blank"):
- Five Major Arcana dice: die 1 The Emperor (a ram-headed throne with a tower), The Hermit (a hooded figure with a lantern), The Devil (a horned winged figure sitting cross-legged), The Moon (a crescent moon with a face and a star); die 2 The Empress (a throne with laurel and the Venus sign), Temperance (water poured between two cups), The Hanged Man (a figure hanging upside down from a branch), The Sun (a sun with a face); die 3 The High Priestess (a seated woman between two pillars with a moon above), The Chariot (two horses facing apart), Death (a hooded skeleton with a scythe), The Star (a large eight-pointed star with small stars); die 4 The Magician (a robed figure raising a wand, infinity sign above), The Lovers (two figures facing each other), Justice (scales hanging from an upright sword), The Tower (a broken tower struck by lightning), The World (a figure inside a laurel wreath); die 5 The Fool (a traveler with a bundle on a stick and a small dog), The Hierophant (a figure in a tall mitre, raised hand, triple cross), Wheel of Fortune (a spoked wheel with a moon on top), Strength (a lion with an infinity sign above), Judgement (a winged angel blowing a trumpet).
- Two custom pip dice: Ace (one dot), Two, Three, Four, Five, Six, Seven, Eight, Nine, and Ten (a circle with a dot in the middle). One die holds Ace, Three, Five, Seven, Nine; the other Two, Four, Six, Eight, Ten.
PIP CHECK, especially SIX versus EIGHT: examine only the upward-facing surface of each pip die, excluding any dots visible on its side faces. Count every separate dot before naming the face. These are custom 1-10 dice, so do not default to a familiar standard six-sided die pattern.
Eight has EIGHT dots around the perimeter of a 3 by 3 grid, with the center EMPTY: three dots, then two, then three (3-2-3). It has a dot at each of the four corners AND at the midpoint of each of the four edges. This pattern stays the same when rotated.
Six has SIX dots in two parallel rows of three (3-3), or three rows of two (2-2-2) when rotated. In particular, check the two extra edge-midpoint dots that distinguish Eight from Six.
Nine fills all nine positions of the 3 by 3 grid, INCLUDING the center. Ten is the circle-with-center-dot emblem, not a cluster of ten pips.
Before returning the result, recount every pip face and check its full arrangement against these patterns. If blur, glare, shadow or another die prevents a reliable count, mark that die unsure rather than treating hidden dots as absent.
- One court die: Page (a cap with a feather), Knight (a knight's helmet with a plume), Queen (a rounded crown), King (a crown topped with a cross).
- Two suit dice, each with Wands (a leafy branch), Cups (a chalice), Swords (a sword) and Pentacles (a pentagram in a circle).
Two faces on the same die can never show together, so if two of your answers belong to the same die, look again.

FOR EACH DIE give its top face (the name from the lists, like "The Fool", "Six", "Knight", "Cups", or "blank") and its position AS SEEN IN THE PHOTO, measured on the box floor: x from 0 at the inner wall on the photo's LEFT side to 1 at the inner wall on the photo's RIGHT side; y from 0 at the inner wall at the photo's TOP to 1 at the inner wall at the photo's BOTTOM. A die that landed outside the box gets x or y below 0 or above 1 and "outside": true. Mark "stacked" for a die resting on another, "tilted" for one not lying flat, "unsure" when you cannot read its face well.

Return only JSON:
{"horizon": "horizontal" | "vertical", "floor": "wide" | "tall", "sun": "top" | "right" | "bottom" | "left" | "hidden",
 "dice": [{"face": "The Fool", "x": 0.48, "y": 0.42, "stacked": false, "tilted": false, "outside": false, "unsure": false}]}
If the photo does not show this casting box with dice in it, return {"error": "one friendly sentence saying what to retake"}.`;
}

// turn photo positions into positions in the upright box (serpent's head at the top)
function upright(head, x, y) {
  if (head === 'right') return [y, 1 - x];
  if (head === 'left') return [1 - y, x];
  if (head === 'bottom') return [1 - x, 1 - y];
  return [x, y];
}

// find the JSON object in a reply even if it comes wrapped in code fences, notes, or with trailing commas
function readJSON(t) {
  t = String(t || '').replace(/```(?:json)?/gi, '');
  const start = t.indexOf('{');
  if (start < 0) return null;
  for (let end = t.lastIndexOf('}'); end > start; end = t.lastIndexOf('}', end - 1)) {
    const chunk = t.slice(start, end + 1);
    for (const c of [chunk, chunk.replace(/,\s*([}\]])/g, '$1')]) { try { return JSON.parse(c); } catch {} }
  }
  return null;
}

// Owner check (same signed cookie as the reading unlock): Matthew's own photos aren't capped.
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
const PHOTO_LIMIT = Number(Netlify.env.get('PHOTO_READINGS_PER_DAY') || 10);

return async (req, context) => {
  if (req.method !== 'POST') return new Response('', { status: 405 });
  let b;
  try { b = await req.json(); } catch { return Response.json({ error: 'That photo did not come through. Try again.' }, { status: 400 }); }
  const email = S(b.email, 254).trim().toLowerCase(), optin = !!b.optin;
  const tester = email === 'aaa'; // Matthew's tester pass: no email stored

  // Email only (asked after the first reading): save it and stop.
  if (b.action === 'email') {
    if (!okEmail(email)) return Response.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    try {
      const es = getStore({ name: 'emails' });
      const old = JSON.parse((await es.get(email)) || 'null') || { email, first: new Date().toISOString(), optin: false, photos: 0 };
      old.optin = old.optin || optin; old.last = new Date().toISOString(); if (optin && !old.optinAt) old.optinAt = old.last;
      await es.set(email, JSON.stringify(old));
    } catch {}
    return Response.json({ ok: true });
  }

  // The first photo reading is free with no email; after that we ask for one.
  if (!email) {
    let free = false;
    try {
      const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('mmtc-photo-free:' + ((context && context.ip) || 'unknown')));
      const fk = 'free:' + [...new Uint8Array(h)].slice(0, 12).map((x) => x.toString(16).padStart(2, '0')).join('');
      const ls = getStore({ name: 'reading-limits' });
      if (!(await ls.get(fk))) { await ls.set(fk, '1'); free = true; }
    } catch { free = true; }
    if (!free) return Response.json({ error: 'Add your email to keep reading your box.', needEmail: true }, { status: 401 });
  } else if (!tester && !okEmail(email)) return Response.json({ error: 'Please enter a valid email address.' }, { status: 400 });

  // Daily photo cap per person (resets at midnight UTC), so the vision model can't be run without end.
  if (!tester && !(await isOwner(req))) {
    try {
      const day = new Date().toISOString().slice(0, 10);
      const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('mmtc-photo:' + ((context && context.ip) || 'unknown')));
      const ck = 'photo:' + day + '/' + [...new Uint8Array(h)].slice(0, 12).map((x) => x.toString(16).padStart(2, '0')).join('');
      const ls = getStore({ name: 'reading-limits' });
      const used = Number(await ls.get(ck)) || 0;
      if (used >= PHOTO_LIMIT) return Response.json({ error: `That's today's ${PHOTO_LIMIT} photo readings.`, photoLimit: true, limit: PHOTO_LIMIT }, { status: 429 });
      await ls.set(ck, String(used + 1));
    } catch {}
  }
  const tarot = b.set === 'tarot', zodiac = b.set === 'zodiac';
  const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(b.image || ''));
  if (!m || m[2].length > 6_000_000) return Response.json({ error: 'Please choose a photo (JPEG or PNG).' }, { status: 400 });
  
  // keep the email (and whether they said yes to updates) whatever happens next
  let store = null;
  if (!tester && email) try {
    store = getStore({ name: 'emails' });
    const old = JSON.parse((await store.get(email)) || 'null') || { email, first: new Date().toISOString(), optin: false, photos: 0 };
    old.optin = old.optin || optin; old.last = new Date().toISOString(); old.photos = (old.photos || 0) + 1; if (optin && !old.optinAt) old.optinAt = old.last;
    await store.set(email, JSON.stringify(old));
  } catch {}

  const key = Netlify.env.get('ANTHROPIC_API_KEY');
  if (!key) return Response.json({ error: 'Photo readings are resting right now. Please try again later.' }, { status: 503 });
  // try the sharper model first, then the faster one; the tester pass sees the real error to help debugging
  const models = [Netlify.env.get('PHOTO_MODEL') || 'claude-sonnet-5-5', 'claude-haiku-5-5'];
  let v = null, why = '';
  for (const model of models) {
    try {
      const r = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
        body: JSON.stringify({
          model, max_tokens: 3000,
          system: 'You find the dice in photos of Mystic Madness Tarot Co. divination dice casts. Return only the JSON the user message asks for.',
          messages: [{ role: 'user', content: [
            { type: 'image', source: { type: 'base64', media_type: m[1], data: m[2] } },
            { type: 'text', text: tarot ? tarotPrompt() : photoPrompt(zodiac) },
          ] }],
        }),
      });
      if (!r.ok) { why += model + ': ' + r.status + ' ' + S(await r.text(), 300) + ' | '; continue; }
      const j = await r.json(), t = (j.content || []).map((x) => x.text || '').join('');
      v = readJSON(t);
      if (!v) { why += model + ': unreadable reply ' + S(t.slice(-160), 160) + ' | '; continue; }
      if (v && (v.error || Array.isArray(v.dice))) break;
      why += model + ': no dice list | '; v = null;
    } catch (e) { why += model + ': ' + S(e && e.message, 200) + ' | '; }
  }
  if (!v) return Response.json({ error: tester ? 'Debug: ' + why : 'The photo did not come through. Please try again in a moment.' }, { status: 502 });
  try {
    if (v && v.error) return Response.json({ error: S(v.error, 300) });
    if (!v || !Array.isArray(v.dice)) throw new Error('bad reply');
    const num = (x) => { const n = Number(x); return Number.isFinite(n) ? Math.max(-0.2, Math.min(1.2, n)) : 0.5; };
    // which side of the photo is the box's top: the grid lines and box shape settle the axis, the head (or eye) settles which end
    const sides = ['top', 'right', 'bottom', 'left'], ok = (x) => sides.includes(x) ? x : null;
    const turned = tarot ? (v.horizon === 'vertical' ? true : v.horizon === 'horizontal' ? false : v.floor === 'tall') : (v.lines === 'horizontal' ? true : v.lines === 'vertical' ? false : v.floor === 'tall');
    const want = turned ? ['left', 'right'] : ['top', 'bottom'];
    const clue = (tarot ? [ok(v.sun)] : [ok(v.head), ok(v.eyeTop)]).find((x) => x && want.includes(x));
    const head = clue || want[turned ? 1 : 0];
    const sure = !!clue;
    return Response.json({
      upright: sure, head,
      dice: v.dice.slice(0, 12).map((d) => { const [ux, uy] = upright(head, num(d && d.x), num(d && d.y)); return { face: S(d && d.face, 40), kind: d && d.kind == 'symbol' ? 'symbol' : 'word', x: ux, y: uy, stacked: !!(d && d.stacked), tilted: !!(d && d.tilted), outside: !!(d && d.outside), unsure: !!(d && d.unsure) }; }),
    });
  } catch {
    return Response.json({ error: 'The photo did not come through. Please try again in a moment.' }, { status: 502 });
  }
};
}
export const onRequest = (ctx) => make(ctx.env)(ctx.request, { ip: ctx.request.headers.get('CF-Connecting-IP') });
