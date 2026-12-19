// 数理经纬 · AxiomForge — Mathematical Foundations & Logic Interactive Labs
// Three Dual-Mode Pure-Math Interactive Simulations:
//   1. logic_proof: Truth Matrix & Equivalence / Domino Induction & Pigeonhole
//   2. euclidean_crt: Euclidean Geometric Square Tiling & Bézout / CRT Modular Clock Gears
//   3. godel_diagonal: Cantor Diagonal Constructor / Gödel Prime-Power Encoding & Halting Paradox

import {
  createLabShell,
  readThemePalette,
  setupCanvasContext,
  bindThemeAndResize,
  mulberry32,
} from './lab-kit.js';

const FONT_SANS = 'Inter, "Noto Sans SC", -apple-system, BlinkMacSystemFont, sans-serif';
const FONT_MONO = '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';
const TWO_PI = Math.PI * 2;
const LOCAL_STYLE_ID = 'axiomforge-foundations-styles';

function clamp(v, lo, hi) {
  if (!Number.isFinite(v)) return lo;
  return v < lo ? lo : v > hi ? hi : v;
}

function posMod(a, m) {
  return ((a % m) + m) % m;
}

function ensureLocalStyles() {
  if (typeof document === 'undefined' || document.getElementById(LOCAL_STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = LOCAL_STYLE_ID;
  style.textContent = `
    .af-fnd-stage {
      height: 348px;
    }
    .af-fnd-ctrl-label {
      font-size: 11.5px;
      font-weight: 600;
      color: var(--v10-ink-2, #5A5A66);
      white-space: nowrap;
      margin-right: 2px;
    }
    @media (max-width: 560px) {
      .af-fnd-stage {
        height: 492px;
      }
    }
  `;
  document.head.appendChild(style);
}

// ============================================================================
// Canvas Drawing Helpers (Theme-aware, zero hardcoded dead colors)
// ============================================================================

function drawRoundedRect(ctx, x, y, w, h, r) {
  const rad = Math.max(0, Math.min(r, w * 0.5, h * 0.5));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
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

function drawPill(ctx, cx, cy, text, bg, border, fg, font, padX = 8, h = 18) {
  ctx.save();
  ctx.font = font;
  const tw = ctx.measureText(text).width;
  const w = tw + padX * 2;
  drawRoundedRect(ctx, cx - w * 0.5, cy - h * 0.5, w, h, h * 0.45);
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

function drawPanelDivider(ctx, x1, y1, x2, y2, pal) {
  ctx.save();
  ctx.strokeStyle = pal.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

// ============================================================================
// 1. PURE MATH CORE — LOGIC, INDUCTION & PIGEONHOLE
// ============================================================================

export const LOGIC_FORMULAS = Object.freeze([
  {
    id: 'contrapositive',
    label: '逆否等价',
    shortTitle: 'P⇒Q ⇔ ¬Q⇒¬P',
    vars: ['P', 'Q'],
    lhsLabel: 'P⇒Q',
    rhsLabel: '¬Q⇒¬P',
    tex: '(P \\Rightarrow Q) \\iff (\\neg Q \\Rightarrow \\neg P)',
    evalLhs: ({ P, Q }) => !P || Q,
    evalRhs: ({ P, Q }) => Q || !P,
    gateDesc: '逆否命题与原命题在全部 4 种真值指派下完全一致',
  },
  {
    id: 'demorgan',
    label: '德摩根律',
    shortTitle: '¬(P∧Q) ⇔ ¬P∨¬Q',
    vars: ['P', 'Q'],
    lhsLabel: '¬(P∧Q)',
    rhsLabel: '¬P∨¬Q',
    tex: '\\neg(P \\land Q) \\iff (\\neg P \\lor \\neg Q)',
    evalLhs: ({ P, Q }) => !(P && Q),
    evalRhs: ({ P, Q }) => !P || !Q,
    gateDesc: '合取的否定等价于否定的析取',
  },
  {
    id: 'reductio',
    label: '归谬法',
    shortTitle: '(P∧¬Q⇒⊥) ⇒ (P⇒Q)',
    vars: ['P', 'Q'],
    lhsLabel: 'P∧¬Q⇒⊥',
    rhsLabel: 'P⇒Q',
    tex: '((P \\land \\neg Q) \\Rightarrow \\bot) \\iff (P \\Rightarrow Q)',
    evalLhs: ({ P, Q }) => !(P && !Q),
    evalRhs: ({ P, Q }) => !P || Q,
    gateDesc: '假设前提 P 与结论否定 ¬Q 推出矛盾 ⊥，即可反证 P⇒Q',
  },
  {
    id: 'distributive',
    label: '分配律',
    shortTitle: 'P∧(Q∨R) ⇔ (P∧Q)∨(P∧R)',
    vars: ['P', 'Q', 'R'],
    lhsLabel: 'P∧(Q∨R)',
    rhsLabel: '(P∧Q)∨(P∧R)',
    tex: 'P \\land (Q \\lor R) \\iff (P \\land Q) \\lor (P \\land R)',
    evalLhs: ({ P, Q, R }) => P && (Q || R),
    evalRhs: ({ P, Q, R }) => (P && Q) || (P && R),
    gateDesc: '合取对析取满足布尔分配律（8 行真值表全恒等）',
  },
]);

/**
 * Evaluates full truth table for a preset propositional formula.
 */
export function evaluateTruthTable(formulaId = 'contrapositive') {
  const spec = LOGIC_FORMULAS.find((f) => f.id === formulaId) || LOGIC_FORMULAS[0];
  const n = spec.vars.length;
  const total = 1 << n;
  const rows = [];

  for (let mask = total - 1; mask >= 0; mask--) {
    const assignments = {};
    const bits = [];
    for (let i = 0; i < n; i++) {
      const bit = (mask >> (n - 1 - i)) & 1;
      const val = bit === 1;
      assignments[spec.vars[i]] = val;
      bits.push(bit);
    }
    const lhs = Boolean(spec.evalLhs(assignments));
    const rhs = Boolean(spec.evalRhs(assignments));
    const biconditional = lhs === rhs;
    rows.push({
      index: rows.length,
      bits,
      assignments,
      lhs,
      rhs,
      biconditional,
      holds: biconditional,
    });
  }

  const isEquivalent = rows.every((r) => r.lhs === r.rhs);
  const isTautology = rows.every((r) => r.biconditional);

  return {
    id: spec.id,
    label: spec.label,
    shortTitle: spec.shortTitle,
    vars: [...spec.vars],
    lhsLabel: spec.lhsLabel,
    rhsLabel: spec.rhsLabel,
    tex: spec.tex,
    gateDesc: spec.gateDesc,
    rows,
    isEquivalent,
    isTautology,
  };
}

/**
 * Simulates mathematical induction domino chain of length `count`.
 * brokenStep = 0 means intact chain; 1 <= brokenStep < count breaks link P(k-1) => P(k).
 */
export function simulateDominoInduction(count = 8, brokenStep = 0) {
  const n = clamp(Math.round(count), 2, 16);
  const brk = clamp(Math.round(brokenStep || 0), 0, n - 1);
  const fallenCount = brk === 0 ? n : brk;
  const states = [];
  for (let i = 0; i < n; i++) {
    states.push({
      index: i,
      label: `P(${i})`,
      falls: i < fallenCount,
      brokenAfter: brk > 0 && i === brk - 1,
    });
  }
  return {
    count: n,
    brokenStep: brk,
    fallenCount,
    reachesEnd: fallenCount === n,
    states,
  };
}

/**
 * Computes Pigeonhole Principle lower bound and bucket allocation.
 * mode: 'uniform' (worst-case even spread) or 'seeded' (random allocation).
 */
export function computePigeonhole(pigeons, holes, mode = 'uniform', seed = 1337) {
  const m = Math.max(1, Math.round(pigeons));
  const n = Math.max(1, Math.round(holes));
  const lowerBound = Math.ceil(m / n);
  const distribution = new Array(n).fill(0);

  if (mode === 'seeded') {
    const rand = mulberry32(seed);
    for (let i = 0; i < m; i++) {
      const idx = Math.floor(rand() * n);
      distribution[idx] += 1;
    }
  } else {
    for (let i = 0; i < m; i++) {
      distribution[i % n] += 1;
    }
  }

  let maxBucket = 0;
  const collidingBuckets = [];
  for (let i = 0; i < n; i++) {
    if (distribution[i] > maxBucket) maxBucket = distribution[i];
    if (distribution[i] >= 2) collidingBuckets.push(i);
  }

  return {
    pigeons: m,
    holes: n,
    lowerBound,
    distribution,
    maxBucket,
    hasCollision: maxBucket >= 2,
    satisfiesLowerBound: maxBucket >= lowerBound,
    collidingBuckets,
  };
}

// ============================================================================
// 2. PURE MATH CORE — EUCLIDEAN TILING, BÉZOUT & CRT
// ============================================================================

/**
 * Extended Euclidean Algorithm with explicit division steps and back-substitution steps.
 * Guarantees a*x + b*y = gcd >= 0.
 */
export function extendedEuclidean(a, b) {
  const A = Math.round(Number(a));
  const B = Math.round(Number(b));
  if (A === 0 && B === 0) {
    return { a: 0, b: 0, gcd: 0, x: 0, y: 0, steps: [], backSubSteps: [], verified: true };
  }

  const signA = A < 0 ? -1 : 1;
  const signB = B < 0 ? -1 : 1;
  let r0 = Math.abs(A);
  let r1 = Math.abs(B);
  let s0 = 1;
  let s1 = 0;
  let t0 = 0;
  let t1 = 1;

  const steps = [];
  let idx = 1;

  while (r1 !== 0) {
    const q = Math.floor(r0 / r1);
    const r2 = r0 - q * r1;
    const s2 = s0 - q * s1;
    const t2 = t0 - q * t1;

    steps.push({
      step: idx++,
      dividend: r0,
      divisor: r1,
      quotient: q,
      remainder: r2,
      x: signA * s2,
      y: signB * t2,
    });

    r0 = r1;
    r1 = r2;
    s0 = s1;
    s1 = s2;
    t0 = t1;
    t1 = t2;
  }

  const x = signA * s0;
  const y = signB * t0;
  const gcd = r0;
  const verified = A * x + B * y === gcd;

  // Build readable back-substitution chain for non-zero remainders
  const backSubSteps = steps
    .filter((st) => st.remainder > 0)
    .map((st) => ({
      step: st.step,
      eq: `${st.remainder} = ${st.dividend} - ${st.quotient}×${st.divisor}`,
      bezout: `${st.remainder} = ${A}×(${st.x}) + ${B}×(${st.y})`,
      remainder: st.remainder,
      x: st.x,
      y: st.y,
    }));

  return { a: A, b: B, gcd, x, y, steps, backSubSteps, verified };
}

/**
 * Geometric Euclidean square tiling of an a × b rectangle (width = a, height = b).
 * Every maximal square carved from the remaining rectangle is recorded with exact coordinates.
 */
export function euclideanRectangleTiling(a, b) {
  const W = Math.max(1, Math.round(Math.abs(a)));
  const H = Math.max(1, Math.round(Math.abs(b)));
  let rx = 0;
  let ry = 0;
  let rw = W;
  let rh = H;
  const squares = [];
  let stepIndex = 0;

  while (rw > 0 && rh > 0) {
    if (rw >= rh) {
      const q = Math.floor(rw / rh);
      const rem = rw - q * rh;
      for (let k = 0; k < q; k++) {
        squares.push({
          x: rx + k * rh,
          y: ry,
          size: rh,
          stepIndex,
          copyIndex: k,
          quotient: q,
          remainder: rem,
          orientation: 'H',
        });
      }
      rx += q * rh;
      rw = rem;
    } else {
      const q = Math.floor(rh / rw);
      const rem = rh - q * rw;
      for (let k = 0; k < q; k++) {
        squares.push({
          x: rx,
          y: ry + k * rw,
          size: rw,
          stepIndex,
          copyIndex: k,
          quotient: q,
          remainder: rem,
          orientation: 'V',
        });
      }
      ry += q * rw;
      rh = rem;
    }
    stepIndex += 1;
    if (stepIndex > 64) break;
  }

  const gcd = squares.length ? squares[squares.length - 1].size : 0;
  const totalArea = squares.reduce((acc, sq) => acc + sq.size * sq.size, 0);

  return {
    a: W,
    b: H,
    gcd,
    stepCount: stepIndex,
    squares,
    areaExact: totalArea === W * H,
  };
}

export const EUCLIDEAN_PRESETS = Object.freeze([
  { id: 'fib', label: '(89, 55) 斐波那契', a: 89, b: 55 },
  { id: 'gcd12', label: '(84, 36) gcd=12', a: 84, b: 36 },
  { id: 'coprime', label: '(107, 46) 互素', a: 107, b: 46 },
  { id: 'classic', label: '(96, 60) gcd=12', a: 96, b: 60 },
]);

export const CRT_PRESETS = Object.freeze([
  { id: 'm357', label: '(3, 5, 7) M=105', moduli: [3, 5, 7], defaults: [2, 3, 2] },
  { id: 'm459', label: '(4, 5, 9) M=180', moduli: [4, 5, 9], defaults: [1, 4, 7] },
  { id: 'm5711', label: '(5, 7, 11) M=385', moduli: [5, 7, 11], defaults: [3, 5, 8] },
]);

/**
 * Solves system of congruences x ≡ remainders[i] (mod moduli[i]) via Chinese Remainder Theorem.
 */
export function solveCRT(remainders, moduli) {
  if (!Array.isArray(remainders) || !Array.isArray(moduli) || remainders.length !== moduli.length || moduli.length === 0) {
    return { valid: false, error: 'invalid-input', M: 0, x: null, terms: [], verified: false };
  }

  const n = moduli.length;
  for (let i = 0; i < n; i++) {
    if (!Number.isInteger(moduli[i]) || moduli[i] < 2) {
      return { valid: false, error: 'invalid-modulus', M: 0, x: null, terms: [], verified: false };
    }
    for (let j = i + 1; j < n; j++) {
      if (extendedEuclidean(moduli[i], moduli[j]).gcd !== 1) {
        return { valid: false, error: 'not-pairwise-coprime', M: 0, x: null, terms: [], verified: false };
      }
    }
  }

  const M = moduli.reduce((acc, m) => acc * m, 1);
  const terms = [];
  let sum = 0;

  for (let i = 0; i < n; i++) {
    const m = moduli[i];
    const a = posMod(Math.round(remainders[i]), m);
    const Mi = M / m;
    const eg = extendedEuclidean(Mi, m);
    const yi = posMod(eg.x, m);
    const term = a * Mi * yi;
    sum += term;
    terms.push({ a, m, Mi, yi, term, termModM: posMod(term, M) });
  }

  const x = posMod(sum, M);
  const verified = terms.every((t) => posMod(x, t.m) === t.a);

  return { valid: true, M, x, rawSum: sum, terms, verified };
}

// ============================================================================
// 3. PURE MATH CORE — CANTOR DIAGONAL, GÖDEL CODING & HALTING PARADOX
// ============================================================================

export const DEFAULT_CANTOR_MATRIX = Object.freeze([
  [1, 0, 1, 1, 0, 1, 0, 0],
  [0, 1, 0, 0, 1, 0, 1, 1],
  [1, 1, 0, 1, 0, 0, 1, 0],
  [0, 0, 1, 1, 1, 0, 0, 1],
  [1, 0, 0, 1, 0, 1, 1, 0],
  [0, 1, 1, 0, 1, 1, 0, 1],
  [1, 1, 0, 0, 1, 0, 0, 1],
  [0, 1, 0, 1, 0, 1, 1, 0],
]);

/**
 * Generates an N×N binary matrix using deterministic PRNG.
 */
export function generateCantorMatrix(size = 8, seed = 2026) {
  const rand = mulberry32(seed);
  const rows = [];
  for (let i = 0; i < size; i++) {
    const row = [];
    for (let j = 0; j < size; j++) {
      row.push(rand() < 0.5 ? 0 : 1);
    }
    rows.push(row);
  }
  return rows;
}

/**
 * Executes Cantor's diagonal argument on an N×N binary matrix.
 */
export function cantorDiagonalize(matrix) {
  const size = Array.isArray(matrix) ? matrix.length : 0;
  const diagonal = [];
  const antiDiagonal = [];
  const differsAt = [];

  for (let i = 0; i < size; i++) {
    const bit = matrix[i] && matrix[i][i] ? 1 : 0;
    const flipped = bit === 1 ? 0 : 1;
    diagonal.push(bit);
    antiDiagonal.push(flipped);
    differsAt.push({ row: i, col: i, rowBit: bit, diagBit: flipped });
  }

  let verified = size > 0;
  for (let i = 0; i < size; i++) {
    const row = matrix[i] || [];
    if ((row[i] ? 1 : 0) === antiDiagonal[i]) {
      verified = false;
      break;
    }
  }

  return {
    size,
    diagonal,
    antiDiagonal,
    decimalPreview: `0.${antiDiagonal.join('')}…`,
    differsAt,
    verified,
  };
}

export const GODEL_SYMBOL_TABLE = Object.freeze({
  '0': 1,
  '=': 2,
  '¬': 3,
  '(': 4,
  ')': 5,
  '∃': 6,
  'x': 7,
  'G': 8,
  '↔': 9,
  'Prov': 10,
});

export const GODEL_PRESETS = Object.freeze([
  { id: 'zero_eq', label: '0=0', formula: '0=0', desc: '最简恒真算术原子公式' },
  { id: 'not_zero_eq', label: '¬(0=0)', formula: '¬(0=0)', desc: '带否定与括号的算术矛盾式' },
  { id: 'exists_zero', label: '∃x(x=0)', formula: '∃x(x=0)', desc: '含存在量词的一阶算术句子' },
  { id: 'godel_self', label: 'G↔¬Prov(G)', formula: 'G↔¬Prov(G)', desc: '哥德尔自指句：「本命题不可证」' },
]);

export function firstNPrimes(n) {
  const primes = [];
  let cand = 2;
  while (primes.length < n) {
    let isP = true;
    for (let d = 2; d * d <= cand; d++) {
      if (cand % d === 0) {
        isP = false;
        break;
      }
    }
    if (isP) primes.push(cand);
    cand += 1;
  }
  return primes;
}

/**
 * Tokenizes and encodes a formal arithmetic string via Gödel prime-power numbering:
 *   GN(s_1 ... s_k) = ∏ p_i^{g(s_i)}  (exact BigInt)
 */
export function encodeGodelNumber(formulaStr) {
  const raw = String(formulaStr || '').replace(/\s+/g, '');
  const tokens = [];
  let i = 0;
  while (i < raw.length) {
    if (raw.startsWith('Prov', i)) {
      tokens.push('Prov');
      i += 4;
    } else {
      tokens.push(raw[i]);
      i += 1;
    }
  }

  const primes = firstNPrimes(tokens.length);
  const codes = [];
  const factors = [];
  let godelNumber = 1n;

  for (let k = 0; k < tokens.length; k++) {
    const token = tokens[k];
    const code = GODEL_SYMBOL_TABLE[token] || (11 + (token.charCodeAt(0) % 7));
    const p = primes[k];
    codes.push(code);
    factors.push({ token, code, prime: p });
    godelNumber *= BigInt(p) ** BigInt(code);
  }

  // Verify unique prime-power decoding
  let rem = godelNumber;
  let verified = tokens.length > 0;
  for (let k = 0; k < factors.length; k++) {
    const pBig = BigInt(factors[k].prime);
    let exp = 0;
    while (rem % pBig === 0n) {
      rem /= pBig;
      exp += 1;
    }
    if (exp !== factors[k].code) verified = false;
  }
  if (rem !== 1n) verified = false;

  const godelString = godelNumber.toString();
  const bitLength = godelNumber > 0n ? godelNumber.toString(2).length : 0;

  return {
    formula: raw,
    tokens,
    codes,
    primes,
    factors,
    godelNumber,
    godelString,
    digitCount: godelString.length,
    bitLength,
    verified,
  };
}

/**
 * Evaluates the Turing Halting Problem diagonal inverter D(D) paradox trace.
 */
export function evaluateHaltingParadox(assumption = 'halts') {
  const assumesHalt = assumption !== 'loops';
  if (assumesHalt) {
    return {
      assumption: 'halts',
      oracleOutput: '停机 (1)',
      inverterAction: '进入死循环 ∞',
      actualBehavior: '死循环',
      contradiction: true,
      summary: '假设 H(D,D)=停机 ⇒ 反相机 D(D) 刻意死循环 ⇒ 与假设矛盾！',
      steps: [
        '输入编码 ⟨D, D⟩',
        '判定机 H(D,D) 输出「停机」',
        '反相机 D 反转分支 → 死循环 ∞',
        '悖论：H 声称停机，实则永不停机 ⊥',
      ],
    };
  }
  return {
    assumption: 'loops',
    oracleOutput: '死循环 (0)',
    inverterAction: '立即停机 HALT',
    actualBehavior: '停机',
    contradiction: true,
    summary: '假设 H(D,D)=死循环 ⇒ 反相机 D(D) 立即停机 ⇒ 与假设矛盾！',
    steps: [
      '输入编码 ⟨D, D⟩',
      '判定机 H(D,D) 输出「死循环」',
      '反相机 D 反转分支 → 立即停机',
      '悖论：H 声称死循环，实则立即停机 ⊥',
    ],
  };
}

// ============================================================================
// LAB 1 RENDERER & MOUNT: logic_proof
// ============================================================================

function drawLogicTruthPanel(ctx, x0, y0, w, h, pal, tt, activeRowIdx, hitRows) {
  const compact = w < 290;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, y0, w, h);
  ctx.clip();

  ctx.font = `700 ${compact ? 10 : 11}px ${FONT_SANS}`;
  ctx.fillStyle = pal.ink2;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(`真值矩阵 · ${tt.shortTitle}`, x0 + 10, y0 + 7);

  const padX = 10;
  const topY = y0 + 28;
  const botPad = 10;
  const tableW = w - padX * 2;
  const rowCount = tt.rows.length;
  const headerH = 24;
  const availH = Math.max(80, h - (topY - y0) - botPad - headerH);
  const rowH = Math.min(34, availH / rowCount);

  const cols = [...tt.vars, tt.lhsLabel, tt.rhsLabel, '⇔'];
  const varWeight = 0.72;
  const weights = [...tt.vars.map(() => varWeight), 1.45, 1.55, 0.75];
  const sumW = weights.reduce((a, b) => a + b, 0);
  const colWidths = weights.map((wt) => (wt / sumW) * tableW);
  const colX = [];
  let accX = x0 + padX;
  for (const cw of colWidths) {
    colX.push(accX);
    accX += cw;
  }

  // Header bar
  drawRoundedRect(ctx, x0 + padX, topY, tableW, headerH, 6);
  ctx.fillStyle = pal.bgSubtle;
  ctx.fill();
  ctx.strokeStyle = pal.grid;
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.font = `700 ${compact ? 9 : 10}px ${FONT_MONO}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let c = 0; c < cols.length; c++) {
    ctx.fillStyle = c >= tt.vars.length ? pal.accent : pal.ink2;
    ctx.fillText(cols[c], colX[c] + colWidths[c] * 0.5, topY + headerH * 0.5 + 0.5);
  }

  hitRows.length = 0;
  for (let r = 0; r < rowCount; r++) {
    const row = tt.rows[r];
    const ry = topY + headerH + 3 + r * rowH;
    const isSel = r === activeRowIdx;

    hitRows.push({ rowIndex: r, x: x0 + padX, y: ry, w: tableW, h: rowH - 2 });

    drawRoundedRect(ctx, x0 + padX, ry, tableW, rowH - 2, 5);
    ctx.fillStyle = isSel ? pal.accentSoft : r % 2 === 1 ? (pal.isDark ? 'rgba(255,255,255,0.025)' : 'rgba(20,20,22,0.025)') : 'transparent';
    ctx.fill();
    if (isSel) {
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }

    const cy = ry + (rowH - 2) * 0.5 + 0.5;
    ctx.font = `${isSel ? 700 : 500} ${compact ? 9.5 : 10.5}px ${FONT_MONO}`;

    // Variables
    for (let v = 0; v < tt.vars.length; v++) {
      const bit = row.bits[v] === 1;
      ctx.fillStyle = bit ? pal.emerald : pal.ink3;
      ctx.fillText(bit ? 'T' : 'F', colX[v] + colWidths[v] * 0.5, cy);
    }

    // LHS
    const lhsIdx = tt.vars.length;
    ctx.fillStyle = row.lhs ? pal.emerald : pal.crimson;
    ctx.fillText(row.lhs ? 'T' : 'F', colX[lhsIdx] + colWidths[lhsIdx] * 0.5, cy);

    // RHS
    const rhsIdx = tt.vars.length + 1;
    ctx.fillStyle = row.rhs ? pal.emerald : pal.crimson;
    ctx.fillText(row.rhs ? 'T' : 'F', colX[rhsIdx] + colWidths[rhsIdx] * 0.5, cy);

    // Equivalence check
    const eqIdx = tt.vars.length + 2;
    ctx.fillStyle = row.biconditional ? pal.emerald : pal.crimson;
    ctx.fillText(row.biconditional ? '✓' : '✗', colX[eqIdx] + colWidths[eqIdx] * 0.5, cy);
  }

  ctx.restore();
}

function drawLogicGatePanel(ctx, x0, y0, w, h, pal, tt, activeRowIdx) {
  const compact = w < 260 || h < 200;
  const row = tt.rows[activeRowIdx] || tt.rows[0];
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, y0, w, h);
  ctx.clip();

  ctx.font = `700 ${compact ? 10 : 11}px ${FONT_SANS}`;
  ctx.fillStyle = pal.ink2;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('实时逻辑推演流向', x0 + 10, y0 + 7);

  // Tautology badge top-right
  drawPill(
    ctx,
    x0 + w - (compact ? 46 : 56),
    y0 + 14,
    tt.isTautology ? '恒真重言式 ✓' : '非恒真',
    tt.isTautology ? pal.emeraldSoft : pal.crimsonSoft,
    tt.isTautology ? pal.emerald : pal.crimson,
    tt.isTautology ? pal.emerald : pal.crimson,
    `700 ${compact ? 8.5 : 9.5}px ${FONT_SANS}`,
    7,
    18
  );

  const innerTop = y0 + 34;
  const innerH = Math.max(110, h - 58);
  const col1X = x0 + w * 0.16;
  const col2X = x0 + w * 0.52;
  const col3X = x0 + w * 0.84;

  // Input variable nodes
  const varNodes = tt.vars.map((v, idx) => {
    const frac = (idx + 1) / (tt.vars.length + 1);
    return {
      name: v,
      val: row.assignments[v],
      x: col1X,
      y: innerTop + innerH * frac,
    };
  });

  // Two middle formula nodes (LHS and RHS)
  const lhsNode = { label: tt.lhsLabel, val: row.lhs, x: col2X, y: innerTop + innerH * 0.30 };
  const rhsNode = { label: tt.rhsLabel, val: row.rhs, x: col2X, y: innerTop + innerH * 0.70 };
  const outNode = { label: '⇔', val: row.biconditional, x: col3X, y: innerTop + innerH * 0.50 };

  // Wires from vars to LHS & RHS
  for (const vn of varNodes) {
    const wireCol = vn.val ? pal.emerald : pal.crimson;
    for (const target of [lhsNode, rhsNode]) {
      ctx.save();
      ctx.strokeStyle = wireCol;
      ctx.globalAlpha = vn.val ? 0.72 : 0.35;
      ctx.lineWidth = vn.val ? 1.8 : 1.1;
      ctx.setLineDash(vn.val ? [] : [4, 3]);
      ctx.beginPath();
      ctx.moveTo(vn.x + 18, vn.y);
      const midX = (vn.x + target.x) * 0.5;
      ctx.bezierCurveTo(midX, vn.y, midX, target.y, target.x - 36, target.y);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Wires from LHS & RHS to Equivalence gate
  for (const src of [lhsNode, rhsNode]) {
    const wireCol = src.val ? pal.emerald : pal.crimson;
    ctx.save();
    ctx.strokeStyle = wireCol;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(src.x + 36, src.y);
    const midX = (src.x + outNode.x) * 0.5;
    ctx.bezierCurveTo(midX, src.y, midX, outNode.y, outNode.x - 24, outNode.y);
    ctx.stroke();
    ctx.restore();
  }

  // Draw var circles
  for (const vn of varNodes) {
    const fill = vn.val ? pal.emeraldSoft : pal.crimsonSoft;
    const stroke = vn.val ? pal.emerald : pal.crimson;
    ctx.beginPath();
    ctx.arc(vn.x, vn.y, compact ? 15 : 17, 0, TWO_PI);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.font = `700 ${compact ? 9.5 : 10.5}px ${FONT_MONO}`;
    ctx.fillStyle = stroke;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${vn.name}=${vn.val ? 'T' : 'F'}`, vn.x, vn.y + 0.5);
  }

  // Draw LHS & RHS gate boxes
  const boxW = compact ? 68 : 78;
  const boxH = compact ? 34 : 38;
  for (const gn of [lhsNode, rhsNode]) {
    const fill = gn.val ? pal.emeraldSoft : pal.crimsonSoft;
    const stroke = gn.val ? pal.emerald : pal.crimson;
    drawRoundedRect(ctx, gn.x - boxW * 0.5, gn.y - boxH * 0.5, boxW, boxH, 8);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.font = `700 ${compact ? 9 : 10}px ${FONT_MONO}`;
    ctx.fillStyle = pal.ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(gn.label, gn.x, gn.y - 6);
    ctx.fillStyle = stroke;
    ctx.fillText(gn.val ? '真 (T)' : '假 (F)', gn.x, gn.y + 8);
  }

  // Draw equivalence node
  const outR = compact ? 20 : 23;
  ctx.beginPath();
  ctx.arc(outNode.x, outNode.y, outR, 0, TWO_PI);
  ctx.fillStyle = outNode.val ? pal.emeraldSoft : pal.crimsonSoft;
  ctx.fill();
  ctx.strokeStyle = outNode.val ? pal.emerald : pal.crimson;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.font = `700 ${compact ? 11 : 12}px ${FONT_MONO}`;
  ctx.fillStyle = outNode.val ? pal.emerald : pal.crimson;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(outNode.val ? 'T ✓' : 'F ✗', outNode.x, outNode.y + 0.5);

  // Bottom caption
  ctx.font = `500 ${compact ? 9 : 10}px ${FONT_SANS}`;
  ctx.fillStyle = pal.ink2;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillText(tt.gateDesc, x0 + w * 0.5, y0 + h - 7);

  ctx.restore();
}

function drawDominoPanel(ctx, x0, y0, w, h, pal, domSim, animProgress) {
  const compact = w < 260;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, y0, w, h);
  ctx.clip();

  ctx.font = `700 ${compact ? 10 : 11}px ${FONT_SANS}`;
  ctx.fillStyle = pal.ink2;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(`数学归纳法多米诺 (N=${domSim.count})`, x0 + 10, y0 + 7);

  const statusText = domSim.reachesEnd ? '归纳链完整 ✓' : `第 ${domSim.brokenStep} 步断开 ✗`;
  drawPill(
    ctx,
    x0 + w - (compact ? 48 : 54),
    y0 + 14,
    statusText,
    domSim.reachesEnd ? pal.emeraldSoft : pal.crimsonSoft,
    domSim.reachesEnd ? pal.emerald : pal.crimson,
    domSim.reachesEnd ? pal.emerald : pal.crimson,
    `700 ${compact ? 8.5 : 9.5}px ${FONT_SANS}`,
    6,
    18
  );

  const floorY = y0 + h - 38;
  const padX = 22;
  const spanW = Math.max(120, w - padX * 2);
  const stepX = spanW / Math.max(1, domSim.count);
  const domW = clamp(stepX * 0.34, 7, 15);
  const domH = clamp(h * 0.42, 46, 86);

  // Floor line
  ctx.strokeStyle = pal.axis;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(x0 + 12, floorY);
  ctx.lineTo(x0 + w - 12, floorY);
  ctx.stroke();

  const maxFallen = domSim.fallenCount;
  const waveHead = animProgress * domSim.count;

  for (let i = 0; i < domSim.count; i++) {
    const st = domSim.states[i];
    const pivotX = x0 + padX + (i + 0.35) * stepX;

    let fallFrac = 0;
    if (st.falls && animProgress > 0) {
      fallFrac = clamp(waveHead - i, 0, 1);
      // Smooth ease-out
      fallFrac = 1 - (1 - fallFrac) * (1 - fallFrac);
    }

    const maxAngle = i === maxFallen - 1 && !domSim.reachesEnd ? 1.18 : 1.08;
    const angle = fallFrac * maxAngle;

    ctx.save();
    ctx.translate(pivotX, floorY);
    ctx.rotate(angle);

    drawRoundedRect(ctx, -domW * 0.5, -domH, domW, domH, 3);
    if (fallFrac > 0.15) {
      ctx.fillStyle = pal.emeraldSoft;
      ctx.strokeStyle = pal.emerald;
    } else if (!st.falls && animProgress > 0.05) {
      ctx.fillStyle = pal.crimsonSoft;
      ctx.strokeStyle = pal.crimson;
    } else {
      ctx.fillStyle = pal.accentSoft;
      ctx.strokeStyle = pal.accent;
    }
    ctx.lineWidth = 1.4;
    ctx.fill();
    ctx.stroke();

    // Domino center dot
    ctx.beginPath();
    ctx.arc(0, -domH * 0.5, Math.min(2.4, domW * 0.2), 0, TWO_PI);
    ctx.fillStyle = ctx.strokeStyle;
    ctx.fill();
    ctx.restore();

    // Label P(i)
    ctx.font = `600 ${compact ? 8 : 9}px ${FONT_MONO}`;
    ctx.fillStyle = st.falls && animProgress > 0 ? pal.emerald : pal.ink3;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    if (domSim.count <= 9 || i % 2 === 0 || i === domSim.count - 1) {
      ctx.fillText(`P${i}`, pivotX, floorY + 6);
    }

    // Break barrier marker
    if (st.brokenAfter) {
      const bx = pivotX + stepX * 0.52;
      ctx.save();
      ctx.strokeStyle = pal.crimson;
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(bx, floorY - domH - 12);
      ctx.lineTo(bx, floorY + 2);
      ctx.stroke();
      ctx.restore();

      drawPill(
        ctx,
        bx,
        floorY - domH - 16,
        '断链',
        pal.crimsonSoft,
        pal.crimson,
        pal.crimson,
        `700 8.5px ${FONT_SANS}`,
        5,
        15
      );
    }
  }

  // Bottom hint
  ctx.font = `500 ${compact ? 8.5 : 9.5}px ${FONT_SANS}`;
  ctx.fillStyle = pal.ink3;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillText(
    domSim.reachesEnd
      ? '奠基 P(0) 成立且 ∀k, P(k)⇒P(k+1) 完整传递'
      : `P(${domSim.brokenStep - 1})⇒P(${domSim.brokenStep}) 断裂，后续骨牌保持直立`,
    x0 + w * 0.5,
    y0 + h - 6
  );

  ctx.restore();
}

function drawPigeonholePanel(ctx, x0, y0, w, h, pal, ph) {
  const compact = w < 260;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, y0, w, h);
  ctx.clip();

  ctx.font = `700 ${compact ? 10 : 11}px ${FONT_SANS}`;
  ctx.fillStyle = pal.ink2;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(`鸽巢原理 (${ph.pigeons} 鸽 → ${ph.holes} 巢)`, x0 + 10, y0 + 7);

  drawPill(
    ctx,
    x0 + w - (compact ? 48 : 54),
    y0 + 14,
    `下界 ⌈m/n⌉=${ph.lowerBound}`,
    pal.amberSoft,
    pal.amber,
    pal.amber,
    `700 ${compact ? 8.5 : 9.5}px ${FONT_MONO}`,
    6,
    18
  );

  const padX = 14;
  const topY = y0 + 34;
  const botY = y0 + h - 26;
  const availH = Math.max(70, botY - topY);
  const gap = 8;
  const bucketW = (w - padX * 2 - gap * (ph.holes - 1)) / ph.holes;

  for (let i = 0; i < ph.holes; i++) {
    const count = ph.distribution[i];
    const isCollision = count >= 2;
    const isMax = count === ph.maxBucket && count >= ph.lowerBound;
    const bx = x0 + padX + i * (bucketW + gap);

    drawRoundedRect(ctx, bx, topY, bucketW, availH, 8);
    ctx.fillStyle = isCollision ? pal.crimsonSoft : pal.bgSubtle;
    ctx.fill();
    ctx.strokeStyle = isMax ? pal.crimson : isCollision ? pal.amber : pal.axis;
    ctx.lineWidth = isMax ? 1.8 : 1.1;
    ctx.stroke();

    // Bucket label at bottom
    ctx.font = `600 ${compact ? 8.5 : 9.5}px ${FONT_MONO}`;
    ctx.fillStyle = isCollision ? pal.crimson : pal.ink2;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(`#${i + 1} (${count})`, bx + bucketW * 0.5, topY + availH - 5);

    // Draw pigeon tokens inside bucket
    const cols = bucketW > 56 ? 3 : 2;
    const tokenR = clamp(Math.min(bucketW / (cols * 2.8), 9), 4.5, 8.5);
    const cellW = (bucketW - 10) / cols;
    const startY = topY + 14;
    const rowStep = tokenR * 2.35;

    for (let p = 0; p < count; p++) {
      const col = p % cols;
      const row = Math.floor(p / cols);
      const px = bx + 5 + cellW * (col + 0.5);
      const py = startY + row * rowStep;
      if (py + tokenR > topY + availH - 18) break;

      ctx.beginPath();
      ctx.arc(px, py, tokenR, 0, TWO_PI);
      ctx.fillStyle = isCollision ? pal.crimson : pal.accent;
      ctx.fill();

      // Subtle inner highlight
      ctx.beginPath();
      ctx.arc(px - tokenR * 0.25, py - tokenR * 0.25, tokenR * 0.28, 0, TWO_PI);
      ctx.fillStyle = pal.bg;
      ctx.globalAlpha = 0.65;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  ctx.font = `500 ${compact ? 8.5 : 9.5}px ${FONT_SANS}`;
  ctx.fillStyle = pal.ink3;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillText(
    `实际最大单巢 = ${ph.maxBucket} ≥ ⌈${ph.pigeons}/${ph.holes}⌉ = ${ph.lowerBound}，红框标识必然碰撞巢`,
    x0 + w * 0.5,
    y0 + h - 6
  );

  ctx.restore();
}

function mountLogicProofLab(containerEl) {
  ensureLocalStyles();
  const shell = createLabShell(containerEl, {
    title: '数理逻辑实验室 · 命题推演与归纳鸽巢',
    badge: '公理 / 逻辑推演',
    stageClass: 'af-fnd-stage',
    dragTip: '点击真值表行可高亮推演',
  });

  const tabBar = document.createElement('div');
  tabBar.className = 'af-sb-tabs';
  tabBar.innerHTML = `
    <button type="button" class="af-sb-tab is-active" data-mode="truth">真值矩阵与等价推演</button>
    <button type="button" class="af-sb-tab" data-mode="induction">归纳多米诺 & 鸽巢</button>
  `;
  const badgeEl = shell.headEl.querySelector('.af-sb-badge');
  shell.headEl.insertBefore(tabBar, badgeEl);

  const state = {
    mode: 'truth',
    formulaId: 'contrapositive',
    activeRow: 0,
    hitRows: [],
    // Mode B
    dominoCount: 8,
    brokenStep: 0,
    dominoPlaying: false,
    dominoProgress: 1,
    holes: 4,
    extraPigeons: 3,
    pigeonMode: 'uniform',
    pigeonSeed: 2026,
  };

  shell.controlsEl.innerHTML = `
    <div class="af-sb-presets" data-panel="truth">
      ${LOGIC_FORMULAS.map(
        (f) =>
          `<button type="button" class="af-sb-btn${f.id === state.formulaId ? ' is-active' : ''}" data-formula="${f.id}">${f.label}</button>`
      ).join('')}
    </div>
    <div class="af-sb-presets" data-panel="truth" data-role="var-toggles"></div>

    <div class="af-sb-presets" data-panel="induction" style="display:none">
      <button type="button" class="af-sb-btn is-on" data-act="push-domino">▶ 推倒 P(0)</button>
      <button type="button" class="af-sb-btn" data-act="shuffle-pigeon">随机分鸽 / 均匀对比</button>
    </div>
    <div class="af-sb-ctrl" data-panel="induction" style="display:none">
      <label for="af-fnd-dom-n">骨牌数 N</label>
      <input id="af-fnd-dom-n" type="range" min="4" max="12" step="1" value="${state.dominoCount}" />
      <span class="af-sb-val" data-val="dom-n">${state.dominoCount}</span>
    </div>
    <div class="af-sb-ctrl" data-panel="induction" style="display:none">
      <label for="af-fnd-dom-brk">断开步骤 k</label>
      <input id="af-fnd-dom-brk" type="range" min="0" max="${state.dominoCount - 1}" step="1" value="${state.brokenStep}" />
      <span class="af-sb-val" data-val="dom-brk">无断</span>
    </div>
    <div class="af-sb-ctrl" data-panel="induction" style="display:none">
      <label for="af-fnd-holes">抽屉数 n</label>
      <input id="af-fnd-holes" type="range" min="2" max="6" step="1" value="${state.holes}" />
      <span class="af-sb-val" data-val="holes">${state.holes}</span>
    </div>
    <div class="af-sb-ctrl" data-panel="induction" style="display:none">
      <label for="af-fnd-extra">多出鸽数 k</label>
      <input id="af-fnd-extra" type="range" min="1" max="8" step="1" value="${state.extraPigeons}" />
      <span class="af-sb-val" data-val="extra">+${state.extraPigeons}</span>
    </div>
  `;

  const tabBtns = tabBar.querySelectorAll('.af-sb-tab');
  const truthPanels = shell.controlsEl.querySelectorAll('[data-panel="truth"]');
  const indPanels = shell.controlsEl.querySelectorAll('[data-panel="induction"]');
  const formulaBtns = shell.controlsEl.querySelectorAll('[data-formula]');
  const varTogglesEl = shell.controlsEl.querySelector('[data-role="var-toggles"]');

  const pushDominoBtn = shell.controlsEl.querySelector('[data-act="push-domino"]');
  const shufflePigeonBtn = shell.controlsEl.querySelector('[data-act="shuffle-pigeon"]');
  const domNSlider = shell.controlsEl.querySelector('#af-fnd-dom-n');
  const domNVal = shell.controlsEl.querySelector('[data-val="dom-n"]');
  const domBrkSlider = shell.controlsEl.querySelector('#af-fnd-dom-brk');
  const domBrkVal = shell.controlsEl.querySelector('[data-val="dom-brk"]');
  const holesSlider = shell.controlsEl.querySelector('#af-fnd-holes');
  const holesVal = shell.controlsEl.querySelector('[data-val="holes"]');
  const extraSlider = shell.controlsEl.querySelector('#af-fnd-extra');
  const extraVal = shell.controlsEl.querySelector('[data-val="extra"]');

  let rafId = 0;
  let lastTs = 0;
  let disposed = false;

  function renderVarToggleButtons(tt) {
    const row = tt.rows[state.activeRow] || tt.rows[0];
    varTogglesEl.innerHTML =
      `<span class="af-fnd-ctrl-label">切换真值:</span>` +
      tt.vars
        .map((v) => {
          const val = row.assignments[v];
          return `<button type="button" class="af-sb-btn${val ? ' is-active' : ''}" data-var="${v}">${v}=${val ? 'T' : 'F'}</button>`;
        })
        .join('');

    varTogglesEl.querySelectorAll('[data-var]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const varName = btn.dataset.var;
        const curr = tt.rows[state.activeRow].assignments;
        const next = { ...curr, [varName]: !curr[varName] };
        const foundIdx = tt.rows.findIndex((r) =>
          tt.vars.every((vn) => r.assignments[vn] === next[vn])
        );
        if (foundIdx >= 0) {
          state.activeRow = foundIdx;
          redraw();
        }
      });
    });
  }

  function redraw() {
    if (disposed) return;
    const pal = readThemePalette();
    const { ctx, width, height } = setupCanvasContext(shell.canvas);
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, width, height);

    const stacked = width < 520;

    if (state.mode === 'truth') {
      const tt = evaluateTruthTable(state.formulaId);
      state.activeRow = clamp(state.activeRow, 0, tt.rows.length - 1);
      renderVarToggleButtons(tt);

      if (stacked) {
        const topH = Math.round(height * 0.54);
        drawLogicTruthPanel(ctx, 0, 0, width, topH, pal, tt, state.activeRow, state.hitRows);
        drawPanelDivider(ctx, 10, topH, width - 10, topH, pal);
        drawLogicGatePanel(ctx, 0, topH, width, height - topH, pal, tt, state.activeRow);
      } else {
        const leftW = Math.round(width * 0.54);
        drawLogicTruthPanel(ctx, 0, 0, leftW, height, pal, tt, state.activeRow, state.hitRows);
        drawPanelDivider(ctx, leftW, 10, leftW, height - 10, pal);
        drawLogicGatePanel(ctx, leftW, 0, width - leftW, height, pal, tt, state.activeRow);
      }

      const row = tt.rows[state.activeRow];
      const assignStr = tt.vars.map((v) => `${v}=${row.assignments[v] ? 'T' : 'F'}`).join(', ');
      shell.metricsEl.innerHTML = `
        <span class="af-sb-metric">当前指派<strong>${assignStr}</strong></span>
        <span class="af-sb-metric af-sb-metric--accent">左式 ${tt.lhsLabel}<strong>${row.lhs ? 'T' : 'F'}</strong></span>
        <span class="af-sb-metric af-sb-metric--amber">右式 ${tt.rhsLabel}<strong>${row.rhs ? 'T' : 'F'}</strong></span>
        <span class="af-sb-metric af-sb-metric--emerald">重言式检验<strong>${tt.isTautology ? '全行恒真 (Tautology) ✓' : '存在反例 ✗'}</strong></span>
      `;
      shell.setFormula(tt.tex);
      shell.setHint('点击左侧真值表任意行或上方变量按钮切换真值指派，右侧同步渲染逻辑门信号流向与恒真等价验证。');
    } else {
      const domSim = simulateDominoInduction(state.dominoCount, state.brokenStep);
      const ph = computePigeonhole(
        state.holes + state.extraPigeons,
        state.holes,
        state.pigeonMode,
        state.pigeonSeed
      );

      if (stacked) {
        const topH = Math.round(height * 0.5);
        drawDominoPanel(ctx, 0, 0, width, topH, pal, domSim, state.dominoProgress);
        drawPanelDivider(ctx, 10, topH, width - 10, topH, pal);
        drawPigeonholePanel(ctx, 0, topH, width, height - topH, pal, ph);
      } else {
        const leftW = Math.round(width * 0.52);
        drawDominoPanel(ctx, 0, 0, leftW, height, pal, domSim, state.dominoProgress);
        drawPanelDivider(ctx, leftW, 10, leftW, height - 10, pal);
        drawPigeonholePanel(ctx, leftW, 0, width - leftW, height, pal, ph);
      }

      shell.metricsEl.innerHTML = `
        <span class="af-sb-metric af-sb-metric--emerald">倒下骨牌<strong>${domSim.fallenCount} / ${domSim.count}</strong></span>
        <span class="af-sb-metric ${domSim.reachesEnd ? 'af-sb-metric--emerald' : 'af-sb-metric--crimson'}">归纳结论<strong>${domSim.reachesEnd ? '∀n, P(n) 成立 ✓' : `卡在 P(${domSim.brokenStep - 1}) ✗`}</strong></span>
        <span class="af-sb-metric af-sb-metric--amber">鸽巢下界 ⌈m/n⌉<strong>⌈${ph.pigeons}/${ph.holes}⌉ = ${ph.lowerBound}</strong></span>
        <span class="af-sb-metric af-sb-metric--crimson">碰撞抽屉数<strong>${ph.collidingBuckets.length} / ${ph.holes}</strong></span>
      `;
      shell.setFormula(
        '\\big(P(0) \\land \\forall k(P(k)\\Rightarrow P(k+1))\\big) \\Rightarrow \\forall n\\,P(n), \\quad \\max_i |B_i| \\ge \\left\\lceil \\frac{m}{n} \\right\\rceil'
      );
      shell.setHint('点击「推倒 P(0)」观看归纳连锁倾倒，尝试断开第 k 步观察归纳假设缺口；右侧调整抽屉数与鸽数验证鸽巢下界必然碰撞。');
    }
  }

  tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.mode = btn.dataset.mode;
      tabBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.mode === state.mode));
      truthPanels.forEach((el) => {
        el.style.display = state.mode === 'truth' ? '' : 'none';
      });
      indPanels.forEach((el) => {
        el.style.display = state.mode === 'induction' ? '' : 'none';
      });
      if (shell.dragTipEl) {
        shell.dragTipEl.style.display = state.mode === 'truth' ? '' : 'none';
      }
      redraw();
    });
  });

  formulaBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.formulaId = btn.dataset.formula;
      state.activeRow = 0;
      formulaBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.formula === state.formulaId));
      redraw();
    });
  });

  pushDominoBtn.addEventListener('click', () => {
    state.dominoProgress = 0;
    state.dominoPlaying = true;
    redraw();
  });

  shufflePigeonBtn.addEventListener('click', () => {
    if (state.pigeonMode === 'uniform') {
      state.pigeonMode = 'seeded';
      state.pigeonSeed = (state.pigeonSeed + 97) % 99991;
      shufflePigeonBtn.classList.add('is-active');
    } else {
      state.pigeonMode = 'uniform';
      shufflePigeonBtn.classList.remove('is-active');
    }
    redraw();
  });

  domNSlider.addEventListener('input', () => {
    state.dominoCount = Number(domNSlider.value);
    domNVal.textContent = String(state.dominoCount);
    domBrkSlider.max = String(state.dominoCount - 1);
    if (state.brokenStep >= state.dominoCount) {
      state.brokenStep = 0;
      domBrkSlider.value = '0';
      domBrkVal.textContent = '无断';
    }
    state.dominoProgress = 1;
    state.dominoPlaying = false;
    redraw();
  });

  domBrkSlider.addEventListener('input', () => {
    state.brokenStep = Number(domBrkSlider.value);
    domBrkVal.textContent = state.brokenStep === 0 ? '无断' : `k=${state.brokenStep}`;
    state.dominoProgress = 0;
    state.dominoPlaying = true;
    redraw();
  });

  holesSlider.addEventListener('input', () => {
    state.holes = Number(holesSlider.value);
    holesVal.textContent = String(state.holes);
    redraw();
  });

  extraSlider.addEventListener('input', () => {
    state.extraPigeons = Number(extraSlider.value);
    extraVal.textContent = `+${state.extraPigeons}`;
    redraw();
  });

  const onPointerDown = (ev) => {
    if (state.mode !== 'truth') return;
    const rect = shell.canvas.getBoundingClientRect();
    const x = ev.clientX - rect.left;
    const y = ev.clientY - rect.top;
    for (const hr of state.hitRows) {
      if (x >= hr.x && x <= hr.x + hr.w && y >= hr.y && y <= hr.y + hr.h) {
        state.activeRow = hr.rowIndex;
        redraw();
        return;
      }
    }
  };

  const onPointerMove = (ev) => {
    if (state.mode !== 'truth') {
      shell.canvas.style.cursor = 'default';
      return;
    }
    const rect = shell.canvas.getBoundingClientRect();
    const x = ev.clientX - rect.left;
    const y = ev.clientY - rect.top;
    const over = state.hitRows.some(
      (hr) => x >= hr.x && x <= hr.x + hr.w && y >= hr.y && y <= hr.y + hr.h
    );
    shell.canvas.style.cursor = over ? 'pointer' : 'default';
  };

  shell.canvas.addEventListener('pointerdown', onPointerDown);
  shell.canvas.addEventListener('pointermove', onPointerMove);

  function tick(ts) {
    if (disposed) return;
    const dt = lastTs ? Math.min(0.06, Math.max(0, (ts - lastTs) / 1000)) : 0.016;
    lastTs = ts;
    if (state.mode === 'induction' && state.dominoPlaying) {
      state.dominoProgress += dt * 0.62;
      if (state.dominoProgress >= 1.15) {
        state.dominoProgress = 1.15;
        state.dominoPlaying = false;
      }
      redraw();
    }
    rafId = window.requestAnimationFrame(tick);
  }

  const unbindObservers = bindThemeAndResize(containerEl, redraw);
  redraw();
  rafId = window.requestAnimationFrame(tick);

  return () => {
    disposed = true;
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    shell.canvas.removeEventListener('pointerdown', onPointerDown);
    shell.canvas.removeEventListener('pointermove', onPointerMove);
    unbindObservers();
  };
}

// ============================================================================
// LAB 2 RENDERER & MOUNT: euclidean_crt
// ============================================================================

function drawEuclideanTilingPanel(ctx, x0, y0, w, h, pal, tiling) {
  const compact = w < 260;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, y0, w, h);
  ctx.clip();

  ctx.font = `700 ${compact ? 10 : 11}px ${FONT_SANS}`;
  ctx.fillStyle = pal.ink2;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(`几何正方形剖分 (${tiling.a} × ${tiling.b})`, x0 + 10, y0 + 7);

  const padX = 16;
  const topY = y0 + 30;
  const botPad = 24;
  const availW = Math.max(80, w - padX * 2);
  const availH = Math.max(80, h - (topY - y0) - botPad);

  const scale = Math.min(availW / tiling.a, availH / tiling.b);
  const drawW = tiling.a * scale;
  const drawH = tiling.b * scale;
  const ox = x0 + (w - drawW) * 0.5;
  const oy = topY + (availH - drawH) * 0.5;

  const stepColors = [
    pal.accent,
    pal.emerald,
    pal.amber,
    pal.violet,
    pal.cyan,
    pal.crimson,
  ];
  const stepFills = [
    pal.accentSoft,
    pal.emeraldSoft,
    pal.amberSoft,
    pal.isDark ? 'rgba(167,139,250,0.16)' : 'rgba(124,58,237,0.11)',
    pal.isDark ? 'rgba(56,189,248,0.16)' : 'rgba(3,105,161,0.11)',
    pal.crimsonSoft,
  ];

  // Outer rectangle border
  ctx.fillStyle = pal.bgSubtle;
  ctx.fillRect(ox, oy, drawW, drawH);

  for (const sq of tiling.squares) {
    const sx = ox + sq.x * scale;
    const sy = oy + sq.y * scale;
    const ss = sq.size * scale;
    const cIdx = sq.stepIndex % stepColors.length;

    ctx.fillStyle = stepFills[cIdx];
    ctx.fillRect(sx, sy, ss, ss);
    ctx.strokeStyle = stepColors[cIdx];
    ctx.lineWidth = Math.max(1, Math.min(1.8, ss * 0.04));
    ctx.strokeRect(sx + 0.5, sy + 0.5, Math.max(0, ss - 1), Math.max(0, ss - 1));

    if (ss >= 24) {
      ctx.font = `700 ${ss >= 44 ? 10 : 8.5}px ${FONT_MONO}`;
      ctx.fillStyle = stepColors[cIdx];
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${sq.size}`, sx + ss * 0.5, sy + ss * 0.5 - (ss >= 44 ? 5 : 0));
      if (ss >= 44 && sq.copyIndex === 0) {
        ctx.font = `600 8px ${FONT_MONO}`;
        ctx.fillStyle = pal.ink2;
        ctx.fillText(`q${sq.stepIndex + 1}=${sq.quotient}`, sx + ss * 0.5, sy + ss * 0.5 + 8);
      }
    }
  }

  ctx.strokeStyle = pal.ink2;
  ctx.lineWidth = 1.4;
  ctx.strokeRect(ox, oy, drawW, drawH);

  // Dimension footer
  ctx.font = `600 ${compact ? 9 : 10}px ${FONT_MONO}`;
  ctx.fillStyle = pal.ink2;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillText(`末步最大公约正方形边长 = gcd(${tiling.a}, ${tiling.b}) = ${tiling.gcd}`, x0 + w * 0.5, y0 + h - 6);

  ctx.restore();
}

function drawBezoutPanel(ctx, x0, y0, w, h, pal, eg) {
  const compact = w < 260;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, y0, w, h);
  ctx.clip();

  ctx.font = `700 ${compact ? 10 : 11}px ${FONT_SANS}`;
  ctx.fillStyle = pal.ink2;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('辗转相除与扩展欧几里得回代', x0 + 10, y0 + 7);

  const padX = 12;
  let curY = y0 + 28;
  const maxStepsToShow = Math.min(eg.steps.length, compact ? 5 : 6);
  const lineH = Math.min(24, (h - 92) / Math.max(1, maxStepsToShow));

  ctx.font = `500 ${compact ? 9 : 10}px ${FONT_MONO}`;
  ctx.textBaseline = 'middle';

  for (let i = 0; i < maxStepsToShow; i++) {
    const st = eg.steps[i];
    const isLast = i === eg.steps.length - 1;
    const ry = curY + i * lineH;

    drawRoundedRect(ctx, x0 + padX, ry, w - padX * 2, lineH - 3, 5);
    ctx.fillStyle = isLast ? pal.emeraldSoft : pal.bgSubtle;
    ctx.fill();

    ctx.textAlign = 'left';
    ctx.fillStyle = isLast ? pal.emerald : pal.ink;
    const eqText = `${st.dividend} = ${st.quotient}×${st.divisor} + ${st.remainder}`;
    ctx.fillText(eqText, x0 + padX + 8, ry + (lineH - 3) * 0.5 + 0.5);

    ctx.textAlign = 'right';
    ctx.fillStyle = pal.ink3;
    ctx.fillText(`r${st.step}=${st.remainder}`, x0 + w - padX - 8, ry + (lineH - 3) * 0.5 + 0.5);
  }

  if (eg.steps.length > maxStepsToShow) {
    ctx.font = `500 9px ${FONT_MONO}`;
    ctx.fillStyle = pal.ink3;
    ctx.textAlign = 'center';
    ctx.fillText(`… 共 ${eg.steps.length} 步 (余数归零)`, x0 + w * 0.5, curY + maxStepsToShow * lineH + 4);
  }

  // Bézout verification card at bottom
  const cardH = 50;
  const cardY = y0 + h - cardH - 10;
  drawRoundedRect(ctx, x0 + padX, cardY, w - padX * 2, cardH, 8);
  ctx.fillStyle = eg.verified ? pal.accentSoft : pal.crimsonSoft;
  ctx.fill();
  ctx.strokeStyle = eg.verified ? pal.accent : pal.crimson;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  ctx.font = `700 ${compact ? 9 : 10}px ${FONT_SANS}`;
  ctx.fillStyle = pal.accent;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('裴蜀恒等式实时验算 (Bézout)', x0 + padX + 10, cardY + 7);

  ctx.font = `700 ${compact ? 9.5 : 11}px ${FONT_MONO}`;
  ctx.fillStyle = pal.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  const ySign = eg.y >= 0 ? '+' : '-';
  const bezLine = `${eg.a}×(${eg.x}) ${ySign} ${eg.b}×${Math.abs(eg.y)} = ${eg.gcd} ${eg.verified ? '✓' : '✗'}`;
  ctx.fillText(bezLine, x0 + w * 0.5, cardY + cardH - 8);

  ctx.restore();
}

function drawCrtClocksAndLine(ctx, width, height, pal, crt, animAngle) {
  const compact = width < 440;
  ctx.save();

  ctx.font = `700 ${compact ? 10 : 11}px ${FONT_SANS}`;
  ctx.fillStyle = pal.ink2;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(`中国剩余定理 (CRT) 同余时钟齿轮 · M = ${crt.M}`, 12, 8);

  const clockAreaTop = 30;
  const clockAreaH = Math.round(height * 0.56);
  const colors = [pal.accent, pal.emerald, pal.amber];
  const softs = [pal.accentSoft, pal.emeraldSoft, pal.amberSoft];
  const n = crt.terms.length;
  const slotW = (width - 20) / n;
  const R = clamp(Math.min(slotW * 0.36, clockAreaH * 0.36), 34, 62);

  for (let i = 0; i < n; i++) {
    const t = crt.terms[i];
    const cx = 10 + slotW * (i + 0.5);
    const cy = clockAreaTop + clockAreaH * 0.48;
    const col = colors[i % colors.length];
    const soft = softs[i % softs.length];

    // Subtle gear teeth around circle
    ctx.save();
    ctx.translate(cx, cy);
    const teeth = t.m * 2;
    ctx.strokeStyle = col;
    ctx.globalAlpha = 0.28;
    ctx.lineWidth = 2;
    for (let k = 0; k < teeth; k++) {
      const ang = -Math.PI * 0.5 + (k / teeth) * TWO_PI + animAngle * (i % 2 === 0 ? 1 : -1) * 0.15;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * (R + 1), Math.sin(ang) * (R + 1));
      ctx.lineTo(Math.cos(ang) * (R + 5), Math.sin(ang) * (R + 5));
      ctx.stroke();
    }
    ctx.restore();

    // Clock face
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, TWO_PI);
    ctx.fillStyle = soft;
    ctx.fill();
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Residue ticks & numbers
    for (let r = 0; r < t.m; r++) {
      const ang = -Math.PI * 0.5 + (r / t.m) * TWO_PI;
      const isTarget = r === t.a;
      const tx = cx + Math.cos(ang) * (R - 11);
      const ty = cy + Math.sin(ang) * (R - 11);

      if (isTarget) {
        ctx.beginPath();
        ctx.arc(tx, ty, 8.5, 0, TWO_PI);
        ctx.fillStyle = col;
        ctx.fill();
      }

      ctx.font = `${isTarget ? 700 : 500} ${compact ? 8 : 9}px ${FONT_MONO}`;
      ctx.fillStyle = isTarget ? pal.bg : pal.ink2;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(r), tx, ty + 0.5);
    }

    // Hand pointing to a_i
    const targetAng = -Math.PI * 0.5 + (t.a / t.m) * TWO_PI;
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(targetAng) * (R - 19), cy + Math.sin(targetAng) * (R - 19));
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, 3.5, 0, TWO_PI);
    ctx.fillStyle = col;
    ctx.fill();

    // Label below clock
    ctx.font = `700 ${compact ? 8.5 : 9.5}px ${FONT_MONO}`;
    ctx.fillStyle = col;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(`x≡${t.a} (mod ${t.m})`, cx, cy + R + 9);
  }

  // Bottom Mod-M Number Line + Decomposition
  const lineTop = clockAreaTop + clockAreaH + 10;
  drawPanelDivider(ctx, 12, lineTop - 4, width - 12, lineTop - 4, pal);

  const linePad = 24;
  const lineW = Math.max(120, width - linePad * 2);
  const axisY = lineTop + 34;

  // Number line track
  ctx.strokeStyle = pal.axis;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(linePad, axisY);
  ctx.lineTo(linePad + lineW, axisY);
  ctx.stroke();

  // Quarter ticks on [0, M]
  ctx.font = `500 8.5px ${FONT_MONO}`;
  ctx.fillStyle = pal.ink3;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  for (let k = 0; k <= 4; k++) {
    const val = Math.round((k / 4) * crt.M);
    const tx = linePad + (k / 4) * lineW;
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(tx, axisY - 4);
    ctx.lineTo(tx, axisY + 4);
    ctx.stroke();
    ctx.fillText(String(val), tx, axisY + 7);
  }

  // Unique solution marker x on [0, M-1]
  const xPos = linePad + (crt.x / crt.M) * lineW;
  ctx.beginPath();
  ctx.arc(xPos, axisY, 6.5, 0, TWO_PI);
  ctx.fillStyle = pal.crimson;
  ctx.fill();
  ctx.strokeStyle = pal.bg;
  ctx.lineWidth = 1.8;
  ctx.stroke();

  drawPill(
    ctx,
    clamp(xPos, linePad + 36, linePad + lineW - 36),
    axisY - 19,
    `唯一解 x = ${crt.x}`,
    pal.crimsonSoft,
    pal.crimson,
    pal.crimson,
    `700 ${compact ? 9 : 10}px ${FONT_MONO}`,
    7,
    18
  );

  // Explicit CRT decomposition formula
  const sumStr = crt.terms
    .map((t) => `${t.a}·${t.Mi}·${t.yi}`)
    .join(' + ');
  ctx.font = `600 ${compact ? 8.5 : 9.5}px ${FONT_MONO}`;
  ctx.fillStyle = pal.ink2;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillText(
    `x ≡ (${sumStr}) ≡ ${crt.rawSum} ≡ ${crt.x} (mod ${crt.M})`,
    width * 0.5,
    height - 8
  );

  ctx.restore();
}

function mountEuclideanCrtLab(containerEl) {
  ensureLocalStyles();
  const shell = createLabShell(containerEl, {
    title: '初等数论实验室 · 欧几里得剖分与同余齿轮',
    badge: '数论 / 辗转相除 & CRT',
    stageClass: 'af-fnd-stage',
  });

  const tabBar = document.createElement('div');
  tabBar.className = 'af-sb-tabs';
  tabBar.innerHTML = `
    <button type="button" class="af-sb-tab is-active" data-mode="euclid">欧几里得剖分 & 裴蜀</button>
    <button type="button" class="af-sb-tab" data-mode="crt">中国剩余定理 CRT 齿轮</button>
  `;
  const badgeEl = shell.headEl.querySelector('.af-sb-badge');
  shell.headEl.insertBefore(tabBar, badgeEl);

  const initCrt = CRT_PRESETS[0];
  const state = {
    mode: 'euclid',
    a: 89,
    b: 55,
    euclidPreset: 'fib',
    crtPresetId: initCrt.id,
    moduli: [...initCrt.moduli],
    remainders: [...initCrt.defaults],
    gearPhase: 0,
  };

  shell.controlsEl.innerHTML = `
    <div class="af-sb-presets" data-panel="euclid">
      ${EUCLIDEAN_PRESETS.map(
        (p) =>
          `<button type="button" class="af-sb-btn${p.id === state.euclidPreset ? ' is-active' : ''}" data-euc-preset="${p.id}">${p.label}</button>`
      ).join('')}
    </div>
    <div class="af-sb-ctrl" data-panel="euclid">
      <label for="af-euc-a">整数 a</label>
      <input id="af-euc-a" type="range" min="6" max="120" step="1" value="${state.a}" />
      <span class="af-sb-val" data-val="euc-a">${state.a}</span>
    </div>
    <div class="af-sb-ctrl" data-panel="euclid">
      <label for="af-euc-b">整数 b</label>
      <input id="af-euc-b" type="range" min="6" max="120" step="1" value="${state.b}" />
      <span class="af-sb-val" data-val="euc-b">${state.b}</span>
    </div>

    <div class="af-sb-presets" data-panel="crt" style="display:none">
      ${CRT_PRESETS.map(
        (p) =>
          `<button type="button" class="af-sb-btn${p.id === state.crtPresetId ? ' is-active' : ''}" data-crt-preset="${p.id}">${p.label}</button>`
      ).join('')}
    </div>
    <div class="af-sb-ctrl" data-panel="crt" style="display:none">
      <label for="af-crt-r0" data-lbl="r0">余数 a₁ (mod ${state.moduli[0]})</label>
      <input id="af-crt-r0" type="range" min="0" max="${state.moduli[0] - 1}" step="1" value="${state.remainders[0]}" />
      <span class="af-sb-val" data-val="r0">${state.remainders[0]}</span>
    </div>
    <div class="af-sb-ctrl" data-panel="crt" style="display:none">
      <label for="af-crt-r1" data-lbl="r1">余数 a₂ (mod ${state.moduli[1]})</label>
      <input id="af-crt-r1" type="range" min="0" max="${state.moduli[1] - 1}" step="1" value="${state.remainders[1]}" />
      <span class="af-sb-val" data-val="r1">${state.remainders[1]}</span>
    </div>
    <div class="af-sb-ctrl" data-panel="crt" style="display:none">
      <label for="af-crt-r2" data-lbl="r2">余数 a₃ (mod ${state.moduli[2]})</label>
      <input id="af-crt-r2" type="range" min="0" max="${state.moduli[2] - 1}" step="1" value="${state.remainders[2]}" />
      <span class="af-sb-val" data-val="r2">${state.remainders[2]}</span>
    </div>
  `;

  const tabBtns = tabBar.querySelectorAll('.af-sb-tab');
  const eucPanels = shell.controlsEl.querySelectorAll('[data-panel="euclid"]');
  const crtPanels = shell.controlsEl.querySelectorAll('[data-panel="crt"]');

  const eucPresetBtns = shell.controlsEl.querySelectorAll('[data-euc-preset]');
  const aSlider = shell.controlsEl.querySelector('#af-euc-a');
  const bSlider = shell.controlsEl.querySelector('#af-euc-b');
  const aValEl = shell.controlsEl.querySelector('[data-val="euc-a"]');
  const bValEl = shell.controlsEl.querySelector('[data-val="euc-b"]');

  const crtPresetBtns = shell.controlsEl.querySelectorAll('[data-crt-preset]');
  const rSliders = [0, 1, 2].map((i) => shell.controlsEl.querySelector(`#af-crt-r${i}`));
  const rVals = [0, 1, 2].map((i) => shell.controlsEl.querySelector(`[data-val="r${i}"]`));
  const rLbls = [0, 1, 2].map((i) => shell.controlsEl.querySelector(`[data-lbl="r${i}"]`));

  let rafId = 0;
  let lastTs = 0;
  let disposed = false;

  function redraw() {
    if (disposed) return;
    const pal = readThemePalette();
    const { ctx, width, height } = setupCanvasContext(shell.canvas);
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, width, height);

    if (state.mode === 'euclid') {
      const tiling = euclideanRectangleTiling(state.a, state.b);
      const eg = extendedEuclidean(state.a, state.b);
      const stacked = width < 520;

      if (stacked) {
        const topH = Math.round(height * 0.5);
        drawEuclideanTilingPanel(ctx, 0, 0, width, topH, pal, tiling);
        drawPanelDivider(ctx, 10, topH, width - 10, topH, pal);
        drawBezoutPanel(ctx, 0, topH, width, height - topH, pal, eg);
      } else {
        const leftW = Math.round(width * 0.5);
        drawEuclideanTilingPanel(ctx, 0, 0, leftW, height, pal, tiling);
        drawPanelDivider(ctx, leftW, 10, leftW, height - 10, pal);
        drawBezoutPanel(ctx, leftW, 0, width - leftW, height, pal, eg);
      }

      shell.metricsEl.innerHTML = `
        <span class="af-sb-metric af-sb-metric--emerald">gcd(${eg.a}, ${eg.b})<strong>${eg.gcd}</strong></span>
        <span class="af-sb-metric af-sb-metric--accent">裴蜀系数 (x, y)<strong>(${eg.x}, ${eg.y})</strong></span>
        <span class="af-sb-metric">剖分步数<strong>${eg.steps.length} 步 (${tiling.squares.length} 块正方形)</strong></span>
        <span class="af-sb-metric af-sb-metric--amber">互素性<strong>${eg.gcd === 1 ? '互素 (存在模逆) ✓' : `公因子 ${eg.gcd}`}</strong></span>
      `;
      shell.setFormula('\\gcd(a,b) = \\gcd(b, a \\bmod b), \\qquad ax + by = \\gcd(a,b)');
      shell.setHint('拖动 a, b 或选择斐波那契相邻项观察最慢收敛；每次切出最大正方形即对应一次带余除法，右侧同步完成扩展欧几里得回代。');
    } else {
      const crt = solveCRT(state.remainders, state.moduli);
      drawCrtClocksAndLine(ctx, width, height, pal, crt, state.gearPhase);

      shell.metricsEl.innerHTML = `
        <span class="af-sb-metric">总模数 M = ∏mᵢ<strong>${crt.M}</strong></span>
        <span class="af-sb-metric af-sb-metric--crimson">唯一解 x ∈ [0, M-1]<strong>${crt.x}</strong></span>
        <span class="af-sb-metric af-sb-metric--emerald">同余回代验算<strong>${crt.terms.map((t) => `${crt.x}%${t.m}=${t.a}`).join(', ')} ✓</strong></span>
      `;
      shell.setFormula(
        'x \\equiv \\sum_{i=1}^{3} a_i M_i y_i \\pmod{M}, \\quad M_i = \\frac{M}{m_i}, \\quad M_i y_i \\equiv 1 \\pmod{m_i}'
      );
      shell.setHint('切换互素模数组并拖动三组余数滑块，三个同余表盘指针与下方模 M 数轴上的唯一解 x 实时同步联动。');
    }
  }

  tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.mode = btn.dataset.mode;
      tabBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.mode === state.mode));
      eucPanels.forEach((el) => {
        el.style.display = state.mode === 'euclid' ? '' : 'none';
      });
      crtPanels.forEach((el) => {
        el.style.display = state.mode === 'crt' ? '' : 'none';
      });
      redraw();
    });
  });

  eucPresetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const pr = EUCLIDEAN_PRESETS.find((p) => p.id === btn.dataset.eucPreset);
      if (!pr) return;
      state.euclidPreset = pr.id;
      state.a = pr.a;
      state.b = pr.b;
      aSlider.value = String(pr.a);
      bSlider.value = String(pr.b);
      aValEl.textContent = String(pr.a);
      bValEl.textContent = String(pr.b);
      eucPresetBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.eucPreset === pr.id));
      redraw();
    });
  });

  aSlider.addEventListener('input', () => {
    state.a = Number(aSlider.value);
    aValEl.textContent = String(state.a);
    eucPresetBtns.forEach((b) => b.classList.remove('is-active'));
    redraw();
  });

  bSlider.addEventListener('input', () => {
    state.b = Number(bSlider.value);
    bValEl.textContent = String(state.b);
    eucPresetBtns.forEach((b) => b.classList.remove('is-active'));
    redraw();
  });

  crtPresetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const pr = CRT_PRESETS.find((p) => p.id === btn.dataset.crtPreset);
      if (!pr) return;
      state.crtPresetId = pr.id;
      state.moduli = [...pr.moduli];
      state.remainders = [...pr.defaults];
      crtPresetBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.crtPreset === pr.id));
      for (let i = 0; i < 3; i++) {
        rSliders[i].max = String(pr.moduli[i] - 1);
        rSliders[i].value = String(pr.defaults[i]);
        rVals[i].textContent = String(pr.defaults[i]);
        rLbls[i].textContent = `余数 a${['₁', '₂', '₃'][i]} (mod ${pr.moduli[i]})`;
      }
      redraw();
    });
  });

  rSliders.forEach((sl, idx) => {
    sl.addEventListener('input', () => {
      state.remainders[idx] = Number(sl.value);
      rVals[idx].textContent = String(state.remainders[idx]);
      redraw();
    });
  });

  function tick(ts) {
    if (disposed) return;
    const dt = lastTs ? Math.min(0.06, Math.max(0, (ts - lastTs) / 1000)) : 0.016;
    lastTs = ts;
    if (state.mode === 'crt') {
      state.gearPhase = (state.gearPhase + dt * 0.45) % TWO_PI;
      redraw();
    }
    rafId = window.requestAnimationFrame(tick);
  }

  const unbindObservers = bindThemeAndResize(containerEl, redraw);
  redraw();
  rafId = window.requestAnimationFrame(tick);

  return () => {
    disposed = true;
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    unbindObservers();
  };
}

// ============================================================================
// LAB 3 RENDERER & MOUNT: godel_diagonal
// ============================================================================

function drawCantorCanvas(ctx, width, height, pal, matrix, diagRes, focusRow, cellHitBoxes) {
  const compact = width < 460;
  const n = diagRes.size;
  ctx.save();

  ctx.font = `700 ${compact ? 10 : 11}px ${FONT_SANS}`;
  ctx.fillStyle = pal.ink2;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('康托尔对角线构造器 · 点击任意单元格翻转 0/1', 12, 8);

  const labelW = compact ? 38 : 48;
  const padL = 12 + labelW;
  const padR = compact ? 14 : 158;
  const topY = 32;
  const botReserve = 66;
  const gridW = Math.max(150, width - padL - padR);
  const gridH = Math.max(130, height - topY - botReserve);
  const cell = Math.min(gridW / n, gridH / n, 30);
  const actualW = cell * n;
  const actualH = cell * n;
  const startX = compact ? Math.max(padL, (width - actualW) * 0.5 + 10) : padL;
  const startY = topY + (gridH - actualH) * 0.5;

  cellHitBoxes.length = 0;

  for (let i = 0; i < n; i++) {
    const ry = startY + i * cell;
    const isFocus = i === focusRow;

    // Row label r_k = 0.
    ctx.font = `${isFocus ? 700 : 500} ${compact ? 9 : 10}px ${FONT_MONO}`;
    ctx.fillStyle = isFocus ? pal.crimson : pal.ink2;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(`r${i + 1}=0.`, startX - 6, ry + cell * 0.5 + 0.5);

    for (let j = 0; j < n; j++) {
      const cx = startX + j * cell;
      const isDiag = i === j;
      const bit = matrix[i][j];

      cellHitBoxes.push({ r: i, c: j, x: cx, y: ry, w: cell, h: cell });

      drawRoundedRect(ctx, cx + 1.5, ry + 1.5, cell - 3, cell - 3, 4);
      if (isDiag) {
        ctx.fillStyle = isFocus ? pal.crimsonSoft : pal.amberSoft;
        ctx.strokeStyle = isFocus ? pal.crimson : pal.amber;
        ctx.lineWidth = isFocus ? 1.8 : 1.3;
      } else {
        ctx.fillStyle = isFocus ? pal.accentSoft : pal.bgSubtle;
        ctx.strokeStyle = pal.grid;
        ctx.lineWidth = 1;
      }
      ctx.fill();
      ctx.stroke();

      ctx.font = `${isDiag ? 700 : 500} ${compact ? 10 : 11}px ${FONT_MONO}`;
      ctx.fillStyle = isDiag ? (isFocus ? pal.crimson : pal.amber) : pal.ink;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(bit), cx + cell * 0.5, ry + cell * 0.5 + 0.5);
    }

    // Ellipsis at right of row
    ctx.font = `500 10px ${FONT_MONO}`;
    ctx.fillStyle = pal.ink3;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('…', startX + actualW + 4, ry + cell * 0.5);
  }

  // Constructed anti-diagonal row d = 0.d1 d2 ...
  const dY = startY + actualH + 14;
  ctx.font = `700 ${compact ? 9.5 : 10.5}px ${FONT_MONO}`;
  ctx.fillStyle = pal.emerald;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText('d =0.', startX - 6, dY + cell * 0.5 + 0.5);

  for (let j = 0; j < n; j++) {
    const cx = startX + j * cell;
    const isFocus = j === focusRow;
    drawRoundedRect(ctx, cx + 1.5, dY + 1.5, cell - 3, cell - 3, 4);
    ctx.fillStyle = isFocus ? pal.crimsonSoft : pal.emeraldSoft;
    ctx.fill();
    ctx.strokeStyle = isFocus ? pal.crimson : pal.emerald;
    ctx.lineWidth = isFocus ? 1.8 : 1.3;
    ctx.stroke();

    ctx.font = `700 ${compact ? 10 : 11}px ${FONT_MONO}`;
    ctx.fillStyle = isFocus ? pal.crimson : pal.emerald;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(diagRes.antiDiagonal[j]), cx + cell * 0.5, dY + cell * 0.5 + 0.5);
  }

  // Connector arrow from focus diagonal cell (k, k) down to d_k
  const fx = startX + focusRow * cell + cell * 0.5;
  const fyStart = startY + focusRow * cell + cell - 1;
  const fyEnd = dY + 1;
  ctx.save();
  ctx.strokeStyle = pal.crimson;
  ctx.lineWidth = 1.6;
  ctx.setLineDash([3, 2]);
  ctx.beginPath();
  ctx.moveTo(fx, fyStart);
  ctx.lineTo(fx, fyEnd - 5);
  ctx.stroke();
  ctx.restore();
  drawArrowHead(ctx, fx, fyEnd, Math.PI * 0.5, 6, pal.crimson);

  // Right-hand proof card (wide screens)
  if (!compact) {
    const cardX = startX + actualW + 24;
    const cardW = width - cardX - 12;
    const cardY = startY;
    const cardH = actualH + cell + 14;
    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 10);
    ctx.fillStyle = pal.bgSubtle;
    ctx.fill();
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.font = `700 10.5px ${FONT_SANS}`;
    ctx.fillStyle = pal.accent;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('反证核验', cardX + 10, cardY + 10);

    const k = focusRow + 1;
    const rBit = diagRes.diagonal[focusRow];
    const dBit = diagRes.antiDiagonal[focusRow];

    ctx.font = `600 9.5px ${FONT_MONO}`;
    ctx.fillStyle = pal.ink;
    ctx.fillText(`第 ${k} 行对角位:`, cardX + 10, cardY + 32);
    ctx.fillStyle = pal.amber;
    ctx.fillText(`r_${k}[${k}] = ${rBit}`, cardX + 10, cardY + 48);
    ctx.fillStyle = pal.emerald;
    ctx.fillText(`d[${k}]   = ${dBit}`, cardX + 10, cardY + 64);

    ctx.fillStyle = pal.crimson;
    ctx.font = `700 10px ${FONT_MONO}`;
    ctx.fillText(`∴ d ≠ r_${k}`, cardX + 10, cardY + 88);

    ctx.font = `500 9px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink2;
    ctx.fillText('对任意 k ∈ ℕ 成立', cardX + 10, cardY + 110);
    ctx.fillText('故 d 不在列表中', cardX + 10, cardY + 126);
    ctx.fillStyle = pal.emerald;
    ctx.font = `700 9.5px ${FONT_MONO}`;
    ctx.fillText('|ℝ| > |ℕ| (不可数)', cardX + 10, cardY + 148);
  }

  ctx.restore();
}

function drawGodelAndHaltingCanvas(ctx, width, height, pal, godel, paradox, pulsePhase) {
  const compact = width < 440;
  ctx.save();

  // ---- TOP HALF: Gödel Prime-Power Encoding ----
  const splitY = Math.round(height * 0.48);

  ctx.font = `700 ${compact ? 10 : 11}px ${FONT_SANS}`;
  ctx.fillStyle = pal.ink2;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(`哥德尔素数幂配数 · 公式「${godel.formula}」`, 12, 8);

  const k = godel.factors.length;
  const padX = 12;
  const gap = 6;
  const chipW = Math.min(72, (width - padX * 2 - gap * Math.max(0, k - 1)) / Math.max(1, k));
  const chipH = 54;
  const chipY = 30;
  const totalChipsW = k * chipW + Math.max(0, k - 1) * gap;
  const startX = (width - totalChipsW) * 0.5;

  for (let i = 0; i < k; i++) {
    const f = godel.factors[i];
    const cx = startX + i * (chipW + gap);

    drawRoundedRect(ctx, cx, chipY, chipW, chipH, 7);
    ctx.fillStyle = i % 2 === 0 ? pal.accentSoft : pal.emeraldSoft;
    ctx.fill();
    ctx.strokeStyle = i % 2 === 0 ? pal.accent : pal.emerald;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 ${compact ? 10 : 11.5}px ${FONT_MONO}`;
    ctx.fillStyle = pal.ink;
    ctx.fillText(f.token, cx + chipW * 0.5, chipY + 14);

    ctx.font = `600 ${compact ? 8 : 9}px ${FONT_MONO}`;
    ctx.fillStyle = pal.ink3;
    ctx.fillText(`g=${f.code}`, cx + chipW * 0.5, chipY + 29);

    ctx.font = `700 ${compact ? 9 : 10}px ${FONT_MONO}`;
    ctx.fillStyle = i % 2 === 0 ? pal.accent : pal.emerald;
    ctx.fillText(`${f.prime}^${f.code}`, cx + chipW * 0.5, chipY + 44);
  }

  // Exact BigInt preview box
  const numStr = godel.godelString.length > 34
    ? `${godel.godelString.slice(0, 18)}…${godel.godelString.slice(-10)} (${godel.digitCount} 位十进制)`
    : godel.godelString;
  const boxY = chipY + chipH + 10;
  drawRoundedRect(ctx, 12, boxY, width - 24, 34, 7);
  ctx.fillStyle = pal.bgSubtle;
  ctx.fill();
  ctx.strokeStyle = pal.grid;
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.font = `700 ${compact ? 9 : 10.5}px ${FONT_MONO}`;
  ctx.fillStyle = pal.accent;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`GN = ${numStr}`, width * 0.5, boxY + 17);

  // ---- BOTTOM HALF: Turing Halting Paradox Machine D(D) ----
  drawPanelDivider(ctx, 12, splitY, width - 12, splitY, pal);

  ctx.font = `700 ${compact ? 10 : 11}px ${FONT_SANS}`;
  ctx.fillStyle = pal.ink2;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('图灵停机反相机 D(D) 自指悖论状态机', 12, splitY + 8);

  const pulseAlpha = 0.55 + 0.45 * Math.sin(pulsePhase * TWO_PI);
  drawPill(
    ctx,
    width - (compact ? 50 : 62),
    splitY + 15,
    '逻辑红灯 ⊥',
    pal.crimsonSoft,
    pal.crimson,
    pal.crimson,
    `700 ${compact ? 8.5 : 9.5}px ${FONT_SANS}`,
    6,
    18
  );

  const nodeY = splitY + (height - splitY) * 0.52;
  const nodeW = clamp((width - 68) / 4, 58, 108);
  const nodeH = compact ? 42 : 46;
  const xs = [
    width * 0.14,
    width * 0.38,
    width * 0.62,
    width * 0.86,
  ];

  const nodes = [
    { title: '输入', sub: '⟨D, D⟩', col: pal.accent, soft: pal.accentSoft },
    { title: '判定机 H', sub: paradox.oracleOutput, col: pal.amber, soft: pal.amberSoft },
    { title: '反相机 D', sub: paradox.inverterAction, col: pal.violet, soft: pal.accentSoft },
    { title: '悖论闭环', sub: '矛盾 ⊥', col: pal.crimson, soft: pal.crimsonSoft, isAlert: true },
  ];

  // Connecting arrows
  for (let i = 0; i < 3; i++) {
    const x1 = xs[i] + nodeW * 0.5;
    const x2 = xs[i + 1] - nodeW * 0.5;
    ctx.strokeStyle = i === 2 ? pal.crimson : pal.axis;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(x1 + 2, nodeY);
    ctx.lineTo(x2 - 4, nodeY);
    ctx.stroke();
    drawArrowHead(ctx, x2 - 1, nodeY, 0, 6, i === 2 ? pal.crimson : pal.axis);

    // Animated signal dot traveling along the arrow
    const segPhase = (pulsePhase * 3 - i + 3) % 3;
    if (segPhase >= 0 && segPhase <= 1) {
      const px = x1 + (x2 - x1) * segPhase;
      ctx.beginPath();
      ctx.arc(px, nodeY, 3.6, 0, TWO_PI);
      ctx.fillStyle = pal.crimson;
      ctx.fill();
    }
  }

  // Draw feedback loop arc from Paradox back to Oracle H
  ctx.save();
  ctx.strokeStyle = pal.crimson;
  ctx.globalAlpha = 0.4 + 0.5 * pulseAlpha;
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  ctx.moveTo(xs[3], nodeY + nodeH * 0.5 + 2);
  ctx.quadraticCurveTo((xs[1] + xs[3]) * 0.5, nodeY + nodeH * 0.5 + 28, xs[1], nodeY + nodeH * 0.5 + 4);
  ctx.stroke();
  ctx.restore();

  // Draw boxes
  for (let i = 0; i < nodes.length; i++) {
    const nd = nodes[i];
    const bx = xs[i] - nodeW * 0.5;
    const by = nodeY - nodeH * 0.5;

    drawRoundedRect(ctx, bx, by, nodeW, nodeH, 8);
    ctx.fillStyle = nd.soft;
    ctx.fill();
    ctx.strokeStyle = nd.col;
    ctx.lineWidth = nd.isAlert ? 1.6 + pulseAlpha : 1.3;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 ${compact ? 8.5 : 9.5}px ${FONT_SANS}`;
    ctx.fillStyle = nd.col;
    ctx.fillText(nd.title, xs[i], nodeY - 8);

    ctx.font = `600 ${compact ? 8 : 9}px ${FONT_MONO}`;
    ctx.fillStyle = pal.ink;
    ctx.fillText(nd.sub, xs[i], nodeY + 9);
  }

  // Bottom paradox summary
  ctx.font = `600 ${compact ? 8.5 : 9.5}px ${FONT_SANS}`;
  ctx.fillStyle = pal.crimson;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillText(paradox.summary, width * 0.5, height - 7);

  ctx.restore();
}

function mountGodelDiagonalLab(containerEl) {
  ensureLocalStyles();
  const shell = createLabShell(containerEl, {
    title: '元数学边界实验室 · 康托尔对角线与哥德尔自指',
    badge: '元数学 / 对角线 & 停机',
    stageClass: 'af-fnd-stage',
    dragTip: '点击表格单元格翻转 0/1',
  });

  const tabBar = document.createElement('div');
  tabBar.className = 'af-sb-tabs';
  tabBar.innerHTML = `
    <button type="button" class="af-sb-tab is-active" data-mode="cantor">康托尔对角线构造</button>
    <button type="button" class="af-sb-tab" data-mode="godel">哥德尔配数 & 停机悖论</button>
  `;
  const badgeEl = shell.headEl.querySelector('.af-sb-badge');
  shell.headEl.insertBefore(tabBar, badgeEl);

  const cloneDefault = () => DEFAULT_CANTOR_MATRIX.map((r) => [...r]);

  const state = {
    mode: 'cantor',
    matrix: cloneDefault(),
    focusRow: 0,
    seed: 2026,
    cellHitBoxes: [],
    // Mode B
    godelPresetId: GODEL_PRESETS[0].id,
    haltingAssumption: 'halts',
    pulsePhase: 0,
  };

  shell.controlsEl.innerHTML = `
    <div class="af-sb-presets" data-panel="cantor">
      <button type="button" class="af-sb-btn" data-act="cantor-random">🎲 随机重排 8×8</button>
      <button type="button" class="af-sb-btn" data-act="cantor-reset">重置经典矩阵</button>
    </div>
    <div class="af-sb-ctrl" data-panel="cantor">
      <label for="af-cantor-row">核验行 rₖ</label>
      <input id="af-cantor-row" type="range" min="1" max="8" step="1" value="1" />
      <span class="af-sb-val" data-val="cantor-row">r₁</span>
    </div>

    <div class="af-sb-presets" data-panel="godel" style="display:none">
      ${GODEL_PRESETS.map(
        (gp) =>
          `<button type="button" class="af-sb-btn${gp.id === state.godelPresetId ? ' is-active' : ''}" data-godel-preset="${gp.id}">${gp.label}</button>`
      ).join('')}
    </div>
    <div class="af-sb-presets" data-panel="godel" style="display:none">
      <button type="button" class="af-sb-btn is-active" data-halt="halts">假设 H(D,D)=停机</button>
      <button type="button" class="af-sb-btn" data-halt="loops">假设 H(D,D)=死循环</button>
    </div>
  `;

  const tabBtns = tabBar.querySelectorAll('.af-sb-tab');
  const cantorPanels = shell.controlsEl.querySelectorAll('[data-panel="cantor"]');
  const godelPanels = shell.controlsEl.querySelectorAll('[data-panel="godel"]');

  const randomBtn = shell.controlsEl.querySelector('[data-act="cantor-random"]');
  const resetBtn = shell.controlsEl.querySelector('[data-act="cantor-reset"]');
  const rowSlider = shell.controlsEl.querySelector('#af-cantor-row');
  const rowValEl = shell.controlsEl.querySelector('[data-val="cantor-row"]');

  const godelPresetBtns = shell.controlsEl.querySelectorAll('[data-godel-preset]');
  const haltBtns = shell.controlsEl.querySelectorAll('[data-halt]');

  let rafId = 0;
  let lastTs = 0;
  let disposed = false;

  function redraw() {
    if (disposed) return;
    const pal = readThemePalette();
    const { ctx, width, height } = setupCanvasContext(shell.canvas);
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, width, height);

    if (state.mode === 'cantor') {
      const diagRes = cantorDiagonalize(state.matrix);
      drawCantorCanvas(ctx, width, height, pal, state.matrix, diagRes, state.focusRow, state.cellHitBoxes);

      const k = state.focusRow + 1;
      shell.metricsEl.innerHTML = `
        <span class="af-sb-metric af-sb-metric--amber">主对角序列<strong>${diagRes.diagonal.join('')}</strong></span>
        <span class="af-sb-metric af-sb-metric--emerald">反构造实数 d<strong>${diagRes.decimalPreview}</strong></span>
        <span class="af-sb-metric af-sb-metric--crimson">第 ${k} 行差异<strong>d[${k}]=${diagRes.antiDiagonal[state.focusRow]} ≠ r_${k}[${k}]=${diagRes.diagonal[state.focusRow]}</strong></span>
        <span class="af-sb-metric af-sb-metric--accent">全表不在列<strong>${diagRes.verified ? '∀k, d ≠ r_k ✓' : '✗'}</strong></span>
      `;
      shell.setFormula('d_k = 1 - r_{k,k} \\implies \\forall k \\in \\mathbb{N},\\; d \\neq r_k \\implies |\\mathbb{R}| > |\\mathbb{N}|');
      shell.setHint('点击表格中任意 0/1 单元格即可实时翻转并观察对角线取反构造；无论如何修改列表，新实数 d 总在第 k 位与第 k 行不同。');
    } else {
      const preset = GODEL_PRESETS.find((p) => p.id === state.godelPresetId) || GODEL_PRESETS[0];
      const godel = encodeGodelNumber(preset.formula);
      const paradox = evaluateHaltingParadox(state.haltingAssumption);
      drawGodelAndHaltingCanvas(ctx, width, height, pal, godel, paradox, state.pulsePhase);

      shell.metricsEl.innerHTML = `
        <span class="af-sb-metric af-sb-metric--accent">符号长度<strong>${godel.tokens.length} 记号</strong></span>
        <span class="af-sb-metric">哥德尔数规模<strong>${godel.digitCount} 位十进制 (${godel.bitLength} bit)</strong></span>
        <span class="af-sb-metric af-sb-metric--emerald">素因子唯一解码<strong>${godel.verified ? '算术基本定理 ✓' : '✗'}</strong></span>
        <span class="af-sb-metric af-sb-metric--crimson">停机反相机<strong>${paradox.contradiction ? '必然悖论 ⊥' : ''}</strong></span>
      `;
      shell.setFormula('\\mathrm{GN}(s_1\\cdots s_k) = \\prod_{i=1}^{k} p_i^{g(s_i)}, \\qquad D(D)\\text{ halts} \\iff H(D,D)=0 \\;(\\bot)');
      shell.setHint('上方选择形式算术公式实时计算精确 BigInt 素数幂哥德尔编码；下方切换停机判定假设，观察反相机 D(D) 必然触发的逻辑红灯悖论。');
    }
  }

  tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.mode = btn.dataset.mode;
      tabBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.mode === state.mode));
      cantorPanels.forEach((el) => {
        el.style.display = state.mode === 'cantor' ? '' : 'none';
      });
      godelPanels.forEach((el) => {
        el.style.display = state.mode === 'godel' ? '' : 'none';
      });
      if (shell.dragTipEl) {
        shell.dragTipEl.style.display = state.mode === 'cantor' ? '' : 'none';
      }
      redraw();
    });
  });

  randomBtn.addEventListener('click', () => {
    state.seed = (state.seed + 131) % 99991;
    state.matrix = generateCantorMatrix(8, state.seed);
    redraw();
  });

  resetBtn.addEventListener('click', () => {
    state.matrix = cloneDefault();
    state.focusRow = 0;
    rowSlider.value = '1';
    rowValEl.textContent = 'r₁';
    redraw();
  });

  rowSlider.addEventListener('input', () => {
    const idx = Number(rowSlider.value) - 1;
    state.focusRow = clamp(idx, 0, 7);
    rowValEl.textContent = `r${['₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈'][state.focusRow]}`;
    redraw();
  });

  godelPresetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.godelPresetId = btn.dataset.godelPreset;
      godelPresetBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.godelPreset === state.godelPresetId));
      redraw();
    });
  });

  haltBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.haltingAssumption = btn.dataset.halt;
      state.pulsePhase = 0;
      haltBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.halt === state.haltingAssumption));
      redraw();
    });
  });

  const onPointerDown = (ev) => {
    if (state.mode !== 'cantor') return;
    const rect = shell.canvas.getBoundingClientRect();
    const x = ev.clientX - rect.left;
    const y = ev.clientY - rect.top;
    for (const box of state.cellHitBoxes) {
      if (x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h) {
        state.matrix[box.r][box.c] = state.matrix[box.r][box.c] ? 0 : 1;
        state.focusRow = box.r;
        rowSlider.value = String(box.r + 1);
        rowValEl.textContent = `r${['₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈'][box.r]}`;
        redraw();
        return;
      }
    }
  };

  const onPointerMove = (ev) => {
    if (state.mode !== 'cantor') {
      shell.canvas.style.cursor = 'default';
      return;
    }
    const rect = shell.canvas.getBoundingClientRect();
    const x = ev.clientX - rect.left;
    const y = ev.clientY - rect.top;
    const over = state.cellHitBoxes.some(
      (box) => x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h
    );
    shell.canvas.style.cursor = over ? 'pointer' : 'default';
  };

  shell.canvas.addEventListener('pointerdown', onPointerDown);
  shell.canvas.addEventListener('pointermove', onPointerMove);

  function tick(ts) {
    if (disposed) return;
    const dt = lastTs ? Math.min(0.06, Math.max(0, (ts - lastTs) / 1000)) : 0.016;
    lastTs = ts;
    if (state.mode === 'godel') {
      state.pulsePhase = (state.pulsePhase + dt * 0.55) % 1;
      redraw();
    }
    rafId = window.requestAnimationFrame(tick);
  }

  const unbindObservers = bindThemeAndResize(containerEl, redraw);
  redraw();
  rafId = window.requestAnimationFrame(tick);

  return () => {
    disposed = true;
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    shell.canvas.removeEventListener('pointerdown', onPointerDown);
    shell.canvas.removeEventListener('pointermove', onPointerMove);
    unbindObservers();
  };
}

// ============================================================================
// Exported Registry for AxiomForge
// ============================================================================

export const FOUNDATIONS_LABS = {
  logic_proof: {
    title: '数理逻辑实验室 · 命题推演与归纳鸽巢',
    badge: '公理 / 逻辑推演',
    mount: mountLogicProofLab,
  },
  euclidean_crt: {
    title: '初等数论实验室 · 欧几里得剖分与同余齿轮',
    badge: '数论 / 辗转相除 & CRT',
    mount: mountEuclideanCrtLab,
  },
  godel_diagonal: {
    title: '元数学边界实验室 · 康托尔对角线与哥德尔自指',
    badge: '元数学 / 对角线 & 停机',
    mount: mountGodelDiagonalLab,
  },
};
