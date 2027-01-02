// When the small Moon waits on the table, and what it says. No drawing here, so it can be tested on its own.
import { dayKey, nextMoons } from '../sky/sky-date.js?v=211';

const DAY = 864e5;
const SIGNS = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];
export const signOf = (lon) => SIGNS[Math.floor((((lon % 360) + 360) % 360) / 30)];
// The same twelve areas the orrery names, for the one line about a saved birth chart.
export const HOUSES = ['yourself and how you come across', 'money and what you value', 'conversations and your surroundings', 'home and family', 'creativity and pleasure', 'daily work and care', 'partnership', 'what you share with others', 'learning and travel', 'work and reputation', 'friends and hopes', 'rest and what is hidden'];

const MONTH = 29.530588853 * 864e5, FIRST_NEW = Date.parse('2000-01-06T18:14Z');
/** Is a new or full Moon close enough to be worth working out exactly? Plain averages, never more than 15 hours out. */
export function nearMoon(now) {
  const half = MONTH / 2, off = (((now - FIRST_NEW) % half) + half) % half;
  return Math.min(off, half - off) < 60 * 36e5;
}

/** The new or full Moon that is exact within the next 24 hours, or null. The same moment everywhere, whatever the time zone. */
export function moonFor(A, now = new Date()) {
  const found = nextMoons(A, dayKey(now)).find((m) => m.at > now && m.at - now <= DAY);
  if (!found) return null;
  const { lon } = A.EclipticGeoMoon(found.at);
  return { ...found, id: moonId(found), sign: signOf(lon), lon };
}
export const moonId = (m) => `${m.name}-${m.at.toISOString().slice(0, 10)}`;

const moonAfter = (A, name, now) => A.SearchMoonPhase(name === 'new' ? 0 : 180, now, 40).date;
/** Test and local copies only. ?moon=new or ?moon=full: an hour before the next one. ?moon=2027-01-22T20:00: that local time, with the usual rules. */
export function previewTime(A, value, now = new Date()) {
  if (value === 'new' || value === 'full') return new Date(moonAfter(A, value, now) - 36e5);
  const at = /^\d{4}-\d\d-\d\d(T\d\d:\d\d)?$/.test(value || '') ? new Date(value.includes('T') ? value : `${value}T12:00`) : null;
  return at && !Number.isNaN(+at) ? at : null;
}

export const previewHost = (host) => /(^|\.)test-preview\.|^localhost$|^127\./.test(host);

export function exactLine(moon, now = new Date(), locale = 'en-US') {
  const time = moon.at.toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit', timeZoneName: 'short' });
  const when = dayKey(moon.at) === dayKey(now) ? 'today' : 'tomorrow';
  const date = moon.at.toLocaleDateString(locale, { weekday: 'long', month: 'long', day: 'numeric' });
  return `${moon.at > now ? 'Exact' : 'It was exact'} ${when} at ${time}, ${date}`;
}

export const WORDS = {
  new: {
    title: 'New Moon', candle: 'Clarity',
    line: 'The Moon is dark, and its light is about to return. A good time to name what you are growing.',
    prompt: 'What are you growing?', after: 'Your words have gone up with the smoke. What you are growing is yours to tend.',
    copy: 'In the Jewish calendar each month opens with Rosh Chodesh, kept with added prayers and long held as a special day for women. Its start was once called when witnesses saw the first thin crescent, so it can fall a day or so after the dark Moon. In the Theravada Buddhist calendar, new Moon days are observance days, when many people renew their precepts, meditate and visit a monastery.',
    links: [['My Jewish Learning', 'https://www.myjewishlearning.com/article/rosh-chodesh-101/'], ['Access to Insight', 'https://accesstoinsight.org/ptf/dhamma/sila/uposatha.html']],
  },
  full: {
    title: 'Full Moon', candle: 'Release',
    line: 'The whole face of the Moon is lit. A good time to name what you are releasing.',
    prompt: 'What are you releasing?', after: 'Your words have gone up with the smoke. You can leave them there.',
    copy: 'In Sri Lanka each full Moon is a Poya day, a public holiday when Buddhists go to the temple. In the wider Theravada Buddhist calendar, full Moon days are observance days, when many people renew their precepts, meditate and visit a monastery. Those calendars keep their own count, so their day can fall just before or after this one.',
    links: [['Poya, Wikipedia', 'https://en.wikipedia.org/wiki/Poya'], ['Access to Insight', 'https://accesstoinsight.org/ptf/dhamma/sila/uposatha.html']],
  },
};
export const ourRitual = (kind) => `The candle, the paper and the bowl are our own ritual, not an old custom. At Mystic Madness we light ${kind} at this Moon because we believe intention carries energy. The flame does not do the work for you. It gives your intention a place to begin.`;

const over = (a, b, gap) => Math.min(a.x + a.box.r, b.x + b.box.r) - Math.max(a.x - a.box.l, b.x - b.box.l) + gap > 0
  && Math.min(a.y + a.box.t, b.y + b.box.t) - Math.max(a.y - a.box.b, b.y - b.box.b) + gap > 0;
/** Nothing on the table, no card and no open place in a spread is touching it. */
export const isClear = (spot, box, { items, keepClear }, gap = 0.1) => ![...items, ...keepClear].some((o) => over({ ...spot, box }, o, gap));
/** The first clear spot, best first. Null when the table is full: then nothing is set down. */
export const pickSpot = (spots, box, table, ok = () => true) => spots.find((s) => isClear(s, box, table) && ok(s)) || null;
