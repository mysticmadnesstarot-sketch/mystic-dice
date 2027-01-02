// Your own chart for the orrery. Same saved record as the chart explorer (mmtc-natal-v1), so details
// entered in either place work in both. Nothing here leaves the device except the town name you search.
const KEY = 'mmtc-natal-v1';
const NAMES = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto'];
const RAD = Math.PI / 180, DAY = 864e5;
const norm = (n) => ((n % 360) + 360) % 360;
export const signIndex = (lon) => Math.floor(norm(lon) / 30);

export function loadNatal(key = KEY) {
  try {
    const s = JSON.parse(localStorage.getItem(key));
    if (!Number.isFinite(s?.instant) || !Number.isFinite(s.place?.lat) || !Number.isFinite(s.place?.lon) || Math.abs(s.place.lat) >= 90) return null;
    new Intl.DateTimeFormat('en', { timeZone: s.place.zone }).format(s.instant);
    return s;
  } catch { return null; }
}
export function saveNatal(record, key = KEY) { try { localStorage.setItem(key, JSON.stringify(record)); return true; } catch { return false; } }
export function forgetNatal(key = KEY) { try { localStorage.removeItem(key); } catch { /* nothing saved */ } }

function wall(at, zone) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(at).map((v) => [v.type, v.value]));
  return Date.parse(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:00Z`);
}
// The moment a clock in `zone` showed this date and time. A repeated hour takes the first pass.
export function instantFrom(date, time, zone) {
  const want = Date.parse(`${date}T${time}:00Z`);
  if (!Number.isFinite(want)) throw Error('Enter your birth date.');
  const offsets = [-DAY, 0, DAY].map((d) => wall(want + d, zone) - (want + d));
  const found = offsets.map((o) => want - o).filter((t) => wall(t, zone) === want).sort((a, b) => a - b);
  if (!found.length) throw Error('The clocks skipped that time where you were born. Check the recorded time.');
  return found[0];
}

function longitude(A, name, date) {
  return norm(name === 'Sun' ? A.SunPosition(date).elon : name === 'Moon' ? A.EclipticGeoMoon(date).lon : A.Ecliptic(A.GeoVector(name, date, true)).elon);
}
function rising(A, date, place) {
  const time = A.MakeTime(date);
  const pole = A.RotateVector(A.Rotation_EQD_ECT(time), new A.Vector(0, 0, 1, time));
  const e = Math.atan2(pole.y, pole.z), t = norm(A.SiderealTime(date) * 15 + place.lon) * RAD, p = place.lat * RAD;
  let lon = Math.atan2(-Math.cos(p) * Math.cos(t), Math.cos(p) * Math.sin(t) * Math.cos(e) + Math.sin(p) * Math.sin(e));
  if (-Math.sin(t) * Math.cos(lon) + Math.cos(t) * Math.cos(e) * Math.sin(lon) < 0) lon += Math.PI;
  return norm(lon / RAD);
}
export function chartFor(A, record) {
  const at = new Date(record.instant);
  const bodies = NAMES.map((name) => ({ name, lon: longitude(A, name, at) }));
  // Without a birth time there is no rising sign, and the Moon may have changed sign during that day.
  const moonUnsure = Boolean(record.timeUnknown)
    && signIndex(longitude(A, 'Moon', new Date(record.instant - DAY / 2))) !== signIndex(longitude(A, 'Moon', new Date(record.instant + DAY / 2)));
  return { bodies, asc: record.timeUnknown ? null : rising(A, at, record.place), moonUnsure, timeUnknown: Boolean(record.timeUnknown) };
}
export const houseOf = (lon, asc) => asc === null ? null : ((signIndex(lon) - signIndex(asc) + 12) % 12) + 1;

const ASPECTS = [
  [0, 'meets', 'the two run together'], [60, 'is sextile', 'an easy opening if you take it'],
  [90, 'squares', 'some friction worth working through'], [120, 'trines', 'things can flow here'],
  [180, 'opposes', 'a pull between two sides to balance'],
];
// Where today's planets touch the birth chart, closest first.
export function transits(today, chart, orb = 3) {
  const found = [];
  for (const now of today) for (const then of chart.bodies) {
    if (then.name === 'Moon' && chart.moonUnsure) continue;
    const apart = Math.abs(((now.lon - then.lon + 540) % 360) - 180);
    for (const [angle, verb, meaning] of ASPECTS) {
      const off = Math.abs(apart - angle);
      if (off <= orb) found.push({ now: now.name, then: then.name, verb, meaning, off });
    }
  }
  // The Moon moves a sign every couple of days, so slower planets lead.
  return found.sort((a, b) => (a.now === 'Moon') - (b.now === 'Moon') || a.off - b.off);
}

export async function searchPlaces(query, signal) {
  const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=5&language=en&format=json`, { signal });
  if (!r.ok) throw Error('search');
  return ((await r.json()).results || []).filter((p) => p.timezone && Math.abs(p.latitude) < 90)
    .map((p) => ({ name: [p.name, p.admin1, p.country].filter(Boolean).join(', '), lat: p.latitude, lon: p.longitude, zone: p.timezone }));
}

// The birth details form, laid over the sky. With `other` ({ key, title, intro, submit, forget }) it asks about
// someone else: it adds a name, saves under that key, and never touches the reader's own details or choices.
// The box that adds the chart to readings starts ticked only when the reader came here to do that, or already chose it.
export function birthForm(host, { record, onSave, onForget, other = null, forReadings = false }) {
  const words = (text) => other ? text.replace(/you were/g, 'they were').replace(/\b(your|my)\b/g, 'their') : text;
  const box = document.createElement('form');
  box.className = 'sky-birth';
  box.noValidate = true; box.tabIndex = -1;
  box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', other?.title || 'Your birth details');
  box.innerHTML = `<div class="sky-birth-head"><h2>Your birth details</h2><button type="button" data-x aria-label="Close">×</button></div>
    <p>Your birth date and time stay on this device. Your birthplace search goes to a location service. If you enable chart readings, calculated chart placements go with your reading.</p>
    <label>Date<input name="date" type="date" min="1900-01-01" max="2100-12-31"></label>
    <label>Time<input name="time" type="time"></label>
    <label class="sky-check"><input name="unknown" type="checkbox"> I don’t know my birth time (rising sign and houses won’t be calculated)</label>
    <label>Town you were born in<span class="sky-find"><input name="town" autocomplete="off" placeholder="City or town"><button type="button" data-find>Find</button></span></label>
    <div class="sky-places"></div>
    <label class="sky-check"><input name="readings" type="checkbox"> Use my chart in my card readings. Your calculated placements and relevant astrological contacts go with the cards, not your birth date, time or town.</label>
    <p class="sky-error" role="alert"></p>
    <button type="submit" class="sky-main">Show my chart</button>
    <button type="button" data-forget hidden>Remove my birth details</button>`;
  if (other) {
    box.querySelector('h2').textContent = other.title;
    box.querySelector('p').textContent = other.intro;
    box.querySelector('.sky-main').textContent = other.submit;
    box.querySelector('[data-forget]').textContent = other.forget;
    box.querySelector('[name=readings]').closest('label').remove();
    for (const label of box.querySelectorAll('label')) for (const n of label.childNodes) if (n.nodeType === 3) n.data = words(n.data);
    box.querySelector('p').insertAdjacentHTML('afterend', '<label>Name or nickname<input name="who" type="text" maxlength="24" autocomplete="off"></label>');
  }
  host.appendChild(box);
  box.focus({ preventScroll: true });
  if (!other) try { box.elements.readings.checked = forReadings || localStorage.getItem('mmtc-chart-reading') === 'on'; } catch { /* stays as it is */ }
  const f = box.elements, list = box.querySelector('.sky-places'), error = box.querySelector('.sky-error');
  let place = null, request = null;
  const pick = (p) => { place = p; f.town.value = p.name; list.replaceChildren(); error.textContent = ''; };
  if (record) {
    if (other) f.who.value = record.name;
    const shown = new Date(wall(record.instant, record.place.zone)).toISOString();
    f.date.value = shown.slice(0, 10);
    if (!record.timeUnknown) f.time.value = shown.slice(11, 16);
    f.unknown.checked = Boolean(record.timeUnknown);
    pick(record.place);
    box.querySelector('[data-forget]').hidden = false;
  }
  const sync = () => { f.time.disabled = f.unknown.checked; };
  f.unknown.addEventListener('change', sync); sync();
  f.town.addEventListener('input', () => { place = null; });
  const find = async () => {
    const q = f.town.value.trim();
    if (q.length < 2) { error.textContent = 'Type a town name first.'; return; }
    request?.abort(); request = new AbortController();
    error.textContent = 'Searching…';
    try {
      const found = await searchPlaces(q, request.signal);
      error.textContent = found.length ? '' : 'No match. Try the nearest larger town.';
      list.replaceChildren(...found.map((p) => {
        const b = document.createElement('button'); b.type = 'button'; b.textContent = p.name;
        b.addEventListener('click', () => pick(p)); return b;
      }));
    } catch (e) { if (e.name !== 'AbortError') error.textContent = 'Town search is not reachable. Try again in a moment.'; }
  };
  box.querySelector('[data-find]').addEventListener('click', find);
  f.town.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); find(); } });
  box.querySelector('[data-x]').addEventListener('click', () => box.remove());
  box.querySelector('[data-forget]').addEventListener('click', () => { forgetNatal(other?.key); box.remove(); onForget?.(); });
  box.addEventListener('submit', (e) => {
    e.preventDefault();
    try {
      const who = other ? f.who.value.trim() : record?.name || 'Your chart';
      if (!who) throw Error('Enter a name or nickname.');
      if (!f.date.value) throw Error('Enter your birth date.');
      if (f.date.value < '1900-01-01' || f.date.value > '2100-12-31') throw Error('Choose a date from 1900 onward.');
      if (!f.unknown.checked && !f.time.value) throw Error('Enter your birth time, or tick that you don’t know it.');
      if (!place) throw Error('Tap Find, then pick your town from the list.');
      const next = { name: who, place, instant: instantFrom(f.date.value, f.unknown.checked ? '12:00' : f.time.value, place.zone) };
      if (f.unknown.checked) next.timeUnknown = true;
      const kept = saveNatal(next, other?.key);
      if (!other) try { localStorage.setItem('mmtc-chart-reading', f.readings.checked ? 'on' : 'off'); } catch { /* not kept */ }
      box.remove(); onSave(next, kept);
    } catch (err) { error.textContent = words(err.message); }
  });
}

// The aspects inside the birth chart itself, closest first.
export function natalAspects(chart, orb = 5) {
  const list = chart.bodies.filter((b) => !(b.name === 'Moon' && chart.moonUnsure)), found = [];
  list.forEach((a, i) => list.slice(i + 1).forEach((b) => {
    const apart = Math.abs(((a.lon - b.lon + 540) % 360) - 180);
    for (const [angle, verb, meaning] of ASPECTS) if (Math.abs(apart - angle) <= orb) found.push({ a: a.name, b: b.name, verb, meaning, off: Math.abs(apart - angle) });
  }));
  return found.sort((x, y) => x.off - y.off);
}
