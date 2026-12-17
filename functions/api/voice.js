// Generated from netlify/functions/voice.mjs by tools/cf.py. Edit that file, then rerun the script.
function make(ENV) {
const Netlify = { env: { get: (k) => ENV[k] } };
const getStore = ({ name }) => { if (!ENV.STORE) throw new Error('no store'); const P = name + ':'; return {
  get: (k) => ENV.STORE.get(P + k),
  set: (k, v) => ENV.STORE.put(P + k, v, (name === 'emails' || name === 'feedback') ? {} : { expirationTtl: 3456000 }),
  list: async (cursor) => { const r = await ENV.STORE.list({ prefix: P, cursor }); return { keys: r.keys.map((x) => x.name.slice(P.length)), cursor: r.list_complete ? null : r.cursor }; } }; };
// Speaks the reading's summary with a Google voice. Keeps the key on the server.
// GOOGLE_TTS_KEY in Netlify. Optional: TTS_VOICE (e.g. en-US-Chirp3-HD-Aoede), TTS_MONTHLY_CHARS (default 900000).
// Stays under the monthly free allowance: past the cap it answers 429 and the page uses the phone's voice.

const CAP = Number(Netlify.env.get('TTS_MONTHLY_CHARS') || 900000);

return async (req) => {
  if (req.method !== 'POST') return new Response('', { status: 405 });
  const key = Netlify.env.get('GOOGLE_TTS_KEY');
  if (!key) return new Response('', { status: 503 });
  let text = '', ask = '';
  try { const b = await req.json(); text = String(b.text || '').replace(/\s+/g, ' ').trim().slice(0, 700); ask = String(b.voice || ''); } catch { return new Response('', { status: 400 }); }
  if (!text) return new Response('', { status: 400 });

  const month = new Date().toISOString().slice(0, 7);
  let store = null, used = 0;
  try { store = getStore({ name: 'voice-usage', consistency: 'strong' }); used = Number(await store.get(month)) || 0; } catch {}
  if (used + text.length > CAP) return new Response('', { status: 429 });

  // a Chirp HD voice may be named per request (for trying voices); otherwise the set voice
  const voice = /^[a-z]{2}-[A-Z]{2}-Chirp3-HD-[A-Za-z]+$/.test(ask) ? ask : (Netlify.env.get('TTS_VOICE') || 'en-GB-Chirp3-HD-Gacrux');
  const r = await fetch('https://texttospeech.googleapis.com/v1/text:synthesize?key=' + encodeURIComponent(key), {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ input: { text }, voice: { languageCode: voice.split('-').slice(0, 2).join('-'), name: voice }, audioConfig: { audioEncoding: 'MP3', speakingRate: 0.84 } }),
  });
  if (!r.ok) return new Response('', { status: 502 });
  const j = await r.json();
  if (store) { try { await store.set(month, String(used + text.length)); } catch {} }
  return Response.json({ audio: j.audioContent });
};
}
export const onRequest = (ctx) => make(ctx.env)(ctx.request, { ip: ctx.request.headers.get('CF-Connecting-IP') });
