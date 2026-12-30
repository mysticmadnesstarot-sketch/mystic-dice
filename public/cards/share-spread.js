// "Share this spread": draws the face-up cards as one portrait picture, on the device, and hands it to the
// phone's share sheet (or saves it). Nothing is uploaded. The summary and the question are each off until
// the reader turns them on, and birth chart details never go in.

const W = 1080, EDGE = 56;
let H = 1350; // grows for tall spreads and for the summary, so the cards are not shrunk to make room
const SERIF = 'Georgia, "Noto Serif", "Times New Roman", serif';
const SANS = 'Figtree, system-ui, -apple-system, "Segoe UI", sans-serif';
const NAMED_UP_TO = 20; // past this many cards there is no room for readable names

// ---------- Rules (no canvas, no page) ----------

/** Why a deck's art must stay out of a shared picture, in plain words, or '' when it may be shared. */
export function rightsLimit(manifest) {
  const notes = [manifest?.artworkLicense, manifest?.credit, manifest?.rights].filter(Boolean).join(' ');
  if (/authori[sz]ation|permission (is )?(required|needed)/i.test(notes)) return 'the library that scanned it asks for permission before its scans are reused';
  if (/non-?commercial|\bby-nc|\bno redistribution|not for redistribution|personal use only/i.test(notes)) return 'its scans may not be passed on freely';
  if (/confirm any|before production|unresolved/i.test(notes)) return 'we are still checking whether its scans may be reused';
  return '';
}

/** The deck's artist line, from its info card. Adds the maker when that line is only a place and a date. */
export function creditLine(manifest) {
  const byline = manifest?.about?.byline || '', creator = manifest?.creator || '';
  if (!byline || !creator) return byline || creator;
  const names = creator.match(/\p{Lu}\p{L}{3,}/gu) || [];
  return !names.length || names.some((n) => byline.includes(n)) ? byline : `${creator} · ${byline}`;
}

/** Breaks text into lines no wider than `width`; anything past `max` lines ends in an ellipsis. */
export function wrapText(text, width, max, measure) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean), lines = [];
  const clip = (s) => { while (s && measure(`${s}…`) > width) s = s.slice(0, -1); return `${s.replace(/[\s,;:.·]+$/, '')}…`; };
  let line = '';
  for (let i = 0; i < words.length; i++) {
    const next = line ? `${line} ${words[i]}` : words[i];
    if (measure(next) <= width) { line = next; continue; }
    if (line && lines.length === max - 1) return [...lines, clip(next)];
    if (line) lines.push(line);
    line = measure(words[i]) <= width ? words[i] : clip(words[i]);
  }
  if (line) lines.push(line);
  return lines;
}

const span = (list, gap) => list.reduce((a, b) => a + b, 0) + gap * Math.max(0, list.length - 1);

/**
 * Finds the largest size at which every card and caption fits in `area`, and says where each one goes.
 * cards: [{ aspect, maxS, slot: {x, y, rot} | null, side }]. Every card gets the same surface, so wide, square
 * and tall cards look alike in size and keep their own shape.
 * caption(cards, width) gives the caption's height.
 */
export function layoutCards(cards, area, { gap = 24, capMin = 180, capGap = 14, caption = () => 0 } = {}) {
  const size = (c, s) => { const w = s * Math.sqrt(c.aspect), h = s / Math.sqrt(c.aspect); return { w, h }; };
  const face = (c, s) => { const { w, h } = size(c, s); return Math.abs(Math.sin(c.slot?.rot || 0)) > 0.7 ? { w: h, h: w } : { w, h }; };
  // Cards laid in the same place (the crossing card) share one cell
  const cells = [];
  for (const c of cards.filter((k) => k.slot)) {
    const same = cells.find((k) => Math.hypot(k.x - c.slot.x, k.y - c.slot.y) < 0.3);
    if (same) same.cards.push(c); else cells.push({ x: c.slot.x, y: c.slot.y, side: c.side, cards: [c] });
  }
  const loose = cards.filter((c) => !c.slot).map((c) => ({ cards: [c] }));
  const grid = cells.filter((c) => !c.side), staff = cells.filter((c) => c.side).sort((a, b) => b.y - a.y);
  const ranks = (key, dir) => [...new Set(grid.map((c) => c[key]))].sort((a, b) => dir * (a - b));
  const xs = ranks('x', 1), ys = ranks('y', -1);
  const box = (cell, s) => cell.cards.reduce((b, c) => { const f = face(c, s); return { w: Math.max(b.w, f.w), h: Math.max(b.h, f.h) }; }, { w: 0, h: 0 });

  const attempt = (s, perRow) => {
    const out = [], put = (cell, x, y, cap) => cell.cards.forEach((c, i) => out.push({ card: c, x, y, ...size(c, s), cap: i ? null : { ...cap, cards: cell.cards } }));
    // The spread's own shape
    const colW = xs.map((x) => Math.max(capMin, ...grid.filter((c) => c.x === x).map((c) => box(c, s).w)));
    const rows = ys.map((y) => {
      const row = grid.filter((c) => c.y === y), h = Math.max(...row.map((c) => box(c, s).h));
      return { row, h, cap: Math.max(...row.map((c) => caption(c.cards, colW[xs.indexOf(c.x)]))) };
    });
    const tall = (r) => r.h + (r.cap ? capGap + r.cap : 0);
    const gridW = span(colW, gap), gridH = span(rows.map(tall), gap);
    const staffCard = Math.max(0, ...staff.map((c) => box(c, s).w)), sideW = staff.length ? Math.max(capMin, 150) : 0;
    const staffW = staff.length ? staffCard + 16 + sideW : 0;
    const staffH = span(staff.map((c) => Math.max(box(c, s).h, caption(c.cards, sideW))), gap);
    const topW = gridW + (grid.length && staff.length ? gap * 1.6 : 0) + staffW, topH = Math.max(gridH, staffH);
    // Cards lying outside the spread, or a free table: tidy rows
    const low = [];
    const lines = Math.ceil(loose.length / perRow);
    for (let i = 0, k = 0; k < lines; k++) { // rows share the cards evenly, so no card is left alone
      const row = loose.slice(i, i += Math.ceil((loose.length - i) / (lines - k))), each = Math.max(capMin, ...row.map((c) => box(c, s).w));
      const even = Math.min(each, (area.w - gap * (row.length - 1)) / row.length);
      const widths = row.map((c) => Math.max(even, box(c, s).w));
      low.push({ row, widths, h: Math.max(...row.map((c) => box(c, s).h)), cap: Math.max(...row.map((c, k) => caption(c.cards, widths[k]))) });
    }
    const lowH = span(low.map(tall), gap), total = topH + lowH + (topH && lowH ? gap * 1.5 : 0);
    if (topW > area.w || total > area.h || low.some((r) => span(r.widths, gap) > area.w + 0.5)) return null;

    let top = area.y + (area.h - total) / 2;
    const left = area.x + (area.w - topW) / 2;
    let y = top + (topH - gridH) / 2;
    for (const r of rows) {
      for (const c of r.row) {
        const i = xs.indexOf(c.x), x = left + span(colW.slice(0, i), gap) + (i ? gap : 0) + colW[i] / 2;
        put(c, x, y + r.h / 2, { x, y: y + r.h + capGap, w: colW[i], align: 'center' });
      }
      y += tall(r) + gap;
    }
    const spare = staff.length > 1 ? Math.min(gap * 2, (topH - staffH) / (staff.length - 1)) : 0;
    y = top + (topH - staffH - spare * Math.max(0, staff.length - 1)) / 2;
    const sx = left + topW - staffW;
    for (const c of staff) {
      const h = Math.max(box(c, s).h, caption(c.cards, sideW));
      put(c, sx + staffCard / 2, y + h / 2, { x: sx + staffCard + 16, y: y + (h - caption(c.cards, sideW)) / 2, w: sideW, align: 'left' });
      y += h + gap + spare;
    }
    top += topH + (topH && lowH ? gap * 1.5 : 0);
    for (const r of low) {
      let x = area.x + (area.w - span(r.widths, gap)) / 2;
      r.row.forEach((c, k) => {
        const cx = x + r.widths[k] / 2;
        put(c, cx, top + r.h / 2, { x: cx, y: top + r.h + capGap, w: r.widths[k], align: 'center' });
        x += r.widths[k] + gap;
      });
      top += tall(r) + gap;
    }
    return out;
  };

  for (let s = Math.min(1100, ...cards.map((c) => c.maxS || 1100)); s > 12; s -= 3) {
    // The fullest rows that fit at the largest size win; three cards sit side by side before they stack
    for (let per = loose.length || 1; per >= 1; per--) { const out = attempt(s, per); if (out) return out; }
  }
  return attempt(12, Math.max(1, Math.ceil(Math.sqrt(loose.length)))) || [];
}

const keyOf = (entries) => entries.filter((e) => e.faceUp).map((e) => `${e.manifest?.id}/${e.card.id}/${e.reversed}/${e.slotIndex}`).sort().join('|');

// ---------- Drawing ----------

const pictures = new Map();
function loadPicture(url) {
  if (!url) return Promise.resolve(null);
  if (!pictures.has(url)) {
    const wait = new Promise((ok) => {
      const img = new Image(), timer = setTimeout(() => ok(null), 15000);
      img.onload = () => { clearTimeout(timer); ok(img); };
      img.onerror = () => { clearTimeout(timer); ok(null); };
      img.src = url;
    }).then((img) => { if (!img) pictures.delete(url); return img; }); // a miss is tried again next time
    pictures.set(url, wait);
  }
  return pictures.get(url);
}

/** Foil decks print their borders and numbers in metal, from a mask: lay that metal over the art. */
function foilLayer(mask, foil) {
  const c = document.createElement('canvas'); c.width = mask.naturalWidth; c.height = mask.naturalHeight;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(mask, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height);
  for (let i = 0; i < d.data.length; i += 4) d.data[i + 3] = d.data[i];
  g.putImageData(d, 0, 0);
  g.globalCompositeOperation = 'source-in';
  const metal = g.createLinearGradient(0, 0, c.width, c.height);
  [foil?.highlight || '#fff5eb', foil?.color || '#f2bfa1', foil?.highlight || '#fff5eb', foil?.color || '#f2bfa1'].forEach((col, i) => metal.addColorStop(i / 3, col));
  g.fillStyle = metal; g.fillRect(0, 0, c.width, c.height);
  return c;
}

function paintCloth(g) {
  g.fillStyle = '#100d17'; g.fillRect(0, 0, W, H);
  const light = g.createRadialGradient(W / 2, H * 0.43, 60, W / 2, H * 0.46, H * 0.66);
  light.addColorStop(0, '#2e2739'); light.addColorStop(0.5, '#1c1826'); light.addColorStop(1, '#0d0b13');
  g.fillStyle = light; g.fillRect(0, 0, W, H);
  let seed = 4242;
  const rand = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  for (let i = 0; i < 42000; i++) {
    g.fillStyle = rand() > 0.5 ? 'rgba(235,230,255,.026)' : 'rgba(0,0,0,.07)';
    const across = rand() > 0.5;
    g.fillRect(rand() * W, rand() * H, across ? 4 : 1.3, across ? 1.3 : 4);
  }
}

const rounded = (g, w, h, r) => { g.beginPath(); if (g.roundRect) g.roundRect(-w / 2, -h / 2, w, h, r); else g.rect(-w / 2, -h / 2, w, h); };

/** The altar mat on the table, turned as it lies there and kept quiet enough to read words over. */
async function paintAltarMat(g) {
  let id = 'circle';
  try { id = localStorage.getItem('mm_altar_mat') || id; } catch { /* the usual mat */ }
  if (!['circle', 'sunmoon', 'deep', 'palm', 'sky', 'astrology', 'elements', 'crow', 'water', 'sunrise'].includes(id)) return;
  const img = await loadPicture(`/table/mats/${id}.webp?v=18`);
  if (!img) return;
  const side = W * 0.98;
  g.save();
  g.globalAlpha = { sunrise: 0.3, sunmoon: 0.22, deep: 0.3, palm: 0.34 }[id] || 0.5;
  g.translate(W / 2, H * 0.44); g.rotate(Math.PI / 4);
  g.drawImage(img, -side / 2, -side / 2, side, side);
  g.restore();
}

function paintCard(g, { card, x, y, w, h }) {
  g.save();
  g.translate(x, y);
  g.rotate(-(card.slot?.rot || 0) + (card.reversed ? Math.PI : 0));
  const r = Math.min(w, h) * 0.035;
  // Tiles and stones have see-through corners, so their shadow comes from the picture itself
  g.shadowColor = 'rgba(0,0,0,.62)'; g.shadowBlur = 14 + w * 0.07; g.shadowOffsetY = 5 + w * 0.025;
  if (card.img && card.cutout) { g.drawImage(card.img, -w / 2, -h / 2, w, h); g.restore(); return; }
  rounded(g, w, h, r); g.fillStyle = card.img ? '#15121c' : '#262131'; g.fill();
  g.shadowColor = 'transparent';
  if (card.img) {
    rounded(g, w, h, r); g.clip();
    g.drawImage(card.img, -w / 2, -h / 2, w, h);
    if (card.foil) g.drawImage(card.foil, -w / 2, -h / 2, w, h);
  } else {
    g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 1.5;
    rounded(g, w - w * 0.1, h - w * 0.1, r * 0.7); g.stroke();
  }
  g.restore();
}

/** Draws the picture and returns it with whatever had to be left out. */
async function drawSpread({ entries, spread, question, summary }) {
  try { await Promise.race([Promise.all([document.fonts.load(`600 24px Figtree`), document.fonts.load(`400 24px Figtree`)]), new Promise((ok) => setTimeout(ok, 2500))]); } catch { /* the system font will do */ }
  const shown = entries.filter((e) => e.faceUp);
  const inSpread = Boolean(spread && spread.id !== 'free' && spread.slots.length);
  const notes = [], missed = [];
  const decks = [...new Map(shown.map((e) => [e.manifest.id, e.manifest])).values()];
  const limits = new Map(decks.map((m) => [m.id, rightsLimit(m)]));
  for (const m of decks) if (limits.get(m.id)) notes.push(`The art of ${m.name} is left out because ${limits.get(m.id)}. Its cards are named instead.`);

  const cards = await Promise.all(shown.map(async (e) => {
    const allowed = !limits.get(e.manifest.id);
    const [img, mask] = allowed ? await Promise.all([loadPicture(e.card.imageUrl), loadPicture(e.card.foilUrl)]) : [];
    if (allowed && !img) missed.push(e.card.name);
    const mm = e.manifest.dimensionsMm || {}, aspect = img ? img.naturalWidth / img.naturalHeight : (mm.width / mm.height) || 0.6;
    const slot = inSpread && e.slotIndex >= 0 ? spread.slots[e.slotIndex] : null;
    return {
      name: e.card.name, label: e.slotLabel && e.slotLabel !== spread?.name && spread?.id !== 'single' ? e.slotLabel : '', reversed: e.reversed, slot,
      side: spread?.id === 'celtic-cross' && slot?.x > 2, // the staff has room beside it, not below
      img, aspect, foil: mask ? foilLayer(mask, e.manifest.foil) : null, cutout: Boolean(img && e.manifest.id === 'elder-futhark'),
      maxS: img ? Math.sqrt(img.naturalWidth * img.naturalHeight) * 1.5 : 1100, // past this the scan goes soft
    };
  }));
  if (missed.length) notes.push(`${missed.length === 1 ? `The picture of ${missed[0]}` : `${missed.length} card pictures`} didn’t load. Close this and try again when your connection is better.`);
  const faceDown = entries.length - shown.length;
  if (faceDown) notes.push(`${faceDown === 1 ? 'One face-down card is' : `${faceDown} face-down cards are`} left out.`);

  const canvas = document.createElement('canvas'); canvas.width = W;
  const g = canvas.getContext('2d');
  g.imageSmoothingQuality = 'high'; g.textBaseline = 'alphabetic';
  const widthIn = (font) => (t) => { g.font = font; return g.measureText(t).width; };
  const write = (lines, x, y, font, lead, color, align = 'center') => {
    g.font = font; g.fillStyle = color; g.textAlign = align;
    lines.forEach((l, i) => g.fillText(l, x, y + lead * (i + 0.8)));
    return y + lead * lines.length;
  };
  // Foot: decks, their makers, and where this was drawn
  const inner = W - EDGE * 2;
  const deckFont = `600 25px ${SANS}`, creditFont = `400 23px ${SANS}`;
  const foot = decks.length <= 3
    ? decks.flatMap((m) => [[wrapText(m.name, inner, 1, widthIn(deckFont)), deckFont, 'rgba(255,255,255,.92)'], [wrapText(creditLine(m), inner, decks.length > 1 ? 1 : 2, widthIn(creditFont)), creditFont, 'rgba(255,255,255,.7)']])
    : [[wrapText(decks.map((m) => `${m.name} (${creditLine(m)})`).join('; '), inner, 6, widthIn(creditFont)), creditFont, 'rgba(255,255,255,.78)']];
  const footH = foot.reduce((n, [l]) => n + l.length * 31, 0) + 48;
  // Head: the spread's name, and the question if the reader wants it
  const head = [];
  if (inSpread && spread.id !== 'single') head.push([[spread.name.replace(/-Card$/, '-Card Spread')], `400 42px ${SERIF}`, 54, '#fff']);
  if (question) {
    const f = `italic 400 31px ${SERIF}`;
    head.push([wrapText(`“${question}”`, inner - 60, 5, widthIn(f)), f, 42, 'rgba(255,255,255,.88)']);
  }
  const headH = head.reduce((sum, [l, , lead]) => sum + l.length * lead + 12, 0), top = 44 + headH;

  // The short summary, at the largest size that leaves the cards most of the picture
  let sum = null;
  if (summary) {
    let size = 32, lines, f;
    do { size -= 1; f = `400 ${size}px ${SANS}`; lines = wrapText(summary, inner - 20, 99, widthIn(f)); } while (size > 25 && lines.length * size * 1.42 > 270);
    const max = Math.floor(330 / (size * 1.42));
    if (lines.length > max) { lines = wrapText(summary, inner - 20, max, widthIn(f)); notes.push('The summary is long, so the picture shows the start of it.'); }
    sum = { lines, f, lead: size * 1.42, h: lines.length * size * 1.42 };
  }

  const rows = new Set((inSpread ? spread.slots : []).map((s) => s.y)).size;
  H = (rows >= 3 ? 1700 : 1350) + (sum ? Math.ceil(sum.h) + 44 : 0);
  canvas.height = H; // this clears the drawing settings, so set them again
  g.imageSmoothingQuality = 'high'; g.textBaseline = 'alphabetic';
  paintCloth(g);
  await paintAltarMat(g);
  let y = H - 44 - footH;
  const footTop = y, bottom = footTop - 30 - (sum ? sum.h + 44 : 0);
  for (const [lines, font, color] of foot) y = write(lines, W / 2, y, font, 31, color);
  write(['Divinary · divinary.app'], W / 2, y + 16, `400 23px ${SANS}`, 32, 'rgba(255,255,255,.7)');

  // Cards and captions
  const n = cards.length, named = n <= NAMED_UP_TO;
  if (!named) notes.push(`With more than ${NAMED_UP_TO} cards there is no room for their names.`);
  const nameSize = n === 1 ? 44 : n <= 3 ? 33 : n <= 5 ? 29 : n <= 8 ? 27 : n <= 12 ? 24 : 21, labelSize = Math.max(20, Math.round(nameSize * 0.78));
  const nameFont = `400 ${nameSize}px ${SERIF}`, labelFont = `600 ${labelSize}px ${SANS}`;
  const captionOf = (c, w) => ({
    label: wrapText([c.label, c.reversed ? 'Reversed' : ''].filter(Boolean).join(' · '), w, 2, widthIn(labelFont)).map((l) => l.replace(/ ·$/, '')),
    name: wrapText(c.name, w, 3, widthIn(nameFont)),
  });
  const labelLead = labelSize * 1.28, nameLead = nameSize * 1.2;
  const heights = new Map(); // the same captions are measured at many sizes
  const caption = (list, w) => {
    if (!named) return 0;
    return list.reduce((sum, c, i) => {
      const k = `${cards.indexOf(c)}/${Math.round(w)}`;
      if (!heights.has(k)) { const t = captionOf(c, w); heights.set(k, t.label.length * labelLead + t.name.length * nameLead); }
      return sum + heights.get(k) + (i ? 6 : 0);
    }, 0);
  };
  const air = n === 1 && !head.length ? 24 : 8;
  const area = { x: EDGE, y: top + air, w: inner, h: bottom - top - air };
  const placed = layoutCards(cards, area, { gap: n <= 3 ? 30 : n <= 12 ? 24 : 14, capMin: !named ? 0 : n === 1 ? inner : Math.min(nameSize * 7.6, 230), capGap: n === 1 ? 26 : 16, caption });
  // Words sit near the cards rather than at the far edges when there is cloth to spare
  const reach = (p) => (Math.abs(Math.sin(p.card.slot?.rot || 0)) > 0.7 ? p.w : p.h) / 2;
  const cardsTop = Math.min(...placed.map((p) => p.y - reach(p))), cardsEnd = Math.max(...placed.map((p) => Math.max(p.y + reach(p), p.cap && named ? p.cap.y + caption(p.cap.cards, p.cap.w) : 0)));
  y = 44 + Math.max(0, cardsTop - top - 20) * 0.5;
  for (const [lines, font, lead, color] of head) y = write(lines, W / 2, y, font, lead, color) + 12;
  if (sum) write(sum.lines, W / 2, cardsEnd + 34 + Math.max(0, footTop - 40 - sum.h - cardsEnd - 34) * 0.4, sum.f, sum.lead, 'rgba(255,255,255,.92)');
  for (const p of placed) paintCard(g, p);
  if (named) for (const { cap } of placed) {
    if (!cap) continue;
    let cy = cap.y;
    cap.cards.forEach((c, i) => {
      const t = captionOf(c, cap.w);
      if (i) cy += 6;
      cy = write(t.label, cap.x, cy, labelFont, labelLead, 'rgba(255,255,255,.72)', cap.align);
      cy = write(t.name, cap.x, cy, nameFont, nameLead, '#fff', cap.align);
    });
  }
  const blob = await new Promise((ok) => canvas.toBlob(ok, 'image/jpeg', 0.93));
  if (!blob) throw Error('picture');
  const list = shown.map((e) => `${e.slotLabel ? `${e.slotLabel}: ` : ''}${e.card.name}${e.reversed ? ', reversed' : ''}`).join('; ');
  return { blob, notes, alt: `Picture of ${n} ${n === 1 ? 'card' : 'cards'}. ${list}.${question ? ` Your question: ${question}` : ''}${summary ? ` Summary: ${summary}` : ''}` };
}

// ---------- The button and its preview ----------

/**
 * after: the button goes right below this element. collect() → { entries, spread }, with each entry's deck
 * manifest. question() and summary() → what is showing now.
 */
export function initShareSpread({ after, layer, collect, question, summary }) {
  const button = document.createElement('button');
  button.type = 'button'; button.className = 'chart-add share-spread-open'; button.textContent = 'Share this spread'; button.hidden = true;
  button.setAttribute('aria-haspopup', 'dialog');
  after.after(button);
  let reading = null; // the cards the summary on screen was written for, and whether it drew on the birth chart
  let sheet = null;

  function open() {
    const { entries, spread } = collect();
    if (sheet || !entries.some((e) => e.faceUp)) return;
    const q = question(), current = summary() && reading?.key === keyOf(entries), text = current && !reading.chart ? summary() : '';
    sheet = document.createElement('div');
    sheet.className = 'sheet-backdrop share-spread';
    sheet.innerHTML = `<section class="glass-sheet dice-reading-sheet" role="dialog" aria-modal="true" aria-labelledby="share-spread-title">
      <div class="sheet-handle" aria-hidden="true"></div>
      <div class="sheet-header"><div class="sheet-title-group"><h2 class="sheet-title" id="share-spread-title">Share this spread</h2></div>
        <button type="button" class="help-close" aria-label="Close sharing">×</button></div>
      <div class="sheet-body">
        <div class="share-spread-view"><p>Making your picture…</p><img alt="" hidden /></div>
        <label class="chart-switch" data-row="summary"><span>Include the reading’s summary</span><input type="checkbox" /></label>
        <label class="chart-switch" data-row="question"><span>Include my question</span><input type="checkbox" /></label>
        <p class="share-spread-note" role="status"></p>
      </div>
      <div class="share-spread-do"><button type="button" class="share-spread-main" disabled>Share picture</button><button type="button" class="chart-add" disabled>Save picture</button></div>
    </section>`;
    const $ = (s) => sheet.querySelector(s);
    const img = $('img'), wait = $('.share-spread-view p'), note = $('.share-spread-note'), main = $('.share-spread-main'), save = $('.share-spread-do .chart-add'), close = $('.help-close');
    const useSummary = $('[data-row=summary] input'), useQuestion = $('[data-row=question] input');
    $('[data-row=summary]').hidden = !text;
    $('[data-row=question]').hidden = !q;
    let file = null, url = '', turn = 0;

    const render = async () => {
      const mine = ++turn;
      file = null; main.disabled = save.disabled = true;
      sheet.setAttribute('aria-busy', 'true');
      if (url) img.style.opacity = '.45';
      try {
        const made = await drawSpread({ entries, spread, question: useQuestion.checked ? q : '', summary: useSummary.checked ? text : '' });
        if (mine !== turn || !sheet) return;
        file = new File([made.blob], 'divinary-spread.jpg', { type: 'image/jpeg' });
        if (url) URL.revokeObjectURL(url);
        url = URL.createObjectURL(file);
        img.src = url; img.alt = made.alt; img.hidden = false; img.style.opacity = ''; wait.hidden = true;
        note.textContent = [...made.notes, current && reading.chart ? 'This reading drew on your birth chart, so its summary stays here.' : '', 'The picture is made on your device and only goes where you send it.'].filter(Boolean).join(' ');
        // Older browsers can't share pictures: saving takes the main place there
        const can = (() => { try { return Boolean(navigator.share && navigator.canShare?.({ files: [file] })); } catch { return false; } })();
        main.hidden = !can; save.classList.toggle('share-spread-main', !can);
        main.disabled = save.disabled = false;
      } catch {
        if (mine !== turn || !sheet) return;
        img.hidden = true; wait.hidden = false; wait.textContent = 'The picture didn’t come through. Close this and try again.';
      } finally { if (mine === turn) sheet?.removeAttribute('aria-busy'); }
    };
    const keep = () => {
      if (!file) return;
      const a = document.createElement('a');
      a.href = url; a.download = file.name; document.body.append(a); a.click(); a.remove();
      note.textContent = 'Picture saved to your device.';
    };
    const shut = () => {
      turn++;
      document.removeEventListener('keydown', keys, true);
      sheet.remove(); sheet = null;
      pictures.clear(); // full-size art; the browser keeps its own copy
      if (url) setTimeout(URL.revokeObjectURL, 30000, url); // a save may still be reading it
      button.focus({ preventScroll: true });
    };
    const keys = (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); shut(); return; }
      if (e.key !== 'Tab') return;
      const stops = [...sheet.querySelectorAll('button, input')].filter((b) => !b.disabled && b.getClientRects().length);
      const first = stops[0], last = stops[stops.length - 1], at = document.activeElement;
      if (!sheet.contains(at) || at === (e.shiftKey ? first : last)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
    };
    main.addEventListener('click', async () => {
      if (!file) return;
      try { await navigator.share({ files: [file] }); } catch (err) {
        if (err?.name !== 'AbortError' && sheet) { save.classList.add('share-spread-main'); main.hidden = true; note.textContent = 'Sharing isn’t working here. You can save the picture instead.'; }
      }
    });
    save.addEventListener('click', keep);
    close.addEventListener('click', shut);
    sheet.addEventListener('click', (e) => { if (e.target === sheet) shut(); });
    useSummary.addEventListener('change', render); useQuestion.addEventListener('change', render);
    document.addEventListener('keydown', keys, true);
    layer.after(sheet);
    close.focus({ preventScroll: true });
    render();
  }
  button.addEventListener('click', open);
  return {
    open,
    /** Shows the button once there is a face-up card. */
    sync(entries) { button.hidden = !entries.some((e) => e.faceUp); },
    /** Remembers which cards a finished reading covers, and whether it used the birth chart. */
    readingDone(entries, chart) { reading = { key: keyOf(entries), chart: Boolean(chart) }; },
  };
}
