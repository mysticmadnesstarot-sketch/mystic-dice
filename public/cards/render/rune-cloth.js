// The white linen cloth the runes are cast on: soft-edged hand-loomed linen with outer shadow, stitched hem,
// directional fold shading, and warm candle response.
const PAD = 0.6;
const VERT = `attribute vec2 aPos;
uniform mat4 uViewProj; uniform vec3 uCenter; uniform vec2 uHalf; uniform float uScale;
varying vec2 vWorld; varying vec2 vHalf; varying vec2 vUv;
void main() {
  vec2 h = uHalf * uScale;
  vec2 local = aPos * (h + ${PAD.toFixed(2)});
  vWorld = local;
  vHalf = h;
  vUv = local / max(h, vec2(0.001));
  gl_Position = uViewProj * vec4(uCenter.xy + local, uCenter.z, 1.0);
}`;
const FRAG = `precision highp float;
uniform float uAlpha; uniform vec2 uCenterXY; uniform vec3 uCandle; uniform float uLit;
varying vec2 vWorld; varying vec2 vHalf; varying vec2 vUv;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
}
float linenHeight(vec2 w) {
  return noise(w * 0.72) * 0.65 + noise(w * 1.9 + 11.4) * 0.35;
}
float clothEdge(vec2 w, vec2 h) {
  vec2 d = abs(w) - (h - 0.50);
  float ruffle = (noise(w * 2.1 + 3.1) - 0.5) * 0.14 + (noise(w * 12.0 + 7.7) - 0.5) * 0.045;
  return length(max(d, 0.0)) - 0.40 + ruffle;
}
void main() {
  vec2 w = vWorld;
  float edge = clothEdge(w, vHalf);
  float shadowEdge = clothEdge(w - vec2(0.11, -0.14), vHalf);
  float shadowA = (1.0 - smoothstep(-0.08, 0.44, shadowEdge)) * 0.42;
  float clothA = 1.0 - smoothstep(-0.015, 0.022, edge);
  if (clothA < 0.01 && shadowA < 0.005) discard;

  // Hand-loomed warp + weft slubs
  float warp = noise(vec2(w.x * 38.0, w.y * 4.5));
  float weft = noise(vec2(w.x * 4.5, w.y * 38.0));
  float fine = (noise(vec2(w.x * 84.0, w.y * 84.0)) - 0.5) * 0.028;
  float weave = (warp * 0.5 + weft * 0.5 - 0.5) * 0.072 + fine;

  // Finite-difference fold normal shading (WebGL1 Safari safe, no dFdx/dFdy)
  float e = 0.08;
  float h0 = linenHeight(w);
  float hx = linenHeight(w + vec2(e, 0.0));
  float hy = linenHeight(w + vec2(0.0, e));
  vec3 n = normalize(vec3((h0 - hx) * 1.15, (h0 - hy) * 1.15, 1.0));
  float diff = clamp(dot(n, normalize(vec3(-0.32, 0.48, 0.82))), 0.65, 1.16);
  float crease = (h0 - 0.5) * 0.065;

  // Double-stitched linen hem inset slightly inside the frayed border
  float stitchDash = step(0.32, fract((abs(w.x) > abs(w.y) * (vHalf.x / max(vHalf.y, 0.01)) ? w.y : w.x) * 8.5));
  float hemLine1 = (1.0 - smoothstep(0.0, 0.026, abs(edge + 0.14))) * stitchDash;
  float hemLine2 = (1.0 - smoothstep(0.0, 0.022, abs(edge + 0.21))) * (1.0 - stitchDash * 0.25);

  float fall = 1.0 - 0.17 * clamp(dot(vUv, vUv), 0.0, 1.4);
  vec3 col = vec3(0.89, 0.855, 0.795) * fall * diff + weave + crease;
  // Slightly warmer unbleached thread along the stitched hem and edge shading
  col = mix(col, vec3(0.72, 0.66, 0.57), (hemLine1 * 0.26 + hemLine2 * 0.10));
  col *= 1.0 - 0.14 * smoothstep(-0.26, 0.0, edge);
  // Subtle frayed fiber fringe highlight right at the rim
  float rim = smoothstep(-0.04, 0.0, edge) * (1.0 - smoothstep(0.0, 0.02, edge));
  col += vec3(0.06, 0.05, 0.04) * rim;

  // Live candle warm glow onto the white linen when lit
  if (uLit > 0.01) {
    vec2 wp = uCenterXY + w;
    float d2 = dot(wp - uCandle.xy, wp - uCandle.xy) + uCandle.z * uCandle.z * 0.28;
    float glow = uLit / (1.0 + d2 * 0.085);
    col += vec3(0.24, 0.14, 0.05) * glow;
  }

  vec3 outCol = mix(vec3(0.02, 0.015, 0.012), col, clothA);
  float outA = max(shadowA, clothA) * uAlpha;
  gl_FragColor = vec4(outCol, outA);
}`;

export class RuneCloth {
  constructor(gl) {
    this.gl = gl;
    const compile = (type, src) => {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    };
    this.prog = gl.createProgram();
    gl.attachShader(this.prog, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(this.prog, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(this.prog);
    this.aPos = gl.getAttribLocation(this.prog, 'aPos');
    this.loc = Object.fromEntries(['uViewProj', 'uCenter', 'uHalf', 'uScale', 'uAlpha', 'uCenterXY', 'uCandle', 'uLit'].map((n) => [n, gl.getUniformLocation(this.prog, n)]));
    this.buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]), gl.STATIC_DRAW);
  }

  draw(cloth, viewProj, { lit = 0, lamp = [3.6, 2.7, 2.9] } = {}) {
    const gl = this.gl;
    const ease = 1 - Math.pow(1 - Math.max(0, Math.min(1, cloth.alpha)), 2.5);
    const scale = 0.88 + 0.12 * ease;
    gl.depthMask(false);
    gl.useProgram(this.prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.enableVertexAttribArray(this.aPos);
    gl.vertexAttribPointer(this.aPos, 2, gl.FLOAT, false, 0, 0);
    gl.uniformMatrix4fv(this.loc.uViewProj, false, viewProj);
    gl.uniform3f(this.loc.uCenter, cloth.x, cloth.y, 0.006);
    gl.uniform2f(this.loc.uHalf, cloth.hw, cloth.hh);
    gl.uniform1f(this.loc.uScale, scale);
    gl.uniform1f(this.loc.uAlpha, cloth.alpha);
    gl.uniform2f(this.loc.uCenterXY, cloth.x, cloth.y);
    gl.uniform3f(this.loc.uCandle, lamp[0], lamp[1], lamp[2]);
    gl.uniform1f(this.loc.uLit, lit);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    gl.depthMask(true);
  }
}
