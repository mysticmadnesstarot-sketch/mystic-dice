// Anonymous usage counts: no cookies, no personal data. One record per browser tab session per page,
// sent when the page is hidden or every 30s. View totals at /stats.html (owner only).
(() => {
  // The reading table (home page) counts as 'cards'; the dice page opened inside a box counts as 'dice'.
  // Inside the table the dice page only counts what happens in the box (casts, readings, shop clicks),
  // never a second visit, new/returning or minutes: the table already counts those.
  const embed = /[?&]embed=1\b/.test(location.search);
  const page = embed || /^\/dice/.test(location.pathname) ? 'dice' : 'cards';
  const ss = (() => { try { return window.sessionStorage; } catch { return null; } })();
  const get = (k) => { try { return ss && ss.getItem(k); } catch { return null; } };
  const put = (k, v) => { try { ss && ss.setItem(k, v); } catch {} };
  if (!get('mm-t0')) put('mm-t0', String(Date.now())); // when this visit began (Home Screen ask waits a few minutes)
  let sid = get('mm-sid');
  if (!sid) { sid = Math.random().toString(36).slice(2, 12) + Date.now().toString(36); put('mm-sid', sid); }
  const q = new URLSearchParams(location.search);
  const src = (q.get('utm_source') || get('mm-src') || '').replace(/[^a-z0-9_-]/gi, '').slice(0, 30);
  if (src) put('mm-src', src);
  let c = {};
  try { c = JSON.parse(get('mm-c-' + page) || '{}') || {}; } catch {}
  let dirty = false;
  const clean = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 40);
  function track(name, detail) {
    const k = detail ? name + ':' + clean(detail) : name;
    c[k] = (c[k] || 0) + 1;
    dirty = true;
    put('mm-c-' + page, JSON.stringify(c));
    // Once per browser, ever: the first card drawn or dice cast. Crawlers rarely get this far.
    if (name === 'draw' || name === 'cast') {
      let used = true;
      try { used = localStorage.getItem('mm-used'); if (!used) localStorage.setItem('mm-used', '1'); } catch {}
      if (!used) track('used');
    }
  }
  function flush() {
    if (!dirty) return;
    dirty = false;
    const body = JSON.stringify({ sid, p: page, src, c });
    try {
      if (navigator.sendBeacon) navigator.sendBeacon('/api/track', new Blob([body], { type: 'application/json' }));
      else fetch('/api/track', { method: 'POST', body, keepalive: true, headers: { 'content-type': 'application/json' } });
    } catch {}
  }
  if (!embed && !get('mm-v-' + page)) { put('mm-v-' + page, '1'); track('visit', page); }
  // New vs returning, once per browser session (first-seen date kept on this device).
  if (!embed && !get('mm-rv')) {
    put('mm-rv', '1');
    let first = null;
    try { first = localStorage.getItem('mm-first'); } catch {}
    const today = new Date().toISOString().slice(0, 10);
    if (!first) { try { localStorage.setItem('mm-first', today); } catch {} track('new'); }
    else {
      const days = Math.round((Date.parse(today) - Date.parse(first)) / 86400000);
      track('back', days < 1 ? 'sameday' : days <= 1 ? 'day1' : days <= 7 ? 'week' : days <= 30 ? 'month' : 'later');
    }
  }
  // Time spent: one tick per full minute the page is on screen.
  let shown = document.visibilityState === 'visible' ? Date.now() : 0, acc = 0;
  const tick = () => { if (embed) return; if (shown) { acc += Date.now() - shown; shown = Date.now(); } while (acc >= 60000) { acc -= 60000; track('mins'); } };
  addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') shown = Date.now(); else { tick(); shown = 0; } });
  setInterval(tick, 15000);
  if (window.matchMedia && matchMedia('(display-mode: standalone)').matches && !get('mm-app')) { put('mm-app', '1'); track('homescreen'); }
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[href*="mysticmadnesstarot.com"]');
    if (!a) return;
    const m = a.href.match(/\/shop\/p\/([^?#]+)/);
    track('shop', m ? m[1].replace(/-\d+$/, '') : a.href.includes('/shop') ? 'shop-home' : 'main-site');
    flush();
  }, true);
  addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
  addEventListener('pagehide', flush);
  setInterval(flush, 30000);
  setTimeout(flush, 4000);
  window.mmTrack = track;
})();
