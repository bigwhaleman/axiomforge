// 数理经纬 · AxiomForge — Analysis & Calculus Interactive Simulation Labs
// 3 Dual-Mode High-Precision Pure-Math Interactive Simulations:
//   1. calculus_ftc:       Fundamental Theorem of Calculus & Taylor Expansion / Convergence Radius
//   2. complex_residue:    Complex Contour Integral & Residue Theorem / Conformal & Joukowsky Mapping
//   3. hilbert_projection: L²([-1,1]) Legendre Orthogonal Projection & Banach Contraction Fixed Point

import {
  createLabShell,
  readThemePalette,
  setupCanvasContext,
  bindThemeAndResize,
} from './lab-kit.js';

const FONT_SANS = 'Inter, "Noto Sans SC", -apple-system, BlinkMacSystemFont, sans-serif';
const FONT_MONO = '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';
const TWO_PI = Math.PI * 2;
const LOCAL_STYLE_ID = 'axiomforge-analysis-lab-styles';

function ensureLocalStyles() {
  if (typeof document === 'undefined' || document.getElementById(LOCAL_STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = LOCAL_STYLE_ID;
  style.textContent = `
    .af-ana-stage {
      height: 336px;
    }
    .af-ana-ctrl-group {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px 14px;
      width: 100%;
    }
    .af-ana-ctrl-group[hidden] {
      display: none !important;
    }
    @media (max-width: 560px) {
      .af-ana-stage {
        height: 448px;
      }
    }
  `;
  document.head.appendChild(style);
}

function clamp(v, lo, hi) {
  if (!Number.isFinite(v)) return lo;
  return v < lo ? lo : v > hi ? hi : v;
}

function fmt(v, digits = 4) {
  if (!Number.isFinite(v)) return '∞';
  const abs = Math.abs(v);
  if (abs === 0) return '0';
  if (abs < 1e-4 && abs > 0) return v.toExponential(2);
  return v.toFixed(digits);
}

function fmtSci(v) {
  if (!Number.isFinite(v)) return '∞';
  if (Math.abs(v) < 1e-15) return '0.00e+0';
  if (Math.abs(v) >= 1e-3 && Math.abs(v) < 1e3) return v.toFixed(5);
  return v.toExponential(2);
}

function fmtComplex(re, im, digits = 4) {
  const r = Math.abs(re) < 1e-10 ? 0 : re;
  const i = Math.abs(im) < 1e-10 ? 0 : im;
  const sign = i >= 0 ? '+' : '−';
  return `${r.toFixed(digits)} ${sign} ${Math.abs(i).toFixed(digits)}i`;
}

// ============================================================================
// Shared High-Precision Numerical Quadrature (Gauss-Legendre)
// ============================================================================

const GL_CACHE = new Map();

/**
 * Computes n-point Gauss-Legendre nodes and weights on [-1, 1] to float64 precision.
 */
export function gaussLegendreNodesWeights(n = 32) {
  if (GL_CACHE.has(n)) return GL_CACHE.get(n);
  const nodes = new Float64Array(n);
  const weights = new Float64Array(n);
  const m = Math.floor((n + 1) / 2);

  for (let i = 1; i <= m; i++) {
    let x = Math.cos((Math.PI * (i - 0.25)) / (n + 0.5));
    let pp = 0;
    for (let iter = 0; iter < 12; iter++) {
      let p0 = 1;
      let p1 = x;
      for (let k = 2; k <= n; k++) {
        const pk = ((2 * k - 1) * x * p1 - (k - 1) * p0) / k;
        p0 = p1;
        p1 = pk;
      }
      pp = (n * (x * p1 - p0)) / (x * x - 1);
      const dx = p1 / pp;
      x -= dx;
      if (Math.abs(dx) < 1e-15) break;
    }
    const w = 2 / ((1 - x * x) * pp * pp);
    nodes[i - 1] = -x;
    nodes[n - i] = x;
    weights[i - 1] = w;
    weights[n - i] = w;
  }

  const res = { nodes, weights };
  GL_CACHE.set(n, res);
  return res;
}

/**
 * High-precision Gauss-Legendre quadrature of fn on [a, b].
 */
export function gaussLegendreIntegrate(fn, a, b, n = 32) {
  if (a === b) return 0;
  const { nodes, weights } = gaussLegendreNodesWeights(n);
  const mid = 0.5 * (a + b);
  const half = 0.5 * (b - a);
  let sum = 0;
  for (let i = 0; i < n; i++) {
    sum += weights[i] * fn(mid + half * nodes[i]);
  }
  return half * sum;
}

// ============================================================================
// LAB 1 PURE MATH CORE: Calculus FTC, Riemann Sum, Numerical Derivative, Taylor
// ============================================================================

export const FTC_FUNCTIONS = Object.freeze([
  {
    id: 'sin_lin',
    label: 'sin x + 0.3x',
    tex: 'f(t) = \\sin t + 0.3t',
    a: -2.0,
    domain: [-2.4, 3.4],
    defaultX: 1.4,
    fn: (t) => Math.sin(t) + 0.3 * t,
    df: (t) => Math.cos(t) + 0.3,
    antideriv: (x) => -Math.cos(x) + 0.15 * x * x - (-Math.cos(-2.0) + 0.15 * 4.0),
  },
  {
    id: 'cubic',
    label: 'x³/4 − x + 1',
    tex: 'f(t) = \\tfrac{1}{4}t^3 - t + 1',
    a: -2.0,
    domain: [-2.4, 2.8],
    defaultX: 1.2,
    fn: (t) => 0.25 * t * t * t - t + 1,
    df: (t) => 0.75 * t * t - 1,
    antideriv: (x) => {
      const F = (u) => (u ** 4) / 16 - (u * u) / 2 + u;
      return F(x) - F(-2.0);
    },
  },
  {
    id: 'gauss',
    label: 'e^(−x²/2)',
    tex: 'f(t) = e^{-t^2/2}',
    a: -2.2,
    domain: [-2.6, 2.6],
    defaultX: 0.9,
    fn: (t) => Math.exp(-0.5 * t * t),
    df: (t) => -t * Math.exp(-0.5 * t * t),
    antideriv: (x) => gaussLegendreIntegrate((t) => Math.exp(-0.5 * t * t), -2.2, x, 32),
  },
]);

export function getFtcFunction(id) {
  return FTC_FUNCTIONS.find((item) => item.id === id) || FTC_FUNCTIONS[0];
}

/**
 * Computes Riemann sums (midpoint, left, right, trapezoid) and rectangle geometry on [a, b].
 */
export function riemannSum(fn, a, b, N = 20) {
  const count = Math.max(1, Math.round(N));
  const dx = (b - a) / count;
  let leftSum = 0;
  let rightSum = 0;
  let midpointSum = 0;
  const rects = [];

  for (let i = 0; i < count; i++) {
    const x0 = a + i * dx;
    const x1 = x0 + dx;
    const xm = 0.5 * (x0 + x1);
    const fl = fn(x0);
    const fr = fn(x1);
    const fm = fn(xm);
    leftSum += fl * dx;
    rightSum += fr * dx;
    midpointSum += fm * dx;
    rects.push({ x0, x1, xm, height: fm });
  }
  const trapezoidSum = 0.5 * (leftSum + rightSum);
  return {
    sum: midpointSum,
    midpointSum,
    leftSum,
    rightSum,
    trapezoidSum,
    dx,
    rects,
  };
}

/**
 * Computes forward and central difference numerical derivatives of fn at x with step h.
 */
export function numericalDerivative(fn, x, h = 1e-4) {
  const step = Math.max(1e-9, Math.abs(h));
  const fx = fn(x);
  const fxh = fn(x + step);
  const fxmh = fn(x - step);
  return {
    forward: (fxh - fx) / step,
    central: (fxh - fxmh) / (2 * step),
    h: step,
  };
}

/**
 * Evaluates full FTC dual-linkage state for function fnId at endpoint x, step h, partitions N.
 */
export function evaluateFtcState(fnId, x, h, N) {
  const spec = getFtcFunction(fnId);
  const fx = spec.fn(x);
  const dfx = spec.df(x);
  const Fx = spec.antideriv(x);
  const Fxh = spec.antideriv(x + h);
  const riemann = riemannSum(spec.fn, spec.a, x, N);
  const ftcSecantSlope = (Fxh - Fx) / h;
  const fDeriv = numericalDerivative(spec.fn, x, h);

  return {
    spec,
    a: spec.a,
    x,
    h,
    N,
    fx,
    dfx,
    Fx,
    Fxh,
    riemann,
    riemannError: Math.abs(riemann.midpointSum - Fx),
    ftcSecantSlope,
    ftcDerivError: Math.abs(ftcSecantSlope - fx),
    fSecantSlope: fDeriv.forward,
    fDerivError: Math.abs(fDeriv.forward - dfx),
  };
}

export const TAYLOR_FUNCTIONS = Object.freeze([
  {
    id: 'sin',
    label: 'sin x',
    tex: '\\sin x = \\sum_{m=0}^{\\infty} \\frac{(-1)^m x^{2m+1}}{(2m+1)!},\\quad R = \\infty',
    radius: Infinity,
    domain: [-5.2, 5.2],
    yRange: [-2.6, 2.6],
    defaultX0: 2.2,
    fn: (x) => Math.sin(x),
  },
  {
    id: 'exp',
    label: 'e^x',
    tex: 'e^x = \\sum_{k=0}^{\\infty} \\frac{x^k}{k!},\\quad R = \\infty',
    radius: Infinity,
    domain: [-3.2, 3.2],
    yRange: [-1.5, 12.0],
    defaultX0: 1.8,
    fn: (x) => Math.exp(x),
  },
  {
    id: 'ln1p',
    label: 'ln(1+x)',
    tex: '\\ln(1+x) = \\sum_{k=1}^{\\infty} \\frac{(-1)^{k-1} x^k}{k},\\quad R = 1',
    radius: 1,
    domain: [-0.96, 2.2],
    yRange: [-2.8, 2.6],
    defaultX0: 0.75,
    fn: (x) => (x > -1 ? Math.log(1 + x) : NaN),
  },
  {
    id: 'inv1px2',
    label: '1/(1+x²)',
    tex: '\\frac{1}{1+x^2} = \\sum_{m=0}^{\\infty} (-1)^m x^{2m},\\quad R = 1',
    radius: 1,
    domain: [-2.0, 2.0],
    yRange: [-1.8, 2.6],
    defaultX0: 0.8,
    fn: (x) => 1 / (1 + x * x),
  },
]);

export function getTaylorFunction(id) {
  return TAYLOR_FUNCTIONS.find((item) => item.id === id) || TAYLOR_FUNCTIONS[0];
}

/**
 * Returns Maclaurin series coefficients [c_0, c_1, ..., c_order] for fnId.
 */
export function taylorCoefficients(fnId, order = 6) {
  const n = Math.max(0, Math.min(20, Math.round(order)));
  const coeffs = new Array(n + 1).fill(0);
  if (fnId === 'sin') {
    let fact = 1;
    for (let k = 1; k <= n; k++) {
      fact *= k;
      if (k % 2 === 1) {
        const m = (k - 1) / 2;
        coeffs[k] = (m % 2 === 0 ? 1 : -1) / fact;
      }
    }
  } else if (fnId === 'exp') {
    let fact = 1;
    coeffs[0] = 1;
    for (let k = 1; k <= n; k++) {
      fact *= k;
      coeffs[k] = 1 / fact;
    }
  } else if (fnId === 'ln1p') {
    for (let k = 1; k <= n; k++) {
      coeffs[k] = (k % 2 === 1 ? 1 : -1) / k;
    }
  } else if (fnId === 'inv1px2') {
    for (let k = 0; k <= n; k += 2) {
      const m = k / 2;
      coeffs[k] = m % 2 === 0 ? 1 : -1;
    }
  }
  return coeffs;
}

/**
 * Evaluates Taylor polynomial T_n(x) and exact remainder |f(x) - T_n(x)|.
 */
export function evaluateTaylorPoly(fnId, x, order = 6) {
  const spec = getTaylorFunction(fnId);
  const coeffs = taylorCoefficients(fnId, order);
  let value = 0;
  let xPow = 1;
  for (let k = 0; k < coeffs.length; k++) {
    value += coeffs[k] * xPow;
    xPow *= x;
  }
  const exact = spec.fn(x);
  const remainder = Number.isFinite(exact) ? Math.abs(exact - value) : NaN;
  const insideRadius = Math.abs(x) < spec.radius;
  return {
    value,
    exact,
    remainder,
    coeffs,
    radius: spec.radius,
    insideRadius,
  };
}

// ============================================================================
// LAB 2 PURE MATH CORE: Complex Arithmetic, Residues, Contour Integral, Conformal
// ============================================================================

export function cAdd(a, b) {
  return { re: a.re + b.re, im: a.im + b.im };
}

export function cSub(a, b) {
  return { re: a.re - b.re, im: a.im - b.im };
}

export function cMul(a, b) {
  return {
    re: a.re * b.re - a.im * b.im,
    im: a.re * b.im + a.im * b.re,
  };
}

export function cDiv(a, b) {
  const denom = b.re * b.re + b.im * b.im;
  if (denom < 1e-30) return { re: NaN, im: NaN };
  return {
    re: (a.re * b.re + a.im * b.im) / denom,
    im: (a.im * b.re - a.re * b.im) / denom,
  };
}

export function cAbs(a) {
  return Math.hypot(a.re, a.im);
}

export function cArg(a) {
  return Math.atan2(a.im, a.re);
}

export function cExp(z) {
  const er = Math.exp(z.re);
  return { re: er * Math.cos(z.im), im: er * Math.sin(z.im) };
}

export const RESIDUE_PRESETS = Object.freeze([
  {
    id: 'inv_z2_p1',
    label: '1/(z²+1)',
    tex: 'f(z) = \\frac{1}{z^2+1},\\quad \\operatorname{Res}(\\pm i) = \\mp \\tfrac{i}{2}',
    defaultC: { re: 0, im: 0.9 },
    defaultR: 0.9,
    poles: [
      { label: '+i', z: { re: 0, im: 1 }, res: { re: 0, im: -0.5 } },
      { label: '−i', z: { re: 0, im: -1 }, res: { re: 0, im: 0.5 } },
    ],
    eval: (z) => {
      const z2 = cMul(z, z);
      return cDiv({ re: 1, im: 0 }, { re: z2.re + 1, im: z2.im });
    },
  },
  {
    id: 'inv_z2_m1',
    label: '1/((z−1)(z+1))',
    tex: 'f(z) = \\frac{1}{(z-1)(z+1)},\\quad \\operatorname{Res}(\\pm 1) = \\pm \\tfrac{1}{2}',
    defaultC: { re: 0.8, im: 0.1 },
    defaultR: 0.9,
    poles: [
      { label: '+1', z: { re: 1, im: 0 }, res: { re: 0.5, im: 0 } },
      { label: '−1', z: { re: -1, im: 0 }, res: { re: -0.5, im: 0 } },
    ],
    eval: (z) => {
      const z2 = cMul(z, z);
      return cDiv({ re: 1, im: 0 }, { re: z2.re - 1, im: z2.im });
    },
  },
  {
    id: 'exp_poles',
    label: 'e^z/(z(z−1.5))',
    tex: 'f(z) = \\frac{e^z}{z(z-1.5)},\\quad \\operatorname{Res}(0)=-\\tfrac{2}{3},\\; \\operatorname{Res}(1.5)=\\tfrac{2}{3}e^{1.5}',
    defaultC: { re: 0.75, im: 0.0 },
    defaultR: 1.25,
    poles: [
      { label: '0', z: { re: 0, im: 0 }, res: { re: -2 / 3, im: 0 } },
      { label: '1.5', z: { re: 1.5, im: 0 }, res: { re: Math.exp(1.5) / 1.5, im: 0 } },
    ],
    eval: (z) => {
      const num = cExp(z);
      const den = cMul(z, { re: z.re - 1.5, im: z.im });
      return cDiv(num, den);
    },
  },
]);

export function getResiduePreset(id) {
  return RESIDUE_PRESETS.find((p) => p.id === id) || RESIDUE_PRESETS[0];
}

/**
 * High-precision composite trapezoidal contour integral along CCW circle |z - c| = r.
 * Exponentially accurate for smooth periodic integrands away from poles.
 */
export function contourIntegralCircle(fn, cx, cy, r, steps = 512) {
  const N = Math.max(64, Math.round(steps));
  const dTheta = TWO_PI / N;
  let sumRe = 0;
  let sumIm = 0;

  for (let k = 0; k < N; k++) {
    const th = k * dTheta;
    const cosT = Math.cos(th);
    const sinT = Math.sin(th);
    const z = { re: cx + r * cosT, im: cy + r * sinT };
    // dz = i * r * e^(i*th) * dTheta = r * (-sinT + i*cosT) * dTheta
    const dz = { re: -r * sinT, im: r * cosT };
    const fz = fn(z);
    if (!Number.isFinite(fz.re) || !Number.isFinite(fz.im)) {
      return { re: NaN, im: NaN };
    }
    const prod = cMul(fz, dz);
    sumRe += prod.re;
    sumIm += prod.im;
  }

  return { re: sumRe * dTheta, im: sumIm * dTheta };
}

/**
 * Computes analytic integral 2πi * sum(Res) for poles enclosed inside |z - c| < r.
 */
export function analyticResidueIntegral(presetId, cx, cy, r) {
  const preset = getResiduePreset(presetId);
  const enclosedPoles = [];
  let sumResRe = 0;
  let sumResIm = 0;
  let onBoundary = false;

  for (const pole of preset.poles) {
    const dist = Math.hypot(pole.z.re - cx, pole.z.im - cy);
    if (Math.abs(dist - r) < 0.035) {
      onBoundary = true;
    }
    if (dist < r) {
      enclosedPoles.push(pole);
      sumResRe += pole.res.re;
      sumResIm += pole.res.im;
    }
  }

  // Multiply sumRes by 2πi: (0 + 2πi)(a + bi) = -2πb + i(2πa)
  const integral = {
    re: -TWO_PI * sumResIm,
    im: TWO_PI * sumResRe,
  };

  return {
    enclosedPoles,
    sumRes: { re: sumResRe, im: sumResIm },
    integral,
    onBoundary,
  };
}

/**
 * Verifies Cauchy Residue Theorem: compares analytic 2πi*sum(Res) vs numerical contour integral.
 */
export function verifyResidueTheorem(presetId, cx, cy, r, steps = 512) {
  const preset = getResiduePreset(presetId);
  const analytic = analyticResidueIntegral(presetId, cx, cy, r);
  const numerical = contourIntegralCircle(preset.eval, cx, cy, r, steps);
  const reError = Math.abs(numerical.re - analytic.integral.re);
  const imError = Math.abs(numerical.im - analytic.integral.im);
  const absError = Math.hypot(reError, imError);

  return {
    preset,
    cx,
    cy,
    r,
    analytic: analytic.integral,
    numerical,
    sumRes: analytic.sumRes,
    enclosedPoles: analytic.enclosedPoles,
    onBoundary: analytic.onBoundary,
    reError,
    imError,
    absError,
  };
}

export const CONFORMAL_MAPS = Object.freeze([
  {
    id: 'square',
    label: 'w = z²',
    tex: 'w = z^2 = (x^2 - y^2) + 2xy\\,i,\\quad f\'(z)=2z \\neq 0 \\;(z\\neq 0)',
  },
  {
    id: 'exp',
    label: 'w = e^z',
    tex: 'w = e^z = e^x(\\cos y + i\\sin y),\\quad f\'(z) = e^z \\neq 0',
  },
  {
    id: 'joukowsky',
    label: 'Joukowsky z + 1/z',
    tex: 'w = z + \\frac{1}{z},\\quad |z - \\mu| = |1 - \\mu|\\;\\mapsto\\;\\text{Joukowsky 机翼}',
  },
]);

/**
 * Evaluates conformal map w = f(z).
 */
export function conformalMap(mapId, z) {
  if (mapId === 'square') {
    return cMul(z, z);
  }
  if (mapId === 'exp') {
    return cExp(z);
  }
  // joukowsky: z + 1/z
  const inv = cDiv({ re: 1, im: 0 }, z);
  return cAdd(z, inv);
}

/**
 * Evaluates complex derivative f'(z).
 */
export function conformalDerivative(mapId, z) {
  if (mapId === 'square') {
    return { re: 2 * z.re, im: 2 * z.im };
  }
  if (mapId === 'exp') {
    return cExp(z);
  }
  // 1 - 1/z^2
  const z2 = cMul(z, z);
  const invZ2 = cDiv({ re: 1, im: 0 }, z2);
  return { re: 1 - invZ2.re, im: -invZ2.im };
}

/**
 * Verifies local angle preservation (in degrees) of an orthogonal cross at z under mapId.
 */
export function checkConformalAngle(mapId, z, eps = 1e-4) {
  const w0 = conformalMap(mapId, z);
  const wx = conformalMap(mapId, { re: z.re + eps, im: z.im });
  const wy = conformalMap(mapId, { re: z.re, im: z.im + eps });
  const u = cSub(wx, w0);
  const v = cSub(wy, w0);
  const nu = cAbs(u);
  const nv = cAbs(v);
  if (nu < 1e-12 || nv < 1e-12) return { angleDeg: NaN, scale: 0, w0, u, v };
  const cosTheta = clamp((u.re * v.re + u.im * v.im) / (nu * nv), -1, 1);
  const angleDeg = (Math.acos(cosTheta) * 180) / Math.PI;
  return {
    angleDeg,
    scale: nu / eps,
    w0,
    u: { re: u.re / nu, im: u.im / nu },
    v: { re: v.re / nv, im: v.im / nv },
  };
}

/**
 * Computes eccentric circle passing through z = 1 centered at (mux, muy) and its Joukowsky airfoil image.
 */
export function joukowskyAirfoilPoints(mux = -0.14, muy = 0.12, samples = 180) {
  const radius = Math.hypot(1 - mux, -muy);
  const circle = [];
  const airfoil = [];
  for (let i = 0; i <= samples; i++) {
    const th = (i / samples) * TWO_PI;
    const z = { re: mux + radius * Math.cos(th), im: muy + radius * Math.sin(th) };
    circle.push(z);
    airfoil.push(conformalMap('joukowsky', z));
  }
  return {
    mux,
    muy,
    radius,
    circle,
    airfoil,
    trailingEdge: { re: 2, im: 0 },
  };
}

// ============================================================================
// LAB 3 PURE MATH CORE: Legendre L² Orthogonal Projection & Banach Fixed Point
// ============================================================================

/**
 * Evaluates Legendre polynomial P_k(x) via three-term recurrence.
 */
export function legendreP(k, x) {
  if (k === 0) return 1;
  if (k === 1) return x;
  let p0 = 1;
  let p1 = x;
  for (let n = 2; n <= k; n++) {
    const pn = ((2 * n - 1) * x * p1 - (n - 1) * p0) / n;
    p0 = p1;
    p1 = pn;
  }
  return p1;
}

/**
 * Evaluates orthonormal Legendre basis function \hat{P}_k(x) = sqrt((2k+1)/2) P_k(x) on L²([-1,1]).
 */
export function legendreHat(k, x) {
  return Math.sqrt((2 * k + 1) / 2) * legendreP(k, x);
}

export const HILBERT_TARGETS = Object.freeze([
  {
    id: 'step',
    label: '方波 sgn(x)',
    tex: 'f(x) = \\operatorname{sgn}(x),\\quad \\|f\\|_2^2 = 2',
    fn: (x) => (x < 0 ? -1 : 1),
    yRange: [-1.45, 1.45],
  },
  {
    id: 'abs',
    label: '绝对值 |x|',
    tex: 'f(x) = |x|,\\quad \\|f\\|_2^2 = \\tfrac{2}{3}',
    fn: (x) => Math.abs(x),
    yRange: [-0.25, 1.25],
  },
  {
    id: 'gauss',
    label: '高斯峰 e^(−4x²)',
    tex: 'f(x) = e^{-4x^2},\\quad f_N = \\sum_{k=0}^N \\langle f,\\hat{P}_k\\rangle\\hat{P}_k',
    fn: (x) => Math.exp(-4 * x * x),
    yRange: [-0.25, 1.25],
  },
]);

export function getHilbertTarget(id) {
  return HILBERT_TARGETS.find((t) => t.id === id) || HILBERT_TARGETS[0];
}

/**
 * Projects target function onto span{\hat{P}_0, ..., \hat{P}_maxOrder} in L²([-1,1]).
 * Splits [-1, 1] at 0 for exact Gauss-Legendre integration of piecewise-smooth functions.
 */
export function projectLegendreL2(targetId, maxOrder = 6, quadOrder = 32) {
  const spec = getHilbertTarget(targetId);
  const N = Math.max(0, Math.min(16, Math.round(maxOrder)));
  const maxSpectrum = Math.max(12, N);

  const integrateSplit = (g) =>
    gaussLegendreIntegrate(g, -1, 0, quadOrder) + gaussLegendreIntegrate(g, 0, 1, quadOrder);

  const normSqTotal = integrateSplit((x) => {
    const v = spec.fn(x);
    return v * v;
  });

  const allCoeffs = [];
  for (let k = 0; k <= maxSpectrum; k++) {
    const ck = integrateSplit((x) => spec.fn(x) * legendreHat(k, x));
    allCoeffs.push(ck);
  }

  const coeffs = allCoeffs.slice(0, N + 1);
  let energyProjected = 0;
  for (let k = 0; k <= N; k++) {
    energyProjected += coeffs[k] * coeffs[k];
  }

  const evalApprox = (x) => {
    let s = 0;
    let p0 = 1;
    let p1 = x;
    if (N >= 0) s += coeffs[0] * Math.sqrt(0.5);
    if (N >= 1) s += coeffs[1] * Math.sqrt(1.5) * x;
    for (let k = 2; k <= N; k++) {
      const pk = ((2 * k - 1) * x * p1 - (k - 1) * p0) / k;
      p0 = p1;
      p1 = pk;
      s += coeffs[k] * Math.sqrt((2 * k + 1) / 2) * pk;
    }
    return s;
  };

  const residualSq = integrateSplit((x) => {
    const diff = spec.fn(x) - evalApprox(x);
    return diff * diff;
  });

  const parsevalError = Math.abs(normSqTotal - (energyProjected + residualSq));

  return {
    spec,
    N,
    coeffs,
    allCoeffs,
    normSqTotal,
    energyProjected,
    residualSq,
    parsevalError,
    evalApprox,
  };
}

export const BANACH_MAPS = Object.freeze([
  {
    id: 'cos',
    label: 'T(x) = α cos(x) + 0.35',
    paramLabel: '压缩因子 α',
    paramRange: [0.15, 1.45, 0.05],
    defaultParam: 0.65,
    x0Range: [-0.4, 1.8, 0.05],
    defaultX0: 0.05,
    domain: [-0.5, 2.0],
    fn: (x, alpha) => alpha * Math.cos(x) + 0.35,
    df: (x, alpha) => -alpha * Math.sin(x),
    lipschitz: (alpha) => Math.abs(alpha),
  },
  {
    id: 'logistic',
    label: 'T(x) = λ x(1 − x)',
    paramLabel: '参数 λ',
    paramRange: [0.5, 3.65, 0.05],
    defaultParam: 2.55,
    x0Range: [0.05, 0.95, 0.02],
    defaultX0: 0.18,
    domain: [0, 1],
    fn: (x, lam) => lam * x * (1 - x),
    df: (x, lam) => lam * (1 - 2 * x),
    lipschitz: (lam) => (lam <= 1 ? lam : Math.abs(2 - lam)),
  },
]);

export function getBanachMap(id) {
  return BANACH_MAPS.find((m) => m.id === id) || BANACH_MAPS[0];
}

/**
 * Finds fixed point x* = T(x*) and iterates Banach contraction x_{k+1} = T(x_k).
 */
export function banachFixedPointIterate(mapId, param, x0, steps = 20) {
  const spec = getBanachMap(mapId);
  const K = Math.max(2, Math.min(60, Math.round(steps)));

  // Find fixed point x* accurately
  let fixedPoint = 0;
  if (mapId === 'logistic') {
    fixedPoint = param <= 1 ? 0 : 1 - 1 / param;
  } else {
    // Solve g(x) = alpha * cos(x) + 0.35 - x = 0 on [-2, 3] via bisection + Newton
    let lo = -2.0;
    let hi = 3.0;
    for (let i = 0; i < 60; i++) {
      const mid = 0.5 * (lo + hi);
      const val = spec.fn(mid, param) - mid;
      if (val > 0) lo = mid;
      else hi = mid;
    }
    fixedPoint = 0.5 * (lo + hi);
  }

  const orbit = [x0];
  let cur = x0;
  for (let k = 0; k < K; k++) {
    cur = spec.fn(cur, param);
    orbit.push(cur);
  }

  const qGlobal = spec.lipschitz(param);
  const localDeriv = Math.abs(spec.df(fixedPoint, param));
  const q = mapId === 'cos' ? qGlobal : localDeriv;
  const isContraction = q < 1;

  const d01 = Math.abs(orbit[1] - orbit[0]);
  const errors = [];
  const logErrors = [];
  const bounds = [];
  const logBounds = [];

  for (let k = 0; k <= K; k++) {
    const err = Math.abs(orbit[k] - fixedPoint);
    errors.push(err);
    logErrors.push(Math.log(Math.max(err, 1e-15)));
    if (isContraction && q > 0) {
      const bnd = (Math.pow(q, k) * d01) / (1 - q);
      bounds.push(bnd);
      logBounds.push(Math.log(Math.max(bnd, 1e-15)));
    } else {
      bounds.push(NaN);
      logBounds.push(NaN);
    }
  }

  return {
    spec,
    param,
    x0,
    K,
    orbit,
    fixedPoint,
    q,
    localDeriv,
    isContraction,
    errors,
    logErrors,
    bounds,
    logBounds,
    finalError: errors[K],
    converged: isContraction && errors[K] < 1e-2,
  };
}

// ============================================================================
// Shared Canvas Drawing Helpers
// ============================================================================

function drawPanelHeader(ctx, x0, y0, title, subtitle, pal, compact) {
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.font = `700 ${compact ? 10.5 : 11.5}px ${FONT_SANS}`;
  ctx.fillStyle = pal.ink;
  ctx.fillText(title, x0, y0);
  if (subtitle) {
    ctx.font = `500 ${compact ? 9.5 : 10}px ${FONT_MONO}`;
    ctx.fillStyle = pal.ink2;
    ctx.fillText(subtitle, x0, y0 + (compact ? 14 : 15));
  }
  ctx.restore();
}

function drawAxes2D(ctx, box, xMin, xMax, yMin, yMax, pal, xLabel = 'x', yLabel = 'y') {
  const { x, y, w, h } = box;
  const mapX = (u) => x + ((u - xMin) / (xMax - xMin)) * w;
  const mapY = (v) => y + h - ((v - yMin) / (yMax - yMin)) * h;

  ctx.save();
  // Subtle frame
  ctx.fillStyle = pal.bgSubtle;
  ctx.fillRect(x, y, w, h);

  // Grid lines
  const xStep = (xMax - xMin) <= 3 ? 0.5 : (xMax - xMin) <= 7 ? 1 : 2;
  const ySpan = yMax - yMin;
  const yStep = ySpan <= 2.5 ? 0.5 : ySpan <= 6 ? 1 : ySpan <= 15 ? 2 : 5;

  ctx.strokeStyle = pal.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let gx = Math.ceil(xMin / xStep) * xStep; gx <= xMax + 1e-9; gx += xStep) {
    const px = mapX(gx);
    ctx.moveTo(px, y);
    ctx.lineTo(px, y + h);
  }
  for (let gy = Math.ceil(yMin / yStep) * yStep; gy <= yMax + 1e-9; gy += yStep) {
    const py = mapY(gy);
    ctx.moveTo(x, py);
    ctx.lineTo(x + w, py);
  }
  ctx.stroke();

  // Axes
  ctx.strokeStyle = pal.axis;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  if (yMin <= 0 && yMax >= 0) {
    const py0 = mapY(0);
    ctx.moveTo(x, py0);
    ctx.lineTo(x + w, py0);
  }
  if (xMin <= 0 && xMax >= 0) {
    const px0 = mapX(0);
    ctx.moveTo(px0, y);
    ctx.lineTo(px0, y + h);
  }
  ctx.stroke();

  // Border
  ctx.strokeStyle = pal.grid;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);

  // Axis labels
  ctx.font = `600 9.5px ${FONT_MONO}`;
  ctx.fillStyle = pal.ink3;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'bottom';
  ctx.fillText(xLabel, x + w - 4, y + h - 3);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(yLabel, x + 5, y + 4);
  ctx.restore();

  return { mapX, mapY };
}

function drawCurve(ctx, box, mapX, mapY, xMin, xMax, fn, color, lineWidth = 2, dashed = false) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.w, box.h);
  ctx.clip();

  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  if (dashed) ctx.setLineDash([5, 4]);
  ctx.beginPath();
  const samples = Math.max(120, Math.round(box.w));
  let started = false;
  let prevY = 0;

  for (let i = 0; i <= samples; i++) {
    const u = xMin + (i / samples) * (xMax - xMin);
    const v = fn(u);
    if (!Number.isFinite(v)) {
      started = false;
      continue;
    }
    const px = mapX(u);
    const py = mapY(v);
    if (Math.abs(py - box.y - box.h / 2) > box.h * 4) {
      started = false;
      continue;
    }
    if (!started || Math.abs(py - prevY) > box.h * 0.85) {
      ctx.moveTo(px, py);
      started = true;
    } else {
      ctx.lineTo(px, py);
    }
    prevY = py;
  }
  ctx.stroke();
  ctx.restore();
}

// ============================================================================
// LAB 1 MOUNT: calculus_ftc
// ============================================================================

const FORMULA_FTC =
  'F(x)=\\int_a^x f(t)\\,\\mathrm{d}t,\\quad F\'(x)=\\lim_{h\\to 0}\\frac{F(x+h)-F(x)}{h}=f(x)';
const FORMULA_TAYLOR =
  'T_n(x)=\\sum_{k=0}^{n}\\frac{f^{(k)}(0)}{k!}x^k,\\quad R_n(x)=|f(x)-T_n(x)|';
const HINT_FTC =
  '拖动积分右端点 x（或在画布上左右拖拽）、割线步长 h 与黎曼分割数 N：左栏展示 f(t) 下的黎曼矩形面积与 [x, x+h] 局部割线，右栏同步绘出累积原函数 F(x) 及其斜率严格等于 f(x) 的切线。';
const HINT_TAYLOR =
  '切换函数并调节展开阶数 n 与检验点 x₀：sin x 与 e^x 全域收敛（R=∞），而 ln(1+x) 与 1/(1+x²) 受限于复平面奇点，收敛半径仅为 R=1，在 |x|>1 处高阶多项式反而剧烈发散。';

export function mountCalculusFtcLab(containerEl) {
  ensureLocalStyles();

  const shell = createLabShell(containerEl, {
    title: '微积分基本定理实验室 · 割线极限、黎曼和与泰勒展开',
    badge: '分析 / 导数 & 积分对偶',
    formula: FORMULA_FTC,
    hint: HINT_FTC,
    stageClass: 'af-sb-stage--lab af-ana-stage',
    dragTip: '可在画布拖拽端点 x / 检验点 x₀',
  });

  const tabBar = document.createElement('div');
  tabBar.className = 'af-sb-tabs';
  tabBar.innerHTML = `
    <button type="button" class="af-sb-tab is-active" data-mode="ftc">微积分基本定理双向联动</button>
    <button type="button" class="af-sb-tab" data-mode="taylor">泰勒逼近与收敛半径</button>
  `;
  const badgeEl = shell.headEl.querySelector('.af-sb-badge');
  shell.headEl.insertBefore(tabBar, badgeEl);

  const state = {
    mode: 'ftc',
    // Mode A
    ftcFnId: 'sin_lin',
    x: 1.4,
    h: 0.45,
    N: 20,
    // Mode B
    taylorFnId: 'inv1px2',
    order: 6,
    x0: 0.8,
    // Interaction hitboxes
    hitBoxes: [],
    dragging: false,
  };

  // Controls markup
  shell.controlsEl.innerHTML = `
    <div class="af-ana-ctrl-group" data-group="ftc">
      <div class="af-sb-presets" data-ftc-presets>
        ${FTC_FUNCTIONS.map(
          (f, i) =>
            `<button type="button" class="af-sb-btn${i === 0 ? ' is-active' : ''}" data-ftc-fn="${f.id}">${f.label}</button>`
        ).join('')}
      </div>
      <div class="af-sb-ctrl">
        <label>右端点 x</label>
        <input type="range" data-k="x" min="-1.8" max="3.0" step="0.02" value="${state.x}">
        <span class="af-sb-val" data-v="x">${state.x.toFixed(2)}</span>
      </div>
      <div class="af-sb-ctrl">
        <label>步长 h</label>
        <input type="range" data-k="h" min="0.02" max="1.20" step="0.02" value="${state.h}">
        <span class="af-sb-val" data-v="h">${state.h.toFixed(2)}</span>
      </div>
      <div class="af-sb-ctrl">
        <label>分割数 N</label>
        <input type="range" data-k="N" min="4" max="80" step="1" value="${state.N}">
        <span class="af-sb-val" data-v="N">${state.N}</span>
      </div>
    </div>
    <div class="af-ana-ctrl-group" data-group="taylor" hidden>
      <div class="af-sb-presets" data-taylor-presets>
        ${TAYLOR_FUNCTIONS.map(
          (f) =>
            `<button type="button" class="af-sb-btn${f.id === state.taylorFnId ? ' is-active' : ''}" data-taylor-fn="${f.id}">${f.label}</button>`
        ).join('')}
      </div>
      <div class="af-sb-ctrl">
        <label>阶数 n</label>
        <input type="range" data-k="order" min="1" max="12" step="1" value="${state.order}">
        <span class="af-sb-val" data-v="order">${state.order}</span>
      </div>
      <div class="af-sb-ctrl">
        <label>检验点 x₀</label>
        <input type="range" data-k="x0" min="-1.8" max="1.8" step="0.02" value="${state.x0}">
        <span class="af-sb-val" data-v="x0">${state.x0.toFixed(2)}</span>
      </div>
    </div>
  `;

  const ftcGroup = shell.controlsEl.querySelector('[data-group="ftc"]');
  const taylorGroup = shell.controlsEl.querySelector('[data-group="taylor"]');
  const xSlider = shell.controlsEl.querySelector('input[data-k="x"]');
  const hSlider = shell.controlsEl.querySelector('input[data-k="h"]');
  const nSlider = shell.controlsEl.querySelector('input[data-k="N"]');
  const orderSlider = shell.controlsEl.querySelector('input[data-k="order"]');
  const x0Slider = shell.controlsEl.querySelector('input[data-k="x0"]');

  const setValText = (k, txt) => {
    const el = shell.controlsEl.querySelector(`[data-v="${k}"]`);
    if (el) el.textContent = txt;
  };

  const syncFtcBounds = () => {
    const spec = getFtcFunction(state.ftcFnId);
    const minX = spec.a + 0.15;
    const maxX = spec.domain[1] - 0.35;
    xSlider.min = minX.toFixed(2);
    xSlider.max = maxX.toFixed(2);
    state.x = clamp(state.x, minX, maxX);
    xSlider.value = state.x.toFixed(2);
    setValText('x', state.x.toFixed(2));
  };

  const syncTaylorBounds = () => {
    const spec = getTaylorFunction(state.taylorFnId);
    const minX = spec.domain[0] + 0.05;
    const maxX = spec.domain[1] - 0.05;
    x0Slider.min = minX.toFixed(2);
    x0Slider.max = maxX.toFixed(2);
    state.x0 = clamp(state.x0, minX, maxX);
    x0Slider.value = state.x0.toFixed(2);
    setValText('x0', state.x0.toFixed(2));
  };

  syncFtcBounds();
  syncTaylorBounds();

  function drawFtcMode(ctx, width, height, pal) {
    const res = evaluateFtcState(state.ftcFnId, state.x, state.h, state.N);
    const { spec } = res;
    const sideBySide = width >= 520;
    const compact = width < 440;
    const pad = compact ? 10 : 14;
    const headerH = 34;

    const leftRect = sideBySide
      ? { x: pad, y: pad + headerH, w: Math.round(width * 0.49) - pad * 1.5, h: height - pad * 2 - headerH }
      : { x: pad, y: pad + headerH, w: width - pad * 2, h: Math.round(height * 0.47) - pad - headerH };

    const rightRect = sideBySide
      ? {
          x: Math.round(width * 0.51) + pad * 0.5,
          y: pad + headerH,
          w: width - Math.round(width * 0.51) - pad * 1.5,
          h: height - pad * 2 - headerH,
        }
      : {
          x: pad,
          y: Math.round(height * 0.51) + headerH,
          w: width - pad * 2,
          h: height - Math.round(height * 0.51) - pad - headerH,
        };

    const [xMin, xMax] = spec.domain;
    // Compute y bounds for f and F
    let fMin = 0;
    let fMax = 0;
    let FMin = 0;
    let FMax = 0;
    for (let i = 0; i <= 80; i++) {
      const t = xMin + (i / 80) * (xMax - xMin);
      const fv = spec.fn(t);
      const Fv = spec.antideriv(t);
      fMin = Math.min(fMin, fv);
      fMax = Math.max(fMax, fv);
      FMin = Math.min(FMin, Fv);
      FMax = Math.max(FMax, Fv);
    }
    const fPad = Math.max(0.4, (fMax - fMin) * 0.18);
    const FPad = Math.max(0.4, (FMax - FMin) * 0.18);

    // Panel headers
    drawPanelHeader(
      ctx,
      leftRect.x,
      leftRect.y - headerH + 2,
      `被积函数 f(t) · 黎曼和 (N=${state.N})`,
      `f(x)=${fmt(res.fx, 3)}  f'(x)=${fmt(res.dfx, 3)}`,
      pal,
      compact
    );
    drawPanelHeader(
      ctx,
      rightRect.x,
      rightRect.y - headerH + 2,
      '累积原函数 F(x) = ∫ f(t)dt',
      `F'(x)=f(x)=${fmt(res.fx, 3)}  ΔF/h=${fmt(res.ftcSecantSlope, 3)}`,
      pal,
      compact
    );

    // Left panel: f(t), Riemann rectangles, secant/tangent on [x, x+h]
    const leftMap = drawAxes2D(ctx, leftRect, xMin, xMax, fMin - fPad, fMax + fPad, pal, 't', 'f(t)');
    const yZeroL = leftMap.mapY(0);

    // Draw Riemann rectangles
    ctx.save();
    ctx.beginPath();
    ctx.rect(leftRect.x, leftRect.y, leftRect.w, leftRect.h);
    ctx.clip();
    for (const r of res.riemann.rects) {
      const px0 = leftMap.mapX(r.x0);
      const px1 = leftMap.mapX(r.x1);
      const py = leftMap.mapY(r.height);
      const top = Math.min(py, yZeroL);
      const rectH = Math.abs(py - yZeroL);
      ctx.fillStyle = r.height >= 0 ? pal.emeraldSoft : pal.crimsonSoft;
      ctx.fillRect(px0, top, Math.max(1, px1 - px0), rectH);
      ctx.strokeStyle = r.height >= 0 ? pal.emerald : pal.crimson;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 0.8;
      ctx.strokeRect(px0, top, Math.max(1, px1 - px0), rectH);
      ctx.globalAlpha = 1;
    }

    // Highlight [x, x+h] slice
    const px = leftMap.mapX(state.x);
    const pxh = leftMap.mapX(state.x + state.h);
    ctx.fillStyle = pal.amberSoft;
    ctx.fillRect(px, leftRect.y, Math.max(1, pxh - px), leftRect.h);

    // f(t) curve
    drawCurve(ctx, leftRect, leftMap.mapX, leftMap.mapY, xMin, xMax, spec.fn, pal.accent, 2.2);

    // Secant line on f between x and x+h
    const py = leftMap.mapY(res.fx);
    const pyh = leftMap.mapY(spec.fn(state.x + state.h));
    ctx.strokeStyle = pal.amber;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(pxh, pyh);
    ctx.stroke();

    // Tangent segment at (x, f(x))
    const tanSpan = 0.45;
    ctx.strokeStyle = pal.crimson;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(leftMap.mapX(state.x - tanSpan), leftMap.mapY(res.fx - res.dfx * tanSpan));
    ctx.lineTo(leftMap.mapX(state.x + tanSpan), leftMap.mapY(res.fx + res.dfx * tanSpan));
    ctx.stroke();
    ctx.setLineDash([]);

    // Vertical marker at x
    ctx.strokeStyle = pal.emerald;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(px, yZeroL);
    ctx.lineTo(px, py);
    ctx.stroke();

    // Points
    ctx.fillStyle = pal.emerald;
    ctx.beginPath();
    ctx.arc(px, py, 4.5, 0, TWO_PI);
    ctx.fill();
    ctx.fillStyle = pal.amber;
    ctx.beginPath();
    ctx.arc(pxh, pyh, 3.5, 0, TWO_PI);
    ctx.fill();
    ctx.restore();

    // Right panel: F(x), tangent with slope f(x), secant chord [x, x+h]
    const rightMap = drawAxes2D(ctx, rightRect, xMin, xMax, FMin - FPad, FMax + FPad, pal, 'x', 'F(x)');
    drawCurve(ctx, rightRect, rightMap.mapX, rightMap.mapY, xMin, xMax, spec.antideriv, pal.emerald, 2.3);

    ctx.save();
    ctx.beginPath();
    ctx.rect(rightRect.x, rightRect.y, rightRect.w, rightRect.h);
    ctx.clip();

    const rpx = rightMap.mapX(state.x);
    const rpy = rightMap.mapY(res.Fx);
    const rpxh = rightMap.mapX(state.x + state.h);
    const rpyh = rightMap.mapY(res.Fxh);

    // Exact tangent line at (x, F(x)) with slope f(x)
    const spanR = 0.85;
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(rightMap.mapX(state.x - spanR), rightMap.mapY(res.Fx - res.fx * spanR));
    ctx.lineTo(rightMap.mapX(state.x + spanR), rightMap.mapY(res.Fx + res.fx * spanR));
    ctx.stroke();

    // Secant chord from (x, F(x)) to (x+h, F(x+h))
    ctx.strokeStyle = pal.amber;
    ctx.lineWidth = 1.8;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(rpx, rpy);
    ctx.lineTo(rpxh, rpyh);
    ctx.stroke();
    ctx.setLineDash([]);

    // Right triangle Δx=h, ΔF
    ctx.strokeStyle = pal.ink3;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(rpx, rpy);
    ctx.lineTo(rpxh, rpy);
    ctx.lineTo(rpxh, rpyh);
    ctx.stroke();

    // Points
    ctx.fillStyle = pal.accent;
    ctx.beginPath();
    ctx.arc(rpx, rpy, 4.5, 0, TWO_PI);
    ctx.fill();
    ctx.fillStyle = pal.amber;
    ctx.beginPath();
    ctx.arc(rpxh, rpyh, 3.8, 0, TWO_PI);
    ctx.fill();
    ctx.restore();

    state.hitBoxes = [
      { rect: leftRect, xMin, xMax, target: 'x' },
      { rect: rightRect, xMin, xMax, target: 'x' },
    ];

    shell.metricsEl.innerHTML = `
      <span class="af-sb-metric af-sb-metric--emerald">F(x) 精确积分<strong>${fmt(res.Fx, 4)}</strong></span>
      <span class="af-sb-metric">黎曼和 S<sub>N</sub><strong>${fmt(res.riemann.midpointSum, 4)}</strong></span>
      <span class="af-sb-metric af-sb-metric--amber">积分误差<strong>${fmtSci(res.riemannError)}</strong></span>
      <span class="af-sb-metric af-sb-metric--accent">ΔF/h 逼近 f(x)<strong>${fmt(res.ftcSecantSlope, 4)}</strong></span>
      <span class="af-sb-metric af-sb-metric--crimson">|ΔF/h − f(x)|<strong>${fmtSci(res.ftcDerivError)}</strong></span>
    `;
  }

  function drawTaylorMode(ctx, width, height, pal) {
    const spec = getTaylorFunction(state.taylorFnId);
    const evalNow = evaluateTaylorPoly(state.taylorFnId, state.x0, state.order);
    const sideBySide = width >= 520;
    const compact = width < 440;
    const pad = compact ? 10 : 14;
    const headerH = 34;

    const leftRect = sideBySide
      ? { x: pad, y: pad + headerH, w: Math.round(width * 0.61) - pad * 1.5, h: height - pad * 2 - headerH }
      : { x: pad, y: pad + headerH, w: width - pad * 2, h: Math.round(height * 0.54) - pad - headerH };

    const rightRect = sideBySide
      ? {
          x: Math.round(width * 0.63) + pad * 0.5,
          y: pad + headerH,
          w: width - Math.round(width * 0.63) - pad * 1.5,
          h: height - pad * 2 - headerH,
        }
      : {
          x: pad,
          y: Math.round(height * 0.57) + headerH,
          w: width - pad * 2,
          h: height - Math.round(height * 0.57) - pad - headerH,
        };

    const [xMin, xMax] = spec.domain;
    const [yMin, yMax] = spec.yRange;

    drawPanelHeader(
      ctx,
      leftRect.x,
      leftRect.y - headerH + 2,
      `原函数 f(x) 与 ${state.order} 阶泰勒多项式 Tₙ(x)`,
      `R = ${Number.isFinite(spec.radius) ? spec.radius : '∞'}  ·  ${evalNow.insideRadius ? 'x₀ 在收敛域内' : 'x₀ 超出收敛半径!'}`,
      pal,
      compact
    );

    const mapL = drawAxes2D(ctx, leftRect, xMin, xMax, yMin, yMax, pal, 'x', 'y');

    ctx.save();
    ctx.beginPath();
    ctx.rect(leftRect.x, leftRect.y, leftRect.w, leftRect.h);
    ctx.clip();

    // Convergence strip if R is finite
    if (Number.isFinite(spec.radius)) {
      const rxL = mapL.mapX(-spec.radius);
      const rxR = mapL.mapX(spec.radius);
      ctx.fillStyle = pal.emeraldSoft;
      ctx.fillRect(rxL, leftRect.y, rxR - rxL, leftRect.h);

      ctx.strokeStyle = pal.crimson;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(rxL, leftRect.y);
      ctx.lineTo(rxL, leftRect.y + leftRect.h);
      ctx.moveTo(rxR, leftRect.y);
      ctx.lineTo(rxR, leftRect.y + leftRect.h);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = `700 9.5px ${FONT_MONO}`;
      ctx.fillStyle = pal.crimson;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(`|x|=R=${spec.radius}`, Math.min(rxR + 4, leftRect.x + leftRect.w - 58), leftRect.y + 6);
    }

    // Curves
    drawCurve(ctx, leftRect, mapL.mapX, mapL.mapY, xMin, xMax, spec.fn, pal.accent, 2.4);
    const polyFn = (x) => evaluateTaylorPoly(state.taylorFnId, x, state.order).value;
    drawCurve(ctx, leftRect, mapL.mapX, mapL.mapY, xMin, xMax, polyFn, pal.emerald, 2.0, true);

    // Test point x0 & remainder bar
    const px0 = mapL.mapX(state.x0);
    const pyExact = mapL.mapY(clamp(evalNow.exact, yMin - 5, yMax + 5));
    const pyPoly = mapL.mapY(clamp(evalNow.value, yMin - 5, yMax + 5));

    ctx.strokeStyle = pal.amber;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(px0, pyExact);
    ctx.lineTo(px0, pyPoly);
    ctx.stroke();

    ctx.fillStyle = pal.accent;
    ctx.beginPath();
    ctx.arc(px0, pyExact, 4.2, 0, TWO_PI);
    ctx.fill();
    ctx.fillStyle = pal.emerald;
    ctx.beginPath();
    ctx.arc(px0, pyPoly, 4.2, 0, TWO_PI);
    ctx.fill();
    ctx.restore();

    // Right panel: log10 remainder vs order k = 1..12
    drawPanelHeader(
      ctx,
      rightRect.x,
      rightRect.y - headerH + 2,
      '逐阶余项 log₁₀|f(x₀)−Tₖ(x₀)|',
      `x₀=${state.x0.toFixed(2)}  余项=${fmtSci(evalNow.remainder)}`,
      pal,
      compact
    );

    const logErrs = [];
    let minLog = -8;
    let maxLog = 2;
    for (let k = 1; k <= 12; k++) {
      const r = evaluateTaylorPoly(state.taylorFnId, state.x0, k).remainder;
      const lg = Number.isFinite(r) ? Math.log10(Math.max(r, 1e-14)) : 4;
      logErrs.push(clamp(lg, -14, 5));
      minLog = Math.min(minLog, clamp(lg, -14, 5));
      maxLog = Math.max(maxLog, clamp(lg, -14, 5));
    }
    const yLo = Math.floor(minLog) - 0.5;
    const yHi = Math.ceil(maxLog) + 0.5;
    const mapR = drawAxes2D(ctx, rightRect, 0.5, 12.5, yLo, yHi, pal, '阶数 k', 'log₁₀Rₖ');

    ctx.save();
    ctx.beginPath();
    ctx.rect(rightRect.x, rightRect.y, rightRect.w, rightRect.h);
    ctx.clip();

    const barW = Math.max(5, (rightRect.w / 12) * 0.58);
    const yBase = mapR.mapY(yLo);
    for (let k = 1; k <= 12; k++) {
      const cx = mapR.mapX(k);
      const cy = mapR.mapY(logErrs[k - 1]);
      const isCur = k === state.order;
      ctx.fillStyle = isCur
        ? evalNow.insideRadius
          ? pal.emerald
          : pal.crimson
        : evalNow.insideRadius
          ? pal.accentSoft
          : pal.crimsonSoft;
      ctx.fillRect(cx - barW / 2, cy, barW, Math.max(2, yBase - cy));
      if (isCur) {
        ctx.strokeStyle = pal.ink;
        ctx.lineWidth = 1.2;
        ctx.strokeRect(cx - barW / 2, cy, barW, Math.max(2, yBase - cy));
      }
    }
    ctx.restore();

    state.hitBoxes = [{ rect: leftRect, xMin, xMax, target: 'x0' }];

    shell.metricsEl.innerHTML = `
      <span class="af-sb-metric af-sb-metric--accent">f(x₀)<strong>${fmt(evalNow.exact, 5)}</strong></span>
      <span class="af-sb-metric af-sb-metric--emerald">T<sub>${state.order}</sub>(x₀)<strong>${fmt(evalNow.value, 5)}</strong></span>
      <span class="af-sb-metric ${evalNow.insideRadius ? 'af-sb-metric--amber' : 'af-sb-metric--crimson'}">实测余项 |f−Tₙ|<strong>${fmtSci(evalNow.remainder)}</strong></span>
      <span class="af-sb-metric">收敛半径 R<strong>${Number.isFinite(spec.radius) ? spec.radius : '∞'}</strong></span>
    `;
  }

  function redraw() {
    const { ctx, width, height } = setupCanvasContext(shell.canvas);
    const pal = readThemePalette();
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, width, height);

    if (state.mode === 'ftc') {
      drawFtcMode(ctx, width, height, pal);
    } else {
      drawTaylorMode(ctx, width, height, pal);
    }
  }

  // Event bindings
  const onTabClick = (ev) => {
    const btn = ev.target.closest('.af-sb-tab');
    if (!btn) return;
    const mode = btn.dataset.mode;
    if (!mode || mode === state.mode) return;
    state.mode = mode;
    tabBar.querySelectorAll('.af-sb-tab').forEach((b) => b.classList.toggle('is-active', b.dataset.mode === mode));
    ftcGroup.hidden = mode !== 'ftc';
    taylorGroup.hidden = mode !== 'taylor';
    shell.setFormula(mode === 'ftc' ? FORMULA_FTC : getTaylorFunction(state.taylorFnId).tex);
    shell.setHint(mode === 'ftc' ? HINT_FTC : HINT_TAYLOR);
    redraw();
  };
  tabBar.addEventListener('click', onTabClick);

  const onControlsClick = (ev) => {
    const ftcBtn = ev.target.closest('[data-ftc-fn]');
    if (ftcBtn) {
      state.ftcFnId = ftcBtn.dataset.ftcFn;
      const spec = getFtcFunction(state.ftcFnId);
      state.x = spec.defaultX;
      shell.controlsEl.querySelectorAll('[data-ftc-fn]').forEach((b) => b.classList.toggle('is-active', b === ftcBtn));
      syncFtcBounds();
      redraw();
      return;
    }
    const tayBtn = ev.target.closest('[data-taylor-fn]');
    if (tayBtn) {
      state.taylorFnId = tayBtn.dataset.taylorFn;
      const spec = getTaylorFunction(state.taylorFnId);
      state.x0 = spec.defaultX0;
      shell.controlsEl.querySelectorAll('[data-taylor-fn]').forEach((b) => b.classList.toggle('is-active', b === tayBtn));
      syncTaylorBounds();
      shell.setFormula(spec.tex);
      redraw();
    }
  };
  shell.controlsEl.addEventListener('click', onControlsClick);

  const onInput = (ev) => {
    const k = ev.target?.dataset?.k;
    if (!k) return;
    const val = Number(ev.target.value);
    if (k === 'x') {
      state.x = val;
      setValText('x', val.toFixed(2));
    } else if (k === 'h') {
      state.h = val;
      setValText('h', val.toFixed(2));
    } else if (k === 'N') {
      state.N = Math.round(val);
      setValText('N', String(state.N));
    } else if (k === 'order') {
      state.order = Math.round(val);
      setValText('order', String(state.order));
    } else if (k === 'x0') {
      state.x0 = val;
      setValText('x0', val.toFixed(2));
    }
    redraw();
  };
  shell.controlsEl.addEventListener('input', onInput);

  // Canvas drag for x / x0
  const updateFromPointer = (ev) => {
    const rect = shell.canvas.getBoundingClientRect();
    const px = ev.clientX - rect.left;
    const py = ev.clientY - rect.top;
    for (const hb of state.hitBoxes) {
      if (px >= hb.rect.x && px <= hb.rect.x + hb.rect.w && py >= hb.rect.y && py <= hb.rect.y + hb.rect.h) {
        const u = hb.xMin + ((px - hb.rect.x) / hb.rect.w) * (hb.xMax - hb.xMin);
        if (hb.target === 'x') {
          state.x = clamp(u, Number(xSlider.min), Number(xSlider.max));
          xSlider.value = state.x.toFixed(2);
          setValText('x', state.x.toFixed(2));
        } else if (hb.target === 'x0') {
          state.x0 = clamp(u, Number(x0Slider.min), Number(x0Slider.max));
          x0Slider.value = state.x0.toFixed(2);
          setValText('x0', state.x0.toFixed(2));
        }
        redraw();
        return true;
      }
    }
    return false;
  };

  const onPointerDown = (ev) => {
    if (updateFromPointer(ev)) {
      state.dragging = true;
      if (shell.canvas.setPointerCapture) {
        try {
          shell.canvas.setPointerCapture(ev.pointerId);
        } catch {
          // ignore
        }
      }
    }
  };
  const onPointerMove = (ev) => {
    if (!state.dragging) return;
    updateFromPointer(ev);
  };
  const onPointerUp = () => {
    state.dragging = false;
  };

  shell.canvas.addEventListener('pointerdown', onPointerDown);
  shell.canvas.addEventListener('pointermove', onPointerMove);
  shell.canvas.addEventListener('pointerup', onPointerUp);
  shell.canvas.addEventListener('pointercancel', onPointerUp);

  const unbindObservers = bindThemeAndResize(containerEl, redraw);
  redraw();

  return () => {
    tabBar.removeEventListener('click', onTabClick);
    shell.controlsEl.removeEventListener('click', onControlsClick);
    shell.controlsEl.removeEventListener('input', onInput);
    shell.canvas.removeEventListener('pointerdown', onPointerDown);
    shell.canvas.removeEventListener('pointermove', onPointerMove);
    shell.canvas.removeEventListener('pointerup', onPointerUp);
    shell.canvas.removeEventListener('pointercancel', onPointerUp);
    unbindObservers();
  };
}

// ============================================================================
// LAB 2 MOUNT: complex_residue
// ============================================================================

const FORMULA_RESIDUE =
  '\\oint_{\\gamma} f(z)\\,\\mathrm{d}z = 2\\pi i \\sum_{z_k \\in \\operatorname{int}(\\gamma)} \\operatorname{Res}(f, z_k)';
const HINT_RESIDUE =
  '在复平面直接拖拽圆形围道 γ（拖圆心平移、拖圆周改半径）或调节滑块，实时核对圈内极点解析留数和 2πi·ΣRes 与高精度围道数值积分（误差 < 10⁻⁴）。';
const HINT_CONFORMAL =
  '左栏为 z 平面正交网格或偏心圆，右栏为 w = f(z) 的共形像；交点处切线夹角严格保持 90°。在 Joukowsky 模式下拖动圆心偏置 (μₓ, μᵧ) 可实时调节机翼厚度与弯度。';

export function mountComplexResidueLab(containerEl) {
  ensureLocalStyles();

  const shell = createLabShell(containerEl, {
    title: '复分析实验室 · 留数围道积分与共形映射',
    badge: '复变 / 留数 & 保角变换',
    formula: FORMULA_RESIDUE,
    hint: HINT_RESIDUE,
    stageClass: 'af-sb-stage--lab af-ana-stage',
    dragTip: '可拖拽围道圆心或边界',
  });

  const tabBar = document.createElement('div');
  tabBar.className = 'af-sb-tabs';
  tabBar.innerHTML = `
    <button type="button" class="af-sb-tab is-active" data-mode="residue">留数围道积分</button>
    <button type="button" class="af-sb-tab" data-mode="conformal">共形映射 & Joukowsky 机翼</button>
  `;
  const badgeEl = shell.headEl.querySelector('.af-sb-badge');
  shell.headEl.insertBefore(tabBar, badgeEl);

  const initPreset = RESIDUE_PRESETS[0];
  const state = {
    mode: 'residue',
    // Mode A
    presetId: initPreset.id,
    cx: initPreset.defaultC.re,
    cy: initPreset.defaultC.im,
    r: initPreset.defaultR,
    // Mode B
    mapId: 'joukowsky',
    mux: -0.14,
    muy: 0.14,
    refX: 0.8,
    refY: 0.6,
    // Drag
    planeBox: null,
    dragMode: null, // 'move' | 'resize'
  };

  shell.controlsEl.innerHTML = `
    <div class="af-ana-ctrl-group" data-group="residue">
      <div class="af-sb-presets">
        ${RESIDUE_PRESETS.map(
          (p, i) =>
            `<button type="button" class="af-sb-btn${i === 0 ? ' is-active' : ''}" data-res-preset="${p.id}">${p.label}</button>`
        ).join('')}
      </div>
      <div class="af-sb-ctrl">
        <label>圆心 x<sub>c</sub></label>
        <input type="range" data-k="cx" min="-2.0" max="2.0" step="0.05" value="${state.cx}">
        <span class="af-sb-val" data-v="cx">${state.cx.toFixed(2)}</span>
      </div>
      <div class="af-sb-ctrl">
        <label>圆心 y<sub>c</sub></label>
        <input type="range" data-k="cy" min="-2.0" max="2.0" step="0.05" value="${state.cy}">
        <span class="af-sb-val" data-v="cy">${state.cy.toFixed(2)}</span>
      </div>
      <div class="af-sb-ctrl">
        <label>半径 R</label>
        <input type="range" data-k="r" min="0.30" max="2.20" step="0.05" value="${state.r}">
        <span class="af-sb-val" data-v="r">${state.r.toFixed(2)}</span>
      </div>
    </div>
    <div class="af-ana-ctrl-group" data-group="conformal" hidden>
      <div class="af-sb-presets">
        ${CONFORMAL_MAPS.map(
          (m) =>
            `<button type="button" class="af-sb-btn${m.id === state.mapId ? ' is-active' : ''}" data-conf-map="${m.id}">${m.label}</button>`
        ).join('')}
      </div>
      <div class="af-sb-ctrl" data-jouk-ctrl>
        <label>厚度偏置 μ<sub>x</sub></label>
        <input type="range" data-k="mux" min="-0.35" max="-0.02" step="0.01" value="${state.mux}">
        <span class="af-sb-val" data-v="mux">${state.mux.toFixed(2)}</span>
      </div>
      <div class="af-sb-ctrl" data-jouk-ctrl>
        <label>弯度偏置 μ<sub>y</sub></label>
        <input type="range" data-k="muy" min="-0.28" max="0.28" step="0.01" value="${state.muy}">
        <span class="af-sb-val" data-v="muy">${state.muy.toFixed(2)}</span>
      </div>
      <div class="af-sb-ctrl" data-grid-ctrl hidden>
        <label>检验点 Re(z₀)</label>
        <input type="range" data-k="refX" min="-1.2" max="1.2" step="0.05" value="${state.refX}">
        <span class="af-sb-val" data-v="refX">${state.refX.toFixed(2)}</span>
      </div>
      <div class="af-sb-ctrl" data-grid-ctrl hidden>
        <label>检验点 Im(z₀)</label>
        <input type="range" data-k="refY" min="-1.2" max="1.2" step="0.05" value="${state.refY}">
        <span class="af-sb-val" data-v="refY">${state.refY.toFixed(2)}</span>
      </div>
    </div>
  `;

  const resGroup = shell.controlsEl.querySelector('[data-group="residue"]');
  const confGroup = shell.controlsEl.querySelector('[data-group="conformal"]');
  const joukCtrls = shell.controlsEl.querySelectorAll('[data-jouk-ctrl]');
  const gridCtrls = shell.controlsEl.querySelectorAll('[data-grid-ctrl]');

  const setVal = (k, txt) => {
    const el = shell.controlsEl.querySelector(`[data-v="${k}"]`);
    if (el) el.textContent = txt;
  };
  const setSlider = (k, val) => {
    const el = shell.controlsEl.querySelector(`input[data-k="${k}"]`);
    if (el) el.value = String(val);
    setVal(k, Number(val).toFixed(2));
  };

  function drawResidueMode(ctx, width, height, pal) {
    const res = verifyResidueTheorem(state.presetId, state.cx, state.cy, state.r, 512);
    const sideBySide = width >= 520;
    const compact = width < 440;
    const pad = compact ? 10 : 14;
    const headerH = 34;

    const leftRect = sideBySide
      ? { x: pad, y: pad + headerH, w: Math.round(width * 0.57) - pad * 1.5, h: height - pad * 2 - headerH }
      : { x: pad, y: pad + headerH, w: width - pad * 2, h: Math.round(height * 0.57) - pad - headerH };

    const rightRect = sideBySide
      ? {
          x: Math.round(width * 0.59) + pad * 0.5,
          y: pad + headerH,
          w: width - Math.round(width * 0.59) - pad * 1.5,
          h: height - pad * 2 - headerH,
        }
      : {
          x: pad,
          y: Math.round(height * 0.60) + headerH,
          w: width - pad * 2,
          h: height - Math.round(height * 0.60) - pad - headerH,
        };

    // Keep aspect ratio 1:1 on complex plane
    const halfY = 2.4;
    const halfX = halfY * (leftRect.w / Math.max(1, leftRect.h));
    const mapX = (u) => leftRect.x + ((u + halfX) / (2 * halfX)) * leftRect.w;
    const mapY = (v) => leftRect.y + leftRect.h - ((v + halfY) / (2 * halfY)) * leftRect.h;
    const scalePx = leftRect.h / (2 * halfY);

    state.planeBox = { rect: leftRect, halfX, halfY, mapX, mapY, scalePx };

    drawPanelHeader(
      ctx,
      leftRect.x,
      leftRect.y - headerH + 2,
      `复平面 ℂ · 相位矢量场与围道 γ`,
      `圈内极点数: ${res.enclosedPoles.length}${res.onBoundary ? ' (接近极点!)' : ''}`,
      pal,
      compact
    );

    drawAxes2D(ctx, leftRect, -halfX, halfX, -halfY, halfY, pal, 'Re(z)', 'Im(z)');

    ctx.save();
    ctx.beginPath();
    ctx.rect(leftRect.x, leftRect.y, leftRect.w, leftRect.h);
    ctx.clip();

    // Clean phase-colored vector field (Pólya-style normalized direction arrows)
    const step = compact ? 0.55 : 0.45;
    for (let gx = -Math.floor(halfX / step) * step; gx <= halfX; gx += step) {
      for (let gy = -Math.floor(halfY / step) * step; gy <= halfY; gy += step) {
        const fz = res.preset.eval({ re: gx, im: gy });
        const mag = cAbs(fz);
        if (!Number.isFinite(mag) || mag < 1e-6 || mag > 30) continue;
        const ang = cArg(fz);
        const hue = (((ang * 180) / Math.PI) + 360) % 360;
        const len = Math.min(10, 4.5 + 2.2 * Math.log1p(mag));
        const px = mapX(gx);
        const py = mapY(gy);
        const dx = Math.cos(ang) * len;
        const dy = -Math.sin(ang) * len;

        ctx.strokeStyle = pal.isDark
          ? `hsla(${hue.toFixed(0)}, 75%, 68%, 0.48)`
          : `hsla(${hue.toFixed(0)}, 72%, 42%, 0.45)`;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(px - dx * 0.45, py - dy * 0.45);
        ctx.lineTo(px + dx * 0.55, py + dy * 0.55);
        ctx.stroke();
      }
    }

    // Contour circle γ
    const pcx = mapX(state.cx);
    const pcy = mapY(state.cy);
    const pr = state.r * scalePx;

    ctx.fillStyle = pal.accentSoft;
    ctx.beginPath();
    ctx.arc(pcx, pcy, pr, 0, TWO_PI);
    ctx.fill();

    ctx.strokeStyle = res.onBoundary ? pal.amber : pal.accent;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(pcx, pcy, pr, 0, TWO_PI);
    ctx.stroke();

    // CCW orientation arrows on contour
    for (let k = 0; k < 4; k++) {
      const th = (k * Math.PI) / 2 + Math.PI / 4;
      const ax = pcx + pr * Math.cos(th);
      const ay = pcy - pr * Math.sin(th);
      // Tangent CCW in screen coords: (-sin th, -cos th)
      const tx = -Math.sin(th);
      const ty = -Math.cos(th);
      ctx.fillStyle = res.onBoundary ? pal.amber : pal.accent;
      ctx.beginPath();
      ctx.moveTo(ax + tx * 5, ay + ty * 5);
      ctx.lineTo(ax - tx * 4 - ty * 3.5, ay - ty * 4 + tx * 3.5);
      ctx.lineTo(ax - tx * 4 + ty * 3.5, ay - ty * 4 - tx * 3.5);
      ctx.closePath();
      ctx.fill();
    }

    // Center handle
    ctx.fillStyle = pal.accent;
    ctx.beginPath();
    ctx.arc(pcx, pcy, 3.5, 0, TWO_PI);
    ctx.fill();

    // Poles
    for (const pole of res.preset.poles) {
      const px = mapX(pole.z.re);
      const py = mapY(pole.z.im);
      const inside = res.enclosedPoles.includes(pole);

      if (inside) {
        ctx.fillStyle = pal.crimsonSoft;
        ctx.beginPath();
        ctx.arc(px, py, 11, 0, TWO_PI);
        ctx.fill();
      }

      ctx.strokeStyle = inside ? pal.crimson : pal.ink2;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(px - 5, py - 5);
      ctx.lineTo(px + 5, py + 5);
      ctx.moveTo(px + 5, py - 5);
      ctx.lineTo(px - 5, py + 5);
      ctx.stroke();

      ctx.font = `700 10px ${FONT_MONO}`;
      ctx.fillStyle = inside ? pal.crimson : pal.ink2;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillText(`z=${pole.label}`, px + 8, py - 2);
    }
    ctx.restore();

    // Right panel: Numerical vs Analytic Residue comparison card
    drawPanelHeader(
      ctx,
      rightRect.x,
      rightRect.y - headerH + 2,
      '留数定理实时核验',
      '解析 2πi·ΣRes vs 数值 ∮ f(z)dz',
      pal,
      compact
    );

    ctx.save();
    ctx.fillStyle = pal.bgSubtle;
    ctx.fillRect(rightRect.x, rightRect.y, rightRect.w, rightRect.h);
    ctx.strokeStyle = pal.grid;
    ctx.strokeRect(rightRect.x + 0.5, rightRect.y + 0.5, rightRect.w - 1, rightRect.h - 1);

    const ix = rightRect.x + 12;
    let iy = rightRect.y + 14;
    const lineH = compact ? 18 : 21;

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = `700 ${compact ? 10 : 11}px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink2;
    ctx.fillText('圈内极点与留数：', ix, iy);
    iy += lineH;

    if (res.enclosedPoles.length === 0) {
      ctx.font = `600 ${compact ? 10 : 11}px ${FONT_MONO}`;
      ctx.fillStyle = pal.emerald;
      ctx.fillText('无极点 → 柯西积分定理 = 0', ix, iy);
      iy += lineH;
    } else {
      for (const p of res.enclosedPoles) {
        ctx.font = `600 ${compact ? 9.5 : 10.5}px ${FONT_MONO}`;
        ctx.fillStyle = pal.crimson;
        ctx.fillText(`z=${p.label}: Res = ${fmtComplex(p.res.re, p.res.im, 3)}`, ix, iy);
        iy += lineH - 2;
      }
    }

    iy += 6;
    ctx.strokeStyle = pal.grid;
    ctx.beginPath();
    ctx.moveTo(ix, iy);
    ctx.lineTo(rightRect.x + rightRect.w - 12, iy);
    ctx.stroke();
    iy += 10;

    ctx.font = `700 ${compact ? 10 : 10.5}px ${FONT_SANS}`;
    ctx.fillStyle = pal.accent;
    ctx.fillText('解析留数和 2πi·ΣRes：', ix, iy);
    iy += lineH - 3;
    ctx.font = `700 ${compact ? 10 : 11}px ${FONT_MONO}`;
    ctx.fillStyle = pal.ink;
    ctx.fillText(fmtComplex(res.analytic.re, res.analytic.im, 4), ix, iy);
    iy += lineH + 2;

    ctx.font = `700 ${compact ? 10 : 10.5}px ${FONT_SANS}`;
    ctx.fillStyle = pal.emerald;
    ctx.fillText('数值围道积分 ∮ f(z)dz：', ix, iy);
    iy += lineH - 3;
    ctx.font = `700 ${compact ? 10 : 11}px ${FONT_MONO}`;
    ctx.fillStyle = pal.ink;
    ctx.fillText(fmtComplex(res.numerical.re, res.numerical.im, 4), ix, iy);
    iy += lineH + 4;

    const ok = !res.onBoundary && res.absError < 1e-4;
    ctx.font = `700 ${compact ? 9.5 : 10.5}px ${FONT_MONO}`;
    ctx.fillStyle = ok ? pal.emerald : pal.amber;
    ctx.fillText(
      res.onBoundary
        ? '⚠ 围道紧贴极点，请微调半径'
        : `|Δ| = ${fmtSci(res.absError)}  ${ok ? '✓ 吻合' : ''}`,
      ix,
      iy
    );
    ctx.restore();

    shell.metricsEl.innerHTML = `
      <span class="af-sb-metric af-sb-metric--accent">解析 2πiΣRes<strong>${fmtComplex(res.analytic.re, res.analytic.im, 3)}</strong></span>
      <span class="af-sb-metric af-sb-metric--emerald">数值 ∮f(z)dz<strong>${fmtComplex(res.numerical.re, res.numerical.im, 3)}</strong></span>
      <span class="af-sb-metric">实部误差<strong>${fmtSci(res.reError)}</strong></span>
      <span class="af-sb-metric">虚部误差<strong>${fmtSci(res.imError)}</strong></span>
    `;
  }

  function drawConformalMode(ctx, width, height, pal) {
    const sideBySide = width >= 520;
    const compact = width < 440;
    const pad = compact ? 10 : 14;
    const headerH = 34;

    const leftRect = sideBySide
      ? { x: pad, y: pad + headerH, w: Math.round(width * 0.49) - pad * 1.5, h: height - pad * 2 - headerH }
      : { x: pad, y: pad + headerH, w: width - pad * 2, h: Math.round(height * 0.47) - pad - headerH };

    const rightRect = sideBySide
      ? {
          x: Math.round(width * 0.51) + pad * 0.5,
          y: pad + headerH,
          w: width - Math.round(width * 0.51) - pad * 1.5,
          h: height - pad * 2 - headerH,
        }
      : {
          x: pad,
          y: Math.round(height * 0.51) + headerH,
          w: width - pad * 2,
          h: height - Math.round(height * 0.51) - pad - headerH,
        };

    const isJouk = state.mapId === 'joukowsky';
    const zHalfY = isJouk ? 2.1 : 1.7;
    const zHalfX = zHalfY * (leftRect.w / Math.max(1, leftRect.h));
    const wHalfY = isJouk ? 2.8 : state.mapId === 'exp' ? 3.8 : 3.2;
    const wHalfX = wHalfY * (rightRect.w / Math.max(1, rightRect.h));

    const refZ = isJouk
      ? (() => {
          const R = Math.hypot(1 - state.mux, -state.muy);
          const ang = Math.PI * 0.35;
          return { re: state.mux + R * 1.25 * Math.cos(ang), im: state.muy + R * 1.25 * Math.sin(ang) };
        })()
      : { re: state.refX, im: state.refY };

    const angleCheck = checkConformalAngle(state.mapId, refZ);

    drawPanelHeader(
      ctx,
      leftRect.x,
      leftRect.y - headerH + 2,
      isJouk ? 'z 平面 · 偏心圆与正交极网' : 'z 平面 · 正交笛卡尔网格',
      isJouk ? `μ=(${state.mux.toFixed(2)}, ${state.muy.toFixed(2)})` : `检验点 z₀=${fmtComplex(refZ.re, refZ.im, 2)}`,
      pal,
      compact
    );
    drawPanelHeader(
      ctx,
      rightRect.x,
      rightRect.y - headerH + 2,
      isJouk ? 'w = z + 1/z · Joukowsky 机翼' : `w 平面 · ${CONFORMAL_MAPS.find((m) => m.id === state.mapId).label} 共形像`,
      `交点局部夹角: ${Number.isFinite(angleCheck.angleDeg) ? angleCheck.angleDeg.toFixed(2) + '°' : '奇点'}`,
      pal,
      compact
    );

    const zMap = drawAxes2D(ctx, leftRect, -zHalfX, zHalfX, -zHalfY, zHalfY, pal, 'Re(z)', 'Im(z)');
    const wMap = drawAxes2D(ctx, rightRect, -wHalfX, wHalfX, -wHalfY, wHalfY, pal, 'Re(w)', 'Im(w)');

    const strokePolyline = (targetRect, map, pts, color, lw = 1.5, close = false, fill = null) => {
      ctx.save();
      ctx.beginPath();
      ctx.rect(targetRect.x, targetRect.y, targetRect.w, targetRect.h);
      ctx.clip();
      ctx.beginPath();
      let started = false;
      for (const p of pts) {
        if (!Number.isFinite(p.re) || !Number.isFinite(p.im)) {
          started = false;
          continue;
        }
        const px = map.mapX(p.re);
        const py = map.mapY(p.im);
        if (!started) {
          ctx.moveTo(px, py);
          started = true;
        } else {
          ctx.lineTo(px, py);
        }
      }
      if (close) ctx.closePath();
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = lw;
      ctx.stroke();
      ctx.restore();
    };

    if (isJouk) {
      const air = joukowskyAirfoilPoints(state.mux, state.muy, 180);

      // Reference unit circle on z-plane
      const unitPts = [];
      for (let i = 0; i <= 90; i++) {
        const th = (i / 90) * TWO_PI;
        unitPts.push({ re: Math.cos(th), im: Math.sin(th) });
      }
      ctx.save();
      ctx.setLineDash([4, 3]);
      strokePolyline(leftRect, zMap, unitPts, pal.ink3, 1.0, true);
      ctx.restore();

      // Concentric outer circles & radial rays around eccentric circle
      for (const mult of [1.25, 1.55]) {
        const cPts = [];
        const wPts = [];
        for (let i = 0; i <= 120; i++) {
          const th = (i / 120) * TWO_PI;
          const z = { re: state.mux + air.radius * mult * Math.cos(th), im: state.muy + air.radius * mult * Math.sin(th) };
          cPts.push(z);
          wPts.push(conformalMap('joukowsky', z));
        }
        strokePolyline(leftRect, zMap, cPts, pal.emeraldSoft.replace(/0\.\d+\)/, '0.65)'), 1.1, true);
        strokePolyline(rightRect, wMap, wPts, pal.emeraldSoft.replace(/0\.\d+\)/, '0.65)'), 1.1, true);
      }
      for (let k = 0; k < 8; k++) {
        const th = (k / 8) * TWO_PI;
        const zRay = [];
        const wRay = [];
        for (let s = 0; s <= 24; s++) {
          const rr = air.radius * (1 + (s / 24) * 0.75);
          const z = { re: state.mux + rr * Math.cos(th), im: state.muy + rr * Math.sin(th) };
          zRay.push(z);
          wRay.push(conformalMap('joukowsky', z));
        }
        strokePolyline(leftRect, zMap, zRay, pal.accentSoft.replace(/0\.\d+\)/, '0.55)'), 1.0);
        strokePolyline(rightRect, wMap, wRay, pal.accentSoft.replace(/0\.\d+\)/, '0.55)'), 1.0);
      }

      // Main eccentric circle & Joukowsky airfoil
      strokePolyline(leftRect, zMap, air.circle, pal.accent, 2.2, true, pal.accentSoft);
      strokePolyline(rightRect, wMap, air.airfoil, pal.accent, 2.4, true, pal.accentSoft);

      // Mark center μ and critical point z=1 -> w=2
      ctx.fillStyle = pal.crimson;
      ctx.beginPath();
      ctx.arc(zMap.mapX(state.mux), zMap.mapY(state.muy), 3.5, 0, TWO_PI);
      ctx.fill();
      ctx.fillStyle = pal.amber;
      ctx.beginPath();
      ctx.arc(zMap.mapX(1), zMap.mapY(0), 3.8, 0, TWO_PI);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(wMap.mapX(2), wMap.mapY(0), 3.8, 0, TWO_PI);
      ctx.fill();
    } else {
      // Orthogonal Cartesian grid mapped by z^2 or e^z
      const vals = [-1.2, -0.8, -0.4, 0, 0.4, 0.8, 1.2];
      for (const c of vals) {
        const zVert = [];
        const wVert = [];
        const zHoriz = [];
        const wHoriz = [];
        for (let i = 0; i <= 64; i++) {
          const t = -1.35 + (i / 64) * 2.7;
          const zv = { re: c, im: t };
          zVert.push(zv);
          wVert.push(conformalMap(state.mapId, zv));
          const zh = { re: t, im: c };
          zHoriz.push(zh);
          wHoriz.push(conformalMap(state.mapId, zh));
        }
        strokePolyline(leftRect, zMap, zVert, pal.accent, 1.3);
        strokePolyline(rightRect, wMap, wVert, pal.accent, 1.45);
        strokePolyline(leftRect, zMap, zHoriz, pal.emerald, 1.3);
        strokePolyline(rightRect, wMap, wHoriz, pal.emerald, 1.45);
      }
    }

    // Highlight orthogonal intersection & 90° angle preservation at refZ -> w0
    const drawAngleMarker = (targetRect, map, pt, u, v) => {
      ctx.save();
      ctx.beginPath();
      ctx.rect(targetRect.x, targetRect.y, targetRect.w, targetRect.h);
      ctx.clip();
      const px = map.mapX(pt.re);
      const py = map.mapY(pt.im);
      const len = 18;
      // Screen coords invert y
      const ux = u.re * len;
      const uy = -u.im * len;
      const vx = v.re * len;
      const vy = -v.im * len;

      ctx.strokeStyle = pal.amber;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + ux, py + uy);
      ctx.moveTo(px, py);
      ctx.lineTo(px + vx, py + vy);
      ctx.stroke();

      // Right-angle square symbol
      const sq = 0.45;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(px + ux * sq, py + uy * sq);
      ctx.lineTo(px + (ux + vx) * sq, py + (uy + vy) * sq);
      ctx.lineTo(px + vx * sq, py + vy * sq);
      ctx.stroke();

      ctx.fillStyle = pal.crimson;
      ctx.beginPath();
      ctx.arc(px, py, 4, 0, TWO_PI);
      ctx.fill();
      ctx.restore();
    };

    drawAngleMarker(leftRect, zMap, refZ, { re: 1, im: 0 }, { re: 0, im: 1 });
    if (Number.isFinite(angleCheck.angleDeg)) {
      drawAngleMarker(rightRect, wMap, angleCheck.w0, angleCheck.u, angleCheck.v);
    }

    const df = conformalDerivative(state.mapId, refZ);
    shell.metricsEl.innerHTML = `
      <span class="af-sb-metric af-sb-metric--accent">检验点 z₀<strong>${fmtComplex(refZ.re, refZ.im, 2)}</strong></span>
      <span class="af-sb-metric af-sb-metric--emerald">像点 w₀=f(z₀)<strong>${fmtComplex(angleCheck.w0.re, angleCheck.w0.im, 2)}</strong></span>
      <span class="af-sb-metric af-sb-metric--amber">局部伸缩 |f'(z₀)|<strong>${fmt(cAbs(df), 3)}</strong></span>
      <span class="af-sb-metric af-sb-metric--crimson">像交角<strong>${Number.isFinite(angleCheck.angleDeg) ? angleCheck.angleDeg.toFixed(2) + '°' : '奇点'}</strong></span>
    `;
  }

  function redraw() {
    const { ctx, width, height } = setupCanvasContext(shell.canvas);
    const pal = readThemePalette();
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, width, height);

    if (state.mode === 'residue') {
      drawResidueMode(ctx, width, height, pal);
    } else {
      drawConformalMode(ctx, width, height, pal);
    }
  }

  const syncConfControls = () => {
    const isJouk = state.mapId === 'joukowsky';
    joukCtrls.forEach((el) => (el.hidden = !isJouk));
    gridCtrls.forEach((el) => (el.hidden = isJouk));
    const mapSpec = CONFORMAL_MAPS.find((m) => m.id === state.mapId);
    if (state.mode === 'conformal' && mapSpec) shell.setFormula(mapSpec.tex);
  };

  const onTabClick = (ev) => {
    const btn = ev.target.closest('.af-sb-tab');
    if (!btn) return;
    const mode = btn.dataset.mode;
    if (!mode || mode === state.mode) return;
    state.mode = mode;
    tabBar.querySelectorAll('.af-sb-tab').forEach((b) => b.classList.toggle('is-active', b.dataset.mode === mode));
    resGroup.hidden = mode !== 'residue';
    confGroup.hidden = mode !== 'conformal';
    if (shell.dragTipEl) shell.dragTipEl.style.display = mode === 'residue' ? '' : 'none';
    if (mode === 'residue') {
      shell.setFormula(FORMULA_RESIDUE);
      shell.setHint(HINT_RESIDUE);
    } else {
      syncConfControls();
      shell.setHint(HINT_CONFORMAL);
    }
    redraw();
  };
  tabBar.addEventListener('click', onTabClick);

  const onControlsClick = (ev) => {
    const resBtn = ev.target.closest('[data-res-preset]');
    if (resBtn) {
      state.presetId = resBtn.dataset.resPreset;
      const p = getResiduePreset(state.presetId);
      state.cx = p.defaultC.re;
      state.cy = p.defaultC.im;
      state.r = p.defaultR;
      setSlider('cx', state.cx);
      setSlider('cy', state.cy);
      setSlider('r', state.r);
      shell.controlsEl.querySelectorAll('[data-res-preset]').forEach((b) => b.classList.toggle('is-active', b === resBtn));
      redraw();
      return;
    }
    const mapBtn = ev.target.closest('[data-conf-map]');
    if (mapBtn) {
      state.mapId = mapBtn.dataset.confMap;
      shell.controlsEl.querySelectorAll('[data-conf-map]').forEach((b) => b.classList.toggle('is-active', b === mapBtn));
      syncConfControls();
      redraw();
    }
  };
  shell.controlsEl.addEventListener('click', onControlsClick);

  const onInput = (ev) => {
    const k = ev.target?.dataset?.k;
    if (!k) return;
    const val = Number(ev.target.value);
    state[k] = val;
    setVal(k, val.toFixed(2));
    redraw();
  };
  shell.controlsEl.addEventListener('input', onInput);

  // Drag contour in Mode A
  const getPlaneCoords = (ev) => {
    const pb = state.planeBox;
    if (!pb || state.mode !== 'residue') return null;
    const rect = shell.canvas.getBoundingClientRect();
    const px = ev.clientX - rect.left;
    const py = ev.clientY - rect.top;
    if (px < pb.rect.x || px > pb.rect.x + pb.rect.w || py < pb.rect.y || py > pb.rect.y + pb.rect.h) return null;
    const re = -pb.halfX + ((px - pb.rect.x) / pb.rect.w) * (2 * pb.halfX);
    const im = pb.halfY - ((py - pb.rect.y) / pb.rect.h) * (2 * pb.halfY);
    return { re, im };
  };

  const onPointerDown = (ev) => {
    const pt = getPlaneCoords(ev);
    if (!pt) return;
    const dist = Math.hypot(pt.re - state.cx, pt.im - state.cy);
    if (Math.abs(dist - state.r) < 0.25) {
      state.dragMode = 'resize';
    } else if (dist <= state.r + 0.35) {
      state.dragMode = 'move';
    } else {
      state.cx = clamp(pt.re, -2, 2);
      state.cy = clamp(pt.im, -2, 2);
      setSlider('cx', state.cx);
      setSlider('cy', state.cy);
      state.dragMode = 'move';
      redraw();
    }
    if (state.dragMode && shell.canvas.setPointerCapture) {
      try {
        shell.canvas.setPointerCapture(ev.pointerId);
      } catch {
        // ignore
      }
    }
  };

  const onPointerMove = (ev) => {
    if (!state.dragMode) return;
    const pt = getPlaneCoords(ev);
    if (!pt) return;
    if (state.dragMode === 'move') {
      state.cx = clamp(pt.re, -2, 2);
      state.cy = clamp(pt.im, -2, 2);
      setSlider('cx', state.cx);
      setSlider('cy', state.cy);
    } else if (state.dragMode === 'resize') {
      state.r = clamp(Math.hypot(pt.re - state.cx, pt.im - state.cy), 0.3, 2.2);
      setSlider('r', state.r);
    }
    redraw();
  };

  const onPointerUp = () => {
    state.dragMode = null;
  };

  shell.canvas.addEventListener('pointerdown', onPointerDown);
  shell.canvas.addEventListener('pointermove', onPointerMove);
  shell.canvas.addEventListener('pointerup', onPointerUp);
  shell.canvas.addEventListener('pointercancel', onPointerUp);

  const unbindObservers = bindThemeAndResize(containerEl, redraw);
  redraw();

  return () => {
    tabBar.removeEventListener('click', onTabClick);
    shell.controlsEl.removeEventListener('click', onControlsClick);
    shell.controlsEl.removeEventListener('input', onInput);
    shell.canvas.removeEventListener('pointerdown', onPointerDown);
    shell.canvas.removeEventListener('pointermove', onPointerMove);
    shell.canvas.removeEventListener('pointerup', onPointerUp);
    shell.canvas.removeEventListener('pointercancel', onPointerUp);
    unbindObservers();
  };
}

// ============================================================================
// LAB 3 MOUNT: hilbert_projection
// ============================================================================

const FORMULA_LEGENDRE =
  'f_N(x)=\\sum_{k=0}^{N} c_k \\hat{P}_k(x),\\quad \\|f\\|_2^2 = \\sum_{k=0}^{N} c_k^2 + \\|f - f_N\\|_2^2';
const FORMULA_BANACH =
  'x_{k+1}=T(x_k),\\quad d(x_k, x^*) \\le \\frac{q^k}{1-q}\\,d(x_1, x_0)\\quad (q < 1)';
const HINT_LEGENDRE =
  '切换目标函数并拖动勒让德正交投影阶数 N：左栏展示最佳 L² 逼近 f_N(x)（方波处可见吉布斯过冲），右栏绘制帕塞瓦尔谱能量 c_k² 并实时验证能量守恒。';
const HINT_BANACH =
  '调节压缩因子 α（或 λ）与初值 x₀：当 q < 1 时蜘蛛网螺旋收缩至唯一不动点 x*，右栏对数误差严格位于巴拿赫理论上界之下；当 q ≥ 1 时失去压缩性并出现振荡失稳。';

export function mountHilbertProjectionLab(containerEl) {
  ensureLocalStyles();

  const shell = createLabShell(containerEl, {
    title: '泛函分析实验室 · 希尔伯特正交投影与压缩不动点',
    badge: '泛函 / L² 投影 & 压缩映射',
    formula: FORMULA_LEGENDRE,
    hint: HINT_LEGENDRE,
    stageClass: 'af-sb-stage--lab af-ana-stage',
  });

  const tabBar = document.createElement('div');
  tabBar.className = 'af-sb-tabs';
  tabBar.innerHTML = `
    <button type="button" class="af-sb-tab is-active" data-mode="legendre">L² 勒让德正交投影</button>
    <button type="button" class="af-sb-tab" data-mode="banach">巴拿赫压缩不动点</button>
  `;
  const badgeEl = shell.headEl.querySelector('.af-sb-badge');
  shell.headEl.insertBefore(tabBar, badgeEl);

  const state = {
    mode: 'legendre',
    // Mode A
    targetId: 'step',
    N: 5,
    // Mode B
    mapId: 'cos',
    param: 0.65,
    x0: 0.05,
    steps: 18,
  };

  shell.controlsEl.innerHTML = `
    <div class="af-ana-ctrl-group" data-group="legendre">
      <div class="af-sb-presets">
        ${HILBERT_TARGETS.map(
          (t, i) =>
            `<button type="button" class="af-sb-btn${i === 0 ? ' is-active' : ''}" data-hilb-target="${t.id}">${t.label}</button>`
        ).join('')}
      </div>
      <div class="af-sb-ctrl">
        <label>投影阶数 N</label>
        <input type="range" data-k="N" min="0" max="12" step="1" value="${state.N}">
        <span class="af-sb-val" data-v="N">${state.N}</span>
      </div>
    </div>
    <div class="af-ana-ctrl-group" data-group="banach" hidden>
      <div class="af-sb-presets">
        ${BANACH_MAPS.map(
          (m, i) =>
            `<button type="button" class="af-sb-btn${i === 0 ? ' is-active' : ''}" data-banach-map="${m.id}">${m.label}</button>`
        ).join('')}
      </div>
      <div class="af-sb-ctrl">
        <label data-param-label>压缩因子 α</label>
        <input type="range" data-k="param" min="0.15" max="1.45" step="0.05" value="${state.param}">
        <span class="af-sb-val" data-v="param">${state.param.toFixed(2)}</span>
      </div>
      <div class="af-sb-ctrl">
        <label>初值 x₀</label>
        <input type="range" data-k="x0" min="-0.40" max="1.80" step="0.05" value="${state.x0}">
        <span class="af-sb-val" data-v="x0">${state.x0.toFixed(2)}</span>
      </div>
      <div class="af-sb-ctrl">
        <label>迭代步数 K</label>
        <input type="range" data-k="steps" min="6" max="30" step="1" value="${state.steps}">
        <span class="af-sb-val" data-v="steps">${state.steps}</span>
      </div>
    </div>
  `;

  const legGroup = shell.controlsEl.querySelector('[data-group="legendre"]');
  const banGroup = shell.controlsEl.querySelector('[data-group="banach"]');
  const paramSlider = shell.controlsEl.querySelector('input[data-k="param"]');
  const x0Slider = shell.controlsEl.querySelector('input[data-k="x0"]');
  const paramLabelEl = shell.controlsEl.querySelector('[data-param-label]');

  const setVal = (k, txt) => {
    const el = shell.controlsEl.querySelector(`[data-v="${k}"]`);
    if (el) el.textContent = txt;
  };

  function drawLegendreMode(ctx, width, height, pal) {
    const proj = projectLegendreL2(state.targetId, state.N, 32);
    const sideBySide = width >= 520;
    const compact = width < 440;
    const pad = compact ? 10 : 14;
    const headerH = 34;

    const leftRect = sideBySide
      ? { x: pad, y: pad + headerH, w: Math.round(width * 0.53) - pad * 1.5, h: height - pad * 2 - headerH }
      : { x: pad, y: pad + headerH, w: width - pad * 2, h: Math.round(height * 0.50) - pad - headerH };

    const rightRect = sideBySide
      ? {
          x: Math.round(width * 0.55) + pad * 0.5,
          y: pad + headerH,
          w: width - Math.round(width * 0.55) - pad * 1.5,
          h: height - pad * 2 - headerH,
        }
      : {
          x: pad,
          y: Math.round(height * 0.53) + headerH,
          w: width - pad * 2,
          h: height - Math.round(height * 0.53) - pad - headerH,
        };

    const [yMin, yMax] = proj.spec.yRange;

    drawPanelHeader(
      ctx,
      leftRect.x,
      leftRect.y - headerH + 2,
      `L²([-1,1]) 正交投影 f_${state.N}(x)`,
      `残差能量 ‖f−f_N‖₂² = ${fmt(proj.residualSq, 4)}`,
      pal,
      compact
    );

    const mapL = drawAxes2D(ctx, leftRect, -1.05, 1.05, yMin, yMax, pal, 'x', 'y');

    // Shade residual between f and f_N
    ctx.save();
    ctx.beginPath();
    ctx.rect(leftRect.x, leftRect.y, leftRect.w, leftRect.h);
    ctx.clip();
    const samples = 140;
    ctx.fillStyle = pal.amberSoft;
    ctx.beginPath();
    for (let i = 0; i <= samples; i++) {
      const x = -1 + (2 * i) / samples;
      const px = mapL.mapX(x);
      const py = mapL.mapY(proj.spec.fn(x));
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    for (let i = samples; i >= 0; i--) {
      const x = -1 + (2 * i) / samples;
      ctx.lineTo(mapL.mapX(x), mapL.mapY(proj.evalApprox(x)));
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    drawCurve(ctx, leftRect, mapL.mapX, mapL.mapY, -1, 1, proj.spec.fn, pal.accent, 2.0, true);
    drawCurve(ctx, leftRect, mapL.mapX, mapL.mapY, -1, 1, proj.evalApprox, pal.emerald, 2.3, false);

    // Right panel: Parseval spectral energy bars + energy conservation bar
    drawPanelHeader(
      ctx,
      rightRect.x,
      rightRect.y - headerH + 2,
      '帕塞瓦尔谱能量 c_k² (k = 0..12)',
      `Σc_k² / ‖f‖₂² = ${((proj.energyProjected / Math.max(1e-12, proj.normSqTotal)) * 100).toFixed(2)}%`,
      pal,
      compact
    );

    const barAreaH = Math.max(80, rightRect.h - 28);
    const barBox = { x: rightRect.x, y: rightRect.y, w: rightRect.w, h: barAreaH };
    const energies = proj.allCoeffs.slice(0, 13).map((c) => c * c);
    const maxE = Math.max(0.25, ...energies) * 1.15;
    const mapR = drawAxes2D(ctx, barBox, -0.6, 12.6, 0, maxE, pal, 'k', 'c_k²');

    ctx.save();
    ctx.beginPath();
    ctx.rect(barBox.x, barBox.y, barBox.w, barBox.h);
    ctx.clip();
    const bw = Math.max(5, (barBox.w / 13) * 0.62);
    const y0 = mapR.mapY(0);
    for (let k = 0; k <= 12; k++) {
      const cx = mapR.mapX(k);
      const cy = mapR.mapY(energies[k]);
      const included = k <= state.N;
      ctx.fillStyle = included ? pal.emerald : pal.ink3;
      ctx.globalAlpha = included ? 0.9 : 0.28;
      ctx.fillRect(cx - bw / 2, cy, bw, Math.max(1, y0 - cy));
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    // Stacked Parseval conservation bar below chart
    const stripY = rightRect.y + barAreaH + 8;
    const stripH = 14;
    const ratio = clamp(proj.energyProjected / Math.max(1e-12, proj.normSqTotal), 0, 1);
    ctx.save();
    ctx.fillStyle = pal.amberSoft;
    ctx.fillRect(rightRect.x, stripY, rightRect.w, stripH);
    ctx.fillStyle = pal.emerald;
    ctx.fillRect(rightRect.x, stripY, rightRect.w * ratio, stripH);
    ctx.strokeStyle = pal.grid;
    ctx.strokeRect(rightRect.x + 0.5, stripY + 0.5, rightRect.w - 1, stripH - 1);
    ctx.font = `700 9.5px ${FONT_MONO}`;
    ctx.fillStyle = pal.ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      `投影 ${(ratio * 100).toFixed(1)}% + 残差 ${((1 - ratio) * 100).toFixed(1)}% = 100%`,
      rightRect.x + rightRect.w / 2,
      stripY + stripH / 2
    );
    ctx.restore();

    shell.metricsEl.innerHTML = `
      <span class="af-sb-metric af-sb-metric--accent">‖f‖₂²<strong>${fmt(proj.normSqTotal, 5)}</strong></span>
      <span class="af-sb-metric af-sb-metric--emerald">Σc<sub>k</sub>²<strong>${fmt(proj.energyProjected, 5)}</strong></span>
      <span class="af-sb-metric af-sb-metric--amber">‖f−f<sub>N</sub>‖₂²<strong>${fmt(proj.residualSq, 5)}</strong></span>
      <span class="af-sb-metric">帕塞瓦尔误差<strong>${fmtSci(proj.parsevalError)}</strong></span>
    `;
  }

  function drawBanachMode(ctx, width, height, pal) {
    const res = banachFixedPointIterate(state.mapId, state.param, state.x0, state.steps);
    const sideBySide = width >= 520;
    const compact = width < 440;
    const pad = compact ? 10 : 14;
    const headerH = 34;

    const leftRect = sideBySide
      ? { x: pad, y: pad + headerH, w: Math.round(width * 0.49) - pad * 1.5, h: height - pad * 2 - headerH }
      : { x: pad, y: pad + headerH, w: width - pad * 2, h: Math.round(height * 0.50) - pad - headerH };

    const rightRect = sideBySide
      ? {
          x: Math.round(width * 0.51) + pad * 0.5,
          y: pad + headerH,
          w: width - Math.round(width * 0.51) - pad * 1.5,
          h: height - pad * 2 - headerH,
        }
      : {
          x: pad,
          y: Math.round(height * 0.53) + headerH,
          w: width - pad * 2,
          h: height - Math.round(height * 0.53) - pad - headerH,
        };

    const [dMin, dMax] = res.spec.domain;

    drawPanelHeader(
      ctx,
      leftRect.x,
      leftRect.y - headerH + 2,
      '蜘蛛网迭代图 (Cobweb Diagram)',
      `x*=${fmt(res.fixedPoint, 4)}  q=${fmt(res.q, 3)} ${res.isContraction ? '<1 收敛' : '≥1 失稳'}`,
      pal,
      compact
    );

    const mapL = drawAxes2D(ctx, leftRect, dMin, dMax, dMin, dMax, pal, 'x_k', 'x_{k+1}');

    // Diagonal y = x and map y = T(x)
    drawCurve(ctx, leftRect, mapL.mapX, mapL.mapY, dMin, dMax, (x) => x, pal.ink3, 1.3, true);
    drawCurve(ctx, leftRect, mapL.mapX, mapL.mapY, dMin, dMax, (x) => res.spec.fn(x, state.param), pal.accent, 2.2);

    // Cobweb trajectory
    ctx.save();
    ctx.beginPath();
    ctx.rect(leftRect.x, leftRect.y, leftRect.w, leftRect.h);
    ctx.clip();

    ctx.strokeStyle = res.isContraction ? pal.emerald : pal.crimson;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    const x0px = mapL.mapX(res.orbit[0]);
    const y0px = mapL.mapY(res.orbit[0]);
    ctx.moveTo(x0px, y0px);
    for (let k = 0; k < res.K; k++) {
      const xk = res.orbit[k];
      const xk1 = res.orbit[k + 1];
      ctx.lineTo(mapL.mapX(xk), mapL.mapY(xk1));
      ctx.lineTo(mapL.mapX(xk1), mapL.mapY(xk1));
    }
    ctx.stroke();

    // Start point & Fixed point
    ctx.fillStyle = pal.amber;
    ctx.beginPath();
    ctx.arc(x0px, y0px, 4, 0, TWO_PI);
    ctx.fill();

    ctx.fillStyle = pal.crimson;
    ctx.beginPath();
    ctx.arc(mapL.mapX(res.fixedPoint), mapL.mapY(res.fixedPoint), 4.5, 0, TWO_PI);
    ctx.fill();
    ctx.restore();

    // Right panel: ln|x_k - x*| vs theoretical upper bound ln(q^k |x_1-x_0|/(1-q))
    drawPanelHeader(
      ctx,
      rightRect.x,
      rightRect.y - headerH + 2,
      '对数收敛误差 ln|x_k − x*| 与理论上界',
      res.isContraction ? '实线: 实测误差 · 虚线: 巴拿赫上界' : 'q ≥ 1：不满足压缩条件，误差不衰减',
      pal,
      compact
    );

    let minY = -12;
    let maxY = 1.5;
    for (let k = 0; k <= res.K; k++) {
      minY = Math.min(minY, Math.max(-25, res.logErrors[k]));
      maxY = Math.max(maxY, res.logErrors[k]);
      if (Number.isFinite(res.logBounds[k])) {
        maxY = Math.max(maxY, res.logBounds[k]);
      }
    }
    minY = Math.max(-24, Math.floor(minY) - 1);
    maxY = Math.ceil(maxY) + 1;

    const mapR = drawAxes2D(ctx, rightRect, 0, res.K, minY, maxY, pal, '步数 k', 'ln(err)');

    ctx.save();
    ctx.beginPath();
    ctx.rect(rightRect.x, rightRect.y, rightRect.w, rightRect.h);
    ctx.clip();

    // Theoretical upper bound (dashed amber)
    if (res.isContraction) {
      ctx.strokeStyle = pal.amber;
      ctx.lineWidth = 1.8;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      for (let k = 0; k <= res.K; k++) {
        const px = mapR.mapX(k);
        const py = mapR.mapY(clamp(res.logBounds[k], minY, maxY));
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Actual log error (solid emerald/crimson)
    ctx.strokeStyle = res.isContraction ? pal.emerald : pal.crimson;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    for (let k = 0; k <= res.K; k++) {
      const px = mapR.mapX(k);
      const py = mapR.mapY(clamp(res.logErrors[k], minY, maxY));
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Dots
    ctx.fillStyle = res.isContraction ? pal.emerald : pal.crimson;
    for (let k = 0; k <= res.K; k += Math.max(1, Math.floor(res.K / 12))) {
      ctx.beginPath();
      ctx.arc(mapR.mapX(k), mapR.mapY(clamp(res.logErrors[k], minY, maxY)), 2.8, 0, TWO_PI);
      ctx.fill();
    }
    ctx.restore();

    shell.metricsEl.innerHTML = `
      <span class="af-sb-metric ${res.isContraction ? 'af-sb-metric--emerald' : 'af-sb-metric--crimson'}">压缩系数 q<strong>${fmt(res.q, 3)}</strong></span>
      <span class="af-sb-metric af-sb-metric--accent">不动点 x*<strong>${fmt(res.fixedPoint, 5)}</strong></span>
      <span class="af-sb-metric">末项 x<sub>${res.K}</sub><strong>${fmt(res.orbit[res.K], 5)}</strong></span>
      <span class="af-sb-metric af-sb-metric--amber">|x<sub>${res.K}</sub>−x*|<strong>${fmtSci(res.finalError)}</strong></span>
      <span class="af-sb-metric ${res.isContraction ? 'af-sb-metric--emerald' : 'af-sb-metric--crimson'}">状态<strong>${res.isContraction ? '几何收敛' : '失稳/振荡'}</strong></span>
    `;
  }

  function redraw() {
    const { ctx, width, height } = setupCanvasContext(shell.canvas);
    const pal = readThemePalette();
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, width, height);

    if (state.mode === 'legendre') {
      drawLegendreMode(ctx, width, height, pal);
    } else {
      drawBanachMode(ctx, width, height, pal);
    }
  }

  const onTabClick = (ev) => {
    const btn = ev.target.closest('.af-sb-tab');
    if (!btn) return;
    const mode = btn.dataset.mode;
    if (!mode || mode === state.mode) return;
    state.mode = mode;
    tabBar.querySelectorAll('.af-sb-tab').forEach((b) => b.classList.toggle('is-active', b.dataset.mode === mode));
    legGroup.hidden = mode !== 'legendre';
    banGroup.hidden = mode !== 'banach';
    shell.setFormula(mode === 'legendre' ? FORMULA_LEGENDRE : FORMULA_BANACH);
    shell.setHint(mode === 'legendre' ? HINT_LEGENDRE : HINT_BANACH);
    redraw();
  };
  tabBar.addEventListener('click', onTabClick);

  const onControlsClick = (ev) => {
    const tBtn = ev.target.closest('[data-hilb-target]');
    if (tBtn) {
      state.targetId = tBtn.dataset.hilbTarget;
      shell.controlsEl.querySelectorAll('[data-hilb-target]').forEach((b) => b.classList.toggle('is-active', b === tBtn));
      redraw();
      return;
    }
    const mBtn = ev.target.closest('[data-banach-map]');
    if (mBtn) {
      state.mapId = mBtn.dataset.banachMap;
      const spec = getBanachMap(state.mapId);
      state.param = spec.defaultParam;
      state.x0 = spec.defaultX0;
      paramLabelEl.textContent = spec.paramLabel;
      paramSlider.min = String(spec.paramRange[0]);
      paramSlider.max = String(spec.paramRange[1]);
      paramSlider.step = String(spec.paramRange[2]);
      paramSlider.value = String(state.param);
      setVal('param', state.param.toFixed(2));
      x0Slider.min = String(spec.x0Range[0]);
      x0Slider.max = String(spec.x0Range[1]);
      x0Slider.step = String(spec.x0Range[2]);
      x0Slider.value = String(state.x0);
      setVal('x0', state.x0.toFixed(2));
      shell.controlsEl.querySelectorAll('[data-banach-map]').forEach((b) => b.classList.toggle('is-active', b === mBtn));
      redraw();
    }
  };
  shell.controlsEl.addEventListener('click', onControlsClick);

  const onInput = (ev) => {
    const k = ev.target?.dataset?.k;
    if (!k) return;
    const val = Number(ev.target.value);
    if (k === 'N' || k === 'steps') {
      state[k] = Math.round(val);
      setVal(k, String(state[k]));
    } else {
      state[k] = val;
      setVal(k, val.toFixed(2));
    }
    redraw();
  };
  shell.controlsEl.addEventListener('input', onInput);

  const unbindObservers = bindThemeAndResize(containerEl, redraw);
  redraw();

  return () => {
    tabBar.removeEventListener('click', onTabClick);
    shell.controlsEl.removeEventListener('click', onControlsClick);
    shell.controlsEl.removeEventListener('input', onInput);
    unbindObservers();
  };
}

// ============================================================================
// Unified Lab Registry Export
// ============================================================================

export const ANALYSIS_LABS = {
  calculus_ftc: {
    title: '微积分基本定理实验室 · 割线极限、黎曼和与泰勒展开',
    badge: '分析 / 导数 & 积分对偶',
    mount: mountCalculusFtcLab,
  },
  complex_residue: {
    title: '复分析实验室 · 留数围道积分与共形映射',
    badge: '复变 / 留数 & 保角变换',
    mount: mountComplexResidueLab,
  },
  hilbert_projection: {
    title: '泛函分析实验室 · 希尔伯特正交投影与压缩不动点',
    badge: '泛函 / L² 投影 & 压缩映射',
    mount: mountHilbertProjectionLab,
  },
};
