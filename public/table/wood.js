/**
 * Procedural maple wood generator (ported directly from public/index.html)
 * shared by the literal wooden drawer and all three 3D dice boxes.
 */

const woodCache = Object.create(null);
const scriptPromises = Object.create(null);
const imageCache = Object.create(null);
const boxCanvasCache = Object.create(null);

export function woodNoise(seed) {
  const P = new Uint8Array(512);
  for (let i = 0; i < 256; i++) P[i] = i;
  let r = seed || 7;
  for (let i = 255; i > 0; i--) {
    r = (r * 16807) % 2147483647;
    const j = r % (i + 1);
    const t = P[i];
    P[i] = P[j];
    P[j] = t;
  }
  for (let i = 0; i < 256; i++) P[i + 256] = P[i];
  const f = (t) => t * t * (3 - 2 * t);
  return (x, y) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const xf = x - xi;
    const yf = y - yi;
    const X = xi & 255;
    const Y = yi & 255;
    const a = P[P[X] + Y];
    const b = P[P[X + 1] + Y];
    const c = P[P[X] + Y + 1];
    const d = P[P[X + 1] + Y + 1];
    const u = f(xf);
    const v = f(yf);
    return ((a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v) / 255;
  };
}

export function woodBase(w, h, c1, c2, streaks) {
  const key = [w, h, c1, c2, streaks].join(',');
  if (woodCache[key]) return woodCache[key];

  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  const im = g.createImageData(w, h);
  const D = im.data;
  const hx = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
  const A = hx(c1);
  const B = hx(c2);
  const n1 = woodNoise(11);
  const n2 = woodNoise(29);
  const n3 = woodNoise(53);
  const sm = w <= 256 ? 0.45 : 1;
  const ring = Math.max(2, streaks * 0.3) / h;
  const fb = (x, y) => n1(x, y) * 0.6 + n1(x * 2.1, y * 2.1) * 0.3 + n1(x * 4.3, y * 4.3) * 0.1;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const warp =
        (fb((x / w) * 2.2, (y / h) * 1.4) * 3.2 + fb((x / w) * 0.7 + 5, (y / h) * 0.5) * 1.6) * sm;
      const t = y * ring + warp + fb(1.3, (y / h) * 2.4) * 4.5 * sm;
      const bi = Math.floor(t);
      const band = t - bi;
      const str = 0.35 + 0.65 * n3(bi * 1.73, 7.1);
      const wid = 1.6 + 3.2 * n3(bi * 2.31, 3.7);
      const late = Math.pow(1 - Math.abs(band - 0.5) * 2, wid) * str;
      const fibre = n2(x * 0.012, y * 0.09) * 0.6 + n2(x * 0.004, y * 0.22) * 0.4;
      const drift = n3((x / w) * 1.2, (y / h) * 1.2);
      const pore = n2(x * 0.25, y * 0.6) > 0.95 ? 0.14 : 0;
      let k = 0.05 + late * 0.62 * sm + (fibre - 0.5) * 0.42 + (drift - 0.5) * 0.5 + pore;
      if (k < 0) k = 0;
      if (k > 1) k = 1;
      const o = (y * w + x) * 4;
      D[o] = A[0] + (B[0] - A[0]) * k;
      D[o + 1] = A[1] + (B[1] - A[1]) * k;
      D[o + 2] = A[2] + (B[2] - A[2]) * k;
      D[o + 3] = 255;
    }
  }
  g.putImageData(im, 0, 0);
  woodCache[key] = c;
  return c;
}

export function woodCanvas(w, h, c1, c2, streaks, flipRandom = false) {
  const base = woodBase(w, h, c1, c2, streaks);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  if (flipRandom) {
    const fx = Math.random() < 0.5;
    const fy = Math.random() < 0.5;
    g.save();
    g.translate(fx ? w : 0, fy ? h : 0);
    g.scale(fx ? -1 : 1, fy ? -1 : 1);
    g.drawImage(base, 0, 0);
    g.restore();
  } else {
    g.drawImage(base, 0, 0);
  }
  return [c, g];
}

// Mottled blue dye with violet pooling, matching the physical Zodiac maple wood box
export function zodiacWoodCanvas(width, height, streaks, isWall = false) {
  const [canvas, context] = woodCanvas(width, height, '#ede3db', '#cdbbb5', streaks, false);
  const image = context.getImageData(0, 0, width, height);
  const pixels = image.data;
  const dyeNoise = woodNoise(211);
  const detailNoise = woodNoise(73);
  const blue = [53, 127, 194];
  const violet = [105, 74, 162];
  const clampUnit = (value) => Math.max(0, Math.min(1, value));

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const u = x / width;
      const v = y / height;
      const broadWash = dyeNoise(u * 3.3 + 2, v * 2.7 + 4);
      const fineWash = detailNoise(u * 7 + 5, v * 5 + 1);
      const edgePooling = Math.pow(Math.max(Math.abs(u - 0.5), Math.abs(v - 0.5)) * 2, 3);
      const purpleMix = clampUnit(
        (broadWash - 0.28) * 2 + edgePooling * 0.4 + (isWall ? 0.38 : -0.05)
      );
      const shade = 0.88 + fineWash * 0.22;
      const index = (y * width + x) * 4;
      const grain = (pixels[index] + pixels[index + 1] + pixels[index + 2]) / (3 * 255);
      for (let channel = 0; channel < 3; channel++) {
        const dye = blue[channel] * (1 - purpleMix) + violet[channel] * purpleMix;
        pixels[index + channel] = Math.min(255, dye * grain * shade);
      }
    }
  }
  context.putImageData(image, 0, 0);
  return [canvas, context];
}

export function loadScriptOnce(src) {
  if (scriptPromises[src]) return scriptPromises[src];
  scriptPromises[src] = new Promise((resolve, reject) => {
    const el = document.createElement('script');
    el.src = src;
    el.async = true;
    el.onload = () => resolve(true);
    el.onerror = (err) => reject(err);
    document.head.appendChild(el);
  });
  return scriptPromises[src];
}

export function loadImageCached(src) {
  if (!src) return Promise.resolve(null);
  if (imageCache[src]) return imageCache[src];
  imageCache[src] = new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
  return imageCache[src];
}

/**
 * Generates cached CSS data-URL wood textures for the wooden drawer tray, front apron,
 * and dark recessed cubby wells using the exact same procedural maple wood engine.
 */
const drawerWoodUrls = Object.create(null);

export function getDrawerWoodUrls() {
  if (drawerWoodUrls.ready) return drawerWoodUrls;

  // Warm stained maple wood for the drawer tray & dividers
  const [trayC] = woodCanvas(320, 220, '#8d6239', '#5a391b', 42, false);
  // Rich darker maple wood for the front bevelled drawer face / apron
  const [frontC] = woodCanvas(320, 96, '#764d29', '#442913', 28, false);
  // Deep shadow-stained maple wood for recessed empty cubby floors
  const [wellC] = woodCanvas(220, 220, '#3a2413', '#231409', 36, false);

  drawerWoodUrls.tray = trayC.toDataURL('image/jpeg', 0.88);
  drawerWoodUrls.front = frontC.toDataURL('image/jpeg', 0.88);
  drawerWoodUrls.well = wellC.toDataURL('image/jpeg', 0.86);
  drawerWoodUrls.ready = true;
  return drawerWoodUrls;
}

/** The picture without its empty edges. */
const trimCache = new WeakMap();
function trimmed(img) {
  if (trimCache.has(img)) return trimCache.get(img);
  const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
  const k = Math.max(1, Math.min(4, 1200 / Math.max(w, h)));
  const c = document.createElement('canvas');
  c.width = Math.round(w * k);
  c.height = Math.round(h * k);
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0, c.width, c.height);
  const a = g.getImageData(0, 0, c.width, c.height).data;
  let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (a[(y * c.width + x) * 4 + 3] > 40) {
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  let out = c;
  if (x1 > x0 && y1 > y0) {
    out = document.createElement('canvas');
    out.width = x1 - x0 + 1;
    out.height = y1 - y0 + 1;
    out.getContext('2d').drawImage(c, -x0, -y0);
  }
  trimCache.set(img, out);
  return out;
}

function drawTintedArt(ctx, img, dx, dy, dw, dh, tintHex, alpha = 0.88) {
  if (!img || !img.width || !img.height) return;
  const off = document.createElement('canvas');
  off.width = Math.max(1, Math.round(dw));
  off.height = Math.max(1, Math.round(dh));
  const og = off.getContext('2d');
  og.drawImage(img, 0, 0, off.width, off.height);
  if (tintHex) {
    og.globalCompositeOperation = 'source-in';
    og.fillStyle = tintHex;
    og.fillRect(0, 0, off.width, off.height);
  }
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.drawImage(off, dx, dy, dw, dh);
  ctx.restore();
}

/**
 * Builds authentic closed-box lid + side-wall procedural maple wood canvases for
 * Visions of the Arcane, Tarot Dice, and Zodiac Dice.
 * Returns canvases synchronously (showing real wood immediately), and resolves `ready`
 * once the laser-engraved lid art finishes drawing onto `lidCanvas`.
 */
export function getDiceBoxCanvases(boxId) {
  if (boxCanvasCache[boxId]) return boxCanvasCache[boxId];

  const W = 512;
  const H = 400; // 160x125 mm -> 1.28 aspect
  const WW = 512;
  const WH = 128;

  let lidCanvas;
  let lg;
  let wallCanvas;
  let wg;

  if (boxId === 'zodiac') {
    [lidCanvas, lg] = zodiacWoodCanvas(W, H, 54, false);
    [wallCanvas, wg] = zodiacWoodCanvas(WW, WH, 22, true);
  } else if (boxId === 'tarot') {
    [lidCanvas, lg] = woodCanvas(W, H, '#c2935a', '#976b3b', 56, false);
    [wallCanvas, wg] = woodCanvas(WW, WH, '#744c2a', '#452b16', 24, false);
  } else {
    // Visions of the Arcane
    [lidCanvas, lg] = woodCanvas(W, H, '#b98a52', '#8f6433', 56, false);
    [wallCanvas, wg] = woodCanvas(WW, WH, '#6b4524', '#3e2612', 24, false);
  }

  // Subtle carved bevel & warm vignette on the wooden lid + walls
  const drawLidBaseFinish = () => {
    const vg = lg.createRadialGradient(W * 0.5, H * 0.5, H * 0.18, W * 0.5, H * 0.5, W * 0.64);
    vg.addColorStop(0, 'rgba(255,235,205,0.06)');
    vg.addColorStop(1, 'rgba(28,14,4,0.34)');
    lg.fillStyle = vg;
    lg.fillRect(0, 0, W, H);

    // Subtle mitered rim frame
    lg.strokeStyle = boxId === 'zodiac' ? 'rgba(20,12,38,0.45)' : 'rgba(42,22,8,0.42)';
    lg.lineWidth = 10;
    lg.strokeRect(5, 5, W - 10, H - 10);

    // Fine inner light bevel along top/left edges
    lg.strokeStyle = 'rgba(255,244,224,0.16)';
    lg.lineWidth = 2;
    lg.strokeRect(11, 11, W - 22, H - 22);

    // Small antique brass clasp plate centered on the front lid lip
    const cx = W * 0.5;
    const cy = H - 11;
    const brass = lg.createLinearGradient(cx - 24, cy - 4, cx + 24, cy + 4);
    brass.addColorStop(0, '#8d6a32');
    brass.addColorStop(0.5, '#e8c77b');
    brass.addColorStop(1, '#7c5c29');
    lg.fillStyle = brass;
    lg.fillRect(cx - 24, cy - 3.5, 48, 7);
  };


  // Horizontal join seam between lid and base on the wooden walls
  wg.fillStyle = 'rgba(18, 10, 4, 0.52)';
  wg.fillRect(0, Math.round(WH * 0.34), WW, 4);
  wg.fillStyle = 'rgba(255, 232, 198, 0.14)';
  wg.fillRect(0, Math.round(WH * 0.34) + 4, WW, 2);

  // Small brass latch centered on front wall
  const bx = WW * 0.5;
  const by = Math.round(WH * 0.36);
  const bg = wg.createLinearGradient(bx - 22, by - 10, bx + 22, by + 10);
  bg.addColorStop(0, '#7c5b27');
  bg.addColorStop(0.5, '#e6c577');
  bg.addColorStop(1, '#735323');
  wg.fillStyle = bg;
  wg.fillRect(bx - 18, by - 9, 36, 18);
  wg.strokeStyle = 'rgba(24,14,6,0.6)';
  wg.lineWidth = 2;
  wg.strokeRect(bx - 18, by - 9, 36, 18);

  const listeners = new Set();
  const entry = {
    boxId,
    lidCanvas,
    wallCanvas,
    artLoaded: false,
    onUpdate(fn) {
      listeners.add(fn);
      if (entry.artLoaded) fn(entry);
      return () => listeners.delete(fn);
    },
    ready: null,
  };

  const notify = () => {
    entry.artLoaded = true;
    for (const fn of listeners) {
      try {
        fn(entry);
      } catch (_) {}
    }
  };

  // Clear acrylic lid: you look down through the glass into the box, like the
  // old standalone dice view: wooden rim, wood floor with the casting lines and
  // emblem, a dark glass tint, and the lid art engraved frosted white at 50%.
  const OW = 7.3, OD = 5.6, RIM = 0.45, IW = 6.4, ID = 4.7;
  const kx = W / OW, ky = H / OD, k = (kx + ky) / 2;
  const rx = Math.round(RIM * kx), ry = Math.round(RIM * ky);
  const fw = W - rx * 2, fh = H - ry * 2;
  const [floorC, fg] = boxId === 'zodiac'
    ? zodiacWoodCanvas(fw, fh, 60, false)
    : boxId === 'tarot'
      ? woodCanvas(fw, fh, '#c2935a', '#976b3b', 60, false)
      : woodCanvas(fw, fh, '#b98a52', '#8f6433', 60, false);

  let G = lg; // the canvas the lid layers paint onto (lid, or the drawer picture with dice)
  const paintBase = () => {
    // Rim = top edge of the box walls
    G.drawImage(wallCanvas, 0, 0, W, H);
    G.fillStyle = 'rgba(0,0,0,0.18)';
    G.fillRect(0, 0, W, H);
    // Floor
    G.drawImage(floorC, rx, ry);
    // Inner walls throw shade onto the floor edges
    const sh = 16;
    const edges = [
      [rx, ry, fw, sh, 0, ry, 0, ry + sh],
      [rx, ry + fh - sh, fw, sh, 0, ry + fh, 0, ry + fh - sh],
      [rx, ry, sh, fh, rx, 0, rx + sh, 0],
      [rx + fw - sh, ry, sh, fh, rx + fw, 0, rx + fw - sh, 0],
    ];
    for (const [x, y, w, h, x0, y0, x1, y1] of edges) {
      const gr = G.createLinearGradient(x0, y0, x1, y1);
      gr.addColorStop(0, 'rgba(20,10,3,0.55)');
      gr.addColorStop(1, 'rgba(20,10,3,0)');
      G.fillStyle = gr;
      G.fillRect(x, y, w, h);
    }
    G.strokeStyle = 'rgba(15,8,3,0.7)';
    G.lineWidth = 2;
    G.strokeRect(rx, ry, fw, fh);
  };

  const paintGlass = () => {
    // Dark glass tint (old view used .62 on top of the lit 3D box; flat texture needs less)
    G.fillStyle = 'rgba(10,6,3,0.42)';
    G.fillRect(0, 0, W, H);
  };

  const paintSheen = () => {
    const gr = G.createLinearGradient(0, 0, W * 0.75, H);
    gr.addColorStop(0, 'rgba(255,255,255,0.16)');
    gr.addColorStop(0.32, 'rgba(255,255,255,0.03)');
    gr.addColorStop(0.5, 'rgba(255,255,255,0)');
    gr.addColorStop(0.62, 'rgba(255,255,255,0.05)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    G.fillStyle = gr;
    G.fillRect(0, 0, W, H);
    G.strokeStyle = 'rgba(255,255,255,0.22)';
    G.lineWidth = 2;
    G.strokeRect(1, 1, W - 2, H - 2);
  };

  const drawFloorArt = (emblemImg, moonRingImg, floorPng) => {
    const cx = fw / 2, cy = fh / 2, P = (v) => v * k;
    fg.save();
    const vg = fg.createRadialGradient(cx, cy, fh * 0.2, cx, cy, fw * 0.62);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(40,20,5,.45)');
    fg.fillStyle = vg;
    fg.fillRect(0, 0, fw, fh);
    if (boxId === 'tarot') {
      if (floorPng) {
        const ew = fw, eh = (ew * floorPng.height) / floorPng.width;
        fg.globalAlpha = 0.92;
        fg.drawImage(floorPng, cx - ew / 2, cy - eh * 0.4874, ew, eh);
      }
      fg.restore();
      return;
    }
    const CR = 1.43, VX = 1.0, VL = 1.98, HL = 2.65;
    fg.strokeStyle = '#1e1209';
    fg.lineCap = 'round';
    fg.lineWidth = P(0.1);
    fg.beginPath();
    fg.moveTo(cx - P(HL), cy); fg.lineTo(cx - P(CR), cy);
    fg.moveTo(cx + P(CR), cy); fg.lineTo(cx + P(HL), cy);
    fg.stroke();
    const dy = Math.sqrt(CR * CR - VX * VX);
    [-1, 1].forEach((sg) => {
      const x = cx + sg * P(VX);
      fg.beginPath();
      fg.moveTo(x, cy - P(VL)); fg.lineTo(x, cy - P(dy));
      fg.moveTo(x, cy + P(dy)); fg.lineTo(x, cy + P(VL));
      fg.stroke();
    });
    fg.lineWidth = P(0.09);
    fg.beginPath();
    fg.arc(cx, cy, P(CR), 0, 7);
    fg.stroke();
    fg.globalAlpha = 0.92;
    if (moonRingImg) {
      const size = P(4.2);
      fg.drawImage(moonRingImg, cx - size / 2, cy - size / 2, size, size);
    }
    if (emblemImg) {
      const d = P(CR * 1.86);
      fg.drawImage(emblemImg, cx - d / 2, cy - d / 2, d, d);
    }
    fg.restore();
  };

  // The engraving fills the glass, leaving only a narrow clear border
  const drawEngraving = (ctx, img, alpha) => {
    if (!img) return;
    const art = trimmed(img), room = 0.015;
    const sc = Math.min((fw * (1 - room * 2)) / art.width, (fh * (1 - room * 2)) / art.height);
    const dw = art.width * sc, dh = art.height * sc;
    drawTintedArt(ctx, art, rx + (fw - dw) * 0.5, ry + (fh - dh) * 0.5, dw, dh, '#ffffff', alpha);
  };
  const engrave = (img) => drawEngraving(G, img, 0.5);

  const glassCanvas = document.createElement('canvas');
  glassCanvas.width = W;
  glassCanvas.height = H;
  const gg = glassCanvas.getContext('2d');
  const rimCanvas = document.createElement('canvas');
  rimCanvas.width = W;
  rimCanvas.height = H;
  const rg = rimCanvas.getContext('2d');
  entry.floorCanvas = floorC;
  entry.glassCanvas = glassCanvas;
  entry.rimCanvas = rimCanvas;

  // The pane sits inside the wooden lip: only the opening is glazed, the rim stays bare wood
  entry.pane = { x: rx / W, y: ry / H, w: fw / W, h: fh / H };
  const composeGlass = (lidArt, pad) => {
    gg.clearRect(0, 0, W, H);
    gg.fillStyle = 'rgba(12,8,5,0.16)';
    gg.fillRect(rx, ry, fw, fh);
    drawEngraving(gg, lidArt, 0.55);
    const gr = gg.createLinearGradient(rx, ry, rx + fw * 0.75, ry + fh);
    gr.addColorStop(0, 'rgba(255,255,255,0.14)');
    gr.addColorStop(0.32, 'rgba(255,255,255,0.02)');
    gr.addColorStop(0.5, 'rgba(255,255,255,0)');
    gr.addColorStop(0.62, 'rgba(255,255,255,0.05)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    gg.fillStyle = gr;
    gg.fillRect(rx, ry, fw, fh);
    gg.strokeStyle = 'rgba(255,255,255,0.3)';
    gg.lineWidth = 3;
    gg.strokeRect(rx + 1.5, ry + 1.5, fw - 3, fh - 3);
  };

  const composeRim = (rimBurn, rimBrass) => {
    rg.drawImage(wallCanvas, 0, 0, W, H);
    if (rimBurn) { rg.save(); rg.globalAlpha = 0.65; rg.drawImage(rimBurn, 0, 0, W, H); rg.restore(); }
    if (rimBrass) { rg.save(); rg.globalAlpha = 0.82; rg.drawImage(rimBrass, 0, 0, W, H); rg.restore(); }
  };

  const drawerCanvas = document.createElement('canvas');
  drawerCanvas.width = W;
  drawerCanvas.height = H;
  const dg = drawerCanvas.getContext('2d');
  entry.drawerCanvas = drawerCanvas;
  // Untinted open tray for the drawer preview. Same artwork, dice positions
  // and rim as the closed thumbnail, just without acrylic over the top.
  const openCanvas = document.createElement('canvas');
  openCanvas.width = W;
  openCanvas.height = H;
  const og = openCanvas.getContext('2d');
  entry.openCanvas = openCanvas;
  let diceLayout = layoutDrawerDice(boxId, W, H);
  let lastArgs = null;
  const clean = document.createElement('canvas');
  let diceSheet = null; // real face art from this set's dice, one row per die

  const compose = (lidArt, pad, rimBurn, rimBrass) => {
    lastArgs = [lidArt, pad, rimBurn, rimBrass];
    clean.width = floorC.width; clean.height = floorC.height;
    clean.getContext('2d').drawImage(floorC, 0, 0);
    // Drawer picture: same box, with a loose handful of dice resting under the glass
    G = dg;
    composeLid(lidArt, pad, rimBurn, rimBrass, true);
    G = og;
    composeLid(lidArt, pad, rimBurn, rimBrass, true, false);
    G = lg;
    composeLid(lidArt, pad, rimBurn, rimBrass, false);
    // The box standing on the table is seen through its glass: its dice rest on the floor
    if (diceSheet) { fg.save(); fg.translate(-rx, -ry); drawDrawerDice(fg, diceLayout, diceSheet); fg.restore(); }
  };
  const composeLid = (lidArt, pad, rimBurn, rimBrass, withDice, withGlass = true) => {
    composeGlass(lidArt, pad);
    composeRim(rimBurn, rimBrass);
    G.clearRect(0, 0, W, H);
    paintBase();
    if (rimBurn) { G.save(); G.globalAlpha = 0.65; G.drawImage(rimBurn, 0, 0, W, H); G.restore(); }
    if (rimBrass) { G.save(); G.globalAlpha = 0.82; G.drawImage(rimBrass, 0, 0, W, H); G.restore(); }
    if (withDice && diceSheet) drawDrawerDice(G, diceLayout, diceSheet);
    if (withGlass) {
      paintGlass();
      engrave(lidArt, pad);
      paintSheen();
    }
  };

  drawFloorArt(null, null, null);
  compose(null, 0);
  entry.refresh = () => {
    diceLayout = layoutDrawerDice(boxId, W, H);
    fg.save(); fg.globalAlpha = 1; fg.drawImage(clean, 0, 0); fg.restore();
    compose(...lastArgs);
    notify();
  };

  entry.ready = (async () => {
    try {
      diceSheet = await loadImageCached('/table/dice/' + boxId + '.webp');
      if (boxId === 'tarot') {
        const [lidImg, floorPng] = await Promise.all([
          loadImageCached('/tarot/lid.png'),
          loadImageCached('/tarot/floor.png'),
        ]);
        floorC.getContext('2d');
        const [fresh] = woodCanvas(fw, fh, '#c2935a', '#976b3b', 60, false);
        fg.drawImage(fresh, 0, 0);
        drawFloorArt(null, null, floorPng);
        compose(lidImg, 28);
      } else if (boxId === 'arcane') {
        if (!window.MMTC_ART) await loadScriptOnce('/assets.js');
        const art = window.MMTC_ART || {};
        const [frameImg, rimBurnImg, rimBrassImg, emblemImg] = await Promise.all([
          loadImageCached(art.howFrame),
          loadImageCached(art.rimBurn),
          loadImageCached(art.rimBrass),
          loadImageCached(art.emblem),
        ]);
        drawFloorArt(emblemImg, null, null);
        compose(frameImg, 34, rimBurnImg, rimBrassImg);
      } else if (boxId === 'zodiac') {
        if (!window.MMTC_ZODIAC) await loadScriptOnce('/zodiac.js');
        const zArt = (window.MMTC_ZODIAC && window.MMTC_ZODIAC.art) || {};
        const [frameImg, emblemImg, ringImg] = await Promise.all([
          loadImageCached(zArt.howFrame),
          loadImageCached(zArt.emblem),
          loadImageCached('/zodiac-moon-ring.svg'),
        ]);
        drawFloorArt(emblemImg, ringImg, null);
        compose(frameImg, 32);
      }
    } catch (_) {
      // Fallback: preserve any loaded dice even if decorative art fails.
      compose(null, 0);
    }
    notify();
    return entry;
  })();

  boxCanvasCache[boxId] = entry;
  return entry;
}


// ---------- Dice resting in a box, for the drawer picture ----------
// Faces come from the set's real dice (table/dice/<box>.webp: one row per die, six faces of 80px,
// captured from the dice page). Blank faces are left out so every die shows its engraving.
const DICE_FACES = {
  arcane: [[0,1,2,3,4,5],[0,1,2,3,4,5],[0,1,2,3,4,5],[0,1,2,3,4,5],[0,1,2,3,4,5],[0,1,2,3,4,5],[0,1,2,3],[0,1,2,3],[0,1,2,3],[0,1,2,3]],
  tarot: [[0,1,2,3],[0,1,2,3],[0,1,2,3],[0,1,2,3,4],[0,1,2,3,4],[0,1,2,3,4],[0,1,2,3,4],[0,1,2,3],[0,1,2,3],[0,1,2,3]],
  zodiac: [[0,1,2,3,4,5],[0,1,2,3,4,5],[0,1,2,3,4,5],[0,1,2,3,4,5],[0,1,2,3,4,5],[0,1,2,3,4,5],[0,1,2,3],[0,1,2,3],[0,1,2,3],[0,1,2,3]],
};
// The dice in a box, kept under mm_box_<set> and shared with the casting page (dice.html), so the closed box
// shows exactly what is inside. One entry per die, in the set's order: [x / floor width, z / floor depth,
// turn on screen (radians), face up, height in die sizes].
function boxDice(boxId) {
  const faces = DICE_FACES[boxId] || DICE_FACES.arcane, key = 'mm_box_' + boxId;
  try {
    const kept = JSON.parse(localStorage.getItem(key) || 'null');
    if (Array.isArray(kept) && kept.length === faces.length) return kept;
  } catch (_) {}
  const placed = [];
  for (let tries = 0; placed.length < faces.length && tries < 4000; tries++) {
    const x = (Math.random() - 0.5) * 0.82, z = (Math.random() - 0.5) * 0.78;
    if (placed.some((d) => Math.hypot((d[0] - x) * 6.4, (d[1] - z) * 4.7) < 0.88)) continue;
    const f = faces[placed.length];
    placed.push([x, z, (Math.random() - 0.5) * 1.4, f[Math.floor(Math.random() * f.length)], 0.5]);
  }
  try { localStorage.setItem(key, JSON.stringify(placed)); } catch (_) {}
  return placed;
}

function layoutDrawerDice(boxId, W, H) {
  return boxDice(boxId).map(([nx, nz, rot, col], row) => ({
    x: ((nx * 6.4 + 3.65) / 7.3) * W,
    y: ((nz * 4.7 * 0.84 + 2.64) / 5.6) * H, // kept clear of the front wall
    size: (W * 0.68) / 7.3,
    rot, row, col,
  }));
}

/** Redraw a box after its dice have moved. */
export function refreshDiceBox(boxId) {
  boxCanvasCache[boxId]?.refresh?.();
}

function drawDrawerDice(ctx, dice, sheet) {
  const C = 80;
  // far ones first, so a nearer die stands in front of the one behind it
  for (const d of [...dice].sort((a, b) => a.y - b.y)) {
    const s = d.size * 0.96, h = s / 2, rr = s * 0.2;
    const deep = s * 0.42; // how much of the near sides shows, seen from the reader's seat
    const cos = Math.cos(d.rot), sin = Math.sin(d.rot);
    const corners = [[-h, -h], [h, -h], [h, h], [-h, h]].map(([x, y]) => [x * cos - y * sin, x * sin + y * cos]);
    const cube = (drop) => { ctx.save(); ctx.translate(0, drop); ctx.rotate(d.rot); roundRectPath(ctx, -h, -h, s, s, rr); ctx.restore(); };
    ctx.save();
    ctx.translate(d.x, d.y - deep * 0.6);
    // shadow on the floor, thrown down and to the right
    ctx.save();
    ctx.filter = 'blur(5px)';
    ctx.fillStyle = 'rgba(12,6,2,0.62)';
    ctx.translate(s * 0.2, s * 0.14);
    cube(deep);
    ctx.fill();
    ctx.restore();
    // the body: the rounded face pulled down to the floor, filled with its own colour
    const solid = new Path2D();
    for (let drop = deep; drop >= 0; drop -= 1) {
      const m = new DOMMatrix().translateSelf(0, drop).rotateSelf((d.rot * 180) / Math.PI);
      const one = new Path2D();
      one.roundRect ? one.roundRect(-h, -h, s, s, rr) : one.rect(-h, -h, s, s);
      solid.addPath(one, m);
    }
    ctx.save();
    ctx.clip(solid);
    ctx.drawImage(sheet, d.col * C + 6, d.row * C + 6, 8, 8, -s, -s, s * 2, s * 2 + deep);
    ctx.fillStyle = 'rgba(48,26,8,0.34)';
    ctx.fillRect(-s, -s, s * 2, s * 2 + deep);
    // each side that faces the reader, engraved; lit from the left
    for (let i = 0; i < 4; i++) {
      const p = corners[i], q = corners[(i + 1) % 4];
      const nx = (p[0] + q[0]) / s, ny = (p[1] + q[1]) / s;
      if (ny <= 0.08) continue;
      const [l, r] = p[0] < q[0] ? [p, q] : [q, p];
      const face = (d.col + 1 + (i % 2)) % 4;
      ctx.save();
      ctx.transform((r[0] - l[0]) / C, (r[1] - l[1]) / C, 0, deep / C, l[0], l[1]);
      ctx.drawImage(sheet, face * C, d.row * C, C, C, 0, 0, C, C);
      ctx.fillStyle = `rgba(36,18,5,${Math.max(0.16, Math.min(0.6, 0.36 + nx * 0.22))})`;
      ctx.fillRect(-1, -1, C + 2, C + 2);
      ctx.restore();
    }
    ctx.restore();
    // top face: the real engraved face, with a lit rounded edge
    ctx.save();
    cube(0);
    ctx.clip();
    ctx.rotate(d.rot);
    ctx.drawImage(sheet, d.col * C, d.row * C, C, C, -h, -h, s, s);
    const gl = ctx.createLinearGradient(-h, -h, h, h);
    gl.addColorStop(0, 'rgba(255,248,230,0.22)');
    gl.addColorStop(0.55, 'rgba(255,248,230,0)');
    gl.addColorStop(1, 'rgba(30,16,6,0.2)');
    ctx.fillStyle = gl;
    ctx.fillRect(-h, -h, s, s);
    ctx.restore();
    cube(0);
    ctx.strokeStyle = 'rgba(255,240,212,0.55)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }
}

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
