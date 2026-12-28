// The lantern out past the edge of the table: where the table's warm light comes from, and where the crow sleeps.

const VERT = `
  attribute vec3 aPos, aNormal;
  attribute vec2 aUv;
  varying vec2 vUv;
  uniform mat4 uViewProj;
  uniform vec3 uAt;
  varying vec3 vN, vPos;
  void main() { vUv = aUv; vN = aNormal; vPos = uAt + aPos; gl_Position = uViewProj * vec4(vPos, 1.0); }`;
const FRAG = `
  precision mediump float;
  uniform vec3 uEye;
  uniform float uKind, uFlame; // kind: 0 plain metal, 1 lattice pane, 2 pierced metal
  varying vec3 vN, vPos;
  varying vec2 vUv;
  void main() {
    vec3 N = normalize(vN), V = normalize(uEye - vPos);
    if (dot(N, V) < 0.0) N = -N;
    vec3 K = normalize(vec3(-0.5, -0.6, 0.6));
    float sp = pow(max(dot(N, normalize(K + V)), 0.0), 18.0);
    vec3 metal = vec3(0.055, 0.042, 0.027) + max(dot(N, K), 0.0) * vec3(0.17, 0.115, 0.05) + sp * vec3(0.7, 0.5, 0.25);
    float u = vUv.x, v = vUv.y, x = abs(u - 0.5);
    float lit = 0.0;
    if (uKind > 1.5) { // a row of little pointed openings
      float cx = abs(fract(u * 3.0) - 0.5);
      lit = step(cx * 1.6 + abs(v - 0.45) * 1.25, 0.42);
    } else if (uKind > 0.5) {
      // a tall window with a pointed arch
      float top = 0.74 - pow(x / 0.34, 1.25) * 0.2;
      lit = step(x, 0.34) * step(0.09, v) * step(v, top);
      // crossed lattice above the arch and along the sill
      float d = min(abs(fract((u * 1.0 + v * 2.2) * 4.0) - 0.5), abs(fract((u * 1.0 - v * 2.2) * 4.0) - 0.5));
      float open = step(0.17, d) * step(x, 0.39);
      if (v > top + 0.035 && v < 0.93) lit = open;
      if (v > 0.09 && v < 0.23 - 0.07 * abs(sin(u * 18.85))) lit = open;
      // one thin glazing bar down the middle
      if (v < 0.6 && x < 0.014) lit = 0.0;
    }
    if (lit > 0.5) { // warm glass, hottest where the flame stands behind it
      float face = pow(max(dot(N, V), 0.0), 1.5);
      float heat = max(0.0, 1.0 - length(vec2((u - 0.5) * 1.7, (v - 0.36) * 1.5)) * 1.35) * uFlame;
      vec3 c = mix(vec3(0.66, 0.27, 0.05), vec3(1.0, 0.66, 0.2), face * 0.8);
      gl_FragColor = vec4(mix(c, vec3(1.0, 0.97, 0.8), heat), 1.0);
      return;
    }
    // a bright worked edge round each pane
    if (uKind > 0.5 && uKind < 1.5 && (x > 0.455 || v < 0.035 || v > 0.965)) metal *= 1.6;
    gl_FragColor = vec4(metal, 1.0);
  }`;
const GLOW_VERT = `
  attribute vec2 aPos;
  uniform mat4 uViewProj;
  uniform vec3 uAt, uRight, uUp;
  varying vec2 vLocal;
  void main() { vLocal = aPos / 0.65; gl_Position = uViewProj * vec4(uAt + uRight * vLocal.x + uUp * vLocal.y, 1.0); }`;
const GLOW_FRAG = `
  precision mediump float;
  uniform float uAlpha;
  varying vec2 vLocal;
  void main() {
    float f = max(0.0, 1.0 - length(vLocal));
    gl_FragColor = vec4(1.0, 0.6, 0.24, f * f * uAlpha);
  }`;

const U = 0.0145; // 1 unit about 1mm
const SIDES = 6;
const PLINTH = [[0, 0], [86, 0], [88, 8], [74, 14], [70, 28], [80, 32], [80, 40], [62, 42]];
const PANES = [[62, 42], [62, 238]];
const CORNICE = [[62, 238], [72, 241], [73, 249], [58, 252]];
const VENTS = [[58, 252], [55, 270]];
const DOME = [[55, 270], [59, 273], [52, 286], [39, 297], [26, 304], [18, 307]];
const CHIMNEY = [[16, 307], [16, 324]];
const CROWN = [[16, 324], [26, 327], [24, 332], [10, 338], [6, 344], [11, 351], [11, 356], [5, 362], [0, 364]];

// [radius, height] pairs swept round as flat facets; u runs across each facet, v up the whole piece
function facets(profile, sides = SIDES, out = [], cx = 0, cy = 0) {
  const h0 = profile[0][1], h1 = profile[profile.length - 1][1];
  for (let i = 1; i < profile.length; i++) for (let j = 0; j < sides; j++) {
    const [r0, z0] = profile[i - 1], [r1, z1] = profile[i];
    const t0 = ((j - 0.5) / sides) * Math.PI * 2, t1 = ((j + 0.5) / sides) * Math.PI * 2, tm = (t0 + t1) / 2;
    const dr = r1 - r0, dz = z1 - z0, len = Math.hypot(dr, dz) || 1, nr = dz / len, nz = -dr / len;
    const n = [nr * Math.sin(tm), -nr * Math.cos(tm), nz];
    const p = (r, z, t, u) => [cx + r * Math.sin(t) * U, cy - r * Math.cos(t) * U, z * U, ...n, u, h1 === h0 ? 0 : (z - h0) / (h1 - h0)];
    const a = p(r0, z0, t0, 0), b = p(r0, z0, t1, 1), c = p(r1, z1, t1, 1), d = p(r1, z1, t0, 0);
    out.push(...a, ...b, ...c, ...a, ...c, ...d);
  }
  return out;
}

// the carrying ring, standing upright at the very top
function ring(out = [], R = 28, r = 4, z = 390) {
  const at = (i, j) => {
    const a = (i / 28) * Math.PI * 2, b = (j / 6) * Math.PI * 2, q = R + r * Math.cos(b);
    return [q * Math.cos(a) * U, r * Math.sin(b) * U, (z + q * Math.sin(a)) * U, Math.cos(b) * Math.cos(a), Math.sin(b), Math.cos(b) * Math.sin(a), 0, 0];
  };
  for (let i = 0; i < 28; i++) for (let j = 0; j < 6; j++) {
    const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1);
    out.push(...a, ...b, ...c, ...a, ...c, ...d);
  }
  return out;
}

export function createLanternProp(renderer) {
  const gl = renderer.gl;
  const program = (v, f) => {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); }
    gl.linkProgram(p);
    return p;
  };
  const solid = program(VERT, FRAG), light = program(GLOW_VERT, GLOW_FRAG);
  const at = (p, names) => Object.fromEntries(names.map((n) => [n, n[0] === 'a' ? gl.getAttribLocation(p, n) : gl.getUniformLocation(p, n)]));
  const s = at(solid, ['aPos', 'aNormal', 'aUv', 'uViewProj', 'uAt', 'uEye', 'uKind', 'uFlame']);
  const l = at(light, ['aPos', 'uViewProj', 'uAt', 'uRight', 'uUp', 'uAlpha']);
  const mesh = (data) => { const vbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW); return { vbo, count: data.length / 8 }; };
  // turned columns at the six corners, each with a little knop on the cornice above it
  const trim = [];
  for (let k = 0; k < SIDES; k++) {
    const t = ((k + 0.5) / SIDES) * Math.PI * 2, cx = Math.sin(t) * U, cy = -Math.cos(t) * U;
    facets([[5, 40], [5, 238]], 6, trim, cx * 63, cy * 63);
    facets([[0, 249], [6, 252], [3, 258], [5, 263], [0, 270]], 6, trim, cx * 69, cy * 69);
    facets([[9, 0], [7, -1]], 6, trim, cx * 84, cy * 84);
  }
  const metal = [mesh(facets(PLINTH)), mesh(facets(CORNICE)), mesh(facets(DOME)), mesh(facets(CROWN, 12)), mesh(trim), mesh(ring())];
  const panes = mesh(facets(PANES));
  const pierced = [mesh(facets(VENTS)), mesh(facets(CHIMNEY))];
  const draw = (m) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, m.vbo);
    for (const [loc, off, size] of [[s.aPos, 0, 3], [s.aNormal, 12, 3], [s.aUv, 24, 2]]) { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 32, off); }
    gl.drawArrays(gl.TRIANGLES, 0, m.count);
  };
  // Its light reaches the view before the lantern itself does, so it comes up slowly instead of popping in
  let born = null;
  return {
    draw(spot, time) {
      const still = renderer.sim.reducedMotion;
      const breathe = still ? 1 : 1 + Math.sin(time * 2.1) * 0.05 + Math.sin(time * 5.7) * 0.025;
      born ??= time;
      const t = still ? 1 : Math.min(1, Math.max(0, (time - born) / 3.5)), rise = t * t * (3 - 2 * t);
      gl.useProgram(solid);
      gl.uniformMatrix4fv(s.uViewProj, false, renderer.viewProj);
      gl.uniform3f(s.uAt, spot.x, spot.y, 0);
      gl.uniform3fv(s.uEye, renderer.eyePos);
      gl.uniform1f(s.uFlame, breathe);
      gl.uniform1f(s.uKind, 0); metal.forEach(draw);
      gl.uniform1f(s.uKind, 1); draw(panes);
      gl.uniform1f(s.uKind, 2); pierced.forEach(draw);
      gl.disableVertexAttribArray(s.aPos); gl.disableVertexAttribArray(s.aNormal); gl.disableVertexAttribArray(s.aUv);
      gl.useProgram(light);
      gl.bindBuffer(gl.ARRAY_BUFFER, renderer.shadowVbo);
      gl.enableVertexAttribArray(l.aPos);
      gl.vertexAttribPointer(l.aPos, 2, gl.FLOAT, false, 0, 0);
      gl.uniformMatrix4fv(l.uViewProj, false, renderer.viewProj);
      gl.depthMask(false);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      const pool = (z, r, alpha) => {
        gl.uniform3f(l.uAt, spot.x, spot.y, z);
        gl.uniform3f(l.uRight, r, 0, 0); gl.uniform3f(l.uUp, 0, r, 0);
        gl.uniform1f(l.uAlpha, alpha * breathe * rise);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      };
      pool(0.006, 22, 0.4); // the long spill across the cloth: the everyday view's warm light comes from out here
      pool(0.008, 9, 0.1);
      pool(0.012, 3.4, 0.22);
      pool(2.1, 2.3, 0.45);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(true);
      gl.disableVertexAttribArray(l.aPos);
      gl.useProgram(renderer.cardProg);
    },
  };
}
