// "Beta" tag in the header that opens a small feedback form. Notes are saved for Matthew & Jerry (see /stats.html).
(() => {
  const css = `
.fb-wrap{display:flex;align-items:center;justify-self:start;min-width:0}
.fb-tag{flex:none;margin-left:10px;font:600 11px/1 system-ui,-apple-system,sans-serif;letter-spacing:.04em;color:#ecc865;background:none;border:1px solid rgb(236 200 101/.55);border-radius:99px;padding:4px 8px;cursor:pointer;vertical-align:middle}
.fb-back{position:fixed;inset:0;z-index:9999;background:rgb(0 0 0/.55);display:flex;align-items:flex-end;justify-content:center;padding:16px}
.fb-back[hidden]{display:none}
.fb-box{width:min(440px,100%);background:#1d1724;color:#f1e8d8;border:1px solid #3a2f47;border-radius:16px;padding:18px;font:15px/1.45 system-ui,-apple-system,sans-serif;box-shadow:0 20px 50px rgb(0 0 0/.5);margin-bottom:env(safe-area-inset-bottom)}
@media(min-width:600px){.fb-back{align-items:center}}
.fb-box h2{margin:0 0 4px;font:600 19px Georgia,serif}
.fb-box p{margin:0 0 12px;opacity:.8}
.fb-box textarea,.fb-box input{width:100%;box-sizing:border-box;font:16px system-ui,-apple-system,sans-serif;color:inherit;background:#120e17;border:1px solid #3a2f47;border-radius:10px;padding:11px 12px;margin:0 0 10px}
.fb-box textarea{min-height:110px;resize:vertical}
.fb-row{display:flex;gap:10px;justify-content:flex-end;align-items:center}
.fb-row button{font:600 15px system-ui,-apple-system,sans-serif;border-radius:99px;padding:11px 18px;border:0;cursor:pointer}
.fb-send{background:#ecc865;color:#1c140a}.fb-send:disabled{opacity:.45}
.fb-close{background:none;color:inherit;opacity:.75}
.fb-msg{margin:0 auto 0 0;font-size:13.5px;opacity:.85}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const logo = document.querySelector('.sitebar .sb-logo');
  if (!logo) return;
  const tag = document.createElement('button');
  tag.type = 'button'; tag.className = 'fb-tag'; tag.textContent = 'Beta'; tag.setAttribute('aria-label', 'Early beta: send us feedback');
  // Keep logo + tag in the logo's grid cell.
  const wrap = document.createElement('span');
  wrap.className = 'fb-wrap';
  logo.parentNode.insertBefore(wrap, logo);
  wrap.appendChild(logo);
  wrap.appendChild(tag);
  const back = document.createElement('div');
  back.className = 'fb-back'; back.hidden = true;
  back.innerHTML = `<div class="fb-box" role="dialog" aria-modal="true" aria-labelledby="fbT">
    <h2 id="fbT">You're an early beta tester</h2>
    <p>Thanks for trying it out! If anything seems off, or you have an idea, let us know. We read every note.</p>
    <textarea id="fbText" maxlength="2000" placeholder="What happened, or what would you change?"></textarea>
    <input id="fbEmail" type="email" inputmode="email" autocomplete="email" maxlength="254" placeholder="Email (optional, for a reply)">
    <div class="fb-row"><span class="fb-msg" id="fbMsg"></span><button type="button" class="fb-close" id="fbClose">Close</button><button type="button" class="fb-send" id="fbSend" disabled>Send</button></div></div>`;
  document.body.appendChild(back);
  const $ = (id) => back.querySelector('#' + id);
  const text = $('fbText'), email = $('fbEmail'), send = $('fbSend'), msg = $('fbMsg');
  const open = () => { back.hidden = false; msg.textContent = ''; setTimeout(() => text.focus(), 50); };
  const close = () => { back.hidden = true; };
  tag.addEventListener('click', open);
  $('fbClose').addEventListener('click', close);
  back.addEventListener('click', (e) => { if (e.target === back) close(); });
  text.addEventListener('input', () => { send.disabled = text.value.trim().length < 3; });
  send.addEventListener('click', async () => {
    send.disabled = true; msg.textContent = 'Sending…';
    const page = location.pathname.startsWith('/cards') ? 'cards' : 'dice';
    let set = ''; try { set = page === 'cards' ? localStorage.getItem('mm_tarot_deck_v1') || '' : localStorage.getItem('mmtc-set') || ''; } catch {}
    try {
      const r = await fetch('/api/feedback', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: text.value, email: email.value, page, set, url: location.pathname + location.search }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { msg.textContent = j.error || 'That didn\u2019t send. Please try again.'; send.disabled = false; return; }
      text.value = ''; msg.textContent = 'Thank you! Got it.'; setTimeout(close, 1400);
    } catch { msg.textContent = 'That didn\u2019t send. Please try again.'; send.disabled = false; }
  });
})();
