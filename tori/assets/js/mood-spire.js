import * as THREE from './three.module.min.js';

// Vanilla Three.js port of OriginKit MoodSpire (keycap stack + bloom + face morph)

const DEFAULT_KEYS = [
  { legend: 'i', finish: 'solid' },
  { legend: 'feel', finish: 'glass' },
  { legend: 'so', finish: 'solid' },
  { legend: ':)', finish: 'glow' },
];

const DEFAULT_COLORS = {
  solid: '#C8CED9',
  glass: '#1F44FF',
  glow: '#9CF55A',
  ink: '#0A0A0A',
  glassInk: '#FFFFFF',
};

const PRESET_SWATCHES = [
  '#C8CED9', '#1F44FF', '#9CF55A', '#0A0A0A', '#050505',
  '#FFFFFF', '#E6E9EF', '#DCE1EA', '#D2D8E2',
];

const DEFAULTS = {
  background: '#000000',
  layout: 'square',
  spacing: 3,
  scale: 70,
  glow: 1.2,
  delay: 0.02,
  press: 6,
  parallax: 4,
  speed: 5,
};

const DEFAULT_VIEW = { rotate: 0, tilt: 0, turn: 0, offsetX: 0, offsetY: 0 };
const DEFAULT_MOOD = { mood: 'happy', sadColor: '#6F86C7', toggle: true };
const DEFAULT_ADV = {
  scatter: 100,
  dish: 10,
  texture: 100,
  lens: 6,
  lightTurn: 60,
  lightHeight: 10,
  exposure: 100,
  bounce: 100,
  bloom: 100,
  vignette: 35,
  grain: 2,
};

const CAP_H = 0.5;
const FOOT_W = 0.14;
const TOP_W = 0.15;
const RIM_R = 0.07;
const FOOT_R = 0.018;
const TAPER_EXP = 1.5;
const TOP_RATIO = 0.82;
const VIEW_FILL = 0.8;
const SCATTER_JITTER = [[-9, -0.5], [0, 0], [-9, -0.5], [7, 0], [3, -0.5], [-5, 0.5]];
const PRESS_TRAVEL = 0.2;
const SINK_AO = 0.38;
const SINK_SCALE = 0.055;
const DROP_DIST = 0.22;
const DROP_SPIN = 6;
const STAGGER_S = 0.055;
const IDLE_WAIT = 0.6;
const IDLE_STEP = 0.24;
const IDLE_HOLD = 0.13;
const IDLE_GAP = 2.8;
const CH_H = 0.022;
const CH_W = 0.03;
const FACE_CELL = 0.034;
const LEGEND_W = 0.86;
const INK_SPREAD = 0.15;
const MORPH_DUR = 0.6;
const SAD_GLOW_DIM = 0.45;
const SAD_DIP = 0.3;
const SAD_TILT = 6;
const HOP_SCALE = 0.12;
const HOP_ROLL = 8;
const GRAIN_FREQ = 190;
const GRAIN_STRENGTH = 0.025;
const MAX_PX = 2400000;
const DEG = Math.PI / 180;
const WHITE = new THREE.Color(1, 1, 1);

const clamp = (n, a = 0, b = 1) => (n < a ? a : n > b ? b : n);
const lerp = (a, b, t) => a + (b - a) * t;
const num = (v, fb) => (typeof v === 'number' && isFinite(v) ? v : fb);
const str = (v, fb) => (typeof v === 'string' && v ? v : fb);
const customCol = (v) => (typeof v === 'string' && v && !PRESET_SWATCHES.includes(v.toUpperCase()) ? v : '');

function resolveKeys(keys, colors) {
  const list = Array.isArray(keys) && keys.length ? keys : DEFAULT_KEYS;
  return list.map((item, idx) => {
    const fb = DEFAULT_KEYS[idx % DEFAULT_KEYS.length];
    const finish =
      item?.finish === 'solid' || item?.finish === 'glass' || item?.finish === 'glow'
        ? item.finish
        : fb.finish ?? 'solid';
    return {
      legend: typeof item?.legend === 'string' ? item.legend : fb.legend ?? '',
      finish,
      color: customCol(item?.color) || str(colors[finish], DEFAULT_COLORS[finish]),
      ink: customCol(item?.ink) || (finish === 'glass' ? str(colors.glassInk, DEFAULT_COLORS.glassInk) : str(colors.ink, DEFAULT_COLORS.ink)),
    };
  });
}

const GLYPHS = {
  a: '.....|.....|.###.|....#|.####|#...#|.####',
  b: '#....|#....|#.##.|##..#|#...#|#...#|####.',
  c: '.....|.....|.###.|#....|#....|#...#|.###.',
  d: '....#|....#|.##.#|#..##|#...#|#...#|.####',
  e: '.....|.....|.###.|#...#|#####|#....|.###.',
  f: '..##.|.#..#|.#...|###..|.#...|.#...|.#...',
  g: '.....|.####|#...#|#...#|.####|....#|.###.',
  h: '#....|#....|#.##.|##..#|#...#|#...#|#...#',
  i: '..#..|.....|.##..|..#..|..#..|..#..|#####',
  j: '...#.|.....|..##.|...#.|...#.|#..#.|.##..',
  k: '#....|#....|#..#.|#.#..|##...|#.#..|#..#.',
  l: '.##..|..#..|..#..|..#..|..#..|..#..|#####',
  m: '.....|.....|##.#.|#.#.#|#.#.#|#...#|#...#',
  n: '.....|.....|#.##.|##..#|#...#|#...#|#...#',
  o: '.....|.....|.###.|#...#|#...#|#...#|.###.',
  p: '.....|.....|####.|#...#|####.|#....|#....',
  q: '.....|.....|.##.#|#..##|.####|....#|....#',
  r: '.....|.....|#.##.|##..#|#....|#....|#....',
  s: '.....|.....|.####|#....|.###.|....#|####.',
  t: '.#...|.#...|###..|.#...|.#...|.#..#|..##.',
  u: '.....|.....|#...#|#...#|#...#|#..##|.##.#',
  v: '.....|.....|#...#|#...#|#...#|.#.#.|..#..',
  w: '.....|.....|#...#|#...#|#.#.#|#.#.#|.#.#.',
  x: '.....|.....|#...#|.#.#.|..#..|.#.#.|#...#',
  y: '.....|.....|#...#|#...#|.####|....#|.###.',
  z: '.....|.....|#####|...#.|..#..|.#...|#####',
  A: '.###.|#...#|#...#|#####|#...#|#...#|#...#',
  B: '####.|#...#|#...#|####.|#...#|#...#|####.',
  C: '.###.|#...#|#....|#....|#....|#...#|.###.',
  D: '####.|#...#|#...#|#...#|#...#|#...#|####.',
  E: '#####|#....|#....|####.|#....|#....|#####',
  F: '#####|#....|#....|####.|#....|#....|#....',
  G: '.###.|#...#|#....|#.###|#...#|#...#|.####',
  H: '#...#|#...#|#...#|#####|#...#|#...#|#...#',
  I: '.###.|..#..|..#..|..#..|..#..|..#..|.###.',
  J: '..###|...#.|...#.|...#.|...#.|#..#.|.##..',
  K: '#...#|#..#.|#.#..|##...|#.#..|#..#.|#...#',
  L: '#....|#....|#....|#....|#....|#....|#####',
  M: '#...#|##.##|#.#.#|#.#.#|#...#|#...#|#...#',
  N: '#...#|#...#|##..#|#.#.#|#..##|#...#|#...#',
  O: '.###.|#...#|#...#|#...#|#...#|#...#|.###.',
  P: '####.|#...#|#...#|####.|#....|#....|#....',
  Q: '.###.|#...#|#...#|#...#|#.#.#|#..#.|.##.#',
  R: '####.|#...#|#...#|####.|#.#..|#..#.|#...#',
  S: '.####|#....|#....|.###.|....#|....#|####.',
  T: '#####|..#..|..#..|..#..|..#..|..#..|..#..',
  U: '#...#|#...#|#...#|#...#|#...#|#...#|.###.',
  V: '#...#|#...#|#...#|#...#|#...#|.#.#.|..#..',
  W: '#...#|#...#|#...#|#.#.#|#.#.#|#.#.#|.#.#.',
  X: '#...#|#...#|.#.#.|..#..|.#.#.|#...#|#...#',
  Y: '#...#|#...#|.#.#.|..#..|..#..|..#..|..#..',
  Z: '#####|....#|...#.|..#..|.#...|#....|#####',
  0: '.###.|#...#|#..##|#.#.#|##..#|#...#|.###.',
  1: '..#..|.##..|..#..|..#..|..#..|..#..|.###.',
  2: '.###.|#...#|....#|...#.|..#..|.#...|#####',
  3: '#####|...#.|..#..|...#.|....#|#...#|.###.',
  4: '...#.|..##.|.#.#.|#..#.|#####|...#.|...#.',
  5: '#####|#....|####.|....#|....#|#...#|.###.',
  6: '..##.|.#...|#....|####.|#...#|#...#|.###.',
  7: '#####|....#|...#.|..#..|.#...|.#...|.#...',
  8: '.###.|#...#|#...#|.###.|#...#|#...#|.###.',
  9: '.###.|#...#|#...#|.####|....#|...#.|.##..',
  '!': '..#..|..#..|..#..|..#..|..#..|.....|..#..',
  '?': '.###.|#...#|....#|...#.|..#..|.....|..#..',
  '.': '.....|.....|.....|.....|.....|.##..|.##..',
  ',': '.....|.....|.....|.....|.##..|..#..|.#...',
  "'": '..#..|..#..|.#...|.....|.....|.....|.....',
  '-': '.....|.....|.....|#####|.....|.....|.....',
  ':': '.....|.##..|.##..|.....|.##..|.##..|.....',
  '+': '.....|..#..|..#..|#####|..#..|..#..|.....',
  '#': '.#.#.|.#.#.|#####|.#.#.|#####|.#.#.|.#.#.',
  '@': '.###.|#...#|#.###|#.#.#|#.###|#....|.####',
  '&': '.##..|#..#.|#.#..|.#...|#.#.#|#..#.|.##.#',
  '/': '.....|....#|...#.|..#..|.#...|#....|.....',
  '(': '...#.|..#..|.#...|.#...|.#...|..#..|...#.',
  ')': '.#...|..#..|...#.|...#.|...#.|..#..|.#...',
  '*': '.....|..#..|#.#.#|.###.|#.#.#|..#..|.....',
};

const HAPPY_MAP = [
  '.###.....###.', '#...#...#...#', '#...#...#...#', '.............',
  '.............', '#...........#', '#...........#', '.#.........#.',
  '..#.......#..', '...#######...',
].join('|');

const SAD_MAP = [
  '....#...#....', '..##.....##..', '##.........##', '.............',
  '.............', '.............', '...#######...', '..#.......#..',
  '.#.........#.', '#...........#',
].join('|');

const HEART_MAP = [
  '.##.##.', '#######', '#######', '.#####.', '..###..', '...#...',
].join('|');

const HAPPY_TOKENS = [':)', ':-)', '\u263A', '\u{1F642}', '\u{1F60A}', '^^'];
const SAD_TOKENS = [':(', ':-(', '\u2639', '\u2639\uFE0F', '\u{1F641}', '\u{1F61E}', '\u{1F622}'];
const HEART_TOKENS = ['<3', '\u2665', '\u2764', '\u2764\uFE0F'];

const isFaceLegend = (s) => {
  const t = s.trim();
  return HAPPY_TOKENS.includes(t) || SAD_TOKENS.includes(t);
};

function parseCells(pattern) {
  const out = [];
  pattern.split('|').forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (row[x] === '#') out.push([x, y]);
    }
  });
  return out;
}

function buildGlyphData(legend) {
  const t = legend.trim();
  if (!t) return null;
  let rCells = [];
  let gCells = null;
  let cw = CH_W;
  let ch = CH_H;

  if (isFaceLegend(t)) {
    rCells.push(...parseCells(HAPPY_MAP));
    gCells = parseCells(SAD_MAP);
    cw = ch = FACE_CELL;
  } else if (HEART_TOKENS.includes(t)) {
    rCells.push(...parseCells(HEART_MAP));
    cw = ch = FACE_CELL;
  } else {
    let cursor = 0;
    for (const chChar of Array.from(t)) {
      if (chChar === ' ') {
        cursor += 3;
        continue;
      }
      const pat = GLYPHS[chChar] ?? GLYPHS[chChar.toLowerCase()] ?? GLYPHS[chChar.toUpperCase()];
      if (!pat) continue;
      const pts = parseCells(pat);
      if (!pts.length) continue;
      const minX = Math.min(...pts.map((p) => p[0]));
      const maxX = Math.max(...pts.map((p) => p[0]));
      pts.forEach(([x, y]) => rCells.push([cursor + x - minX, y]));
      cursor += maxX - minX + 2;
    }
  }

  if (!rCells.length) return null;
  const all = gCells ? rCells.concat(gCells) : rCells;
  const x0 = Math.min(...all.map((p) => p[0]));
  const x1 = Math.max(...all.map((p) => p[0])) + 1;
  const y0 = Math.min(...all.map((p) => p[1]));
  const y1 = Math.max(...all.map((p) => p[1])) + 1;
  const cols = x1 - x0;
  const rows = y1 - y0;
  const fit = Math.min(1, LEGEND_W / (cols * cw));
  const data = new Uint8Array(cols * rows * 4);

  const paint = (pts, chIdx) => {
    pts.forEach(([x, y]) => {
      data[((y - y0) * cols + (x - x0)) * 4 + chIdx] = 255;
    });
  };
  paint(rCells, 0);
  paint(gCells ?? rCells, 1);

  return { cols, rows, cw: cw * fit, ch: ch * fit, data };
}

function buildCapGeo(spec) {
  const corners = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
  const loop = [];
  for (let d = 0; d < 4; d++) {
    const [sx, sz] = corners[d];
    const [nx, nz] = corners[(d + 1) % 4];
    for (let s = 0; s <= 12; s++) {
      const a = (d + s / 12) * (Math.PI / 2);
      const pt = { sx, sz, c: Math.cos(a), s: Math.sin(a) };
      loop.push({ a: pt, b: pt, t: 0 });
    }
    const endA = (d + 1) * (Math.PI / 2);
    const pA = { sx, sz, c: Math.cos(endA), s: Math.sin(endA) };
    const pB = { sx: nx, sz: nz, c: Math.cos(endA), s: Math.sin(endA) };
    for (let s = 1; s <= 14; s++) {
      loop.push({ a: pA, b: pB, t: s / 15 });
    }
  }

  const segs = loop.length;
  const rings = [];
  const wallTop = spec.height - RIM_R;
  const foot = spec.open ? 0 : FOOT_R;

  for (let i = 0; i < (foot ? 4 : 0); i++) {
    const a = (i / 4) * (Math.PI / 2);
    const w = foot * (1 - Math.sin(a));
    rings.push([spec.base - w, FOOT_W - w, foot * (1 - Math.cos(a))]);
  }
  for (let i = 0; i <= 10; i++) {
    const u = i / 10;
    rings.push([lerp(spec.base, spec.top, Math.pow(u, TAPER_EXP)), lerp(FOOT_W, TOP_W, u), foot + u * (wallTop - foot)]);
  }
  for (let i = 1; i <= (spec.open ? 0 : 6); i++) {
    const a = (i / 6) * (Math.PI / 2);
    const w = RIM_R * (1 - Math.cos(a));
    rings.push([spec.top - w, Math.max(0.01, TOP_W - w), wallTop + RIM_R * Math.sin(a)]);
  }
  const dishX = spec.top - RIM_R;
  const dishZ = TOP_W - RIM_R;
  for (let i = 1; i <= (spec.open ? 0 : 22); i++) {
    const u = 1 - i / 22;
    rings.push([dishX * u, Math.max(0.001, dishZ * u), spec.height]);
  }

  const pos = new Float32Array(rings.length * segs * 3);
  let ptr = 0;
  const cornerPt = (p, rx, rCorner) => [p.sx * (rx - rCorner) + rCorner * p.c, p.sz * (rx - rCorner) + rCorner * p.s];

  rings.forEach(([rx, r0, y0]) => {
    const rCorner = Math.min(r0, rx);
    for (const seg of loop) {
      const [ax, az] = cornerPt(seg.a, rx, rCorner);
      const [bx, bz] = cornerPt(seg.b, rx, rCorner);
      const x = lerp(ax, bx, seg.t);
      const z = lerp(az, bz, seg.t);
      let y = y0;
      if (!spec.open && spec.dish > 0) {
        const w = clamp((y0 - (wallTop - 0.16)) / 0.16);
        const rxn = clamp(Math.abs(z) / spec.top);
        y = y0 - spec.dish * (1 - rxn * rxn) * w * w;
      }
      pos[ptr++] = x;
      pos[ptr++] = y;
      pos[ptr++] = z;
    }
  });

  const idx = [];
  for (let r = 0; r < rings.length - 1; r++) {
    for (let c = 0; c < segs; c++) {
      const a = r * segs + c;
      const b = r * segs + ((c + 1) % segs);
      const d = a + segs;
      const e = b + segs;
      idx.push(a, d, b, b, d, e);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

const CAP_COMMON = `
varying vec3 vObjP;
varying vec3 vObjN;
uniform sampler2D uGlyph;
uniform vec2 uGrid;
uniform vec2 uCell;
uniform float uMood;
uniform vec3 uInk;
uniform float uInkGlow;
uniform vec3 uGlowCol;
uniform vec3 uNbrUp;
uniform vec3 uNbrDown;
uniform vec3 uNbrLeft;
uniform vec3 uNbrRight;
uniform float uSink;
uniform float uCapH;
uniform float uGrain;
float msHash(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.zyx + 31.32);
    return fract((p.x + p.y) * p.z);
}
float msNoise(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = mix(mix(msHash(i), msHash(i + vec3(1.0, 0.0, 0.0)), f.x), mix(msHash(i + vec3(0.0, 1.0, 0.0)), msHash(i + vec3(1.0, 1.0, 0.0)), f.x), f.y);
    float b = mix(mix(msHash(i + vec3(0.0, 0.0, 1.0)), msHash(i + vec3(1.0, 0.0, 1.0)), f.x), mix(msHash(i + vec3(0.0, 1.0, 1.0)), msHash(i + vec3(1.0)), f.x), f.y);
    return mix(a, b, f.z);
}
float msCell(vec2 g) {
    if (g.x < 0.0 || g.y < 0.0 || g.x >= uGrid.x || g.y >= uGrid.y) return 0.0;
    vec2 c = floor(g);
    vec4 t = texture2D(uGlyph, (c + 0.5) / uGrid);
    float th = 0.08 + 0.84 * (0.75 * (c.y + 0.5) / uGrid.y + 0.25 * msHash(vec3(c, 7.0)));
    float k = smoothstep(th - 0.07, th + 0.07, uMood);
    float flash = abs(t.r - t.g) * 4.0 * k * (1.0 - k);
    return max(mix(t.r, t.g, k), flash);
}
float msInk(vec2 g) {
    const float B = ${INK_SPREAD.toFixed(3)};
    return max(max(msCell(g + vec2(-B, -B)), msCell(g + vec2(B, -B))), max(msCell(g + vec2(-B, B)), msCell(g + vec2(B, B))));
}
`;

const CAP_MAP = `
float printA = 0.0;
{
    vec3 on = normalize(vObjN);
    float topW = smoothstep(0.35, 0.7, on.y);
    vec2 g = vObjP.xz / uCell + 0.5 * uGrid;
    vec2 d = min(fwidth(g) * 0.33, vec2(0.45));
    float a = 0.25 * (msInk(g - d) + msInk(g + vec2(d.x, -d.y)) + msInk(g + vec2(-d.x, d.y)) + msInk(g + d));
    printA = a * topW;
    diffuseColor.rgb = mix(diffuseColor.rgb, uInk, printA);
}
`;

const CAP_NORMAL = `
{
    vec3 q = vObjP * ${GRAIN_FREQ.toFixed(1)};
    float k = uGrain * (1.0 - smoothstep(1.2, 2.6, length(fwidth(q)))) * (1.0 - printA);
    if (k > 0.0) {
        vec3 jit = vec3(msNoise(q), msNoise(q + 19.7), msNoise(q + 41.3)) - 0.5;
        normal = normalize(normal + jit * k);
    }
}
`;

const CAP_EMISSIVE = `
{
    vec3 on = normalize(vObjN);
    totalEmissiveRadiance += uInk * uInkGlow * printA;
    float wall = 1.0 - smoothstep(0.5, 0.9, on.y);
    totalEmissiveRadiance += uGlowCol * mix(1.0, 0.1, wall) * (1.0 - printA);
    float low = 1.0 - 0.7 * smoothstep(0.0, uCapH, vObjP.y);
    vec3 nb = uNbrDown * smoothstep(0.15, 0.75, on.z) + uNbrUp * smoothstep(0.15, 0.75, -on.z)
            + uNbrRight * smoothstep(0.15, 0.75, on.x) + uNbrLeft * smoothstep(0.15, 0.75, -on.x);
    totalEmissiveRadiance += nb * wall * low;
}
`;

const CAP_AO = `
{
    float ao = mix(0.6, 1.0, smoothstep(-0.02, uCapH * 0.7, vObjP.y)) * (1.0 - uSink);
    outgoingLight = (outgoingLight - totalEmissiveRadiance) * ao + totalEmissiveRadiance;
}
`;

function attachCapShader(mat, uniforms) {
  mat.customProgramCacheKey = () => 'moodspire-cap';
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vObjP;\nvarying vec3 vObjN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvObjP = position;\nvObjN = normal;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\n' + CAP_COMMON)
      .replace('#include <map_fragment>', '#include <map_fragment>\n' + CAP_MAP)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + CAP_NORMAL)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + CAP_EMISSIVE)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.75, printA);')
      .replace('#include <transmission_fragment>', THREE.ShaderChunk.transmission_fragment.replace('material.transmission = transmission;', 'material.transmission = transmission * (1.0 - printA);'))
      .replace('#include <opaque_fragment>', CAP_AO + '\n#include <opaque_fragment>\ngl_FragColor.a = 1.0;');
  };
}

function buildStudioEnv(renderer) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x010101);
  const panels = [];
  const addPanel = (w, h, col, x, y, z, mul = 1) => {
    const mat = new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide });
    mat.color.multiplyScalar(mul);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    mesh.position.set(x, y, z);
    mesh.lookAt(0, 0, 0);
    scene.add(mesh);
    panels.push(mesh);
  };
  addPanel(6, 6, 0x1a1a1a, 0, 0, 8, 1);
  addPanel(2.2, 1.2, 0xffffff, 2.5, 4, 7, 1.6);
  addPanel(4, 11, 0xffffff, 7, 1.5, -1.5, 12);
  addPanel(1.4, 9, 0xffffff, -7, 2, -1, 2.5);
  addPanel(9, 1.6, 0xffffff, 0, 7, -1, 3);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const target = pmrem.fromScene(scene, 0.04);
  pmrem.dispose();
  panels.forEach((m) => {
    m.geometry.dispose();
    m.material.dispose();
  });
  return target;
}

const QUAD_VERT = `
varying vec2 vUv;
void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

const THRESH_FRAG = `
precision highp float;
varying vec2 vUv;
uniform sampler2D uTex;
uniform vec2 uTexel;
uniform float uThreshold;
uniform vec3 uBgLin;
vec3 tap(vec2 o, inout float wsum) {
    vec4 s = texture2D(uTex, vUv + uTexel * o);
    vec3 c = max(s.rgb - uBgLin * (1.0 - s.a), 0.0);
    float w = 1.0 / (1.0 + max(c.r, max(c.g, c.b)));
    wsum += w;
    return c * w;
}
void main() {
    float ws = 0.0;
    vec3 c = tap(vec2(-0.5, -0.5), ws) + tap(vec2(0.5, -0.5), ws)
           + tap(vec2(-0.5, 0.5), ws) + tap(vec2(0.5, 0.5), ws);
    c /= ws;
    float l = max(c.r, max(c.g, c.b));
    float knee = 0.3;
    float soft = clamp(l - uThreshold + knee, 0.0, 2.0 * knee);
    soft = soft * soft / (4.0 * knee + 1e-4);
    float w = max(soft, l - uThreshold) / max(l, 1e-4);
    gl_FragColor = vec4(c * w, 1.0);
}
`;

const BLUR_FRAG = `
precision highp float;
varying vec2 vUv;
uniform sampler2D uTex;
uniform vec2 uStep;
void main() {
    vec2 o1 = uStep * 1.3846153846;
    vec2 o2 = uStep * 3.2307692308;
    vec3 c = texture2D(uTex, vUv).rgb * 0.2270270270;
    c += (texture2D(uTex, vUv + o1).rgb + texture2D(uTex, vUv - o1).rgb) * 0.3162162162;
    c += (texture2D(uTex, vUv + o2).rgb + texture2D(uTex, vUv - o2).rgb) * 0.0702702703;
    gl_FragColor = vec4(c, 1.0);
}
`;

const COMP_FRAG = `
precision highp float;
varying vec2 vUv;
uniform sampler2D uScene;
uniform sampler2D uBloomA;
uniform sampler2D uBloomB;
uniform sampler2D uBloomC;
uniform float uBloom;
uniform float uExposure;
uniform float uVignette;
uniform float uGrain;
uniform float uAspect;
uniform vec3 uBg;
uniform vec3 uBgLin;

vec3 RRTAndODTFit(vec3 v) {
    vec3 a = v * (v + 0.0245786) - 0.000090537;
    vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081;
    return a / b;
}
vec3 aces(vec3 c) {
    const mat3 IN = mat3(vec3(0.59719, 0.07600, 0.02840), vec3(0.35458, 0.90834, 0.13383), vec3(0.04823, 0.01566, 0.83777));
    const mat3 OUT = mat3(vec3(1.60475, -0.10208, -0.00327), vec3(-0.53108, 1.10813, -0.07276), vec3(-0.07367, -0.00605, 1.07602));
    c = OUT * RRTAndODTFit(IN * (c / 0.6));
    return clamp(c, 0.0, 1.0);
}
vec3 toSRGB(vec3 c) {
    return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}

void main() {
    vec4 s = texture2D(uScene, vUv);
    vec3 lin = max(s.rgb - uBgLin * (1.0 - s.a), 0.0);
    vec3 bloom = texture2D(uBloomA, vUv).rgb * 0.3 + texture2D(uBloomB, vUv).rgb * 0.6 + texture2D(uBloomC, vUv).rgb * 0.9;
    lin += bloom * uBloom * mix(1.0, 0.05, s.a);
    lin *= uExposure;
    float m = max(lin.r, max(lin.g, lin.b));
    vec3 c = toSRGB(m > 1e-5 ? lin * (aces(vec3(m)).r / m) : lin);
    c += uBg * (1.0 - s.a);
    vec2 cc = (vUv - 0.5) * vec2(uAspect, 1.0);
    float rr = dot(cc, cc) / (0.25 * (uAspect * uAspect + 1.0));
    c *= 1.0 - uVignette * smoothstep(0.2, 1.0, rr);
    float g = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
    c += g * uGrain;
    gl_FragColor = vec4(c, 1.0);
}
`;

function computeGrid(layout, count) {
  const cols = layout === 'row' ? count : layout === 'square' ? Math.ceil(Math.sqrt(count)) : 1;
  return { cols, rows: Math.ceil(count / cols) };
}

export function mountMoodSpire(host, opts = {}) {
  if (!host) return () => {};

  const cfg = {
    keys: opts.keys || DEFAULT_KEYS,
    background: str(opts.background, DEFAULTS.background),
    layout: opts.layout || DEFAULTS.layout,
    spacing: num(opts.spacing, DEFAULTS.spacing),
    scale: num(opts.scale, DEFAULTS.scale),
    glow: num(opts.glow, DEFAULTS.glow),
    delay: num(opts.delay, DEFAULTS.delay),
    press: num(opts.press, DEFAULTS.press),
    parallax: num(opts.parallax, DEFAULTS.parallax),
    speed: num(opts.speed, DEFAULTS.speed),
    view: { ...DEFAULT_VIEW, ...opts.view },
    mood: { ...DEFAULT_MOOD, ...opts.mood },
    colors: { ...DEFAULT_COLORS, ...opts.colors },
    adv: { ...DEFAULT_ADV, ...opts.advanced },
  };

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, powerPreference: 'low-power' });
  } catch {
    return () => {};
  }

  renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.getClearAlpha = () => 1;

  const canvas = renderer.domElement;
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;';
  host.appendChild(canvas);

  const floatType =
    renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float')
      ? THREE.HalfFloatType
      : THREE.UnsignedByteType;

  const bloomOpts = { type: floatType, depthBuffer: false, stencilBuffer: false };
  const msaaSamples = renderer.capabilities && renderer.capabilities.isWebGL2 ? 4 : 0;
  const sceneRT = new THREE.WebGLRenderTarget(1, 1, { type: floatType, samples: msaaSamples });
  const rts = Array.from({ length: 6 }, () => new THREE.WebGLRenderTarget(1, 1, bloomOpts));
  const [rtA1, rtA2, rtB1, rtB2, rtC1, rtC2] = rts;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(DEFAULT_ADV.lens, 1, 0.5, 400);
  const envTarget = buildStudioEnv(renderer);
  scene.environment = envTarget.texture;
  scene.environmentIntensity = 0.35;

  const rootGroup = new THREE.Group();
  scene.add(rootGroup);

  const keyLight = new THREE.DirectionalLight(0xffffff, 17);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.bias = -3e-4;
  keyLight.shadow.normalBias = 0.03;
  keyLight.shadow.radius = 5;
  keyLight.shadow.blurSamples = 12;
  scene.add(keyLight, keyLight.target);

  const fillLight = new THREE.DirectionalLight(0xdfe6ff, 0.8);
  fillLight.position.set(-4, -1, 6);
  scene.add(fillLight);

  const hoverLight = new THREE.PointLight(0xffffff, 0, 2.6, 2);
  hoverLight.position.set(0, 0, CAP_H + 0.9);
  scene.add(hoverLight);

  let capDim = { base: 0.485, top: 0.485 * TOP_RATIO, height: CAP_H, dish: 0.035 };
  let outerGeo = buildCapGeo(capDim);
  let innerGeo = buildCapGeo({ ...capDim, base: capDim.base - 0.07, top: capDim.top - 0.09, height: CAP_H - 0.06, open: true });
  let baseGeo = buildCapGeo({ base: capDim.base - 0.06, top: capDim.base - 0.08, height: 0.12, dish: 0 });
  const stemGeo = new THREE.CylinderGeometry(0.11, 0.11, CAP_H - 0.1, 32, 1, true).translate(0, (CAP_H - 0.1) / 2 - 0.02, 0);
  const rimGeo = new THREE.TorusGeometry(0.11, 0.04, 14, 44).rotateX(Math.PI / 2).translate(0, CAP_H - 0.12, 0);
  const crossGeo = new THREE.CapsuleGeometry(0.03, 0.13, 6, 12).rotateZ(Math.PI / 2).translate(0, CAP_H - 0.16, 0);
  let ribGeo = new THREE.BoxGeometry(1, 1, 1);

  const emptyTex = new THREE.DataTexture(new Uint8Array(4), 1, 1);
  emptyTex.needsUpdate = true;

  const caps = [];
  let lastDimKey = '';
  let lastCapsKey = '';

  const buildInner = (cap) => {
    const stemMat = new THREE.MeshPhysicalMaterial({ roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 2.2 });
    const wallMat = new THREE.MeshPhysicalMaterial({ roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.6 });
    const switchMat = new THREE.MeshStandardMaterial({ color: 0xb4b8c4, roughness: 0.35 });

    const innerMesh = new THREE.Mesh(innerGeo, wallMat);
    const stemMesh = new THREE.Mesh(stemGeo, stemMat);
    stemMesh.material.side = THREE.DoubleSide;
    const rimMesh = new THREE.Mesh(rimGeo, stemMat);
    const crossA = new THREE.Mesh(crossGeo, stemMat);
    const crossB = new THREE.Mesh(crossGeo, stemMat);
    crossB.rotation.y = Math.PI / 2;

    const ribs = [0, 1, 2, 3].map((k) => {
      const m = new THREE.Mesh(ribGeo, stemMat);
      m.rotation.y = (k * Math.PI) / 2;
      m.userData.rib = true;
      return m;
    });

    const swMesh = new THREE.Mesh(baseGeo, switchMat);
    swMesh.position.y = -0.14;

    cap.inner = [innerMesh, stemMesh, rimMesh, crossA, crossB, ...ribs, swMesh];
    cap.innerMats = [stemMat, wallMat, switchMat];
    cap.inner.forEach((m) => {
      m.castShadow = false;
      m.receiveShadow = false;
      cap.mesh.add(m);
    });

    const lamp = new THREE.PointLight(0xffffff, 2, 0.8, 2);
    lamp.position.set(0.18, CAP_H * 0.92, -0.18);
    cap.mesh.add(lamp);
    cap.lamp = lamp;
  };

  const clearInner = (cap) => {
    cap.inner.forEach((m) => cap.mesh.remove(m));
    cap.innerMats.forEach((m) => m.dispose());
    cap.inner = [];
    cap.innerMats = [];
    if (cap.lamp) {
      cap.mesh.remove(cap.lamp);
      cap.lamp.dispose();
      cap.lamp = null;
    }
  };

  const updateRibs = () => {
    const s = capDim.top - 0.05;
    ribGeo.dispose();
    const len = s - 0.16;
    ribGeo = new THREE.CapsuleGeometry(0.065, len, 8, 16).rotateZ(Math.PI / 2).translate(0.12 + len / 2, CAP_H - 0.13, 0);
    caps.forEach((cap) => {
      cap.inner.forEach((m) => {
        if (m.userData.rib) m.geometry = ribGeo;
      });
    });
  };

  const setGlyph = (cap, legend) => {
    if (cap.glyph !== emptyTex) cap.glyph.dispose();
    const g = buildGlyphData(legend);
    if (g) {
      const tex = new THREE.DataTexture(g.data, g.cols, g.rows);
      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.NearestFilter;
      tex.generateMipmaps = false;
      tex.needsUpdate = true;
      cap.glyph = tex;
      cap.uni.uGrid.value.set(g.cols, g.rows);
      cap.uni.uCell.value.set(g.cw, g.ch);
    } else {
      cap.glyph = emptyTex;
      cap.uni.uGrid.value.set(0, 0);
      cap.uni.uCell.value.set(1, 1);
    }
    cap.uni.uGlyph.value = cap.glyph;
    cap.legend = legend;
    cap.face = isFaceLegend(legend);
  };

  const syncCaps = (list) => {
    while (caps.length > list.length) {
      const cap = caps.pop();
      if (!cap) break;
      clearInner(cap);
      rootGroup.remove(cap.group);
      cap.mat.dispose();
      if (cap.glyph !== emptyTex) cap.glyph.dispose();
    }
    while (caps.length < list.length) {
      const uni = {
        uGlyph: { value: emptyTex },
        uGrid: { value: new THREE.Vector2() },
        uCell: { value: new THREE.Vector2(1, 1) },
        uMood: { value: 0 },
        uInk: { value: new THREE.Color() },
        uInkGlow: { value: 0 },
        uGlowCol: { value: new THREE.Color(0, 0, 0) },
        uNbrUp: { value: new THREE.Color(0, 0, 0) },
        uNbrDown: { value: new THREE.Color(0, 0, 0) },
        uNbrLeft: { value: new THREE.Color(0, 0, 0) },
        uNbrRight: { value: new THREE.Color(0, 0, 0) },
        uSink: { value: 0 },
        uCapH: { value: CAP_H },
        uGrain: { value: 0 },
      };
      const mat = new THREE.MeshPhysicalMaterial({ roughness: 0.4 });
      attachCapShader(mat, uni);
      const mesh = new THREE.Mesh(outerGeo, mat);
      mesh.rotation.x = Math.PI / 2;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData.index = caps.length;
      const group = new THREE.Group();
      group.add(mesh);
      rootGroup.add(group);
      caps.push({ group, mesh, mat, uni, glyph: emptyTex, legend: '\0', face: false, inner: [], innerMats: [], lamp: null });
    }
    caps.forEach((cap, idx) => {
      const spec = list[idx];
      if (spec.legend !== cap.legend) setGlyph(cap, spec.legend);
      const isGlass = spec.finish === 'glass';
      if (isGlass && !cap.inner.length) buildInner(cap);
      if (!isGlass && cap.inner.length) clearInner(cap);

      const mat = cap.mat;
      const isGlow = spec.finish === 'glow';
      mat.transmission = isGlass ? 1 : 0;
      mat.thickness = 0.05;
      mat.ior = 1.5;
      mat.attenuationDistance = 0.6;
      mat.roughness = isGlass ? 0.02 : isGlow ? 0.55 : 0.3;
      mat.clearcoat = isGlass ? 1 : isGlow ? 0.35 : 0.75;
      mat.clearcoatRoughness = isGlass ? 0.02 : isGlow ? 0.25 : 0.1;
      mat.specularIntensity = isGlow ? 0.15 : 1;
      mat.envMapIntensity = isGlass ? 1.5 : isGlow ? 0.8 : 1.4;
      mat.needsUpdate = true;
    });
    updateRibs();
  };

  const rebuildDims = (gap, dish) => {
    const base = 0.5 - gap / 2;
    capDim = { base, top: base * TOP_RATIO, height: CAP_H, dish };
    outerGeo.dispose();
    innerGeo.dispose();
    baseGeo.dispose();
    outerGeo = buildCapGeo(capDim);
    innerGeo = buildCapGeo({ ...capDim, base: base - 0.07, top: capDim.top - 0.09, height: CAP_H - 0.06, open: true });
    baseGeo = buildCapGeo({ base: base - 0.06, top: base - 0.08, height: 0.12, dish: 0 });
    caps.forEach((cap) => {
      cap.mesh.geometry = outerGeo;
      if (cap.inner.length) {
        cap.inner[0].geometry = innerGeo;
        cap.inner[cap.inner.length - 1].geometry = baseGeo;
      }
    });
    updateRibs();
  };

  const postScene = new THREE.Scene();
  const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quadGeo = new THREE.PlaneGeometry(2, 2);
  const makePass = (frag, uniforms) => new THREE.ShaderMaterial({ vertexShader: QUAD_VERT, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false });
  const bgLinUniform = { value: new THREE.Vector3() };

  const threshMat = makePass(THRESH_FRAG, {
    uTex: { value: sceneRT.texture },
    uTexel: { value: new THREE.Vector2() },
    uThreshold: { value: 1.25 },
    uBgLin: bgLinUniform,
  });
  const blurMat = makePass(BLUR_FRAG, { uTex: { value: null }, uStep: { value: new THREE.Vector2() } });
  const compMat = makePass(COMP_FRAG, {
    uScene: { value: sceneRT.texture },
    uBloomA: { value: rtA1.texture },
    uBloomB: { value: rtB1.texture },
    uBloomC: { value: rtC1.texture },
    uBloom: { value: 0.5 },
    uExposure: { value: 1 },
    uVignette: { value: 0.35 },
    uGrain: { value: 0.04 },
    uAspect: { value: 1 },
    uBg: { value: new THREE.Vector3() },
    uBgLin: bgLinUniform,
  });

  const postQuad = new THREE.Mesh(quadGeo, compMat);
  postQuad.frustumCulled = false;
  postScene.add(postQuad);

  const renderPass = (mat, target) => {
    postQuad.material = mat;
    renderer.setRenderTarget(target);
    renderer.render(postScene, postCam);
  };

  let width = 1;
  let height = 1;
  let resScale = 1;
  let dirty = true;

  const resize = () => {
    const r = host.getBoundingClientRect();
    width = Math.max(1, Math.round(host.clientWidth || r.width));
    height = Math.max(1, Math.round(host.clientHeight || r.height));
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (width * height * dpr * dpr > MAX_PX) dpr = Math.sqrt(MAX_PX / (width * height));
    dpr *= resScale;
    const pw = Math.max(1, Math.round(width * dpr));
    const ph = Math.max(1, Math.round(height * dpr));
    renderer.setSize(pw, ph, false);
    sceneRT.setSize(pw, ph);
    rts.forEach((rt, idx) => {
      const shift = (idx >> 1) + 1;
      rt.setSize(Math.max(1, pw >> shift), Math.max(1, ph >> shift));
    });
    camera.aspect = width / height;
    compMat.uniforms.uAspect.value = width / height;
    dirty = true;
  };

  resize();
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
  ro?.observe(host);

  const ptr = { cx: 0, cy: 0, u: 0.5, v: 0.5, over: false, down: false, moved: false, tapped: false };
  const onMove = (e) => {
    ptr.cx = e.clientX;
    ptr.cy = e.clientY;
    ptr.over = true;
    ptr.moved = true;
  };
  const onDown = (e) => {
    onMove(e);
    ptr.down = true;
    ptr.tapped = true;
  };
  const onUp = (e) => {
    ptr.down = false;
    if (e.pointerType === 'touch') ptr.over = false;
    ptr.moved = true;
  };
  const onLeave = () => {
    ptr.over = false;
    ptr.down = false;
    ptr.moved = true;
  };
  const onScroll = () => {
    if (ptr.over) ptr.moved = true;
  };

  host.addEventListener('pointermove', onMove);
  host.addEventListener('pointerdown', onDown);
  host.addEventListener('pointerup', onUp);
  host.addEventListener('pointercancel', onUp);
  host.addEventListener('pointerleave', onLeave);
  window.addEventListener('scroll', onScroll, { passive: true, capture: true });

  let inView = true;
  const io =
    typeof IntersectionObserver === 'function'
      ? new IntersectionObserver((en) => {
          inView = en.some((x) => x.isIntersecting);
        })
      : null;
  io?.observe(host);

  const reduceRM = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

  const MAX_CAPS = 64;
  const entryX = new Float32Array(MAX_CAPS);
  const entryV = new Float32Array(MAX_CAPS);
  const pressX = new Float32Array(MAX_CAPS);
  const pressV = new Float32Array(MAX_CAPS);
  const flareK = new Float32Array(MAX_CAPS);
  const hopX = new Float32Array(MAX_CAPS);
  const hopV = new Float32Array(MAX_CAPS);
  const rollX = new Float32Array(MAX_CAPS);
  const rollV = new Float32Array(MAX_CAPS);
  const settledFlag = new Uint8Array(MAX_CAPS);

  if (reduceRM?.matches || num(cfg.delay, DEFAULTS.delay) <= 0) entryX.fill(1);

  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const aim = new THREE.Vector3();
  const bgLin = new THREE.Color();
  const bgSRGB = new THREE.Color();
  const sadCol = new THREE.Color();
  const capColors = Array.from({ length: MAX_CAPS }, () => new THREE.Color());
  const bounceStrengths = new Float32Array(MAX_CAPS);
  const idleOffsets = Array.from({ length: MAX_CAPS }, (_, i) => Math.sin(i * 12.9898) * 0.04);

  let raf = 0;
  let lastT = -1;
  let startT = -1;
  let lastDraw = -1e9;
  let avgFrame = 16;
  let priming = true;
  let entryActive = !(reduceRM?.matches || num(cfg.delay, DEFAULTS.delay) <= 0);
  let entryClock = 0;

  const spotCurr = new THREE.Vector3(0, 0, CAP_H + 0.9);
  const spotTarget = new THREE.Vector3(0, 0, CAP_H + 0.9);
  let spotFade = 0;
  let tiltX = 0;
  let tiltY = 0;
  let idleClock = 0;
  let hoverIdx = -1;
  let needRay = true;
  let lastMoodName = '';
  let moodTarget = 0;
  let moodVal = -1;
  let shadowFirst = true;
  const hitMeshes = [];

  const frame = (now) => {
    raf = requestAnimationFrame(frame);
    const dt = lastT < 0 ? 0 : Math.min(0.05, (now - lastT) / 1000);
    const rawDt = lastT < 0 ? 0 : Math.min(0.25, (now - lastT) / 1000);
    lastT = now;
    if (startT < 0) startT = now;
    if (!inView && !priming) return;

    if (shadowFirst) {
      shadowFirst = false;
      dirty = true;
      renderer.shadowMap.needsUpdate = true;
    }

    const v = cfg.adv;
    const S = cfg.view;
    const G = cfg.mood;
    const reduce = !!reduceRM?.matches;

    const specs = resolveKeys(cfg.keys, cfg.colors).slice(0, MAX_CAPS);
    const count = specs.length;
    const gap = (clamp(num(cfg.spacing, DEFAULTS.spacing), 0, 10) / 100) * 1.1;
    const dish = (clamp(num(v.dish, DEFAULT_ADV.dish), 0, 15) / 100) * CAP_H;
    const dKey = `${gap},${dish}`;
    if (dKey !== lastDimKey) {
      lastDimKey = dKey;
      rebuildDims(gap, dish);
    }

    const cKey = JSON.stringify(specs);
    if (cKey !== lastCapsKey) {
      lastCapsKey = cKey;
      syncCaps(specs);
      hitMeshes.length = 0;
      caps.forEach((c) => hitMeshes.push(c.mesh));
      dirty = true;
    }

    if (entryActive) {
      if (reduce) {
        entryX.fill(1);
        entryActive = false;
      } else {
        entryClock += dt;
        const baseDelay = Math.max(0, num(cfg.delay, DEFAULTS.delay));
        let stillGoing = false;
        const subDt = dt / 2;
        for (let k = 0; k < count; k++) {
          const tLocal = entryClock - (baseDelay + k * STAGGER_S);
          if (tLocal >= 0) {
            if (Math.abs(1 - entryX[k]) > 0.001 || Math.abs(entryV[k]) > 0.001) {
              for (let s = 0; s < 2; s++) {
                const a = 260 * (1 - entryX[k]) - 19 * entryV[k];
                entryV[k] += a * subDt;
                entryX[k] += entryV[k] * subDt;
              }
              stillGoing = true;
            } else {
              entryX[k] = 1;
              entryV[k] = 0;
            }
          } else {
            stillGoing = true;
          }
        }
        entryX.fill(1, count);
        entryActive = stillGoing;
      }
    }

    const pointerMoved = ptr.moved;
    if (ptr.moved) {
      ptr.moved = false;
      const box = host.getBoundingClientRect();
      ptr.u = clamp((ptr.cx - box.left) / Math.max(1, box.width), -0.2, 1.2);
      ptr.v = clamp((ptr.cy - box.top) / Math.max(1, box.height), -0.2, 1.2);
      dirty = true;
    }

    const para = clamp(num(cfg.parallax, DEFAULTS.parallax), 0, 10) / 10;
    const pEase = 1 - Math.exp(-dt * 4);
    const tTiltX = ptr.over ? (ptr.u - 0.5) * 2 * para * 9 * DEG : 0;
    const tTiltY = ptr.over ? (ptr.v - 0.5) * 2 * para * 9 * DEG : 0;
    tiltX += (tTiltX - tiltX) * pEase;
    tiltY += (tTiltY - tiltY) * pEase;
    const tiltMoving = Math.abs(tTiltX - tiltX) > 2e-4 || Math.abs(tTiltY - tiltY) > 2e-4;

    const fov = clamp(num(v.lens, DEFAULT_ADV.lens), 4, 60);
    camera.fov = fov;
    camera.updateProjectionMatrix();

    const sc = clamp(num(cfg.scale, DEFAULTS.scale), 20, 120) / 100;
    const { cols, rows } = computeGrid(cfg.layout, count);
    const rotZ = clamp(num(S.rotate, 0), -180, 180) * DEG;
    rootGroup.rotation.z = rotZ;

    const spanX = cols - gap;
    const spanY = rows - gap;
    const ca = Math.abs(Math.cos(rotZ));
    const sa = Math.abs(Math.sin(rotZ));
    const bX = spanX * ca + spanY * sa;
    const bY = spanX * sa + spanY * ca;
    const aspect = width / height;
    const dist = Math.max(bY / (2 * VIEW_FILL), bX / (2 * VIEW_FILL * aspect)) / Math.tan((fov * DEG) / 2) / sc;
    const turn = clamp(num(S.turn, 0), -60, 60) * DEG + tiltX;
    const tilt = clamp(clamp(num(S.tilt, 0), -60, 60) * DEG + tiltY, -75 * DEG, 75 * DEG);

    aim.set(0, 0, CAP_H * 0.6);
    camera.position.set(
      aim.x + Math.sin(turn) * Math.cos(tilt) * dist,
      aim.y - Math.sin(tilt) * dist,
      aim.z + Math.cos(turn) * Math.cos(tilt) * dist
    );
    camera.up.set(0, 1, 0);
    camera.lookAt(aim);
    camera.updateMatrixWorld();

    const offX = clamp(num(S.offsetX, 0), -50, 50) / 100;
    const offY = clamp(num(S.offsetY, 0), -50, 50) / 100;
    camera.projectionMatrix.elements[8] -= 2 * offX;
    camera.projectionMatrix.elements[9] += 2 * offY;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();

    const lTurn = num(v.lightTurn, DEFAULT_ADV.lightTurn) * DEG;
    const lAlt = clamp(num(v.lightHeight, DEFAULT_ADV.lightHeight), 5, 89) * DEG;
    keyLight.position.set(Math.cos(lAlt) * Math.cos(lTurn), Math.cos(lAlt) * Math.sin(lTurn), Math.sin(lAlt)).multiplyScalar(30);
    keyLight.target.position.set(0, 0, 0);

    const shExtent = Math.hypot(spanX, spanY) / 2 + 1;
    const shCam = keyLight.shadow.camera;
    if (shCam.right !== shExtent) {
      shCam.left = -shExtent;
      shCam.right = shExtent;
      shCam.top = shExtent;
      shCam.bottom = -shExtent;
      shCam.near = 1;
      shCam.far = 60;
      shCam.updateProjectionMatrix();
    }

    const maxTravel = (clamp(num(cfg.press, DEFAULTS.press), 0, 10) / 10) * PRESS_TRAVEL;
    if ((pointerMoved || needRay || ptr.tapped) && ((hoverIdx = -1), ptr.over && ptr.u >= 0 && ptr.u <= 1 && ptr.v >= 0 && ptr.v <= 1)) {
      ndc.set(ptr.u * 2 - 1, 1 - ptr.v * 2);
      raycaster.setFromCamera(ndc, camera);
      const hit = raycaster.intersectObjects(hitMeshes, false)[0];
      if (hit) hoverIdx = hit.object.userData.index;
      const rd = raycaster.ray.direction;
      const rop = raycaster.ray.origin;
      if (Math.abs(rd.z) > 1e-4) {
        const tz = (CAP_H - rop.z) / rd.z;
        spotTarget.set(rop.x + rd.x * tz, rop.y + rd.y * tz, CAP_H + 0.9);
      }
    }

    const moodName = G.mood === 'sad' ? 'sad' : 'happy';
    if (moodName !== lastMoodName) {
      lastMoodName = moodName;
      moodTarget = moodName === 'sad' ? 1 : 0;
    }

    if (ptr.tapped) {
      ptr.tapped = false;
      if (hoverIdx >= 0 && hoverIdx < count && !reduce && caps[hoverIdx].face && G.toggle !== false) {
        moodTarget = 1 - moodTarget;
        hopV[hoverIdx] += moodTarget ? -10 : 26;
        rollV[hoverIdx] += moodTarget ? 14 : 24;
      }
    }

    if (moodVal < 0 || reduce) moodVal = moodTarget;
    const prevMood = moodVal;
    moodVal += clamp(moodTarget - moodVal, -rawDt / MORPH_DUR, rawDt / MORPH_DUR);
    const moodMoving = moodVal !== prevMood;
    const moodSmooth = moodVal * moodVal * (3 - 2 * moodVal);

    const waveSpd = reduce ? 0 : (clamp(num(cfg.speed, DEFAULTS.speed), 0, 10) / 5);
    const cycleLen = IDLE_WAIT + count * IDLE_STEP + IDLE_GAP;
    const runIdle = waveSpd > 0 && !entryActive;
    if (runIdle) idleClock = (idleClock + dt * waveSpd) % cycleLen;

    let capMoving = false;
    const halfDt = dt / 2;
    for (let k = 0; k < count; k++) {
      const tStart = IDLE_WAIT + k * IDLE_STEP + idleOffsets[k];
      const idleHit = runIdle && idleClock >= tStart && idleClock < tStart + IDLE_HOLD ? 1 : 0;
      const faceDip = caps[k].face ? SAD_DIP * moodSmooth : 0;
      const ptrDip = k === hoverIdx && maxTravel > 0 ? (ptr.down ? 1 : 0.32) : 0;
      const targetPress = Math.max(ptrDip, idleHit, faceDip);

      if (!(targetPress === 0 && pressX[k] === 0 && pressV[k] === 0)) {
        for (let s = 0; s < 2; s++) {
          const a = 1100 * (targetPress - pressX[k]) - 34 * pressV[k];
          pressV[k] += a * halfDt;
          pressX[k] += pressV[k] * halfDt;
        }
        if (Math.abs(targetPress - pressX[k]) < 0.001 && Math.abs(pressV[k]) < 0.01) {
          pressX[k] = targetPress;
          pressV[k] = 0;
        } else {
          capMoving = true;
        }
      }

      if (!settledFlag[k] && entryX[k] >= 0.97 && entryActive) {
        settledFlag[k] = 1;
        pressV[k] += 5;
        capMoving = true;
      }

      if (hopX[k] !== 0 || hopV[k] !== 0 || rollX[k] !== 0 || rollV[k] !== 0) {
        for (let s = 0; s < 2; s++) {
          hopV[k] += (-620 * hopX[k] - 22 * hopV[k]) * halfDt;
          hopX[k] += hopV[k] * halfDt;
          rollV[k] += (-520 * rollX[k] - 11 * rollV[k]) * halfDt;
          rollX[k] += rollV[k] * halfDt;
        }
        if (Math.abs(hopX[k]) + Math.abs(hopV[k]) * 0.05 + Math.abs(rollX[k]) + Math.abs(rollV[k]) * 0.05 < 0.001) {
          hopX[k] = hopV[k] = rollX[k] = rollV[k] = 0;
        } else {
          capMoving = true;
        }
      }

      const wantFlare = targetPress > 0.9 ? 1 : 0;
      const prevFlare = flareK[k];
      flareK[k] += (wantFlare - prevFlare) * (1 - Math.exp(-dt * (wantFlare ? 16 : 3.5)));
      if (Math.abs(wantFlare - flareK[k]) < 0.001) flareK[k] = wantFlare;
      if (flareK[k] !== prevFlare) capMoving = true;
    }

    const spotEase = 1 - Math.exp(-dt * 22);
    const wantSpot = ptr.over && !reduce ? 1 : 0;
    const prevSpotX = spotCurr.x;
    const prevSpotFade = spotFade;
    spotCurr.lerp(spotTarget, spotEase);
    spotFade += (wantSpot - spotFade) * (1 - Math.exp(-dt * 8));
    if (Math.abs(wantSpot - spotFade) < 0.001) spotFade = wantSpot;
    const spotMoving = Math.abs(spotCurr.x - prevSpotX) > 1e-4 || spotFade !== prevSpotFade || spotCurr.distanceToSquared(spotTarget) > 1e-6;

    const animActive = entryActive || capMoving || tiltMoving || moodMoving || spotMoving;
    needRay = animActive;
    if (!dirty && !animActive) return;
    if (!dirty && now - lastDraw < 1000 / 60 - 2) return;

    const drawGap = now - lastDraw;
    if (animActive && drawGap < 100 && !entryActive && !priming) {
      avgFrame += (drawGap - avgFrame) * 0.1;
      if (avgFrame > 30 && resScale === 1 && now - startT > 4000) {
        resScale = 0.8;
        resize();
      }
    }
    lastDraw = now;
    dirty = false;

    const scatter = clamp(num(v.scatter, DEFAULT_ADV.scatter), 0, 300) / 100;
    const glowAmt = clamp(num(cfg.glow, DEFAULTS.glow), 0, 10) / 10;
    const bounceAmt = clamp(num(v.bounce, DEFAULT_ADV.bounce), 0, 300) / 100;
    const grainAmt = (clamp(num(v.texture, DEFAULT_ADV.texture), 0, 300) / 100) * GRAIN_STRENGTH;
    const dropZ = dist * DROP_DIST;
    sadCol.set(G.sadColor || DEFAULT_MOOD.sadColor);

    for (let k = 0; k < count; k++) {
      const cap = caps[k];
      const spec = specs[k];
      const ent = priming ? 1 : entryX[k];
      const gx = (k % cols) - (cols - 1) / 2;
      const gy = (rows - 1) / 2 - Math.floor(k / cols);
      const [sxJ, syJ] = SCATTER_JITTER[k % SCATTER_JITTER.length];

      cap.group.position.set(gx, gy, (1 - ent) * dropZ - pressX[k] * maxTravel);
      const fTilt = cap.face ? SAD_TILT * moodSmooth : 0;
      const rotZCap = (1 - ent) * DROP_SPIN * (k % 2 ? -1 : 1) + rollX[k] * HOP_ROLL;
      cap.group.rotation.set((syJ * scatter + fTilt) * DEG, sxJ * scatter * DEG, rotZCap * DEG, 'YXZ');

      const entVis = clamp(ent * 3);
      const sinkN = pressX[k] * (maxTravel / PRESS_TRAVEL);
      cap.group.scale.setScalar(Math.max(0.001, (1 - Math.pow(1 - entVis, 3)) * (1 - SINK_SCALE * sinkN) * (1 + HOP_SCALE * hopX[k])));
      cap.group.visible = ent > 0.001;

      capColors[k].set(spec.color);
      if (cap.face) capColors[k].lerp(sadCol, moodSmooth);
      cap.mat.color.copy(capColors[k]);
      cap.mat.attenuationColor.copy(capColors[k]);
      if (spec.finish === 'glass') cap.mat.color.lerp(WHITE, 0.12);

      cap.uni.uInk.value.set(spec.ink);
      cap.uni.uInkGlow.value = spec.finish === 'glass' ? 0.15 + 0.9 * flareK[k] : 0;
      cap.uni.uMood.value = cap.face ? moodVal : 0;
      cap.uni.uGrain.value = spec.finish === 'glass' ? 0 : spec.finish === 'glow' ? grainAmt * 0.5 : grainAmt;

      const moodDim = cap.face ? lerp(1, SAD_GLOW_DIM, moodSmooth) : 1;
      const emitMul = spec.finish === 'glow' ? (0.32 + 0.7 * flareK[k]) * glowAmt * 1.6 * moodDim : 0;
      cap.uni.uGlowCol.value.copy(capColors[k]).multiplyScalar(emitMul);
      cap.uni.uSink.value = clamp(sinkN * SINK_AO, 0, 0.6);
      bounceStrengths[k] = spec.finish === 'glow' ? 0.25 + 1.6 * emitMul : spec.finish === 'glass' ? 0.32 : 0.05;

      if (cap.inner.length) {
        cap.innerMats[0].color.copy(capColors[k]).multiplyScalar(0.7);
        cap.innerMats[1].color.copy(capColors[k]).lerp(WHITE, 0.2);
      }
    }

    hoverLight.position.copy(spotCurr);
    hoverLight.intensity = 2.2 * spotFade;

    const gridIdx = (c, r) => (c >= 0 && c < cols && r >= 0 && r * cols + c < count ? r * cols + c : -1);
    const writeNbr = (outCol, idx) => {
      if (idx < 0) outCol.setRGB(0, 0, 0);
      else outCol.copy(capColors[idx]).multiplyScalar(bounceStrengths[idx] * bounceAmt * (priming ? 1 : clamp(entryX[idx])));
    };
    for (let k = 0; k < count; k++) {
      const u = caps[k].uni;
      const c = k % cols;
      const r = Math.floor(k / cols);
      writeNbr(u.uNbrUp.value, gridIdx(c, r - 1));
      writeNbr(u.uNbrDown.value, gridIdx(c, r + 1));
      writeNbr(u.uNbrLeft.value, gridIdx(c - 1, r));
      writeNbr(u.uNbrRight.value, gridIdx(c + 1, r));
    }

    renderer.shadowMap.needsUpdate = true;
    bgLin.set(cfg.background);
    renderer.setRenderTarget(sceneRT);
    renderer.setClearColor(bgLin, 0);
    renderer.clear();
    renderer.render(scene, camera);

    bgLinUniform.value.set(bgLin.r, bgLin.g, bgLin.b);
    threshMat.uniforms.uTexel.value.set(1 / sceneRT.width, 1 / sceneRT.height);
    renderPass(threshMat, rtA1);

    const bStep = blurMat.uniforms.uStep.value;
    [[rtA1, rtA2, rtA1], [rtA1, rtB2, rtB1], [rtB1, rtC2, rtC1]].forEach(([srcRT, tmpRT, dstRT], level) => {
      blurMat.uniforms.uTex.value = srcRT.texture;
      bStep.set((level === 0 ? 1 : 2) / srcRT.width, 0);
      renderPass(blurMat, tmpRT);
      blurMat.uniforms.uTex.value = tmpRT.texture;
      bStep.set(0, (level === 0 ? 1 : 2) / tmpRT.height);
      renderPass(blurMat, dstRT);
    });

    bgSRGB.copy(bgLin).convertLinearToSRGB();
    compMat.uniforms.uBg.value.set(bgSRGB.r, bgSRGB.g, bgSRGB.b);
    compMat.uniforms.uBloom.value = 0.55 * clamp(num(v.bloom, DEFAULT_ADV.bloom), 0, 300) / 100;
    compMat.uniforms.uExposure.value = clamp(num(v.exposure, DEFAULT_ADV.exposure), 20, 300) / 100;
    compMat.uniforms.uVignette.value = clamp(num(v.vignette, DEFAULT_ADV.vignette), 0, 100) / 100;
    compMat.uniforms.uGrain.value = clamp(num(v.grain, DEFAULT_ADV.grain), 0, 30) / 100;
    renderPass(compMat, null);

    if (priming) {
      priming = false;
      dirty = true;
    }
  };

  // Compile shaders & draw initial state immediately
  frame(performance.now());

  return () => {
    cancelAnimationFrame(raf);
    host.removeEventListener('pointermove', onMove);
    host.removeEventListener('pointerdown', onDown);
    host.removeEventListener('pointerup', onUp);
    host.removeEventListener('pointercancel', onUp);
    host.removeEventListener('pointerleave', onLeave);
    window.removeEventListener('scroll', onScroll, { capture: true });
    io?.disconnect();
    ro?.disconnect();
    caps.forEach((cap) => {
      clearInner(cap);
      cap.mat.dispose();
      if (cap.glyph !== emptyTex) cap.glyph.dispose();
    });
    emptyTex.dispose();
    [outerGeo, innerGeo, baseGeo, stemGeo, rimGeo, crossGeo, ribGeo, quadGeo].forEach((g) => g.dispose());
    [threshMat, blurMat, compMat].forEach((m) => m.dispose());
    [sceneRT, ...rts].forEach((t) => t.dispose());
    envTarget.dispose();
    keyLight.dispose();
    fillLight.dispose();
    hoverLight.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  };
}
