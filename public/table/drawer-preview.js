import { DRAWER_PREVIEWS } from './drawer-preview-data.js?v=1';

export const TAP_SLOP = 8;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// Build the fan in units of card height, then scale it to the actual drawer
// deck. All cards travel upward from the deck itself, never below the tap.
export function previewLayout(rect, viewport, aspect, tiles = false, tapY = null) {
  const margin = 6;
  const ax = rect.left + rect.width / 2;
  const ay = rect.top + rect.height / 2;
  const restingH = Math.min(rect.height, rect.width / aspect);
  const units = Array.from({ length: 5 }, (_, i) => {
    const k = i - 2;
    return {
      x: k * aspect * (tiles ? .76 : .49),
      y: tiles ? [.04, -.08, .02, -.07, .05][i] : Math.abs(k) * .052,
      angle: tiles ? [-19, 13, -5, 17, -12][i] : k * 12,
    };
  });
  const bounds = units.map(p => {
    const a = Math.abs(p.angle * Math.PI / 180);
    const halfW = (aspect * Math.cos(a) + Math.sin(a)) / 2;
    const halfH = (Math.cos(a) + aspect * Math.sin(a)) / 2;
    return { left: p.x - halfW, right: p.x + halfW, top: p.y - halfH, bottom: p.y + halfH };
  });
  const left = Math.min(...bounds.map(p => p.left));
  const right = Math.max(...bounds.map(p => p.right));
  const top = Math.min(...bounds.map(p => p.top));
  const bottom = Math.max(...bounds.map(p => p.bottom));
  // Keep the bottom of the fan just above the touch, or above the cubby
  // centre for keyboard use. Reduce scale near a screen edge rather than
  // flipping below the finger or clipping the artwork.
  const ceiling = clamp(Math.min(tapY ?? ay, ay) - 3, margin + 1, viewport.height - margin);
  const h = Math.max(.1, Math.min(restingH * 1.66,
    (viewport.width - margin * 2) / (right - left),
    (ceiling - margin) / (bottom - top)));
  const w = h * aspect;
  const cx = clamp(ax, margin - left * h, viewport.width - margin - right * h);
  const cy = ceiling - bottom * h;
  return { ax, ay, w, h, cx, cy, ceiling, initialScale: restingH / h,
    poses: units.map(p => ({ x: cx - ax + p.x * h, y: cy - ay + p.y * h, angle: p.angle })),
  };
}

/** One non-interactive, viewport-fixed preview. Nothing is placed on the table. */
export class DrawerPreview {
  constructor() {
    this.cache = new Map();
    this.el = null;
    this.closing = new Map();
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

  show(id, tile, tapY = null) {
    const data = this.prepare(id);
    if (!data) return false;
    this.hide();
    const rect = (tile.querySelector('.cubby-tool') || tile).getBoundingClientRect();
    const l = previewLayout(rect, { width: window.innerWidth, height: window.innerHeight }, data.aspect, data.tiles, tapY);
    const el = document.createElement('div');
    el.className = 'drawer-face-preview' + (data.tiles ? ' is-tiles' : '');
    el.style.setProperty('--preview-x', l.ax + 'px');
    el.style.setProperty('--preview-y', l.ay + 'px');
    el.style.setProperty('--preview-start-scale', String(l.initialScale));
    const status = document.createElement('span');
    status.className = 'drawer-face-preview-status';
    status.setAttribute('role', 'status');
    status.textContent = data.label + '. Preview open. Activate the deck again to place it.';
    el.appendChild(status);
    l.poses.forEach((pose, i) => {
      // Clone the preloaded image so a rapid re-open can overlap a closing fan.
      const img = this.cache.get(id)[i].cloneNode(false);
      img.className = 'drawer-face-preview-art';
      img.style.width = l.w + 'px';
      img.style.height = l.h + 'px';
      img.style.setProperty('--preview-dx', pose.x + 'px');
      img.style.setProperty('--preview-dy', pose.y + 'px');
      img.style.setProperty('--preview-rotation', pose.angle + 'deg');
      img.style.setProperty('--preview-delay', i * 32 + 'ms');
      img.style.setProperty('--preview-return-delay', (l.poses.length - 1 - i) * 27 + 'ms');
      el.appendChild(img);
    });
    document.body.appendChild(el);
    this.el = el;
    // Force the initial stacked pose before opening; no reflow of drawer/cubbies.
    void el.offsetWidth;
    el.classList.add('is-open');
    try { navigator.vibrate?.(8); } catch (_) {}
    return true;
  }

  hide() {
    if (!this.el) return;
    const closing = this.el;
    this.el = null;
    closing.classList.remove('is-open');
    closing.classList.add('is-closing');
    const timer = setTimeout(() => {
      closing.remove();
      this.closing.delete(closing);
    }, 360);
    this.closing.set(closing, timer);
  }

  remove() {
    this.el?.remove();
    this.el = null;
    for (const [el, timer] of this.closing) {
      clearTimeout(timer);
      el.remove();
    }
    this.closing.clear();
  }
}
