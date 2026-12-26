// Shared astronomical and astrological reference math for the brass sky instruments.
// All longitudes are geocentric tropical ecliptic degrees via Astronomy Engine (MIT).
// Positions, phases, stations and eclipses are astronomical facts; meanings are modern reflection.

export const DAY_MS = 864e5;
export const HOUR_MS = 36e5;
export const SYNODIC_DAYS = 29.530588853;
export const RAD = Math.PI / 180;

export const norm = (deg) => ((deg % 360) + 360) % 360;
export const wrap = (deg) => ((deg % 360) + 540) % 360 - 180;
export const signIndex = (lon) => Math.floor(norm(lon) / 30) % 12;

export const SIGNS = [
  { name: 'Aries', glyph: '♈\uFE0E', element: 'Fire', modality: 'cardinal', kind: 'Fire, cardinal', theme: 'beginnings and nerve' },
  { name: 'Taurus', glyph: '♉\uFE0E', element: 'Earth', modality: 'fixed', kind: 'Earth, fixed', theme: 'patience and the senses' },
  { name: 'Gemini', glyph: '♊\uFE0E', element: 'Air', modality: 'mutable', kind: 'Air, mutable', theme: 'curiosity and talk' },
  { name: 'Cancer', glyph: '♋\uFE0E', element: 'Water', modality: 'cardinal', kind: 'Water, cardinal', theme: 'home and care' },
  { name: 'Leo', glyph: '♌\uFE0E', element: 'Fire', modality: 'fixed', kind: 'Fire, fixed', theme: 'warmth and being seen' },
  { name: 'Virgo', glyph: '♍\uFE0E', element: 'Earth', modality: 'mutable', kind: 'Earth, mutable', theme: 'craft and attention' },
  { name: 'Libra', glyph: '♎\uFE0E', element: 'Air', modality: 'cardinal', kind: 'Air, cardinal', theme: 'balance and partnership' },
  { name: 'Scorpio', glyph: '♏\uFE0E', element: 'Water', modality: 'fixed', kind: 'Water, fixed', theme: 'depth and change' },
  { name: 'Sagittarius', glyph: '♐\uFE0E', element: 'Fire', modality: 'mutable', kind: 'Fire, mutable', theme: 'travel and meaning' },
  { name: 'Capricorn', glyph: '♑\uFE0E', element: 'Earth', modality: 'cardinal', kind: 'Earth, cardinal', theme: 'work and long horizons' },
  { name: 'Aquarius', glyph: '♒\uFE0E', element: 'Air', modality: 'fixed', kind: 'Air, fixed', theme: 'ideas and community' },
  { name: 'Pisces', glyph: '♓\uFE0E', element: 'Water', modality: 'mutable', kind: 'Water, mutable', theme: 'dreams and compassion' },
];

export const HOUSES = [
  'yourself and how you come across',
  'money and what you value',
  'conversations and your surroundings',
  'home and family',
  'creativity and pleasure',
  'daily work and care',
  'partnership',
  'what you share with others',
  'learning and travel',
  'work and reputation',
  'friends and hopes',
  'rest and what is hidden',
];

export const ROMAN_HOUSES = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

export const CLASSICAL_NAMES = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'];
export const OUTER_NAMES = ['Uranus', 'Neptune', 'Pluto'];
export const NODE_NAMES = ['North Node', 'South Node'];
export const ALL_PLANET_NAMES = [...CLASSICAL_NAMES, ...OUTER_NAMES];
export const ALL_BODY_NAMES = [...ALL_PLANET_NAMES, ...NODE_NAMES];

export const BODY_META = {
  Sun: {
    glyph: '☉', colour: '#ffd36b', size: 11, skin: ['#fffbe2', '#ffc94d', '#b9650f'],
    theme: 'identity and vitality', natalTheme: 'your sense of self',
    fact: 'Its light takes about eight minutes to reach you.',
    question: 'Where do you want to be seen today?',
  },
  Moon: {
    glyph: '☽', colour: '#e9edf5', size: 10, skin: ['#ffffff', '#c9cdd8', '#5d6273'],
    theme: 'feeling and habit', natalTheme: 'your feelings and habits',
    fact: 'It keeps the same face turned toward Earth.',
    question: 'What would feel like looking after yourself?',
  },
  Mercury: {
    glyph: '☿', colour: '#b9c4cc', size: 5, skin: ['#e6ebee', '#98a5ae', '#3d474e'],
    theme: 'thought and messages', natalTheme: 'how you think and talk',
    fact: 'A year there lasts 88 of our days.',
    question: 'What needs saying, and to whom?',
  },
  Venus: {
    glyph: '♀', colour: '#f3d6c4', size: 7, skin: ['#fff2e6', '#e6bfa0', '#86573c'],
    theme: 'love and taste', natalTheme: 'what you love',
    fact: 'It takes longer to turn once than to circle the Sun.',
    question: 'What do you want to enjoy or make beautiful?',
  },
  Mars: {
    glyph: '♂', colour: '#e0795a', size: 6, skin: ['#ffc0a0', '#c9603f', '#5d2314'],
    theme: 'drive and conflict', natalTheme: 'how you act',
    fact: 'It holds Olympus Mons, the tallest known volcano.',
    question: 'Where is your energy asking to go?',
  },
  Jupiter: {
    glyph: '♃', colour: '#d9b48c', size: 9, skin: ['#fff0da', '#cfa377', '#6d4a2c'],
    theme: 'growth and good fortune', natalTheme: 'where you grow',
    fact: 'It outweighs all the other planets put together, twice over.',
    question: 'What is ready to grow?',
  },
  Saturn: {
    glyph: '♄', colour: '#d8c690', size: 8, skin: ['#fff6d2', '#cdb676', '#6b5a2e'],
    theme: 'limits and staying power', natalTheme: 'your commitments',
    fact: 'On average it is less dense than water.',
    question: 'What is worth sticking with?',
  },
  Uranus: {
    glyph: '♅', colour: '#9cd6de', size: 7, skin: ['#e7fbff', '#8fcad2', '#396871'],
    theme: 'change and surprise', natalTheme: 'where you break the mold',
    fact: 'It rotates on its side, tilted nearly 98° to its orbit.',
    question: 'Where could a different approach wake things up?',
  },
  Neptune: {
    glyph: '♆', colour: '#97aee8', size: 7, skin: ['#e6edff', '#7b95dc', '#2f427a'],
    theme: 'dreams and longing', natalTheme: 'what you dream of',
    fact: 'It takes 165 Earth years to finish one trip around the Sun.',
    question: 'What asks for stillness before it asks for proof?',
  },
  Pluto: {
    glyph: '♇', colour: '#c5a8d9', size: 5, skin: ['#f2e8f8', '#ad8dc4', '#4e3961'],
    theme: 'depth and renewal', natalTheme: 'what transforms you',
    fact: 'Its orbit is tilted 17° and dips inside Neptune’s for twenty years at a time.',
    question: 'What old layer are you ready to shed?',
  },
  'North Node': {
    glyph: '☊', colour: '#e6c989', size: 4, skin: ['#fff1cc', '#d4b06a', '#6d5220'],
    theme: 'unfamiliar growth', natalTheme: 'where you are stretching forward',
    fact: 'It is a calculated crossing point where the Moon’s orbit rises north of the Sun’s path.',
    question: 'What unfamiliar step feels quietly worth trying?',
  },
  'South Node': {
    glyph: '☋', colour: '#c8bea8', size: 4, skin: ['#f0ebe0', '#a99e88', '#524b3d'],
    theme: 'familiar ground and release', natalTheme: 'what already comes naturally',
    fact: 'Opposite the North Node, it marks where the Moon’s orbit dips south of the Sun’s path.',
    question: 'Which old habit can you thank and set down?',
  },
};

export const PHASE_NAMES = [
  'New Moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous',
  'Full Moon', 'Waning gibbous', 'Last quarter', 'Waning crescent',
];

export const ASPECT_DEFS = [
  { angle: 0, name: 'conjunction', verb: 'meets', meaning: 'the two run together', colour: '#f4d078' },
  { angle: 60, name: 'sextile', verb: 'is sextile', meaning: 'an easy opening if you take it', colour: '#8ec9c2' },
  { angle: 90, name: 'square', verb: 'squares', meaning: 'some friction worth working through', colour: '#e08b6f' },
  { angle: 120, name: 'trine', verb: 'trines', meaning: 'things can flow here', colour: '#86b2e6' },
  { angle: 180, name: 'opposition', verb: 'opposes', meaning: 'a pull between two sides to balance', colour: '#d97fa3' },
];

export const phaseNameFromAngle = (angle) => PHASE_NAMES[Math.floor(((norm(angle) + 22.5) % 360) / 45)];

export function formatDeg(lon, withMinutes = false) {
  const n = norm(lon);
  const s = SIGNS[signIndex(n)];
  const deg = Math.floor(n % 30);
  if (!withMinutes) return `${s.name} ${deg}°`;
  const min = Math.floor((n % 1) * 60);
  return `${deg}°${String(min).padStart(2, '0')}′ ${s.name}`;
}

export function houseOf(lon, asc) {
  return asc === null || asc === undefined ? null : ((signIndex(lon) - signIndex(asc) + 12) % 12) + 1;
}

/** Mean lunar ascending node longitude (matches public/chart-explorer.js). */
export function meanNorthNode(date) {
  const t = (date.getTime() / DAY_MS + 2440587.5 - 2451545) / 36525;
  return norm(125.04452 - 1934.136261 * t + 0.0020708 * t * t + (t * t * t) / 450000);
}

let libPromise = null;
export function loadAstronomy() {
  if (typeof window !== 'undefined' && window.Astronomy) return Promise.resolve(window.Astronomy);
  if (libPromise) return libPromise;
  libPromise = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = new URL('../astronomy-engine.js', import.meta.url);
    s.onload = () => resolve(window.Astronomy);
    s.onerror = () => { libPromise = null; s.remove(); reject(Error('astronomy-engine failed to load')); };
    document.head.appendChild(s);
  });
  return libPromise;
}

export function bodyLongitude(A, name, date) {
  if (name === 'Sun') return norm(A.SunPosition(date).elon);
  if (name === 'Moon') return norm(A.EclipticGeoMoon(date).lon);
  if (name === 'North Node') return meanNorthNode(date);
  if (name === 'South Node') return norm(meanNorthNode(date) + 180);
  return norm(A.Ecliptic(A.GeoVector(name, date, true)).elon);
}

/** Centered daily motion in degrees/day using ±12h around `date`. */
export function dailyMotion(A, name, date) {
  const t = date.getTime();
  const prev = bodyLongitude(A, name, new Date(t - DAY_MS / 2));
  const next = bodyLongitude(A, name, new Date(t + DAY_MS / 2));
  return wrap(next - prev);
}

const RETRO_CAPABLE = new Set(['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto']);

export function lunarAgeDays(A, date) {
  const t = date.getTime();
  // Search slightly past one synodic month back; advance if another New Moon fell before `date`.
  let prev = A.SearchMoonPhase(0, new Date(t - 32 * DAY_MS), 40)?.date || null;
  if (!prev) return (norm(A.MoonPhase(date)) / 360) * SYNODIC_DAYS;
  if (prev.getTime() > t) {
    prev = A.SearchMoonPhase(0, new Date(t - 34 * DAY_MS), 40)?.date || prev;
  } else {
    let guard = 0;
    while (guard++ < 3) {
      const next = A.SearchMoonPhase(0, new Date(prev.getTime() + 10 * DAY_MS), 30)?.date;
      if (next && next.getTime() <= t) prev = next;
      else break;
    }
  }
  const age = (t - prev.getTime()) / DAY_MS;
  return Math.max(0, Math.min(SYNODIC_DAYS, age));
}

export function skySnapshot(A, date = new Date(), { includeOuter = false, includeNodes = false } = {}) {
  const names = [
    ...CLASSICAL_NAMES,
    ...(includeOuter ? OUTER_NAMES : []),
    ...(includeNodes ? NODE_NAMES : []),
  ];
  const bodies = names.map((name) => {
    const meta = BODY_META[name];
    const lon = bodyLongitude(A, name, date);
    const motion = dailyMotion(A, name, date);
    const retro = RETRO_CAPABLE.has(name) && motion < 0;
    return { name, ...meta, lon, motion, retro };
  });
  const phaseAngle = norm(A.MoonPhase(date));
  const lit = Math.round(A.Illumination('Moon', date).phase_fraction * 100);
  const ageDays = lunarAgeDays(A, date);
  return {
    date,
    bodies,
    phaseAngle,
    lit,
    ageDays,
    phaseName: phaseNameFromAngle(phaseAngle),
    retrogrades: bodies.filter((b) => b.retro),
  };
}

const stationCache = new Map();
const cacheDateKey = (d) => `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;

/** Next retrograde or direct station for Mercury..Pluto within the next `maxDays` days. */
export function nextStation(A, name, date = new Date(), maxDays = 260) {
  if (!RETRO_CAPABLE.has(name)) return null;
  const key = `${name}:${cacheDateKey(date)}:${maxDays}`;
  if (stationCache.has(key)) return stationCache.get(key);
  const start = date.getTime();
  const startMotion = dailyMotion(A, name, date);
  const retroNow = startMotion < 0;
  const stepDays = (name === 'Mercury' || name === 'Venus' || name === 'Mars') ? 2 : 5;
  let prevT = start;
  let prevM = startMotion;
  let found = null;
  for (let d = stepDays; d <= maxDays; d += stepDays) {
    const curT = start + d * DAY_MS;
    const curM = dailyMotion(A, name, new Date(curT));
    if ((prevM < 0) !== (curM < 0)) {
      let lo = prevT;
      let hi = curT;
      const loNeg = prevM < 0;
      for (let i = 0; i < 14 && hi - lo > HOUR_MS; i++) {
        const mid = (lo + hi) / 2;
        if ((dailyMotion(A, name, new Date(mid)) < 0) === loNeg) lo = mid;
        else hi = mid;
      }
      const at = new Date((lo + hi) / 2);
      found = {
        name,
        retroNow,
        turnsTo: retroNow ? 'direct' : 'retrograde',
        at,
        lon: bodyLongitude(A, name, at),
      };
      break;
    }
    prevT = curT;
    prevM = curM;
  }
  if (stationCache.size > 400) stationCache.clear();
  stationCache.set(key, found);
  return found;
}

/** Next time the Moon changes tropical zodiac sign, bisected to minute accuracy. */
export function nextMoonIngress(A, date = new Date()) {
  const start = date.getTime();
  const startSign = signIndex(bodyLongitude(A, 'Moon', date));
  const stepMs = 6 * HOUR_MS;
  let lo = start;
  let hi = start;
  let targetSign = (startSign + 1) % 12;
  for (let i = 1; i <= 16; i++) {
    const t = start + i * stepMs;
    const s = signIndex(bodyLongitude(A, 'Moon', new Date(t)));
    if (s !== startSign) {
      hi = t;
      lo = t - stepMs;
      targetSign = s;
      break;
    }
  }
  if (hi === lo) return null;
  for (let i = 0; i < 12 && hi - lo > 6e4; i++) {
    const mid = (lo + hi) / 2;
    if (signIndex(bodyLongitude(A, 'Moon', new Date(mid))) === startSign) lo = mid;
    else hi = mid;
  }
  return { signIndex: targetSign, signName: SIGNS[targetSign].name, at: new Date((lo + hi) / 2) };
}

function safeEclipse(fn, date, kindLabel) {
  try {
    const r = fn(date);
    if (!r?.peak?.date) return null;
    return {
      type: kindLabel,
      kind: r.kind || kindLabel,
      obscuration: r.obscuration ?? null,
      at: r.peak.date,
    };
  } catch {
    return null;
  }
}

export function moonDetails(A, date = new Date()) {
  const phaseAngle = norm(A.MoonPhase(date));
  const lit = Math.round(A.Illumination('Moon', date).phase_fraction * 100);
  const ageDays = lunarAgeDays(A, date);
  const moonLon = bodyLongitude(A, 'Moon', date);
  const sunLon = bodyLongitude(A, 'Sun', date);
  const northNodeLon = meanNorthNode(date);
  const southNodeLon = norm(northNodeLon + 180);
  const nextPhases = [
    ['New Moon', 0], ['First quarter', 90], ['Full Moon', 180], ['Last quarter', 270],
  ].map(([name, angle]) => ({
    name,
    angle,
    at: A.SearchMoonPhase(angle, date, 40)?.date || null,
  })).filter((p) => p.at).sort((a, b) => a.at - b.at);
  const nextIngress = nextMoonIngress(A, date);
  const nextLunarEclipse = safeEclipse((d) => A.SearchLunarEclipse(d), date, 'lunar');
  const nextSolarEclipse = safeEclipse((d) => A.SearchGlobalSolarEclipse(d), date, 'solar');
  const nodeDist = Math.min(Math.abs(wrap(moonLon - northNodeLon)), Math.abs(wrap(moonLon - southNodeLon)));
  return {
    date,
    ageDays,
    synodicDays: SYNODIC_DAYS,
    phaseAngle,
    lit,
    phaseName: phaseNameFromAngle(phaseAngle),
    moonLon,
    sunLon,
    northNodeLon,
    southNodeLon,
    nodeDist,
    nextPhases,
    nextIngress,
    nextLunarEclipse,
    nextSolarEclipse,
  };
}

const PERSONAL = new Set(['Sun', 'Moon', 'Mercury', 'Venus', 'Mars']);

/**
 * Major aspects within `orb` degrees.
 * If `listB` is null, finds unique intra-chart aspects inside `listA`.
 * Otherwise finds cross-chart aspects between `listA` (inner) and `listB` (outer).
 */
export function findAspects(listA, listB = null, orb = 5) {
  const out = [];
  const check = (a, b) => {
    const apart = Math.abs(wrap(a.lon - b.lon));
    for (const def of ASPECT_DEFS) {
      const off = Math.abs(apart - def.angle);
      if (off <= orb) {
        out.push({
          a: a.name,
          b: b.name,
          angle: def.angle,
          name: def.name,
          verb: def.verb,
          meaning: def.meaning,
          colour: def.colour,
          orb: off,
          exact: off < 1,
          personal: PERSONAL.has(a.name) && PERSONAL.has(b.name),
        });
      }
    }
  };
  if (listB === null) {
    for (let i = 0; i < listA.length; i++) {
      for (let j = i + 1; j < listA.length; j++) check(listA[i], listA[j]);
    }
  } else {
    for (const a of listA) for (const b of listB) check(a, b);
  }
  return out.sort((x, y) => Number(y.personal) - Number(x.personal) || x.orb - y.orb);
}
