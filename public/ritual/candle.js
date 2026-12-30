// Intention candle: it stands on the cloth beside the deck. Tap it, strike a match, carry the flame to the wick.
// MMTC's own practice, not a historical custom. The intention stays on this device.
import { CANDLE, flameZ } from '../cards/render/candle-prop.js?v=7';
import { heightOf, endFor, spent, wake, leftWords } from './burn.js?v=2';
import { renderDeckShop } from '../cards/data/shop.js?v=66';
// The two intentions we pour. The steps are the ones on the card that comes with each candle.
const steps = (prepare, focus, say, activity, often, use) => [
  ['Prepare', prepare], ['Set intention', focus], ['Light and affirm', `“${say}”`], ['Ritual activity', activity],
  ['Dedicate', `Use regularly, not necessarily in one go. Let dedication to your intent guide the ${often}.`],
  ['Close', 'Safely extinguish the candle. It can be relit to strengthen or revisit your intention.'], ['Use', use]];
const KINDS = {
  Release: {
    title: 'Energy Release Candle', look: 'Rose petals · white to charcoal', ask: 'What are you letting go of?', say: 'I release what no longer serves me.',
    steps: steps('Find a quiet space. Clear your mind and ground yourself.', 'Focus on releasing what no longer serves you.', 'I release what no longer serves me.',
      'While lit, dedicate time through meditation, writing, cleaning, dancing, or a physical activity that symbolizes letting go.', 'frequency and duration',
      'Ideal when seeking emotional clarity or purging negative energies.'),
    about: 'Our Release taper is white fading to charcoal, infused with crushed rose petals.',
  },
  Clarity: {
    title: 'Clarity & Communication Candle', look: 'Cornflower · white to soft blue', ask: 'What do you want to see clearly?', say: 'I open myself to clarity.',
    steps: steps('Find a quiet space. Clear your mind.', 'Focus on clarity and open communication.', 'I open myself to clarity.',
      'While lit, dedicate time through meditation, cleaning, dancing, or any activity that channels your intent.', 'duration',
      'To clear your mind and set your thoughts in order, enhancing clarity in thought and communication.'),
    about: 'Our Clarity taper is white fading to soft blue, infused with cornflower petals.',
  },
};
// How the end of your time sounds: [name, strikes]; a strike is [start, pitch, seconds, [[ratio, loudness, wobble]]]
const BELL = [[1, 1, 0], [2.76, .45, 0], [5.4, .18, 0]], BOWL = [[1, 1, .9], [2.71, .5, 1.4], [5.15, .16, 2]];
const BELLS = {
  bell: ['Bell', [[0, 784, 4, BELL]]],
  bowl: ['Singing bowl', [[0, 196, 9, BOWL]]],
  chimes: ['Chimes', [[0, 1047, 3, BELL], [.28, 1319, 3, BELL], [.56, 1568, 3.6, BELL]]],
  off: ['Silent', []],
};
const BELL_KEY = 'mm_candle_bell_v1';
// The strip remembers: every match you strike leaves its scrape, [x, y, length, slope] as shares of the strip.
const SCRAPE_KEY = 'mm_match_scrapes_v1', WORN = [[.16, .34, .3, -.05], [.38, .62, .38, .03], [.58, .28, .26, -.03], [.3, .8, .22, .04]];
const readScrapes = () => { try { const v = JSON.parse(localStorage.getItem(SCRAPE_KEY)); return Array.isArray(v) ? v.filter((m) => Array.isArray(m) && m.length === 4 && m.every(Number.isFinite)).slice(-14) : []; } catch (_) { return []; } };
const scrapes = () => [...WORN, ...readScrapes()].map(([x, y, l, q], i) => {
  const at = (dx, dy) => `${((x + dx) * 400).toFixed(1)} ${(y * 64 + dx * q * 400 + dy).toFixed(1)}`;
  return `<path d="M${at(0, 0)}Q${at(l / 2, i % 2 ? 1.6 : -1.6)} ${at(l, 0)}" stroke-width="${2.2 + (i % 3) * .7}"/><path d="M${at(l * .08, 2.6)}L${at(l * .9, 2.2)}" stroke-width=".8"/>`;
}).join('');
const KEY = 'mm_candle_v1';
const CATCH_MS = 1500; // how long the match has to stay on the wick

export function initTableCandle({ renderer, drawer }) {
  let changed = null;
  const canvas = renderer.canvas;
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch (_) { return null; } };
  const write = () => { try { candle ? localStorage.setItem(KEY, JSON.stringify({ ...candle, glow: undefined })) : localStorage.removeItem(KEY); } catch (_) {} };
  let candle = read(); // { x, y, lit, endsAt, minutes, kind, words }
  let sheet = null, tall = false, audio = null, timer = 0, press = null;
  let bell = 'bell';
  try { const b = localStorage.getItem(BELL_KEY); if (BELLS[b]) bell = b; } catch (_) {}
  if (candle && !KINDS[candle.kind]) candle.kind = 'Release';
  candle = wake(candle);
  if (!candle) write();

  const css = document.createElement('link');
  css.rel = 'stylesheet'; css.href = new URL('./candle.css?v=8', import.meta.url);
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
  const actx = () => { if (bell === 'off') return null; try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); return audio; } catch (_) { return null; } };
  function scratch() {
    const a = actx(); if (!a) return;
    // the head drags over the grit, catches, and settles into a small hiss
    const rate = a.sampleRate, n = Math.floor(rate * 1.5), buf = a.createBuffer(1, n, rate), d = buf.getChannelData(0);
    let low = 0, grit = 0;
    for (let i = 0; i < n; i++) {
      const t = i / rate, white = Math.random() * 2 - 1;
      if (Math.random() < .004) grit = .5 + Math.random() * .7;
      grit *= .9975; low += (white - low) * .09;
      const drag = t < .17 ? Math.min(1, t / .02) * (.28 + grit) * (.7 + .3 * Math.sin(t * 430)) : 0;
      const flare = t > .14 ? Math.min(1, (t - .14) / .05) * Math.exp(-(t - .14) * 5.5) : 0;
      d[i] = white * drag * .55 + low * flare * 2.6 + white * flare * .22 + (t > .3 && Math.random() < .0006 ? white * .5 * (1.5 - t) : 0);
    }
    const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    f.type = 'highpass'; f.frequency.value = 240; g.gain.value = .5;
    src.buffer = buf; src.connect(f).connect(g).connect(a.destination); src.start();
  }
  function ring() {
    const a = actx(); if (!a) return;
    for (const [at, hz, secs, parts] of BELLS[bell][1]) for (const [ratio, loud, wobble] of parts) for (const off of wobble ? [0, wobble] : [0]) {
      const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + .02 + at, len = secs / Math.sqrt(ratio);
      o.frequency.value = hz * ratio + off;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.16 * loud / (wobble ? 2 : 1), t + (wobble ? .06 : .008));
      g.gain.exponentialRampToValueAtTime(.0001, t + len);
      o.connect(g).connect(a.destination); o.start(t); o.stop(t + len + .1);
    }
  }
  function puff() {
    const a = actx(); if (!a) return;
    const rate = a.sampleRate, n = Math.floor(rate * 0.24), buf = a.createBuffer(1, n, rate), d = buf.getChannelData(0);
    let lp = 0;
    for (let i = 0; i < n; i++) {
      const t = i / rate, white = Math.random() * 2 - 1;
      lp += (white - lp) * 0.16;
      const env = Math.min(1, t / 0.025) * Math.exp(-t * 14);
      d[i] = lp * env * 0.45;
    }
    const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    f.type = 'bandpass'; f.frequency.value = 520; f.Q.value = 0.8; g.gain.value = 0.42;
    src.buffer = buf; src.connect(f).connect(g).connect(a.destination); src.start();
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
    if (!left) { ring(); snuff(); open('Your time is complete.'); }
  }
  const burning = () => `Burning until the ${candle.rite.name} Moon, about ${leftWords(candle.endsAt - Date.now())} from now.`;
  const run = () => { clearInterval(timer); timer = setInterval(tick, 500); tick(); };

  function light(ms = 1800) {
    if (!candle || candle.lit || spent(candle)) return;
    fade(1, ms);
    candle.lit = true;
    // A candle burnt to its stub by a timer is swapped for a fresh one
    if (!candle.rite && heightOf(candle) <= 0.001) candle.height = 1;
    candle.litAt = Date.now();
    candle.endsAt = candle.minutes ? candle.litAt + candle.minutes * 60000 : 0;
    if (candle.rite) candle.endsAt = endFor(candle.rite.peak);
    buzz(15); closeSheet(); show(); run();
    window.mmTrack?.('ritual', 'candle');
  }
  function snuff() {
    if (!candle) return;
    fade(0, 1600);
    if (candle.lit) dispatchEvent(new CustomEvent('mm:candle-out', { detail: { x: candle.x, y: candle.y, z: flameZ(candle) } }));
    const left = heightOf(candle); candle.height = left; // what has burnt stays burnt
    if (candle.rite) candle.rite.peak = Math.max(candle.rite.peak, left ? 0 : candle.endsAt);
    candle.lit = false; candle.endsAt = 0;
    clearInterval(timer); timer = 0; show();
  }
  function remove() { dropMatch(); cancelShake(); closeSheet(); clearInterval(timer); candle = null; show(); }

  // A fresh candle stands up before anyone reaches for it, never at the moment the flame arrives.
  // A Moon candle keeps what it has burned: it is one candle until that Moon.
  function renew(below = 1) {
    if (!candle || candle.lit || candle.rite || heightOf(candle) >= below) return;
    candle.height = 1; show();
  }

  // Each pour has its own place in the drawer.
  const toolId = () => (candle?.kind === 'Clarity' ? 'candle-clarity' : 'intention-candle');

  function closeSheet() { dropMatch(); if (sheet) lookBack(); sheet?.remove(); sheet = null; }
  // While its card is open the whole candle stands in what the card leaves in view, foot to flame.
  let looking = null;
  function lookAtCandle() {
    const cam = renderer.camera;
    if (!candle || !sheet || !cam) return;
    const r = renderer.canvas.getBoundingClientRect(), top = Math.max(r.top, document.querySelector('.sitebar')?.getBoundingClientRect().bottom || 0) + 16;
    // offsetTop: where the card will come to rest, not where it is while it slides in
    const under = Math.max(top + 150, sheet.offsetTop - 14), cx = r.left + r.width / 2, cy = (top + under) / 2;
    const tip = flameZ(candle) + 0.85, half = tip / 2;
    let { zoom, panX, panY } = cam;
    // Try the view out before moving to it: step back until foot and flame both fit, then centre them
    for (let i = 0; i < 9; i++) {
      renderer._applyCameraMatrix(zoom, panX, panY, 0, 0);
      const a = clientOf(0), b = clientOf(tip), mid = a && b && renderer.screenToTable((a.x + b.x) / 2, (a.y + b.y) / 2, half), at = renderer.screenToTable(cx, cy, half);
      if (!mid || !at) break;
      panX += mid.x - at.x; panY += mid.y - at.y;
      const fit = (under - top) / Math.max(1, Math.abs(a.y - b.y));
      if (fit < 1) zoom = Math.max(0.3, zoom * Math.max(0.6, fit));
    }
    renderer._applyCameraMatrix(cam.zoom, cam.panX, cam.panY, renderer.sim.handLift, renderer.sim.inspectLift);
    looking ||= { x: cam.targetPanX, y: cam.targetPanY, zoom: cam.targetZoom };
    cam.targetPanX = looking.toX = panX; cam.targetPanY = looking.toY = panY; cam.targetZoom = looking.toZoom = zoom;
  }
  function lookBack() {
    const cam = renderer.camera, was = looking;
    looking = null;
    if (was && cam.targetPanX === was.toX && cam.targetPanY === was.toY && cam.targetZoom === was.toZoom) { cam.targetPanX = was.x; cam.targetPanY = was.y; cam.targetZoom = was.zoom; } // unless they moved the view themselves
  }
  function setTall(on) {
    tall = on; if (!sheet) return;
    sheet.classList.toggle('is-tall', on);
    const top = sheet.querySelector('.cr-handle'), more = sheet.querySelector('.cr-more');
    top.setAttribute('aria-expanded', String(on)); more.inert = !on;
    if (!on) sheet.querySelector('.cr-body').scrollTop = 0;
  }
  // Folded, the card holds what you need to light the candle. Pull it up for the ritual, like a card's meaning.
  function open(note = '') {
    closeSheet();
    if (!candle) return;
    if (!note) renew(0.001); // picked up again after burning down
    const it = KINDS[candle.kind];
    sheet = document.createElement('div');
    sheet.className = 'candle-sheet';
    sheet.setAttribute('role', 'dialog');
    const rite = candle.rite;
    sheet.setAttribute('aria-label', it.title);
    const chips = (label, items) => `<div class="cr-chips" role="group" aria-label="${label}">${items.map(([k, v, t, on]) => `<button type="button" data-${k}="${v}" aria-pressed="${on}">${t}</button>`).join('')}</div>`;
    sheet.innerHTML = `
      <button type="button" class="cr-handle" aria-expanded="false" aria-label="${it.title}. Show or hide the ritual">
        <span class="cr-head"><span class="cr-title">${it.title}</span><svg class="cr-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 15l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
        <span class="cr-kind">${it.look}</span></button>
      <div class="cr-body">
        <p class="cr-line" aria-live="polite"></p>
        ${rite && spent(candle) ? '' : candle.lit ? `
          <p class="cr-time"></p>
          <button type="button" class="cr-pill cr-snuff">Snuff the candle</button>` : `
          ${rite ? '' : `<input class="cr-words" maxlength="80" enterkeyhint="done" placeholder="${it.ask}" aria-label="Your intention, in your words (optional)">
          ${chips('How long', [[5, '5 min'], [10, '10 min'], [20, '20 min'], [0, 'No timer']].map(([m, t]) => ['min', m, t, m === candle.minutes]))}
          <div class="cr-end"><p class="cr-label">When your time is up</p>
          ${chips('Sound when your time is up', Object.keys(BELLS).map((b) => ['bell', b, BELLS[b][0], b === bell]))}</div>`}
          <button type="button" class="cr-strip" aria-label="Striking strip. Swipe along it to strike a match, or press Enter to light the candle"><span class="cr-cover"><b>Swipe to strike a match</b></span><span class="cr-grit"><svg viewBox="0 0 400 64" preserveAspectRatio="none" aria-hidden="true">${scrapes()}</svg></span></button>`}
        <div class="cr-more"><div>
          <ol class="cr-steps">${it.steps.map(([a, b]) => `<li><strong>${a}</strong> ${b}</li>`).join('')}</ol>
          <p class="cr-creed">It’s your dedication and intent that activates the magic.</p>
          <p class="cr-about">${it.about}</p>
          <section class="deckshop" aria-label="Shop"></section>
          <div class="cr-foot"><button type="button" class="cr-away">Put the candle away</button><button type="button" class="cr-close">Close</button></div>
        </div></div>
      </div>`;
    renderDeckShop(sheet.querySelector('.deckshop'), 'intention-candle');
    document.body.appendChild(sheet);
    sheet.querySelector('.cr-line').textContent = note || (rite && !candle.lit ? spent(candle) ? `It burned down to the ${rite.name} Moon.` : `Once lit, it burns until the exact ${rite.name} Moon.` : candle.lit ? (!rite && candle.words) || it.say : '');
    if (rite) sheet.querySelector('.cr-time')?.classList.add('is-words');
    const words = sheet.querySelector('.cr-words'), timed = () => sheet.querySelector('.cr-end')?.classList.toggle('is-idle', !candle.minutes);
    if (words) {
      words.value = candle.words || '';
      words.addEventListener('input', () => { candle.words = words.value.trim(); write(); });
      words.addEventListener('keydown', (e) => { if (e.key === 'Enter') words.blur(); });
    }
    timed(); setTall(false);
    requestAnimationFrame(() => requestAnimationFrame(lookAtCandle));
    sheet.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      const mark = () => b.parentNode.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      if (b.dataset.min !== undefined) { candle.minutes = Number(b.dataset.min); mark(); timed(); renew(); write(); }
      if (b.dataset.bell) { bell = b.dataset.bell; mark(); try { localStorage.setItem(BELL_KEY, bell); } catch (_) {} ring(); }
      if (b.classList.contains('cr-handle') && !pulled) setTall(!tall);
      if (b.classList.contains('cr-close')) closeSheet();
      if (b.classList.contains('cr-snuff')) { snuff(); closeSheet(); }
      if (b.classList.contains('cr-away')) remove();
      if (b.classList.contains('cr-strip') && e.detail === 0) light(); // keyboard and screen readers
    });
    // Pull the top up for the ritual, down to fold it, down again to close
    let y0 = null, pulled = false;
    const top = sheet.querySelector('.cr-handle');
    top.addEventListener('pointerdown', (e) => { y0 = e.clientY; pulled = false; top.setPointerCapture?.(e.pointerId); });
    top.addEventListener('pointerup', (e) => {
      const dy = y0 === null ? 0 : e.clientY - y0; y0 = null;
      if (Math.abs(dy) < 24) return;
      pulled = true;
      if (dy < 0) setTall(true); else if (tall) setTall(false); else closeSheet();
    });
    top.addEventListener('pointercancel', () => { y0 = null; });
    const strip = sheet.querySelector('.cr-strip');
    if (strip) striker(strip);
    if (candle.lit) tick();
  }

  // Swipe along the strip and a match flares under your finger while the card drops out of the way. Carry the
  // flame to the wick and hold it until the candle catches. Once lit, the match releases itself, shakes out,
  // emits curling smoke from its charred tip, and fades away.
  let dropMatch = () => {};
  let cancelShake = () => {};
  function shakeOutMatch(matchEl, pos) {
    cancelShake();
    let timers = [];
    const alive = () => matchEl.isConnected;
    const stop = () => {
      timers.forEach(clearTimeout);
      timers = [];
      matchEl.remove();
      cancelShake = () => {};
    };
    cancelShake = stop;
    const reduced = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    const x = pos?.x ?? innerWidth / 2;
    const y = pos?.y ?? innerHeight / 2;
    matchEl.style.left = `${x}px`;
    matchEl.style.top = `${y}px`;
    // Clear spark nodes so they don't re-fire
    matchEl.querySelectorAll('u').forEach((u) => u.remove());
    if (reduced) {
      matchEl.classList.add('is-extinguished', 'is-charred', 'is-fading');
      timers.push(setTimeout(stop, 500));
      return;
    }
    // Pull slightly away from the newly lit wick and shake side-to-side on its own
    matchEl.classList.add('is-shaking');
    requestAnimationFrame(() => {
      if (!alive()) return;
      matchEl.style.transform = 'translate(34px, 28px)';
    });
    // Halfway through the shake: snuff flame, char the head, add curling smoke wisps
    timers.push(setTimeout(() => {
      if (!alive()) return;
      puff();
      matchEl.classList.add('is-extinguished', 'is-charred');
      for (let i = 0; i < 5; i++) {
        const wisp = document.createElement('span');
        wisp.className = 'cr-smoke';
        wisp.style.setProperty('--delay', `${i * 0.14}s`);
        wisp.style.setProperty('--drift', `${(i % 2 ? 1 : -1) * (10 + i * 5)}px`);
        matchEl.appendChild(wisp);
      }
    }, 260));
    // Fade the charred stick away smoothly while smoke finishes curling up
    timers.push(setTimeout(() => {
      if (!alive()) return;
      matchEl.classList.add('is-fading');
    }, 1050));
    timers.push(setTimeout(stop, 1950));
  }

  function striker(strip) {
    const label = strip.querySelector('b'), card = sheet;
    let from = null, match = null, hint = null, at = null, held = 0, frame = 0, pid = null;
    const say = (text) => { if (hint) hint.textContent = text; };
    const catching = () => {
      const w = candle && clientOf(flameZ(candle));
      return Boolean(match && at && w && Math.hypot(at.x - w.x, at.y - w.y) < 40);
    };
    const move = (x, y) => { at = { x, y }; match.style.left = `${x}px`; match.style.top = `${y}px`; };
    const lost = () => { if (!held) return; held = 0; if (candle && !candle.lit) fade(0, 350); };
    const releaseInputs = () => {
      cancelAnimationFrame(frame);
      hint?.remove(); hint = null;
      from = pid = null;
      card.classList.remove('is-struck');
      removeEventListener('pointermove', onMove); removeEventListener('pointerup', onUp); removeEventListener('pointercancel', onUp);
    };
    const watch = (now) => {
      if (!match) return;
      if (catching()) {
        if (!held) { held = now; cancelAnimationFrame(fading); say('Hold it there.'); }
        const k = (now - held) / CATCH_MS;
        candle.glow = Math.min(0.6, k * 0.6); // the wick takes the flame a little at a time
        if (k >= 1) {
          // Detach input & hand the live match element to shakeOutMatch BEFORE light() closes the sheet
          const liveMatch = match;
          const lastAt = at;
          match = null;
          at = null;
          held = 0;
          releaseInputs();
          buzz(20);
          shakeOutMatch(liveMatch, lastAt);
          light(900);
          return;
        }
      } else if (held) { lost(); say('Not yet. Hold the flame on the wick.'); }
      frame = requestAnimationFrame(watch);
    };
    const drop = () => {
      lost(); match?.remove(); match = null; at = null;
      releaseInputs();
    };
    const scrape = (x, y) => {
      const r = strip.querySelector('.cr-grit').getBoundingClientRect(), a = Math.min(from.x, x), len = Math.max(.08, Math.abs(x - from.x) / r.width);
      const row = Math.max(.12, Math.min(.88, (from.y - r.top) / r.height)), slope = x === from.x ? 0 : Math.max(-.12, Math.min(.12, (y - from.y) / (x - from.x) * .3));
      try { localStorage.setItem(SCRAPE_KEY, JSON.stringify([...readScrapes(), [(a - r.left) / r.width, row, len, slope].map((v) => Number(v.toFixed(3)))].slice(-14))); } catch (_) {}
      strip.querySelector('svg').innerHTML = scrapes();
    };
    const strike = (x, y) => {
      cancelShake();
      scrape(x, y + 44); scratch(); buzz(25);
      renew(0.001); // before the match gets to the wick
      match = document.createElement('div'); match.className = 'cr-match'; match.innerHTML = '<i></i><u></u><u></u><u></u><u></u><u></u>';
      hint = document.createElement('p'); hint.className = 'cr-hint'; hint.setAttribute('aria-live', 'polite');
      document.body.append(match, hint);
      card.classList.add('is-struck');
      say('Carry the flame to the wick and hold it there.');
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
      if (match) label.textContent = 'Hold the match a bit longer to light it.';
      drop();
    };
    strip.addEventListener('pointerdown', (e) => {
      if (from) return;
      document.activeElement?.blur?.();
      from = { x: e.clientX, y: e.clientY }; pid = e.pointerId;
      addEventListener('pointermove', onMove); addEventListener('pointerup', onUp); addEventListener('pointercancel', onUp);
    });
    strip.addEventListener('dragstart', (e) => e.preventDefault());
    dropMatch = drop;
  }

  // Tap opens the sheet; press and drag moves the candle, and it goes back in the drawer the way a deck does.
  window.addEventListener('pointerdown', (e) => {
    if (e.target !== canvas || !e.isPrimary) return;
    if (document.body.classList.contains('deck-up') || !hit(e.clientX, e.clientY)) { closeSheet(); return; } // touch the table and the card goes away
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
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheet() });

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
