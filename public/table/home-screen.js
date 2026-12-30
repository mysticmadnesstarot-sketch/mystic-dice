// "Add to Home Screen" ask for the reading table.
// No automatic pop up: only the drawer and settings entries open it,
// (the dice page keeps its own ask and the shared 'mmtc-app-x' flag).

const CSS = `
#hsPill{position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:90;display:flex;align-items:center;gap:6px;max-width:460px;margin:0 auto;padding:8px 8px 8px 12px;border-radius:18px;
 background:var(--ui-surface);border:1px solid var(--ui-border);-webkit-backdrop-filter:var(--ui-blur);backdrop-filter:var(--ui-blur);
 box-shadow:var(--ui-rim-float);color:var(--ui-ink);font-family:var(--font-ui);animation:hsUp .35s ease}
#hsPill[hidden],#hsSheet[hidden],#hsArrow[hidden],#hsSheet ol[hidden],#hsSheet .hs-go[hidden]{display:none}
#hsOpen{flex:1;display:flex;align-items:center;gap:10px;background:none;border:0;color:var(--ui-ink);text-align:left;font:inherit;cursor:pointer;min-height:44px;padding:0}
#hsOpen img{border-radius:7px;flex:none;width:30px;height:30px;object-fit:cover}
#hsOpen>span{min-width:0}
#hsOpen b{display:block;font:600 15px var(--font-ui);white-space:nowrap}
#hsOpen small{display:block;font:400 12.5px var(--font-ui);color:var(--ui-muted)}
#hsOpen::after{content:"Add";margin-left:auto;background:var(--ui-cta-bg);border:1px solid var(--ui-cta-border);box-shadow:var(--ui-cta-rim);color:var(--ui-accent-ink);text-shadow:0 1px 4px rgba(8,13,30,.45);font:600 14px var(--font-ui);padding:8px 14px;border-radius:999px}
#hsX{width:36px;height:44px;background:none;border:0;color:var(--ui-muted);font-size:24px;cursor:pointer}
#hsSheet{position:fixed;inset:0;z-index:95;background:transparent;display:flex;align-items:flex-end;justify-content:center}
#hsSheet.ios{align-items:center;padding:16px}
.hs-box{width:100%;max-width:480px;color:var(--ui-ink);border-radius:26px 26px 0 0;padding:24px 22px calc(18px + env(safe-area-inset-bottom));font-family:var(--font-ui);animation:hsUp .3s ease;
 background:var(--ui-surface);border:1px solid var(--ui-border);border-bottom:0;-webkit-backdrop-filter:var(--ui-blur);backdrop-filter:var(--ui-blur);box-shadow:var(--ui-rim)}
#hsSheet.ios .hs-box{border-radius:26px;border-bottom:1px solid var(--ui-border);padding-bottom:18px}
.hs-box h2{margin:0;font:italic 500 1.65rem/1.15 var(--font-display,"Cormorant Garamond",Georgia,serif)}
.hs-box p{margin:6px 0 18px;color:var(--ui-muted);font-size:15px;font-weight:300}
.hs-box ol{list-style:none;margin:0 0 18px;padding:0;display:flex;flex-direction:column;gap:12px}
.hs-box li{display:flex;align-items:center;gap:12px;font-size:16px;line-height:1.35}
.hs-ic{flex:none;width:38px;height:38px;border-radius:10px;background:rgba(236,244,255,.10);border:1px solid rgba(238,245,255,.28);display:grid;place-items:center}
.hs-ic svg{width:22px;height:22px}
.hs-go{width:100%;min-height:50px;border:1px solid var(--ui-cta-border);border-radius:999px;background:var(--ui-cta-bg);box-shadow:var(--ui-cta-rim);color:var(--ui-accent-ink);text-shadow:0 1px 4px rgba(8,13,30,.45);font:600 16px var(--font-ui);cursor:pointer}
.hs-no{display:block;margin:10px auto 0;background:none;border:0;color:var(--ui-muted);font:500 15px var(--font-ui);min-height:44px;cursor:pointer}
#hsArrow{position:fixed;z-index:96;left:calc(50% - 20px);bottom:calc(10px + env(safe-area-inset-bottom));width:40px;height:60px;color:#fff;filter:drop-shadow(0 2px 8px rgba(0,0,0,.6));animation:hsB 1s ease-in-out infinite;pointer-events:none}
@keyframes hsB{50%{transform:translateY(12px)}}
@keyframes hsUp{from{opacity:0;transform:translateY(14px)}}
@media (prefers-reduced-motion:reduce){#hsPill,.hs-box{animation:none}#hsArrow{animation:none}}
`;

const HTML = `
<div id="hsPill" hidden><button type="button" id="hsOpen"><img src="/icon-192.png" alt="" width="28" height="28" onerror="this.remove()"><span><b>Add Divinary to Home Screen</b><small>One tap away next time</small></span></button><button type="button" id="hsX" aria-label="Not now">&times;</button></div>
<div id="hsArrow" hidden aria-hidden="true"><svg viewBox="0 0 40 60" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 4v48M6 38l14 14 14-14"/></svg></div>
<div id="hsSheet" hidden role="dialog" aria-modal="true" aria-labelledby="hsT"><div class="hs-box"><h2 id="hsT">Add to Home Screen</h2><p>It shows up as <b>Divinary</b>, one tap away.</p>
<ol id="hsIOS"><li><span class="hs-ic"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg></span><span>Open your browser&rsquo;s menu</span></li><li><span class="hs-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M5 11v9h14v-9"/></svg></span><span>Tap <b>Share</b></span></li><li><span class="hs-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="3"/><path d="M12 8v8M8 12h8"/></svg></span><span>Scroll down and tap <b>Add to Home Screen</b></span></li></ol>
<button type="button" class="hs-go" id="hsGo">Add to Home Screen</button><button type="button" class="hs-no" id="hsDone">Not now</button></div></div>`;

export function initHomeScreenAsk() {
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  if (standalone || document.getElementById('hsPill')) return;
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const wrap = document.createElement('div');
  wrap.innerHTML = HTML;
  document.body.append(...wrap.children);

  const pill = document.getElementById('hsPill');
  const sheet = document.getElementById('hsSheet');
  const ios = document.getElementById('hsIOS');
  const go = document.getElementById('hsGo');
  const arrow = document.getElementById('hsArrow');
  const ua = navigator.userAgent;
  const isIOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const otherBrowser = /CriOS|FxiOS|EdgiOS|GSA\//.test(ua);
  let prompt = null;
  // Always-there entry points (drawer + settings) appear wherever adding is possible
  const showEntries = () => {
    document.querySelectorAll('[data-home-add]').forEach((el) => { el.hidden = !can(); });
  };
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); prompt = e; showEntries(); });

  const can = () => isIOS || !!prompt;
  const seen = () => { try { return localStorage.getItem('mmtc-app-x') === '1'; } catch { return false; } };
  const dismiss = () => { try { localStorage.setItem('mmtc-app-x', '1'); } catch {} };
  const open = () => {
    pill.hidden = true;
    ios.hidden = !isIOS;
    go.hidden = isIOS;
    sheet.classList.toggle('ios', isIOS);
    sheet.hidden = false;
    if (isIOS && !otherBrowser) arrow.hidden = false;
  };
  const close = () => { sheet.hidden = true; arrow.hidden = true; dismiss(); };

  document.getElementById('hsOpen').addEventListener('click', () => {
    if (prompt && !isIOS) {
      prompt.prompt();
      prompt.userChoice.finally(() => { prompt = null; pill.hidden = true; });
      return;
    }
    open();
  });
  document.getElementById('hsX').addEventListener('click', () => { pill.hidden = true; dismiss(); });
  go.addEventListener('click', () => {
    if (prompt) prompt.prompt(), prompt.userChoice.finally(() => { prompt = null; close(); });
    else close();
  });
  document.getElementById('hsDone').addEventListener('click', close);
  sheet.addEventListener('click', (e) => { if (e.target === sheet) close(); });
  addEventListener('appinstalled', () => {
    pill.hidden = true; sheet.hidden = true; arrow.hidden = true;
    document.querySelectorAll('[data-home-add]').forEach((el) => { el.hidden = true; });
  });
  const addNow = () => {
    if (window.mmTrack) window.mmTrack('homeadd');
    if (prompt && !isIOS) { prompt.prompt(); prompt.userChoice.finally(() => { prompt = null; showEntries(); }); return; }
    open();
  };
  document.querySelectorAll('.drawer-home[data-home-add], [data-home-add-btn]').forEach((el) => el.addEventListener('click', (e) => { e.stopPropagation(); addNow(); }));
  showEntries();

}
