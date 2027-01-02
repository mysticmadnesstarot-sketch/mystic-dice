import { loadNatal } from '../sky/natal.js?v=7';
import { wantsChart, setWantsChart, addChart } from '../sky/chart-reading.js?v=6';
// Wick, the table's crow. He sits down with the reader (sitting.js says what, talk.js fetches the AI
// conversation), and otherwise keeps quiet unless he can help (hints.js). This file is how he speaks.

import './reading-copy.js?v=1';
import { sitDown, whereAt, value, talkLines, options, chartLabel } from './sitting.js?v=223';
import * as reader from './reader.js?v=98';
import { openTelling, tellingText } from './telling.js?v=93';
import { askCrow, cardsFor } from './talk.js?v=214';
import { tablePicture } from './table-picture.js?v=1';
import { STUCK, WHAT, QUIET_MS, PAUSE_MS, counting, suggestion, comeback, remember } from './hints.js?v=217';

const KEY = 'mm_wick_v1';
const SHOWN_MS = 9000;
const HAND_MS = 5000; // stalled this long on a line, and the app shows the move

const CSS = `
#wick{position:absolute;left:8px;bottom:calc(max(16px,env(safe-area-inset-bottom)) + 92px);z-index:14;display:flex;align-items:flex-end;gap:6px;pointer-events:none}
#wick[hidden],#wick .wick-say[hidden]{display:none}
#wick button{pointer-events:auto;border:0;cursor:pointer;color:#f8fbff;font-family:var(--font-ui,"DM Sans",system-ui,sans-serif)}
#wick .wick-bird{width:66px;height:60px;padding:0;background:none;filter:drop-shadow(0 4px 8px rgba(0,0,0,.7))}
/* Placed over the real crow as his tap target */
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
/* App-icon blue (#1f2d5c) translucent 0.26–0.32 glass speech bubble on .wick-paper + detached Option 02 Smoked Crystal floating reply pills on .wick-ask */
#wick .wick-say{display:flex;flex-direction:column;align-items:stretch;gap:8px;padding:0;border:0;border-radius:0;background:none;-webkit-backdrop-filter:none;backdrop-filter:none;box-shadow:none;pointer-events:none;color:var(--ui-ink,#f8fbff)}
#wick .wick-paper,#wick .wick-note,#wick .wick-ask button{animation:wickIn .24s cubic-bezier(.2,.8,.2,1)}
#wick .wick-say.is-out .wick-paper,#wick .wick-say.is-out .wick-note,#wick .wick-say.is-out .wick-ask button{animation:wickOut .16s ease-in forwards}
#wick.is-coming .wick-say{visibility:hidden}
#wick.is-coming .wick-paper,#wick.is-coming .wick-note,#wick.is-coming .wick-ask button{animation:none}
@keyframes wickIn{from{opacity:0;transform:translateY(10px) scale(.98)}}
@keyframes wickOut{to{opacity:0;transform:translateY(6px) scale(.98)}}
@media (prefers-reduced-motion:reduce){#wick .wick-paper,#wick .wick-ask button,#wick .wick-say.is-out .wick-paper,#wick .wick-say.is-out .wick-ask button{animation-duration:.01s}}
#wick .wick-note{margin:6px 0 0;padding:9px 14px;border-radius:14px;background:var(--ui-surface);border:1px solid var(--ui-border,rgba(238,245,255,.46));-webkit-backdrop-filter:var(--ui-blur,blur(20px) saturate(1.85));backdrop-filter:var(--ui-blur,blur(20px) saturate(1.85));color:#f8fbff;font-size:12.5px;line-height:1.45}
#wick .wick-note[hidden]{display:none}
#wick .wick-paper{position:relative;overflow:hidden;padding:13px 16px 14px;border-radius:20px 20px 20px 6px;background:var(--ui-surface);border:1px solid var(--ui-border,rgba(238,245,255,.46));-webkit-backdrop-filter:var(--ui-blur,blur(20px) saturate(1.85) contrast(1.05));backdrop-filter:var(--ui-blur,blur(20px) saturate(1.85) contrast(1.05));box-shadow:var(--ui-rim-float,inset 0 1.5px 0 rgba(248,251,255,.82),inset 0 -1px 0 rgba(188,210,246,.28),inset 1px 0 0 rgba(238,245,255,.34),0 20px 44px rgba(8,13,30,.46));color:var(--ui-ink,#f8fbff);pointer-events:auto}
#wick .wick-words>p{padding-right:70px}
#wick button.wick-read{display:grid;place-items:center;position:absolute;z-index:1;top:10px;right:46px;width:30px;height:30px;min-height:30px;padding:0;border-radius:50%;border:1px solid var(--ui-border,rgba(238,245,255,.44));background:var(--ui-surface-pill,linear-gradient(155deg,rgba(240,246,255,.18),rgba(31,45,92,.26)));color:var(--ui-ink,#f8fbff);pointer-events:auto}
#wick button.wick-read svg{width:16px;height:16px}
#wick button.wick-read[aria-pressed="true"]{background:#f8fbff;color:#1f2d5c}
#wick .wick-say p{font-weight:500;letter-spacing:.005em;text-wrap:pretty}
#wick.is-menu .wick-words>p{font:italic 500 20px/1.22 var(--font-display,"Cormorant Garamond",Georgia,serif);letter-spacing:.008em}
#wick .wick-say p span{visibility:hidden}
#wick button.wick-hush{display:grid;place-items:center;position:absolute;z-index:1;top:10px;right:10px;width:30px;height:30px;margin:0;border-radius:50%;border:1px solid var(--ui-border,rgba(238,245,255,.44));background:var(--ui-surface-pill,linear-gradient(155deg,rgba(240,246,255,.18),rgba(31,45,92,.26)));-webkit-backdrop-filter:blur(18px) saturate(1.7);backdrop-filter:blur(18px) saturate(1.7);box-shadow:inset 0 1px 0 rgba(248,251,255,.66),0 6px 16px rgba(8,13,30,.30);color:var(--ui-ink,#f8fbff);font-size:16px;line-height:1;opacity:.92;pointer-events:auto}
#wick .wick-ask{display:flex;flex-direction:column;align-items:flex-start;gap:6px;margin:0;padding-left:6px;pointer-events:none}
#wick .wick-ask:empty{display:none}
#wick .wick-ask button{display:inline-flex;align-items:center;gap:8px;max-width:100%;min-height:40px;padding:8px 16px 8px 13px;border-radius:999px;background:linear-gradient(160deg,rgba(248,251,255,.28) 0%,rgba(224,236,255,.12) 100%);-webkit-backdrop-filter:blur(22px) saturate(1.9);backdrop-filter:blur(22px) saturate(1.9);border:1px solid rgba(255,255,255,.62);box-shadow:inset 0 1.5px 0 rgba(255,255,255,.84),inset 0 -1px 0 rgba(214,230,255,.24),0 8px 20px rgba(8,13,30,.34);color:#f8fbff;text-shadow:0 1px 4px rgba(8,13,30,.45);font-size:14px;font-weight:500;line-height:1.25;text-align:left;pointer-events:auto;transition:transform .16s cubic-bezier(.22,1,.36,1),background .18s ease,box-shadow .18s ease,border-color .18s ease,opacity .18s ease}
#wick .wick-ask .wick-ico{flex:none;font-size:12px;opacity:.9}
#wick .wick-ask button.is-seen{background:linear-gradient(155deg,rgba(240,246,255,.12),rgba(31,45,92,.24));border-color:rgba(238,245,255,.30);box-shadow:inset 0 1px 0 rgba(248,251,255,.38),0 4px 12px rgba(8,13,30,.24);color:rgba(235,244,255,.60)}
#wick .wick-ask button.is-leave{margin-top:4px;background:linear-gradient(155deg,rgba(240,246,255,.10),rgba(22,33,70,.20));border-color:rgba(238,245,255,.28);box-shadow:inset 0 1px 0 rgba(248,251,255,.30),0 4px 12px rgba(8,13,30,.20);color:rgba(235,244,255,.72);font-size:13.5px;font-weight:400}
#wick .wick-ask button:active{transform:scale(.97)}
@media (hover:hover){
  #wick .wick-ask button:hover{background:linear-gradient(160deg,rgba(252,254,255,.40) 0%,rgba(232,242,255,.20) 100%);box-shadow:inset 0 1.5px 0 #ffffff,0 0 18px rgba(226,238,255,.34),0 10px 24px rgba(8,13,30,.40);transform:translateX(-4px) translateY(-1px)}
  #wick .wick-ask button.is-seen:hover{color:#f8fbff;border-color:rgba(248,251,255,.54)}
  #wick .wick-ask button.is-leave:hover{color:#f8fbff;border-color:rgba(248,251,255,.52)}
  #wick button.wick-hush:hover{background:var(--ui-surface-raised,linear-gradient(155deg,rgba(245,250,255,.26),rgba(31,45,92,.32)));border-color:rgba(255,255,255,.68);opacity:1}
}
#wick button:focus-visible{outline:2px solid #fff;outline-offset:2px}
#wick.is-3d{inset:0;display:block}
#wick.is-3d .wick-bird{position:absolute;opacity:0;animation:none}
#wick.is-3d .wick-say{position:absolute;bottom:auto;margin:0}
/* His words always sit low and clear of the cards, with the buttons still in reach under him. */
#wick.is-sitting .wick-say{top:auto!important;bottom:calc(max(16px,env(safe-area-inset-bottom)) + 104px)!important;right:16px!important;left:16px!important;margin:0 auto!important;max-width:360px}
#wick.is-sitting .wick-say p{font-size:16px;line-height:1.42}
/* With room beside the cards he talks from where he stands, so nothing on a card is covered. */
@media (min-width:900px){#wick.is-3d.is-sitting .wick-say{left:auto!important;right:24px!important;top:var(--say-top,330px)!important;bottom:auto!important;margin:0!important;width:min(340px,calc((100vw - 300px)/2));max-width:none}#wick.is-3d.is-sitting.is-menu .wick-say{top:min(var(--say-top,330px),calc(100dvh - 380px))!important}#wick.is-3d.is-sitting.is-low .wick-say{top:auto!important;bottom:34px!important}}
/* Looking into the open drawer: his words and his tap sit above it, at the very bottom of the screen */
#wick.is-tour{z-index:56}
#wick.is-tour.is-sitting .wick-say{bottom:max(16px,env(safe-area-inset-bottom))!important}
@media (max-width:899px){#wick.is-tour.is-sitting .wick-say{left:10px!important;right:112px!important;margin:0!important}}
@media (min-width:900px){#wick.is-3d.is-sitting.is-tour .wick-say{right:180px!important}}
.stage:has(#wick.is-tour) .fab-cluster{visibility:hidden}
#wick.is-sitting .wick-words{flex:1;min-width:0}
#wick.is-sitting.can-tap .wick-paper{cursor:pointer}
#wick .wick-on{display:none}
#wick.can-tap .wick-on{display:inline-flex;align-items:center;min-height:36px;margin:4px 0 -8px;padding:0 12px 0 0;background:none;font-size:14px;font-weight:600;opacity:.85}
#wick .wick-on::after{content:"";width:7px;height:7px;margin-left:7px;border:solid #fff;border-width:2px 2px 0 0;transform:rotate(45deg);animation:wickOn 1.6s ease-in-out infinite}
#wick .wick-on span:empty+*{margin-left:0}
@keyframes wickOn{50%{transform:translateX(3px) rotate(45deg)}}
@media (prefers-reduced-motion:reduce){#wick .wick-on::after{animation:none}}
/* Avoid permanent transform on .wick-say so child backdrop-filter blurs the live WebGL table */
.crow-talks .toast-hint{bottom:auto;top:66px;max-width:calc(100vw - 120px)}
/* On a narrow screen he keeps to the right and takes only the width his words need, so the table shows beside him */
@media (max-width:899px){#wick.is-sitting:not(.is-tour):not(.can-write) .wick-say{width:fit-content;min-width:200px;max-width:min(300px,calc(100vw - 32px));margin:0 0 0 auto!important}}
#wick.is-sitting .wick-ask{align-items:flex-end;padding:0 6px 0 0}
#wick.is-sitting .wick-ask button{text-align:right}
#wick .wick-form{display:none}
#wick.can-write .wick-form{display:block;margin:10px 0 -4px}
#wick .wick-form textarea{display:block;width:100%;box-sizing:border-box;min-height:46px;padding:10px 12px;border:1px solid rgba(255,255,255,.2);border-radius:14px;background:rgba(255,255,255,.08);color:#fff;font:400 16px/1.35 Figtree,system-ui,sans-serif;resize:none;pointer-events:auto}
#wick .wick-form div{display:flex;align-items:center;gap:4px 14px;margin-top:4px}
#wick .wick-form button{min-height:44px;background:none;font-size:15px;font-weight:600}
#wick .wick-form .wick-tell{padding:0 18px;border-radius:999px;background:#fff;color:#17151c}
#wick .wick-form .wick-tell:disabled{display:none}
#wick .wick-form .wick-pass{padding:0 6px 0 0}
#wick button:focus-visible,#wick textarea:focus-visible{outline:2px solid #2f7f74;outline-offset:2px}
#wick.is-thinking .wick-say p::after{content:"...";animation:wickThink 1.2s ease-in-out infinite}
@keyframes wickThink{50%{opacity:.25}}
@media (prefers-reduced-motion:reduce){#wick.is-thinking .wick-say p::after{animation:none}}`;


/**
 * state(): what is on the table now, or null while he should stay out of sight.
 * lean(name): bring the thing he is talking about closer, or null to sit back. begin(kind, first): set the cloth.
 * act: what his other choices do in the app: { walk, decks, dice, journal, sheet, keep, limit, left }. run: what a line does on the table as he says it.
 * hand(name): the app shows a move over the table, without words, when someone has stalled on one of his lines. null puts it away.
 */
/** When the day's talking is used up: he says so in his own words, and the app gives the numbers underneath (docs/VOICE.md). */
export function refusal(j, pay) {
  const rest = [['book', 'Show the meanings'], ['end', 'Done']];
  if (j.reason !== 'limit') return { text: 'I can’t talk this one through right now. You can still read their meanings.', ask: rest };
  if (j.signin) return { text: 'That’s all the talking I have in me for now.', note: 'That was your free AI reading. A free account gets 3 a day.', ask: [['join', 'Create a free account'], ...rest] };
  const offer = Boolean(pay?.ready && !pay.member && !globalThis.mmApp);
  const used = j.limit > 1 ? `You’ve used your ${j.limit} daily AI readings.` : 'You’ve used your daily AI reading.';
  return {
    text: 'That’s all the talking I have in me today.',
    note: [used, offer && 'Members get 10 a day.', mmReadingCopy.resetLabel(j) + '.'].filter(Boolean).join(' '),
    ask: offer ? [['member', 'See membership'], ...rest] : rest,
  };
}

export function initWick({ host, state, crow, spot, under, lean, begin, ended, reversals, hand, act = {}, run = {}, canTalk = false, seasonal = () => null }) {
  if (document.getElementById('wick')) return;
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const root = document.createElement('div');
  root.id = 'wick';
  root.hidden = true;
  root.innerHTML = '<button type="button" class="wick-bird" aria-label="Ask the bird"></button><div class="wick-say" hidden><div class="wick-paper"><div class="wick-words"><p role="status"></p>'
    + '<form class="wick-form"><textarea rows="2" maxlength="400" enterkeyhint="send"></textarea><div><button type="submit" class="wick-tell">Tell the bird</button><button type="button" class="wick-pass"></button></div></form>'
    + '<button type="button" class="wick-on"><span></span></button></div><button type="button" class="wick-hush" aria-label="Send the bird away">×</button><button type="button" class="wick-read" aria-pressed="false" aria-label="Read the bird aloud"></button></div><p class="wick-note" role="status" hidden></p><div class="wick-ask"></div></div>';
  host.appendChild(root);
  const $ = (q) => root.querySelector(q);
  const bird = $('.wick-bird'), say = $('.wick-say'), line = $('.wick-say p'), ask = $('.wick-ask'), on = $('.wick-on');
  // Once they ask for it read, every new line is read, with the answers on offer, until they turn it off
  const readBtn = $('.wick-read');
  let lineNow = '', lineRead = '';
  const paintRead = () => {
    const is = reader.autoRead();
    readBtn.innerHTML = reader.speakerIcon;
    readBtn.setAttribute('aria-pressed', String(is));
    readBtn.setAttribute('aria-label', is ? 'Stop reading aloud' : 'Read the bird aloud');
  };
  const readLine = () => { if (reader.autoRead() && lineNow !== lineRead) reader.read(lineRead = lineNow, undefined, reader.BIRD); };
  readBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    reader.wake();
    reader.setAutoRead(!reader.autoRead());
    paintRead();
    lineRead = '';
    if (reader.autoRead()) readLine(); else reader.stop();
  });
  paintRead();
  const form = $('.wick-form'), box = form.querySelector('textarea'), tellBtn = $('.wick-tell'), passBtn = $('.wick-pass');
  let closing = 0;
  const sheet = {
    // Opening again calls off a close still on its way, or it would shut the new words (the twelve nights' first ones)
    open() { clearTimeout(closing); say.classList.remove('is-out'); },
    close(done) { say.classList.add('is-out'); clearTimeout(closing); closing = setTimeout(done, 160); },
  };
  const mem = remember((() => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } })(), Date.now());
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch {} };
  save();
  let body = null;       // the 3D crow, once he has loaded
  let sit = null;        // the sitting, when there is one
  let saying = null;     // the line on the paper, when it belongs to a conversation
  let hint = null;       // the hint on the paper, when it is one
  let stuck = null;      // something they need a hand with, once their hands are off the table
  let quiet = false;     // sent away: no more suggestions this visit
  let gone = false;      // out by his lantern until they call him back
  let suggested = false; // his one suggestion of the visit
  let finishedAt = 0;    // when a reading last ended
  let owed = null;       // something he will say once the table is theirs again: 'around', 'here', or a tool's name
  let leant = null;      // what the view has been brought closer to
  let leaving = false, hideAt = 0, said = -1e9, backAt = 0, touched = performance.now(), down = 0;
  let had = { onTable: 0, faceUp: 0 }, mixed = 0, mixing = 0; // the cloth at the last look, and when a shuffle began and last moved
  const helped = new Set(), tries = counting();

  // ---------- Light and aim: whatever he is talking about glows, and he points at it ----------
  const glow = document.createElement('div');
  glow.className = 'wick-glow';
  glow.hidden = true;
  glow.setAttribute('aria-hidden', 'true');
  host.appendChild(glow);
  let pointing = null, lightAt = null, aimBox = null, lit = null;
  const BUTTONS = { draw: 'btn-draw', shuffle: 'btn-fab-actions', gather: 'btn-gather', drawer: 'drawer-handle', crow: 'btn-crow' };
  setInterval(() => {
    let at = null;
    if (pointing && !say.hidden && !root.hidden) {
      const el = BUTTONS[pointing] && document.getElementById(BUTTONS[pointing]);
      if (el) {
        const r = el.getBoundingClientRect(), h = host.getBoundingClientRect();
        // a round button glows round its circle, not its caption
        const size = pointing === 'drawer' ? null : Math.min(r.width, r.height);
        at = { left: r.left - h.left + (size ? (r.width - size) / 2 : 0), top: r.top - h.top, width: size || r.width, height: size || r.height, round: '999px' };
      } else at = spot?.(pointing) || null;
    }
    aimBox = at;
    // Things on the cloth are lit from underneath; only the flat round buttons get a ring
    const onCloth = at && !BUTTONS[pointing] ? lightAt || pointing : null;
    if (onCloth !== lit) under?.(lit = onCloth);
    if (onCloth) at = null;
    glow.hidden = !at;
    if (at) Object.assign(glow.style, { left: at.left + 'px', top: at.top + 'px', width: at.width + 'px', height: at.height + 'px', borderRadius: at.round || '12px' });
  }, 150);
  addEventListener('mm:gesture', (e) => {
    mem.used[e.detail] = Date.now();
    save();
    if (e.detail === 'flip') api.solved('flip');
    if (hint?.id === e.detail) rest(); // they've got it
  });
  addEventListener('mm:did', (e) => {
    if (!mem.did[e.detail]) { mem.did[e.detail] = Date.now(); save(); }
    if (hint?.id === e.detail) rest();
  });

  addEventListener('mm:twelve', () => { if (hint?.id === 'twelve') rest(); }); // they've gone to it
  addEventListener('mm:tried', (e) => api.tried(e.detail));
  addEventListener('mm:placed', (e) => { if (!sit && WHAT[e.detail] && !mem.met[e.detail]) owed ||= e.detail; });

  // ---------- Speaking ----------
  const MODES = ['is-sitting', 'is-menu', 'can-tap', 'can-write', 'is-thinking'];
  function rest() {
    reader.stop();
    lineRead = '';
    saying = hint = pointing = lightAt = null;
    hand?.(null);
    hideAt = 0;
    if (body) body.crow.point = null;
    if (!say.hidden && !leaving) { leaving = true; sheet.close(() => { leaving = false; say.hidden = true; root.classList.remove(...MODES); host.classList.remove('crow-talks'); }); }
  }
  // The words arrive a letter at a time; the unread rest holds its place
  let typing = 0, typed = null; // typed(): show the rest of the line now
  const type = (text) => {
    clearInterval(typing);
    const rest_ = document.createElement('span');
    let n = matchMedia('(prefers-reduced-motion:reduce)').matches ? text.length : 0;
    const show = () => { rest_.textContent = text.slice(n); line.replaceChildren(text.slice(0, n), rest_); if (n >= text.length) { clearInterval(typing); typed = null; } };
    typed = () => { n = text.length; show(); };
    show();
    const from = performance.now(); // by the clock, so a slow phone types no slower
    if (typed) typing = setInterval(() => { n = Math.max(n, Math.min(text.length, Math.floor((performance.now() - from) / 18))); show(); }, 18);
  };
  /**
   * Says a line. choices: [id, label] answers. tap: a tap moves on (true, or the words for it). input: { hint, pass } to write back.
   * In a conversation the paper stays open and only the words change.
   */
  const isLeave = (id) => id === 'lantern' || id === 'end' || id === 'end:notnow' || id.startsWith('later:');
  const isSeen = (id) => (id === 'more' && Boolean(mem.sat.one && mem.sat.three)) || Boolean(mem.sat[id] || (id === 'decks' && mem.did.decks) || mem.asked?.[id]);
  function speak(text, { choices = [], tap = false, input = null, thinking = false, menu = false, marks = true, note = '' } = {}) {
    const small = root.querySelector('.wick-note'); // the app speaking, under him
    small.textContent = note;
    small.hidden = !note;
    ask.replaceChildren(...choices.map(([id, label]) => {
      const leave = isLeave(id), seen = !leave && menu && marks && isSeen(id);
      const b = document.createElement('button');
      b.type = 'button';
      if (leave) b.classList.add('is-leave');
      else if (seen) b.classList.add('is-seen');
      const ico = document.createElement('span');
      ico.className = 'wick-ico';
      ico.setAttribute('aria-hidden', 'true');
      ico.textContent = leave ? '↩' : seen ? '✓' : '✦';
      const txt = document.createElement('span');
      txt.textContent = label;
      b.append(ico, txt);
      b.addEventListener('click', (e) => { e.stopPropagation(); choose(id); });
      return b;
    }));
    lineNow = [text, note, choices.length ? `You can choose: ${choices.map(([, label]) => label).join(', or ')}.` : ''].filter(Boolean).join(' ');
    readLine();
    const open = !say.hidden && !leaving && saying;
    root.classList.add('is-sitting');
    host.classList.add('crow-talks'); // the app's own messages move up out of his way
    root.classList.toggle('is-menu', Boolean(menu));
    root.classList.toggle('can-tap', Boolean(tap));
    root.classList.toggle('can-write', Boolean(input));
    root.classList.toggle('is-thinking', thinking);
    on.firstChild.textContent = tap && tap !== true ? tap : 'Go on';
    if (input) {
      box.value = '';
      box.placeholder = input.hint;
      box.setAttribute('aria-label', text);
      tellBtn.disabled = true;
      passBtn.textContent = input.pass;
    } else if (document.activeElement === box) box.blur();
    type(text);
    leaving = false;
    say.hidden = false;
    if (!open) {
      waitForHim();
      sheet.open();
      root.classList.remove('is-talking');
      void root.offsetWidth;
      root.classList.add('is-talking');
      body?.crow.hop();
    }
    said = performance.now();
    if (body) follow();
    hideAt = choices.length || sit ? Infinity : said + Math.max(SHOWN_MS, text.length * 110); // a question waits for its answer
  }
  // His words and choices hold back until he has walked in and stopped, so nothing jumps about under a finger
  let coming = 0;
  function waitForHim() {
    clearInterval(coming);
    root.classList.remove('is-coming');
    if (!body || !body.crow.visible) return;
    root.classList.add('is-coming');
    let calm = 0;
    const from = performance.now();
    coming = setInterval(() => {
      calm = body.crow.settled ? calm + 1 : 0;
      if (calm < 3 && performance.now() - from < 4000 && !say.hidden) return;
      clearInterval(coming);
      if (!say.hidden) follow();
      root.classList.remove('is-coming');
    }, 80);
  }
  function giveHint(h, s) {
    hint = h;
    pointing = h.point || null;
    speak(typeof h.text === 'function' ? h.text(s) : h.text, { choices: h.ask });
    if (h.ask) saying = { line: null };
  }

  // ---------- Sitting with the reader ----------
  // They've had the drawer shown to them, or have simply opened it themselves
  const knowsDrawer = () => Boolean(mem.sat.tour || mem.did.drawer || mem.did.decks || mem.asked?.tour || mem.asked?.decks);
  function sitWith(kind, { full = false, opening = '', fresh = false } = {}) {
    quiet = gone = false;
    hint = stuck = owed = null;
    root.classList.toggle('is-tour', kind === 'tour');
    const first = !['book', 'around', 'tour'].includes(kind) && (full || !mem.sat[kind]);
    const laying = begin?.(kind, first, fresh) !== false; // false: the cards for it are already down
    if (kind === 'around') mark(kind);
    const s = state() || {};
    if (!say.hidden && !leaving) saying = { line: null }; // an open paper stays open
    sit = sitDown(kind, { first, laying, pictures: !mem.sat.three && (mem.later.three || 0) < 2, shuffles: s.shuffles, moves: s.moves, had: s.onTable, opening, toured: knowsDrawer() });
    had = { onTable: s.onTable || 0, faceUp: s.faceUp || 0, fanned: s.fanned, shuffles: s.shuffles };
    tick();
  }
  function getUp(words) {
    const kind = sit?.kind;
    sit = null;
    pointing = lightAt = null;
    hand?.(null);
    place(false);
    root.classList.remove('is-tour');
    leanTo(null);
    if (kind) ended?.(kind);
    if (words) { speak(words); hideAt = performance.now() + Math.max(5000, words.length * 90); hint = saying = null; } else rest();
  }
  const leanTo = (at) => { if (at !== leant) lean?.(leant = at); };
  const mark = (kind) => { if (kind !== 'book' && !mem.sat[kind]) { mem.sat[kind] = Date.now(); save(); } };
  // What a tap on one of his questions does
  function choose(id) {
    const [what, which] = id.split(':');
    if (['decks', 'dice', 'walk', 'one', 'three', 'talk', 'tour'].includes(id)) {
      (mem.asked ||= {})[id] = Date.now();
      save();
    }
    if (what === 'answer') { sit.answer = which; next(); return; }
    if (what === 'begin' || what === 'telling') { sit.begun = true; sit.telling = what === 'telling'; tick(); return; }
    if (sit && (what === 'pictures' || what === 'guidebook')) { sit.source = what; tick(); return; }
    if (what === 'reread' && sit?.report) { showTelling(); return; }
    if (id === 'end:notnow') { getUp(); return; } // nothing was used, so no goodbye
    if (what === 'rev') { reversals?.(which === 'yes'); next(); return; }
    if (what === 'style') { sit.style = which; next(); return; }
    if (hint?.ask && !mem.seen.includes(hint.id)) { mem.seen.push(hint.id); save(); }
    if (what === 'later') {
      mem.later[which] = (mem.later[which] || 0) + 1;
      mem.laterAt = mem.finished;
      save();
      if (sit && !mem.sat.around) { mark(sit.kind); sitWith('around', { opening: 'No problem. Whenever you like.' }); return; }
      getUp('No problem. Tap me whenever you like.');
      return;
    }
    // Where the bird can talk there is one kind of reading: draw what you like, then he reads it
    if (canTalk && ['more', 'one', 'three'].includes(what)) { if (sit) mark(sit.kind); sitWith('talk', { fresh: what === 'more' }); return; }
    if (what === 'more') { offer(true); return; }
    if (what === 'more-telling') { tellNext(); return; }
    if (what === 'told') { rest(); return; }
    if (what === 'twelve') { getUp(); window.dispatchEvent(new Event('mm:twelve')); return; }
    if (what === 'nottonight') { getUp('Another night, then.'); return; }
    if (what === 'treat') { treat(); return; }
    if (what === 'chart') { // flips in place, so what they're typing stays
      setWantsChart(!wantsChart());
      ask.querySelector('button span:last-child').textContent = chartLabel(wantsChart());
      return;
    }
    if (what === 'join' || what === 'member') { // off to Settings, where accounts and membership live
      getUp();
      window.dispatchEvent(new Event(what === 'join' ? 'mm:signin' : 'mm:membership'));
      return;
    }
    if (what === 'clarify' && sit) { // one more card, keeping what has been said so far
      const { said, question, source } = sit;
      sitWith('clarify');
      if (sit) Object.assign(sit, { said, question, source });
      tick();
      return;
    }
    if (what === 'clarifytalk' && sit) {
      Object.assign(sit, { kind: 'talk', asked: sit.question, question: `${sit.question} (The last one drawn is a clarifier for the others.)`.trim() });
      sit.lines.splice(sit.i, Infinity, { wait: 'start', text: 'Let me have a look.' });
      tick();
      return;
    }
    if (what === 'lantern') { quiet = false; gone = true; getUp('Ring the bell if you need me. I’m not far.'); pointing = 'crow'; return; }
    if (what === 'tour' && sit?.kind === 'welcome') { mem.later.three ||= 1; mem.laterAt = mem.finished; }
    if (['welcome', 'one', 'three', 'book', 'talk', 'tour'].includes(what)) { if (sit) mark(sit.kind); sitWith(what); return; }
    const reading = ['one', 'three', 'book', 'talk', 'clarify'].includes(sit?.kind);
    if (what === 'decks' && sit?.kind === 'welcome') { mark('welcome'); mem.later.three ||= 1; mem.laterAt = mem.finished; save(); }
    if (act[what]) {
      const was = sit;
      if (was?.report) was.tellingText = tellingText({ pieces: was.pieces, report: was.report });
      getUp();
      if (!mem.sat.around) owed = reading ? 'around' : was?.kind === 'welcome' ? 'here' : null;
      act[what](was);
      return;
    }
    if (reading && !mem.sat.around) { mark(sit.kind); sitWith('around'); return; } // the first time, he shows them what else there is
    getUp(reading ? 'Good sitting with you.' : sit?.kind === 'around' ? 'I’ll be right here at the edge of the table. Tap me any time, for an idea or a hand.' : '');
  }
  // A treat for him: a scatter of seeds (cards/render/crow-seeds.js), which he pecks up, and then says thank you.
  const THANKS = ['For me? Thank you.', 'Mm. That’s a good one.', 'Birds remember who feeds them, you know.', 'All gone. Thank you.'];
  let treats = 0, eating = 0;
  function treat() {
    if (eating) return;
    const words = THANKS[treats++ % THANKS.length];
    if (!body?.crow.eat || !body.crow.visible || matchMedia('(prefers-reduced-motion: reduce)').matches) { getUp(words); return; }
    const thank = () => { clearTimeout(eating); eating = 0; getUp(words); };
    getUp();
    eating = setTimeout(thank, 12000); // should a frame never come, he still says it
    body.crow.eat(thank);
  }
  function next() {
    if (saying?.line?.tap && saying.tap === true && sit.kind === 'talk' || saying?.line?.input === 'said') sit.said.push({ who: 'crow', text: saying.text });
    sit.i += 1;
    tick();
  }
  function goOn() {
    if (!sit || !saying?.line) return;
    if (typed) { typed(); return; }
    if (saying.tap) next();
  }
  function converse(s) {
    const at = whereAt(sit, s);
    if (sit.laid && s.faceUp > 0 && sit.kind !== 'welcome') mark(sit.kind); // they've done one now
    if (!at) { if (sit.kind === 'tour') mark('tour'); getUp(); return; }
    if (sit.kind === 'tour') { // it is over the moment they shut the drawer, or take something out of it
      if (s.drawer) sit.opened = true; else if (sit.opened) { mark('tour'); getUp(); return; }
    }
    const { line: l, text, point, tap } = at;
    const near = point?.startsWith('card:') && s.cards[Number(point.slice(5))]?.faceUp && !l.until && (tap || l.input || l.ask || l.wait) ? point : null;
    if (saying?.line === l && saying.text === text && saying.tap === tap) {
      pointing = point;
      leanTo(near);
      hand?.(l.hand && !down && performance.now() - Math.max(touched, saying.at) > HAND_MS ? value(l.hand, s) : null);
      return;
    }
    hand?.(null);
    if (l.do && !(sit.ran ??= new Set()).has(l)) { sit.ran.add(l); run[l.do[0]]?.(l.do[1]); }
    place(l.low);
    const input = l.input ? { hint: l.hint, pass: l.pass } : null;
    speak(text, { choices: value(l.ask, s, sit), tap: !input && tap, input, thinking: Boolean(l.wait), note: l.note });
    saying = { line: l, text, tap, at: performance.now() };
    pointing = point;
    lightAt = l.spot ? 'spot' : null;
    leanTo(near);
    if (l.wait) fetchTalk(l, s);
  }
  async function fetchTalk(l, s) {
    const mine = sit, starting = l.wait === 'start';
    if (starting) { mine.cards = cardsFor(s.cards); mine.pieces = s.cards.filter((c) => c.faceUp).slice(0, 10); }
    const chart = wantsChart() ? (await addChart({ sections: [] }, s.cards.filter((c) => c.faceUp))).chart : null;
    // One picture of the spread, taken when he first looks and kept for the rest of the talk (a clarifier takes a new one)
    if (starting && mine.source === 'pictures') mine.picture = await tablePicture(mine.pieces);
    if (sit !== mine) return;
    if (mine.source === 'pictures' && !mine.picture) { mine.lines.splice(mine.i, 1, { text: 'I can’t make out the pictures just now. Try me again.', tap: true }); tick(); return; }
    const j = await askCrow({ chart, step: starting && mine.telling ? 'tell' : l.wait, id: mine.talkId, at: l.at, said: mine.said, question: mine.question, cards: mine.cards, deckName: s.deckName, picture: mine.source === 'pictures' ? mine.picture : '' });
    if (sit !== mine) return; // they left while he was thinking
    if (Number.isFinite(j.left)) act.left?.(j);
    if (j.mode === 'talk') {
      if (starting) { mem.did.ai ||= Date.now(); save(); }
      mine.talkId = j.id;
      if (starting && mine.telling && !j.talk.care) {
        mine.report = j.talk;
        mine.said = [];
        const left = !j.signin && Number.isFinite(j.left) ? `${j.left} of ${j.limit} readings left today.` : '';
        mine.lines.splice(mine.i, Infinity, { text: 'There it is. Take your time with it.', note: left, ask: [['reread', 'Read it again'], ['keep', 'Keep this'], ['share', 'Share the cards'], ['end', 'Done']] });
        showTelling();
        tick();
        return;
      }
      const said = talkLines(j.talk, { canReply: j.turns > 0, from: { point: l.point, card: l.card, whole: l.whole } });
      if (starting && !j.talk.care && !j.signin && Number.isFinite(j.left)) said[0].note = `${j.left} of ${j.limit} readings left today.`;
      mine.lines.splice(mine.i, Infinity, ...said);
    } else if (starting) {
      act.limit?.(j);
      mine.lines.splice(mine.i, Infinity, refusal(j, window.mmPay));
    } else mine.lines.splice(mine.i, 1, { text: 'I lost my thread there. Let’s carry on.', tap: true });
    tick();
  }
  function showTelling() {
    const mine = sit;
    openTelling({ pieces: mine.pieces, report: mine.report, question: mine.question, onKeep: () => { if (sit === mine) choose('keep'); } });
  }
  // What they wrote back
  function tellHim() {
    const text = box.value.replace(/\s+/g, ' ').trim(), l = saying?.line;
    if (!text || !sit || !l?.input) return;
    box.blur();
    if (l.input === 'question') {
      // the owner passcode goes in the question box, as it did on the reading panel
      if (act.passcode && /^(?=.*[a-zA-Z])(?=.*\d)\S{8,64}$/.test(text) && !text.includes('@')) {
        box.value = '';
        act.passcode(text).then((said) => { const small = root.querySelector('.wick-note'); small.textContent = said; small.hidden = !said; });
        return;
      }
      sit.question = text; next(); return;
    }
    sit.said.push({ who: 'crow', text: saying.text }, { who: 'reader', text });
    sit.lines.splice(sit.i, 1, { wait: 'reply', at: l.whole ? sit.cards.length : l.card || 0, text: 'Give me a second.', point: l.point, card: l.card, whole: l.whole });
    tick();
  }
  form.addEventListener('submit', (e) => { e.preventDefault(); tellHim(); });
  box.addEventListener('input', () => { tellBtn.disabled = !box.value.trim(); });
  box.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); tellHim(); } });
  passBtn.addEventListener('click', () => { if (sit && saying?.line?.input) { box.blur(); next(); } });
  // The phone's keyboard comes up over the page: lift the paper clear of it
  const vv = window.visualViewport;
  const lift = () => {
    const covered = document.activeElement === box && vv ? Math.max(0, innerHeight - vv.height - vv.offsetTop) : 0;
    const kb = Math.max(0, Math.round(covered - 100));
    root.style.setProperty('--kb', String(kb));
    say.style.transform = kb ? `translateY(-${kb}px)` : '';
  };
  vv?.addEventListener('resize', lift);
  vv?.addEventListener('scroll', lift);
  box.addEventListener('blur', lift);

  /** What would you like to do? Tapping him asks it, and tapping him again puts it away. */
  function offer(more = false) {
    const s = state();
    if (!s) return;
    quiet = gone = false;
    hint = owed = null;
    const { text, ask: choices, again } = options({ ...s, canTalk, toured: knowsDrawer() }, more);
    if (!say.hidden && !leaving) saying = { line: null };
    speak(text, { choices, menu: true, marks: !again });
    saying = { line: null, menu: true };
  }
  bird.addEventListener('click', () => { if (sit) goOn(); else if (saying?.menu && !say.hidden) getUp(); else offer(); });
  say.addEventListener('click', (e) => { if (!e.target.closest('.wick-hush,.wick-read,.wick-ask,.wick-form')) goOn(); });
  $('.wick-hush').addEventListener('click', (e) => {
    e.stopPropagation();
    if (sit) {
      mark(sit.kind);
      if (mem.sat.around) { gone = true; getUp(); return; }
      mark('around');
      gone = true;
      getUp('The table’s yours. I’ll be over by my lantern if you want me.');
      pointing = 'crow';
      return;
    }
    if (hint) { if (!mem.seen.includes(hint.id)) mem.seen.push(hint.id); save(); }
    quiet = gone = true;
    getUp();
  });
  const outside = (e) => !root.contains(e.target) && !e.target.closest?.('#btn-crow');
  addEventListener('pointerdown', (e) => { if (outside(e)) { down += 1; touched = performance.now(); if (saying?.menu && !sit) getUp(); } }, { capture: true, passive: true });
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => { down = Math.max(0, down - 1); touched = performance.now(); }, { capture: true, passive: true });
  for (const t of ['keydown', 'wheel']) addEventListener(t, (e) => { if (outside(e)) touched = performance.now(); }, { capture: true, passive: true });

  // His words and the tap target follow where he stands on the table
  let under_ = -99;
  const place = (low) => { root.classList.toggle('is-low', Boolean(low)); body?.place?.(Boolean(low)); };
  function follow() {
    if (!body) return;
    if (!say.hidden) said = performance.now();
    // At the edge of the table, or out by his lantern once they've sent him off. With something to say he leans in;
    // otherwise he keeps back and out of the way.
    body.crow.perched = !gone || !say.hidden;
    body.rest?.(!sit && say.hidden && !eating); // he stays put while he eats
    say.style.right = '8px';
    say.style.top = body.sayTop() + 'px';
    const at = body.box();
    if (!at) return;
    const under = at.top + at.height + 6; // beside the cards, his words hang just under him; they hold still while he bobs
    if (Math.abs(under - under_) > 18 && !root.classList.contains('is-low')) { under_ = under; root.style.setProperty('--say-top', `${Math.round(Math.min(under, host.clientHeight - 230))}px`); }
    root.classList.add('is-3d');
    Object.assign(bird.style, { left: at.left + 'px', top: at.top + 'px', width: at.width + 'px', height: at.height + 'px' });
  }
  crow?.then((b) => { body = b; }).catch((e) => console.warn(e.message));

  function tick() {
    if (body) { body.show(); follow(); }
    const now = performance.now();
    let s = state();
    if (s?.inHand && !sit) s = null; // the deck is up: only a sitting carries on
    if (!s) { // something else has the reader's attention
      backAt = now;
      body?.rest?.(true);
      root.hidden = true;
      if (hideAt && !sit) rest();
      return;
    }
    root.hidden = false;
    // What has just happened on the cloth
    if (had.onTable > 0 && s.onTable === 0) {
      if (mem.deck?.id !== s.deck) { if (mem.deck) mem.did.decks = Date.now(); mem.deck = { id: s.deck, n: 0 }; }
      mem.deck.n += 1;
      if (had.faceUp > 0 && sit?.kind !== 'welcome') {
        mem.finished += 1;
        finishedAt = now;
        if (had.onTable === 3) mem.threes += 1;
        api.solved('unturned');
      } else if (!sit) api.tried('unturned');
      save();
    }
    if (s.onTable > had.onTable) { api.solved('fan'); api.solved('jumper'); }
    else if (had.fanned && !s.fanned && s.onTable === had.onTable) api.tried('fan'); // opened, closed, nothing taken
    // Shuffling counts by the burst, or every second and a half of a long one
    if (s.cards.some((c) => c.jumped)) mem.did.jumper ||= Date.now();
    if (s.shuffles !== had.shuffles && had.shuffles !== undefined) { mixed ||= now; mixing = now; }
    if (mixed && (now - mixing > 450 || now - mixed > 1500)) { mixed = 0; if (!mem.did.jumper) api.tried('jumper'); }
    if (s.candleLit && !mem.did.candle) { mem.did.candle = Date.now(); save(); }
    had = { onTable: s.onTable, faceUp: s.faceUp, fanned: s.fanned, shuffles: s.shuffles };
    Object.assign(s, { sameDeck: mem.deck?.id === s.deck ? mem.deck.n : 0, canTalk, chart: canTalk && loadNatal() ? wantsChart() : null });
    if (sit) converse(s);
    // he aims his beak at what he is talking about
    if (body) {
      const h = host.getBoundingClientRect();
      // Mid-conversation he settles and listens: no beak at the card while they answer or wait on him
      const l = saying?.line;
      body.crow.talking = Boolean(sit && (l?.input || l?.wait || (sit.kind === 'talk' && sit.said.length) || document.activeElement === box));
      body.crow.point = !body.crow.talking && (sit || hint || (gone && pointing === 'crow')) && pointing && aimBox ? { x: h.left + aimBox.left + aimBox.width / 2, y: h.top + aimBox.top + aimBox.height / 2 } : null;
    }
    if (sit || (hint?.id === 'telling' && !say.hidden)) return; // nothing talks over him
    if (hideAt && now > hideAt) rest();
    if (hideAt || down > 0 || eating) return;
    if (owed && now - touched > 700 && now - backAt > 900) {
      const what = owed;
      owed = null;
      if (what === 'around') { sitWith('around'); return; }
      if (what === 'here') { mark('around'); giveHint({ id: 'here', text: 'I’ll be right here if you want me. Tap me any time, for an idea or a hand.' }, s); return; }
      if (WHAT[what] && !mem.met[what]) { mem.met[what] = Date.now(); save(); giveHint({ id: `what-${what}`, text: WHAT[what] }, s); return; }
    }
    const still = now - touched;
    if (stuck && still > PAUSE_MS) {
      const id = stuck;
      stuck = null;
      helped.add(id);
      giveHint({ id: `stuck-${id}`, ...STUCK[id] }, s);
      return;
    }
    if (stuck || quiet) return;
    // In season, once a day, on a clear table: the night that is waiting
    const due = still > 4000 && !s.onTable && say.hidden && seasonal();
    if (due) { due.seen(); suggested = true; giveHint({ id: 'twelve', text: due.text, ask: [['twelve', due.yes], ['nottonight', 'Not tonight']] }, s); return; }
    if (s.reversed > 0 && still > 2500 && !mem.seen.includes('reversed')) {
      mem.seen.push('reversed');
      save();
      giveHint({ id: 'reversed', point: 'card', text: 'That one’s upside down. Reading it that way is your call, and it’s best to choose before you start.' }, s);
      return;
    }
    if (suggested) return;
    if (finishedAt && now - finishedAt < 8000 && still > PAUSE_MS) {
      const back = canTalk ? null : comeback(mem);
      if (back) { suggested = true; giveHint(back, s); return; }
    }
    if (still < QUIET_MS) return;
    const h = suggestion(s, mem, Date.now());
    if (!h) return;
    suggested = true;
    if (h.gesture) mem.tipped[h.id] = Date.now(); else if (!mem.seen.includes(h.id)) mem.seen.push(h.id);
    save();
    giveHint(h, s);
  }

  // A few things to say in turn, each waiting for them: the last one closes with its own button.
  let telling = [];
  function tellNext() {
    const text = telling.shift();
    giveHint({ id: 'telling', text, ask: telling.length ? [['more-telling', 'Go on']] : [['told', 'I’m ready']] }, state() || {});
  }
  const api = {
    tell(lines) {
      if (sit) return;
      quiet = gone = false;
      owed = stuck = null;
      suggested = true;
      telling = [...lines];
      if (!say.hidden && !leaving) saying = { line: null };
      tellNext();
    },
    /** Starts a sitting, or with no kind asks which one they would like. full: explain everything, as if it were their first. */
    sit(kind, opts) {
      if (kind) sitWith(kind, opts);
      else if (!sit && canTalk && !state()?.onTable) sitWith('talk'); // nothing to choose between before the cards are down
      else if (!sit) offer(!state()?.onTable);
    },
    get sitting() { return sit?.kind || null; },
    /** They tried something and it didn't do what they wanted. Enough of those in a row and he comes over. */
    tried(id) {
      if (sit || helped.has(id) || mem.seen.includes(`stuck-${id}`)) return;
      stuck = tries.add(id, performance.now()) || stuck;
    },
    /** The crow button: brings him in from wherever he is, and asks what they'd like. */
    call() {
      if (sit) { body?.crow.hop(); return; }
      if (saying?.menu && !say.hidden && !leaving) getUp(); else offer();
    },
    solved(id) { tries.solved(id); if (stuck === id) stuck = null; },
  };
  setInterval(tick, 200);
  return api;
}
