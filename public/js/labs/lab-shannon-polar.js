// 数理经纬 · AxiomForge — Information Theory & 5G Polar Code Lab
// Dual-Mode High-Precision Interactive Simulation:
//   Mode A: Arikan Channel Polarization (Exact BEC & Chung GA BI-AWGN) + Live O(N log N) SC Decoder
//   Mode B: Shannon-Hartley Capacity Limit Phase Diagram, Binary Entropy & Finite-Blocklength BER Waterfall

import {
  createLabShell,
  readThemePalette,
  setupCanvasContext,
  bindThemeAndResize,
  mulberry32,
  gaussianNoise,
} from './lab-kit.js';

const FONT_SANS = 'Inter, "Noto Sans SC", -apple-system, BlinkMacSystemFont, sans-serif';
const FONT_MONO = '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';
const LOG2E = Math.LOG2E;
const LN2 = Math.LN2;
const SQRT_PI = Math.sqrt(Math.PI);
const SHANNON_LIMIT_DB = 10 * Math.log10(LN2); // -1.59174539... dB

const POLAR_STYLE_ID = 'axiomforge-shannon-polar-styles';

const FORMULA_POLAR =
  'I(W^-) + I(W^+) = 2I(W), \\;\\; I(W_N^{(i)}) \\xrightarrow{N\\to\\infty} \\{0,1\\}, \\;\\; \\frac{1}{N}\\sum_{i=1}^{N} I(W_N^{(i)}) = I(W)';

const FORMULA_SHANNON =
  'C = B\\log_2(1+\\mathrm{SNR}), \\;\\; \\frac{E_b}{N_0} \\ge \\frac{2^\\eta - 1}{\\eta} \\xrightarrow{\\eta\\to 0^+} \\ln 2 \\approx -1.59\\,\\text{dB}';

const HINT_POLAR =
  '点击「▶ 播放极化演进」观看合成子信道从 n=1 到 n=8 迅速向 0 与 1 两极坍缩；切换「按容量排序」直观对照香农限 C，将码率 R 推过 C 可见赤红过载区，点击「⚡ 编码并 SC 译码一帧」执行真实 O(N log N) 串行抵消译码。悬停或点击柱条可检视单通道极化路径。';

const HINT_SHANNON =
  '拖动带宽 B、信噪比 SNR 与目标频谱效率 η，观察工作点与香农极限曲线的 dB 裕度及 -1.59 dB 绝对物理底线。右图对比无编码 BPSK 精确 erfc 误码率与 Polyanskiy-Poor-Verdú (PPV) 有限长正态逼近理论参考曲线（真实帧级 SC 译码请见模式 A）。';

const SHANNON_PRESETS = [
  { id: 'voyager', label: '深空 Voyager (-1 dB)', B: 10, snrDb: -1.0, etaTarget: 0.6 },
  { id: '5g_edge', label: '5G 边缘 (4 dB)', B: 20, snrDb: 4.0, etaTarget: 1.4 },
  { id: '5g_indoor', label: '5G 室内高速 (18 dB)', B: 100, snrDb: 18.0, etaTarget: 4.8 },
  { id: 'fiber', label: '光纤极限 (28 dB)', B: 160, snrDb: 28.0, etaTarget: 7.2 },
];

// ============================================================================
// Pure Mathematical Core Solvers (Node-testable, zero DOM dependency)
// ============================================================================

function clamp(v, lo, hi) {
  if (!Number.isFinite(v)) return lo;
  return v < lo ? lo : v > hi ? hi : v;
}

/**
 * Complementary error function erfc(x) with < 1.2e-7 relative error across all real x.
 * (Numerical Recipes Chebyshev rational form for exp(z^2)*erfc(z))
 */
export function erfc(x) {
  if (!Number.isFinite(x)) return x > 0 ? 0 : 2;
  const z = Math.abs(x);
  const t = 1 / (1 + 0.5 * z);
  const poly =
    -1.26551223 +
    t *
      (1.00002368 +
        t *
          (0.37409196 +
            t *
              (0.09678418 +
                t *
                  (-0.18628806 +
                    t *
                      (0.27886807 +
                        t *
                          (-1.13520398 +
                            t * (1.48851587 + t * (-0.82215223 + t * 0.17087277))))))));
  const ans = t * Math.exp(-z * z + poly);
  return x >= 0 ? ans : 2 - ans;
}

function qFunc(x) {
  return 0.5 * erfc(x * Math.SQRT1_2);
}

/**
 * Binary entropy H_2(p) in bits, exact at boundaries p=0, 1 with zero NaN.
 */
export function binaryEntropy(p) {
  const x = clamp(p, 0, 1);
  if (x <= 0 || x >= 1) return 0;
  return -(x * Math.log2(x) + (1 - x) * Math.log2(1 - x));
}

/**
 * Monotonic inverse of H_2(p) on [0, 0.5] via bisection + Newton polish.
 */
export function inverseBinaryEntropy(h) {
  const target = clamp(h, 0, 1);
  if (target <= 0) return 0;
  if (target >= 1) return 0.5;
  let lo = 0;
  let hi = 0.5;
  for (let i = 0; i < 42; i++) {
    const mid = 0.5 * (lo + hi);
    if (binaryEntropy(mid) < target) lo = mid;
    else hi = mid;
  }
  return 0.5 * (lo + hi);
}

/**
 * Binary Symmetric Channel mutual information I(X; Y) = H_2(q * p) - H_2(p)
 * and Fano lower bound on bit error probability at given transmission rate.
 */
export function bscMutualInfo(p, q = 0.5, rate = 1.0) {
  const pClamped = clamp(p, 0, 1);
  const qClamped = clamp(q, 0, 1);
  const rClamped = clamp(rate, 1e-6, 1.0);
  const yProb = qClamped * (1 - pClamped) + (1 - qClamped) * pClamped;
  const hY = binaryEntropy(yProb);
  const hCond = binaryEntropy(pClamped);
  const mutualInfo = clamp(hY - hCond, 0, 1);
  const capacity = clamp(1 - hCond, 0, 1);
  const fanoLowerBound =
    rClamped > capacity ? inverseBinaryEntropy(clamp(1 - capacity / rClamped, 0, 1)) : 0;

  return {
    p: pClamped,
    q: qClamped,
    yProb,
    hY,
    hCond,
    mutualInfo,
    capacity,
    fanoLowerBound,
  };
}

/**
 * Exact Shannon limit minimum E_b/N_0 (in dB) for spectral efficiency eta (bit/s/Hz).
 * Smooth down to eta -> 0+ where E_b/N_0 -> ln(2) (-1.591745 dB).
 */
export function shannonLimitEbN0Db(eta) {
  const e = Math.max(0, Number.isFinite(eta) ? eta : 0);
  if (e < 1e-9) return SHANNON_LIMIT_DB;
  const lin = Math.expm1(e * LN2) / e;
  return 10 * Math.log10(Math.max(LN2, lin));
}

/**
 * Shannon-Hartley theorem solver: capacity C = B log2(1 + SNR), spectral efficiency eta, and E_b/N_0.
 */
export function shannonHartley(bandwidthMhz, snrDb) {
  const B = Math.max(0.01, Number.isFinite(bandwidthMhz) ? bandwidthMhz : 20);
  const sDb = clamp(snrDb, -60, 80);
  const snrLin = Math.pow(10, sDb / 10);
  const eta = Math.log1p(snrLin) / LN2;
  const capacityMbps = B * eta;
  // Numerically stable E_b/N_0 = SNR / log2(1 + SNR) -> ln(2) as SNR -> 0+
  const ebN0Lin = snrLin < 1e-7 ? LN2 * (1 + 0.5 * snrLin) : snrLin / eta;
  const ebN0Db = 10 * Math.log10(Math.max(LN2, ebN0Lin));

  return {
    bandwidthMhz: B,
    snrDb: sDb,
    snrLin,
    spectralEfficiency: eta,
    capacityMbps,
    ebN0Lin,
    ebN0Db,
    shannonLimitDb: SHANNON_LIMIT_DB,
  };
}

/**
 * Uncoded BPSK bit error rate over AWGN: P_b = Q(sqrt(2 * E_b/N_0)) = 0.5 * erfc(sqrt(E_b/N_0)).
 */
export function bpskUncodedBer(ebN0Db) {
  const lin = Math.pow(10, clamp(ebN0Db, -30, 40) / 10);
  return 0.5 * erfc(Math.sqrt(lin));
}

/**
 * Polyanskiy-Poor-Verdú (2010) normal approximation theoretical BER reference
 * for finite blocklength N over real AWGN at rate R (default R = 0.5 bits/channel use).
 */
export function finiteBlocklengthBer(ebN0Db, N, rate = 0.5) {
  const blockN = Math.max(2, Math.round(N));
  const R = clamp(rate, 0.05, 0.99);
  const ebN0Lin = Math.pow(10, clamp(ebN0Db, -20, 40) / 10);
  // Real-AWGN SNR S = 2 * R * (E_b / N_0); at R = 0.5, S = E_b / N_0, Shannon limit = 0 dB
  const S = 2 * R * ebN0Lin;
  const cap = 0.5 * Math.log2(1 + S);
  const disp = ((S * (S + 2)) / (2 * (1 + S) * (1 + S))) * LOG2E * LOG2E;
  const stdTerm = Math.sqrt(Math.max(1e-12, disp / blockN));
  const oLogN = Math.log2(blockN) / (2 * blockN);
  const z = (cap - R + oLogN) / stdTerm;
  const bler = qFunc(z);
  // Map BLER to approximate bit error probability, bounded by uncoded BPSK at very low SNR
  const berApprox = Math.min(0.5, 0.5 * bler);
  const uncoded = bpskUncodedBer(ebN0Db);
  return Math.min(uncoded, Math.max(1e-12, berApprox));
}

// ============================================================================
// Exact BEC Polarization & Chung Gaussian Approximation (BI-AWGN)
// ============================================================================

/**
 * Returns polarization path string for index i in {0..2^n - 1} matching G_N = F^{\otimes n}.
 * Bit 0 -> '-' (W^-), Bit 1 -> '+' (W^+), from MSB (outer stage) to LSB (inner stage).
 */
export function subchannelPathLabel(index, n) {
  let out = '';
  for (let b = n - 1; b >= 0; b--) {
    out += (index >> b) & 1 ? '+' : '-';
  }
  return out;
}

/**
 * Exact Arikan BEC channel polarization for N = 2^n and erasure probability eps.
 * Strictly conserves average capacity: (1/N) * sum I(W_N^(i)) === 1 - eps to < 1e-14.
 */
export function polarizeBec(n, eps) {
  const order = clamp(Math.round(n), 0, 10);
  const e0 = clamp(eps, 0, 1);
  let z = [e0];

  for (let s = 0; s < order; s++) {
    const next = new Array(z.length * 2);
    for (let i = 0; i < z.length; i++) {
      const zi = z[i];
      // Exact Arikan recursion: Z^- = 2z - z^2, Z^+ = z^2, preserving Z^- + Z^+ = 2z
      next[2 * i] = clamp(2 * zi - zi * zi, 0, 1);
      next[2 * i + 1] = clamp(zi * zi, 0, 1);
    }
    z = next;
  }

  const N = z.length;
  const capacities = new Array(N);
  let sumCap = 0;
  for (let i = 0; i < N; i++) {
    const cap = 1 - z[i];
    capacities[i] = cap;
    sumCap += cap;
  }

  return {
    n: order,
    N,
    eps: e0,
    baseCapacity: 1 - e0,
    avgCapacity: sumCap / N,
    erasures: z,
    capacities,
  };
}

// Precomputed quadrature nodes for exact Chung phi(x) and symmetric Gaussian capacity I(m)
// Using exact identity:
//   phi(x) = exp(-x/4) * (1 / sqrt(pi*x)) * \int_0^\infty exp(-u^2/(4x)) / cosh(u/2) du
//          = exp(-x/4) * (2 / sqrt(pi))   * \int_0^\infty exp(-t^2) / cosh(sqrt(x)*t) dt
const GA_SMALL_NODES = 20;
const GA_SMALL_T = [];
const GA_SMALL_W = [];
{
  const h = 0.28;
  for (let k = 0; k < GA_SMALL_NODES; k++) {
    const t = (k + 0.5) * h;
    GA_SMALL_T.push(t);
    GA_SMALL_W.push((2 / SQRT_PI) * h * Math.exp(-t * t));
  }
}

const GA_LARGE_NODES = 32;
const GA_LARGE_U = [];
const GA_LARGE_W = [];
{
  const h = 0.95;
  for (let k = 0; k < GA_LARGE_NODES; k++) {
    const u = (k + 0.5) * h;
    GA_LARGE_U.push(u);
    GA_LARGE_W.push(h / Math.cosh(0.5 * u));
  }
}

// Quadrature for exact BI-AWGN symmetric Gaussian LLR capacity:
//   I(m) = 1 - (1/sqrt(pi)) \int_{-\infty}^{\infty} log2(1 + exp(-(m + 2*sqrt(m)*t))) exp(-t^2) dt
const CAP_NODES = 29;
const CAP_T = [];
const CAP_W = [];
{
  const half = (CAP_NODES - 1) / 2;
  const h = 0.36;
  for (let k = 0; k < CAP_NODES; k++) {
    const t = (k - half) * h;
    CAP_T.push(t);
    CAP_W.push((h / SQRT_PI) * Math.exp(-t * t));
  }
}

/**
 * Exact log-domain Chung function psi(x) = -ln(phi(x)) >= 0.
 * Smooth, strictly increasing on [0, inf), overflow/underflow-free even for x > 1e5.
 */
export function chungNegLogPhi(x) {
  if (!Number.isFinite(x) || x <= 0) return 0;
  if (x < 2.0) {
    const sx = Math.sqrt(x);
    let integral = 0;
    for (let k = 0; k < GA_SMALL_NODES; k++) {
      integral += GA_SMALL_W[k] / Math.cosh(sx * GA_SMALL_T[k]);
    }
    const g = Math.max(1e-300, integral);
    return Math.max(0, 0.25 * x - Math.log(g));
  }
  const inv4x = 0.25 / x;
  let integral = 0;
  for (let k = 0; k < GA_LARGE_NODES; k++) {
    const u = GA_LARGE_U[k];
    integral += GA_LARGE_W[k] * Math.exp(-u * u * inv4x);
  }
  const g = Math.max(1e-300, integral / Math.sqrt(Math.PI * x));
  return Math.max(0, 0.25 * x - Math.log(g));
}

/**
 * Exact Chung phi(x) in (0, 1], with phi(0) = 1 and lim_{x->inf} phi(x) = 0.
 */
export function chungPhi(x) {
  if (!Number.isFinite(x) || x <= 0) return 1;
  const psi = chungNegLogPhi(x);
  return psi > 700 ? 0 : Math.exp(-psi);
}

/**
 * Computes m^- = phi^{-1}(1 - (1 - phi(m))^2) in log-domain with guaranteed 0 <= m^- <= m.
 */
function gaMinusMean(m) {
  if (!Number.isFinite(m) || m <= 1e-12) return 0;
  const psiM = chungNegLogPhi(m);
  // Target: psi(m^-) = psi(m) - ln(2 - exp(-psi(m)))
  const p = psiM > 700 ? 0 : Math.exp(-psiM);
  const psiTarget = psiM - Math.log(2 - p);
  if (psiTarget <= 0) return 0;

  // Bisection on [0, m] (strictly monotonic, guaranteed convergence without overshoot)
  let lo = 0;
  let hi = m;
  // Tighter lower bracket for very large m: psi(x) ~ x/4 + 0.5*ln(x/pi)
  if (m > 20) {
    lo = Math.max(0, m - 4.5);
  }
  for (let iter = 0; iter < 34; iter++) {
    const mid = 0.5 * (lo + hi);
    if (chungNegLogPhi(mid) < psiTarget) lo = mid;
    else hi = mid;
    if (hi - lo < 1e-8 * Math.max(1, hi)) break;
  }
  return 0.5 * (lo + hi);
}

/**
 * Exact capacity I(m) in [0, 1] of a symmetric Gaussian LLR channel L ~ N(m, 2m).
 * Strictly increasing, zero NaN/Infinity for all m >= 0.
 */
export function gaussianLlrCapacity(m) {
  if (!Number.isFinite(m) || m <= 0) return 0;
  if (m > 120) return 1;
  const twoSqrtM = 2 * Math.sqrt(m);
  let expectedLog2 = 0;
  for (let k = 0; k < CAP_NODES; k++) {
    const u = m + twoSqrtM * CAP_T[k];
    // Numerically safe softplus: ln(1 + exp(-u))
    const sp = u >= 0 ? Math.log1p(Math.exp(-u)) : -u + Math.log1p(Math.exp(u));
    expectedLog2 += CAP_W[k] * sp * LOG2E;
  }
  return clamp(1 - expectedLog2, 0, 1);
}

/**
 * Chung Gaussian Approximation (GA) polarization for BI-AWGN channel Y = (1 - 2X) + Z,
 * Z ~ N(0, 1 / SNR_lin), where initial symmetric LLR mean is m_0 = 2 * SNR_lin.
 */
export function polarizeAwgnGa(n, snrDb) {
  const order = clamp(Math.round(n), 0, 10);
  const sDb = clamp(snrDb, -20, 30);
  const snrLin = Math.pow(10, sDb / 10);
  const m0 = 2 * snrLin;
  let means = [m0];

  for (let s = 0; s < order; s++) {
    const next = new Array(means.length * 2);
    for (let i = 0; i < means.length; i++) {
      const mi = means[i];
      next[2 * i] = gaMinusMean(mi);
      // Cap extreme means at 1e6 to keep arithmetic finite while preserving exact ordering
      next[2 * i + 1] = Math.min(1e6, 2 * mi);
    }
    means = next;
  }

  const N = means.length;
  const capacities = new Array(N);
  const errorProbs = new Array(N);
  let sumCap = 0;
  for (let i = 0; i < N; i++) {
    const mi = means[i];
    const cap = gaussianLlrCapacity(mi);
    capacities[i] = cap;
    errorProbs[i] = 0.5 * erfc(Math.sqrt(Math.max(0, mi)) * 0.5);
    sumCap += cap;
  }

  return {
    n: order,
    N,
    snrDb: sDb,
    snrLin,
    m0,
    baseCapacity: gaussianLlrCapacity(m0),
    avgCapacity: sumCap / N,
    means,
    capacities,
    errorProbs,
  };
}

// ============================================================================
// Exact O(N log N) Polar Encoder & Successive Cancellation (SC) Decoders
// ============================================================================

/**
 * Exact O(N log N) Arikan butterfly Kronecker transform x = u * G_2^{\otimes n} (mod 2).
 * Indexing strictly matches polarizeBec, polarizeAwgnGa, polarScDecodeBec, and polarScDecodeLlr.
 */
export function polarEncode(u) {
  const N = u.length;
  if (N === 0 || (N & (N - 1)) !== 0) {
    throw new Error('polarEncode expects bit vector of length N = 2^n');
  }
  const x = new Array(N);
  for (let i = 0; i < N; i++) x[i] = u[i] & 1;

  for (let step = 1; step < N; step <<= 1) {
    const stride = step << 1;
    for (let start = 0; start < N; start += stride) {
      for (let j = 0; j < step; j++) {
        x[start + j] ^= x[start + j + step];
      }
    }
  }
  return x;
}

function scDecodeBecInternal(y, frozen, offset, len, uHat, erasedFlags) {
  if (len === 1) {
    let bit;
    if (frozen[offset]) {
      bit = 0;
      erasedFlags[offset] = false;
    } else if (y[0] === 0 || y[0] === 1) {
      bit = y[0];
      erasedFlags[offset] = false;
    } else {
      bit = 0; // Hard fallback for unrecoverable BEC erasure
      erasedFlags[offset] = true;
    }
    uHat[offset] = bit;
    return [bit];
  }

  const half = len >> 1;
  const yMinus = new Array(half);
  for (let j = 0; j < half; j++) {
    const a = y[j];
    const b = y[j + half];
    yMinus[j] = (a === 0 || a === 1) && (b === 0 || b === 1) ? a ^ b : -1;
  }
  const v1 = scDecodeBecInternal(yMinus, frozen, offset, half, uHat, erasedFlags);

  const yPlus = new Array(half);
  for (let j = 0; j < half; j++) {
    const a = y[j];
    const b = y[j + half];
    if (b === 0 || b === 1) {
      yPlus[j] = b;
    } else if (a === 0 || a === 1) {
      yPlus[j] = a ^ v1[j];
    } else {
      yPlus[j] = -1;
    }
  }
  const v2 = scDecodeBecInternal(yPlus, frozen, offset + half, half, uHat, erasedFlags);

  const xHat = new Array(len);
  for (let j = 0; j < half; j++) {
    xHat[j] = v1[j] ^ v2[j];
    xHat[j + half] = v2[j];
  }
  return xHat;
}

/**
 * Exact O(N log N) Successive Cancellation (SC) decoder for Binary Erasure Channel.
 * @param {Array<number|null>} y - Received symbols: 0, 1, or null/-1 for erasure.
 * @param {Array<boolean|number>} frozenMask - Truthy at frozen positions (known 0).
 * @returns {Array<number>} Decoded source vector uHat of length N.
 */
export function polarScDecodeBec(y, frozenMask) {
  const N = y.length;
  if (N === 0 || (N & (N - 1)) !== 0 || frozenMask.length !== N) {
    throw new Error('polarScDecodeBec requires matching power-of-2 length N');
  }
  const uHat = new Array(N).fill(0);
  const erasedFlags = new Array(N).fill(false);
  scDecodeBecInternal(y, frozenMask, 0, N, uHat, erasedFlags);
  return uHat;
}

/**
 * Numerically exact and overflow-safe box-plus LLR update:
 *   f(a, b) = 2 atanh(tanh(a/2) tanh(b/2))
 *           = sign(a)*sign(b) * (min(|a|,|b|) + ln(1+e^{-(|a|+|b|)}) - ln(1+e^{-||a|-|b||}))
 */
function llrBoxPlus(a, b) {
  const absA = Math.abs(a);
  const absB = Math.abs(b);
  const sign = (a >= 0 ? 1 : -1) * (b >= 0 ? 1 : -1);
  const mag =
    Math.min(absA, absB) +
    Math.log1p(Math.exp(-(absA + absB))) -
    Math.log1p(Math.exp(-Math.abs(absA - absB)));
  return clamp(sign * Math.max(0, mag), -1e6, 1e6);
}

function scDecodeLlrInternal(llr, frozen, offset, len, uHat) {
  if (len === 1) {
    const bit = frozen[offset] ? 0 : llr[0] < 0 ? 1 : 0;
    uHat[offset] = bit;
    return [bit];
  }

  const half = len >> 1;
  const llrMinus = new Array(half);
  for (let j = 0; j < half; j++) {
    llrMinus[j] = llrBoxPlus(llr[j], llr[j + half]);
  }
  const v1 = scDecodeLlrInternal(llrMinus, frozen, offset, half, uHat);

  const llrPlus = new Array(half);
  for (let j = 0; j < half; j++) {
    llrPlus[j] = clamp((v1[j] ? -llr[j] : llr[j]) + llr[j + half], -1e6, 1e6);
  }
  const v2 = scDecodeLlrInternal(llrPlus, frozen, offset + half, half, uHat);

  const xHat = new Array(len);
  for (let j = 0; j < half; j++) {
    xHat[j] = v1[j] ^ v2[j];
    xHat[j + half] = v2[j];
  }
  return xHat;
}

/**
 * Exact O(N log N) LLR-domain Successive Cancellation (SC) decoder for BI-AWGN / general B-DMC.
 * Positive LLR favors bit 0, negative LLR favors bit 1.
 */
export function polarScDecodeLlr(llr, frozenMask) {
  const N = llr.length;
  if (N === 0 || (N & (N - 1)) !== 0 || frozenMask.length !== N) {
    throw new Error('polarScDecodeLlr requires matching power-of-2 length N');
  }
  const uHat = new Array(N).fill(0);
  scDecodeLlrInternal(llr, frozenMask, 0, N, uHat);
  return uHat;
}

/**
 * Selects the top K highest-capacity subchannels as the information set A.
 * Tie-breaker prefers higher index (higher Hamming weight / later plus stages).
 */
export function selectInfoSet(capacities, K) {
  const N = capacities.length;
  const kClamped = clamp(Math.round(K), 1, N);
  const indices = new Array(N);
  for (let i = 0; i < N; i++) indices[i] = i;

  indices.sort((a, b) => {
    const diff = capacities[b] - capacities[a];
    if (Math.abs(diff) > 1e-13) return diff;
    return b - a;
  });

  const frozenMask = new Array(N).fill(true);
  const infoIndices = indices.slice(0, kClamped).sort((a, b) => a - b);
  for (let i = 0; i < infoIndices.length; i++) {
    frozenMask[infoIndices[i]] = false;
  }

  return {
    K: kClamped,
    N,
    infoIndices,
    frozenMask,
    sortedAscIndices: indices.slice().reverse(),
  };
}

/**
 * End-to-end single-frame Polar code simulation:
 *   Polarize -> Select Top-K Info Set A -> Encode -> BEC/AWGN Channel -> SC Decode.
 */
export function simulatePolarFrame({
  n = 6,
  channelType = 'bec',
  noiseParam = 0.4,
  rate = 0.5,
  seed = 202605,
} = {}) {
  const order = clamp(Math.round(n), 1, 8);
  const isAwgn = channelType === 'awgn';
  const pol = isAwgn ? polarizeAwgnGa(order, noiseParam) : polarizeBec(order, noiseParam);
  const N = pol.N;
  const K = clamp(Math.round(clamp(rate, 0.05, 1.0) * N), 1, N);
  const { infoIndices, frozenMask } = selectInfoSet(pol.capacities, K);

  const rand = mulberry32(seed >>> 0);
  const u = new Array(N).fill(0);
  const infoBitsTx = new Array(K);
  for (let idx = 0; idx < K; idx++) {
    const bit = rand() < 0.5 ? 0 : 1;
    u[infoIndices[idx]] = bit;
    infoBitsTx[idx] = bit;
  }

  const codeword = polarEncode(u);
  let channelObs;
  let uHat;
  let channelErasures = 0;
  let rawHardErrors = 0;
  let erasedInfoCount = 0;

  if (!isAwgn) {
    const eps = clamp(noiseParam, 0, 1);
    channelObs = new Array(N);
    for (let i = 0; i < N; i++) {
      if (rand() < eps) {
        channelObs[i] = -1;
        channelErasures += 1;
      } else {
        channelObs[i] = codeword[i];
      }
    }
    uHat = new Array(N).fill(0);
    const erasedFlags = new Array(N).fill(false);
    scDecodeBecInternal(channelObs, frozenMask, 0, N, uHat, erasedFlags);
    for (let idx = 0; idx < K; idx++) {
      if (erasedFlags[infoIndices[idx]]) erasedInfoCount += 1;
    }
  } else {
    const snrLin = pol.snrLin;
    const sigma = 1 / Math.sqrt(Math.max(1e-9, snrLin));
    const llrScale = 2 * snrLin;
    channelObs = new Array(N);
    for (let i = 0; i < N; i++) {
      const txSym = codeword[i] ? -1 : 1;
      const rx = txSym + sigma * gaussianNoise(rand);
      const llr = llrScale * rx;
      channelObs[i] = llr;
      const hardBit = llr < 0 ? 1 : 0;
      if (hardBit !== codeword[i]) rawHardErrors += 1;
    }
    uHat = polarScDecodeLlr(channelObs, frozenMask);
  }

  const infoBitsRx = new Array(K);
  let bitErrors = 0;
  for (let idx = 0; idx < K; idx++) {
    const pos = infoIndices[idx];
    infoBitsRx[idx] = uHat[pos];
    if (uHat[pos] !== u[pos]) bitErrors += 1;
  }

  const frameSuccess = bitErrors === 0 && erasedInfoCount === 0;
  return {
    n: order,
    N,
    K,
    rate: K / N,
    channelType: isAwgn ? 'awgn' : 'bec',
    noiseParam,
    baseCapacity: pol.baseCapacity,
    infoIndices,
    frozenMask,
    u,
    codeword,
    channelObs,
    uHat,
    infoBitsTx,
    infoBitsRx,
    bitErrors,
    erasedInfoCount,
    channelErasures,
    rawHardErrors,
    frameSuccess,
    ber: bitErrors / K,
  };
}

/**
 * Computes polarization fraction curves (good >= 0.95, transition, bad <= 0.05) across n = 1..maxN.
 */
function computePolarizationHistory(channelType, noiseParam, maxN = 8) {
  const points = [];
  for (let n = 1; n <= maxN; n++) {
    const pol = channelType === 'awgn' ? polarizeAwgnGa(n, noiseParam) : polarizeBec(n, noiseParam);
    let good = 0;
    let bad = 0;
    let mid = 0;
    for (let i = 0; i < pol.N; i++) {
      const c = pol.capacities[i];
      if (c >= 0.95) good += 1;
      else if (c <= 0.05) bad += 1;
      else mid += 1;
    }
    points.push({
      n,
      N: pol.N,
      goodFrac: good / pol.N,
      midFrac: mid / pol.N,
      badFrac: bad / pol.N,
      baseCapacity: pol.baseCapacity,
    });
  }
  return points;
}

// ============================================================================
// Canvas Drawing Helpers
// ============================================================================

function ensurePolarStyles() {
  if (typeof document === 'undefined' || document.getElementById(POLAR_STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = POLAR_STYLE_ID;
  style.textContent = `
    .af-sb-stage--polar {
      height: 344px;
    }
    @media (max-width: 640px) {
      .af-sb-stage--polar {
        height: 446px;
      }
    }
  `;
  document.head.appendChild(style);
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawStar(ctx, cx, cy, outerR, innerR) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const ang = -Math.PI * 0.5 + (i * Math.PI) / 5;
    const x = cx + r * Math.cos(ang);
    const y = cy + r * Math.sin(ang);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

// ============================================================================
// Mode A Renderer: Arikan Channel Polarization + Convergence + Live SC Frame
// ============================================================================

function drawSubchannelSpectrumPanel(ctx, x0, y0, w, h, pal, state, pol, sel, hitBoxOut) {
  const compact = w < 300 || h < 230;
  const padL = compact ? 32 : 38;
  const padR = 12;
  const padT = compact ? 36 : 42;
  const padB = compact ? 24 : 28;
  const plotX = x0 + padL;
  const plotY = y0 + padT;
  const plotW = Math.max(80, w - padL - padR);
  const plotH = Math.max(60, h - padT - padB);

  const N = pol.N;
  const K = sel.K;
  const C = pol.baseCapacity;
  const R = K / N;
  const overloaded = R > C + 1e-6;

  // Save geometry for pointer hit-testing
  hitBoxOut.plotX = plotX;
  hitBoxOut.plotY = plotY;
  hitBoxOut.plotW = plotW;
  hitBoxOut.plotH = plotH;

  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, y0, w, h);
  ctx.clip();

  // Panel Title
  ctx.font = `700 ${compact ? 10.5 : 11.5}px ${FONT_SANS}`;
  ctx.fillStyle = pal.ink;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  const titleText = compact
    ? `子信道容量 I(W_${N}^(i))`
    : `合成子信道容量分布 I(W_${N}^(i)) · ${state.sortByCap ? '容量升序' : '自然索引序'}`;
  ctx.fillText(titleText, x0 + 10, y0 + 7);

  // Compact Legend on row 2 (strictly above plot area)
  const legY = y0 + (compact ? 23 : 26);
  ctx.font = `600 ${compact ? 8.5 : 9.5}px ${FONT_SANS}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  const legendItems = [
    { label: '信息位 A', color: pal.emerald },
    { label: '过渡区', color: pal.amber },
    { label: '冻结位', color: pal.isDark ? 'rgba(148,163,184,0.45)' : 'rgba(100,116,139,0.38)' },
  ];
  if (overloaded) {
    legendItems.push({ label: '超载 R>C', color: pal.crimson });
  }
  let lx = x0 + 10;
  for (const item of legendItems) {
    ctx.fillStyle = item.color;
    ctx.fillRect(lx, legY - 3.5, 7, 7);
    ctx.fillStyle = pal.ink2;
    ctx.fillText(item.label, lx + 10, legY);
    lx += ctx.measureText(item.label).width + (compact ? 17 : 21);
  }

  // Subtle unpolarized transition zone tint (0.05..0.95)
  const y95 = plotY + (1 - 0.95) * plotH;
  const y05 = plotY + (1 - 0.05) * plotH;
  ctx.fillStyle = pal.isDark ? 'rgba(245,158,11,0.035)' : 'rgba(180,83,9,0.03)';
  ctx.fillRect(plotX, y95, plotW, y05 - y95);

  // Gridlines & Y-axis ticks (0.0, 0.5, 1.0)
  ctx.font = `500 ${compact ? 8.5 : 9.5}px ${FONT_MONO}`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (const tick of [0, 0.5, 1]) {
    const yy = plotY + (1 - tick) * plotH;
    ctx.strokeStyle = tick === 0 ? pal.axis : pal.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(plotX, yy);
    ctx.lineTo(plotX + plotW, yy);
    ctx.stroke();
    ctx.fillStyle = pal.ink3;
    ctx.fillText(tick.toFixed(1), plotX - 5, yy);
  }

  // Build display order
  const orderIndices = state.sortByCap
    ? sel.sortedAscIndices
    : Array.from({ length: N }, (_, idx) => idx);
  hitBoxOut.orderIndices = orderIndices;

  // Compute rank from top (0 = best channel) to detect overload channels precisely
  const rankFromBest = new Array(N);
  for (let r = 0; r < N; r++) {
    const origIdx = sel.sortedAscIndices[N - 1 - r];
    rankFromBest[origIdx] = r;
  }
  const capacitySlots = Math.floor(C * N + 1e-6);

  // If sorted & overloaded, highlight the overload strip cleanly behind bars
  if (overloaded && state.sortByCap) {
    const startOverIdx = N - K;
    const endOverIdx = Math.max(startOverIdx, N - capacitySlots);
    const ox0 = plotX + (startOverIdx / N) * plotW;
    const ox1 = plotX + (endOverIdx / N) * plotW;
    if (ox1 > ox0 + 1) {
      ctx.fillStyle = pal.crimsonSoft;
      ctx.fillRect(ox0, plotY, ox1 - ox0, plotH);
      ctx.strokeStyle = pal.crimson;
      ctx.setLineDash([3, 3]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(ox0, plotY);
      ctx.lineTo(ox0, plotY + plotH);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  // Draw N subchannel capacity bars
  const stepW = plotW / N;
  const barW = N <= 16 ? Math.max(4, stepW * 0.66) : N <= 64 ? Math.max(2, stepW * 0.74) : Math.max(1.1, stepW * 0.84);
  const frozenMuted = pal.isDark ? 'rgba(148,163,184,0.36)' : 'rgba(100,116,139,0.32)';

  for (let slot = 0; slot < N; slot++) {
    const origIdx = orderIndices[slot];
    const cap = pol.capacities[origIdx];
    const isInfo = !sel.frozenMask[origIdx];
    const isOverloadChannel = overloaded && isInfo && rankFromBest[origIdx] >= capacitySlots;
    const isHovered = state.hoveredOrigIdx === origIdx;

    const cx = plotX + (slot + 0.5) * stepW;
    const bx = cx - barW * 0.5;
    const bh = Math.max(2.5, cap * plotH);
    const by = plotY + plotH - bh;

    let fill;
    if (isOverloadChannel) {
      fill = pal.crimson;
    } else if (isInfo) {
      fill = cap >= 0.95 ? pal.emerald : cap > 0.05 ? pal.accent : pal.crimson;
    } else {
      fill = cap > 0.05 && cap < 0.95 ? pal.amber : frozenMuted;
    }

    ctx.fillStyle = fill;
    if (barW >= 3) {
      drawRoundedRect(ctx, bx, by, barW, bh, Math.min(2.5, barW * 0.35));
      ctx.fill();
    } else {
      ctx.fillRect(bx, by, barW, bh);
    }

    if (isHovered) {
      ctx.strokeStyle = pal.ink;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(bx - 1, Math.min(by, plotY + plotH - 6) - 1, barW + 2, Math.max(bh, 6) + 2);
    }
  }

  // Horizontal dashed Shannon Capacity C line
  const cyLine = plotY + (1 - C) * plotH;
  ctx.save();
  ctx.strokeStyle = overloaded ? pal.crimson : pal.accent;
  ctx.lineWidth = 1.4;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(plotX, cyLine);
  ctx.lineTo(plotX + plotW, cyLine);
  ctx.stroke();
  ctx.setLineDash([]);

  // Clean pill tag for Shannon capacity C
  const cTag = `C = ${C.toFixed(2)}`;
  ctx.font = `700 ${compact ? 8.5 : 9.5}px ${FONT_MONO}`;
  const cTagW = ctx.measureText(cTag).width + 10;
  const cTagH = 15;
  const cTagX = plotX + 4;
  const cTagY = clamp(cyLine - cTagH - 3, plotY + 2, plotY + plotH - cTagH - 2);
  drawRoundedRect(ctx, cTagX, cTagY, cTagW, cTagH, 4);
  ctx.fillStyle = pal.bg;
  ctx.globalAlpha = 0.92;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = overloaded ? pal.crimson : pal.accent;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = overloaded ? pal.crimson : pal.accent;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(cTag, cTagX + cTagW * 0.5, cTagY + cTagH * 0.5 + 0.5);
  ctx.restore();

  // Overload alert banner if R > C
  if (overloaded) {
    const warnText = compact
      ? `⚠ 超容量过载 R=${R.toFixed(2)} > C`
      : `⚠ 超容量过载区 (R=${R.toFixed(2)} > C=${C.toFixed(2)})：劣质信道被迫传信息`;
    ctx.font = `700 ${compact ? 8.5 : 9.5}px ${FONT_SANS}`;
    const ww = Math.min(plotW - 8, ctx.measureText(warnText).width + 14);
    const wh = 17;
    const wx = plotX + plotW - ww - 4;
    const wy = plotY + 3;
    drawRoundedRect(ctx, wx, wy, ww, wh, 5);
    ctx.fillStyle = pal.bg;
    ctx.globalAlpha = 0.94;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = pal.crimsonSoft;
    ctx.fill();
    ctx.strokeStyle = pal.crimson;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = pal.crimson;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(warnText, wx + ww * 0.5, wy + wh * 0.5 + 0.5);
  }

  // X-axis ticks
  ctx.font = `500 ${compact ? 8.5 : 9.5}px ${FONT_MONO}`;
  ctx.fillStyle = pal.ink3;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillText(state.sortByCap ? '最差 #1' : 'i = 0', plotX, plotY + plotH + 5);
  ctx.textAlign = 'center';
  ctx.fillText(`N = ${N} (K = ${K})`, plotX + plotW * 0.5, plotY + plotH + 5);
  ctx.textAlign = 'right';
  ctx.fillText(state.sortByCap ? `最优 #${N}` : `i = ${N - 1}`, plotX + plotW, plotY + plotH + 5);

  // Interactive hover/selected subchannel inspection tooltip
  if (state.hoveredOrigIdx !== null && state.hoveredOrigIdx >= 0 && state.hoveredOrigIdx < N) {
    const idx = state.hoveredOrigIdx;
    const cap = pol.capacities[idx];
    const isInfo = !sel.frozenMask[idx];
    const path = subchannelPathLabel(idx, pol.n);
    const role =
      overloaded && isInfo && rankFromBest[idx] >= capacitySlots
        ? '过载信息位'
        : isInfo
          ? '信息位 A'
          : '冻结位 Aᶜ';
    const extra =
      state.channelType === 'bec'
        ? `ε=${pol.erasures[idx].toFixed(3)}`
        : `m=${pol.means[idx] > 99 ? pol.means[idx].toFixed(0) : pol.means[idx].toFixed(2)}`;

    const line1 = `W_${N}^(${idx}) [${path}] · ${role}`;
    const line2 = `容量 I = ${cap.toFixed(4)} (${extra})`;
    ctx.font = `600 9.5px ${FONT_MONO}`;
    const tw = Math.max(ctx.measureText(line1).width, ctx.measureText(line2).width) + 16;
    const th = 32;
    const slot = orderIndices.indexOf(idx);
    const anchorX = plotX + ((slot + 0.5) / N) * plotW;
    const tx = clamp(anchorX - tw * 0.5, plotX + 4, plotX + plotW - tw - 4);
    const ty = overloaded ? plotY + 24 : plotY + 6;

    drawRoundedRect(ctx, tx, ty, tw, th, 6);
    ctx.fillStyle = pal.bg;
    ctx.globalAlpha = 0.96;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = isInfo ? pal.emerald : pal.amber;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = pal.ink;
    ctx.fillText(line1, tx + 8, ty + 5);
    ctx.fillStyle = pal.ink2;
    ctx.fillText(line2, tx + 8, ty + 18);
  }

  ctx.restore();
}

function drawButterflyMini(ctx, x0, y0, w, h, pal, state, pol) {
  // Compact Arikan W -> (W^-, W^+) butterfly kernel schematic
  const cx1 = x0 + w * 0.2;
  const cx2 = x0 + w * 0.48;
  const cx3 = x0 + w * 0.8;
  const cyTop = y0 + h * 0.34;
  const cyBot = y0 + h * 0.72;

  ctx.save();
  ctx.font = `700 9px ${FONT_SANS}`;
  ctx.fillStyle = pal.ink2;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('Arikan 蝶形核', x0 + 6, y0 + 5);

  // Wires
  ctx.strokeStyle = pal.axis;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(cx1, cyTop);
  ctx.lineTo(cx3, cyTop);
  ctx.moveTo(cx1, cyBot);
  ctx.lineTo(cx3, cyBot);
  ctx.moveTo(cx2, cyBot);
  ctx.lineTo(cx2, cyTop);
  ctx.stroke();

  // XOR circle on top wire
  ctx.beginPath();
  ctx.arc(cx2, cyTop, 6, 0, Math.PI * 2);
  ctx.fillStyle = pal.bg;
  ctx.fill();
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx2 - 3.5, cyTop);
  ctx.lineTo(cx2 + 3.5, cyTop);
  ctx.moveTo(cx2, cyTop - 3.5);
  ctx.lineTo(cx2, cyTop + 3.5);
  ctx.stroke();

  // Junction dot on bottom wire
  ctx.beginPath();
  ctx.arc(cx2, cyBot, 2.8, 0, Math.PI * 2);
  ctx.fillStyle = pal.emerald;
  ctx.fill();

  // Channel W boxes
  for (const cy of [cyTop, cyBot]) {
    drawRoundedRect(ctx, cx3 - 10, cy - 8, 20, 16, 4);
    ctx.fillStyle = pal.bgSubtle;
    ctx.fill();
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.font = `700 8.5px ${FONT_MONO}`;
    ctx.fillStyle = pal.ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('W', cx3, cy + 0.5);
  }

  // Input labels u1 (W^-) and u2 (W^+)
  ctx.font = `700 8.5px ${FONT_MONO}`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = pal.amber;
  ctx.fillText('W⁻', cx1 - 4, cyTop);
  ctx.fillStyle = pal.emerald;
  ctx.fillText('W⁺', cx1 - 4, cyBot);

  // One-step capacities readout at bottom
  const pol1 =
    state.channelType === 'awgn'
      ? polarizeAwgnGa(1, state.snrDb)
      : polarizeBec(1, state.eps);
  ctx.font = `600 8.5px ${FONT_MONO}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillStyle = pal.amber;
  ctx.fillText(`I⁻=${pol1.capacities[0].toFixed(2)}`, x0 + w * 0.28, y0 + h - 4);
  ctx.fillStyle = pal.emerald;
  ctx.fillText(`I⁺=${pol1.capacities[1].toFixed(2)}`, x0 + w * 0.74, y0 + h - 4);

  ctx.restore();
}

function drawConvergenceAndFramePanel(ctx, x0, y0, w, h, pal, state, pol, history, frame, stackedCompact) {
  const compact = w < 260 || stackedCompact;
  const topH = Math.round(h * (stackedCompact ? 0.54 : 0.56));
  const botY0 = y0 + topH;
  const botH = h - topH;

  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, y0, w, h);
  ctx.clip();

  // --- Upper: Butterfly (desktop wide) + Polarization Convergence Curves (n = 1..8) ---
  const showButterfly = !stackedCompact && w >= 285;
  const bfW = showButterfly ? 96 : 0;
  if (showButterfly) {
    drawButterflyMini(ctx, x0 + 2, y0, bfW - 4, topH - 2, pal, state, pol);
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x0 + bfW, y0 + 8);
    ctx.lineTo(x0 + bfW, y0 + topH - 8);
    ctx.stroke();
  }

  const cx0 = x0 + bfW;
  const cw = w - bfW;
  const padL = compact ? 30 : 34;
  const padR = 10;
  const padT = compact ? 25 : 28;
  const padB = compact ? 18 : 20;
  const plotX = cx0 + padL;
  const plotY = y0 + padT;
  const plotW = Math.max(60, cw - padL - padR);
  const plotH = Math.max(40, topH - padT - padB);

  // Title & micro legend
  ctx.font = `700 ${compact ? 9.5 : 10.5}px ${FONT_SANS}`;
  ctx.fillStyle = pal.ink2;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(compact ? '极化收敛 (n=1..8)' : '两极分化收敛 (n=1→8)', cx0 + 8, y0 + 6);

  // Right-aligned legend for Good / Mid / Bad
  const legY = y0 + (compact ? 11 : 12);
  ctx.font = `600 ${compact ? 8 : 8.5}px ${FONT_SANS}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'right';
  const badCol = pal.isDark ? '#94A3B8' : '#64748B';
  let rx = cx0 + cw - 8;
  for (const item of [
    { label: '坏', col: badCol },
    { label: '过渡', col: pal.amber },
    { label: '好→C', col: pal.emerald },
  ]) {
    ctx.fillStyle = item.col;
    ctx.fillText(item.label, rx, legY);
    const tw = ctx.measureText(item.label).width;
    ctx.fillRect(rx - tw - 9, legY - 1.5, 7, 3);
    rx -= tw + 14;
  }

  // Gridlines 0%, 50%, 100%
  ctx.font = `500 8.5px ${FONT_MONO}`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (const frac of [0, 0.5, 1]) {
    const yy = plotY + (1 - frac) * plotH;
    ctx.strokeStyle = frac === 0 ? pal.axis : pal.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(plotX, yy);
    ctx.lineTo(plotX + plotW, yy);
    ctx.stroke();
    ctx.fillStyle = pal.ink3;
    ctx.fillText(`${Math.round(frac * 100)}%`, plotX - 4, yy);
  }

  const mapX = (nVal) => plotX + ((nVal - 1) / 7) * plotW;
  const mapY = (frac) => plotY + (1 - clamp(frac, 0, 1)) * plotH;

  // Asymptote dashed line at C
  const yC = mapY(pol.baseCapacity);
  ctx.save();
  ctx.strokeStyle = pal.emerald;
  ctx.globalAlpha = 0.45;
  ctx.setLineDash([3, 3]);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(plotX, yC);
  ctx.lineTo(plotX + plotW, yC);
  ctx.stroke();
  ctx.restore();

  // Unpolarized transition area fill
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < history.length; i++) {
    const xx = mapX(history[i].n);
    const yy = mapY(history[i].midFrac);
    if (i === 0) ctx.moveTo(xx, yy);
    else ctx.lineTo(xx, yy);
  }
  ctx.lineTo(mapX(8), plotY + plotH);
  ctx.lineTo(mapX(1), plotY + plotH);
  ctx.closePath();
  ctx.fillStyle = pal.amberSoft;
  ctx.fill();
  ctx.restore();

  // Draw the 3 convergence curves
  const drawSeries = (key, color, lineW) => {
    ctx.beginPath();
    for (let i = 0; i < history.length; i++) {
      const xx = mapX(history[i].n);
      const yy = mapY(history[i][key]);
      if (i === 0) ctx.moveTo(xx, yy);
      else ctx.lineTo(xx, yy);
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = lineW;
    ctx.stroke();
  };
  drawSeries('badFrac', badCol, 1.4);
  drawSeries('midFrac', pal.amber, 1.8);
  drawSeries('goodFrac', pal.emerald, 2.0);

  // Highlight active n vertical marker + dots
  const curPt = history[pol.n - 1];
  const curX = mapX(pol.n);
  ctx.save();
  ctx.strokeStyle = pal.accent;
  ctx.setLineDash([2, 2]);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(curX, plotY);
  ctx.lineTo(curX, plotY + plotH);
  ctx.stroke();
  ctx.setLineDash([]);
  for (const [val, col] of [
    [curPt.goodFrac, pal.emerald],
    [curPt.midFrac, pal.amber],
    [curPt.badFrac, badCol],
  ]) {
    ctx.beginPath();
    ctx.arc(curX, mapY(val), 3.1, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.strokeStyle = pal.bg;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.restore();

  // X ticks n=1..8
  ctx.font = `500 8.5px ${FONT_MONO}`;
  ctx.fillStyle = pal.ink3;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  for (const nTick of [1, 2, 4, 6, 8]) {
    ctx.fillText(`n=${nTick}`, mapX(nTick), plotY + plotH + 3);
  }

  // --- Lower: Real-Time Encode -> Channel -> SC Decode Bit Stream ---
  ctx.strokeStyle = pal.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x0 + 8, botY0 + 1);
  ctx.lineTo(x0 + w - 8, botY0 + 1);
  ctx.stroke();

  const headerY = botY0 + 8;
  ctx.font = `700 ${compact ? 9.5 : 10.5}px ${FONT_SANS}`;
  ctx.fillStyle = pal.ink;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(`实时 SC 译码 (K=${frame.K})`, x0 + 10, headerY);

  // Status badge top-right
  const ok = frame.frameSuccess;
  const badgeCol = ok ? pal.emerald : pal.crimson;
  const badgeSoft = ok ? pal.emeraldSoft : pal.crimsonSoft;
  const badgeText = ok
    ? '✓ 0 误码 · 成功'
    : frame.erasedInfoCount > 0 && frame.bitErrors === 0
      ? `✕ ${frame.erasedInfoCount} 位擦除`
      : `✕ ${frame.bitErrors}/${frame.K} 误码`;
  ctx.font = `700 9px ${FONT_MONO}`;
  const bw = ctx.measureText(badgeText).width + 12;
  const bh = 16;
  const bx = x0 + w - bw - 10;
  const by = headerY - 2;
  drawRoundedRect(ctx, bx, by, bw, bh, 5);
  ctx.fillStyle = badgeSoft;
  ctx.fill();
  ctx.strokeStyle = badgeCol;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = badgeCol;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(badgeText, bx + bw * 0.5, by + bh * 0.5 + 0.5);

  // Bit-stream 3-row visual comparison
  const labelW = compact ? 38 : 44;
  const stripX = x0 + 10 + labelW;
  const stripW = Math.max(80, w - 20 - labelW);
  const maxShow = Math.min(frame.K, Math.max(8, Math.floor(stripW / (compact ? 11 : 12.5))));
  const cellGap = 2;
  const cellW = Math.min(16, (stripW - cellGap * (maxShow - 1)) / maxShow);
  const rowTop = botY0 + (compact ? 28 : 30);
  const rowH = Math.min(18, Math.max(12, (botH - 48) / 3));
  const rowGap = Math.max(3, Math.min(5, (botH - 44 - rowH * 3) / 2));

  const rowMeta = [
    { name: 'Tx u_A', y: rowTop },
    { name: frame.channelType === 'bec' ? 'Ch 擦除' : 'Ch LLR', y: rowTop + rowH + rowGap },
    { name: 'SC û_A', y: rowTop + 2 * (rowH + rowGap) },
  ];

  ctx.textBaseline = 'middle';
  for (let r = 0; r < 3; r++) {
    ctx.font = `600 8.5px ${FONT_MONO}`;
    ctx.fillStyle = pal.ink2;
    ctx.textAlign = 'left';
    ctx.fillText(rowMeta[r].name, x0 + 10, rowMeta[r].y + rowH * 0.5);
  }

  // Show up to maxShow evenly sampled or leading info bits (and corresponding codeword slots for row 2)
  for (let j = 0; j < maxShow; j++) {
    const cx = stripX + j * (cellW + cellGap);
    const txBit = frame.infoBitsTx[j];
    const rxBit = frame.infoBitsRx[j];
    const isErr = rxBit !== txBit;

    // Row 1: Tx info bit
    drawRoundedRect(ctx, cx, rowMeta[0].y, cellW, rowH, 3);
    ctx.fillStyle = txBit ? pal.accentSoft : pal.bgSubtle;
    ctx.fill();
    ctx.strokeStyle = txBit ? pal.accent : pal.grid;
    ctx.lineWidth = 0.9;
    ctx.stroke();
    if (cellW >= 9.5) {
      ctx.font = `700 8.5px ${FONT_MONO}`;
      ctx.fillStyle = txBit ? pal.accent : pal.ink2;
      ctx.textAlign = 'center';
      ctx.fillText(String(txBit), cx + cellW * 0.5, rowMeta[0].y + rowH * 0.5 + 0.5);
    }

    // Row 2: Channel observation snapshot (first maxShow codeword symbols)
    const chIdx = Math.min(frame.N - 1, Math.floor((j * frame.N) / maxShow));
    drawRoundedRect(ctx, cx, rowMeta[1].y, cellW, rowH, 3);
    if (frame.channelType === 'bec') {
      const obs = frame.channelObs[chIdx];
      const erased = obs !== 0 && obs !== 1;
      ctx.fillStyle = erased ? pal.amberSoft : pal.bgSubtle;
      ctx.fill();
      ctx.strokeStyle = erased ? pal.amber : pal.grid;
      ctx.lineWidth = 0.9;
      ctx.stroke();
      if (cellW >= 9.5) {
        ctx.font = `700 8.5px ${FONT_MONO}`;
        ctx.fillStyle = erased ? pal.amber : pal.ink2;
        ctx.textAlign = 'center';
        ctx.fillText(erased ? '?' : String(obs), cx + cellW * 0.5, rowMeta[1].y + rowH * 0.5 + 0.5);
      }
    } else {
      const llr = frame.channelObs[chIdx];
      const hardBit = llr < 0 ? 1 : 0;
      const chErr = hardBit !== frame.codeword[chIdx];
      const conf = clamp(Math.abs(llr) / 6, 0.18, 1);
      ctx.fillStyle = chErr
        ? pal.crimsonSoft
        : pal.isDark
          ? `rgba(56,189,248,${(0.12 + 0.35 * conf).toFixed(2)})`
          : `rgba(3,105,161,${(0.08 + 0.25 * conf).toFixed(2)})`;
      ctx.fill();
      ctx.strokeStyle = chErr ? pal.crimson : pal.cyan;
      ctx.lineWidth = 0.9;
      ctx.stroke();
      if (cellW >= 9.5) {
        ctx.font = `700 8.5px ${FONT_MONO}`;
        ctx.fillStyle = chErr ? pal.crimson : pal.cyan;
        ctx.textAlign = 'center';
        ctx.fillText(llr >= 0 ? '+' : '-', cx + cellW * 0.5, rowMeta[1].y + rowH * 0.5 + 0.5);
      }
    }

    // Row 3: SC decoded info bit
    drawRoundedRect(ctx, cx, rowMeta[2].y, cellW, rowH, 3);
    ctx.fillStyle = isErr ? pal.crimsonSoft : pal.emeraldSoft;
    ctx.fill();
    ctx.strokeStyle = isErr ? pal.crimson : pal.emerald;
    ctx.lineWidth = 1;
    ctx.stroke();
    if (cellW >= 9.5) {
      ctx.font = `700 8.5px ${FONT_MONO}`;
      ctx.fillStyle = isErr ? pal.crimson : pal.emerald;
      ctx.textAlign = 'center';
      ctx.fillText(String(rxBit), cx + cellW * 0.5, rowMeta[2].y + rowH * 0.5 + 0.5);
    }
  }

  // Bottom micro summary line
  const footY = y0 + h - 6;
  ctx.font = `500 ${compact ? 8.5 : 9}px ${FONT_MONO}`;
  ctx.fillStyle = pal.ink3;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  const detailLine =
    frame.channelType === 'bec'
      ? `信道擦除 ${frame.channelErasures}/${frame.N} 位 → SC 还原 ${frame.K - frame.bitErrors}/${frame.K} 信息位`
      : `信道硬判误码 ${frame.rawHardErrors}/${frame.N} → SC 译码后 ${frame.bitErrors}/${frame.K} 误码`;
  ctx.fillText(detailLine, x0 + 10, footY);

  ctx.restore();
}

function drawModePolar(ctx, width, height, pal, state, pol, sel, history, frame, hitBoxOut) {
  ctx.fillStyle = pal.bg;
  ctx.fillRect(0, 0, width, height);

  if (width >= 520) {
    const leftW = Math.round(width * 0.54);
    const rightW = width - leftW;
    drawSubchannelSpectrumPanel(ctx, 0, 0, leftW, height, pal, state, pol, sel, hitBoxOut);

    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(leftW + 0.5, 8);
    ctx.lineTo(leftW + 0.5, height - 8);
    ctx.stroke();

    drawConvergenceAndFramePanel(ctx, leftW, 0, rightW, height, pal, state, pol, history, frame, false);
  } else {
    const topH = Math.round(height * 0.49);
    const botH = height - topH;
    drawSubchannelSpectrumPanel(ctx, 0, 0, width, topH, pal, state, pol, sel, hitBoxOut);

    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(8, topH + 0.5);
    ctx.lineTo(width - 8, topH + 0.5);
    ctx.stroke();

    drawConvergenceAndFramePanel(ctx, 0, topH, width, botH, pal, state, pol, history, frame, true);
  }
}

// ============================================================================
// Mode B Renderer: Shannon Limit Phase Diagram + BER Waterfall & Binary Entropy
// ============================================================================

function drawShannonPhasePanel(ctx, x0, y0, w, h, pal, state, sh) {
  const compact = w < 290 || h < 220;
  const padL = compact ? 34 : 40;
  const padR = 14;
  const padT = compact ? 28 : 32;
  const padB = compact ? 26 : 30;
  const plotX = x0 + padL;
  const plotY = y0 + padT;
  const plotW = Math.max(80, w - padL - padR);
  const plotH = Math.max(60, h - padT - padB);

  const ebMin = -3.0;
  const ebMax = 24.0;
  const etaMax = 9.0;

  const mapX = (ebDb) => plotX + ((ebDb - ebMin) / (ebMax - ebMin)) * plotW;
  const mapY = (eta) => plotY + (1 - clamp(eta / etaMax, 0, 1)) * plotH;

  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, y0, w, h);
  ctx.clip();

  // Title
  ctx.font = `700 ${compact ? 10 : 11.5}px ${FONT_SANS}`;
  ctx.fillStyle = pal.ink;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(compact ? '香农极限相图 (η vs E_b/N_0)' : '香农极限相图：频谱效率 η vs E_b/N_0 (dB)', x0 + 10, y0 + 7);

  // Sample exact Shannon limit curve eta in [0, etaMax]
  const steps = 120;
  const curvePts = [];
  for (let i = 0; i <= steps; i++) {
    const eta = (i / steps) * etaMax;
    const eb = shannonLimitEbN0Db(eta);
    curvePts.push({ eta, eb, x: mapX(eb), y: mapY(eta) });
  }

  // Clip plot interior for shaded regions & curves
  ctx.save();
  ctx.beginPath();
  ctx.rect(plotX, plotY, plotW, plotH);
  ctx.clip();

  // Achievable region (right of curve, R < C)
  ctx.beginPath();
  ctx.moveTo(plotX + plotW, plotY + plotH);
  ctx.lineTo(curvePts[0].x, curvePts[0].y);
  for (let i = 1; i < curvePts.length; i++) ctx.lineTo(curvePts[i].x, curvePts[i].y);
  ctx.lineTo(plotX + plotW, plotY);
  ctx.closePath();
  ctx.fillStyle = pal.emeraldSoft;
  ctx.fill();

  // Physical forbidden zone (left of curve, R > C)
  ctx.beginPath();
  ctx.moveTo(plotX, plotY + plotH);
  ctx.lineTo(curvePts[0].x, curvePts[0].y);
  for (let i = 1; i < curvePts.length; i++) ctx.lineTo(curvePts[i].x, curvePts[i].y);
  ctx.lineTo(plotX, plotY);
  ctx.closePath();
  ctx.fillStyle = pal.crimsonSoft;
  ctx.fill();

  // Gridlines
  for (const ebTick of [0, 6, 12, 18, 24]) {
    const xx = mapX(ebTick);
    ctx.strokeStyle = ebTick === 0 ? pal.axis : pal.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(xx, plotY);
    ctx.lineTo(xx, plotY + plotH);
    ctx.stroke();
  }
  for (const etaTick of [0, 2, 4, 6, 8]) {
    const yy = mapY(etaTick);
    ctx.strokeStyle = etaTick === 0 ? pal.axis : pal.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(plotX, yy);
    ctx.lineTo(plotX + plotW, yy);
    ctx.stroke();
  }

  // -1.59 dB Ultimate Shannon Limit vertical asymptote
  const limX = mapX(SHANNON_LIMIT_DB);
  ctx.save();
  ctx.strokeStyle = pal.crimson;
  ctx.lineWidth = 1.3;
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  ctx.moveTo(limX, plotY);
  ctx.lineTo(limX, plotY + plotH);
  ctx.stroke();
  ctx.restore();

  // Shannon boundary curve
  ctx.beginPath();
  for (let i = 0; i < curvePts.length; i++) {
    if (i === 0) ctx.moveTo(curvePts[i].x, curvePts[i].y);
    else ctx.lineTo(curvePts[i].x, curvePts[i].y);
  }
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Zone labels inside plot (placed safely in open corners, clear of asymptote & curve)
  ctx.font = `700 ${compact ? 9 : 10}px ${FONT_SANS}`;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillStyle = pal.crimson;
  ctx.fillText('物理禁区 (R > C)', limX + 6, plotY + 7);

  ctx.textBaseline = 'bottom';
  ctx.textAlign = 'right';
  ctx.fillStyle = pal.emerald;
  ctx.fillText('可靠通信可达区 (R < C)', plotX + plotW - 8, plotY + plotH - 8);

  // -1.59 dB callout tag beside the red asymptote in the open upper-left zone (zero curve overlap)
  const limTag = '← -1.59 dB (ln 2)';
  ctx.font = `700 8.5px ${FONT_MONO}`;
  const limTagW = ctx.measureText(limTag).width + 8;
  const limTagH = 14;
  const limTagX = limX + 5;
  const limTagY = plotY + (compact ? 21 : 23);
  drawRoundedRect(ctx, limTagX, limTagY, limTagW, limTagH, 3.5);
  ctx.fillStyle = pal.bg;
  ctx.globalAlpha = 0.82;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = pal.crimson;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(limTag, limTagX + 4, limTagY + limTagH * 0.5 + 0.5);

  // Operating point & Shannon gap bracket
  const etaOp = state.etaTarget;
  const ebOpDb = 10 * Math.log10(Math.max(1e-6, sh.snrLin / Math.max(0.05, etaOp)));
  const ebReqDb = shannonLimitEbN0Db(etaOp);
  const gapDb = ebOpDb - ebReqDb;
  const achievable = gapDb >= -1e-6;

  const opX = clamp(mapX(ebOpDb), plotX + 4, plotX + plotW - 4);
  const opY = mapY(etaOp);
  const reqX = clamp(mapX(ebReqDb), plotX + 2, plotX + plotW - 2);

  // Horizontal gap line to Shannon limit curve
  ctx.save();
  ctx.strokeStyle = achievable ? pal.emerald : pal.crimson;
  ctx.lineWidth = 1.6;
  ctx.setLineDash([3, 3]);
  ctx.beginPath();
  ctx.moveTo(reqX, opY);
  ctx.lineTo(opX, opY);
  ctx.stroke();
  ctx.setLineDash([]);

  // Boundary intercept dot
  ctx.beginPath();
  ctx.arc(reqX, opY, 3.5, 0, Math.PI * 2);
  ctx.fillStyle = pal.bg;
  ctx.fill();
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Operating point star
  drawStar(ctx, opX, opY, 6.5, 3.0);
  ctx.fillStyle = achievable ? pal.emerald : pal.crimson;
  ctx.fill();
  ctx.strokeStyle = pal.bg;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Gap badge near operating point
  const gapLabel = achievable
    ? `裕度 +${gapDb.toFixed(1)} dB`
    : `超限 ${gapDb.toFixed(1)} dB`;
  ctx.font = `700 9px ${FONT_MONO}`;
  const gw = ctx.measureText(gapLabel).width + 10;
  const gh = 16;
  const gx = clamp((opX + reqX) * 0.5 - gw * 0.5, plotX + 4, plotX + plotW - gw - 4);
  const gy = opY > plotY + 26 ? opY - gh - 7 : opY + 9;
  drawRoundedRect(ctx, gx, gy, gw, gh, 4);
  ctx.fillStyle = pal.bg;
  ctx.globalAlpha = 0.94;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = achievable ? pal.emerald : pal.crimson;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = achievable ? pal.emerald : pal.crimson;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(gapLabel, gx + gw * 0.5, gy + gh * 0.5 + 0.5);
  ctx.restore();

  ctx.restore(); // end plot clip

  // Axis frame & tick labels
  ctx.strokeStyle = pal.axis;
  ctx.lineWidth = 1;
  ctx.strokeRect(plotX, plotY, plotW, plotH);

  ctx.font = `500 8.5px ${FONT_MONO}`;
  ctx.fillStyle = pal.ink3;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (const etaTick of [0, 2, 4, 6, 8]) {
    ctx.fillText(String(etaTick), plotX - 5, mapY(etaTick));
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  for (const ebTick of [0, 6, 12, 18, 24]) {
    ctx.fillText(`${ebTick}`, mapX(ebTick), plotY + plotH + 4);
  }
  ctx.font = `600 8.5px ${FONT_SANS}`;
  ctx.fillStyle = pal.ink2;
  ctx.textAlign = 'right';
  ctx.fillText('E_b/N_0 (dB)', plotX + plotW, plotY + plotH + 15);

  ctx.restore();
}

function drawWaterfallAndEntropyPanel(ctx, x0, y0, w, h, pal, state, sh, stackedCompact) {
  const compact = w < 270 || stackedCompact;
  const topH = Math.round(h * 0.65);
  const botY0 = y0 + topH;
  const botH = h - topH;

  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, y0, w, h);
  ctx.clip();

  // --- Upper: BER Waterfall (Uncoded BPSK erfc vs PPV Finite-Blocklength Polar Reference) ---
  const padL = compact ? 38 : 42;
  const padR = 12;
  const padT = compact ? 32 : 36;
  const padB = compact ? 18 : 20;
  const plotX = x0 + padL;
  const plotY = y0 + padT;
  const plotW = Math.max(70, w - padL - padR);
  const plotH = Math.max(50, topH - padT - padB);

  const ebMin = -1.0;
  const ebMax = 11.0;
  const logMin = -6;
  const logMax = 0;

  const mapX = (db) => plotX + ((db - ebMin) / (ebMax - ebMin)) * plotW;
  const mapY = (ber) => {
    const lg = clamp(Math.log10(Math.max(1e-12, ber)), logMin, logMax);
    return plotY + ((logMax - lg) / (logMax - logMin)) * plotH;
  };

  // Title + clarity subtitle distinguishing PPV theoretical reference vs Mode A live SC simulation
  ctx.font = `700 ${compact ? 9.5 : 10.5}px ${FONT_SANS}`;
  ctx.fillStyle = pal.ink;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('误码瀑布：无编码 BPSK vs 极化码 (PPV 理论参考 R=0.5)', x0 + 10, y0 + 5);

  // Legend row 2
  const legY = y0 + (compact ? 21 : 23);
  ctx.font = `600 ${compact ? 8 : 8.5}px ${FONT_MONO}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  let lx = x0 + 10;
  const wfItems = [
    { label: 'BPSK', col: pal.amber },
    { label: 'N=64', col: pal.cyan },
    { label: 'N=256', col: pal.accent },
    { label: 'N=1024', col: pal.emerald },
  ];
  for (const item of wfItems) {
    ctx.fillStyle = item.col;
    ctx.fillRect(lx, legY - 1.5, 8, 3);
    ctx.fillStyle = pal.ink2;
    ctx.fillText(item.label, lx + 11, legY);
    lx += ctx.measureText(item.label).width + (compact ? 17 : 20);
  }

  // Grid & log Y ticks (10^0, 10^-2, 10^-4, 10^-6)
  ctx.font = `500 8.5px ${FONT_MONO}`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (const exp of [0, -2, -4, -6]) {
    const yy = plotY + ((logMax - exp) / (logMax - logMin)) * plotH;
    ctx.strokeStyle = exp === -6 ? pal.axis : pal.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(plotX, yy);
    ctx.lineTo(plotX + plotW, yy);
    ctx.stroke();
    ctx.fillStyle = pal.ink3;
    ctx.fillText(exp === 0 ? '1' : `1e${exp}`, plotX - 4, yy);
  }

  // X gridlines
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  for (const db of [0, 3, 6, 9]) {
    const xx = mapX(db);
    ctx.strokeStyle = db === 0 ? pal.crimson : pal.grid;
    ctx.lineWidth = 1;
    if (db === 0) ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(xx, plotY);
    ctx.lineTo(xx, plotY + plotH);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = db === 0 ? pal.crimson : pal.ink3;
    ctx.fillText(`${db}dB`, xx, plotY + plotH + 3);
  }

  // Clip plot area for curves
  ctx.save();
  ctx.beginPath();
  ctx.rect(plotX, plotY, plotW, plotH);
  ctx.clip();

  const drawCurve = (fn, color, lineW, dashed = false) => {
    ctx.beginPath();
    let started = false;
    const S = 84;
    for (let i = 0; i <= S; i++) {
      const db = ebMin + (i / S) * (ebMax - ebMin);
      const ber = fn(db);
      if (ber < 1e-7 && started) {
        ctx.lineTo(mapX(db), plotY + plotH + 4);
        break;
      }
      const xx = mapX(db);
      const yy = mapY(ber);
      if (!started) {
        ctx.moveTo(xx, yy);
        started = true;
      } else {
        ctx.lineTo(xx, yy);
      }
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = lineW;
    if (dashed) ctx.setLineDash([4, 3]);
    ctx.stroke();
    ctx.setLineDash([]);
  };

  drawCurve((db) => bpskUncodedBer(db), pal.amber, 1.8, true);
  drawCurve((db) => finiteBlocklengthBer(db, 64, 0.5), pal.cyan, 1.7, false);
  drawCurve((db) => finiteBlocklengthBer(db, 256, 0.5), pal.accent, 1.9, false);
  drawCurve((db) => finiteBlocklengthBer(db, 1024, 0.5), pal.emerald, 2.1, false);

  // Current operating E_b/N_0 vertical cursor (if within plot range)
  const ebOpDb = 10 * Math.log10(Math.max(1e-6, sh.snrLin / Math.max(0.05, state.etaTarget)));
  if (ebOpDb >= ebMin && ebOpDb <= ebMax) {
    const cx = mapX(ebOpDb);
    ctx.strokeStyle = pal.ink2;
    ctx.setLineDash([2, 2]);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx, plotY);
    ctx.lineTo(cx, plotY + plotH);
    ctx.stroke();
    ctx.setLineDash([]);

    const bBer = bpskUncodedBer(ebOpDb);
    ctx.beginPath();
    ctx.arc(cx, mapY(bBer), 3.2, 0, Math.PI * 2);
    ctx.fillStyle = pal.amber;
    ctx.fill();
  }

  // Callout directly beside 0 dB red dashed Shannon limit line in the open upper corridor above BER=0.1
  const shTag = '← 0 dB: R=0.5 香农限';
  ctx.font = `600 8.5px ${FONT_SANS}`;
  const shTagW = ctx.measureText(shTag).width + 8;
  const shTagH = 13;
  const shTagX = mapX(0) + 5;
  const shTagY = plotY + 2;
  drawRoundedRect(ctx, shTagX, shTagY, shTagW, shTagH, 3);
  ctx.fillStyle = pal.bg;
  ctx.globalAlpha = 0.86;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = pal.crimson;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(shTag, shTagX + 4, shTagY + shTagH * 0.5 + 0.5);

  ctx.restore(); // end clip

  // --- Lower: Binary Entropy H_2(p) & BSC Capacity 1 - H_2(p) ---
  ctx.strokeStyle = pal.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x0 + 8, botY0 + 1);
  ctx.lineTo(x0 + w - 8, botY0 + 1);
  ctx.stroke();

  const ePadL = compact ? 38 : 42;
  const ePadR = 12;
  const ePadT = 20;
  const ePadB = 16;
  const eX = x0 + ePadL;
  const eY = botY0 + ePadT;
  const eW = Math.max(70, w - ePadL - ePadR);
  const eH = Math.max(28, botH - ePadT - ePadB);

  const pBpsk = clamp(bpskUncodedBer(ebOpDb), 1e-6, 0.5);
  const bsc = bscMutualInfo(pBpsk, 0.5);

  ctx.font = `700 ${compact ? 9 : 9.5}px ${FONT_SANS}`;
  ctx.fillStyle = pal.ink2;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('二进制熵 H₂(p) 与 BSC 容量', x0 + 10, botY0 + 5);

  ctx.font = `600 8.5px ${FONT_MONO}`;
  ctx.fillStyle = pal.accent;
  ctx.textAlign = 'right';
  ctx.fillText(`p=${pBpsk < 0.001 ? pBpsk.toExponential(1) : pBpsk.toFixed(3)} · H₂=${bsc.hCond.toFixed(2)}`, x0 + w - 10, botY0 + 5);

  // Baseline & top line
  ctx.strokeStyle = pal.axis;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(eX, eY + eH);
  ctx.lineTo(eX + eW, eY + eH);
  ctx.stroke();

  ctx.strokeStyle = pal.grid;
  ctx.beginPath();
  ctx.moveTo(eX, eY);
  ctx.lineTo(eX + eW, eY);
  ctx.stroke();

  // H_2(p) curve & 1 - H_2(p) dashed curve
  ctx.beginPath();
  for (let i = 0; i <= 60; i++) {
    const p = i / 60;
    const xx = eX + p * eW;
    const yy = eY + (1 - binaryEntropy(p)) * eH;
    if (i === 0) ctx.moveTo(xx, yy);
    else ctx.lineTo(xx, yy);
  }
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = 1.8;
  ctx.stroke();

  ctx.beginPath();
  for (let i = 0; i <= 60; i++) {
    const p = i / 60;
    const xx = eX + p * eW;
    const yy = eY + binaryEntropy(p) * eH;
    if (i === 0) ctx.moveTo(xx, yy);
    else ctx.lineTo(xx, yy);
  }
  ctx.strokeStyle = pal.emerald;
  ctx.setLineDash([3, 3]);
  ctx.lineWidth = 1.3;
  ctx.stroke();
  ctx.setLineDash([]);

  // Current p_BPSK point marker on H_2(p)
  const px = eX + pBpsk * eW;
  const py = eY + (1 - bsc.hCond) * eH;
  ctx.beginPath();
  ctx.arc(px, py, 3.6, 0, Math.PI * 2);
  ctx.fillStyle = pal.accent;
  ctx.fill();
  ctx.strokeStyle = pal.bg;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Ticks
  ctx.font = `500 8px ${FONT_MONO}`;
  ctx.fillStyle = pal.ink3;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText('1', eX - 4, eY);
  ctx.fillText('0', eX - 4, eY + eH);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('0', eX, eY + eH + 3);
  ctx.fillText('p=0.5', eX + eW * 0.5, eY + eH + 3);
  ctx.fillText('1', eX + eW, eY + eH + 3);

  ctx.restore();
}

function drawModeShannon(ctx, width, height, pal, state, sh) {
  ctx.fillStyle = pal.bg;
  ctx.fillRect(0, 0, width, height);

  if (width >= 520) {
    const leftW = Math.round(width * 0.51);
    const rightW = width - leftW;
    drawShannonPhasePanel(ctx, 0, 0, leftW, height, pal, state, sh);

    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(leftW + 0.5, 8);
    ctx.lineTo(leftW + 0.5, height - 8);
    ctx.stroke();

    drawWaterfallAndEntropyPanel(ctx, leftW, 0, rightW, height, pal, state, sh, false);
  } else {
    const topH = Math.round(height * 0.48);
    const botH = height - topH;
    drawShannonPhasePanel(ctx, 0, 0, width, topH, pal, state, sh);

    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(8, topH + 0.5);
    ctx.lineTo(width - 8, topH + 0.5);
    ctx.stroke();

    drawWaterfallAndEntropyPanel(ctx, 0, topH, width, botH, pal, state, sh, true);
  }
}

// ============================================================================
// Interactive Lab Mount & Lifecycle
// ============================================================================

export function mountShannonPolarLab(containerEl) {
  ensurePolarStyles();

  const shell = createLabShell(containerEl, {
    title: '实时仿真 · 香农信道容量极限与 5G 极化码信道极化',
    badge: '信息论 / 5G 极化码',
    formula: FORMULA_POLAR,
    hint: HINT_POLAR,
    stageClass: 'af-sb-stage--lab af-sb-stage--polar',
  });

  // Insert dual-mode tab bar inside header
  const tabBar = document.createElement('div');
  tabBar.className = 'af-sb-tabs';
  tabBar.innerHTML = `
    <button type="button" class="af-sb-tab is-active" data-mode="polar">Arikan 信道极化与实时 SC 译码</button>
    <button type="button" class="af-sb-tab" data-mode="shannon">香农-哈特利容量极限与误码瀑布</button>
  `;
  const badgeEl = shell.headEl.querySelector('.af-sb-badge');
  shell.headEl.insertBefore(tabBar, badgeEl);

  const state = {
    mode: 'polar',
    // Mode A
    channelType: 'bec', // 'bec' | 'awgn'
    n: 6,
    eps: 0.35,
    snrDb: 2.0,
    rate: 0.5,
    sortByCap: false,
    playingPolar: false,
    polarAnimAcc: 0,
    frameSeed: 2026051,
    hoveredOrigIdx: null,
    // Mode B
    B: 100,
    shSnrDb: 18.0,
    etaTarget: 4.8,
  };

  // Cached Mode A computations so slider drags & redraws stay silky smooth
  let cachedPol = null;
  let cachedSel = null;
  let cachedHistory = null;
  let cachedHistoryKey = '';
  let cachedFrame = null;
  const hitBox = { plotX: 0, plotY: 0, plotW: 1, plotH: 1, orderIndices: [] };

  function refreshPolarCache(forceNewFrame = false) {
    const noiseParam = state.channelType === 'awgn' ? state.snrDb : state.eps;
    cachedPol =
      state.channelType === 'awgn'
        ? polarizeAwgnGa(state.n, state.snrDb)
        : polarizeBec(state.n, state.eps);
    const K = clamp(Math.round(state.rate * cachedPol.N), 1, cachedPol.N);
    cachedSel = selectInfoSet(cachedPol.capacities, K);

    const hKey = `${state.channelType}:${noiseParam.toFixed(3)}`;
    if (hKey !== cachedHistoryKey) {
      cachedHistory = computePolarizationHistory(state.channelType, noiseParam, 8);
      cachedHistoryKey = hKey;
    }

    if (
      forceNewFrame ||
      !cachedFrame ||
      cachedFrame.n !== state.n ||
      cachedFrame.channelType !== state.channelType ||
      Math.abs(cachedFrame.noiseParam - noiseParam) > 1e-6 ||
      cachedFrame.K !== K
    ) {
      cachedFrame = simulatePolarFrame({
        n: state.n,
        channelType: state.channelType,
        noiseParam,
        rate: state.rate,
        seed: state.frameSeed,
      });
    }
  }

  // Build Controls DOM for both modes
  shell.controlsEl.innerHTML = `
    <div class="af-sb-presets" data-panel="polar">
      <button type="button" class="af-sb-btn is-active" data-ch="bec">BEC 擦除信道 (解析精确)</button>
      <button type="button" class="af-sb-btn" data-ch="awgn">BI-AWGN 高斯信道 (5G 模型)</button>
      <button type="button" class="af-sb-btn" data-act="play-polar">▶ 播放极化演进</button>
      <button type="button" class="af-sb-btn" data-act="toggle-sort">按自然序</button>
      <button type="button" class="af-sb-btn is-on" data-act="sim-frame">⚡ 编码并 SC 译码一帧</button>
    </div>
    <div class="af-sb-ctrl" data-panel="polar">
      <label for="af-sp-n">极化阶数 n</label>
      <input id="af-sp-n" type="range" min="1" max="8" step="1" value="6" />
      <span class="af-sb-val" data-val="n">n=6 (64)</span>
    </div>
    <div class="af-sb-ctrl" data-panel="polar">
      <label for="af-sp-noise" data-lbl="noise">擦除率 ε</label>
      <input id="af-sp-noise" type="range" min="0.05" max="0.85" step="0.01" value="0.35" />
      <span class="af-sb-val" data-val="noise">0.35</span>
    </div>
    <div class="af-sb-ctrl" data-panel="polar">
      <label for="af-sp-rate">码率 R=K/N</label>
      <input id="af-sp-rate" type="range" min="0.10" max="0.90" step="0.02" value="0.50" />
      <span class="af-sb-val" data-val="rate">0.50</span>
    </div>

    <div class="af-sb-presets" data-panel="shannon" style="display:none">
      ${SHANNON_PRESETS.map(
        (p) =>
          `<button type="button" class="af-sb-btn${p.id === '5g_indoor' ? ' is-active' : ''}" data-sh-preset="${p.id}">${p.label}</button>`
      ).join('')}
    </div>
    <div class="af-sb-ctrl" data-panel="shannon" style="display:none">
      <label for="af-sp-bw">带宽 B</label>
      <input id="af-sp-bw" type="range" min="5" max="200" step="5" value="100" />
      <span class="af-sb-val" data-val="bw">100 MHz</span>
    </div>
    <div class="af-sb-ctrl" data-panel="shannon" style="display:none">
      <label for="af-sp-snr">信噪比 SNR</label>
      <input id="af-sp-snr" type="range" min="-6" max="30" step="0.5" value="18" />
      <span class="af-sb-val" data-val="snr">18.0 dB</span>
    </div>
    <div class="af-sb-ctrl" data-panel="shannon" style="display:none">
      <label for="af-sp-eta">目标效率 η</label>
      <input id="af-sp-eta" type="range" min="0.2" max="8.0" step="0.1" value="4.8" />
      <span class="af-sb-val" data-val="eta">4.8 b/s/Hz</span>
    </div>
  `;

  const tabBtns = tabBar.querySelectorAll('.af-sb-tab');
  const polarPanels = shell.controlsEl.querySelectorAll('[data-panel="polar"]');
  const shannonPanels = shell.controlsEl.querySelectorAll('[data-panel="shannon"]');

  // Mode A control refs
  const chBtns = shell.controlsEl.querySelectorAll('[data-ch]');
  const playPolarBtn = shell.controlsEl.querySelector('[data-act="play-polar"]');
  const sortBtn = shell.controlsEl.querySelector('[data-act="toggle-sort"]');
  const simFrameBtn = shell.controlsEl.querySelector('[data-act="sim-frame"]');
  const nSlider = shell.controlsEl.querySelector('#af-sp-n');
  const nValEl = shell.controlsEl.querySelector('[data-val="n"]');
  const noiseLblEl = shell.controlsEl.querySelector('[data-lbl="noise"]');
  const noiseSlider = shell.controlsEl.querySelector('#af-sp-noise');
  const noiseValEl = shell.controlsEl.querySelector('[data-val="noise"]');
  const rateSlider = shell.controlsEl.querySelector('#af-sp-rate');
  const rateValEl = shell.controlsEl.querySelector('[data-val="rate"]');

  // Mode B control refs
  const shPresetBtns = shell.controlsEl.querySelectorAll('[data-sh-preset]');
  const bwSlider = shell.controlsEl.querySelector('#af-sp-bw');
  const bwValEl = shell.controlsEl.querySelector('[data-val="bw"]');
  const snrSlider = shell.controlsEl.querySelector('#af-sp-snr');
  const snrValEl = shell.controlsEl.querySelector('[data-val="snr"]');
  const etaSlider = shell.controlsEl.querySelector('#af-sp-eta');
  const etaValEl = shell.controlsEl.querySelector('[data-val="eta"]');

  let rafId = 0;
  let lastTs = 0;
  let disposed = false;

  function syncNoiseSliderForChannel() {
    if (state.channelType === 'bec') {
      noiseLblEl.textContent = '擦除率 ε';
      noiseSlider.min = '0.05';
      noiseSlider.max = '0.85';
      noiseSlider.step = '0.01';
      noiseSlider.value = state.eps.toFixed(2);
      noiseValEl.textContent = state.eps.toFixed(2);
    } else {
      noiseLblEl.textContent = '信噪比 SNR';
      noiseSlider.min = '-3';
      noiseSlider.max = '9';
      noiseSlider.step = '0.2';
      noiseSlider.value = state.snrDb.toFixed(1);
      noiseValEl.textContent = `${state.snrDb.toFixed(1)} dB`;
    }
  }

  function syncShannonPresetHighlight() {
    shPresetBtns.forEach((btn) => {
      const p = SHANNON_PRESETS.find((item) => item.id === btn.dataset.shPreset);
      const match =
        p &&
        Math.abs(state.B - p.B) < 1 &&
        Math.abs(state.shSnrDb - p.snrDb) < 0.3 &&
        Math.abs(state.etaTarget - p.etaTarget) < 0.08;
      btn.classList.toggle('is-active', Boolean(match));
    });
  }

  function updateMetrics(sh) {
    if (state.mode === 'polar') {
      const C = cachedPol.baseCapacity;
      const R = cachedFrame.rate;
      const margin = C - R;
      const curPt = cachedHistory[cachedPol.n - 1];
      const rateClass = margin >= -1e-6 ? 'af-sb-metric--emerald' : 'af-sb-metric--crimson';
      const marginStr = margin >= 0 ? `裕度 +${margin.toFixed(3)}` : `超载 ${margin.toFixed(3)}`;
      const frameClass = cachedFrame.frameSuccess ? 'af-sb-metric--emerald' : 'af-sb-metric--crimson';
      const frameStr = cachedFrame.frameSuccess
        ? `0 / ${cachedFrame.K} 误比特 · 译码成功`
        : `${cachedFrame.bitErrors} / ${cachedFrame.K} 误比特 · 帧失败`;

      shell.metricsEl.innerHTML = `
        <span class="af-sb-metric af-sb-metric--accent">香农容量 C<strong>${C.toFixed(3)} bit/use</strong></span>
        <span class="af-sb-metric ${rateClass}">码率 R (${cachedFrame.K}/${cachedFrame.N})<strong>${R.toFixed(3)} (${marginStr})</strong></span>
        <span class="af-sb-metric af-sb-metric--amber">好 / 未极化 / 坏<strong>${(curPt.goodFrac * 100).toFixed(1)}% / ${(curPt.midFrac * 100).toFixed(1)}% / ${(curPt.badFrac * 100).toFixed(1)}%</strong></span>
        <span class="af-sb-metric ${frameClass}">SC 实时译码<strong>${frameStr}</strong></span>
      `;
    } else {
      const ebOpDb = 10 * Math.log10(Math.max(1e-6, sh.snrLin / Math.max(0.05, state.etaTarget)));
      const ebReqDb = shannonLimitEbN0Db(state.etaTarget);
      const gapDb = ebOpDb - ebReqDb;
      const gapClass = gapDb >= -1e-6 ? 'af-sb-metric--emerald' : 'af-sb-metric--crimson';
      const gapStr =
        gapDb >= 0
          ? `${ebOpDb.toFixed(1)} dB (+${gapDb.toFixed(1)} dB 可达)`
          : `${ebOpDb.toFixed(1)} dB (${gapDb.toFixed(1)} dB 禁区)`;

      shell.metricsEl.innerHTML = `
        <span class="af-sb-metric af-sb-metric--accent">香农容量 C<strong>${sh.capacityMbps.toFixed(1)} Mbps</strong></span>
        <span class="af-sb-metric">极限效率 η_max<strong>${sh.spectralEfficiency.toFixed(2)} bit/s/Hz</strong></span>
        <span class="af-sb-metric ${gapClass}">工作点 E_b/N_0<strong>${gapStr}</strong></span>
        <span class="af-sb-metric af-sb-metric--crimson">香农绝对底线<strong>${SHANNON_LIMIT_DB.toFixed(2)} dB (ln 2)</strong></span>
      `;
    }
  }

  function redraw() {
    if (disposed) return;
    const pal = readThemePalette();
    const { ctx, width, height } = setupCanvasContext(shell.canvas);

    if (state.mode === 'polar') {
      refreshPolarCache(false);
      drawModePolar(ctx, width, height, pal, state, cachedPol, cachedSel, cachedHistory, cachedFrame, hitBox);
      updateMetrics(null);
    } else {
      const sh = shannonHartley(state.B, state.shSnrDb);
      drawModeShannon(ctx, width, height, pal, state, sh);
      updateMetrics(sh);
    }
  }

  function switchMode(nextMode) {
    if (state.mode === nextMode) return;
    state.mode = nextMode;
    tabBtns.forEach((btn) => btn.classList.toggle('is-active', btn.dataset.mode === nextMode));
    polarPanels.forEach((el) => {
      el.style.display = nextMode === 'polar' ? '' : 'none';
    });
    shannonPanels.forEach((el) => {
      el.style.display = nextMode === 'shannon' ? '' : 'none';
    });

    shell.setFormula(nextMode === 'polar' ? FORMULA_POLAR : FORMULA_SHANNON);
    shell.setHint(nextMode === 'polar' ? HINT_POLAR : HINT_SHANNON);
    if (nextMode !== 'polar') {
      state.hoveredOrigIdx = null;
      state.playingPolar = false;
      playPolarBtn.textContent = '▶ 播放极化演进';
      playPolarBtn.classList.remove('is-on');
    }
    redraw();
  }

  // Event bindings: Tabs
  tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => switchMode(btn.dataset.mode));
  });

  // Event bindings: Mode A
  chBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextCh = btn.dataset.ch;
      if (!nextCh || nextCh === state.channelType) return;
      state.channelType = nextCh;
      state.hoveredOrigIdx = null;
      chBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.ch === nextCh));
      syncNoiseSliderForChannel();
      redraw();
    });
  });

  playPolarBtn.addEventListener('click', () => {
    state.playingPolar = !state.playingPolar;
    if (state.playingPolar) {
      if (state.n >= 8) {
        state.n = 1;
        nSlider.value = '1';
        nValEl.textContent = 'n=1 (2)';
        state.hoveredOrigIdx = null;
      }
      state.polarAnimAcc = 0;
    }
    playPolarBtn.textContent = state.playingPolar ? '❚❚ 暂停演进' : '▶ 播放极化演进';
    playPolarBtn.classList.toggle('is-on', state.playingPolar);
    redraw();
  });

  sortBtn.addEventListener('click', () => {
    state.sortByCap = !state.sortByCap;
    sortBtn.textContent = state.sortByCap ? '按容量排序' : '按自然序';
    sortBtn.classList.toggle('is-active', state.sortByCap);
    redraw();
  });

  simFrameBtn.addEventListener('click', () => {
    state.frameSeed = (state.frameSeed + 7919) >>> 0;
    refreshPolarCache(true);
    redraw();
  });

  nSlider.addEventListener('input', () => {
    state.n = Number(nSlider.value);
    nValEl.textContent = `n=${state.n} (${1 << state.n})`;
    state.hoveredOrigIdx = null;
    state.playingPolar = false;
    playPolarBtn.textContent = '▶ 播放极化演进';
    playPolarBtn.classList.remove('is-on');
    redraw();
  });

  noiseSlider.addEventListener('input', () => {
    const v = Number(noiseSlider.value);
    if (state.channelType === 'bec') {
      state.eps = v;
      noiseValEl.textContent = v.toFixed(2);
    } else {
      state.snrDb = v;
      noiseValEl.textContent = `${v.toFixed(1)} dB`;
    }
    redraw();
  });

  rateSlider.addEventListener('input', () => {
    state.rate = Number(rateSlider.value);
    rateValEl.textContent = state.rate.toFixed(2);
    redraw();
  });

  // Hover & click subchannel inspector on Mode A left chart
  function hitTestSubchannel(ev) {
    if (state.mode !== 'polar' || !hitBox.orderIndices.length) return null;
    const rect = shell.canvas.getBoundingClientRect();
    const x = ev.clientX - rect.left;
    const y = ev.clientY - rect.top;
    if (
      x < hitBox.plotX ||
      x > hitBox.plotX + hitBox.plotW ||
      y < hitBox.plotY ||
      y > hitBox.plotY + hitBox.plotH
    ) {
      return null;
    }
    const N = hitBox.orderIndices.length;
    const slot = clamp(Math.floor(((x - hitBox.plotX) / hitBox.plotW) * N), 0, N - 1);
    return hitBox.orderIndices[slot];
  }

  const onPointerMove = (ev) => {
    if (state.mode !== 'polar') return;
    const origIdx = hitTestSubchannel(ev);
    if (origIdx !== state.hoveredOrigIdx) {
      state.hoveredOrigIdx = origIdx;
      shell.canvas.style.cursor = origIdx !== null ? 'crosshair' : 'default';
      redraw();
    }
  };

  const onPointerDown = (ev) => {
    if (state.mode !== 'polar') return;
    const origIdx = hitTestSubchannel(ev);
    state.hoveredOrigIdx = origIdx === state.hoveredOrigIdx ? null : origIdx;
    redraw();
  };

  const onPointerLeave = () => {
    if (state.hoveredOrigIdx !== null) {
      state.hoveredOrigIdx = null;
      shell.canvas.style.cursor = 'default';
      redraw();
    }
  };

  shell.canvas.addEventListener('pointermove', onPointerMove);
  shell.canvas.addEventListener('pointerdown', onPointerDown);
  shell.canvas.addEventListener('pointerleave', onPointerLeave);

  // Event bindings: Mode B
  shPresetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = SHANNON_PRESETS.find((item) => item.id === btn.dataset.shPreset);
      if (!p) return;
      state.B = p.B;
      state.shSnrDb = p.snrDb;
      state.etaTarget = p.etaTarget;
      bwSlider.value = String(p.B);
      bwValEl.textContent = `${p.B} MHz`;
      snrSlider.value = String(p.snrDb);
      snrValEl.textContent = `${p.snrDb.toFixed(1)} dB`;
      etaSlider.value = String(p.etaTarget);
      etaValEl.textContent = `${p.etaTarget.toFixed(1)} b/s/Hz`;
      syncShannonPresetHighlight();
      redraw();
    });
  });

  bwSlider.addEventListener('input', () => {
    state.B = Number(bwSlider.value);
    bwValEl.textContent = `${state.B} MHz`;
    syncShannonPresetHighlight();
    redraw();
  });

  snrSlider.addEventListener('input', () => {
    state.shSnrDb = Number(snrSlider.value);
    snrValEl.textContent = `${state.shSnrDb.toFixed(1)} dB`;
    syncShannonPresetHighlight();
    redraw();
  });

  etaSlider.addEventListener('input', () => {
    state.etaTarget = Number(etaSlider.value);
    etaValEl.textContent = `${state.etaTarget.toFixed(1)} b/s/Hz`;
    syncShannonPresetHighlight();
    redraw();
  });

  // Polarization evolution animation loop (steps n = 1 -> 8 smoothly when playing)
  function tick(ts) {
    if (disposed) return;
    const dt = lastTs ? Math.min(0.08, Math.max(0, (ts - lastTs) / 1000)) : 0.016;
    lastTs = ts;

    if (state.mode === 'polar' && state.playingPolar) {
      state.polarAnimAcc += dt;
      if (state.polarAnimAcc >= 0.72) {
        state.polarAnimAcc = 0;
        if (state.n < 8) {
          state.n += 1;
          nSlider.value = String(state.n);
          nValEl.textContent = `n=${state.n} (${1 << state.n})`;
          state.hoveredOrigIdx = null;
          redraw();
        } else {
          // Pause gracefully at n=8 so the viewer can study the fully polarized spectrum
          state.playingPolar = false;
          playPolarBtn.textContent = '▶ 播放极化演进';
          playPolarBtn.classList.remove('is-on');
        }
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
    shell.canvas.removeEventListener('pointermove', onPointerMove);
    shell.canvas.removeEventListener('pointerdown', onPointerDown);
    shell.canvas.removeEventListener('pointerleave', onPointerLeave);
    unbindObservers();
  };
}

export const SHANNON_POLAR_LAB = {
  shannon_polar: {
    title: '实时仿真 · 香农信道容量极限与 5G 极化码信道极化',
    badge: '信息论 / 5G 极化码',
    mount: mountShannonPolarLab,
  },
};
