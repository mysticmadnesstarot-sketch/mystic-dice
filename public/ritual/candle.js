// Intention candle: it stands on the cloth beside the deck. Tap it, strike a match, carry the flame to the wick.
// MMTC's own practice, not a historical custom. The intention stays on this device.
import { CANDLE } from '../cards/render/candle-prop.js?v=2';
import { renderDeckShop } from '../cards/data/shop.js?v=65';
// The two intentions we pour, described as the shop listing describes them. Our "Balance" set is one of each.
const KINDS = {
  Release: ['Rose petals · white to charcoal', 'For clearing negative energy. Our Release taper is white fading to charcoal, infused with crushed rose petals.'],
  Clarity: ['Cornflower · white to soft blue', 'For focus and communication. Our Clarity taper is white fading to soft blue, infused with cornflower petals.'],
};
const KEY = 'mm_candle_v1';

export function initTableCandle({ renderer, drawer }) {
  let changed = null;
  const canvas = renderer.canvas;
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch (_) { return null; } };
  const write = () => { try { candle ? localStorage.setItem(KEY, JSON.stringify(candle)) : localStorage.removeItem(KEY); } catch (_) {} };
  let candle = read(); // { x, y, lit, endsAt, minutes, kind, words }
  let sheet = null, muted = false, audio = null, timer = 0, press = null;
  if (candle && !KINDS[candle.kind]) candle.kind = 'Release';
  if (candle && candle.lit && candle.endsAt && candle.endsAt <= Date.now()) candle.lit = false;

  const css = document.createElement('link');
  css.rel = 'stylesheet'; css.href = new URL('./candle.css?v=3', import.meta.url);
  document.head.appendChild(css);

  const show = () => { renderer.setCandle(candle); write(); changed?.(); };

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
    const a = clientOf(0), b = clientOf(CANDLE.h + 0.5), e = clientOf(0) && renderer.projectWorldToScreen(candle.x + CANDLE.r, candle.y, 0);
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
    if (!left) { chime(); snuff(); open(); sheet.querySelector('.cr-line').textContent = 'Your time is complete.'; }
  }
  const run = () => { clearInterval(timer); timer = setInterval(tick, 500); tick(); };

  function light() {
    if (!candle || candle.lit) return;
    candle.lit = true;
    candle.endsAt = candle.minutes ? Date.now() + candle.minutes * 60000 : 0;
    buzz(15); closeSheet(); show(); run();
    window.mmTrack?.('ritual', 'candle');
  }
  function snuff() {
    if (!candle) return;
    candle.lit = false; candle.endsAt = 0;
    clearInterval(timer); timer = 0; show();
  }
  function remove() { closeSheet(); clearInterval(timer); candle = null; show(); }

  function closeSheet() { sheet?.remove(); sheet = null; }
  function open() {
    closeSheet();
    if (!candle) return;
    sheet = document.createElement('div');
    sheet.className = 'candle-sheet';
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-label', 'Intention candle');
    const intention = candle.words || `${candle.kind}.`;
    const chips = (items) => items.join('');
    sheet.innerHTML = `
      <div class="cr-top"><button type="button" class="cr-handle" aria-label="Expand or collapse"></button>
        <div class="cr-head"><h2 class="cr-title">Intention Candle</h2><button type="button" class="cr-close" aria-label="Close">×</button></div>
        <p class="cr-kind"></p></div>
      <div class="cr-body">
        <p class="cr-line" aria-live="polite"></p>
        ${candle.lit ? `
          <p class="cr-time"></p>
          <button type="button" class="cr-pill cr-snuff">Snuff the candle</button>` : `
          <div class="cr-chips" role="group" aria-label="Intention">${chips(Object.keys(KINDS).map((n) => `<button type="button" data-kind="${n}" aria-pressed="${candle.kind === n}">${n}</button>`))}</div>
          <input class="cr-words" maxlength="80" placeholder="In your words (optional)" aria-label="Your intention, in your words">
          <div class="cr-chips" role="group" aria-label="How long">${chips([[5, '5 min'], [10, '10 min'], [20, '20 min'], [0, 'No timer']].map(([m, t]) => `<button type="button" data-min="${m}" aria-pressed="${m === candle.minutes}">${t}</button>`))}</div>
          <button type="button" class="cr-box" aria-label="Strike a match: swipe up toward the candle, or tap"><span>Swipe up to strike a match</span></button>`}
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
    sheet.querySelector('.cr-line').textContent = candle.lit ? (intention || 'Your candle is lit.') : 'Hold your intention in mind.';
    const words = sheet.querySelector('.cr-words');
    if (words) { words.value = candle.words || ''; words.addEventListener('input', () => { candle.words = words.value.trim(); write(); }); }
    sheet.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      const mark = () => b.parentNode.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      if (b.dataset.min !== undefined) { candle.minutes = Number(b.dataset.min); mark(); write(); }
      if (b.dataset.kind) { candle.kind = b.dataset.kind; mark(); describe(); write(); }
      if (b.classList.contains('cr-handle')) sheet.classList.toggle('is-tall');
      if (b.classList.contains('cr-mute')) { muted = !muted; b.textContent = muted ? 'Sound off' : 'Sound on'; b.setAttribute('aria-pressed', String(muted)); }
      if (b.classList.contains('cr-close')) closeSheet();
      if (b.classList.contains('cr-snuff')) { snuff(); closeSheet(); }
      if (b.classList.contains('cr-away')) remove();
      if (b.classList.contains('cr-box') && e.detail === 0) light(); // keyboard
    });
    const box = sheet.querySelector('.cr-box');
    if (box) matchbox(box);
    if (candle.lit) tick();
  }

  // The match follows the finger up onto the table; touching the wick lights it.
  function matchbox(box) {
    let from = null, match = null;
    const move = (x, y) => {
      match.style.left = `${x}px`; match.style.top = `${y}px`;
      const w = clientOf(CANDLE.h + 0.12);
      if (w && Math.hypot(x - w.x, y - w.y) < 36) { end(); light(); }
    };
    const end = () => { match?.remove(); match = null; from = null; };
    const strike = (x, y) => {
      scratch(); buzz(25);
      match = document.createElement('div');
      match.className = 'cr-match';
      match.innerHTML = '<i></i>';
      document.body.appendChild(match);
      sheet.querySelector('.cr-line').textContent = 'Carry the flame to the wick.';
      move(x, y);
    };
    box.addEventListener('pointerdown', (e) => { from = { x: e.clientX, y: e.clientY }; box.setPointerCapture?.(e.pointerId); });
    box.addEventListener('pointermove', (e) => {
      if (!from) return;
      if (!match && Math.hypot(e.clientX - from.x, e.clientY - from.y) > 30) strike(e.clientX, e.clientY - 44);
      else if (match) move(e.clientX, e.clientY - 44);
    });
    box.addEventListener('pointerup', (e) => {
      // A plain tap strikes and lights in one go, for anyone who would rather not drag
      if (from && !match && Math.hypot(e.clientX - from.x, e.clientY - from.y) < 8) { scratch(); from = null; light(); return; }
      end();
    });
    box.addEventListener('pointercancel', end);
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
    drawer?.()?.updatePutAwayDropZone(true, e.clientY, 'intention-candle');
  }, true);
  const up = (e) => {
    if (!press || e.pointerId !== press.pid) return;
    e.stopImmediatePropagation();
    const moved = press.moving; press = null;
    if (!moved) { if (e.type === 'pointerup') open(); return; }
    candle.lift = 0;
    const away = drawer?.()?.finishPutAwayDrag(e.clientY, { cancelled: e.type === 'pointercancel', toolId: 'intention-candle' });
    if (away) remove(); else show();
  };
  window.addEventListener('pointerup', up, true);
  window.addEventListener('pointercancel', up, true);
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheet(); });

  if (candle) { show(); if (candle.lit) run(); }
  return {
    // Take it out of the drawer: stand it at (x, y) unless it is already on the table.
    place(x, y) {
      const fresh = !candle;
      if (fresh) candle = { x, y, lit: false, endsAt: 0, minutes: 10, kind: 'Release', words: '' };
      show();
      // A taper is tall: bring it toward the reader until its flame clears the top bar.
      const top = (document.querySelector('.sitebar')?.getBoundingClientRect().bottom || 0) + 12;
      for (let i = 0; fresh && i < 16 && clientOf(CANDLE.h + 0.9)?.y < top; i++) { candle.y -= 0.2; show(); }
      open();
    },
    remove,
    onChange(fn) { changed = fn; },
    get state() { return candle; },
  };
}
