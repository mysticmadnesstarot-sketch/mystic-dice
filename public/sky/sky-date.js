// Which day the brass sky instruments show. Days are 'YYYY-MM-DD' in the reader's own time zone.
// Today means this very moment; any other day is read at noon, so a step always moves the planets a full day.
export const FIRST_DAY = '1900-01-01', LAST_DAY = '2100-12-31';
export const MONTH_FLAPS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const pad = (n, size = 2) => String(n).padStart(size, '0');
export const dayKey = (date = new Date()) => `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const parts = (day) => day.split('-').map(Number);
const localDay = (day, hour) => { const [y, m, d] = parts(day); return new Date(y, m - 1, d, hour); };

export const inRange = (day) => /^\d{4}-\d\d-\d\d$/.test(day) && day >= FIRST_DAY && day <= LAST_DAY && dayKey(localDay(day, 12)) === day;
export const momentOf = (day, now = new Date()) => day === dayKey(now) ? now : localDay(day, 12);

/** Splits 'YYYY-MM-DD' into mechanical split-flap tokens: { month: 'MAY', day: '06', year: '2026' }. */
export function splitFlapParts(day) {
  const [y, m, d] = parts(day);
  return { month: MONTH_FLAPS[Math.max(0, Math.min(11, (m || 1) - 1))], day: pad(d || 1, 2), year: pad(y || 2000, 4) };
}

/** The day `n` days away, or null when that is past the ends of the range. */
export function stepDay(day, n) {
  const [y, m, d] = parts(day), next = new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
  return inRange(next) ? next : null;
}

/** Shifts 'YYYY-MM-DD' by integer `n` months, clamping day-of-month and staying within [FIRST_DAY, LAST_DAY]. */
export function stepMonth(day, n) {
  if (!n || !inRange(day)) return null;
  if (n < 0 && day <= FIRST_DAY) return null;
  if (n > 0 && day >= LAST_DAY) return null;
  const [y, m, d] = parts(day);
  const total = y * 12 + (m - 1) + n;
  const ny = Math.floor(total / 12);
  const nm = ((total % 12) + 12) % 12;
  const lastOfMonth = new Date(Date.UTC(ny, nm + 1, 0)).getUTCDate();
  const nd = Math.min(d, lastOfMonth);
  const next = `${pad(ny, 4)}-${pad(nm + 1, 2)}-${pad(nd, 2)}`;
  if (next < FIRST_DAY) return FIRST_DAY;
  if (next > LAST_DAY) return LAST_DAY;
  return next;
}

/** Shifts 'YYYY-MM-DD' by integer `n` years, clamping Feb 29 -> Feb 28 on non-leap years. */
export function stepYear(day, n) {
  if (!n) return null;
  return stepMonth(day, n * 12);
}

/** Respects Divinary's in-app Motion setting before falling back to OS prefers-reduced-motion. */
export function isReducedMotion() {
  if (typeof window === 'undefined') return false;
  if (window.__CARD_ENGINE__?.sim && typeof window.__CARD_ENGINE__.sim.reducedMotion === 'boolean') {
    return window.__CARD_ENGINE__.sim.reducedMotion;
  }
  return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}

export const longDay = (date) => date.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
export const shortDateTime = (date) => date.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

// ---- Shared session sky moment across Orrery, Lunar Volvelle, and Brass Astrolabe.
const MIN_MS = new Date(1900, 0, 1, 0, 0, 0).getTime();
const MAX_MS = new Date(2100, 11, 31, 23, 59, 59).getTime();
let sharedMoment = null; // null means "follow live now"
const momentListeners = new Set();

export const clampMoment = (date) => {
  const ms = Math.max(MIN_MS, Math.min(MAX_MS, date instanceof Date ? date.getTime() : Number(date)));
  return new Date(ms);
};

export function getSkyMoment() {
  return sharedMoment ? new Date(sharedMoment.getTime()) : new Date();
}

export function isLiveSkyMoment() {
  return sharedMoment === null;
}

export function setSkyMoment(date, source = 'unknown') {
  const next = clampMoment(date);
  sharedMoment = next;
  for (const fn of momentListeners) fn(new Date(next.getTime()), source, dayKey(next));
  return next;
}

export function resetSkyMoment(source = 'today') {
  sharedMoment = null;
  const now = new Date();
  for (const fn of momentListeners) fn(now, source, dayKey(now));
  return now;
}

export function onSkyMoment(fn) {
  momentListeners.add(fn);
  return () => momentListeners.delete(fn);
}

/** The first exact new and full Moon from the start of that day on, soonest first. */
export function nextMoons(A, day) {
  const from = localDay(day, 0);
  return [['new', 0], ['full', 180]]
    .map(([name, angle]) => ({ name, at: A.SearchMoonPhase(angle, from, 40)?.date }))
    .filter((m) => m.at).sort((a, b) => a.at - b.at);
}

// ---- Quiet mechanical split-flap click audio (browser-only, respects mute & reduced motion).
let flapCtx = null;
let lastFlapSoundAt = 0;
function playFlapTick(strength = 0.4) {
  if (typeof window === 'undefined' || isReducedMotion()) return;
  if (typeof document !== 'undefined' && document.getElementById('btn-sound')?.getAttribute('aria-pressed') === 'false') return;
  const now = performance.now();
  if (now - lastFlapSoundAt < 58) return;
  lastFlapSoundAt = now;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!flapCtx) flapCtx = new Ctx();
    if (flapCtx.state === 'suspended') flapCtx.resume().catch(() => {});
    if (flapCtx.state !== 'running') return;
    const t = flapCtx.currentTime;
    const gainVal = 0.022 * Math.max(0.1, Math.min(1, strength));

    const click = flapCtx.createOscillator();
    const clickGain = flapCtx.createGain();
    click.type = 'triangle';
    click.frequency.setValueAtTime(520 + Math.random() * 90, t);
    click.frequency.exponentialRampToValueAtTime(140, t + 0.018);
    clickGain.gain.setValueAtTime(0.0001, t);
    clickGain.gain.linearRampToValueAtTime(gainVal, t + 0.002);
    clickGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.02);
    click.connect(clickGain);
    clickGain.connect(flapCtx.destination);
    click.start(t);
    click.stop(t + 0.022);

    const thump = flapCtx.createOscillator();
    const thumpGain = flapCtx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(190, t);
    thump.frequency.exponentialRampToValueAtTime(72, t + 0.024);
    thumpGain.gain.setValueAtTime(0.0001, t);
    thumpGain.gain.linearRampToValueAtTime(gainVal * 0.85, t + 0.003);
    thumpGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.026);
    thump.connect(thumpGain);
    thumpGain.connect(flapCtx.destination);
    thump.start(t);
    thump.stop(t + 0.028);
  } catch { /* silent fallback */ }
}

const unitMarkup = (name, val) => `
  <div class="sky-flap-unit is-${name}" data-unit="${name}" title="Drag up/down to scrub ${name}">
    <div class="sky-flap-card">
      <div class="sky-flap-half is-top-static"><span>${val}</span></div>
      <div class="sky-flap-half is-bottom-static"><span>${val}</span></div>
      <div class="sky-flap-half is-top-leaf" aria-hidden="true"><span>${val}</span></div>
      <div class="sky-flap-half is-bottom-leaf" aria-hidden="true"><span>${val}</span></div>
      <div class="sky-flap-seam" aria-hidden="true"></div>
      <div class="sky-flap-pin" aria-hidden="true"></div>
    </div>
  </div>`;

/**
 * Mechanical split-flap flip calendar at the top of the sky instruments (`MMM | DD | YYYY`).
 * Returns `{ set(day, opts), preview(dateOrDay), el }`.
 */
export function dateBar(host, onChange) {
  const initialDay = dayKey();
  const initial = splitFlapParts(initialDay);

  const bar = document.createElement('div');
  bar.className = 'sky-date';
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', 'Date shown');
  bar.innerHTML = `
    <div class="sky-flip-row">
      <div class="sky-flip-rig">
        <button type="button" class="sky-flip-wheel is-left" data-step="-1" aria-label="One day back" title="One day back (or drag up/down)"><span aria-hidden="true"></span></button>
        <div class="sky-flip-case" role="button" tabindex="0" aria-haspopup="dialog" aria-expanded="false" aria-label="Date shown: ${initial.month} ${initial.day} ${initial.year} — tap to jump to a date, or drag month, day, or year">
          ${unitMarkup('month', initial.month)}
          ${unitMarkup('day', initial.day)}
          ${unitMarkup('year', initial.year)}
        </div>
        <button type="button" class="sky-flip-wheel is-right" data-step="1" aria-label="One day forward" title="One day forward (or drag up/down)"><span aria-hidden="true"></span></button>
      </div>
      <button type="button" class="sky-today-btn" data-today>Today</button>
    </div>
    <div class="sky-date-popover" hidden role="dialog" aria-label="Jump to date">
      <div class="sky-date-quick">
        <button type="button" data-q="-1y">−1 yr</button>
        <button type="button" data-q="-1m">−1 mo</button>
        <button type="button" data-q="1m">+1 mo</button>
        <button type="button" data-q="1y">+1 yr</button>
      </div>
      <div class="sky-date-pick-row">
        <input type="date" min="${FIRST_DAY}" max="${LAST_DAY}" aria-label="Date the planets show">
        <button type="button" class="sky-date-go" data-go>Go</button>
      </div>
    </div>
    <p class="sky-date-note" role="status"></p>`;
  host.appendChild(bar);

  const flipCase = bar.querySelector('.sky-flip-case');
  const popover = bar.querySelector('.sky-date-popover');
  const input = bar.querySelector('input');
  const note = bar.querySelector('.sky-date-note');
  const steps = [...bar.querySelectorAll('[data-step]')];
  const nowBtn = bar.querySelector('[data-today]');

  const units = {};
  for (const name of ['month', 'day', 'year']) {
    const el = bar.querySelector(`[data-unit="${name}"]`);
    const card = el.querySelector('.sky-flap-card');
    units[name] = {
      el,
      card,
      topStatic: card.querySelector('.is-top-static span'),
      botStatic: card.querySelector('.is-bottom-static span'),
      topLeaf: card.querySelector('.is-top-leaf span'),
      botLeaf: card.querySelector('.is-bottom-leaf span'),
      timer: 0,
      lastFlipAt: 0,
    };
  }

  let logicalDay = initialDay;
  let shownParts = { ...initial };
  let popoverOpen = false;
  let suppressClick = false;

  const setPopoverOpen = (open) => {
    popoverOpen = Boolean(open);
    popover.hidden = !popoverOpen;
    flipCase.setAttribute('aria-expanded', String(popoverOpen));
    if (popoverOpen) {
      input.value = logicalDay;
      note.textContent = '';
    }
  };

  const flipUnit = (unitName, nextText, durMs = 185, soundStrength = 0.42) => {
    const prevText = shownParts[unitName];
    if (prevText === nextText) return;
    const u = units[unitName];
    shownParts[unitName] = nextText;
    if (u.timer) { clearTimeout(u.timer); u.timer = 0; }
    if (isReducedMotion() || durMs <= 0) {
      u.topStatic.textContent = nextText;
      u.botStatic.textContent = nextText;
      u.topLeaf.textContent = nextText;
      u.botLeaf.textContent = nextText;
      u.card.classList.remove('is-flipping');
      return;
    }
    u.topStatic.textContent = nextText;
    u.botStatic.textContent = prevText;
    u.topLeaf.textContent = prevText;
    u.botLeaf.textContent = nextText;
    u.card.style.setProperty('--flap-ms', `${durMs}ms`);
    u.card.classList.remove('is-flipping');
    void u.card.offsetWidth;
    u.card.classList.add('is-flipping');
    playFlapTick(soundStrength);
    u.timer = setTimeout(() => {
      u.botStatic.textContent = nextText;
      u.card.classList.remove('is-flipping');
      u.timer = 0;
    }, durMs);
  };

  const syncLabels = () => {
    const p = splitFlapParts(logicalDay);
    flipCase.setAttribute('aria-label', `Date shown: ${p.month} ${p.day} ${p.year} — tap to jump to a date, or drag month, day, or year`);
    for (const b of steps) b.setAttribute('aria-disabled', String(!stepDay(logicalDay, Number(b.dataset.step))));
    nowBtn.setAttribute('aria-pressed', String(logicalDay === dayKey()));
  };

  const set = (next, { flip = true, keepFlaps = false } = {}) => {
    if (!next || !inRange(next)) return;
    logicalDay = next;
    note.textContent = '';
    if (input.value !== logicalDay) input.value = logicalDay;
    if (!keepFlaps) {
      const nextParts = splitFlapParts(logicalDay);
      for (const name of ['month', 'day', 'year']) {
        flipUnit(name, nextParts[name], flip ? 185 : 0, 0.42);
      }
    }
    syncLabels();
  };

  const preview = (dateOrDay) => {
    const dk = typeof dateOrDay === 'string' ? dateOrDay : dayKey(dateOrDay);
    if (!inRange(dk)) return;
    const nextParts = splitFlapParts(dk);
    const now = performance.now();
    for (const name of ['month', 'day', 'year']) {
      if (nextParts[name] !== shownParts[name] && now - units[name].lastFlipAt >= 72) {
        units[name].lastFlipAt = now;
        flipUnit(name, nextParts[name], 76, 0.26);
      }
    }
  };

  const go = (next) => {
    if (next && next !== logicalDay && inRange(next)) {
      const prevDay = logicalDay;
      const gapDays = Math.abs(Date.parse(next) - Date.parse(prevDay)) / 864e5;
      set(next, { flip: gapDays <= 2, keepFlaps: gapDays > 2 && !isReducedMotion() });
      onChange(next);
    }
  };

  const stepUnit = (unitName, delta) => {
    const next = unitName === 'month' ? stepMonth(logicalDay, delta)
      : unitName === 'year' ? stepYear(logicalDay, delta)
      : stepDay(logicalDay, delta);
    if (next) go(next);
  };

  // Left/right thumbwheel click steps one day
  for (const b of steps) {
    b.addEventListener('click', () => {
      if (suppressClick) { suppressClick = false; return; }
      const next = stepDay(logicalDay, Number(b.dataset.step));
      if (next) go(next);
    });
  }

  nowBtn.addEventListener('click', () => {
    setPopoverOpen(false);
    const today = dayKey();
    if (logicalDay !== today) go(today);
    else syncLabels();
  });

  // Vertical drag-to-scrub on any drum unit or thumbwheel
  let drag = null;
  const startDrag = (e, unitName, sourceEl) => {
    if (e.button && e.button !== 0) return;
    drag = {
      pid: e.pointerId,
      unitName,
      sx: e.clientX,
      sy: e.clientY,
      lastStepY: e.clientY,
      moved: false,
      sourceEl,
    };
    sourceEl.setPointerCapture?.(e.pointerId);
  };
  const moveDrag = (e) => {
    if (!drag || e.pointerId !== drag.pid) return;
    const total = Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy);
    if (!drag.moved && total < 7) return;
    drag.moved = true;
    const dy = drag.lastStepY - e.clientY; // drag up = advance forward, drag down = step back
    if (Math.abs(dy) >= 18) {
      const count = Math.trunc(dy / 18);
      drag.lastStepY -= count * 18;
      stepUnit(drag.unitName, count);
    }
  };
  const endDrag = (e) => {
    if (!drag || e.pointerId !== drag.pid) return;
    const wasMoved = drag.moved;
    drag = null;
    if (wasMoved) {
      suppressClick = true;
      setTimeout(() => { suppressClick = false; }, 120);
    }
  };

  for (const name of ['month', 'day', 'year']) {
    const el = units[name].el;
    el.addEventListener('pointerdown', (e) => startDrag(e, name, el));
    el.addEventListener('pointermove', moveDrag);
    el.addEventListener('pointerup', endDrag);
    el.addEventListener('pointercancel', endDrag);
    el.addEventListener('wheel', (e) => {
      if (Math.abs(e.deltaY) < 4) return;
      e.preventDefault();
      stepUnit(name, e.deltaY < 0 ? 1 : -1);
    }, { passive: false });
  }
  for (const wheel of steps) {
    wheel.addEventListener('pointerdown', (e) => startDrag(e, 'day', wheel));
    wheel.addEventListener('pointermove', moveDrag);
    wheel.addEventListener('pointerup', endDrag);
    wheel.addEventListener('pointercancel', endDrag);
  }

  // Tap housing (without dragging) to toggle the exact-date & quick-step popover
  flipCase.addEventListener('click', () => {
    if (suppressClick) { suppressClick = false; return; }
    setPopoverOpen(!popoverOpen);
  });
  flipCase.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setPopoverOpen(!popoverOpen);
    }
  });

  // Popover quick-step buttons & explicit Go submit
  for (const q of bar.querySelectorAll('[data-q]')) {
    q.addEventListener('click', () => {
      const code = q.dataset.q;
      const amt = parseInt(code, 10);
      const next = code.endsWith('y') ? stepYear(logicalDay, amt) : stepMonth(logicalDay, amt);
      if (next) {
        go(next);
        input.value = next;
      }
    });
  }
  const commitInput = () => {
    if (inRange(input.value)) {
      const target = input.value;
      setPopoverOpen(false);
      go(target);
    } else {
      note.textContent = 'Choose a date from 1900 to 2100.';
    }
  };
  bar.querySelector('[data-go]').addEventListener('click', commitInput);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      commitInput();
    }
  });

  // Close popover on outside click or Escape (without closing parent dialog)
  const onDocDown = (e) => {
    if (popoverOpen && !bar.contains(e.target)) setPopoverOpen(false);
  };
  const onKeyDown = (e) => {
    if (e.key === 'Escape' && popoverOpen) {
      e.preventDefault();
      e.stopPropagation();
      setPopoverOpen(false);
      flipCase.focus();
    }
  };
  document.addEventListener('pointerdown', onDocDown, true);
  document.addEventListener('keydown', onKeyDown, true);

  // Clean up document listeners when removed from the DOM
  const obs = typeof MutationObserver !== 'undefined' ? new MutationObserver(() => {
    if (!bar.isConnected) {
      document.removeEventListener('pointerdown', onDocDown, true);
      document.removeEventListener('keydown', onKeyDown, true);
      for (const name of ['month', 'day', 'year']) {
        if (units[name].timer) clearTimeout(units[name].timer);
      }
      obs.disconnect();
    }
  }) : null;
  obs?.observe(host, { childList: true });

  syncLabels();
  return { set, preview, el: bar };
}
