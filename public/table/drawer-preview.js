import { DRAWER_PREVIEWS } from './drawer-preview-data.js?v=1';

export const TAP_SLOP = 8;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// The fan blooms from the tap: every card pivots on its bottom-centre at the
// finger, so the whole hand opens upward and never covers the touch point.
// Cards end 66% bigger than the deck in the cubby, then rise a few pixels.
export const PREVIEW_GROW = 1.66;
export const PREVIEW_LIFT = 10;
export function previewLayout(rect, viewport, aspect, tiles = false, tapY = null, tapX = null) {
  const margin = 8;
  const ax = rect.left + rect.width / 2;
  const ay = rect.top + rect.height / 2;
  // A tile in the pile is drawn at true scale in a tarot-sized cubby (34.9 of 120 mm tall).
  const restingH = tiles ? rect.height * (34.9 / 120) : Math.min(rect.height, rect.width / aspect);
  const h = restingH * PREVIEW_GROW;
  const w = h * aspect;
  const count = tiles ? 4 : 5;
  const spread = tiles ? 0 : 19; // degrees between neighbours
  const poses = Array.from({ length: count }, (_, i) => {
    const k = i - (count - 1) / 2;
    return tiles
      ? { angle: [-16, 9, -4, 14][i], x: [-.62, .55, -.08, .2][i] * w, y: [.08, .04, -.12, -.3][i] * h }
      : { angle: k * spread, x: 0, y: Math.abs(k) * h * .015 };
  });
  // The pivot stays on the finger. Near a screen edge the fan leans toward
  // the open side instead of sliding away from the touch.
  let px = clamp(tapX ?? ax, rect.left, rect.right);
  if (!tiles) {
    const base = poses.map(p => p.angle);
    const corners = (a) => {
      const t = a * Math.PI / 180, c = Math.cos(t), sn = Math.sin(t);
      return [[-w / 2, 0], [w / 2, 0], [-w / 2, -h], [w / 2, -h]].map(([x, y]) => x * c - y * sn);
    };
    const span = (l, q) => {
      const xs = base.flatMap(a => corners(a * q + l));
      return [Math.min(...xs), Math.max(...xs)];
    };
    const fitsAt = (l, q) => { const [lo, hi] = span(l, q); return px + lo >= margin && px + hi <= viewport.width - margin; };
    // Lean toward the open side first, then fold the fan tighter; as a last
    // resort (deck hard against a narrow screen edge) slide the pivot over.
    let lean = 0, squeeze = 1, found = false;
    search: for (const q of [1, .8, .65, .5]) {
      for (let d = 0; d <= 32; d += 2) {
        for (const l of [d, -d]) if (fitsAt(l, q)) { lean = l; squeeze = q; found = true; break search; }
      }
    }
    if (!found) {
      squeeze = .5; lean = px < viewport.width / 2 ? 20 : -20;
      const [lo, hi] = span(lean, squeeze);
      px = clamp(px, margin - lo, viewport.width - margin - hi);
    }
    // Lift each card by its own tilt so no corner ever dips below the finger.
    poses.forEach((p, i) => { p.angle = base[i] * squeeze + lean; p.y = -(w / 2) * Math.abs(Math.sin(p.angle * Math.PI / 180)); });
  } else {
    const shift = clamp(px, margin + w * 1.1, viewport.width - margin - w * 1.1) - px;
    poses.forEach(p => { p.x += shift; });
  }
  // Keep the finger below the fan; near the top of the screen push the pivot
  // down just enough for the cards to stay fully on screen.
  let py = clamp(tapY ?? ay, rect.top, rect.bottom);
  const rise = Math.max(...poses.map(p => {
    const t = Math.abs(p.angle * Math.PI / 180);
    return -p.y + h * Math.cos(t) + (w / 2) * Math.sin(t) + (tiles ? h * .5 : 0);
  }));
  py = Math.max(py, margin + PREVIEW_LIFT + rise);
  return { ax, ay, w, h, px, py, initialScale: restingH / h, poses, lip: rect.top, ceiling: py, cx: px };
}

/** One non-interactive, viewport-fixed preview. Nothing is placed on the table. */
export class DrawerPreview {
  constructor() {
    this.cache = new Map();
    this.el = null;
    this.closing = new Map();
    this.hapticTimer = null;
    this.sourceTool = null;
  }

  // Pointerdown starts requests. Retain images so repeated previews reuse them.
  prepare(id) {
    const data = DRAWER_PREVIEWS[id];
    if (!data) return null;
    if (!this.cache.has(id)) {
      const images = data.faces.map(src => {
        const img = new Image();
        img.decoding = 'async';
        img.draggable = false;
        img.alt = '';
        img.src = src;
        return img;
      });
      this.cache.set(id, images);
    }
    return data;
  }

  show(id, tile, tapY = null, tapX = null) {
    const data = this.prepare(id);
    if (!data) return false;
    this.hide();
    const tool = tile.querySelector('.cubby-tool') || tile;
    const rect = tool.getBoundingClientRect();
    const l = previewLayout(rect, { width: window.innerWidth, height: window.innerHeight }, data.aspect, data.tiles, tapY, tapX);
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const el = document.createElement('div');
    el.className = 'drawer-face-preview' + (data.tiles ? ' is-tiles' : '');
    const status = document.createElement('span');
    status.className = 'drawer-face-preview-status';
    status.setAttribute('role', 'status');
    status.textContent = data.label + '. Preview open. Activate the deck again to place it.';
    el.appendChild(status);
    // A soft white bloom where the finger is.
    const glow = document.createElement('div');
    glow.className = 'drawer-face-preview-glow';
    glow.style.left = l.px + 'px';
    glow.style.top = (l.py - l.h * .45) + 'px';
    el.appendChild(glow);
    const cards = [];
    l.poses.forEach((pose, i) => {
      const img = this.cache.get(id)[i].cloneNode(false);
      img.className = 'drawer-face-preview-art';
      Object.assign(img.style, { width: l.w + 'px', height: l.h + 'px', left: (l.px - l.w / 2) + 'px', top: (l.py - l.h) + 'px' });
      el.appendChild(img);
      // From the deck in the cubby (resting size, stacked) to the open fan.
      const s0 = l.initialScale;
      const dx0 = l.ax - l.px, dy0 = l.ay - (l.py - s0 * l.h / 2);
      const start = `translate(${dx0}px, ${dy0}px) rotate(0deg) scale(${s0})`;
      const mid = `translate(${pose.x * .7}px, ${pose.y * .7}px) rotate(${pose.angle * .8}deg) scale(.88)`;
      const end = `translate(${pose.x}px, ${pose.y - PREVIEW_LIFT}px) rotate(${pose.angle}deg) scale(1)`;
      img._frames = [
        { transform: start, opacity: 0, filter: 'brightness(1.9) drop-shadow(0 0 0 rgba(255,255,255,0))' },
        { transform: mid, opacity: 1, filter: 'brightness(1.3) drop-shadow(0 0 12px rgba(255,255,255,.8))', offset: .5 },
        { transform: end, opacity: 1, filter: 'brightness(1) drop-shadow(0 8px 12px rgba(0,0,0,.45))' },
      ];
      img._delay = (data.tiles ? i * 35 : Math.abs(i - (l.poses.length - 1) / 2) * 30);
      cards.push(img);
    });
    document.body.appendChild(el);
    this.el = el;
    this.sourceTool = tool;
    for (const img of cards) {
      img.animate?.(reduce ? [{ opacity: 0, transform: img._frames[2].transform }, { opacity: 1, transform: img._frames[2].transform }] : img._frames,
        { duration: reduce ? 120 : 540, delay: reduce ? 0 : img._delay, easing: 'cubic-bezier(.2,.75,.25,1)', fill: 'both' });
    }
    if (!reduce) glow.animate?.([{ opacity: 0, transform: 'translate(-50%,-50%) scale(.3)' }, { opacity: .9, offset: .35 }, { opacity: 0, transform: 'translate(-50%,-50%) scale(1.6)' }],
      { duration: 650, easing: 'ease-out', fill: 'both' });
    this.hapticTimer = setTimeout(() => {
      this.hapticTimer = null;
      if (this.el === el) { try { navigator.vibrate?.(8); } catch (_) {} }
    }, 60);
    return true;
  }

  hide() {
    if (!this.el) return;
    const closing = this.el;
    const tool = this.sourceTool;
    clearTimeout(this.hapticTimer);
    this.hapticTimer = null;
    this.el = null;
    this.sourceTool = null;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    for (const img of closing.querySelectorAll?.('.drawer-face-preview-art') || []) {
      if (!img._frames || !img.animate) continue;
      img.getAnimations?.().forEach(a => a.cancel());
      const f = img._frames;
      img.animate?.(reduce ? [{ opacity: 1, transform: f[2].transform }, { opacity: 0, transform: f[2].transform }]
        : [f[2], { ...f[1], filter: 'brightness(1.4) drop-shadow(0 0 8px rgba(255,255,255,.6))', offset: .45 }, f[0]],
        { duration: reduce ? 100 : 210, easing: 'cubic-bezier(.5,0,.75,.4)', fill: 'both' });
    }
    const timer = setTimeout(() => {
      closing.remove();
      this.closing.delete(closing);
      // The stack settles only if it is still in the open drawer and is not
      // already being previewed again. No motion in reduced-motion mode.
      if (tool && this.sourceTool !== tool && tool.closest?.('.tool-drawer.is-open')
          && !tool.closest?.('.is-out') && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
        tool.animate?.([{ transform: 'translateY(-1px)' }, { transform: 'translateY(1px)' }, { transform: 'translateY(0)' }], { duration: 120, easing: 'ease-out' });
      }
    }, 215);
    this.closing.set(closing, timer);
  }

  remove() {
    clearTimeout(this.hapticTimer);
    this.hapticTimer = null;
    this.el?.remove();
    this.el = null;
    this.sourceTool = null;
    for (const [el, timer] of this.closing) {
      clearTimeout(timer);
      el.remove();
    }
    this.closing.clear();
  }
}
