// One picture of the face-up cards, as they lie, for a reading from the pictures alone.
const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

// Cards stand upright, lie across (a crossing card), or are upside down.
const turn = (p) => {
  let a = -(p.at?.rz || 0);
  a -= Math.PI * Math.round(a / Math.PI);
  return a + (p.reversed ? Math.PI : 0);
};

/** Where each card goes, in table units with y down. Piled cards are set out in rows, in the order drawn. */
export function layOut(pieces) {
  const w = (p) => p.at?.w || 1, h = (p) => p.at?.h || 1.7;
  const piled = pieces.some((p) => !p.at) || pieces.some((p, i) => pieces.slice(0, i).some((q) => Math.abs(p.at.x - q.at.x) < w(p) * 0.6 && Math.abs(p.at.y - q.at.y) < h(p) * 0.6));
  if (!piled) return pieces.map((p) => ({ x: p.at.x, y: -p.at.y, w: w(p), h: h(p), a: turn(p) }));
  const row = Math.min(5, pieces.length), W = Math.max(...pieces.map(w)) * 1.2, H = Math.max(...pieces.map(h)) * 1.2;
  return pieces.map((p, i) => ({ x: (i % row) * W, y: Math.floor(i / row) * H, w: w(p), h: h(p), a: p.reversed ? Math.PI : 0 }));
}

/** A JPEG of the spread as base64, or '' if the art could not be had. Each card carries its number. */
export async function tablePicture(pieces) {
  try {
    const art = await Promise.all(pieces.map((p) => load(p.image)));
    const spots = layOut(pieces);
    const reach = (s) => { const c = Math.abs(Math.cos(s.a)), n = Math.abs(Math.sin(s.a)); return [(s.w * c + s.h * n) / 2, (s.w * n + s.h * c) / 2]; };
    const pad = spots[0].w * 0.3;
    const left = Math.min(...spots.map((s) => s.x - reach(s)[0])) - pad, right = Math.max(...spots.map((s) => s.x + reach(s)[0])) + pad;
    const top = Math.min(...spots.map((s) => s.y - reach(s)[1])) - pad, bottom = Math.max(...spots.map((s) => s.y + reach(s)[1])) + pad;
    // About 1.1 megapixels at most: enough to see the art, and cheap to send
    const k = Math.min(1400 / Math.max(right - left, bottom - top), Math.sqrt(1.1e6 / ((right - left) * (bottom - top))));
    const canvas = Object.assign(document.createElement('canvas'), { width: Math.round((right - left) * k), height: Math.round((bottom - top) * k) });
    const g = canvas.getContext('2d');
    g.fillStyle = '#1d1a24';
    g.fillRect(0, 0, canvas.width, canvas.height);
    spots.forEach((s, i) => {
      g.save();
      g.translate((s.x - left) * k, (s.y - top) * k);
      g.rotate(s.a);
      g.drawImage(art[i], (-s.w * k) / 2, (-s.h * k) / 2, s.w * k, s.h * k);
      g.restore();
    });
    const r = spots[0].w * k * 0.13;
    spots.forEach((s, i) => { // tags go on last, so no card hides one
      const x = (s.x - left) * k, y = (s.y - top) * k + reach(s)[1] * k + r * 1.05; // under the card, off its art
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2);
      g.fillStyle = '#fff'; g.fill();
      g.fillStyle = '#111'; g.font = `700 ${Math.round(r * 1.3)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(String(i + 1), x, y);
    });
    return canvas.toDataURL('image/jpeg', 0.82).split(',')[1];
  } catch { return ''; }
}
