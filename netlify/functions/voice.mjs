// Speaks the reading's summary with a Google voice. Keeps the key on the server.
// GOOGLE_TTS_KEY in Netlify. Optional: TTS_VOICE (e.g. en-US-Chirp3-HD-Aoede), TTS_MONTHLY_CHARS (default 900000).
// Stays under the monthly free allowance: past the cap it answers 429 and the page uses the phone's voice.
import { getStore } from '@netlify/blobs';

const CAP = Number(Netlify.env.get('TTS_MONTHLY_CHARS') || 900000);

export default async (req) => {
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

export const config = { path: '/api/voice' };
