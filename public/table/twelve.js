// The twelve nights: an old midwinter custom, 25 December to 5 January, a night for each month of the coming year.
// The nights drawn are kept here on the device; each card also lands in the journal on the day it was turned.
const KEY = 'mm_twelve_v1', ASKED = 'mm_twelve_asked';
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const ORDINALS = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'last'];
const today = (d) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

/** Which night it is, and the year those nights look toward. Null out of season. */
export function nightNow(d = new Date()) {
  if (d.getMonth() === 11 && d.getDate() >= 25) return { night: d.getDate() - 24, year: d.getFullYear() + 1 };
  if (d.getMonth() === 0 && d.getDate() <= 5) return { night: d.getDate() + 7, year: d.getFullYear() };
  return null;
}
export function loadNights(year) {
  try { const s = JSON.parse(window.localStorage.getItem(KEY) || 'null'); if (s?.year === year) { for (const n of Object.values(s.nights)) n.deck ||= s.deck; return s; } } catch (_) {}
  return { year, deck: null, nights: {} };
}
export function saveNights(s) { try { window.localStorage.setItem(KEY, JSON.stringify(s)); } catch (_) {} }
/** Tonight, how far they've got, and which month is drawn next (0 when they're caught up). */
export function twelveStatus(d = new Date()) {
  const now = nightNow(d);
  if (!now) return null;
  const saved = loadNights(now.year), drawn = MONTHS.map((_, i) => Boolean(saved.nights[i + 1]?.seen));
  const next = drawn.slice(0, now.night).indexOf(false) + 1;
  return { ...now, drawn, next, behind: drawn.slice(0, now.night - 1).filter((x) => !x).length };
}
/** The crow brings it up once a day, and only while there is a night left to draw. */
export function twelveNudge() {
  const s = twelveStatus();
  if (!s?.next) return null;
  try { if (window.localStorage.getItem(ASKED) === today(new Date())) return null; } catch (_) { return null; }
  return { text: `It’s the ${ORDINALS[s.night - 1]} of the twelve nights. ${s.next < s.night ? `There’s time to catch up. Shall we start with ${MONTHS[s.next - 1]}?` : `Shall we see what ${MONTHS[s.next - 1]} has to say?`}`, seen: () => { try { window.localStorage.setItem(ASKED, today(new Date())); } catch (_) {} } };
}

/** The bird's words the first time the mat comes out: what these nights are, why they matter, what to do. */
export function twelveIntro() {
  const s = twelveStatus(), month = MONTHS[s.next - 1];
  return [
    'These are the twelve nights, from Christmas to Epiphany. In Germany and Austria they’re called the Rauhnächte, often read as the smoke nights.',
    'People saw them as a time outside the ordinary year. They carried smoke through their homes and stables, and watched for signs.',
    'Each night speaks for one month of the year to come. So we draw one card a night, listen, and write down what we see.',
    `${s.behind ? `You’ve joined on the ${ORDINALS[s.night - 1]} night, and there’s time to catch up. ` : ''}Shuffle until it feels right, then draw ${month}’s card.`,
  ];
}
/** Whether they've heard it this winter. Asking marks it as heard. */
export function metTwelve(year) {
  try { const heard = window.localStorage.getItem('mm_twelve_intro') === String(year); window.localStorage.setItem('mm_twelve_intro', String(year)); return heard; } catch (_) { return true; }
}
