// The bird's book: short pages on the things someone meets at the table. It opens from the book by his lantern.
import * as reader from './reader.js?v=64';

const el = (tag, className, ...kids) => { const n = document.createElement(tag); if (className) n.className = className; n.append(...kids); return n; };

// [angle, name, what it may mean]
const ANGLES = [
  ['0°', 'Conjunction', 'The two may act as one, each turning the other up.'],
  ['60°', 'Sextile', 'Can be an easy opening, if you take it.'],
  ['90°', 'Square', 'Friction that may push you to do something.'],
  ['120°', 'Trine', 'Things may flow without much effort.'],
  ['180°', 'Opposition', 'A pull between two sides, asking for balance.'],
];
const ASPECTS = [
  ['What an aspect is', 'A planet’s sign says where it is. An aspect is the angle between two planets, as we see them from Earth.'],
  ['Building, peak, fading', 'The faster planet catches up to an angle (building), hits it exactly (peak), then moves past (fading). It still counts for a few degrees either side. That room is called the orb. Here it is 2.5° (5° with the Moon), and a little tighter against your birth chart: 2° (4° with the Moon).'],
  ['Why these angles', 'It is old geometry. Count the signs between the two. Four signs apart share an element, so they tend to agree. Two apart have elements that get along. Three apart have elements that clash. Opposite signs face each other.'],
];

export function showBirdBook() {
  if (document.querySelector('.deck-intro')) return;
  const sheet = el('dialog', 'deck-intro event-intro bird-book');
  sheet.setAttribute('aria-label', 'The bird’s book');
  const panel = el('div', 'deck-intro-panel'), head = el('div', 'deck-intro-head'), body = el('div', 'deck-intro-story');
  const dismiss = () => { reader.stop(); if (sheet.open) sheet.close(); sheet.remove(); };
  const close = el('button', 'is-close', '✕');
  close.type = 'button';
  close.setAttribute('aria-label', 'Close');
  close.addEventListener('click', dismiss);
  const say = el('button', 'event-read');
  say.type = 'button';
  say.innerHTML = reader.speakerIcon;
  const label = (on) => { say.classList.toggle('is-on', on); say.setAttribute('aria-pressed', String(on)); say.setAttribute('aria-label', on ? 'Stop reading' : 'Read this aloud'); };
  label(false);
  say.addEventListener('click', () => {
    if (say.classList.contains('is-on')) { reader.stop(); return; }
    reader.wake();
    label(true);
    const words = ['Angles in the sky.', ...ASPECTS.slice(0, 2).map(([h, t]) => `${h}. ${t}`), ...ANGLES.map(([a, n, m]) => `${n}, ${a}. ${m}`), `${ASPECTS[2][0]}. ${ASPECTS[2][1]}`].join(' ');
    reader.read(words, () => label(false), reader.BIRD);
  });
  head.append(el('div', 'sheet-handle'), el('h2', '', 'The bird’s book'), say, close, el('p', '', 'Angles in the sky'));
  const part = ([h, t]) => el('section', '', el('h3', '', h), el('p', '', t));
  const list = el('dl', 'book-angles', ...ANGLES.map(([a, n, m]) => el('div', '', el('dt', '', el('b', '', a), n), el('dd', '', m))));
  body.append(part(ASPECTS[0]), part(ASPECTS[1]), list, part(ASPECTS[2]));
  panel.append(head, body);
  sheet.append(panel);
  sheet.addEventListener('click', (e) => { if (e.target === sheet) dismiss(); });
  sheet.addEventListener('cancel', (e) => { e.preventDefault(); dismiss(); });
  document.body.append(sheet);
  sheet.showModal();
}
