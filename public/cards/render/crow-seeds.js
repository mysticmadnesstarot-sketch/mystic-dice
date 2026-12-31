// A treat for the bird: six seeds on the cloth, drawn into the table just before he is, so his head passes over them.
// The pecking is timed like a bird's: two in quick succession, a look up, one, another look, two, a look, the last.

// time (s), which seed his beak is over, how far down it is. He reaches each seed at the first d = 1 for it.
const KEYS = [[0, 0, 0], [0.75, 0, 0], [0.9, 0, 1], [1, 0, 1], [1.15, 1, 0.45], [1.28, 1, 1], [1.38, 1, 1], [1.65, 1, 0],
  [2.3, 2, 0], [2.5, 2, 1], [2.62, 2, 1], [2.9, 2, 0],
  [3.35, 3, 0], [3.55, 3, 1], [3.65, 3, 1], [3.8, 4, 0.45], [3.93, 4, 1], [4.03, 4, 1], [4.35, 4, 0],
  [5, 5, 0], [5.2, 5, 1], [5.35, 5, 1], [5.65, 5, 0]];
const EATEN = [0.9, 1.28, 2.5, 3.55, 3.93, 5.2];
// Between pecks he lifts his head and cocks it: from, to, [dip, turn, tilt]
const LOOKS = [[1.65, 2.25, [-0.12, -0.25, 0.45]], [2.9, 3.3, [-0.05, 0.3, -0.22]], [4.35, 4.95, [-0.15, -0.2, 0.4]]];
export const FEAST_SECONDS = 5.9;
// Where each lies, as his head's reach to it: turn, forward, depth
export const SPOTS = [[0.1, 0.12, 1], [-0.35, 0.34, 1.05], [0.45, 0.06, 0.9], [-0.1, 0.55, 1.1], [0.35, 0.4, 1.15], [-0.5, 0.1, 0.95]];

const smooth = (x) => { const u = Math.min(1, Math.max(0, x)); return u * u * (3 - 2 * u); };
/** His posture t seconds in: the reach he is making, how far down he is, and where his head is turned. */
export function peckAt(t) {
  let i = 0;
  while (i < KEYS.length - 2 && KEYS[i + 1][0] <= t) i++;
  const [a, from, d0] = KEYS[i], [b, to, d1] = KEYS[i + 1], u = smooth((t - a) / (b - a));
  const reach = SPOTS[from].map((v, k) => v + (SPOTS[to][k] - v) * u);
  const look = LOOKS.find(([x, y]) => t > x && t < y);
  const w = look ? Math.min(smooth((t - look[0]) / 0.1), smooth((look[1] - t) / 0.1)) : 0;
  return { reach, d: d0 + (d1 - d0) * u, head: look ? look[2].map((v) => v * w) : [0, 0, 0] };
}

// ---------- The seeds themselves ----------
// shape (24 units), light, mid, dark, markings: [path, ink, width, alpha]
const ART = [
  ['M12 1.5C16.5 6 19 12.5 17 17.5 15.5 21.5 13.5 22.5 12 22.5S8.5 21.5 7 17.5C5 12.5 7.5 6 12 1.5Z', '#6b625a', '#332d29', '#14110f', ['M12 3.5V21M9.5 7.5C8.3 12 8.3 16 9.8 19.5M14.5 7.5C15.7 12 15.7 16 14.2 19.5', '#efe7d4', 1.1, 0.85]], // sunflower
  ['M12 2.5C17.5 5.5 20.5 13 17.5 18.5 16 21.5 13.5 22 12 22S8 21.5 6.5 18.5C3.5 13 6.5 5.5 12 2.5Z', '#e3ecb4', '#9bb262', '#566b30', ['M12 5C16 8 17.5 14 15.5 18.5M12 5C8 8 6.5 14 8.5 18.5', '#eef3cd', 0.9, 0.75]], // pumpkin
  ['M4.5 7.5C5.5 3.5 9.5 2.8 12 4 14.5 2.8 18.5 3.5 19.5 7.5 20.5 12 16 18.5 12 22 8 18.5 3.5 12 4.5 7.5Z', '#ffe98a', '#efa91f', '#a5600c', ['M12 10C15 12.5 14.5 17 12 19.5 9.5 17 9 12.5 12 10Z', '#fdf0c4', 2, 0.85]], // corn kernel
  ['M12 3C17 6 19.5 11 18.5 15.5 17.5 19.5 14.5 21.5 12 21.5S6.5 19.5 5.5 15.5C4.5 11 7 6 12 3Z', '#c9bb95', '#857350', '#473a24', ['M12 4C10.5 9 10.5 16 12 20.5M8 11C9 12 9 14 8.5 16M16 12C15 13.5 15.2 15 15.8 16.5', '#3b3020', 0.9, 0.7]], // hemp
  ['M12 1.5C17.5 5.5 20 11 19 15.5 18 20.5 15 22.5 12 22.5S6 20.5 5 15.5C4 11 6.5 5.5 12 1.5Z', '#e0a66c', '#a4602f', '#5a2d12', ['M12 5C11 10 11 16 12 20M8.5 9C7.5 12 7.5 15 8.8 18M15.5 9C16.5 12 16.5 15 15.2 18', '#6b3415', 0.8, 0.7]], // almond
  ['M3 17C4 9.5 12 3 21 4.5 21.5 13 14.5 20.5 6.5 20 4.5 19.8 3.2 18.8 3 17Z', '#fbf0cc', '#dcc58c', '#93753d', ['M5.5 17.5C10 14 14.5 10 19 6', '#8f7440', 0.9, 0.8]], // oat
];
const SIZE = 0.28; // table units across the drawing of a seed, so it keeps its size beside him at any zoom
// No two alike: sunflower, corn and almond are the big ones, the rest are bits. In ART's order.
const BULK = [0.92, 0.72, 0.8, 0.42, 0.82, 0.48];
/** One seed, lit from the upper left like everything on the table, with its own shadow. 96px square, the seed in the middle 72. */
function paint([shape, light, mid, dark, [marks, ink, width, alpha]]) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 96;
  const c = canvas.getContext('2d'), body = new Path2D(shape);
  c.translate(12, 12);
  c.scale(3, 3);
  const fill = c.createRadialGradient(8.6, 7.2, 0.5, 11, 11, 16);
  fill.addColorStop(0, light); fill.addColorStop(0.55, mid); fill.addColorStop(1, dark);
  c.shadowColor = 'rgba(0,0,0,.65)'; c.shadowBlur = 9; c.shadowOffsetX = 5; c.shadowOffsetY = 10;
  c.fillStyle = fill; c.fill(body);
  c.shadowColor = 'transparent';
  c.globalAlpha = alpha; c.strokeStyle = ink; c.lineWidth = width; c.lineCap = 'round'; c.stroke(new Path2D(marks));
  c.globalAlpha = 0.2; c.fillStyle = '#fff'; // only a little shine, or they read as beads
  c.beginPath(); c.ellipse(9, 7.5, 2.2, 1.2, -0.6, 0, 7); c.fill();
  return canvas;
}

export function createSeeds(renderer) {
  const gl = renderer.gl;
  const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, 'attribute vec2 aAt, aUv; varying vec2 vUv; void main() { vUv = aUv; gl_Position = vec4(aAt, 0.0, 1.0); }'));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, 'precision mediump float; uniform sampler2D uTex; uniform float uShow; varying vec2 vUv; void main() { gl_FragColor = texture2D(uTex, vUv) * uShow; }'));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('seed shader: ' + gl.getProgramInfoLog(prog));
  const aAt = gl.getAttribLocation(prog, 'aAt'), aUv = gl.getAttribLocation(prog, 'aUv'), uShow = gl.getUniformLocation(prog, 'uShow');
  const buffer = gl.createBuffer();
  let textures = null;
  const upload = (canvas) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  };
  return {
    /** places: points on the table [x, y, z]. t: seconds since they were put down. */
    draw(places, t) {
      gl.activeTexture(gl.TEXTURE0);
      textures ||= ART.map((art) => upload(paint(art)));
      const rect = renderer.canvas.getBoundingClientRect();
      // Looked up each frame: the table can be zoomed or moved while he eats
      const spots = places.map((p) => renderer.projectWorldToScreen(...p));
      const [mx, my, mz] = places[0], a = spots[0], b = renderer.projectWorldToScreen(mx + 1, my, mz);
      const unit = Math.hypot(b.x - a.x, b.y - a.y), k = unit / 72; // css pixels to a table unit, and against the usual phone view
      const depth = gl.isEnabled(gl.DEPTH_TEST), blend = gl.isEnabled(gl.BLEND), src = gl.getParameter(gl.BLEND_SRC_RGB), dst = gl.getParameter(gl.BLEND_DST_RGB);
      gl.disable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.enableVertexAttribArray(aAt);
      gl.enableVertexAttribArray(aUv);
      gl.vertexAttribPointer(aAt, 2, gl.FLOAT, false, 16, 0);
      gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, 16, 8);
      // tossed in from your side of the table: they fade in on the way, fly apart, hop once and skid to where they lie
      const mid = spots.reduce((a, p) => [a[0] + p.x / spots.length, a[1] + p.y / spots.length], [0, 0]);
      const toward = [rect.left + rect.width / 2 - mid[0], rect.top + rect.height * 0.72 - mid[1]], far = Math.hypot(...toward) || 1;
      const reach = Math.min(170 * k, far), from = [mid[0] + (toward[0] / far) * reach, mid[1] + (toward[1] / far) * reach];
      spots.forEach((spot, i) => {
        const size = 1 - smooth((t - EATEN[i]) / 0.1); // gone as the beak closes on it
        const air = Math.min(1, Math.max(0, (t - i * 0.025) / 0.45)), after = Math.min(1, Math.max(0, (t - i * 0.025 - 0.45) / 0.25));
        const fallen = smooth(air / 0.6); // unseen at first, solid a little past halfway
        if (size <= 0 || fallen <= 0) return;
        // they land a little short of their place and slide the rest, hopping once on the way
        const along = 0.82 * air + 0.18 * (1 - (1 - after) ** 2);
        const height = (Math.sin(Math.PI * air) * (45 + (i % 3) * 8) + Math.sin(Math.PI * after) * (7 + (i % 3) * 3)) * k;
        const half = (SIZE * BULK[i] * unit * 96 / 72 / 2) * size;
        const rest = ((i * 67) % 180 - 90) * Math.PI / 180, spin = (i % 2 ? 1 : -1) * (3.5 + (i % 3));
        const turn = rest + spin * (1 - (0.7 * air + 0.3 * after));
        const x = from[0] + (spot.x - from[0]) * along - rect.left, y = from[1] + (spot.y - from[1]) * along - rect.top - height;
        const corner = (u, v) => {
          const dx = (u * 2 - 1) * half, dy = (v * 2 - 1) * half;
          const px = x + dx * Math.cos(turn) - dy * Math.sin(turn), py = y + dx * Math.sin(turn) + dy * Math.cos(turn);
          return [(px / rect.width) * 2 - 1, 1 - (py / rect.height) * 2, u, v];
        };
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([corner(0, 0), corner(1, 0), corner(0, 1), corner(1, 1)].flat()), gl.STREAM_DRAW);
        gl.bindTexture(gl.TEXTURE_2D, textures[i]);
        gl.uniform1f(uShow, fallen);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      });
      gl.disableVertexAttribArray(aAt);
      gl.disableVertexAttribArray(aUv);
      gl.blendFunc(src, dst);
      if (!blend) gl.disable(gl.BLEND);
      if (depth) gl.enable(gl.DEPTH_TEST);
    },
  };
}
