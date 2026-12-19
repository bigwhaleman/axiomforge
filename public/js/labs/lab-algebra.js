// 数理经纬 · AxiomForge — Algebra & Symmetry Interactive Simulation Labs
// Three Dual-Mode High-Precision Interactive Simulations:
//   1. group_symmetry: Dihedral Group D_n & Burnside's Lemma Coloring Counter
//   2. galois_fields:  Polynomial Root Permutations / Solvable Tower & Finite Field F_{p^n}
//   3. lie_so3:        SO(3) Exponential Map / BCH Non-Commutativity & Symmetric Tensor Invariants

import {
  createLabShell,
  readThemePalette,
  setupCanvasContext,
  bindThemeAndResize,
} from './lab-kit.js';

const FONT_SANS = 'Inter, "Noto Sans SC", -apple-system, BlinkMacSystemFont, sans-serif';
const FONT_MONO = '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';
const TWO_PI = Math.PI * 2;
const LOCAL_STYLE_ID = 'axiomforge-algebra-lab-styles';

function ensureAlgebraStyles() {
  if (typeof document === 'undefined' || document.getElementById(LOCAL_STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = LOCAL_STYLE_ID;
  style.textContent = `
    .af-alg-stage {
      height: 332px;
    }
    @media (max-width: 560px) {
      .af-alg-stage {
        height: 496px;
      }
    }
  `;
  document.head.appendChild(style);
}

// ============================================================================
// Shared Math & Canvas Primitives
// ============================================================================

function clamp(v, lo, hi) {
  if (!Number.isFinite(v)) return lo;
  return v < lo ? lo : v > hi ? hi : v;
}

function posMod(a, m) {
  return ((a % m) + m) % m;
}

export function gcdInt(a, b) {
  let x = Math.abs(Math.trunc(a));
  let y = Math.abs(Math.trunc(b));
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x;
}

function lcmInt(a, b) {
  if (a === 0 || b === 0) return 0;
  return Math.abs(Math.trunc(a) * Math.trunc(b)) / gcdInt(a, b);
}

function supDigit(n) {
  const map = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻' };
  return String(n).split('').map((c) => map[c] || c).join('');
}

function subDigit(n) {
  const map = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉' };
  return String(n).split('').map((c) => map[c] || c).join('');
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawPillTag(ctx, cx, cy, text, bg, border, fg, font) {
  ctx.save();
  ctx.font = font;
  const tw = ctx.measureText(text).width;
  const pw = tw + 10;
  const ph = 17;
  drawRoundedRect(ctx, cx - pw * 0.5, cy - ph * 0.5, pw, ph, 5);
  ctx.fillStyle = bg;
  ctx.fill();
  if (border) {
    ctx.strokeStyle = border;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, cy + 0.5);
  ctx.restore();
}

function drawArrowHead(ctx, x, y, angle, size, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-size, -size * 0.48);
  ctx.lineTo(-size * 0.72, 0);
  ctx.lineTo(-size, size * 0.48);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// ============================================================================
// Pure Mathematical Kernel 1: Dihedral Group D_n & Burnside's Lemma
// ============================================================================

/**
 * Canonical element r^k s^s of the dihedral group D_n (order 2n).
 * Presentation: <r, s | r^n = s^2 = e, s r = r^{-1} s>.
 */
export function dnElement(k, s, n) {
  return { k: posMod(Math.trunc(k), n), s: s ? 1 : 0, n };
}

export function dnLabel(el) {
  const k = posMod(el.k, el.n);
  const s = el.s ? 1 : 0;
  if (k === 0 && s === 0) return 'e';
  const rPart = k === 0 ? '' : k === 1 ? 'r' : `r${supDigit(k)}`;
  const sPart = s === 1 ? 's' : '';
  return rPart + sPart;
}

export function dnEquals(a, b, n = a.n) {
  return posMod(a.k, n) === posMod(b.k, n) && (a.s ? 1 : 0) === (b.s ? 1 : 0);
}

/**
 * Group multiplication in D_n: (r^{k1} s^{s1}) * (r^{k2} s^{s2}).
 */
export function dnMultiply(a, b, n = a.n) {
  const k1 = posMod(a.k, n);
  const s1 = a.s ? 1 : 0;
  const k2 = posMod(b.k, n);
  const s2 = b.s ? 1 : 0;
  const k = s1 === 0 ? posMod(k1 + k2, n) : posMod(k1 - k2, n);
  const s = (s1 + s2) & 1;
  return { k, s, n };
}

export function dnInverse(a, n = a.n) {
  const k = posMod(a.k, n);
  const s = a.s ? 1 : 0;
  return s === 0 ? { k: posMod(-k, n), s: 0, n } : { k, s: 1, n };
}

export function dnOrder(a, n = a.n) {
  const k = posMod(a.k, n);
  const s = a.s ? 1 : 0;
  if (s === 1) return 2;
  if (k === 0) return 1;
  return n / gcdInt(n, k);
}

export function dnElements(n) {
  const list = [];
  for (let k = 0; k < n; k++) {
    list.push({ index: k, k, s: 0, n, label: dnLabel({ k, s: 0, n }) });
  }
  for (let k = 0; k < n; k++) {
    list.push({ index: n + k, k, s: 1, n, label: dnLabel({ k, s: 1, n }) });
  }
  return list;
}

export function dnIndexOf(el, n = el.n) {
  return (el.s ? n : 0) + posMod(el.k, n);
}

export function dnCayleyTable(n) {
  const elements = dnElements(n);
  const size = 2 * n;
  const table = [];
  for (let i = 0; i < size; i++) {
    const row = new Array(size);
    for (let j = 0; j < size; j++) {
      const prod = dnMultiply(elements[i], elements[j], n);
      row[j] = dnIndexOf(prod, n);
    }
    table.push(row);
  }
  return { n, order: size, elements, table };
}

/**
 * Partition D_n into left cosets gH for a given subgroup H (array of element indices).
 */
export function dnLeftCosets(n, subgroupIndices) {
  const elements = dnElements(n);
  const size = 2 * n;
  const hSet = Array.from(new Set(subgroupIndices)).sort((a, b) => a - b);
  const assigned = new Array(size).fill(-1);
  const cosets = [];

  for (let gIdx = 0; gIdx < size; gIdx++) {
    if (assigned[gIdx] !== -1) continue;
    const g = elements[gIdx];
    const cosetSet = new Set();
    for (const hIdx of hSet) {
      const prodIdx = dnIndexOf(dnMultiply(g, elements[hIdx], n), n);
      cosetSet.add(prodIdx);
    }
    const members = Array.from(cosetSet).sort((a, b) => a - b);
    const cosetId = cosets.length;
    for (const m of members) assigned[m] = cosetId;
    cosets.push({ id: cosetId, rep: g, members });
  }

  return {
    n,
    groupOrder: size,
    subgroupOrder: hSet.length,
    index: cosets.length,
    lagrangeHolds: cosets.length * hSet.length === size,
    cosets,
    cosetOf: assigned,
  };
}

/**
 * Action of g = r^k s^s on vertex indices 0..n-1 of a regular n-gon.
 * Returns array where perm[i] is the new slot index of original vertex i.
 */
export function dnVertexAction(el, n = el.n) {
  const k = posMod(el.k, n);
  const s = el.s ? 1 : 0;
  const perm = new Array(n);
  for (let i = 0; i < n; i++) {
    perm[i] = posMod(k + (s ? -i : i), n);
  }
  return perm;
}

/**
 * Burnside's Lemma for cyclic rotation group C_n acting on k-colorings of an n-gon.
 * |X / C_n| = (1 / n) * sum_{m=0}^{n-1} k^{gcd(n, m)}
 */
export function burnsideCyclicCount(n, k) {
  const fixedCounts = [];
  let sumFixed = 0;
  for (let m = 0; m < n; m++) {
    const cycles = gcdInt(n, m);
    const fixed = Math.pow(k, cycles);
    sumFixed += fixed;
    fixedCounts.push({
      m,
      label: m === 0 ? 'e' : m === 1 ? 'r' : `r${supDigit(m)}`,
      cycles,
      fixed,
    });
  }
  return {
    n,
    k,
    groupOrder: n,
    fixedCounts,
    sumFixed,
    orbits: sumFixed / n,
  };
}

/**
 * Orbit and stabilizer of a specific vertex coloring under C_n rotations.
 */
export function coloringOrbitInfo(coloring) {
  const n = coloring.length;
  const seen = new Set();
  const orbit = [];
  let stabilizerSize = 0;
  const keyOf = (arr) => arr.join(',');
  const baseKey = keyOf(coloring);
  let canonical = baseKey;

  for (let m = 0; m < n; m++) {
    const rotated = new Array(n);
    for (let i = 0; i < n; i++) {
      rotated[posMod(i + m, n)] = coloring[i];
    }
    const key = keyOf(rotated);
    if (key === baseKey) stabilizerSize++;
    if (!seen.has(key)) {
      seen.add(key);
      orbit.push(rotated);
      if (key < canonical) canonical = key;
    }
  }

  return {
    orbitSize: orbit.length,
    stabilizerSize,
    orbitStabilizerHolds: orbit.length * stabilizerSize === n,
    canonical,
    orbit,
  };
}

// ============================================================================
// Pure Mathematical Kernel 2: Permutations, Galois Towers & Finite Field F_{p^n}
// ============================================================================

export const GALOIS_TOWERS = Object.freeze({
  3: {
    degree: 3,
    name: '3次多项式 · S₃ 可解',
    polyTex: 'x^3 - 2 = 0',
    solvable: true,
    chain: [
      { id: 'S3', label: 'S₃', order: 6, quotient: 'ℤ₂', abelian: true, desc: '全对称群' },
      { id: 'A3', label: 'A₃', order: 3, quotient: 'ℤ₃', abelian: true, desc: '交错群 (偶置换)' },
      { id: 'e', label: '{e}', order: 1, quotient: null, abelian: true, desc: '平凡群' },
    ],
    summary: '所有商群 ℤ₂, ℤ₃ 皆为阿贝尔群 ⇒ 存在三次求根公式 (Cardano)',
  },
  4: {
    degree: 4,
    name: '4次多项式 · S₄ 可解',
    polyTex: 'x^4 - 2x^2 + 2 = 0',
    solvable: true,
    chain: [
      { id: 'S4', label: 'S₄', order: 24, quotient: 'ℤ₂', abelian: true, desc: '全对称群' },
      { id: 'A4', label: 'A₄', order: 12, quotient: 'ℤ₃', abelian: true, desc: '交错群' },
      { id: 'V4', label: 'V₄', order: 4, quotient: 'ℤ₂×ℤ₂', abelian: true, desc: '克莱因四元群' },
      { id: 'e', label: '{e}', order: 1, quotient: null, abelian: true, desc: '平凡群' },
    ],
    summary: '商群链 ℤ₂, ℤ₃, V₄ 全为阿贝尔群 ⇒ 存在四次求根公式 (Ferrari)',
  },
  5: {
    degree: 5,
    name: '5次多项式 · S₅ 不可解',
    polyTex: 'x^5 - 4x + 2 = 0',
    solvable: false,
    chain: [
      { id: 'S5', label: 'S₅', order: 120, quotient: 'ℤ₂', abelian: true, desc: '全对称群' },
      { id: 'A5', label: 'A₅', order: 60, quotient: 'A₅ (单群)', abelian: false, desc: '60阶非阿贝尔单群' },
      { id: 'e', label: '{e}', order: 1, quotient: null, abelian: true, desc: '无法插入非平凡正规子群' },
    ],
    summary: 'A₅ 为非阿贝尔单群，商群不可阿贝尔化 ⇒ 一般五次方程无根式解 (Abel-Ruffini)',
  },
});

export function permCompose(a, b) {
  return b.map((v) => a[v]);
}

export function permAnalyze(perm) {
  const n = perm.length;
  let inversions = 0;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (perm[i] > perm[j]) inversions++;
    }
  }
  const visited = new Array(n).fill(false);
  const cycles = [];
  let order = 1;
  for (let i = 0; i < n; i++) {
    if (visited[i]) continue;
    const cyc = [];
    let cur = i;
    while (!visited[cur]) {
      visited[cur] = true;
      cyc.push(cur);
      cur = perm[cur];
    }
    if (cyc.length > 1) {
      cycles.push(cyc);
      order = lcmInt(order, cyc.length);
    }
  }
  const cycleNotation = cycles.length === 0
    ? 'e'
    : cycles.map((c) => `(${c.map((v) => v + 1).join(' ')})`).join('');

  const isIdentity = cycles.length === 0;
  const isEven = inversions % 2 === 0;

  // Check if perm belongs to Klein four-group V4 in S4: e or product of two disjoint transpositions
  const inV4 = n === 4 && (isIdentity || (cycles.length === 2 && cycles[0].length === 2 && cycles[1].length === 2));

  let deepestSubgroup = `S${n}`;
  if (isIdentity) deepestSubgroup = 'e';
  else if (inV4) deepestSubgroup = 'V4';
  else if (isEven) deepestSubgroup = `A${n}`;

  return {
    n,
    inversions,
    parity: isEven ? 1 : -1,
    isEven,
    isIdentity,
    inV4,
    cycles,
    cycleNotation,
    order,
    deepestSubgroup,
  };
}

export const FINITE_FIELD_CONFIGS = Object.freeze({
  gf4: {
    id: 'gf4',
    label: '𝔽₂² (4)',
    p: 2,
    n: 2,
    q: 4,
    irredPoly: [1, 1, 1], // x^2 + x + 1
    irredText: 'x² + x + 1',
    irredTex: 'x^2 + x + 1',
    primitive: [0, 1], // x
  },
  gf8: {
    id: 'gf8',
    label: '𝔽₂³ (8)',
    p: 2,
    n: 3,
    q: 8,
    irredPoly: [1, 1, 0, 1], // x^3 + x + 1
    irredText: 'x³ + x + 1',
    irredTex: 'x^3 + x + 1',
    primitive: [0, 1, 0], // x
  },
  gf9: {
    id: 'gf9',
    label: '𝔽₃² (9)',
    p: 3,
    n: 2,
    q: 9,
    irredPoly: [2, 1, 1], // x^2 + x + 2 over F_3 (primitive!)
    irredText: 'x² + x + 2',
    irredTex: 'x^2 + x + 2',
    primitive: [0, 1], // x
  },
  gf16: {
    id: 'gf16',
    label: '𝔽₂⁴ (16)',
    p: 2,
    n: 4,
    q: 16,
    irredPoly: [1, 1, 0, 0, 1], // x^4 + x + 1
    irredText: 'x⁴ + x + 1',
    irredTex: 'x^4 + x + 1',
    primitive: [0, 1, 0, 0], // x
  },
});

export function gfEncode(coeffs, p, n) {
  let id = 0;
  let mul = 1;
  for (let i = 0; i < n; i++) {
    id += posMod(coeffs[i] || 0, p) * mul;
    mul *= p;
  }
  return id;
}

export function gfDecode(id, p, n) {
  const coeffs = new Array(n).fill(0);
  let rem = Math.max(0, Math.trunc(id));
  for (let i = 0; i < n; i++) {
    coeffs[i] = rem % p;
    rem = Math.floor(rem / p);
  }
  return coeffs;
}

export function gfFormatPoly(coeffs) {
  const terms = [];
  for (let i = coeffs.length - 1; i >= 0; i--) {
    const c = coeffs[i];
    if (!c) continue;
    if (i === 0) {
      terms.push(String(c));
    } else {
      const cStr = c === 1 ? '' : String(c);
      const xStr = i === 1 ? 'x' : `x${supDigit(i)}`;
      terms.push(cStr + xStr);
    }
  }
  return terms.length ? terms.join('+') : '0';
}

export function gfAdd(aCoeffs, bCoeffs, p, n) {
  const res = new Array(n);
  for (let i = 0; i < n; i++) {
    res[i] = posMod((aCoeffs[i] || 0) + (bCoeffs[i] || 0), p);
  }
  return res;
}

export function gfSub(aCoeffs, bCoeffs, p, n) {
  const res = new Array(n);
  for (let i = 0; i < n; i++) {
    res[i] = posMod((aCoeffs[i] || 0) - (bCoeffs[i] || 0), p);
  }
  return res;
}

/**
 * Polynomial multiplication in F_p[x] / (irredPoly), where irredPoly is monic of degree n.
 */
export function gfMul(aCoeffs, bCoeffs, p, n, irredPoly) {
  const prod = new Array(2 * n - 1).fill(0);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      prod[i + j] = posMod(prod[i + j] + (aCoeffs[i] || 0) * (bCoeffs[j] || 0), p);
    }
  }
  // Polynomial long division remainder mod monic irredPoly (degree n)
  for (let deg = prod.length - 1; deg >= n; deg--) {
    const lead = prod[deg];
    if (lead === 0) continue;
    for (let k = 0; k <= n; k++) {
      prod[deg - n + k] = posMod(prod[deg - n + k] - lead * irredPoly[k], p);
    }
  }
  return prod.slice(0, n);
}

export function gfPow(aCoeffs, exp, p, n, irredPoly) {
  let result = new Array(n).fill(0);
  result[0] = 1;
  let base = aCoeffs.slice(0, n).map((c) => posMod(c, p));
  let e = Math.max(0, Math.trunc(exp));
  while (e > 0) {
    if (e & 1) result = gfMul(result, base, p, n, irredPoly);
    base = gfMul(base, base, p, n, irredPoly);
    e >>= 1;
  }
  return result;
}

/**
 * Multiplicative inverse in F_{p^n} via Lagrange/Fermat: a^{-1} = a^{p^n - 2}.
 */
export function gfInverse(aCoeffs, p, n, irredPoly) {
  if (gfEncode(aCoeffs, p, n) === 0) return null;
  const q = Math.pow(p, n);
  return gfPow(aCoeffs, q - 2, p, n, irredPoly);
}

/**
 * Generates the cyclic multiplicative group F_q^* = <g> with discrete logs.
 */
export function gfCyclicGroup(config) {
  const { p, n, q, irredPoly, primitive } = config;
  const multOrder = q - 1;
  const powers = [];
  const dlog = new Map();
  let cur = new Array(n).fill(0);
  cur[0] = 1;

  for (let k = 0; k < multOrder; k++) {
    const id = gfEncode(cur, p, n);
    powers.push({
      exp: k,
      id,
      coeffs: cur.slice(),
      label: gfFormatPoly(cur),
    });
    if (!dlog.has(id)) dlog.set(id, k);
    cur = gfMul(cur, primitive, p, n, irredPoly);
  }

  return {
    config,
    multOrder,
    isPrimitive: dlog.size === multOrder && gfEncode(cur, p, n) === 1,
    powers,
    dlog,
  };
}

// ============================================================================
// Pure Mathematical Kernel 3: SO(3) Rodrigues Map, BCH & Symmetric Tensors
// ============================================================================

export function vec3Norm(w) {
  return Math.hypot(w[0], w[1], w[2]);
}

export function hatMap(w) {
  return [
    [0, -w[2], w[1]],
    [w[2], 0, -w[0]],
    [-w[1], w[0], 0],
  ];
}

export function mat3Mul(A, B) {
  const C = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      C[i][j] = A[i][0] * B[0][j] + A[i][1] * B[1][j] + A[i][2] * B[2][j];
    }
  }
  return C;
}

export function mat3VecMul(A, v) {
  return [
    A[0][0] * v[0] + A[0][1] * v[1] + A[0][2] * v[2],
    A[1][0] * v[0] + A[1][1] * v[1] + A[1][2] * v[2],
    A[2][0] * v[0] + A[2][1] * v[1] + A[2][2] * v[2],
  ];
}

export function mat3Transpose(A) {
  return [
    [A[0][0], A[1][0], A[2][0]],
    [A[0][1], A[1][1], A[2][1]],
    [A[0][2], A[1][2], A[2][2]],
  ];
}

export function mat3Sub(A, B) {
  return [
    [A[0][0] - B[0][0], A[0][1] - B[0][1], A[0][2] - B[0][2]],
    [A[1][0] - B[1][0], A[1][1] - B[1][1], A[1][2] - B[1][2]],
    [A[2][0] - B[2][0], A[2][1] - B[2][1], A[2][2] - B[2][2]],
  ];
}

export function mat3FrobeniusNorm(A) {
  let sum = 0;
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      sum += A[i][j] * A[i][j];
    }
  }
  return Math.sqrt(sum);
}

export function mat3Det(A) {
  return (
    A[0][0] * (A[1][1] * A[2][2] - A[1][2] * A[2][1]) -
    A[0][1] * (A[1][0] * A[2][2] - A[1][2] * A[2][0]) +
    A[0][2] * (A[1][0] * A[2][1] - A[1][1] * A[2][0])
  );
}

export function lieBracket(X, Y) {
  return mat3Sub(mat3Mul(X, Y), mat3Mul(Y, X));
}

/**
 * Exact Rodrigues exponential map R(t) = exp(t [omega]_x) in SO(3).
 */
export function rodriguesExp(omega, t = 1) {
  const vx = omega[0] * t;
  const vy = omega[1] * t;
  const vz = omega[2] * t;
  const theta = Math.hypot(vx, vy, vz);
  const W = hatMap([vx, vy, vz]);
  const W2 = mat3Mul(W, W);

  let c1;
  let c2;
  if (theta < 1e-6) {
    const t2 = theta * theta;
    c1 = 1 - t2 / 6 + (t2 * t2) / 120;
    c2 = 0.5 - t2 / 24 + (t2 * t2) / 720;
  } else {
    c1 = Math.sin(theta) / theta;
    c2 = (1 - Math.cos(theta)) / (theta * theta);
  }

  return [
    [1 + c1 * W[0][0] + c2 * W2[0][0], c1 * W[0][1] + c2 * W2[0][1], c1 * W[0][2] + c2 * W2[0][2]],
    [c1 * W[1][0] + c2 * W2[1][0], 1 + c1 * W[1][1] + c2 * W2[1][1], c1 * W[1][2] + c2 * W2[1][2]],
    [c1 * W[2][0] + c2 * W2[2][0], c1 * W[2][1] + c2 * W2[2][1], 1 + c1 * W[2][2] + c2 * W2[2][2]],
  ];
}

/**
 * BCH non-commutativity convergence curve:
 * Compares ||exp(eps X) exp(eps Y) - exp(eps Y) exp(eps X)||_F against eps^2 ||[X, Y]||_F.
 */
export function bchCommutatorCurve(wX, wY, steps = 28, maxEps = 1.25) {
  const X = hatMap(wX);
  const Y = hatMap(wY);
  const bracketNorm = mat3FrobeniusNorm(lieBracket(X, Y));
  const samples = [];
  for (let i = 0; i <= steps; i++) {
    const eps = (i / steps) * maxEps;
    const eX = rodriguesExp(wX, eps);
    const eY = rodriguesExp(wY, eps);
    const diff = mat3Sub(mat3Mul(eX, eY), mat3Mul(eY, eX));
    const groupComm = mat3FrobeniusNorm(diff);
    const bchApprox = eps * eps * bracketNorm;
    samples.push({ eps, groupComm, bchApprox });
  }
  return { bracketNorm, samples };
}

/**
 * 2D symmetric second-order tensor T = diag(lambda1, lambda2) under observer frame rotation theta.
 * T'(theta) = Q(theta)^T T Q(theta).
 */
export function rotateSymmetricTensor2D(lambda1, lambda2, thetaRad) {
  const c = Math.cos(thetaRad);
  const s = Math.sin(thetaRad);
  const T11 = lambda1 * c * c + lambda2 * s * s;
  const T22 = lambda1 * s * s + lambda2 * c * c;
  const T12 = (lambda2 - lambda1) * s * c;
  const trace = T11 + T22;
  const det = T11 * T22 - T12 * T12;
  const mohrCenter = 0.5 * (lambda1 + lambda2);
  const mohrRadius = 0.5 * Math.abs(lambda1 - lambda2);
  return {
    T11,
    T12,
    T22,
    trace,
    det,
    mohrCenter,
    mohrRadius,
    eigenvalues: [lambda1, lambda2],
  };
}

// ============================================================================
// LAB 1: Group Theory & Symmetry (Dihedral Group D_n & Burnside's Lemma)
// ============================================================================

const FORMULA_DN =
  'D_n = \\langle r, s \\mid r^n = s^2 = e,\\; s r = r^{-1} s \\rangle,\\quad |D_n| = [D_n : H]\\cdot |H| = 2n';
const HINT_DN =
  '点击施加旋转 r 或镜面翻转 s，观察正 n 边形刚体对称与右侧凯莱表/左陪集实时高亮；点击「演示 rs ≠ sr」直观验证二面体群的非阿贝尔性。';

const FORMULA_BURNSIDE =
  '|X / C_n| = \\frac{1}{|C_n|}\\sum_{g \\in C_n} |X^g| = \\frac{1}{n}\\sum_{m=0}^{n-1} k^{\\gcd(n,m)}';
const HINT_BURNSIDE =
  '点击左侧正 n 边形任意顶点切换颜色，实时验证轨道-稳定子定理 |𝒪(x)|·|G_x| = n；右侧精确展开每个旋转群元的不动点数 |X^g| 与伯恩赛德轨道计数。';

function mountGroupSymmetryLab(containerEl, hostApi) {
  ensureAlgebraStyles();

  const getCf = () => hostApi?.getCfFlags?.() || {};

  const shell = createLabShell(containerEl, {
    title: '群论与对称实验室 · 二面体群 D_n 与伯恩赛德计数',
    badge: '代数 / 群作用 & 不变量',
    formula: FORMULA_DN,
    hint: HINT_DN,
    stageClass: 'af-sb-stage--lab af-alg-stage',
  });

  const tabBar = document.createElement('div');
  tabBar.className = 'af-sb-tabs';
  tabBar.innerHTML = `
    <button type="button" class="af-sb-tab is-active" data-mode="dn">二面体群 D_n & 凯莱表</button>
    <button type="button" class="af-sb-tab" data-mode="burnside">伯恩赛德染色计数</button>
  `;
  shell.headEl.insertBefore(tabBar, shell.headEl.querySelector('.af-sb-badge'));

  const state = {
    mode: 'dn',
    n: 4,
    // Mode A
    currentEl: dnElement(0, 0, 4),
    lastOp: 'e',
    subgroupType: 'Cn', // 'Cn' or 'S'
    animAngle: 0,
    targetAngle: 0,
    animFlip: 1, // 1 = unflipped, -1 = flipped
    targetFlip: 1,
    demoNonAbelian: false,
    demoPhase: 0,
    // Mode B
    k: 2,
    coloring: [0, 1, 0, 1],
    vertexHits: [],
  };

  function getSubgroupIndices(n, type) {
    if (type === 'Cn') {
      return Array.from({ length: n }, (_, i) => i); // {e, r, ..., r^{n-1}}
    }
    return [0, n]; // {e, s}
  }

  function resetColoring(n, k) {
    state.coloring = Array.from({ length: n }, (_, i) => i % k);
  }

  shell.controlsEl.innerHTML = `
    <div class="af-sb-presets" data-role="n-group">
      ${[3, 4, 5, 6].map((v) => `<button type="button" class="af-sb-btn${v === state.n ? ' is-active' : ''}" data-n="${v}">n = ${v}</button>`).join('')}
    </div>
    <div class="af-sb-presets" data-panel="dn">
      <button type="button" class="af-sb-btn" data-act="rot">施加 r (旋转)</button>
      <button type="button" class="af-sb-btn" data-act="flip">施加 s (翻转)</button>
      <button type="button" class="af-sb-btn" data-act="nonab">演示 rs ≠ sr</button>
      <button type="button" class="af-sb-btn" data-act="reset">重置 e</button>
      <button type="button" class="af-sb-btn is-active" data-sub="Cn">陪集 H=C_n</button>
      <button type="button" class="af-sb-btn" data-sub="S">陪集 H=⟨s⟩</button>
    </div>
    <div class="af-sb-presets" data-panel="burnside" style="display:none">
      <button type="button" class="af-sb-btn is-active" data-k="2">k = 2 色</button>
      <button type="button" class="af-sb-btn" data-k="3">k = 3 色</button>
      <button type="button" class="af-sb-btn" data-act="rand-color">随机染色</button>
    </div>
  `;

  function getVertexColors(pal) {
    return [pal.accent, pal.emerald, pal.amber, pal.crimson, pal.violet, pal.cyan];
  }

  function drawPolygonPanel(ctx, x0, y0, w, h, pal) {
    const compact = w < 270 || h < 230;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, y0, w, h);
    ctx.clip();

    const n = state.n;
    const vColors = getVertexColors(pal);

    ctx.font = `700 ${compact ? 10 : 11}px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink2;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(
      state.demoNonAbelian ? `非阿贝尔验证: rs vs sr (D${subDigit(n)})` : `正 ${n} 边形刚体对称 (${dnLabel(state.currentEl)})`,
      x0 + 10,
      y0 + 7
    );

    const topPad = 30;
    const botPad = 30;
    const availH = Math.max(90, h - topPad - botPad);

    if (state.demoNonAbelian) {
      // Side-by-side comparison of rs and sr
      const halfW = w * 0.5;
      const R = clamp(Math.min(halfW * 0.36, availH * 0.38), 28, 62);
      const cy = y0 + topPad + availH * 0.52;
      const items = [
        { el: dnMultiply(dnElement(1, 0, n), dnElement(0, 1, n), n), title: 'r · s (先翻后转)', cx: x0 + halfW * 0.5, color: pal.accent },
        { el: dnMultiply(dnElement(0, 1, n), dnElement(1, 0, n), n), title: 's · r (先转后翻)', cx: x0 + halfW * 1.5, color: pal.crimson },
      ];

      for (const item of items) {
        const perm = dnVertexAction(item.el, n);
        ctx.font = `700 ${compact ? 9 : 10}px ${FONT_SANS}`;
        ctx.fillStyle = item.color;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(`${item.title} = ${dnLabel(item.el)}`, item.cx, cy - R - 10);

        // Polygon fill & outline
        ctx.beginPath();
        for (let i = 0; i < n; i++) {
          const ang = -Math.PI * 0.5 + (i / n) * TWO_PI;
          const px = item.cx + Math.cos(ang) * R;
          const py = cy + Math.sin(ang) * R;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fillStyle = pal.isDark ? 'rgba(129,140,248,0.08)' : 'rgba(67,56,202,0.05)';
        ctx.fill();
        ctx.strokeStyle = item.color;
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Draw numbered vertices at their mapped slots
        for (let origV = 0; origV < n; origV++) {
          const slot = perm[origV];
          const ang = -Math.PI * 0.5 + (slot / n) * TWO_PI;
          const px = item.cx + Math.cos(ang) * R;
          const py = cy + Math.sin(ang) * R;
          ctx.beginPath();
          ctx.arc(px, py, compact ? 8 : 9.5, 0, TWO_PI);
          ctx.fillStyle = vColors[origV % vColors.length];
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.font = `700 ${compact ? 8.5 : 9.5}px ${FONT_MONO}`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(origV), px, py + 0.5);
        }
      }

      drawPillTag(
        ctx,
        x0 + w * 0.5,
        y0 + h - 14,
        `rs = ${dnLabel(items[0].el)} ≠ ${dnLabel(items[1].el)} = sr`,
        pal.crimsonSoft,
        pal.crimson,
        pal.crimson,
        `700 ${compact ? 9 : 10}px ${FONT_MONO}`
      );
      ctx.restore();
      return;
    }

    const cx = x0 + w * 0.5;
    const cy = y0 + topPad + availH * 0.5;
    const R = clamp(Math.min(w - 54, availH - 18) * 0.44, 42, 92);

    // Reflection axis (vertical through slot 0)
    ctx.save();
    ctx.strokeStyle = pal.amber;
    ctx.lineWidth = 1.1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(cx, cy - R - 16);
    ctx.lineTo(cx, cy + R + 16);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = `600 9px ${FONT_MONO}`;
    ctx.fillStyle = pal.amber;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('轴 s', cx + 4, cy - R - 10);
    ctx.restore();

    // Ghost reference polygon (fixed slots)
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const ang = -Math.PI * 0.5 + (i / n) * TWO_PI;
      const px = cx + Math.cos(ang) * R;
      const py = cy + Math.sin(ang) * R;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Transformed polygon with smooth animAngle & animFlip
    const pts = [];
    for (let origV = 0; origV < n; origV++) {
      const baseAng = (origV / n) * TWO_PI;
      // Local coordinates before flip: (sin(baseAng), -cos(baseAng))
      // Flip across vertical axis multiplies x by animFlip
      const lx = Math.sin(baseAng) * state.animFlip;
      const ly = -Math.cos(baseAng);
      // Then rotate clockwise by animAngle
      const ca = Math.cos(state.animAngle);
      const sa = Math.sin(state.animAngle);
      const rx = lx * ca - ly * sa;
      const ry = lx * sa + ly * ca;
      pts.push({ origV, x: cx + rx * R, y: cy + ry * R });
    }

    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      if (i === 0) ctx.moveTo(pts[i].x, pts[i].y);
      else ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.closePath();
    ctx.fillStyle = state.currentEl.s ? pal.amberSoft : pal.accentSoft;
    ctx.fill();
    ctx.strokeStyle = state.currentEl.s ? pal.amber : pal.accent;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Orientation arrow inside polygon
    const arcR = R * 0.32;
    ctx.beginPath();
    ctx.arc(cx, cy, arcR, -Math.PI * 0.7, Math.PI * 0.5, state.animFlip < 0);
    ctx.strokeStyle = state.currentEl.s ? pal.amber : pal.accent;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Vertices
    for (const p of pts) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, compact ? 9.5 : 11, 0, TWO_PI);
      ctx.fillStyle = vColors[p.origV % vColors.length];
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = pal.bg;
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 ${compact ? 9 : 10}px ${FONT_MONO}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(p.origV), p.x, p.y + 0.5);
    }

    // Bottom status strip
    const ord = dnOrder(state.currentEl, n);
    drawPillTag(
      ctx,
      cx,
      y0 + h - 14,
      `当前 g = ${dnLabel(state.currentEl)}  |  阶 ord(g) = ${ord}  |  ${state.currentEl.s ? '翻转 (det=-1)' : '旋转 (det=+1)'}`,
      pal.bgSubtle,
      pal.axis,
      pal.ink,
      `600 ${compact ? 8.5 : 9.5}px ${FONT_MONO}`
    );

    ctx.restore();
  }

  function drawCayleyPanel(ctx, x0, y0, w, h, pal) {
    const compact = w < 270 || h < 230;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, y0, w, h);
    ctx.clip();

    const n = state.n;
    const cf = getCf();
    const dropInverse = Boolean(cf['drop-inverse']);
    const forceAbelian = Boolean(cf['force-abelian']);
    const cayley = dnCayleyTable(n);
    const subIdx = getSubgroupIndices(n, state.subgroupType);
    const cosetData = dnLeftCosets(n, subIdx);
    const curIdx = dnIndexOf(state.currentEl, n);
    const size = cayley.order; // 2n
    const zeroIdx = size - 1;

    // Build effective multiplication table under counterfactual flags
    const effTable = Array.from({ length: size }, (_, r) =>
      Array.from({ length: size }, (_, c) => {
        if (dropInverse) {
          // Absorbing monoid: last element z absorbs everything & reflection*reflection collapses to z
          if (r === zeroIdx || c === zeroIdx) return zeroIdx;
          if (r >= n && c >= n) return zeroIdx;
        }
        if (forceAbelian) {
          const elR = cayley.elements[r];
          const elC = cayley.elements[c];
          const kAb = posMod(elR.k + elC.k, n);
          const sAb = (elR.s + elC.s) & 1;
          return sAb * n + kAb;
        }
        return cayley.table[r][c];
      })
    );

    // Count Latin-square row/col duplicate collisions when drop-inverse is active
    const dupCells = new Set();
    let collisionCount = 0;
    if (dropInverse) {
      for (let r = 0; r < size; r++) {
        const seen = new Map();
        for (let c = 0; c < size; c++) {
          const v = effTable[r][c];
          if (seen.has(v)) {
            dupCells.add(`${r},${c}`);
            dupCells.add(`${r},${seen.get(v)}`);
            collisionCount += 1;
          } else {
            seen.set(v, c);
          }
        }
      }
    }

    ctx.font = `700 ${compact ? 10 : 11}px ${FONT_SANS}`;
    ctx.fillStyle = dropInverse ? pal.crimson : forceAbelian ? pal.amber : pal.ink2;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(
      dropInverse
        ? `⚠ 逆元关闭 (吸收幺半群): 拉丁方崩塌 · ${collisionCount} 处重复`
        : forceAbelian
          ? `⚠ 强加交换律 (rs=sr): 凯莱表对称坍缩`
          : `D${subDigit(n)} 凯莱表 & 左陪集 (${cosetData.index}×${cosetData.subgroupOrder}=${cosetData.groupOrder})`,
      x0 + 10,
      y0 + 7
    );

    const padL = compact ? 26 : 32;
    const padT = 36;
    const padR = 10;
    const padB = 24;
    const gridW = Math.max(80, w - padL - padR);
    const gridH = Math.max(80, h - padT - padB);
    const cell = Math.min(gridW / size, gridH / size);
    const startX = x0 + padL + (gridW - cell * size) * 0.5;
    const startY = y0 + padT + (gridH - cell * size) * 0.5;

    const cosetPalette = pal.isDark
      ? ['rgba(129,140,248,0.22)', 'rgba(45,212,191,0.22)', 'rgba(245,158,11,0.22)', 'rgba(251,113,133,0.22)', 'rgba(167,139,250,0.22)', 'rgba(56,189,248,0.22)']
      : ['rgba(67,56,202,0.14)', 'rgba(15,118,110,0.14)', 'rgba(180,83,9,0.14)', 'rgba(190,18,60,0.14)', 'rgba(124,58,237,0.14)', 'rgba(3,105,161,0.14)'];

    const headerFont = `600 ${clamp(cell * 0.36, 7.5, 10)}px ${FONT_MONO}`;
    const cellFont = `600 ${clamp(cell * 0.34, 7, 9.5)}px ${FONT_MONO}`;

    // Column & Row headers
    ctx.font = headerFont;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < size; i++) {
      const lbl = dropInverse && i === zeroIdx ? '0*' : cayley.elements[i].label;
      ctx.fillStyle = dropInverse && i === zeroIdx ? pal.crimson : i === curIdx ? pal.accent : pal.ink2;
      ctx.fillText(lbl, startX + (i + 0.5) * cell, startY - 9);
      ctx.fillText(lbl, startX - 13, startY + (i + 0.5) * cell);
    }

    // Cells colored by left coset of product (or crimson duplicate highlights if dropInverse)
    ctx.font = cellFont;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const prodIdx = effTable[r][c];
        const cosetId = cosetData.cosetOf[prodIdx];
        const cxCell = startX + c * cell;
        const cyCell = startY + r * cell;
        const isCurrent = prodIdx === curIdx;
        const isDup = dupCells.has(`${r},${c}`);

        ctx.fillStyle = isDup ? pal.crimsonSoft : cosetPalette[cosetId % cosetPalette.length];
        ctx.fillRect(cxCell + 0.5, cyCell + 0.5, cell - 1, cell - 1);

        if (isDup) {
          ctx.strokeStyle = pal.crimson;
          ctx.lineWidth = 1.2;
          ctx.strokeRect(cxCell + 0.8, cyCell + 0.8, cell - 1.6, cell - 1.6);
        } else if (r === curIdx || c === curIdx) {
          ctx.strokeStyle = pal.isDark ? 'rgba(255,255,255,0.25)' : 'rgba(20,20,22,0.2)';
          ctx.lineWidth = 0.8;
          ctx.strokeRect(cxCell + 0.5, cyCell + 0.5, cell - 1, cell - 1);
        }
        if (isCurrent && !isDup) {
          ctx.strokeStyle = pal.accent;
          ctx.lineWidth = 1.6;
          ctx.strokeRect(cxCell + 1, cyCell + 1, cell - 2, cell - 2);
        }

        if (cell >= 17) {
          const cellLabel = dropInverse && prodIdx === zeroIdx ? '0*' : cayley.elements[prodIdx].label;
          ctx.fillStyle = isDup ? pal.crimson : isCurrent ? pal.accent : pal.ink;
          ctx.fillText(cellLabel, cxCell + cell * 0.5, cyCell + cell * 0.5 + 0.5);
        }
      }
    }

    ctx.font = `600 ${compact ? 8.5 : 9.5}px ${FONT_MONO}`;
    ctx.fillStyle = dropInverse ? pal.crimson : forceAbelian ? pal.amber : pal.ink3;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(
      dropInverse
        ? `消去律崩塌: 0* 无逆元，行/列失去双射性 (非拉丁方)`
        : forceAbelian
          ? `强制交换: rs = sr = r·s，换位子群 [r,s]=e 坍缩为阿贝尔群`
          : `拉格朗日定理: |D${subDigit(n)}|=${cosetData.groupOrder} = [D${subDigit(n)}:H]·|H| = ${cosetData.index}×${cosetData.subgroupOrder}`,
      x0 + w * 0.5,
      y0 + h - 5
    );

    ctx.restore();
  }

  function drawBurnsideLeftPanel(ctx, x0, y0, w, h, pal) {
    const compact = w < 270 || h < 230;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, y0, w, h);
    ctx.clip();

    const n = state.n;
    const palette = [pal.accent, pal.emerald, pal.amber];
    const orbitInfo = coloringOrbitInfo(state.coloring);

    ctx.font = `700 ${compact ? 10 : 11}px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink2;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(`点击顶点切换颜色 (n=${n}, k=${state.k})`, x0 + 10, y0 + 7);

    const cx = x0 + w * 0.5;
    const topPad = 28;
    const botPad = 34;
    const availH = Math.max(90, h - topPad - botPad);
    const cy = y0 + topPad + availH * 0.5;
    const R = clamp(Math.min(w - 56, availH - 18) * 0.44, 40, 86);

    // Polygon edges
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const ang = -Math.PI * 0.5 + (i / n) * TWO_PI;
      const px = cx + Math.cos(ang) * R;
      const py = cy + Math.sin(ang) * R;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = pal.bgSubtle;
    ctx.fill();
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Interactive colored vertices
    state.vertexHits = [];
    const vr = compact ? 12 : 14;
    for (let i = 0; i < n; i++) {
      const ang = -Math.PI * 0.5 + (i / n) * TWO_PI;
      const px = cx + Math.cos(ang) * R;
      const py = cy + Math.sin(ang) * R;
      state.vertexHits.push({ i, x: px, y: py, r: vr + 6 });

      const cIdx = state.coloring[i] % state.k;
      ctx.beginPath();
      ctx.arc(px, py, vr, 0, TWO_PI);
      ctx.fillStyle = palette[cIdx];
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = pal.bg;
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 ${compact ? 9.5 : 10.5}px ${FONT_MONO}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`c${cIdx + 1}`, px, py + 0.5);
    }

    drawPillTag(
      ctx,
      cx,
      y0 + h - 15,
      `轨道 |𝒪|=${orbitInfo.orbitSize}  ×  稳定子 |G_x|=${orbitInfo.stabilizerSize}  =  ${n}`,
      pal.emeraldSoft,
      pal.emerald,
      pal.emerald,
      `700 ${compact ? 8.5 : 9.5}px ${FONT_MONO}`
    );

    ctx.restore();
  }

  function drawBurnsideRightPanel(ctx, x0, y0, w, h, pal) {
    const compact = w < 270 || h < 230;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, y0, w, h);
    ctx.clip();

    const data = burnsideCyclicCount(state.n, state.k);
    ctx.font = `700 ${compact ? 10 : 11}px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink2;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(`C${subDigit(state.n)} 群元不动点 |X^g| 与伯恩赛德平均`, x0 + 10, y0 + 7);

    const padL = 36;
    const padR = 54;
    const padT = 32;
    const padB = 34;
    const listH = Math.max(80, h - padT - padB);
    const rowH = listH / data.fixedCounts.length;
    const barMaxW = Math.max(40, w - padL - padR);
    const maxFixed = data.fixedCounts[0].fixed; // k^n

    for (let i = 0; i < data.fixedCounts.length; i++) {
      const item = data.fixedCounts[i];
      const ry = y0 + padT + i * rowH;
      const midY = ry + rowH * 0.5;
      const barH = Math.min(18, rowH * 0.58);
      const frac = Math.log(item.fixed + 1) / Math.log(maxFixed + 1);
      const bw = Math.max(6, frac * barMaxW);

      ctx.font = `700 ${compact ? 9 : 10}px ${FONT_MONO}`;
      ctx.fillStyle = pal.ink;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(item.label, x0 + padL - 6, midY);

      drawRoundedRect(ctx, x0 + padL, midY - barH * 0.5, bw, barH, 4);
      ctx.fillStyle = i === 0 ? pal.accent : pal.emerald;
      ctx.globalAlpha = 0.85;
      ctx.fill();
      ctx.globalAlpha = 1;

      ctx.font = `600 ${compact ? 8.5 : 9.5}px ${FONT_MONO}`;
      ctx.fillStyle = pal.ink2;
      ctx.textAlign = 'left';
      ctx.fillText(`${state.k}${supDigit(item.cycles)}=${item.fixed}`, x0 + padL + bw + 6, midY);
    }

    drawPillTag(
      ctx,
      x0 + w * 0.5,
      y0 + h - 15,
      `|X/C${subDigit(state.n)}| = ${data.sumFixed} / ${data.n} = ${data.orbits} 个等价染色类`,
      pal.accentSoft,
      pal.accent,
      pal.accent,
      `700 ${compact ? 9 : 10}px ${FONT_MONO}`
    );

    ctx.restore();
  }

  function updateMetrics() {
    if (state.mode === 'dn') {
      const subIdx = getSubgroupIndices(state.n, state.subgroupType);
      const cosets = dnLeftCosets(state.n, subIdx);
      shell.metricsEl.innerHTML = `
        <span class="af-sb-metric af-sb-metric--accent">群阶 |D_${state.n}|<strong>${2 * state.n}</strong></span>
        <span class="af-sb-metric af-sb-metric--emerald">当前群元<strong>${dnLabel(state.currentEl)}</strong></span>
        <span class="af-sb-metric af-sb-metric--amber">陪集指数 [G:H]<strong>${cosets.index}</strong></span>
        <span class="af-sb-metric">子群阶 |H|<strong>${cosets.subgroupOrder}</strong></span>
      `;
    } else {
      const b = burnsideCyclicCount(state.n, state.k);
      const oi = coloringOrbitInfo(state.coloring);
      shell.metricsEl.innerHTML = `
        <span class="af-sb-metric af-sb-metric--accent">等价染色类 |X/C_${state.n}|<strong>${b.orbits}</strong></span>
        <span class="af-sb-metric">总染色数 k^n<strong>${Math.pow(state.k, state.n)}</strong></span>
        <span class="af-sb-metric af-sb-metric--emerald">当前轨道 |𝒪|<strong>${oi.orbitSize}</strong></span>
        <span class="af-sb-metric af-sb-metric--amber">稳定子 |G_x|<strong>${oi.stabilizerSize}</strong></span>
      `;
    }
  }

  function redraw() {
    const { ctx, width, height } = setupCanvasContext(shell.canvas);
    const pal = readThemePalette();
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, width, height);

    const sideBySide = width >= 540;
    if (sideBySide) {
      const leftW = Math.round(width * 0.46);
      const rightW = width - leftW;
      if (state.mode === 'dn') {
        drawPolygonPanel(ctx, 0, 0, leftW, height, pal);
        drawCayleyPanel(ctx, leftW, 0, rightW, height, pal);
      } else {
        drawBurnsideLeftPanel(ctx, 0, 0, leftW, height, pal);
        drawBurnsideRightPanel(ctx, leftW, 0, rightW, height, pal);
      }
      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(leftW + 0.5, 8);
      ctx.lineTo(leftW + 0.5, height - 8);
      ctx.stroke();
    } else {
      const topH = Math.round(height * 0.48);
      const botH = height - topH;
      if (state.mode === 'dn') {
        drawPolygonPanel(ctx, 0, 0, width, topH, pal);
        drawCayleyPanel(ctx, 0, topH, width, botH, pal);
      } else {
        drawBurnsideLeftPanel(ctx, 0, 0, width, topH, pal);
        drawBurnsideRightPanel(ctx, 0, topH, width, botH, pal);
      }
      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(8, topH + 0.5);
      ctx.lineTo(width - 8, topH + 0.5);
      ctx.stroke();
    }
    updateMetrics();
  }

  function syncTargetTransform() {
    state.targetAngle = (state.currentEl.k / state.n) * TWO_PI;
    state.targetFlip = state.currentEl.s ? -1 : 1;
  }

  function switchMode(newMode) {
    state.mode = newMode;
    tabBar.querySelectorAll('.af-sb-tab').forEach((b) => b.classList.toggle('is-active', b.dataset.mode === newMode));
    shell.controlsEl.querySelectorAll('[data-panel]').forEach((el) => {
      el.style.display = el.dataset.panel === newMode ? '' : 'none';
    });
    shell.setFormula(newMode === 'dn' ? FORMULA_DN : FORMULA_BURNSIDE);
    shell.setHint(newMode === 'dn' ? HINT_DN : HINT_BURNSIDE);
    redraw();
  }

  tabBar.addEventListener('click', (ev) => {
    const btn = ev.target.closest('.af-sb-tab');
    if (btn && btn.dataset.mode) switchMode(btn.dataset.mode);
  });

  shell.controlsEl.addEventListener('click', (ev) => {
    const btn = ev.target.closest('button');
    if (!btn) return;
    if (btn.dataset.n) {
      state.n = Number(btn.dataset.n);
      state.currentEl = dnElement(0, 0, state.n);
      state.animAngle = 0;
      state.targetAngle = 0;
      state.animFlip = 1;
      state.targetFlip = 1;
      state.demoNonAbelian = false;
      resetColoring(state.n, state.k);
      shell.controlsEl.querySelectorAll('[data-n]').forEach((b) => b.classList.toggle('is-active', Number(b.dataset.n) === state.n));
      redraw();
    } else if (btn.dataset.act === 'rot') {
      state.demoNonAbelian = false;
      state.currentEl = dnMultiply(dnElement(1, 0, state.n), state.currentEl, state.n);
      state.targetAngle += TWO_PI / state.n;
      redraw();
    } else if (btn.dataset.act === 'flip') {
      state.demoNonAbelian = false;
      state.currentEl = dnMultiply(dnElement(0, 1, state.n), state.currentEl, state.n);
      state.targetAngle = -state.targetAngle;
      state.targetFlip = -state.targetFlip;
      redraw();
    } else if (btn.dataset.act === 'nonab') {
      state.demoNonAbelian = !state.demoNonAbelian;
      btn.classList.toggle('is-on', state.demoNonAbelian);
      redraw();
    } else if (btn.dataset.act === 'reset') {
      state.demoNonAbelian = false;
      state.currentEl = dnElement(0, 0, state.n);
      syncTargetTransform();
      redraw();
    } else if (btn.dataset.sub) {
      state.subgroupType = btn.dataset.sub;
      shell.controlsEl.querySelectorAll('[data-sub]').forEach((b) => b.classList.toggle('is-active', b.dataset.sub === state.subgroupType));
      redraw();
    } else if (btn.dataset.k) {
      state.k = Number(btn.dataset.k);
      resetColoring(state.n, state.k);
      shell.controlsEl.querySelectorAll('[data-k]').forEach((b) => b.classList.toggle('is-active', Number(b.dataset.k) === state.k));
      redraw();
    } else if (btn.dataset.act === 'rand-color') {
      state.coloring = Array.from({ length: state.n }, () => Math.floor(Math.random() * state.k));
      redraw();
    }
  });

  const onPointerDown = (ev) => {
    if (state.mode !== 'burnside') return;
    const rect = shell.canvas.getBoundingClientRect();
    const x = ev.clientX - rect.left;
    const y = ev.clientY - rect.top;
    for (const hit of state.vertexHits) {
      if (Math.hypot(x - hit.x, y - hit.y) <= hit.r) {
        state.coloring[hit.i] = (state.coloring[hit.i] + 1) % state.k;
        redraw();
        return;
      }
    }
  };

  shell.canvas.addEventListener('pointerdown', onPointerDown);

  let rafId = 0;
  let disposed = false;
  function tick() {
    if (disposed) return;
    const da = state.targetAngle - state.animAngle;
    const df = state.targetFlip - state.animFlip;
    if (Math.abs(da) > 0.002 || Math.abs(df) > 0.002) {
      state.animAngle += da * 0.16;
      state.animFlip += df * 0.18;
      if (Math.abs(da) <= 0.002) state.animAngle = state.targetAngle;
      if (Math.abs(df) <= 0.002) state.animFlip = state.targetFlip;
      redraw();
    }
    rafId = window.requestAnimationFrame(tick);
  }

  const unbindCf = hostApi?.onCfChange?.(() => {
    if (state.mode !== 'dn') {
      state.mode = 'dn';
      tabBar.querySelectorAll('.af-sb-tab').forEach((b) => b.classList.toggle('is-active', b.dataset.mode === 'dn'));
    }
    redraw();
  });
  const unbindObservers = bindThemeAndResize(containerEl, redraw);
  redraw();
  rafId = window.requestAnimationFrame(tick);

  return () => {
    disposed = true;
    if (rafId) window.cancelAnimationFrame(rafId);
    shell.canvas.removeEventListener('pointerdown', onPointerDown);
    if (typeof unbindCf === 'function') unbindCf();
    unbindObservers();
  };
}

// ============================================================================
// LAB 2: Galois Theory & Finite Fields F_{p^n}
// ============================================================================

const FORMULA_GALOIS =
  'S_3 \\triangleright A_3 \\triangleright \\{e\\},\\quad S_4 \\triangleright A_4 \\triangleright V_4 \\triangleright \\{e\\},\\quad S_5 \\triangleright A_5 \\;(\\text{非阿贝尔单群})';
const HINT_GALOIS =
  '在左侧复平面依次点击任意两个多项式根施加对换，观察置换奇偶性 sgn(σ) 与右侧正规子群可解塔的实时落点；对比 3/4 次可解与 5 次 A₅ 单群阻断。';

const FORMULA_GF =
  '\\mathbb{F}_{p^n} \\cong \\mathbb{F}_p[x]/(p(x)),\\quad \\mathbb{F}_q^\\times = \\langle g \\rangle \\cong \\mathbb{Z}/(q-1)\\mathbb{Z}';
const HINT_GF =
  '切换有限域 𝔽_{p^n} 并拖动域元 α, β，观察右侧商环精确加乘求逆运算，以及左侧本原元循环盘上乘法 α·β = g^{a+b} 化为圆周指数加法的同构结构。';

function mountGaloisFieldsLab(containerEl) {
  ensureAlgebraStyles();

  const shell = createLabShell(containerEl, {
    title: '伽罗瓦与有限域实验室 · 可解塔与 F_{p^n} 循环群',
    badge: '域论 / 伽罗瓦 & 有限域',
    formula: FORMULA_GALOIS,
    hint: HINT_GALOIS,
    stageClass: 'af-sb-stage--lab af-alg-stage',
  });

  const tabBar = document.createElement('div');
  tabBar.className = 'af-sb-tabs';
  tabBar.innerHTML = `
    <button type="button" class="af-sb-tab is-active" data-mode="galois">多项式根置换与可解塔</button>
    <button type="button" class="af-sb-tab" data-mode="gf">有限域 𝔽_{p^n} 循环盘</button>
  `;
  shell.headEl.insertBefore(tabBar, shell.headEl.querySelector('.af-sb-badge'));

  const state = {
    mode: 'galois',
    // Mode A
    degree: 5,
    perm: [1, 2, 0, 3, 4], // a 3-cycle in A_5
    selectedRoot: -1,
    rootHits: [],
    // Mode B
    fieldId: 'gf8',
    alphaId: 2, // x
    betaId: 3,  // x+1
  };

  let cachedGroup = gfCyclicGroup(FINITE_FIELD_CONFIGS[state.fieldId]);

  shell.controlsEl.innerHTML = `
    <div class="af-sb-presets" data-panel="galois">
      <button type="button" class="af-sb-btn" data-deg="3">3次 S₃ (可解)</button>
      <button type="button" class="af-sb-btn" data-deg="4">4次 S₄ (可解)</button>
      <button type="button" class="af-sb-btn is-active" data-deg="5">5次 S₅ (不可解)</button>
      <button type="button" class="af-sb-btn" data-act="swap12">对换 (1 2)</button>
      <button type="button" class="af-sb-btn" data-act="rand-perm">随机置换</button>
      <button type="button" class="af-sb-btn" data-act="id-perm">重置 e</button>
    </div>
    <div class="af-sb-presets" data-panel="gf" style="display:none">
      ${Object.values(FINITE_FIELD_CONFIGS).map(
        (cfg) => `<button type="button" class="af-sb-btn${cfg.id === state.fieldId ? ' is-active' : ''}" data-gf="${cfg.id}">${cfg.label}</button>`
      ).join('')}
    </div>
    <div class="af-sb-ctrl" data-panel="gf" style="display:none">
      <label for="af-gf-a">域元 α</label>
      <input id="af-gf-a" type="range" min="1" max="7" step="1" value="${state.alphaId}" />
      <span class="af-sb-val" data-val="gf-a">x</span>
    </div>
    <div class="af-sb-ctrl" data-panel="gf" style="display:none">
      <label for="af-gf-b">域元 β</label>
      <input id="af-gf-b" type="range" min="1" max="7" step="1" value="${state.betaId}" />
      <span class="af-sb-val" data-val="gf-b">x+1</span>
    </div>
  `;

  const aSlider = shell.controlsEl.querySelector('#af-gf-a');
  const bSlider = shell.controlsEl.querySelector('#af-gf-b');
  const aValEl = shell.controlsEl.querySelector('[data-val="gf-a"]');
  const bValEl = shell.controlsEl.querySelector('[data-val="gf-b"]');

  function syncGfSliders() {
    const cfg = FINITE_FIELD_CONFIGS[state.fieldId];
    const maxId = cfg.q - 1;
    aSlider.max = String(maxId);
    bSlider.max = String(maxId);
    state.alphaId = clamp(state.alphaId, 1, maxId);
    state.betaId = clamp(state.betaId, 1, maxId);
    aSlider.value = String(state.alphaId);
    bSlider.value = String(state.betaId);
    aValEl.textContent = gfFormatPoly(gfDecode(state.alphaId, cfg.p, cfg.n));
    bValEl.textContent = gfFormatPoly(gfDecode(state.betaId, cfg.p, cfg.n));
  }
  syncGfSliders();

  function drawComplexRootsPanel(ctx, x0, y0, w, h, pal) {
    const compact = w < 270 || h < 230;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, y0, w, h);
    ctx.clip();

    const deg = state.degree;
    const analysis = permAnalyze(state.perm);

    ctx.font = `700 ${compact ? 10 : 11}px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink2;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(`复平面多项式根 (点击两根对换)`, x0 + 10, y0 + 7);

    const cx = x0 + w * 0.5;
    const topPad = 28;
    const botPad = 34;
    const availH = Math.max(90, h - topPad - botPad);
    const cy = y0 + topPad + availH * 0.5;
    const R = clamp(Math.min(w - 60, availH - 22) * 0.43, 40, 86);

    // Complex plane axes & unit circle
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x0 + 14, cy);
    ctx.lineTo(x0 + w - 14, cy);
    ctx.moveTo(cx, y0 + topPad);
    ctx.lineTo(cx, y0 + h - botPad);
    ctx.stroke();

    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1.1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, TWO_PI);
    ctx.stroke();
    ctx.setLineDash([]);

    const rootPts = [];
    for (let i = 0; i < deg; i++) {
      const ang = -Math.PI * 0.5 + (i / deg) * TWO_PI;
      rootPts.push({ i, x: cx + Math.cos(ang) * R, y: cy + Math.sin(ang) * R });
    }

    // Draw permutation directed curved arrows i -> perm[i]
    for (let i = 0; i < deg; i++) {
      const j = state.perm[i];
      if (i === j) continue;
      const p0 = rootPts[i];
      const p1 = rootPts[j];
      const mx = (p0.x + p1.x) * 0.5;
      const my = (p0.y + p1.y) * 0.5;
      const dx = p1.x - p0.x;
      const dy = p1.y - p0.y;
      const dist = Math.hypot(dx, dy) || 1;
      const bend = Math.min(26, dist * 0.22);
      const cpx = mx - (dy / dist) * bend;
      const cpy = my + (dx / dist) * bend;

      ctx.strokeStyle = analysis.isEven ? pal.emerald : pal.crimson;
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.quadraticCurveTo(cpx, cpy, p1.x, p1.y);
      ctx.stroke();

      // Arrowhead near target (t = 0.82)
      const t = 0.82;
      const u = 1 - t;
      const ax = u * u * p0.x + 2 * u * t * cpx + t * t * p1.x;
      const ay = u * u * p0.y + 2 * u * t * cpy + t * t * p1.y;
      const tx = 2 * u * (cpx - p0.x) + 2 * t * (p1.x - cpx);
      const ty = 2 * u * (cpy - p0.y) + 2 * t * (p1.y - cpy);
      drawArrowHead(ctx, ax, ay, Math.atan2(ty, tx), 7, analysis.isEven ? pal.emerald : pal.crimson);
    }

    // Root nodes
    state.rootHits = [];
    const vr = compact ? 11 : 12.5;
    for (const rp of rootPts) {
      const isSel = rp.i === state.selectedRoot;
      state.rootHits.push({ i: rp.i, x: rp.x, y: rp.y, r: vr + 7 });

      if (isSel) {
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, vr + 4, 0, TWO_PI);
        ctx.fillStyle = pal.amberSoft;
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, vr, 0, TWO_PI);
      ctx.fillStyle = isSel ? pal.amber : pal.accent;
      ctx.fill();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = pal.bg;
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 ${compact ? 9 : 10}px ${FONT_MONO}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`α${subDigit(rp.i + 1)}`, rp.x, rp.y + 0.5);
    }

    drawPillTag(
      ctx,
      cx,
      y0 + h - 14,
      `σ = ${analysis.cycleNotation}  |  sgn = ${analysis.isEven ? '+1 (偶)' : '−1 (奇)'}  |  阶=${analysis.order}`,
      analysis.isEven ? pal.emeraldSoft : pal.crimsonSoft,
      analysis.isEven ? pal.emerald : pal.crimson,
      analysis.isEven ? pal.emerald : pal.crimson,
      `700 ${compact ? 8.5 : 9.5}px ${FONT_MONO}`
    );

    ctx.restore();
  }

  function drawSolvableTowerPanel(ctx, x0, y0, w, h, pal) {
    const compact = w < 270 || h < 230;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, y0, w, h);
    ctx.clip();

    const tower = GALOIS_TOWERS[state.degree];
    const analysis = permAnalyze(state.perm);

    ctx.font = `700 ${compact ? 10 : 11}px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink2;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(`正规子群可解塔 (${tower.solvable ? '可根式求解' : '不可根式求解'})`, x0 + 10, y0 + 7);

    const chain = tower.chain;
    const count = chain.length;
    const padT = 30;
    const padB = 34;
    const usableH = Math.max(100, h - padT - padB);
    const stepH = usableH / count;
    const boxW = clamp(w * 0.44, 96, 152);
    const boxH = Math.min(34, stepH * 0.56);
    const boxX = x0 + (compact ? 14 : 20);

    for (let i = 0; i < count; i++) {
      const node = chain[i];
      const cy = y0 + padT + (i + 0.5) * stepH;
      const by = cy - boxH * 0.5;
      const isActive = node.id === analysis.deepestSubgroup;

      drawRoundedRect(ctx, boxX, by, boxW, boxH, 7);
      ctx.fillStyle = isActive ? pal.accentSoft : pal.bgSubtle;
      ctx.fill();
      ctx.strokeStyle = isActive ? pal.accent : (!node.abelian ? pal.crimson : pal.axis);
      ctx.lineWidth = isActive ? 2 : 1.2;
      ctx.stroke();

      ctx.font = `700 ${compact ? 9.5 : 10.5}px ${FONT_MONO}`;
      ctx.fillStyle = isActive ? pal.accent : pal.ink;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${node.label} (|G|=${node.order})`, boxX + 8, cy);

      if (isActive) {
        ctx.font = `700 8.5px ${FONT_MONO}`;
        ctx.fillStyle = pal.accent;
        ctx.textAlign = 'right';
        ctx.fillText('← σ', boxX + boxW - 7, cy);
      }

      // Quotient arrow & badge to next subgroup
      if (i < count - 1) {
        const nextCy = y0 + padT + (i + 1.5) * stepH;
        const arrowX = boxX + boxW * 0.5;
        const yStart = by + boxH + 2;
        const yEnd = nextCy - boxH * 0.5 - 2;

        ctx.strokeStyle = node.abelian ? pal.emerald : pal.crimson;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(arrowX, yStart);
        ctx.lineTo(arrowX, yEnd);
        ctx.stroke();
        drawArrowHead(ctx, arrowX, yEnd, Math.PI * 0.5, 6, node.abelian ? pal.emerald : pal.crimson);

        // Right-side quotient status tag
        const qX = boxX + boxW + 10;
        const qMidY = (yStart + yEnd) * 0.5;
        const qW = Math.max(70, x0 + w - qX - 10);
        const qH = 22;
        drawRoundedRect(ctx, qX, qMidY - qH * 0.5, qW, qH, 5);
        ctx.fillStyle = node.abelian ? pal.emeraldSoft : pal.crimsonSoft;
        ctx.fill();
        ctx.strokeStyle = node.abelian ? pal.emerald : pal.crimson;
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.font = `700 ${compact ? 8.5 : 9.2}px ${FONT_SANS}`;
        ctx.fillStyle = node.abelian ? pal.emerald : pal.crimson;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(
          node.abelian ? `商群 ${node.quotient} · 阿贝尔 ✓` : `商群 ${node.quotient} · 不可拆 ✗`,
          qX + qW * 0.5,
          qMidY + 0.5
        );
      }
    }

    drawPillTag(
      ctx,
      x0 + w * 0.5,
      y0 + h - 14,
      tower.solvable ? '可解群 ⇒ 存在根式求根公式' : 'A₅ 非阿贝尔单群 ⇒ 五次方程无根式解',
      tower.solvable ? pal.emeraldSoft : pal.crimsonSoft,
      tower.solvable ? pal.emerald : pal.crimson,
      tower.solvable ? pal.emerald : pal.crimson,
      `700 ${compact ? 8.5 : 9.5}px ${FONT_SANS}`
    );

    ctx.restore();
  }

  function drawGfWheelPanel(ctx, x0, y0, w, h, pal) {
    const compact = w < 270 || h < 230;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, y0, w, h);
    ctx.clip();

    const cfg = FINITE_FIELD_CONFIGS[state.fieldId];
    const group = cachedGroup;
    const M = group.multOrder; // q - 1

    const aCoeffs = gfDecode(state.alphaId, cfg.p, cfg.n);
    const bCoeffs = gfDecode(state.betaId, cfg.p, cfg.n);
    const prodCoeffs = gfMul(aCoeffs, bCoeffs, cfg.p, cfg.n, cfg.irredPoly);
    const prodId = gfEncode(prodCoeffs, cfg.p, cfg.n);

    const aExp = group.dlog.get(state.alphaId) ?? 0;
    const bExp = group.dlog.get(state.betaId) ?? 0;
    const pExp = group.dlog.get(prodId) ?? 0;

    ctx.font = `700 ${compact ? 10 : 11}px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink2;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(`乘法循环群 𝔽_${cfg.q}× ≅ ℤ/${M}ℤ (本原元 g=x)`, x0 + 10, y0 + 7);

    const cx = x0 + w * 0.5;
    const topPad = 28;
    const botPad = 32;
    const availH = Math.max(90, h - topPad - botPad);
    const cy = y0 + topPad + availH * 0.5;
    const R = clamp(Math.min(w - 58, availH - 22) * 0.43, 40, 86);

    // Base ring
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, TWO_PI);
    ctx.stroke();

    const posOf = (exp) => {
      const ang = -Math.PI * 0.5 + (exp / M) * TWO_PI;
      return { x: cx + Math.cos(ang) * R, y: cy + Math.sin(ang) * R, ang };
    };

    // Arc from g^a to g^{a+b} illustrating multiplicative step = additive angle
    const angA = -Math.PI * 0.5 + (aExp / M) * TWO_PI;
    const angSpan = (bExp / M) * TWO_PI;
    if (bExp > 0) {
      ctx.strokeStyle = pal.emerald;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(cx, cy, R - 7, angA, angA + angSpan);
      ctx.stroke();
      const endAng = angA + angSpan;
      drawArrowHead(
        ctx,
        cx + Math.cos(endAng) * (R - 7),
        cy + Math.sin(endAng) * (R - 7),
        endAng + Math.PI * 0.5,
        7,
        pal.emerald
      );
    }

    // Chords from center to alpha, beta, alpha*beta
    const drawRay = (exp, color, dashed) => {
      const pt = posOf(exp);
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.4;
      if (dashed) ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
      ctx.restore();
    };
    drawRay(aExp, pal.accent, false);
    drawRay(bExp, pal.amber, true);
    drawRay(pExp, pal.emerald, false);

    // Nodes for g^0 .. g^{M-1}
    for (let k = 0; k < M; k++) {
      const pt = posOf(k);
      const isA = k === aExp;
      const isB = k === bExp;
      const isP = k === pExp;
      const rNode = isP ? 6.2 : isA || isB ? 5.2 : 3.4;

      ctx.beginPath();
      ctx.arc(pt.x, pt.y, rNode, 0, TWO_PI);
      ctx.fillStyle = isP ? pal.emerald : isA ? pal.accent : isB ? pal.amber : pal.ink3;
      ctx.fill();
      if (isP || isA || isB) {
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = pal.bg;
        ctx.stroke();
      }

      if (M <= 8 || isP || isA || isB || k % 3 === 0) {
        const lPt = { x: cx + Math.cos(pt.ang) * (R + 15), y: cy + Math.sin(pt.ang) * (R + 14) };
        ctx.font = `600 ${M > 10 ? 7.5 : 8.5}px ${FONT_MONO}`;
        ctx.fillStyle = isP ? pal.emerald : isA ? pal.accent : isB ? pal.amber : pal.ink3;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`g${supDigit(k)}`, lPt.x, lPt.y);
      }
    }

    // Zero badge at center
    ctx.beginPath();
    ctx.arc(cx, cy, 10, 0, TWO_PI);
    ctx.fillStyle = pal.bgSubtle;
    ctx.fill();
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.font = `700 9px ${FONT_MONO}`;
    ctx.fillStyle = pal.ink2;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('0', cx, cy + 0.5);

    drawPillTag(
      ctx,
      cx,
      y0 + h - 14,
      `α=g${supDigit(aExp)}, β=g${supDigit(bExp)} ⇒ α·β = g${supDigit(pExp)} (mod ${M})`,
      pal.emeraldSoft,
      pal.emerald,
      pal.emerald,
      `700 ${compact ? 8.5 : 9.5}px ${FONT_MONO}`
    );

    ctx.restore();
  }

  function drawGfArithmeticPanel(ctx, x0, y0, w, h, pal) {
    const compact = w < 270 || h < 230;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, y0, w, h);
    ctx.clip();

    const cfg = FINITE_FIELD_CONFIGS[state.fieldId];
    const aCoeffs = gfDecode(state.alphaId, cfg.p, cfg.n);
    const bCoeffs = gfDecode(state.betaId, cfg.p, cfg.n);
    const sumCoeffs = gfAdd(aCoeffs, bCoeffs, cfg.p, cfg.n);
    const prodCoeffs = gfMul(aCoeffs, bCoeffs, cfg.p, cfg.n, cfg.irredPoly);
    const invCoeffs = gfInverse(aCoeffs, cfg.p, cfg.n, cfg.irredPoly);
    const checkOne = invCoeffs ? gfMul(aCoeffs, invCoeffs, cfg.p, cfg.n, cfg.irredPoly) : null;

    ctx.font = `700 ${compact ? 10 : 11}px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink2;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(`商环算术 𝔽_${cfg.p}[x] / (${cfg.irredText})`, x0 + 10, y0 + 7);

    const rows = [
      { label: '不可约模 p(x)', val: cfg.irredText, color: pal.ink2, bg: pal.bgSubtle },
      { label: '域元 α(x)', val: gfFormatPoly(aCoeffs), color: pal.accent, bg: pal.accentSoft },
      { label: '域元 β(x)', val: gfFormatPoly(bCoeffs), color: pal.amber, bg: pal.amberSoft },
      { label: '加法 α + β', val: gfFormatPoly(sumCoeffs), color: pal.ink, bg: pal.bgSubtle },
      { label: '乘法 α · β mod p(x)', val: gfFormatPoly(prodCoeffs), color: pal.emerald, bg: pal.emeraldSoft },
      {
        label: '乘法逆 α⁻¹',
        val: invCoeffs ? `${gfFormatPoly(invCoeffs)}  (α·α⁻¹=${gfFormatPoly(checkOne)})` : '不存在',
        color: pal.violet,
        bg: pal.bgSubtle,
      },
    ];

    const padT = 32;
    const padB = 12;
    const rowH = Math.min(36, (h - padT - padB) / rows.length);
    const boxX = x0 + 10;
    const boxW = w - 20;

    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const ry = y0 + padT + i * rowH;
      drawRoundedRect(ctx, boxX, ry + 2, boxW, rowH - 5, 6);
      ctx.fillStyle = r.bg;
      ctx.fill();

      ctx.font = `600 ${compact ? 8.5 : 9.5}px ${FONT_SANS}`;
      ctx.fillStyle = pal.ink2;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(r.label, boxX + 8, ry + rowH * 0.5);

      ctx.font = `700 ${compact ? 9 : 10}px ${FONT_MONO}`;
      ctx.fillStyle = r.color;
      ctx.textAlign = 'right';
      ctx.fillText(r.val, boxX + boxW - 8, ry + rowH * 0.5);
    }

    ctx.restore();
  }

  function updateMetrics() {
    if (state.mode === 'galois') {
      const tower = GALOIS_TOWERS[state.degree];
      const an = permAnalyze(state.perm);
      shell.metricsEl.innerHTML = `
        <span class="af-sb-metric af-sb-metric--accent">当前置换 σ<strong>${an.cycleNotation}</strong></span>
        <span class="af-sb-metric ${an.isEven ? 'af-sb-metric--emerald' : 'af-sb-metric--crimson'}">奇偶性<strong>${an.isEven ? '偶 (+1)' : '奇 (−1)'}</strong></span>
        <span class="af-sb-metric">最深子群<strong>${an.deepestSubgroup}</strong></span>
        <span class="af-sb-metric ${tower.solvable ? 'af-sb-metric--emerald' : 'af-sb-metric--crimson'}">根式可解<strong>${tower.solvable ? '是' : '否 (A₅单群)'}</strong></span>
      `;
    } else {
      const cfg = FINITE_FIELD_CONFIGS[state.fieldId];
      const aC = gfDecode(state.alphaId, cfg.p, cfg.n);
      const bC = gfDecode(state.betaId, cfg.p, cfg.n);
      const pC = gfMul(aC, bC, cfg.p, cfg.n, cfg.irredPoly);
      const invC = gfInverse(aC, cfg.p, cfg.n, cfg.irredPoly);
      shell.metricsEl.innerHTML = `
        <span class="af-sb-metric af-sb-metric--accent">有限域阶 q<strong>${cfg.q} = ${cfg.p}^${cfg.n}</strong></span>
        <span class="af-sb-metric af-sb-metric--emerald">α·β<strong>${gfFormatPoly(pC)}</strong></span>
        <span class="af-sb-metric af-sb-metric--amber">α⁻¹<strong>${invC ? gfFormatPoly(invC) : '—'}</strong></span>
        <span class="af-sb-metric">乘法群阶<strong>${cfg.q - 1}</strong></span>
      `;
    }
  }

  function redraw() {
    const { ctx, width, height } = setupCanvasContext(shell.canvas);
    const pal = readThemePalette();
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, width, height);

    const sideBySide = width >= 540;
    if (sideBySide) {
      const leftW = Math.round(width * 0.48);
      const rightW = width - leftW;
      if (state.mode === 'galois') {
        drawComplexRootsPanel(ctx, 0, 0, leftW, height, pal);
        drawSolvableTowerPanel(ctx, leftW, 0, rightW, height, pal);
      } else {
        drawGfWheelPanel(ctx, 0, 0, leftW, height, pal);
        drawGfArithmeticPanel(ctx, leftW, 0, rightW, height, pal);
      }
      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(leftW + 0.5, 8);
      ctx.lineTo(leftW + 0.5, height - 8);
      ctx.stroke();
    } else {
      const topH = Math.round(height * 0.48);
      const botH = height - topH;
      if (state.mode === 'galois') {
        drawComplexRootsPanel(ctx, 0, 0, width, topH, pal);
        drawSolvableTowerPanel(ctx, 0, topH, width, botH, pal);
      } else {
        drawGfWheelPanel(ctx, 0, 0, width, topH, pal);
        drawGfArithmeticPanel(ctx, 0, topH, width, botH, pal);
      }
      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(8, topH + 0.5);
      ctx.lineTo(width - 8, topH + 0.5);
      ctx.stroke();
    }
    updateMetrics();
  }

  function switchMode(newMode) {
    state.mode = newMode;
    tabBar.querySelectorAll('.af-sb-tab').forEach((b) => b.classList.toggle('is-active', b.dataset.mode === newMode));
    shell.controlsEl.querySelectorAll('[data-panel]').forEach((el) => {
      el.style.display = el.dataset.panel === newMode ? '' : 'none';
    });
    shell.setFormula(newMode === 'galois' ? FORMULA_GALOIS : FORMULA_GF);
    shell.setHint(newMode === 'galois' ? HINT_GALOIS : HINT_GF);
    redraw();
  }

  tabBar.addEventListener('click', (ev) => {
    const btn = ev.target.closest('.af-sb-tab');
    if (btn && btn.dataset.mode) switchMode(btn.dataset.mode);
  });

  shell.controlsEl.addEventListener('click', (ev) => {
    const btn = ev.target.closest('button');
    if (!btn) return;
    if (btn.dataset.deg) {
      state.degree = Number(btn.dataset.deg);
      state.perm = Array.from({ length: state.degree }, (_, i) => i);
      if (state.degree >= 3) {
        // Start with a non-trivial 3-cycle
        state.perm[0] = 1;
        state.perm[1] = 2;
        state.perm[2] = 0;
      }
      state.selectedRoot = -1;
      shell.controlsEl.querySelectorAll('[data-deg]').forEach((b) => b.classList.toggle('is-active', Number(b.dataset.deg) === state.degree));
      redraw();
    } else if (btn.dataset.act === 'swap12') {
      const tmp = state.perm[0];
      state.perm[0] = state.perm[1];
      state.perm[1] = tmp;
      redraw();
    } else if (btn.dataset.act === 'rand-perm') {
      const arr = Array.from({ length: state.degree }, (_, i) => i);
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      state.perm = arr;
      state.selectedRoot = -1;
      redraw();
    } else if (btn.dataset.act === 'id-perm') {
      state.perm = Array.from({ length: state.degree }, (_, i) => i);
      state.selectedRoot = -1;
      redraw();
    } else if (btn.dataset.gf) {
      state.fieldId = btn.dataset.gf;
      cachedGroup = gfCyclicGroup(FINITE_FIELD_CONFIGS[state.fieldId]);
      state.alphaId = Math.min(2, cachedGroup.config.q - 1);
      state.betaId = Math.min(3, cachedGroup.config.q - 1);
      shell.controlsEl.querySelectorAll('[data-gf]').forEach((b) => b.classList.toggle('is-active', b.dataset.gf === state.fieldId));
      syncGfSliders();
      redraw();
    }
  });

  aSlider.addEventListener('input', () => {
    state.alphaId = Number(aSlider.value);
    syncGfSliders();
    redraw();
  });
  bSlider.addEventListener('input', () => {
    state.betaId = Number(bSlider.value);
    syncGfSliders();
    redraw();
  });

  const onPointerDown = (ev) => {
    if (state.mode !== 'galois') return;
    const rect = shell.canvas.getBoundingClientRect();
    const x = ev.clientX - rect.left;
    const y = ev.clientY - rect.top;
    for (const hit of state.rootHits) {
      if (Math.hypot(x - hit.x, y - hit.y) <= hit.r) {
        if (state.selectedRoot === -1) {
          state.selectedRoot = hit.i;
        } else if (state.selectedRoot === hit.i) {
          state.selectedRoot = -1;
        } else {
          const i = state.selectedRoot;
          const j = hit.i;
          const tmp = state.perm[i];
          state.perm[i] = state.perm[j];
          state.perm[j] = tmp;
          state.selectedRoot = -1;
        }
        redraw();
        return;
      }
    }
  };

  shell.canvas.addEventListener('pointerdown', onPointerDown);
  const unbindObservers = bindThemeAndResize(containerEl, redraw);
  redraw();

  return () => {
    shell.canvas.removeEventListener('pointerdown', onPointerDown);
    unbindObservers();
  };
}

// ============================================================================
// LAB 3: Lie Groups SO(3), BCH Non-Commutativity & Symmetric Tensor Invariants
// ============================================================================

const FORMULA_SO3 =
  'R(t) = \\exp(t[\\boldsymbol{\\omega}]_\\times) = I + \\frac{\\sin\\theta}{\\theta}K + \\frac{1-\\cos\\theta}{\\theta^2}K^2,\\quad e^{\\varepsilon X}e^{\\varepsilon Y} - e^{\\varepsilon Y}e^{\\varepsilon X} = \\varepsilon^2[X,Y] + O(\\varepsilon^3)';
const HINT_SO3 =
  '调节李代数角速度向量 ω=(ω_x,ω_y,ω_z) 与时间 t 驱动左侧 3D 刚体精确罗德里格斯旋转；右侧对照群交换子与李括号二次逼近曲线 (BCH 公式)。';

const FORMULA_TENSOR =
  'T\'(\\theta) = Q(\\theta)^\\top T Q(\\theta),\\quad \\operatorname{tr}(T\') = \\lambda_1+\\lambda_2,\\quad \\det(T\') = \\lambda_1\\lambda_2';
const HINT_TENSOR =
  '拖动观测坐标系旋转角 θ 与主应力 λ₁, λ₂：左侧张量椭球在几何空间中严格静止，右侧分量 T\'₁₁, T\'₁₂, T\'₂₂ 随 2θ 正弦变化而迹、行列式与莫尔圆半径严格守恒。';

function mountLieSo3Lab(containerEl) {
  ensureAlgebraStyles();

  const shell = createLabShell(containerEl, {
    title: '李群与张量实验室 · SO(3) 指数映射与张量不变量',
    badge: '李群 / 连续对称 & 张量',
    formula: FORMULA_SO3,
    hint: HINT_SO3,
    stageClass: 'af-sb-stage--lab af-alg-stage',
  });

  const tabBar = document.createElement('div');
  tabBar.className = 'af-sb-tabs';
  tabBar.innerHTML = `
    <button type="button" class="af-sb-tab is-active" data-mode="so3">SO(3) 指数映射 & BCH</button>
    <button type="button" class="af-sb-tab" data-mode="tensor">对称张量旋转不变性</button>
  `;
  shell.headEl.insertBefore(tabBar, shell.headEl.querySelector('.af-sb-badge'));

  const state = {
    mode: 'so3',
    // Mode A
    wx: 0.8,
    wy: 1.1,
    wz: 0.6,
    t: 1.1,
    playingSo3: true,
    // Mode B
    thetaDeg: 35,
    lambda1: 3.2,
    lambda2: 1.1,
    playingTensor: false,
  };

  shell.controlsEl.innerHTML = `
    <div class="af-sb-presets" data-panel="so3">
      <button type="button" class="af-sb-btn is-on" data-act="play-so3">❚❚ 暂停旋转</button>
      <button type="button" class="af-sb-btn" data-act="reset-so3">重置</button>
    </div>
    <div class="af-sb-ctrl" data-panel="so3">
      <label for="af-so3-wx">ω_x</label>
      <input id="af-so3-wx" type="range" min="-2" max="2" step="0.1" value="${state.wx}" />
      <span class="af-sb-val" data-val="wx">${state.wx.toFixed(1)}</span>
    </div>
    <div class="af-sb-ctrl" data-panel="so3">
      <label for="af-so3-wy">ω_y</label>
      <input id="af-so3-wy" type="range" min="-2" max="2" step="0.1" value="${state.wy}" />
      <span class="af-sb-val" data-val="wy">${state.wy.toFixed(1)}</span>
    </div>
    <div class="af-sb-ctrl" data-panel="so3">
      <label for="af-so3-wz">ω_z</label>
      <input id="af-so3-wz" type="range" min="-2" max="2" step="0.1" value="${state.wz}" />
      <span class="af-sb-val" data-val="wz">${state.wz.toFixed(1)}</span>
    </div>
    <div class="af-sb-ctrl" data-panel="so3">
      <label for="af-so3-t">时间 t</label>
      <input id="af-so3-t" type="range" min="0" max="6.28" step="0.04" value="${state.t}" />
      <span class="af-sb-val" data-val="t">${state.t.toFixed(2)}</span>
    </div>

    <div class="af-sb-presets" data-panel="tensor" style="display:none">
      <button type="button" class="af-sb-btn" data-act="play-tensor">▶ 自动旋转坐标系</button>
    </div>
    <div class="af-sb-ctrl" data-panel="tensor" style="display:none">
      <label for="af-ten-th">观测角 θ</label>
      <input id="af-ten-th" type="range" min="0" max="180" step="1" value="${state.thetaDeg}" />
      <span class="af-sb-val" data-val="th">${state.thetaDeg}°</span>
    </div>
    <div class="af-sb-ctrl" data-panel="tensor" style="display:none">
      <label for="af-ten-l1">主值 λ₁</label>
      <input id="af-ten-l1" type="range" min="0.5" max="4.0" step="0.1" value="${state.lambda1}" />
      <span class="af-sb-val" data-val="l1">${state.lambda1.toFixed(1)}</span>
    </div>
    <div class="af-sb-ctrl" data-panel="tensor" style="display:none">
      <label for="af-ten-l2">主值 λ₂</label>
      <input id="af-ten-l2" type="range" min="0.5" max="4.0" step="0.1" value="${state.lambda2}" />
      <span class="af-sb-val" data-val="l2">${state.lambda2.toFixed(1)}</span>
    </div>
  `;

  const wxEl = shell.controlsEl.querySelector('#af-so3-wx');
  const wyEl = shell.controlsEl.querySelector('#af-so3-wy');
  const wzEl = shell.controlsEl.querySelector('#af-so3-wz');
  const tEl = shell.controlsEl.querySelector('#af-so3-t');
  const playSo3Btn = shell.controlsEl.querySelector('[data-act="play-so3"]');
  const thEl = shell.controlsEl.querySelector('#af-ten-th');
  const l1El = shell.controlsEl.querySelector('#af-ten-l1');
  const l2El = shell.controlsEl.querySelector('#af-ten-l2');
  const playTenBtn = shell.controlsEl.querySelector('[data-act="play-tensor"]');

  const CUBE_VERTS = [
    [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1],
    [-1, -1, 1],  [1, -1, 1],  [1, 1, 1],  [-1, 1, 1],
  ];
  const CUBE_EDGES = [
    [0, 1], [1, 2], [2, 3], [3, 0],
    [4, 5], [5, 6], [6, 7], [7, 4],
    [0, 4], [1, 5], [2, 6], [3, 7],
  ];

  // Fixed camera isometric-perspective projection
  function project3D(p, cx, cy, scale) {
    // Camera yaw = -0.62 rad, pitch = 0.42 rad
    const cyaw = Math.cos(-0.62);
    const syaw = Math.sin(-0.62);
    const cp = Math.cos(0.42);
    const sp = Math.sin(0.42);
    const x1 = p[0] * cyaw - p[2] * syaw;
    const z1 = p[0] * syaw + p[2] * cyaw;
    const y2 = p[1] * cp - z1 * sp;
    const z2 = p[1] * sp + z1 * cp;
    const persp = 4.6 / (4.6 - z2 * 0.55);
    return { x: cx + x1 * scale * persp, y: cy - y2 * scale * persp, z: z2 };
  }

  function drawSo3CubePanel(ctx, x0, y0, w, h, pal, R) {
    const compact = w < 270 || h < 230;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, y0, w, h);
    ctx.clip();

    ctx.font = `700 ${compact ? 10 : 11}px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink2;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('3D 刚体指数映射 R(t) = exp(t[ω]×)', x0 + 10, y0 + 7);

    const cx = x0 + w * 0.5;
    const cy = y0 + h * 0.52;
    const scale = clamp(Math.min(w, h) * 0.21, 28, 52);

    // Fixed world axes (faint)
    const origin = project3D([0, 0, 0], cx, cy, scale);
    const worldAxes = [
      { v: [1.75, 0, 0], lbl: 'X' },
      { v: [0, 1.75, 0], lbl: 'Y' },
      { v: [0, 0, 1.75], lbl: 'Z' },
    ];
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    ctx.font = `600 9px ${FONT_MONO}`;
    ctx.fillStyle = pal.ink3;
    for (const ax of worldAxes) {
      const pt = project3D(ax.v, cx, cy, scale);
      ctx.beginPath();
      ctx.moveTo(origin.x, origin.y);
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
      ctx.fillText(ax.lbl, pt.x + 3, pt.y);
    }

    // Rotated cube wireframe
    const rotVerts = CUBE_VERTS.map((v) => project3D(mat3VecMul(R, v.map((c) => c * 0.85)), cx, cy, scale));
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 1.6;
    for (const [i, j] of CUBE_EDGES) {
      const a = rotVerts[i];
      const b = rotVerts[j];
      ctx.globalAlpha = 0.45 + 0.55 * clamp(((a.z + b.z) * 0.5 + 1.5) / 3, 0, 1);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Body-fixed rotated orthonormal basis (e1', e2', e3')
    const bodyAxes = [
      { v: [1.35, 0, 0], color: pal.crimson, lbl: 'e₁' },
      { v: [0, 1.35, 0], color: pal.emerald, lbl: 'e₂' },
      { v: [0, 0, 1.35], color: pal.cyan, lbl: 'e₃' },
    ];
    for (const ba of bodyAxes) {
      const end = project3D(mat3VecMul(R, ba.v), cx, cy, scale);
      ctx.strokeStyle = ba.color;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(origin.x, origin.y);
      ctx.lineTo(end.x, end.y);
      ctx.stroke();
      drawArrowHead(ctx, end.x, end.y, Math.atan2(end.y - origin.y, end.x - origin.x), 6.5, ba.color);
      ctx.font = `700 9px ${FONT_MONO}`;
      ctx.fillStyle = ba.color;
      ctx.fillText(ba.lbl, end.x + 4, end.y);
    }

    // Angular velocity axis omega
    const wNorm = vec3Norm([state.wx, state.wy, state.wz]);
    if (wNorm > 0.05) {
      const u = [state.wx / wNorm, state.wy / wNorm, state.wz / wNorm];
      const wStart = project3D(u.map((c) => -c * 1.45), cx, cy, scale);
      const wEnd = project3D(u.map((c) => c * 1.65), cx, cy, scale);
      ctx.save();
      ctx.strokeStyle = pal.amber;
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(wStart.x, wStart.y);
      ctx.lineTo(wEnd.x, wEnd.y);
      ctx.stroke();
      ctx.setLineDash([]);
      drawArrowHead(ctx, wEnd.x, wEnd.y, Math.atan2(wEnd.y - wStart.y, wEnd.x - wStart.x), 7.5, pal.amber);
      ctx.font = `700 10px ${FONT_MONO}`;
      ctx.fillStyle = pal.amber;
      ctx.fillText('ω', wEnd.x + 5, wEnd.y - 3);
      ctx.restore();
    }

    const angleDeg = ((wNorm * state.t * 180) / Math.PI) % 360;
    drawPillTag(
      ctx,
      cx,
      y0 + h - 14,
      `‖ω‖=${wNorm.toFixed(2)}  |  转角 θ=${angleDeg.toFixed(1)}°`,
      pal.bgSubtle,
      pal.axis,
      pal.ink,
      `600 ${compact ? 8.5 : 9.5}px ${FONT_MONO}`
    );

    ctx.restore();
  }

  function drawBchPanel(ctx, x0, y0, w, h, pal, R) {
    const compact = w < 270 || h < 230;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, y0, w, h);
    ctx.clip();

    ctx.font = `700 ${compact ? 10 : 11}px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink2;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('BCH 非对易差 vs 李括号 ε²‖[X,Y]‖_F', x0 + 10, y0 + 7);

    // Use current omega as X and an orthogonal/distinct axis as Y
    const wX = [state.wx || 0.8, state.wy || 0.6, state.wz || 0.4];
    const wY = [-wX[1] * 0.7 + 0.5, wX[0] * 0.7 + 0.4, 0.9];
    const bch = bchCommutatorCurve(wX, wY, 26, 1.15);

    const padL = 34;
    const padR = 14;
    const padT = 30;
    const padB = 64;
    const plotW = Math.max(80, w - padL - padR);
    const plotH = Math.max(64, h - padT - padB);
    const plotX = x0 + padL;
    const plotY = y0 + padT;

    const maxY = Math.max(0.5, ...bch.samples.map((s) => Math.max(s.groupComm, s.bchApprox))) * 1.08;
    const maxEps = 1.15;
    const mapX = (e) => plotX + (e / maxEps) * plotW;
    const mapY = (v) => plotY + plotH - (v / maxY) * plotH;

    // Grid & axes
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(plotX, plotY);
    ctx.lineTo(plotX, plotY + plotH);
    ctx.lineTo(plotX + plotW, plotY + plotH);
    ctx.stroke();

    // Exact group commutator curve ||e^{eX}e^{eY} - e^{eY}e^{eX}||_F
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    bch.samples.forEach((s, idx) => {
      const px = mapX(s.eps);
      const py = mapY(s.groupComm);
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();

    // Quadratic BCH leading term eps^2 ||[X, Y]||_F
    ctx.save();
    ctx.strokeStyle = pal.emerald;
    ctx.lineWidth = 1.8;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    bch.samples.forEach((s, idx) => {
      const px = mapX(s.eps);
      const py = mapY(s.bchApprox);
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();
    ctx.restore();

    // Legend top-left inside plot
    ctx.font = `600 ${compact ? 8 : 9}px ${FONT_MONO}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = pal.accent;
    ctx.fillText('— ‖e^{εX}e^{εY}−e^{εY}e^{εX}‖', plotX + 6, plotY + 4);
    ctx.fillStyle = pal.emerald;
    ctx.fillText('-- ε²‖[X,Y]‖ (BCH二阶)', plotX + 6, plotY + 16);

    // Axis labels
    ctx.fillStyle = pal.ink3;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillText('ε →', plotX + plotW, plotY + plotH + 3);

    // Compact R(t) matrix readout at bottom
    const matY = plotY + plotH + 18;
    ctx.font = `600 ${compact ? 8 : 8.8}px ${FONT_MONO}`;
    ctx.fillStyle = pal.ink2;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (let r = 0; r < 3; r++) {
      const line = `[ ${R[r].map((v) => (v >= 0 ? ' ' : '') + v.toFixed(2)).join('  ')} ]`;
      ctx.fillText(line, x0 + w * 0.5, matY + r * 12);
    }

    ctx.restore();
  }

  function drawTensorEllipsePanel(ctx, x0, y0, w, h, pal, ten) {
    const compact = w < 270 || h < 230;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, y0, w, h);
    ctx.clip();

    ctx.font = `700 ${compact ? 10 : 11}px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink2;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(`几何张量椭球 (绝对静止) vs 旋转观测系`, x0 + 10, y0 + 7);

    const cx = x0 + w * 0.5;
    const topPad = 28;
    const botPad = 32;
    const availH = Math.max(90, h - topPad - botPad);
    const cy = y0 + topPad + availH * 0.5;
    const maxR = clamp(Math.min(w - 50, availH - 18) * 0.46, 40, 86);
    const scale = maxR / 4.2;

    // Stationary principal axes (dashed)
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x0 + 14, cy);
    ctx.lineTo(x0 + w - 14, cy);
    ctx.moveTo(cx, y0 + topPad);
    ctx.lineTo(cx, y0 + h - botPad);
    ctx.stroke();

    // Stationary tensor ellipse (semi-axes = lambda1, lambda2)
    const rx = state.lambda1 * scale;
    const ry = state.lambda2 * scale;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, TWO_PI);
    ctx.fillStyle = pal.accentSoft;
    ctx.fill();
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Rotating observer coordinate axes (e1', e2') at angle theta
    const th = (state.thetaDeg * Math.PI) / 180;
    const axisLen = maxR * 1.05;
    const e1x = cx + Math.cos(th) * axisLen;
    const e1y = cy - Math.sin(th) * axisLen;
    const e2x = cx - Math.sin(th) * axisLen;
    const e2y = cy - Math.cos(th) * axisLen;

    ctx.strokeStyle = pal.emerald;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(e1x, e1y);
    ctx.stroke();
    drawArrowHead(ctx, e1x, e1y, -th, 7, pal.emerald);

    ctx.strokeStyle = pal.amber;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(e2x, e2y);
    ctx.stroke();
    drawArrowHead(ctx, e2x, e2y, -th - Math.PI * 0.5, 7, pal.amber);

    ctx.font = `700 9.5px ${FONT_MONO}`;
    ctx.fillStyle = pal.emerald;
    ctx.fillText("e₁'", e1x + 4, e1y - 4);
    ctx.fillStyle = pal.amber;
    ctx.fillText("e₂'", e2x + 4, e2y - 4);

    // Angle arc theta
    ctx.strokeStyle = pal.crimson;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(cx, cy, 22, -th, 0);
    ctx.stroke();

    drawPillTag(
      ctx,
      cx,
      y0 + h - 14,
      `tr=${ten.trace.toFixed(2)} (恒定)  |  det=${ten.det.toFixed(2)} (恒定)`,
      pal.emeraldSoft,
      pal.emerald,
      pal.emerald,
      `700 ${compact ? 8.5 : 9.5}px ${FONT_MONO}`
    );

    ctx.restore();
  }

  function drawTensorCurvesAndMohrPanel(ctx, x0, y0, w, h, pal, ten) {
    const compact = w < 270 || h < 230;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, y0, w, h);
    ctx.clip();

    // Top half: Sinusoidal curves T'11, T'22, T'12 vs theta in [0, 180]
    const splitY = y0 + Math.round(h * 0.54);
    ctx.font = `700 ${compact ? 9.5 : 10.5}px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink2;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText("坐标分量 T'₁₁, T'₂₂, T'₁₂ 随 θ 变化", x0 + 10, y0 + 6);

    const padL = 32;
    const padR = 12;
    const padT = 24;
    const padB = 18;
    const pW = Math.max(70, w - padL - padR);
    const pH = Math.max(46, splitY - y0 - padT - padB);
    const pX = x0 + padL;
    const pY = y0 + padT;

    const minV = -Math.max(0.6, Math.abs(state.lambda1 - state.lambda2) * 0.65);
    const maxV = Math.max(state.lambda1, state.lambda2) * 1.08;
    const mapX = (deg) => pX + (deg / 180) * pW;
    const mapY = (v) => pY + pH - ((v - minV) / Math.max(0.5, maxV - minV)) * pH;

    // Zero line
    const zeroY = mapY(0);
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pX, zeroY);
    ctx.lineTo(pX + pW, zeroY);
    ctx.moveTo(pX, pY);
    ctx.lineTo(pX, pY + pH);
    ctx.stroke();

    const drawCurve = (getter, color) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let d = 0; d <= 180; d += 3) {
        const res = rotateSymmetricTensor2D(state.lambda1, state.lambda2, (d * Math.PI) / 180);
        const px = mapX(d);
        const py = mapY(getter(res));
        if (d === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    };
    drawCurve((r) => r.T11, pal.emerald);
    drawCurve((r) => r.T22, pal.amber);
    drawCurve((r) => r.T12, pal.crimson);

    // Current theta vertical marker
    const curX = mapX(state.thetaDeg);
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 1.2;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(curX, pY);
    ctx.lineTo(curX, pY + pH);
    ctx.stroke();
    ctx.setLineDash([]);

    // Bottom half: Mohr's Circle (T'11 vs T'12)
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x0 + 8, splitY);
    ctx.lineTo(x0 + w - 8, splitY);
    ctx.stroke();

    ctx.font = `700 ${compact ? 9.5 : 10.5}px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink2;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(`莫尔圆 (圆心=${ten.mohrCenter.toFixed(2)}, 半径=${ten.mohrRadius.toFixed(2)})`, x0 + 10, splitY + 5);

    const mCx = x0 + w * 0.5;
    const mCy = splitY + 22 + (y0 + h - splitY - 26) * 0.5;
    const mR = clamp(Math.min(w * 0.24, (y0 + h - splitY - 30) * 0.44), 16, 44);

    // Mohr axes
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(mCx - mR - 22, mCy);
    ctx.lineTo(mCx + mR + 22, mCy);
    ctx.moveTo(mCx, mCy - mR - 10);
    ctx.lineTo(mCx, mCy + mR + 10);
    ctx.stroke();

    // Circle
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(mCx, mCy, mR, 0, TWO_PI);
    ctx.stroke();

    // State point at 2*theta
    const ang2 = (2 * state.thetaDeg * Math.PI) / 180;
    const signDiff = state.lambda1 >= state.lambda2 ? 1 : -1;
    const mpX = mCx + signDiff * Math.cos(ang2) * mR;
    const mpY = mCy + signDiff * Math.sin(ang2) * mR;

    ctx.strokeStyle = pal.crimson;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(mCx, mCy);
    ctx.lineTo(mpX, mpY);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(mpX, mpY, 4.5, 0, TWO_PI);
    ctx.fillStyle = pal.crimson;
    ctx.fill();

    ctx.restore();
  }

  function updateMetrics(R, ten) {
    if (state.mode === 'so3') {
      const RtR = mat3Mul(mat3Transpose(R), R);
      const I3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
      const orthErr = mat3FrobeniusNorm(mat3Sub(RtR, I3));
      const detR = mat3Det(R);
      shell.metricsEl.innerHTML = `
        <span class="af-sb-metric af-sb-metric--emerald">det(R)<strong>${detR.toFixed(6)}</strong></span>
        <span class="af-sb-metric af-sb-metric--accent">正交误差 ‖RᵀR−I‖<strong>${orthErr.toExponential(1)}</strong></span>
        <span class="af-sb-metric af-sb-metric--amber">‖ω‖·t<strong>${(vec3Norm([state.wx, state.wy, state.wz]) * state.t).toFixed(2)} rad</strong></span>
      `;
    } else {
      shell.metricsEl.innerHTML = `
        <span class="af-sb-metric af-sb-metric--emerald">T'₁₁<strong>${ten.T11.toFixed(2)}</strong></span>
        <span class="af-sb-metric af-sb-metric--amber">T'₂₂<strong>${ten.T22.toFixed(2)}</strong></span>
        <span class="af-sb-metric af-sb-metric--crimson">T'₁₂<strong>${ten.T12.toFixed(2)}</strong></span>
        <span class="af-sb-metric af-sb-metric--accent">tr(T)<strong>${ten.trace.toFixed(2)}</strong></span>
        <span class="af-sb-metric">det(T)<strong>${ten.det.toFixed(2)}</strong></span>
      `;
    }
  }

  function redraw() {
    const { ctx, width, height } = setupCanvasContext(shell.canvas);
    const pal = readThemePalette();
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, width, height);

    const R = rodriguesExp([state.wx, state.wy, state.wz], state.t);
    const ten = rotateSymmetricTensor2D(state.lambda1, state.lambda2, (state.thetaDeg * Math.PI) / 180);

    const sideBySide = width >= 540;
    if (sideBySide) {
      const leftW = Math.round(width * 0.48);
      const rightW = width - leftW;
      if (state.mode === 'so3') {
        drawSo3CubePanel(ctx, 0, 0, leftW, height, pal, R);
        drawBchPanel(ctx, leftW, 0, rightW, height, pal, R);
      } else {
        drawTensorEllipsePanel(ctx, 0, 0, leftW, height, pal, ten);
        drawTensorCurvesAndMohrPanel(ctx, leftW, 0, rightW, height, pal, ten);
      }
      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(leftW + 0.5, 8);
      ctx.lineTo(leftW + 0.5, height - 8);
      ctx.stroke();
    } else {
      const topH = Math.round(height * 0.48);
      const botH = height - topH;
      if (state.mode === 'so3') {
        drawSo3CubePanel(ctx, 0, 0, width, topH, pal, R);
        drawBchPanel(ctx, 0, topH, width, botH, pal, R);
      } else {
        drawTensorEllipsePanel(ctx, 0, 0, width, topH, pal, ten);
        drawTensorCurvesAndMohrPanel(ctx, 0, topH, width, botH, pal, ten);
      }
      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(8, topH + 0.5);
      ctx.lineTo(width - 8, topH + 0.5);
      ctx.stroke();
    }
    updateMetrics(R, ten);
  }

  function switchMode(newMode) {
    state.mode = newMode;
    tabBar.querySelectorAll('.af-sb-tab').forEach((b) => b.classList.toggle('is-active', b.dataset.mode === newMode));
    shell.controlsEl.querySelectorAll('[data-panel]').forEach((el) => {
      el.style.display = el.dataset.panel === newMode ? '' : 'none';
    });
    shell.setFormula(newMode === 'so3' ? FORMULA_SO3 : FORMULA_TENSOR);
    shell.setHint(newMode === 'so3' ? HINT_SO3 : HINT_TENSOR);
    redraw();
  }

  tabBar.addEventListener('click', (ev) => {
    const btn = ev.target.closest('.af-sb-tab');
    if (btn && btn.dataset.mode) switchMode(btn.dataset.mode);
  });

  const bindRange = (el, key, valSel, fmt) => {
    el.addEventListener('input', () => {
      state[key] = Number(el.value);
      shell.controlsEl.querySelector(valSel).textContent = fmt(state[key]);
      redraw();
    });
  };
  bindRange(wxEl, 'wx', '[data-val="wx"]', (v) => v.toFixed(1));
  bindRange(wyEl, 'wy', '[data-val="wy"]', (v) => v.toFixed(1));
  bindRange(wzEl, 'wz', '[data-val="wz"]', (v) => v.toFixed(1));
  bindRange(tEl, 't', '[data-val="t"]', (v) => v.toFixed(2));
  bindRange(thEl, 'thetaDeg', '[data-val="th"]', (v) => `${Math.round(v)}°`);
  bindRange(l1El, 'lambda1', '[data-val="l1"]', (v) => v.toFixed(1));
  bindRange(l2El, 'lambda2', '[data-val="l2"]', (v) => v.toFixed(1));

  playSo3Btn.addEventListener('click', () => {
    state.playingSo3 = !state.playingSo3;
    playSo3Btn.textContent = state.playingSo3 ? '❚❚ 暂停旋转' : '▶ 播放旋转';
    playSo3Btn.classList.toggle('is-on', state.playingSo3);
  });

  shell.controlsEl.querySelector('[data-act="reset-so3"]').addEventListener('click', () => {
    state.wx = 0.8;
    state.wy = 1.1;
    state.wz = 0.6;
    state.t = 0;
    wxEl.value = '0.8';
    wyEl.value = '1.1';
    wzEl.value = '0.6';
    tEl.value = '0';
    shell.controlsEl.querySelector('[data-val="wx"]').textContent = '0.8';
    shell.controlsEl.querySelector('[data-val="wy"]').textContent = '1.1';
    shell.controlsEl.querySelector('[data-val="wz"]').textContent = '0.6';
    shell.controlsEl.querySelector('[data-val="t"]').textContent = '0.00';
    redraw();
  });

  playTenBtn.addEventListener('click', () => {
    state.playingTensor = !state.playingTensor;
    playTenBtn.textContent = state.playingTensor ? '❚❚ 暂停旋转' : '▶ 自动旋转坐标系';
    playTenBtn.classList.toggle('is-on', state.playingTensor);
  });

  let rafId = 0;
  let lastTs = 0;
  let disposed = false;

  function tick(ts) {
    if (disposed) return;
    const dt = lastTs ? Math.min(0.05, Math.max(0, (ts - lastTs) / 1000)) : 0.016;
    lastTs = ts;

    let dirty = false;
    if (state.mode === 'so3' && state.playingSo3) {
      state.t = (state.t + dt * 0.65) % TWO_PI;
      tEl.value = state.t.toFixed(2);
      shell.controlsEl.querySelector('[data-val="t"]').textContent = state.t.toFixed(2);
      dirty = true;
    } else if (state.mode === 'tensor' && state.playingTensor) {
      state.thetaDeg = (state.thetaDeg + dt * 28) % 180;
      thEl.value = String(Math.round(state.thetaDeg));
      shell.controlsEl.querySelector('[data-val="th"]').textContent = `${Math.round(state.thetaDeg)}°`;
      dirty = true;
    }
    if (dirty) redraw();
    rafId = window.requestAnimationFrame(tick);
  }

  const unbindObservers = bindThemeAndResize(containerEl, redraw);
  redraw();
  rafId = window.requestAnimationFrame(tick);

  return () => {
    disposed = true;
    if (rafId) window.cancelAnimationFrame(rafId);
    unbindObservers();
  };
}

// ============================================================================
// Exported Lab Registry
// ============================================================================

export const ALGEBRA_LABS = {
  group_symmetry: {
    title: '群论与对称实验室 · 二面体群 D_n 与伯恩赛德计数',
    badge: '代数 / 群作用 & 不变量',
    mount: mountGroupSymmetryLab,
  },
  galois_fields: {
    title: '伽罗瓦与有限域实验室 · 可解塔与 F_{p^n} 循环群',
    badge: '域论 / 伽罗瓦 & 有限域',
    mount: mountGaloisFieldsLab,
  },
  lie_so3: {
    title: '李群与张量实验室 · SO(3) 指数映射与张量不变量',
    badge: '李群 / 连续对称 & 张量',
    mount: mountLieSo3Lab,
  },
};
