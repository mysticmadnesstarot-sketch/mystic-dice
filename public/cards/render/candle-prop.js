// The intention candle as a real object on the cloth: wax pillar, wick, flame and the pool of light it throws.
export const CANDLE = { r: 0.36, h: 0.95 };
const SEG = 40;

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
  uniform float uMode, uTime;
  varying vec2 vLocal;
  void main() {
    if (uMode > 0.5) { // soft round light: halo or pool on the cloth
      float a = 1.0 - smoothstep(0.0, 1.0, length(vLocal));
      gl_FragColor = vec4(1.0, 0.55, 0.20, a * a * (uMode > 1.5 ? 0.30 : 0.42));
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
    gl_FragColor = vec4(col, a);
  }`;

function buildVbo(gl) {
  const v = [];
  const p = (x, y, z, nx, ny, nz, u, w) => v.push(x, y, z, nx, ny, nz, u, w);
  for (let i = 0; i < SEG; i++) {
    const a = (i / SEG) * Math.PI * 2, b = ((i + 1) / SEG) * Math.PI * 2;
    const [ca, sa, cb, sb] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b)];
    p(ca, sa, 0.5, ca, sa, 0, i / SEG, 0); p(ca, sa, -0.5, ca, sa, 0, i / SEG, 1); p(cb, sb, -0.5, cb, sb, 0, (i + 1) / SEG, 1);
    p(ca, sa, 0.5, ca, sa, 0, i / SEG, 0); p(cb, sb, -0.5, cb, sb, 0, (i + 1) / SEG, 1); p(cb, sb, 0.5, cb, sb, 0, (i + 1) / SEG, 0);
  }
  for (let i = 0; i < SEG; i++) {
    const a = (i / SEG) * Math.PI * 2, b = ((i + 1) / SEG) * Math.PI * 2;
    for (const [x, y] of [[0, 0], [Math.cos(a), Math.sin(a)], [Math.cos(b), Math.sin(b)]]) p(x, y, 0.5, 0, 0, 1, 0.5 + x * 0.5, 0.5 - y * 0.5);
  }
  const vbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
  return vbo;
}

function paint(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  return c;
}

export function createCandleProp(renderer) {
  const gl = renderer.gl;
  const compile = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, FLAME_VERT));
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FLAME_FRAG));
  gl.linkProgram(prog);
  const loc = { aPos: gl.getAttribLocation(prog, 'aPos') };
  for (const n of ['uViewProj', 'uBase', 'uRight', 'uUp', 'uMode', 'uTime']) loc[n] = gl.getUniformLocation(prog, n);
  const vbo = buildVbo(gl);
  const side = renderer._createTextureFromCanvas(paint(8, 128, (g, w, h) => {
    const s = g.createLinearGradient(0, 0, 0, h);
    s.addColorStop(0, '#fff0cc'); s.addColorStop(0.18, '#efe2c2'); s.addColorStop(1, '#bfae8c');
    g.fillStyle = s; g.fillRect(0, 0, w, h);
  }));
  const top = renderer._createTextureFromCanvas(paint(128, 128, (g) => {
    const s = g.createRadialGradient(64, 64, 4, 64, 64, 64);
    s.addColorStop(0, '#c9ae78'); s.addColorStop(0.55, '#e3cf9f'); s.addColorStop(0.78, '#f8edd0'); s.addColorStop(1, '#d9c8a2');
    g.fillStyle = s; g.fillRect(0, 0, 128, 128);
  }));
  const dark = renderer._createSolid1x1Texture(38, 26, 18, 255);
  const model = new Float32Array(16);
  const place = (x, y, z, r, h) => {
    model.fill(0);
    model[0] = r; model[5] = r; model[10] = h; model[12] = x; model[13] = y; model[14] = z; model[15] = 1;
    return model;
  };

  return {
    // Solid parts, drawn with the card shader right after the cloth.
    drawBody(c) {
      const L = renderer.cardLocs;
      renderer._bindCardAttributes(vbo);
      gl.uniform1f(L.uSpecStrength, 0.08);
      gl.uniform1f(L.uHighlight, c.lit ? 0.35 : 0);
      const z = c.lift || 0;
      gl.uniformMatrix4fv(L.uModel, false, place(c.x, c.y, z + CANDLE.h / 2, CANDLE.r, CANDLE.h));
      gl.bindTexture(gl.TEXTURE_2D, side);
      gl.drawArrays(gl.TRIANGLES, 0, SEG * 6);
      gl.bindTexture(gl.TEXTURE_2D, top);
      gl.drawArrays(gl.TRIANGLES, SEG * 6, SEG * 3);
      gl.uniformMatrix4fv(L.uModel, false, place(c.x, c.y, z + CANDLE.h + 0.08, 0.022, 0.16));
      gl.bindTexture(gl.TEXTURE_2D, dark);
      gl.drawArrays(gl.TRIANGLES, 0, SEG * 9);
      gl.uniform1f(L.uHighlight, 0);
      gl.uniform1f(L.uSpecStrength, 0.04);
    },
    // Light, drawn last so it glows over everything near it.
    drawFlame(c, time) {
      if (!c.lit) return;
      const e = renderer.eyePos, t = renderer.lookTarget;
      let fx = t[0] - e[0], fy = t[1] - e[1], fz = t[2] - e[2];
      const n = Math.hypot(fx, fy, fz); fx /= n; fy /= n; fz /= n;
      const up = [-fx * fz, -fy * fz, 1 - fz * fz];
      const un = Math.hypot(...up); up.forEach((v, i) => { up[i] = v / un; });
      const breathe = 1 + Math.sin(time * 9) * 0.04 + Math.sin(time * 4.3) * 0.03;
      const z = (c.lift || 0) + CANDLE.h;
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, renderer.shadowVbo);
      gl.enableVertexAttribArray(loc.aPos);
      gl.vertexAttribPointer(loc.aPos, 2, gl.FLOAT, false, 0, 0);
      gl.uniformMatrix4fv(loc.uViewProj, false, renderer.viewProj);
      gl.uniform1f(loc.uTime, time);
      gl.depthMask(false);
      const quad = (mode, base, right, upv) => {
        gl.uniform1f(loc.uMode, mode);
        gl.uniform3fv(loc.uBase, base); gl.uniform3fv(loc.uRight, right); gl.uniform3fv(loc.uUp, upv);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      };
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      quad(1, [c.x, c.y, 0.006], [2.3 * breathe, 0, 0], [0, 2.3 * breathe, 0]);
      const mid = [c.x + up[0] * 0.4, c.y + up[1] * 0.4, z + up[2] * 0.4];
      quad(2, mid, [0.62 * breathe, 0, 0], up.map((v) => v * 0.62 * breathe));
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      quad(0, [c.x + up[0] * 0.38, c.y + up[1] * 0.38, z + up[2] * 0.38], [0.14, 0, 0], up.map((v) => v * 0.32 * breathe));
      gl.depthMask(true);
    },
  };
}
