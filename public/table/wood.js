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

  drawLidBaseFinish();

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

  entry.ready = (async () => {
    try {
      if (boxId === 'tarot') {
        const lidImg = await loadImageCached('/tarot/lid.png');
        if (lidImg) {
          const pad = 28;
          const maxW = W - pad * 2;
          const maxH = H - pad * 2;
          const sc = Math.min(maxW / lidImg.width, maxH / lidImg.height);
          const dw = lidImg.width * sc;
          const dh = lidImg.height * sc;
          drawTintedArt(lg, lidImg, (W - dw) * 0.5, (H - dh) * 0.5, dw, dh, '#231308', 0.88);
        }
      } else if (boxId === 'arcane') {
        if (!window.MMTC_ART) {
          await loadScriptOnce('/assets.js');
        }
        const art = window.MMTC_ART || {};
        const [frameImg, rimBurnImg, rimBrassImg] = await Promise.all([
          loadImageCached(art.howFrame),
          loadImageCached(art.rimBurn),
          loadImageCached(art.rimBrass),
        ]);
        if (rimBurnImg) {
          lg.save();
          lg.globalAlpha = 0.65;
          lg.drawImage(rimBurnImg, 10, 10, W - 20, H - 20);
          lg.restore();
        }
        if (rimBrassImg) {
          lg.save();
          lg.globalAlpha = 0.82;
          lg.drawImage(rimBrassImg, 10, 10, W - 20, H - 20);
          lg.restore();
        }
        if (frameImg) {
          const pad = 34;
          const maxW = W - pad * 2;
          const maxH = H - pad * 2;
          const sc = Math.min(maxW / frameImg.width, maxH / frameImg.height);
          const dw = frameImg.width * sc;
          const dh = frameImg.height * sc;
          drawTintedArt(lg, frameImg, (W - dw) * 0.5, (H - dh) * 0.5, dw, dh, '#211207', 0.9);
        }
      } else if (boxId === 'zodiac') {
        if (!window.MMTC_ZODIAC) {
          await loadScriptOnce('/zodiac.js');
        }
        const zArt = (window.MMTC_ZODIAC && window.MMTC_ZODIAC.art) || {};
        const frameImg = await loadImageCached(zArt.howFrame);
        if (frameImg) {
          const pad = 32;
          const maxW = W - pad * 2;
          const maxH = H - pad * 2;
          const sc = Math.min(maxW / frameImg.width, maxH / frameImg.height);
          const dw = frameImg.width * sc;
          const dh = frameImg.height * sc;
          // Crisp dark-indigo laser engraving with subtle pale catchlight on dyed blue-violet maple wood
          drawTintedArt(
            lg,
            frameImg,
            (W - dw) * 0.5 + 1,
            (H - dh) * 0.5 + 1,
            dw,
            dh,
            '#ebe1ff',
            0.22
          );
          drawTintedArt(lg, frameImg, (W - dw) * 0.5, (H - dh) * 0.5, dw, dh, '#130c24', 0.9);
        }
      }
    } catch (_) {
      // Fallback: procedural maple wood finish already painted
    }
    notify();
    return entry;
  })();

  boxCanvasCache[boxId] = entry;
  return entry;
}
