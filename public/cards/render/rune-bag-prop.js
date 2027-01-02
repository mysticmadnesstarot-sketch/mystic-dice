// Real 3D WebGL weathered leather rune pouch prop sitting on the altar cloth.
// Uses the table's exact camera (viewProj, eyePos), lighting (lightDir, candlePos),
// and depth buffer so perspective, parallax, and cast shadow hold true everywhere.
//
// Coordinate convention (matches candle-prop.js):
//   x = r * sin(t),  y = -r * cos(t),  z = h
// Camera sits at y < 0 looking toward +Y, so t = 0 (x=0, y=-r) faces the reader.
// Texture u = (t / 2pi + 0.5) wraps the seam to the back (t = +-pi, +Y) and
// puts u = 0.5 dead front for the tooled Othala rune, knot, and swinging tassels.

import { BAGS } from '../../table/bags.js';

export const RUNE_BAG = { r: 0.90, h: 1.56 };
// The printed linen bags are the leather pouch drawn narrower, flatter and taller.
const shapeOf = (kind) => (BAGS[kind]?.label ? [0.82, 0.56, 1.3] : [1, 1, 1]);
const PIVOT_Z = 0.72;
const MOUTH_Z = 1.44;
const POUR_LIFT = 0.34;
const POUR_ANGLE = 1.28; // ~73 deg tilt toward pour vector

const SEG = 72;
const CORD_SEGS = 12;
const CORD_SIDES = 10;

const POUCH_VERT = `
  attribute vec3 aPos;
  attribute vec3 aNormal;
  attribute vec2 aUv;
  attribute float aAo;
  uniform mat4 uViewProj;
  uniform mat4 uModel;
  uniform mat3 uNormalMat;
  uniform vec2 uBellyLag;
  varying vec3 vN;
  varying vec3 vPos;
  varying vec2 vUv;
  varying float vAo;
  varying float vLocalZ;
  void main() {
    vec3 p = aPos;
    // Lower-belly inertial sway when shaken (peaks near z = 0.45, zero at base/neck)
    float bz = clamp(p.z / 1.18, 0.0, 1.0);
    float bellyEnv = sin(bz * 3.14159265);
    bellyEnv = bellyEnv * bellyEnv * (1.0 - smoothstep(0.95, 1.22, p.z));
    p.xy += uBellyLag * bellyEnv;
    vec4 wp = uModel * vec4(p, 1.0);
    vPos = wp.xyz;
    vN = normalize(uNormalMat * aNormal);
    vUv = aUv;
    vAo = aAo;
    vLocalZ = aPos.z;
    gl_Position = uViewProj * wp;
  }`;

const POUCH_FRAG = `
  precision mediump float;
  uniform sampler2D uTex;
  uniform vec3 uEye;
  uniform vec3 uLightDir;
  uniform vec3 uLamp;
  uniform float uLit;
  uniform float uFlicker;
  uniform float uSpec;
  uniform float uRim;
  varying vec3 vN;
  varying vec3 vPos;
  varying vec2 vUv;
  varying float vAo;
  varying float vLocalZ;
  void main() {
    vec3 N = normalize(vN);
    vec3 V = normalize(uEye - vPos);
    if (dot(N, V) < 0.0) N = -N;

    vec3 L = normalize(uLightDir);
    vec3 H = normalize(L + V);

    // Soft wrapped diffuse for matte antique saddle leather
    float ndl = dot(N, L);
    float wrap = clamp((ndl + 0.32) / 1.32, 0.0, 1.0);
    float hemi = 0.5 + 0.5 * N.z;

    // Warm ambient fill so shadow-side leather reads rich and supple instead of crushed black
    vec3 base = texture2D(uTex, vUv).rgb;
    vec3 fillCol = vec3(0.28, 0.23, 0.21) * (0.42 + 0.58 * hemi);
    vec3 keyCol = vec3(1.0, 0.92, 0.80) * (wrap * 0.95);

    // Broad rough-leather specular sheen + warm suede Fresnel edge
    float spec = pow(max(dot(N, H), 0.0), 15.0) * 0.24 * uSpec;
    float fres = pow(1.0 - max(dot(N, V), 0.0), 2.9) * uRim;

    vec3 col = base * (fillCol + keyCol) * vAo;
    col += vec3(0.95, 0.82, 0.66) * spec * vAo;
    col += mix(base, vec3(0.76, 0.52, 0.34), 0.45) * fres * (0.35 + 0.65 * wrap) * vAo;

    // Warm flickering candle bounce when an altar candle is lit
    if (uLit > 0.004) {
      vec3 toLamp = uLamp - vPos;
      float d2 = dot(toLamp, toLamp) + 2.6;
      vec3 CL = normalize(toLamp);
      float cdiff = max(dot(N, CL), 0.0) * (1.0 + uFlicker * 0.35);
      float cspec = pow(max(dot(N, normalize(CL + V)), 0.0), 18.0) * 0.22 * uSpec;
      float att = (3.4 / d2) * uLit;
      col += (base * vec3(1.0, 0.58, 0.24) * cdiff + vec3(1.0, 0.72, 0.38) * cspec) * att * vAo;
    }

    gl_FragColor = vec4(col, 1.0);
  }`;

const SHADOW_VERT = `
  attribute vec2 aPos;
  uniform mat4 uViewProj;
  uniform vec3 uCenter;
  uniform vec2 uScale;
  varying vec2 vLocal;
  void main() {
    // renderer.shadowVbo spans [-0.65, +0.65]; normalize to [-1, +1] so uScale matches true world radii
    vLocal = aPos / 0.65;
    vec3 p = uCenter + vec3(vLocal.x * uScale.x, vLocal.y * uScale.y, 0.0);
    gl_Position = uViewProj * vec4(p, 1.0);
  }`;

const SHADOW_FRAG = `
  precision mediump float;
  uniform float uOpacity;
  uniform float uSoft;
  varying vec2 vLocal;
  void main() {
    float d = length(vLocal);
    float inner = max(0.05, 0.34 - uSoft * 0.22);
    float a = 1.0 - smoothstep(inner, 1.0, d);
    float core = 1.0 - smoothstep(0.0, 0.60, d);
    float alpha = (a * 0.68 + core * 0.36) * uOpacity;
    if (alpha < 0.004) discard;
    gl_FragColor = vec4(0.02, 0.015, 0.04, alpha);
  }`;

// ---------- Procedural pouch geometry math (shared by mesh, collar, knot & cords) ----------
function pleatAt(t) {
  return (
    0.048 * Math.cos(7 * t + 0.2) +
    0.036 * Math.sin(5 * t - 0.7) +
    0.022 * Math.cos(11 * t + 1.1) +
    0.018 * Math.sin(3 * t + 0.5) +
    0.014 * Math.cos(13 * t - 0.4)
  );
}

function slumpAt(t) {
  return 1.0 + 0.044 * Math.cos(2 * t + 0.35) + 0.024 * Math.sin(3 * t - 0.45);
}

// Smooth radial profile (exterior bottom -> waist -> lip -> inner suede throat -> dark floor)
const PROFILE = [
  // [r, z, isInner, v]
  [0.00, 0.00, false, 1.00],
  [0.24, 0.002, false, 0.96],
  [0.48, 0.008, false, 0.92],
  [0.64, 0.026, false, 0.88],
  [0.74, 0.062, false, 0.85],
  [0.81, 0.115, false, 0.81],
  [0.855, 0.185, false, 0.77],
  [0.885, 0.270, false, 0.73],
  [0.900, 0.370, false, 0.68],
  [0.900, 0.470, false, 0.63],
  [0.885, 0.570, false, 0.58],
  [0.852, 0.670, false, 0.53],
  [0.806, 0.765, false, 0.49],
  [0.744, 0.855, false, 0.45],
  [0.668, 0.940, false, 0.41],
  [0.545, 1.020, false, 0.38],
  [0.455, 1.088, false, 0.35],
  [0.382, 1.142, false, 0.33],
  [0.352, 1.178, false, 0.31],
  [0.345, 1.204, false, 0.30], // cinched drawstring waist
  [0.362, 1.236, false, 0.29],
  [0.390, 1.280, false, 0.27],
  [0.418, 1.334, false, 0.25],
  [0.440, 1.390, false, 0.23],
  [0.454, 1.445, false, 0.21], // modest flared ruffled cuff
  [0.460, 1.490, false, 0.20],
  [0.452, 1.525, false, 0.19], // rolled soft lip outer
  [0.432, 1.545, false, 0.18],
  [0.402, 1.546, false, 0.17], // lip crest
  [0.365, 1.515, true, 0.16],  // sloped gathered inner suede rosette
  [0.312, 1.455, true, 0.135],
  [0.245, 1.380, true, 0.105],
  [0.172, 1.305, true, 0.075],
  [0.102, 1.240, true, 0.048],
  [0.046, 1.192, true, 0.022],
  [0.015, 1.168, true, 0.008],
  [0.000, 1.160, true, 0.000], // pinched drawstring rosette center
];

function smoothstep(e0, e1, x) {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

function pleatEnvelope(z, isInner) {
  if (isInner) {
    return 0.25 + 0.90 * smoothstep(1.16, 1.50, z);
  }
  const baseToBelly = 0.08 + 0.30 * smoothstep(0.06, 0.56, z);
  const waistBoost = 0.62 * smoothstep(0.62, 1.20, z);
  const collarBoost = 0.38 * smoothstep(1.22, 1.52, z);
  return baseToBelly + waistBoost + collarBoost;
}

function sampleSurfacePoint(baseR, baseZ, isInner, t) {
  if (baseR <= 1e-4) return [0, 0, baseZ];
  // Wrap t into [-pi, pi] for clean front-damping symmetry around t = 0
  let tw = t % (Math.PI * 2);
  if (tw > Math.PI) tw -= Math.PI * 2;
  if (tw < -Math.PI) tw += Math.PI * 2;

  // Slightly calm the pleats on the front belly so the tooled Othala rune reads crisply
  const runeZone = !isInner ? Math.exp(-Math.pow((baseZ - 0.64) / 0.28, 2)) * Math.exp(-tw * tw / 0.16) : 0;
  const frontSmooth = 1.0 - 0.42 * runeZone;

  const p = pleatAt(t);
  const env = pleatEnvelope(baseZ, isInner) * frontSmooth;
  // Slightly soften peak depth at very bottom edge
  const rScale = baseR < 0.3 ? baseR / 0.3 : 1.0;
  const r = baseR * slumpAt(t) + p * env * (isInner ? 0.70 : 1.0) * rScale * (0.65 + 0.35 * smoothstep(0.18, 0.85, baseZ));

  // Organic rim height waviness near the gathered top lip
  const rimEnv = smoothstep(1.22, 1.54, baseZ);
  const dz = rimEnv * (
    0.044 * Math.sin(5 * t + 0.6) +
    0.028 * Math.cos(3 * t - 0.4) +
    0.018 * Math.sin(7 * t + 1.2)
  );
  // Subtle organic leather slump tilting base slightly plump
  const slumpY = !isInner ? (1.0 - smoothstep(0.0, 0.65, baseZ)) * 0.018 * Math.sin(t + 0.5) : 0;
  const z = baseZ + dz;
  return [r * Math.sin(t) + slumpY, -r * Math.cos(t), z];
}

// Interpolate exterior radius at a given (t, z) so cords/knot/beads hug the surface cleanly
const EXT_PROFILE = PROFILE.filter((p) => !p[2] && p[1] <= 1.26);
function exteriorRadiusAt(t, z) {
  let lo = EXT_PROFILE[0], hi = EXT_PROFILE[EXT_PROFILE.length - 1];
  for (let i = 1; i < EXT_PROFILE.length; i++) {
    if (EXT_PROFILE[i][1] >= z) { lo = EXT_PROFILE[i - 1]; hi = EXT_PROFILE[i]; break; }
  }
  const f = hi[1] > lo[1] ? Math.max(0, Math.min(1, (z - lo[1]) / (hi[1] - lo[1]))) : 0;
  const br = lo[0] + (hi[0] - lo[0]) * f;
  const pt = sampleSurfacePoint(br, z, false, t);
  return Math.hypot(pt[0], pt[1]);
}

function normalize3(v) {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}

function cross3(a, b) {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

function buildPouchGeometry() {
  const rows = PROFILE.length;
  const grid = Array.from({ length: rows }, () => new Array(SEG + 1));

  for (let i = 0; i < rows; i++) {
    const [br, bz, isInner, v] = PROFILE[i];
    for (let j = 0; j <= SEG; j++) {
      const u = j / SEG;
      const t = (u - 0.5) * Math.PI * 2;
      const pos = sampleSurfacePoint(br, bz, isInner, t);
      const pVal = pleatAt(t);
      const env = pleatEnvelope(bz, isInner);
      // Ambient occlusion: valley darkening inside pleats, cinched waist crease, grounded base, deep dark interior
      let ao = 1.0;
      if (isInner) {
        const depthFade = smoothstep(1.16, 1.52, bz);
        const innerPleat = Math.max(0.68, Math.min(1.12, 0.90 + pVal * 3.6));
        ao = Math.max(0.28, Math.min(0.96, (0.30 + 0.64 * depthFade) * innerPleat));
      } else {
        const pleatAo = Math.max(0.66, Math.min(1.08, 0.90 + pVal * env * 2.5));
        const waistCrease = 1.0 - 0.30 * Math.exp(-Math.pow((bz - 1.20) / 0.065, 2));
        const baseAo = 0.68 + 0.32 * smoothstep(0.0, 0.20, bz);
        ao = Math.max(0.42, Math.min(1.0, pleatAo * waistCrease * baseAo));
      }
      grid[i][j] = { pos, u, v, ao, isInner };
    }
  }

  // Compute exact 3D normals via finite differences: cross(dP/dt, dP/ds)
  for (let i = 0; i < rows; i++) {
    const iPrev = Math.max(0, i - 1);
    const iNext = Math.min(rows - 1, i + 1);
    const [br, bz, isInner] = PROFILE[i];
    for (let j = 0; j <= SEG; j++) {
      const g = grid[i][j];
      if (br <= 1e-4) {
        g.n = isInner ? [0, 0, 1] : [0, 0, -1];
        continue;
      }
      const jL = (j - 1 + SEG) % SEG;
      const jR = (j + 1) % SEG;
      const pl = grid[i][jL].pos;
      const pr = grid[i][jR].pos;
      const pd = grid[iPrev].length ? grid[iPrev][j].pos : g.pos;
      const pu = grid[iNext].length ? grid[iNext][j].pos : g.pos;
      const dT = [pr[0] - pl[0], pr[1] - pl[1], pr[2] - pl[2]];
      const dS = [pu[0] - pd[0], pu[1] - pd[1], pu[2] - pd[2]];
      let n = cross3(dT, dS);
      if (Math.hypot(n[0], n[1], n[2]) < 1e-7) {
        n = isInner ? [0, 0, 1] : [0, 0, -1];
      } else {
        n = normalize3(n);
      }
      g.n = n;
    }
  }

  const out = [];
  const push = (g) => out.push(g.pos[0], g.pos[1], g.pos[2], g.n[0], g.n[1], g.n[2], g.u, g.v, g.ao);
  for (let i = 1; i < rows; i++) {
    for (let j = 0; j < SEG; j++) {
      const a = grid[i - 1][j];
      const b = grid[i - 1][j + 1];
      const c = grid[i][j + 1];
      const d = grid[i][j];
      push(a); push(b); push(c);
      push(a); push(c); push(d);
    }
  }
  return new Float32Array(out);
}

// Build a smooth closed or open 3D tube along `pts` with parallel-transported frame
function pushTube(out, pts, radiusFn, sides, closed, vScale, aoFn) {
  const n = pts.length;
  const rings = [];
  let prevN = [0, 0, 1];
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    const p0 = closed ? pts[(i - 1 + n) % n] : pts[Math.max(0, i - 1)];
    const p1 = closed ? pts[(i + 1) % n] : pts[Math.min(n - 1, i + 1)];
    const T = normalize3([p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]]);
    let ref = Math.abs(T[2]) > 0.9 ? [1, 0, 0] : prevN;
    if (i > 0) {
      const dot = ref[0] * T[0] + ref[1] * T[1] + ref[2] * T[2];
      ref = [ref[0] - T[0] * dot, ref[1] - T[1] * dot, ref[2] - T[2] * dot];
      if (Math.hypot(ref[0], ref[1], ref[2]) < 1e-4) ref = Math.abs(T[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
    }
    const N = normalize3(cross3(cross3(T, ref), T));
    const B = normalize3(cross3(T, N));
    prevN = N;
    const rad = radiusFn(i / (closed ? n : Math.max(1, n - 1)));
    const ring = [];
    for (let s = 0; s <= sides; s++) {
      const ang = (s / sides) * Math.PI * 2;
      const ca = Math.cos(ang), sa = Math.sin(ang);
      const nx = N[0] * ca + B[0] * sa;
      const ny = N[1] * ca + B[1] * sa;
      const nz = N[2] * ca + B[2] * sa;
      ring.push({
        pos: [p[0] + nx * rad, p[1] + ny * rad, p[2] + nz * rad],
        n: [nx, ny, nz],
        u: (i / (closed ? n : Math.max(1, n - 1))) * vScale,
        v: s / sides,
        ao: aoFn ? aoFn(i / Math.max(1, n - 1), nx, ny, nz) : 0.95,
      });
    }
    rings.push(ring);
  }
  const segCount = closed ? n : n - 1;
  const pushV = (v) => out.push(v.pos[0], v.pos[1], v.pos[2], v.n[0], v.n[1], v.n[2], v.u, v.v, v.ao);
  for (let i = 0; i < segCount; i++) {
    const r0 = rings[i];
    const r1 = rings[(i + 1) % n];
    for (let s = 0; s < sides; s++) {
      pushV(r0[s]); pushV(r1[s]); pushV(r1[s + 1]);
      pushV(r0[s]); pushV(r1[s + 1]); pushV(r0[s + 1]);
    }
  }
}

function buildCollarAndKnotGeometry() {
  const out = [];
  const waistPts = (zBase, rOff, waveAmp, phase) => {
    const pts = [];
    for (let j = 0; j < SEG; j++) {
      const t = (j / SEG) * Math.PI * 2;
      const r = exteriorRadiusAt(t, zBase) + rOff;
      pts.push([r * Math.sin(t), -r * Math.cos(t), zBase + waveAmp * Math.sin(3 * t + phase)]);
    }
    return pts;
  };
  // Two snugly wrapped braided hemp drawstring strands around the cinched waist
  pushTube(out, waistPts(1.184, 0.032, 0.008, 0.2), () => 0.035, 10, true, 12, () => 0.92);
  pushTube(out, waistPts(1.226, 0.035, 0.008, 1.8), () => 0.034, 10, true, 12, () => 0.95);

  // Sculpted double-lobe front knot at t = 0
  const ky = -(exteriorRadiusAt(0, 1.20) + 0.056);
  const lobePts = (dir) => {
    const pts = [];
    for (let i = 0; i <= 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      pts.push([
        dir * 0.034 + 0.032 * Math.cos(a) * dir,
        ky - 0.016 * Math.sin(a * 0.5) - 0.008 * Math.abs(Math.sin(a)),
        1.204 + 0.032 * Math.sin(a) + dir * 0.010 * Math.cos(a),
      ]);
    }
    return pts;
  };
  pushTube(out, lobePts(-1), () => 0.030, 8, false, 2.5, () => 0.96);
  pushTube(out, lobePts(1), () => 0.030, 8, false, 2.5, () => 0.96);
  return new Float32Array(out);
}

// Push a turned 3D mesh oriented along tangent axis `dir` at origin `origin`
function pushOrientedLathe(out, origin, dir, profile, sides, ao) {
  const Z = normalize3(dir);
  const ref = Math.abs(Z[0]) > 0.85 ? [0, 1, 0] : [1, 0, 0];
  const X = normalize3(cross3(ref, Z));
  const Y = normalize3(cross3(Z, X));
  const rings = [];
  for (let i = 0; i < profile.length; i++) {
    const [rad, len, v] = profile[i];
    const pPrev = profile[Math.max(0, i - 1)];
    const pNext = profile[Math.min(profile.length - 1, i + 1)];
    const dr = pNext[0] - pPrev[0];
    const dl = pNext[1] - pPrev[1];
    const nLen = Math.hypot(dr, dl) || 1;
    const nr = dl / nLen;
    const nl = -dr / nLen;
    const ring = [];
    for (let s = 0; s <= sides; s++) {
      const ang = (s / sides) * Math.PI * 2;
      const ca = Math.cos(ang), sa = Math.sin(ang);
      const rx = X[0] * ca + Y[0] * sa;
      const ry = X[1] * ca + Y[1] * sa;
      const rz = X[2] * ca + Y[2] * sa;
      ring.push({
        pos: [
          origin[0] + Z[0] * len + rx * rad,
          origin[1] + Z[1] * len + ry * rad,
          origin[2] + Z[2] * len + rz * rad,
        ],
        n: normalize3([rx * nr + Z[0] * nl, ry * nr + Z[1] * nl, rz * nr + Z[2] * nl]),
        u: s / sides,
        v,
        ao,
      });
    }
    rings.push(ring);
  }
  const pushV = (v) => out.push(v.pos[0], v.pos[1], v.pos[2], v.n[0], v.n[1], v.n[2], v.u, v.v, v.ao);
  for (let i = 1; i < rings.length; i++) {
    for (let s = 0; s < sides; s++) {
      pushV(rings[i - 1][s]); pushV(rings[i - 1][s + 1]); pushV(rings[i][s + 1]);
      pushV(rings[i - 1][s]); pushV(rings[i][s + 1]); pushV(rings[i][s]);
    }
  }
}

const BEAD_PROFILE = [
  [0.012, -0.044, 0.00],
  [0.033, -0.038, 0.14],
  [0.045, -0.018, 0.36],
  [0.048,  0.000, 0.50],
  [0.045,  0.018, 0.64],
  [0.033,  0.038, 0.86],
  [0.012,  0.044, 1.00],
];

const TUFT_PROFILE = [
  [0.020, 0.000, 0.00],
  [0.026, 0.018, 0.15],
  [0.040, 0.056, 0.45],
  [0.056, 0.110, 0.82],
  [0.062, 0.142, 0.98],
  [0.000, 0.130, 1.00],
];

function buildTasselData(tasselL, tasselR, pourAmt) {
  const cords = [];
  const beads = [];
  const tufts = [];
  const waistFrontR = exteriorRadiusAt(0, 1.20) + 0.044;

  for (const [sign, st, len] of [[-1, tasselL, 0.34], [1, tasselR, 0.39]]) {
    const a = st?.a ?? (sign * 0.44);
    const v = st?.v ?? 0;
    const pts = [];
    for (let i = 0; i <= CORD_SEGS; i++) {
      const f = i / CORD_SEGS;
      // Subtle bend whip perpendicular to hanging cord from angular velocity
      const bend = Math.max(-0.08, Math.min(0.08, -v * 0.008)) * Math.sin(f * Math.PI);
      const ax = sign * 0.056 + Math.sin(a) * len * f + Math.cos(a) * bend;
      const az = 1.186 - Math.cos(a) * len * f * 0.92;
      const zClamped = Math.max(0.28, az);
      const approxR = Math.max(waistFrontR, exteriorRadiusAt(Math.atan2(ax, Math.max(0.2, waistFrontR)), Math.min(1.24, zClamped)));
      const outR = approxR + 0.048 + f * 0.018 + pourAmt * f * 0.085;
      const ay = -Math.sqrt(Math.max(0.04, outR * outR - ax * ax * 0.25));
      pts.push([ax, ay, zClamped]);
    }
    pushTube(cords, pts, () => 0.022, CORD_SIDES, false, 3.2, (f) => 0.88 + 0.12 * f);

    const end = pts[pts.length - 1];
    const prev = pts[pts.length - 2];
    const dir = normalize3([end[0] - prev[0], end[1] - prev[1], end[2] - prev[2]]);
    const beadCenter = [end[0] + dir[0] * 0.026, end[1] + dir[1] * 0.026, end[2] + dir[2] * 0.026];
    pushOrientedLathe(beads, beadCenter, dir, BEAD_PROFILE, 12, 0.96);

    const tuftStart = [beadCenter[0] + dir[0] * 0.042, beadCenter[1] + dir[1] * 0.042, beadCenter[2] + dir[2] * 0.042];
    pushOrientedLathe(tufts, tuftStart, dir, TUFT_PROFILE, 12, 0.92);
  }
  return {
    cords: new Float32Array(cords),
    beads: new Float32Array(beads),
    tufts: new Float32Array(tufts),
  };
}

// ---------- Procedural Canvas Textures ----------
function leatherCanvas() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const g = c.getContext('2d');
  const w = 512, h = 512;

  // Base vertical leather gradient aligned with PROFILE v:
  // v=0..0.16 warm gathered inner suede | v=0.17..0.24 worn lip | v=0.25..0.72 cognac belly | v=0.73..1.0 scuffed base
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.00, '#28140a');
  grad.addColorStop(0.05, '#4a2815');
  grad.addColorStop(0.11, '#7b4a2a');
  grad.addColorStop(0.16, '#98623a');
  grad.addColorStop(0.175, '#a86b3e');
  grad.addColorStop(0.22, '#995c34');
  grad.addColorStop(0.30, '#6c3c1f'); // cinched waist darker dye
  grad.addColorStop(0.42, '#965931');
  grad.addColorStop(0.56, '#8b512b');
  grad.addColorStop(0.72, '#734021');
  grad.addColorStop(0.86, '#522c16');
  grad.addColorStop(1.00, '#361c0d');
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);

  // Deterministic PRNG for organic patina & pebble grain
  let seed = 4219;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // Soft warm mottling / oiled leather patina (including warm inner suede lining)
  for (let i = 0; i < 480; i++) {
    const x = rnd() * w;
    const y = (0.02 + rnd() * 0.98) * h;
    const r = 10 + rnd() * 34;
    const rg = g.createRadialGradient(x, y, 0, x, y, r);
    const warm = rnd() < 0.55;
    rg.addColorStop(0, warm ? 'rgba(155,95,52,0.085)' : 'rgba(26,12,6,0.105)');
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }

  // Subtle fine pebble / suede leather grain
  for (let i = 0; i < 7200; i++) {
    const x = rnd() * w;
    const y = (0.02 + rnd() * 0.98) * h;
    const r = 0.7 + rnd() * 1.4;
    g.fillStyle = rnd() < 0.48 ? 'rgba(210,148,96,0.075)' : 'rgba(20,9,4,0.11)';
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }

  // Subtle edge scuffing / wear scratches on belly and lip
  g.lineCap = 'round';
  for (let i = 0; i < 160; i++) {
    const x = rnd() * w;
    const y = (0.18 + rnd() * 0.74) * h;
    const len = 6 + rnd() * 22;
    const ang = (rnd() - 0.5) * 1.6;
    g.strokeStyle = rnd() < 0.65 ? 'rgba(176,120,76,0.07)' : 'rgba(28,12,5,0.09)';
    g.lineWidth = 0.6 + rnd() * 0.9;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    g.stroke();
  }

  // Tooled / debossed Othala (ᛟ) rune centered dead front at u = 0.5 (x = 256).
  // Scale X down by 0.42 to compensate for UV aspect (belly circumference >> vertical span)
  // so both the rune proportions and carved stroke weight read true in 3D space.
  const cx = w * 0.5;
  const cy = h * 0.54;
  const rw = 36;
  const rh = 62;
  const strokeOthala = (ox, oy, color, width) => {
    g.save();
    g.translate(cx + ox, cy + oy);
    g.scale(0.42, 1.0);
    g.strokeStyle = color;
    g.lineWidth = width;
    g.lineJoin = 'round';
    g.lineCap = 'round';
    g.beginPath();
    // Diamond + crossed lower legs
    g.moveTo(-rw * 0.88, rh * 0.92);
    g.lineTo(rw * 0.92, -rh * 0.08);
    g.lineTo(0, -rh * 0.94);
    g.lineTo(-rw * 0.92, -rh * 0.08);
    g.lineTo(rw * 0.88, rh * 0.92);
    g.stroke();
    g.restore();
  };
  // Soft embossed rim + crisp pressed groove + warm lower bevel catch-light
  strokeOthala(0, 2.0, 'rgba(226,162,106,0.52)', 16);
  strokeOthala(0, 0, 'rgba(20,8,3,0.62)', 13.5);
  strokeOthala(0, 0, '#180903', 8.0);
  strokeOthala(0, 3.4, 'rgba(236,178,124,0.48)', 3.2);

  return c;
}

function hempCanvas() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#9c8256';
  g.fillRect(0, 0, 128, 128);
  // Diagonal braided hemp strands
  for (let i = -128; i < 256; i += 16) {
    g.strokeStyle = '#5a4326';
    g.lineWidth = 6;
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 128, 128); g.stroke();
    g.strokeStyle = '#ccb383';
    g.lineWidth = 5;
    g.beginPath(); g.moveTo(i + 7, 0); g.lineTo(i + 135, 128); g.stroke();
    g.strokeStyle = '#e0caa0';
    g.lineWidth = 2;
    g.beginPath(); g.moveTo(i + 6, 0); g.lineTo(i + 134, 128); g.stroke();
  }
  return c;
}

function beadCanvas() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 64);
  grad.addColorStop(0.0, '#2a160c');
  grad.addColorStop(0.32, '#623d22');
  grad.addColorStop(0.55, '#4c2c17');
  grad.addColorStop(1.0, '#1e0e06');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  let seed = 911;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 28; i++) {
    g.strokeStyle = rnd() < 0.5 ? 'rgba(20,9,4,0.22)' : 'rgba(130,85,48,0.16)';
    g.lineWidth = 1 + rnd() * 1.6;
    const x = rnd() * 64;
    g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 4, 22, x - 4, 42, x, 64); g.stroke();
  }
  return c;
}

function tuftCanvas() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#9a7e51';
  g.fillRect(0, 0, 64, 64);
  for (let x = 0; x < 64; x += 3) {
    g.fillStyle = x % 6 === 0 ? '#5b4326' : (x % 9 === 0 ? '#d8c094' : '#b49869');
    g.fillRect(x, 0, 2, 64);
  }
  return c;
}

// ---------- 4x4 / 3x3 Transform helpers (column-major) ----------
function mul4(a, b) {
  const out = new Float32Array(16);
  for (let col = 0; col < 4; col++) {
    const b0 = b[col * 4], b1 = b[col * 4 + 1], b2 = b[col * 4 + 2], b3 = b[col * 4 + 3];
    out[col * 4] = a[0] * b0 + a[4] * b1 + a[8] * b2 + a[12] * b3;
    out[col * 4 + 1] = a[1] * b0 + a[5] * b1 + a[9] * b2 + a[13] * b3;
    out[col * 4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
    out[col * 4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
  }
  return out;
}

function matTranslate(x, y, z) {
  const m = new Float32Array(16);
  m[0] = m[5] = m[10] = m[15] = 1;
  m[12] = x; m[13] = y; m[14] = z;
  return m;
}

function matScale(sx, sy, sz) {
  const m = new Float32Array(16);
  m[0] = sx; m[5] = sy; m[10] = sz; m[15] = 1;
  return m;
}

function matRotAxis(ux, uy, uz, rad) {
  const l = Math.hypot(ux, uy, uz) || 1;
  const x = ux / l, y = uy / l, z = uz / l;
  const c = Math.cos(rad), s = Math.sin(rad), t = 1 - c;
  const m = new Float32Array(16);
  m[0] = t * x * x + c;     m[4] = t * x * y - s * z; m[8]  = t * x * z + s * y; m[12] = 0;
  m[1] = t * x * y + s * z; m[5] = t * y * y + c;     m[9]  = t * y * z - s * x; m[13] = 0;
  m[2] = t * x * z - s * y; m[6] = t * y * z + s * x; m[10] = t * z * z + c;     m[14] = 0;
  m[3] = 0;                 m[7] = 0;                 m[11] = 0;                 m[15] = 1;
  return m;
}

function buildModelMatrix(bag) {
  const pourAmt = bag.pourAmt || 0;
  const sq = bag.sq || 0;
  const rx = bag.tiltX || 0;
  const ry = bag.tiltY || 0;
  const rz = bag.rotZ || 0;
  const liftZ = (bag.liftZ || 0) + pourAmt * POUR_LIFT;
  const [vx, vy, vz] = shapeOf(bag.kind);
  const sx = (1 + sq) * vx;
  const sy = (1 + sq) * vy;
  const sz = (1 - sq * 0.85) * vz;

  let m = matTranslate(bag.x || 0, bag.y || 0, liftZ + PIVOT_Z * vz);
  if (pourAmt > 0.0005) {
    const px = bag.pourDirX ?? 1;
    const py = bag.pourDirY ?? 0;
    const pLen = Math.hypot(px, py) || 1;
    // Axis (-py, px, 0) tips local +Z directly toward (px, py)
    m = mul4(m, matRotAxis(-py / pLen, px / pLen, 0, pourAmt * POUR_ANGLE));
  }
  if (Math.abs(rz) > 1e-4) m = mul4(m, matRotAxis(0, 0, 1, rz));
  if (Math.abs(rx) > 1e-4) m = mul4(m, matRotAxis(1, 0, 0, rx));
  if (Math.abs(ry) > 1e-4) m = mul4(m, matRotAxis(0, 1, 0, ry));
  m = mul4(m, matScale(sx, sy, sz));
  m = mul4(m, matTranslate(0, 0, -PIVOT_Z));
  return m;
}

// A stretched bag needs its normals stretched the other way.
function normalFix(mat, kind) {
  const s = shapeOf(kind);
  return mat.map((v, i) => v / (s[Math.floor(i / 3)] ** 2));
}

function upperLeftMat3(m) {
  return new Float32Array([
    m[0], m[1], m[2],
    m[4], m[5], m[6],
    m[8], m[9], m[10],
  ]);
}

function transformPoint(m, p) {
  return {
    x: m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12],
    y: m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13],
    z: m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14],
  };
}

/** Exact world position of the pouch's open mouth for spawning cast rune stones. */
export function getMouthWorld(bagState) {
  const m = buildModelMatrix(bagState || {});
  return transformPoint(m, [0, 0, MOUTH_Z]);
}

/** Transformed world bounding corners and center for exact screen-space hit-box projection. */
export function getBagWorldCorners(bagState) {
  const m = buildModelMatrix(bagState || {});
  const hr = RUNE_BAG.r * 0.94;
  const tr = RUNE_BAG.r * 0.72;
  const corners = [
    [-hr, -hr, 0],
    [hr, -hr, 0],
    [-hr, hr, 0],
    [hr, hr, 0],
    [-tr, -tr, RUNE_BAG.h],
    [tr, -tr, RUNE_BAG.h],
    [-tr, tr, RUNE_BAG.h],
    [tr, tr, RUNE_BAG.h],
  ].map((p) => transformPoint(m, p));
  return { corners, center: transformPoint(m, [0, 0, PIVOT_Z]) };
}

// Linen bags wear their label flat on the front: the picture is laid straight through the pouch, and
// the back, sides and inside take the plain cloth at the picture's edges.
function frontProjected(data) {
  const out = data.slice();
  for (let i = 0; i < out.length; i += 9) {
    const x = out[i], y = out[i + 1], z = out[i + 2];
    const inside = Math.hypot(x, y) < 0.42 && z > 1.1;
    out[i + 6] = inside ? 0.01 : y > 0.02 ? (x < 0 ? 0.01 : 0.99) : 0.5 + x / 1.84;
    out[i + 7] = 1 - z / 1.6;
  }
  return out;
}

function clothCanvas(base, thread, size = 1024) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, size, size);
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  g.strokeStyle = thread;
  for (let i = 0; i < size * 6; i++) {
    const x = rnd() * size, y = rnd() * size, len = 4 + rnd() * 22, across = i % 2;
    g.globalAlpha = 0.08 + rnd() * 0.22; g.lineWidth = 0.6 + rnd() * 1.4;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (across ? len : 0), y + (across ? 0 : len)); g.stroke();
  }
  g.globalAlpha = 1;
  return c;
}

// the label printed into the weave; the picture maps 1.84 wide by 1.6 tall before the bag is reshaped
function labelCanvas(img) {
  const c = clothCanvas('#e2d6bb', '#8d7a58');
  const g = c.getContext('2d');
  const tall = 1.3, wide = tall * (img.width / img.height);
  const w = (wide / (1.84 * 0.82)) * 1024, h = (tall / (1.6 * 1.3)) * 1024;
  g.globalCompositeOperation = 'multiply';
  g.drawImage(img, 512 - w / 2, (1 - 1.45 / (1.6 * 1.3)) * 1024, w, h);
  return c;
}

function tagCanvas(mark) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#c0996a'; g.fillRect(0, 0, 256, 256);
  if (mark) g.drawImage(mark, 44, 44, 168, 168);
  return c;
}

// A kraft swing tag, a rounded diamond hung out to the side on its own cord so it never covers the label.
const TAG_AT = [-0.98, -0.58, 0.46];
function tagData(kind) {
  const [vx, , vz] = shapeOf(kind), R = 0.27, out = [];
  const ring = Array.from({ length: 40 }, (_, i) => {
    const a = (i / 40) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), k = (Math.abs(c) ** 1.25 + Math.abs(s) ** 1.25) ** -0.8;
    return [c * k, s * k];
  });
  const push = ([dx, dz]) => out.push(TAG_AT[0] + (dx * R) / vx, TAG_AT[1], TAG_AT[2] - (R * 0.85 - dz * R) / vz,
    0, -1, 0.25, 0.5 + dx * 0.5, 0.5 - dz * 0.5, 1);
  ring.forEach((p, i) => { push([0, 0]); push(p); push(ring[(i + 1) % ring.length]); });
  return new Float32Array(out);
}
function tagCord() {
  const out = [];
  pushTube(out, [[-0.06, -0.52, 1.19], [-0.34, -0.66, 1.08], [-0.62, -0.74, 0.86], [-0.84, -0.7, 0.64], TAG_AT], () => 0.018, 8, false, 4, () => 0.95);
  return new Float32Array(out);
}

export function createRuneBagProp(renderer) {
  const gl = renderer.gl;
  const compile = (type, src, label) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      console.error(`rune-bag shader ${label}:`, gl.getShaderInfoLog(s));
    }
    return s;
  };
  const link = (vs, fs, label) => {
    const p = gl.createProgram();
    gl.attachShader(p, vs);
    gl.attachShader(p, fs);
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      console.error(`rune-bag program ${label}:`, gl.getProgramInfoLog(p));
    }
    return p;
  };

  const prog = link(
    compile(gl.VERTEX_SHADER, POUCH_VERT, 'pouch-vs'),
    compile(gl.FRAGMENT_SHADER, POUCH_FRAG, 'pouch-fs'),
    'pouch'
  );
  const at = {};
  for (const n of ['aPos', 'aNormal', 'aUv', 'aAo']) at[n] = gl.getAttribLocation(prog, n);
  for (const n of ['uViewProj', 'uModel', 'uNormalMat', 'uBellyLag', 'uTex', 'uEye', 'uLightDir', 'uLamp', 'uLit', 'uFlicker', 'uSpec', 'uRim']) {
    at[n] = gl.getUniformLocation(prog, n);
  }

  const sProg = link(
    compile(gl.VERTEX_SHADER, SHADOW_VERT, 'shadow-vs'),
    compile(gl.FRAGMENT_SHADER, SHADOW_FRAG, 'shadow-fs'),
    'shadow'
  );
  const sLoc = { aPos: gl.getAttribLocation(sProg, 'aPos') };
  for (const n of ['uViewProj', 'uCenter', 'uScale', 'uOpacity', 'uSoft']) sLoc[n] = gl.getUniformLocation(sProg, n);

  const makeStaticVbo = (data) => {
    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return { vbo, count: data.length / 9 };
  };
  const makeDynamicVbo = () => ({ vbo: gl.createBuffer(), count: 0 });

  const pouchMesh = makeStaticVbo(buildPouchGeometry());
  const collarMesh = makeStaticVbo(buildCollarAndKnotGeometry());
  const cordMesh = makeDynamicVbo();
  const beadMesh = makeDynamicVbo();
  const tuftMesh = makeDynamicVbo();
  let tagMesh = null, tagString = null;
  let linenMesh = null, cotton = null, tagTex = null;
  const labels = new Map(); // kind -> texture, once its picture has arrived
  const load = (url, then) => { const img = new Image(); img.onload = () => then(img); img.src = url; };
  const linen = (kind) => {
    if (!linenMesh) {
      linenMesh = makeStaticVbo(frontProjected(buildPouchGeometry()));
      cotton = renderer._createTextureFromCanvas(clothCanvas('#efe7d4', '#a8987a', 256), { repeat: true });
      tagTex = renderer._createTextureFromCanvas(tagCanvas(null));
      tagString = makeStaticVbo(tagCord());
      load('/table/tag-mark.webp', (img) => { tagTex = renderer._createTextureFromCanvas(tagCanvas(img)); });
    }
    if (!labels.has(kind)) {
      labels.set(kind, renderer._createTextureFromCanvas(clothCanvas('#e2d6bb', '#8d7a58')));
      load(BAGS[kind].label, (img) => labels.set(kind, renderer._createTextureFromCanvas(labelCanvas(img))));
    }
    return labels.get(kind);
  };

  const leatherTex = renderer._createTextureFromCanvas(leatherCanvas(), { repeat: false });
  const hempTex = renderer._createTextureFromCanvas(hempCanvas(), { repeat: true });
  const beadTex = renderer._createTextureFromCanvas(beadCanvas(), { repeat: true });
  const tuftTex = renderer._createTextureFromCanvas(tuftCanvas(), { repeat: true });

  const bindMesh = (m) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, m.vbo);
    gl.enableVertexAttribArray(at.aPos);
    gl.vertexAttribPointer(at.aPos, 3, gl.FLOAT, false, 36, 0);
    gl.enableVertexAttribArray(at.aNormal);
    gl.vertexAttribPointer(at.aNormal, 3, gl.FLOAT, false, 36, 12);
    gl.enableVertexAttribArray(at.aUv);
    gl.vertexAttribPointer(at.aUv, 2, gl.FLOAT, false, 36, 24);
    gl.enableVertexAttribArray(at.aAo);
    gl.vertexAttribPointer(at.aAo, 1, gl.FLOAT, false, 36, 32);
    gl.drawArrays(gl.TRIANGLES, 0, m.count);
  };

  const uploadDynamic = (m, data) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, m.vbo);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
    m.count = data.length / 9;
  };

  return {
    draw(bag, { lit = 0, lamp = [3.6, 2.7, 2.9] } = {}) {
      if (!bag?.visible) return;
      const pourAmt = bag.pourAmt || 0;
      const liftZ = (bag.liftZ || 0) + pourAmt * POUR_LIFT;
      const ld = renderer.lightDir;
      const invZ = 1 / Math.max(0.25, ld[2]);
      const shadowOff = 0.48 + liftZ * 0.65;
      const sx = (bag.x || 0) - ld[0] * invZ * shadowOff;
      const sy = (bag.y || 0) - ld[1] * invZ * shadowOff;
      const shadowFade = bag.shadowFade ?? 1;
      const spread = 1.0 + Math.min(0.45, liftZ * 0.26);

      // 1. Directional cast drop shadow + grounded contact AO directly under the base
      if (shadowFade > 0.01) {
        gl.depthMask(false);
        gl.useProgram(sProg);
        gl.bindBuffer(gl.ARRAY_BUFFER, renderer.shadowVbo);
        gl.enableVertexAttribArray(sLoc.aPos);
        gl.vertexAttribPointer(sLoc.aPos, 2, gl.FLOAT, false, 0, 0);
        gl.uniformMatrix4fv(sLoc.uViewProj, false, renderer.viewProj);

        // Cast drop shadow along light direction
        gl.uniform3f(sLoc.uCenter, sx, sy, 0.004);
        gl.uniform2f(sLoc.uScale, RUNE_BAG.r * 1.52 * spread, RUNE_BAG.r * 1.40 * spread);
        gl.uniform1f(sLoc.uOpacity, Math.max(0.26, 0.58 - liftZ * 0.24) * shadowFade);
        gl.uniform1f(sLoc.uSoft, Math.min(0.95, 0.28 + liftZ * 0.50));
        gl.drawArrays(gl.TRIANGLES, 0, 6);

        // Tight contact shadow anchoring the weighted leather base to the cloth
        const contactOp = Math.max(0, (1 - liftZ * 2.0) * 0.54) * shadowFade;
        if (contactOp >= 0.01) {
          gl.uniform3f(sLoc.uCenter, (bag.x || 0) + 0.06, (bag.y || 0) - 0.04, 0.0045);
          gl.uniform2f(sLoc.uScale, RUNE_BAG.r * 1.12, RUNE_BAG.r * 1.08);
          gl.uniform1f(sLoc.uOpacity, contactOp);
          gl.uniform1f(sLoc.uSoft, 0.15);
          gl.drawArrays(gl.TRIANGLES, 0, 6);
        }
        gl.depthMask(true);
      }

      // 2. Sculpted 3D leather pouch, collar, knot, and live swinging tassels
      const model = buildModelMatrix(bag);
      const normalMat = normalFix(upperLeftMat3(model), bag.kind);
      const td = buildTasselData(bag.tasselL, bag.tasselR, pourAmt);
      uploadDynamic(cordMesh, td.cords);
      uploadDynamic(beadMesh, td.beads);
      uploadDynamic(tuftMesh, td.tufts);

      gl.useProgram(prog);
      gl.uniformMatrix4fv(at.uViewProj, false, renderer.viewProj);
      gl.uniformMatrix4fv(at.uModel, false, model);
      gl.uniformMatrix3fv(at.uNormalMat, false, normalMat);
      gl.uniform2f(at.uBellyLag, bag.bellyX || 0, bag.bellyY || 0);
      gl.uniform3fv(at.uEye, renderer.eyePos);
      gl.uniform3fv(at.uLightDir, ld);
      gl.uniform3fv(at.uLamp, lamp);
      gl.uniform1f(at.uLit, lit);
      gl.uniform1f(at.uFlicker, renderer.candleFlicker?.[0] || 0);
      gl.uniform1i(at.uTex, 0);
      gl.activeTexture(gl.TEXTURE0);

      const cloth = BAGS[bag.kind]?.label ? linen(bag.kind) : null;
      // Leather body, or printed linen
      gl.bindTexture(gl.TEXTURE_2D, cloth || leatherTex);
      gl.uniform1f(at.uSpec, cloth ? 0.08 : 0.78);
      gl.uniform1f(at.uRim, cloth ? 0.06 : 0.34);
      bindMesh(cloth ? linenMesh : pouchMesh);

      // Braided collar + front knot + swinging hanging cords
      gl.bindTexture(gl.TEXTURE_2D, cloth ? cotton : hempTex);
      gl.uniform1f(at.uSpec, 0.22);
      gl.uniform1f(at.uRim, 0.20);
      bindMesh(collarMesh);
      if (!cloth) bindMesh(cordMesh); // hanging cords would cross a printed label

      // Turned walnut toggle beads
      gl.bindTexture(gl.TEXTURE_2D, cloth ? cotton : beadTex);
      gl.uniform1f(at.uSpec, 1.35);
      gl.uniform1f(at.uRim, 0.28);
      if (!cloth) bindMesh(beadMesh);

      // Flared frayed hemp tassel tufts
      gl.bindTexture(gl.TEXTURE_2D, cloth ? cotton : tuftTex);
      gl.uniform1f(at.uSpec, 0.14);
      gl.uniform1f(at.uRim, 0.24);
      if (!cloth) bindMesh(tuftMesh);

      if (cloth) {
        tagMesh ||= makeStaticVbo(tagData('celestial-tiles')); // both linen bags are cut the same
        bindMesh(tagString);
        gl.bindTexture(gl.TEXTURE_2D, tagTex);
        bindMesh(tagMesh);
      }

      // Restore clean GL state for subsequent card/prop draws
      gl.disableVertexAttribArray(at.aAo);
      gl.depthMask(true);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(renderer.cardProg);
    },
  };
}
