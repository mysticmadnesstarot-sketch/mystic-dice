/**
 * Original procedural placeholder artwork generator for Milestone 1.
 * Generates high-DPI offscreen canvases for:
 *  - Mystic Madness celestial card back
 *  - All 78 distinct Tarot card fronts (22 Major Arcana + 56 Minor Arcana)
 *  - Tactile woven midnight-velvet reading surface cloth
 *
 * Asset provenance: 100% original procedural artwork generated client-side.
 * Zero external image dependencies or third-party copyrighted art.
 */

const CARD_TEX_W = 350;
const CARD_TEX_H = 600;

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function addPaperGrain(ctx, w, h, alpha = 0.045) {
  ctx.save();
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 900; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const len = 2 + rand() * 8;
    ctx.fillStyle = rand() > 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(20,14,10,${alpha})`;
    ctx.fillRect(x, y, len, 1);
  }
  ctx.restore();
}

function drawStarburst(ctx, cx, cy, outerR, innerR, points) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / points - Math.PI / 2;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawSuitIcon(ctx, suit, cx, cy, size, fill, stroke) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = Math.max(1.5, size * 0.09);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (suit === 'wands') {
    // Stylized wooden wand with sprouting flame/leaves
    ctx.beginPath();
    ctx.moveTo(0, size * 0.85);
    ctx.lineTo(0, -size * 0.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -size * 0.95);
    ctx.quadraticCurveTo(size * 0.36, -size * 0.55, 0, -size * 0.25);
    ctx.quadraticCurveTo(-size * 0.36, -size * 0.55, 0, -size * 0.95);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, 0.1 * size);
    ctx.lineTo(size * 0.32, -0.1 * size);
    ctx.moveTo(0, 0.32 * size);
    ctx.lineTo(-size * 0.3, 0.12 * size);
    ctx.stroke();
  } else if (suit === 'cups') {
    // Chalice silhouette
    ctx.beginPath();
    ctx.moveTo(-size * 0.55, -size * 0.6);
    ctx.quadraticCurveTo(-size * 0.52, size * 0.15, 0, size * 0.22);
    ctx.quadraticCurveTo(size * 0.52, size * 0.15, size * 0.55, -size * 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, size * 0.22);
    ctx.lineTo(0, size * 0.72);
    ctx.moveTo(-size * 0.38, size * 0.72);
    ctx.lineTo(size * 0.38, size * 0.72);
    ctx.stroke();
  } else if (suit === 'swords') {
    // Crisp upright blade & crossguard
    ctx.beginPath();
    ctx.moveTo(0, -size * 0.92);
    ctx.lineTo(size * 0.16, -size * 0.55);
    ctx.lineTo(size * 0.1, size * 0.35);
    ctx.lineTo(-size * 0.1, size * 0.35);
    ctx.lineTo(-size * 0.16, -size * 0.55);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-size * 0.45, size * 0.35);
    ctx.lineTo(size * 0.45, size * 0.35);
    ctx.moveTo(0, size * 0.35);
    ctx.lineTo(0, size * 0.8);
    ctx.stroke();
  } else {
    // Pentacle coin with five-pointed star
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.72, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = ((i * 2) % 5) * ((Math.PI * 2) / 5) - Math.PI / 2;
      const x = Math.cos(a) * size * 0.52;
      const y = Math.sin(a) * size * 0.52;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.strokeStyle = '#f8f0dc';
    ctx.lineWidth = Math.max(1.4, size * 0.08);
    ctx.stroke();
  }
  ctx.restore();
}

function drawMajorSigil(ctx, card, cx, cy) {
  ctx.save();
  ctx.translate(cx, cy);

  // Subtle celestial halo ring
  ctx.strokeStyle = 'rgba(182, 139, 76, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 96, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(182, 139, 76, 0.65)';
  ctx.setLineDash([4, 6]);
  ctx.beginPath();
  ctx.arc(0, 0, 82, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Unique geometric motif seeded from arcana number
  const n = card.rank;
  const grad = ctx.createRadialGradient(0, -18, 8, 0, 0, 90);
  grad.addColorStop(0, '#f3dba2');
  grad.addColorStop(0.55, '#b68b4c');
  grad.addColorStop(1, '#583f22');

  ctx.strokeStyle = '#47331a';
  ctx.fillStyle = grad;
  ctx.lineWidth = 2.6;

  const points = 5 + (n % 7);
  drawStarburst(ctx, 0, 0, 68, 28 + (n % 3) * 8, points);
  ctx.fill();
  ctx.stroke();

  // Inner emblem variation by motif family
  ctx.fillStyle = '#faf3e1';
  ctx.strokeStyle = '#3c2a18';
  ctx.lineWidth = 2.2;
  if (n % 3 === 0) {
    // Solar / crescent emblem
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#3c2a18';
    ctx.beginPath();
    ctx.arc(10, -4, 18, 0, Math.PI * 2);
    ctx.fill();
  } else if (n % 3 === 1) {
    // Sacred diamond & eye
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.lineTo(28, 0);
    ctx.lineTo(0, 34);
    ctx.lineTo(-28, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#6c4d25';
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Twin pillars / triangle
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.lineTo(31, 22);
    ctx.lineTo(-31, 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 4, 11, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

function drawMinorPips(ctx, card, cx, cy) {
  const rank = card.rank;
  const fill = card.accent;
  const stroke = '#2c221b';

  if (card.court) {
    // Ornate court medallion + crown + suit emblem
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = fill;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 74, 0, Math.PI * 2);
    ctx.stroke();

    // Crown above emblem
    ctx.fillStyle = '#c8a055';
    ctx.strokeStyle = '#3b2b18';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-36, -42);
    ctx.lineTo(-26, -72);
    ctx.lineTo(-8, -54);
    ctx.lineTo(0, -78);
    ctx.lineTo(8, -54);
    ctx.lineTo(26, -72);
    ctx.lineTo(36, -42);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    drawSuitIcon(ctx, card.suit, 0, 10, 46, fill, stroke);
    ctx.restore();
    return;
  }

  // Pip layouts for Ace through Ten
  const layouts = {
    1: [[0, 0]],
    2: [[0, -68], [0, 68]],
    3: [[0, -78], [0, 0], [0, 78]],
    4: [[-48, -64], [48, -64], [-48, 64], [48, 64]],
    5: [[-50, -68], [50, -68], [0, 0], [-50, 68], [50, 68]],
    6: [[-50, -78], [50, -78], [-50, 0], [50, 0], [-50, 78], [50, 78]],
    7: [[-50, -82], [50, -82], [0, -34], [-50, 14], [50, 14], [-50, 82], [50, 82]],
    8: [[-52, -88], [52, -88], [-52, -30], [52, -30], [-52, 30], [52, 30], [-52, 88], [52, 88]],
    9: [[-54, -90], [54, -90], [-54, -30], [54, -30], [0, 0], [-54, 30], [54, 30], [-54, 90], [54, 90]],
    10: [[-54, -92], [54, -92], [0, -56], [-54, -18], [54, -18], [-54, 24], [54, 24], [0, 58], [-54, 94], [54, 94]],
  };

  const coords = layouts[rank] || [[0, 0]];
  const pipSize = rank === 1 ? 58 : rank <= 4 ? 32 : rank <= 7 ? 26 : 22;
  for (const [dx, dy] of coords) {
    drawSuitIcon(ctx, card.suit, cx + dx, cy + dy, pipSize, fill, stroke);
  }
}

export function createCardBackCanvas() {
  const canvas = document.createElement('canvas');
  canvas.width = CARD_TEX_W;
  canvas.height = CARD_TEX_H;
  const ctx = canvas.getContext('2d');

  // Cream border stock
  ctx.fillStyle = '#efe5cf';
  ctx.fillRect(0, 0, CARD_TEX_W, CARD_TEX_H);

  // Deep midnight-indigo card back panel
  const pad = 16;
  const bg = ctx.createRadialGradient(
    CARD_TEX_W * 0.5,
    CARD_TEX_H * 0.45,
    30,
    CARD_TEX_W * 0.5,
    CARD_TEX_H * 0.5,
    340
  );
  bg.addColorStop(0, '#221c38');
  bg.addColorStop(0.6, '#141226');
  bg.addColorStop(1, '#0b0a16');

  drawRoundedRect(ctx, pad, pad, CARD_TEX_W - pad * 2, CARD_TEX_H - pad * 2, 16);
  ctx.fillStyle = bg;
  ctx.fill();

  // Double antique gold filigree borders
  ctx.strokeStyle = '#d8b46d';
  ctx.lineWidth = 2.6;
  drawRoundedRect(ctx, pad + 9, pad + 9, CARD_TEX_W - (pad + 9) * 2, CARD_TEX_H - (pad + 9) * 2, 11);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(216, 180, 109, 0.48)';
  ctx.lineWidth = 1.2;
  drawRoundedRect(ctx, pad + 18, pad + 18, CARD_TEX_W - (pad + 18) * 2, CARD_TEX_H - (pad + 18) * 2, 8);
  ctx.stroke();

  // Subtle geometric lattice
  ctx.save();
  ctx.strokeStyle = 'rgba(216, 180, 109, 0.16)';
  ctx.lineWidth = 1;
  const cx = CARD_TEX_W / 2;
  const cy = CARD_TEX_H / 2;
  for (let r = 46; r <= 120; r += 24) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(cx, pad + 26);
  ctx.lineTo(cx, CARD_TEX_H - pad - 26);
  ctx.moveTo(pad + 26, cy);
  ctx.lineTo(CARD_TEX_W - pad - 26, cy);
  ctx.stroke();

  // Symmetrical top & bottom crescent moons (reversible back!)
  for (const dir of [-1, 1]) {
    const my = cy + dir * 165;
    ctx.fillStyle = '#dfbe7a';
    ctx.beginPath();
    ctx.arc(cx, my, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#141226';
    ctx.beginPath();
    ctx.arc(cx, my - dir * 9, 20, 0, Math.PI * 2);
    ctx.fill();
  }

  // Central celestial starburst compass
  ctx.fillStyle = '#dfbe7a';
  ctx.strokeStyle = '#f5dfb0';
  ctx.lineWidth = 1.5;
  drawStarburst(ctx, cx, cy, 62, 16, 8);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#141226';
  ctx.beginPath();
  ctx.arc(cx, cy, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f5dfb0';
  ctx.beginPath();
  ctx.arc(cx, cy, 6, 0, Math.PI * 2);
  ctx.fill();

  // Corner stars
  const corners = [
    [pad + 34, pad + 34],
    [CARD_TEX_W - pad - 34, pad + 34],
    [pad + 34, CARD_TEX_H - pad - 34],
    [CARD_TEX_W - pad - 34, CARD_TEX_H - pad - 34],
  ];
  for (const [x, y] of corners) {
    drawStarburst(ctx, x, y, 10, 3.5, 4);
    ctx.fill();
  }
  ctx.restore();

  addPaperGrain(ctx, CARD_TEX_W, CARD_TEX_H, 0.035);
  return canvas;
}

export function createCardFrontCanvas(card) {
  const canvas = document.createElement('canvas');
  canvas.width = CARD_TEX_W;
  canvas.height = CARD_TEX_H;
  const ctx = canvas.getContext('2d');

  // Warm parchment cardstock background
  const bg = ctx.createLinearGradient(0, 0, CARD_TEX_W, CARD_TEX_H);
  bg.addColorStop(0, '#f7efdc');
  bg.addColorStop(0.5, '#f2e6cb');
  bg.addColorStop(1, '#e8d7b4');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, CARD_TEX_W, CARD_TEX_H);

  // Inner archival frame
  const pad = 18;
  drawRoundedRect(ctx, pad, pad, CARD_TEX_W - pad * 2, CARD_TEX_H - pad * 2, 12);
  ctx.strokeStyle = card.accent || '#b68b4c';
  ctx.lineWidth = 3;
  ctx.stroke();

  drawRoundedRect(ctx, pad + 8, pad + 8, CARD_TEX_W - (pad + 8) * 2, CARD_TEX_H - (pad + 8) * 2, 8);
  ctx.strokeStyle = 'rgba(72, 54, 34, 0.35)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Subtle arched artwork bay
  ctx.save();
  ctx.fillStyle = card.arcana === 'major' ? 'rgba(182, 139, 76, 0.08)' : 'rgba(60, 44, 28, 0.045)';
  drawRoundedRect(ctx, 42, 86, CARD_TEX_W - 84, 390, 22);
  ctx.fill();
  ctx.strokeStyle = 'rgba(72, 54, 34, 0.18)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();

  // Top Roman numeral / rank badge
  ctx.fillStyle = '#332417';
  ctx.font = '600 28px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(card.shortLabel, CARD_TEX_W / 2, 56);

  // Subtle corner indices
  ctx.font = '600 17px Georgia, serif';
  ctx.fillStyle = card.accent || '#7c5d30';
  ctx.textAlign = 'left';
  ctx.fillText(card.shortLabel, 36, 48);
  ctx.textAlign = 'right';
  ctx.fillText(card.shortLabel, CARD_TEX_W - 36, 48);

  // Central procedural illustration
  if (card.arcana === 'major') {
    drawMajorSigil(ctx, card, CARD_TEX_W / 2, 282);
  } else {
    drawMinorPips(ctx, card, CARD_TEX_W / 2, 282);
  }

  // Bottom title nameplate
  ctx.fillStyle = 'rgba(51, 36, 23, 0.12)';
  ctx.fillRect(48, 496, CARD_TEX_W - 96, 1.5);

  ctx.fillStyle = '#2b1e14';
  const titleFontSize = card.name.length > 16 ? 21 : 24;
  ctx.font = `600 ${titleFontSize}px Georgia, "Times New Roman", serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(card.name.toUpperCase(), CARD_TEX_W / 2, 530);

  // Subtle subtitle ("MAJOR ARCANA" or suit element)
  ctx.fillStyle = 'rgba(68, 50, 34, 0.62)';
  ctx.font = '500 12px system-ui, -apple-system, sans-serif';
  const sub = card.arcana === 'major' ? 'MAJOR ARCANA · PLACEHOLDER' : `${card.suitName.toUpperCase()} · PLACEHOLDER`;
  ctx.fillText(sub, CARD_TEX_W / 2, 558);

  addPaperGrain(ctx, CARD_TEX_W, CARD_TEX_H, 0.038);
  return canvas;
}

/**
 * Generates an atmospheric, tactile dark mystic velvet reading surface texture.
 */
export function createReadingClothCanvas() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Deep forest-indigo velvet base with subtle radial warmth
  const grad = ctx.createRadialGradient(size * 0.5, size * 0.45, 30, size * 0.5, size * 0.5, size * 0.72);
  grad.addColorStop(0, '#221c2c');
  grad.addColorStop(0.55, '#171320');
  grad.addColorStop(1, '#0d0b14');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle woven linen/velvet micro-grain
  let seed = 4242;
  const rand = () => {
    seed = (seed * 48271) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 6000; i++) {
    const x = rand() * size;
    const y = rand() * size;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,245,220,0.025)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(x, y, 2, 1);
  }

  // Faint gold embroidered table boundary compass circle
  ctx.save();
  ctx.strokeStyle = 'rgba(216, 180, 109, 0.11)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.36, 0, Math.PI * 2);
  ctx.stroke();

  ctx.setLineDash([3, 7]);
  ctx.strokeStyle = 'rgba(216, 180, 109, 0.08)';
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.41, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  return canvas;
}
