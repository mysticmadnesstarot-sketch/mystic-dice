// Live "Today's Sky" callout banner for the Astrology drawer shelf.
// Pure calculation via calloutSummary(A, date, opts) so Node tests can verify every event priority.
import {
  DAY_MS, HOUR_MS, SIGNS, HOUSES, BODY_META,
  signIndex, loadAstronomy, skySnapshot, nextStation, moonDetails, findAspects, houseOf,
} from './ephemeris.js?v=2';
import { moonGlobeCanvas } from './brass.js?v=7';
import { loadNatal, chartFor, transits } from './natal.js?v=5';

const cap = (s) => s ? s[0].toUpperCase() + s.slice(1) : '';
const ordinal = (n) => {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`;
};

function whenLabel(targetMs, nowMs) {
  const diffH = (targetMs - nowMs) / HOUR_MS;
  if (diffH <= 2 && diffH >= -2) return 'now';
  const targetDay = new Date(targetMs);
  const nowDay = new Date(nowMs);
  const sameDay = targetDay.toDateString() === nowDay.toDateString();
  if (sameDay) return diffH > 0 ? `in ${Math.max(1, Math.round(diffH))}h` : 'earlier today';
  const tmrw = new Date(nowMs + DAY_MS);
  if (targetDay.toDateString() === tmrw.toDateString()) return 'tomorrow';
  const days = Math.max(2, Math.round(diffH / 24));
  return `in ${days} days`;
}

/**
 * Computes the single most timely live sky headline and supporting details for `date`.
 * Priority: Eclipse (≤72h) → New/Full Moon (≤48h) → Planet station (≤3d) → Tight aspect (≤1.5°) → Live Moon phase & sign.
 */
export function calloutSummary(A, date = new Date(), { natalRecord = null } = {}) {
  const nowMs = date.getTime();
  const snap = skySnapshot(A, date, { includeOuter: true });
  const md = moonDetails(A, date);
  const moonSign = SIGNS[signIndex(md.moonLon)].name;
  const sunSign = SIGNS[signIndex(md.sunLon)].name;
  const rx = snap.retrogrades.map((b) => b.name);

  let headline = `${md.phaseName} · ${md.lit}% · Moon in ${moonSign}`;
  let tag = 'LIVE SKY';

  // 1. Solar or Lunar Eclipse within 72h
  const eclipses = [md.nextSolarEclipse, md.nextLunarEclipse]
    .filter((e) => e?.at && (e.at.getTime() - nowMs) <= 72 * HOUR_MS && (e.at.getTime() - nowMs) >= -6 * HOUR_MS)
    .sort((a, b) => a.at - b.at);
  if (eclipses.length) {
    const e = eclipses[0];
    headline = `${cap(e.kind)} ${e.type === 'solar' ? 'Solar' : 'Lunar'} Eclipse · ${whenLabel(e.at.getTime(), nowMs)}`;
    tag = 'ECLIPSE';
  } else {
    // 2. Exact New or Full Moon within 48h
    const majorMoon = md.nextPhases
      .filter((p) => (p.name === 'New Moon' || p.name === 'Full Moon') && (p.at.getTime() - nowMs) <= 48 * HOUR_MS && (p.at.getTime() - nowMs) >= -2 * HOUR_MS)
      .sort((a, b) => a.at - b.at)[0];
    if (majorMoon) {
      const mSign = SIGNS[signIndex(A.EclipticGeoMoon(majorMoon.at).lon)].name;
      headline = `${majorMoon.name} in ${mSign} · ${whenLabel(majorMoon.at.getTime(), nowMs)}`;
      tag = majorMoon.name.toUpperCase();
    } else {
      // 3. Planet stationing retrograde or direct within 3 days
      const station = snap.bodies
        .filter((b) => b.name !== 'Sun' && b.name !== 'Moon')
        .map((b) => nextStation(A, b.name, date, 5))
        .filter((st) => st && (st.at.getTime() - nowMs) <= 72 * HOUR_MS && (st.at.getTime() - nowMs) >= -6 * HOUR_MS)
        .sort((a, b) => a.at - b.at)[0];
      if (station) {
        headline = `${station.name} stations ${station.turnsTo} · ${whenLabel(station.at.getTime(), nowMs)}`;
        tag = station.turnsTo === 'retrograde' ? 'STATION ℞' : 'STATION DIRECT';
      } else {
        // 4. Tight major aspect among planets (orb ≤ 1.5°, skip Moon so slower sky drama shines unless exact)
        const nonMoon = snap.bodies.filter((b) => b.name !== 'Moon');
        const tight = findAspects(nonMoon, null, 1.5)[0];
        if (tight) {
          headline = `${tight.a} ${tight.name} ${tight.b} · exact ${tight.orb < 0.4 ? 'today' : `(${tight.orb.toFixed(1)}°)`}`;
          tag = 'SKY ASPECT';
        }
      }
    }
  }

  // Personal hook if a birth chart is saved locally (never sends or reads partner details)
  let personal = '';
  if (natalRecord) {
    try {
      const chart = chartFor(A, natalRecord);
      const hits = transits(snap.bodies, chart, 3);
      const top = hits.find((h) => h.now !== 'Moon') || hits[0];
      if (top) {
        personal = `Today’s ${top.now} ${top.verb} your ${top.then}`;
      } else {
        const h = houseOf(md.moonLon, chart.asc);
        if (h) personal = `Moon in your ${ordinal(h)} house (${HOUSES[h - 1]})`;
      }
    } catch { /* ignore invalid chart */ }
  }

  const rxText = rx.length ? ` · ${rx.length} ℞: ${rx.slice(0, 2).join(', ')}${rx.length > 2 ? '…' : ''}` : '';
  const subline = `Sun in ${sunSign} · Moon in ${moonSign}${rxText}`;
  return {
    tag,
    headline,
    subline,
    personal,
    phaseAngle: md.phaseAngle,
    phaseName: md.phaseName,
    lit: md.lit,
    moonSign,
    sunSign,
    retrogrades: rx,
    glyph: BODY_META.Moon.glyph,
  };
}

let cached = null;
let cachedAt = 0;
const CACHE_MS = 15 * 60 * 1000;

export function buildSkyCallout({ onOpenOrrery, onOpenVolvelle } = {}) {
  const el = document.createElement('div');
  el.className = 'drawer-sky-live';
  el.setAttribute('role', 'region');
  el.setAttribute('aria-label', 'Live sky today');
  el.innerHTML = `
    <button type="button" class="drawer-sky-moon" aria-label="Open Lunar Volvelle Moon dial">
      <canvas width="76" height="76" aria-hidden="true"></canvas>
    </button>
    <button type="button" class="drawer-sky-body" aria-label="Open today’s sky in The Orrery">
      <span class="drawer-sky-eyebrow"><span class="drawer-sky-dot" aria-hidden="true"></span><span class="drawer-sky-tag">LIVE SKY</span></span>
      <span class="drawer-sky-headline">Reading the sky right now…</span>
      <span class="drawer-sky-sub">Tap to look up at the planets</span>
      <span class="drawer-sky-personal" hidden></span>
    </button>
    <span class="drawer-sky-cue" aria-hidden="true">Look up ›</span>`;

  const moonBtn = el.querySelector('.drawer-sky-moon');
  const bodyBtn = el.querySelector('.drawer-sky-body');
  const moonCv = el.querySelector('canvas');
  const tagEl = el.querySelector('.drawer-sky-tag');
  const headEl = el.querySelector('.drawer-sky-headline');
  const subEl = el.querySelector('.drawer-sky-sub');
  const persEl = el.querySelector('.drawer-sky-personal');

  moonBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    onOpenVolvelle?.();
  });
  bodyBtn.addEventListener('click', () => onOpenOrrery?.());
  el.addEventListener('click', (e) => {
    if (!e.target.closest('button')) onOpenOrrery?.();
  });

  const paint = (data) => {
    tagEl.textContent = data.tag;
    headEl.textContent = data.headline;
    subEl.textContent = data.subline;
    if (data.personal) {
      persEl.textContent = data.personal;
      persEl.hidden = false;
    } else {
      persEl.hidden = true;
    }
    try {
      const ctx = moonCv.getContext('2d');
      ctx.clearRect(0, 0, moonCv.width, moonCv.height);
      const disc = moonGlobeCanvas(96, data.phaseAngle, 0.22);
      ctx.drawImage(disc, 2, 2, moonCv.width - 4, moonCv.height - 4);
    } catch { /* fallback if canvas unavailable */ }
  };

  let loading = false;
  const refresh = () => {
    const now = Date.now();
    if (cached && now - cachedAt < CACHE_MS) {
      paint(cached);
      return;
    }
    if (loading) return;
    loading = true;
    loadAstronomy().then((A) => {
      loading = false;
      const data = calloutSummary(A, new Date(), { natalRecord: loadNatal() });
      cached = data;
      cachedAt = Date.now();
      paint(data);
    }).catch(() => {
      loading = false;
      tagEl.textContent = 'LIVE SKY';
      headEl.textContent = 'Live sky · Tap to look up';
      subEl.textContent = 'Real planetary positions right now';
    });
  };

  return { el, refresh };
}
