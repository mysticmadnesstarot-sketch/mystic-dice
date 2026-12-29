// Keeps the journal with the reader's account while they are signed in, so it is on every device they use.
// The device's copy is the one the app reads; this sends what changed and takes in what changed elsewhere.
import { journal, goneHere, forgetGone, onJournalChange } from './store.js?v=3';

const WHO = 'mm_journal_who', SINCE = 'mm_journal_since';
const get = (k) => { try { return localStorage.getItem(k) || ''; } catch { return ''; } };
const set = (k, v) => { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch { /* it will ask for everything again */ } };

/** changed(): called when entries arrived or left. */
export function initJournalSync({ changed = () => {}, post = null } = {}) {
  const send = post || (async (body) => {
    const r = await fetch('/api/account', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'journal', ...body }) });
    if (!r.ok) throw Object.assign(new Error('journal'), { status: r.status });
    return r.json();
  });
  let who = '', able = false, running = null, again = false, timer = 0, wait = 0;
  const state = { get who() { return who; }, get able() { return able; }, saved: false };

  async function once() {
    let took = 0, since = Number(get(SINCE)) || 0, after = '', next = 0;
    // What changed here, a few at a time
    for (;;) {
      const mine = (await journal.all()).filter((e) => !e.sent).slice(0, 25), gone = Object.entries(goneHere()).slice(0, 200);
      const { rows, now, more, kept = [] } = await send({ put: mine.map(({ sent, ...e }) => ({ ...e, up: e.up || e.at })), gone: gone.map(([id, up]) => ({ id, up })), since, after });
      next ||= now;
      // Entries from before there were accounts carry no time of change; they count as sent once they have been
      took += await journal.settle({ rows, sent: kept.map((k) => ({ ...k, was: mine.find((e) => e.id === k.id)?.up })) });
      forgetGone(gone.map(([id]) => id));
      after = more;
      if (!more && mine.length < 25) break;
    }
    set(SINCE, String(next));
    return took;
  }
  function sync() {
    clearTimeout(timer);
    if (!who || !able) return Promise.resolve();
    if (running) { again = true; return running; }
    return (running = once().then((took) => { wait = 0; state.saved = true; if (took) changed(); }, (err) => {
      state.saved = false;
      if (err.status === 503) { able = false; return; }
      wait = Math.min(600000, (wait || 15000) * 2); // offline or busy: try again later, less and less often
      timer = setTimeout(sync, wait);
    }).finally(() => { running = null; if (again) { again = false; sync(); } }));
  }
  onJournalChange(() => { state.saved = false; clearTimeout(timer); timer = setTimeout(sync, 1500); });
  addEventListener('online', () => sync());
  document.addEventListener('visibilitychange', () => sync()); // on the way out, and on the way back
  addEventListener('mm:account', async (e) => {
    const { email = '', journal: can = false } = e.detail || {};
    able = can;
    const last = get(WHO);
    who = email || '';
    // Another person's pages never stay behind for the next one
    if (last && last !== who) { await journal.leave().catch(() => {}); set(SINCE, ''); changed(); }
    set(WHO, who);
    if (who) await sync();
    changed();
  });
  return { state, sync };
}
