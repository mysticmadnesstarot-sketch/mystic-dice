// The crow on the table: a skinned glTF model drawn with the table's own camera, so cards and candle
// sit around it properly. Model: "Crow" by vinish.dev, CC BY 4.0, proportions and motion adjusted by us.
import { createLanternProp } from './lantern-prop.js?v=163';
const URL_GLB = new URL('../../table/crow/crow.glb', import.meta.url);
const SIZE = 14.5; // table units per metre (the candle's scale: 1 unit is about 69mm)

/** Built up from the crow toward a raven: bigger, a deeper longer bill, heavier neck with shaggy throat. */
// One row a morsel: which way his head turns, how far forward he reaches, how deep he dips. FIRST_BITE and BITE in seconds.
const MORSELS = [[0.1, 0.12, 1], [-0.35, 0.34, 1.05], [0.45, 0.06, 0.9], [-0.1, 0.55, 1.1], [0.35, 0.4, 1.15], [-0.5, 0.1, 0.95]];
const FIRST_BITE = 0.9, BITE = 0.7;

export const SHAPE = { scale: 0.54, head: 1.02, body: 1.14, neck: 1.2, shag: 0.011, legs: 1, tail: 1.25 };

/** Sculpts the head toward a real crow's profile (model metres, y up, z forward). */
function reshape(pos, part, lower) {
  for (let i = 0; i < pos.length; i += 3) {
    let x = pos[i], y = pos[i + 1], z = pos[i + 2];
    if (part === 'Eye_Dark' || part === 'Eyelid') { // a big open eye, the lids drawn well back around it
      const cx = x > 0 ? 0.0385 : -0.0385, lid = part === 'Eyelid';
      const out = (x > 0 ? 1 : -1) * (lid ? 0.0019 : 0.002), grow = lid ? 1.55 : 1.3;
      x = cx + out + (x - cx) * (lid ? 0.92 : 0.68); // set into the skull, not sat on it
      y = 0.2984 + (y - 0.3035) * grow; z = 0.1698 + (z - 0.1715) * grow;
    }
    if (part === 'Beak') { // long, deep at the root, nearly straight
      const t = Math.max(0, Math.min(1, (z - 0.188) / 0.043));
      if (lower?.[i / 3]) { // the lower half stays under the line where the two meet, and stops short
        if (z > 0.188) z = 0.188 + (z - 0.188) * 1.3;
        y = 0.2893 + Math.min(0, y - 0.2915) * 2.1;
      } else {
        if (z > 0.188) z = 0.188 + (z - 0.188) * 1.5;
        y = 0.2915 + (y - 0.2925) * (2.95 - 0.9 * t) + 0.006 * t * t; // straight along the top
        y = Math.max(y, 0.2897 - Math.max(0, t - 0.7) * 0.022); // never dips into the lower half; only the tip hooks
      }
      x *= 2;
    } else if (part !== 'Eye_Dark' && part !== 'Eyelid' && z > 0.12 && y > 0.303) y = 0.303 + (y - 0.303) * (1 - 0.34 * Math.min(1, (z - 0.12) / 0.04)); // flatter crown
    if (part === 'Plumage') { // the forehead runs down onto the bill
      const g = Math.exp(-((y - 0.305) ** 2 + (z - 0.197) ** 2) / (2 * 0.011 ** 2)) * Math.exp(-(x * x) / (2 * 0.022 ** 2));
      z += 0.02 * g; y -= 0.002 * g;
    }
    if (z > 0.14 && y > 0.25) z = 0.14 + (z - 0.14) * 1.1; // longer head
    if (part === 'Feather' && z < -0.15 && y < 0.17) { // the tail closes to a raven's soft wedge, not a square paddle
      const t = Math.min(1, (-0.15 - z) / 0.12);
      z += t * t * Math.abs(x) * 1.1; x *= 1 - 0.45 * t * t;
    }
    pos[i] = x; pos[i + 1] = y; pos[i + 2] = z;
  }
}

const VERT = `
  attribute vec3 aPos, aNormal, aColor;
  attribute vec2 aUv;
  attribute vec4 aJoint, aWeight;
  uniform mat4 uViewProj, uModel;
  uniform vec4 uBones[156];
  varying vec3 vN, vPos, vColor;
  varying vec2 vUv;
  varying float vHigh;
  void main() {
    vec4 r0 = vec4(0.0), r1 = vec4(0.0), r2 = vec4(0.0);
    for (int i = 0; i < 4; i++) {
      float w = i == 0 ? aWeight.x : i == 1 ? aWeight.y : i == 2 ? aWeight.z : aWeight.w;
      int j = 3 * int(i == 0 ? aJoint.x : i == 1 ? aJoint.y : i == 2 ? aJoint.z : aJoint.w);
      r0 += uBones[j] * w; r1 += uBones[j + 1] * w; r2 += uBones[j + 2] * w;
    }
    vec4 p = vec4(aPos, 1.0);
    vHigh = dot(r1, p);
    vec4 world = uModel * vec4(dot(r0, p), vHigh, dot(r2, p), 1.0);
    vec3 n = vec3(dot(r0.xyz, aNormal), dot(r1.xyz, aNormal), dot(r2.xyz, aNormal));
    vN = (uModel * vec4(n, 0.0)).xyz;
    vPos = world.xyz; vColor = aColor; vUv = aUv;
    gl_Position = uViewProj * world;
  }`;
const FRAG = `
  precision mediump float;
  uniform sampler2D uTex;
  uniform vec3 uEye, uLamp, uFactor;
  uniform float uLit, uGloss, uSheen, uBill, uEyeball, uCut;
  varying vec3 vN, vPos, vColor;
  varying vec2 vUv;
  varying float vHigh;
  void main() {
    if (vHigh < uCut) discard;
    vec3 N = normalize(vN), V = normalize(uEye - vPos);
    if (dot(N, V) < 0.0) N = -N;
    vec3 t = texture2D(uTex, vUv).rgb;
    vec3 base = t * t * vColor * uFactor * 0.7;               // linear light
    vec3 K = normalize(vec3(-0.35, -0.5, 0.8)), C = normalize(uLamp - vPos);
    float key = max(dot(N, K), 0.0), sky = 0.5 + 0.5 * N.z;
    float lamp = max(dot(N, C), 0.0) * uLit;
    vec3 col = base * (vec3(0.5, 0.5, 0.52) * sky + vec3(1.15, 1.08, 1.0) * key + vec3(1.2, 0.7, 0.3) * lamp + 0.08);
    float rim = pow(1.0 - max(dot(N, V), 0.0), 3.0);
    float gl1 = pow(max(dot(N, normalize(K + V)), 0.0), uGloss);
    float gl2 = pow(max(dot(N, normalize(C + V)), 0.0), uGloss) * uLit;
    col += uSheen * (gl1 * vec3(0.05, 0.065, 0.13) + gl2 * vec3(0.14, 0.08, 0.04) + rim * vec3(0.06, 0.075, 0.14));
    // feathers turn purple to teal with the angle, and the crown and back catch warm gold
    float turnTo = 1.0 - max(dot(N, V), 0.0);
    col += uSheen * mix(vec3(0.006, 0.002, 0.009), vec3(0.001, 0.006, 0.01), smoothstep(0.15, 0.6, turnTo)) * (0.4 + key);
    float crest = pow(max(dot(N, normalize(vec3(-0.45, 0.25, 0.85))), 0.0), 9.0);
    col += base * vec3(5.0, 2.4, 0.4) * crest + uSheen * vec3(0.028, 0.013, 0.002) * crest;
    // the bill reads as horn against the feathers, and the eye keeps a catchlight
    col += uBill * (vec3(0.014, 0.013, 0.013) * (0.5 + key) + vec3(0.2, 0.18, 0.16) * pow(max(dot(N, normalize(K + V)), 0.0), 22.0));
    col *= 1.0 - 0.8 * uEyeball; // all black but for the shine
    col += uEyeball * vec3(0.9) * pow(max(dot(N, normalize(normalize(vec3(-0.5, -0.2, 0.7)) + V)), 0.0), 60.0);
    gl_FragColor = vec4(sqrt(col), 1.0);
  }`;

const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
const compose = (t, q, s) => {
  const [x, y, z, w] = q;
  return new Float32Array([(1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y + z * w) * s[0], 2 * (x * z - y * w) * s[0], 0,
    2 * (x * y - z * w) * s[1], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z + x * w) * s[1], 0,
    2 * (x * z + y * w) * s[2], 2 * (y * z - x * w) * s[2], (1 - 2 * (x * x + y * y)) * s[2], 0, t[0], t[1], t[2], 1]);
};
const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const turn = (x, y, z) => qmul(qmul([0, Math.sin(y / 2), 0, Math.cos(y / 2)], [Math.sin(x / 2), 0, 0, Math.cos(x / 2)]), [0, 0, Math.sin(z / 2), Math.cos(z / 2)]);

const TYPES = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
const WIDTH = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };

async function load() {
  const res = await fetch(URL_GLB);
  if (!res.ok) throw new Error('crow ' + res.status);
  const buf = await res.arrayBuffer();
  const view = new DataView(buf);
  const jsonLen = view.getUint32(12, true);
  const json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jsonLen)));
  const bin = 20 + jsonLen + 8;
  const read = (i) => {
    const a = json.accessors[i], v = json.bufferViews[a.bufferView], T = TYPES[a.componentType], n = WIDTH[a.type];
    const step = v.byteStride || n * T.BYTES_PER_ELEMENT;
    const out = new T(a.count * n);
    const src = new DataView(buf, bin + (v.byteOffset || 0) + (a.byteOffset || 0));
    const get = { 5121: 'getUint8', 5123: 'getUint16', 5125: 'getUint32', 5126: 'getFloat32' }[a.componentType];
    for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) out[k * n + c] = src[get](k * step + c * T.BYTES_PER_ELEMENT, true);
    return { data: out, n, type: a.componentType, normalized: !!a.normalized, count: a.count };
  };
  const images = await Promise.all((json.images || []).map((im) => {
    const v = json.bufferViews[im.bufferView];
    return createImageBitmap(new Blob([new Uint8Array(buf, bin + (v.byteOffset || 0), v.byteLength)], { type: im.mimeType }), { colorSpaceConversion: 'none' });
  }));
  return { json, read, images };
}

export function createCrowProp(renderer) {
  const gl = renderer.gl;
  if (gl.getParameter(gl.MAX_VERTEX_UNIFORM_VECTORS) < 176) return Promise.reject(new Error('crow: too many bones for this device'));
  return load().then(({ json, read, images }) => {
    const compile = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('crow shader: ' + gl.getProgramInfoLog(prog));
    const at = {};
    for (const n of ['aPos', 'aNormal', 'aColor', 'aUv', 'aJoint', 'aWeight']) at[n] = gl.getAttribLocation(prog, n);
    for (const n of ['uViewProj', 'uModel', 'uBones', 'uTex', 'uEye', 'uLamp', 'uFactor', 'uLit', 'uGloss', 'uSheen', 'uBill', 'uEyeball', 'uCut']) at[n] = gl.getUniformLocation(prog, n);
    const white = renderer._createSolid1x1Texture(255, 255, 255, 255);
    const textures = images.map((im) => renderer._createTextureFromCanvas(im));

    const nodes = json.nodes, byName = Object.fromEntries(nodes.map((n, i) => [n.name, i]));
    const skin = json.skins[0], inverse = read(skin.inverseBindMatrices).data;

    // A raven's ragged crown, nape and throat: clumps of feathers standing off and lying back
    const ruffJoints = new Set(skin.joints.map((j, k) => (/^(Neck|Head|Chest)/.test(nodes[j].name) ? k : -1)).filter((k) => k >= 0));
    const shaggy = (pos, p) => {
      const normal = read(p.attributes.NORMAL).data, joint = read(p.attributes.JOINTS_0).data;
      const weight = read(p.attributes.WEIGHTS_0), unit = weight.normalized ? 65535 : 1;
      for (let v = 0; v < weight.count; v++) {
        const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2];
        if (z > 0.168 || (normal[v * 3 + 1] > -0.1 && z > 0.15 && y < 0.318)) continue; // the face stays smooth
        let on = 0;
        for (let k = 0; k < 4; k++) if (ruffJoints.has(joint[v * 4 + k])) on += weight.data[v * 4 + k] / unit;
        if (on <= 0.05) continue;
        const clump = Math.abs(Math.sin(Math.floor(x * 210) * 127.1 + Math.floor(y * 170) * 311.7 + Math.floor(z * 150) * 74.7) * 43758.5) % 1;
        const push = SHAPE.shag * on * clump * clump;
        for (let k = 0; k < 3; k++) pos[v * 3 + k] += normal[v * 3 + k] * push;
        pos[v * 3 + 2] -= push * 0.9;
        pos[v * 3 + 1] -= push * 0.35;
      }
    };

    let tip = null; // the point of the upper bill, and the joint that carries it
    const parts = json.meshes[0].primitives.map((p) => {
      const mat = json.materials[p.material], pbr = mat.pbrMetallicRoughness || {};
      const attrs = {};
      for (const [key, name] of [['POSITION', 'aPos'], ['NORMAL', 'aNormal'], ['COLOR_0', 'aColor'], ['TEXCOORD_0', 'aUv'], ['JOINTS_0', 'aJoint'], ['WEIGHTS_0', 'aWeight']]) {
        if (p.attributes[key] === undefined) continue;
        const a = read(p.attributes[key]);
        if (key === 'POSITION') {
          let lower = null;
          if (mat.name === 'Beak') { // which vertices belong to the lower jaw
            const joint = read(p.attributes.JOINTS_0).data, weight = read(p.attributes.WEIGHTS_0).data;
            lower = Array.from({ length: a.count }, (_, v) => {
              let top = 0;
              for (let k = 1; k < 4; k++) if (weight[v * 4 + k] > weight[v * 4 + top]) top = k;
              return nodes[skin.joints[joint[v * 4 + top]]].name === 'Jaw';
            });
          }
          reshape(a.data, mat.name, lower);
          if (lower) {
            const joint = read(p.attributes.JOINTS_0).data, weight = read(p.attributes.WEIGHTS_0).data;
            for (let v = 0; v < a.count; v++) {
              if (lower[v] || (tip && a.data[v * 3 + 2] <= tip.at[2])) continue;
              let top = 0;
              for (let k = 1; k < 4; k++) if (weight[v * 4 + k] > weight[v * 4 + top]) top = k;
              tip = { at: [a.data[v * 3], a.data[v * 3 + 1], a.data[v * 3 + 2]], joint: joint[v * 4 + top] };
            }
          }
        }
        if (key === 'POSITION' && (mat.name === 'Plumage' || mat.name === 'Feather')) shaggy(a.data, p);
        const vbo = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
        gl.bufferData(gl.ARRAY_BUFFER, a.data, gl.STATIC_DRAW);
        attrs[name] = { vbo, n: a.n, type: a.type, normalized: a.normalized };
      }
      const idx = read(p.indices);
      const ibo = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx.data, gl.STATIC_DRAW);
      const tex = pbr.baseColorTexture ? textures[json.textures[pbr.baseColorTexture.index].source] : white;
      const rough = pbr.roughnessFactor ?? 1;
      return { attrs, ibo, count: idx.count, type: idx.type, tex, bill: mat.name === 'Beak' ? 1 : 0, eyeball: mat.name === 'Eye_Dark' ? 1 : 0, factor: (pbr.baseColorFactor || [1, 1, 1]).slice(0, 3), gloss: 6 + (1 - rough) * 90, sheen: mat.name === 'Feather' || mat.name === 'Plumage' ? 1 : 0.6 };
    });

    const clips = Object.fromEntries(json.animations.map((a) => [a.name, {
      length: Math.max(...a.samplers.map((s) => json.accessors[s.input].max[0])),
      tracks: a.channels.map((c) => ({ node: c.target.node, path: c.target.path, times: read(a.samplers[c.sampler].input).data, values: read(a.samplers[c.sampler].output) })),
    }]));
    const sample = (clip, t) => {
      const out = nodes.map((n) => ({ translation: n.translation || [0, 0, 0], rotation: n.rotation || [0, 0, 0, 1], scale: n.scale || [1, 1, 1] }));
      for (const tr of clip.tracks) {
        const ts = tr.times;
        let i = 0;
        while (i < ts.length - 2 && ts[i + 1] <= t) i++;
        const f = ts.length > 1 ? Math.min(1, Math.max(0, (t - ts[i]) / (ts[i + 1] - ts[i] || 1))) : 0;
        const { data, n, type, normalized } = tr.values;
        const unit = normalized ? (type === 5122 ? 32767 : type === 5123 ? 65535 : 1) : 1;
        const a = [], b = [];
        for (let c = 0; c < n; c++) { a.push(data[i * n + c] / unit); b.push(data[Math.min(ts.length - 1, i + 1) * n + c] / unit); }
        const flip = n === 4 && a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1;
        const v = a.map((x, c) => x + (b[c] * flip - x) * f);
        if (n === 4) { const len = Math.hypot(...v); for (let c = 0; c < 4; c++) v[c] /= len; }
        out[tr.node][tr.path] = v;
      }
      return out;
    };

    const roots = nodes.map((_, i) => i).filter((i) => !nodes.some((n) => n.children?.includes(i)));
    const bones = new Float32Array(156 * 4), world = [];
    const widen = { Head: [SHAPE.head, SHAPE.head, SHAPE.head], Jaw: [SHAPE.head, SHAPE.head, SHAPE.head], Chest: [SHAPE.body, SHAPE.body, 1], Hips: [SHAPE.body, SHAPE.body, 1], Neck1: [SHAPE.neck, SHAPE.neck, 1], Neck2: [SHAPE.neck, SHAPE.neck, 1] };
    const pose = (local) => {
      const walk = (i, parent) => {
        const n = local[i], name = nodes[i].name;
        let t = n.translation;
        if (/^(Shin|Tarsus|Toes)_/.test(name)) t = t.map((v) => v * SHAPE.legs);
        if (name === 'Hips') t = [t[0], t[1] * SHAPE.legs, t[2]];
        if (/^Tail_?[LR]?\d/.test(name)) t = t.map((v) => v * SHAPE.tail);
        const m = compose(t, n.rotation, n.scale);
        world[i] = parent ? mul(parent, m) : m;
        for (const c of nodes[i].children || []) walk(c, world[i]);
      };
      roots.forEach((r) => walk(r, null));
      skin.joints.forEach((j, k) => {
        const name = nodes[j].name, inv = inverse.subarray(k * 16, k * 16 + 16);
        const s = /^Tail/.test(name) ? [1, 1, SHAPE.tail] : widen[name];
        let w = world[j];
        if (s) w = mul(w, compose([0, 0, 0], [0, 0, 0, 1], s));
        const m = mul(w, inv);
        for (let r = 0; r < 3; r++) bones.set([m[r], m[4 + r], m[8 + r], m[12 + r]], (k * 3 + r) * 4);
      });
    };

    // A raven's rhythm: holds very still, then turns its head all at once and holds again
    const GLANCES = [[0, 0, 0], [0.1, 0.3, 0.3], [0.05, -0.3, -0.22], [0.3, 0.12, 0], [-0.1, 0.18, 0.4], [0, 0, 0]];
    const lantern = createLanternProp(renderer);
    let away = 1, dozing = 0; // away: 0 looking in at the table, 1 out by his lantern
    let walkTurn = 0; // how far he has turned from the table to face where he is walking
    let glance = [0, 0, 0], head = [0, 0, 0], nextGlance = 3, nap = 0, hopAt = -9, feast = null, last = 0;
    // Placed by his head: that point stays put and the rest of him trails back out of view.
    // heading is which way he faces across the table, roll tips his flank toward the reader.
    // He watches the reader's finger or mouse, then goes back to minding his own business
    let seen = null;
    const watch = (e) => { seen = { x: e.clientX, y: e.clientY, at: performance.now() / 1000 }; };
    for (const type of ['pointermove', 'pointerdown']) addEventListener(type, watch, { capture: true, passive: true });
    // Teaching: he aims his beak at the thing he is talking about, and keeps it there
    let swing = 0, faced = 0, pointed = null; // face: a turn of the whole bird, toward the top of the view when it is negative
    // Worked out on the glass, so the beak lines up with what the reader sees. Level, his beak
    // points down and to the left (147 degrees); turning and dipping walks it round to straight down.
    const aimAt = () => {
      const from = renderer.projectWorldToScreen(crow.at.x, crow.at.y, crow.at.z);
      const bearing = Math.atan2(crow.point.y - from.y, (crow.point.x - from.x) * crow.side) * 180 / Math.PI;
      const t = Math.max(-0.35, Math.min(1, (147 - (bearing < -90 ? 180 : bearing)) / 53));
      return [0.45 * t, 0.7 * t, 0];
    };
    const lookAt = (time) => {
      if (!seen || time - seen.at > 2.5 || !crow.at) return null;
      const p = renderer.screenToTable(seen.x, seen.y, 0.5);
      const dx = (p.x - crow.at.x) * crow.side, dy = p.y - crow.at.y;
      const turnBy = Math.atan2(Math.sin(Math.atan2(dy, dx) - crow.heading), Math.cos(Math.atan2(dy, dx) - crow.heading));
      if (Math.abs(turnBy) > 1.7) return null;
      const down = Math.atan2(crow.at.z - 0.5, Math.hypot(dx, dy)) - 0.45;
      return [Math.max(-0.4, Math.min(0.55, down)), Math.max(-0.3, Math.min(0.6, -turnBy)), 0];
    };
    const modelAt = (p, heading, roll, h) => {
      const s = SIZE * SHAPE.scale * crow.size;
      const f = [Math.cos(heading), Math.sin(heading), 0], side = [-f[1], f[0], 0];
      const up = [side[0] * Math.sin(roll), side[1] * Math.sin(roll), Math.cos(roll)];
      const right = [up[1] * f[2] - up[2] * f[1], up[2] * f[0] - up[0] * f[2], up[0] * f[1] - up[1] * f[0]];
      const at_ = p.map((v, i) => v - s * (right[i] * h[0] + up[i] * h[1] + f[i] * h[2]));
      const m = new Float32Array([...right.map((v) => v * s), 0, ...up.map((v) => v * s), 0, ...f.map((v) => v * s), 0, ...at_, 1]);
      // From the left he is his own mirror image, turned over where his head is
      if (crow.side < 0) { for (const i of [0, 4, 8]) m[i] = -m[i]; m[12] = 2 * crow.at.x - m[12]; }
      return m;
    };

    const crow = {
      // at: where his head is, in table units. home() is the spot at the edge of the view he wants to be in
      at: null, home: null, side: 1, lantern: null, perched: false, walking: false, size: 1, heading: Math.PI + 0.2, face: 0, roll: -0.5, visible: false, asleep: false,
      hop() { hopAt = last; },
      // Something to eat: one dip of the beak for each morsel. placed() hears where on the glass each one has to lie
      // for the beak to meet it, and bitten(i) is called as it does.
      eat(count, placed, bitten) { feast = { at: null, done: 0, placed, bitten, spots: Array.from({ length: count }, (_, i) => MORSELS[i % MORSELS.length]) }; },
      /** A box around his head in table units, for taps and for where his words go. */
      points() {
        const r = SIZE * SHAPE.scale * crow.size * (away > 0.5 ? 0.16 : 0.07), { x, y, z } = crow.at;
        const out = [];
        for (const dx of [-r, r]) for (const dy of [-r, r]) for (const dz of [-r, r]) out.push([x + dx, y + dy, z + dz]);
        return out;
      },
      draw(time, { lit, lamp }) {
        if (crow.lantern) lantern.draw(crow.lantern, time);
        if (!crow.visible || !crow.home || !crow.lantern) return;
        const dt = Math.min(0.1, Math.max(0, time - last));
        last = time;
        const still = renderer.sim.reducedMotion;
        // When the view moves he walks after its edge rather than being left in the middle of it
        const out = !crow.perched || crow.asleep;
        const seat = { x: crow.lantern.x - 0.9 * crow.side, y: crow.lantern.y - 3.7, z: SIZE * SHAPE.scale * 0.3 };
        const goal = out ? seat : crow.home();
        if (!crow.at) crow.at = { ...seat };
        if (still) crow.at = { ...goal };
        away = still ? Number(out) : away + (Number(out) - away) * (1 - Math.exp(-dt * 2));
        const gap = ['x', 'y', 'z'].map((k) => goal[k] - crow.at[k]), far = Math.hypot(...gap);
        // A crow's shuffle: short surges with each foot, never a glide, however far he has to go
        const gait = (time / (clips.Walk?.length || 1)) * Math.PI * 2;
        const stride = Math.min(far, (out ? 2.1 : 3.4) * (0.3 + 1.1 * Math.abs(Math.sin(gait))) * dt);
        if (far > 0.001) ['x', 'y', 'z'].forEach((k, i) => { crow.at[k] += (gap[i] / far) * stride; });
        crow.walking = far > (crow.walking ? 0.05 : 0.25);
        crow.settled = !out && !crow.walking && away < 0.06; // where he means to be
        if (time > nextGlance) { glance = GLANCES[Math.floor(Math.random() * GLANCES.length)]; nextGlance = time + 4 + Math.random() * 7; }
        const ease = 1 - Math.exp(-dt * (crow.talking ? 3.5 : 8)); // the turn itself is quick, and gentler while he listens
        // He turns the way he is going, then back to the table when he gets there
        const going = crow.walking && far > 0.6 ? Math.atan2(gap[1], gap[0] * crow.side) - crow.heading : 0;
        const turnTo = Math.atan2(Math.sin(going), Math.cos(going));
        walkTurn += Math.atan2(Math.sin(turnTo - walkTurn), Math.cos(turnTo - walkTurn)) * (still ? 1 : 1 - Math.exp(-dt * 4));
        faced += (crow.face - faced) * (still ? 1 : 1 - Math.exp(-dt * 3));
        const aim = crow.point && !out && !crow.face && !crow.talking ? aimAt() : null;
        // Pointing has a rhythm: lean in twice, hold, look about, then lean in twice again.
        // A new thing to point at starts it over.
        if (aim && (!pointed || Math.hypot(crow.point.x - pointed.x, crow.point.y - pointed.y) > 40)) pointed = { ...crow.point, at: time };
        if (!aim) pointed = null;
        const beat = aim && !still ? (time - pointed.at) % 7 : null;
        const pulse = (from) => (beat !== null && beat >= from && beat < from + 0.6 ? Math.sin(((beat - from) / 0.6) * Math.PI) ** 2 : 0);
        const jab = pulse(0.3) + pulse(1);
        const about = beat !== null && beat > 3 && beat < 5.6 ? (beat < 4.3 ? [-0.05, -0.1, -0.14] : [0.1, 0.4, 0.12]) : null;
        // Listening: head cocked to fix the reader with one eye, held, now and then tipped a little further
        const listening = crow.talking && !out && !crow.walking;
        const cock = !still && Math.floor(time / 6) % 2 ? [-0.04, -0.3, 0.62] : [-0.1, -0.18, 0.44];
        const want = listening ? cock : about || aim || (!still && lookAt(time)) || glance;
        head = head.map((v, i) => v + ((out ? 0 : want[i]) - v) * ease);
        swing += ((aim ? -aim[1] * 0.2 : 0) - swing) * ease; // his shoulders follow a little
        // he only tucks his head once he's back by the light
        dozing = out && !crow.walking ? dozing + dt : 0;
        nap += ((dozing > 1.5 || (still && out) ? 1 : 0) - nap) * (1 - Math.exp(-dt * (out ? 1.5 : 6)));
        // Eating, he holds still but for the pecks, so the beak lands where the morsels were put
        if (feast) { head = [0, 0, 0]; swing = 0; }
        const clip = crow.walking && clips.Walk ? clips.Walk : clips.Idle;
        const since = time - hopAt;
        const lean = !still && !feast && since >= 0 && since < 0.7 ? Math.sin((since / 0.7) * Math.PI) * 0.35 : 0;
        const step = crow.walking ? Math.abs(Math.sin(gait)) * 0.12 : 0;
        const waddle = crow.walking && !still ? Math.sin(gait) * 0.13 : 0;
        /** Sets his bones and returns where the whole bird goes. bite: the morsel he is reaching for, d: how far down he is. */
        const stance = (bite, d) => {
          const local = sample(clip, still || feast ? 0 : (time * (crow.walking ? 1 : 0.4)) % clip.length);
          const add = (name, x, y, z) => { const i = byName[name]; local[i].rotation = qmul(local[i].rotation, turn(x, y, z)); };
          const [turned, reach, depth] = bite || [0, 0, 0];
          add('Neck1', 0.07, 0, 0); add('Head', 0.02, 0, 0); // head held level, leaning in
          add('Neck1', head[0] * 0.4 + nap * 0.55, head[1] * 0.4 + nap * 0.5, 0);
          add('Neck2', head[0] * 0.3 + nap * 0.45, head[1] * 0.3 + nap * 0.8, 0);
          add('Neck1', jab * 0.05, 0, 0); add('Neck2', jab * 0.03, 0, 0); add('Head', -jab * 0.19, 0, 0); // and the beak tips up as he goes
          add('Head', head[0] * 0.3 + nap * 0.2, head[1] * 0.3 + nap * 1.0, head[2]);
          add('Neck1', d * depth * 0.3, d * turned * 0.4, 0); add('Neck2', d * depth * 0.22, d * turned * 0.3, 0); add('Head', d * depth * 0.42, d * turned * 0.3, 0);
          pose(local);
          const p = [crow.at.x + Math.cos(crow.heading) * (d * reach - lean), crow.at.y + Math.sin(crow.heading) * (d * reach - lean), crow.at.z + step - d * depth * 0.22];
          if (jab) { // the lean goes toward the thing itself
            const to = renderer.screenToTable(crow.point.x, crow.point.y, 0.5);
            const dx = (to.x - p[0]) * crow.side, dy = to.y - p[1], far = Math.hypot(dx, dy) || 1;
            p[0] += (dx / far) * jab * 0.16; p[1] += (dy / far) * jab * 0.16; p[2] -= jab * 0.05;
          }
          const head_ = world[byName.Head];
          return modelAt(p, crow.heading + away * 0.45 + (swing + faced) * (1 - away) + walkTurn + waddle, crow.roll * (1 - away) + waddle * 0.6, [head_[12], head_[13], head_[14]]);
        };
        let bite = null, d = 0;
        if (feast && !(feast.at === null && crow.walking)) { // he finishes walking up first
          if (feast.at === null) {
            feast.at = time;
            feast.placed(feast.spots.map((spot) => {
              const m = stance(spot, 1), [x, y, z] = tip.at, row = (r) => { const o = (tip.joint * 3 + r) * 4; return bones[o] * x + bones[o + 1] * y + bones[o + 2] * z + bones[o + 3]; };
              const [a_, b_, c_] = [row(0), row(1), row(2)];
              return renderer.projectWorldToScreen(m[0] * a_ + m[4] * b_ + m[8] * c_ + m[12], m[1] * a_ + m[5] * b_ + m[9] * c_ + m[13], m[2] * a_ + m[6] * b_ + m[10] * c_ + m[14]);
            }));
          }
          const gone = time - feast.at - FIRST_BITE, i = Math.floor(gone / BITE);
          if (i >= 0 && i < feast.spots.length) { bite = feast.spots[i]; d = Math.sin(Math.min(1, (gone - i * BITE) / (BITE * 0.8)) * Math.PI); }
          while (feast.done < feast.spots.length && gone >= (feast.done + 0.4) * BITE) feast.bitten(feast.done++);
        }
        const model = stance(bite, d);
        if (feast && feast.at !== null && time - feast.at > FIRST_BITE + feast.spots.length * BITE) feast = null;

        gl.useProgram(prog);
        gl.uniformMatrix4fv(at.uViewProj, false, renderer.viewProj);
        gl.uniformMatrix4fv(at.uModel, false, model);
        gl.uniform4fv(at.uBones, bones);
        gl.uniform3fv(at.uEye, renderer.eyePos);
        gl.uniform1f(at.uCut, away > 0.35 ? -1 : 0.135); // the whole bird once he's out in the open
        gl.uniform3fv(at.uLamp, lamp);
        gl.uniform1f(at.uLit, lit);
        gl.uniform1i(at.uTex, 0);
        gl.activeTexture(gl.TEXTURE0);
        const used = [];
        for (const part of parts) {
          for (const name of ['aPos', 'aNormal', 'aColor', 'aUv', 'aJoint', 'aWeight']) {
            const loc = at[name], a = part.attrs[name];
            if (loc < 0) continue;
            if (!a) { gl.disableVertexAttribArray(loc); gl.vertexAttrib4f(loc, 1, 1, 1, 1); continue; }
            gl.bindBuffer(gl.ARRAY_BUFFER, a.vbo);
            gl.enableVertexAttribArray(loc);
            gl.vertexAttribPointer(loc, a.n, a.type, a.normalized, 0, 0);
            used.push(loc);
          }
          gl.bindTexture(gl.TEXTURE_2D, part.tex);
          gl.uniform3fv(at.uFactor, part.factor);
          gl.uniform1f(at.uGloss, part.gloss);
          gl.uniform1f(at.uSheen, part.sheen);
          gl.uniform1f(at.uBill, part.bill);
          gl.uniform1f(at.uEyeball, part.eyeball);
          gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, part.ibo);
          gl.drawElements(gl.TRIANGLES, part.count, part.type, 0);
        }
        for (const loc of new Set(used)) gl.disableVertexAttribArray(loc); // the table's programs set their own
        gl.useProgram(renderer.cardProg);
      },
    };
    return crow;
  });
}
