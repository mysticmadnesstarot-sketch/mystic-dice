// Cinematic time-flight engine, optional local location, and astronomical horizon math
// powering the gradual journey from the collective sky -> your horizon -> your birth moment -> today.
import {
  RAD, DAY_MS, norm, wrap, skySnapshot,
} from './ephemeris.js?v=2';
import { searchPlaces } from './natal.js?v=5';
import { isReducedMotion } from './sky-date.js?v=164';

const PLACE_KEY = 'mmtc-sky-place-v1';

// Approximate sidereal/synodic apparent cycle lengths (days) for visually honest multi-year spins.
const CYCLE_DAYS = {
  Moon: 27.32,
  Sun: 365.25,
  Mercury: 365.25,
  Venus: 365.25,
  Mars: 686.98,
  Jupiter: 4332.59,
  Saturn: 10759.22,
  Uranus: 30688.5,
  Neptune: 60182,
  Pluto: 90560,
  'North Node': -6793.5,
  'South Node': -6793.5,
};
const MAX_TURNS = {
  Moon: 5.5,
  Sun: 3.4,
  Mercury: 3.4,
  Venus: 3.4,
  Mars: 2.2,
  Jupiter: 1.3,
  Saturn: 1.0,
  Uranus: 0.85,
  Neptune: 0.75,
  Pluto: 0.65,
  'North Node': 1.1,
  'South Node': 1.1,
};

// ---- Astronomical Local Horizon math (matches chart-explorer.js & natal.js)
export function obliquityRad(A, date) {
  const time = A.MakeTime(date);
  const pole = A.RotateVector(A.Rotation_EQD_ECT(time), new A.Vector(0, 0, 1, time));
  return Math.atan2(pole.y, pole.z);
}

export function siderealDeg(A, date, lonDeg = 0) {
  return norm(A.SiderealTime(date) * 15 + lonDeg);
}

export function ascendantLon(A, date, place) {
  if (!place || !Number.isFinite(place.lat) || !Number.isFinite(place.lon) || Math.abs(place.lat) >= 89.9) return null;
  const eps = obliquityRad(A, date);
  const t = siderealDeg(A, date, place.lon) * RAD;
  const p = place.lat * RAD;
  const a = Math.cos(p) * Math.cos(t);
  const b = Math.cos(p) * Math.sin(t) * Math.cos(eps) + Math.sin(p) * Math.sin(eps);
  if (Math.hypot(a, b) < 1e-10) return null;
  let lon = Math.atan2(-a, b);
  const east = -Math.sin(t) * Math.cos(lon) + Math.cos(t) * Math.cos(eps) * Math.sin(lon);
  if (east < 0) lon += Math.PI;
  return norm(lon / RAD);
}

export function midheavenLon(A, date, place) {
  if (!place || !Number.isFinite(place.lon)) return null;
  const eps = obliquityRad(A, date);
  const t = siderealDeg(A, date, place.lon) * RAD;
  return norm(Math.atan2(Math.sin(t) / Math.cos(eps), Math.cos(t)) / RAD);
}

/** Projects an ecliptic point (lonDeg, latDeg) onto the observer's horizon: az 0=N, 90=E, 180=S, 270=W; alt in [-90, 90]. */
export function eclipticToHorizontal(A, lonDeg, latDeg, date, place) {
  const e = obliquityRad(A, date);
  const l = lonDeg * RAD;
  const b = latDeg * RAD;
  const x = Math.cos(b) * Math.cos(l);
  const y = Math.cos(b) * Math.sin(l) * Math.cos(e) - Math.sin(b) * Math.sin(e);
  const z = Math.cos(b) * Math.sin(l) * Math.sin(e) + Math.sin(b) * Math.cos(e);
  const t = siderealDeg(A, date, place.lon) * RAD;
  const p = place.lat * RAD;
  const east = -Math.sin(t) * x + Math.cos(t) * y;
  const north = -Math.sin(p) * Math.cos(t) * x - Math.sin(p) * Math.sin(t) * y + Math.cos(p) * z;
  const up = Math.cos(p) * Math.cos(t) * x + Math.cos(p) * Math.sin(t) * y + Math.sin(p) * z;
  return {
    az: norm(Math.atan2(east, north) / RAD),
    alt: Math.asin(Math.max(-1, Math.min(1, up))) / RAD,
  };
}

/** Projects a celestial star (RA deg, Dec deg) to horizontal coordinates for realistic star-wheel rotation. */
export function equatorialToHorizontal(raDeg, decDeg, lstDeg, latDeg) {
  const ha = (lstDeg - raDeg) * RAD;
  const d = decDeg * RAD;
  const p = latDeg * RAD;
  const sinAlt = Math.sin(d) * Math.sin(p) + Math.cos(d) * Math.cos(p) * Math.cos(ha);
  const alt = Math.asin(Math.max(-1, Math.min(1, sinAlt)));
  const east = -Math.cos(d) * Math.sin(ha);
  const north = Math.sin(d) * Math.cos(p) - Math.cos(d) * Math.sin(p) * Math.cos(ha);
  return {
    az: norm(Math.atan2(east, north) / RAD),
    alt: alt / RAD,
  };
}

// ---- Optional current observer location (device-only, never sent anywhere except geocoding query)
export function loadSkyPlace() {
  try {
    const s = JSON.parse(localStorage.getItem(PLACE_KEY));
    if (!Number.isFinite(s?.lat) || !Number.isFinite(s?.lon) || Math.abs(s.lat) >= 89.9 || !s.zone) return null;
    new Intl.DateTimeFormat('en', { timeZone: s.zone }).format(Date.now());
    return s;
  } catch { return null; }
}

export function saveSkyPlace(place) {
  try { localStorage.setItem(PLACE_KEY, JSON.stringify(place)); return true; } catch { return false; }
}

export function forgetSkyPlace() {
  try { localStorage.removeItem(PLACE_KEY); } catch { /* ignore */ }
}

export function placeForm(host, { place, onSave, onForget }) {
  const box = document.createElement('form');
  box.className = 'sky-birth';
  box.noValidate = true;
  box.tabIndex = -1;
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', 'Your location');
  box.innerHTML = `<div class="sky-birth-head"><h2>Your location</h2><button type="button" data-x aria-label="Close">×</button></div>
    <p>See the sky from where you stand — your eastern horizon, rising sign, and local houses. Your location stays on this device. Only a searched town name is sent out to find its coordinates.</p>
    <button type="button" data-geo>Use device location</button>
    <label>Town or city<span class="sky-find"><input name="town" autocomplete="off" placeholder="City or town"><button type="button" data-find>Find</button></span></label>
    <div class="sky-places"></div>
    <p class="sky-error" role="alert"></p>
    <button type="submit" class="sky-main">Show my horizon</button>
    <button type="button" data-forget hidden>Remove my location</button>`;
  host.appendChild(box);
  box.focus({ preventScroll: true });

  const f = box.elements;
  const list = box.querySelector('.sky-places');
  const error = box.querySelector('.sky-error');
  let chosen = null;
  let request = null;

  const pick = (p) => {
    chosen = p;
    f.town.value = p.name;
    list.replaceChildren();
    error.textContent = '';
  };
  if (place) {
    pick(place);
    box.querySelector('[data-forget]').hidden = false;
  }
  f.town.addEventListener('input', () => { chosen = null; });

  const find = async () => {
    const q = f.town.value.trim();
    if (q.length < 2) { error.textContent = 'Type a town name first.'; return; }
    request?.abort();
    request = new AbortController();
    error.textContent = 'Searching…';
    try {
      const found = await searchPlaces(q, request.signal);
      error.textContent = found.length ? '' : 'No match. Try the nearest larger town.';
      list.replaceChildren(...found.map((p) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = p.name;
        b.addEventListener('click', () => pick(p));
        return b;
      }));
    } catch (e) {
      if (e.name !== 'AbortError') error.textContent = 'Town search is not reachable right now.';
    }
  };
  box.querySelector('[data-find]').addEventListener('click', find);
  f.town.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); find(); } });
  box.querySelector('[data-geo]').addEventListener('click', () => {
    if (!navigator.geolocation) {
      error.textContent = 'Device location is unavailable. Search for a town instead.';
      return;
    }
    error.textContent = 'Finding your location…';
    navigator.geolocation.getCurrentPosition((pos) => {
      const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
      const p = {
        name: 'Your location',
        lat: pos.coords.latitude,
        lon: pos.coords.longitude,
        zone,
      };
      pick(p);
      error.textContent = `Found (${p.lat.toFixed(2)}°, ${p.lon.toFixed(2)}° · ${zone}).`;
    }, () => {
      error.textContent = 'Location was denied or unavailable. Search for a town instead.';
    }, { timeout: 9000 });
  });
  box.querySelector('[data-x]').addEventListener('click', () => box.remove());
  box.querySelector('[data-forget]').addEventListener('click', () => {
    forgetSkyPlace();
    box.remove();
    onForget?.();
  });
  box.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!chosen) {
      error.textContent = 'Tap Find and choose a town, or use device location.';
      return;
    }
    saveSkyPlace(chosen);
    box.remove();
    onSave?.(chosen);
  });
  return box;
}

// ---- Multi-revolution cinematic time-flight engine
const flightEase = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 4) / 2);

/**
 * Builds an eased time-flight from `fromDate` to `toDate`.
 * - Short/medium jumps (≤75 days): steps real Astronomy Engine ephemeris along the flight (showing real retrogrades!).
 * - Long multi-year jumps (>75 days): compresses real orbital revolutions in the exact chronological direction so every
 *   ring spins authentically into the destination moment, with exact `lon1` landing at `k = 1`.
 */
export function buildTimeFlight(A, fromDate, toDate, {
  includeOuter = false,
  includeNodes = false,
  reducedMotion = isReducedMotion(),
  startNow = typeof performance !== 'undefined' ? performance.now() : Date.now(),
  durationMs = null,
} = {}) {
  const fromMs = fromDate instanceof Date ? fromDate.getTime() : Number(fromDate);
  const toMs = toDate instanceof Date ? toDate.getTime() : Number(toDate);
  const deltaMs = toMs - fromMs;
  const absDays = Math.abs(deltaMs) / DAY_MS;
  const dir = deltaMs === 0 ? 0 : Math.sign(deltaMs);

  const snap0 = skySnapshot(A, new Date(fromMs), { includeOuter, includeNodes });
  const snap1 = skySnapshot(A, new Date(toMs), { includeOuter, includeNodes });

  const autoDuration = absDays < 0.0007 ? 0
    : absDays <= 1.5 ? 680
    : absDays <= 35 ? 1300
    : absDays <= 400 ? 1900
    : 2600;
  const duration = reducedMotion ? 0 : (durationMs ?? autoDuration);
  const exactMode = absDays <= 75;

  // Precompute compressed multi-revolution deltas for long flights
  const deltas = snap0.bodies.map((b0, i) => {
    const b1 = snap1.bodies[i];
    if (exactMode || dir === 0) return wrap(b1.lon - b0.lon);
    const period = CYCLE_DAYS[b0.name] || 365.25;
    const motionDir = dir * Math.sign(period);
    const rawTurns = absDays / Math.abs(period);
    const cap = MAX_TURNS[b0.name] ?? 1.5;
    const visTurns = rawTurns <= 1.15 ? rawTurns : Math.min(cap, 1.15 + Math.log2(rawTurns / 1.15) * 0.72);
    const shortest = norm((b1.lon - b0.lon) * motionDir); // [0, 360) in travel direction
    const extraFull = Math.max(0, Math.round(visTurns - shortest / 360));
    return motionDir * (shortest + extraFull * 360);
  });

  // How many degrees the night sky wheel should turn overhead during the flight
  const rawPhaseDelta = exactMode
    ? norm((snap1.phaseAngle - snap0.phaseAngle) * (dir || 1)) * (dir || 1)
    : dir * Math.min(360, 75 + Math.log10(Math.max(10, absDays)) * 75);
  const phaseDelta = !exactMode && dir !== 0
    ? (() => {
        const rawMoonTurns = absDays / 29.530589;
        const visTurns = Math.min(5.0, rawMoonTurns <= 1.2 ? rawMoonTurns : 1.2 + Math.log2(rawMoonTurns / 1.2) * 0.72);
        const shortest = norm((snap1.phaseAngle - snap0.phaseAngle) * dir);
        const full = Math.max(0, Math.round(visTurns - shortest / 360));
        return dir * (shortest + full * 360);
      })()
    : rawPhaseDelta;

  const skyTurnDeg = absDays < 0.05 ? 0
    : dir * (absDays <= 1.5 ? 28
      : absDays <= 35 ? 40 + absDays * 1.6
      : absDays <= 400 ? 185
      : 220 + Math.min(140, Math.log10(absDays) * 55));

  const sample = (nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now()) => {
    if (duration <= 0 || nowMs >= startNow + duration) {
      return {
        done: true,
        k: 1,
        e: 1,
        simDate: new Date(toMs),
        bodies: snap1.bodies,
        phaseAngle: snap1.phaseAngle,
        lit: snap1.lit,
        phaseName: snap1.phaseName,
        skyTurnDeg,
        snap: snap1,
      };
    }
    const k = Math.max(0, Math.min(1, (nowMs - startNow) / duration));
    const e = flightEase(k);
    const simDate = new Date(fromMs + deltaMs * e);

    if (exactMode) {
      const live = skySnapshot(A, simDate, { includeOuter, includeNodes });
      return {
        done: false,
        k,
        e,
        simDate,
        bodies: live.bodies,
        phaseAngle: live.phaseAngle,
        lit: live.lit,
        phaseName: live.phaseName,
        skyTurnDeg: skyTurnDeg * e,
        snap: live,
      };
    }
    const bodies = snap0.bodies.map((b0, i) => ({
      ...snap1.bodies[i],
      lon: norm(b0.lon + deltas[i] * e),
    }));
    const phaseAngle = norm(snap0.phaseAngle + phaseDelta * e);
    const lit = Math.round(((1 - Math.cos(phaseAngle * RAD)) / 2) * 100);
    return {
      done: false,
      k,
      e,
      simDate,
      bodies,
      phaseAngle,
      lit,
      phaseName: snap1.phaseName,
      skyTurnDeg: skyTurnDeg * e,
      snap: { ...snap1, date: simDate, bodies, phaseAngle, lit },
    };
  };

  return { duration, absDays, dir, fromMs, toMs, snap0, snap1, skyTurnDeg, deltas, sample };
}
