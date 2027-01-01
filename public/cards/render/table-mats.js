// The working area: an altar mat lying turned as a diamond, and the active spread's own mat squared on top of it.
// Both lie flat on the cloth and everything else is drawn over them.
import { CARD_W, CARD_H } from '../engine/physics-sim.js?v=284';

import { DISSOLVE_MS, TAIL } from './mat-dissolve.js?v=1';

export const MAT_SIDE = 6.1; // 12 inches at the table's scale
const CENTER = { x: 0, y: 0.1 };
// Each altar mat brings a spread mat that sits well on it: ground, line.
const PAIRS = {
  circle: ['#3a1c2b', '#ecd6a4'], sunmoon: ['#2b2721', '#eee2c6'], deep: ['#1f4a52', '#e6efe4'],
  sunrise: ['#1d5866', '#fff0cf'], palm: ['#5e1f17', '#f3deb4'], sky: ['#22335f', '#e3e7f2'],
  astrology: ['#0a283a', '#cce4e2'], elements: ['#162e24', '#d8e8d2'], crow: ['#340c16', '#f0d8d0'], water: ['#1a2252', '#e2e8fc'],
 none: ['#3a3048', '#ded6ea'],
};
const ease = (k) => 1 - (1 - Math.min(1, Math.max(0, k))) ** 3;

/** The spread mat's rectangle in table units: every slot, with room around it. */
export function spreadMatBox(slots, w = CARD_W, h = CARD_H) {
  let l = Infinity, r = -Infinity, b = Infinity, t = -Infinity;
  for (const s of slots) {
    const c = Math.abs(Math.cos(s.rot || 0)), n = Math.abs(Math.sin(s.rot || 0));
    const hw = (w * c + h * n) / 2, hh = (w * n + h * c) / 2;
    l = Math.min(l, s.x - hw); r = Math.max(r, s.x + hw); b = Math.min(b, s.y - hh); t = Math.max(t, s.y + hh);
  }
  const pad = 0.42;
  return { x: (l + r) / 2, y: (b + t) / 2, w: r - l + pad * 2, h: t - b + pad * 2 };
}

// Fine irregular threads, so the cloth reads as woven without a visible grid.
function weave(g, w, h) {
  const n = 160, tile = document.createElement('canvas'); tile.width = tile.height = n;
  const t = tile.getContext('2d'), rnd = (k) => Math.abs((Math.sin(k * 12.9898) * 43758.5453) % 1);
  for (let k = 0; k < 900; k++) {
    t.fillStyle = `rgba(${k % 2 ? '255,255,255' : '0,0,0'},${(0.03 + rnd(k) * 0.05).toFixed(3)})`;
    const x = rnd(k + 1000) * n, y = rnd(k + 2000) * n, len = 6 + rnd(k + 3000) * 26;
    if (k % 4 < 2) t.fillRect(x, y, len, 1); else t.fillRect(x, y, 1, len);
  }
  g.fillStyle = g.createPattern(tile, 'repeat'); g.fillRect(0, 0, w, h);
}

export function paintSpreadMat(slots, box, pair, w = CARD_W, h = CARD_H) {
  const [ground, ink] = slots.cloth || pair; // some spreads bring their own cloth
  const px = Math.min(150, 1900 / Math.max(box.w, box.h));
  const cv = document.createElement('canvas');
  cv.width = Math.round(box.w * px); cv.height = Math.round(box.h * px);
  const g = cv.getContext('2d'), W = cv.width, H = cv.height, u = px / 100;
  const round = (x, y, ww, hh, r) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, ww, hh, r) : g.rect(x, y, ww, hh); };
  round(3, 3, W - 6, H - 6, 10 * u); g.fillStyle = ground; g.fill();
  g.save(); g.clip(); weave(g, W, H); g.restore();
  g.strokeStyle = ink; g.fillStyle = ink;
  g.globalAlpha = 0.55; g.lineWidth = 1.6 * u; g.setLineDash([7 * u, 5 * u]); round(9 * u, 9 * u, W - 18 * u, H - 18 * u, 7 * u); g.stroke(); g.setLineDash([]);
  g.globalAlpha = 0.95; g.lineWidth = 2.4 * u; round(17 * u, 17 * u, W - 34 * u, H - 34 * u, 5 * u); g.stroke();
  // A small four-point star in each corner
  for (const [x, y] of [[29, 29], [W / u - 29, 29], [29, H / u - 29], [W / u - 29, H / u - 29]]) {
    g.beginPath();
    for (let i = 0; i < 8; i++) { const r = (i % 2 ? 2.4 : 8) * u, a = i * Math.PI / 4; g.lineTo(x * u + r * Math.sin(a), y * u - r * Math.cos(a)); }
    g.closePath(); g.fill();
  }
  if (slots.title) {
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.globalAlpha = 0.95;
    g.font = `600 ${0.36 * px}px Figtree, system-ui, sans-serif`; g.fillText(slots.title, W / 2, H / 2 - 1.75 * px); // above the candle
  }
  for (const s of slots) {
    g.save();
    g.translate((s.x - box.x + box.w / 2) * px, H - (s.y - box.y + box.h / 2) * px); g.rotate(-(s.rot || 0));
    const cw = w * 1.1 * px, ch = h * 1.07 * px;
    g.globalAlpha = s.locked ? 0.32 : 0.8; g.lineWidth = 2 * u; g.setLineDash(s.locked ? [7 * u, 7 * u] : []);
    round(-cw / 2, -ch / 2, cw, ch, 9 * u); g.stroke(); g.setLineDash([]);
    if (s.locked) { // shut for now, and it says until when
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.globalAlpha = 0.85;
      g.font = `500 ${h * px * 0.082}px Figtree, system-ui, sans-serif`;
      g.fillText('Opens', 0, -h * px * 0.055); g.fillText(s.locked, 0, h * px * 0.055);
    }
    const crossing = Math.abs(Math.sin(s.rot || 0)) > 0.5;
    if (s.label) {
      let size = h * px * 0.082; g.font = `600 ${size}px Figtree, system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      const most = crossing ? cw * 0.86 : cw * 0.84, wide = g.measureText(s.label).width;
      if (wide > most) { size *= most / wide; g.font = `600 ${size}px Figtree, system-ui, sans-serif`; }
      g.globalAlpha = 0.95; g.fillText(s.label, 0, (crossing ? 1 : -1) * (ch / 2 - h * px * 0.085));
    }
    g.restore();
  }
  return cv;
}

export class TableMats {
  constructor(renderer) { this.r = renderer; this.tex = new Map(); this.altar = null; this.leaving = null; this.since = 0; this.spread = null; this.loose = []; this.slots = new Map(); this.standing = null; }

  setAltar(id, animate = true) {
    if (id === this.altar) return;
    if (this.leaving && this.leaving !== id) this._drop('altar:' + this.leaving);
    this.leaving = this.altar; this.altar = id; this.since = animate ? performance.now() : 0; this._dropSpread();
  }

  _drop(key) {
    const e = this.tex.get(key);
    if (e) { this.r.gl.deleteTexture(e.tex); e.gone = true; this.tex.delete(key); }
  }
  _dropSpread() { if (this.spread) this._drop(this.spread.key); this.spread = null; }

  _texture(key, make) {
    let e = this.tex.get(key);
    if (e) return e;
    const gl = this.r.gl;
    e = { tex: gl.createTexture(), ready: false, at: 0 };
    this.tex.set(key, e);
    const load = (source) => {
      if (e.gone) return; // swapped again before it arrived
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, e.tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      const pot = (n) => (n & (n - 1)) === 0, size = source.naturalWidth || source.width, tall = source.naturalHeight || source.height;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      if (pot(size) && pot(tall)) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); } else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      e.ready = true; e.at = performance.now();
    };
    make(load);
    return e;
  }

  _altarTexture(id) {
    return this._texture('altar:' + id, (load) => { const img = new Image(); img.onload = () => load(img);
      // A dropped request would leave the table bare until a reload; ask again a few times.
      let tries = 0;
      img.onerror = () => { if (tries++ < 3) setTimeout(() => { img.src = `/table/mats/${id}.webp?v=18&retry=${tries}`; }, 1500 * tries); };
      img.src = `/table/mats/${id}.webp?v=15`;
    });
  }

  _quad(tex, x, y, w, h, rot, alpha, light = 1) {
    const { gl, cardLocs: loc } = this.r;
    gl.uniform4f(loc.uColor, light, light, light, alpha);
    gl.uniformMatrix4fv(loc.uModel, false, this.r.flatMatrix(x, y, w, h, rot));
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.drawArrays(gl.TRIANGLES, this.r.boxLidOffset, this.r.boxLidCount);
  }

  /** Called right after the cloth is drawn, with the card program still bound. */
  draw(slots) {
    this._flats(slots);
    this.standing?.(); // a small solid thing that brings its own geometry (the ritual bowl)
  }
  _flats(slots) {
    const r = this.r, gl = r.gl, now = performance.now(), still = r.sim?.reducedMotion;
    if (!r.boxVbo || (!this.altar && !this.leaving && !slots?.length && !this.loose.length && !this.kept?.length && !this.slots.size)) return;
    const list = [];
    const next = this.altar && this._altarTexture(this.altar);
    // The old mat stays whole until the new one has arrived. Then it comes apart into wisps with the new one under it
    // (mat-dissolve.js), and once the last of them has thinned out its texture is let go.
    const t = still || !this.since ? 9 : !next ? (now - this.since) / DISSOLVE_MS : next.ready ? (now - Math.max(this.since, next.at)) / DISSOLVE_MS : 0;
    let wisps = null;
    if (next?.ready) {
      const coming = !this.leaving && t < 1; // nothing to replace: it gathers instead
      list.push([next.tex, CENTER.x, CENTER.y, MAT_SIDE, MAT_SIDE, -Math.PI / 4, 1, false, coming ? 1 - t : 0, this.leaving ? Math.min(1, t) : 1]);
      if (coming) wisps = [next.tex, 1 - t];
    }
    if (this.leaving && t >= 1 + TAIL) { if (this.leaving !== this.altar) this._drop('altar:' + this.leaving); this.leaving = null; this.since = 0; }
    if (this.leaving) {
      const old = this._altarTexture(this.leaving);
      if (old.ready) { if (t < 1) list.push([old.tex, CENTER.x, CENTER.y, MAT_SIDE, MAT_SIDE, -Math.PI / 4, 1, false, t, 1]); if (t > 0) wisps = [old.tex, t]; }
    }
    if (slots?.length) {
      const w = r.sim.cardW || CARD_W, h = r.sim.cardH || CARD_H;
      const key = `spread:${this.altar || 'none'}:${w.toFixed(2)}x${h.toFixed(2)}:${slots.map((s) => [s.x, s.y, s.rot || 0, s.label, s.locked || ''].join()).join('|')}`;
      if (this.spread?.key !== key) {
        const fresh = this.spread?.slots !== slots.length;
        this._dropSpread();
        this.spread = { key, slots: slots.length, box: spreadMatBox(slots, w, h), at: fresh ? now : 0 };
      }
      const { box, at } = this.spread, e = this._texture(key, (load) => load(paintSpreadMat(slots, box, PAIRS[this.altar || 'none'] || PAIRS.none, w, h)));
      const open = still ? 1 : ease((now - at) / 420); // it unrolls from the top edge
      list.push([e.tex, box.x, box.y + box.h * (1 - open) / 2, box.w, box.h * open, 0, 1, true, 0, 1]);
    } else this._dropSpread();
    // Cards the mat holds for itself (the nights whose deck is away) lie on it like anything else on the cloth
    const lying = slots?.length && this.kept?.length ? [...this.loose, ...this.kept] : this.loose;
    if (!list.length && !lying.length && !this.slots.size) return;
    gl.disable(gl.DEPTH_TEST);
    for (const [tex, x, y, w, h, rot, alpha, lifted, gone, shade] of list) {
      if (lifted && wisps) { r.matWisps(wisps[0], CENTER.x, CENTER.y, MAT_SIDE, -Math.PI / 4, wisps[1]); wisps = null; } // under the spread's own mat
      r.useFlat();
      gl.uniform1f(r.cardLocs.uDissolve, gone);
      // Cloth lies flat, so its shadow is only a thin dark line along the edges turned from the light.
      this._quad(tex, x + 0.012, y - 0.022, w + 0.05, h + 0.05, rot, 0.16 * alpha * shade, 0);
      this._quad(tex, x + 0.008, y - 0.016, w + 0.015, h + 0.015, rot, (lifted ? 0.42 : 0.36) * alpha * shade, 0);
      this._quad(tex, x, y, w, h, rot, alpha);
    }
    if (wisps) r.matWisps(wisps[0], CENTER.x, CENTER.y, MAT_SIDE, -Math.PI / 4, wisps[1]);
    r.useFlat();
    gl.uniform1f(r.cardLocs.uDissolve, 0);
    for (const [slot, key] of this.slots) if (!lying.some((it) => it.slot === slot)) { const e = this.tex.get(key); if (e) gl.deleteTexture(e.tex); this.tex.delete(key); this.slots.delete(slot); }
    // Small things lying loose on the cloth, under every card: { slot, key, canvas, x, y, w, h, rot, alpha, thin }
    for (const it of lying) {
      if (!(it.alpha > 0)) continue;
      const old = this.slots.get(it.slot);
      if (old !== it.key) { const e = this.tex.get(old); if (e) { gl.deleteTexture(e.tex); this.tex.delete(old); } this.slots.set(it.slot, it.key); }
      const { tex } = this._texture(it.key, (load) => load(it.canvas));
      r.useFlat();
      if (it.thin) { this._quad(tex, it.x + 0.012, it.y - 0.022, it.w + 0.03, it.h + 0.03, it.rot, 0.18 * it.alpha, 0); this._quad(tex, it.x + 0.007, it.y - 0.012, it.w + 0.01, it.h + 0.01, it.rot, 0.4 * it.alpha, 0); }
      this._quad(tex, it.x, it.y, it.w, it.h, it.rot || 0, it.alpha);
    }
    gl.uniform4f(r.cardLocs.uColor, 1, 1, 1, 1);
    gl.enable(gl.DEPTH_TEST);
  }
}
