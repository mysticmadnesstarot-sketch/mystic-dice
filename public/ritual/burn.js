// How a candle burns down: over its timer, or for a Moon ritual from the moment it is lit until the exact Moon. Worked out from the clock each
// time it is asked, so it is right after a reload and nothing has to run while the app is closed.
// A ritual candle carries `rite: { id, name, peak }`; `height` is 1 for a whole candle and 0 for the stub.
export const LEAST = 10 * 60e3, LINGER = 864e5; // never less than ten minutes; the stub stays a day

export function heightOf(c, now = Date.now()) {
  if (!c) return 1;
  const from = c.height ?? 1;
  if (!c.lit || !c.endsAt || !c.litAt) return from;
  return from * Math.max(0, Math.min(1, (c.endsAt - now) / Math.max(1, c.endsAt - c.litAt)));
}
export const endFor = (peak, now = Date.now()) => Math.max(peak, now + LEAST);
export const spent = (c) => Boolean(c?.rite) && !c.lit && (c.height ?? 1) <= 0.001;
/** Read back from storage: burned out while the app was closed, or old enough to clear away. */
export function wake(c, now = Date.now()) {
  if (!c) return null;
  if (c.lit && c.endsAt && c.endsAt <= now) { c.lit = false; if (c.rite || c.litAt) c.height = 0; }
  if (c.rite && !c.lit && !c.litAt && now > c.rite.peak) return null; // set out but never lit
  if (c.rite && !c.lit && now > Math.max(c.rite.peak, c.endsAt || 0) + LINGER) return null;
  return c;
}
export function leftWords(ms) {
  const m = Math.max(1, Math.round(ms / 60e3)), h = Math.floor(m / 60), r = m % 60, n = (k, word) => `${k} ${word}${k === 1 ? '' : 's'}`;
  return !h ? n(m, 'minute') : h > 5 || !r ? n(Math.round(m / 60), 'hour') : `${n(h, 'hour')} and ${n(r, 'minute')}`;
}
