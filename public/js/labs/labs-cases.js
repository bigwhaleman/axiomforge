// 数理经纬 · AxiomForge — Interdisciplinary Case Simulation Engine (4 Interactive Labs)
// 1. pagerank_markov: PageRank Directed Spectral Graph & Power Iteration Convergence
// 2. ct_radon: Exact Analytical Radon Sinogram & Filtered Backprojection (FBP) CT Reconstruction
// 3. ot_flow: Log-Domain Sinkhorn Optimal Transport & Rectified Flow Matching vs Curved SDE
// 4. ito_bs: Geometric Brownian Motion, Quadratic Variation & Discrete Itô Delta Hedging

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

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function drawArrowHead(ctx, x, y, angle, size) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x - size * Math.cos(angle - 0.42), y - size * Math.sin(angle - 0.42));
  ctx.lineTo(x - size * Math.cos(angle + 0.42), y - size * Math.sin(angle + 0.42));
  ctx.closePath();
  ctx.fill();
}

function createSliderControl({ label, min, max, step, value, format, onInput }) {
  const wrap = document.createElement('div');
  wrap.className = 'af-sb-ctrl';
  const lbl = document.createElement('label');
  lbl.textContent = label;
  const input = document.createElement('input');
  input.type = 'range';
  input.min = String(min);
  input.max = String(max);
  input.step = String(step);
  input.value = String(value);
  const valEl = document.createElement('span');
  valEl.className = 'af-sb-val';
  valEl.textContent = format(value);

  input.addEventListener('input', () => {
    const num = Number(input.value);
    valEl.textContent = format(num);
    onInput(num);
  });

  wrap.append(lbl, input, valEl);
  return {
    el: wrap,
    input,
    setValue(v) {
      input.value = String(v);
      valEl.textContent = format(v);
    },
  };
}

function createActionButton(text, { active = false, onClick } = {}) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'af-sb-btn' + (active ? ' is-active' : '');
  btn.textContent = text;
  if (onClick) btn.addEventListener('click', onClick);
  return btn;
}

function formatSci(val) {
  if (!Number.isFinite(val)) return '0';
  if (val === 0) return '0.00';
  if (val >= 0.01) return val.toFixed(4);
  return val.toExponential(2);
}

// ============================================================================
// Pure Mathematical Core Solvers (Node-testable, zero DOM dependency)
// ============================================================================

export function pageRankStep(pi, adjacency, alpha) {
  const n = pi.length;
  const next = new Array(n).fill(0);
  let danglingMass = 0;

  for (let i = 0; i < n; i++) {
    const out = adjacency[i];
    if (!out || out.length === 0) {
      danglingMass += pi[i];
    } else {
      const share = (alpha * pi[i]) / out.length;
      for (let k = 0; k < out.length; k++) {
        next[out[k]] += share;
      }
    }
  }

  const uniformAdd = (alpha * danglingMass + (1 - alpha)) / n;
  let sum = 0;
  for (let i = 0; i < n; i++) {
    next[i] += uniformAdd;
    sum += next[i];
  }
  if (sum > 0) {
    for (let i = 0; i < n; i++) next[i] /= sum;
  }
  return next;
}

export function solvePageRankStationary(adjacency, alpha, maxIter = 500, tol = 1e-13) {
  const n = adjacency.length;
  let pi = new Array(n).fill(1 / n);
  for (let iter = 0; iter < maxIter; iter++) {
    const next = pageRankStep(pi, adjacency, alpha);
    let err = 0;
    for (let i = 0; i < n; i++) err += Math.abs(next[i] - pi[i]);
    pi = next;
    if (err < tol) break;
  }
  return pi;
}

export function l1Distance(a, b) {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]);
  return s;
}

// --- CT Radon & Filtered Backprojection Core ---

const CT_PHANTOMS = {
  brain: {
    label: '脑部断层模体',
    ellipses: [
      // Outer skull + inner dark cavity (ring)
      { x0: 0.0, y0: 0.0, a: 0.86, b: 0.72, phi: 0, rho: 1.0 },
      { x0: 0.0, y0: 0.0, a: 0.78, b: 0.64, phi: 0, rho: -0.68 },
      // Left & right ventricles (dark fluid)
      { x0: -0.18, y0: -0.04, a: 0.14, b: 0.27, phi: 0.32, rho: -0.26 },
      { x0: 0.18, y0: -0.04, a: 0.14, b: 0.27, phi: -0.32, rho: -0.26 },
      // High-density focal lesion + deep nuclei
      { x0: 0.28, y0: 0.24, a: 0.15, b: 0.12, phi: -0.25, rho: 0.56 },
      { x0: -0.24, y0: 0.28, a: 0.09, b: 0.09, phi: 0, rho: 0.34 },
      { x0: 0.0, y0: -0.36, a: 0.11, b: 0.07, phi: 0, rho: 0.28 },
    ],
  },
  bone_vessel: {
    label: '骨骼血管腔',
    ellipses: [
      // Soft tissue limb cross-section
      { x0: 0.0, y0: 0.0, a: 0.84, b: 0.80, phi: 0.15, rho: 0.26 },
      // Cortical bone ring
      { x0: -0.20, y0: 0.05, a: 0.36, b: 0.30, phi: 0.2, rho: 0.74 },
      { x0: -0.20, y0: 0.05, a: 0.20, b: 0.16, phi: 0.2, rho: -0.58 },
      // Contrast-enhanced artery
      { x0: 0.36, y0: -0.16, a: 0.14, b: 0.14, phi: 0, rho: 0.72 },
      // Low-density airway / cavity
      { x0: 0.24, y0: 0.32, a: 0.22, b: 0.16, phi: -0.3, rho: -0.24 },
    ],
  },
  dual_impulse: {
    label: '双脉冲点源',
    ellipses: [
      // Subtle circular support boundary
      { x0: 0.0, y0: 0.0, a: 0.86, b: 0.86, phi: 0, rho: 0.12 },
      // Two bright compact impulse discs (produce classic intersecting sine waves)
      { x0: -0.44, y0: -0.22, a: 0.14, b: 0.14, phi: 0, rho: 0.88 },
      { x0: 0.38, y0: 0.30, a: 0.11, b: 0.11, phi: 0, rho: 0.85 },
      { x0: 0.32, y0: -0.42, a: 0.08, b: 0.08, phi: 0, rho: 0.62 },
    ],
  },
};

export function samplePhantomGrid(ellipses, size = 52) {
  const grid = new Float32Array(size * size);
  const cosCache = ellipses.map((e) => Math.cos(e.phi));
  const sinCache = ellipses.map((e) => Math.sin(e.phi));

  for (let iy = 0; iy < size; iy++) {
    const y = -1 + (2 * (iy + 0.5)) / size;
    for (let ix = 0; ix < size; ix++) {
      const x = -1 + (2 * (ix + 0.5)) / size;
      let val = 0;
      for (let m = 0; m < ellipses.length; m++) {
        const e = ellipses[m];
        const dx = x - e.x0;
        const dy = y - e.y0;
        const xr = dx * cosCache[m] + dy * sinCache[m];
        const yr = -dx * sinCache[m] + dy * cosCache[m];
        const q = (xr * xr) / (e.a * e.a) + (yr * yr) / (e.b * e.b);
        if (q <= 1) val += e.rho;
      }
      grid[iy * size + ix] = Math.max(0, val);
    }
  }
  return grid;
}

export function computeRadonSinogram(ellipses, numAngles, numDetectors = 81, noiseSigma = 0, seed = 2026) {
  const sMax = 1.08;
  const ds = (2 * sMax) / (numDetectors - 1);
  const sino = new Float32Array(numAngles * numDetectors);
  const rand = mulberry32(seed);

  for (let ia = 0; ia < numAngles; ia++) {
    const theta = (ia * Math.PI) / numAngles;
    const ct = Math.cos(theta);
    const st = Math.sin(theta);

    for (let m = 0; m < ellipses.length; m++) {
      const e = ellipses[m];
      const gamma = theta - e.phi;
      const cg = Math.cos(gamma);
      const sg = Math.sin(gamma);
      const aEffSq = e.a * e.a * cg * cg + e.b * e.b * sg * sg;
      const centerShift = e.x0 * ct + e.y0 * st;
      const coeff = (2 * e.rho * e.a * e.b) / aEffSq;

      for (let is = 0; is < numDetectors; is++) {
        const s = -sMax + is * ds;
        const sp = s - centerShift;
        const disc = aEffSq - sp * sp;
        if (disc > 0) {
          sino[ia * numDetectors + is] += coeff * Math.sqrt(disc);
        }
      }
    }

    if (noiseSigma > 0) {
      for (let is = 0; is < numDetectors; is++) {
        const idx = ia * numDetectors + is;
        sino[idx] = Math.max(0, sino[idx] + noiseSigma * gaussianNoise(rand));
      }
    }
  }

  return { sino, numAngles, numDetectors, sMax, ds };
}

export function reconstructCT(sinogramObj, gridSize = 52, useRampFilter = true) {
  const { sino, numAngles, numDetectors, sMax, ds } = sinogramObj;
  const filtered = new Float32Array(numAngles * numDetectors);

  if (useRampFilter) {
    // Exact Ram-Lak spatial convolution kernel h[k] for band-limited |omega| filter:
    // h[0] = 1 / (4 * ds^2), h[odd k] = -1 / (pi^2 * k^2 * ds^2), h[even k != 0] = 0
    // With gentle Hamming taper on high-lag coefficients to curb noise amplification slightly while preserving sharp edges
    const invDs2 = 1 / (ds * ds);
    const hCenter = 0.25 * invDs2;
    const kernel = new Float32Array(numDetectors);
    kernel[0] = hCenter;
    for (let k = 1; k < numDetectors; k++) {
      if (k % 2 === 1) {
        kernel[k] = -invDs2 / (Math.PI * Math.PI * k * k);
      } else {
        kernel[k] = 0;
      }
    }

    for (let ia = 0; ia < numAngles; ia++) {
      const rowOff = ia * numDetectors;
      for (let i = 0; i < numDetectors; i++) {
        let sum = sino[rowOff + i] * kernel[0];
        for (let j = 0; j < numDetectors; j++) {
          const d = Math.abs(i - j);
          if (d > 0 && (d & 1) === 1) {
            sum += sino[rowOff + j] * kernel[d];
          }
        }
        filtered[rowOff + i] = sum * ds;
      }
    }
  } else {
    // Unfiltered backprojection (classic 1/r radial blur)
    filtered.set(sino);
  }

  const recon = new Float32Array(gridSize * gridSize);
  const cosTable = new Float32Array(numAngles);
  const sinTable = new Float32Array(numAngles);
  for (let ia = 0; ia < numAngles; ia++) {
    const theta = (ia * Math.PI) / numAngles;
    cosTable[ia] = Math.cos(theta);
    sinTable[ia] = Math.sin(theta);
  }

  const invDs = 1 / ds;
  const scale = Math.PI / numAngles;

  for (let iy = 0; iy < gridSize; iy++) {
    const y = -1 + (2 * (iy + 0.5)) / gridSize;
    for (let ix = 0; ix < gridSize; ix++) {
      const x = -1 + (2 * (ix + 0.5)) / gridSize;
      // Circular FOV mask (standard CT gantry support)
      if (x * x + y * y > 1.02) {
        recon[iy * gridSize + ix] = 0;
        continue;
      }
      let acc = 0;
      for (let ia = 0; ia < numAngles; ia++) {
        const s = x * cosTable[ia] + y * sinTable[ia];
        const fIdx = (s + sMax) * invDs;
        const idx0 = Math.floor(fIdx);
        if (idx0 >= 0 && idx0 < numDetectors - 1) {
          const frac = fIdx - idx0;
          const base = ia * numDetectors + idx0;
          acc += filtered[base] * (1 - frac) + filtered[base + 1] * frac;
        }
      }
      recon[iy * gridSize + ix] = acc * scale;
    }
  }

  if (!useRampFilter) {
    // Normalize unfiltered backprojection amplitude cleanly to [0, 1] dynamic range while preserving 1/r blur
    let maxV = 0;
    for (let i = 0; i < recon.length; i++) {
      if (recon[i] > maxV) maxV = recon[i];
    }
    if (maxV > 1e-6) {
      const invMax = 1 / maxV;
      for (let i = 0; i < recon.length; i++) recon[i] = Math.max(0, recon[i] * invMax);
    }
  } else {
    for (let i = 0; i < recon.length; i++) {
      if (recon[i] < 0) recon[i] = 0;
    }
  }

  return recon;
}

export function computeReconstructionMetrics(truth, recon) {
  let mse = 0;
  let normSq = 0;
  let maxVal = 0;
  const n = truth.length;
  for (let i = 0; i < n; i++) {
    const t = truth[i];
    const r = recon[i];
    const d = t - r;
    mse += d * d;
    normSq += t * t;
    if (t > maxVal) maxVal = t;
  }
  mse /= Math.max(1, n);
  const rmse = Math.sqrt(mse);
  const nrmse = normSq > 1e-12 ? Math.sqrt((mse * n) / normSq) : 0;
  const peak = Math.max(maxVal, 1e-6);
  const psnr = mse > 1e-12 ? 10 * Math.log10((peak * peak) / mse) : 60;
  return { psnr, rmse, nrmse };
}

// --- Log-Domain Sinkhorn Optimal Transport Core ---

function logSumExp(arr) {
  let maxV = -Infinity;
  for (let i = 0; i < arr.length; i++) {
    if (arr[i] > maxV) maxV = arr[i];
  }
  if (!Number.isFinite(maxV)) return -Infinity;
  let sum = 0;
  for (let i = 0; i < arr.length; i++) {
    sum += Math.exp(arr[i] - maxV);
  }
  return maxV + Math.log(Math.max(sum, 1e-300));
}

export function solveSinkhornLog(sourcePts, targetPts, eps = 0.1, maxIter = 120) {
  const n = sourcePts.length;
  const m = targetPts.length;
  const safeEps = Math.max(0.015, eps);
  const invEps = 1 / safeEps;

  const cost = new Float64Array(n * m);
  for (let i = 0; i < n; i++) {
    const sx = sourcePts[i].x;
    const sy = sourcePts[i].y;
    for (let j = 0; j < m; j++) {
      const dx = sx - targetPts[j].x;
      const dy = sy - targetPts[j].y;
      cost[i * m + j] = dx * dx + dy * dy;
    }
  }

  const logA = -Math.log(n);
  const logB = -Math.log(m);
  const f = new Float64Array(n);
  const g = new Float64Array(m);
  const bufRow = new Float64Array(m);
  const bufCol = new Float64Array(n);

  for (let iter = 0; iter < maxIter; iter++) {
    let maxDiff = 0;
    for (let i = 0; i < n; i++) {
      const rowOff = i * m;
      for (let j = 0; j < m; j++) {
        bufRow[j] = (g[j] - cost[rowOff + j]) * invEps;
      }
      const nextF = safeEps * (logA - logSumExp(bufRow));
      const diff = Math.abs(nextF - f[i]);
      if (diff > maxDiff) maxDiff = diff;
      f[i] = nextF;
    }

    for (let j = 0; j < m; j++) {
      for (let i = 0; i < n; i++) {
        bufCol[i] = (f[i] - cost[i * m + j]) * invEps;
      }
      const nextG = safeEps * (logB - logSumExp(bufCol));
      const diff = Math.abs(nextG - g[j]);
      if (diff > maxDiff) maxDiff = diff;
      g[j] = nextG;
    }

    if (maxDiff < 1e-6) break;
  }

  const pi = new Float64Array(n * m);
  let w2Sq = 0;
  let entropy = 0;
  let maxPi = 0;

  for (let i = 0; i < n; i++) {
    const rowOff = i * m;
    for (let j = 0; j < m; j++) {
      const idx = rowOff + j;
      const logP = (f[i] + g[j] - cost[idx]) * invEps;
      const p = logP > -700 ? Math.exp(logP) : 0;
      pi[idx] = p;
      if (p > maxPi) maxPi = p;
      w2Sq += p * cost[idx];
      if (p > 1e-18) entropy -= p * Math.log(p);
    }
  }

  // Barycentric projection T_eps(x_i)
  const baryTargets = new Array(n);
  for (let i = 0; i < n; i++) {
    const rowOff = i * m;
    let wx = 0;
    let wy = 0;
    let wSum = 0;
    for (let j = 0; j < m; j++) {
      const p = pi[rowOff + j];
      wSum += p;
      wx += p * targetPts[j].x;
      wy += p * targetPts[j].y;
    }
    if (wSum > 1e-15) {
      baryTargets[i] = { x: wx / wSum, y: wy / wSum };
    } else {
      baryTargets[i] = { x: targetPts[i % m].x, y: targetPts[i % m].y };
    }
  }

  return {
    pi,
    n,
    m,
    maxPi,
    w2: Math.sqrt(Math.max(0, w2Sq)),
    entropy,
    baryTargets,
  };
}

// --- Black-Scholes & Discrete Itô Hedging Core ---

export function normalCdf(x) {
  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * ax);
  const y =
    1 -
    (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t) *
      Math.exp(-ax * ax);
  return 0.5 * (1 + sign * y);
}

export function blackScholesCall(S, K, tau, r, sigma) {
  if (tau <= 1e-9) {
    const intrinsic = Math.max(0, S - K);
    const delta = S > K ? 1 : S < K ? 0 : 0.5;
    return { price: intrinsic, delta };
  }
  const safeS = Math.max(1e-6, S);
  const safeSig = Math.max(1e-4, sigma);
  const sqrtTau = Math.sqrt(tau);
  const d1 = (Math.log(safeS / K) + (r + 0.5 * safeSig * safeSig) * tau) / (safeSig * sqrtTau);
  const d2 = d1 - safeSig * sqrtTau;
  const nd1 = normalCdf(d1);
  const nd2 = normalCdf(d2);
  const price = safeS * nd1 - K * Math.exp(-r * tau) * nd2;
  return { price: Math.max(0, price), delta: nd1 };
}

export function simulateItoHedge({
  dZFine,
  S0 = 100,
  K = 100,
  T = 1.0,
  r = 0.03,
  mu = 0.10,
  sigma = 0.28,
  steps = 36,
}) {
  const fineN = dZFine.length;
  const dtFine = T / fineN;
  const sqrtDtFine = Math.sqrt(dtFine);

  // Build full Brownian path W on fine grid
  const WFine = new Float64Array(fineN + 1);
  const SFine = new Float64Array(fineN + 1);
  SFine[0] = S0;
  for (let i = 1; i <= fineN; i++) {
    WFine[i] = WFine[i - 1] + dZFine[i - 1] * sqrtDtFine;
    const t = i * dtFine;
    SFine[i] = S0 * Math.exp((mu - 0.5 * sigma * sigma) * t + sigma * WFine[i]);
  }

  // Subsample exact partition indices on fine grid so every increment is a true Gaussian sum
  const times = new Float64Array(steps + 1);
  const SSub = new Float64Array(steps + 1);
  const WSub = new Float64Array(steps + 1);
  const deltaSub = new Float64Array(steps + 1);
  const hedgedPnl = new Float64Array(steps + 1);
  const nakedPnl = new Float64Array(steps + 1);
  const qvCum = new Float64Array(steps + 1);

  const bs0 = blackScholesCall(S0, K, T, r, sigma);
  const C0 = bs0.price;
  let delta = bs0.delta;
  let cash = C0 - delta * S0;

  times[0] = 0;
  SSub[0] = S0;
  WSub[0] = 0;
  deltaSub[0] = delta;
  hedgedPnl[0] = 0;
  nakedPnl[0] = 0;
  qvCum[0] = 0;

  let prevFineIdx = 0;
  for (let k = 1; k <= steps; k++) {
    const fineIdx = k === steps ? fineN : Math.round((k * fineN) / steps);
    const t = (fineIdx / fineN) * T;
    const dt = ((fineIdx - prevFineIdx) / fineN) * T;
    const St = SFine[fineIdx];
    const Wt = WFine[fineIdx];
    const dW = Wt - WSub[k - 1];

    times[k] = t;
    SSub[k] = St;
    WSub[k] = Wt;
    qvCum[k] = qvCum[k - 1] + dW * dW;

    // Self-financing portfolio value before rebalancing
    const bankVal = cash * Math.exp(r * dt);
    const portVal = delta * St + bankVal;
    const tau = Math.max(0, T - t);
    const bs = blackScholesCall(St, K, tau, r, sigma);

    hedgedPnl[k] = portVal - bs.price;
    nakedPnl[k] = C0 * Math.exp(r * t) - bs.price;
    deltaSub[k] = bs.delta;

    if (k < steps) {
      delta = bs.delta;
      cash = portVal - delta * St;
    }
    prevFineIdx = fineIdx;
  }

  return {
    C0,
    delta0: bs0.delta,
    SFine,
    WFine,
    times,
    SSub,
    deltaSub,
    hedgedPnl,
    nakedPnl,
    qvCum,
    terminalHedgeError: hedgedPnl[steps],
    terminalNakedPnl: nakedPnl[steps],
    qvRatio: qvCum[steps] / T,
  };
}

// ============================================================================
// LAB 1: PageRank Directed Spectral Graph & Power Iteration Convergence
// ============================================================================

const PAGERANK_TOPOLOGIES = {
  standard: {
    label: '标准万维网',
    // 7 nodes: A(0)..G(6)
    edges: [
      [1, 2],       // A -> B, C
      [2, 3],       // B -> C, D
      [0, 3],       // C -> A, D
      [0, 4],       // D -> A, E
      [3, 5],       // E -> D, F
      [0, 2, 3],    // F -> A, C, D
      [0, 3, 4],    // G -> A, D, E
    ],
    positions: [
      { x: 0.22, y: 0.24 }, // A
      { x: 0.50, y: 0.16 }, // B
      { x: 0.20, y: 0.62 }, // C
      { x: 0.52, y: 0.50 }, // D
      { x: 0.80, y: 0.30 }, // E
      { x: 0.52, y: 0.84 }, // F
      { x: 0.82, y: 0.72 }, // G
    ],
  },
  dangling: {
    label: '死胡同陷阱(悬挂节点)',
    edges: [
      [1, 2],       // A -> B, C
      [2, 3],       // B -> C, D
      [0, 5],       // C -> A, F (dangling)
      [4, 5],       // D -> E, F (dangling)
      [0, 5],       // E -> A, F (dangling)
      [],           // F -> [] (DANGLING DEAD-END!)
      [3, 5],       // G -> D, F (dangling)
    ],
    positions: [
      { x: 0.18, y: 0.26 },
      { x: 0.44, y: 0.16 },
      { x: 0.18, y: 0.72 },
      { x: 0.48, y: 0.48 },
      { x: 0.46, y: 0.82 },
      { x: 0.82, y: 0.50 }, // F dangling sink on right
      { x: 0.76, y: 0.18 },
    ],
  },
  spider_trap: {
    label: '环形作弊群(Spider Trap)',
    edges: [
      [1, 2],       // A -> B, C
      [0, 3],       // B -> A, D
      [0, 3, 5],    // C -> A, D, F (feeds trap)
      [0, 4],       // D -> A, E (feeds trap)
      [5],          // E -> F (trap cycle)
      [6],          // F -> G (trap cycle)
      [4, 5],       // G -> E, F (trap cycle, no exit!)
    ],
    positions: [
      { x: 0.16, y: 0.28 },
      { x: 0.38, y: 0.18 },
      { x: 0.18, y: 0.74 },
      { x: 0.42, y: 0.56 },
      { x: 0.72, y: 0.24 }, // Trap E
      { x: 0.86, y: 0.56 }, // Trap F
      { x: 0.66, y: 0.82 }, // Trap G
    ],
  },
};

const NODE_NAMES = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];

function mountPageRankLab(containerEl) {
  const shell = createLabShell(containerEl, {
    title: '实时仿真 · PageRank 有向谱图与幂迭代收敛',
    badge: '谱图 / 马尔可夫链',
    formula:
      'G = \\alpha\\Bigl(P + \\frac{1}{n}\\mathbf{a}\\mathbf{1}^\\top\\Bigr) + \\frac{1-\\alpha}{n}\\mathbf{1}\\mathbf{1}^\\top,\\quad \\|\\pi^{(k)}-\\pi^*\\|_1 \\le \\alpha^k\\|\\pi^{(0)}-\\pi^*\\|_1',
    hint: '拖拽任意网页节点调整布局；点击节点可高亮其出入边并将 100% 初始权重注入该节点，观察分布沿有向图扩散并以 α^k 速度指数收敛。',
    dragTip: '拖拽节点 · 点击注入权重',
  });

  const state = {
    topoKey: 'standard',
    alpha: 0.85,
    nodes: PAGERANK_TOPOLOGIES.standard.positions.map((p) => ({ x: p.x, y: p.y })),
    pi: new Array(7).fill(1 / 7),
    piStar: [],
    step: 0,
    errors: [],
    selectedNode: -1,
    playing: true,
    lastStepTs: 0,
  };

  let destroyed = false;
  let rafId = null;
  let draggingIdx = -1;
  let pointerDownPos = null;
  let movedDuringDrag = false;
  let lastGraphRect = { x: 0, y: 0, w: 300, h: 250 };

  function recomputeStationary(resetHistory = false) {
    const topo = PAGERANK_TOPOLOGIES[state.topoKey];
    state.piStar = solvePageRankStationary(topo.edges, state.alpha);
    if (resetHistory) {
      state.step = 0;
      state.errors = [l1Distance(state.pi, state.piStar)];
    } else if (state.errors.length === 0) {
      state.errors = [l1Distance(state.pi, state.piStar)];
    } else {
      state.errors[state.errors.length - 1] = l1Distance(state.pi, state.piStar);
    }
  }

  function resetDistribution(spikeIdx = -1) {
    if (spikeIdx >= 0 && spikeIdx < 7) {
      state.pi = new Array(7).fill(0);
      state.pi[spikeIdx] = 1.0;
    } else {
      state.pi = new Array(7).fill(1 / 7);
    }
    recomputeStationary(true);
    updateMetrics();
    draw();
  }

  function doStep() {
    const topo = PAGERANK_TOPOLOGIES[state.topoKey];
    state.pi = pageRankStep(state.pi, topo.edges, state.alpha);
    state.step += 1;
    const err = l1Distance(state.pi, state.piStar);
    state.errors.push(err);
    if (state.errors.length > 65) {
      state.errors.shift();
    }
    updateMetrics();
  }

  function setTopology(key) {
    state.topoKey = key;
    state.selectedNode = -1;
    state.nodes = PAGERANK_TOPOLOGIES[key].positions.map((p) => ({ x: p.x, y: p.y }));
    presetBtns.forEach((b, k) => b.classList.toggle('is-active', k === key));
    resetDistribution(-1);
  }

  // --- Controls ---
  const presetGroup = document.createElement('div');
  presetGroup.className = 'af-sb-presets';
  const presetBtns = new Map();
  for (const [key, cfg] of Object.entries(PAGERANK_TOPOLOGIES)) {
    const btn = createActionButton(cfg.label, {
      active: key === state.topoKey,
      onClick: () => setTopology(key),
    });
    presetBtns.set(key, btn);
    presetGroup.appendChild(btn);
  }

  const alphaCtrl = createSliderControl({
    label: '阻尼因子 α',
    min: 0.1,
    max: 0.99,
    step: 0.01,
    value: state.alpha,
    format: (v) => v.toFixed(2),
    onInput: (v) => {
      state.alpha = v;
      recomputeStationary(true);
      updateMetrics();
      draw();
    },
  });

  const actionGroup = document.createElement('div');
  actionGroup.className = 'af-sb-presets';
  const stepBtn = createActionButton('单步迭代', {
    onClick: () => {
      state.playing = false;
      syncPlayBtn();
      doStep();
      draw();
    },
  });
  const playBtn = createActionButton('暂停收敛', {
    active: true,
    onClick: () => {
      state.playing = !state.playing;
      syncPlayBtn();
      if (state.playing) state.lastStepTs = performance.now();
    },
  });
  const resetBtn = createActionButton('重置均匀分布', {
    onClick: () => {
      state.selectedNode = -1;
      resetDistribution(-1);
    },
  });
  actionGroup.append(stepBtn, playBtn, resetBtn);

  function syncPlayBtn() {
    playBtn.textContent = state.playing ? '暂停收敛' : '自动收敛';
    playBtn.classList.toggle('is-active', state.playing);
  }

  shell.controlsEl.append(presetGroup, alphaCtrl.el, actionGroup);

  function updateMetrics() {
    let maxIdx = 0;
    for (let i = 1; i < state.pi.length; i++) {
      if (state.pi[i] > state.pi[maxIdx]) maxIdx = i;
    }
    const curErr = l1Distance(state.pi, state.piStar);
    const gap = 1 - state.alpha;
    shell.metricsEl.innerHTML = `
      <span class="af-sb-metric">迭代步数 k<strong>${state.step}</strong></span>
      <span class="af-sb-metric af-sb-metric--accent">最大权威节点<strong>${NODE_NAMES[maxIdx]} (${(state.pi[maxIdx] * 100).toFixed(1)}%)</strong></span>
      <span class="af-sb-metric af-sb-metric--emerald">L1 残差<strong>${formatSci(curErr)}</strong></span>
      <span class="af-sb-metric af-sb-metric--amber">理论谱隙 1−α<strong>${gap.toFixed(2)}</strong></span>
    `;
  }

  function getNodeScreenCoords(rect) {
    return state.nodes.map((n) => ({
      x: rect.x + n.x * rect.w,
      y: rect.y + n.y * rect.h,
    }));
  }

  function getNodeRadius(prob, compact) {
    const base = compact ? 13 : 16;
    return clamp(base * (0.68 + 2.05 * Math.sqrt(Math.max(0, prob))), compact ? 11 : 13, compact ? 27 : 35);
  }

  function draw() {
    if (destroyed) return;
    const p = readThemePalette();
    const { ctx, width, height } = setupCanvasContext(shell.canvas);
    const compact = width < 460;

    ctx.fillStyle = p.bg;
    ctx.fillRect(0, 0, width, height);

    // Split layout: side-by-side on desktop (>=460px), stacked on narrow (<460px)
    let graphRect;
    let chartRect;
    if (compact) {
      const splitY = Math.round(height * 0.59);
      graphRect = { x: 8, y: 22, w: width - 16, h: splitY - 26 };
      chartRect = { x: 8, y: splitY + 6, w: width - 16, h: height - splitY - 12 };
    } else {
      const splitX = Math.round(width * 0.61);
      graphRect = { x: 10, y: 24, w: splitX - 18, h: height - 34 };
      chartRect = { x: splitX + 4, y: 24, w: width - splitX - 14, h: height - 34 };
    }
    lastGraphRect = graphRect;

    // Subtle divider line
    ctx.strokeStyle = p.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    if (compact) {
      ctx.moveTo(10, chartRect.y - 3);
      ctx.lineTo(width - 10, chartRect.y - 3);
    } else {
      ctx.moveTo(chartRect.x - 6, 10);
      ctx.lineTo(chartRect.x - 6, height - 10);
    }
    ctx.stroke();

    // Panel titles
    ctx.font = `600 ${compact ? 10.5 : 11.5}px ${FONT_SANS}`;
    ctx.fillStyle = p.ink2;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(
      compact ? '有向网页图 π(k)' : `有向谱图拓扑 · ${PAGERANK_TOPOLOGIES[state.topoKey].label}`,
      graphRect.x + 2,
      compact ? 6 : 8
    );

    const chartTitleY = compact ? chartRect.y + 2 : 8;
    ctx.fillText(
      compact ? 'log10 ||π(k)-π*||1 vs α^k' : 'L1 误差衰减 log10||π(k)−π*||1 vs α^k',
      chartRect.x + 2,
      chartTitleY
    );

    // --- Left/Top: Directed Graph ---
    const topo = PAGERANK_TOPOLOGIES[state.topoKey];
    const coords = getNodeScreenCoords(graphRect);
    const radii = state.pi.map((v) => getNodeRadius(v, compact));

    // Highlight Spider Trap region if in spider_trap topology
    if (state.topoKey === 'spider_trap') {
      const trapIds = [4, 5, 6];
      let cx = 0;
      let cy = 0;
      for (const id of trapIds) {
        cx += coords[id].x;
        cy += coords[id].y;
      }
      cx /= trapIds.length;
      cy /= trapIds.length;
      let maxD = 0;
      for (const id of trapIds) {
        maxD = Math.max(maxD, Math.hypot(coords[id].x - cx, coords[id].y - cy) + radii[id]);
      }
      ctx.save();
      ctx.fillStyle = p.crimsonSoft;
      ctx.strokeStyle = p.crimson;
      ctx.globalAlpha = 0.55;
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cx, cy, Math.min(maxD + 10, Math.min(graphRect.w, graphRect.h) * 0.44), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Build edge set for bidirectional curve detection
    const edgeSet = new Set();
    for (let u = 0; u < 7; u++) {
      for (const v of topo.edges[u]) edgeSet.add(`${u}->${v}`);
    }

    // Draw edges
    for (let u = 0; u < 7; u++) {
      const outs = topo.edges[u];
      for (const v of outs) {
        const a = coords[u];
        const b = coords[v];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 1) continue;

        const bidir = edgeSet.has(`${v}->${u}`);
        const ux = dx / dist;
        const uy = dy / dist;
        const nx = -uy;
        const ny = ux;
        const curveOffset = bidir ? Math.min(20, dist * 0.16) : 0;

        const isOut = state.selectedNode === u;
        const isIn = state.selectedNode === v;
        const dimmed = state.selectedNode !== -1 && !isOut && !isIn;

        let strokeColor = p.axis;
        let lineW = 1.3;
        if (isOut) {
          strokeColor = p.amber;
          lineW = 2.2;
        } else if (isIn) {
          strokeColor = p.emerald;
          lineW = 2.2;
        } else if (!dimmed) {
          strokeColor = p.isDark ? 'rgba(180,190,220,0.34)' : 'rgba(55,60,82,0.28)';
        }

        ctx.save();
        ctx.strokeStyle = strokeColor;
        ctx.fillStyle = strokeColor;
        ctx.globalAlpha = dimmed ? 0.22 : 0.92;
        ctx.lineWidth = lineW;

        if (bidir) {
          const mx = (a.x + b.x) * 0.5 + nx * curveOffset;
          const my = (a.y + b.y) * 0.5 + ny * curveOffset;
          const endAngle = Math.atan2(b.y - my, b.x - mx);
          const startAngle = Math.atan2(my - a.y, mx - a.x);
          const sx = a.x + Math.cos(startAngle) * (radii[u] + 2);
          const sy = a.y + Math.sin(startAngle) * (radii[u] + 2);
          const ex = b.x - Math.cos(endAngle) * (radii[v] + 4);
          const ey = b.y - Math.sin(endAngle) * (radii[v] + 4);
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.quadraticCurveTo(mx, my, ex, ey);
          ctx.stroke();
          drawArrowHead(ctx, ex, ey, endAngle, isOut || isIn ? 7.5 : 6);
        } else {
          const sx = a.x + ux * (radii[u] + 2);
          const sy = a.y + uy * (radii[u] + 2);
          const ex = b.x - ux * (radii[v] + 4);
          const ey = b.y - uy * (radii[v] + 4);
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(ex, ey);
          ctx.stroke();
          drawArrowHead(ctx, ex, ey, Math.atan2(dy, dx), isOut || isIn ? 7.5 : 6);
        }
        ctx.restore();
      }
    }

    // Draw nodes
    let maxIdx = 0;
    for (let i = 1; i < 7; i++) if (state.pi[i] > state.pi[maxIdx]) maxIdx = i;

    for (let i = 0; i < 7; i++) {
      const c = coords[i];
      const r = radii[i];
      const isDangling = topo.edges[i].length === 0;
      const isSelected = state.selectedNode === i;
      const isTop = i === maxIdx;

      ctx.save();
      // Subtle glow for top authority or selected node
      if (isSelected || isTop) {
        ctx.beginPath();
        ctx.arc(c.x, c.y, r + 5, 0, Math.PI * 2);
        ctx.fillStyle = isSelected ? p.amberSoft : p.accentSoft;
        ctx.fill();
      }

      // Dangling outer dashed ring
      if (isDangling) {
        ctx.beginPath();
        ctx.arc(c.x, c.y, r + 4, 0, Math.PI * 2);
        ctx.strokeStyle = p.crimson;
        ctx.setLineDash([3, 3]);
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Node fill
      ctx.beginPath();
      ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
      ctx.fillStyle = isSelected ? p.amber : isTop ? p.accent : p.bgSubtle;
      ctx.fill();
      ctx.lineWidth = isSelected || isTop ? 2 : 1.5;
      ctx.strokeStyle = isDangling ? p.crimson : isSelected ? p.amber : isTop ? p.accent : p.ink2;
      ctx.stroke();

      // Label inside circle
      const brightFill = isSelected || isTop;
      const pctText = `${(state.pi[i] * 100).toFixed(1)}%`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      if (r >= 20) {
        ctx.fillStyle = brightFill ? '#FFFFFF' : p.ink;
        ctx.font = `700 ${compact ? 11 : 12.5}px ${FONT_SANS}`;
        ctx.fillText(NODE_NAMES[i], c.x, c.y - 5);
        ctx.font = `600 ${compact ? 8.5 : 9.5}px ${FONT_MONO}`;
        ctx.fillStyle = brightFill ? 'rgba(255,255,255,0.92)' : p.ink2;
        ctx.fillText(pctText, c.x, c.y + 7);
      } else {
        ctx.fillStyle = brightFill ? '#FFFFFF' : p.ink;
        ctx.font = `700 ${compact ? 10 : 11}px ${FONT_SANS}`;
        ctx.fillText(NODE_NAMES[i], c.x, c.y);
        ctx.font = `600 ${compact ? 8.5 : 9.5}px ${FONT_MONO}`;
        ctx.fillStyle = p.ink2;
        ctx.fillText(pctText, c.x, c.y + r + 8);
      }

      if (isDangling) {
        ctx.font = `600 9px ${FONT_SANS}`;
        ctx.fillStyle = p.crimson;
        ctx.fillText('悬挂', c.x, c.y - r - 8);
      }
      ctx.restore();
    }

    // Selection mini-legend in graph corner
    if (state.selectedNode !== -1 && !compact) {
      ctx.font = `500 10px ${FONT_SANS}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillStyle = p.emerald;
      ctx.fillText('● 入边', graphRect.x + 4, graphRect.y + graphRect.h + 4);
      ctx.fillStyle = p.amber;
      ctx.fillText('● 出边', graphRect.x + 48, graphRect.y + graphRect.h + 4);
    }

    // --- Right/Bottom: Convergence Log-Error Chart ---
    const padL = compact ? 32 : 38;
    const padR = 10;
    const padT = compact ? 18 : 18;
    const padB = compact ? 18 : 22;
    const px = chartRect.x + padL;
    const py = chartRect.y + padT;
    const pw = Math.max(40, chartRect.w - padL - padR);
    const ph = Math.max(40, chartRect.h - padT - padB);

    const minLog = -7;
    const maxLog = 0.5;
    const maxK = Math.max(16, state.errors.length + 2);

    const mapX = (k) => px + (k / maxK) * pw;
    const mapY = (lg) => py + ((maxLog - clamp(lg, minLog, maxLog)) / (maxLog - minLog)) * ph;

    // Grid & Y ticks
    ctx.strokeStyle = p.grid;
    ctx.lineWidth = 1;
    ctx.font = `500 9.5px ${FONT_MONO}`;
    ctx.fillStyle = p.ink3;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';

    const yTicks = compact ? [0, -3, -6] : [0, -2, -4, -6];
    for (const yv of yTicks) {
      const yy = mapY(yv);
      ctx.beginPath();
      ctx.moveTo(px, yy);
      ctx.lineTo(px + pw, yy);
      ctx.stroke();
      ctx.fillText(`1e${yv}`, px - 4, yy);
    }

    // Axes
    ctx.strokeStyle = p.axis;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px, py + ph);
    ctx.lineTo(px + pw, py + ph);
    ctx.stroke();

    // X ticks
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const xStep = maxK <= 20 ? 5 : maxK <= 40 ? 10 : 15;
    for (let k = 0; k <= maxK; k += xStep) {
      const xx = mapX(k);
      ctx.fillText(String(k), xx, py + ph + 3);
    }

    // Theoretical envelope: e0 * alpha^k
    const e0 = Math.max(state.errors[0] || 0.5, 1e-6);
    const logAlpha = Math.log10(Math.max(0.05, state.alpha));
    const logE0 = Math.log10(e0);

    ctx.save();
    ctx.strokeStyle = p.amber;
    ctx.setLineDash([4, 3]);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let k = 0; k <= maxK; k++) {
      const lg = logE0 + k * logAlpha;
      const xx = mapX(k);
      const yy = mapY(lg);
      if (k === 0) ctx.moveTo(xx, yy);
      else ctx.lineTo(xx, yy);
    }
    ctx.stroke();
    ctx.restore();

    // Observed L1 error curve
    if (state.errors.length > 0) {
      ctx.save();
      ctx.strokeStyle = p.accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < state.errors.length; i++) {
        const lg = Math.log10(Math.max(state.errors[i], 1e-8));
        const xx = mapX(i);
        const yy = mapY(lg);
        if (i === 0) ctx.moveTo(xx, yy);
        else ctx.lineTo(xx, yy);
      }
      ctx.stroke();

      // Highlight latest point
      const lastI = state.errors.length - 1;
      const lastLg = Math.log10(Math.max(state.errors[lastI], 1e-8));
      ctx.fillStyle = p.accent;
      ctx.beginPath();
      ctx.arc(mapX(lastI), mapY(lastLg), 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Compact legend inside chart top-right
    ctx.save();
    ctx.font = `600 9.5px ${FONT_SANS}`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillStyle = p.accent;
    ctx.fillText('— 实测 L1', px + pw - 2, py + 2);
    ctx.fillStyle = p.amber;
    ctx.fillText('-- α^k 包络', px + pw - 2, py + 14);
    ctx.restore();
  }

  // --- Pointer interactions: Drag nodes & Click to inject weight ---
  function getPointerCanvasPos(e) {
    const rect = shell.canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function findHitNode(pos) {
    const coords = getNodeScreenCoords(lastGraphRect);
    const compact = shell.canvas.getBoundingClientRect().width < 460;
    let best = -1;
    let bestDist = Infinity;
    for (let i = 0; i < 7; i++) {
      const r = getNodeRadius(state.pi[i], compact) + 6;
      const d = Math.hypot(pos.x - coords[i].x, pos.y - coords[i].y);
      if (d <= r && d < bestDist) {
        best = i;
        bestDist = d;
      }
    }
    return best;
  }

  function onPointerDown(e) {
    const pos = getPointerCanvasPos(e);
    const hit = findHitNode(pos);
    pointerDownPos = pos;
    movedDuringDrag = false;
    if (hit !== -1) {
      draggingIdx = hit;
      shell.canvas.setPointerCapture?.(e.pointerId);
    } else if (
      pos.x >= lastGraphRect.x &&
      pos.x <= lastGraphRect.x + lastGraphRect.w &&
      pos.y >= lastGraphRect.y &&
      pos.y <= lastGraphRect.y + lastGraphRect.h
    ) {
      state.selectedNode = -1;
      draw();
    }
  }

  function onPointerMove(e) {
    if (draggingIdx === -1) return;
    const pos = getPointerCanvasPos(e);
    if (pointerDownPos && Math.hypot(pos.x - pointerDownPos.x, pos.y - pointerDownPos.y) > 5) {
      movedDuringDrag = true;
    }
    const nx = clamp((pos.x - lastGraphRect.x) / Math.max(1, lastGraphRect.w), 0.08, 0.92);
    const ny = clamp((pos.y - lastGraphRect.y) / Math.max(1, lastGraphRect.h), 0.10, 0.90);
    state.nodes[draggingIdx].x = nx;
    state.nodes[draggingIdx].y = ny;
    draw();
  }

  function onPointerUp(e) {
    if (draggingIdx !== -1) {
      const hitIdx = draggingIdx;
      draggingIdx = -1;
      try {
        shell.canvas.releasePointerCapture?.(e.pointerId);
      } catch {
        // ignore
      }
      if (!movedDuringDrag) {
        state.selectedNode = hitIdx;
        resetDistribution(hitIdx);
        state.playing = true;
        syncPlayBtn();
        state.lastStepTs = performance.now();
      }
    }
    pointerDownPos = null;
  }

  shell.canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);

  function tick(ts) {
    if (destroyed) return;
    if (state.playing) {
      const curErr = l1Distance(state.pi, state.piStar);
      if (ts - state.lastStepTs > 420 && curErr > 1e-6 && state.step < 60) {
        state.lastStepTs = ts;
        doStep();
        draw();
      }
    }
    rafId = requestAnimationFrame(tick);
  }

  recomputeStationary(true);
  updateMetrics();
  draw();
  rafId = requestAnimationFrame(tick);

  const unbindObservers = bindThemeAndResize(containerEl, draw);

  return () => {
    destroyed = true;
    if (rafId !== null) cancelAnimationFrame(rafId);
    shell.canvas.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('pointercancel', onPointerUp);
    unbindObservers();
  };
}

// ============================================================================
// LAB 2: Radon Transform Sinogram & Filtered Backprojection (CT FBP)
// ============================================================================

function scientificColorLUT(val, isDark) {
  const t = clamp(val, 0, 1);
  if (isDark) {
    // Deep Obsidian -> Indigo -> Cyan -> Warm Ivory
    if (t < 0.35) {
      const u = t / 0.35;
      return [
        Math.round(lerp(17, 48, u)),
        Math.round(lerp(20, 56, u)),
        Math.round(lerp(30, 128, u)),
      ];
    }
    if (t < 0.72) {
      const u = (t - 0.35) / 0.37;
      return [
        Math.round(lerp(48, 72, u)),
        Math.round(lerp(56, 198, u)),
        Math.round(lerp(128, 224, u)),
      ];
    }
    const u = (t - 0.72) / 0.28;
    return [
      Math.round(lerp(72, 248, u)),
      Math.round(lerp(198, 246, u)),
      Math.round(lerp(224, 236, u)),
    ];
  } else {
    // Warm Paper high-contrast scientific ink: Cream-Slate -> Deep Indigo -> Crisp Teal/Bright highlight
    // Keep medical CT intuition: 0 = dark slate/charcoal, 1 = crisp luminous ivory-white
    const g = Math.pow(t, 0.92);
    return [
      Math.round(lerp(24, 248, g)),
      Math.round(lerp(28, 247, g)),
      Math.round(lerp(42, 242, g)),
    ];
  }
}

function sinogramColorLUT(val, isDark) {
  const t = clamp(val, 0, 1);
  if (isDark) {
    if (t < 0.5) {
      const u = t * 2;
      return [
        Math.round(lerp(14, 92, u)),
        Math.round(lerp(18, 78, u)),
        Math.round(lerp(34, 198, u)),
      ];
    }
    const u = (t - 0.5) * 2;
    return [
      Math.round(lerp(92, 250, u)),
      Math.round(lerp(78, 220, u)),
      Math.round(lerp(198, 125, u)),
    ];
  } else {
    // High-contrast Indigo-Amber scientific heatmap
    if (t < 0.5) {
      const u = t * 2;
      return [
        Math.round(lerp(22, 67, u)),
        Math.round(lerp(24, 72, u)),
        Math.round(lerp(48, 192, u)),
      ];
    }
    const u = (t - 0.5) * 2;
    return [
      Math.round(lerp(67, 245, u)),
      Math.round(lerp(72, 212, u)),
      Math.round(lerp(192, 118, u)),
    ];
  }
}

function renderGridToOffscreen(canvas, data, w, h, maxVal, lutFn, isDark) {
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(w, h);
  const px = img.data;
  const invMax = maxVal > 1e-6 ? 1 / maxVal : 1;

  for (let i = 0; i < w * h; i++) {
    const [r, g, b] = lutFn(data[i] * invMax, isDark);
    const o = i * 4;
    px[o] = r;
    px[o + 1] = g;
    px[o + 2] = b;
    px[o + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
}

function mountCtRadonLab(containerEl) {
  const shell = createLabShell(containerEl, {
    title: '实时仿真 · 拉东变换正弦图与 CT 滤波反投影 (FBP)',
    badge: '医学影像 / 积分反演',
    formula:
      '(\\mathcal{R}f)(\\theta, s) = \\int_{\\mathbb{R}} f(s\\cos\\theta - t\\sin\\theta,\\, s\\sin\\theta + t\\cos\\theta)\\,dt,\\quad \\hat{f} = \\mathcal{R}^\\#\\!\\bigl[\\mathcal{F}^{-1}(|\\omega|\\widehat{\\mathcal{R}f})\\bigr]',
    hint: '切换「斜坡滤波 FBP」与「未滤波反投影」感受 |ω| 滤波器瞬间消除 1/r 模糊；拉低投影角度数可直观观察星状条纹伪影，增大噪声则可见高频放大权衡。',
  });

  const GRID_SIZE = 52;
  const NUM_DET = 81;

  const state = {
    phantomKey: 'brain',
    numAngles: 36,
    noiseSigma: 0.0,
    useRampFilter: true,
    truthGrid: null,
    sinoObj: null,
    reconGrid: null,
    metrics: { psnr: 0, rmse: 0, nrmse: 0 },
  };

  let destroyed = false;
  const offTruth = document.createElement('canvas');
  const offSino = document.createElement('canvas');
  const offRecon = document.createElement('canvas');
  let lastThemeDark = null;

  function recompute(rebuildTruth = false) {
    const phantom = CT_PHANTOMS[state.phantomKey];
    if (rebuildTruth || !state.truthGrid) {
      state.truthGrid = samplePhantomGrid(phantom.ellipses, GRID_SIZE);
    }
    state.sinoObj = computeRadonSinogram(phantom.ellipses, state.numAngles, NUM_DET, state.noiseSigma, 2026);
    state.reconGrid = reconstructCT(state.sinoObj, GRID_SIZE, state.useRampFilter);
    state.metrics = computeReconstructionMetrics(state.truthGrid, state.reconGrid);
    lastThemeDark = null; // force offscreen LUT refresh
    updateMetrics();
    draw();
  }

  // Controls
  const phantomGroup = document.createElement('div');
  phantomGroup.className = 'af-sb-presets';
  const phantomBtns = new Map();
  for (const [key, cfg] of Object.entries(CT_PHANTOMS)) {
    const btn = createActionButton(cfg.label, {
      active: key === state.phantomKey,
      onClick: () => {
        state.phantomKey = key;
        phantomBtns.forEach((b, k) => b.classList.toggle('is-active', k === key));
        recompute(true);
      },
    });
    phantomBtns.set(key, btn);
    phantomGroup.appendChild(btn);
  }

  const filterGroup = document.createElement('div');
  filterGroup.className = 'af-sb-presets';
  const fbpBtn = createActionButton('斜坡滤波 FBP (|ω|)', {
    active: true,
    onClick: () => {
      state.useRampFilter = true;
      fbpBtn.classList.add('is-active');
      rawBtn.classList.remove('is-active');
      recompute(false);
    },
  });
  const rawBtn = createActionButton('未滤波反投影 (1/r 模糊)', {
    active: false,
    onClick: () => {
      state.useRampFilter = false;
      rawBtn.classList.add('is-active');
      fbpBtn.classList.remove('is-active');
      recompute(false);
    },
  });
  filterGroup.append(fbpBtn, rawBtn);

  const anglesCtrl = createSliderControl({
    label: '投影角度 Nθ',
    min: 6,
    max: 64,
    step: 1,
    value: state.numAngles,
    format: (v) => `${v}`,
    onInput: (v) => {
      state.numAngles = Math.round(v);
      recompute(false);
    },
  });

  const noiseCtrl = createSliderControl({
    label: '探测器噪声 σ',
    min: 0,
    max: 0.12,
    step: 0.005,
    value: state.noiseSigma,
    format: (v) => v.toFixed(3),
    onInput: (v) => {
      state.noiseSigma = v;
      recompute(false);
    },
  });

  shell.controlsEl.append(phantomGroup, filterGroup, anglesCtrl.el, noiseCtrl.el);

  function updateMetrics() {
    const degStep = (180 / state.numAngles).toFixed(1);
    shell.metricsEl.innerHTML = `
      <span class="af-sb-metric">投影视角<strong>${state.numAngles} (Δθ=${degStep}°)</strong></span>
      <span class="af-sb-metric af-sb-metric--accent">重建 PSNR<strong>${state.metrics.psnr.toFixed(2)} dB</strong></span>
      <span class="af-sb-metric af-sb-metric--emerald">归一化 RMSE<strong>${(state.metrics.nrmse * 100).toFixed(1)}%</strong></span>
      <span class="af-sb-metric ${state.useRampFilter ? 'af-sb-metric--accent' : 'af-sb-metric--crimson'}">滤波模式<strong>${state.useRampFilter ? 'Ram-Lak |ω| 开启' : '未滤波 (1/r 模糊)'}</strong></span>
    `;
  }

  function refreshOffscreens(isDark) {
    if (lastThemeDark === isDark) return;
    lastThemeDark = isDark;

    let maxTruth = 0;
    for (let i = 0; i < state.truthGrid.length; i++) {
      if (state.truthGrid[i] > maxTruth) maxTruth = state.truthGrid[i];
    }
    let maxSino = 0;
    const sino = state.sinoObj.sino;
    for (let i = 0; i < sino.length; i++) {
      if (sino[i] > maxSino) maxSino = sino[i];
    }

    // Transpose sinogram into (x = theta, y = s) image so sine waves run horizontally left-to-right!
    const sinoW = state.sinoObj.numAngles;
    const sinoH = state.sinoObj.numDetectors;
    const sinoTrans = new Float32Array(sinoW * sinoH);
    for (let ia = 0; ia < sinoW; ia++) {
      for (let is = 0; is < sinoH; is++) {
        sinoTrans[is * sinoW + ia] = sino[ia * sinoH + is];
      }
    }

    renderGridToOffscreen(offTruth, state.truthGrid, GRID_SIZE, GRID_SIZE, maxTruth || 1, scientificColorLUT, isDark);
    renderGridToOffscreen(offSino, sinoTrans, sinoW, sinoH, maxSino || 1, sinogramColorLUT, isDark);
    renderGridToOffscreen(
      offRecon,
      state.reconGrid,
      GRID_SIZE,
      GRID_SIZE,
      maxTruth || 1,
      scientificColorLUT,
      isDark
    );
  }

  function drawPanelFrame(ctx, p, box, title, subtitle, offCanvas, smooth = true, isCircleGantry = false) {
    ctx.save();
    ctx.font = `600 ${box.compact ? 10 : 11.5}px ${FONT_SANS}`;
    ctx.fillStyle = p.ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(title, box.x + box.w * 0.5, box.y - 4);

    // Draw image clipped inside rounded scientific frame
    drawRoundedRect(ctx, box.x, box.y, box.w, box.h, 8);
    ctx.save();
    ctx.clip();
    ctx.imageSmoothingEnabled = smooth;
    ctx.drawImage(offCanvas, box.x, box.y, box.w, box.h);

    if (isCircleGantry) {
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.arc(box.x + box.w * 0.5, box.y + box.h * 0.5, Math.min(box.w, box.h) * 0.48, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    drawRoundedRect(ctx, box.x, box.y, box.w, box.h, 8);
    ctx.strokeStyle = p.axis;
    ctx.lineWidth = 1;
    ctx.stroke();

    if (subtitle) {
      ctx.font = `500 ${box.compact ? 9 : 10}px ${FONT_MONO}`;
      ctx.fillStyle = p.ink3;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(subtitle, box.x + box.w * 0.5, box.y + box.h + 4);
    }
    ctx.restore();
  }

  function draw() {
    if (destroyed) return;
    const p = readThemePalette();
    const { ctx, width, height } = setupCanvasContext(shell.canvas);
    refreshOffscreens(p.isDark);

    ctx.fillStyle = p.bg;
    ctx.fillRect(0, 0, width, height);

    const degStep = (180 / state.numAngles).toFixed(1);
    const narrow = width < 480;

    if (narrow) {
      // Compact 2-top + 1-bottom triptych so 320px screens remain sharp & zero-overflow
      const topY = 20;
      const gap = 10;
      const side = Math.min(Math.floor((width - 24 - gap) * 0.5), Math.floor((height - 54) * 0.5));
      const row1W = side * 2 + gap;
      const startX = Math.round((width - row1W) * 0.5);

      const box1 = { x: startX, y: topY, w: side, h: side, compact: true };
      const box2 = { x: startX + side + gap, y: topY, w: side, h: side, compact: true };
      const box3Y = topY + side + 26;
      const side3 = Math.min(side, Math.max(76, height - box3Y - 16));
      const box3 = { x: Math.round((width - side3) * 0.5), y: box3Y, w: side3, h: side3, compact: true };

      drawPanelFrame(ctx, p, box1, '1. 真实模体 f(x,y)', '', offTruth, true, true);
      drawPanelFrame(ctx, p, box2, `2. 正弦图 Δθ=${degStep}°`, '', offSino, false, false);
      drawPanelFrame(
        ctx,
        p,
        box3,
        state.useRampFilter ? '3. FBP 重建 f̂' : '3. 未滤波重建 f̂',
        `PSNR ${state.metrics.psnr.toFixed(1)} dB`,
        offRecon,
        true,
        true
      );
    } else {
      // Desktop / tablet horizontal 3-panel triptych
      const padX = 16;
      const gap = 16;
      const maxSideW = Math.floor((width - padX * 2 - gap * 2) / 3);
      const maxSideH = Math.floor(height - 56);
      const side = Math.max(100, Math.min(maxSideW, maxSideH));
      const totalW = side * 3 + gap * 2;
      const startX = Math.round((width - totalW) * 0.5);
      const topY = Math.round((height - side) * 0.5) + 2;

      const box1 = { x: startX, y: topY, w: side, h: side, compact: false };
      const box2 = { x: startX + side + gap, y: topY, w: side, h: side, compact: false };
      const box3 = { x: startX + (side + gap) * 2, y: topY, w: side, h: side, compact: false };

      drawPanelFrame(ctx, p, box1, '1. 真实断层模体 f(x,y)', '解析多椭圆 GT', offTruth, true, true);
      drawPanelFrame(
        ctx,
        p,
        box2,
        '2. 正弦图 Sinogram Rf(θ,s)',
        `θ∈[0,π) · Δθ=${degStep}°`,
        offSino,
        false,
        false
      );
      drawPanelFrame(
        ctx,
        p,
        box3,
        state.useRampFilter ? '3. FBP 重建 f̂(x,y)' : '3. 未滤波反投影 f̂(x,y)',
        `52×52 · PSNR ${state.metrics.psnr.toFixed(1)} dB`,
        offRecon,
        true,
        true
      );

      // Subtle connecting arrows between panels
      ctx.save();
      ctx.fillStyle = p.ink3;
      ctx.font = `600 11px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('→', box1.x + box1.w + gap * 0.5, topY + side * 0.5);
      ctx.fillText('→', box2.x + box2.w + gap * 0.5, topY + side * 0.5);
      ctx.restore();
    }
  }

  recompute(true);
  const unbindObservers = bindThemeAndResize(containerEl, draw);

  return () => {
    destroyed = true;
    unbindObservers();
  };
}

// ============================================================================
// LAB 3: Sinkhorn Optimal Transport & Flow Matching Straight Geodesics
// ============================================================================

const OT_PRESETS = {
  bimodal: { label: '双峰分离' },
  rings: { label: '同心圆环' },
  crescent: { label: '新月流形' },
};

function generateOtDistributions(presetKey, count = 24) {
  // World coordinates scaled by ~2.2 so pairwise squared distances span O(0.1..16),
  // making epsilon in [0.04, 0.80] transition vividly from near-Monge permutation to diffuse coupling.
  const S = 2.2;
  const rand = mulberry32(4207);
  const source = [];
  for (let i = 0; i < count; i++) {
    const gx = gaussianNoise(rand) * 0.14;
    const gy = gaussianNoise(rand) * 0.28;
    source.push({
      x: clamp(-0.74 + gx, -1.05, -0.42) * S,
      y: clamp(gy, -0.82, 0.82) * S,
    });
  }

  const target = [];
  const randT = mulberry32(presetKey === 'bimodal' ? 101 : presetKey === 'rings' ? 202 : 303);

  if (presetKey === 'bimodal') {
    for (let i = 0; i < count; i++) {
      const top = i < count / 2;
      const cx = 0.68 + gaussianNoise(randT) * 0.13;
      const cy = (top ? -0.48 : 0.48) + gaussianNoise(randT) * 0.14;
      target.push({ x: clamp(cx, 0.30, 1.04) * S, y: clamp(cy, -0.84, 0.84) * S });
    }
  } else if (presetKey === 'rings') {
    for (let i = 0; i < count; i++) {
      const inner = i < 8;
      const idx = inner ? i : i - 8;
      const total = inner ? 8 : count - 8;
      const ang = (idx / total) * Math.PI * 2 + (inner ? 0.2 : 0.05);
      const r = (inner ? 0.20 : 0.48) + gaussianNoise(randT) * 0.025;
      target.push({
        x: (0.62 + r * Math.cos(ang)) * S,
        y: (r * Math.sin(ang)) * S,
      });
    }
  } else {
    // Crescent / two-moons manifold
    for (let i = 0; i < count; i++) {
      const upper = i < count / 2;
      const u = (upper ? i : i - count / 2) / (count / 2 - 1);
      const ang = lerp(-0.15, Math.PI + 0.15, u);
      const r = 0.36 + gaussianNoise(randT) * 0.03;
      if (upper) {
        target.push({
          x: (0.56 + r * Math.cos(ang)) * S,
          y: (-0.14 - r * Math.sin(ang) * 0.92) * S,
        });
      } else {
        target.push({
          x: (0.78 - r * Math.cos(ang)) * S,
          y: (0.14 + r * Math.sin(ang) * 0.92) * S,
        });
      }
    }
  }

  // Sort both distributions by y so the Sinkhorn coupling heatmap clearly exhibits near-diagonal structure at low eps
  source.sort((a, b) => a.y - b.y);
  target.sort((a, b) => a.y - b.y);

  return { source, target };
}

function buildOtEulerPaths(source, baryTargets, mode, eulerSteps) {
  const n = source.length;
  const h = 1 / eulerSteps;
  const paths = new Array(n);
  let totalEndpointErr = 0;

  for (let i = 0; i < n; i++) {
    const sx = source[i].x;
    const sy = source[i].y;
    const tx = baryTargets[i].x;
    const ty = baryTargets[i].y;
    const dx = tx - sx;
    const dy = ty - sy;
    const dist = Math.hypot(dx, dy) || 1;
    // Perpendicular vector for curved diffusion trajectory
    const sign = i % 2 === 0 ? 1 : -1;
    const nx = (-dy / dist) * sign;
    const ny = (dx / dist) * sign;
    const amp1 = mode === 'curved' ? 0.72 : 0.0;
    const amp2 = mode === 'curved' ? 0.22 : 0.0;

    // Reference continuous curve z_ref(u) = (1-u)s + u*t + amp1*sin(pi*u)*n + amp2*sin(2*pi*u)*n
    // Exact velocity v(u) = (t - s) + amp1*pi*cos(pi*u)*n + amp2*2*pi*cos(2*pi*u)*n
    const pts = [{ x: sx, y: sy }];
    let cx = sx;
    let cy = sy;
    for (let k = 0; k < eulerSteps; k++) {
      const u = k * h;
      const vx = dx + (amp1 * Math.PI * Math.cos(Math.PI * u) + amp2 * 2 * Math.PI * Math.cos(2 * Math.PI * u)) * nx;
      const vy = dy + (amp1 * Math.PI * Math.cos(Math.PI * u) + amp2 * 2 * Math.PI * Math.cos(2 * Math.PI * u)) * ny;
      cx += h * vx;
      cy += h * vy;
      pts.push({ x: cx, y: cy });
    }

    const endErr = Math.hypot(cx - tx, cy - ty);
    totalEndpointErr += endErr;

    paths[i] = {
      pts,
      amp1,
      amp2,
      nx,
      ny,
      sx,
      sy,
      tx,
      ty,
      endErr,
    };
  }

  return {
    paths,
    meanEndpointErr: totalEndpointErr / Math.max(1, n),
  };
}

function samplePolyline(pts, t) {
  const segs = pts.length - 1;
  if (segs <= 0) return pts[0];
  const clamped = clamp(t, 0, 1);
  const f = clamped * segs;
  const idx = Math.min(segs - 1, Math.floor(f));
  const local = f - idx;
  return {
    x: lerp(pts[idx].x, pts[idx + 1].x, local),
    y: lerp(pts[idx].y, pts[idx + 1].y, local),
  };
}

function mountOtFlowLab(containerEl) {
  const shell = createLabShell(containerEl, {
    title: '实时仿真 · Sinkhorn 最优传输与流匹配直线测地线',
    badge: '生成式 AI / 最优传输',
    formula:
      '\\pi_\\varepsilon^* = \\arg\\min_{\\pi\\in\\Pi(\\mu,\\nu)} \\langle C,\\pi\\rangle - \\varepsilon H(\\pi),\\quad z_{k+1} = z_k + \\tfrac{1}{N} v_{t_k}(z_k)',
    hint: '调节熵正则 ε 观察 Sinkhorn 耦合从弥散变锐利；在少 Euler 步数 (N=2~4) 下切换「直线流匹配」与「弯曲扩散路径」，直观体会直线测地线为何能实现少步高质量生成。',
  });

  const state = {
    presetKey: 'bimodal',
    eps: 0.10,
    t: 0.65,
    eulerSteps: 4,
    mode: 'rectified', // 'rectified' | 'curved'
    playing: true,
    source: [],
    target: [],
    ot: null,
    flow: null,
  };

  let destroyed = false;
  let rafId = null;
  let lastTs = 0;

  function recomputeAll(regenPts = false) {
    if (regenPts || state.source.length === 0) {
      const dist = generateOtDistributions(state.presetKey, 24);
      state.source = dist.source;
      state.target = dist.target;
    }
    state.ot = solveSinkhornLog(state.source, state.target, state.eps, 180);
    state.flow = buildOtEulerPaths(state.source, state.ot.baryTargets, state.mode, state.eulerSteps);
    updateMetrics();
    draw();
  }

  function recomputeFlowOnly() {
    if (!state.ot) return recomputeAll(true);
    state.flow = buildOtEulerPaths(state.source, state.ot.baryTargets, state.mode, state.eulerSteps);
    updateMetrics();
    draw();
  }

  // Controls
  const presetGroup = document.createElement('div');
  presetGroup.className = 'af-sb-presets';
  const presetBtns = new Map();
  for (const [key, cfg] of Object.entries(OT_PRESETS)) {
    const btn = createActionButton(cfg.label, {
      active: key === state.presetKey,
      onClick: () => {
        state.presetKey = key;
        presetBtns.forEach((b, k) => b.classList.toggle('is-active', k === key));
        recomputeAll(true);
      },
    });
    presetBtns.set(key, btn);
    presetGroup.appendChild(btn);
  }

  const modeGroup = document.createElement('div');
  modeGroup.className = 'af-sb-presets';
  const rectBtn = createActionButton('直线流匹配 (Rectified OT)', {
    active: true,
    onClick: () => {
      state.mode = 'rectified';
      rectBtn.classList.add('is-active');
      curvBtn.classList.remove('is-active');
      recomputeFlowOnly();
    },
  });
  const curvBtn = createActionButton('弯曲扩散路径 (Curved SDE)', {
    active: false,
    onClick: () => {
      state.mode = 'curved';
      curvBtn.classList.add('is-active');
      rectBtn.classList.remove('is-active');
      recomputeFlowOnly();
    },
  });
  const playBtn = createActionButton('暂停', {
    active: true,
    onClick: () => {
      state.playing = !state.playing;
      playBtn.textContent = state.playing ? '暂停' : '播放';
      playBtn.classList.toggle('is-active', state.playing);
      if (state.playing) lastTs = performance.now();
    },
  });
  modeGroup.append(rectBtn, curvBtn, playBtn);

  const epsCtrl = createSliderControl({
    label: '熵正则 ε',
    min: 0.04,
    max: 0.80,
    step: 0.02,
    value: state.eps,
    format: (v) => v.toFixed(2),
    onInput: (v) => {
      state.eps = v;
      recomputeAll(false);
    },
  });

  const tCtrl = createSliderControl({
    label: '演化时刻 t',
    min: 0,
    max: 1,
    step: 0.01,
    value: state.t,
    format: (v) => v.toFixed(2),
    onInput: (v) => {
      state.t = v;
      state.playing = false;
      playBtn.textContent = '播放';
      playBtn.classList.remove('is-active');
      draw();
    },
  });

  const eulerCtrl = createSliderControl({
    label: 'Euler 步数 N',
    min: 2,
    max: 16,
    step: 1,
    value: state.eulerSteps,
    format: (v) => `${v} 步`,
    onInput: (v) => {
      state.eulerSteps = Math.round(v);
      recomputeFlowOnly();
    },
  });

  shell.controlsEl.append(presetGroup, modeGroup, epsCtrl.el, tCtrl.el, eulerCtrl.el);

  function updateMetrics() {
    if (!state.ot || !state.flow) return;
    const err = state.flow.meanEndpointErr;
    shell.metricsEl.innerHTML = `
      <span class="af-sb-metric af-sb-metric--accent">W2 传输代价<strong>${state.ot.w2.toFixed(3)}</strong></span>
      <span class="af-sb-metric">耦合熵 H(π_ε)<strong>${state.ot.entropy.toFixed(2)} nats</strong></span>
      <span class="af-sb-metric ${err < 0.05 ? 'af-sb-metric--emerald' : 'af-sb-metric--crimson'}">Euler 终端误差<strong>${err.toFixed(3)}</strong></span>
      <span class="af-sb-metric af-sb-metric--amber">步数 / 模式<strong>${state.eulerSteps}步 · ${state.mode === 'rectified' ? '直线 OT' : '弯曲 SDE'}</strong></span>
    `;
  }

  function draw() {
    if (destroyed || !state.ot || !state.flow) return;
    const p = readThemePalette();
    const { ctx, width, height } = setupCanvasContext(shell.canvas);
    const compact = width < 460;

    ctx.fillStyle = p.bg;
    ctx.fillRect(0, 0, width, height);

    const padX = compact ? 14 : 26;
    const padTop = 26;
    const padBot = 20;
    const plotW = width - padX * 2;
    const plotH = height - padTop - padBot;

    // World bounds scaled to match S=2.2 physical OT coordinates
    const xMin = -1.22 * 2.2;
    const xMax = 1.32 * 2.2;
    const yMin = -1.04 * 2.2;
    const yMax = 1.04 * 2.2;
    const toScreen = (wx, wy) => ({
      x: padX + ((wx - xMin) / (xMax - xMin)) * plotW,
      y: padTop + ((wy - yMin) / (yMax - yMin)) * plotH,
    });

    // Subtle background grid
    ctx.strokeStyle = p.grid;
    ctx.lineWidth = 1;
    for (let gx = -2.0; gx <= 2.01; gx += 1.0) {
      const s0 = toScreen(gx, yMin);
      const s1 = toScreen(gx, yMax);
      ctx.beginPath();
      ctx.moveTo(s0.x, s0.y);
      ctx.lineTo(s1.x, s1.y);
      ctx.stroke();
    }
    for (let gy = -2.0; gy <= 2.01; gy += 1.0) {
      const s0 = toScreen(xMin, gy);
      const s1 = toScreen(xMax, gy);
      ctx.beginPath();
      ctx.moveTo(s0.x, s0.y);
      ctx.lineTo(s1.x, s1.y);
      ctx.stroke();
    }

    // Header labels
    ctx.font = `600 ${compact ? 10 : 11.5}px ${FONT_SANS}`;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.fillStyle = p.cyan;
    ctx.fillText('源分布 μ (24)', padX, 7);

    ctx.textAlign = 'right';
    ctx.fillStyle = p.emerald;
    ctx.fillText(`目标 ν · ${OT_PRESETS[state.presetKey].label}`, width - padX, 7);

    // 1) Draw significant Sinkhorn coupling lines pi_ij
    const { pi, n, m, maxPi } = state.ot;
    const thresh = Math.max(0.06 / n, maxPi * 0.08);
    ctx.save();
    for (let i = 0; i < n; i++) {
      const sPt = toScreen(state.source[i].x, state.source[i].y);
      for (let j = 0; j < m; j++) {
        const w = pi[i * m + j];
        if (w < thresh) continue;
        const norm = clamp(w / Math.max(maxPi, 1e-9), 0, 1);
        const tPt = toScreen(state.target[j].x, state.target[j].y);
        ctx.strokeStyle = p.accent;
        ctx.globalAlpha = 0.06 + 0.24 * norm;
        ctx.lineWidth = 0.7 + 1.2 * norm;
        ctx.beginPath();
        ctx.moveTo(sPt.x, sPt.y);
        ctx.lineTo(tPt.x, tPt.y);
        ctx.stroke();
      }
    }
    ctx.restore();

    // 2) Draw reference continuous trajectories (dashed) + Euler polylines (solid)
    const { paths } = state.flow;
    for (let i = 0; i < paths.length; i++) {
      const item = paths[i];

      // Reference continuous trajectory in curved mode
      if (state.mode === 'curved') {
        ctx.save();
        ctx.strokeStyle = p.ink3;
        ctx.globalAlpha = 0.28;
        ctx.setLineDash([3, 3]);
        ctx.lineWidth = 1;
        ctx.beginPath();
        const samples = 22;
        for (let s = 0; s <= samples; s++) {
          const u = s / samples;
          const bend = item.amp1 * Math.sin(Math.PI * u) + item.amp2 * Math.sin(2 * Math.PI * u);
          const wx = lerp(item.sx, item.tx, u) + bend * item.nx;
          const wy = lerp(item.sy, item.ty, u) + bend * item.ny;
          const sp = toScreen(wx, wy);
          if (s === 0) ctx.moveTo(sp.x, sp.y);
          else ctx.lineTo(sp.x, sp.y);
        }
        ctx.stroke();
        ctx.restore();
      }

      // Euler piecewise-linear path
      ctx.save();
      ctx.strokeStyle = state.mode === 'rectified' ? p.accent : p.crimson;
      ctx.globalAlpha = 0.42;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      for (let k = 0; k < item.pts.length; k++) {
        const sp = toScreen(item.pts[k].x, item.pts[k].y);
        if (k === 0) ctx.moveTo(sp.x, sp.y);
        else ctx.lineTo(sp.x, sp.y);
      }
      ctx.stroke();

      // Euler terminal drift marker (hollow ring at Euler t=1 when curved error is visible)
      if (item.endErr > 0.03) {
        const endPt = toScreen(item.pts[item.pts.length - 1].x, item.pts[item.pts.length - 1].y);
        ctx.globalAlpha = 0.65;
        ctx.strokeStyle = p.crimson;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(endPt.x, endPt.y, 3.2, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 3) Draw source particles & target particles
    for (let i = 0; i < n; i++) {
      const sp = toScreen(state.source[i].x, state.source[i].y);
      ctx.fillStyle = p.cyan;
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, compact ? 3.2 : 4, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let j = 0; j < m; j++) {
      const tp = toScreen(state.target[j].x, state.target[j].y);
      ctx.fillStyle = p.emerald;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.arc(tp.x, tp.y, compact ? 3.5 : 4.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 4) Draw flowing particles at time t along Euler path
    for (let i = 0; i < paths.length; i++) {
      const cur = samplePolyline(paths[i].pts, state.t);
      const cp = toScreen(cur.x, cur.y);
      ctx.fillStyle = state.mode === 'rectified' ? p.accent : p.amber;
      ctx.strokeStyle = p.bg;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(cp.x, cp.y, compact ? 4.1 : 5.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // 5) Optional Sinkhorn coupling matrix mini-heatmap inset on desktop (>=540px)
    if (width >= 540) {
      const boxS = 54;
      const bx = width - padX - boxS;
      const by = height - padBot - boxS - 4;
      ctx.save();
      drawRoundedRect(ctx, bx - 4, by - 16, boxS + 8, boxS + 20, 6);
      ctx.fillStyle = p.bgSubtle;
      ctx.globalAlpha = 0.92;
      ctx.fill();
      ctx.strokeStyle = p.axis;
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.globalAlpha = 1;
      ctx.font = `600 9px ${FONT_MONO}`;
      ctx.fillStyle = p.ink2;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText('耦合矩阵 π_ε', bx + boxS * 0.5, by - 13);

      const cell = boxS / n;
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < m; j++) {
          const val = clamp(pi[i * m + j] / Math.max(maxPi, 1e-9), 0, 1);
          if (val < 0.04) continue;
          ctx.fillStyle = p.accent;
          ctx.globalAlpha = Math.pow(val, 0.72);
          ctx.fillRect(bx + j * cell, by + i * cell, Math.ceil(cell), Math.ceil(cell));
        }
      }
      ctx.restore();
    }

    // Bottom status caption
    ctx.font = `500 ${compact ? 9.5 : 10.5}px ${FONT_SANS}`;
    ctx.fillStyle = p.ink3;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillText(
      state.mode === 'rectified'
        ? `直线 OT 测地线 · t=${state.t.toFixed(2)} (${state.eulerSteps} 步精准命中)`
        : `弯曲 SDE 路径 · t=${state.t.toFixed(2)} (红圈为 ${state.eulerSteps} 步 Euler 偏移落点)`,
      padX,
      height - 4
    );
  }

  function tick(ts) {
    if (destroyed) return;
    if (state.playing) {
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      state.t += dt * 0.36;
      if (state.t > 1.15) state.t = 0; // slight pause at t=1 to inspect endpoint error
      tCtrl.setValue(Math.min(1, state.t));
      draw();
    } else {
      lastTs = ts;
    }
    rafId = requestAnimationFrame(tick);
  }

  recomputeAll(true);
  rafId = requestAnimationFrame(tick);
  const unbindObservers = bindThemeAndResize(containerEl, draw);

  return () => {
    destroyed = true;
    if (rafId !== null) cancelAnimationFrame(rafId);
    unbindObservers();
  };
}

// ============================================================================
// LAB 4: Geometric Brownian Motion, Quadratic Variation & Itô Delta Hedging
// ============================================================================

function mountItoBsLab(containerEl) {
  const shell = createLabShell(containerEl, {
    title: '实时仿真 · 几何布朗运动、二次变差与伊藤 Delta 对冲',
    badge: '随机微积分 / Black-Scholes',
    formula:
      'dS_t = \\mu S_t\\,dt + \\sigma S_t\\,dW_t,\\quad (dW_t)^2 = dt,\\quad \\frac{\\partial V}{\\partial t} + \\tfrac{1}{2}\\sigma^2 S^2\\frac{\\partial^2 V}{\\partial S^2} + rS\\frac{\\partial V}{\\partial S} - rV = 0',
    hint: '拖动预期漂移 μ，股价走势剧烈改变但 Black-Scholes 公允价 C0 纹丝不动（无套利风险中性定价）；增大对冲步数 N，对冲误差骤降且二次变差 Σ(ΔW)^2 紧贴直线 t。',
  });

  const FINE_STEPS = 1200;
  const S0 = 100;
  const K = 100;
  const T = 1.0;
  const R = 0.03;

  const state = {
    sigma: 0.28,
    steps: 36,
    mu: 0.10,
    seed: 9071,
    dZPrimary: null,
    dZRefs: [],
    sim: null,
    refPaths: [],
  };

  let destroyed = false;

  function generateNoiseBank() {
    const rand = mulberry32(state.seed);
    state.dZPrimary = new Float64Array(FINE_STEPS);
    for (let i = 0; i < FINE_STEPS; i++) state.dZPrimary[i] = gaussianNoise(rand);
    state.dZRefs = [];
    for (let p = 0; p < 5; p++) {
      const arr = new Float64Array(FINE_STEPS);
      for (let i = 0; i < FINE_STEPS; i++) arr[i] = gaussianNoise(rand);
      state.dZRefs.push(arr);
    }
  }

  function recompute() {
    if (!state.dZPrimary) generateNoiseBank();
    state.sim = simulateItoHedge({
      dZFine: state.dZPrimary,
      S0,
      K,
      T,
      r: R,
      mu: state.mu,
      sigma: state.sigma,
      steps: state.steps,
    });

    // Compute 5 reference GBM trajectories (downsampled to 120 points for crisp fast plotting)
    const dtFine = T / FINE_STEPS;
    const sqrtDt = Math.sqrt(dtFine);
    state.refPaths = state.dZRefs.map((dZ) => {
      const pts = new Float64Array(121);
      pts[0] = S0;
      let W = 0;
      const stride = FINE_STEPS / 120;
      for (let k = 1; k <= 120; k++) {
        for (let j = 0; j < stride; j++) {
          W += dZ[(k - 1) * stride + j] * sqrtDt;
        }
        const t = (k / 120) * T;
        pts[k] = S0 * Math.exp((state.mu - 0.5 * state.sigma * state.sigma) * t + state.sigma * W);
      }
      return pts;
    });

    updateMetrics();
    draw();
  }

  // Controls
  const sigmaCtrl = createSliderControl({
    label: '波动率 σ',
    min: 0.10,
    max: 0.65,
    step: 0.01,
    value: state.sigma,
    format: (v) => `${(v * 100).toFixed(0)}%`,
    onInput: (v) => {
      state.sigma = v;
      recompute();
    },
  });

  const stepsCtrl = createSliderControl({
    label: '对冲步数 N',
    min: 8,
    max: 120,
    step: 2,
    value: state.steps,
    format: (v) => `${v}`,
    onInput: (v) => {
      state.steps = Math.round(v);
      recompute();
    },
  });

  const muCtrl = createSliderControl({
    label: '主观漂移 μ',
    min: -0.25,
    max: 0.35,
    step: 0.01,
    value: state.mu,
    format: (v) => `${v >= 0 ? '+' : ''}${(v * 100).toFixed(0)}%`,
    onInput: (v) => {
      state.mu = v;
      recompute();
    },
  });

  const resampleBtn = createActionButton('换一组随机路径', {
    onClick: () => {
      state.seed = (state.seed + 7919) >>> 0;
      generateNoiseBank();
      recompute();
    },
  });

  shell.controlsEl.append(sigmaCtrl.el, stepsCtrl.el, muCtrl.el, resampleBtn);

  function updateMetrics() {
    if (!state.sim) return;
    const err = state.sim.terminalHedgeError;
    const sign = err >= 0 ? '+' : '';
    shell.metricsEl.innerHTML = `
      <span class="af-sb-metric af-sb-metric--accent">BS 公允价 C0 (与μ无关)<strong>${state.sim.C0.toFixed(2)}</strong></span>
      <span class="af-sb-metric">初始 Δ0<strong>${state.sim.delta0.toFixed(3)}</strong></span>
      <span class="af-sb-metric ${Math.abs(err) < 2.5 ? 'af-sb-metric--emerald' : 'af-sb-metric--crimson'}">对冲终端误差<strong>${sign}${err.toFixed(2)}</strong></span>
      <span class="af-sb-metric af-sb-metric--amber">二次变差 Σ(ΔW)²/T<strong>${state.sim.qvRatio.toFixed(3)}</strong></span>
    `;
  }

  function draw() {
    if (destroyed || !state.sim) return;
    const p = readThemePalette();
    const { ctx, width, height } = setupCanvasContext(shell.canvas);
    const compact = width < 460;

    ctx.fillStyle = p.bg;
    ctx.fillRect(0, 0, width, height);

    const upperH = Math.round(height * 0.56);
    const lowerY = upperH + 4;
    const lowerH = height - lowerY;

    // Track separator
    ctx.strokeStyle = p.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(10, upperH + 2);
    ctx.lineTo(width - 10, upperH + 2);
    ctx.stroke();

    // ================= UPPER TRACK: GBM Paths + Strike K + Live Delta =================
    const uPadL = compact ? 34 : 42;
    const uPadR = compact ? 30 : 38;
    const uPadT = 20;
    const uPadB = 14;
    const uw = Math.max(60, width - uPadL - uPadR);
    const uh = Math.max(40, upperH - uPadT - uPadB);

    // Compute dynamic Y scale across primary + reference paths
    let sMin = K * 0.72;
    let sMax = K * 1.32;
    const sPrimary = state.sim.SFine;
    for (let i = 0; i <= FINE_STEPS; i += 6) {
      if (sPrimary[i] < sMin) sMin = sPrimary[i];
      if (sPrimary[i] > sMax) sMax = sPrimary[i];
    }
    for (const ref of state.refPaths) {
      for (let i = 0; i < ref.length; i += 4) {
        if (ref[i] < sMin) sMin = ref[i];
        if (ref[i] > sMax) sMax = ref[i];
      }
    }
    const sMargin = (sMax - sMin) * 0.08;
    sMin = Math.max(10, sMin - sMargin);
    sMax = sMax + sMargin;

    const mapUX = (t) => uPadL + (t / T) * uw;
    const mapUY = (s) => uPadT + ((sMax - s) / Math.max(1, sMax - sMin)) * uh;
    const mapDeltaY = (d) => uPadT + (1 - clamp(d, 0, 1)) * uh;

    // Header
    ctx.font = `600 ${compact ? 10 : 11.5}px ${FONT_SANS}`;
    ctx.fillStyle = p.ink2;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(
      compact ? `GBM 路径 (C0=${state.sim.C0.toFixed(2)})` : `几何布朗运动 S_t · BS 公允价 C0=${state.sim.C0.toFixed(2)}`,
      uPadL,
      4
    );
    ctx.textAlign = 'right';
    ctx.fillStyle = p.emerald;
    ctx.fillText('— Δt=Φ(d1)', width - uPadR, 4);

    // Grid & left Y ticks
    ctx.strokeStyle = p.grid;
    ctx.lineWidth = 1;
    ctx.font = `500 9.5px ${FONT_MONO}`;
    ctx.fillStyle = p.ink3;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    const ySteps = 3;
    for (let k = 0; k <= ySteps; k++) {
      const sv = lerp(sMin, sMax, k / ySteps);
      const yy = mapUY(sv);
      ctx.beginPath();
      ctx.moveTo(uPadL, yy);
      ctx.lineTo(uPadL + uw, yy);
      ctx.stroke();
      ctx.fillText(sv.toFixed(0), uPadL - 5, yy);
    }

    // Right axis Delta labels (0, 0.5, 1)
    ctx.textAlign = 'left';
    ctx.fillStyle = p.emerald;
    ctx.fillText('1.0', uPadL + uw + 4, mapDeltaY(1));
    ctx.fillText('0.5', uPadL + uw + 4, mapDeltaY(0.5));
    ctx.fillText('0.0', uPadL + uw + 4, mapDeltaY(0));

    // Strike K=100 horizontal dashed line
    const yK = mapUY(K);
    ctx.save();
    ctx.strokeStyle = p.amber;
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(uPadL, yK);
    ctx.lineTo(uPadL + uw, yK);
    ctx.stroke();
    ctx.fillStyle = p.amber;
    ctx.font = `600 9.5px ${FONT_MONO}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillText('K=100', uPadL + 4, yK - 2);
    ctx.restore();

    // 5 faint reference paths
    ctx.save();
    ctx.strokeStyle = p.ink3;
    ctx.globalAlpha = p.isDark ? 0.24 : 0.22;
    ctx.lineWidth = 1;
    for (const ref of state.refPaths) {
      ctx.beginPath();
      for (let i = 0; i < ref.length; i++) {
        const xx = mapUX((i / (ref.length - 1)) * T);
        const yy = mapUY(ref[i]);
        if (i === 0) ctx.moveTo(xx, yy);
        else ctx.lineTo(xx, yy);
      }
      ctx.stroke();
    }
    ctx.restore();

    // Live Delta curve overlay (subtle translucent emerald)
    ctx.save();
    ctx.strokeStyle = p.emerald;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1.4;
    ctx.setLineDash([3, 2]);
    ctx.beginPath();
    for (let k = 0; k < state.sim.times.length; k++) {
      const xx = mapUX(state.sim.times[k]);
      const yy = mapDeltaY(state.sim.deltaSub[k]);
      if (k === 0) ctx.moveTo(xx, yy);
      else ctx.lineTo(xx, yy);
    }
    ctx.stroke();
    ctx.restore();

    // Highlighted primary GBM path
    ctx.save();
    ctx.strokeStyle = p.accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= FINE_STEPS; i += 4) {
      const xx = mapUX((i / FINE_STEPS) * T);
      const yy = mapUY(sPrimary[i]);
      if (i === 0) ctx.moveTo(xx, yy);
      else ctx.lineTo(xx, yy);
    }
    ctx.stroke();

    // Terminal point dot
    const lastS = sPrimary[FINE_STEPS];
    ctx.fillStyle = p.accent;
    ctx.beginPath();
    ctx.arc(mapUX(T), mapUY(lastS), 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Axes for upper track
    ctx.strokeStyle = p.axis;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(uPadL, uPadT);
    ctx.lineTo(uPadL, uPadT + uh);
    ctx.lineTo(uPadL + uw, uPadT + uh);
    ctx.stroke();

    // ================= LOWER TRACK: Left (Hedge vs Naked P&L) & Right (Quadratic Variation) =================
    const midX = Math.round(width * 0.5);
    ctx.strokeStyle = p.grid;
    ctx.beginPath();
    ctx.moveTo(midX, lowerY + 6);
    ctx.lineTo(midX, height - 6);
    ctx.stroke();

    // --- Lower-Left: Dynamic Delta Hedge Error vs Unhedged Naked P&L ---
    const lPadL = compact ? 30 : 38;
    const lPadR = 10;
    const lPadT = 20;
    const lPadB = 14;
    const lx = lPadL;
    const ly = lowerY + lPadT;
    const lw = Math.max(40, midX - lPadL - lPadR);
    const lh = Math.max(30, lowerH - lPadT - lPadB);

    ctx.font = `600 ${compact ? 9.5 : 11}px ${FONT_SANS}`;
    ctx.fillStyle = p.ink2;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(compact ? 'Delta 对冲 vs 裸露' : '动态 Delta 对冲误差 vs 裸露盈亏', lx, lowerY + 4);

    let maxAbsPnl = 6;
    for (let k = 0; k < state.sim.nakedPnl.length; k++) {
      maxAbsPnl = Math.max(maxAbsPnl, Math.abs(state.sim.nakedPnl[k]), Math.abs(state.sim.hedgedPnl[k]));
    }
    maxAbsPnl *= 1.12;

    const mapLX = (t) => lx + (t / T) * lw;
    const mapLY = (v) => ly + ((maxAbsPnl - v) / (2 * maxAbsPnl)) * lh;

    // Zero P&L line
    const yZero = mapLY(0);
    ctx.strokeStyle = p.axis;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(lx, yZero);
    ctx.lineTo(lx + lw, yZero);
    ctx.stroke();

    // Left panel Y labels
    ctx.font = `500 9px ${FONT_MONO}`;
    ctx.fillStyle = p.ink3;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(`+${maxAbsPnl.toFixed(0)}`, lx - 4, ly + 4);
    ctx.fillText('0', lx - 4, yZero);
    ctx.fillText(`-${maxAbsPnl.toFixed(0)}`, lx - 4, ly + lh - 4);

    // Naked unhedged P&L (crimson dashed)
    ctx.save();
    ctx.strokeStyle = p.crimson;
    ctx.globalAlpha = 0.72;
    ctx.setLineDash([4, 3]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let k = 0; k < state.sim.times.length; k++) {
      const xx = mapLX(state.sim.times[k]);
      const yy = mapLY(state.sim.nakedPnl[k]);
      if (k === 0) ctx.moveTo(xx, yy);
      else ctx.lineTo(xx, yy);
    }
    ctx.stroke();
    ctx.restore();

    // Hedged P&L (emerald solid)
    ctx.save();
    ctx.strokeStyle = p.emerald;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let k = 0; k < state.sim.times.length; k++) {
      const xx = mapLX(state.sim.times[k]);
      const yy = mapLY(state.sim.hedgedPnl[k]);
      if (k === 0) ctx.moveTo(xx, yy);
      else ctx.lineTo(xx, yy);
    }
    ctx.stroke();
    ctx.restore();

    // Compact legend for left lower panel
    if (!compact) {
      ctx.font = `600 9.5px ${FONT_SANS}`;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      ctx.fillStyle = p.emerald;
      ctx.fillText('— 对冲', lx + lw - 46, lowerY + 5);
      ctx.fillStyle = p.crimson;
      ctx.fillText('-- 裸露', lx + lw, lowerY + 5);
    }

    // --- Lower-Right: Quadratic Variation Sum (dW)^2 vs Deterministic Line t ---
    const rPadL = compact ? 28 : 34;
    const rPadR = 12;
    const rx = midX + rPadL;
    const ry = lowerY + lPadT;
    const rw = Math.max(40, width - rx - rPadR);
    const rh = lh;

    ctx.font = `600 ${compact ? 9.5 : 11}px ${FONT_SANS}`;
    ctx.fillStyle = p.ink2;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(compact ? '二次变差 Σ(ΔW)² vs t' : '二次变差累积 Σ(ΔW_j)² 紧贴直线 t', rx, lowerY + 4);

    const qvMax = Math.max(1.25, state.sim.qvCum[state.sim.qvCum.length - 1] * 1.12);
    const mapRX = (t) => rx + (t / T) * rw;
    const mapRY = (v) => ry + ((qvMax - v) / qvMax) * rh;

    // Axes & ticks
    ctx.strokeStyle = p.axis;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx, ry + rh);
    ctx.lineTo(rx + rw, ry + rh);
    ctx.stroke();

    ctx.font = `500 9px ${FONT_MONO}`;
    ctx.fillStyle = p.ink3;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText('1.0', rx - 4, mapRY(1.0));
    ctx.fillText('0.0', rx - 4, mapRY(0));

    // Deterministic line y = t
    ctx.save();
    ctx.strokeStyle = p.ink2;
    ctx.setLineDash([4, 3]);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(mapRX(0), mapRY(0));
    ctx.lineTo(mapRX(T), mapRY(T));
    ctx.stroke();
    ctx.restore();

    // Realized Quadratic Variation curve
    ctx.save();
    ctx.strokeStyle = p.amber;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let k = 0; k < state.sim.times.length; k++) {
      const xx = mapRX(state.sim.times[k]);
      const yy = mapRY(state.sim.qvCum[k]);
      if (k === 0) ctx.moveTo(xx, yy);
      else ctx.lineTo(xx, yy);
    }
    ctx.stroke();
    ctx.restore();

    // Compact legend for right lower panel
    ctx.font = `600 9px ${FONT_MONO}`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = p.amber;
    ctx.fillText('(dW)²=dt', rx + rw - 2, ry + rh - 3);
  }

  generateNoiseBank();
  recompute();
  const unbindObservers = bindThemeAndResize(containerEl, draw);

  return () => {
    destroyed = true;
    unbindObservers();
  };
}

// ============================================================================
// Public Export Contract
// ============================================================================

export const CASE_LABS = {
  pagerank_markov: {
    title: '实时仿真 · PageRank 有向谱图与幂迭代收敛',
    badge: '谱图 / 马尔可夫链',
    mount: mountPageRankLab,
  },
  ct_radon: {
    title: '实时仿真 · 拉东变换正弦图与 CT 滤波反投影 (FBP)',
    badge: '医学影像 / 积分反演',
    mount: mountCtRadonLab,
  },
  ot_flow: {
    title: '实时仿真 · Sinkhorn 最优传输与流匹配直线测地线',
    badge: '生成式 AI / 最优传输',
    mount: mountOtFlowLab,
  },
  ito_bs: {
    title: '实时仿真 · 几何布朗运动、二次变差与伊藤 Delta 对冲',
    badge: '随机微积分 / Black-Scholes',
    mount: mountItoBsLab,
  },
};
