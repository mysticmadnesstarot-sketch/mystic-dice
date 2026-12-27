// The lantern out past the edge of the table: where the table's warm light comes from, and where the crow sleeps.
import { lathe } from './candle-prop.js?v=7';

const VERT = `
  attribute vec3 aPos, aNormal;
  uniform mat4 uViewProj;
  uniform vec3 uAt;
  varying vec3 vN, vPos;
  void main() { vN = aNormal; vPos = uAt + aPos; gl_Position = uViewProj * vec4(vPos, 1.0); }`;
const FRAG = `
  precision mediump float;
  uniform vec3 uEye;
  uniform float uGlass;
  varying vec3 vN, vPos;
  void main() {
    vec3 N = normalize(vN), V = normalize(uEye - vPos);
    if (dot(N, V) < 0.0) N = -N;
    if (uGlass > 0.5) { // lit from inside, brightest through the middle
      float c = pow(max(dot(N, V), 0.0), 2.0);
      gl_FragColor = vec4(mix(vec3(0.62, 0.27, 0.08), vec3(1.0, 0.86, 0.55), c), 0.92);
      return;
    }
    vec3 K = normalize(vec3(-0.5, -0.6, 0.6));
    float sp = pow(max(dot(N, normalize(K + V)), 0.0), 30.0);
    gl_FragColor = vec4(vec3(0.07, 0.065, 0.075) + max(dot(N, K), 0.0) * 0.12 + sp * vec3(0.7, 0.6, 0.45), 1.0);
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

// Turned profiles [radius, height], 1 unit about 1mm
const BASE = [[0, 0], [78, 0], [80, 10], [66, 20], [62, 34], [70, 40], [0, 40]];
const GLASS = [[46, 40], [58, 70], [64, 110], [62, 150], [50, 185], [40, 196]];
const CAP = [[40, 196], [72, 200], [70, 210], [46, 232], [24, 248], [22, 262], [30, 268], [12, 284], [0, 290]];
const RING = [[20, 292], [26, 304], [24, 318], [16, 322], [18, 310], [14, 298]];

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
  const s = at(solid, ['aPos', 'aNormal', 'uViewProj', 'uAt', 'uEye', 'uGlass']);
  const l = at(light, ['aPos', 'uViewProj', 'uAt', 'uRight', 'uUp', 'uAlpha']);
  const mesh = (data) => { const vbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW); return { vbo, count: data.length / 8 }; };
  // four thin posts holding the cap over the glass
  const posts = [];
  for (let k = 0; k < 4; k++) {
    const a = Math.PI / 4 + (k * Math.PI) / 2, cx = Math.cos(a) * 66 * 0.0145, cy = Math.sin(a) * 66 * 0.0145;
    for (const v of lathe([[4, 36], [4, 204]], 0, 1, false).reduce((rows, x, i) => { if (i % 8 === 0) rows.push([]); rows.at(-1).push(x); return rows; }, [])) posts.push(v[0] + cx, v[1] + cy, ...v.slice(2));
  }
  const frame = [mesh(lathe(BASE, 0, 1, false)), mesh(lathe(CAP, 0, 1, false)), mesh(lathe(RING, 0, 1, false)), mesh(posts)];
  const glass = mesh(lathe(GLASS, 0, 1, false));
  const draw = (m) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, m.vbo);
    for (const [loc, off] of [[s.aPos, 0], [s.aNormal, 12]]) { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 32, off); }
    gl.drawArrays(gl.TRIANGLES, 0, m.count);
  };
  return {
    draw(spot, time) {
      const still = renderer.sim.reducedMotion;
      const breathe = still ? 1 : 1 + Math.sin(time * 2.1) * 0.05 + Math.sin(time * 5.7) * 0.025;
      gl.useProgram(solid);
      gl.uniformMatrix4fv(s.uViewProj, false, renderer.viewProj);
      gl.uniform3f(s.uAt, spot.x, spot.y, 0);
      gl.uniform3fv(s.uEye, renderer.eyePos);
      gl.uniform1f(s.uGlass, 0); frame.forEach(draw);
      gl.uniform1f(s.uGlass, 1); draw(glass);
      gl.disableVertexAttribArray(s.aPos); gl.disableVertexAttribArray(s.aNormal);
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
        gl.uniform1f(l.uAlpha, alpha * breathe);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      };
      pool(0.006, 22, 0.4); // the long spill across the cloth: the everyday view's warm light comes from out here
      pool(0.008, 9, 0.1);
      pool(0.012, 3.4, 0.22);
      pool(1.7, 2.1, 0.5);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(true);
      gl.disableVertexAttribArray(l.aPos);
      gl.useProgram(renderer.cardProg);
    },
  };
}
