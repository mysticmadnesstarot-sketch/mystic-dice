// The Twelve Nights censer as a real object on the cloth: a turned brass bowl of ash, live charcoal,
// beads of resin, and smoke that rises and curls the way it does off a snuffed wick.
// 1 drawing unit is about 1mm. Original MMTC model.
import { lathe } from './candle-prop.js?v=7';
const U = 0.0145;
export const CENSER = { r: 54 * U, h: 52 * U };

const BODY_VERT = `
  attribute vec3 aPos;
  attribute vec3 aNormal;
  attribute vec2 aUv;
  uniform mat4 uViewProj;
  uniform vec3 uAt;
  uniform float uSize, uRough;
  uniform mediump float uSeed;
  varying vec3 vN, vPos, vLocal;
  void main() {
    vN = aNormal; vLocal = aPos / 0.0145;
    // lumps for charcoal and resin: the same corner always moves the same way, so the skin stays closed
    float lump = sin(dot(aPos, vec3(23.0, 31.0, 17.0)) + uSeed * 4.0) * sin(dot(aPos, vec3(-29.0, 19.0, 41.0)) + uSeed * 7.0);
    vPos = uAt + aPos * uSize * (1.0 + uRough * lump);
    gl_Position = uViewProj * vec4(vPos, 1.0);
  }`;
const BODY_FRAG = `
  #ifdef GL_FRAGMENT_PRECISION_HIGH
  precision highp float;
  #else
  precision mediump float;
  #endif
  uniform vec3 uEye;
  uniform float uKind, uTime;
  uniform mediump float uSeed; // 0 brass, 1 ash, 2 charcoal, 3 resin
  varying vec3 vN, vPos, vLocal;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  void main() {
    vec3 N = normalize(vN), V = normalize(uEye - vPos);
    if (dot(N, V) < 0.0) N = -N;
    vec3 K = normalize(vec3(-0.55, -0.45, 0.70)), F = normalize(vec3(0.75, 0.30, 0.45));
    float nk = max(dot(N, K), 0.0), nf = max(dot(N, F), 0.0);
    float breath = 0.75 + 0.25 * sin(uTime * 1.7 + uSeed * 5.0) * sin(uTime * 0.9 + uSeed);
    vec3 col;
    if (uKind < 0.5) { // aged brass: a dim room in the reflection, two warm highlights, a worked band
      vec3 R = reflect(-V, N);
      float room = 0.30 + 0.38 * smoothstep(-0.2, 0.9, R.z) + 0.20 * smoothstep(0.35, 0.9, sin(R.x * 5.0 + R.y * 3.0) * 0.5 + 0.5);
      col = vec3(0.56, 0.40, 0.18) * room * (0.55 + 0.55 * nk + 0.2 * nf);
      col += pow(max(dot(N, normalize(K + V)), 0.0), 60.0) * vec3(1.0, 0.90, 0.66);
      col += pow(max(dot(N, normalize(F + V)), 0.0), 22.0) * vec3(0.40, 0.28, 0.12);
      float a = atan(vLocal.y, vLocal.x), r = length(vLocal.xy);
      float band = step(30.0, vLocal.z) * step(vLocal.z, 40.0) * step(40.0, r);
      float mark = smoothstep(0.55, 0.9, sin(a * 24.0) * sin((vLocal.z - 30.0) * 0.314));
      float lines = (1.0 - smoothstep(0.0, 0.9, abs(vLocal.z - 29.0))) + (1.0 - smoothstep(0.0, 0.9, abs(vLocal.z - 41.0)));
      col *= 1.0 - 0.45 * band * mark - 0.4 * clamp(lines, 0.0, 1.0) * step(38.0, r);
      col *= 0.9 + 0.12 * noise(vLocal.xy * 0.22 + vLocal.z * 0.3);
    } else if (uKind < 1.5) { // pale ash, warmed in the middle
      float g = noise(vLocal.xy * 0.55) * 0.6 + noise(vLocal.xy * 0.17) * 0.4;
      col = vec3(0.36, 0.33, 0.30) * (0.55 + 0.75 * g) * (0.6 + 0.5 * nk);
      col += vec3(0.55, 0.20, 0.04) * (1.0 - smoothstep(6.0, 26.0, length(vLocal.xy))) * 0.6 * breath;
    } else if (uKind < 2.5) { // charcoal: black, frosted with ash, red where it is still burning
      float c = noise(vLocal.xy * 0.5 + uSeed * 9.0 + vLocal.z * 0.35);
      float hot = smoothstep(0.52, 0.86, noise(vLocal.xy * 0.23 + uSeed * 3.0 + uTime * 0.06));
      float crack = 1.0 - smoothstep(0.0, 0.09, abs(c - 0.5));
      col = vec3(0.050, 0.040, 0.038) * (0.6 + 1.1 * nk) + vec3(0.22, 0.20, 0.19) * smoothstep(0.62, 0.86, c) * (0.4 + nk);
      col += (crack * 0.9 + hot * 0.55) * hot * breath * vec3(1.0, 0.34, 0.05);
    } else { // frankincense: dull, waxy, honey coloured
      float g = noise(vLocal.xy * 0.8 + uSeed * 3.0);
      col = mix(vec3(0.62, 0.42, 0.19), vec3(0.80, 0.66, 0.40), g) * (0.34 + 0.62 * nk + 0.18 * nf);
      col += pow(max(dot(N, normalize(K + V)), 0.0), 18.0) * 0.18 + vec3(0.09, 0.035, 0.0) * breath;
    }
    gl_FragColor = vec4(col, 1.0);
  }`;

// Soft shadow under the foot and the glow of the coals.
const FLAT_VERT = `
  attribute vec2 aPos;
  uniform mat4 uViewProj;
  uniform vec3 uBase, uRight, uUp;
  varying vec2 vLocal;
  void main() {
    vLocal = aPos / 0.65;
    gl_Position = uViewProj * vec4(uBase + uRight * vLocal.x + uUp * vLocal.y, 1.0);
  }`;
const FLAT_FRAG = `
  precision mediump float;
  uniform vec4 uColor;
  varying vec2 vLocal;
  void main() {
    float a = 1.0 - smoothstep(0.2, 1.0, length(vLocal));
    gl_FragColor = vec4(uColor.rgb, uColor.a * a);
  }`;

// One strand of smoke: a narrow thread at the coal that sways wider, curls and thins away as it
// climbs off the top of the screen. The curls are measured in height, so they keep their size however far it goes.
const SMOKE_VERT = `
  attribute vec2 aAt; // x: 0 at the coal, 1 above the screen; y: -1 or 1 across the strand
  uniform mat4 uViewProj;
  uniform vec3 uBase, uRight, uUp;
  uniform mediump float uTime, uSeed;
  uniform float uTall;
  varying vec2 vAt;
  varying float vH;
  void main() {
    float h = aAt.x * uTall;
    float reach = min(h * 0.13, 0.62);
    float bend = reach * (0.75 * sin(h * 1.7 - uTime * 1.25 + uSeed * 2.1) + 0.35 * sin(h * 3.6 - uTime * 2.2 + uSeed * 5.3))
      + min(h * 0.07, 0.8) * sin(h * 0.33 - uTime * 0.31 + uSeed);
    float wide = 0.05 + min(h * 0.085, 0.52);
    float curl = min(h * 0.04, 0.12) * cos(h * 4.6 - uTime * 2.4 + uSeed * 3.0);
    vec3 p = uBase + uUp * (h + curl) + uRight * (bend + aAt.y * wide);
    vAt = aAt; vH = h;
    gl_Position = uViewProj * vec4(p, 1.0);
  }`;
const SMOKE_FRAG = `
  precision mediump float;
  uniform float uTime, uSeed, uAlpha, uRisen;
  varying vec2 vAt;
  varying float vH;
  void main() {
    float s = vAt.y, k = clamp(vH / 4.0, 0.0, 1.0);
    float a1 = 0.42 * sin(vH * 3.0 - uTime * 2.0 + uSeed), a2 = -0.5 * sin(vH * 2.2 - uTime * 1.5 + uSeed * 2.0);
    float thread = exp(-pow((s - a1 * k) * mix(3.2, 6.0, k), 2.0)) + 0.7 * exp(-pow((s - a2 * k) * mix(4.0, 7.0, k), 2.0));
    float haze = (1.0 - s * s) * 0.20 * k;
    float wisp = 0.72 + 0.28 * sin(vH * 6.5 - uTime * 3.1 + s * 3.0 + uSeed);
    float fade = smoothstep(0.0, 0.22, vH) * (1.0 - 0.55 * smoothstep(0.1, 1.0, vAt.x));
    float a = (thread * wisp + haze) * fade * (1.0 - smoothstep(uRisen - 1.2, uRisen, vH)) * (1.0 - smoothstep(0.75, 1.0, abs(s))) * uAlpha;
    gl_FragColor = vec4(mix(vec3(0.80, 0.79, 0.80), vec3(0.97, 0.95, 0.92), k), clamp(a, 0.0, 0.85));
  }`;

const BOWL = [[0,0],[27,0],[30,2],[29,5],[21,7],[14,11],[13,14],[17,17],[31,21],[43,29],[49,39],[50,45],[53,46],[55,49],[54,52],[50,52],[47,50],[45,45],[43,40]];
const ASH = [[46,43],[34,45],[20,47],[8,48.5],[0,49]];
const COAL = [[0,0],[10,1],[11,4],[9,8],[5,10],[0,10.5]];
const BEAD = [[0,0],[3.6,0.6],[4.2,2.8],[2.8,5],[0,5.6]];
// [x, y, height, size, turn] for each lump lying on the ash
const COALS = [[-9,-4,45,1.15,1], [10,-6,45,1.0,2], [1,10,45,1.05,3], [17,9,43.5,0.7,4], [-18,11,43.5,0.65,5]];
const BEADS = [[-6,-4,55.5,0.85], [5,-7,54,0.65], [2,6,55,0.75], [-1,-1,53.5,0.6], [-25,-13,44,0.8], [22,-17,43.5,0.62], [27,3,43,0.55]];
const STEPS = 200;

export function createCenserProp(renderer) {
  const gl = renderer.gl;
  const compile = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const program = (vs, fs, attributes, uniforms) => {
    const p = gl.createProgram();
    gl.attachShader(p, compile(gl.VERTEX_SHADER, vs));
    gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.warn('censer shader', gl.getProgramInfoLog(p));
    const at = { p };
    for (const n of attributes) at[n] = gl.getAttribLocation(p, n);
    for (const n of uniforms) at[n] = gl.getUniformLocation(p, n);
    return at;
  };
  const body = program(BODY_VERT, BODY_FRAG, ['aPos', 'aNormal', 'aUv'], ['uViewProj', 'uAt', 'uEye', 'uSize', 'uRough', 'uKind', 'uTime', 'uSeed']);
  const flat = program(FLAT_VERT, FLAT_FRAG, ['aPos'], ['uViewProj', 'uBase', 'uRight', 'uUp', 'uColor']);
  const smoke = program(SMOKE_VERT, SMOKE_FRAG, ['aAt'], ['uViewProj', 'uBase', 'uRight', 'uUp', 'uTime', 'uSeed', 'uTall', 'uAlpha', 'uRisen']);
  const buffer = (data) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW); return b; };
  const mesh = (profile) => { const data = lathe(profile, 0, 60, false); return { vbo: buffer(data), count: data.length / 8 }; };
  const bowl = mesh(BOWL), ash = mesh(ASH), coal = mesh(COAL), bead = mesh(BEAD);
  const strip = buffer(Array.from({ length: STEPS + 1 }, (_, i) => [i / STEPS, -1, i / STEPS, 1]).flat());

  // Attribute slots are shared with the card program, so each draw says what it needs and no more.
  const drawMesh = (m) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, m.vbo);
    for (const [name, size, off] of [['aPos', 3, 0], ['aNormal', 3, 12], ['aUv', 2, 24]]) {
      if (body[name] < 0) continue;
      gl.enableVertexAttribArray(body[name]);
      gl.vertexAttribPointer(body[name], size, gl.FLOAT, false, 32, off);
    }
    gl.drawArrays(gl.TRIANGLES, 0, m.count);
  };
  const disc = (base, r, color) => {
    gl.uniform3fv(flat.uBase, base); gl.uniform3f(flat.uRight, r, 0, 0); gl.uniform3f(flat.uUp, 0, r, 0);
    gl.uniform4fv(flat.uColor, color);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  };
  const useFlat = () => {
    gl.useProgram(flat.p);
    gl.bindBuffer(gl.ARRAY_BUFFER, renderer.shadowVbo);
    gl.enableVertexAttribArray(flat.aPos);
    gl.vertexAttribPointer(flat.aPos, 2, gl.FLOAT, false, 0, 0);
    gl.uniformMatrix4fv(flat.uViewProj, false, renderer.viewProj);
    gl.depthMask(false);
  };

  return {
    // The solid censer, drawn right after the cloth. Leaves the card program current.
    drawBody(c, time) {
      useFlat();
      disc([c.x + 0.1, c.y - 0.08, 0.004], CENSER.r * 1.35, [0, 0, 0, 0.55]);
      gl.depthMask(true);
      gl.useProgram(body.p);
      gl.uniformMatrix4fv(body.uViewProj, false, renderer.viewProj);
      gl.uniform3fv(body.uEye, renderer.eyePos);
      gl.uniform1f(body.uTime, time);
      const put = (m, kind, x = 0, y = 0, z = 0, size = 1, seed = 0) => {
        gl.uniform1f(body.uRough, kind < 2 ? 0 : kind === 2 ? 0.24 : 0.24); gl.uniform1f(body.uKind, kind); gl.uniform1f(body.uSize, size); gl.uniform1f(body.uSeed, seed);
        gl.uniform3f(body.uAt, c.x + x * U, c.y + y * U, z * U);
        drawMesh(m);
      };
      put(bowl, 0); put(ash, 1);
      for (const [x, y, z, size, seed] of COALS) put(coal, 2, x, y, z, size, seed);
      BEADS.forEach(([x, y, z, size], i) => put(bead, 3, x, y, z, size, i));
      gl.useProgram(renderer.cardProg);
    },
    // Glow and smoke, drawn last so they lie over everything behind them.
    drawSmoke(c, time) {
      const e = renderer.eyePos, t = renderer.lookTarget;
      let fx = t[0] - e[0], fy = t[1] - e[1], fz = t[2] - e[2];
      const n = Math.hypot(fx, fy, fz); fx /= n; fy /= n; fz /= n;
      const up = [-fx * fz, -fy * fz, 1 - fz * fz];
      const un = Math.hypot(...up); up.forEach((v, i) => { up[i] = v / un; });
      const right = [fy * up[2] - fz * up[1], fz * up[0] - fx * up[2], fx * up[1] - fy * up[0]];
      useFlat();
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      disc([c.x, c.y, 55 * U], CENSER.r * 0.8, [1, 0.45, 0.12, 0.16 + 0.04 * Math.sin(time * 1.7)]);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(smoke.p);
      gl.bindBuffer(gl.ARRAY_BUFFER, strip);
      gl.enableVertexAttribArray(smoke.aAt);
      gl.vertexAttribPointer(smoke.aAt, 2, gl.FLOAT, false, 0, 0);
      gl.uniformMatrix4fv(smoke.uViewProj, false, renderer.viewProj);
      gl.uniform3fv(smoke.uRight, right); gl.uniform3fv(smoke.uUp, up);
      // how far up the world a strand has to go to leave the screen from where it starts
      const screenY = (p) => {
        const m = renderer.viewProj, at = (r) => m[r] * p[0] + m[4 + r] * p[1] + m[8 + r] * p[2] + m[12 + r];
        return at(1) / at(3);
      };
      for (const [x, y, z, seed, alpha] of [[-7, -3, 58, 0.4, 0.8], [8, -5, 55, 2.6, 0.6], [2, 9, 56, 4.4, 0.46]]) {
        const base = [c.x + x * U, c.y + y * U, z * U];
        const from = screenY(base), rise = screenY(base.map((v, i) => v + up[i])) - from;
        gl.uniform3fv(smoke.uBase, base);
        gl.uniform1f(smoke.uTall, Math.max(3, Math.min(40, (1.2 - from) / Math.max(rise, 0.001)))); gl.uniform1f(smoke.uSeed, seed); gl.uniform1f(smoke.uAlpha, alpha);
        gl.uniform1f(smoke.uTime, time);
        // freshly set down, it climbs from the coals instead of already filling the room
        c.lit ??= time;
        gl.uniform1f(smoke.uRisen, Math.max(0, time - c.lit) * 0.9);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, (STEPS + 1) * 2);
      }
      gl.depthMask(true);
      gl.useProgram(renderer.cardProg);
    },
  };
}
