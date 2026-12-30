// What one day's sky was doing, in a few plain lines: the left-hand page of the journal. Pure, so any date works,
// including days before someone had a journal.
import { DAY_MS, SIGNS, signIndex, bodyLongitude, skySnapshot, nextStation, nextMoonIngress, findAspects, phaseNameFromAngle, norm } from './ephemeris.js?v=2';
import { chartFor, transits } from './natal.js?v=5';

const PHASES = [[0, 'New Moon'], [90, 'First quarter Moon'], [180, 'Full Moon'], [270, 'Last quarter Moon']];
const MOVERS = ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto'];
const named = (n) => (n === 'Sun' || n === 'Moon' ? `The ${n}` : n);
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const clock = (d) => d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
const sentence = (s) => `${cap(s)}.`;

/** Midnight at the start of a 'YYYY-MM-DD' day, where the reader is. */
export const dayStart = (key) => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d); };

/**
 * day: 'YYYY-MM-DD'. natal: a saved birth record, or null.
 * sky and you are short lists, most telling first: { text, more }. More than a couple of lines and nobody reads them.
 */
export function daySky(A, day, { natal = null, now = new Date(), most = 2 } = {}) {
  const start = dayStart(day), end = new Date(start); end.setDate(end.getDate() + 1);
  const today = now >= start && now < end;
  const at = today ? now : new Date((start.getTime() + end.getTime()) / 2);
  const inDay = (d) => Boolean(d && d >= start && d < end);
  const sign = (name, when) => SIGNS[signIndex(bodyLongitude(A, name, when))].name;
  const angle = norm(A.MoonPhase(at));
  const moon = { angle, name: phaseNameFromAngle(angle), sign: sign('Moon', at) };
  const bodies = skySnapshot(A, at, { includeOuter: true }).bodies;

  const sky = [];
  for (const [deg, name] of PHASES) {
    const exact = A.SearchMoonPhase(deg, start, 1.2)?.date;
    if (!inDay(exact)) continue;
    let eclipse = null;
    try {
      const e = deg === 180 ? A.SearchLunarEclipse(new Date(start - DAY_MS / 2)) : deg === 0 ? A.SearchGlobalSolarEclipse(new Date(start - DAY_MS / 2)) : null;
      if (inDay(e?.peak?.date)) eclipse = `${cap(e.kind)} ${deg ? 'lunar' : 'solar'} eclipse`;
    } catch { /* the phase alone will do */ }
    sky.push({ text: `${eclipse || name} in ${sign('Moon', exact)}`, more: `Exact at ${clock(exact)}.` });
  }
  for (const name of MOVERS) {
    const turn = nextStation(A, name, start, 5);
    if (inDay(turn?.at)) sky.push({ text: `${name} turns ${turn.turnsTo}`, more: turn.turnsTo === 'direct' ? 'It starts moving forward again.' : 'From here it looks like it’s moving backward for a while.' });
  }
  if (sign('Sun', start) !== sign('Sun', end)) sky.push({ text: `The Sun moves into ${sign('Sun', end)}`, more: '' });
  for (const a of findAspects(bodies.filter((b) => b.name !== 'Moon'), null, 1).sort((x, y) => x.orb - y.orb)) {
    sky.push({ text: `${named(a.a)} ${a.verb} ${named(a.b).replace('The', 'the')}`, more: sentence(a.meaning), a: a.a, b: a.b, verb: a.verb });
  }
  const move = nextMoonIngress(A, start);
  if (inDay(move?.at)) sky.push({ text: `The Moon moves into ${move.signName}`, more: `At ${clock(move.at)}.` });
  const back = bodies.filter((b) => b.retro).map((b) => b.name);

  let you = null; // null: no birth details to go by
  if (natal) {
    try {
      you = transits(bodies, chartFor(A, natal), 2.5).slice(0, most)
        .map((t) => ({ text: `${named(t.now)} ${t.verb} your ${t.then}`, more: sentence(t.meaning), a: t.now, b: t.then, verb: t.verb }));
    } catch { you = null; }
  }
  return { day, today, at, moon, sky: sky.slice(0, most), you, back };
}
