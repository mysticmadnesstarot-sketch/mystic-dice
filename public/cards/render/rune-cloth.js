// The white cloth the runes are cast on: one soft-edged linen quad, drawn under the stones.
const VERT = `attribute vec2 aPos;
uniform mat4 uViewProj; uniform vec3 uCenter; uniform vec2 uHalf;
varying vec2 vUv;
void main() { vUv = aPos; gl_Position = uViewProj * vec4(uCenter.xy + aPos * uHalf, uCenter.z, 1.0); }`;
const FRAG = `precision highp float;
uniform float uAlpha; uniform vec2 uHalf;
varying vec2 vUv;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
}
void main() {
  vec2 w = vUv * uHalf;
  // a rounded square of cloth with a slightly frayed, uneven hem
  vec2 d = abs(w) - (uHalf - 0.55);
  float edge = length(max(d, 0.0)) - 0.42 + (noise(w * 2.2) - 0.5) * 0.16 + (noise(w * 14.0) - 0.5) * 0.05;
  float a = 1.0 - smoothstep(-0.01, 0.02, edge);
  if (a < 0.01) discard;
  float weave = (noise(vec2(w.x * 34.0, w.y * 5.0)) + noise(vec2(w.x * 5.0, w.y * 34.0))) * 0.5 - 0.5;
  float folds = noise(w * 0.9) - 0.5;
  float fall = 1.0 - 0.20 * dot(vUv, vUv);
  vec3 col = vec3(0.86, 0.83, 0.77) * fall + weave * 0.075 + folds * 0.07;
  col *= 1.0 - 0.10 * smoothstep(-0.28, 0.0, edge);
  gl_FragColor = vec4(col, a * uAlpha);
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
    this.loc = Object.fromEntries(['uViewProj', 'uCenter', 'uHalf', 'uAlpha'].map((n) => [n, gl.getUniformLocation(this.prog, n)]));
    this.buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]), gl.STATIC_DRAW);
  }

  draw(cloth, viewProj) {
    const gl = this.gl;
    gl.depthMask(false);
    gl.useProgram(this.prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.enableVertexAttribArray(this.aPos);
    gl.vertexAttribPointer(this.aPos, 2, gl.FLOAT, false, 0, 0);
    gl.uniformMatrix4fv(this.loc.uViewProj, false, viewProj);
    gl.uniform3f(this.loc.uCenter, cloth.x, cloth.y, 0.006);
    gl.uniform2f(this.loc.uHalf, cloth.hw, cloth.hh);
    gl.uniform1f(this.loc.uAlpha, cloth.alpha);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    gl.depthMask(true);
  }
}
