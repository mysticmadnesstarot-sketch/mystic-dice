import { createCandleProp } from './candle-prop.js?v=7';
import { createCenserProp } from './censer-prop.js?v=52';
import { createRuneBagProp } from './rune-bag-prop.js?v=6';
import { isBag } from '../../table/bags.js';
import { DISSOLVE_GLSL, MatWisps } from './mat-dissolve.js?v=1';
import { CARD_W, CARD_H, CARD_T } from '../engine/physics-sim.js?v=313';
import {
  createCardBackCanvas,
  createCardFrontCanvas,
  createReadingClothCanvas,
} from './card-artwork.js';
import { CARD_ZONES } from '../engine/deck-model.js?v=280';
import { getDiceBoxCanvases } from '../../table/wood.js?v=251';

// ---------- Minimal 4x4 column-major matrix math ----------
function mat4Identity() {
  const m = new Float32Array(16);
  m[0] = m[5] = m[10] = m[15] = 1;
  return m;
}

function mat4Multiply(a, b, out = new Float32Array(16)) {
  for (let col = 0; col < 4; col++) {
    const b0 = b[col * 4];
    const b1 = b[col * 4 + 1];
    const b2 = b[col * 4 + 2];
    const b3 = b[col * 4 + 3];
    out[col * 4] = a[0] * b0 + a[4] * b1 + a[8] * b2 + a[12] * b3;
    out[col * 4 + 1] = a[1] * b0 + a[5] * b1 + a[9] * b2 + a[13] * b3;
    out[col * 4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
    out[col * 4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
  }
  return out;
}

function mat4Perspective(fovRad, aspect, near, far) {
  const f = 1 / Math.tan(fovRad * 0.5);
  const nf = 1 / (near - far);
  const m = new Float32Array(16);
  m[0] = f / aspect;
  m[5] = f;
  m[10] = (far + near) * nf;
  m[11] = -1;
  m[14] = 2 * far * near * nf;
  return m;
}

function mat4LookAt(eye, target, up) {
  let zx = eye[0] - target[0];
  let zy = eye[1] - target[1];
  let zz = eye[2] - target[2];
  let len = Math.hypot(zx, zy, zz) || 1;
  zx /= len;
  zy /= len;
  zz /= len;

  let xx = up[1] * zz - up[2] * zy;
  let xy = up[2] * zx - up[0] * zz;
  let xz = up[0] * zy - up[1] * zx;
  len = Math.hypot(xx, xy, xz) || 1;
  xx /= len;
  xy /= len;
  xz /= len;

  const yx = zy * xz - zz * xy;
  const yy = zz * xx - zx * xz;
  const yz = zx * xy - zy * xx;

  const m = new Float32Array(16);
  m[0] = xx; m[4] = xy; m[8] = xz; m[12] = -(xx * eye[0] + xy * eye[1] + xz * eye[2]);
  m[1] = yx; m[5] = yy; m[9] = yz; m[13] = -(yx * eye[0] + yy * eye[1] + yz * eye[2]);
  m[2] = zx; m[6] = zy; m[10] = zz; m[14] = -(zx * eye[0] + zy * eye[1] + zz * eye[2]);
  m[3] = 0;  m[7] = 0;  m[11] = 0;  m[15] = 1;
  return m;
}

function mat4Invert(a) {
  const out = new Float32Array(16);
  const a00 = a[0], a01 = a[1], a02 = a[2], a03 = a[3];
  const a10 = a[4], a11 = a[5], a12 = a[6], a13 = a[7];
  const a20 = a[8], a21 = a[9], a22 = a[10], a23 = a[11];
  const a30 = a[12], a31 = a[13], a32 = a[14], a33 = a[15];

  const b00 = a00 * a11 - a01 * a10;
  const b01 = a00 * a12 - a02 * a10;
  const b02 = a00 * a13 - a03 * a10;
  const b03 = a01 * a12 - a02 * a11;
  const b04 = a01 * a13 - a03 * a11;
  const b05 = a02 * a13 - a03 * a12;
  const b06 = a20 * a31 - a21 * a30;
  const b07 = a20 * a32 - a22 * a30;
  const b08 = a20 * a33 - a23 * a30;
  const b09 = a21 * a32 - a22 * a31;
  const b10 = a21 * a33 - a23 * a31;
  const b11 = a22 * a33 - a23 * a32;

  let det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
  if (!det) return mat4Identity();
  det = 1 / det;

  out[0] = (a11 * b11 - a12 * b10 + a13 * b09) * det;
  out[1] = (a02 * b10 - a01 * b11 - a03 * b09) * det;
  out[2] = (a31 * b05 - a32 * b04 + a33 * b03) * det;
  out[3] = (a22 * b04 - a21 * b05 - a23 * b03) * det;
  out[4] = (a12 * b08 - a10 * b11 - a13 * b07) * det;
  out[5] = (a00 * b11 - a02 * b08 + a03 * b07) * det;
  out[6] = (a32 * b02 - a30 * b05 - a33 * b01) * det;
  out[7] = (a20 * b05 - a22 * b02 + a23 * b01) * det;
  out[8] = (a10 * b10 - a11 * b08 + a13 * b06) * det;
  out[9] = (a01 * b08 - a00 * b10 - a03 * b06) * det;
  out[10] = (a30 * b04 - a31 * b02 + a33 * b00) * det;
  out[11] = (a21 * b02 - a20 * b04 - a23 * b00) * det;
  out[12] = (a11 * b07 - a10 * b09 - a12 * b06) * det;
  out[13] = (a00 * b09 - a01 * b07 + a02 * b06) * det;
  out[14] = (a31 * b01 - a30 * b03 - a32 * b00) * det;
  out[15] = (a20 * b03 - a21 * b01 + a22 * b00) * det;
  return out;
}

/**
 * Builds model matrix T(x,y,z) * R(quat) when a card uses quaternion orientation,
 * or T(x,y,z) * Rz(rz) * Ry(ry) * Rx(rx) otherwise.
 */
function buildCardModelMatrixFromBody(body, out = new Float32Array(16)) {
  if (body.quat) {
    const [qx, qy, qz, qw] = body.quat;
    const xx = qx * qx, yy = qy * qy, zz = qz * qz;
    const xy = qx * qy, xz = qx * qz, yz = qy * qz;
    const wx = qw * qx, wy = qw * qy, wz = qw * qz;

    out[0] = 1 - 2 * (yy + zz); out[4] = 2 * (xy - wz);     out[8]  = 2 * (xz + wy);     out[12] = body.x;
    out[1] = 2 * (xy + wz);     out[5] = 1 - 2 * (xx + zz); out[9]  = 2 * (yz - wx);     out[13] = body.y;
    out[2] = 2 * (xz - wy);     out[6] = 2 * (yz + wx);     out[10] = 1 - 2 * (xx + yy); out[14] = body.z;
    out[3] = 0;                 out[7] = 0;                 out[11] = 0;                 out[15] = 1;
    return out;
  }
  return buildCardModelMatrix(body.x, body.y, body.z, body.rx, body.ry, body.rz, out);
}

/**
 * Builds model matrix T(x,y,z) * Rz(rz) * Ry(ry) * Rx(rx).
 */
function buildCardModelMatrix(x, y, z, rx, ry, rz, out = new Float32Array(16)) {
  const cx = Math.cos(rx), sx = Math.sin(rx);
  const cy = Math.cos(ry), sy = Math.sin(ry);
  const cz = Math.cos(rz), sz = Math.sin(rz);

  // R = Rz * Ry * Rx
  const r00 = cz * cy;
  const r01 = cz * sy * sx - sz * cx;
  const r02 = cz * sy * cx + sz * sx;

  const r10 = sz * cy;
  const r11 = sz * sy * sx + cz * cx;
  const r12 = sz * sy * cx - cz * sx;

  const r20 = -sy;
  const r21 = cy * sx;
  const r22 = cy * cx;

  out[0] = r00; out[4] = r01; out[8] = r02; out[12] = x;
  out[1] = r10; out[5] = r11; out[9] = r12; out[13] = y;
  out[2] = r20; out[6] = r21; out[10] = r22; out[14] = z;
  out[3] = 0;   out[7] = 0;   out[11] = 0;   out[15] = 1;
  return out;
}

function buildBoxModelMatrix(x, y, z, rx, ry, rz, sx, sy, sz, out = new Float32Array(16)) {
  buildCardModelMatrix(x, y, z, rx, ry, rz, out);
  out[0] *= sx; out[1] *= sx; out[2] *= sx;
  out[4] *= sy; out[5] *= sy; out[6] *= sy;
  out[8] *= sz; out[9] *= sz; out[10] *= sz;
  return out;
}

function unprojectPoint(invVP, ndcX, ndcY, ndcZ) {
  const x = invVP[0] * ndcX + invVP[4] * ndcY + invVP[8] * ndcZ + invVP[12];
  const y = invVP[1] * ndcX + invVP[5] * ndcY + invVP[9] * ndcZ + invVP[13];
  const z = invVP[2] * ndcX + invVP[6] * ndcY + invVP[10] * ndcZ + invVP[14];
  const w = invVP[3] * ndcX + invVP[7] * ndcY + invVP[11] * ndcZ + invVP[15];
  const invW = w ? 1 / w : 1;
  return [x * invW, y * invW, z * invW];
}

// ---------- Shaders ----------
const VERT_SRC = `
  attribute vec3 aPos;
  attribute vec3 aNormal;
  attribute vec2 aUv;

  uniform mat4 uModel;
  uniform mat4 uViewProj;
  uniform float uBend;
  uniform vec2 uHalf; // half card width/height, so bends fit every deck size
  uniform float uBendX;
  uniform float uTwist;

  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying vec2 vUv;

  void main() {
    vec3 pos = aPos;
    vec3 norm = aNormal;
    float nx = pos.x / uHalf.x;
    float ny = pos.y / uHalf.y;
    float dzdx = 0.0;
    float dzdy = 0.0;

    if (abs(uBend) > 0.0005) {
      pos.z += uBend * (ny * ny);
      dzdy += (2.0 * uBend * ny) / uHalf.y;
    }
    if (abs(uBendX) > 0.0005) {
      // Zero at both outer edges (nx = +-1) so a grounded edge kisses the table while the card bows!
      pos.z += uBendX * (nx * nx - 1.0);
      dzdx += (2.0 * uBendX * nx) / uHalf.x;
    }
    if (abs(uTwist) > 0.0005) {
      pos.z += uTwist * nx * ny;
      dzdx += (uTwist * ny) / uHalf.x;
      dzdy += (uTwist * nx) / uHalf.y;
    }
    if (abs(norm.z) > 0.5 && (abs(dzdx) > 0.0001 || abs(dzdy) > 0.0001)) {
      norm = normalize(vec3(-dzdx * norm.z, -dzdy * norm.z, norm.z));
    }

    vec4 wp = uModel * vec4(pos, 1.0);
    vWorldPos = wp.xyz;
    vNormal = normalize((uModel * vec4(norm, 0.0)).xyz);
    vUv = aUv;
    gl_Position = uViewProj * wp;
  }
`;

const FRAG_SRC = `
  precision mediump float;

  uniform sampler2D uTex;
  uniform sampler2D uFoilTex;
  uniform sampler2D uSpotUvTex;
  uniform float uUseTex;
  uniform float uHasFoil;
  uniform float uHasSpotUv;
  uniform vec4 uColor;
  uniform vec3 uLightDir;
  uniform vec3 uEyePos;
  uniform float uSpecStrength;
  uniform float uHighlight;
  uniform vec3 uFoilColor;
  uniform vec3 uFoilShadow;
  uniform vec3 uFoilHighlight;
  uniform float uTime;
  uniform vec2 uTiltLight;
  uniform vec3 uCandlePos;
  uniform vec2 uCandleFlicker;
  uniform float uLinen;
  uniform vec2 uLinenFreq;
  uniform float uLinenDetail;
  uniform float uDissolve;

  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying vec2 vUv;

  void main() {
    vec4 base = uUseTex > 0.5 ? texture2D(uTex, vUv) * uColor : uColor;
    vec3 N = normalize(vNormal);
    vec3 L = normalize(uLightDir);
    vec3 V = normalize(uEyePos - vWorldPos);
    vec3 H = normalize(L + V);

    // Candlelit reading table matching Mystic Dice:
    // warm ambient (0xfff2e0) + flickering upper-left key candle (0xffe8ca) + local right-side fill candle (0xffdbad)
    float keyInt = 0.56 + uCandleFlicker.x * 0.58;
    float fillInt = 0.44 + uCandleFlicker.y * 0.52;

    float diff = max(dot(N, L), 0.0);
    float spec = pow(max(dot(N, H), 0.0), 28.0) * uSpecStrength;

    vec3 toCandle = uCandlePos - vWorldPos;
    float cDist = length(toCandle);
    vec3 Lc = toCandle / max(cDist, 0.001);
    vec3 Hc = normalize(Lc + V);
    float cAtten = 1.0 / (1.0 + 0.030 * cDist * cDist);
    float cDiff = max(dot(N, Lc), 0.0) * cAtten * fillInt;
    float cSpec = pow(max(dot(N, Hc), 0.0), 22.0) * uSpecStrength * cAtten * fillInt;

    vec3 ambientCol = vec3(0.47, 0.44, 0.40);
    vec3 keyCol = vec3(1.04, 0.94, 0.81);
    vec3 fillCol = vec3(1.02, 0.86, 0.66);

    vec3 lit =
      base.rgb * (ambientCol + diff * keyInt * keyCol + cDiff * fillCol) +
      vec3(1.0, 0.90, 0.74) * (spec * (0.92 + uCandleFlicker.x * 0.7)) +
      vec3(1.0, 0.84, 0.62) * (cSpec * 0.95);

    // Linen card stock: a matte card whose woven threads catch tiny warm candlelit glints as it moves.
    // The glints only appear when the card is big enough on screen for the weave to read.
    if (uLinen > 0.5) {
      vec2 q = vUv * uLinenFreq;
      float over = mod(floor(q.x) + floor(q.y), 2.0);
      vec2 slope = mix(vec2(0.0, sin(q.y * 6.2832)), vec2(sin(q.x * 6.2832), 0.0), over);
      vec3 Nl = normalize(N + vec3(slope * 0.28 * uLinenDetail, 0.0));
      float nh = max(dot(Nl, H), 0.0);
      float nhc = max(dot(Nl, Hc), 0.0);
      float glint = pow(nh, 46.0) * (1.0 + uCandleFlicker.x * 0.65) + pow(nhc, 34.0) * cAtten * fillInt * 0.85;
      lit += vec3(1.0, 0.93, 0.80) * glint * 0.26 * uLinenDetail;
    }

    // 1. Raised glossy clear/black Spot UV varnish layer (e.g. matte obsidian card back + glossy Cheshire Cat & mushrooms)
    if (uHasSpotUv > 0.5) {
      float uvMask = texture2D(uSpotUvTex, vUv).r;
      if (uvMask > 0.015) {
        // 2-tap raised UV lacquer edge catchlight so fine whiskers, gills, and filigree feel physically embossed
        vec2 uvTexel = vec2(1.0 / 560.0, 1.0 / 967.0);
        float dUx = texture2D(uSpotUvTex, vUv + vec2(uvTexel.x, 0.0)).r - uvMask;
        float dUy = texture2D(uSpotUvTex, vUv + vec2(0.0, uvTexel.y)).r - uvMask;
        vec3 Nu = normalize(N + vec3(-dUx * 0.45, dUy * 0.45, 0.0));

        float uvDrift = sin(uTime * 0.58) * 0.42;
        float uvDrift2 = cos(uTime * 0.39) * 0.34;
        vec3 L1 = normalize(uLightDir + vec3(uTiltLight.x * 0.85 + uvDrift * 0.55, uTiltLight.y * 0.85 + uvDrift2 * 0.45, 0.0));
        vec3 L2 = normalize(Lc + vec3(uTiltLight.x * 0.45 - uvDrift * 0.35, uTiltLight.y * 0.45 + uvDrift2 * 0.30, 0.12));
        vec3 H1 = normalize(L1 + V);
        vec3 H2 = normalize(L2 + V);
        vec3 Ru = reflect(-V, Nu);

        float uvCoord =
          dot(vUv - vec2(0.5), vec2(2.8, 1.8)) +
          dot(vWorldPos.xy, vec2(0.36, 0.24)) +
          dot(Ru.xy, vec2(3.1, 2.5)) +
          uTiltLight.x * 2.1 - uTiltLight.y * 1.5;
        float uvSweep = pow(0.5 + 0.5 * sin(uvCoord * 1.85 + uvDrift * 1.75), 3.2);
        float uvSpec1 = pow(max(dot(Nu, H1), 0.0), 38.0) * (1.0 + uCandleFlicker.x * 0.7);
        float uvSpec2 = pow(max(dot(Nu, H2), 0.0), 14.0) * (1.0 + uCandleFlicker.y * 0.65);
        float uvFresnel = pow(1.0 - max(dot(Nu, V), 0.0), 2.1);

        // Rich wet obsidian lacquer base + crisp warm candlelit clear-coat highlight sweeping across the raised UV
        float gloss = uvSpec1 * 0.95 + uvSpec2 * 0.48 + uvSweep * 0.44 + uvFresnel * 0.38;
        vec3 wetBase = lit * 0.92 + vec3(0.050, 0.044, 0.052);
        vec3 lacquer = wetBase + vec3(1.0, 0.93, 0.86) * gloss * 0.68;
        lit = mix(lit, lacquer, smoothstep(0.03, 0.66, uvMask));
      }
    }

    // 2. Real-time hot-stamped metallic foil shimmer layer (reacts to 3D tilt, flip, bend, and flickering candlelight)
    if (uHasFoil > 0.5) {
      float foilRaw = texture2D(uFoilTex, vUv).r;
      if (foilRaw > 0.015) {
        // Subtle 2-tap embossed micro-bevel along foil stroke edges so foil looks physically stamped
        vec2 texel = vec2(1.0 / 560.0, 1.0 / 967.0);
        float dFx = texture2D(uFoilTex, vUv + vec2(texel.x, 0.0)).r - foilRaw;
        float dFy = texture2D(uFoilTex, vUv + vec2(0.0, texel.y)).r - foilRaw;
        vec3 Nf = normalize(N + vec3(-dFx * 0.32, dFy * 0.32, 0.0));

        // Dual candle lights shifted smoothly by tilt & gentle flame breath
        float drift = sin(uTime * 0.62) * 0.38;
        float drift2 = cos(uTime * 0.41) * 0.30;
        vec3 L1 = normalize(uLightDir + vec3(uTiltLight.x * 0.78 + drift * 0.55, uTiltLight.y * 0.78 + drift2 * 0.42, 0.0));
        vec3 L2 = normalize(Lc + vec3(uTiltLight.x * 0.45 - drift * 0.35, uTiltLight.y * 0.45 + drift2 * 0.30, 0.14));
        vec3 H1 = normalize(L1 + V);
        vec3 H2 = normalize(L2 + V);
        vec3 Rf = reflect(-V, Nf);

        // Anisotropic diagonal sheen wave across the card face & world space
        float sheenCoord =
          dot(vUv - vec2(0.5), vec2(2.6, 1.7)) +
          dot(vWorldPos.xy, vec2(0.32, 0.22)) +
          dot(Rf.xy, vec2(2.9, 2.4)) +
          uTiltLight.x * 1.9 - uTiltLight.y * 1.4;
        float wave1 = 0.5 + 0.5 * sin(sheenCoord * 1.85 + drift * 1.65);
        float wave2 = 0.5 + 0.5 * cos(sheenCoord * 3.4 - uTime * 0.48 + vUv.y * 1.9);

        float candleBoost = 1.0 + uCandleFlicker.x * 0.60 + uCandleFlicker.y * 0.35;
        float ndl1 = max(dot(Nf, L1), 0.0);
        float spec1 = pow(max(dot(Nf, H1), 0.0), 34.0) * candleBoost;
        float spec2 = pow(max(dot(Nf, H2), 0.0), 12.0) * (1.0 + uCandleFlicker.y * 0.65);
        float fresnel = pow(1.0 - max(dot(Nf, V), 0.0), 2.1);

        // Rich metallic rose-gold base that stays luminous & legible even in shadow angles
        float metalTone = clamp(0.34 + 0.44 * wave1 + 0.28 * ndl1 + 0.16 * wave2, 0.0, 1.0);
        vec3 metalBase = mix(uFoilShadow, uFoilColor, metalTone);

        // Subtle warm champagne-to-rose metallic shift across viewing angle under candlelight
        vec3 iridescence = mix(vec3(1.08, 0.90, 0.90), vec3(1.10, 0.98, 0.80), wave1);
        metalBase *= iridescence * (0.96 + uCandleFlicker.x * 0.30);

        // Crisp specular sparkle + broad satin sheen + mirror grazing catchlight
        float gleam = spec1 * 1.05 + pow(wave1, 6.0) * 0.44 * candleBoost + pow(wave2, 5.0) * 0.24 + fresnel * 0.58;
        vec3 foilLit = metalBase + uFoilColor * (spec2 * 0.58) + uFoilHighlight * gleam;

        float foilAlpha = smoothstep(0.03, 0.68, foilRaw);
        lit = mix(lit, foilLit, foilAlpha);
      }
    }

    lit += vec3(0.18, 0.14, 0.07) * uHighlight;

    gl_FragColor = vec4(lit, base.a);
${DISSOLVE_GLSL}  }
`;

const SHADOW_VERT_SRC = `
  attribute vec2 aPos;
  uniform mat4 uViewProj;
  uniform vec3 uCenter;
  uniform vec2 uScale;
  uniform float uRotZ;

  varying vec2 vLocal;

  void main() {
    vLocal = aPos;
    float c = cos(uRotZ);
    float s = sin(uRotZ);
    vec2 scaled = aPos * uScale;
    vec2 rot = vec2(scaled.x * c - scaled.y * s, scaled.x * s + scaled.y * c);
    vec4 wp = vec4(uCenter.x + rot.x, uCenter.y + rot.y, uCenter.z, 1.0);
    gl_Position = uViewProj * wp;
  }
`;

const SHADOW_FRAG_SRC = `
  precision mediump float;
  uniform float uOpacity;
  uniform float uSoftness;
  varying vec2 vLocal;

  void main() {
    vec2 d = max(abs(vLocal) - vec2(0.36, 0.40), 0.0);
    float dist = length(d);
    float alpha = (1.0 - smoothstep(0.05, 0.05 + uSoftness, dist)) * uOpacity;
    if (alpha < 0.005) discard;
    gl_FragColor = vec4(0.02, 0.015, 0.04, alpha);
  }
`;

// Soft aurora light on the cloth under the selected deck (no edge or outline)
const GLOW_FRAG_SRC = `
  precision mediump float;
  uniform vec2 uCard;
  uniform vec2 uQuad;
  uniform float uTime;
  uniform float uAmount;
  varying vec2 vLocal;

  void main() {
    vec2 p = vLocal * uQuad;
    float dist = length(max(abs(p) - uCard * 0.5 + 0.12, 0.0));
    float fade = 1.0 - smoothstep(0.0, min(uQuad.x - uCard.x, uQuad.y - uCard.y) * 0.5 + 0.12, dist);
    // colour drifts slowly around the deck
    float a = atan(p.y, p.x) + uTime * 0.7;
    vec3 teal = vec3(0.36, 0.91, 0.81), violet = vec3(0.64, 0.47, 1.0), cyan = vec3(0.34, 0.84, 0.93);
    vec3 col = mix(teal, violet, 0.5 + 0.5 * sin(a));
    col = mix(col, cyan, 0.5 + 0.5 * sin(a * 2.0 - uTime * 0.9));
    float alpha = uAmount * fade * fade * (0.82 + 0.1 * sin(uTime * 1.9));
    if (alpha < 0.005) discard;
    gl_FragColor = vec4(col, alpha);
  }
`;

// Crisp achromatic rounded-card ghost outline for active tarot spread slots
const SLOT_FRAG_SRC = `
  precision mediump float;
  uniform float uActive;
  uniform float uPulse;
  varying vec2 vLocal;

  void main() {
    // Signed distance to rounded card rectangle matching card proportions inside [-0.65..0.65]^2
    vec2 halfSize = vec2(0.485, 0.49);
    float r = 0.048;
    vec2 q = abs(vLocal) - halfSize + vec2(r);
    float sd = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;

    float rim = 1.0 - smoothstep(0.004, 0.018, abs(sd));
    float fill = (1.0 - smoothstep(-0.01, 0.01, sd)) * (0.028 + uActive * 0.045);
    float halo = exp(-max(sd, 0.0) * 16.0) * uActive * (0.16 + uPulse * 0.1);

    float rimAlpha = rim * (0.24 + uActive * (0.36 + uPulse * 0.16));
    float alpha = clamp(rimAlpha + fill + halo, 0.0, 0.88);
    if (alpha < 0.004) discard;
    gl_FragColor = vec4(1.0, 1.0, 1.0, alpha);
  }
`;

function compileShader(gl, type, src) {
  const sh = gl.createShader(type);
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(sh);
    gl.deleteShader(sh);
    throw new Error(`WebGL shader error: ${info}`);
  }
  return sh;
}

function linkProgram(gl, vSrc, fSrc) {
  const prog = gl.createProgram();
  const vs = compileShader(gl, gl.VERTEX_SHADER, vSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fSrc);
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    const info = gl.getProgramInfoLog(prog);
    gl.deleteProgram(prog);
    throw new Error(`WebGL link error: ${info}`);
  }
  return prog;
}

const OUT_OF_DECK = new Set(['on-table', 'held', 'jumper-air']);

export class WebGLDeckRenderer {
  constructor(canvas, deckModel, physicsSim) {
    this.canvas = canvas;
    this.model = deckModel;
    this.sim = physicsSim;
    this.rigid = Boolean(deckModel.manifest?.rigid || deckModel.manifest?.id === 'elder-futhark');

    const gl =
      canvas.getContext('webgl', { antialias: true, alpha: false }) ||
      canvas.getContext('webgl', { antialias: false }) ||
      canvas.getContext('experimental-webgl') ||
      canvas.getContext('webgl2');
    if (!gl) {
      throw new Error('WebGL context unavailable in this browser.');
    }
    this.gl = gl;

    this.eyePos = [0, -4.6, 8.9];
    this.lookTarget = [0, 0.12, 0];
    this.fovRad = (38 * Math.PI) / 180;
    this.viewProj = mat4Identity();
    this.invViewProj = mat4Identity();
    this.lightDir = [-0.34, 0.30, 0.89];
    this.baseLightDir = [-0.34, 0.30, 0.89];
    this.candlePos = [3.6, 2.7, 2.9];
    this.candleFlicker = [0, 0];
    this.tempModelMat = new Float32Array(16);

    // Responsive base camera & interactive Table View pan/zoom state
    this.baseDist = 10.1;
    this.basePitch = 0.44;
    this.baseTargetY = 0.05;
    this.aspect = 1.5;
    this.isPortrait = false;
    this.camera = {
      zoom: 1,
      targetZoom: 1,
      panX: 0,
      panY: 0,
      targetPanX: 0,
      targetPanY: 0,
    };

    this.frontTextures = new Map();
    this.cardBackTextures = new Map(); // per-card backs (e.g. tile sets whose backs form a picture)
    this.cardBackLoading = new Set();
    this.frontLoading = new Set();
    this.frontFoilTextures = new Map();
    this.frontFoilLoading = new Set();
    this.frontFoilReady = new Set();
    this.backFoilReady = false;
    this.backSpotUvReady = false;
    this.deckEpoch = 0;
    this.edgeRgb = (deckModel.manifest && deckModel.manifest.edgeRgb) || [0.87, 0.79, 0.61];
    this.foilConfig = (deckModel.manifest && deckModel.manifest.foilConfig) || null;
    this.deckVisible = true;
    this.deckBundles = new Map();
    this.deckEntries = null; // null -> single-deck mode; array -> multi-deck unified table
    this.diceBoxes = [];
    this.diceBoxTextures = new Map();
    this._freed = new WeakSet();
    this.tiltLight = [0, 0];
    this.targetTiltLight = [0, 0];
    this._initShaders();
    this._initGeometry();
    this._initBaseTextures();
    this._loadDeckBackTexture(deckModel.manifest);
    this.resize();
  }

  setTiltLight(tx, ty) {
    this.targetTiltLight[0] = Math.max(-1, Math.min(1, tx || 0));
    this.targetTiltLight[1] = Math.max(-1, Math.min(1, ty || 0));
  }

  setDeckVisible(visible) {
    this.deckVisible = Boolean(visible);
  }

  /**
   * Registers the live array of closed 3D maple wood dice boxes resting on the table.
   */
  setDiceBoxes(boxes) {
    this.diceBoxes = Array.isArray(boxes) ? boxes : [];
  }

  /**
   * Table props: closed dice boxes and resting (not live) deck stacks.
   * Each: { id, kind: 'dice-box'|'deck-stack', x, y, rot, lift, w, h, d, lidUrl?, edgeHex? }
   */
  setCandle(candle) {
    this.candle = candle || null;
    if (candle && !this.candleProp) this.candleProp = createCandleProp(this);
  }

  setCenser(censer) {
    // it is set again on every table change: only a newly placed one starts its smoke over
    if (censer && this.censer) censer.lit = this.censer.lit;
    this.censer = censer || null;
    if (censer && !this.censerProp) this.censerProp = createCenserProp(this);
  }

  setRuneBag(bag, kind = 'elder-futhark') {
    this.bags ||= new Map(); // one pouch for each set that's out
    if (bag) this.bags.set(kind, { ...bag, kind }); else this.bags.delete(kind);
    if (bag && !this.runeBagProp) this.runeBagProp = createRuneBagProp(this);
  }

  /** Where a standing box's top is on screen: centre, size and turn, in client pixels. */
  propScreenRect(id) {
    const p = (this.props || []).find((q) => q.id === id), vp = this.viewProj;
    if (!p || !vp) return null;
    const r = this.canvas.getBoundingClientRect(), z = p.d + (p.lift || 0), c = Math.cos(p.rot || 0), s = Math.sin(p.rot || 0);
    const [tl, tr, br, bl] = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([i, j]) => {
      const lx = (i * p.w) / 2, ly = (j * p.h) / 2, x = p.x + lx * c - ly * s, y = p.y + lx * s + ly * c;
      const w = vp[3] * x + vp[7] * y + vp[11] * z + vp[15];
      return { x: r.left + (((vp[0] * x + vp[4] * y + vp[8] * z + vp[12]) / w + 1) / 2) * r.width,
        y: r.top + ((1 - (vp[1] * x + vp[5] * y + vp[9] * z + vp[13]) / w) / 2) * r.height };
    });
    const len = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
    return { cx: (tl.x + tr.x + br.x + bl.x) / 4, cy: (tl.y + tr.y + br.y + bl.y) / 4,
      w: (len(tl, tr) + len(bl, br)) / 2, h: (len(tl, bl) + len(tr, br)) / 2, rot: -(p.rot || 0) };
  }

  setProps(props) {
    this.props = Array.isArray(props) ? props : [];
  }

  _propTextures(p) {
    if (!this.propTex) this.propTex = new Map();
    if (p.kind === 'dice-box') return this._ensureDiceBoxTextures(p.id);
    let e = this.propTex.get(p.id);
    if (e) return e;
    const hex = String(p.edgeHex || '#d9c9a8').replace('#', '');
    const n = parseInt(hex.length === 3 ? hex.split('').map((c) => c + c).join('') : hex, 16) || 0xd9c9a8;
    e = { lidTex: this._createSolid1x1Texture(40, 34, 48, 255), wallTex: this._createSolid1x1Texture((n >> 16) & 255, (n >> 8) & 255, n & 255, 255) };
    if (p.lidUrl) {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => this._uploadImageToTexture(e.lidTex, img);
      img.src = p.lidUrl;
    }
    this.propTex.set(p.id, e);
    return e;
  }

  _drawProps() {
    const props = this.props || [];
    if (!props.length || !this.boxVbo) return;
    const gl = this.gl;
    gl.useProgram(this.cardProg);
    this._bindCardAttributes(this.boxVbo);
    gl.uniformMatrix4fv(this.cardLocs.uViewProj, false, this.viewProj);
    gl.uniform1f(this.cardLocs.uBend, 0);
    gl.uniform1f(this.cardLocs.uBendX, 0);
    gl.uniform1f(this.cardLocs.uTwist, 0);
    gl.uniform1f(this.cardLocs.uLinen, 0);
    gl.uniform1f(this.cardLocs.uUseTex, 1);
    gl.uniform1f(this.cardLocs.uHasFoil, 0);
    gl.uniform1f(this.cardLocs.uHasSpotUv, 0);
    gl.uniform4f(this.cardLocs.uColor, 1, 1, 1, 1);
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(this.cardLocs.uTex, 0);
    const m = this.propModelMat || (this.propModelMat = new Float32Array(16));
    let stackIdx = 0;
    for (const p of props) {
      stackIdx += 1;
      if (p.id === this.hiddenProp) continue;
      const tex = this._propTextures(p);
      const lift = p.lift || 0;
      // Later-placed tools sit a hair higher so overlapping lids never z-fight
      buildBoxModelMatrix(p.x, p.y, p.d * 0.5 + lift + stackIdx * 0.012, 0, 0, p.rot || 0, p.w, p.h, p.d, m);
      gl.uniformMatrix4fv(this.cardLocs.uModel, false, m);
      gl.uniform1f(this.cardLocs.uHighlight, p.highlight || 0);
      gl.uniform1f(this.cardLocs.uSpecStrength, p.kind === 'dice-box' ? 0.12 : 0.05);
      gl.bindTexture(gl.TEXTURE_2D, tex.wallTex);
      gl.drawArrays(gl.TRIANGLES, this.boxWallOffset, this.boxWallCount);
      if (tex.open) {
        gl.bindTexture(gl.TEXTURE_2D, tex.rimTex);
        gl.drawArrays(gl.TRIANGLES, this.boxRimOffset, this.boxRimCount);
        gl.uniform4f(this.cardLocs.uColor, 0.72, 0.68, 0.64, 1);
        gl.bindTexture(gl.TEXTURE_2D, tex.wallTex);
        gl.drawArrays(gl.TRIANGLES, this.boxInnerOffset, this.boxInnerCount);
        gl.uniform4f(this.cardLocs.uColor, 0.9, 0.88, 0.85, 1);
        gl.bindTexture(gl.TEXTURE_2D, tex.floorTex);
        gl.drawArrays(gl.TRIANGLES, this.boxFloorOffset, this.boxFloorCount);
        gl.uniform4f(this.cardLocs.uColor, 1, 1, 1, 1);
        if (this.onDrawBoxInterior) this.onDrawBoxInterior(p, m);
      } else {
        gl.bindTexture(gl.TEXTURE_2D, tex.lidTex);
        gl.drawArrays(gl.TRIANGLES, this.boxLidOffset, this.boxLidCount);
      }
    }
    // Clear acrylic lids last, see-through, no depth writes
    gl.depthMask(false);
    stackIdx = 0;
    for (const p of props) {
      stackIdx += 1;
      if (p.kind !== 'dice-box' || p.id === this.hiddenProp) continue;
      const tex = this._propTextures(p);
      if (!tex.open) continue;
      const lift = p.lift || 0;
      buildBoxModelMatrix(p.x, p.y, p.d * 0.5 + lift + stackIdx * 0.012 + 0.004, 0, 0, p.rot || 0, p.w, p.h, p.d, m);
      gl.uniformMatrix4fv(this.cardLocs.uModel, false, m);
      gl.uniform1f(this.cardLocs.uSpecStrength, 0.55);
      gl.bindTexture(gl.TEXTURE_2D, tex.glassTex);
      gl.drawArrays(gl.TRIANGLES, this.boxLidOffset, this.boxLidCount);
    }
    gl.depthMask(true);
  }

  /**
   * Registers all decks currently out on the unified table (0, 1, 2, or 3+ simultaneously).
   * Each deck lazily allocates its own VBO (matching its physical stock size) and texture bundle
   * the first time it is placed on the cloth.
   */
  setDeckEntries(entries, primaryDeckId = null) {
    this.deckEntries = Array.isArray(entries) ? entries : [];
    this.deckVisible = this.deckEntries.length > 0;
    if (this.deckEntries.length > 0) {
      const primary =
        (primaryDeckId && this.deckEntries.find((e) => e.deckId === primaryDeckId)) ||
        this.deckEntries[0];
      this.model = primary.model;
      this.sim = primary.sim;
      for (const entry of this.deckEntries) {
        this._ensureDeckBundle(entry);
      }
      this.resize();
    }
  }

  /** Mixed decks: resting decks keep their stack and laid cards on the cloth (frozen, not stepped). */
  setRestingDecks(entries) {
    this.restingDecks = entries || [];
    // Decks put away keep their pictures for a quick return, but only the last few: a long evening of
    // trying decks would otherwise fill a phone's graphics memory.
    const inUse = new Set(this.restingDecks.concat(this.deckEntries || []).map((e) => e.deckId));
    for (const id of this.deckBundles.keys()) {
      if (this.deckBundles.size <= 8) break;
      if (!inUse.has(id)) this._dropDeckBundle(id);
    }
  }

  _dropDeckBundle(id) {
    const gl = this.gl, b = this.deckBundles.get(id);
    this.deckBundles.delete(id);
    for (const tex of [b.backTex, b.backFoilTex, b.backSpotUvTex, ...b.frontTextures.values(), ...b.frontFoilTextures.values()]) {
      this._freed.add(tex);
      gl.deleteTexture(tex);
    }
    gl.deleteBuffer(b.cardVbo);
    b.gone = true;
  }

  _bridgeOrder(model, sim) {
    const now = performance.now(), shuffle = sim.shuffleAnim;
    if (shuffle?.active && shuffle.mode === 'bridge') sim._bridgeUntil = now + 260;
    return now < (sim._bridgeUntil || 0) ? new Map(model.deckIds.map((id, i) => [id, i])) : null;
  }

  _depthSlice(order, id) {
    const n = order.size, i = order.get(id);
    if (i === undefined) this.gl.depthRange(0, 1);
    else this.gl.depthRange((n - 1 - i) / n * 0.5, (n - i) / n * 0.5);
  }

  _drawRestingDecks() {
    const gl = this.gl;
    for (const entry of this.restingDecks || []) {
      const { model, sim } = entry;
      const bundle = this._ensureDeckBundle(entry);
      const w = bundle.cardW, h = bundle.cardH;

      gl.depthMask(false);
      gl.useProgram(this.shadowProg);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.shadowVbo);
      gl.enableVertexAttribArray(this.shadowLocs.aPos);
      gl.vertexAttribPointer(this.shadowLocs.aPos, 2, gl.FLOAT, false, 0, 0);
      gl.uniformMatrix4fv(this.shadowLocs.uViewProj, false, this.viewProj);
      const bagged = isBag(entry.deckId) || isBag(model.manifest?.id);
      const bottom = sim.bodies.get(model.deckIds[0]);
      const top = sim.bodies.get(model.deckIds[model.deckIds.length - 1]);
      if (!bagged && bottom && top) this._drawShadowQuad(bottom.x, bottom.y, Math.max(0.08, top.z) * 0.55, bottom.rz, w * 1.06, h * 1.06, 0.52);
      for (const id of model.tableIds) {
        const b = sim.bodies.get(id);
        if (b) this._drawShadowQuad(b.x, b.y, b.z + 0.04, b.rz, w * 1.02, h * 1.02, 0.36);
      }
      gl.depthMask(true);

      gl.useProgram(this.cardProg);
      this._bindCardAttributes(bundle.cardVbo);
      gl.uniform2f(this.cardLocs.uHalf, w * 0.5, h * 0.5);
      gl.uniformMatrix4fv(this.cardLocs.uViewProj, false, this.viewProj);
      for (const name of ['uLinen', 'uBend', 'uBendX', 'uTwist', 'uHasFoil', 'uHasSpotUv', 'uHighlight']) gl.uniform1f(this.cardLocs[name], 0);
      gl.activeTexture(gl.TEXTURE0);
      const order = this._bridgeOrder(model, sim);
      for (const body of sim.bodies.values()) {
        const card = model.getCard(body.id);
        if (!card || (bagged && card.zone === CARD_ZONES.IN_DECK)) continue;
        if (order) this._depthSlice(order, body.id);
        gl.uniformMatrix4fv(this.cardLocs.uModel, false, buildCardModelMatrixFromBody(body, this.tempModelMat));
        gl.uniform4f(this.cardLocs.uColor, 1, 1, 1, 1);
        gl.uniform1f(this.cardLocs.uUseTex, 1);
        gl.uniform1f(this.cardLocs.uSpecStrength, 0.12);
        gl.bindTexture(gl.TEXTURE_2D, bundle.backTex);
        gl.drawArrays(gl.TRIANGLES, bundle.backVertOffset, bundle.backVertCount);
        // Fetch the face while the card still lies face down, so it is there when it turns
        const front = card.faceUp || OUT_OF_DECK.has(card.zone) ? this._getBundleFrontTexture(bundle, card) : null;
        if (card.faceUp) {
          gl.bindTexture(gl.TEXTURE_2D, front);
        } else {
          gl.uniform1f(this.cardLocs.uUseTex, 0);
          gl.uniform4f(this.cardLocs.uColor, 0.92, 0.87, 0.76, 1);
        }
        gl.drawArrays(gl.TRIANGLES, bundle.frontVertOffset, bundle.frontVertCount);
        gl.uniform1f(this.cardLocs.uUseTex, 0);
        gl.uniform4f(this.cardLocs.uColor, bundle.edgeRgb[0] * 0.92, bundle.edgeRgb[1] * 0.92, bundle.edgeRgb[2] * 0.92, 1);
        gl.drawArrays(gl.TRIANGLES, bundle.edgeVertOffset, bundle.edgeVertCount);
      }
      if (order) gl.depthRange(0, 1);
    }
  }

  _getActiveDeckEntries() {
    if (this.deckEntries !== null) return this.deckEntries;
    if (!this.deckVisible || !this.model || !this.sim) return [];
    const deckId = (this.model.manifest && this.model.manifest.id) || 'default';
    return [{ deckId, model: this.model, sim: this.sim, legacy: true }];
  }

  _ensureDeckBundle(entry) {
    const { deckId, model, sim } = entry;
    let bundle = this.deckBundles.get(deckId);
    const cardW = (sim && sim.cardW) || CARD_W;
    const cardH = (sim && sim.cardH) || CARD_H;
    if (bundle) return bundle;

    const m = (model && model.manifest) || {};
    const geom = this._buildCardMesh(cardW, cardH, sim?.cardT || CARD_T);
    bundle = {
      deckId,
      cardW,
      cardH,
      cardVbo: geom.vbo,
      backVertOffset: geom.backVertOffset,
      backVertCount: geom.backVertCount,
      frontVertOffset: geom.frontVertOffset,
      frontVertCount: geom.frontVertCount,
      edgeVertOffset: geom.edgeVertOffset,
      edgeVertCount: geom.edgeVertCount,
      backTex: this._createTextureFromCanvas(this.proceduralBackCanvas),
      backFoilTex: this._createSolid1x1Texture(0, 0, 0, 255),
      backSpotUvTex: this._createSolid1x1Texture(0, 0, 0, 255),
      backFoilReady: false,
      backSpotUvReady: false,
      frontTextures: new Map(),
      frontLoading: new Set(),
      frontFoilTextures: new Map(),
      frontFoilLoading: new Set(),
      frontFoilReady: new Set(),
      edgeRgb: m.edgeRgb || [0.87, 0.79, 0.61],
      foilConfig: m.foilConfig || null,
      linenOn: m.cardStock === 'linen',
      dimensionsMm: m.dimensionsMm || { width: 70, height: 120 },
    };
    this.deckBundles.set(deckId, bundle);

    // Load back + optional foil/Spot UV textures for this deck bundle
    if (m.__backImg && m.__backImg.complete && m.__backImg.naturalWidth) {
      this._uploadImageToTexture(bundle.backTex, m.__backImg);
    } else if (m.backImageUrl) {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => this._uploadImageToTexture(bundle.backTex, img);
      img.src = m.backImageUrl;
    }
    if (m.backFoilUrl) {
      const foilImg = new Image();
      foilImg.decoding = 'async';
      foilImg.onload = () => {
        this._uploadImageToTexture(bundle.backFoilTex, foilImg);
        bundle.backFoilReady = true;
      };
      foilImg.src = m.backFoilUrl;
    }
    if (m.backSpotUvUrl) {
      const spotImg = new Image();
      spotImg.decoding = 'async';
      spotImg.onload = () => {
        this._uploadImageToTexture(bundle.backSpotUvTex, spotImg);
        bundle.backSpotUvReady = true;
      };
      spotImg.src = m.backSpotUvUrl;
    }
    return bundle;
  }

  /** Plain card stock while a picture is on its way. A drawn design here flashed like another deck's face. */
  _createStandInFace(card) {
    return card.imageUrl ? this._createSolid1x1Texture(236, 226, 204, 255) : this._createTextureFromCanvas(createCardFrontCanvas(card));
  }

  _getBundleFrontTexture(bundle, card) {
    let tex = bundle.frontTextures.get(card.id);
    if (!tex) {
      tex = this._createStandInFace(card);
      bundle.frontTextures.set(card.id, tex);
    }
    if (card.imageUrl && !bundle.frontLoading.has(card.id)) {
      bundle.frontLoading.add(card.id);
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        const targetTex = bundle.frontTextures.get(card.id);
        if (targetTex) this._uploadImageToTexture(targetTex, img);
      };
      img.onerror = () => {
        const targetTex = bundle.frontTextures.get(card.id);
        if (targetTex) this._uploadImageToTexture(targetTex, createCardFrontCanvas(card)); // no picture: draw one
      };
      img.src = card.imageUrl;
    }
    return tex;
  }

  _getBundleFrontFoilTexture(bundle, card) {
    if (!card || !card.foilUrl) return null;
    if (bundle.frontFoilReady.has(card.id)) {
      return bundle.frontFoilTextures.get(card.id) || null;
    }
    if (!bundle.frontFoilLoading.has(card.id)) {
      bundle.frontFoilLoading.add(card.id);
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        let tex = bundle.frontFoilTextures.get(card.id);
        if (!tex) {
          tex = this.gl.createTexture();
          bundle.frontFoilTextures.set(card.id, tex);
        }
        this._uploadImageToTexture(tex, img);
        bundle.frontFoilReady.add(card.id);
      };
      img.src = card.foilUrl;
    }
    return null;
  }

  _ensureDiceBoxTextures(boxId) {
    let entry = this.diceBoxTextures.get(boxId);
    if (entry) return entry;

    const art = getDiceBoxCanvases(boxId);
    const lidTex = this._createTextureFromCanvas(art.lidCanvas);
    const wallTex = this._createTextureFromCanvas(art.wallCanvas);
    const floorTex = art.floorCanvas ? this._createTextureFromCanvas(art.floorCanvas) : null;
    const glassTex = art.glassCanvas ? this._createTextureFromCanvas(art.glassCanvas) : null;
    const rimTex = art.rimCanvas ? this._createTextureFromCanvas(art.rimCanvas) : wallTex;
    entry = { lidTex, wallTex, floorTex, glassTex, rimTex, open: !!(floorTex && glassTex) };
    this.diceBoxTextures.set(boxId, entry);

    art.onUpdate(() => {
      this._uploadImageToTexture(entry.lidTex, art.lidCanvas);
      if (floorTex) this._uploadImageToTexture(floorTex, art.floorCanvas);
      if (glassTex) this._uploadImageToTexture(glassTex, art.glassCanvas);
      if (art.rimCanvas && rimTex !== wallTex) this._uploadImageToTexture(rimTex, art.rimCanvas);
    });
    return entry;
  }

  /**
   * Swaps the active DeckModel & DeckPhysicsSim when the user switches decks
   * (e.g., Placeholder <-> 1909 Traditional Tarot <-> Mystic Madness decks).
   */
  setDeck(deckModel, physicsSim) {
    const gl = this.gl;
    this.rigid = Boolean(deckModel.manifest?.rigid || deckModel.manifest?.id === 'elder-futhark'); // wood & stone tiles never bend
    if (this._geomW !== CARD_W || this._geomH !== CARD_H || this._geomT !== CARD_T) this._initGeometry();
    this.deckEpoch += 1;
    this.model = deckModel;
    this.sim = physicsSim;
    this.edgeRgb = (deckModel.manifest && deckModel.manifest.edgeRgb) || [0.87, 0.79, 0.61];
    this.foilConfig = (deckModel.manifest && deckModel.manifest.foilConfig) || null;

    // Release previous deck's card front & foil GPU textures cleanly
    for (const tex of this.cardBackTextures.values()) gl.deleteTexture(tex);
    this.cardBackTextures.clear();
    this.cardBackLoading.clear();
    for (const tex of this.frontTextures.values()) {
      gl.deleteTexture(tex);
    }
    this.frontTextures.clear();
    this.frontLoading.clear();

    for (const tex of this.frontFoilTextures.values()) {
      gl.deleteTexture(tex);
    }
    this.frontFoilTextures.clear();
    this.frontFoilLoading.clear();
    this.frontFoilReady.clear();
    this.backFoilReady = false;
    this.backSpotUvReady = false;

    // Reset back to procedural base immediately, then upgrade to deck back image + foil/SpotUV if present
    const m = deckModel.manifest;
    if (!(m && m.__backImg && m.__backImg.complete && m.__backImg.naturalWidth)) {
      gl.bindTexture(gl.TEXTURE_2D, this.backTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.proceduralBackCanvas);
    }
    this._loadDeckBackTexture(m);
    this.resize();
  }

  _initShaders() {
    const gl = this.gl;
    this.cardProg = linkProgram(gl, VERT_SRC, FRAG_SRC);
    this.cardLocs = {
      aPos: gl.getAttribLocation(this.cardProg, 'aPos'),
      aNormal: gl.getAttribLocation(this.cardProg, 'aNormal'),
      aUv: gl.getAttribLocation(this.cardProg, 'aUv'),
      uModel: gl.getUniformLocation(this.cardProg, 'uModel'),
      uViewProj: gl.getUniformLocation(this.cardProg, 'uViewProj'),
      uBend: gl.getUniformLocation(this.cardProg, 'uBend'),
      uHalf: gl.getUniformLocation(this.cardProg, 'uHalf'),
      uBendX: gl.getUniformLocation(this.cardProg, 'uBendX'),
      uTwist: gl.getUniformLocation(this.cardProg, 'uTwist'),
      uTex: gl.getUniformLocation(this.cardProg, 'uTex'),
      uFoilTex: gl.getUniformLocation(this.cardProg, 'uFoilTex'),
      uSpotUvTex: gl.getUniformLocation(this.cardProg, 'uSpotUvTex'),
      uUseTex: gl.getUniformLocation(this.cardProg, 'uUseTex'),
      uHasFoil: gl.getUniformLocation(this.cardProg, 'uHasFoil'),
      uHasSpotUv: gl.getUniformLocation(this.cardProg, 'uHasSpotUv'),
      uColor: gl.getUniformLocation(this.cardProg, 'uColor'),
      uLightDir: gl.getUniformLocation(this.cardProg, 'uLightDir'),
      uEyePos: gl.getUniformLocation(this.cardProg, 'uEyePos'),
      uSpecStrength: gl.getUniformLocation(this.cardProg, 'uSpecStrength'),
      uHighlight: gl.getUniformLocation(this.cardProg, 'uHighlight'),
      uFoilColor: gl.getUniformLocation(this.cardProg, 'uFoilColor'),
      uFoilShadow: gl.getUniformLocation(this.cardProg, 'uFoilShadow'),
      uFoilHighlight: gl.getUniformLocation(this.cardProg, 'uFoilHighlight'),
      uTime: gl.getUniformLocation(this.cardProg, 'uTime'),
      uTiltLight: gl.getUniformLocation(this.cardProg, 'uTiltLight'),
      uCandlePos: gl.getUniformLocation(this.cardProg, 'uCandlePos'),
      uCandleFlicker: gl.getUniformLocation(this.cardProg, 'uCandleFlicker'),
      uLinen: gl.getUniformLocation(this.cardProg, 'uLinen'),
      uLinenFreq: gl.getUniformLocation(this.cardProg, 'uLinenFreq'),
      uLinenDetail: gl.getUniformLocation(this.cardProg, 'uLinenDetail'),
      uDissolve: gl.getUniformLocation(this.cardProg, 'uDissolve'),
    };

    this.shadowProg = linkProgram(gl, SHADOW_VERT_SRC, SHADOW_FRAG_SRC);
    this.shadowLocs = {
      aPos: gl.getAttribLocation(this.shadowProg, 'aPos'),
      uViewProj: gl.getUniformLocation(this.shadowProg, 'uViewProj'),
      uCenter: gl.getUniformLocation(this.shadowProg, 'uCenter'),
      uScale: gl.getUniformLocation(this.shadowProg, 'uScale'),
      uRotZ: gl.getUniformLocation(this.shadowProg, 'uRotZ'),
      uOpacity: gl.getUniformLocation(this.shadowProg, 'uOpacity'),
      uSoftness: gl.getUniformLocation(this.shadowProg, 'uSoftness'),
    };

    this.glowProg = linkProgram(gl, SHADOW_VERT_SRC, GLOW_FRAG_SRC);
    this.glowLocs = { aPos: gl.getAttribLocation(this.glowProg, 'aPos') };
    for (const n of ['uViewProj', 'uCenter', 'uScale', 'uRotZ', 'uCard', 'uQuad', 'uTime', 'uAmount']) {
      this.glowLocs[n] = gl.getUniformLocation(this.glowProg, n);
    }
    this.slotProg = linkProgram(gl, SHADOW_VERT_SRC, SLOT_FRAG_SRC);
    this.slotLocs = {
      aPos: gl.getAttribLocation(this.slotProg, 'aPos'),
      uViewProj: gl.getUniformLocation(this.slotProg, 'uViewProj'),
      uCenter: gl.getUniformLocation(this.slotProg, 'uCenter'),
      uScale: gl.getUniformLocation(this.slotProg, 'uScale'),
      uRotZ: gl.getUniformLocation(this.slotProg, 'uRotZ'),
      uActive: gl.getUniformLocation(this.slotProg, 'uActive'),
      uPulse: gl.getUniformLocation(this.slotProg, 'uPulse'),
    };
  }

  _createTextureFromCanvas(sourceCanvas, { repeat = false } = {}) {
    const gl = this.gl;
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sourceCanvas);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    const wrap = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    return tex;
  }

  _createSolid1x1Texture(r = 0, g = 0, b = 0, a = 255) {
    const gl = this.gl;
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      1,
      1,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      new Uint8Array([r, g, b, a])
    );
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return tex;
  }

  _initBaseTextures() {
    this.proceduralBackCanvas = createCardBackCanvas();
    this.backTex = this._createTextureFromCanvas(this.proceduralBackCanvas);
    this.clothTex = this._createTextureFromCanvas(createReadingClothCanvas());
    this.emptyMaskTex = this._createSolid1x1Texture(0, 0, 0, 255);
    this.backFoilTex = this._createSolid1x1Texture(0, 0, 0, 255);
    this.backSpotUvTex = this._createSolid1x1Texture(0, 0, 0, 255);
  }

  _uploadImageToTexture(tex, imageSource) {
    const gl = this.gl;
    if (this._freed.has(tex)) return; // its deck was let go while the picture was on its way
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, imageSource);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  _loadDeckBackTexture(manifest) {
    if (!manifest) return;
    const epoch = this.deckEpoch;

    if (manifest.__backImg && manifest.__backImg.complete && manifest.__backImg.naturalWidth) {
      this._uploadImageToTexture(this.backTex, manifest.__backImg);
    } else if (manifest.backImageUrl) {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        if (epoch !== this.deckEpoch) return;
        this._uploadImageToTexture(this.backTex, img);
      };
      img.src = manifest.backImageUrl;
    }

    if (manifest.backFoilUrl) {
      const foilImg = new Image();
      foilImg.decoding = 'async';
      foilImg.onload = () => {
        if (epoch !== this.deckEpoch) return;
        this._uploadImageToTexture(this.backFoilTex, foilImg);
        this.backFoilReady = true;
      };
      foilImg.src = manifest.backFoilUrl;
    }

    if (manifest.backSpotUvUrl) {
      const spotImg = new Image();
      spotImg.decoding = 'async';
      spotImg.onload = () => {
        if (epoch !== this.deckEpoch) return;
        this._uploadImageToTexture(this.backSpotUvTex, spotImg);
        this.backSpotUvReady = true;
      };
      spotImg.src = manifest.backSpotUvUrl;
    }
  }

  _getBackTexture(card) {
    if (!card || !card.backUrl) return this.backTex;
    let tex = this.cardBackTextures.get(card.id);
    if (!tex) {
      tex = this._createTextureFromCanvas(this.proceduralBackCanvas);
      this.cardBackTextures.set(card.id, tex);
    }
    if (!this.cardBackLoading.has(card.id)) {
      this.cardBackLoading.add(card.id);
      const epoch = this.deckEpoch;
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        if (epoch !== this.deckEpoch) return;
        const t = this.cardBackTextures.get(card.id);
        if (t) this._uploadImageToTexture(t, img);
      };
      img.src = card.backUrl;
    }
    return tex;
  }

  _getFrontTexture(card) {
    let tex = this.frontTextures.get(card.id);
    if (!tex) {
      tex = this._createStandInFace(card);
      this.frontTextures.set(card.id, tex);
    }

    if (card.imageUrl && !this.frontLoading.has(card.id)) {
      this.frontLoading.add(card.id);
      const epoch = this.deckEpoch;
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        if (epoch !== this.deckEpoch) return;
        const targetTex = this.frontTextures.get(card.id);
        if (targetTex) {
          this._uploadImageToTexture(targetTex, img);
        }
      };
      img.onerror = () => {
        const targetTex = epoch === this.deckEpoch && this.frontTextures.get(card.id);
        if (targetTex) this._uploadImageToTexture(targetTex, createCardFrontCanvas(card)); // no picture: draw one
      };
      img.src = card.imageUrl;
    }

    return tex;
  }

  _getFrontFoilTexture(card) {
    if (!card || !card.foilUrl) return null;
    if (this.frontFoilReady.has(card.id)) {
      return this.frontFoilTextures.get(card.id) || null;
    }
    if (!this.frontFoilLoading.has(card.id)) {
      this.frontFoilLoading.add(card.id);
      const epoch = this.deckEpoch;
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        if (epoch !== this.deckEpoch) return;
        let tex = this.frontFoilTextures.get(card.id);
        if (!tex) {
          tex = this.gl.createTexture();
          this.frontFoilTextures.set(card.id, tex);
        }
        this._uploadImageToTexture(tex, img);
        this.frontFoilReady.add(card.id);
      };
      img.src = card.foilUrl;
    }
    return null;
  }

  _buildCardMesh(cardW, cardH, cardT = CARD_T) {
    const gl = this.gl;
    const hw = cardW * 0.5;
    const hh = cardH * 0.5;
    const ht = cardT * 0.5;
    // Small wood tiles get proportionally round corners (about 12% of the width); cards keep 0.095
    const cornerR = Math.min(0.095, cardW * 0.12);

    const ys = [];
    const cornerSteps = 6;
    for (let i = 0; i <= cornerSteps; i++) {
      const a = Math.PI * 0.5 * (i / cornerSteps);
      ys.push(-hh + cornerR * (1 - Math.cos(a)));
    }
    const bodySteps = 8;
    for (let i = 1; i < bodySteps; i++) {
      const t = i / bodySteps;
      ys.push((-hh + cornerR) + t * (cardH - 2 * cornerR));
    }
    for (let i = 0; i <= cornerSteps; i++) {
      const a = Math.PI * 0.5 * (i / cornerSteps);
      ys.push((hh - cornerR) + cornerR * Math.sin(a));
    }

    const halfWidthAtY = (y) => {
      const ay = Math.abs(y);
      if (ay <= hh - cornerR + 1e-5) return hw;
      const dy = Math.min(cornerR, ay - (hh - cornerR));
      return (hw - cornerR) + Math.sqrt(Math.max(0, cornerR * cornerR - dy * dy));
    };

    const edgeNormalAt = (xSign, y) => {
      const ay = Math.abs(y);
      if (ay <= hh - cornerR + 1e-5) return [xSign, 0];
      const dy = ay - (hh - cornerR);
      const dx = Math.sqrt(Math.max(0, cornerR * cornerR - dy * dy));
      const len = Math.hypot(dx, dy) || 1;
      return [(xSign * dx) / len, (Math.sign(y) * dy) / len];
    };

    const vertList = [];
    const pushVert = (x, y, z, nx, ny, nz, u, v) => {
      vertList.push(x, y, z, nx, ny, nz, u, v);
    };

    const strips = ys.length - 1;
    const xCols = 6;

    const backVertOffset = 0;
    for (let i = 0; i < strips; i++) {
      const y0 = ys[i], y1 = ys[i + 1];
      const w0 = halfWidthAtY(y0), w1 = halfWidthAtY(y1);
      const v0 = 0.5 - y0 / cardH;
      const v1 = 0.5 - y1 / cardH;

      for (let c = 0; c < xCols; c++) {
        const f0 = -1 + (2 * c) / xCols;
        const f1 = -1 + (2 * (c + 1)) / xCols;
        const x00 = f0 * w0, x10 = f1 * w0;
        const x01 = f0 * w1, x11 = f1 * w1;
        const u00 = x00 / cardW + 0.5, u10 = x10 / cardW + 0.5;
        const u01 = x01 / cardW + 0.5, u11 = x11 / cardW + 0.5;

        pushVert(x01, y1, ht, 0, 0, 1, u01, v1);
        pushVert(x00, y0, ht, 0, 0, 1, u00, v0);
        pushVert(x10, y0, ht, 0, 0, 1, u10, v0);

        pushVert(x01, y1, ht, 0, 0, 1, u01, v1);
        pushVert(x10, y0, ht, 0, 0, 1, u10, v0);
        pushVert(x11, y1, ht, 0, 0, 1, u11, v1);
      }
    }
    const backVertCount = vertList.length / 8 - backVertOffset;

    const frontVertOffset = vertList.length / 8;
    for (let i = 0; i < strips; i++) {
      const y0 = ys[i], y1 = ys[i + 1];
      const w0 = halfWidthAtY(y0), w1 = halfWidthAtY(y1);
      const v0 = 0.5 - y0 / cardH;
      const v1 = 0.5 - y1 / cardH;

      for (let c = 0; c < xCols; c++) {
        const f0 = -1 + (2 * c) / xCols;
        const f1 = -1 + (2 * (c + 1)) / xCols;
        const x00 = f0 * w0, x10 = f1 * w0;
        const x01 = f0 * w1, x11 = f1 * w1;
        const u00 = 0.5 - x00 / cardW, u10 = 0.5 - x10 / cardW;
        const u01 = 0.5 - x01 / cardW, u11 = 0.5 - x11 / cardW;

        pushVert(x11, y1, -ht, 0, 0, -1, u11, v1);
        pushVert(x10, y0, -ht, 0, 0, -1, u10, v0);
        pushVert(x00, y0, -ht, 0, 0, -1, u00, v0);

        pushVert(x11, y1, -ht, 0, 0, -1, u11, v1);
        pushVert(x00, y0, -ht, 0, 0, -1, u00, v0);
        pushVert(x01, y1, -ht, 0, 0, -1, u01, v1);
      }
    }
    const frontVertCount = vertList.length / 8 - frontVertOffset;

    const edgeVertOffset = vertList.length / 8;
    for (let i = 0; i < strips; i++) {
      const y0 = ys[i], y1 = ys[i + 1];
      const w0 = halfWidthAtY(y0), w1 = halfWidthAtY(y1);

      const [rnx0, rny0] = edgeNormalAt(1, y0);
      const [rnx1, rny1] = edgeNormalAt(1, y1);
      pushVert(w0, y0,  ht, rnx0, rny0, 0, 0, 0);
      pushVert(w0, y0, -ht, rnx0, rny0, 0, 0, 1);
      pushVert(w1, y1, -ht, rnx1, rny1, 0, 1, 1);
      pushVert(w0, y0,  ht, rnx0, rny0, 0, 0, 0);
      pushVert(w1, y1, -ht, rnx1, rny1, 0, 1, 1);
      pushVert(w1, y1,  ht, rnx1, rny1, 0, 1, 0);

      const [lnx0, lny0] = edgeNormalAt(-1, y0);
      const [lnx1, lny1] = edgeNormalAt(-1, y1);
      pushVert(-w1, y1,  ht, lnx1, lny1, 0, 0, 0);
      pushVert(-w1, y1, -ht, lnx1, lny1, 0, 0, 1);
      pushVert(-w0, y0, -ht, lnx0, lny0, 0, 1, 1);
      pushVert(-w1, y1,  ht, lnx1, lny1, 0, 0, 0);
      pushVert(-w0, y0, -ht, lnx0, lny0, 0, 1, 1);
      pushVert(-w0, y0,  ht, lnx0, lny0, 0, 1, 0);
    }

    const capW = hw - cornerR;
    for (let c = 0; c < xCols; c++) {
      const xa = -capW + (2 * capW * c) / xCols;
      const xb = -capW + (2 * capW * (c + 1)) / xCols;
      pushVert(xa, -hh,  ht, 0, -1, 0, 0, 0);
      pushVert(xa, -hh, -ht, 0, -1, 0, 0, 1);
      pushVert(xb, -hh, -ht, 0, -1, 0, 1, 1);
      pushVert(xa, -hh,  ht, 0, -1, 0, 0, 0);
      pushVert(xb, -hh, -ht, 0, -1, 0, 1, 1);
      pushVert(xb, -hh,  ht, 0, -1, 0, 1, 0);

      pushVert(xb,  hh,  ht, 0, 1, 0, 0, 0);
      pushVert(xb,  hh, -ht, 0, 1, 0, 0, 1);
      pushVert(xa,  hh, -ht, 0, 1, 0, 1, 1);
      pushVert(xb,  hh,  ht, 0, 1, 0, 0, 0);
      pushVert(xa,  hh, -ht, 0, 1, 0, 1, 1);
      pushVert(xa,  hh,  ht, 0, 1, 0, 1, 0);
    }

    const edgeVertCount = vertList.length / 8 - edgeVertOffset;
    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertList), gl.STATIC_DRAW);
    return { vbo, backVertOffset, backVertCount, frontVertOffset, frontVertCount, edgeVertOffset, edgeVertCount };
  }

  _buildBoxVbo() {
    const gl = this.gl;
    const v = [];
    const p = (x, y, z, nx, ny, nz, uu, vv) => v.push(x, y, z, nx, ny, nz, uu, vv);
    const h = 0.5;

    // 1. Top lid face (+Z, 6 verts): UV (0,0) top-left -> (1,1) bottom-right
    this.boxLidOffset = 0;
    p(-h,  h,  h,  0, 0, 1,  0, 0);
    p(-h, -h,  h,  0, 0, 1,  0, 1);
    p( h, -h,  h,  0, 0, 1,  1, 1);
    p(-h,  h,  h,  0, 0, 1,  0, 0);
    p( h, -h,  h,  0, 0, 1,  1, 1);
    p( h,  h,  h,  0, 0, 1,  1, 0);
    this.boxLidCount = 6;

    // 2. Four wooden walls + bottom cap (30 verts)
    this.boxWallOffset = 6;
    // Front wall (-Y, facing viewer — shows full wall texture incl. centered brass clasp)
    p(-h, -h,  h,  0, -1, 0,  0, 0);
    p(-h, -h, -h,  0, -1, 0,  0, 1);
    p( h, -h, -h,  0, -1, 0,  1, 1);
    p(-h, -h,  h,  0, -1, 0,  0, 0);
    p( h, -h, -h,  0, -1, 0,  1, 1);
    p( h, -h,  h,  0, -1, 0,  1, 0);
    // Back wall (+Y, plain wood u=0..0.42 so clasp only appears on front)
    p( h,  h,  h,  0, 1, 0,  0, 0);
    p( h,  h, -h,  0, 1, 0,  0, 1);
    p(-h,  h, -h,  0, 1, 0,  0.42, 1);
    p( h,  h,  h,  0, 1, 0,  0, 0);
    p(-h,  h, -h,  0, 1, 0,  0.42, 1);
    p(-h,  h,  h,  0, 1, 0,  0.42, 0);
    // Right wall (+X)
    p( h, -h,  h,  1, 0, 0,  0.58, 0);
    p( h, -h, -h,  1, 0, 0,  0.58, 1);
    p( h,  h, -h,  1, 0, 0,  1, 1);
    p( h, -h,  h,  1, 0, 0,  0.58, 0);
    p( h,  h, -h,  1, 0, 0,  1, 1);
    p( h,  h,  h,  1, 0, 0,  1, 0);
    // Left wall (-X)
    p(-h,  h,  h, -1, 0, 0,  0, 0);
    p(-h,  h, -h, -1, 0, 0,  0, 1);
    p(-h, -h, -h, -1, 0, 0,  0.42, 1);
    p(-h,  h,  h, -1, 0, 0,  0, 0);
    p(-h, -h, -h, -1, 0, 0,  0.42, 1);
    p(-h, -h,  h, -1, 0, 0,  0.42, 0);
    // Bottom cap (-Z)
    p(-h, -h, -h,  0, 0, -1,  0, 0);
    p(-h,  h, -h,  0, 0, -1,  0, 1);
    p( h,  h, -h,  0, 0, -1,  0.4, 1);
    p(-h, -h, -h,  0, 0, -1,  0, 0);
    p( h,  h, -h,  0, 0, -1,  0.4, 1);
    p( h, -h, -h,  0, 0, -1,  0.4, 0);
    this.boxWallCount = 30;

    // 3. Open-box interior seen through the clear lid: rim ring, inner walls, sunken floor
    const rxF = 0.45 / 7.3, ryF = 0.45 / 5.6;
    const ix = h - rxF, iy = h - ryF, fz = -h + 0.16;
    const quad = (a, b, c, d, n, ua, ub, uc, ud) => {
      p(...a, ...n, ...ua); p(...b, ...n, ...ub); p(...c, ...n, ...uc);
      p(...a, ...n, ...ua); p(...c, ...n, ...uc); p(...d, ...n, ...ud);
    };
    const uvTop = (x, y) => [x + 0.5, 0.5 - y];
    this.boxRimOffset = v.length / 8;
    const up = [0, 0, 1];
    // back strip, front strip, left strip, right strip (top face of the walls)
    quad([-h, h, h], [-h, iy, h], [h, iy, h], [h, h, h], up, uvTop(-h, h), uvTop(-h, iy), uvTop(h, iy), uvTop(h, h));
    quad([-h, -iy, h], [-h, -h, h], [h, -h, h], [h, -iy, h], up, uvTop(-h, -iy), uvTop(-h, -h), uvTop(h, -h), uvTop(h, -iy));
    quad([-h, iy, h], [-h, -iy, h], [-ix, -iy, h], [-ix, iy, h], up, uvTop(-h, iy), uvTop(-h, -iy), uvTop(-ix, -iy), uvTop(-ix, iy));
    quad([ix, iy, h], [ix, -iy, h], [h, -iy, h], [h, iy, h], up, uvTop(ix, iy), uvTop(ix, -iy), uvTop(h, -iy), uvTop(h, iy));
    this.boxRimCount = v.length / 8 - this.boxRimOffset;

    this.boxInnerOffset = v.length / 8;
    // Inner walls face into the box
    quad([-ix, iy, h], [-ix, iy, fz], [ix, iy, fz], [ix, iy, h], [0, -1, 0], [0, 0], [0, 0.7], [1, 0.7], [1, 0]);      // back wall (faces viewer)
    quad([ix, -iy, h], [ix, -iy, fz], [-ix, -iy, fz], [-ix, -iy, h], [0, 1, 0], [0, 0], [0, 0.7], [1, 0.7], [1, 0]);   // front wall
    quad([-ix, -iy, h], [-ix, -iy, fz], [-ix, iy, fz], [-ix, iy, h], [1, 0, 0], [0, 0], [0, 0.7], [0.75, 0.7], [0.75, 0]);
    quad([ix, iy, h], [ix, iy, fz], [ix, -iy, fz], [ix, -iy, h], [-1, 0, 0], [0, 0], [0, 0.7], [0.75, 0.7], [0.75, 0]);
    this.boxInnerCount = v.length / 8 - this.boxInnerOffset;

    this.boxFloorOffset = v.length / 8;
    quad([-ix, iy, fz], [-ix, -iy, fz], [ix, -iy, fz], [ix, iy, fz], up, [0, 0], [0, 1], [1, 1], [1, 0]);
    this.boxFloorCount = 6;
    this.boxFloorZ = fz;
    this.boxInner = { ix, iy };

    this.boxVbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.boxVbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
  }

  _initGeometry() {
    const gl = this.gl;
    this._geomW = CARD_W;
    this._geomH = CARD_H;
    this._geomT = CARD_T;
    const geom = this._buildCardMesh(CARD_W, CARD_H);
    this.cardVbo = geom.vbo;
    this.backVertOffset = geom.backVertOffset;
    this.backVertCount = geom.backVertCount;
    this.frontVertOffset = geom.frontVertOffset;
    this.frontVertCount = geom.frontVertCount;
    this.edgeVertOffset = geom.edgeVertOffset;
    this.edgeVertCount = geom.edgeVertCount;
    if (!this.boxVbo) this._buildBoxVbo();

    // Expanded velvet reading table surface quad so zooming way out never shows edges
    const tw = 38;
    const th = 38;
    const tableVerts = new Float32Array([
      -tw,  th, 0,  0, 0, 1,  0, 0,
      -tw, -th, 0,  0, 0, 1,  0, 1,
       tw, -th, 0,  0, 0, 1,  1, 1,
      -tw,  th, 0,  0, 0, 1,  0, 0,
       tw, -th, 0,  0, 0, 1,  1, 1,
       tw,  th, 0,  0, 0, 1,  1, 0,
    ]);
    this.tableVbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.tableVbo);
    gl.bufferData(gl.ARRAY_BUFFER, tableVerts, gl.STATIC_DRAW);

    // Shadow quad [-0.5..0.5]^2
    const shadowVerts = new Float32Array([
      -0.65,  0.65,
      -0.65, -0.65,
       0.65, -0.65,
      -0.65,  0.65,
       0.65, -0.65,
       0.65,  0.65,
    ]);
    this.shadowVbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.shadowVbo);
    gl.bufferData(gl.ARRAY_BUFFER, shadowVerts, gl.STATIC_DRAW);
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = this.canvas.getBoundingClientRect();
    const cssW = Math.max(1, rect.width || window.innerWidth);
    const cssH = Math.max(1, rect.height || window.innerHeight);

    this.canvas.width = Math.round(cssW * dpr);
    this.canvas.height = Math.round(cssH * dpr);
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);

    const aspect = cssW / cssH;
    const isPortrait = aspect < 0.88;
    this.aspect = aspect;
    this.isPortrait = isPortrait;

    // Adapt camera height & pitch so deck, fan, cut piles, and reading area
    // fit comfortably with generous margins on 375px phone, 768px tablet, and desktop.
    this.baseDist = isPortrait ? Math.max(11.4, 7.6 / Math.max(0.42, aspect)) : 10.1;
    this.basePitch = isPortrait ? 0.37 : 0.44;
    this.baseTargetY = isPortrait ? 0.15 : 0.05;

    // Compute default unzoomed table bounds for sim layout
    this._applyCameraMatrix(1, 0, 0, 0);
    const topEdge = this.ndcToTable(0, 0.82);
    const botEdge = this.ndcToTable(0, isPortrait ? -0.56 : -0.60);
    const rightEdge = this.ndcToTable(0.92, 0);

    const halfW = Math.max(2.9, Math.abs(rightEdge.x));
    const maxY = Math.max(3.2, topEdge.y);
    const minY = Math.min(-2.2, botEdge.y);
    const halfH = Math.max(3.2, (maxY - minY) * 0.5);
    this.sim.updateViewportBounds({ halfW, halfH, minY, maxY, isPortrait });

    // Re-apply current active camera zoom/pan
    this._applyCameraMatrix(
      this.camera.zoom,
      this.camera.panX,
      this.camera.panY,
      this.sim.handLift,
      this.sim.inspectLift
    );
  }

  _applyCameraMatrix(zoom, panX, panY, handLift, inspectLift = 0) {
    // Grounded real-world optics: keep the camera nearly stationary over the table
    // (only a gentle ~6% breathing zoom) while lifting the held deck or held card
    // physically up along the camera sightline into the foreground!
    const focusLift = Math.max(handLift, inspectLift);

    // Subtle, natural settle toward default pan/zoom only when picking up the whole deck;
    // when holding a single card, keep your Table View almost untouched in the background.
    const camSettle = handLift * 0.55 + inspectLift * 0.18;
    const effZoom = zoom + (1 - zoom) * camSettle;
    const effPanX = panX * (1 - camSettle);
    const effPanY = panY * (1 - camSettle);

    // Gentle ~6% natural camera nudge (never a jarring background zoom!)
    const dist = (this.baseDist / effZoom) * (1 - 0.06 * focusLift);
    const pitch = this.basePitch;
    const targetX = effPanX;
    const targetY = this.baseTargetY + effPanY;
    const targetZ = 0;

    this.eyePos = [
      targetX,
      targetY - Math.sin(pitch) * dist,
      targetZ + Math.cos(pitch) * dist,
    ];
    this.lookTarget = [targetX, targetY, targetZ];
    let up = [0, 1, 0];
    const bf = this.boxFocus;
    if (bf && bf.t > 0) { // leaning in over a box until we look straight down into it
      const k = bf.t * bf.t * bf.t * (bf.t * (bf.t * 6 - 15) + 10); // soft start, soft landing
      const mix = (a, b) => a.map((v, i) => v + (b[i] - v) * k);
      this.eyePos = mix(this.eyePos, bf.eye);
      this.lookTarget = mix(this.lookTarget, bf.target);
      up = mix(up, bf.up);
    }

    // Place held deck / held card directly along the camera sightline so it always
    // fills the exact comfortable foreground proportion while the table stays calm below!
    let fx = this.lookTarget[0] - this.eyePos[0];
    let fy = this.lookTarget[1] - this.eyePos[1];
    let fz = this.lookTarget[2] - this.eyePos[2];
    const fLen = Math.hypot(fx, fy, fz) || 1;
    fx /= fLen; fy /= fLen; fz /= fLen;

    const inspectZoom = (this.sim.inspectOrbit && this.sim.inspectOrbit.zoom) || 1;
    const aspectSafe = Math.max(0.42, this.aspect);

    // Desired distance from eye for consistent viewport proportion regardless of table zoom
    // (slightly extra portrait clearance so the ~27° 3/4 rotated deck never clips the left edge)
    const handEyeDist = Math.min(dist * 0.85, Math.max(7.2, 2.95 / (0.689 * aspectSafe)));
    const inspectEyeDist = Math.min(
      dist * 0.85,
      Math.max(2.6, Math.max(6.2, 2.30 / (0.689 * aspectSafe)) / inspectZoom)
    );

    // Held deck sits slightly rotated (~27°) and tilted in 3/4 view so the reader clearly sees
    // the full 78-card stack thickness along the bottom & side edges in hand!
    const inHandPose = {
      x: this.eyePos[0] + fx * handEyeDist + 0.08,
      y: this.eyePos[1] + fy * handEyeDist + 0.08,
      z: Math.max(1.8, this.eyePos[2] + fz * handEyeDist - 0.34),
      rx: pitch * 0.24,
      ry: -0.24,
      rz: -0.47,
    };
    const inspectPose = {
      x: this.eyePos[0] + fx * inspectEyeDist,
      y: this.eyePos[1] + fy * inspectEyeDist + 0.04,
      z: Math.max(1.8, this.eyePos[2] + fz * inspectEyeDist),
      rx: pitch * 0.82,
    };
    if (typeof this.sim.setHeroPoses === 'function') {
      this.sim.setHeroPoses({ inHand: inHandPose, inspect: inspectPose });
    }

    const proj = mat4Perspective(this.fovRad, this.aspect, 1.0, 60);
    const view = mat4LookAt(this.eyePos, this.lookTarget, up);
    this.viewProj = mat4Multiply(proj, view);
    this.invViewProj = mat4Invert(this.viewProj);
  }

  /** Bring the camera over a standing box so its top fills `rect` (client px) on screen. */
  focusBox(id, rect) {
    const p = (this.props || []).find((q) => q.id === id);
    if (!p || !rect?.width) return Promise.resolve(false);
    const c = this.canvas.getBoundingClientRect();
    const focal = c.height / 2 / Math.tan(this.fovRad / 2);
    const top = p.d + (p.lift || 0);
    const away = (p.w * focal) / rect.width; // camera height above the box top
    const dx = ((rect.left + rect.width / 2 - (c.left + c.width / 2)) * away) / focal;
    const dy = ((c.top + c.height / 2 - (rect.top + rect.height / 2)) * away) / focal;
    const cos = Math.cos(p.rot || 0), sin = Math.sin(p.rot || 0);
    const x = p.x - (dx * cos - dy * sin), y = p.y - (dx * sin + dy * cos);
    this.boxFocus = { t: this.boxFocus?.t || 0, eye: [x, y, top + away], target: [x, y, 0], up: [-sin, cos, 0] };
    return this._glide(1);
  }

  unfocusBox() {
    return this.boxFocus ? this._glide(0).then((done) => { if (done) this.boxFocus = null; return done; }) : Promise.resolve(true);
  }

  _glide(to) {
    const focus = this.boxFocus, from = focus.t, ms = this.sim.reducedMotion ? 1 : 820;
    const turn = (this._glideTurn = (this._glideTurn || 0) + 1);
    const t0 = performance.now();
    return new Promise((done) => {
      const step = () => {
        if (turn !== this._glideTurn) return done(false);
        const n = Math.min(1, (performance.now() - t0) / ms);
        focus.t = from + (to - from) * n;
        if (n < 1) requestAnimationFrame(step);
        else done(true);
      };
      requestAnimationFrame(step);
    });
  }

  setTargetZoom(nextZoom) {
    // Allow zooming far out (0.42x) to lay out large tarot spreads across the unlocked table
    this.camera.targetZoom = Math.max(0.42, Math.min(2.5, nextZoom));
  }

  zoomBy(factor) {
    this.setTargetZoom(this.camera.targetZoom * factor);
  }

  panByScreenDelta(dxPx, dyPx) {
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const scale = (this.baseDist / this.camera.zoom) * 0.72 / Math.max(320, Math.min(rect.width, rect.height));
    const surf = this.sim.tableSurface;
    this.camera.targetPanX = Math.max(surf.minX * 0.85, Math.min(surf.maxX * 0.85, this.camera.targetPanX - dxPx * scale));
    this.camera.targetPanY = Math.max(surf.minY * 0.85, Math.min(surf.maxY * 0.85, this.camera.targetPanY + dyPx * scale));
  }

  resetCamera() {
    this.camera.targetZoom = 1;
    this.camera.targetPanX = 0;
    this.camera.targetPanY = 0;
  }

  frameSpread(spread) {
    if (!spread || !spread.camera) {
      this.resetCamera();
      return;
    }
    const c = spread.camera;
    this.camera.targetZoom = this.isPortrait ? c.zoomPortrait : c.zoomDesktop;
    this.camera.targetPanX = c.panX || 0;
    this.camera.targetPanY = c.panY || 0;
  }

  /**
   * Toggles between two primary Table View zoom points on empty-cloth double-tap
   * AND smoothly recenters the reading table in both states:
   * - Wide Spread view (0.58x, centered) when currently at normal/close zoom (>= 0.90x)
   * - Close Reading view (1.16x, centered) when currently zoomed out (< 0.90x)
   */
  togglePrimaryTableZoom() {
    this.camera.targetPanX = 0;
    this.camera.targetPanY = 0;
    if (this.camera.targetZoom >= 0.9) {
      this.camera.targetZoom = 0.58;
      return 'out';
    }
    this.camera.targetZoom = 1.16;
    return 'in';
  }

  isCameraMoved() {
    return (
      Math.abs(this.camera.targetZoom - 1) > 0.04 ||
      Math.abs(this.camera.targetPanX) > 0.15 ||
      Math.abs(this.camera.targetPanY) > 0.15
    );
  }

  stepCamera(dt) {
    const safeDt = Math.min(0.05, Math.max(0.001, dt));
    const rate = this.sim.reducedMotion ? 24 : 14;
    const a = 1 - Math.exp(-rate * safeDt);
    this.camera.zoom += (this.camera.targetZoom - this.camera.zoom) * a;
    this.camera.panX += (this.camera.targetPanX - this.camera.panX) * a;
    this.camera.panY += (this.camera.targetPanY - this.camera.panY) * a;
    const tiltRate = 1 - Math.exp(-8 * safeDt);
    this.tiltLight[0] += (this.targetTiltLight[0] - this.tiltLight[0]) * tiltRate;
    this.tiltLight[1] += (this.targetTiltLight[1] - this.tiltLight[1]) * tiltRate;
    this._applyCameraMatrix(
      this.camera.zoom,
      this.camera.panX,
      this.camera.panY,
      this.sim.handLift,
      this.sim.inspectLift
    );
  }

  getScreenRay(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const ndcX = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const ndcY = 1 - ((clientY - rect.top) / Math.max(1, rect.height)) * 2;
    return this.getNdcRay(ndcX, ndcY);
  }

  getNdcRay(ndcX, ndcY) {
    const near = unprojectPoint(this.invViewProj, ndcX, ndcY, -1);
    const far = unprojectPoint(this.invViewProj, ndcX, ndcY, 1);
    let dx = far[0] - near[0];
    let dy = far[1] - near[1];
    let dz = far[2] - near[2];
    const len = Math.hypot(dx, dy, dz) || 1;
    return {
      origin: near,
      dir: [dx / len, dy / len, dz / len],
    };
  }

  ndcToTable(ndcX, ndcY, planeZ = 0) {
    const { origin, dir } = this.getNdcRay(ndcX, ndcY);
    const t = Math.abs(dir[2]) > 1e-5 ? (planeZ - origin[2]) / dir[2] : 0;
    return {
      x: origin[0] + dir[0] * t,
      y: origin[1] + dir[1] * t,
      z: planeZ,
    };
  }

  screenToTable(clientX, clientY, planeZ = 0) {
    const { origin, dir } = this.getScreenRay(clientX, clientY);
    const t = Math.abs(dir[2]) > 1e-5 ? (planeZ - origin[2]) / dir[2] : 0;
    return {
      x: origin[0] + dir[0] * t,
      y: origin[1] + dir[1] * t,
      z: planeZ,
    };
  }

  /**
   * Projects a 3D world point (wx, wy, wz) into viewport client pixel coordinates
   * so onboarding overlays and arrows align precisely with the actual 3D cards/deck.
   */
  projectWorldToScreen(wx, wy, wz = 0) {
    const vp = this.viewProj;
    const cx = vp[0] * wx + vp[4] * wy + vp[8] * wz + vp[12];
    const cy = vp[1] * wx + vp[5] * wy + vp[9] * wz + vp[13];
    const cw = vp[3] * wx + vp[7] * wy + vp[11] * wz + vp[15];
    const invW = Math.abs(cw) > 1e-5 ? 1 / cw : 1;
    const ndcX = cx * invW;
    const ndcY = cy * invW;
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: rect.left + (ndcX * 0.5 + 0.5) * rect.width,
      y: rect.top + (0.5 - ndcY * 0.5) * rect.height,
    };
  }

  /**
   * Exact 3D ray-OBB hit test across all 78 cards. Returns closest card hit.
   */
  hitTestCard(clientX, clientY) {
    if (!this.deckVisible) return null;
    const { origin, dir } = this.getScreenRay(clientX, clientY);
    const hw = CARD_W * 0.5;
    const hh = CARD_H * 0.5;
    const ht = Math.max(CARD_T * 0.5, 0.025);

    let bestHit = null;
    let bestT = Infinity;

    const bagged = isBag(this.model.manifest?.id);
    for (const body of this.sim.bodies.values()) {
      if (bagged && this.model.getCard(body.id)?.zone === CARD_ZONES.IN_DECK) continue;
      const m = buildCardModelMatrixFromBody(body, this.tempModelMat);

      // Transform ray into card local space using R^T
      const ox = origin[0] - body.x;
      const oy = origin[1] - body.y;
      const oz = origin[2] - body.z;

      const rox = m[0] * ox + m[1] * oy + m[2] * oz;
      const roy = m[4] * ox + m[5] * oy + m[6] * oz;
      const roz = m[8] * ox + m[9] * oy + m[10] * oz;

      const rdx = m[0] * dir[0] + m[1] * dir[1] + m[2] * dir[2];
      const rdy = m[4] * dir[0] + m[5] * dir[1] + m[6] * dir[2];
      const rdz = m[8] * dir[0] + m[9] * dir[1] + m[10] * dir[2];

      // Slab intersection test against [-hw, hw] x [-hh, hh] x [-ht, ht]
      let tMin = -Infinity;
      let tMax = Infinity;
      const slabs = [
        [rox, rdx, hw],
        [roy, rdy, hh],
        [roz, rdz, ht],
      ];

      let missed = false;
      for (const [ro, rd, ext] of slabs) {
        if (Math.abs(rd) < 1e-6) {
          if (ro < -ext || ro > ext) {
            missed = true;
            break;
          }
        } else {
          let t1 = (-ext - ro) / rd;
          let t2 = (ext - ro) / rd;
          if (t1 > t2) {
            const tmp = t1;
            t1 = t2;
            t2 = tmp;
          }
          tMin = Math.max(tMin, t1);
          tMax = Math.min(tMax, t2);
          if (tMin > tMax || tMax < 0) {
            missed = true;
            break;
          }
        }
      }

      if (!missed && tMin > 0 && tMin < bestT) {
        bestT = tMin;
        bestHit = {
          cardId: body.id,
          card: this.model.getCard(body.id),
          body,
          distance: tMin,
        };
      }
    }

    return bestHit;
  }

  _bindCardAttributes(vbo) {
    const gl = this.gl;
    const stride = 8 * 4;
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.enableVertexAttribArray(this.cardLocs.aPos);
    gl.vertexAttribPointer(this.cardLocs.aPos, 3, gl.FLOAT, false, stride, 0);
    gl.enableVertexAttribArray(this.cardLocs.aNormal);
    gl.vertexAttribPointer(this.cardLocs.aNormal, 3, gl.FLOAT, false, stride, 12);
    gl.enableVertexAttribArray(this.cardLocs.aUv);
    gl.vertexAttribPointer(this.cardLocs.aUv, 2, gl.FLOAT, false, stride, 24);
  }

  // Drawn after the shadows and before the cards, so the deck sits on top of its own light.
  _drawDeckGlow() {
    const gl = this.gl;
    const body = this.sim.bodies.get(this.model.deckIds[0]);
    if (!body) return;
    // wait until the deck has landed, then ease the light in
    const home = this.sim.getDeckHome?.();
    const landed = Math.abs(body.z - CARD_T * 0.5) < 0.04 && (!home || Math.hypot(body.x - home.x, body.y - home.y) < 0.12);
    const now = performance.now();
    if (!landed || this.glowSim !== this.sim) {
      this.glowSim = this.sim;
      this.glowSince = 0;
      if (!landed) return;
    }
    this.glowSince = this.glowSince || now;
    const amount = this.sim.reducedMotion ? 1 : Math.min(1, (now - this.glowSince) / 450);
    const w = CARD_W * 1.75, h = CARD_H * 1.5;
    gl.useProgram(this.glowProg);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.shadowVbo);
    gl.enableVertexAttribArray(this.glowLocs.aPos);
    gl.vertexAttribPointer(this.glowLocs.aPos, 2, gl.FLOAT, false, 0, 0);
    gl.uniformMatrix4fv(this.glowLocs.uViewProj, false, this.viewProj);
    gl.uniform3f(this.glowLocs.uCenter, body.x, body.y, 0.003);
    gl.uniform2f(this.glowLocs.uScale, w, h);
    gl.uniform1f(this.glowLocs.uRotZ, body.rz);
    gl.uniform2f(this.glowLocs.uCard, CARD_W, CARD_H);
    gl.uniform2f(this.glowLocs.uQuad, w, h);
    gl.uniform1f(this.glowLocs.uAmount, amount);
    gl.uniform1f(this.glowLocs.uTime, this.sim.reducedMotion ? 0 : (this.sim.time || 0));
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  // The same light, pulsing, under whatever the crow is calling out. It lies on the cloth, so it
  // takes the item's own shape and turn.
  _drawHintGlow() {
    const gl = this.gl, at = this.hintGlow?.();
    if (!at) return;
    const w = at.w * 1.9, h = at.h * 1.65, t = this.sim.reducedMotion ? 0 : performance.now() / 1000;
    gl.useProgram(this.glowProg);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.shadowVbo);
    gl.enableVertexAttribArray(this.glowLocs.aPos);
    gl.vertexAttribPointer(this.glowLocs.aPos, 2, gl.FLOAT, false, 0, 0);
    gl.uniformMatrix4fv(this.glowLocs.uViewProj, false, this.viewProj);
    gl.uniform3f(this.glowLocs.uCenter, at.x, at.y, 0.004);
    gl.uniform2f(this.glowLocs.uScale, w, h);
    gl.uniform1f(this.glowLocs.uRotZ, at.rz || 0);
    gl.uniform2f(this.glowLocs.uCard, at.w, at.h);
    gl.uniform2f(this.glowLocs.uQuad, w, h);
    gl.uniform1f(this.glowLocs.uAmount, (at.soft || 1) * (this.sim.reducedMotion ? 1 : 0.8 + 0.35 * Math.sin(t * 4.2)));
    gl.uniform1f(this.glowLocs.uTime, t);
    gl.depthMask(false);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    gl.depthMask(true);
  }

  // Helpers for things that lie flat on the cloth (render/table-mats.js).
  flatMatrix(x, y, w, h, rot) {
    return buildBoxModelMatrix(x, y, 0, 0, 0, rot, w, h, 0.004, this._flatMat || (this._flatMat = new Float32Array(16))) || this._flatMat;
  }
  /** Wisps coming off a mat as it goes (render/mat-dissolve.js). */
  matWisps(tex, x, y, side, turn, t) {
    if (this._wisps === undefined) { try { this._wisps = new MatWisps(this.gl, linkProgram); } catch (_) { this._wisps = null; } }
    this._wisps?.draw(tex, this.viewProj, x, y, side, turn, t, this.canvas.height * 1.5);
  }
  useFlat() {
    const gl = this.gl;
    gl.useProgram(this.cardProg);
    this._bindCardAttributes(this.boxVbo);
    gl.uniform1f(this.cardLocs.uLinen, 0);
    gl.uniform1f(this.cardLocs.uUseTex, 1);
    gl.uniform1f(this.cardLocs.uSpecStrength, 0.03);
    gl.uniform1f(this.cardLocs.uHighlight, 0);
    gl.activeTexture(gl.TEXTURE0);
  }
  _drawShadowQuad(x, y, zHeight, rotZ, scaleX, scaleY, opacity, planeZ = 0.002) {
    const gl = this.gl;
    const hAbovePlane = Math.max(0.01, zHeight - planeZ);
    const offsetScale = hAbovePlane * 0.34;
    const sx = x - (this.lightDir[0] / this.lightDir[2]) * offsetScale;
    const sy = y - (this.lightDir[1] / this.lightDir[2]) * offsetScale;
    const spread = 1 + Math.min(0.45, hAbovePlane * 0.14);

    gl.uniform3f(this.shadowLocs.uCenter, sx, sy, planeZ);
    gl.uniform2f(this.shadowLocs.uScale, scaleX * spread, scaleY * spread);
    gl.uniform1f(this.shadowLocs.uRotZ, rotZ);
    gl.uniform1f(this.shadowLocs.uOpacity, opacity);
    gl.uniform1f(this.shadowLocs.uSoftness, Math.min(0.32, 0.12 + hAbovePlane * 0.07));
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  render() {
    const gl = this.gl;
    gl.clearColor(0.05, 0.04, 0.08, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    // Smooth, bounded candlelight flicker matching Mystic Dice (honors reduced motion)
    const t = this.sim.reducedMotion ? 0 : (this.sim.time || 0);
    const fKey = this.sim.reducedMotion
      ? 0
      : Math.sin(t * 2.7) * 0.11 + Math.sin(t * 5.3 + 0.8) * 0.055 + Math.sin(t * 9.1 + 2.0) * 0.025;
    const fFill = this.sim.reducedMotion
      ? 0
      : Math.sin(t * 3.1 + 1.3) * 0.10 + Math.sin(t * 6.1 + 0.4) * 0.05 + Math.sin(t * 9.7 + 1.7) * 0.022;
    this.candleFlicker[0] = fKey;
    this.candleFlicker[1] = fFill;

    const swayX = this.sim.reducedMotion ? 0 : Math.sin(t * 1.9) * 0.018 + Math.sin(t * 4.3) * 0.008;
    const swayY = this.sim.reducedMotion ? 0 : Math.cos(t * 2.3) * 0.015 + Math.cos(t * 5.1) * 0.007;
    const lx = this.baseLightDir[0] + swayX;
    const ly = this.baseLightDir[1] + swayY;
    const lz = this.baseLightDir[2];
    const lLen = Math.hypot(lx, ly, lz) || 1;
    this.lightDir[0] = lx / lLen;
    this.lightDir[1] = ly / lLen;
    this.lightDir[2] = lz / lLen;

    const focusLift = Math.max(this.sim.handLift || 0, this.sim.inspectLift || 0);
    this.candlePos[0] = 3.6 + swayX * 7.0;
    this.candlePos[1] = 2.7 + swayY * 7.0;
    this.candlePos[2] = 2.9 + focusLift * 2.1;
    // A lit candle on the cloth becomes the warm light the cards catch
    const burning = this.candle ? (this.candle.glow ?? (this.candle.lit ? 1 : 0)) : 0;
    if (burning > 0 && !focusLift) {
      const toward = (i, v) => { this.candlePos[i] += (v - this.candlePos[i]) * burning; };
      toward(0, this.candle.x + swayX * 3.0);
      toward(1, this.candle.y + swayY * 3.0);
      toward(2, 3.0);
    }

    // 1. Draw velvet reading cloth table
    gl.useProgram(this.cardProg);
    gl.uniform2f(this.cardLocs.uHalf, CARD_W * 0.5, CARD_H * 0.5);
    gl.uniform1f(this.cardLocs.uLinen, 0);
    this._bindCardAttributes(this.tableVbo);
    gl.uniformMatrix4fv(this.cardLocs.uViewProj, false, this.viewProj);
    gl.uniformMatrix4fv(this.cardLocs.uModel, false, mat4Identity());
    gl.uniform1f(this.cardLocs.uBend, 0);
    gl.uniform1f(this.cardLocs.uBendX, 0);
    gl.uniform1f(this.cardLocs.uTwist, 0);
    gl.uniform3fv(this.cardLocs.uLightDir, this.lightDir);
    gl.uniform3fv(this.cardLocs.uEyePos, this.eyePos);
    gl.uniform3fv(this.cardLocs.uCandlePos, this.candlePos);
    gl.uniform2fv(this.cardLocs.uCandleFlicker, this.candleFlicker);
    gl.uniform4f(this.cardLocs.uColor, 1, 1, 1, 1);
    gl.uniform1f(this.cardLocs.uUseTex, 1);
    gl.uniform1f(this.cardLocs.uHasFoil, 0);
    gl.uniform1f(this.cardLocs.uHasSpotUv, 0);
    gl.uniform1f(this.cardLocs.uSpecStrength, 0.04);
    gl.uniform1f(this.cardLocs.uHighlight, 0);
    const fc = this.foilConfig;
    const foilCol = (fc && fc.colorRgb) || [0.95, 0.75, 0.63];
    const foilShad = (fc && fc.shadowRgb) || [0.48, 0.29, 0.20];
    const foilHi = (fc && fc.highlightRgb) || [1.0, 0.96, 0.92];
    gl.uniform3fv(this.cardLocs.uFoilColor, foilCol);
    gl.uniform3fv(this.cardLocs.uFoilShadow, foilShad);
    gl.uniform3fv(this.cardLocs.uFoilHighlight, foilHi);
    gl.uniform1f(this.cardLocs.uTime, this.sim.reducedMotion ? 0 : (this.sim.time || 0));
    gl.uniform2fv(this.cardLocs.uTiltLight, this.tiltLight);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.emptyMaskTex);
    gl.uniform1i(this.cardLocs.uFoilTex, 1);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, this.emptyMaskTex);
    gl.uniform1i(this.cardLocs.uSpotUvTex, 2);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.clothTex);
    gl.uniform1i(this.cardLocs.uTex, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    this.clearedFrame = !!this.clearTable;
    if (this.clearTable) return; // a box in focus: just the cloth behind it
    // The twelve nights mat is laid for the season, not for one deck: it stays while they choose another
    if (this.mats) this.mats.draw(this.deckVisible || ['twelve-nights', 'daily'].includes(this.sim.activeSpread?.id) ? this.sim.getSpreadRenderState?.()?.slots : null);
    // A fan sweeps right through where the candle stands, so it steps out of the way until the deck is squared again
    const candle = this.sim?.model?.isFanned ? null : this.candle;
    if (candle) this.candleProp.drawBody(candle);
    const censer = this.sim?.model?.isFanned ? null : this.censer;
    if (censer) this.censerProp.drawBody(censer, t);
    for (const bag of this.bags?.values() || []) {
      this.runeBagProp.draw(bag, {
        lit: burning,
        lamp: burning > 0 ? this.candlePos : [3.6, 2.7, 2.9],
      });
    }
    this.crow?.draw(performance.now() / 1000, { lit: burning, lamp: burning > 0 ? this.candlePos : [3.6, 2.7, 2.9] });

    // No live deck out: still draw the table props (boxes, resting decks) with their shadows
    if (!this.deckVisible) {
      gl.depthMask(false);
      gl.useProgram(this.shadowProg);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.shadowVbo);
      gl.enableVertexAttribArray(this.shadowLocs.aPos);
      gl.vertexAttribPointer(this.shadowLocs.aPos, 2, gl.FLOAT, false, 0, 0);
      gl.uniformMatrix4fv(this.shadowLocs.uViewProj, false, this.viewProj);
      for (const p of this.props || []) {
        const lift = p.lift || 0;
        this._drawShadowQuad(p.x, p.y, p.d * 0.6 + lift, p.rot || 0, p.w * 1.04, p.h * 1.04, lift > 0.05 ? 0.38 : 0.55);
      }
      gl.depthMask(true);
      this._drawProps();
      this._drawRestingDecks();
      if (candle) this.candleProp.drawFlame(candle, t);
      if (censer) this.censerProp.drawSmoke(censer, t);
      return;
    }

    // 1b. Draw translucent achromatic ghost outlines for active spread slots on the velvet cloth
    const spreadState =
      typeof this.sim.getSpreadRenderState === 'function' ? this.sim.getSpreadRenderState() : null;
    if (spreadState && spreadState.slots.length > 0) {
      gl.depthMask(false);
      gl.useProgram(this.slotProg);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.shadowVbo);
      gl.enableVertexAttribArray(this.slotLocs.aPos);
      gl.vertexAttribPointer(this.slotLocs.aPos, 2, gl.FLOAT, false, 0, 0);
      gl.uniformMatrix4fv(this.slotLocs.uViewProj, false, this.viewProj);

      const pulse = 0.5 + 0.5 * Math.sin(this.sim.time * 3.1);
      for (let i = 0; i < spreadState.slots.length; i++) {
        if (spreadState.occupied.has(i) || spreadState.reserved?.has(i)) continue;
        const slot = spreadState.slots[i];
        const isNext = i === spreadState.nextSlotIndex;
        // Raise crossed slots slightly so the crossing outline stays crisp even when card 1 is laid
        const zSlot = slot.rot ? 0.018 : 0.004;
        gl.uniform3f(this.slotLocs.uCenter, slot.x, slot.y, zSlot);
        gl.uniform2f(this.slotLocs.uScale, CARD_W * 1.06, CARD_H * 1.05);
        gl.uniform1f(this.slotLocs.uRotZ, slot.rot || 0);
        gl.uniform1f(this.slotLocs.uActive, isNext ? 1.0 : 0.0);
        gl.uniform1f(this.slotLocs.uPulse, isNext ? pulse : 0.0);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      }
      gl.depthMask(true);
    }

    // 2. Draw soft projected shadows on the cloth
    gl.depthMask(false);
    gl.useProgram(this.shadowProg);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.shadowVbo);
    gl.enableVertexAttribArray(this.shadowLocs.aPos);
    gl.vertexAttribPointer(this.shadowLocs.aPos, 2, gl.FLOAT, false, 0, 0);
    gl.uniformMatrix4fv(this.shadowLocs.uViewProj, false, this.viewProj);

    // Grounded shadows for table props (dice boxes, resting decks)
    for (const p of this.props || []) {
      const lift = p.lift || 0;
      this._drawShadowQuad(p.x, p.y, p.d * 0.6 + lift, p.rot || 0, p.w * 1.04, p.h * 1.04, lift > 0.05 ? 0.38 : 0.55);
    }

    // Grounded stack shadows for main deck & cut pile
    // Runes not yet cast are inside their bag: nothing of them is on the table
    const bagged = isBag(this.model.manifest?.id);
    if (!bagged && this.deckVisible && this.model.deckIds.length > 0) {
      const topDeckBody = this.sim.bodies.get(this.model.deckIds[this.model.deckIds.length - 1]);
      const botDeckBody = this.sim.bodies.get(this.model.deckIds[0]);
      if (botDeckBody && topDeckBody) {
        const stackH = Math.max(0.08, topDeckBody.z);
        this._drawShadowQuad(botDeckBody.x, botDeckBody.y, stackH * 0.55, botDeckBody.rz, CARD_W * 1.06, CARD_H * 1.06, 0.52);
        // When shuffling/splitting, also cast soft shadow under the lifted right/left packet
        if (this.sim.getShuffleIntensity() > 0.06) {
          this._drawShadowQuad(topDeckBody.x, topDeckBody.y, stackH, topDeckBody.rz, CARD_W * 1.04, CARD_H * 1.04, 0.28);
        }
      }
    }
    if (this.model.cutPileIds.length > 0) {
      const topCut = this.sim.bodies.get(this.model.cutPileIds[this.model.cutPileIds.length - 1]);
      const botCut = this.sim.bodies.get(this.model.cutPileIds[0]);
      if (botCut && topCut) {
        this._drawShadowQuad(botCut.x, botCut.y, Math.max(0.08, topCut.z * 0.6), botCut.rz, CARD_W * 1.05, CARD_H * 1.05, 0.48);
      }
    }

    // Individual soft shadows for fanned (every 3rd + hovered), table, held, and airborne jumpers
    const fanIds = this.model.fannedIds;
    for (let i = 0; i < fanIds.length; i++) {
      if (i % 3 !== 0 && i !== this.sim.hoveredFanIndex && i !== fanIds.length - 1) continue;
      const b = this.sim.bodies.get(fanIds[i]);
      if (b) {
        const isHover = i === this.sim.hoveredFanIndex;
        this._drawShadowQuad(b.x, b.y, b.z, b.rz, CARD_W, CARD_H, isHover ? 0.34 : 0.16);
      }
    }
    for (const id of this.model.tableIds) {
      const b = this.sim.bodies.get(id);
      if (b) {
        const op = Math.max(0.18, 0.42 - b.z * 0.16);
        this._drawShadowQuad(b.x, b.y, b.z + 0.04, b.rz, CARD_W * 1.02, CARD_H * 1.02, op, 0.002);
      }
    }
    for (const id of this.model.jumperAirIds) {
      const b = this.sim.bodies.get(id);
      if (b) {
        const op = Math.max(0.12, 0.38 - b.z * 0.09);
        this._drawShadowQuad(b.x, b.y, b.z, b.rz, CARD_W, CARD_H, op);
      }
    }
    if (this.model.heldCardId) {
      const b = this.sim.bodies.get(this.model.heldCardId);
      if (b) {
        this._drawShadowQuad(b.x, b.y, b.z, b.rz, CARD_W * 1.03, CARD_H * 1.03, 0.3);
      }
    }
    if (this.deckGlow) this._drawDeckGlow();
    if (this.hintGlow) this._drawHintGlow();
    gl.depthMask(true);

    // 3. Draw all 78 3D cards with true depth buffer & gilded cardstock edges
    gl.useProgram(this.cardProg);
    gl.uniform2f(this.cardLocs.uHalf, CARD_W * 0.5, CARD_H * 0.5);
    gl.uniform1f(this.cardLocs.uLinen, 0);
    this._bindCardAttributes(this.cardVbo);
    gl.uniformMatrix4fv(this.cardLocs.uViewProj, false, this.viewProj);
    gl.uniform3fv(this.cardLocs.uLightDir, this.lightDir);
    gl.uniform3fv(this.cardLocs.uEyePos, this.eyePos);
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(this.cardLocs.uTex, 0);

    const selectedId = this.model.selectedCardId;
    const cutSeamId =
      this.sim.cutPreview.active && this.model.deckIds[this.sim.cutPreview.splitIndex]
        ? this.model.deckIds[this.sim.cutPreview.splitIndex]
        : null;
    const hoveredFanId =
      this.sim.hoveredFanIndex >= 0 && this.sim.hoveredFanIndex < fanIds.length
        ? fanIds[this.sim.hoveredFanIndex]
        : null;

    // Overlapping cards sit closely stacked, so rank cards by height with a deterministic
    // tableOrder tie-breaker and nudge each higher card slightly forward in the depth buffer
    // so the top card always wins cleanly and never flickers or swaps.
    const zRank = this._zRank || (this._zRank = new Map());
    zRank.clear();
    Array.from(this.sim.bodies.values())
      .sort((a, b) => {
        const dz = (a.z || 0) - (b.z || 0);
        if (Math.abs(dz) > 0.004) return dz;
        const ca = this.model.getCard(a.id);
        const cb = this.model.getCard(b.id);
        const dOrd = (ca ? ca.tableOrder || 0 : 0) - (cb ? cb.tableOrder || 0 : 0);
        if (dOrd !== 0) return dOrd;
        return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
      })
      .forEach((b, i) => zRank.set(b.id, i));
    gl.enable(gl.POLYGON_OFFSET_FILL);

    // Cards out of the deck fetch their faces now, so the picture is there when they turn over
    gl.activeTexture(gl.TEXTURE3);
    for (const body of this.sim.bodies.values()) {
      const card = this.model.getCard(body.id);
      if (card && !card.faceUp && OUT_OF_DECK.has(card.zone)) this._getFrontTexture(card);
    }
    gl.activeTexture(gl.TEXTURE0);
    const linenOn = !!(this.model.manifest && this.model.manifest.cardStock === 'linen');
    gl.uniform1f(this.cardLocs.uLinen, linenOn ? 1 : 0);
    let linenThreads = 0;
    let focalPx = 1;
    if (linenOn) {
      const dm = this.model.manifest.dimensionsMm || { width: 63, height: 88 };
      const pitchMm = 0.45; // linen emboss spacing
      gl.uniform2f(this.cardLocs.uLinenFreq, dm.width / pitchMm, dm.height / pitchMm);
      linenThreads = dm.width / pitchMm;
      focalPx = this.canvas.height / (2 * Math.tan(this.fovRad * 0.5));
    }

    // In a bridge shuffle neighbouring cards curve closer together than they are thick, so height alone
    // lets a lower one poke through. Give each deck card its own slice of depth, in deck order, until it settles.
    const bridgeOrder = this._bridgeOrder(this.model, this.sim);

    let cardIndex = 0;
    for (const body of this.sim.bodies.values()) {
      cardIndex += 1;
      const card = this.model.getCard(body.id);
      if (!card || (bagged && card.zone === CARD_ZONES.IN_DECK)) continue;
      gl.polygonOffset(-1, -4 * (zRank.get(body.id) || 0));
      if (bridgeOrder) {
        if (bridgeOrder.has(body.id)) gl.polygonOffset(0, 0);
        this._depthSlice(bridgeOrder, body.id);
      }
      if (linenOn) {
        // Only show the fine weave when each thread spans a few pixels; otherwise it shimmers.
        const dist = Math.hypot(this.eyePos[0] - body.x, this.eyePos[1] - body.y, this.eyePos[2] - (body.z || 0)) || 1;
        const pxPerThread = (CARD_W * focalPx) / dist / linenThreads;
        gl.uniform1f(this.cardLocs.uLinenDetail, Math.min(1, Math.max(0, (pxPerThread - 1.6) / 1.6)));
      }

      const modelMat = buildCardModelMatrixFromBody(body, this.tempModelMat);
      gl.uniformMatrix4fv(this.cardLocs.uModel, false, modelMat);
      const flex = this.rigid ? 0 : 1;
      gl.uniform1f(this.cardLocs.uBend, flex * (body.bend || 0));
      gl.uniform1f(this.cardLocs.uBendX, flex * (body.bendX || 0));
      gl.uniform1f(this.cardLocs.uTwist, flex * (body.twist || 0));

      const isSelected =
        (card.zone === CARD_ZONES.ON_TABLE && body.id === selectedId) ||
        body.id === hoveredFanId ||
        body.id === this.model.heldCardId ||
        body.id === cutSeamId;
      gl.uniform1f(this.cardLocs.uHighlight, body.id === cutSeamId ? 0.85 : isSelected ? 0.55 : 0.0);

      // Draw rounded card back (+Z face) with optional metallic foil & glossy Spot UV
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this._getBackTexture(card));
      if (this.backFoilReady) {
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, this.backFoilTex);
        gl.uniform1f(this.cardLocs.uHasFoil, 1);
      } else {
        gl.uniform1f(this.cardLocs.uHasFoil, 0);
      }
      if (this.backSpotUvReady) {
        gl.activeTexture(gl.TEXTURE2);
        gl.bindTexture(gl.TEXTURE_2D, this.backSpotUvTex);
        gl.uniform1f(this.cardLocs.uHasSpotUv, 1);
      } else {
        gl.uniform1f(this.cardLocs.uHasSpotUv, 0);
      }
      gl.activeTexture(gl.TEXTURE0);
      gl.uniform1f(this.cardLocs.uUseTex, 1);
      gl.uniform4f(this.cardLocs.uColor, 1, 1, 1, 1);
      gl.uniform1f(this.cardLocs.uSpecStrength, linenOn ? 0.02 : this.backSpotUvReady ? 0.035 : 0.22);
      gl.drawArrays(gl.TRIANGLES, this.backVertOffset, this.backVertCount);

      // Draw rounded card front (-Z face) — always pre-load front + foil for visible/inspected cards
      gl.uniform1f(this.cardLocs.uHasSpotUv, 0);
      const needsFront =
        card.faceUp ||
        body.flipping ||
        body.id === this.sim.inspectedCardId ||
        card.zone === CARD_ZONES.JUMPER_AIR ||
        Math.abs(body.ry) > 0.35;
      if (needsFront) {
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, this._getFrontTexture(card));
        const frontFoilTex = this._getFrontFoilTexture(card);
        if (frontFoilTex) {
          gl.activeTexture(gl.TEXTURE1);
          gl.bindTexture(gl.TEXTURE_2D, frontFoilTex);
          gl.uniform1f(this.cardLocs.uHasFoil, 1);
          gl.activeTexture(gl.TEXTURE0);
        } else {
          gl.uniform1f(this.cardLocs.uHasFoil, 0);
        }
        gl.uniform1f(this.cardLocs.uUseTex, 1);
        gl.uniform4f(this.cardLocs.uColor, 1, 1, 1, 1);
        gl.uniform1f(this.cardLocs.uSpecStrength, linenOn ? 0.02 : 0.14);
        gl.drawArrays(gl.TRIANGLES, this.frontVertOffset, this.frontVertCount);
      } else {
        gl.uniform1f(this.cardLocs.uHasFoil, 0);
        gl.uniform1f(this.cardLocs.uUseTex, 0);
        gl.uniform4f(this.cardLocs.uColor, 0.92, 0.87, 0.76, 1);
        gl.uniform1f(this.cardLocs.uSpecStrength, linenOn ? 0.02 : 0.06);
        gl.drawArrays(gl.TRIANGLES, this.frontVertOffset, this.frontVertCount);
      }

      // Draw smooth rounded cardstock edge skirt (extra metallic gleam on gilded foil decks)
      const stripe = 0.86 + ((cardIndex * 37) % 19) * 0.008;
      gl.uniform1f(this.cardLocs.uHasFoil, 0);
      gl.uniform1f(this.cardLocs.uHasSpotUv, 0);
      gl.uniform1f(this.cardLocs.uUseTex, 0);
      gl.uniform4f(
        this.cardLocs.uColor,
        this.edgeRgb[0] * stripe,
        this.edgeRgb[1] * stripe,
        this.edgeRgb[2] * stripe,
        1
      );
      gl.uniform1f(this.cardLocs.uSpecStrength, this.foilConfig ? 0.56 : 0.34);
      gl.drawArrays(gl.TRIANGLES, this.edgeVertOffset, this.edgeVertCount);
    }
    if (bridgeOrder) gl.depthRange(0, 1);
    gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(0, 0);
    gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.uniform1f(this.cardLocs.uLinen, 0);

    this._drawProps();
    this._drawRestingDecks();

    // 4. Cast crisp soft contact shadows ON TOP of lower stacked cards (Celtic Cross / clarifiers!)
    let hasStackedShadow = false;
    for (const id of this.model.tableIds) {
      const b = this.sim.bodies.get(id);
      if (b && b.stackSupportZ > 0.01 && id !== this.sim.inspectedCardId) {
        if (!hasStackedShadow) {
          hasStackedShadow = true;
          gl.depthMask(false);
          gl.useProgram(this.shadowProg);
          gl.bindBuffer(gl.ARRAY_BUFFER, this.shadowVbo);
          gl.enableVertexAttribArray(this.shadowLocs.aPos);
          gl.vertexAttribPointer(this.shadowLocs.aPos, 2, gl.FLOAT, false, 0, 0);
          gl.uniformMatrix4fv(this.shadowLocs.uViewProj, false, this.viewProj);
        }
        this._drawShadowQuad(
          b.x,
          b.y,
          b.z + 0.02,
          b.rz,
          CARD_W * 1.01,
          CARD_H * 1.01,
          0.32,
          b.stackSupportZ
        );
      }
    }
    if (hasStackedShadow) {
      gl.depthMask(true);
    }
    if (candle) this.candleProp.drawFlame(candle, t);
    if (censer) this.censerProp.drawSmoke(censer, t);
  }
}
