// Brings the birth chart into a card reading. Everything is worked out here on the device; only the resulting
// signs and contacts go out with the cards. The birth date, time and town never do.
import { loadNatal, chartFor, transits, houseOf, signIndex, birthForm } from './natal.js?v=7';

const CHOICE = 'mmtc-chart-reading';
export const SIGN_NAMES = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];
const ELEMENTS = ['Fire', 'Earth', 'Air', 'Water'];
const signOf = (lon) => SIGN_NAMES[signIndex(lon)];
const elementOf = (lon) => ELEMENTS[signIndex(lon) % 4];

// The Golden Dawn's pairing of the Major Arcana with signs and planets, matched by name because
// older decks number Strength and Justice the other way round.
const MAJORS = [
  [/^(the )?fool$/i, 'Uranus'], [/^(the )?magician$/i, 'Mercury'], [/^(the )?high priestess$/i, 'Moon'], [/^(the )?empress$/i, 'Venus'],
  [/^(the )?emperor$/i, 'Aries'], [/^(the )?hierophant$/i, 'Taurus'], [/^(the )?lovers?$/i, 'Gemini'], [/^(the )?chariot$/i, 'Cancer'],
  [/^strength$/i, 'Leo'], [/^(the )?hermit$/i, 'Virgo'], [/^(the )?wheel( of fortune)?$/i, 'Jupiter'], [/^justice$/i, 'Libra'],
  [/^(the )?hanged man$/i, 'Neptune'], [/^death$/i, 'Scorpio'], [/^temperance$/i, 'Sagittarius'], [/^(the )?devil$/i, 'Capricorn'],
  [/^(the )?tower$/i, 'Mars'], [/^(the )?star$/i, 'Aquarius'], [/^(the )?moon$/i, 'Pisces'], [/^(the )?sun$/i, 'Sun'],
  [/^judge?ment$/i, 'Pluto'], [/^(the )?world$/i, 'Saturn'],
];
const SUITS = [[/wand|baton|sceptre/i, 'Fire'], [/cup/i, 'Water'], [/sword/i, 'Air'], [/pentacle|coin/i, 'Earth']];

let lib = null;
const loadLib = () => (window.Astronomy ? Promise.resolve(window.Astronomy) : (lib ||= new Promise((ok, no) => {
  const s = document.createElement('script');
  s.src = new URL('../astronomy-engine.js', import.meta.url);
  s.onload = () => ok(window.Astronomy);
  s.onerror = () => { lib = null; s.remove(); no(Error('astronomy')); };
  document.head.appendChild(s);
})));

/** The facts a reading may use, in plain lines. `cards` are the face-up cards. */
export function chartFacts(A, record, cards = [], now = new Date()) {
  const chart = chartFor(A, record);
  const known = chart.bodies.filter((b) => !(b.name === 'Moon' && chart.moonUnsure));
  const placed = known.map((b) => {
    const house = houseOf(b.lon, chart.asc);
    return `${b.name} in ${signOf(b.lon)}${house ? `, house ${house}` : ''}`;
  });
  if (chart.asc !== null) placed.push(`${signOf(chart.asc)} rising`);
  const today = chartFor(A, { ...record, instant: now.getTime(), timeUnknown: false });
  const sky = transits(today.bodies, { ...chart, bodies: known })
    .slice(0, 3).map((h) => `Today’s ${h.now} ${h.verb} the reader’s birth ${h.then} (${h.meaning})`);
  // The three placements people know themselves by
  const core = [['Sun', known.find((b) => b.name === 'Sun')?.lon], ['Moon', known.find((b) => b.name === 'Moon')?.lon], ['rising sign', chart.asc]]
    .filter(([, lon]) => Number.isFinite(lon));
  const links = [];
  for (const card of cards) {
    if (card.arcana === 'major') {
      const ruler = MAJORS.find(([name]) => name.test(String(card.name || '').trim()))?.[1];
      if (!ruler) continue;
      if (SIGN_NAMES.includes(ruler)) {
        const own = core.filter(([, lon]) => signOf(lon) === ruler).map(([name]) => name);
        const there = known.filter((b) => signOf(b.lon) === ruler && !own.includes(b.name)).map((b) => b.name);
        if (own.length) links.push(`${card.name} is the card of ${ruler}, the sign of the reader’s ${own.join(' and ')}`);
        else if (there.length) links.push(`${card.name} is the card of ${ruler}, where the reader has ${there.join(' and ')}`);
      } else {
        const b = known.find((x) => x.name === ruler);
        if (b) links.push(`${card.name} is the card of ${ruler === 'Sun' || ruler === 'Moon' ? 'the ' : ''}${ruler}, which the reader has in ${signOf(b.lon)}`);
      }
    } else if (card.arcana === 'minor') {
      const element = SUITS.find(([suit]) => suit.test(card.suitName || card.suit || ''))?.[1];
      const own = core.filter(([, lon]) => elementOf(lon) === element).map(([name]) => name);
      if (element && own.length) links.push(`${card.name} belongs to ${element}, the element of the reader’s ${own.join(' and ')}`);
    }
  }
  const line = core.map(([name, lon]) => name === 'rising sign' ? `${signOf(lon)} rising` : `${signOf(lon)} ${name}`).join(' · ');
  return { line, placed, sky, links: [...new Set(links)].slice(0, 6) };
}

export const wantsChart = () => { try { return localStorage.getItem(CHOICE) === 'on'; } catch { return false; } };
export const setWantsChart = (on) => { try { localStorage.setItem(CHOICE, on ? 'on' : 'off'); } catch { /* lasts for this page */ } };

/** Adds the chart to a reading request, if the reader asked for it. Never blocks the reading. */
export async function addChart(payload, cards) {
  const record = loadNatal();
  if (!record || !wantsChart()) return payload;
  try {
    // A stalled download must not hold the reading up: after a while the cards go by themselves.
    const A = await Promise.race([loadLib(), new Promise((_, no) => setTimeout(no, 6000, Error('slow')))]);
    const f = chartFacts(A, record, cards);
    return { ...payload, chart: { placed: f.placed, sky: f.sky, links: f.links }, sections: [...payload.sections, { id: 'chart', title: 'Your birth chart', plain: f.line }] };
  } catch { return payload; }
}

/** The row in the reading sheet: a switch once there is a chart, or a way to add one. */
export function initChartRow(row) {
  const paint = async () => {
    const record = loadNatal();
    row.hidden = false;
    row.replaceChildren();
    if (!record) {
      const add = document.createElement('button');
      add.type = 'button'; add.className = 'chart-add'; add.textContent = 'Add your birth chart to your readings';
      add.addEventListener('click', edit);
      row.append(add);
      return;
    }
    const label = document.createElement('label'), box = document.createElement('input'), text = document.createElement('span'), small = document.createElement('small');
    label.className = 'chart-switch'; box.type = 'checkbox'; box.checked = wantsChart();
    text.textContent = 'Read with my birth chart';
    label.append(text, box);
    box.addEventListener('change', () => { setWantsChart(box.checked); });
    small.textContent = 'Calculated placements and relevant astrological contacts go with the cards. Your birth date, time and town are not sent with the reading.';
    row.append(label, small);
    try { const { line } = chartFacts(await loadLib(), record); if (line) small.textContent = `${line}. ${small.textContent}`; } catch { /* the switch still works */ }
  };
  const edit = () => {
    const host = document.createElement('div');
    host.className = 'sky sky-form-host';
    document.body.append(host);
    // Escape puts away this form, not the reading sheet under it.
    const keys = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); host.replaceChildren(); } };
    window.addEventListener('keydown', keys, true);
    const gone = new MutationObserver(() => { if (!host.querySelector('.sky-birth')) { gone.disconnect(); window.removeEventListener('keydown', keys, true); host.remove(); paint(); } });
    birthForm(host, { record: loadNatal(), onSave: () => {}, forReadings: true });
    gone.observe(host, { childList: true });
    host.addEventListener('pointerdown', (e) => { if (e.target === host) host.replaceChildren(); });
  };
  paint();
  return paint;
}
