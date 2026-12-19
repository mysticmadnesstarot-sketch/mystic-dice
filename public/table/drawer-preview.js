import { DRAWER_PREVIEWS } from './drawer-preview-data.js?v=1';

export const TAP_SLOP = 8;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// Build the fan in units of card height, then scale it to the actual drawer
// deck. All cards travel upward from the deck itself, never below the tap.
export function previewLayout(rect, viewport, aspect, tiles = false, tapY = null) {
  const margin = 10;
  const ax = rect.left + rect.width / 2;
  const ay = rect.top + rect.height / 2;
  const restingH = Math.min(rect.height, rect.width / aspect);
  const count = tiles ? 4 : 5;
  const units = Array.from({ length: count }, (_, i) => {
    const k = i - (count - 1) / 2;
    return {
      x: k * aspect * (tiles ? .76 : .49),
      y: tiles ? [.04, -.08, .02, -.07][i] : Math.abs(k) * .052,
      angle: tiles ? [-19, 13, -5, 17][i] : k * 12,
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
  return { ax, ay, w, h, cx, cy, ceiling, lip: Math.min(ceiling, rect.top), initialScale: restingH / h,
    poses: units.map(p => ({ x: cx - ax + p.x * h, y: cy - ay + p.y * h, angle: p.angle })),
  };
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

  show(id, tile, tapY = null) {
    const data = this.prepare(id);
    if (!data) return false;
    this.hide();
    const tool = tile.querySelector('.cubby-tool') || tile;
    const rect = tool.getBoundingClientRect();
    const l = previewLayout(rect, { width: window.innerWidth, height: window.innerHeight }, data.aspect, data.tiles, tapY);
    const el = document.createElement('div');
    el.className = 'drawer-face-preview' + (data.tiles ? ' is-tiles' : '');
    el.style.setProperty('--preview-x', l.ax + 'px');
    el.style.setProperty('--preview-y', l.ay + 'px');
    el.style.setProperty('--preview-start-scale', String(l.initialScale));
    // The stationary deck is the occluder: the fixed reveal edge starts at
    // the top of its back. Only the parts that slide above it can be seen.
    el.style.setProperty('--preview-lip', l.lip + 'px');
    el.style.setProperty('--preview-ceiling', (l.ceiling + 3) + 'px');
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
      img.style.setProperty('--preview-delay', i * 45 + 'ms');
      img.style.setProperty('--preview-return-delay', (l.poses.length - 1 - i) * 15 + 'ms');
      const reveal = document.createElement('div');
      reveal.className = 'drawer-face-preview-reveal';
      reveal.style.setProperty('--preview-delay', i * 45 + 'ms');
      reveal.style.setProperty('--preview-return-delay', (l.poses.length - 1 - i) * 15 + 'ms');
      reveal.appendChild(img);
      el.appendChild(reveal);
    });
    document.body.appendChild(el);
    this.el = el;
    this.sourceTool = tool;
    // Force the initial stacked pose before opening; no reflow of drawer/cubbies.
    void el.offsetWidth;
    el.classList.add('is-open');
    this.hapticTimer = setTimeout(() => {
      this.hapticTimer = null;
      if (this.el === el) { try { navigator.vibrate?.(8); } catch (_) {} }
    }, 45);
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
    closing.classList.remove('is-open');
    closing.classList.add('is-closing');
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
