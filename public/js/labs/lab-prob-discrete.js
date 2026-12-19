// 数理经纬 · AxiomForge — Probability, Combinatorics & Computational Complexity Labs
// Three Dual-Mode Interactive Pure-Math Simulations:
//   1. clt_galton:     CLT Mean Collapse + LLN Convergence  |  Hypothesis Testing (α, β, Power)
//   2. comb_genfunc:   Catalan Dyck Paths + Reflection Bijection  |  Linear Recurrence & Dominant Pole
//   3. complexity_pnp: Graph 3-Coloring Verifier vs Backtracking  |  Asymptotic Complexity Cliff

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
const LOCAL_STYLE_ID = 'axiomforge-prob-discrete-styles';

function clamp(v, lo, hi) {
  if (!Number.isFinite(v)) return lo;
  return v < lo ? lo : v > hi ? hi : v;
}

function ensureLocalStyles() {
  if (typeof document === 'undefined' || document.getElementById(LOCAL_STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = LOCAL_STYLE_ID;
  style.textContent = `
    .af-pd-stage {
      height: 332px;
    }
    .af-pd-stage--single {
      height: 312px;
    }
    .af-pd-ctrl-label {
      font-size: 11.5px;
      font-weight: 600;
      color: var(--v10-ink-2, #5A5A66);
      white-space: nowrap;
      margin-right: 2px;
    }
    @media (max-width: 560px) {
      .af-pd-stage {
        height: 486px;
      }
      .af-pd-stage--single {
        height: 312px;
      }
    }
  `;
  document.head.appendChild(style);
}

// ============================================================================
// Canvas Drawing Helpers
// ============================================================================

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
  const ph = 16;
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

function drawPanelDivider(ctx, x0, y0, x1, y1, pal) {
  ctx.save();
  ctx.strokeStyle = pal.axis;
  ctx.globalAlpha = 0.42;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.restore();
}

function splitDualPanels(width, height, leftRatio = 0.54) {
  const stacked = width < 500;
  if (stacked) {
    const hTop = Math.floor(height * 0.52);
    return {
      stacked: true,
      left: { x: 0, y: 0, w: width, h: hTop },
      right: { x: 0, y: hTop, w: width, h: height - hTop },
    };
  }
  const wLeft = Math.floor(width * leftRatio);
  return {
    stacked: false,
    left: { x: 0, y: 0, w: wLeft, h: height },
    right: { x: wLeft, y: 0, w: width - wLeft, h: height },
  };
}

// ============================================================================
// PART 1: Pure Mathematical Core — CLT, LLN & Hypothesis Testing
// ============================================================================

export function normalPdf(z) {
  return Math.exp(-0.5 * z * z) / Math.sqrt(TWO_PI);
}

/**
 * Error function erf(x) via Abramowitz & Stegun 7.1.26 (max error < 1.5e-7).
 */
export function erf(x) {
  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * ax);
  const poly =
    t *
    (0.254829592 +
      t *
        (-0.284496736 +
          t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
  return sign * (1 - poly * Math.exp(-ax * ax));
}

export function normalCdf(z) {
  return 0.5 * (1 + erf(z / Math.SQRT2));
}

/**
 * Inverse standard normal CDF Φ^(-1)(p) via Acklam's rational approximation (~1e-9 accuracy).
 */
export function normalInvCdf(p) {
  const pc = clamp(p, 1e-12, 1 - 1e-12);
  const a = [
    -3.969683028665376e1,
    2.209460984245205e2,
    -2.759285104469687e2,
    1.38357751867269e2,
    -3.066479806614716e1,
    2.506628277459239,
  ];
  const b = [
    -5.447609879822406e1,
    1.615858368580409e2,
    -1.556989798598866e2,
    6.680131188771972e1,
    -1.328068155288572e1,
  ];
  const c = [
    -7.784894002430293e-3,
    -3.223964580411365e-1,
    -2.400758277161838,
    -2.549732539343734,
    4.374664141464968,
    2.938163982698783,
  ];
  const d = [
    7.784695709041462e-3,
    3.224671290700398e-1,
    2.445134137142996,
    3.754408661907416,
  ];

  const pLow = 0.02425;
  const pHigh = 1 - pLow;
  let q;
  let r;

  if (pc < pLow) {
    q = Math.sqrt(-2 * Math.log(pc));
    return (
      (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1)
    );
  }
  if (pc <= pHigh) {
    q = pc - 0.5;
    r = q * q;
    return (
      ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) /
      (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1)
    );
  }
  q = Math.sqrt(-2 * Math.log(1 - pc));
  return -(
    (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
    ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1)
  );
}

export const CLT_DISTRIBUTIONS = Object.freeze({
  uniform: {
    id: 'uniform',
    label: '均匀 U[0,1]',
    shortLabel: 'U[0,1]',
    mu: 0.5,
    variance: 1 / 12,
    sigma: Math.sqrt(1 / 12),
    sample: (rand) => rand(),
  },
  exponential: {
    id: 'exponential',
    label: '指数 Exp(1)',
    shortLabel: 'Exp(1)',
    mu: 1.0,
    variance: 1.0,
    sigma: 1.0,
    sample: (rand) => -Math.log(Math.max(1e-12, 1 - rand())),
  },
  bimodal: {
    id: 'bimodal',
    label: 'U型 Beta(½,½)',
    shortLabel: 'Beta(½,½)',
    mu: 0.5,
    variance: 0.125,
    sigma: Math.sqrt(0.125),
    sample: (rand) => {
      const s = Math.sin(0.5 * Math.PI * rand());
      return s * s;
    },
  },
  dice: {
    id: 'dice',
    label: '离散骰子',
    shortLabel: 'Dice{1..6}',
    mu: 3.5,
    variance: 35 / 12,
    sigma: Math.sqrt(35 / 12),
    sample: (rand) => 1 + Math.floor(rand() * 6),
  },
});

/**
 * Pure simulation for CLT mean collapse + Law of Large Numbers running average.
 */
export function simulateCltAndLln({ distId = 'exponential', n = 8, M = 1200, seed = 42, cauchyCollapse = false } = {}) {
  const dist = cauchyCollapse
    ? {
        id: 'cauchy',
        label: '柯西 Cauchy(0,1) [σ²=∞]',
        shortLabel: 'Cauchy(0,1)',
        mu: 0,
        variance: Infinity,
        sigma: 1.0,
        isCauchy: true,
        sample: (rand) => Math.tan(Math.PI * (clamp(rand(), 1e-6, 1 - 1e-6) - 0.5)),
      }
    : CLT_DISTRIBUTIONS[distId] || CLT_DISTRIBUTIONS.exponential;
  const nInt = clamp(Math.round(n), 1, 100);
  const mInt = clamp(Math.round(M), 50, 10000);
  const rand = mulberry32((seed >>> 0) || 1);

  const means = new Float64Array(mInt);
  let sumAll = 0;
  let sumSqAll = 0;

  for (let i = 0; i < mInt; i++) {
    let acc = 0;
    for (let j = 0; j < nInt; j++) {
      acc += dist.sample(rand);
    }
    const mean = acc / nInt;
    means[i] = mean;
    sumAll += mean;
    sumSqAll += mean * mean;
  }

  const empiricalMean = sumAll / mInt;
  const empiricalVar = Math.max(0, sumSqAll / mInt - empiricalMean * empiricalMean);
  const empiricalSE = Math.sqrt(empiricalVar);
  const theoreticalSE = dist.sigma / Math.sqrt(nInt);

  // Exact Kolmogorov-Smirnov distance against N(mu, sigma^2 / n)
  const sorted = Float64Array.from(means).sort();
  let ksDistance = 0;
  for (let i = 0; i < mInt; i++) {
    const z = (sorted[i] - dist.mu) / theoreticalSE;
    const f0 = normalCdf(z);
    const dPlus = Math.abs((i + 1) / mInt - f0);
    const dMinus = Math.abs(f0 - i / mInt);
    if (dPlus > ksDistance) ksDistance = dPlus;
    if (dMinus > ksDistance) ksDistance = dMinus;
  }

  // Histogram range covering theoretical ±3.8 SE and 99.5% of data (or [-10, 10] for heavy-tailed Cauchy)
  const loData = sorted[Math.floor(mInt * 0.002)];
  const hiData = sorted[Math.min(mInt - 1, Math.floor(mInt * 0.998))];
  const xMin = cauchyCollapse ? -10 : Math.min(dist.mu - 3.6 * theoreticalSE, loData);
  const xMax = cauchyCollapse ? 10 : Math.max(dist.mu + 3.6 * theoreticalSE, hiData);
  const span = Math.max(1e-6, xMax - xMin);
  const binCount = nInt === 1 && distId === 'dice' && !cauchyCollapse ? 18 : 30;
  const binW = span / binCount;
  const counts = new Int32Array(binCount);

  for (let i = 0; i < mInt; i++) {
    const idx = Math.floor((means[i] - xMin) / binW);
    if (idx >= 0 && idx < binCount) counts[idx] += 1;
    else if (!cauchyCollapse && idx === binCount) counts[binCount - 1] += 1;
  }

  const bins = [];
  let maxDensity = cauchyCollapse ? 0.36 : normalPdf(0) / theoreticalSE;
  for (let i = 0; i < binCount; i++) {
    const density = counts[i] / (mInt * binW);
    if (density > maxDensity) maxDensity = density;
    bins.push({
      x0: xMin + i * binW,
      x1: xMin + (i + 1) * binW,
      count: counts[i],
      density,
    });
  }

  // LLN single-run cumulative average trace up to K = 900 observations
  const llnTotal = 900;
  const llnRand = mulberry32(((seed * 2654435761) ^ 0x9e3779b9) >>> 0);
  const llnTrace = [];
  let runSum = 0;
  for (let k = 1; k <= llnTotal; k++) {
    runSum += dist.sample(llnRand);
    if (k <= 40 || k % 4 === 0 || k === llnTotal) {
      llnTrace.push({ k, runningMean: runSum / k });
    }
  }

  return {
    distId: dist.id,
    distLabel: dist.label,
    n: nInt,
    M: mInt,
    seed,
    mu: dist.mu,
    sigma: dist.sigma,
    theoreticalSE,
    empiricalMean,
    empiricalSE,
    ksDistance,
    xMin,
    xMax,
    maxDensity,
    bins,
    llnTotal,
    llnTrace,
  };
}

/**
 * Pure one-sided Z-test computation for Type I (α), Type II (β), and Power (1-β).
 */
export function computeHypothesisTest({ alpha = 0.05, effectSize = 0.5, n = 36 } = {}) {
  const a = clamp(alpha, 0.001, 0.49);
  const d = clamp(effectSize, 0.05, 3.0);
  const nInt = clamp(Math.round(n), 2, 1000);
  const zCrit = normalInvCdf(1 - a);
  const ncp = d * Math.sqrt(nInt); // non-centrality parameter δ = d * sqrt(n)
  const beta = normalCdf(zCrit - ncp);
  const power = 1 - beta;
  const z80 = normalInvCdf(0.8);
  const minNFor80Power = Math.ceil(((zCrit + z80) / d) ** 2);

  return {
    alpha: a,
    effectSize: d,
    n: nInt,
    zCrit,
    ncp,
    beta,
    power,
    minNFor80Power,
  };
}

// ============================================================================
// PART 2: Pure Mathematical Core — Catalan Numbers, Reflection & Recurrences
// ============================================================================

export function binomial(n, k) {
  if (!Number.isInteger(n) || !Number.isInteger(k) || k < 0 || k > n) return 0;
  const kk = Math.min(k, n - k);
  let res = 1;
  for (let i = 1; i <= kk; i++) {
    res = Math.round((res * (n - kk + i)) / i);
  }
  return res;
}

export function catalanNumber(n) {
  if (!Number.isInteger(n) || n < 0) return 0;
  return Math.round(binomial(2 * n, n) / (n + 1));
}

/**
 * Enumerates all C_n valid Dyck lattice paths from (0,0) to (n,n) staying in y <= x.
 * Each path is an array of 'E' (+1,0) and 'N' (0,+1) of length 2n.
 */
export function enumerateDyckPaths(n) {
  const nInt = clamp(Math.round(n), 1, 7);
  const results = [];
  const cur = [];

  function dfs(x, y) {
    if (x === nInt && y === nInt) {
      results.push(cur.slice());
      return;
    }
    if (x < nInt) {
      cur.push('E');
      dfs(x + 1, y);
      cur.pop();
    }
    if (y < x) {
      cur.push('N');
      dfs(x, y + 1);
      cur.pop();
    }
  }

  dfs(0, 0);
  return results;
}

/**
 * Converts a step sequence ('E'/'N') into lattice vertices [{x, y}, ...].
 */
export function stepsToLatticePoints(steps) {
  const pts = [{ x: 0, y: 0 }];
  let x = 0;
  let y = 0;
  for (const s of steps) {
    if (s === 'E') x += 1;
    else y += 1;
    pts.push({ x, y });
  }
  return pts;
}

/**
 * Applies André's Reflection Principle to a lattice path from (0,0) to (n,n).
 * Finds the first point touching y = x + 1 and reflects all subsequent steps across y = x + 1,
 * mapping any bad path bijectively to a path ending at (n - 1, n + 1).
 */
export function reflectBadLatticePath(steps) {
  const points = stepsToLatticePoints(steps);
  let firstHitIdx = -1;
  for (let i = 0; i < points.length; i++) {
    if (points[i].y === points[i].x + 1) {
      firstHitIdx = i;
      break;
    }
  }
  const endPt = points[points.length - 1];
  if (firstHitIdx === -1) {
    return {
      isValid: true,
      firstHitIdx: -1,
      firstHitPoint: null,
      points,
      reflectedSteps: null,
      reflectedPoints: null,
      endpoint: endPt,
      reflectedEndpoint: null,
    };
  }

  const reflectedSteps = steps.map((s, idx) =>
    idx >= firstHitIdx ? (s === 'E' ? 'N' : 'E') : s
  );
  const reflectedPoints = stepsToLatticePoints(reflectedSteps);
  return {
    isValid: false,
    firstHitIdx,
    firstHitPoint: points[firstHitIdx],
    points,
    reflectedSteps,
    reflectedPoints,
    endpoint: endPt,
    reflectedEndpoint: reflectedPoints[reflectedPoints.length - 1],
  };
}

/**
 * Deterministically generates a violating lattice path from (0,0) to (n,n) that hits y = x + 1.
 */
export function generateBadLatticePath(n, variant = 0) {
  const nInt = clamp(Math.round(n), 2, 7);
  const rand = mulberry32(((nInt * 997 + variant * 131 + 17) >>> 0) || 1);
  // Build a random permutation of n 'E's and n 'N's until it violates y <= x
  for (let attempt = 0; attempt < 64; attempt++) {
    const steps = [];
    for (let i = 0; i < nInt; i++) {
      steps.push('E', 'N');
    }
    for (let i = steps.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const tmp = steps[i];
      steps[i] = steps[j];
      steps[j] = tmp;
    }
    const info = reflectBadLatticePath(steps);
    if (!info.isValid) return { steps, ...info };
  }
  // Guaranteed fallback: 'N' first, then n 'E's, then (n-1) 'N's
  const fallback = ['N', ...Array(nInt).fill('E'), ...Array(nInt - 1).fill('N')];
  return { steps: fallback, ...reflectBadLatticePath(fallback) };
}

export function dyckPathToParens(steps) {
  return steps.map((s) => (s === 'E' ? '(' : ')')).join('');
}

/**
 * Bijection: balanced parentheses (A)B <-> binary tree with n nodes.
 */
export function dyckPathToBinaryTree(steps) {
  const str = typeof steps === 'string' ? steps : dyckPathToParens(steps);
  function parse(s) {
    if (!s || s.length === 0) return null;
    let depth = 0;
    let split = -1;
    for (let i = 0; i < s.length; i++) {
      depth += s[i] === '(' ? 1 : -1;
      if (depth === 0) {
        split = i;
        break;
      }
    }
    if (split < 1) return null;
    return {
      left: parse(s.slice(1, split)),
      right: parse(s.slice(split + 1)),
    };
  }
  return parse(str);
}

export const RECURRENCE_PRESETS = Object.freeze([
  { id: 'fib', label: '斐波那契 (1,1)', c1: 1, c2: 1 },
  { id: 'pell', label: '佩尔 (2,1)', c1: 2, c2: 1 },
  { id: 'jacob', label: '雅各布斯塔尔 (1,2)', c1: 1, c2: 2 },
  { id: 'osc', label: '复极点振荡 (1,-1)', c1: 1, c2: -1 },
]);

/**
 * Analyzes 2nd-order linear recurrence a_n = c1*a_{n-1} + c2*a_{n-2} (a_0=0, a_1=1),
 * rational generating function G(z) = z / (1 - c1*z - c2*z^2), poles, radius of convergence,
 * and ratio convergence a_{n+1}/a_n -> 1/|z_1|.
 */
export function analyzeLinearRecurrence({ c1 = 1, c2 = 1, a0 = 0, a1 = 1, terms = 20 } = {}) {
  const T = clamp(Math.round(terms), 6, 40);
  const seq = [a0, a1];
  for (let i = 2; i < T; i++) {
    seq.push(c1 * seq[i - 1] + c2 * seq[i - 2]);
  }

  const ratios = [];
  for (let i = 1; i < T - 1; i++) {
    if (Math.abs(seq[i]) > 1e-12 && Number.isFinite(seq[i + 1] / seq[i])) {
      ratios.push({ n: i, ratio: seq[i + 1] / seq[i] });
    }
  }

  // Characteristic equation r^2 - c1*r - c2 = 0
  const disc = c1 * c1 + 4 * c2;
  const roots = [];
  if (Math.abs(c2) < 1e-12) {
    // Degenerate 1st-order: r*(r - c1) = 0
    if (Math.abs(c1) > 1e-12) roots.push({ re: c1, im: 0, mod: Math.abs(c1) });
  } else if (disc >= 0) {
    const s = Math.sqrt(disc);
    const r1 = (c1 + s) * 0.5;
    const r2 = (c1 - s) * 0.5;
    roots.push({ re: r1, im: 0, mod: Math.abs(r1) });
    roots.push({ re: r2, im: 0, mod: Math.abs(r2) });
  } else {
    const s = Math.sqrt(-disc) * 0.5;
    const re = c1 * 0.5;
    const mod = Math.hypot(re, s);
    roots.push({ re, im: s, mod });
    roots.push({ re, im: -s, mod });
  }

  roots.sort((a, b) => b.mod - a.mod);

  // Poles z_k = 1 / r_k = conj(r_k) / |r_k|^2
  const poles = roots
    .filter((r) => r.mod > 1e-12)
    .map((r) => {
      const m2 = r.re * r.re + r.im * r.im;
      const re = r.re / m2;
      const im = -r.im / m2;
      return { re, im, mod: Math.hypot(re, im) };
    })
    .sort((a, b) => a.mod - b.mod);

  const dominantPole = poles[0] || null;
  const convergenceRadius = dominantPole ? dominantPole.mod : Infinity;
  const dominantGrowthRate = dominantPole ? 1 / dominantPole.mod : 0;
  const isComplexConjugate = disc < -1e-9 && Math.abs(c2) > 1e-12;
  const hasUniqueRealDominant =
    !isComplexConjugate &&
    roots.length > 0 &&
    (roots.length === 1 || Math.abs(roots[0].mod - roots[1].mod) > 1e-9);
  const signedDominantRoot = hasUniqueRealDominant ? roots[0].re : null;

  return {
    c1,
    c2,
    discriminant: disc,
    sequence: seq,
    ratios,
    roots,
    poles,
    dominantPole,
    convergenceRadius,
    dominantGrowthRate,
    signedDominantRoot,
    isComplexConjugate,
    hasUniqueRealDominant,
  };
}

// ============================================================================
// PART 3: Pure Mathematical Core — Graph 3-Coloring & Complexity Cliff
// ============================================================================

export const GRAPH_3COL_INSTANCES = Object.freeze([
  {
    id: 'simple',
    label: '简单图 (可满足)',
    description: '6 顶点三角棱柱图 (χ = 3)',
    expectedSat: true,
    nodes: [
      { id: 0, x: 0.5, y: 0.14 },
      { id: 1, x: 0.2, y: 0.36 },
      { id: 2, x: 0.8, y: 0.36 },
      { id: 3, x: 0.5, y: 0.44 },
      { id: 4, x: 0.24, y: 0.82 },
      { id: 5, x: 0.76, y: 0.82 },
    ],
    edges: [
      [0, 1], [0, 2], [1, 2],
      [3, 4], [3, 5], [4, 5],
      [0, 3], [1, 4], [2, 5],
    ],
  },
  {
    id: 'petersen',
    label: '彼得森图 (难例)',
    description: '10 顶点 15 边彼得森图 (χ = 3)',
    expectedSat: true,
    nodes: (() => {
      const pts = [];
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + (i * TWO_PI) / 5;
        pts.push({ id: i, x: 0.5 + 0.39 * Math.cos(a), y: 0.52 + 0.39 * Math.sin(a) });
      }
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + (i * TWO_PI) / 5;
        pts.push({ id: i + 5, x: 0.5 + 0.19 * Math.cos(a), y: 0.52 + 0.19 * Math.sin(a) });
      }
      return pts;
    })(),
    edges: [
      [0, 1], [1, 2], [2, 3], [3, 4], [4, 0],
      [0, 5], [1, 6], [2, 7], [3, 8], [4, 9],
      [5, 7], [7, 9], [9, 6], [6, 8], [8, 5],
    ],
  },
  {
    id: 'k4_unsat',
    label: 'K₄ 团反例 (不可满足)',
    description: '含 4-团 K₄ 子图 (χ = 4 > 3，必冲突)',
    expectedSat: false,
    nodes: [
      { id: 0, x: 0.32, y: 0.24 },
      { id: 1, x: 0.68, y: 0.24 },
      { id: 2, x: 0.68, y: 0.66 },
      { id: 3, x: 0.32, y: 0.66 },
      { id: 4, x: 0.12, y: 0.45 },
      { id: 5, x: 0.88, y: 0.45 },
    ],
    edges: [
      [0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3],
      [4, 0], [4, 3], [5, 1], [5, 2],
    ],
  },
]);

/**
 * Polynomial-time O(|E|) verifier for Graph 3-Coloring.
 * Color values: -1 (uncolored), 0, 1, 2.
 */
export function verifyGraph3Coloring(graph, colors) {
  const V = graph.nodes.length;
  const conflicts = [];
  let uncoloredCount = 0;

  for (let i = 0; i < V; i++) {
    const c = colors[i];
    if (c !== 0 && c !== 1 && c !== 2) uncoloredCount += 1;
  }

  for (let ei = 0; ei < graph.edges.length; ei++) {
    const [u, v] = graph.edges[ei];
    const cu = colors[u];
    const cv = colors[v];
    if (cu >= 0 && cv >= 0 && cu === cv) {
      conflicts.push(ei);
    }
  }

  const complete = uncoloredCount === 0;
  const valid = complete && conflicts.length === 0;
  return {
    valid,
    complete,
    conflicts,
    conflictCount: conflicts.length,
    uncoloredCount,
    edgesChecked: graph.edges.length,
  };
}

/**
 * Exact backtracking solver for Graph 3-Coloring with node/backtrack counters and step trace.
 */
export function solveGraph3ColoringBacktrack(graph, { maxTrace = 360 } = {}) {
  const V = graph.nodes.length;
  const adj = Array.from({ length: V }, () => []);
  for (const [u, v] of graph.edges) {
    adj[u].push(v);
    adj[v].push(u);
  }

  const colors = new Array(V).fill(-1);
  let nodesVisited = 0;
  let backtracks = 0;
  let edgeChecks = 0;
  let solution = null;
  const trace = [];

  function record(vertex, color, action) {
    if (trace.length < maxTrace) {
      trace.push({
        vertex,
        color,
        action,
        colors: colors.slice(),
        nodesVisited,
        backtracks,
      });
    }
  }

  function isSafe(v, c) {
    for (const nb of adj[v]) {
      edgeChecks += 1;
      if (colors[nb] === c) return false;
    }
    return true;
  }

  function dfs(v) {
    if (v === V) {
      solution = colors.slice();
      record(v - 1, colors[v - 1], 'solved');
      return true;
    }
    for (let c = 0; c < 3; c++) {
      nodesVisited += 1;
      if (isSafe(v, c)) {
        colors[v] = c;
        record(v, c, 'try');
        if (dfs(v + 1)) return true;
        colors[v] = -1;
        backtracks += 1;
        record(v, -1, 'backtrack');
      } else {
        backtracks += 1;
      }
    }
    return false;
  }

  const satisfiable = dfs(0);
  if (!satisfiable) {
    record(-1, -1, 'unsat');
  }

  return {
    satisfiable,
    solution,
    nodesVisited,
    backtracks,
    edgeChecks,
    trace,
  };
}

export const TIME_BENCHMARKS = Object.freeze([
  { id: 'sec', label: '1 秒', seconds: 1, log10Sec: 0 },
  { id: 'day', label: '1 天', seconds: 86400, log10Sec: Math.log10(86400) },
  { id: 'year', label: '1 年', seconds: 31557600, log10Sec: Math.log10(31557600) },
  { id: 'universe', label: '宇宙年龄', seconds: 4.35e17, log10Sec: Math.log10(4.35e17) },
]);

export function formatHumanDuration(log10Seconds) {
  if (!Number.isFinite(log10Seconds)) return '—';
  const sec = log10Seconds < 20 ? Math.pow(10, log10Seconds) : Infinity;
  if (log10Seconds < -6) return `${(Math.pow(10, log10Seconds + 9)).toFixed(1)} ns`;
  if (log10Seconds < -3) return `${(Math.pow(10, log10Seconds + 6)).toFixed(1)} μs`;
  if (log10Seconds < 0) return `${(Math.pow(10, log10Seconds + 3)).toFixed(2)} ms`;
  if (sec < 60) return `${sec.toFixed(2)} 秒`;
  if (sec < 3600) return `${(sec / 60).toFixed(1)} 分钟`;
  if (sec < 86400) return `${(sec / 3600).toFixed(1)} 小时`;
  if (sec < 31557600) return `${(sec / 86400).toFixed(1)} 天`;
  const years = sec / 31557600;
  if (years < 1e6) return `${years.toFixed(1)} 年`;
  const uniLog = log10Seconds - Math.log10(4.35e17);
  if (uniLog < 0) return `${(years / 1e6).toFixed(1)} 百万年`;
  if (uniLog < 3) return `${Math.pow(10, uniLog).toFixed(1)} × 宇宙年龄`;
  return `10^${uniLog.toFixed(1)} × 宇宙年龄`;
}

export function computeComplexityCliff(n = 20, opsPerSec = 1e9) {
  const nVal = clamp(n, 2, 100);
  const log10Rate = Math.log10(Math.max(1, opsPerSec));

  let log10Fact = 0;
  for (let k = 2; k <= Math.round(nVal); k++) {
    log10Fact += Math.log10(k);
  }

  const classes = [
    { id: 'logn', label: 'O(log n)', log10Ops: Math.log10(Math.max(1, Math.log2(nVal))) },
    { id: 'n', label: 'O(n)', log10Ops: Math.log10(nVal) },
    { id: 'nlogn', label: 'O(n log n)', log10Ops: Math.log10(nVal * Math.max(1, Math.log2(nVal))) },
    { id: 'n2', label: 'O(n²)', log10Ops: 2 * Math.log10(nVal) },
    { id: 'exp2', label: 'O(2ⁿ)', log10Ops: nVal * Math.LOG10E * Math.LN2 },
    { id: 'fact', label: 'O(n!)', log10Ops: log10Fact },
  ];

  return classes.map((c) => {
    const log10Seconds = c.log10Ops - log10Rate;
    return {
      ...c,
      log10Seconds,
      humanTime: formatHumanDuration(log10Seconds),
    };
  });
}

// ============================================================================
// LAB 1 MOUNT: clt_galton
// ============================================================================

const FORMULA_CLT_A =
  '\\bar{X}_n = \\frac{1}{n}\\sum_{i=1}^n X_i \\xrightarrow{d} \\mathcal{N}\\!\\left(\\mu, \\frac{\\sigma^2}{n}\\right),\\quad \\mathrm{SE}=\\frac{\\sigma}{\\sqrt{n}},\\quad \\bar{X}_k \\xrightarrow{\\text{a.s.}} \\mu';
const FORMULA_CLT_B =
  'z_{1-\\alpha}=\\Phi^{-1}(1-\\alpha),\\quad \\beta=\\Phi\\!\\left(z_{1-\\alpha}-d\\sqrt{n}\\right),\\quad \\mathrm{Power}=1-\\beta';

function drawCltModeA(ctx, width, height, pal, sim) {
  const { stacked, left, right } = splitDualPanels(width, height, 0.54);
  if (stacked) {
    drawPanelDivider(ctx, 10, left.h, width - 10, left.h, pal);
  } else {
    drawPanelDivider(ctx, left.w, 10, left.w, height - 10, pal);
  }

  // --- Left Panel: Sample Mean Histogram + Theoretical Gaussian ---
  {
    const { x: x0, y: y0, w, h } = left;
    const compact = w < 280 || h < 210;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, y0, w, h);
    ctx.clip();

    ctx.font = `700 ${compact ? 10 : 11}px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink2;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(`样本均值分布 (${sim.distLabel}, n=${sim.n})`, x0 + 10, y0 + 7);

    // Legend top-right
    ctx.font = `600 ${compact ? 8.5 : 9.5}px ${FONT_SANS}`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    const legY = y0 + 12;
    ctx.fillStyle = pal.emerald;
    ctx.fillText('理论高斯', x0 + w - 10, legY);
    const gW = ctx.measureText('理论高斯').width;
    ctx.fillRect(x0 + w - 10 - gW - 10, legY - 1.5, 8, 3);

    const padL = compact ? 30 : 36;
    const padR = 12;
    const padT = 26;
    const padB = compact ? 22 : 24;
    const px = x0 + padL;
    const py = y0 + padT;
    const pw = Math.max(80, w - padL - padR);
    const ph = Math.max(60, h - padT - padB);

    const mapX = (v) => px + ((v - sim.xMin) / Math.max(1e-9, sim.xMax - sim.xMin)) * pw;
    const yMax = sim.maxDensity * 1.14;
    const mapY = (d) => py + ph - (d / Math.max(1e-9, yMax)) * ph;

    // Horizontal grid lines
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    for (let i = 0; i <= 3; i++) {
      const gy = py + (ph * i) / 3;
      ctx.beginPath();
      ctx.moveTo(px, gy);
      ctx.lineTo(px + pw, gy);
      ctx.stroke();
    }

    // Histogram bars
    for (const b of sim.bins) {
      const bx0 = mapX(b.x0);
      const bx1 = mapX(b.x1);
      const by = mapY(b.density);
      ctx.fillStyle = pal.accentSoft;
      ctx.fillRect(bx0 + 0.5, by, Math.max(1, bx1 - bx0 - 1), py + ph - by);
      ctx.strokeStyle = pal.accent;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 0.8;
      ctx.strokeRect(bx0 + 0.5, by, Math.max(1, bx1 - bx0 - 1), py + ph - by);
      ctx.globalAlpha = 1;
    }

    // Theoretical Gaussian curve N(mu, sigma^2/n)
    ctx.beginPath();
    const steps = 120;
    for (let i = 0; i <= steps; i++) {
      const xv = sim.xMin + ((sim.xMax - sim.xMin) * i) / steps;
      const z = (xv - sim.mu) / sim.theoreticalSE;
      const dens = normalPdf(z) / sim.theoreticalSE;
      const cx = mapX(xv);
      const cy = mapY(dens);
      if (i === 0) ctx.moveTo(cx, cy);
      else ctx.lineTo(cx, cy);
    }
    ctx.strokeStyle = pal.emerald;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Mean vertical line
    const muX = mapX(sim.mu);
    ctx.save();
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = pal.amber;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(muX, py);
    ctx.lineTo(muX, py + ph);
    ctx.stroke();
    ctx.restore();

    // X-axis & ticks
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(px, py + ph);
    ctx.lineTo(px + pw, py + ph);
    ctx.stroke();

    ctx.font = `500 ${compact ? 8.5 : 9}px ${FONT_MONO}`;
    ctx.fillStyle = pal.ink3;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const ticks = [sim.xMin, sim.mu, sim.xMax];
    for (const tv of ticks) {
      ctx.fillText(tv.toFixed(2), mapX(tv), py + ph + 4);
    }

    // KS pill top-left inside plot
    drawPillTag(
      ctx,
      px + 42,
      py + 12,
      `KS=${sim.ksDistance.toFixed(3)}`,
      pal.bgSubtle,
      pal.accent,
      pal.accent,
      `700 ${compact ? 8.5 : 9}px ${FONT_MONO}`
    );

    ctx.restore();
  }

  // --- Right Panel: Law of Large Numbers Running Average ---
  {
    const { x: x0, y: y0, w, h } = right;
    const compact = w < 280 || h < 210;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, y0, w, h);
    ctx.clip();

    ctx.font = `700 ${compact ? 10 : 11}px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink2;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('大数定律：累积样本均值收敛轨迹', x0 + 10, y0 + 7);

    const padL = compact ? 34 : 40;
    const padR = 12;
    const padT = 26;
    const padB = compact ? 22 : 24;
    const px = x0 + padL;
    const py = y0 + padT;
    const pw = Math.max(80, w - padL - padR);
    const ph = Math.max(60, h - padT - padB);

    const ySpread = Math.max(sim.sigma * 1.15, 0.35);
    const yLo = sim.mu - ySpread;
    const yHi = sim.mu + ySpread;
    const mapX = (k) => px + ((k - 1) / Math.max(1, sim.llnTotal - 1)) * pw;
    const mapY = (v) => py + ph - ((clamp(v, yLo, yHi) - yLo) / (yHi - yLo)) * ph;

    // ±2*sigma/sqrt(k) convergence envelope
    ctx.beginPath();
    for (let i = 0; i < sim.llnTrace.length; i++) {
      const pt = sim.llnTrace[i];
      const cx = mapX(pt.k);
      const cy = mapY(sim.mu + (2 * sim.sigma) / Math.sqrt(pt.k));
      if (i === 0) ctx.moveTo(cx, cy);
      else ctx.lineTo(cx, cy);
    }
    for (let i = sim.llnTrace.length - 1; i >= 0; i--) {
      const pt = sim.llnTrace[i];
      const cx = mapX(pt.k);
      const cy = mapY(sim.mu - (2 * sim.sigma) / Math.sqrt(pt.k));
      ctx.lineTo(cx, cy);
    }
    ctx.closePath();
    ctx.fillStyle = pal.amberSoft;
    ctx.fill();

    // True mu dashed line
    const muY = mapY(sim.mu);
    ctx.save();
    ctx.setLineDash([5, 3]);
    ctx.strokeStyle = pal.emerald;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(px, muY);
    ctx.lineTo(px + pw, muY);
    ctx.stroke();
    ctx.restore();

    // Running mean trace
    ctx.beginPath();
    for (let i = 0; i < sim.llnTrace.length; i++) {
      const pt = sim.llnTrace[i];
      const cx = mapX(pt.k);
      const cy = mapY(pt.runningMean);
      if (i === 0) ctx.moveTo(cx, cy);
      else ctx.lineTo(cx, cy);
    }
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Axes & labels
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px, py + ph);
    ctx.lineTo(px + pw, py + ph);
    ctx.stroke();

    ctx.font = `500 ${compact ? 8.5 : 9}px ${FONT_MONO}`;
    ctx.fillStyle = pal.ink3;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(`μ=${sim.mu.toFixed(2)}`, px - 4, muY);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('k=1', px + 8, py + ph + 4);
    ctx.fillText(`k=${Math.round(sim.llnTotal / 2)}`, px + pw * 0.5, py + ph + 4);
    ctx.fillText(`k=${sim.llnTotal}`, px + pw - 10, py + ph + 4);

    // Legend note
    ctx.font = `600 ${compact ? 8.5 : 9}px ${FONT_SANS}`;
    ctx.fillStyle = pal.amber;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillText('带状区: μ±2σ/√k', x0 + w - 10, py + 4);

    ctx.restore();
  }
}

function drawCltModeB(ctx, width, height, pal, ht) {
  const compact = width < 440;
  ctx.save();

  ctx.font = `700 ${compact ? 10.5 : 11.5}px ${FONT_SANS}`;
  ctx.fillStyle = pal.ink2;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('假设检验采样分布：H₀ ~ N(0, 1)  vs  H₁ ~ N(d√n, 1)', 12, 8);

  const padL = compact ? 32 : 42;
  const padR = 16;
  const padT = compact ? 32 : 34;
  const padB = compact ? 28 : 30;
  const px = padL;
  const py = padT;
  const pw = Math.max(120, width - padL - padR);
  const ph = Math.max(100, height - padT - padB);

  const xMin = -3.6;
  const xMax = Math.max(4.4, ht.ncp + 3.6);
  const yMax = normalPdf(0) * 1.18;

  const mapX = (z) => px + ((z - xMin) / (xMax - xMin)) * pw;
  const mapY = (d) => py + ph - (d / yMax) * ph;

  // Grid lines
  ctx.strokeStyle = pal.grid;
  ctx.lineWidth = 1;
  for (let i = 0; i <= 3; i++) {
    const gy = py + (ph * i) / 3;
    ctx.beginPath();
    ctx.moveTo(px, gy);
    ctx.lineTo(px + pw, gy);
    ctx.stroke();
  }

  const fillRegion = (zStart, zEnd, mean, fillStyle) => {
    const a = clamp(zStart, xMin, xMax);
    const b = clamp(zEnd, xMin, xMax);
    if (b <= a) return;
    ctx.beginPath();
    ctx.moveTo(mapX(a), mapY(0));
    const steps = 80;
    for (let i = 0; i <= steps; i++) {
      const z = a + ((b - a) * i) / steps;
      ctx.lineTo(mapX(z), mapY(normalPdf(z - mean)));
    }
    ctx.lineTo(mapX(b), mapY(0));
    ctx.closePath();
    ctx.fillStyle = fillStyle;
    ctx.fill();
  };

  // Shaded areas: Power (emerald), Beta (amber), Alpha (crimson)
  fillRegion(ht.zCrit, xMax, ht.ncp, pal.isDark ? 'rgba(45,212,191,0.22)' : 'rgba(15,118,110,0.18)');
  fillRegion(xMin, ht.zCrit, ht.ncp, pal.isDark ? 'rgba(245,158,11,0.22)' : 'rgba(180,83,9,0.18)');
  fillRegion(ht.zCrit, xMax, 0, pal.isDark ? 'rgba(251,113,133,0.34)' : 'rgba(190,18,60,0.26)');

  // Draw H0 and H1 curves
  const strokeNormal = (mean, color) => {
    ctx.beginPath();
    const steps = 160;
    for (let i = 0; i <= steps; i++) {
      const z = xMin + ((xMax - xMin) * i) / steps;
      const cx = mapX(z);
      const cy = mapY(normalPdf(z - mean));
      if (i === 0) ctx.moveTo(cx, cy);
      else ctx.lineTo(cx, cy);
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.2;
    ctx.stroke();
  };

  strokeNormal(0, pal.accent);
  strokeNormal(ht.ncp, pal.emerald);

  // Critical threshold vertical line z_{1-alpha}
  const critX = mapX(ht.zCrit);
  ctx.save();
  ctx.setLineDash([5, 3]);
  ctx.strokeStyle = pal.crimson;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(critX, py);
  ctx.lineTo(critX, py + ph);
  ctx.stroke();
  ctx.restore();

  drawPillTag(
    ctx,
    clamp(critX, px + 44, px + pw - 44),
    py + 10,
    `z=${ht.zCrit.toFixed(2)}`,
    pal.bg,
    pal.crimson,
    pal.crimson,
    `700 ${compact ? 8.5 : 9.5}px ${FONT_MONO}`
  );

  // Peak labels for H0 and H1
  ctx.font = `700 ${compact ? 9.5 : 10.5}px ${FONT_SANS}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillStyle = pal.accent;
  ctx.fillText('H₀', mapX(0), mapY(normalPdf(0)) - 4);
  ctx.fillStyle = pal.emerald;
  ctx.fillText(`H₁ (δ=${ht.ncp.toFixed(2)})`, clamp(mapX(ht.ncp), px + 40, px + pw - 40), mapY(normalPdf(0)) - 4);

  // Legend strip top-right
  const legFont = `600 ${compact ? 8.5 : 9.5}px ${FONT_SANS}`;
  ctx.font = legFont;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'top';
  const rx = width - 12;
  ctx.fillStyle = pal.crimson;
  ctx.fillText(`α=${(ht.alpha * 100).toFixed(1)}%`, rx, 9);
  const w1 = ctx.measureText(`α=${(ht.alpha * 100).toFixed(1)}%`).width;
  ctx.fillStyle = pal.amber;
  ctx.fillText(`β=${(ht.beta * 100).toFixed(1)}%`, rx - w1 - 12, 9);
  const w2 = ctx.measureText(`β=${(ht.beta * 100).toFixed(1)}%`).width;
  ctx.fillStyle = pal.emerald;
  ctx.fillText(`功效=${(ht.power * 100).toFixed(1)}%`, rx - w1 - w2 - 24, 9);

  // X-axis & ticks
  ctx.strokeStyle = pal.axis;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(px, py + ph);
  ctx.lineTo(px + pw, py + ph);
  ctx.stroke();

  ctx.font = `500 ${compact ? 8.5 : 9}px ${FONT_MONO}`;
  ctx.fillStyle = pal.ink3;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  const step = xMax - xMin > 12 ? 2 : 1;
  for (let z = Math.ceil(xMin); z <= Math.floor(xMax); z += step) {
    ctx.fillText(String(z), mapX(z), py + ph + 5);
  }

  ctx.restore();
}

function mountCltGaltonLab(containerEl, hostApi) {
  ensureLocalStyles();
  const isCauchyCf = () => Boolean(hostApi?.getCfFlags?.()?.['drop-finite-variance']);
  const runSim = () => simulateCltAndLln({ ...state, cauchyCollapse: isCauchyCf() });
  const shell = createLabShell(containerEl, {
    title: '概率极限与统计检验实验室 · CLT 坍缩与检验功效',
    badge: '统计 / 中心极限定理 & 检验',
    formula: FORMULA_CLT_A,
    hint: '切换不同偏态/双峰母体分布并增大样本量 n，观察直方图向理论高斯密度坍缩，以及右侧累积均值收敛至 μ。',
    stageClass: 'af-pd-stage',
  });

  // Insert mode tabs in header
  const tabsEl = document.createElement('div');
  tabsEl.className = 'af-sb-tabs';
  tabsEl.innerHTML = `
    <button type="button" class="af-sb-tab is-active" data-mode="clt">中心极限定理 & LLN</button>
    <button type="button" class="af-sb-tab" data-mode="ht">假设检验 α/β 与功效</button>
  `;
  const badgeEl = shell.headEl.querySelector('.af-sb-badge');
  shell.headEl.insertBefore(tabsEl, badgeEl);

  const state = {
    mode: 'clt',
    distId: 'exponential',
    n: 8,
    M: 1200,
    seed: 42,
    alpha: 0.05,
    effectSize: 0.5,
    htN: 36,
  };

  let cachedSim = runSim();

  shell.controlsEl.innerHTML = `
    <div class="af-sb-presets" data-panel="clt" style="width:100%">
      <span class="af-pd-ctrl-label">母体分布:</span>
      ${Object.values(CLT_DISTRIBUTIONS)
        .map(
          (d) =>
            `<button type="button" class="af-sb-btn ${d.id === state.distId ? 'is-active' : ''}" data-dist="${d.id}">${d.label}</button>`
        )
        .join('')}
      <button type="button" class="af-sb-btn" data-action="resample">↻ 重新抽样</button>
    </div>
    <div class="af-sb-ctrl" data-panel="clt">
      <label>样本量 n</label>
      <input type="range" data-input="clt-n" min="1" max="40" step="1" value="${state.n}" />
      <span class="af-sb-val" data-val="clt-n">${state.n}</span>
    </div>
    <div class="af-sb-ctrl" data-panel="clt">
      <label>试验次数 M</label>
      <input type="range" data-input="clt-m" min="200" max="4000" step="100" value="${state.M}" />
      <span class="af-sb-val" data-val="clt-m">${state.M}</span>
    </div>

    <div class="af-sb-ctrl" data-panel="ht" style="display:none">
      <label>显著性 α</label>
      <input type="range" data-input="ht-alpha" min="0.01" max="0.15" step="0.005" value="${state.alpha}" />
      <span class="af-sb-val" data-val="ht-alpha">${state.alpha.toFixed(3)}</span>
    </div>
    <div class="af-sb-ctrl" data-panel="ht" style="display:none">
      <label>效应量 d</label>
      <input type="range" data-input="ht-d" min="0.1" max="1.5" step="0.05" value="${state.effectSize}" />
      <span class="af-sb-val" data-val="ht-d">${state.effectSize.toFixed(2)}</span>
    </div>
    <div class="af-sb-ctrl" data-panel="ht" style="display:none">
      <label>样本量 n</label>
      <input type="range" data-input="ht-n" min="10" max="120" step="2" value="${state.htN}" />
      <span class="af-sb-val" data-val="ht-n">${state.htN}</span>
    </div>
  `;

  const tabBtns = Array.from(tabsEl.querySelectorAll('.af-sb-tab'));
  const cltPanels = Array.from(shell.controlsEl.querySelectorAll('[data-panel="clt"]'));
  const htPanels = Array.from(shell.controlsEl.querySelectorAll('[data-panel="ht"]'));
  const distBtns = Array.from(shell.controlsEl.querySelectorAll('[data-dist]'));
  const resampleBtn = shell.controlsEl.querySelector('[data-action="resample"]');
  const nSlider = shell.controlsEl.querySelector('[data-input="clt-n"]');
  const mSlider = shell.controlsEl.querySelector('[data-input="clt-m"]');
  const nVal = shell.controlsEl.querySelector('[data-val="clt-n"]');
  const mVal = shell.controlsEl.querySelector('[data-val="clt-m"]');
  const alphaSlider = shell.controlsEl.querySelector('[data-input="ht-alpha"]');
  const dSlider = shell.controlsEl.querySelector('[data-input="ht-d"]');
  const htNSlider = shell.controlsEl.querySelector('[data-input="ht-n"]');
  const alphaVal = shell.controlsEl.querySelector('[data-val="ht-alpha"]');
  const dVal = shell.controlsEl.querySelector('[data-val="ht-d"]');
  const htNVal = shell.controlsEl.querySelector('[data-val="ht-n"]');

  function redraw() {
    const pal = readThemePalette();
    const { ctx, width, height } = setupCanvasContext(shell.canvas);
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, width, height);

    if (state.mode === 'clt') {
      const cfCauchy = isCauchyCf();
      drawCltModeA(ctx, width, height, pal, cachedSim);
      if (cfCauchy) {
        drawPillTag(
          ctx,
          width * 0.5,
          16,
          '⚠ 反事实激活：Cauchy(0,1) 方差 σ²=∞，样本均值仍服从柯西分布，CLT 与 LLN 双重崩塌！',
          pal.crimsonSoft,
          pal.crimson,
          pal.crimson,
          `700 10.5px ${FONT_SANS}`
        );
      }
      shell.metricsEl.innerHTML = cfCauchy
        ? `
        <span class="af-sb-metric af-sb-metric--crimson">母体方差 σ²<strong>∞（柯西重尾）</strong></span>
        <span class="af-sb-metric af-sb-metric--crimson">样本均值分布<strong>仍为 Cauchy(0,1)</strong></span>
        <span class="af-sb-metric af-sb-metric--amber">实测极端标准差<strong>${cachedSim.empiricalSE.toFixed(2)}（发散）</strong></span>
        <span class="af-sb-metric af-sb-metric--crimson">偏离正态 KS<strong>${cachedSim.ksDistance.toFixed(3)}（不坍缩）</strong></span>
      `
        : `
        <span class="af-sb-metric">母体均值 μ<strong>${cachedSim.mu.toFixed(3)}</strong></span>
        <span class="af-sb-metric af-sb-metric--emerald">理论标准误 σ/√n<strong>${cachedSim.theoreticalSE.toFixed(4)}</strong></span>
        <span class="af-sb-metric">实测标准误<strong>${cachedSim.empiricalSE.toFixed(4)}</strong></span>
        <span class="af-sb-metric af-sb-metric--accent">KS 距离 D<sub>M</sub><strong>${cachedSim.ksDistance.toFixed(4)}</strong></span>
      `;
    } else {
      const ht = computeHypothesisTest({
        alpha: state.alpha,
        effectSize: state.effectSize,
        n: state.htN,
      });
      drawCltModeB(ctx, width, height, pal, ht);
      shell.metricsEl.innerHTML = `
        <span class="af-sb-metric">临界值 z<sub>1-α</sub><strong>${ht.zCrit.toFixed(3)}</strong></span>
        <span class="af-sb-metric af-sb-metric--crimson">Ⅰ类错误 α<strong>${(ht.alpha * 100).toFixed(1)}%</strong></span>
        <span class="af-sb-metric af-sb-metric--amber">Ⅱ类错误 β<strong>${(ht.beta * 100).toFixed(1)}%</strong></span>
        <span class="af-sb-metric af-sb-metric--emerald">检验功效 1-β<strong>${(ht.power * 100).toFixed(1)}%</strong></span>
        <span class="af-sb-metric">80%功效最小 n<strong>${ht.minNFor80Power}</strong></span>
      `;
    }
  }

  function switchMode(mode) {
    state.mode = mode;
    tabBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.mode === mode));
    cltPanels.forEach((el) => (el.style.display = mode === 'clt' ? '' : 'none'));
    htPanels.forEach((el) => (el.style.display = mode === 'ht' ? '' : 'none'));
    shell.stageEl.className = `af-sb-stage ${mode === 'clt' ? 'af-pd-stage' : 'af-pd-stage--single'}`;
    shell.setFormula(mode === 'clt' ? FORMULA_CLT_A : FORMULA_CLT_B);
    shell.setHint(
      mode === 'clt'
        ? '切换不同偏态/双峰母体分布并增大样本量 n，观察直方图向理论高斯密度坍缩，以及右侧累积均值收敛至 μ。'
        : '拖动显著性水平 α、效应量 d 与样本量 n，直观权衡第一类错误 α、第二类错误 β 与检验功效 1-β。'
    );
    redraw();
  }

  tabBtns.forEach((b) => b.addEventListener('click', () => switchMode(b.dataset.mode)));

  distBtns.forEach((b) =>
    b.addEventListener('click', () => {
      state.distId = b.dataset.dist;
      distBtns.forEach((btn) => btn.classList.toggle('is-active', btn.dataset.dist === state.distId));
      cachedSim = runSim();
      redraw();
    })
  );

  resampleBtn.addEventListener('click', () => {
    state.seed = (state.seed + 7919) >>> 0;
    cachedSim = runSim();
    redraw();
  });

  nSlider.addEventListener('input', () => {
    state.n = Number(nSlider.value);
    nVal.textContent = String(state.n);
    cachedSim = runSim();
    redraw();
  });

  mSlider.addEventListener('input', () => {
    state.M = Number(mSlider.value);
    mVal.textContent = String(state.M);
    cachedSim = runSim();
    redraw();
  });

  alphaSlider.addEventListener('input', () => {
    state.alpha = Number(alphaSlider.value);
    alphaVal.textContent = state.alpha.toFixed(3);
    redraw();
  });

  dSlider.addEventListener('input', () => {
    state.effectSize = Number(dSlider.value);
    dVal.textContent = state.effectSize.toFixed(2);
    redraw();
  });

  htNSlider.addEventListener('input', () => {
    state.htN = Number(htNSlider.value);
    htNVal.textContent = String(state.htN);
    redraw();
  });

  const unbindCf = hostApi?.onCfChange?.(() => {
    if (state.mode !== 'clt') switchMode('clt');
    cachedSim = runSim();
    redraw();
  });
  const unbindObservers = bindThemeAndResize(containerEl, redraw);
  redraw();

  return () => {
    if (typeof unbindCf === 'function') unbindCf();
    unbindObservers();
  };
}

// ============================================================================
// LAB 2 MOUNT: comb_genfunc
// ============================================================================

const FORMULA_COMB_A =
  'C_n = \\binom{2n}{n} - \\binom{2n}{n-1} = \\frac{1}{n+1}\\binom{2n}{n},\\quad \\text{反射双射: } (0,0)\\to(n,n) \\text{ 越界路径} \\longleftrightarrow (0,0)\\to(n-1,n+1)';
const FORMULA_COMB_B =
  'G(z)=\\sum_{n=0}^{\\infty} a_n z^n = \\frac{z}{1 - c_1 z - c_2 z^2},\\quad \\frac{a_{n+1}}{a_n} \\to \\frac{1}{|z_1|}';

function drawBinaryTree(ctx, root, x0, y0, w, h, pal) {
  if (!root) return;
  // Compute tree depth
  const getDepth = (node) => (!node ? 0 : 1 + Math.max(getDepth(node.left), getDepth(node.right)));
  const depth = Math.max(1, getDepth(root));
  const levelH = Math.min(34, h / Math.max(1.5, depth));

  function layoutAndDraw(node, x, y, span, level) {
    if (!node) return;
    const childY = y + levelH;
    const dx = Math.max(12, span * 0.48);

    if (node.left) {
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - dx, childY);
      ctx.stroke();
      layoutAndDraw(node.left, x - dx, childY, span * 0.5, level + 1);
    }
    if (node.right) {
      ctx.strokeStyle = pal.emerald;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + dx, childY);
      ctx.stroke();
      layoutAndDraw(node.right, x + dx, childY, span * 0.5, level + 1);
    }

    ctx.beginPath();
    ctx.arc(x, y, 5.2, 0, TWO_PI);
    ctx.fillStyle = level === 0 ? pal.amber : pal.accent;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = pal.bg;
    ctx.stroke();
  }

  layoutAndDraw(root, x0 + w * 0.5, y0 + 10, Math.min(w * 0.44, 96), 0);
}

function drawCombModeA(ctx, width, height, pal, state, dyckPaths, badPathInfo) {
  const { stacked, left, right } = splitDualPanels(width, height, 0.52);
  if (stacked) drawPanelDivider(ctx, 10, left.h, width - 10, left.h, pal);
  else drawPanelDivider(ctx, left.w, 10, left.w, height - 10, pal);

  const n = state.n;
  const showRefl = state.showReflection;
  const curSteps = dyckPaths[state.pathIdx % dyckPaths.length];

  // --- Left Panel: n x n (or n x (n+1)) Lattice Grid ---
  {
    const { x: x0, y: y0, w, h } = left;
    const compact = w < 270 || h < 210;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, y0, w, h);
    ctx.clip();

    ctx.font = `700 ${compact ? 10 : 11}px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink2;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(
      showRefl ? `反射原理双射 (n=${n})` : `Dyck 合法格路径 #${state.pathIdx + 1}/${dyckPaths.length}`,
      x0 + 10,
      y0 + 7
    );

    const maxGX = n;
    const maxGY = showRefl ? n + 1 : n;
    const padL = 28;
    const padR = 18;
    const padT = 28;
    const padB = 22;
    const cell = Math.min((w - padL - padR) / maxGX, (h - padT - padB) / maxGY);
    const gridW = cell * maxGX;
    const gridH = cell * maxGY;
    const gx0 = x0 + (w - gridW) * 0.5;
    const gy0 = y0 + padT + (h - padT - padB - gridH) * 0.5;

    const mapX = (ix) => gx0 + ix * cell;
    const mapY = (iy) => gy0 + gridH - iy * cell;

    // Grid lines
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    for (let i = 0; i <= maxGX; i++) {
      ctx.beginPath();
      ctx.moveTo(mapX(i), mapY(0));
      ctx.lineTo(mapX(i), mapY(maxGY));
      ctx.stroke();
    }
    for (let j = 0; j <= maxGY; j++) {
      ctx.beginPath();
      ctx.moveTo(mapX(0), mapY(j));
      ctx.lineTo(mapX(maxGX), mapY(j));
      ctx.stroke();
    }

    // Diagonal y = x
    ctx.save();
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(mapX(0), mapY(0));
    ctx.lineTo(mapX(n), mapY(n));
    ctx.stroke();

    // Forbidden barrier y = x + 1
    ctx.strokeStyle = pal.crimson;
    ctx.globalAlpha = showRefl ? 0.85 : 0.4;
    ctx.lineWidth = showRefl ? 1.6 : 1.1;
    ctx.beginPath();
    ctx.moveTo(mapX(0), mapY(1));
    ctx.lineTo(mapX(showRefl ? n : n - 1), mapY(showRefl ? n + 1 : n));
    ctx.stroke();
    ctx.restore();

    if (!showRefl) {
      const pts = stepsToLatticePoints(curSteps);
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 2.6;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      pts.forEach((p, idx) => {
        if (idx === 0) ctx.moveTo(mapX(p.x), mapY(p.y));
        else ctx.lineTo(mapX(p.x), mapY(p.y));
      });
      ctx.stroke();

      for (const p of pts) {
        ctx.beginPath();
        ctx.arc(mapX(p.x), mapY(p.y), 3.1, 0, TWO_PI);
        ctx.fillStyle = pal.accent;
        ctx.fill();
      }
      // Endpoint marker
      ctx.beginPath();
      ctx.arc(mapX(n), mapY(n), 4.6, 0, TWO_PI);
      ctx.fillStyle = pal.emerald;
      ctx.fill();
    } else if (badPathInfo && !badPathInfo.isValid) {
      const { points, reflectedPoints, firstHitIdx, firstHitPoint } = badPathInfo;
      // Prefix (0 .. firstHitIdx) in amber
      ctx.strokeStyle = pal.amber;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let i = 0; i <= firstHitIdx; i++) {
        const p = points[i];
        if (i === 0) ctx.moveTo(mapX(p.x), mapY(p.y));
        else ctx.lineTo(mapX(p.x), mapY(p.y));
      }
      ctx.stroke();

      // Original suffix (firstHitIdx .. end) in crimson dashed
      ctx.save();
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = pal.crimson;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      for (let i = firstHitIdx; i < points.length; i++) {
        const p = points[i];
        if (i === firstHitIdx) ctx.moveTo(mapX(p.x), mapY(p.y));
        else ctx.lineTo(mapX(p.x), mapY(p.y));
      }
      ctx.stroke();
      ctx.restore();

      // Reflected suffix (firstHitIdx .. end) in emerald solid -> (n-1, n+1)
      ctx.strokeStyle = pal.emerald;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let i = firstHitIdx; i < reflectedPoints.length; i++) {
        const p = reflectedPoints[i];
        if (i === firstHitIdx) ctx.moveTo(mapX(p.x), mapY(p.y));
        else ctx.lineTo(mapX(p.x), mapY(p.y));
      }
      ctx.stroke();

      // First hit ring
      ctx.beginPath();
      ctx.arc(mapX(firstHitPoint.x), mapY(firstHitPoint.y), 5.5, 0, TWO_PI);
      ctx.fillStyle = pal.crimson;
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = pal.bg;
      ctx.stroke();

      // Reflected endpoint (n-1, n+1)
      ctx.beginPath();
      ctx.arc(mapX(n - 1), mapY(n + 1), 5, 0, TWO_PI);
      ctx.fillStyle = pal.emerald;
      ctx.fill();
      drawPillTag(
        ctx,
        clamp(mapX(n - 1) - 18, x0 + 36, x0 + w - 36),
        mapY(n + 1) - 11,
        `(${n - 1},${n + 1})`,
        pal.bg,
        pal.emerald,
        pal.emerald,
        `700 8.5px ${FONT_MONO}`
      );
    }

    // Coordinate labels
    ctx.font = `500 8.5px ${FONT_MONO}`;
    ctx.fillStyle = pal.ink3;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('(0,0)', mapX(0), mapY(0) + 4);
    ctx.fillText(`(${n},${n})`, mapX(n), mapY(n) + 5);

    ctx.restore();
  }

  // --- Right Panel: Balanced Parentheses + Bijective Binary Tree ---
  {
    const { x: x0, y: y0, w, h } = right;
    const compact = w < 270 || h < 210;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, y0, w, h);
    ctx.clip();

    ctx.font = `700 ${compact ? 10 : 11}px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink2;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(
      showRefl ? '反射双射计数分解' : '双射对象：合法括号串 & 二叉树',
      x0 + 10,
      y0 + 7
    );

    if (showRefl && badPathInfo) {
      const total = binomial(2 * n, n);
      const bad = binomial(2 * n, n - 1);
      const cat = catalanNumber(n);
      const boxX = x0 + 14;
      const boxW = w - 28;
      let cy = y0 + 36;

      const rows = [
        { label: '总单调路径 (0,0)→(n,n)', val: `C(2n, n) = ${total}`, color: pal.ink },
        { label: '越界路径 ↔ (0,0)→(n-1,n+1)', val: `C(2n, n-1) = ${bad}`, color: pal.crimson },
        { label: '合法 Dyck 路径 (卡特兰数)', val: `C_${n} = ${total} - ${bad} = ${cat}`, color: pal.emerald },
      ];
      for (const r of rows) {
        drawRoundedRect(ctx, boxX, cy, boxW, 42, 8);
        ctx.fillStyle = pal.bgSubtle;
        ctx.fill();
        ctx.strokeStyle = pal.axis;
        ctx.globalAlpha = 0.35;
        ctx.stroke();
        ctx.globalAlpha = 1;

        ctx.font = `600 ${compact ? 9.5 : 10.5}px ${FONT_SANS}`;
        ctx.fillStyle = pal.ink2;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(r.label, boxX + 10, cy + 6);

        ctx.font = `700 ${compact ? 11 : 12.5}px ${FONT_MONO}`;
        ctx.fillStyle = r.color;
        ctx.fillText(r.val, boxX + 10, cy + 22);
        cy += 50;
      }

      if (badPathInfo.firstHitPoint) {
        ctx.font = `600 ${compact ? 9 : 10}px ${FONT_SANS}`;
        ctx.fillStyle = pal.amber;
        ctx.fillText(
          `首次触碰 y=x+1 于 (${badPathInfo.firstHitPoint.x}, ${badPathInfo.firstHitPoint.y})，后段 E↔N 反射`,
          boxX,
          cy + 4
        );
      }
    } else {
      const parens = dyckPathToParens(curSteps);
      // Draw color-coded parentheses by depth
      const pFont = `700 ${compact ? 14 : 17}px ${FONT_MONO}`;
      ctx.font = pFont;
      const charW = ctx.measureText('(').width + 1.5;
      const startX = x0 + (w - parens.length * charW) * 0.5;
      const py = y0 + 40;
      const depthColors = [pal.accent, pal.emerald, pal.amber, pal.violet, pal.cyan, pal.crimson];
      let d = 0;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      for (let i = 0; i < parens.length; i++) {
        const ch = parens[i];
        const colIdx = ch === '(' ? d : Math.max(0, d - 1);
        ctx.fillStyle = depthColors[colIdx % depthColors.length];
        ctx.fillText(ch, startX + i * charW, py);
        d += ch === '(' ? 1 : -1;
      }

      // Draw bijective binary tree
      const tree = dyckPathToBinaryTree(curSteps);
      drawBinaryTree(ctx, tree, x0 + 8, y0 + 62, w - 16, h - 94, pal);

      // Bottom summary
      ctx.font = `600 ${compact ? 9 : 10}px ${FONT_SANS}`;
      ctx.fillStyle = pal.ink2;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(
        `${n + 2} 边形三角剖分数 = ${n} 节点二叉树数 = C_${n} = ${catalanNumber(n)}`,
        x0 + w * 0.5,
        y0 + h - 8
      );
    }

    ctx.restore();
  }
}

function drawCombModeB(ctx, width, height, pal, rec) {
  const { stacked, left, right } = splitDualPanels(width, height, 0.48);
  if (stacked) drawPanelDivider(ctx, 10, left.h, width - 10, left.h, pal);
  else drawPanelDivider(ctx, left.w, 10, left.w, height - 10, pal);

  // --- Left Panel: Complex z-plane, Convergence Disk & Poles ---
  {
    const { x: x0, y: y0, w, h } = left;
    const compact = w < 260 || h < 200;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, y0, w, h);
    ctx.clip();

    ctx.font = `700 ${compact ? 10 : 11}px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink2;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('复平面收敛圆 |z| < |z₁| 与特征极点', x0 + 10, y0 + 7);

    const cx = x0 + w * 0.5;
    const cy = y0 + 26 + (h - 36) * 0.5;
    const maxPoleMod = rec.poles.reduce((m, p) => Math.max(m, p.mod), 1.2);
    const viewR = clamp(Math.max(1.35, maxPoleMod * 1.25), 1.35, 3.2);
    const scale = Math.min(w - 36, h - 48) * 0.48 / viewR;

    const mapX = (re) => cx + re * scale;
    const mapY = (im) => cy - im * scale;

    // Axes
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x0 + 12, cy);
    ctx.lineTo(x0 + w - 12, cy);
    ctx.moveTo(cx, y0 + 26);
    ctx.lineTo(cx, y0 + h - 12);
    ctx.stroke();

    // Unit circle (reference)
    ctx.save();
    ctx.setLineDash([3, 3]);
    ctx.strokeStyle = pal.ink3;
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.arc(cx, cy, scale, 0, TWO_PI);
    ctx.stroke();
    ctx.restore();

    // Convergence disk |z| < R
    if (Number.isFinite(rec.convergenceRadius) && rec.convergenceRadius > 0) {
      const rr = rec.convergenceRadius * scale;
      ctx.beginPath();
      ctx.arc(cx, cy, rr, 0, TWO_PI);
      ctx.fillStyle = pal.accentSoft;
      ctx.fill();
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }

    // Plot poles with × markers
    rec.poles.forEach((p, idx) => {
      const px = mapX(p.re);
      const py = mapY(p.im);
      const col = idx === 0 ? pal.crimson : pal.amber;
      const sz = idx === 0 ? 5.5 : 4.5;
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(px - sz, py - sz);
      ctx.lineTo(px + sz, py + sz);
      ctx.moveTo(px - sz, py + sz);
      ctx.lineTo(px + sz, py - sz);
      ctx.stroke();

      drawPillTag(
        ctx,
        clamp(px + (p.re >= 0 ? 18 : -18), x0 + 30, x0 + w - 30),
        clamp(py + (p.im >= 0 ? -14 : 14), y0 + 34, y0 + h - 18),
        `z${idx + 1}`,
        pal.bg,
        col,
        col,
        `700 8.5px ${FONT_MONO}`
      );
    });

    ctx.font = `500 8.5px ${FONT_MONO}`;
    ctx.fillStyle = pal.ink3;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillText('Re(z)', x0 + w - 12, cy - 3);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('Im(z)', cx + 4, y0 + 26);

    ctx.restore();
  }

  // --- Right Panel: Ratio Convergence a_{n+1}/a_n -> 1/|z_1| ---
  {
    const { x: x0, y: y0, w, h } = right;
    const compact = w < 270 || h < 200;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, y0, w, h);
    ctx.clip();

    ctx.font = `700 ${compact ? 10 : 11}px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink2;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('相邻项比值 a_{n+1}/a_n 渐近收敛', x0 + 10, y0 + 7);

    const padL = compact ? 36 : 42;
    const padR = 14;
    const padT = 28;
    const padB = 24;
    const px = x0 + padL;
    const py = y0 + padT;
    const pw = Math.max(80, w - padL - padR);
    const ph = Math.max(60, h - padT - padB);

    const vals = rec.ratios.map((r) => clamp(r.ratio, -8, 8));
    let yLo = Math.min(-0.2, ...vals);
    let yHi = Math.max(2.2, ...vals);
    if (rec.signedDominantRoot !== null) {
      yLo = Math.min(yLo, rec.signedDominantRoot - 0.5);
      yHi = Math.max(yHi, rec.signedDominantRoot + 0.5);
    }
    const ySpan = Math.max(1e-3, yHi - yLo);
    const maxN = Math.max(2, rec.sequence.length - 2);
    const mapX = (n) => px + ((n - 1) / Math.max(1, maxN - 1)) * pw;
    const mapY = (v) => py + ph - ((clamp(v, yLo, yHi) - yLo) / ySpan) * ph;

    // Grid
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    for (let i = 0; i <= 3; i++) {
      const gy = py + (ph * i) / 3;
      ctx.beginPath();
      ctx.moveTo(px, gy);
      ctx.lineTo(px + pw, gy);
      ctx.stroke();
    }

    // Asymptote line if unique real dominant root
    if (rec.signedDominantRoot !== null) {
      const ay = mapY(rec.signedDominantRoot);
      ctx.save();
      ctx.setLineDash([5, 3]);
      ctx.strokeStyle = pal.emerald;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(px, ay);
      ctx.lineTo(px + pw, ay);
      ctx.stroke();
      ctx.restore();

      drawPillTag(
        ctx,
        px + pw - 42,
        clamp(ay - 12, py + 10, py + ph - 10),
        `ρ=${rec.signedDominantRoot.toFixed(4)}`,
        pal.bg,
        pal.emerald,
        pal.emerald,
        `700 8.5px ${FONT_MONO}`
      );
    } else if (rec.isComplexConjugate) {
      drawPillTag(
        ctx,
        px + pw * 0.5,
        py + 12,
        `共轭复极点：|r|=${rec.dominantGrowthRate.toFixed(3)} 周期振荡`,
        pal.bgSubtle,
        pal.amber,
        pal.amber,
        `700 8.5px ${FONT_SANS}`
      );
    }

    // Ratio polyline
    if (rec.ratios.length > 0) {
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      rec.ratios.forEach((r, idx) => {
        const cx = mapX(r.n);
        const cy = mapY(clamp(r.ratio, yLo, yHi));
        if (idx === 0) ctx.moveTo(cx, cy);
        else ctx.lineTo(cx, cy);
      });
      ctx.stroke();

      for (const r of rec.ratios) {
        ctx.beginPath();
        ctx.arc(mapX(r.n), mapY(clamp(r.ratio, yLo, yHi)), 2.8, 0, TWO_PI);
        ctx.fillStyle = pal.accent;
        ctx.fill();
      }
    }

    // Axes
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px, py + ph);
    ctx.lineTo(px + pw, py + ph);
    ctx.stroke();

    ctx.font = `500 8.5px ${FONT_MONO}`;
    ctx.fillStyle = pal.ink3;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(yHi.toFixed(1), px - 4, py + 4);
    ctx.fillText(yLo.toFixed(1), px - 4, py + ph - 4);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('n=1', px + 8, py + ph + 4);
    ctx.fillText(`n=${maxN}`, px + pw - 10, py + ph + 4);

    ctx.restore();
  }
}

function mountCombGenfuncLab(containerEl) {
  ensureLocalStyles();
  const shell = createLabShell(containerEl, {
    title: '组合与生成函数实验室 · 卡特兰路径与奇点渐近',
    badge: '组合 / 卡特兰 & 生成函数',
    formula: FORMULA_COMB_A,
    hint: '拖动阶数 n 浏览全部卡特兰 Dyck 路径与对应的合法括号/二叉树；开启「越界反射双射」直观验证 André 反射原理。',
    stageClass: 'af-pd-stage',
  });

  const tabsEl = document.createElement('div');
  tabsEl.className = 'af-sb-tabs';
  tabsEl.innerHTML = `
    <button type="button" class="af-sb-tab is-active" data-mode="catalan">卡特兰路径与反射</button>
    <button type="button" class="af-sb-tab" data-mode="recurrence">递推与主导极点</button>
  `;
  const badgeEl = shell.headEl.querySelector('.af-sb-badge');
  shell.headEl.insertBefore(tabsEl, badgeEl);

  const state = {
    mode: 'catalan',
    n: 4,
    pathIdx: 0,
    showReflection: false,
    badVariant: 0,
    c1: 1,
    c2: 1,
  };

  let dyckPaths = enumerateDyckPaths(state.n);
  let badPathInfo = generateBadLatticePath(state.n, state.badVariant);

  shell.controlsEl.innerHTML = `
    <div class="af-sb-ctrl" data-panel="catalan">
      <label>阶数 n</label>
      <input type="range" data-input="cat-n" min="2" max="6" step="1" value="${state.n}" />
      <span class="af-sb-val" data-val="cat-n">${state.n}</span>
    </div>
    <div class="af-sb-presets" data-panel="catalan">
      <button type="button" class="af-sb-btn" data-action="prev">← 上一条</button>
      <button type="button" class="af-sb-btn" data-action="next">下一条 →</button>
      <button type="button" class="af-sb-btn" data-action="rand">🎲 随机</button>
      <button type="button" class="af-sb-btn" data-action="reflect">显示越界反射双射</button>
    </div>

    <div class="af-sb-presets" data-panel="recurrence" style="display:none; width:100%">
      <span class="af-pd-ctrl-label">经典数列:</span>
      ${RECURRENCE_PRESETS.map(
        (p, i) =>
          `<button type="button" class="af-sb-btn ${i === 0 ? 'is-active' : ''}" data-preset="${p.id}">${p.label}</button>`
      ).join('')}
    </div>
    <div class="af-sb-ctrl" data-panel="recurrence" style="display:none">
      <label>系数 c₁</label>
      <input type="range" data-input="rec-c1" min="-2" max="3" step="0.5" value="${state.c1}" />
      <span class="af-sb-val" data-val="rec-c1">${state.c1.toFixed(1)}</span>
    </div>
    <div class="af-sb-ctrl" data-panel="recurrence" style="display:none">
      <label>系数 c₂</label>
      <input type="range" data-input="rec-c2" min="-2" max="3" step="0.5" value="${state.c2}" />
      <span class="af-sb-val" data-val="rec-c2">${state.c2.toFixed(1)}</span>
    </div>
  `;

  const tabBtns = Array.from(tabsEl.querySelectorAll('.af-sb-tab'));
  const catPanels = Array.from(shell.controlsEl.querySelectorAll('[data-panel="catalan"]'));
  const recPanels = Array.from(shell.controlsEl.querySelectorAll('[data-panel="recurrence"]'));
  const nSlider = shell.controlsEl.querySelector('[data-input="cat-n"]');
  const nVal = shell.controlsEl.querySelector('[data-val="cat-n"]');
  const prevBtn = shell.controlsEl.querySelector('[data-action="prev"]');
  const nextBtn = shell.controlsEl.querySelector('[data-action="next"]');
  const randBtn = shell.controlsEl.querySelector('[data-action="rand"]');
  const reflBtn = shell.controlsEl.querySelector('[data-action="reflect"]');
  const presetBtns = Array.from(shell.controlsEl.querySelectorAll('[data-preset]'));
  const c1Slider = shell.controlsEl.querySelector('[data-input="rec-c1"]');
  const c2Slider = shell.controlsEl.querySelector('[data-input="rec-c2"]');
  const c1Val = shell.controlsEl.querySelector('[data-val="rec-c1"]');
  const c2Val = shell.controlsEl.querySelector('[data-val="rec-c2"]');

  function redraw() {
    const pal = readThemePalette();
    const { ctx, width, height } = setupCanvasContext(shell.canvas);
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, width, height);

    if (state.mode === 'catalan') {
      drawCombModeA(ctx, width, height, pal, state, dyckPaths, badPathInfo);
      const total = binomial(2 * state.n, state.n);
      const bad = binomial(2 * state.n, state.n - 1);
      const cat = catalanNumber(state.n);
      shell.metricsEl.innerHTML = `
        <span class="af-sb-metric">总路径 C(2n,n)<strong>${total}</strong></span>
        <span class="af-sb-metric af-sb-metric--crimson">越界路径 C(2n,n-1)<strong>${bad}</strong></span>
        <span class="af-sb-metric af-sb-metric--emerald">卡特兰数 C<sub>${state.n}</sub><strong>${cat}</strong></span>
      `;
    } else {
      const rec = analyzeLinearRecurrence({ c1: state.c1, c2: state.c2, terms: 18 });
      drawCombModeB(ctx, width, height, pal, rec);
      const lastRatio = rec.ratios.length ? rec.ratios[rec.ratios.length - 1].ratio : NaN;
      shell.metricsEl.innerHTML = `
        <span class="af-sb-metric af-sb-metric--accent">收敛半径 |z₁|<strong>${Number.isFinite(rec.convergenceRadius) ? rec.convergenceRadius.toFixed(4) : '∞'}</strong></span>
        <span class="af-sb-metric af-sb-metric--emerald">主导增长率 1/|z₁|<strong>${rec.dominantGrowthRate.toFixed(5)}</strong></span>
        <span class="af-sb-metric">a<sub>17</sub>/a<sub>16</sub><strong>${Number.isFinite(lastRatio) ? lastRatio.toFixed(5) : '—'}</strong></span>
      `;
    }
  }

  function switchMode(mode) {
    state.mode = mode;
    tabBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.mode === mode));
    catPanels.forEach((el) => (el.style.display = mode === 'catalan' ? '' : 'none'));
    recPanels.forEach((el) => (el.style.display = mode === 'recurrence' ? '' : 'none'));
    shell.setFormula(mode === 'catalan' ? FORMULA_COMB_A : FORMULA_COMB_B);
    shell.setHint(
      mode === 'catalan'
        ? '拖动阶数 n 浏览全部卡特兰 Dyck 路径与对应的合法括号/二叉树；开启「越界反射双射」直观验证 André 反射原理。'
        : '切换斐波那契/佩尔/雅各布斯塔尔数列或拖动 (c₁, c₂)，观察最靠近原点的极点 z₁ 如何决定收敛半径与主导增长率 1/|z₁|。'
    );
    redraw();
  }

  tabBtns.forEach((b) => b.addEventListener('click', () => switchMode(b.dataset.mode)));

  nSlider.addEventListener('input', () => {
    state.n = Number(nSlider.value);
    nVal.textContent = String(state.n);
    dyckPaths = enumerateDyckPaths(state.n);
    state.pathIdx = 0;
    badPathInfo = generateBadLatticePath(state.n, state.badVariant);
    redraw();
  });

  prevBtn.addEventListener('click', () => {
    if (state.showReflection) {
      state.badVariant = Math.max(0, state.badVariant - 1);
      badPathInfo = generateBadLatticePath(state.n, state.badVariant);
    } else {
      state.pathIdx = (state.pathIdx - 1 + dyckPaths.length) % dyckPaths.length;
    }
    redraw();
  });

  nextBtn.addEventListener('click', () => {
    if (state.showReflection) {
      state.badVariant += 1;
      badPathInfo = generateBadLatticePath(state.n, state.badVariant);
    } else {
      state.pathIdx = (state.pathIdx + 1) % dyckPaths.length;
    }
    redraw();
  });

  randBtn.addEventListener('click', () => {
    if (state.showReflection) {
      state.badVariant = (state.badVariant + 13) % 997;
      badPathInfo = generateBadLatticePath(state.n, state.badVariant);
    } else {
      state.pathIdx = Math.floor(Math.random() * dyckPaths.length);
    }
    redraw();
  });

  reflBtn.addEventListener('click', () => {
    state.showReflection = !state.showReflection;
    reflBtn.classList.toggle('is-on', state.showReflection);
    reflBtn.textContent = state.showReflection ? '✓ 越界反射双射中' : '显示越界反射双射';
    redraw();
  });

  presetBtns.forEach((b) =>
    b.addEventListener('click', () => {
      const p = RECURRENCE_PRESETS.find((pr) => pr.id === b.dataset.preset);
      if (!p) return;
      state.c1 = p.c1;
      state.c2 = p.c2;
      c1Slider.value = String(p.c1);
      c2Slider.value = String(p.c2);
      c1Val.textContent = p.c1.toFixed(1);
      c2Val.textContent = p.c2.toFixed(1);
      presetBtns.forEach((btn) => btn.classList.toggle('is-active', btn.dataset.preset === p.id));
      redraw();
    })
  );

  c1Slider.addEventListener('input', () => {
    state.c1 = Number(c1Slider.value);
    c1Val.textContent = state.c1.toFixed(1);
    presetBtns.forEach((btn) => btn.classList.remove('is-active'));
    redraw();
  });

  c2Slider.addEventListener('input', () => {
    state.c2 = Number(c2Slider.value);
    c2Val.textContent = state.c2.toFixed(1);
    presetBtns.forEach((btn) => btn.classList.remove('is-active'));
    redraw();
  });

  const unbindObservers = bindThemeAndResize(containerEl, redraw);
  redraw();

  return () => {
    unbindObservers();
  };
}

// ============================================================================
// LAB 3 MOUNT: complexity_pnp
// ============================================================================

const FORMULA_PNP_A =
  '\\mathrm{3\\text{-}COLOR} \\in \\mathbf{NP\\text{-}Complete}:\\quad \\text{验真 } O(|E|) \\ll \\text{最坏回溯 } O(3^{|V|})';
const FORMULA_PNP_B =
  'O(\\log n) \\prec O(n) \\prec O(n\\log n) \\prec O(n^2) \\ll O(2^n) \\ll O(n!)';

function drawPnpModeA(ctx, width, height, pal, state, graph, verif, solverRes) {
  const { stacked, left, right } = splitDualPanels(width, height, 0.56);
  if (stacked) drawPanelDivider(ctx, 10, left.h, width - 10, left.h, pal);
  else drawPanelDivider(ctx, left.w, 10, left.w, height - 10, pal);

  const colorPalette = [pal.accent, pal.emerald, pal.amber];
  const conflictSet = new Set(verif.conflicts);

  // --- Left Panel: Interactive Graph ---
  {
    const { x: x0, y: y0, w, h } = left;
    const compact = w < 270 || h < 210;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, y0, w, h);
    ctx.clip();

    ctx.font = `700 ${compact ? 10 : 11}px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink2;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(`点击顶点改色 · ${graph.description}`, x0 + 10, y0 + 7);

    const padX = 24;
    const padTop = 30;
    const padBot = 16;
    const gw = Math.max(100, w - padX * 2);
    const gh = Math.max(100, h - padTop - padBot);

    const nodePos = graph.nodes.map((nd) => ({
      id: nd.id,
      px: x0 + padX + nd.x * gw,
      py: y0 + padTop + nd.y * gh,
    }));
    state.nodeHitBoxes = nodePos;

    // Edges
    graph.edges.forEach(([u, v], ei) => {
      const a = nodePos[u];
      const b = nodePos[v];
      const isConflict = conflictSet.has(ei);
      ctx.beginPath();
      ctx.moveTo(a.px, a.py);
      ctx.lineTo(b.px, b.py);
      ctx.strokeStyle = isConflict ? pal.crimson : pal.axis;
      ctx.lineWidth = isConflict ? 3.0 : 1.5;
      ctx.globalAlpha = isConflict ? 0.95 : 0.7;
      ctx.stroke();
      ctx.globalAlpha = 1;

      if (isConflict) {
        const mx = (a.px + b.px) * 0.5;
        const my = (a.py + b.py) * 0.5;
        ctx.beginPath();
        ctx.arc(mx, my, 6.5, 0, TWO_PI);
        ctx.fillStyle = pal.crimson;
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `700 9px ${FONT_SANS}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('×', mx, my + 0.5);
      }
    });

    // Vertices
    const nodeR = compact ? 11.5 : 13.5;
    nodePos.forEach((p, idx) => {
      const c = state.colors[idx];
      ctx.beginPath();
      ctx.arc(p.px, p.py, nodeR, 0, TWO_PI);
      ctx.fillStyle = c >= 0 ? colorPalette[c] : pal.bgSubtle;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = c >= 0 ? pal.bg : pal.axis;
      ctx.stroke();

      ctx.font = `700 ${compact ? 9.5 : 10.5}px ${FONT_MONO}`;
      ctx.fillStyle = c >= 0 ? '#FFFFFF' : pal.ink2;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(idx), p.px, p.py + 0.5);
    });

    ctx.restore();
  }

  // --- Right Panel: Verifier vs Backtrack Solver Comparison ---
  {
    const { x: x0, y: y0, w, h } = right;
    const compact = w < 260 || h < 200;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, y0, w, h);
    ctx.clip();

    ctx.font = `700 ${compact ? 10 : 11}px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink2;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('多项式验真 vs 指数回溯搜索', x0 + 10, y0 + 7);

    const bx = x0 + 12;
    const bw = w - 24;
    let cy = y0 + 30;

    // Status Banner
    let statusText = '等待着色或运行回溯求解';
    let statusColor = pal.ink2;
    if (verif.valid) {
      statusText = '✓ 有效 3-着色（多项式验真通过）';
      statusColor = pal.emerald;
    } else if (verif.conflictCount > 0) {
      statusText = `✗ 发现 ${verif.conflictCount} 条同色冲突边`;
      statusColor = pal.crimson;
    } else if (solverRes && !solverRes.satisfiable && state.solverRan) {
      statusText = '✗ 回溯穷举证实：不可满足 (UNSAT)';
      statusColor = pal.crimson;
    } else if (verif.uncoloredCount > 0) {
      statusText = `尚有 ${verif.uncoloredCount} 个未着色顶点`;
      statusColor = pal.amber;
    }

    drawRoundedRect(ctx, bx, cy, bw, 30, 7);
    ctx.fillStyle = pal.bgSubtle;
    ctx.fill();
    ctx.strokeStyle = statusColor;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.font = `700 ${compact ? 9.5 : 10.5}px ${FONT_SANS}`;
    ctx.fillStyle = statusColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(statusText, bx + bw * 0.5, cy + 15.5);
    cy += 42;

    // Bar comparison: O(|E|) verification vs backtracking nodes
    const verifySteps = verif.edgesChecked;
    const searchNodes = state.solverRan ? state.currentNodesVisited : solverRes.nodesVisited;
    const worstSpace = Math.pow(3, graph.nodes.length);
    const maxLog = Math.log10(Math.max(10, worstSpace));

    const bars = [
      {
        label: `多项式验真 O(|E|): ${verifySteps} 次边检查`,
        val: verifySteps,
        color: pal.emerald,
      },
      {
        label: `回溯搜索访问节点: ${searchNodes} 次${state.solverRan ? '' : ' (预估)'}`,
        val: Math.max(1, searchNodes),
        color: pal.accent,
      },
      {
        label: `朴素穷举空间 3^|V|: ${worstSpace.toLocaleString()} 种`,
        val: worstSpace,
        color: pal.crimson,
      },
    ];

    for (const bar of bars) {
      ctx.font = `600 ${compact ? 9 : 10}px ${FONT_SANS}`;
      ctx.fillStyle = pal.ink2;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(bar.label, bx, cy);
      cy += 15;

      const trackH = 11;
      drawRoundedRect(ctx, bx, cy, bw, trackH, 5);
      ctx.fillStyle = pal.bgSubtle;
      ctx.fill();

      const frac = clamp(Math.log10(Math.max(1, bar.val)) / maxLog, 0.04, 1);
      drawRoundedRect(ctx, bx, cy, bw * frac, trackH, 5);
      ctx.fillStyle = bar.color;
      ctx.fill();
      cy += 22;
    }

    ctx.font = `500 ${compact ? 8.5 : 9.5}px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink3;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('条形长度按对数刻度绘制，凸显线性验真与指数搜索鸿沟。', bx, cy + 2);

    ctx.restore();
  }
}

function drawPnpModeB(ctx, width, height, pal, state) {
  const compact = width < 440;
  ctx.save();

  ctx.font = `700 ${compact ? 10.5 : 11.5}px ${FONT_SANS}`;
  ctx.fillStyle = pal.ink2;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('渐近复杂度尺度悬崖（对数时间轴 log₁₀ 秒）', 12, 8);

  const padL = compact ? 38 : 48;
  const padR = compact ? 64 : 78;
  const padT = 30;
  const padB = 28;
  const px = padL;
  const py = padT;
  const pw = Math.max(120, width - padL - padR);
  const ph = Math.max(110, height - padT - padB);

  const nMin = 4;
  const nMax = 40;
  const yMin = -9;
  const yMax = 24;

  const mapX = (n) => px + ((n - nMin) / (nMax - nMin)) * pw;
  const mapY = (logS) => py + ph - ((clamp(logS, yMin, yMax) - yMin) / (yMax - yMin)) * ph;

  // Grid
  ctx.strokeStyle = pal.grid;
  ctx.lineWidth = 1;
  for (let y = -6; y <= 24; y += 6) {
    const gy = mapY(y);
    ctx.beginPath();
    ctx.moveTo(px, gy);
    ctx.lineTo(px + pw, gy);
    ctx.stroke();

    ctx.font = `500 8.5px ${FONT_MONO}`;
    ctx.fillStyle = pal.ink3;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(`10^${y}s`, px - 5, gy);
  }

  // Time benchmark horizontal lines
  TIME_BENCHMARKS.forEach((bm) => {
    const by = mapY(bm.log10Sec);
    ctx.save();
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = bm.id === 'universe' ? pal.crimson : pal.axis;
    ctx.lineWidth = bm.id === 'universe' ? 1.4 : 1.0;
    ctx.beginPath();
    ctx.moveTo(px, by);
    ctx.lineTo(px + pw, by);
    ctx.stroke();
    ctx.restore();

    ctx.font = `600 ${compact ? 8.5 : 9}px ${FONT_SANS}`;
    ctx.fillStyle = bm.id === 'universe' ? pal.crimson : pal.ink2;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(bm.label, px + pw + 5, by);
  });

  const curveColors = {
    logn: pal.ink3,
    n: pal.cyan,
    nlogn: pal.emerald,
    n2: pal.accent,
    exp2: pal.amber,
    fact: pal.crimson,
  };

  const curveIds = ['logn', 'n', 'nlogn', 'n2', 'exp2', 'fact'];

  // Plot all 6 curves
  for (const cid of curveIds) {
    ctx.beginPath();
    let started = false;
    for (let nv = nMin; nv <= nMax; nv++) {
      const row = computeComplexityCliff(nv, state.opsPerSec).find((c) => c.id === cid);
      if (!row) continue;
      const cx = mapX(nv);
      const cy = mapY(row.log10Seconds);
      if (!started) {
        ctx.moveTo(cx, cy);
        started = true;
      } else {
        ctx.lineTo(cx, cy);
      }
      if (row.log10Seconds > yMax) break;
    }
    ctx.strokeStyle = curveColors[cid];
    ctx.lineWidth = cid === 'exp2' || cid === 'fact' ? 2.3 : 1.7;
    ctx.stroke();
  }

  // Vertical cursor at current n
  const curX = mapX(state.cliffN);
  ctx.save();
  ctx.setLineDash([3, 3]);
  ctx.strokeStyle = pal.ink2;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(curX, py);
  ctx.lineTo(curX, py + ph);
  ctx.stroke();
  ctx.restore();

  const curRows = computeComplexityCliff(state.cliffN, state.opsPerSec);
  for (const r of curRows) {
    if (r.log10Seconds <= yMax + 0.5) {
      ctx.beginPath();
      ctx.arc(curX, mapY(r.log10Seconds), 3.6, 0, TWO_PI);
      ctx.fillStyle = curveColors[r.id];
      ctx.fill();
      ctx.strokeStyle = pal.bg;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  }

  // Compact top legend
  const legendItems = [
    { id: 'logn', t: 'log n' },
    { id: 'n', t: 'n' },
    { id: 'nlogn', t: 'n log n' },
    { id: 'n2', t: 'n²' },
    { id: 'exp2', t: '2ⁿ' },
    { id: 'fact', t: 'n!' },
  ];
  let lx = px + 4;
  const ly = py + 8;
  ctx.font = `700 ${compact ? 8.5 : 9.5}px ${FONT_MONO}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  for (const item of legendItems) {
    ctx.fillStyle = curveColors[item.id];
    ctx.fillRect(lx, ly - 1.5, 8, 3);
    ctx.fillText(item.t, lx + 10, ly);
    lx += ctx.measureText(item.t).width + (compact ? 16 : 20);
  }

  // X-axis
  ctx.strokeStyle = pal.axis;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(px, py + ph);
  ctx.lineTo(px + pw, py + ph);
  ctx.stroke();

  ctx.font = `500 8.5px ${FONT_MONO}`;
  ctx.fillStyle = pal.ink3;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  for (let nv = 4; nv <= 40; nv += 6) {
    ctx.fillText(`n=${nv}`, mapX(nv), py + ph + 5);
  }

  ctx.restore();
}

function mountComplexityPnpLab(containerEl) {
  ensureLocalStyles();
  const shell = createLabShell(containerEl, {
    title: '计算复杂性实验室 · NP 归约验真与指数悬崖',
    badge: '复杂性 / P vs NP & 归约',
    formula: FORMULA_PNP_A,
    hint: '点击左侧顶点切换颜色，体验 O(|E|) 多项式验真；点击「一键回溯求解」或「步进演示」对比 NP 完全问题的指数级回溯搜索。',
    stageClass: 'af-pd-stage',
  });

  const tabsEl = document.createElement('div');
  tabsEl.className = 'af-sb-tabs';
  tabsEl.innerHTML = `
    <button type="button" class="af-sb-tab is-active" data-mode="graph">图 3-着色验真与回溯</button>
    <button type="button" class="af-sb-tab" data-mode="cliff">渐近复杂度悬崖</button>
  `;
  const badgeEl = shell.headEl.querySelector('.af-sb-badge');
  shell.headEl.insertBefore(tabsEl, badgeEl);

  const state = {
    mode: 'graph',
    instanceId: 'simple',
    colors: new Array(GRAPH_3COL_INSTANCES[0].nodes.length).fill(-1),
    nodeHitBoxes: [],
    solverRan: false,
    currentNodesVisited: 0,
    animating: false,
    traceIdx: 0,
    traceTimer: 0,
    cliffN: 20,
    opsPerSec: 1e9,
  };

  let curGraph = GRAPH_3COL_INSTANCES[0];
  let cachedSolver = solveGraph3ColoringBacktrack(curGraph);
  let disposed = false;
  let rafId = 0;
  let lastTs = 0;

  shell.controlsEl.innerHTML = `
    <div class="af-sb-presets" data-panel="graph" style="width:100%">
      <span class="af-pd-ctrl-label">图实例:</span>
      ${GRAPH_3COL_INSTANCES.map(
        (g, i) =>
          `<button type="button" class="af-sb-btn ${i === 0 ? 'is-active' : ''}" data-inst="${g.id}">${g.label}</button>`
      ).join('')}
    </div>
    <div class="af-sb-presets" data-panel="graph">
      <button type="button" class="af-sb-btn" data-action="solve">⚡ 一键回溯求解</button>
      <button type="button" class="af-sb-btn" data-action="step">▶ 步进演示</button>
      <button type="button" class="af-sb-btn" data-action="rand">🎲 随机着色</button>
      <button type="button" class="af-sb-btn" data-action="clear">清空</button>
    </div>

    <div class="af-sb-ctrl" data-panel="cliff" style="display:none">
      <label>输入规模 n</label>
      <input type="range" data-input="cliff-n" min="4" max="40" step="1" value="${state.cliffN}" />
      <span class="af-sb-val" data-val="cliff-n">${state.cliffN}</span>
    </div>
    <div class="af-sb-presets" data-panel="cliff" style="display:none">
      <span class="af-pd-ctrl-label">算力:</span>
      <button type="button" class="af-sb-btn" data-rate="1e6">10⁶/s</button>
      <button type="button" class="af-sb-btn is-active" data-rate="1e9">10⁹/s (CPU)</button>
      <button type="button" class="af-sb-btn" data-rate="1e12">10¹²/s (GPU)</button>
      <button type="button" class="af-sb-btn" data-rate="1e18">10¹⁸/s (超算)</button>
    </div>
  `;

  const tabBtns = Array.from(tabsEl.querySelectorAll('.af-sb-tab'));
  const graphPanels = Array.from(shell.controlsEl.querySelectorAll('[data-panel="graph"]'));
  const cliffPanels = Array.from(shell.controlsEl.querySelectorAll('[data-panel="cliff"]'));
  const instBtns = Array.from(shell.controlsEl.querySelectorAll('[data-inst]'));
  const solveBtn = shell.controlsEl.querySelector('[data-action="solve"]');
  const stepBtn = shell.controlsEl.querySelector('[data-action="step"]');
  const randBtn = shell.controlsEl.querySelector('[data-action="rand"]');
  const clearBtn = shell.controlsEl.querySelector('[data-action="clear"]');
  const cliffNSlider = shell.controlsEl.querySelector('[data-input="cliff-n"]');
  const cliffNVal = shell.controlsEl.querySelector('[data-val="cliff-n"]');
  const rateBtns = Array.from(shell.controlsEl.querySelectorAll('[data-rate]'));

  function stopAnim() {
    state.animating = false;
    stepBtn.textContent = '▶ 步进演示';
    stepBtn.classList.remove('is-on');
  }

  function redraw() {
    const pal = readThemePalette();
    const { ctx, width, height } = setupCanvasContext(shell.canvas);
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, width, height);

    if (state.mode === 'graph') {
      const verif = verifyGraph3Coloring(curGraph, state.colors);
      drawPnpModeA(ctx, width, height, pal, state, curGraph, verif, cachedSolver);
      shell.metricsEl.innerHTML = `
        <span class="af-sb-metric">规模<strong>|V|=${curGraph.nodes.length}, |E|=${curGraph.edges.length}</strong></span>
        <span class="af-sb-metric af-sb-metric--emerald">验真检查<strong>${verif.edgesChecked} 边</strong></span>
        <span class="af-sb-metric af-sb-metric--accent">回溯访问节点<strong>${state.solverRan ? state.currentNodesVisited : cachedSolver.nodesVisited}</strong></span>
        <span class="af-sb-metric ${verif.conflictCount > 0 ? 'af-sb-metric--crimson' : ''}">冲突边<strong>${verif.conflictCount}</strong></span>
      `;
    } else {
      drawPnpModeB(ctx, width, height, pal, state);
      const rows = computeComplexityCliff(state.cliffN, state.opsPerSec);
      const getT = (id) => rows.find((r) => r.id === id)?.humanTime || '—';
      shell.metricsEl.innerHTML = `
        <span class="af-sb-metric af-sb-metric--accent">O(n²)<strong>${getT('n2')}</strong></span>
        <span class="af-sb-metric af-sb-metric--amber">O(2ⁿ)<strong>${getT('exp2')}</strong></span>
        <span class="af-sb-metric af-sb-metric--crimson">O(n!)<strong>${getT('fact')}</strong></span>
      `;
    }
  }

  function switchMode(mode) {
    stopAnim();
    state.mode = mode;
    tabBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.mode === mode));
    graphPanels.forEach((el) => (el.style.display = mode === 'graph' ? '' : 'none'));
    cliffPanels.forEach((el) => (el.style.display = mode === 'cliff' ? '' : 'none'));
    shell.stageEl.className = `af-sb-stage ${mode === 'graph' ? 'af-pd-stage' : 'af-pd-stage--single'}`;
    shell.setFormula(mode === 'graph' ? FORMULA_PNP_A : FORMULA_PNP_B);
    shell.setHint(
      mode === 'graph'
        ? '点击左侧顶点切换颜色，体验 O(|E|) 多项式验真；点击「一键回溯求解」或「步进演示」对比 NP 完全问题的指数级回溯搜索。'
        : '拖动输入规模 n 与算力，观察多项式时间 O(n²) 与指数/阶乘时间 O(2ⁿ), O(n!) 在超越「宇宙年龄」时的悬崖分化。'
    );
    redraw();
  }

  tabBtns.forEach((b) => b.addEventListener('click', () => switchMode(b.dataset.mode)));

  instBtns.forEach((b) =>
    b.addEventListener('click', () => {
      stopAnim();
      const g = GRAPH_3COL_INSTANCES.find((it) => it.id === b.dataset.inst);
      if (!g) return;
      curGraph = g;
      state.instanceId = g.id;
      state.colors = new Array(g.nodes.length).fill(-1);
      state.solverRan = false;
      state.currentNodesVisited = 0;
      cachedSolver = solveGraph3ColoringBacktrack(curGraph);
      instBtns.forEach((btn) => btn.classList.toggle('is-active', btn.dataset.inst === g.id));
      redraw();
    })
  );

  solveBtn.addEventListener('click', () => {
    stopAnim();
    state.solverRan = true;
    state.currentNodesVisited = cachedSolver.nodesVisited;
    state.colors = cachedSolver.satisfiable
      ? cachedSolver.solution.slice()
      : new Array(curGraph.nodes.length).fill(-1);
    redraw();
  });

  stepBtn.addEventListener('click', () => {
    if (state.animating) {
      stopAnim();
      return;
    }
    state.animating = true;
    state.solverRan = true;
    state.traceIdx = 0;
    state.traceTimer = 0;
    stepBtn.textContent = '❚❚ 暂停演示';
    stepBtn.classList.add('is-on');
  });

  randBtn.addEventListener('click', () => {
    stopAnim();
    state.solverRan = false;
    state.colors = curGraph.nodes.map(() => Math.floor(Math.random() * 3));
    redraw();
  });

  clearBtn.addEventListener('click', () => {
    stopAnim();
    state.solverRan = false;
    state.colors = new Array(curGraph.nodes.length).fill(-1);
    redraw();
  });

  cliffNSlider.addEventListener('input', () => {
    state.cliffN = Number(cliffNSlider.value);
    cliffNVal.textContent = String(state.cliffN);
    redraw();
  });

  rateBtns.forEach((b) =>
    b.addEventListener('click', () => {
      state.opsPerSec = Number(b.dataset.rate);
      rateBtns.forEach((btn) => btn.classList.toggle('is-active', btn.dataset.rate === b.dataset.rate));
      redraw();
    })
  );

  const onPointerDown = (ev) => {
    if (state.mode !== 'graph') return;
    const rect = shell.canvas.getBoundingClientRect();
    const x = ev.clientX - rect.left;
    const y = ev.clientY - rect.top;
    for (const hb of state.nodeHitBoxes) {
      if ((hb.px - x) ** 2 + (hb.py - y) ** 2 <= 18 * 18) {
        stopAnim();
        state.solverRan = false;
        const cur = state.colors[hb.id];
        state.colors[hb.id] = cur < 0 ? 0 : (cur + 1) % 3;
        redraw();
        return;
      }
    }
  };

  shell.canvas.addEventListener('pointerdown', onPointerDown);

  function tick(ts) {
    if (disposed) return;
    const dt = lastTs ? Math.min(0.06, Math.max(0, (ts - lastTs) / 1000)) : 0.016;
    lastTs = ts;

    if (state.mode === 'graph' && state.animating && cachedSolver.trace.length > 0) {
      state.traceTimer += dt;
      if (state.traceTimer >= 0.14) {
        state.traceTimer = 0;
        const step = cachedSolver.trace[state.traceIdx];
        state.colors = step.colors.slice();
        state.currentNodesVisited = step.nodesVisited;
        state.traceIdx += 1;
        if (state.traceIdx >= cachedSolver.trace.length) {
          stopAnim();
        }
        redraw();
      }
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
    unbindObservers();
  };
}

// ============================================================================
// Public Lab Registry Export
// ============================================================================

export const PROB_DISCRETE_LABS = {
  clt_galton: {
    title: '概率极限与统计检验实验室 · CLT 坍缩与检验功效',
    badge: '统计 / 中心极限定理 & 检验',
    mount: mountCltGaltonLab,
  },
  comb_genfunc: {
    title: '组合与生成函数实验室 · 卡特兰路径与奇点渐近',
    badge: '组合 / 卡特兰 & 生成函数',
    mount: mountCombGenfuncLab,
  },
  complexity_pnp: {
    title: '计算复杂性实验室 · NP 归约验真与指数悬崖',
    badge: '复杂性 / P vs NP & 归约',
    mount: mountComplexityPnpLab,
  },
};
