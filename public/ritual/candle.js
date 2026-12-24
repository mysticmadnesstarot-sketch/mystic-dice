// Intention candle: set an intention, strike a match, carry the flame to the wick, sit for a while.
// MMTC's own practice, not a historical custom. Everything stays on this device.
let root = null;
export function openCandle() {
  if (root) return;
  if (!document.querySelector('link[data-candle]')) {
    const l = document.createElement('link');
    l.rel = 'stylesheet'; l.href = new URL('./candle.css?v=1', import.meta.url); l.dataset.candle = '1';
    document.head.appendChild(l);
  }
  const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  root = document.createElement('div');
  root.className = 'candle-room';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-label', 'Intention candle');
  root.innerHTML = `
    <button type="button" class="cr-close" aria-label="Back to the table">×</button>
    <button type="button" class="cr-mute" aria-pressed="false">Sound on</button>
    <p class="cr-line" aria-live="polite">Hold your intention in mind.</p>
    <div class="cr-scene">
      <div class="cr-glow"></div>
      <div class="cr-candle"><button type="button" class="cr-wick" aria-label="Light the wick"></button><i class="cr-flame"></i></div>
      <div class="cr-match" hidden><i class="cr-flame"></i></div>
    </div>
    <div class="cr-panel">
      <div class="cr-setup">
        <div class="cr-chips" role="group" aria-label="Intention">
          ${['Release', 'Clarity', 'Balance'].map((n) => `<button type="button" data-kind="${n}">${n}</button>`).join('')}
        </div>
        <input class="cr-words" maxlength="80" placeholder="In your words (optional)" aria-label="Your intention, in your words">
        <div class="cr-chips" role="group" aria-label="How long">
          ${[[5, '5 min'], [10, '10 min'], [20, '20 min'], [0, 'No timer']].map(([m, t]) => `<button type="button" data-min="${m}" aria-pressed="${m === 10}">${t}</button>`).join('')}
        </div>
        <button type="button" class="cr-box" aria-label="Strike a match: swipe across the box, or tap it"><span>Swipe to strike</span></button>
      </div>
      <div class="cr-burning" hidden>
        <p class="cr-time"></p>
        <button type="button" class="cr-snuff">Snuff the candle</button>
      </div>
    </div>`;
  document.body.appendChild(root);
  const $ = (s) => root.querySelector(s);
  const scene = $('.cr-scene'), match = $('.cr-match'), line = $('.cr-line'), box = $('.cr-box');
  let minutes = 10, muted = false, audio = null, timer = 0, endsAt = 0, lock = null, kind = '';

  // Small synthesized sounds, so there is nothing to download.
  const ctx = () => { if (muted) return null; try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); return audio; } catch (_) { return null; } };
  function scratch() {
    const a = ctx(); if (!a) return;
    const n = Math.floor(a.sampleRate * .5), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (i < n * .18 ? .8 : .35 * (1 - i / n));
    const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = .7; g.gain.value = .35;
    src.buffer = buf; src.connect(f).connect(g).connect(a.destination); src.start();
  }
  function chime() {
    const a = ctx(); if (!a) return;
    [528, 792, 1056].forEach((hz, i) => {
      const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + i * .03;
      o.frequency.value = hz; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.12 / (i + 1), t + .02);
      g.gain.exponentialRampToValueAtTime(.0001, t + 4);
      o.connect(g).connect(a.destination); o.start(t); o.stop(t + 4.2);
    });
  }
  const buzz = (ms) => { try { navigator.vibrate?.(ms); } catch (_) {} };

  const moveMatch = (x, y) => {
    const r = scene.getBoundingClientRect();
    match.style.left = `${x - r.left}px`; match.style.top = `${y - r.top}px`;
    const w = $('.cr-wick').getBoundingClientRect();
    // the flame sits at the pointer
    if (Math.hypot(x - (w.left + w.width / 2), y - (w.top + w.height / 2)) < 34) light();
  };
  function strike(x, y) {
    if (!match.hidden || root.classList.contains('is-lit')) return;
    scratch(); buzz(25);
    match.hidden = false;
    const r = scene.getBoundingClientRect();
    moveMatch(x ?? r.left + r.width * .72, Math.min(y ?? r.bottom - 40, r.bottom - 20));
    line.textContent = 'Carry the flame to the wick, or tap the wick.';
  }
  function light() {
    if (root.classList.contains('is-lit') || match.hidden) return;
    root.classList.add('is-lit'); match.hidden = true; buzz(15);
    $('.cr-setup').hidden = true; $('.cr-burning').hidden = false;
    const words = $('.cr-words').value.trim();
    line.textContent = words || (kind ? `${kind}.` : 'Your candle is lit.');
    endsAt = minutes ? Date.now() + minutes * 60000 : 0;
    tick(); timer = setInterval(tick, 500);
    navigator.wakeLock?.request('screen').then((l) => { lock = l; }).catch(() => {});
    window.mmTrack?.('ritual', 'candle');
  }
  function tick() {
    if (!endsAt) { $('.cr-time').textContent = 'Stay as long as you like.'; return; }
    const left = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
    $('.cr-time').textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
    if (!left) { chime(); snuff('Your time is complete.'); }
  }
  function snuff(message) {
    clearInterval(timer); timer = 0;
    lock?.release().catch(() => {}); lock = null;
    root.classList.remove('is-lit'); root.classList.add('is-smoking');
    line.textContent = message || 'The flame is out.';
    $('.cr-burning').hidden = true; $('.cr-setup').hidden = false;
    setTimeout(() => root?.classList.remove('is-smoking'), 2600);
  }

  root.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.min !== undefined) { minutes = Number(b.dataset.min); b.parentNode.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); }
    if (b.dataset.kind) { kind = kind === b.dataset.kind ? '' : b.dataset.kind; b.parentNode.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.kind === kind))); }
    if (b.classList.contains('cr-mute')) { muted = !muted; b.setAttribute('aria-pressed', String(muted)); b.textContent = muted ? 'Sound off' : 'Sound on'; }
    if (b.classList.contains('cr-close')) close();
    if (b.classList.contains('cr-snuff')) snuff();
    if (b.classList.contains('cr-wick')) light();
    if (b === box && e.detail === 0) strike(); // keyboard
  });
  let from = null;
  box.addEventListener('pointerdown', (e) => { from = { x: e.clientX, y: e.clientY }; box.setPointerCapture?.(e.pointerId); });
  box.addEventListener('pointermove', (e) => {
    if (from && match.hidden && Math.abs(e.clientX - from.x) > 40) strike(e.clientX, e.clientY);
    else if (from && !match.hidden) moveMatch(e.clientX, e.clientY - 60);
  });
  box.addEventListener('pointerup', (e) => { if (from && match.hidden && Math.abs(e.clientX - from.x) < 8) strike(); from = null; });
  scene.addEventListener('pointerdown', (e) => { if (!match.hidden) moveMatch(e.clientX, e.clientY); });
  scene.addEventListener('pointermove', (e) => { if (!match.hidden && e.buttons) moveMatch(e.clientX, e.clientY); });
  const onKey = (e) => { if (e.key === 'Escape') close(); e.stopPropagation(); };
  root.addEventListener('keydown', onKey);
  if (still) root.classList.add('is-still');
  function close() {
    clearInterval(timer); lock?.release().catch(() => {}); audio?.close().catch(() => {});
    root.remove(); root = null;
  }
  $('.cr-close').focus();
}
