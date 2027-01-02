// The story told before a seasonal ritual begins: what it is, where it comes from, what you do.
// One shape for every event. A new one needs only its words:
// { id, season, title, when, sections: [{ heading, text, image?: { src, caption, focus } }], begin, resume }
// It wears the deck introduction's sheet, which rises from the bottom.
import * as reader from './reader.js?v=93';

const el = (tag, className = '', text = '') => {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
};
const key = (story) => `mm_event_intro_${story.id}`;
export function heardIntro(story) {
  try { return window.localStorage.getItem(key(story)) === String(story.season); } catch (_) { return true; }
}

/** onBegin runs when they choose to go on. Without it the story is only being read again. */
export function showEventIntro(story, { onBegin, started = false } = {}) {
  if (document.querySelector('.deck-intro')) return;
  const sheet = el('dialog', 'deck-intro event-intro');
  sheet.setAttribute('aria-label', story.title);
  const panel = el('div', 'deck-intro-panel'), head = el('div', 'deck-intro-head'), body = el('div', 'deck-intro-story'), foot = el('div', 'deck-intro-foot');
  const dismiss = (then) => { reader.stop(); if (sheet.open) sheet.close(); sheet.remove(); then?.(); };
  const close = el('button', 'is-close', '✕');
  close.type = 'button';
  close.setAttribute('aria-label', 'Close');
  close.addEventListener('click', () => dismiss());
  // The whole story aloud, for anyone who would rather listen. A second press stops it.
  const say = el('button', 'event-read');
  say.type = 'button';
  say.innerHTML = reader.speakerIcon;
  const label = (on) => { say.classList.toggle('is-on', on); say.setAttribute('aria-pressed', String(on)); say.setAttribute('aria-label', on ? 'Stop reading' : 'Read this aloud'); };
  label(false);
  say.addEventListener('click', () => {
    if (say.classList.contains('is-on')) { reader.stop(); return; }
    reader.wake();
    label(true);
    reader.read([story.title, story.when, ...story.sections.flatMap((part) => [part.heading, part.text])].map((line) => /[.!?]$/.test(line) ? line : `${line}.`).join(' '), () => label(false));
  });
  head.append(el('div', 'sheet-handle'), el('h2', '', story.title), say, close, el('p', '', story.when));
  for (const part of story.sections) {
    body.append(el('h3', '', part.heading), el('p', '', part.text));
    if (!part.image) continue;
    const figure = el('figure'), img = el('img');
    img.src = part.image.src; img.alt = part.image.caption; img.loading = 'lazy'; img.decoding = 'async';
    img.style.objectPosition = part.image.focus || '50% 50%';
    figure.append(img, el('figcaption', '', part.image.caption));
    body.append(figure);
  }
  const go = el('button', 'is-main', onBegin ? (started ? story.resume : story.begin) : 'Done');
  go.type = 'button';
  go.addEventListener('click', () => {
    if (onBegin) try { window.localStorage.setItem(key(story), String(story.season)); } catch (_) {}
    dismiss(onBegin);
  });
  foot.append(go);
  panel.append(head, body, foot);
  sheet.append(panel);
  sheet.addEventListener('click', (e) => { if (e.target === sheet) dismiss(); });
  sheet.addEventListener('cancel', (e) => { e.preventDefault(); dismiss(); });
  for (const type of ['pointerdown', 'pointerup', 'keydown']) sheet.addEventListener(type, (e) => e.stopPropagation());
  document.body.appendChild(sheet);
  sheet.showModal();
  close.blur();
}
