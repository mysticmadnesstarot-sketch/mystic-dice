// The day's forecast in plain words, laid over whichever sky instrument is open.
import { loadAstronomy } from './ephemeris.js?v=2';
import { loadNatal } from './natal.js?v=5';
import { dayWeather } from './weather.js?v=76';
import { aspectArches } from './arches.js?v=3';
import { dayPage, skyDates } from './today.js?v=134';
import { dayKey, longDay } from './sky-date.js?v=194';
import * as reader from '../table/reader.js?v=77';

const node = (tag, text = '', className = '') => Object.assign(document.createElement(tag), { textContent: text, className });

// The angle and its dates. A tap opens the bird's page on what the degrees mean.
const why = (x) => {
  const b = node('button', `${x.exact} · ${x.when}`, 'sky-forecast-why');
  b.type = 'button';
  b.addEventListener('click', () => import('../table/bird-book.js?v=2').then((m) => m.showBirdBook()));
  return b;
};

function part(title, f, areas) {
  const box = node('section');
  box.append(node('h3', title), node('h2', f.sky));
  if (!f.items.length) box.append(node('p', 'Nothing is pulling hard. Go at your own pace.'));
  for (const x of f.items) {
    const it = node('article');
    it.append(node('h4', x.title), node('p', x.signs, 'sky-forecast-signs'), node('p', x.weather), node('p', `Handle it: ${x.handle}`), node('p', x.example, 'sky-forecast-scene'), why(x));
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
  let shown = '';
  sheet.hidden = true;
  const ask = node('button', 'Forecast', 'sky-back sky-forecast-btn');
  ask.type = 'button';
  if (into) into.prepend(sheet);
  else { el.querySelector('.sky-top-row').append(ask); el.appendChild(sheet); }

  const show = (on) => {
    sheet.hidden = !on;
    ask.textContent = on ? `See the ${chartName}` : 'Forecast';
    if (!into) card.style.display = on ? 'none' : '';
    const want = on ? dayKey(getMoment()) + JSON.stringify(loadNatal()) : '';
    if (into && on && want === shown) return; // the same day again: leave it, and whatever is being read aloud
    shown = want;
    reader.stop();
    if (!on) return;
    loadAstronomy().then((A) => {
      const moment = getMoment(), day = dayKey(moment), natal = loadNatal();
      const w = dayWeather(A, day, { natal }), mine = dayPage(A, day, { natal }), dates = skyDates(A, day);
      const hear = node('button', 'Read it to me', 'sky-back sky-forecast-hear');
      hear.type = 'button';
      hear.addEventListener('click', () => {
        if (hear.textContent === 'Stop') { reader.stop(); return; }
        reader.wake();
        const words = [...sheet.querySelectorAll('h3, h2, h4:not(.sky-arches h4), p')].map((n) => n.textContent.trim().replace(/([^.!?”"])$/, '$1.')).join(' ');
        reader.read(words, () => { hear.textContent = 'Read it to me'; });
        hear.textContent = 'Stop';
      });
      const back = dates.back.length ? ` Retrograde: ${dates.back.map((x) => x.name).join(', ')}.` : '';
      sheet.replaceChildren(hear, node('p', longDay(moment), 'sky-forecast-day'), node('p', `Moon in ${dates.moon.sign}.${back}`, 'sky-forecast-day'),
        // their own day first, so it matches the check-in they tapped from
        ...(w.you ? [part('You', w.you, mine.areas), part('Everyone', w.everyone, null)] : [part('Everyone', w.everyone, mine.areas), node('p', 'Add your birth chart to get your own forecast.')]));
      // every angle in effect, drawn: the technical view, under the plain words
      const arches = aspectArches(A, moment), jump = node('button', 'All active aspects ↓', 'sky-back sky-arches-jump');
      jump.type = 'button';
      jump.addEventListener('click', () => arches.scrollIntoView({ behavior: 'smooth', block: 'start' }));
      [...sheet.querySelectorAll('.sky-forecast-day')].pop().after(jump);
      sheet.append(arches);
      sheet.scrollTop = 0;
    }).catch(() => {
      shown = ''; sheet.replaceChildren(node('p', 'The sky couldn’t be worked out just now. Try again in a moment.')); });
  };
  ask.addEventListener('click', () => show(sheet.hidden));
  el.addEventListener('mm:forecast-day', () => show(true));
  return { show, isOpen: () => !sheet.hidden };
}
