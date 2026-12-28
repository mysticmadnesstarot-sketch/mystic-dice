// Wick, the table's crow: one short line when it helps, otherwise quiet. Plain rules, no AI, nothing sent anywhere.
// The reading is the reader's own: Wick never says what a card means.

import { initParchment } from './parchment.js?v=65';

const KEY = 'mm_wick_v1';
const GAP_MS = 25000, LESSON_GAP_MS = 2000, SHOWN_MS = 9000;

const star = (x, y, r) => `M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z`;
const PROPS = {
  card: '<g transform="rotate(14 90 44)"><rect x="83" y="39" width="13" height="20" rx="2" fill="#fbf1dc" stroke="#1f2d5c" stroke-width="1.6"/><path d="' + star(89.5, 49, 4.4) + '" fill="#c96a9a"/></g>',
  die: '<g transform="rotate(-10 90 46)"><rect x="83" y="40" width="14" height="14" rx="3" fill="#fbf1dc" stroke="#1f2d5c" stroke-width="1.6"/><g fill="#1f2d5c"><circle cx="86.6" cy="43.6" r="1.5"/><circle cx="90" cy="47" r="1.5"/><circle cx="93.4" cy="50.4" r="1.5"/></g></g>',
  match: '<path d="M78 46L99 35" stroke="#d8b98a" stroke-width="3" stroke-linecap="round"/><ellipse cx="99" cy="34.6" rx="3.6" ry="3" fill="#ee7f78"/>',
  feather: '<path d="M80 45C90 40 99 45 99 58C90 58 83 53 80 45Z" fill="#3a4170" stroke="#aab4e6" stroke-width="1"/><path d="M80 45L96 55" stroke="#aab4e6" stroke-width="1"/>',
};

const TAIL = `<g stroke-linecap="round" fill="none" stroke-width="5.4">
  <path d="M27 62L6 70" stroke="#171a2b"/><path d="M28 66L10 80" stroke="#171a2b"/>
  <path d="M27 58L18 60" stroke="#c96a9a"/><path d="M18 60L12 61.5" stroke="#ee7f78"/><path d="M12 61.5L7 62.8" stroke="#f2a65e"/><path d="M7 62.8L4 63.5" stroke="#f6cf6a"/></g>`;

const AWAKE = `<svg viewBox="0 0 104 92" aria-hidden="true">${TAIL}
  <path d="M42 76v9m0 0l-6 3m6-3l5 3M57 76v9m0 0l-6 3m6-3l5 3" stroke="#f2a65e" stroke-width="2.4" fill="none" stroke-linecap="round"/>
  <ellipse cx="46" cy="58" rx="25" ry="20" transform="rotate(-18 46 58)" fill="#171a2b" stroke="#8793c9" stroke-width="1.4"/>
  <circle cx="62" cy="34" r="18" fill="#171a2b" stroke="#8793c9" stroke-width="1.4"/>
  <ellipse cx="54" cy="50" rx="13" ry="12" fill="#171a2b"/>
  <path d="M27 53C38 48 54 55 57 68C44 72 30 66 27 53Z" fill="#252a47" stroke="#8793c9" stroke-width="1.1"/>
  <path d="M77 29C86 31 93 36 96 41C89 42 82 42 76 41Z" fill="#3b3f55" stroke="#aab4e6" stroke-width="1"/>
  <circle cx="67" cy="31" r="4.6" fill="#fbf1dc"/><circle cx="68" cy="32" r="2.5" fill="#0b0c14"/>
  <path d="M61.6 30.4Q67 28.6 72.4 30.4L72.4 26L61.6 26Z" fill="#171a2b"/><path d="M61.8 30.4Q67 28.8 72.2 30.4" stroke="#8793c9" stroke-width="1" fill="none"/>
  <path class="wick-star" d="${star(86, 16, 8)}" fill="#8fd3c6"/></svg>`;

const ASLEEP = `<svg viewBox="0 0 104 92" aria-hidden="true">${TAIL}
  <ellipse cx="47" cy="64" rx="27" ry="21" fill="#171a2b" stroke="#8793c9" stroke-width="1.4"/>
  <circle cx="60" cy="54" r="16" fill="#171a2b" stroke="#8793c9" stroke-width="1.4"/>
  <path d="M30 62C42 52 62 58 68 72C52 80 36 76 30 62Z" fill="#252a47" stroke="#8793c9" stroke-width="1.1"/>
  <path d="M62 55q5 3 10 0" stroke="#aab4e6" stroke-width="2" fill="none" stroke-linecap="round"/>
  <text x="78" y="34" fill="#8fd3c6" font="700 15px Figtree,sans-serif" style="font:700 15px Figtree,sans-serif">z</text>
  <text x="89" y="22" fill="#8fd3c6" style="font:700 11px Figtree,sans-serif">z</text></svg>`;

// In order of usefulness. `when` reads the table as it is; each line is said once.
export const TIPS = [
  { id: 'hello', idle: 1200, when: () => true, text: 'Have you read cards before?',
    ask: [['new', 'First time'], ['some', 'A little'], ['reader', 'I read']] },
  // First reading, one step at a time. How to read, never what the cards mean.
  { id: 'n-draw', point: 'draw', for: ['new'], stay: true, idle: 5000, prop: 'card', when: (s) => s.onTable === 0 && s.gathers === 0, text: 'Let’s do one together. Think of a question, shuffle, then tap Draw.' },
  { id: 'n-turn', point: 'card', for: ['new'], stay: true, idle: 6000, prop: 'card', when: (s) => s.onTable > 0 && s.faceUp === 0, text: 'Turn your card over: swipe across it, side to side.', desk: 'Turn your card over with the flip icon.' },
  { id: 'n-look', point: 'card', for: ['new'], idle: 3000, prop: 'card', when: (s) => s.faceUp === 1, text: 'Look at the picture first. What’s happening in it? What does it bring up about your question?' },
  { id: 'n-meaning', point: 'card', for: ['new'], stay: true, idle: 12000, prop: 'card', when: (s) => s.faceUp >= 1, text: 'Now tap the card and pull the panel up. Keep what fits, leave what doesn’t.' },
  { id: 'n-gather', point: 'gather', for: ['new'], stay: true, idle: 14000, prop: 'card', when: (s) => s.faceUp === 1 && s.gathers === 0, text: 'That was a reading. Tap Gather when you’re ready for a bigger one.' },
  { id: 'n-three', point: 'draw', for: ['new'], stay: true, idle: 4000, prop: 'card', when: (s) => s.onTable === 0 && s.gathers >= 1, text: 'Try three. Draw them as: what’s behind you, where you are, what’s ahead.' },
  { id: 'n-story', point: 'card', for: ['new'], stay: true, idle: 5000, prop: 'card', when: (s) => s.faceUp >= 3, text: 'Read them left to right, like a short story. Where does it change?' },
  { id: 'reversed', point: 'card', idle: 2500, prop: 'card', when: (s) => s.reversed > 0, text: 'That one’s upside down. Reading reversals is your call.' },
  { id: 'shuffle', point: 'shuffle', for: ['some'], idle: 18000, prop: 'feather', when: (s) => s.onTable === 0 && !s.fanned, text: 'Think of your question. No need to tell me. Hold Shuffle for more ways to mix.' },
  { id: 'gather', point: 'gather', for: ['some'], idle: 14000, prop: 'card', when: (s) => s.faceUp >= 2, text: 'Done with these? Gather sweeps them back to the deck.' },
  { id: 'decks', point: 'drawer', idle: 8000, prop: 'card', when: (s) => s.gathers >= 1, text: 'More decks up top. Tap the name and swipe. Use up to three at once.' },
  { id: 'candle', point: 'candle', idle: 9000, prop: 'match', when: (s) => s.candleUnlit && s.gathers >= 1, text: 'The candle’s yours if you like. Tap it, then strike a match.' },
  { id: 'fan', point: 'shuffle', for: ['new', 'some'], idle: 12000, prop: 'card', when: (s) => s.gathers >= 1 && !s.fanned, text: 'Rather pick than draw? Hold Shuffle and fan them out.' },
  { id: 'dice', point: 'drawer', idle: 16000, prop: 'die', when: (s) => s.gathers >= 2, text: 'There are dice in that drawer too. Tap a box and cast.' },
  { id: 'journal', idle: 2500, when: (s) => s.readings >= 1, text: 'Want to remember that one? Keep it in your journal from the reading panel.' },
];

// Table gestures. One the reader hasn't used for a week gets a reminder: one per visit, when the table is quiet.
const WEEK = 7 * 24 * 3600 * 1000, QUIET_MS = 15000;
export const GESTURES = [
  { id: 'sweep', when: (s) => s.decks > 0, text: 'Hold the bare cloth until the decks lift, then flick up. They all go back to the drawer.' },
  { id: 'fan', point: 'deck', when: (s) => s.decks > 0 && !s.fanned, text: 'Swipe sideways across the deck to fan it out.' },
  { id: 'move', point: 'deck', when: (s) => s.decks > 0, text: 'Press and hold the deck to move it.' },
  { id: 'zoom', when: () => true, text: 'Double-tap the bare cloth to zoom out, and again to come back.' },
  { id: 'rub', point: 'deck', when: (s) => s.decks > 0 && !s.fanned, text: 'Rub the deck back and forth to shuffle it.' },
  { id: 'flip', point: 'card', touch: true, when: (s) => s.onTable > s.faceUp, text: 'Swipe side to side across a card to turn it over.' },
  { id: 'spin', point: 'card', touch: true, when: (s) => s.onTable > 0, text: 'Swipe up or down on a card to turn it the other way up.' },
  { id: 'gatherOne', point: 'deck', touch: true, when: (s) => s.onTable > 0 || s.decks > 1, text: 'Tap a deck with two fingers to take back just its cards.' },
  { id: 'bridge', point: 'deck', when: (s) => s.decks > 0, text: 'Double-tap the deck for a bridge shuffle.' },
  { id: 'hold', point: 'shuffle', when: (s) => s.decks > 0, text: 'Press and hold Draw, Shuffle or Gather for more.' },
  { id: 'away', point: 'deck', when: (s) => s.decks > 0, text: 'Drag a deck up to the top to put it away.' },
  { id: 'pickup', point: 'deck', when: (s) => s.decks > 0, text: 'Tap the deck to pick it up.' },
];

/** The gesture most in need of a reminder, or null. Untouched ones come first, in the order above. */
export function nextGesture(s, used, tipped, now) {
  const last = (g) => Math.max(used[g.id] || 0, tipped[g.id] || 0);
  return GESTURES.filter((g) => (!g.touch || s.touch) && g.when(s) && now - last(g) > WEEK).sort((a, b) => last(a) - last(b))[0] || null;
}

const load = () => {
  try { const v = JSON.parse(localStorage.getItem(KEY)); if (v && Array.isArray(v.seen)) return v; } catch {}
  return { seen: [], nap: false };
};

/** The next line worth saying, or null. `asked` is a tap on Wick: no waiting. */
export function nextTip(s, seen, asked = false, level = 'some') {
  return TIPS.find((t) => !seen.includes(t.id) && (!t.for || t.for.includes(level)) && (asked || s.idle >= t.idle) && t.when(s)) || null;
}

const CSS = `
#wick{position:absolute;left:8px;bottom:calc(max(16px,env(safe-area-inset-bottom)) + 92px);z-index:14;display:flex;align-items:flex-end;gap:6px;pointer-events:none}
#wick[hidden],#wick .wick-say[hidden]{display:none}
#wick button{pointer-events:auto;border:0;cursor:pointer;color:#fff;font-family:Figtree,system-ui,sans-serif}
#wick .wick-bird{width:66px;height:60px;padding:0;background:none;filter:drop-shadow(0 4px 8px rgba(0,0,0,.7))}
#wick .wick-bird svg{width:100%;height:100%}
#wick.is-guiding .wick-hush{display:none}
.crow-guides .onboarding-pill{visibility:hidden}
/* The drawn bird never shows: it is only there to be placed over the real crow as his tap target. */
#wick:not(.is-3d) .wick-bird{display:none}
#wick .wick-say{display:flex;align-items:flex-start;gap:4px;max-width:min(250px,calc(100vw - 100px));margin-bottom:30px;padding:10px 6px 10px 14px;border-radius:16px 16px 16px 4px;background:rgba(12,13,19,.9);box-shadow:inset 1px 1px 1px rgba(255,255,255,.2),0 10px 26px rgba(0,0,0,.5);pointer-events:auto}
#wick .wick-say p{margin:0;font:500 14px/1.4 Figtree,system-ui,sans-serif;color:#fff}
#wick .wick-ask{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
#wick .wick-ask button{min-height:36px;padding:0 12px;border-radius:999px;background:rgba(255,255,255,.14);font-size:13px;font-weight:600}
#wick .wick-hush{min-width:32px;height:32px;margin-top:-6px;background:none;font-size:20px;opacity:.7}
#wick.is-talking .wick-bird{animation:wickHop .5s ease}
@keyframes wickHop{40%{transform:translateY(-9px)}}
@media (prefers-reduced-motion:reduce){#wick.is-talking .wick-bird{animation:none}}
@media (min-width:700px){#wick{left:20px;bottom:24px}}
@keyframes wickPulse{0%,100%{box-shadow:0 0 0 2px rgba(143,211,198,.55),0 0 8px 2px rgba(143,211,198,.35)}50%{box-shadow:0 0 0 3px rgba(143,211,198,1),0 0 22px 9px rgba(143,211,198,.7)}}
.wick-glow{position:absolute;z-index:13;pointer-events:none;animation:wickPulse 1.5s ease-in-out infinite}
.wick-glow[hidden]{display:none}
@media (prefers-reduced-motion:reduce){.wick-glow{animation:none;box-shadow:0 0 0 3px rgba(143,211,198,.9)}}
#wick .wick-say{position:relative;background:none;box-shadow:none;padding:0;display:block;filter:drop-shadow(0 9px 14px rgba(0,0,0,.45))}
#wick .wick-paper{position:relative;display:flex;align-items:flex-start;gap:4px;padding:14px 6px 14px 16px;color:#1f2d5c;opacity:var(--ink,1)}
#wick .wick-say p{color:#1f2d5c;font-weight:600;letter-spacing:.01em}
#wick .wick-say p span{visibility:hidden}
#wick button.wick-hush{color:#1f2d5c}
#wick .wick-ask{flex-direction:column;align-items:flex-start;gap:2px}
#wick .wick-ask button{color:#1f2d5c;background:none;border-radius:4px;padding:0 10px 0 2px;font-size:14px}
#wick .wick-ask button::before{content:"▸ ";color:#c96a9a}
#wick .wick-ask button:hover,#wick .wick-ask button:focus-visible{background:rgba(31,45,92,.1)}
#wick.is-3d{inset:0;display:block}
#wick.is-3d .wick-bird{position:absolute;opacity:0;animation:none}
#wick.is-3d .wick-say{position:absolute;bottom:auto;margin:0;border-radius:16px}
/* While he is teaching, his words sit low, clear of the deck and the card. */
#wick.is-3d.is-guiding .wick-say{top:auto!important;bottom:calc(env(safe-area-inset-bottom) + 20px)!important;right:16px!important;left:16px;margin:0 auto;max-width:340px}`;

/** state(): what is on the table now, or null while Wick should stay out of sight. */
export function initWick({ host, state, crow, spot, under }) {
  let said = -1e9;
  let body = null; // the 3D crow once he has loaded; the little drawing stands in until then, or if he can't
  if (document.getElementById('wick')) return;
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const root = document.createElement('div');
  root.id = 'wick';
  root.hidden = true;
  root.innerHTML = '<button type="button" class="wick-bird"></button><div class="wick-say" hidden><div class="wick-paper"><div><p role="status"></p><div class="wick-ask"></div></div><button type="button" class="wick-hush" aria-label="Quiet for now">×</button></div></div>';
  host.appendChild(root);
  const bird = root.querySelector('.wick-bird'), say = root.querySelector('.wick-say'), line = say.querySelector('p'), ask = say.querySelector('.wick-ask');
  const sheet = initParchment(say);
  let leaving = false;
  const mem = load();
  mem.used ||= {};
  mem.tipped ||= {};
  let reminded = false, reminding = null; // one gesture reminder per visit
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch {} };
  let step = null; // a lesson line stays up until the reader has done it
  let touched = performance.now(), spoke = -GAP_MS, hideAt = 0, pose = '', gathers = 0, had = 0;

  const draw = (name) => {
    if (pose === name) return;
    pose = name;
    bird.innerHTML = name === 'asleep' ? ASLEEP : AWAKE.replace('</svg>', (PROPS[name] || '') + '</svg>');
    if (name === 'awake') bird.querySelector('.wick-star').style.display = 'none';
    bird.setAttribute('aria-label', name === 'asleep' ? 'The crow is napping. Tap to wake' : 'Ask the crow for a tip');
  };
  const done = (...ids) => { mem.seen.push(...ids.filter((id) => !mem.seen.includes(id))); save(); };
  // Whatever he's talking about gets a slow pulse of light round it
  const glow = document.createElement('div');
  glow.className = 'wick-glow';
  glow.hidden = true;
  glow.setAttribute('aria-hidden', 'true');
  host.appendChild(glow);
  let pointing = null, aimBox = null, lit = null;
  const BUTTONS = { draw: 'btn-draw', shuffle: 'btn-shuffle', gather: 'btn-gather', drawer: 'drawer-handle' };
  const shine = () => {
    let box = null;
    if (pointing && !say.hidden && !root.hidden) {
      const el = BUTTONS[pointing] && document.getElementById(BUTTONS[pointing]);
      if (el) {
        const r = el.getBoundingClientRect(), h = host.getBoundingClientRect();
        // a round button glows round its circle, not its caption
        const size = pointing === 'drawer' ? null : Math.min(r.width, r.height);
        box = { left: r.left - h.left + (size ? (r.width - size) / 2 : 0), top: r.top - h.top, width: size || r.width, height: size || r.height, round: '999px' };
      } else box = spot?.(pointing) || null;
    }
    aimBox = box;
    // Things on the cloth are lit from underneath; only the flat round buttons get a ring
    const onCloth = box && !BUTTONS[pointing] ? pointing : null;
    if (onCloth !== lit) under?.(lit = onCloth);
    if (onCloth) box = null;
    glow.hidden = !box;
    if (box) Object.assign(glow.style, { left: box.left + 'px', top: box.top + 'px', width: box.width + 'px', height: box.height + 'px', borderRadius: box.round || '12px' });
  };
  setInterval(shine, 150);
  addEventListener('mm:gesture', (e) => {
    mem.used[e.detail] = Date.now();
    save();
    if (reminding === e.detail) rest(); // they've got it
  });
  const rest = () => {
    reminding = null;
    if (body && !guiding) body.crow.point = null;
    if (!say.hidden && !leaving) { leaving = true; sheet.close(() => { leaving = false; say.hidden = true; }); }
    pointing = null;
    hideAt = 0;
    step = null;
    root.classList.remove('is-talking');
    draw(mem.nap ? 'asleep' : 'awake');
  };
  // The words arrive a letter at a time once the paper is open; the unread rest holds its place
  let typing = 0;
  const type = (text) => {
    clearInterval(typing);
    const rest_ = document.createElement('span');
    let n = matchMedia('(prefers-reduced-motion:reduce)').matches ? text.length : 0;
    const show = () => { rest_.textContent = text.slice(n); line.replaceChildren(text.slice(0, n), rest_); if (n >= text.length) clearInterval(typing); };
    show();
    typing = setInterval(() => { n += 1; show(); }, 18);
  };
  const speak = (text, prop, choices) => {
    ask.replaceChildren(...(choices || []).map(([level, label]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      b.addEventListener('click', () => {
        mem.level = level;
        save();
        speak(level === 'new' ? 'Good. We’ll go one step at a time.' : level === 'some' ? 'Nice. I’ll only point things out.' : 'Then the table’s yours. I’ll keep quiet mostly.');
        spoke = -GAP_MS + 4000;
        hideAt = performance.now() + 3500;
      });
      return b;
    }));
    pose = '';
    draw(prop || 'talk');
    type(text);
    leaving = false;
    say.hidden = false;
    sheet.open();
    root.classList.remove('is-talking');
    void root.offsetWidth;
    root.classList.add('is-talking');
    said = performance.now();
    if (body) { body.crow.perched = !mem.nap; follow(); }
    body?.crow.hop();
    spoke = performance.now();
    hideAt = choices ? Infinity : spoke + SHOWN_MS; // a question waits for its answer
  };
  const tell = (tip) => {
    if (!tip.ask && !tip.stay) { mem.seen.push(tip.id); save(); } // the question counts once it is answered
    pointing = tip.point || null;
    speak((matchMedia('(hover: hover) and (pointer: fine)').matches && tip.desk) || tip.text, tip.prop, tip.ask);
    step = tip.stay ? tip : null;
    if (step) hideAt = Infinity;
  };
  const next = (s, asked) => (!mem.level ? (asked || s.idle >= TIPS[0].idle ? TIPS[0] : null) : nextTip(s, [...mem.seen, 'hello'], asked, mem.level));

  bird.addEventListener('click', () => {
    if (mem.nap) { mem.nap = false; save(); speak('I’m up.'); return; }
    const s = state();
    const tip = s && next({ ...s, idle: 0, gathers }, true);
    if (tip) tell(tip); else speak('I’ll be by the candle.');
  });
  say.querySelector('.wick-hush').addEventListener('click', () => { if (step) done(step.id); mem.nap = true; save(); rest(); });
  for (const type of ['pointerdown', 'keydown', 'wheel']) addEventListener(type, (e) => { if (!root.contains(e.target)) touched = performance.now(); }, { capture: true, passive: true });

  // His words and the tap target follow where he stands on the table
  const follow = () => {
    if (!body) return;
    body.crow.asleep = mem.nap;
    // at the table while he has something to say (and a moment after), otherwise home by the lantern
    if (!say.hidden) said = performance.now();
    body.crow.perched = !mem.nap && performance.now() - said < 7000;
    say.style.right = '8px';
    say.style.top = body.sayTop() + 'px';
    const box = body.box();
    if (!box) return;
    root.classList.add('is-3d');
    Object.assign(bird.style, { left: box.left + 'px', top: box.top + 'px', width: box.width + 'px', height: box.height + 'px' });
  };
  // No cartoon flash while the real one loads; it only comes out if he can't
  if (crow) {
    bird.style.visibility = 'hidden';
    crow.then((b) => { body = b; bird.style.visibility = ''; }).catch((e) => { console.warn(e.message); bird.style.visibility = ''; });
  }

  rest();
  let guiding = null; // the opening step he is explaining
  setInterval(() => {
    if (body) { body.show(); follow(); }
    const s = state();
    if (s?.guide) {
      root.hidden = false;
      root.classList.add('is-guiding');
      host.classList.add('crow-guides');
      mem.nap = false; // a replayed guide wakes him
      if (guiding !== s.guide.id || say.hidden || leaving) { guiding = s.guide.id; step = null; pointing = null; speak(s.guide.text, 'card'); }
      hideAt = Infinity;
      if (body) { body.crow.perched = true; body.crow.point = s.guide.at; said = performance.now(); }
      return;
    }
    if (guiding) {
      guiding = null;
      if (body) body.crow.point = null;
      root.classList.remove('is-guiding');
      host.classList.remove('crow-guides');
      rest();
      spoke = performance.now() - GAP_MS;
      touched = performance.now();
    }
    if (!s) { // something else has the reader's attention
      root.hidden = true;
      // Opening a card to read it is what those two lines asked for
      if (step?.id === 'n-meaning' || step?.id === 'n-story') done(step.id, 'n-look');
      if (hideAt) rest();
      touched = performance.now();
      return;
    }
    root.hidden = false;
    if (had > 0 && s.onTable === 0) gathers += 1;
    had = s.onTable;
    const now = performance.now();
    if (step && !step.when({ ...s, gathers })) { done(step.id); rest(); spoke = now - LESSON_GAP_MS - 3000; }
    if (hideAt && now > hideAt) rest();
    if (mem.nap) return;
    // he aims his beak at what the reminder is about
    if (reminding && body) {
      const h = host.getBoundingClientRect();
      body.crow.point = aimBox ? { x: h.left + aimBox.left + aimBox.width / 2, y: h.top + aimBox.top + aimBox.height / 2 } : null;
    }
    const tip = next({ ...s, idle: now - touched, gathers }, false);
    if (!tip) {
      if (reminded || step || hideAt || now - spoke < GAP_MS || now - touched < QUIET_MS) return;
      const g = nextGesture(s, mem.used, mem.tipped, Date.now());
      if (!g) return;
      reminded = true;
      mem.tipped[g.id] = Date.now();
      save();
      pointing = g.point || null;
      speak(g.text, 'card');
      reminding = g.id;
      return;
    }
    if (tip === step) return; // still waiting on the reader: don't say it again
    const lesson = tip.id.startsWith('n-'); // a lesson follows the reader's hands closely
    if (lesson ? (now - spoke < LESSON_GAP_MS + 3000 && hideAt) : (hideAt || now - spoke < GAP_MS)) return;
    tell(tip);
  }, 250);
}
