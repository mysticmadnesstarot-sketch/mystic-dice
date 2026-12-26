// Which day the brass sky instruments show. Days are 'YYYY-MM-DD' in the reader's own time zone.
// Today means this very moment; any other day is read at noon, so a step always moves the planets a full day.
export const FIRST_DAY = '1900-01-01', LAST_DAY = '2100-12-31';
const pad = (n, size = 2) => String(n).padStart(size, '0');
export const dayKey = (date = new Date()) => `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const parts = (day) => day.split('-').map(Number);
const localDay = (day, hour) => { const [y, m, d] = parts(day); return new Date(y, m - 1, d, hour); };

export const inRange = (day) => /^\d{4}-\d\d-\d\d$/.test(day) && day >= FIRST_DAY && day <= LAST_DAY && dayKey(localDay(day, 12)) === day;
export const momentOf = (day, now = new Date()) => day === dayKey(now) ? now : localDay(day, 12);
/** The day `n` days away, or null when that is past the ends of the range. */
export function stepDay(day, n) {
  const [y, m, d] = parts(day), next = new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
  return inRange(next) ? next : null;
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

/** The date controls at the top of the sky. `onChange` gets the new day; `set` shows one without calling back. */
export function dateBar(host, onChange) {
  const bar = document.createElement('div');
  bar.className = 'sky-date'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Date shown');
  bar.innerHTML = `<button type="button" data-step="-1" aria-label="One day back">‹</button>
    <input type="date" min="${FIRST_DAY}" max="${LAST_DAY}" aria-label="Date the planets show">
    <button type="button" data-step="1" aria-label="One day forward">›</button>
    <button type="button" data-today>Today</button>
    <p class="sky-date-note" role="status"></p>`;
  host.appendChild(bar);
  const input = bar.querySelector('input'), note = bar.querySelector('.sky-date-note'), steps = [...bar.querySelectorAll('[data-step]')];
  const now = bar.querySelector('[data-today]');
  let day = dayKey();
  const set = (next) => {
    if (!next || !inRange(next)) return;
    day = next; note.textContent = '';
    if (input.value !== day) input.value = day;
    for (const b of steps) b.setAttribute('aria-disabled', String(!stepDay(day, Number(b.dataset.step))));
    now.setAttribute('aria-pressed', String(day === dayKey()));
  };
  const go = (next) => { if (next && next !== day) { set(next); onChange(next); } };
  for (const b of steps) b.addEventListener('click', () => go(stepDay(day, Number(b.dataset.step))));
  now.addEventListener('click', () => { set(day); go(dayKey()); });
  // While a year is being typed the field passes through years like 0019, so only whole, sensible dates count.
  input.addEventListener('change', () => { if (inRange(input.value)) go(input.value); });
  input.addEventListener('blur', () => {
    if (inRange(input.value)) return;
    set(day); note.textContent = 'Choose a date from 1900 to 2100.';
  });
  set(day);
  return { set, el: bar };
}
