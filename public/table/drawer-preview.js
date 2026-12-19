import { DRAWER_PREVIEWS } from './drawer-preview-data.js?v=2';

export const TAP_SLOP = 8;
export const PREVIEW_GROW = 1.25;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// The cubby is the anchor, not the finger. A small fan fills the area
// previously occupied by the back, with a little lift and room for art.
export function previewLayout(rect, viewport, aspect, tiles = false) {
  const margin = 8;
  const ax = rect.left + rect.width / 2;
  const ay = rect.top + rect.height / 2;
  const restingH = tiles ? rect.height * (34.9 / 120) : Math.min(rect.height, rect.width / aspect);
  const units = tiles ? [
    { x: -.66 * aspect, y: -.32, angle: -13 },
    { x: .63 * aspect, y: -.28, angle: 11 },
    { x: -.35 * aspect, y: .35, angle: 7 },
    { x: .4 * aspect, y: .35, angle: -8 },
  ] : [
    { x: -.54 * aspect, y: .035, angle: -12 },
    { x: .54 * aspect, y: .035, angle: 12 },
    { x: 0, y: -.025, angle: 0 },
  ];
  const bounds = units.map(p => {
    const a = Math.abs(p.angle * Math.PI / 180);
    const hw = (aspect * Math.cos(a) + Math.sin(a)) / 2;
    const hh = (Math.cos(a) + aspect * Math.sin(a)) / 2;
    return { left: p.x - hw, right: p.x + hw, top: p.y - hh, bottom: p.y + hh };
  });
  const left = Math.min(...bounds.map(p => p.left));
  const right = Math.max(...bounds.map(p => p.right));
  const top = Math.min(...bounds.map(p => p.top));
  const bottom = Math.max(...bounds.map(p => p.bottom));
  const h = Math.max(1, Math.min(restingH * (tiles ? 1.4 : PREVIEW_GROW),
    (viewport.width - margin * 2) / (right - left),
    (viewport.height - margin * 2) / (bottom - top)));
  const w = h * aspect;
  const cx = clamp(ax, margin - left * h, viewport.width - margin - right * h);
  const cy = clamp(ay - 5, margin - top * h, viewport.height - margin - bottom * h);
  return { ax, ay, cx, cy, w, h, initialScale: restingH / h,
    labelY: clamp(cy + bottom * h + 5, margin, viewport.height - 57),
    poses: units.map(p => ({ x: cx - ax + p.x * h, y: cy - ay + p.y * h, angle: p.angle })),
  };
}

export class DrawerPreview {
  constructor() {
    this.cache = new Map();
    this.el = null;
    this.sourceTool = null;
    this.closing = new Map();
    this.hapticTimer = null;
  }

  prepare(id) {
    const data = DRAWER_PREVIEWS[id];
    if (!data) return null;
    if (!this.cache.has(id)) {
      this.cache.set(id, data.faces.map(src => {
        const img = new Image();
        img.decoding = 'async';
        img.draggable = false;
        img.alt = '';
        img.src = src;
        return img;
      }));
    }
    return data;
  }

  show(id, tile) {
    const data = this.prepare(id);
    if (!data) return false;
    this.hide();
    const tool = tile.querySelector('.cubby-tool') || tile;
    // A quick re-tap while closing replaces that same fan without flashing.
    for (const [el, c] of this.closing) {
      if (c.tool === tool) {
        clearTimeout(c.timer);
        el.remove();
        this.closing.delete(el);
      }
    }
    const rect = tool.getBoundingClientRect();
    const l = previewLayout(rect, { width: window.innerWidth, height: window.innerHeight }, data.aspect, data.tiles);
    const el = document.createElement('div');
    el.className = 'drawer-face-preview' + (data.tiles ? ' is-tiles' : '');
    el.style.setProperty('--preview-x', l.ax + 'px');
    el.style.setProperty('--preview-y', l.ay + 'px');
    el.style.setProperty('--preview-start-scale', String(l.initialScale));

    const back = tool.querySelector?.('img');
    const images = this.cache.get(id);
    // Put the signature card on top in the centre; the two other faces
    // sample different parts of the existing curated list.
    const indices = data.tiles ? [0, 1, 2, 3] : [2, 4, 0];
    l.poses.forEach((p, i) => {
      const card = document.createElement('div');
      card.className = 'drawer-face-preview-card';
      card.style.width = l.w + 'px';
      card.style.height = l.h + 'px';
      card.style.setProperty('--preview-dx', p.x + 'px');
      card.style.setProperty('--preview-dy', p.y + 'px');
      card.style.setProperty('--preview-angle', p.angle + 'deg');
      const flip = document.createElement('div');
      flip.className = 'drawer-face-preview-flip';
      if (back && !data.tiles) {
        const rear = back.cloneNode(false);
        rear.className = 'drawer-face-preview-side is-back';
        flip.appendChild(rear);
      }
      const face = images[indices[i]].cloneNode(false);
      face.className = 'drawer-face-preview-side is-front';
      flip.appendChild(face);
      card.appendChild(flip);
      el.appendChild(card);
    });
    const label = document.createElement('div');
    label.className = 'drawer-face-preview-label';
    label.setAttribute('role', 'status');
    label.textContent = data.label;
    label.style.top = l.labelY + 'px';
    // Let the title determine its own width; measure after mounting, so the
    // short labels hug their text and long labels wrap without clipping.
    label.style.left = l.cx + 'px';
    el.appendChild(label);

    document.body.appendChild(el);
    const alignLabel = () => {
      const width = label.getBoundingClientRect().width;
      label.style.left = clamp(l.cx, 8 + width / 2, window.innerWidth - 8 - width / 2) + 'px';
    };
    alignLabel();
    this.el = el;
    document.fonts?.ready.then(() => { if (this.el === el) alignLabel(); });
    this.sourceTool = tool;
    // The overlay becomes the visual deck. The actual cubby stays hit-testable.
    if (!data.tiles && back) tool.classList.add('is-preview-source');
    void el.offsetWidth;
    el.classList.add('is-open');
    this.hapticTimer = setTimeout(() => {
      this.hapticTimer = null;
      if (this.el === el) { try { navigator.vibrate?.(8); } catch (_) {} }
    }, 135);
    return true;
  }

  hide() {
    if (!this.el) return;
    const closing = this.el, tool = this.sourceTool;
    clearTimeout(this.hapticTimer);
    this.hapticTimer = null;
    this.el = null;
    this.sourceTool = null;
    closing.classList.remove('is-open');
    closing.classList.add('is-closing');
    const timer = setTimeout(() => {
      closing.remove();
      this.closing.delete(closing);
      if (this.sourceTool !== tool) tool?.classList.remove('is-preview-source');
    }, 310);
    this.closing.set(closing, { timer, tool });
  }

  remove() {
    clearTimeout(this.hapticTimer);
    this.hapticTimer = null;
    this.el?.remove();
    this.sourceTool?.classList.remove('is-preview-source');
    this.el = null;
    this.sourceTool = null;
    for (const [el, c] of this.closing) {
      clearTimeout(c.timer);
      el.remove();
      c.tool?.classList.remove('is-preview-source');
    }
    this.closing.clear();
  }
}
