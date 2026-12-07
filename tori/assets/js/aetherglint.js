const ADV_DEFAULTS = {
  seed: 7,
  loopMs: 6960,
  bendAmount: 15,
  stemSway: 150,
  swayMix: 40,
  gustSize: 100,
  lean: 7,
  moundHeight: 4,
  moundSize: 100,
  bladeLength: 100,
  bladeWidth: 120,
  focusBlur: 5,
  haze: 35,
  rimStrength: 85,
  litColor: '#8AAA18',
  hotColor: '#CACC34',
  shadowColor: '#172604',
  rootColor: '#162404',
  rockColor: '#74491E',
  rockLitColor: '#A4A026',
  rockDarkColor: '#4E3212',
  stemColor: '#4A8C24',
  glowColor: '#FFCB8C',
  glowAmount: 65,
  flowerSize: 100,
  hover: 50,
  grain: 0,
  vignette: 0,
};

const TOP_DEFAULTS = {
  background: '#E2A8AE',
  grassColor: '#4A700E',
  tipColor: '#F4D040',
  flowerColor: '#F2C83A',
  speed: 50,
  wind: 100,
  density: 70,
  scale: 200,
  hover: 50,
};

const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
const clamp01 = (v) => clamp(v, 0, 1);
const smoothstep = (e0, e1, x) => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};
const num = (v, d) => (typeof v === 'number' && Number.isFinite(v) ? v : d);

function parseColor(v, fb = '#000000') {
  let s = typeof v === 'string' ? v.trim() : '';
  const mVar = s.match(/^var\([^,]+,\s*(.+)\)$/);
  if (mVar) s = mVar[1].trim();
  if (s[0] === '#') {
    let h = s.slice(1);
    if (h.length === 3 || h.length === 4) h = h.split('').map((c) => c + c).join('');
    if (h.length >= 6) {
      const n = parseInt(h.slice(0, 6), 16);
      if (!isNaN(n)) return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
    }
  }
  const mRgb = s.match(/rgba?\(([^)]+)\)/);
  if (mRgb) {
    const p = mRgb[1].split(/[\s,/]+/).filter(Boolean).map(parseFloat);
    if (p.length >= 3 && p.every((c) => !isNaN(c))) return [p[0] / 255, p[1] / 255, p[2] / 255];
  }
  return v === fb ? [0, 0, 0] : parseColor(fb, fb);
}

function mix3(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

function rng(seed) {
  return function () {
    seed |= 0;
    seed = (seed + 1831565813) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2i(x, y, s) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, -2048144777)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function vnoise(x, y, s) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = hash2i(ix, iy, s), b = hash2i(ix + 1, iy, s);
  const c = hash2i(ix, iy + 1, s), d = hash2i(ix + 1, iy + 1, s);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x, y, s) {
  const n = vnoise(x, y, s) * 0.6 + vnoise(x * 2.1 + 5.2, y * 2.1 + 1.3, s + 1) * 0.28 + vnoise(x * 4.3 + 2.7, y * 4.3 + 9.1, s + 2) * 0.12;
  return clamp01((n - 0.5) * 1.9 + 0.5);
}

function ridgeY(x) {
  const t = clamp01(x / 0.66);
  return 0.656 - 0.097 * (t * t * (3 - 2 * t)) + 0.007 * Math.sin(x * 23 + 1.3) + 0.005 * Math.sin(x * 41 + 0.4);
}

function lowerBound(arr, n, val) {
  let l = 0, r = n;
  while (l < r) {
    const m = (l + r) >> 1;
    if (arr[m] < val) l = m + 1;
    else r = m;
  }
  return l;
}

const ROCK_SHAPES = {
  boulder: { pts: [[0, 1], [0.02, 0.62], [0.09, 0.32], [0.22, 0.1], [0.42, 0], [0.66, 0.03], [0.84, 0.14], [0.95, 0.38], [1, 0.72], [1, 1]], peak: [0.5, 0.32] },
  wedge: { pts: [[0, 1], [0.06, 0.68], [0.2, 0.34], [0.4, 0.04], [0.5, 0], [0.62, 0.12], [0.8, 0.42], [0.94, 0.7], [1, 1]], peak: [0.47, 0.35] },
  small: { pts: [[0, 1], [0.08, 0.5], [0.3, 0.1], [0.58, 0], [0.84, 0.25], [1, 0.7], [1, 1]], peak: [0.55, 0.38] },
  slab: { pts: [[0, 1], [0.06, 0.45], [0.28, 0.12], [0.66, 0], [0.9, 0.2], [1, 0.6], [1, 1]], peak: [0.6, 0.4] },
  pointed: { pts: [[0, 1], [0.15, 0.5], [0.42, 0.04], [0.55, 0], [0.78, 0.4], [1, 1]], peak: [0.5, 0.4] },
  edge: { pts: [[0, 1], [0, 0.15], [0.45, 0], [0.85, 0.3], [1, 1]], peak: [0.4, 0.4] },
};

const ROCKS = [
  { x0: 0.283, x1: 0.332, y0: 0.648, y1: 0.69, shape: 'small' },
  { x0: 0.545, x1: 0.635, y0: 0.596, y1: 0.65, shape: 'slab' },
  { x0: -0.004, x1: 0.03, y0: 0.656, y1: 0.722, shape: 'edge' },
  { x0: -0.01, x1: 0.166, y0: 0.607, y1: 0.78, shape: 'wedge' },
  { x0: 0.693, x1: 0.889, y0: 0.545, y1: 0.735, shape: 'boulder' },
  { x0: 0.322, x1: 0.389, y0: 0.694, y1: 0.78, shape: 'small' },
  { x0: 0.435, x1: 0.508, y0: 0.735, y1: 0.783, shape: 'slab' },
  { x0: 0.557, x1: 0.598, y0: 0.762, y1: 0.828, shape: 'pointed' },
  { x0: 0.815, x1: 0.923, y0: 0.811, y1: 1.04, shape: 'small' },
];

const CLUMPS = [
  { x0: 0.186, x1: 0.227, yTop: 0.71, yBase: 0.79, heads: 5, r: 3, spread: 0.6, twig: false, w: 0.8 },
  { x0: 0.347, x1: 0.383, yTop: 0.566, yBase: 0.7, heads: 6, r: 2.4, spread: 0.35, twig: true, w: 0.7 },
  { x0: 0.513, x1: 0.523, yTop: 0.616, yBase: 0.66, heads: 2, r: 2.2, spread: 0.3, twig: false, w: 0.7 },
  { x0: 0.572, x1: 0.592, yTop: 0.514, yBase: 0.61, heads: 3, r: 2.6, spread: 0.35, twig: true, w: 0.7 },
  { x0: 0.677, x1: 0.689, yTop: 0.52, yBase: 0.575, heads: 2, r: 2.4, spread: 0.3, twig: false, w: 0.7 },
  { x0: 0.705, x1: 0.766, yTop: 0.434, yBase: 0.575, heads: 5, r: 3.9, spread: 0.3, twig: true, w: 0.8 },
  { x0: 0.77, x1: 0.821, yTop: 0.607, yBase: 0.725, heads: 5, r: 6.5, spread: 0.58, twig: false, w: 1 },
  { x0: 0.852, x1: 0.884, yTop: 0.507, yBase: 0.575, heads: 3, r: 2.6, spread: 0.35, twig: true, w: 0.7 },
  { x0: 0.962, x1: 0.977, yTop: 0.514, yBase: 0.585, heads: 2, r: 2.4, spread: 0.3, twig: false, w: 0.7 },
];

const BLADE_STRIDE = 13;
const STRIP_VERTS = 14;

function buildBlades(count, seed, moundH, moundSize, leanDeg) {
  const rand = rng(seed * 7919 + 13);
  const raw = new Float32Array(count * BLADE_STRIDE);
  const keys = new Float32Array(count);
  const ms = 100 / Math.max(moundSize, 10);
  const leanRad = (leanDeg * Math.PI) / 180;

  for (let i = 0; i < count; i++) {
    const p = rand() < 0.6 ? 1 - Math.sqrt(1 - rand()) : rand();
    const x = -0.03 + 1.06 * rand();
    const ry = ridgeY(x);
    const persp = 0.28 + 0.72 * p;
    const gx = ((x - 0.5) / persp) * 6 * ms;
    const gy = p * 9 * ms;
    const m = fbm(gx, gy, seed);
    const m2 = fbm(gx + 0.25, gy, seed);
    const y = ry + (1.04 - ry) * Math.pow(p, 1.1) - m * moundH * (0.25 + 0.75 * p);
    const len = (0.011 + 0.058 * Math.pow(p, 1.5)) * (0.6 + 0.8 * rand()) * (0.7 + 0.6 * m);
    const wid = 0.8 + 2.4 * p * p + rand() * 0.6;
    const ang = leanRad + (rand() - 0.5) * 0.55 + (m2 - m) * 1.2;
    const damp = 1 - 0.45 * smoothstep(0.6, 1.15, (1 - x) * 0.65 + p * 0.65);
    const lit = clamp01((0.08 + 1.1 * smoothstep(0.3, 0.8, m) - (m2 - m) * 2 + (rand() - 0.5) * 0.25) * damp);
    const band = Math.exp(-Math.pow((y - 0.8) / 0.09, 2)) * smoothstep(0.18, 0.35, x) * (1 - smoothstep(0.82, 0.97, x));
    const rim = clamp01((0.25 + 0.75 * band) * (0.35 + 0.65 * smoothstep(0.4, 0.85, m)) + (rand() - 0.5) * 0.2);
    const hot = smoothstep(0.35, 0.75, vnoise(gx * 0.7 + 31, gy * 0.7 + 7, seed + 5));
    const idx = i * BLADE_STRIDE;
    raw[idx] = x;
    raw[idx + 1] = y;
    raw[idx + 2] = len;
    raw[idx + 3] = wid;
    raw[idx + 4] = ang;
    raw[idx + 5] = lit;
    raw[idx + 6] = rim;
    raw[idx + 7] = hot;
    raw[idx + 8] = rand() * Math.PI * 2;
    raw[idx + 9] = 3 + Math.floor(rand() * 5);
    raw[idx + 10] = Math.pow(1 - p, 4);
    raw[idx + 11] = smoothstep(0.84, 1, p);
    raw[idx + 12] = (0.85 + 0.25 * rand()) * Math.sqrt(damp);
    keys[i] = y;
  }

  const order = new Uint32Array(count);
  for (let i = 0; i < count; i++) order[i] = i;
  order.sort((a, b) => keys[a] - keys[b]);

  const sorted = new Float32Array(count * BLADE_STRIDE);
  const sortedKeys = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const src = order[i];
    sorted.set(raw.subarray(src * BLADE_STRIDE, src * BLADE_STRIDE + BLADE_STRIDE), i * BLADE_STRIDE);
    sortedKeys[i] = keys[src];
  }
  return { data: sorted, keys: sortedKeys };
}

function buildGround(seed, moundH, moundSize) {
  const ms = 100 / Math.max(moundSize, 10);
  const data = new Float32Array(966);
  for (let i = 0; i <= 160; i++) {
    const x = -0.02 + (1.04 * i) / 160;
    const gx = ((x - 0.5) / 0.28) * 6 * ms;
    const y = ridgeY(x) - fbm(gx, 0, seed) * moundH * 0.25 + 0.012;
    data.set([x, y, 0, x, 1.02, 1], i * 6);
  }
  return data;
}

function buildRocks(seed) {
  const rand = rng(seed * 131 + 5);
  const verts = [];
  const ranges = [];
  const light = [0.75, -0.66];
  const lLen = Math.hypot(light[0], light[1]);
  light[0] /= lLen;
  light[1] /= lLen;

  ROCKS.forEach((rk, idx) => {
    const first = verts.length / 6;
    const shape = ROCK_SHAPES[rk.shape];
    const poly = [];
    const pts = shape.pts;
    for (let i = 0; i < pts.length; i++) {
      const p0 = pts[i], p1 = pts[(i + 1) % pts.length];
      poly.push(p0);
      if (i < pts.length - 1) {
        const mx = (p0[0] + p1[0]) / 2, my = (p0[1] + p1[1]) / 2;
        const dx = p1[0] - p0[0], dy = p1[1] - p0[1];
        const d = Math.hypot(dx, dy) || 1;
        const jitter = (rand() - 0.5) * 0.08;
        poly.push([mx - (dy / d) * jitter, my + (dx / d) * jitter]);
      }
    }
    const peak = shape.peak;
    const inner = poly.map((pt) => {
      const k = 0.45 + (rand() - 0.5) * 0.2;
      return [pt[0] + (peak[0] - pt[0]) * k + (rand() - 0.5) * 0.04, pt[1] + (peak[1] - pt[1]) * k + (rand() - 0.5) * 0.04];
    });
    const cx = (rk.x0 + rk.x1) / 2;
    const ry = ridgeY(cx);
    const p = Math.pow(clamp01((rk.y1 - ry) / (1.04 - ry)), 1 / 1.1);
    const haze = Math.pow(1 - p, 4);
    const mapPt = (pt) => [rk.x0 + pt[0] * (rk.x1 - rk.x0), rk.y0 + pt[1] * (rk.y1 - rk.y0)];
    const pushTri = (a, b, c, isCap) => {
      const mx = (a[0] + b[0] + c[0]) / 3 - peak[0];
      const my = (a[1] + b[1] + c[1]) / 3 - peak[1];
      const vx = mx * (rk.x1 - rk.x0) * 1.5;
      const vy = my * (rk.y1 - rk.y0);
      const vn = Math.hypot(vx, vy) || 1;
      let dot = (vx / vn) * light[0] + (vy / vn) * light[1];
      if (isCap) dot *= 0.5;
      const shade = clamp(0.5 + 0.45 * dot + (rand() - 0.5) * 0.28, 0.04, 1);
      for (const pt of [a, b, c]) {
        const wp = mapPt(pt);
        verts.push(wp[0], wp[1], shade, pt[1], haze, idx * 1.7);
      }
    };
    const N = poly.length;
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      pushTri(poly[i], poly[j], inner[j], false);
      pushTri(poly[i], inner[j], inner[i], false);
      pushTri(peak, inner[i], inner[j], true);
    }
    ranges.push({ first, count: verts.length / 6 - first, y: rk.y1 - 0.12 * (rk.y1 - rk.y0) });
  });

  return { data: new Float32Array(verts), ranges };
}

function buildFlowers(seed) {
  const rand = rng(seed * 31 + 7);
  const verts = [];
  const ranges = [];

  CLUMPS.forEach((cl, idx) => {
    const first = verts.length / 12;
    const h = cl.yBase - cl.yTop;
    const cx = (cl.x0 + cl.x1) / 2;
    const cSeed = idx * 3.1;
    const hb = (y) => clamp((cl.yBase - y) / h, 0, 1.3);
    const pushV = (px, py, ox, oy, kind, u, v, fSeed) => {
      verts.push(px, py, ox, oy, hb(py), kind, h, fSeed, cx, cl.yBase, u, v);
    };
    const seg = (x0, y0, x1, y1, w) => {
      const dx = (x1 - x0) * 1200, dy = (y1 - y0) * 800;
      const d = Math.hypot(dx, dy) || 1;
      const nx = (-dy / d) * w, ny = (dx / d) * w;
      pushV(x0, y0, nx, ny, 0, 1, 0, cSeed);
      pushV(x0, y0, -nx, -ny, 0, -1, 0, cSeed);
      pushV(x1, y1, nx, ny, 0, 1, 0, cSeed);
      pushV(x1, y1, nx, ny, 0, 1, 0, cSeed);
      pushV(x0, y0, -nx, -ny, 0, -1, 0, cSeed);
      pushV(x1, y1, -nx, -ny, 0, -1, 0, cSeed);
    };
    const head = (x, y, rad, fSeed) => {
      const s = rad * 1.25;
      const quad = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]];
      for (const q of quad) pushV(x, y, q[0] * s, q[1] * s, 1, q[0] * 1.25, q[1] * 1.25, fSeed);
    };
    const sw = 0.75 * cl.w + 0.6;
    for (let i = 0; i < cl.heads; i++) {
      const tx = cl.x0 + (cl.x1 - cl.x0) * (i === 0 ? 0.5 + (rand() - 0.5) * 0.4 : rand());
      const ty = i === 0 ? cl.yTop : cl.yTop + h * cl.spread * rand();
      const bx = cx + (rand() - 0.5) * (cl.x1 - cl.x0) * 0.25;
      const by = cl.yBase;
      const mx = bx + (tx - bx) * 0.2;
      const my = (by + ty) / 2;
      const pts = [];
      for (let k = 0; k <= 9; k++) {
        const t = k / 9, u = 1 - t;
        pts.push([u * u * bx + 2 * u * t * mx + t * t * tx, u * u * by + 2 * u * t * my + t * t * ty]);
      }
      for (let k = 0; k < 9; k++) seg(pts[k][0], pts[k][1], pts[k + 1][0], pts[k + 1][1], sw);
      if (cl.twig && rand() < 0.8) {
        const pt = pts[4 + Math.floor(rand() * 4)];
        const dir = rand() < 0.5 ? -1 : 1;
        const fx = pt[0] + dir * (0.006 + rand() * 0.01);
        const fy = pt[1] - (0.012 + rand() * 0.014);
        seg(pt[0], pt[1], fx, fy, sw * 0.8);
        head(fx, fy, cl.r * 0.55, rand() * 10);
      }
      head(tx, ty, cl.r * (0.85 + 0.4 * rand()), rand() * 10);
    }
    ranges.push({ first, count: verts.length / 12 - first, y: cl.yBase });
  });

  return { data: new Float32Array(verts), ranges };
}

const WIND_GLSL = `
uniform float uGust;
uniform float uSway;
float hash21(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float pnoise(vec2 p, float P){
  vec2 i = floor(p); vec2 f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  float x0 = mod(i.x, P); float x1 = mod(i.x + 1.0, P);
  float a = hash21(vec2(x0, i.y)); float b = hash21(vec2(x1, i.y));
  float c = hash21(vec2(x0, i.y + 1.0)); float d = hash21(vec2(x1, i.y + 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y) * 2.0 - 1.0;
}
float windAt(vec2 p, float t, float ph, float k){
  const float TAU = 6.2831853;
  float g = 0.65 * pnoise(vec2(p.x * 2.5 * uGust - t * 4.0, p.y * 3.5 * uGust + 0.7), 4.0)
          + 0.35 * pnoise(vec2(p.x * 5.0 * uGust - t * 8.0, p.y * 7.0 * uGust + 3.1), 8.0);
  float s = 0.78 + 0.22 * cos(TAU * 3.0 * (t - 0.79));
  float sway = sin(TAU * k * t + ph);
  return s * mix(g * 1.3, sway, uSway) + 0.2;
}
`;

const BLADE_VS = `#version 300 es
precision highp float;
layout(location=0) in vec2 aV;
layout(location=1) in vec4 aA;
layout(location=2) in vec4 aB;
layout(location=3) in vec4 aC;
layout(location=4) in float aS;
uniform vec2 uRes;
uniform float uT;
uniform float uAmp;
uniform float uLen;
uniform float uWidth;
uniform float uBlurPx;
uniform float uHazeAmt;
uniform vec4 uMouse;
${WIND_GLSL}
out float vH; out float vSide; out float vLit; out float vRim; out float vHot;
out float vHaze; out float vAlpha; out float vSoft; out float vShade; out float vLight;
void main(){
  float h = aV.x;
  float unit = uRes.y / 800.0;
  float w = windAt(aA.xy, uT, aC.x, aC.y);
  vec2 dm = (aA.xy - uMouse.xy) * vec2(uRes.x / uRes.y, 1.0);
  float near = exp(-dot(dm, dm) / 0.04);
  w += near * uMouse.z * (dm.x * inversesqrt(dm.x * dm.x + 0.0064)) * (1.8 + 1.6 * uMouse.w);
  float bend = w * uAmp;
  float len = aA.z * uRes.y * uLen;
  float sl = sin(aB.x); float cl = cos(aB.x);
  float hh = h * h;
  vec2 p = aA.xy * uRes + vec2(len * (sl * h + bend * hh), -len * h * cl * (1.0 - 0.35 * bend * bend * hh));
  vec2 tang = normalize(vec2(sl + 2.0 * bend * h, -cl) + vec2(1e-5));
  vec2 nrm = vec2(-tang.y, tang.x);
  float halfW = 0.5 * aA.w * uWidth * unit * pow(1.0 - h, 0.75);
  float blur = aC.w * uBlurPx * unit;
  float wTot = halfW + 0.5 + blur * 0.5;
  p += nrm * aV.y * wTot;
  vSoft = clamp((wTot - halfW) / wTot, 0.02, 1.0);
  vAlpha = clamp(0.45 + halfW, 0.0, 1.0) * mix(1.0, 0.55, aC.w);
  vH = h; vSide = aV.y; vLit = aB.y; vHot = aB.w;
  vRim = aB.z * (1.0 + near * uMouse.z * 0.6);
  vHaze = aC.z * uHazeAmt; vShade = aS;
  vLight = clamp(0.5 + 0.45 * w, 0.0, 1.0);
  gl_Position = vec4(p.x / uRes.x * 2.0 - 1.0, 1.0 - p.y / uRes.y * 2.0, 0.0, 1.0);
}`;

const BLADE_FS = `#version 300 es
precision highp float;
uniform vec3 uRoot; uniform vec3 uShadow; uniform vec3 uGrass; uniform vec3 uLit;
uniform vec3 uHot; uniform vec3 uRim; uniform vec3 uHaze; uniform float uRimAmt;
in float vH; in float vSide; in float vLit; in float vRim; in float vHot;
in float vHaze; in float vAlpha; in float vSoft; in float vShade; in float vLight;
out vec4 o;
void main(){
  float h = vH;
  vec3 body = mix(uShadow, uGrass, smoothstep(0.0, 0.55, vLit));
  body = mix(body, mix(uLit, uHot, vHot), smoothstep(0.45, 1.0, vLit));
  vec3 col = mix(uRoot, body, smoothstep(0.0, 0.6, h + vLit * 0.2));
  float rim = vRim * smoothstep(0.35, 1.0, h) * (0.45 + 0.75 * vLight) * uRimAmt;
  col = mix(col, uRim, clamp(rim, 0.0, 1.0));
  col *= vShade;
  col = mix(col, uHaze, clamp(vHaze, 0.0, 1.0));
  float cov = clamp((1.0 - abs(vSide)) / max(vSoft, 0.02), 0.0, 1.0);
  float a = cov * vAlpha * (1.0 - 0.45 * smoothstep(0.8, 1.0, h));
  o = vec4(col * a, a);
}`;

const GROUND_VS = `#version 300 es
precision highp float;
layout(location=0) in vec2 aP;
layout(location=1) in float aT;
out float vT;
void main(){ vT = aT; gl_Position = vec4(aP.x * 2.0 - 1.0, 1.0 - aP.y * 2.0, 0.0, 1.0); }`;

const GROUND_FS = `#version 300 es
precision highp float;
uniform vec3 uRoot; uniform vec3 uShadow; uniform vec3 uHaze; uniform float uHazeAmt;
in float vT; out vec4 o;
void main(){
  vec3 top = mix(uShadow, uHaze, uHazeAmt * 0.5);
  o = vec4(mix(top, uRoot, smoothstep(0.0, 0.5, vT)), 1.0);
}`;

const QUAD_VS = `#version 300 es
precision highp float;
out vec2 vUV;
void main(){
  vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
  vUV = p * 0.5 + 0.5;
  gl_Position = vec4(p, 0.0, 1.0);
}`;

const SKY_FS = `#version 300 es
precision highp float;
uniform vec3 uBg; uniform vec3 uGlow; uniform float uGlowAmt;
in vec2 vUV; out vec4 o;
void main(){
  float y = 1.0 - vUV.y;
  o = vec4(mix(uBg, uGlow, uGlowAmt * pow(smoothstep(0.0, 0.62, y), 1.6)), 1.0);
}`;

const OVERLAY_FS = `#version 300 es
precision highp float;
uniform float uGrain; uniform float uVig; uniform float uSeed; uniform vec2 uRes;
in vec2 vUV; out vec4 o;
float h1(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){
  vec2 c = (vUV - 0.5) * vec2(uRes.x / uRes.y, 1.0);
  float v = uVig * smoothstep(0.35, 1.05, length(c) * 1.1);
  float n = h1(gl_FragCoord.xy + vec2(uSeed, uSeed * 0.37)) - 0.5;
  float g = uGrain * 0.35;
  vec3 add = vec3(max(n, 0.0) * 2.0 * g);
  float a = v + (1.0 - v) * max(-n, 0.0) * 2.0 * g;
  o = vec4(add * (1.0 - v), a);
}`;

const ROCK_VS = `#version 300 es
precision highp float;
layout(location=0) in vec2 aP;
layout(location=1) in vec4 aI;
out vec2 vP; out float vShade; out float vY; out float vHaze; out float vSeed;
void main(){
  vP = aP; vShade = aI.x; vY = aI.y; vHaze = aI.z; vSeed = aI.w;
  gl_Position = vec4(aP.x * 2.0 - 1.0, 1.0 - aP.y * 2.0, 0.0, 1.0);
}`;

const ROCK_FS = `#version 300 es
precision highp float;
uniform vec3 uRockDark; uniform vec3 uRock; uniform vec3 uRockLit; uniform vec3 uHaze;
uniform float uHazeAmt; uniform float uAspect;
in vec2 vP; in float vShade; in float vY; in float vHaze; in float vSeed;
out vec4 o;
float h21(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vn(vec2 p){ vec2 i = floor(p); vec2 f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), u.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), u.x), u.y); }
void main(){
  vec3 col = mix(uRockDark, uRock, smoothstep(0.0, 0.5, vShade));
  col = mix(col, uRockLit, smoothstep(0.5, 1.0, vShade));
  vec2 q = vP * vec2(uAspect, 1.0) * 160.0 + vSeed * 17.0;
  float n = vn(q) * 0.6 + vn(q * 2.7) * 0.4;
  col *= 0.82 + 0.36 * n;
  col *= mix(1.0, 0.45, smoothstep(0.55, 1.0, vY));
  col = mix(col, uHaze, clamp(vHaze * uHazeAmt, 0.0, 1.0));
  o = vec4(col, 1.0);
}`;

const FLOWER_VS = `#version 300 es
precision highp float;
layout(location=0) in vec2 aP;
layout(location=1) in vec2 aO;
layout(location=2) in vec4 aI;
layout(location=3) in vec4 aJ;
uniform vec2 uRes; uniform float uT; uniform float uAmp; uniform float uHead; uniform vec4 uMouse;
${WIND_GLSL}
out vec2 vUV; out float vKind; out float vH; out float vSeed;
void main(){
  float unit = uRes.y / 800.0;
  vec2 base = aJ.xy;
  float w = windAt(base, uT, base.x * 37.0, 4.0);
  vec2 dm = (base - uMouse.xy) * vec2(uRes.x / uRes.y, 1.0);
  float near = exp(-dot(dm, dm) / 0.04);
  w += near * uMouse.z * (dm.x * inversesqrt(dm.x * dm.x + 0.0064)) * (1.8 + 1.6 * uMouse.w);
  float bend = w * uAmp;
  float hb = aI.x;
  float L = aI.z * uRes.y;
  vec2 p = aP * uRes + vec2(L * bend * hb * hb, L * 0.3 * bend * bend * hb * hb);
  float sc = aI.y > 0.5 ? uHead : 1.0;
  p += aO * unit * sc;
  vUV = aJ.zw; vKind = aI.y; vH = hb; vSeed = aI.w;
  gl_Position = vec4(p.x / uRes.x * 2.0 - 1.0, 1.0 - p.y / uRes.y * 2.0, 0.0, 1.0);
}`;

const FLOWER_FS = `#version 300 es
precision highp float;
uniform vec3 uStem; uniform vec3 uStemTip; uniform vec3 uFlower;
in vec2 vUV; in float vKind; in float vH; in float vSeed;
out vec4 o;
void main(){
  if (vKind < 0.5) {
    float cov = (1.0 - smoothstep(0.35, 1.0, abs(vUV.x))) * 0.95;
    vec3 c = mix(uStem, uStemTip, smoothstep(0.4, 1.0, vH));
    o = vec4(c * cov, cov);
    return;
  }
  float r = length(vUV);
  float ang = atan(vUV.y, vUV.x);
  float edge = 0.86 + 0.07 * sin(ang * 11.0 + vSeed * 13.0) + 0.04 * sin(ang * 23.0 + vSeed * 7.0);
  float cov = 1.0 - smoothstep(edge - 0.14, edge + 0.04, r);
  vec3 dark = uFlower * 0.55;
  vec3 hi = mix(uFlower, vec3(1.0), 0.4);
  vec3 c = mix(dark, uFlower, 1.0 - smoothstep(-0.3, 0.85, vUV.y));
  c = mix(c, hi, (1.0 - smoothstep(-0.75, -0.1, vUV.y)) * (1.0 - smoothstep(0.2, 0.9, abs(vUV.x))) * 0.8);
  c *= 0.92 + 0.16 * fract(sin(dot(floor(vUV * 9.0), vec2(12.9898, 78.233)) + vSeed) * 43758.5453);
  o = vec4(c * cov, cov);
}`;

function compileProg(gl, vsSrc, fsSrc, uniformNames) {
  const compile = (type, src) => {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(sh);
      gl.deleteShader(sh);
      throw new Error('Shader compile failed: ' + log);
    }
    return sh;
  };
  const vs = compile(gl.VERTEX_SHADER, vsSrc);
  const fs = compile(gl.FRAGMENT_SHADER, fsSrc);
  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    throw new Error('Program link failed: ' + gl.getProgramInfoLog(prog));
  }
  const u = {};
  for (const name of uniformNames) {
    u[name] = gl.getUniformLocation(prog, name);
  }
  return { prog, u };
}

function initGL(gl) {
  const blade = compileProg(gl, BLADE_VS, BLADE_FS, ['uRes', 'uT', 'uAmp', 'uLen', 'uWidth', 'uBlurPx', 'uHazeAmt', 'uMouse', 'uGust', 'uSway', 'uRoot', 'uShadow', 'uGrass', 'uLit', 'uHot', 'uRim', 'uHaze', 'uRimAmt']);
  const ground = compileProg(gl, GROUND_VS, GROUND_FS, ['uRoot', 'uShadow', 'uHaze', 'uHazeAmt']);
  const sky = compileProg(gl, QUAD_VS, SKY_FS, ['uBg', 'uGlow', 'uGlowAmt']);
  const overlay = compileProg(gl, QUAD_VS, OVERLAY_FS, ['uGrain', 'uVig', 'uSeed', 'uRes']);
  const rock = compileProg(gl, ROCK_VS, ROCK_FS, ['uRockDark', 'uRock', 'uRockLit', 'uHaze', 'uHazeAmt', 'uAspect']);
  const flower = compileProg(gl, FLOWER_VS, FLOWER_FS, ['uRes', 'uT', 'uAmp', 'uHead', 'uMouse', 'uGust', 'uSway', 'uStem', 'uStemTip', 'uFlower']);

  const strip = new Float32Array(STRIP_VERTS * 2);
  for (let i = 0; i <= 6; i++) strip.set([i / 6, -1, i / 6, 1], i * 4);
  const stripBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, stripBuf);
  gl.bufferData(gl.ARRAY_BUFFER, strip, gl.STATIC_DRAW);

  const instBuf = gl.createBuffer();
  const bladeVao = gl.createVertexArray();
  gl.bindVertexArray(bladeVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, stripBuf);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 8, 0);
  for (let i = 1; i <= 4; i++) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribDivisor(i, 1);
  }
  gl.bindVertexArray(null);

  const groundBuf = gl.createBuffer();
  const groundVao = gl.createVertexArray();
  gl.bindVertexArray(groundVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, groundBuf);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 12, 0);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 12, 8);
  gl.bindVertexArray(null);

  const rockBuf = gl.createBuffer();
  const rockVao = gl.createVertexArray();
  gl.bindVertexArray(rockVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, rockBuf);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 24, 0);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 24, 8);
  gl.bindVertexArray(null);

  const flowerBuf = gl.createBuffer();
  const flowerVao = gl.createVertexArray();
  gl.bindVertexArray(flowerVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, flowerBuf);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 48, 0);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 48, 8);
  gl.enableVertexAttribArray(2);
  gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 48, 16);
  gl.enableVertexAttribArray(3);
  gl.vertexAttribPointer(3, 4, gl.FLOAT, false, 48, 32);
  gl.bindVertexArray(null);

  const emptyVao = gl.createVertexArray();
  return { blade, ground, sky, overlay, rock, flower, stripBuf, instBuf, bladeVao, groundBuf, groundVao, rockBuf, rockVao, flowerBuf, flowerVao, emptyVao, bladeKey: '', sceneKey: '', keys: new Float32Array(0), count: 0, groundCount: 0, events: [] };
}

export function mountAetherglint(host, canvas, opts = {}) {
  if (!host || !canvas) return () => {};
  const cfg = { ...TOP_DEFAULTS, ...opts };
  const adv = { ...ADV_DEFAULTS, ...(opts.advanced || {}), hover: cfg.hover };

  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, premultipliedAlpha: false, preserveDrawingBuffer: false });
  if (!gl) return () => {};

  let res = null;
  const setup = () => {
    try {
      res = initGL(gl);
    } catch (err) {
      console.error(err);
      res = null;
    }
  };
  setup();

  let lost = false;
  const onLost = (e) => { e.preventDefault(); lost = true; res = null; };
  const onRestored = () => { lost = false; setup(); };
  canvas.addEventListener('webglcontextlost', onLost);
  canvas.addEventListener('webglcontextrestored', onRestored);

  let hostW = host.offsetWidth;
  let hostH = host.offsetHeight;
  const ro = new ResizeObserver(() => {
    hostW = host.offsetWidth;
    hostH = host.offsetHeight;
  });
  ro.observe(host);

  let visible = true;
  const io = typeof IntersectionObserver !== 'undefined'
    ? new IntersectionObserver((en) => { visible = en.some((e) => e.isIntersecting); }, { rootMargin: '0px' })
    : null;
  io?.observe(host);

  const ptr = { x: 0.5, y: 0.5, ex: 0.5, ey: 0.5, over: 0, down: 0, overE: 0, downE: 0 };
  const updatePtr = (e) => {
    const r = host.getBoundingClientRect();
    ptr.x = (e.clientX - r.left) / (r.width || 1);
    ptr.y = (e.clientY - r.top) / (r.height || 1);
    ptr.over = 1;
  };
  const onLeave = () => { ptr.over = 0; };
  const onDown = (e) => { updatePtr(e); ptr.down = 1; };
  const onUp = () => { ptr.down = 0; };

  host.addEventListener('pointermove', updatePtr);
  host.addEventListener('pointerenter', updatePtr);
  host.addEventListener('pointerleave', onLeave);
  host.addEventListener('pointerdown', onDown);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);

  const mqReduce = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  let raf = 0;
  let prev = null;
  let simTime = 0;
  let frameNo = 0;

  const draw = (now) => {
    raf = requestAnimationFrame(draw);
    const dt = prev === null ? 0 : Math.min((now - prev) / 1000, 1 / 20);
    prev = now;
    if (!visible || !res || lost || hostW < 2 || hostH < 2) return;
    frameNo++;

    const dpr = Math.min(window.devicePixelRatio || 1, 1.15);
    const W = Math.max(1, Math.round(hostW * dpr));
    const H = Math.max(1, Math.round(hostH * dpr));
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W;
      canvas.height = H;
    }

    const seed = Math.round(num(adv.seed, 7));
    const moundH = num(adv.moundHeight, 4) / 100;
    const moundSize = num(adv.moundSize, 100);
    const leanDeg = num(adv.lean, 7);
    const count = Math.round(clamp((12000 * num(cfg.density, 70)) / 70, 2000, 24000));
    const bKey = `${count}|${seed}|${moundH}|${moundSize}|${leanDeg}`;

    if (bKey !== res.bladeKey) {
      const b = buildBlades(count, seed, moundH, moundSize, leanDeg);
      gl.bindVertexArray(null);
      gl.bindBuffer(gl.ARRAY_BUFFER, res.instBuf);
      gl.bufferData(gl.ARRAY_BUFFER, b.data, gl.STATIC_DRAW);
      const g = buildGround(seed, moundH, moundSize);
      gl.bindBuffer(gl.ARRAY_BUFFER, res.groundBuf);
      gl.bufferData(gl.ARRAY_BUFFER, g, gl.STATIC_DRAW);
      res.groundCount = g.length / 3;
      res.keys = b.keys;
      res.count = count;
      res.bladeKey = bKey;
    }

    const sKey = `${seed}`;
    if (sKey !== res.sceneKey) {
      const rk = buildRocks(seed);
      const fl = buildFlowers(seed);
      gl.bindVertexArray(null);
      gl.bindBuffer(gl.ARRAY_BUFFER, res.rockBuf);
      gl.bufferData(gl.ARRAY_BUFFER, rk.data, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, res.flowerBuf);
      gl.bufferData(gl.ARRAY_BUFFER, fl.data, gl.STATIC_DRAW);
      res.events = [...rk.ranges.map((r) => ({ ...r, kind: 0 })), ...fl.ranges.map((r) => ({ ...r, kind: 1 }))].sort((a, b) => a.y - b.y);
      res.sceneKey = sKey;
    }

    const reduce = !!(mqReduce && mqReduce.matches);
    const spd = num(cfg.speed, 50) / 50;
    if (!reduce) simTime += dt * spd;
    const loopS = Math.max(num(adv.loopMs, 6960), 1000) / 1000;
    const wrap = (v) => ((v % 1) + 1) % 1;
    const tBlade = wrap(simTime / loopS);
    const tFlower = wrap((simTime - 0.15 * spd) / loopS);

    if (ptr.over && ptr.overE < 0.02) {
      ptr.ex = ptr.x;
      ptr.ey = ptr.y;
    }
    const kPtr = 1 - Math.exp(-dt * 6);
    ptr.ex += (ptr.x - ptr.ex) * kPtr;
    ptr.ey += (ptr.y - ptr.ey) * kPtr;
    ptr.overE += (ptr.over - ptr.overE) * (1 - Math.exp(-dt * 2.5));
    ptr.downE += (ptr.down - ptr.downE) * (1 - Math.exp(-dt * 4));

    const hoverK = smoothstep(0, 1, ptr.overE) * (num(adv.hover, 50) / 50);
    const downK = smoothstep(0, 1, ptr.downE);

    const bg = parseColor(cfg.background, TOP_DEFAULTS.background);
    const glow = parseColor(adv.glowColor, ADV_DEFAULTS.glowColor);
    const glowAmt = num(adv.glowAmount, 65) / 100;
    const hazeCol = mix3(bg, glow, glowAmt);
    const hazeAmt = num(adv.haze, 35) / 100;
    const grass = parseColor(cfg.grassColor, TOP_DEFAULTS.grassColor);
    const tip = parseColor(cfg.tipColor, TOP_DEFAULTS.tipColor);
    const flower = parseColor(cfg.flowerColor, TOP_DEFAULTS.flowerColor);
    const lit = parseColor(adv.litColor, ADV_DEFAULTS.litColor);
    const hot = parseColor(adv.hotColor, ADV_DEFAULTS.hotColor);
    const shadow = parseColor(adv.shadowColor, ADV_DEFAULTS.shadowColor);
    const root = parseColor(adv.rootColor, ADV_DEFAULTS.rootColor);
    const stem = parseColor(adv.stemColor, ADV_DEFAULTS.stemColor);
    const stemTip = mix3(stem, flower, 0.5);
    const sc = num(cfg.scale, 200) / 100;
    const amp = (num(cfg.wind, 100) / 40) * (num(adv.bendAmount, 15) / 100);
    const gust = 1 / Math.max(num(adv.gustSize, 100) / 100, 0.1);
    const sway = clamp01(num(adv.swayMix, 40) / 100);

    gl.viewport(0, 0, W, H);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);

    gl.useProgram(res.sky.prog);
    gl.uniform3fv(res.sky.u.uBg, bg);
    gl.uniform3fv(res.sky.u.uGlow, glow);
    gl.uniform1f(res.sky.u.uGlowAmt, glowAmt);
    gl.bindVertexArray(res.emptyVao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    gl.useProgram(res.ground.prog);
    gl.uniform3fv(res.ground.u.uRoot, root);
    gl.uniform3fv(res.ground.u.uShadow, shadow);
    gl.uniform3fv(res.ground.u.uHaze, hazeCol);
    gl.uniform1f(res.ground.u.uHazeAmt, hazeAmt);
    gl.bindVertexArray(res.groundVao);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, res.groundCount);

    const bu = res.blade.u;
    gl.useProgram(res.blade.prog);
    gl.uniform2f(bu.uRes, W, H);
    gl.uniform1f(bu.uT, tBlade);
    gl.uniform1f(bu.uAmp, amp);
    gl.uniform1f(bu.uLen, sc * (num(adv.bladeLength, 100) / 100));
    gl.uniform1f(bu.uWidth, sc * (num(adv.bladeWidth, 100) / 100));
    gl.uniform1f(bu.uBlurPx, num(adv.focusBlur, 5));
    gl.uniform1f(bu.uHazeAmt, hazeAmt);
    gl.uniform4f(bu.uMouse, ptr.ex, ptr.ey, hoverK, downK);
    gl.uniform1f(bu.uGust, gust);
    gl.uniform1f(bu.uSway, sway);
    gl.uniform3fv(bu.uRoot, root);
    gl.uniform3fv(bu.uShadow, shadow);
    gl.uniform3fv(bu.uGrass, grass);
    gl.uniform3fv(bu.uLit, lit);
    gl.uniform3fv(bu.uHot, hot);
    gl.uniform3fv(bu.uRim, tip);
    gl.uniform3fv(bu.uHaze, hazeCol);
    gl.uniform1f(bu.uRimAmt, num(adv.rimStrength, 85) / 100);

    const ru = res.rock.u;
    gl.useProgram(res.rock.prog);
    gl.uniform3fv(ru.uRockDark, parseColor(adv.rockDarkColor, ADV_DEFAULTS.rockDarkColor));
    gl.uniform3fv(ru.uRock, parseColor(adv.rockColor, ADV_DEFAULTS.rockColor));
    gl.uniform3fv(ru.uRockLit, parseColor(adv.rockLitColor, ADV_DEFAULTS.rockLitColor));
    gl.uniform3fv(ru.uHaze, hazeCol);
    gl.uniform1f(ru.uHazeAmt, hazeAmt);
    gl.uniform1f(ru.uAspect, W / H);

    const fu = res.flower.u;
    gl.useProgram(res.flower.prog);
    gl.uniform2f(fu.uRes, W, H);
    gl.uniform1f(fu.uT, tFlower);
    gl.uniform1f(fu.uAmp, amp * (num(adv.stemSway, 150) / 100));
    gl.uniform1f(fu.uHead, sc * (num(adv.flowerSize, 100) / 100));
    gl.uniform4f(fu.uMouse, ptr.ex, ptr.ey, hoverK, downK);
    gl.uniform1f(fu.uGust, gust);
    gl.uniform1f(fu.uSway, sway);
    gl.uniform3fv(fu.uStem, stem);
    gl.uniform3fv(fu.uStemTip, stemTip);
    gl.uniform3fv(fu.uFlower, flower);

    const drawBlades = (from, to) => {
      if (to <= from) return;
      gl.useProgram(res.blade.prog);
      gl.bindVertexArray(res.bladeVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, res.instBuf);
      const off = from * BLADE_STRIDE * 4;
      const stride = BLADE_STRIDE * 4;
      gl.vertexAttribPointer(1, 4, gl.FLOAT, false, stride, off);
      gl.vertexAttribPointer(2, 4, gl.FLOAT, false, stride, off + 16);
      gl.vertexAttribPointer(3, 4, gl.FLOAT, false, stride, off + 32);
      gl.vertexAttribPointer(4, 1, gl.FLOAT, false, stride, off + 48);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, STRIP_VERTS, to - from);
    };

    let cursor = 0;
    for (const ev of res.events) {
      const split = lowerBound(res.keys, res.count, ev.y);
      drawBlades(cursor, split);
      cursor = Math.max(cursor, split);
      if (ev.kind === 0) {
        gl.useProgram(res.rock.prog);
        gl.bindVertexArray(res.rockVao);
      } else {
        gl.useProgram(res.flower.prog);
        gl.bindVertexArray(res.flowerVao);
      }
      gl.drawArrays(gl.TRIANGLES, ev.first, ev.count);
    }
    drawBlades(cursor, res.count);

    const grain = num(adv.grain, 0) / 100;
    const vig = num(adv.vignette, 0) / 100;
    if (grain > 0 || vig > 0) {
      gl.useProgram(res.overlay.prog);
      gl.uniform1f(res.overlay.u.uGrain, grain);
      gl.uniform1f(res.overlay.u.uVig, vig);
      gl.uniform1f(res.overlay.u.uSeed, (frameNo * 17) % 1000);
      gl.uniform2f(res.overlay.u.uRes, W, H);
      gl.bindVertexArray(res.emptyVao);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.bindVertexArray(null);
  };

  raf = requestAnimationFrame(draw);

  return () => {
    cancelAnimationFrame(raf);
    ro.disconnect();
    io?.disconnect();
    host.removeEventListener('pointermove', updatePtr);
    host.removeEventListener('pointerenter', updatePtr);
    host.removeEventListener('pointerleave', onLeave);
    host.removeEventListener('pointerdown', onDown);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
    canvas.removeEventListener('webglcontextlost', onLost);
    canvas.removeEventListener('webglcontextrestored', onRestored);
    if (res && !gl.isContextLost()) {
      for (const p of [res.blade, res.ground, res.sky, res.overlay, res.rock, res.flower]) gl.deleteProgram(p.prog);
      for (const b of [res.stripBuf, res.instBuf, res.groundBuf, res.rockBuf, res.flowerBuf]) gl.deleteBuffer(b);
      for (const v of [res.bladeVao, res.groundVao, res.rockVao, res.flowerVao, res.emptyVao]) gl.deleteVertexArray(v);
    }
    res = null;
  };
}
