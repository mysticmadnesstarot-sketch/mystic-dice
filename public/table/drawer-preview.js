import { DRAWER_PREVIEWS } from './drawer-preview-data.js?v=1';

export const TAP_SLOP = 8;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// Keep the fan entirely in the viewport. Top-row previews open below the cubby
// when there is not enough room above it; bottom-row previews rise above it.
export function previewLayout(rect, viewport, aspect, tiles = false) {
  const margin = 12;
  const vw = viewport.width;
  const vh = viewport.height;
  const ax = rect.left + rect.width / 2;
  const ay = rect.top + rect.height / 2;
  const h = Math.min(tiles ? 76 : 160, Math.max(42, vh * 0.24), (vw - 2 * margin) / (aspect * (tiles ? 5.2 : 4.1)));
  const w = h * aspect;
  const step = w * (tiles ? 0.95 : 0.51);
  const areaHalf = tiles ? step * 2 + w * 0.65 : step * 2 + w * 0.5 + h * 0.17;
  const cx = clamp(ax, margin + areaHalf, vw - margin - areaHalf);
  const fanExtra = tiles ? 14 : 16;
  const space = h + fanExtra + 50;
  const above = rect.top >= space + margin || rect.top > vh - rect.bottom;
  const desired = above ? rect.top - h / 2 - fanExtra - 8 : rect.bottom + h / 2 + fanExtra + 8;
  const cy = clamp(desired, margin + h / 2 + 60, Math.max(margin + h / 2 + 60, vh - margin - h / 2 - fanExtra));
  return { ax, ay, w, h, cx, cy, labelY: cy - h / 2 - fanExtra - 7,
    poses: Array.from({ length: 5 }, (_, i) => {
      const k = i - 2;
      return { x: cx - ax + k * step, y: cy - ay + (tiles ? [7, -8, 5, -11, 4][i] : Math.abs(k) * 5),
        angle: tiles ? [-24, 12, -7, 19, -13][i] : k * 12 };
    }),
  };
}

/** One non-interactive, viewport-fixed preview. Nothing is placed on the table. */
export class DrawerPreview {
  constructor() {
    this.cache = new Map();
    this.el = null;
    this.hideTimer = null;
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

  show(id, tile) {
    const data = this.prepare(id);
    if (!data) return false;
    this.remove();
    const rect = (tile.querySelector('.cubby-well') || tile).getBoundingClientRect();
    const l = previewLayout(rect, { width: window.innerWidth, height: window.innerHeight }, data.aspect, data.tiles);
    const el = document.createElement('div');
    el.className = 'drawer-face-preview' + (data.tiles ? ' is-tiles' : '');
    el.style.setProperty('--preview-x', l.ax + 'px');
    el.style.setProperty('--preview-y', l.ay + 'px');
    const label = document.createElement('div');
    label.className = 'drawer-face-preview-label';
    label.style.left = l.cx + 'px';
    label.style.top = l.labelY + 'px';
    label.textContent = data.label;
    const hint = document.createElement('span');
    hint.className = 'drawer-face-preview-hint';
    hint.textContent = 'Tap deck again to open';
    if (data.tiles) hint.textContent = 'Tap tiles again to open';
    label.appendChild(hint);
    label.setAttribute('role', 'status');
    el.appendChild(label);
    l.poses.forEach((pose, i) => {
      // Reuse the actual preloading Image node; it can finish decoding in place.
      const img = this.cache.get(id)[i];
      img.className = 'drawer-face-preview-art';
      img.style.width = l.w + 'px';
      img.style.height = l.h + 'px';
      img.style.setProperty('--preview-dx', pose.x + 'px');
      img.style.setProperty('--preview-dy', pose.y + 'px');
      img.style.setProperty('--preview-rotation', pose.angle + 'deg');
      img.style.setProperty('--preview-delay', i * 14 + 'ms');
      el.appendChild(img);
    });
    document.body.appendChild(el);
    this.el = el;
    // The title may be wider than the fan (e.g. the full Etteilla title).
    const labelRect = label.getBoundingClientRect();
    label.style.left = clamp(l.cx, 12 + labelRect.width / 2, window.innerWidth - 12 - labelRect.width / 2) + 'px';
    // Force the initial stacked pose before opening; no reflow of drawer/cubbies.
    void el.offsetWidth;
    el.classList.add('is-open');
    try { navigator.vibrate?.(8); } catch (_) {}
    return true;
  }

  hide() {
    if (!this.el) return;
    this.el.classList.remove('is-open');
    clearTimeout(this.hideTimer);
    const closing = this.el;
    this.hideTimer = setTimeout(() => {
      closing.remove();
      if (this.el === closing) this.el = null;
    }, 240);
  }

  remove() {
    clearTimeout(this.hideTimer);
    this.el?.remove();
    this.el = null;
  }
}
