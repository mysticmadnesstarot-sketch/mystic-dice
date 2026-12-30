// The intention candle as a real object on the cloth, modelled on MMTC's petal-rolled tapers
// in a black holder: turned surfaces, so it holds up from whatever angle the table is viewed.
// 1 drawing unit is about 1mm of the real candle.
import { heightOf } from '../../ritual/burn.js?v=2';
const U = 0.0145;
export const CANDLE = { r: 42 * U, h: 289 * U };
const SHRINK = 158; // how much wax a ritual candle loses by the end, leaving a stub
const dropOf = (c) => (1 - heightOf(c)) * SHRINK;
/** Where the flame stands above the cloth right now. */
export const flameZ = (c) => (c.lift || 0) + (298 - dropOf(c)) * U;
// How brightly it burns, 0 to 1: it catches and dies down gradually, so this is not just lit or unlit.
const glowOf = (c) => c.glow ?? (c.lit ? 1 : 0);
const SEG = 56;

const FLAME_VERT = `
  attribute vec2 aPos;
  uniform mat4 uViewProj;
  uniform vec3 uBase, uRight, uUp;
  varying vec2 vLocal;
  void main() {
    vLocal = aPos / 0.65;
    gl_Position = uViewProj * vec4(uBase + uRight * vLocal.x + uUp * vLocal.y, 1.0);
  }`;
const FLAME_FRAG = `
  precision mediump float;
  uniform float uMode, uTime, uAlpha;
  varying vec2 vLocal;
  void main() {
    if (uMode > 2.5) { // contact shadow under the holder
      float s = 1.0 - smoothstep(0.45, 1.0, length(vLocal));
      gl_FragColor = vec4(0.0, 0.0, 0.0, s * 0.55);
      return;
    }
    if (uMode > 0.5) { // soft round light: halo or pool on the cloth
      float a = 1.0 - smoothstep(0.0, 1.0, length(vLocal));
      gl_FragColor = vec4(1.0, 0.55, 0.20, a * a * (uMode > 1.5 ? 0.30 : 0.42) * uAlpha);
      return;
    }
    float y = vLocal.y * 0.5 + 0.5; // 0 at the wick, 1 at the tip
    float sway = sin(uTime * 7.0) * 0.10 * y * y + sin(uTime * 13.0) * 0.04 * y;
    float width = 0.95 * sqrt(max(y, 0.0)) * pow(max(1.0 - y, 0.0), 0.85) * 1.9;
    float d = abs(vLocal.x - sway) / max(width, 0.001);
    float a = 1.0 - smoothstep(0.55, 1.0, d);
    float core = (1.0 - smoothstep(0.0, 0.75, d)) * (1.0 - smoothstep(0.15, 0.62, y));
    vec3 col = mix(vec3(1.0, 0.50, 0.12), vec3(1.0, 0.86, 0.45), 1.0 - smoothstep(0.1, 0.8, d));
    col = mix(col, vec3(1.0, 0.98, 0.90), core);
    col = mix(col, vec3(0.35, 0.45, 1.0), (1.0 - smoothstep(0.02, 0.16, y)) * 0.6);
    gl_FragColor = vec4(col, a * uAlpha);
  }`;

const BODY_VERT = `
  attribute vec3 aPos;
  attribute vec3 aNormal;
  attribute vec2 aUv;
  uniform mat4 uViewProj;
  uniform vec3 uAt;
  uniform float uDrop, uWide; // wax burnt away from the top, in table units; how far the melted wax has spread
  varying vec3 vN, vPos;
  varying vec2 vUv;
  varying float vH;
  void main() {
    vN = aNormal; vUv = aUv; vH = aPos.z;
    vec3 p = vec3(aPos.xy * uWide, aPos.z);
    if (uDrop > 0.0) { // the tip keeps its shape and comes down; the petals below it stay where they were rolled
      float base = 82.0 * 0.0145, cap = 255.0 * 0.0145;
      p.z = p.z > cap ? p.z - uDrop : base + max(p.z - base, 0.0) * (cap - base - uDrop) / (cap - base);
      vUv.y += (aPos.z - p.z) / (215.0 * 0.0145);
    }
    vPos = uAt + p;
    gl_Position = uViewProj * vec4(vPos, 1.0);
  }`;
const BODY_FRAG = `
  precision mediump float;
  uniform sampler2D uTex;
  uniform vec3 uEye;
  uniform float uMetal, uLit, uFlicker, uTop;
  varying vec3 vN, vPos;
  varying vec2 vUv;
  varying float vH;
  void main() {
    vec3 N = normalize(vN), V = normalize(uEye - vPos);
    if (dot(N, V) < 0.0) N = -N;
    vec3 K = normalize(vec3(-0.6, -0.65, 0.45)), F = normalize(vec3(0.8, -0.3, 0.15));
    float nk = max(dot(N, K), 0.0), nf = max(dot(N, F), 0.0);
    float warm = uLit * (1.0 + uFlicker * 0.4);
    vec3 col;
    if (uMetal > 0.5) {
      float sp = pow(max(dot(N, normalize(K + V)), 0.0), 38.0);
      float sp2 = pow(max(dot(N, normalize(F + V)), 0.0), 16.0);
      float rim = pow(1.0 - max(dot(N, V), 0.0), 3.0);
      col = vec3(0.071, 0.067, 0.076) + nk * vec3(0.10) + sp * vec3(0.84, 0.80, 0.77)
          + sp2 * vec3(0.29, 0.20, 0.14) + rim * vec3(0.12, 0.11, 0.13) + warm * max(N.z, 0.0) * vec3(0.10, 0.05, 0.01);
    } else {
      float dif = 0.45 + 0.60 * clamp((dot(N, K) + 0.25) / 1.25, 0.0, 1.0) + 0.14 * nf;
      float thru = pow(clamp((vH / uTop - 0.84) / 0.16, 0.0, 1.0), 1.5);
      col = texture2D(uTex, vUv).rgb * dif + pow(max(dot(N, normalize(K + V)), 0.0), 24.0) * 0.14;
      col += warm * (thru * vec3(0.42, 0.25, 0.07) + pow(clamp(vH / uTop, 0.0, 1.0), 3.0) * vec3(0.10, 0.05, 0.01));
    }
    gl_FragColor = vec4(col, 1.0);
  }`;

const HOLDER = [[0,0],[41,0],[42,3],[41,6],[36,10],[27,15],[17,19],[11,23],[8,28],[6,33],[9,37],[11,41],[9,45],[5,49],[5,55],[9,59],[14,63],[16,70],[17,80],[18.5,88],[21,93],[21.5,95],[19.5,96],[17,93],[14,86],[13,80]];
const WAX = [[12.6,82],[13.6,100],[13.8,180],[13.4,255],[13,268],[12,280],[10.6,289],[9.6,294],[8.6,295],[7.4,292],[5,289.5],[0,289]];
// Melted wax gathered in the cup of the holder.
const POOL = [[0,93],[13,98],[19,98.5],[23,97],[25,93.5],[24,90],[21,88]];
const WICK = [[1.3,289],[1,297],[1.2,302],[0,303]];

// A surface of revolution: position, normal, texture coordinate for each corner of each triangle.
export function lathe(profile, v0, v1, lumpy) {
  const pts = [];
  profile.forEach((b, i) => {
    if (i) { const a = profile[i - 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 9));
      for (let k = 1; k <= n; k++) pts.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
    } else pts.push(b);
  });
  const rows = pts.map(([r, h], i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const dr = b[0] - a[0], dh = b[1] - a[1], len = Math.hypot(dr, dh) || 1;
    return { r, h, nr: dh / len, nz: -dr / len };
  });
  const corner = (p, j) => {
    const t = (j / SEG) * Math.PI * 2, s = Math.sin(t), c = Math.cos(t);
    let r = p.r, h = p.h;
    if (lumpy) {
      r *= 1 + 0.028 * Math.sin(3 * t + h * 0.11) + 0.022 * Math.sin(5 * t - h * 0.23) + 0.018 * Math.sin(2 * t + h * 0.47);
      h += Math.min(1, Math.max(0, (h - 278) / 16)) * (1.9 * Math.sin(2 * t + 1) + 1.1 * Math.sin(5 * t));
    }
    return [r * s * U, -r * c * U, h * U, p.nr * s, -p.nr * c, p.nz, j / SEG, (v1 - p.h) / (v1 - v0)];
  };
  const out = [];
  for (let i = 1; i < rows.length; i++) for (let j = 0; j < SEG; j++) {
    const a = corner(rows[i - 1], j), b = corner(rows[i - 1], j + 1), c = corner(rows[i], j + 1), d = corner(rows[i], j);
    out.push(...a, ...b, ...c, ...a, ...c, ...d);
  }
  return out;
}

// Where a turned profile's skin is at a given height.
function skin(profile, h) {
  for (let i = 1; i < profile.length; i++) {
    const [r0, h0] = profile[i - 1], [r1, h1] = profile[i];
    if (h >= h0 && h <= h1) return h1 === h0 ? Math.max(r0, r1) : r0 + (r1 - r0) * (h - h0) / (h1 - h0);
  }
  return h < profile[0][1] ? profile[0][0] : profile[profile.length - 1][0];
}
// One run of wax clinging to a profile: thin along its length, ending in a heavy rounded bead.
// Each is [turn (0 faces the reader), height it starts at, how far it runs, thickness].
export function drip(profile, [turn, from, len, thick]) {
  const RING = 8, STEPS = Math.max(8, Math.ceil(len / 4));
  const rows = Array.from({ length: STEPS + 1 }, (_, i) => {
    const k = i / STEPS, h = from - len * k;
    const bead = Math.exp(-(((k - 0.9) / 0.085) ** 2)), ends = Math.min(1, k / 0.06, (1 - k) / 0.05);
    const r = thick * Math.sqrt(Math.max(0, ends)) * (0.72 + 0.3 * Math.sin(k * 17 + turn * 3) * (1 - k) + 0.55 * bead);
    const t = turn + 0.07 * Math.sin(h * 0.09 + turn * 5);
    return { h, r, t, out: skin(profile, h) + r * 0.3 };
  });
  const corner = (i, j) => {
    const p = rows[i], a = (j / RING) * Math.PI * 2, s = Math.sin(p.t), c = Math.cos(p.t);
    const front = Math.cos(a), side = Math.sin(a), d = p.out + p.r * front * 0.65, w = p.r * side;
    const lean = rows[Math.min(STEPS, i + 1)].r - rows[Math.max(0, i - 1)].r, nz = lean / (len / STEPS * 2 || 1);
    return [(d * s + w * c) * U, (-d * c + w * s) * U, p.h * U, front * s + side * c, -front * c + side * s, nz, 0.5, 0.5];
  };
  const out = [];
  for (let i = 1; i <= STEPS; i++) for (let j = 0; j < RING; j++) {
    const a = corner(i - 1, j), b = corner(i - 1, j + 1), c = corner(i, j + 1), d = corner(i, j);
    out.push(...a, ...b, ...c, ...a, ...c, ...d);
  }
  return out;
}
// An unlit candle is clean. Each run starts partway through the burn and lengthens from there.
// Down the taper, first to show.
const RUNS = [[-0.55, 293, 118, 3.1], [-0.2, 291, 54, 2.5], [0.34, 292, 171, 3.4], [0.8, 290, 78, 2.7], [1.5, 293, 132, 3],
  [2.4, 291, 96, 2.8], [-1.35, 292, 66, 2.6], [-2.3, 290, 145, 3.2], [3.3, 292, 108, 2.9]];
// These join them further down the burn.
const LATE_RUNS = [[0.05, 292, 190, 3.6], [-0.9, 291, 150, 3], [1.1, 292, 184, 3.3], [-0.38, 289, 92, 2.6], [0.58, 289, 44, 2.4]];
// Over the lip of the cup and down the holder.
const SPILLS = [[-0.7, 99, 34, 3.6], [-0.25, 98, 20, 3], [0.3, 100, 90, 2.9], [0.75, 98, 27, 3.2], [1.6, 99, 46, 3.4],
  [-1.6, 98, 24, 3], [2.7, 99, 62, 3.6], [-2.6, 98, 38, 3.2]];
// Where it has reached the cloth: a flat, uneven puddle at the foot of the longest spill.
const PUDDLE = [[0,4.5],[9,4],[15,2.6],[18,0.6]];

/** How far along one run is, 0 to 1, for a candle this far burnt (0 whole, 1 the stub). */
export const grown = (melted, from, to) => Math.max(0, Math.min(1, (melted - from) / (to - from)));
// One group of runs at this point in the burn: they set off one after another between `from` and `to`.
function runsAt(profile, list, melted, from, to) {
  return list.flatMap(([turn, top, len, thick], i) => {
    const begins = from + (to - from) * 0.5 * ((i * 0.37) % 1);
    const g = grown(melted, begins, to);
    return g > 0 ? drip(profile, [turn, top, len * (0.1 + 0.9 * g) * 0.9, thick * (0.6 + 0.4 * Math.sqrt(g))]) : [];
  });
}

function paint(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  return c;
}

// Wax fading from white at the tip to its colour at the base, rolled in dried petals.
const WAXES = {
  rose: { stops: [[0, '#eee8e2'], [0.45, '#c2bcbe'], [0.72, '#3e3438'], [1, '#1e1c22']],
    petals: ['#801a28', '#a52434', '#5c141e', '#be3746', '#461e24'], count: 1500, long: 1 },
  cornflower: { stops: [[0, '#f2f0ec'], [0.28, '#e8dcce'], [0.6, '#8aaad4'], [1, '#5c80ba']],
    petals: ['#264280', '#345496', '#1e3060', '#5070aa', '#404670', '#606e60'], count: 2100, long: 2.4 },
};
function waxCanvas({ stops, petals, count, long }) {
  return paint(256, 512, (g, w, h) => {
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const fade = g.createLinearGradient(0, 0, 0, h);
    stops.forEach(([at, col]) => fade.addColorStop(at, col));
    g.fillStyle = fade; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,.10)' : 'rgba(40,20,20,.08)';
      g.beginPath(); g.arc(rnd() * w, rnd() * h, 1 + rnd() * 5, 0, 7); g.fill();
    }
    for (let i = 0; i < count; i++) {
      const up = rnd();
      if (rnd() < Math.max(0, (up - 0.62) * 2.2)) continue; // fewer near the flame
      const x = rnd() * w, y = (1 - up) * h, size = 0.55 + rnd() * rnd() * 1.4;
      const rx = 5.5 * size * Math.sqrt(long), ry = 4.2 * size / long, turn = rnd() * Math.PI;
      const colour = petals[Math.floor(rnd() * petals.length)];
      const shape = Array.from({ length: 7 }, (_, k) => {
        const a = (k / 7) * Math.PI * 2, j = 0.6 + rnd() * 0.7;
        return [Math.cos(a) * rx * j, Math.sin(a) * ry * j];
      });
      for (const dx of [-w, 0, w]) {
        for (const [ox, oy, fill, alpha] of [[1.2, 1.8, '#000', 0.28], [-0.8, -1, '#fff', 0.3], [0, 0, colour, 0.68 + (i % 7) * 0.05]]) {
          g.save(); g.translate(x + dx + ox, y + oy); g.rotate(turn); g.globalAlpha = alpha; g.fillStyle = fill;
          g.beginPath(); shape.forEach(([px, py], k) => (k ? g.lineTo(px, py) : g.moveTo(px, py))); g.closePath(); g.fill(); g.restore();
        }
      }
    }
  });
}
export function createCandleProp(renderer) {
  const gl = renderer.gl;
  const compile = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, FLAME_VERT));
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FLAME_FRAG));
  gl.linkProgram(prog);
  const loc = { aPos: gl.getAttribLocation(prog, 'aPos') };
  for (const n of ['uViewProj', 'uBase', 'uRight', 'uUp', 'uMode', 'uTime', 'uAlpha']) loc[n] = gl.getUniformLocation(prog, n);
  const bodyProg = gl.createProgram();
  gl.attachShader(bodyProg, compile(gl.VERTEX_SHADER, BODY_VERT));
  gl.attachShader(bodyProg, compile(gl.FRAGMENT_SHADER, BODY_FRAG));
  gl.linkProgram(bodyProg);
  const at = {};
  for (const n of ['aPos', 'aNormal', 'aUv']) at[n] = gl.getAttribLocation(bodyProg, n);
  for (const n of ['uViewProj', 'uAt', 'uTex', 'uEye', 'uMetal', 'uLit', 'uFlicker', 'uTop', 'uDrop', 'uWide']) at[n] = gl.getUniformLocation(bodyProg, n);
  const mesh = (data) => {
    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    return { vbo, count: data.length / 8 };
  };
  const holder = mesh(lathe(HOLDER, 0, 96, false));
  const wax = mesh(lathe(WAX, 82, 297, true));
  const pool = mesh(lathe(POOL, -250, 160, true));
  const wick = mesh(lathe(WICK, 289, 303, false));
  const holderSkin = HOLDER.slice(0, HOLDER.findIndex(([, h]) => h === 95) + 1);
  // Rebuilt only when the burn has moved on a step.
  let waxAt = -1, runs = null, spills = null;
  const runsFor = (melted) => {
    const step = Math.round(melted * 80);
    if (step === waxAt) return;
    for (const m of [runs, spills]) if (m) gl.deleteBuffer(m.vbo);
    waxAt = step;
    const k = step / 80;
    runs = mesh([...runsAt(WAX, RUNS, k, 0.04, 0.75), ...runsAt(WAX, LATE_RUNS, k, 0.5, 0.97)]);
    spills = mesh(runsAt([...holderSkin, [23, 101]], SPILLS, k, 0.4, 0.95));
  };
  const puddle = mesh(lathe(PUDDLE, 0, 5, true));
  const textures = {};
  const waxTexture = (name) => (textures[name] ||= renderer._createTextureFromCanvas(waxCanvas(WAXES[name])));
  const melt = renderer._createSolid1x1Texture(214, 200, 194, 255);
  const dark = renderer._createSolid1x1Texture(38, 26, 18, 255);
  const run = renderer._createSolid1x1Texture(218, 203, 184, 255);
  const drawMesh = (m) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, m.vbo);
    for (const [name, size, off] of [['aPos', 3, 0], ['aNormal', 3, 12], ['aUv', 2, 24]]) {
      gl.enableVertexAttribArray(at[name]);
      gl.vertexAttribPointer(at[name], size, gl.FLOAT, false, 32, off);
    }
    gl.drawArrays(gl.TRIANGLES, 0, m.count);
  };
  const flat = (c, time) => {
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, renderer.shadowVbo);
    gl.enableVertexAttribArray(loc.aPos);
    gl.vertexAttribPointer(loc.aPos, 2, gl.FLOAT, false, 0, 0);
    gl.uniformMatrix4fv(loc.uViewProj, false, renderer.viewProj);
    gl.uniform1f(loc.uTime, time);
    gl.depthMask(false);
    return (mode, base, right, upv) => {
      gl.uniform1f(loc.uMode, mode);
      gl.uniform3fv(loc.uBase, base); gl.uniform3fv(loc.uRight, right); gl.uniform3fv(loc.uUp, upv);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };
  };

  return {
    // Solid parts, drawn right after the cloth. Leaves the card program current.
    drawBody(c) {
      flat(c, 0)(3, [c.x + 0.1, c.y - 0.04, 0.004], [CANDLE.r * 1.5, 0, 0], [0, CANDLE.r * 1.35, 0]);
      gl.depthMask(true);
      gl.useProgram(bodyProg);
      gl.uniformMatrix4fv(at.uViewProj, false, renderer.viewProj);
      gl.uniform3f(at.uAt, c.x, c.y, c.lift || 0);
      gl.uniform3fv(at.uEye, renderer.eyePos);
      gl.uniform1f(at.uLit, glowOf(c));
      gl.uniform1f(at.uFlicker, renderer.candleFlicker[0]);
      gl.uniform1f(at.uTop, 295 * U);
      gl.uniform1i(at.uTex, 0);
      const drop = dropOf(c) * U, melted = drop / (SHRINK * U);
      gl.uniform1f(at.uDrop, 0); gl.uniform1f(at.uWide, 1);
      gl.uniform1f(at.uMetal, 1); drawMesh(holder);
      gl.uniform1f(at.uMetal, 0);
      if (melted > 0.02) { gl.bindTexture(gl.TEXTURE_2D, melt); gl.uniform1f(at.uWide, 0.72 + 0.34 * Math.sqrt(melted)); drawMesh(pool); gl.uniform1f(at.uWide, 1); }
      runsFor(melted);
      gl.bindTexture(gl.TEXTURE_2D, run);
      drawMesh(spills);
      const pooled = grown(melted, 0.7, 1); // the longest spill has reached the cloth
      if (pooled > 0) {
        gl.uniform3f(at.uAt, c.x + 41 * U * Math.sin(0.3), c.y - 41 * U * Math.cos(0.3), c.lift || 0);
        gl.uniform1f(at.uWide, 0.35 + 0.65 * pooled); drawMesh(puddle); gl.uniform1f(at.uWide, 1);
        gl.uniform3f(at.uAt, c.x, c.y, c.lift || 0);
      }
      gl.uniform1f(at.uDrop, drop); drawMesh(runs);
      gl.bindTexture(gl.TEXTURE_2D, waxTexture(c.kind === 'Clarity' ? 'cornflower' : 'rose'));
      drawMesh(wax);
      gl.uniform3f(at.uAt, c.x, c.y, (c.lift || 0) - drop); gl.uniform1f(at.uDrop, 0); // the wick comes down whole
      gl.bindTexture(gl.TEXTURE_2D, dark); drawMesh(wick);
      gl.useProgram(renderer.cardProg);
    },
    // Light, drawn last so it glows over everything near it.
    drawFlame(c, time) {
      const glow = glowOf(c);
      if (glow <= 0.005) return;
      const size = 0.3 + 0.7 * glow;
      const e = renderer.eyePos, t = renderer.lookTarget;
      let fx = t[0] - e[0], fy = t[1] - e[1], fz = t[2] - e[2];
      const n = Math.hypot(fx, fy, fz); fx /= n; fy /= n; fz /= n;
      const up = [-fx * fz, -fy * fz, 1 - fz * fz];
      const un = Math.hypot(...up); up.forEach((v, i) => { up[i] = v / un; });
      const breathe = 1 + Math.sin(time * 9) * 0.04 + Math.sin(time * 4.3) * 0.03;
      const z = flameZ(c);
      const quad = flat(c, time);
      const reach = (0.55 + 0.45 * glow) * breathe;
      const rise = -0.04 + 0.34 * size; // the foot of the flame stays on the wick as it grows
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      gl.uniform1f(loc.uAlpha, glow);
      quad(1, [c.x, c.y, 0.006], [2.3 * reach, 0, 0], [0, 2.3 * reach, 0]);
      const mid = [c.x + up[0] * rise, c.y + up[1] * rise, z + up[2] * rise];
      quad(2, mid, [0.6 * reach, 0, 0], up.map((v) => v * 0.6 * reach));
      gl.uniform1f(loc.uAlpha, Math.min(1, glow * 2.5));
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      quad(0, mid, [0.13 * size, 0, 0], up.map((v) => v * 0.34 * size * breathe));
      gl.depthMask(true);
    },
  };
}
