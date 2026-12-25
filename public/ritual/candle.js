// Intention candle: it stands on the cloth beside the deck. Tap it, strike a match, carry the flame to the wick.
// MMTC's own practice, not a historical custom. The intention stays on this device.
import { CANDLE, flameZ } from '../cards/render/candle-prop.js?v=6';
import { heightOf, endFor, spent, wake, leftWords } from './burn.js?v=1';
import { renderDeckShop } from '../cards/data/shop.js?v=65';
// The two intentions we pour, described as the shop listing describes them. Our "Balance" set is one of each.
const KINDS = {
  Release: ['Rose petals · white to charcoal', 'For clearing negative energy. Our Release taper is white fading to charcoal, infused with crushed rose petals.'],
  Clarity: ['Cornflower · white to soft blue', 'For focus and communication. Our Clarity taper is white fading to soft blue, infused with cornflower petals.'],
};
const KEY = 'mm_candle_v1';
// A kitchen matchbox, seen a little from above: the label on top, the rough striking strip down its side.
const MATCHBOX = `<svg viewBox="0 0 240 160" aria-hidden="true">
  <ellipse cx="122" cy="143" rx="108" ry="11" fill="rgba(0,0,0,.45)"/>
  <path d="M22 34 L204 18 L222 104 L40 126 Z" fill="#2a2140"/>
  <path d="M40 126 L222 104 L222 128 L40 152 Z" fill="#5a3a26"/>
  <path d="M40 126 L222 104 L222 128 L40 152 Z" fill="url(#crGrit)"/>
  <path d="M22 34 L40 126 L40 152 L22 58 Z" fill="#d8c7a0"/>
  <path d="M34 43 L195 29 L209 97 L49 115 Z" fill="none" stroke="#e8dcc0" stroke-width="1.6"/>
  <g fill="#e8dcc0" transform="rotate(-5 121 71)"><path d="M121 47a19 19 0 1 0 16 29a15 15 0 1 1-16-29z"/>
  <path d="M150 52l2.5 7 7 2.5-7 2.5-2.5 7-2.5-7-7-2.5 7-2.5zM88 74l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/>
  <text x="121" y="103" text-anchor="middle" font-family="Cinzel, Georgia, serif" font-size="12">Mystic Madness</text></g>
  <defs><pattern id="crGrit" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="1.5" cy="2" r="1.1" fill="#1d110a"/><circle cx="4.5" cy="4.5" r=".8" fill="#b98a5c"/></pattern></defs>
</svg>`;
const CATCH_MS = 1500; // how long the match has to stay on the wick

export function initTableCandle({ renderer, drawer }) {
  let changed = null;
  const canvas = renderer.canvas;
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch (_) { return null; } };
  const write = () => { try { candle ? localStorage.setItem(KEY, JSON.stringify({ ...candle, glow: undefined })) : localStorage.removeItem(KEY); } catch (_) {} };
  let candle = read(); // { x, y, lit, endsAt, minutes, kind, words }
  let sheet = null, muted = false, audio = null, timer = 0, press = null;
  if (candle && !KINDS[candle.kind]) candle.kind = 'Release';
  candle = wake(candle);
  if (!candle) write();

  const css = document.createElement('link');
  css.rel = 'stylesheet'; css.href = new URL('./candle.css?v=4', import.meta.url);
  document.head.appendChild(css);

  const show = () => { renderer.setCandle(candle); write(); changed?.(); };

  // The flame catches and dies down gradually.
  let fading = 0;
  function fade(to, ms) {
    cancelAnimationFrame(fading);
    const it = candle, from = it.glow ?? (it.lit ? 1 : 0), start = performance.now();
    it.glow = from;
    const step = (now) => {
      const k = Math.max(0, Math.min(1, (now - start) / ms));
      it.glow = from + (to - from) * k * k * (3 - 2 * k);
      if (k < 1) fading = requestAnimationFrame(step);
    };
    fading = requestAnimationFrame(step);
  }

  // Small synthesized sounds, so there is nothing to download.
  const actx = () => { if (muted) return null; try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); return audio; } catch (_) { return null; } };
  function scratch() {
    const a = actx(); if (!a) return;
    const n = Math.floor(a.sampleRate * .5), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (i < n * .18 ? .8 : .35 * (1 - i / n));
    const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = .7; g.gain.value = .35;
    src.buffer = buf; src.connect(f).connect(g).connect(a.destination); src.start();
  }
  function chime() {
    const a = actx(); if (!a) return;
    [528, 792, 1056].forEach((hz, i) => {
      const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + i * .03;
      o.frequency.value = hz; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.12 / (i + 1), t + .02);
      g.gain.exponentialRampToValueAtTime(.0001, t + 4);
      o.connect(g).connect(a.destination); o.start(t); o.stop(t + 4.2);
    });
  }
  const buzz = (ms) => { try { navigator.vibrate?.(ms); } catch (_) {} };

  const screenOf = (z) => renderer.projectWorldToScreen(candle.x, candle.y, z);
  const clientOf = (z) => screenOf(z); // the renderer already answers in client coordinates

  function hit(cx, cy) {
    if (!candle) return false;
    const a = clientOf(0), b = clientOf(flameZ(candle) + 0.37), e = clientOf(0) && renderer.projectWorldToScreen(candle.x + CANDLE.r, candle.y, 0);
    if (!a || !b || !e) return false;
    const rad = Math.max(24, Math.abs(e.x - screenOf(0).x) * 1.25);
    const dx = b.x - a.x, dy = b.y - a.y, len = dx * dx + dy * dy || 1;
    const k = Math.max(0, Math.min(1, ((cx - a.x) * dx + (cy - a.y) * dy) / len));
    return Math.hypot(cx - a.x - dx * k, cy - a.y - dy * k) <= rad;
  }

  function tick() {
    if (!candle?.lit) { clearInterval(timer); timer = 0; return; }
    const el = sheet?.querySelector('.cr-time');
    if (!candle.endsAt) { if (el) el.textContent = 'Stay as long as you like.'; return; }
    const left = Math.max(0, Math.ceil((candle.endsAt - Date.now()) / 1000));
    if (el) el.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
    if (candle.rite) { // it goes out softly by itself at the exact Moon, and leaves its stub
      if (el) el.textContent = burning();
      if (!left) { snuff(); closeSheet(); }
      return;
    }
    if (!left) { chime(); snuff(); open(); sheet.querySelector('.cr-line').textContent = 'Your time is complete.'; }
  }
  const burning = () => `Burning until the ${candle.rite.name} Moon, about ${leftWords(candle.endsAt - Date.now())} from now.`;
  const run = () => { clearInterval(timer); timer = setInterval(tick, 500); tick(); };

  function light(ms = 1800) {
    if (!candle || candle.lit || spent(candle)) return;
    fade(1, ms);
    candle.lit = true;
    candle.endsAt = candle.minutes ? Date.now() + candle.minutes * 60000 : 0;
    if (candle.rite) { candle.litAt = Date.now(); candle.endsAt = endFor(candle.rite.peak); }
    buzz(15); closeSheet(); show(); run();
    window.mmTrack?.('ritual', 'candle');
  }
  function snuff() {
    if (!candle) return;
    fade(0, 1600);
    if (candle.lit) dispatchEvent(new CustomEvent('mm:candle-out', { detail: { x: candle.x, y: candle.y, z: flameZ(candle) } }));
    if (candle.rite) { const left = heightOf(candle); candle.height = left; candle.rite.peak = Math.max(candle.rite.peak, left ? 0 : candle.endsAt); }
    candle.lit = false; candle.endsAt = 0;
    clearInterval(timer); timer = 0; show();
  }
  function remove() { putBoxAway(); closeSheet(); clearInterval(timer); candle = null; show(); }

  // Each pour has its own place in the drawer.
  const toolId = () => (candle?.kind === 'Clarity' ? 'candle-clarity' : 'intention-candle');

  function closeSheet() { sheet?.remove(); sheet = null; }
  function open() {
    closeSheet();
    if (!candle) return;
    sheet = document.createElement('div');
    sheet.className = 'candle-sheet';
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-label', 'Intention candle');
    const intention = candle.words || `${candle.kind}.`, rite = candle.rite;
    const chips = (items) => items.join('');
    sheet.innerHTML = `
      <div class="cr-top"><button type="button" class="cr-handle" aria-label="Expand or collapse"></button>
        <div class="cr-head"><h2 class="cr-title">Intention Candle</h2><button type="button" class="cr-close" aria-label="Close">×</button></div>
        <p class="cr-kind"></p></div>
      <div class="cr-body">
        <p class="cr-line" aria-live="polite"></p>
        ${rite && !candle.lit ? (spent(candle) ? '' : `
          <button type="button" class="cr-pick" aria-label="Pick up the matchbox">${MATCHBOX}<span>Pick up the matchbox</span></button>`) : candle.lit ? `
          <p class="cr-time"></p>
          <button type="button" class="cr-pill cr-snuff">Snuff the candle</button>` : `
          <div class="cr-chips" role="group" aria-label="Intention">${chips(Object.keys(KINDS).map((n) => `<button type="button" data-kind="${n}" aria-pressed="${candle.kind === n}">${n}</button>`))}</div>
          <input class="cr-words" maxlength="80" placeholder="In your words (optional)" aria-label="Your intention, in your words">
          <div class="cr-chips" role="group" aria-label="How long">${chips([[5, '5 min'], [10, '10 min'], [20, '20 min'], [0, 'No timer']].map(([m, t]) => `<button type="button" data-min="${m}" aria-pressed="${m === candle.minutes}">${t}</button>`))}</div>
          <button type="button" class="cr-pick" aria-label="Pick up the matchbox">${MATCHBOX}<span>Pick up the matchbox</span></button>`}
        <div class="cr-foot"><button type="button" class="cr-mute" aria-pressed="${muted}">${muted ? 'Sound off' : 'Sound on'}</button><button type="button" class="cr-away">Put the candle away</button></div>
        <p class="cr-about"></p>
        <section class="deckshop" aria-label="Shop"></section>
      </div>`;
    const describe = () => {
      sheet.querySelector('.cr-kind').textContent = KINDS[candle.kind][0];
      sheet.querySelector('.cr-about').textContent = KINDS[candle.kind][1];
    };
    describe();
    renderDeckShop(sheet.querySelector('.deckshop'), 'intention-candle');
    document.body.appendChild(sheet);
    if (rite) {
      sheet.querySelector('.cr-time')?.classList.add('is-words');
      sheet.querySelector('.cr-line').textContent = candle.lit ? 'Your ritual candle is lit.' : spent(candle) ? `It burned down to the ${rite.name} Moon.` : `Once lit, it burns until the exact ${rite.name} Moon. You can put it out and light it again.`;
    } else sheet.querySelector('.cr-line').textContent = candle.lit ? (intention || 'Your candle is lit.') : 'Hold your intention in mind.';
    const words = sheet.querySelector('.cr-words');
    if (words) { words.value = candle.words || ''; words.addEventListener('input', () => { candle.words = words.value.trim(); write(); }); }
    sheet.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      const mark = () => b.parentNode.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      if (b.dataset.min !== undefined) { candle.minutes = Number(b.dataset.min); mark(); write(); }
      if (b.dataset.kind) { candle.kind = b.dataset.kind; mark(); describe(); show(); }
      if (b.classList.contains('cr-handle')) sheet.classList.toggle('is-tall');
      if (b.classList.contains('cr-mute')) { muted = !muted; b.textContent = muted ? 'Sound off' : 'Sound on'; b.setAttribute('aria-pressed', String(muted)); }
      if (b.classList.contains('cr-close')) closeSheet();
      if (b.classList.contains('cr-snuff')) { snuff(); closeSheet(); }
      if (b.classList.contains('cr-away')) remove();
      if (b.classList.contains('cr-pick')) takeMatchbox();
    });
    if (candle.lit) tick();
  }

  // The matchbox comes up into your hand, like a deck does. Strike a match on it and the box drops away;
  // carry the flame to the wick and hold it until the candle catches. Let go too soon and the box comes
  // back. Tap anywhere else to put it away.
  let focus = null;
  function putBoxAway() { focus?.close(); }
  function takeMatchbox() {
    closeSheet(); putBoxAway();
    if (!candle || candle.lit) return;
    const el = document.createElement('div');
    el.className = 'cr-focus';
    el.innerHTML = `<p class="cr-hint" aria-live="polite">Swipe across the box to strike a match.</p>
      <button type="button" class="cr-held" aria-label="Matchbox. Swipe to strike, or press Enter to light the candle">${MATCHBOX}</button>`;
    document.body.appendChild(el);
    let outside = false; // the press began off the box: a drag that ends elsewhere is not a tap away
    const box = el.querySelector('.cr-held'), line = (text) => { el.querySelector('.cr-hint').textContent = text; };
    let from = null, match = null, at = null, held = 0, frame = 0, pid = null;
    const catching = () => {
      const w = candle && clientOf(flameZ(candle));
      return Boolean(match && at && w && Math.hypot(at.x - w.x, at.y - w.y) < 40);
    };
    const move = (x, y) => { at = { x, y }; match.style.left = `${x}px`; match.style.top = `${y}px`; };
    const lost = () => {
      if (!held) return;
      held = 0;
      if (candle && !candle.lit) fade(0, 350);
    };
    const watch = (now) => {
      if (!match) return;
      if (catching()) {
        if (!held) { held = now; cancelAnimationFrame(fading); line('Hold it there.'); }
        const k = (now - held) / CATCH_MS;
        candle.glow = Math.min(0.6, k * 0.6); // the wick takes the flame a little at a time
        if (k >= 1) { held = 0; close(); buzz(20); light(900); return; }
      } else if (held) { lost(); line('Not yet. Hold the flame on the wick.'); }
      frame = requestAnimationFrame(watch);
    };
    const drop = () => { cancelAnimationFrame(frame); lost(); match?.remove(); match = null; from = null; at = null; pid = null; };
    const strike = (x, y) => {
      scratch(); buzz(25);
      match = document.createElement('div');
      match.className = 'cr-match';
      match.innerHTML = '<i></i>';
      document.body.appendChild(match);
      el.classList.add('is-struck');
      line('Carry the flame to the wick and hold it there.');
      move(x, y);
      frame = requestAnimationFrame(watch);
    };
    const onMove = (e) => {
      if (!from || e.pointerId !== pid) return;
      if (!match && Math.hypot(e.clientX - from.x, e.clientY - from.y) > 45) strike(e.clientX, e.clientY - 44);
      else if (match) move(e.clientX, e.clientY - 44);
    };
    const onUp = (e) => {
      if (!from || e.pointerId !== pid) return;
      const struck = Boolean(match);
      drop();
      el.classList.remove('is-struck'); // the box pops back for another try
      line(struck ? 'It went out. Strike another.' : 'Swipe across the box to strike a match.');
    };
    function close() {
      drop();
      removeEventListener('pointermove', onMove); removeEventListener('pointerup', onUp); removeEventListener('pointercancel', onUp);
      el.remove(); focus = null;
    }
    box.addEventListener('pointerdown', (e) => { from = { x: e.clientX, y: e.clientY }; pid = e.pointerId; });
    box.addEventListener('click', (e) => { if (e.detail === 0) { close(); light(); } }); // keyboard
    el.addEventListener('pointerdown', (e) => { outside = !e.target.closest('.cr-held'); if (outside) { e.preventDefault(); e.stopPropagation(); el.classList.add('is-leaving'); } });
    el.addEventListener('click', (e) => { if (outside && !e.target.closest('.cr-held')) close(); });
    addEventListener('pointermove', onMove); addEventListener('pointerup', onUp); addEventListener('pointercancel', onUp);
    focus = { close };
    box.focus({ preventScroll: true });
  }

  // Tap opens the sheet; press and drag moves the candle, and it goes back in the drawer the way a deck does.
  window.addEventListener('pointerdown', (e) => {
    if (e.target !== canvas || !e.isPrimary || !hit(e.clientX, e.clientY)) return;
    e.stopImmediatePropagation(); e.preventDefault();
    const pt = renderer.screenToTable(e.clientX, e.clientY, 0);
    press = { pid: e.pointerId, sx: e.clientX, sy: e.clientY, ox: pt.x - candle.x, oy: pt.y - candle.y, moving: false };
  }, true);
  window.addEventListener('pointermove', (e) => {
    if (!press || e.pointerId !== press.pid) return;
    e.stopImmediatePropagation();
    if (!press.moving && Math.hypot(e.clientX - press.sx, e.clientY - press.sy) < 10) return;
    press.moving = true;
    const pt = renderer.screenToTable(e.clientX, e.clientY, 0);
    if (!pt) return;
    candle.x = pt.x - press.ox; candle.y = pt.y - press.oy; candle.lift = 0.25;
    renderer.setCandle(candle);
    drawer?.()?.updatePutAwayDropZone(true, e.clientY, toolId());
  }, true);
  const up = (e) => {
    if (!press || e.pointerId !== press.pid) return;
    e.stopImmediatePropagation();
    const moved = press.moving; press = null;
    if (!moved) { if (e.type === 'pointerup') open(); return; }
    candle.lift = 0;
    const away = drawer?.()?.finishPutAwayDrag(e.clientY, { cancelled: e.type === 'pointercancel', toolId: toolId() });
    if (away) remove(); else show();
  };
  window.addEventListener('pointerup', up, true);
  window.addEventListener('pointercancel', up, true);
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeSheet(); putBoxAway(); } });

  if (candle) { show(); if (candle.lit) run(); }
  return {
    // Take it out of the drawer: stand it at (x, y) unless it is already on the table.
    place(x, y, kind = 'Release', quiet = false) {
      const fresh = !candle;
      if (fresh) candle = { x, y, lit: false, endsAt: 0, minutes: 10, kind, words: '' };
      else if (candle.kind !== kind) { if (candle.lit) snuff(); candle.kind = kind; candle.words = ''; delete candle.rite; }
      show();
      // A taper is tall: bring it toward the reader until its flame clears the top bar.
      const top = (document.querySelector('.sitebar')?.getBoundingClientRect().bottom || 0) + 12;
      for (let i = 0; fresh && i < 16 && clientOf(CANDLE.h + 0.9)?.y < top; i++) { candle.y -= 0.2; show(); }
      if (!quiet) open();
    },
    remove, open, light,
    // The paper is still to be burned: the candle does not go out under it.
    hold() {
      if (!candle?.rite || !candle.lit || candle.endsAt - Date.now() > 60e3) return;
      candle.height = heightOf(candle); candle.litAt = Date.now(); candle.endsAt = endFor(0); write();
    },
    // Joins a Moon ritual: from now on it burns by the Moon and not by minutes. Only an unlit candle can.
    dedicate(rite) { if (candle && !candle.lit && (!candle.rite || candle.rite.id !== rite.id)) { candle.rite = rite; candle.height = 1; show(); } },
    slideTo(x, y) { if (candle && !press) { candle.x = x; candle.y = y; renderer.setCandle(candle); } },
    save: () => write(),
    onChange(fn) { changed = fn; },
    get state() { return candle; },
  };
}
