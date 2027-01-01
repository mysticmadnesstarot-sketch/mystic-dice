// The crow's reading corner, out by his lantern: one old book lying open and a few more stacked beside it.
// Everything is drawn here (no artwork borrowed): leather, paper and the marks on the pages.

const VERT = `
  attribute vec3 aPos, aNormal;
  attribute vec2 aUv;
  uniform mat4 uViewProj;
  varying vec3 vN, vPos;
  varying vec2 vUv;
  void main() { vUv = aUv; vN = aNormal; vPos = aPos; gl_Position = uViewProj * vec4(aPos, 1.0); }`;
const FRAG = `
  precision mediump float;
  uniform sampler2D uTex;
  uniform vec3 uEye, uLamp;
  uniform float uPaper, uLit;
  varying vec3 vN, vPos;
  varying vec2 vUv;
  void main() {
    vec3 N = normalize(vN), V = normalize(uEye - vPos);
    if (dot(N, V) < 0.0) N = -N;
    vec3 K = normalize(vec3(-0.5, -0.6, 0.6)), L = normalize(uLamp - vPos);
    vec3 t = texture2D(uTex, vUv).rgb;
    float near = 1.0 / (1.0 + 0.05 * dot(uLamp - vPos, uLamp - vPos));
    vec3 col = t * (0.34 + 0.42 * max(dot(N, K), 0.0) + vec3(1.0, 0.66, 0.3) * max(dot(N, L), 0.0) * (0.35 + near) * uLit);
    col += (1.0 - uPaper) * pow(max(dot(N, normalize(L + V)), 0.0), 16.0) * vec3(0.22, 0.14, 0.07) * uLit;
    gl_FragColor = vec4(col, 1.0);
  }`;
const SOFT_VERT = `
  attribute vec2 aPos;
  uniform mat4 uViewProj;
  uniform vec3 uAt, uRight, uUp;
  varying vec2 vLocal;
  void main() { vLocal = aPos / 0.65; gl_Position = uViewProj * vec4(uAt + uRight * vLocal.x + uUp * vLocal.y, 1.0); }`;
const SOFT_FRAG = `
  precision mediump float;
  uniform vec4 uColor;
  varying vec2 vLocal;
  void main() {
    float f = max(0.0, 1.0 - length(vLocal));
    gl_FragColor = vec4(uColor.rgb, uColor.a * f * (2.0 - f));
  }`;

const SMALL = 0.78; // a book a crow could actually turn the pages of
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
// The same marks every visit: a small seeded generator rather than Math.random
const seeded = (n) => () => (n = (n * 16807) % 2147483647) / 2147483647;

/** One page of the open book. side: -1 the left page (gutter on its right), 1 the right. */
function page(side) {
  const c = canvas(512, 512), g = c.getContext('2d'), r = seeded(side < 0 ? 77 : 1312);
  g.fillStyle = '#e8d9b5'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(120,84,40,${r() * 0.07})`; g.beginPath(); g.arc(r() * 512, r() * 512, 1 + r() * 5, 0, 7); g.fill(); }
  const gutter = g.createLinearGradient(side < 0 ? 512 : 0, 0, side < 0 ? 380 : 132, 0);
  gutter.addColorStop(0, 'rgba(70,44,18,.55)'); gutter.addColorStop(1, 'rgba(70,44,18,0)');
  g.fillStyle = gutter; g.fillRect(0, 0, 512, 512);
  const ink = '#3a2a1e', red = '#7c2f26';
  g.strokeStyle = ink; g.lineCap = 'round'; g.lineJoin = 'round';
  // a hand nobody can quite read
  const script = (x0, x1, y) => {
    g.lineWidth = 3.4;
    for (let x = x0; x < x1 - 14; x += 11 + r() * 6) {
      if (r() < 0.14) continue;
      g.beginPath(); g.moveTo(x, y + r() * 4);
      g.lineTo(x + 2 + r() * 5, y - 11 - (r() < 0.2 ? 8 : 0)); g.lineTo(x + 5 + r() * 6, y + r() * 5);
      g.stroke();
    }
  };
  const circle = (x, y, rad) => { g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.stroke(); };
  if (side < 0) {
    // a wheel of the sky: two rings, twelve spokes, a star across the middle
    g.lineWidth = 4; circle(256, 190, 138); circle(256, 190, 108);
    g.lineWidth = 2.5;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      g.beginPath(); g.moveTo(256 + Math.cos(a) * 108, 190 + Math.sin(a) * 108); g.lineTo(256 + Math.cos(a) * 138, 190 + Math.sin(a) * 138); g.stroke();
      g.fillStyle = i % 3 ? ink : red; g.beginPath(); g.arc(256 + Math.cos(a + 0.26) * 123, 190 + Math.sin(a + 0.26) * 123, 6, 0, 7); g.fill();
    }
    g.strokeStyle = red; g.lineWidth = 3.5; g.beginPath();
    for (let i = 0; i <= 7; i++) { const a = -Math.PI / 2 + i * 3 * ((Math.PI * 2) / 7); g[i ? 'lineTo' : 'moveTo'](256 + Math.cos(a) * 96, 190 + Math.sin(a) * 96); }
    g.stroke(); circle(256, 190, 26); g.strokeStyle = ink;
    for (let y = 372; y <= 468; y += 32) script(56, 456, y);
  } else {
    // a heading, a run of moons, and the notes beneath them
    g.strokeStyle = red; script(92, 420, 74); script(130, 380, 106); g.strokeStyle = ink;
    for (let i = 0; i < 5; i++) {
      const x = 96 + i * 80;
      g.fillStyle = ink; g.beginPath(); g.arc(x, 172, 27, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#e8d9b5'; g.beginPath(); g.arc(x + (i - 2) * 17, 172, i === 2 ? 22 : 27, 0, Math.PI * 2); if (i !== 0) g.fill();
      g.lineWidth = 3; circle(x, 172, 27);
    }
    for (let y = 250; y <= 468; y += 34) script(58, y > 430 ? 300 : 458, y);
  }
  return c;
}

/** Worked leather for a cover, with a pale tooled border and a crescent. */
function leather(base, seed, emblem = true) {
  const c = canvas(256, 256), g = c.getContext('2d'), r = seeded(seed);
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) { g.fillStyle = r() < 0.5 ? `rgba(0,0,0,${r() * 0.16})` : `rgba(255,238,214,${r() * 0.07})`; g.beginPath(); g.arc(r() * 256, r() * 256, 0.6 + r() * 2.4, 0, 7); g.fill(); }
  g.strokeStyle = 'rgba(232,224,204,.7)'; g.lineWidth = 4; g.strokeRect(16, 16, 224, 224);
  g.lineWidth = 1.5; g.strokeRect(26, 26, 204, 204);
  if (emblem) {
    g.lineWidth = 4; g.beginPath(); g.arc(128, 128, 46, 0, Math.PI * 2); g.stroke();
    g.fillStyle = 'rgba(232,224,204,.8)'; g.beginPath(); g.arc(128, 128, 30, 0, Math.PI * 2); g.fill();
    g.fillStyle = base; g.beginPath(); g.arc(141, 120, 27, 0, Math.PI * 2); g.fill();
  }
  return c;
}

/** The edges of a closed block of pages. */
function edges() {
  const c = canvas(64, 64), g = c.getContext('2d'), r = seeded(9);
  g.fillStyle = '#d8c59b'; g.fillRect(0, 0, 64, 64);
  for (let y = 1; y < 64; y += 3) { g.fillStyle = `rgba(96,66,30,${0.2 + r() * 0.35})`; g.fillRect(0, y, 64, 1); }
  return c;
}

const solidCanvas = (color) => { const c = canvas(4, 4), g = c.getContext('2d'); g.fillStyle = color; g.fillRect(0, 0, 4, 4); return c; };

/** Where the open book lies for a lantern spot, for taps. */
export const openBookSpot = (lantern, side) => ({ x: lantern.x - 2.3 * side, y: lantern.y - 4.4, w: 3.6 * SMALL, h: 2.6 * SMALL, z: 0.3 * SMALL });

export function createBooksProp(renderer) {
  const gl = renderer.gl;
  const program = (v, f) => {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); }
    gl.linkProgram(p);
    return p;
  };
  const solid = program(VERT, FRAG), soft = program(SOFT_VERT, SOFT_FRAG);
  const at = (p, names) => Object.fromEntries(names.map((n) => [n, n[0] === 'a' ? gl.getAttribLocation(p, n) : gl.getUniformLocation(p, n)]));
  const s = at(solid, ['aPos', 'aNormal', 'aUv', 'uViewProj', 'uTex', 'uEye', 'uLamp', 'uPaper', 'uLit']);
  const l = at(soft, ['aPos', 'uViewProj', 'uAt', 'uRight', 'uUp', 'uColor']);
  const tex = (c) => renderer._createTextureFromCanvas(c);
  const leaves = [tex(page(-1)), tex(page(1))], cut = tex(edges()), ribbon = tex(solidCanvas('#7c2430'));
  const cover = tex(leather('#3a2438', 3, false));
  // width, depth, thickness, turn, nudge across and along, cover
  const PILE = [
    [2.5, 1.9, 0.5, 0.12, 0, 0, tex(leather('#1f3a40', 5)), tex(leather('#1f3a40', 6, false))],
    [2.2, 1.7, 0.42, -0.2, 0.08, -0.05, tex(leather('#53222a', 11)), tex(leather('#53222a', 12, false))],
    [1.9, 1.45, 0.36, 0.3, -0.05, 0.06, tex(leather('#262a52', 21)), tex(leather('#262a52', 22, false))],
  ];

  // Builds the whole corner once for a lantern spot; side mirrors it for a crow who sits on the left
  let built = null;
  const build = (spot, side) => {
    const batches = new Map(); // texture → { verts, paper }
    const quad = (texture, paper, pts, uvs) => {
      const [a, b, c] = pts, u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]);
      const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      const len = Math.hypot(...n) || 1;
      if (!batches.has(texture)) batches.set(texture, { verts: [], paper });
      for (const i of [0, 1, 2, 0, 2, 3]) batches.get(texture).verts.push(...pts[i], ...n.map((v) => v / len), ...uvs[i]);
    };
    const UV = [[0, 1], [1, 1], [1, 0], [0, 0]];
    /** A place on the table: local x and y, turned by angle about (cx, cy). */
    const place = (cx, cy, angle) => (x, y, z) => [cx + SMALL * (x * Math.cos(angle) - y * Math.sin(angle)), cy + SMALL * (x * Math.sin(angle) + y * Math.cos(angle)), SMALL * z];
    const slab = (P, w, d, z0, z1, top, sides) => {
      const x = w / 2, y = d / 2;
      quad(top, 0, [P(-x, -y, z1), P(x, -y, z1), P(x, y, z1), P(-x, y, z1)], UV);
      const ring = [[-x, -y], [x, -y], [x, y], [-x, y]];
      ring.forEach(([x0, y0], i) => {
        const [x1, y1] = ring[(i + 1) % 4];
        quad(sides[i], sides[i] === cut ? 1 : 0, [P(x0, y0, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y0, z1)], UV);
      });
    };

    // The open book, lying in front of where he settles, turned a little toward the reader
    const open = { x: spot.x - 2.3 * side, y: spot.y - 4.4 };
    const O = place(open.x, open.y, -0.16 * side), HALF = 1.75, DEEP = 2.45;
    slab(O, HALF * 2 + 0.24, DEEP + 0.2, 0, 0.1, cover, [cover, cover, cover, cover]);
    const height = (u) => 0.13 + 0.27 * Math.sin(Math.min(1, u * 2.2) * Math.PI / 2) - 0.14 * u * u; // out from the gutter
    const STEPS = 14;
    for (const hand of [-1, 1]) {
      const leaf = leaves[hand < 0 ? 0 : 1];
      for (let i = 0; i < STEPS; i++) {
        const u0 = i / STEPS, u1 = (i + 1) / STEPS, x0 = hand * u0 * HALF, x1 = hand * u1 * HALF;
        const t0 = hand < 0 ? 1 - u0 : u0, t1 = hand < 0 ? 1 - u1 : u1;
        const [a, b, ta, tb] = hand < 0 ? [x1, x0, t1, t0] : [x0, x1, t0, t1];
        const za = height(Math.abs(a) / HALF), zb = height(Math.abs(b) / HALF);
        quad(leaf, 1, [O(a, -DEEP / 2, za), O(b, -DEEP / 2, zb), O(b, DEEP / 2, zb), O(a, DEEP / 2, za)], [[ta, 1], [tb, 1], [tb, 0], [ta, 0]]);
        for (const y of [-DEEP / 2, DEEP / 2]) quad(cut, 1, [O(a, y, 0.1), O(b, y, 0.1), O(b, y, zb), O(a, y, za)], [[0, 1], [1, 1], [1, 1 - (zb - 0.1) * 3], [0, 1 - (za - 0.1) * 3]]);
      }
      const x = hand * HALF, z = height(1);
      quad(cut, 1, [O(x, -DEEP / 2, 0.1), O(x, DEEP / 2, 0.1), O(x, DEEP / 2, z), O(x, -DEEP / 2, z)], [[0, 1], [1, 1], [1, 0], [0, 0]]);
    }
    // a ribbon down the gutter and out over the front edge
    const run = [[DEEP / 2 - 0.2, 0.145], [-DEEP / 2 - 0.02, 0.145], [-DEEP / 2 - 0.14, 0.03], [-DEEP / 2 - 0.75, 0.02]];
    for (let i = 1; i < run.length; i++) {
      const [y0, z0] = run[i - 1], [y1, z1] = run[i], x = (y) => (y < -DEEP / 2 ? (-DEEP / 2 - y) * 0.25 : 0);
      quad(ribbon, 1, [O(x(y1) - 0.07, y1, z1), O(x(y1) + 0.07, y1, z1), O(x(y0) + 0.07, y0, z0), O(x(y0) - 0.07, y0, z0)], UV);
    }

    // The stack, inward of the lantern
    const stack = { x: spot.x - 3.5 * side, y: spot.y - 1.7 };
    let z = 0;
    for (const [w, d, t, turn, dx, dy, top, spine] of PILE) {
      const P = place(stack.x + dx, stack.y + dy, turn * side), board = 0.07;
      slab(P, w, d, z, z + board, spine, [spine, spine, spine, spine]);
      slab(place(stack.x + dx, stack.y + dy, turn * side), w - 0.14, d - 0.12, z + board, z + t - board, cut, [cut, cut, cut, spine]);
      slab(P, w, d, z + t - board, z + t, top, [spine, spine, spine, spine]);
      z += t;
    }

    const meshes = [...batches].map(([texture, { verts, paper }]) => {
      const vbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
      return { texture, paper, vbo, count: verts.length / 8 };
    });
    built?.meshes.forEach((m) => gl.deleteBuffer(m.vbo));
    built = { key: `${spot.x},${spot.y},${side}`, meshes, open, stack };
  };

  return {
    draw(spot, side, time) {
      if (built?.key !== `${spot.x},${spot.y},${side}`) build(spot, side);
      const { meshes, open, stack } = built;
      const still = renderer.sim.reducedMotion;
      const flicker = still ? 1 : 1 + Math.sin(time * 2.1) * 0.05 + Math.sin(time * 5.7) * 0.025; // in step with the lantern
      const pool = (x, y, z, rx, ry, color) => {
        gl.uniform3f(l.uAt, x, y, z); gl.uniform3f(l.uRight, rx, 0, 0); gl.uniform3f(l.uUp, 0, ry, 0);
        gl.uniform4fv(l.uColor, color);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      };
      const softly = (paint) => {
        gl.useProgram(soft);
        gl.bindBuffer(gl.ARRAY_BUFFER, renderer.shadowVbo);
        gl.enableVertexAttribArray(l.aPos);
        gl.vertexAttribPointer(l.aPos, 2, gl.FLOAT, false, 0, 0);
        gl.uniformMatrix4fv(l.uViewProj, false, renderer.viewProj);
        gl.depthMask(false);
        paint();
        gl.depthMask(true);
        gl.disableVertexAttribArray(l.aPos);
      };
      softly(() => {
        pool(open.x, open.y, 0.004, 2.3, 1.75, [0, 0, 0, 0.6]);
        pool(stack.x, stack.y, 0.004, 1.65, 1.35, [0, 0, 0, 0.6]);
      });
      gl.useProgram(solid);
      gl.uniformMatrix4fv(s.uViewProj, false, renderer.viewProj);
      gl.uniform3fv(s.uEye, renderer.eyePos);
      gl.uniform3f(s.uLamp, spot.x, spot.y, 2.1);
      gl.uniform1f(s.uLit, flicker);
      gl.uniform1i(s.uTex, 0);
      gl.activeTexture(gl.TEXTURE0);
      for (const m of meshes) {
        gl.bindTexture(gl.TEXTURE_2D, m.texture);
        gl.uniform1f(s.uPaper, m.paper);
        gl.bindBuffer(gl.ARRAY_BUFFER, m.vbo);
        for (const [loc, off, size] of [[s.aPos, 0, 3], [s.aNormal, 12, 3], [s.aUv, 24, 2]]) { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 32, off); }
        gl.drawArrays(gl.TRIANGLES, 0, m.count);
      }
      gl.disableVertexAttribArray(s.aPos); gl.disableVertexAttribArray(s.aNormal); gl.disableVertexAttribArray(s.aUv);
      // a faint light of its own lifting off the open pages
      softly(() => {
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
        const swell = still ? 1 : 0.8 + 0.2 * Math.sin(time * 1.3);
        pool(open.x, open.y, 0.45, 1.2, 0.9, [0.55, 0.5, 0.95, 0.16 * swell]);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      });
      gl.useProgram(renderer.cardProg);
    },
  };
}
