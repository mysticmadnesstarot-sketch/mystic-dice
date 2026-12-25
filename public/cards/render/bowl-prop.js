// The burning bowl for the Moon ritual: a small turned bowl of dark stoneware, lit like everything else on the cloth.
import { lathe } from './candle-prop.js?v=7';
const U = 0.0145;
export const BOWL = { r: 58 * U, h: 37 * U, floor: 10 * U, floorR: 30 * U };
const PROFILE = [[0,0],[27,0],[29,2],[28,5],[39,11],[50,21],[56,32],[58,37],[57,39.5],[54.5,39],[52,33],[45,22],[34,13.5],[20,10.5],[0,10]];
const VERT = `
  attribute vec3 aPos; attribute vec3 aNormal; attribute vec2 aUv;
  uniform mat4 uViewProj; uniform vec3 uAt;
  varying vec3 vN, vPos, vAt; varying vec2 vUv;
  void main() { vN = aNormal; vAt = aPos; vUv = aUv; vPos = uAt + aPos; gl_Position = uViewProj * vec4(vPos, 1.0); }`;
const FRAG = `
  precision mediump float;
  uniform vec3 uEye, uFlame; uniform float uLit, uAlpha, uEmber;
  varying vec3 vN, vPos, vAt; varying vec2 vUv;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  void main() {
    vec3 N = normalize(vN), V = normalize(uEye - vPos);
    if (dot(N, V) < 0.0) N = -N;
    vec3 K = normalize(vec3(-0.6, -0.65, 0.45));
    float speck = hash(floor(vAt.xy * 46.0) + floor(vAt.z * 40.0));
    vec3 clay = mix(vec3(0.185, 0.185, 0.205), vec3(0.255, 0.250, 0.258), 0.5 + 0.5 * sin(vAt.z * 95.0 + sin(vAt.x * 7.0)));
    clay += (speck > 0.93 ? 0.10 : speck < 0.08 ? -0.05 : 0.0);
    float rad = length(vAt.xy) / (58.0 * ${U}), up = vAt.z / (39.0 * ${U});
    float shade = mix(1.0, 0.52 + 0.48 * smoothstep(0.35, 1.0, up), step(10.0 * ${U}, vAt.z) * step(rad, 0.985) * step(0.0, N.z));
    float dif = 0.42 + 0.85 * clamp((dot(N, K) + 0.25) / 1.25, 0.0, 1.0);
    float sp = pow(max(dot(N, normalize(K + V)), 0.0), 26.0) * 0.30;
    float rim = smoothstep(0.93, 1.0, up) * 0.10;
    vec3 col = clay * dif * shade + sp * shade * vec3(0.95, 0.92, 0.88) + rim;
    vec3 toF = uFlame - vPos; float fd = length(toF);
    col += uLit * vec3(1.0, 0.60, 0.26) * max(dot(N, toF / fd), 0.0) * 0.9 / (1.0 + fd * fd * 0.35) * shade;
    col += uEmber * vec3(1.0, 0.36, 0.08) * (1.0 - smoothstep(0.1, 0.95, rad)) * step(0.0, N.z) * 0.55;
    gl_FragColor = vec4(col, uAlpha);
  }`;

export function createBowlProp(renderer) {
  const gl = renderer.gl, prog = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  const at = {}, data = new Float32Array(lathe(PROFILE, 0, 40, false)), vbo = gl.createBuffer();
  for (const n of ['aPos', 'aNormal', 'aUv']) at[n] = gl.getAttribLocation(prog, n);
  for (const n of ['uViewProj', 'uAt', 'uEye', 'uFlame', 'uLit', 'uAlpha', 'uEmber']) at[n] = gl.getUniformLocation(prog, n);
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  return (b, candle) => {
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    for (const [name, size, off] of [['aPos', 3, 0], ['aNormal', 3, 12], ['aUv', 2, 24]]) {
      if (at[name] < 0) continue;
      gl.enableVertexAttribArray(at[name]); gl.vertexAttribPointer(at[name], size, gl.FLOAT, false, 32, off);
    }
    gl.uniformMatrix4fv(at.uViewProj, false, renderer.viewProj);
    gl.uniform3f(at.uAt, b.x, b.y, b.lift || 0);
    gl.uniform3fv(at.uEye, renderer.eyePos);
    gl.uniform3f(at.uFlame, candle?.x ?? 0, candle?.y ?? 0, 3);
    gl.uniform1f(at.uLit, candle ? (candle.glow ?? (candle.lit ? 1 : 0)) : 0);
    gl.uniform1f(at.uAlpha, b.alpha); gl.uniform1f(at.uEmber, b.ember || 0);
    gl.drawArrays(gl.TRIANGLES, 0, data.length / 8);
    gl.useProgram(renderer.cardProg);
  };
}
