// Read aloud, for anyone who can't or would rather not read the screen. Uses the app's voice
// (/api/voice) and falls back to the device's own.
const KEY = 'mm_read_aloud';
const SPEAKER = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L13 5v14l-5.500-4.5H4z" fill="currentColor"/><path d="M16 9a4 4 0 0 1 0 6M18.500 6.500a7.500 7.500 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linecap="round"/></svg>';
export const speakerIcon = SPEAKER;

let ctx = null, source = null, turn = 0, noService = false, ended = null;

export const autoRead = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } };
export const setAutoRead = (on) => { try { localStorage.setItem(KEY, on ? '1' : '0'); } catch {} };

/** Phones only let sound start from a touch, so call this from one. */
export function wake() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!ctx && AC) ctx = new AC();
    if (ctx?.state === 'suspended') ctx.resume();
  } catch {}
}
if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('pointerdown', () => { if (autoRead()) wake(); }, { once: true, passive: true });

/** Sentences gathered into pieces the voice service will take whole. */
export function pieces(text, most = 600) {
  const out = [];
  for (const s of String(text).replace(/\p{Extended_Pictographic}/gu, '').replace(/\s+/g, ' ').trim().match(/[^.!?]+[.!?]*[”’"')]*\s*/g) || []) {
    for (let at = 0; at < s.length; at += most) {
      const part = s.slice(at, at + most);
      if (out.length && out[out.length - 1].length + part.length <= most) out[out.length - 1] += part;
      else out.push(part);
    }
  }
  return out.map((p) => p.trim()).filter(Boolean);
}

export function stop() {
  turn += 1;
  try { if (source) { source.onended = null; source.stop(); } } catch {}
  source = null;
  try { window.speechSynthesis?.cancel(); } catch {}
  const was = ended;
  ended = null;
  was?.();
}

function deviceVoice(text) {
  const ss = window.speechSynthesis;
  if (!ss) return Promise.resolve();
  return new Promise((done) => {
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 0.9;
    u.onend = u.onerror = done;
    ss.speak(u);
  });
}

/** The bird's own voice; everything else is read in the app's. Played faster to lift the pitch,
 *  so it is asked for slower to keep an ordinary pace. */
export const BIRD = { voice: 'sv-SE-Chirp3-HD-Enceladus', rate: 0.84, pitch: 1.25 };

async function serviceVoice(text, mine, as) {
  const r = await fetch('/api/voice', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, voice: as?.voice || '', rate: as?.rate }) });
  if (!r.ok) throw new Error(`voice ${r.status}`);
  const bin = atob((await r.json()).audio);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  wake();
  const buffer = await ctx.decodeAudioData(bytes.buffer);
  if (mine !== turn) return;
  await new Promise((done) => {
    source = ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = as?.pitch || 1;
    source.connect(ctx.destination);
    source.onended = done;
    source.start();
  });
}

/** Reads text out, stopping whatever was being read. done runs when it ends or is stopped. */
export async function read(text, done, as) {
  stop();
  const mine = turn;
  ended = done || null;
  for (const part of pieces(text)) {
    if (mine !== turn) return;
    try {
      if (noService) await deviceVoice(part);
      else await serviceVoice(part, mine, as);
    } catch {
      noService = true;
      if (mine === turn) await deviceVoice(part);
    }
  }
  if (mine === turn) { const was = ended; ended = null; was?.(); }
}
