// The bird's book: short pages on the things someone meets at the table. It opens from the book by his lantern.
import { retroDiagram } from './retro-diagram.js?v=1';
import * as reader from './reader.js?v=72';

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

const RETRO = [
  ['What it is', 'Sometimes a planet seems to move backward against the stars. It doesn’t really. Earth and the other planets circle the Sun at different speeds, so our view of them shifts.'],
  ['Passing on the highway', 'When one car passes another, the slower one can seem to slide backward against the far hills, though both are driving forward.'],
  ['What it may suggest', 'A time for that planet’s matters to turn inward or double back: revisiting, rethinking, trying again. With Mercury, messages may cross and old threads may resurface.'],
  ['Why an angle can repeat', 'A planet that backs up can cross the same angle again, so one aspect may peak as many as three times.'],
];
const part = ([h, t]) => el('section', '', el('h3', '', h), el('p', '', t));
const say = (pairs) => pairs.map(([h, t]) => `${h}. ${t}`).join(' ');

// Each page: what it is called, what goes on it, and how it reads aloud. A new subject is a new line here.
const PAGES = {
  angles: {
    title: 'Angles in the sky',
    lead: 'Aspects, and how long they last',
    build: () => ({ nodes: [part(ASPECTS[0]), part(ASPECTS[1]), el('dl', 'book-angles', ...ANGLES.map(([a, n, m]) => el('div', '', el('dt', '', el('b', '', a), n), el('dd', '', m)))), part(ASPECTS[2])] }),
    words: () => ['Angles in the sky.', say(ASPECTS.slice(0, 2)), ...ANGLES.map(([a, n, m]) => `${n}, ${a}. ${m}`), say(ASPECTS.slice(2))].join(' '),
  },
  retrograde: {
    title: 'Retrograde',
    lead: 'Why a planet seems to back up',
    build: () => { const picture = retroDiagram(); return { nodes: [part(RETRO[0]), picture.node, ...RETRO.slice(1).map(part)], stop: picture.stop }; },
    words: () => `Retrograde. ${say(RETRO)}`,
  },
};

export function showBirdBook(first = 'angles') {
  if (document.querySelector('.deck-intro')) return;
  const sheet = el('dialog', 'deck-intro event-intro bird-book');
  sheet.setAttribute('aria-label', 'The bird’s book');
  const panel = el('div', 'deck-intro-panel'), head = el('div', 'deck-intro-head'), body = el('div', 'deck-intro-story');
  let open = null, shown = null;
  const leave = () => { reader.stop(); shown?.stop?.(); };
  const dismiss = () => { leave(); if (sheet.open) sheet.close(); sheet.remove(); };
  const close = el('button', 'is-close', '✕');
  close.type = 'button';
  close.setAttribute('aria-label', 'Close');
  close.addEventListener('click', dismiss);
  const read = el('button', 'event-read');
  read.type = 'button';
  read.innerHTML = reader.speakerIcon;
  const label = (on) => { read.classList.toggle('is-on', on); read.setAttribute('aria-pressed', String(on)); read.setAttribute('aria-label', on ? 'Stop reading' : 'Read this aloud'); };
  read.addEventListener('click', () => {
    if (read.classList.contains('is-on')) { reader.stop(); return; }
    reader.wake();
    label(true);
    reader.read(PAGES[open].words(), () => label(false), reader.BIRD);
  });
  const lead = el('p');
  head.append(el('div', 'sheet-handle'), el('h2', '', 'The bird’s book'), read, close, lead);
  const link = (className, text, to) => { const b = el('button', className, text); b.type = 'button'; b.addEventListener('click', () => turn(to)); return b; };
  function turn(to) {
    leave();
    label(false);
    open = PAGES[to] ? to : null;
    read.hidden = !open;
    lead.textContent = open ? PAGES[open].title : 'Contents';
    shown = open ? PAGES[open].build() : null;
    body.replaceChildren(...(open
      ? [link('book-back', '‹ Contents', null), ...shown.nodes]
      : Object.entries(PAGES).map(([key, page]) => { const b = link('book-entry', '', key); b.append(el('b', '', page.title), el('span', '', page.lead)); return b; })));
    body.scrollTop = 0;
    panel.scrollTop = 0;
  }
  panel.append(head, body);
  sheet.append(panel);
  sheet.addEventListener('click', (e) => { if (e.target === sheet) dismiss(); });
  sheet.addEventListener('cancel', (e) => { e.preventDefault(); dismiss(); });
  document.body.append(sheet);
  turn(first);
  sheet.showModal();
}
