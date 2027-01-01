// The crow's conversation: asks the reading service for his next lines. Dev copies only for now.
const cut = (t, n) => {
  const full = String(t || '').replace(/\s+/g, ' ').trim();
  if (full.length <= n) return full;
  const part = full.slice(0, n), stop = part.lastIndexOf('. ');
  return stop > n * 0.4 ? part.slice(0, stop + 1) : `${part.slice(0, part.lastIndexOf(' '))}…`;
};

/** The cards as the service hears them, with each deck's own words about the art. */
export const cardsFor = (cards) => cards.filter((c) => c.faceUp).slice(0, 10).map((c) => ({
  name: c.name, reversed: c.reversed, jumped: c.jumped, deck: c.deckName || '',
  about: cut(c.meaning?.context || c.meaning?.imagery, 400), means: cut((c.reversed && c.meaning?.reversed) || c.meaning?.upright, 240),
}));

/** One turn. Resolves to the service's answer, or { mode: 'none', reason } when there isn't one. */
export async function askCrow({ step, id, at, said, question, cards, deckName, chart, picture }) {
  const stop = new AbortController(), late = setTimeout(() => stop.abort(), 45000);
  try {
    const r = await fetch(window.mmtcReadingUrl || '/api/reading', {
      method: 'POST', headers: { 'content-type': 'application/json' }, signal: stop.signal,
      // From the pictures, the service is told only how each card lies, never what it is
      body: JSON.stringify(picture ? { talk: { step, id, at, said }, q: question, picture, cards: cards.map((c) => ({ name: 'card', reversed: c.reversed, jumped: c.jumped })), ...(chart ? { chart } : {}) } : { talk: { step, id, at, said }, q: question, cards, deckName, ...(chart ? { chart } : {}) }),
    });
    const j = await r.json();
    return j && j.mode ? j : { mode: 'none', reason: 'unavailable' };
  } catch { return { mode: 'none', reason: 'unavailable' }; } finally { clearTimeout(late); }
}
