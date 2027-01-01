// The Moon ritual on the table: a slip of paper and a stoneware bowl beside the intention candle. Write on the paper,
// light the candle, let the paper catch in its flame and set it down in the bowl. MMTC's own practice.
// The words live in one variable here until they burn. They are never stored, sent, or handed to anything else.
import { createBowlProp, BOWL } from '../cards/render/bowl-prop.js?v=2';
import { flameZ } from '../cards/render/candle-prop.js?v=7';
import { spent } from './burn.js?v=2';
import { WORDS, isClear } from './moon-days.js?v=1';
import { clamp, smooth, mix } from '../sky/look-up.js?v=151';

const HAND = '"Bradley Hand", "Segoe Print", "Dancing Script", "Snell Roundhand", cursive';
const PW = 1.7, PH = 1.1, TURN = 0.1; // the slip of paper, in table units
const BOXES = { paper: { l: 0.9, r: 0.9, b: 0.62, t: 0.62 }, bowl: { l: 0.88, r: 0.88, b: 0.84, t: 0.88 }, candle: { l: 0.7, r: 0.7, b: 0.7, t: 0.9 } };
const NEXT = 0.16; // further apart than the table's own make-room gap, so arriving never pushes anything

function paperArt(prompt, text) {
  const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * PH / PW);
  const g = c.getContext('2d'), W = c.width, H = c.height;
  let seed = 17; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  g.beginPath(); // a torn, not quite straight edge
  for (const [x0, y0, x1, y1] of [[4, 4, W - 4, 4], [W - 4, 4, W - 4, H - 4], [W - 4, H - 4, 4, H - 4], [4, H - 4, 4, 4]]) for (let i = 0; i < 40; i++) g.lineTo(mix(x0, x1, i / 40) + (rnd() - 0.5) * 4, mix(y0, y1, i / 40) + (rnd() - 0.5) * 4);
  g.closePath(); g.fillStyle = '#cfc4ae'; g.fill(); g.save(); g.clip();
  for (let i = 0; i < 700; i++) { g.strokeStyle = rnd() < 0.5 ? 'rgba(255,255,255,.16)' : 'rgba(120,92,56,.09)'; const x = rnd() * W, y = rnd() * H, a = rnd() * 6.3, l = 4 + rnd() * 18; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  g.restore();
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const words = (text || prompt).split(/\s+/); let size = text ? 46 : 44, lines = [];
  for (; size > 17; size -= 2) {
    g.font = `${size}px ${HAND}`; lines = ['']; let wide = false;
    for (const w of words) {
      const next = lines.at(-1) ? `${lines.at(-1)} ${w}` : w;
      if (g.measureText(next).width > W - 70 && lines.at(-1)) lines.push(w); else lines[lines.length - 1] = next;
      wide ||= g.measureText(w).width > W - 70;
    }
    if (!wide && lines.length * size * 1.25 < H - 44) break;
  }
  g.fillStyle = text ? 'rgba(48,38,44,.62)' : 'rgba(74,60,52,.4)';
  lines.forEach((line, i) => g.fillText(line, W / 2, H / 2 + (i - (lines.length - 1) / 2) * size * 1.25));
  return c;
}

/** One thin thread of smoke. `age` in seconds, `strength` 0 to 1. */
function thread(g, x, y, tall, age, strength, still) {
  if (strength <= 0) return;
  const grow = still ? 1 : smooth(age / 2.6), h = tall * grow, t = still ? 0 : age;
  for (const [phase, sway, wide, a] of [[0, 1, 2, 0.3], [0, 1, 7, 0.1], [1.9, 1.4, 3, 0.16], [1.9, 1.4, 11, 0.06]]) {
    const fade = g.createLinearGradient(0, y, 0, y - h);
    fade.addColorStop(0, 'rgba(214,214,226,0)'); fade.addColorStop(0.08, `rgba(214,214,226,${a * strength})`); fade.addColorStop(0.5, `rgba(206,208,222,${a * strength * 0.7})`); fade.addColorStop(1, 'rgba(206,208,222,0)');
    g.strokeStyle = fade; g.lineWidth = wide; g.lineCap = g.lineJoin = 'round'; g.beginPath();
    for (let i = 0; i <= 36; i++) { const k = i / 36; g.lineTo(x + Math.sin(k * 6.5 - t * 1.5 + phase) * sway * (1 + k * k * tall * 0.07) + Math.sin(k * 15 - t * 2.3) * k * 4, y - h * k); }
    g.stroke();
  }
}

export function initMoonRite({ renderer, candle, drawer, reducedMotion, read, busy, uncovered, save, onBurned }) {
  const bowlProp = createBowlProp(renderer), mats = renderer.mats;
  const make = (tag, cls, parent = document.body) => { const n = document.createElement(tag); n.className = cls; parent.appendChild(n); return n; };
  const paperBtn = make('button', 'moon-thing'), bowlBtn = make('button', 'moon-thing'), hint = make('p', 'moon-hint'), fx = make('canvas', 'moon-fx');
  paperBtn.type = bowlBtn.type = 'button'; paperBtn.hidden = bowlBtn.hidden = fx.hidden = hint.hidden = true;
  hint.setAttribute('role', 'status'); fx.setAttribute('aria-hidden', 'true');
  const g = fx.getContext('2d');

  let moon = null, peak = 0, words = '', art = null, version = 0;
  let paper = null, bowl = null, alpha = 0, leaving = false, sheet = null, held = null, burn = null, ash = 0, nudge = 0, puffs = [], hintTimer = 0, wasLit = false;
  const still = () => reducedMotion(), say = (text, ms = 5200) => {
    clearTimeout(hintTimer);
    if (text) {
      hint.textContent = text;
      if (hint.hidden) { hint.hidden = false; void hint.offsetWidth; }
      hint.classList.add('is-on');
      hintTimer = setTimeout(() => {
        hint.classList.remove('is-on');
        hintTimer = setTimeout(() => { hint.textContent = ''; hint.hidden = true; }, 400);
      }, ms);
    } else {
      hint.classList.remove('is-on');
      hint.textContent = '';
      hint.hidden = true;
    }
  };
  const flameLit = () => Boolean(candle()?.state?.lit);
  const redraw = () => { art = moon ? { key: `moon-paper:${++version}`, canvas: paperArt(WORDS[moon.name].prompt, words) } : null; label(); };
  const label = () => {
    if (!moon) return;
    paperBtn.setAttribute('aria-label', words ? 'Your slip of paper, written on. Open it to read or burn it' : `A slip of paper. ${WORDS[moon.name].prompt} Open it to write`);
    bowlBtn.setAttribute('aria-label', words ? 'The bowl. Burn the paper in it' : 'A dark stone bowl, for burning the paper');
  };

  // ---- setting the table: candle, bowl and paper find clear cloth together, or wait until there is some
  function grid(view, box, want) {
    const out = [], x0 = view.minX + box.l, x1 = view.maxX - box.r, y0 = view.minY + box.b, y1 = view.maxY - box.t;
    for (let i = 0; i <= 20; i++) for (let j = 0; j <= 20; j++) { const x = mix(x0, x1, i / 20), y = mix(y0, y1, j / 20); out.push({ x, y, cost: Math.hypot(x - want.x, (y - want.y) * 1.1) }); }
    return out.sort((a, b) => a.cost - b.cost);
  }
  const flameFits = (s) => { const top = (document.querySelector('.sitebar')?.getBoundingClientRect().bottom || 0) + 26, p = renderer.projectWorldToScreen(s.x, s.y, 4.6); return p.y > top && p.x > 24 && p.x < innerWidth - 24 && uncovered(s, 0.5); };
  // A few arrangements, nicest first: phones and full tables need the later ones.
  const layout = (table, need) => { for (const [cx, cy, by] of [[0.62, 0.3, 0.55], [0.62, 0.42, 0.2], [0.62, 0.3, 1.1], [-0.62, 0.3, 0.55], [0.62, 0.1, 0.4]]) { const at = arrange(table, need, cx, cy, by); if (at) return at; if (need.length === 1) break; } return null; };
  function arrange(table, need, cx, cy, by) {
    const items = [...table.items], v = table.view, out = {}, there = candle()?.state;
    const from = there || { x: Math.sign(cx) * Math.min(1.9, v.maxX * Math.abs(cx)), y: mix(v.minY, v.maxY, cy) }, side = from.x >= 0 ? -1 : 1;
    const wants = { candle: from, bowl: { x: from.x + side * 2.05, y: from.y + by }, paper: { x: from.x + side * 1.5, y: from.y - 1.7 } };
    for (const name of need) {
      if (name === 'candle' && there) continue;
      const box = BOXES[name], ok = name === 'candle' ? flameFits : (s) => uncovered(s, box.r, box.b);
      const spot = grid(v, box, wants[name]).find((s) => isClear(s, box, { items, keepClear: table.keepClear }, NEXT) && ok(s));
      if (!spot) return null;
      out[name] = { x: spot.x, y: spot.y }; items.push({ ...out[name], box });
    }
    return out;
  }
  function arrive(saved) {
    const table = read(); if (!table) return false;
    const api = candle(); if (!api) return false;
    const kind = WORDS[moon.name].candle, first = !saved?.paper;
    if (!first) { paper = { ...saved.paper }; bowl = { ...saved.bowl }; }
    else {
      // clear of the cloth a spread lies on too, if there is that much room
      const wide = { ...table, keepClear: table.keepClear.map((k) => ({ ...k, box: { l: k.box.l + 0.4, r: k.box.r + 0.4, b: k.box.b + 0.4, t: k.box.t + 0.4 } })) };
      const all = ['candle', 'bowl', 'paper'], at = layout(wide, all) || layout(table, all);
      if (!at) return false;
      paper = at.paper; bowl = at.bowl;
      if (!api.state) api.place(at.candle.x, at.candle.y, kind, true);
    }
    if (api.state?.kind === kind) api.dedicate({ id: moon.id, name: moon.name, peak });
    wasLit = flameLit(); words = ''; burn = null; ash = 0; leaving = false; alpha = still() ? 1 : 0;
    redraw(); keep();
    return true;
  }
  const keep = () => save({ paper: paper && { x: paper.x, y: paper.y }, bowl: bowl && { x: bowl.x, y: bowl.y } });
  function clear(all = true) { // paper and bowl leave the table; a candle nobody lit goes with them
    closeSheet(); held = null; burn = null; words = ''; art = null; paper = null; leaving = true; say('');
    const c = candle()?.state;
    if (all && c?.rite && !c.lit && !c.litAt) candle().remove();
  }
  const putAway = (all) => { clear(all); save({ done: true }); };

  // ---- writing
  function closeSheet() { if (!sheet) return; sheet.remove(); sheet = null; }
  function write() {
    if (sheet || burn || !paper) return;
    document.querySelector('.candle-sheet .cr-close')?.click();
    const w = WORDS[moon.name], back = document.activeElement;
    sheet = document.createElement('div'); sheet.className = 'moon-write'; sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-modal', 'true'); sheet.setAttribute('aria-label', w.prompt);
    // Spelling and autofill helpers are off: some of them send what is typed to a server.
    sheet.innerHTML = `<div class="moon-slip"><label for="moon-words"></label>
      <textarea id="moon-words" maxlength="160" rows="4" autocomplete="off" autocorrect="off" spellcheck="false" data-gramm="false" data-1p-ignore data-lpignore="true"></textarea>
      <small>Only on this paper. Never saved, never sent, gone when it burns.</small></div>
      <div class="moon-write-do"><button type="button" class="moon-main" data-lay>Lay it on the table</button><button type="button" data-next></button><button type="button" class="moon-away" data-away>Put the ritual away</button></div>`;
    const area = sheet.querySelector('textarea'), next = sheet.querySelector('[data-next]');
    sheet.querySelector('label').textContent = w.prompt; area.value = words;
    const step = () => {
      const c = candle()?.state;
      next.textContent = c?.lit ? 'Burn it in the flame' : c && !spent(c) ? 'Light the candle' : 'Bring out the candle';
      next.disabled = !area.value.trim();
    };
    const lay = () => { closeSheet(); redraw(); (back && back !== document.body ? back : paperBtn).focus?.({ preventScroll: true }); };
    area.addEventListener('input', () => { words = area.value.replace(/\s+/g, ' ').trimStart(); step(); });
    step();
    sheet.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (e.target === sheet || b?.dataset.lay !== undefined) { words = words.trim(); lay(); guideOn(); }
      else if (b === next) { words = words.trim(); lay(); if (flameLit()) burnByTap(); else lightIt(); }
      else if (b?.dataset.away !== undefined) putAway(true);
    });
    sheet.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); words = words.trim(); lay(); }
      if (e.key !== 'Tab') return;
      const all = [area, ...sheet.querySelectorAll('button:not([disabled])')], at = all.indexOf(document.activeElement);
      if (e.shiftKey ? at <= 0 : at === all.length - 1) { e.preventDefault(); all.at(e.shiftKey ? -1 : 0).focus(); }
    });
    document.body.appendChild(sheet);
    area.focus({ preventScroll: true });
  }
  function lightIt() {
    const api = candle(), c = api?.state;
    if (!api) return;
    if (c && !spent(c)) { api.open(); return; }
    if (c) api.remove();
    const table = read(), at = table && layout(table, ['candle'])?.candle;
    if (!at) { say('Make a little room on the table for the candle first.'); return; }
    api.place(at.x, at.y, WORDS[moon.name].candle, true); api.dedicate({ id: moon.id, name: moon.name, peak }); api.open();
  }
  function guideOn() {
    if (!words) return;
    if (flameLit()) say('Bring the paper to the flame.');
    else { nudge = performance.now(); say('Light the candle first, then bring the paper to its flame.'); }
  }

  // ---- where things are on the screen
  const px = (x, y, z = 0) => renderer.projectWorldToScreen(x, y, z);
  const unit = (at) => { const a = px(at.x, at.y), b = px(at.x + 1, at.y); return Math.hypot(b.x - a.x, b.y - a.y); };
  const flameAt = () => { const c = candle()?.state; return c ? px(c.x, c.y, flameZ(c) + 0.2) : null; };
  function bowlOnScreen() {
    const { x, y } = bowl, c = px(x, y, BOWL.h), l = px(x - BOWL.r, y, BOWL.h), r = px(x + BOWL.r, y, BOWL.h), n = px(x, y - BOWL.r, BOWL.h), f = px(x, y + BOWL.r, BOWL.h), d = px(x, y, BOWL.floor);
    return { cx: c.x, cy: (n.y + f.y) / 2, rx: Math.hypot(r.x - l.x, r.y - l.y) / 2, ry: Math.abs(n.y - f.y) / 2, floor: d };
  }

  // ---- fire
  const NX = 170, NY = Math.round(NX * PH / PW);
  let sheetPx = null; // the paper's own pixels while it burns
  function catchFire(at, lx, ly) {
    const small = document.createElement('canvas'); small.width = NX; small.height = NY;
    const s = small.getContext('2d', { willReadFrequently: true }); s.drawImage(art.canvas, 0, 0, NX, NY);
    const map = new Float32Array(NX * NY), sx = clamp(lx) * NX, sy = clamp(ly) * NY, far = Math.max(Math.hypot(sx, sy), Math.hypot(NX - sx, sy), Math.hypot(sx, NY - sy), Math.hypot(NX - sx, NY - sy));
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const n = Math.sin(i * 0.13 + j * 0.07) + Math.sin(i * 0.05 - j * 0.19 + 2) + 0.6 * Math.sin(i * 0.41 + j * 0.33) + 0.4 * Math.sin(i * 0.9 - j * 0.77);
      map[j * NX + i] = 0.04 + 0.82 * Math.hypot(i - sx, j - sy) / far + 0.035 * (n + 1.6);
    }
    sheetPx = { small, s, src: s.getImageData(0, 0, NX, NY), out: s.createImageData(NX, NY), map };
    burn = { ...at, p: 0, where: 'hand', since: performance.now() };
    drawer()?.updatePutAwayDropZone(false);
    navigator.vibrate?.(15); say('Now carry it to the bowl.');
  }
  function burntPaper(p) {
    const { src, out, map, s, small } = sheetPx, a = src.data, d = out.data, edge = [];
    for (let i = 0, k = 0; i < map.length; i++, k += 4) {
      const v = map[i] - p;
      if (v < 0 || a[k + 3] < 40) { d[k + 3] = 0; continue; }
      let r = a[k], gg = a[k + 1], b = a[k + 2];
      if (v < 0.012) { r = 255; gg = 150; b = 46; if (i % 23 === 0) edge.push([i % NX / NX - 0.5, Math.floor(i / NX) / NY - 0.5]); }
      else if (v < 0.045) { const q = (v - 0.012) / 0.033; r = 22 + q * 30; gg = 14 + q * 18; b = 12 + q * 10; }
      else if (v < 0.15) { const q = (v - 0.045) / 0.105; r *= 0.24 + 0.76 * q; gg *= 0.16 + 0.84 * q; b *= 0.1 + 0.9 * q; }
      d[k] = r; d[k + 1] = gg; d[k + 2] = b; d[k + 3] = a[k + 3];
    }
    s.putImageData(out, 0, 0);
    return { small, edge };
  }
  const setDown = () => { if (burn?.where === 'hand') { burn.where = 'air'; burn.from = { x: burn.x, y: burn.y }; burn.since = performance.now(); held = null; } };
  function burnByTap() { // the same steps without a drag
    if (!words || burn || !paper || !flameLit()) { guideOn(); return; }
    const from = px(paper.x, paper.y), w = unit(paper) * PW;
    if (still()) { catchFire({ ...from, w }, 0.8, 0); setDown(); return; }
    held = { auto: true, x: from.x, y: from.y, from, w, start: performance.now() };
  }

  // ---- picking things up
  function dragging(btn, name) {
    let press = null, dropped = false;
    btn.addEventListener('pointerdown', (e) => {
      const at = name === 'paper' ? paper : bowl; if (!at || held || burn) return;
      const c = px(at.x, at.y); dropped = false;
      btn.setPointerCapture?.(e.pointerId);
      press = { id: e.pointerId, sx: e.clientX, sy: e.clientY, ox: e.clientX - c.x, oy: e.clientY - c.y, moved: false };
    });
    btn.addEventListener('pointermove', (e) => {
      if (!press || e.pointerId !== press.id) return;
      if (!press.moved && Math.hypot(e.clientX - press.sx, e.clientY - press.sy) < 9) return;
      press.moved = true;
      const x = e.clientX - press.ox, y = e.clientY - press.oy;
      if (name === 'paper') {
        if (burn) { if (burn.where === 'hand') { burn.x = x; burn.y = y; } return; }
        if (!paper) return;
        held ||= { w: unit(paper) * PW, hot: 0 }; held.x = x; held.y = y;
      } else { const p = renderer.screenToTable(x, y, 0); if (p && bowl) { bowl.x = p.x; bowl.y = p.y; bowl.lift = 0.12; } }
      drawer()?.updatePutAwayDropZone(name === 'bowl' || e.clientY < 170, e.clientY, 'intention-candle'); // the flame is up there too, so the paper only sees it close by
    });
    const up = (e) => {
      if (!press || e.pointerId !== press.id) return;
      const { moved } = press; press = null; dropped = moved;
      if (!moved) return;
      const wasBurning = burn; if (bowl) bowl.lift = 0;
      const away = drawer()?.finishPutAwayDrag(e.clientY, { cancelled: e.type === 'pointercancel' || Boolean(wasBurning), toolId: 'intention-candle' });
      if (wasBurning) { setDown(); return; }
      if (away) { putAway(false); return; }
      if (name === 'paper' && held && paper) {
        const p = renderer.screenToTable(held.x, held.y, 0), v = read()?.view;
        if (p) { paper.x = v ? Math.max(v.minX + 0.6, Math.min(v.maxX - 0.6, p.x)) : p.x; paper.y = v ? Math.max(v.minY + 0.5, Math.min(v.maxY - 0.5, p.y)) : p.y; }
        const f = flameAt(), near = f && Math.hypot(f.x - held.x, f.y - held.y) < held.w;
        held = null;
        if (near && !words) say('Write on the paper first. Tap it to open it.');
        else if (near && !flameLit()) guideOn();
      }
      keep();
    };
    btn.addEventListener('pointerup', up); btn.addEventListener('pointercancel', up);
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
    btn.addEventListener('click', () => {
      if (dropped) { dropped = false; return; }
      if (name === 'paper') write();
      else if (words && flameLit()) burnByTap(); else if (words) guideOn(); else say('When the paper is burning, set it down in here.');
    });
  }
  dragging(paperBtn, 'paper'); dragging(bowlBtn, 'bowl');

  addEventListener('mm:candle-out', (e) => { if (!still()) puffs.push({ ...e.detail, at: performance.now() }); });

  // ---- every frame, with the table's camera
  let last = 0, room = 0;
  function step(now, quiet) {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    alpha = still() ? (leaving ? 0 : 1) : clamp(alpha + (leaving ? -dt : dt) / 0.7);
    if (leaving && alpha <= 0) { bowl = null; ash = 0; leaving = false; }
    const lit = flameLit();
    if (paper && lit && !wasLit && !burn) say(words ? 'Bring the paper to the flame.' : 'Tap the paper and write, whenever you are ready.');
    wasLit = lit;
    if (words && paper) candle()?.hold?.();
    if (paper && !held && !burn && !sheet && now > room) { // slides off anything that is dealt or set down on it
      room = now + 200;
      const table = !busy() && read();
      if (table) for (const [name, at] of [['paper', paper], ['bowl', bowl]]) {
        const others = { items: table.items.filter((i) => i.id !== `moon-${name}`), keepClear: table.keepClear };
        if (!at || at.to || at.lift || isClear(at, BOXES[name], others, 0)) continue;
        const to = grid(table.view, BOXES[name], at).find((s) => isClear(s, BOXES[name], others, NEXT) && uncovered(s, BOXES[name].r, BOXES[name].b));
        if (to) { at.from = { x: at.x, y: at.y }; at.to = to; at.t0 = now; }
      }
    }
    for (const at of [paper, bowl]) if (at?.to) {
      const k = still() ? 1 : clamp((now - at.t0) / 340), e = 1 - (1 - k) ** 3;
      at.x = mix(at.from.x, at.to.x, e); at.y = mix(at.from.y, at.to.y, e);
      if (k >= 1) { at.to = null; keep(); }
    }
    // the paper points at the candle: a small slide toward it and back
    let nx = 0, ny = 0;
    if (nudge && paper && candle()?.state) { const k = (now - nudge) / 900; if (k >= 1 || still()) nudge = 0; else { const c = candle().state, d = Math.hypot(c.x - paper.x, c.y - paper.y) || 1, a = Math.sin(Math.PI * k) * 0.22; nx = (c.x - paper.x) / d * a; ny = (c.y - paper.y) / d * a; } }
    const loose = [];
    if (bowl) for (const [w, a] of [[2.12, 0.5], [2.02, 0.62]]) loose.push({ slot: `bowl-shadow-${w}`, key: 'bowl-shadow', canvas: roundShadow(), x: bowl.x + 0.03, y: bowl.y - 0.05, w: BOWL.r * w * 0.92, h: BOWL.r * w * 0.92, alpha: alpha * a });
    if (paper && art && !held && !burn) loose.push({ slot: 'moon-paper', key: art.key, canvas: art.canvas, x: paper.x + nx, y: paper.y + ny, w: PW, h: PH, rot: TURN, alpha, thin: true });
    const ember = burn?.where === 'bowl' ? Math.min(1, burn.p * 3) * (0.8 + 0.2 * Math.sin(now / 90)) : ash ? clamp(1 - (now - ash) / 4000) * 0.5 : 0;
    mats.standing = bowl ? () => bowlProp({ ...bowl, alpha, ember: still() ? 0.3 * Math.min(1, ember) : ember }, candle()?.state) : null;

    const show = moon && paper && !quiet && !busy() && !sheet && !(held?.auto) && (!burn || burn.where === 'hand');
    place(paperBtn, show, () => { const c = burn?.where === 'hand' ? burn : px(paper.x, paper.y), u = unit(paper); return [c.x, c.y, u * PW, u * PH * 0.92]; });
    place(bowlBtn, show && bowl && !burn, () => { const b = bowlOnScreen(); return [b.cx, b.cy + b.ry * 0.25, b.rx * 2.1, b.ry * 2.6]; });
    paint(now, dt);
    return loose;
  }
  function place(btn, on, where) {
    if (btn.hidden === Boolean(on)) btn.hidden = !on;
    if (!on) return;
    const [x, y, w0, h0] = where(), w = Math.max(48, w0), h = Math.max(48, h0);
    btn.style.cssText = `left:${(x - w / 2).toFixed(1)}px;top:${(y - h / 2).toFixed(1)}px;width:${w.toFixed(1)}px;height:${h.toFixed(1)}px`;
  }
  let shade = null;
  function roundShadow() {
    if (shade) return shade;
    shade = document.createElement('canvas'); shade.width = shade.height = 128;
    const s = shade.getContext('2d'), f = s.createRadialGradient(64, 64, 52, 64, 64, 63);
    f.addColorStop(0, 'rgba(0,0,0,.8)'); f.addColorStop(1, 'rgba(0,0,0,0)'); s.fillStyle = f; s.fillRect(0, 0, 128, 128);
    return shade;
  }

  const flakes = Array.from({ length: 46 }, (_, i) => { const r = (n) => { const v = Math.sin(i * 91.7 + n * 47.3) * 9631.7; return v - Math.floor(v); }; const a = r(1) * 6.3, d = Math.sqrt(r(2)); return { x: Math.cos(a) * d, y: Math.sin(a) * d, w: 0.1 + r(3) * 0.2, turn: r(4) * 3.1, tone: 26 + r(5) * 62, hot: r(6) }; });
  function drawAsh(now, much) {
    const b = bowlOnScreen(), rx = b.rx * 0.56, ry = b.ry * 0.5;
    g.save(); g.globalAlpha = alpha;
    flakes.forEach((f, i) => {
      if (i / flakes.length > much) return;
      const x = b.floor.x + f.x * rx, y = b.floor.y + f.y * ry - (1 - Math.hypot(f.x, f.y)) * ry * 0.5;
      g.save(); g.translate(x, y); g.rotate(f.turn * 0.5); g.scale(1, 0.55);
      g.fillStyle = `rgb(${f.tone},${f.tone},${f.tone + 4})`; g.beginPath(); g.moveTo(-f.w * rx, 0); g.lineTo(-f.w * rx * 0.2, -f.w * rx * 0.7); g.lineTo(f.w * rx, -f.w * rx * 0.1); g.lineTo(f.w * rx * 0.3, f.w * rx * 0.7); g.fill(); g.restore();
      const cool = ash ? clamp(1 - (now - ash) / (2500 + f.hot * 3500)) : 1;
      if (f.hot > 0.72 && cool > 0) { const s = still() ? 0.7 : 0.6 + 0.4 * Math.sin(now / 130 + i); g.fillStyle = `rgba(255,${110 + f.hot * 60},40,${cool * s})`; g.beginPath(); g.arc(x, y, 1 + f.w * 5, 0, 7); g.fill(); }
    });
    g.restore();
  }
  let clean = true;
  function paint(now, dt) {
    puffs = puffs.filter((p) => now - p.at < 4200);
    const live = held || burn || ash || puffs.length;
    if (!live) { if (!clean) { fx.hidden = true; clean = true; } return; }
    const dpr = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight;
    if (fx.width !== Math.round(W * dpr) || fx.height !== Math.round(H * dpr)) { fx.width = Math.round(W * dpr); fx.height = Math.round(H * dpr); }
    fx.hidden = false; clean = false;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    for (const p of puffs) { const s = px(p.x, p.y, p.z), age = (now - p.at) / 1000; thread(g, s.x, s.y, 130, age + 0.6, clamp((4.2 - age) / 2.4), false); }

    if (held) {
      const f = flameAt(), h = held.w * PH / PW;
      if (held.auto) { // carried to the flame by itself
        if (!f || !flameLit()) { held = null; guideOn(); return; }
        const k = smooth((now - held.start) / 1000); held.x = mix(held.from.x, f.x - held.w * 0.42, k); held.y = mix(held.from.y, f.y + h * 0.45, k);
      }
      const dx = f ? f.x - held.x : 1e4, dy = f ? f.y - held.y : 1e4, touching = Math.abs(dx) < held.w / 2 + 6 && Math.abs(dy) < h / 2 + 12;
      if (touching && words && flameLit()) {
        held.hot = (held.hot || 0) + dt;
        if (held.hot > 0.35) { const h0 = held, auto = held.auto; catchFire({ x: h0.x, y: h0.y, w: h0.w }, dx / h0.w + 0.5, dy / h + 0.5); if (auto) setTimeout(setDown, 900); held = null; }
      } else held.hot = 0;
      if (held) {
        g.save(); g.translate(held.x, held.y); g.rotate(-TURN * 0.6);
        g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 8; g.shadowOffsetX = 3; g.shadowOffsetY = 7;
        g.drawImage(art.canvas, -held.w * 0.53, -h * 0.53, held.w * 1.06, h * 1.06); g.restore();
      }
    }
    if (burn) {
      const b = bowlOnScreen();
      if (burn.where === 'hand') { burn.p = Math.min(0.5, burn.p + dt * 0.06); if (burn.p >= 0.45) setDown(); }
      let x = burn.x, y = burn.y, w = burn.w, flat = 1, turn = -TURN * 0.6, sunk = 0;
      if (burn.where === 'air') {
        const k = still() ? 1 : smooth((now - burn.since) / 700); burn.p += dt * 0.08; sunk = k;
        x = mix(burn.from.x, b.floor.x, k); y = mix(burn.from.y, b.floor.y - b.ry * 0.42, k) - Math.sin(Math.PI * k) * 26;
        if (k >= 1) { burn.where = 'bowl'; burn.since = now; navigator.vibrate?.(8); say('It burns down in the bowl.'); }
      } else if (burn.where === 'bowl') { sunk = 1; x = b.floor.x; y = b.floor.y - b.ry * 0.42 * (1 - burn.p * 0.8); burn.p += dt * (still() ? 0.5 : 0.21); }
      const curl = sunk * clamp(burn.p * 1.1);
      w = mix(burn.w, b.rx * 1.45, sunk) * (1 - curl * 0.3); flat = mix(1, 0.8 - curl * 0.3, sunk); turn += curl * 0.35;
      if (burn.where === 'bowl') drawAsh(now, clamp(burn.p * 1.1));
      const h = w * PH / PW * flat, { small, edge } = burntPaper(burn.p);
      g.save();
      if (sunk > 0.75) { // behind the bowl's near edge
        g.beginPath(); g.ellipse(b.cx, b.cy, b.rx * 0.93, b.ry * 0.9, 0, Math.PI, 0, true); g.lineTo(b.cx + b.rx * 0.93, b.cy - 400); g.lineTo(b.cx - b.rx * 0.93, b.cy - 400); g.closePath(); g.clip();
      }
      g.translate(x, y); g.rotate(turn); g.transform(1, 0, curl * 0.25, 1, 0, 0);
      // it curls as it goes: drawn in upright strips that lift toward the ends
      const N = 16; for (let i = 0; i < N; i++) { const u = (i + 0.5) / N - 0.5, up = -curl * u * u * w * 1.1; g.drawImage(small, i * NX / N, 0, NX / N, NY, (i / N - 0.5) * w, -h / 2 + up, w / N + 0.6, h); }
      g.globalCompositeOperation = 'lighter';
      const want = still() ? 7 : 22, every = Math.max(1, Math.floor(edge.length / want));
      edge.forEach(([ex, ey], i) => {
        if (i % every) return;
        const flick = still() ? 0.8 : 0.65 + 0.35 * Math.sin(now / 70 + i * 2.7) * Math.sin(now / 113 + i), tall = w * 0.17 * flick, fx0 = ex * w + (still() ? 0 : Math.sin(now / 95 + i) * 1.5), fy = ey * h - curl * ex * ex * w * 1.1;
        g.save(); g.translate(fx0, fy); g.rotate(-turn); g.scale(0.42, 1);
        const f = g.createRadialGradient(0, -tall * 0.35, 0, 0, -tall * 0.6, tall);
        f.addColorStop(0, 'rgba(255,226,150,.62)'); f.addColorStop(0.35, 'rgba(255,146,46,.36)'); f.addColorStop(1, 'rgba(190,50,10,0)');
        g.fillStyle = f; g.beginPath(); g.arc(0, -tall * 0.6, tall, 0, 7); g.fill(); g.restore();
      });
      g.restore();
      if (burn.where === 'bowl') thread(g, b.floor.x, b.cy - b.ry * 0.5, H * 0.42, (now - burn.since) / 1000, clamp((now - burn.since) / 1500), still());
      if (burn.p >= 1.06) { // gone: the words go with it
        words = ''; art = null; sheetPx = null; burn = null; paper = null; ash = now;
        save({ done: true }); say('');
        setTimeout(() => onBurned(), still() ? 900 : 1500);
      }
    } else if (ash && bowl) {
      drawAsh(now, 1);
      const b = bowlOnScreen(), age = (now - ash) / 1000;
      thread(g, b.floor.x, b.cy - b.ry * 0.5, H * 0.42 + age * 14, still() ? 9 : age + 4, clamp(1 - (age - 3) / 5) * alpha, still());
    }
  }

  return {
    arrive, clear, putAway, step, write,
    set(next, at) { moon = next || moon; peak = at || peak; },
    get out() { return Boolean(paper || burn); },
    get busy() { return Boolean(words || sheet || burn || held || ash || (paper && candle()?.state?.rite && candle().state.lit)); },
    get candleSpot() { const t = read(); return t && layout(t, ['candle'])?.candle; },
    settleAsh() { leaving = true; },
    get items() {
      const out = [];
      if (paper && !held && !burn) out.push({ id: 'moon-paper', x: paper.x, y: paper.y, box: BOXES.paper });
      if (bowl && !leaving) out.push({ id: 'moon-bowl', x: bowl.x, y: bowl.y, box: BOXES.bowl });
      return out;
    },
    move(id, x, y) { const at = id === 'moon-paper' ? paper : id === 'moon-bowl' ? bowl : null; if (at && !at.to) { at.x = x; at.y = y; } return id.startsWith('moon-'); },
    keep: () => { if (paper) keep(); },
  };
}
