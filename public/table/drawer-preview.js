import { DRAWER_PREVIEWS } from './drawer-preview-data.js?v=69';
import { PREVIEW_ASSETS } from './drawer-preview-assets.js?v=156';
import { getDiceBoxCanvases } from './wood.js?v=120';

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

const BOX_LABELS = {
  arcane: 'Visions of the Arcane · Dice',
  tarot: 'Tarot Dice · As Above, So Below',
  zodiac: 'Zodiac Dice',
};

export function boxPreviewLayout(rect, viewport) {
  const margin = 8;
  const ax = rect.left + rect.width / 2, ay = rect.top + rect.height / 2;
  const aspect = rect.width / Math.max(1, rect.height);
  const h = Math.max(1, Math.min(rect.height * 1.5,
    (viewport.width - margin * 2) / aspect, (viewport.height - 65) / 1.2));
  const w = h * aspect;
  const cx = clamp(ax, margin + w / 2, viewport.width - margin - w / 2);
  const cy = clamp(ay - 5, margin + h * .5, viewport.height - 57 - h * .5);
  return { ax, ay, cx, cy, w, h, initialScale: rect.height / h,
    labelY: cy + h / 2 + 5 };
}

export class DrawerPreview {
  constructor({ getBoxArt = getDiceBoxCanvases } = {}) {
    this.getBoxArt = getBoxArt;
    this.cache = new Map();
    this.el = null;
    this.sourceTool = null;
    this.closing = new Map();
    this.hapticTimer = null;
  }

  // Keep the exact same curated fan, but request only the faces it uses.
  // Background warming is page-scoped and never warms the dice renderer.
  warm(ids) {
    if (globalThis.navigator?.connection?.saveData) return;
    for (const id of ids) {
      if (DRAWER_PREVIEWS[id]) this.prepare(id, true);
    }
  }

  prepare(id, background = false) {
    if (BOX_LABELS[id]) return { box: true, label: BOX_LABELS[id], art: this.getBoxArt(id) };
    const data = DRAWER_PREVIEWS[id];
    if (!data) return null;
    if (!this.cache.has(id)) {
      const images = (data.tiles ? [0, 1, 2, 3] : [2, 4, 0]).map(index => {
        const img = new Image();
        img.decoding = 'async';
        img.draggable = false;
        img.alt = '';
        img.fetchPriority = background ? 'low' : 'high';
        const src = data.faces[index];
        img.src = PREVIEW_ASSETS[src] || src;
        // Warm decoded pixels as well as the HTTP cache. Retain the image for repeat taps.
        img.decode?.().catch(() => {});
        return img;
      });
      this.cache.set(id, images);
    } else if (!background) {
      for (const img of this.cache.get(id)) img.fetchPriority = 'high';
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
    if (data.box) return this.showBox(data, tool, rect);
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
      const face = images[i].cloneNode(false);
      face.className = 'drawer-face-preview-side is-front';
      flip.appendChild(face);
      card.appendChild(flip);
      el.appendChild(card);
    });
    return this.mountPreview(el, tool, l, data.label, !data.tiles && back);
  }

  showBox(data, tool, rect) {
    const l = boxPreviewLayout(rect, { width: window.innerWidth, height: window.innerHeight });
    const el = document.createElement('div');
    el.className = 'drawer-face-preview is-dice-box';
    el.style.setProperty('--preview-x', l.ax + 'px');
    el.style.setProperty('--preview-y', l.ay + 'px');
    el.style.setProperty('--preview-dx', (l.cx - l.ax) + 'px');
    el.style.setProperty('--preview-dy', (l.cy - l.ay) + 'px');
    el.style.setProperty('--preview-start-scale', String(l.initialScale));
    const box = document.createElement('div');
    box.className = 'drawer-box-preview';
    box.style.width = l.w + 'px';
    box.style.height = l.h + 'px';
    const tray = document.createElement('canvas');
    tray.className = 'drawer-box-preview-tray';
    const lid = document.createElement('canvas');
    lid.className = 'drawer-box-preview-lid';
    for (const canvas of [tray, lid]) {
      canvas.width = 512;
      canvas.height = 400;
      box.appendChild(canvas);
    }
    const paint = () => {
      for (const [canvas, source] of [[tray, data.art.openCanvas], [lid, data.art.glassCanvas]]) {
        if (!source) continue;
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
      }
    };
    paint();
    data.art.ready?.then(paint);
    el.appendChild(box);
    return this.mountPreview(el, tool, l, data.label, true);
  }

  mountPreview(el, tool, l, text, hideSource) {
    const label = document.createElement('div');
    label.className = 'drawer-face-preview-label';
    label.setAttribute('role', 'status');
    label.textContent = text;
    label.style.top = l.labelY + 'px';
    label.style.left = l.cx + 'px';
    el.appendChild(label);
    document.body.appendChild(el);
    const alignLabel = () => {
      const width = label.getBoundingClientRect().width;
      label.style.left = clamp(l.cx, 8 + width / 2, window.innerWidth - 8 - width / 2) + 'px';
    };
    alignLabel();
    this.el = el;
    this.sourceRect = tool.getBoundingClientRect?.() || null;
    document.fonts?.ready.then(() => { if (this.el === el) alignLabel(); });
    this.sourceTool = tool;
    if (hideSource) tool.classList.add('is-preview-source');
    void el.offsetWidth;
    el.classList.add('is-open');
    this.hapticTimer = setTimeout(() => {
      this.hapticTimer = null;
      if (this.el === el) { try { navigator.vibrate?.(8); } catch (_) {} }
    }, 135);
    return true;
  }

  // The folding fan is fixed to the screen, so carry it along if its cubby scrolls away.
  follow(el, tool, from) {
    if (!from || !globalThis.requestAnimationFrame) return;
    const step = () => {
      if (!el.isConnected || !tool.isConnected) return;
      const now = tool.getBoundingClientRect();
      el.style.translate = `${now.left - from.left}px ${now.top - from.top}px`;
      requestAnimationFrame(step);
    };
    step();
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
    if (tool && !this.placing) this.follow(closing, tool, this.sourceRect);
    const timer = setTimeout(() => {
      closing.remove();
      this.closing.delete(closing);
      if (this.sourceTool !== tool) tool?.classList.remove('is-preview-source');
    }, 310);
    this.closing.set(closing, { timer, tool });
  }

  // Like hide(), for a tool that is leaving the drawer for the table.
  place() {
    this.el?.classList.add('is-placing');
    this.placing = true;
    this.hide();
    this.placing = false;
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
