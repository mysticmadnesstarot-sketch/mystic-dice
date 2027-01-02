// The twelve nights: an old midwinter custom, 25 December to 5 January, a night for each month of the coming year.
// The nights drawn are kept here on the device; each card also lands in the journal on the day it was turned.
import { heardIntro } from './event-intro.js?v=49';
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
/** The evening a month's place opens: night 1 is 25 December, night 8 is 1 January. */
export const opensOn = (night) => (night <= 7 ? `Dec ${24 + night}` : `Jan ${night - 7}`);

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
  const seen = () => { try { window.localStorage.setItem(ASKED, today(new Date())); } catch (_) {} };
  // Someone who hasn't had the story yet is told what this is, and offered the story, never "catch up"
  if (!heardIntro(twelveStory(s.year))) return { text: `There’s an old midwinter custom called the Twelve Nights. From 25 December to 5 January, each night’s card speaks for one month of the coming year. It’s not too late to start.`, yes: 'Tell me more', seen };
  return { text: `It’s the ${ORDINALS[s.night - 1]} of the twelve nights. ${s.next < s.night ? `There’s time to catch up. Shall we start with ${MONTHS[s.next - 1]}?` : `Shall we see what ${MONTHS[s.next - 1]} has to say?`}`, yes: 'Draw it', seen };
}

/** The story told before the first card of the season (table/event-intro.js). */
// Pictures from two decks already in the app; their rights and sources are in each deck's manifest.
const art = (deck, file, focus, caption) => ({ src: `/cards/decks/${deck}/cards/${file}.webp`, focus, caption });

export const twelveStory = (season) => ({
  id: 'twelve-nights',
  season,
  title: 'The Twelve Nights',
  object: 'censer', // what stands on the table once they've joined in (cards/render/censer-prop.js)
  when: '25 December to 5 January',
  sections: [
    { heading: 'What it is', text: `A card for each night, and a month for each card. The first night speaks for January ${season}, the second for February, on to December. Together they make a picture of your year.`,
      image: art('tres-riches-heures', 'th-02', '50% 76%', 'February, from the Très Riches Heures, France, 1400s') },
    { heading: 'Where it comes from', text: 'In Austria and southern Germany these are the Rauhnächte, a name often read as “smoke nights”. Households carry incense through their rooms and stables. The old stories say the Wild Hunt rides the sky now, and in places people still hang no washing out, so it can’t get caught.',
      image: art('svyatki-oracle', 'sv-13-fill', '50% 30%', 'Russia keeps these nights too, as Svyatki. Listening in the snow for what’s coming') },
    { heading: 'Why a card', text: 'The old year is done and the new one hasn’t quite started. People have long treated that gap as a time to watch for signs, in dreams, weather and lots cast. We believe what you ask with intention gets an answer worth writing down.',
      image: art('svyatki-oracle', 'sv-05-fill', '50% 22%', 'Svyatki: wax in water, then read the shape') },
    { heading: 'What you do', text: 'Each night, take a quiet minute. Shuffle while you hold that month in mind, draw one card and turn it over. Write what you notice. When that month comes round, read it again.',
      image: art('svyatki-oracle', 'sv-03-fill', '50% 35%', 'A Svyatki vigil by candlelight') },
    { heading: 'If you start late', text: 'Draw the nights you missed, in order. Use any deck you like, and change decks whenever you want. Your cards stay on the mat.' },
  ],
  begin: 'Begin',
  resume: 'Carry on',
});
