// The day's forecast in plain words, laid over whichever sky instrument is open.
import { loadAstronomy } from './ephemeris.js?v=2';
import { loadNatal } from './natal.js?v=5';
import { ASPECT_DEFS } from './ephemeris.js?v=2';
import { dayWeather, ahead } from './weather.js?v=91';
import { archMaker } from './arches.js?v=18';
import { dayPage, skyDates } from './today.js?v=149';
import { dayKey, longDay } from './sky-date.js?v=209';
import * as reader from '../table/reader.js?v=92';

const icon = (d) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const SPEAKER = icon('<path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>'), STOP = icon('<rect x="6" y="6" width="12" height="12" rx="2"/>');

const SPANS = [['day', 'Today', 1], ['week', 'Week', 7], ['month', 'Month', 30]];
const daysFrom = (day, n) => Array.from({ length: n }, (_, i) => { const [y, m, d] = day.split('-').map(Number); return dayKey(new Date(y, m - 1, d + i, 12)); });
const locked = () => Boolean(window.mmPay?.ready && !window.mmPay.member);

const node = (tag, text = '', className = '') => Object.assign(document.createElement(tag), { textContent: text, className });

// What the degrees mean: a tap opens that page.
const why = (x) => {
  const b = node('button', `What ${ASPECT_DEFS.find((d) => d.verb === x.touch.verb).angle}° means ›`, 'sky-forecast-why');
  b.type = 'button';
  b.addEventListener('click', () => import('../table/bird-book.js?v=2').then((m) => m.showBirdBook()));
  return b;
};

function part(title, f, areas, draw) {
  const box = node('section');
  box.append(node('h3', title), node('h2', f.sky));
  if (!f.items.length) box.append(node('p', 'Nothing is pulling hard. Go at your own pace.'));
  for (const x of f.items) {
    const it = node('article');
    it.append(node('h4', x.title), draw(x.touch), node('p', x.signs, 'sky-forecast-signs'), node('p', x.weather), node('p', `Handle it: ${x.handle}`), node('p', x.example, 'sky-forecast-scene'), why(x));
    box.append(it);
  }
  if (areas) {
    const list = node('div', '', 'sky-forecast-areas');
    for (const a of areas) {
      const row = node('p');
      row.append(node('b', `${a.name}: ${a.word}. `), a.line);
      list.append(row);
    }
    box.append(node('h4', 'By area', 'sky-forecast-by'), list);
  }
  return box;
}

/**
 * Adds the Forecast button to the sky's top row. `card` is what steps aside while the sheet is up.
 * @returns {{ show(on: boolean): void, isOpen(): boolean }}
 */
export function mountForecast(el, { card, getMoment, chartName = 'sky', into = null }) {
  // Given somewhere to live (the orrery's drawer), it is simply part of that view: no button, no second sheet
  const sheet = node('div', '', into ? 'sky-forecast is-inline' : 'sky-forecast');
  let shown = '', span = 'day';
  sheet.hidden = true;
  const ask = node('button', 'Forecast', 'sky-back sky-forecast-btn');
  ask.type = 'button';
  if (into) into.prepend(sheet);
  else { el.querySelector('.sky-top-row').append(ask); el.appendChild(sheet); }

  const show = (on) => {
    sheet.hidden = !on;
    ask.textContent = on ? `See the ${chartName}` : 'Forecast';
    if (!into) card.style.display = on ? 'none' : '';
    const want = on ? dayKey(getMoment()) + JSON.stringify(loadNatal()) + span + locked() : '';
    if (into && on && want === shown) return; // the same day again: leave it, and whatever is being read aloud
    shown = want;
    reader.stop();
    if (!on) return;
    loadAstronomy().then((A) => {
      const moment = getMoment(), day = dayKey(moment), natal = loadNatal();
      const w = dayWeather(A, day, { natal }), mine = dayPage(A, day, { natal }), dates = skyDates(A, day);
      // A speaker beside the date; it turns into a stop square while he reads
      const hear = node('button', '', 'sky-back sky-forecast-hear');
      hear.type = 'button';
      const saying = (on) => { hear.innerHTML = on ? STOP : SPEAKER; hear.dataset.on = on ? '1' : ''; hear.setAttribute('aria-label', on ? 'Stop reading' : 'Read it to me'); };
      saying(false);
      hear.addEventListener('click', () => {
        if (hear.dataset.on) { reader.stop(); return; }
        reader.wake();
        const words = [...sheet.querySelectorAll('h3, h2, h4, p')].map((n) => n.textContent.trim().replace(/([^.!?”"])$/, '$1.')).join(' ');
        reader.read(words, () => saying(false));
        saying(true);
      });
      const draw = archMaker(A, moment);
      const top = node('div', '', 'sky-forecast-top');
      top.append(node('p', `${longDay(moment)} · Moon in ${dates.moon.sign}`, 'sky-forecast-day'), hear);
      const tabs = node('div', '', 'sky-forecast-spans');
      for (const [id, name] of SPANS) {
        const b = node('button', id !== 'day' && locked() ? `🔒 ${name}` : name, 'sky-back');
        b.type = 'button';
        b.setAttribute('aria-pressed', String(span === id));
        b.addEventListener('click', () => { span = id; shown = ''; show(true); });
        tabs.append(b);
      }
      if (span !== 'day') {
        const [, name, n] = SPANS.find(([id]) => id === span);
        const box = node('section');
        box.append(node('h2', `Your ${name.toLowerCase()}`));
        if (locked()) {
          const join = node('button', 'Membership ›', 'sky-back');
          join.type = 'button';
          join.addEventListener('click', () => window.dispatchEvent(new CustomEvent('mm:buy')));
          box.append(node('p', `Members see the ${name.toLowerCase()} ahead: the days something peaks, and what it may feel like. Today stays free.`), join);
        } else {
          const lines = ahead(A, daysFrom(day, n), { natal });
          if (!natal) box.append(node('p', 'This is the sky for everyone. Add your birth chart to make it yours.'));
          for (const x of lines) {
            const it = node('article');
            it.append(node('h4', `${new Date(`${x.day}T12:00`).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })} · ${x.title}`), node('p', x.weather));
            box.append(it);
          }
          if (!lines.length) box.append(node('p', 'Nothing peaks in this stretch. Room to go at your own pace.'));
        }
        sheet.replaceChildren(tabs, top, box);
        sheet.scrollTop = 0;
        return;
      }
      sheet.replaceChildren(tabs, top,
        // their own day first, so it matches the check-in they tapped from
        ...(w.you ? [part('You', w.you, mine.areas, draw), part('Everyone', w.everyone, null, draw)] : [part('Everyone', w.everyone, mine.areas, draw), node('p', 'Add your birth chart to get your own forecast.')]));
      // how to use the pictures belongs with the pictures, under the first one
      sheet.querySelector('.sky-arch')?.after(node('div', 'The fine lines mark the exact moment. Tap a picture to replay its last two days.', 'sky-arch-note'));
      sheet.scrollTop = 0;
    }).catch(() => {
      shown = ''; sheet.replaceChildren(node('p', 'The sky couldn’t be worked out just now. Try again in a moment.')); });
  };
  ask.addEventListener('click', () => show(sheet.hidden));
  el.addEventListener('mm:forecast-day', () => show(true));
  return { show, isOpen: () => !sheet.hidden };
}
