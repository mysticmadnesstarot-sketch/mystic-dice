// Changing the altar mat: the old one comes apart into wisps of its own color and drifts off, and the new one is there
// underneath. With nothing to replace, the mat gathers out of the same wisps instead.
export const DISSOLVE_MS = 1500;
export const TAIL = 0.62; // how long the last wisps hang on, as a share of the dissolve
const WIND = [0.55, 0.835]; // across the table: up and a little to the right
const COUNT = 3400;

/** Where along the dissolve each bit of cloth goes, 0 first and 1 last. The same sums as DISSOLVE_GLSL, so a wisp leaves the spot that is going. */
export function goesAt(u, v) {
  const s = Math.sin, wx = (s(v * 7.1 + 1.3) + s(u * 4.3 + 2.1)) * 0.09, wy = (s(u * 6.3 + 0.7) + s(v * 5.1 + 4.2)) * 0.09;
  const x = u + wx, y = v + wy;
  const n = 0.5 + 0.5 * (s(x * 11.3 + y * 4.1) * s(y * 12.7 - x * 3.3 + 1.9) * 0.58 + s(x * 27.1 - y * 9.7 + wx * 20) * s(y * 25.3 + x * 13.1) * 0.28 + s(x * 63 + wy * 30) * s(y * 58 + wx * 30) * 0.14);
  const along = ((u - 0.5) * -0.2015 + (v - 0.5) * -0.979) / 1.18 + 0.5;
  return Math.min(1, Math.max(0, n * 0.52 + along * 0.48));
}

/** Goes at the end of the card shader. uDissolve is 0 for everything except a mat on its way in or out. */
export const DISSOLVE_GLSL = `
    if (uDissolve > 0.0) {
      vec2 w = vec2(sin(vUv.y * 7.1 + 1.3) + sin(vUv.x * 4.3 + 2.1), sin(vUv.x * 6.3 + 0.7) + sin(vUv.y * 5.1 + 4.2)) * 0.09;
      vec2 q = vUv + w;
      float n = 0.5 + 0.5 * (sin(q.x * 11.3 + q.y * 4.1) * sin(q.y * 12.7 - q.x * 3.3 + 1.9) * 0.58 + sin(q.x * 27.1 - q.y * 9.7 + w.x * 20.0) * sin(q.y * 25.3 + q.x * 13.1) * 0.28 + sin(q.x * 63.0 + w.y * 30.0) * sin(q.y * 58.0 + w.x * 30.0) * 0.14);
      float along = dot(vUv - 0.5, vec2(-0.2015, -0.979)) / 1.18 + 0.5;
      float left = clamp(n * 0.52 + along * 0.48, 0.0, 1.0) - (uDissolve * 1.12 - 0.06);
      gl_FragColor.a *= smoothstep(0.0, 0.085, left);
      gl_FragColor.rgb = mix(gl_FragColor.rgb * 1.22 + 0.035, gl_FragColor.rgb, smoothstep(0.03, 0.17, left)); // the edge catches the light as it goes
    }
`;

const VERT = `
  attribute vec4 aFrom; // u, v, when it goes, a random number
  attribute vec2 aWay;  // another random number, and where in its turn it starts
  uniform mat4 uViewProj;
  uniform vec4 uPlace;  // x, y, side, turn
  uniform float uT, uPx;
  varying vec2 vUv;
  varying vec3 vLook; // angle, strength, seed
  vec3 at(float age) {
    vec2 l = vec2(aFrom.x - 0.5, 0.5 - aFrom.y) * uPlace.z;
    float c = cos(uPlace.w), s = sin(uPlace.w);
    vec2 p = uPlace.xy + vec2(l.x * c - l.y * s, l.x * s + l.y * c);
    float go = age * (0.35 + 0.65 * age);
    p += vec2(${WIND[0]}, ${WIND[1]}) * go * (0.7 + 1.5 * aWay.x);
    p += vec2(sin(aWay.y + age * 4.6), cos(aWay.y * 1.7 + age * 3.7)) * 0.3 * age;
    return vec3(p, 0.02 + go * (0.35 + 1.15 * aFrom.w));
  }
  void main() {
    float age = (uT - (aFrom.z * 0.893 + 0.02)) / (${TAIL.toFixed(2)} * (0.55 + 0.45 * aWay.x));
    if (age <= 0.0 || age >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; return; }
    vec4 p = uViewProj * vec4(at(age), 1.0), n = uViewProj * vec4(at(age + 0.05), 1.0);
    vec2 d = n.xy / n.w - p.xy / p.w;
    gl_Position = p;
    gl_PointSize = min(uPx * (0.2 + 0.62 * aFrom.w * aFrom.w) * (0.6 + age * 1.5) / p.w, 200.0);
    vUv = aFrom.xy;
    vLook = vec3(atan(d.y, d.x), smoothstep(0.0, 0.14, age) * (1.0 - age) * (1.0 - age * 0.5), aWay.y);
  }
`;
const FRAG = `
  precision mediump float;
  uniform sampler2D uTex;
  varying vec2 vUv;
  varying vec3 vLook;
  void main() {
    vec2 c = gl_PointCoord - 0.5; c.y = -c.y;
    float a = cos(vLook.x), b = sin(vLook.x);
    c = vec2(c.x * a + c.y * b, -c.x * b + c.y * a);
    c.y += sin(c.x * 6.0 + vLook.z) * 0.085 + sin(c.x * 13.0 + vLook.z * 2.3) * 0.025; // a curl of smoke, not a dash
    float thin = exp(-c.y * c.y * 620.0) * exp(-c.x * c.x * 13.0) * smoothstep(0.5, 0.36, length(c));
    vec4 cloth = texture2D(uTex, vUv);
    gl_FragColor = vec4(cloth.rgb * 1.25 + 0.09, thin * vLook.y * cloth.a * 0.72);
  }
`;

export class MatWisps {
  constructor(gl, link) {
    this.gl = gl; this.prog = link(gl, VERT, FRAG);
    this.loc = Object.fromEntries(['uViewProj', 'uPlace', 'uT', 'uPx', 'uTex'].map((n) => [n, gl.getUniformLocation(this.prog, n)]));
    this.aFrom = gl.getAttribLocation(this.prog, 'aFrom'); this.aWay = gl.getAttribLocation(this.prog, 'aWay');
    const v = new Float32Array(COUNT * 6);
    for (let i = 0; i < COUNT; i++) { const a = Math.random(), b = Math.random(); v.set([a, b, goesAt(a, b), Math.random(), Math.random(), Math.random() * 6.283], i * 6); }
    this.buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
  }
  /** t: 0 when the mat starts to go, 1 when the last of it has gone, a little past 1 while the wisps thin out. */
  draw(tex, viewProj, x, y, side, turn, t, px) {
    const { gl, loc } = this;
    gl.useProgram(this.prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.enableVertexAttribArray(this.aFrom); gl.vertexAttribPointer(this.aFrom, 4, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(this.aWay); gl.vertexAttribPointer(this.aWay, 2, gl.FLOAT, false, 24, 16);
    gl.uniformMatrix4fv(loc.uViewProj, false, viewProj);
    gl.uniform4f(loc.uPlace, x, y, side, turn); gl.uniform1f(loc.uT, t); gl.uniform1f(loc.uPx, px); gl.uniform1i(loc.uTex, 0);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.drawArrays(gl.POINTS, 0, COUNT);
  }
}
