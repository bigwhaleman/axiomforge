// 数理经纬 · AxiomForge V3.0 — Statistics, Causal Inference, Algorithms, Quantum/Lattice & Numerical Optimization Labs
// Six Dual-Mode Interactive Pure-Math Simulations:
//   1. mcmc_inference:   Metropolis-Hastings Bimodal MCMC  |  2D Gaussian Mixture Model (GMM) EM Algorithm
//   2. causal_dag:       Pearl Causal DAG & do-Calculus (Simpson's Paradox)  |  VC Dimension & Bias-Variance Tradeoff
//   3. algo_dp_matroid:  Dynamic Programming Bellman Table & Backtrack  |  Kruskal Matroid MST vs 0-1 Knapsack Counterexample
//   4. quantum_lattice:  Bloch Sphere Unitary Gates & Shor QFT Spectrum  |  2D Gauss/LLL Lattice Reduction & LWE Decoding
//   5. numerical_krylov: Equispaced Runge vs Chebyshev Interpolation  |  Steepest Descent Zigzag vs Conjugate Gradient
//   6. nonconvex_admm:   Nonconvex Saddle/Rosenbrock SGD vs Momentum vs Adam  |  ADMM Primal/Dual Residual Convergence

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
const TWO_PI = Math.PI * 2;
const LOCAL_STYLE_ID = 'axiomforge-v3-prob-opt-styles';

function clamp(v, lo, hi) {
  if (!Number.isFinite(v)) return lo;
  return v < lo ? lo : v > hi ? hi : v;
}

function ensureLocalStyles() {
  if (typeof document === 'undefined' || document.getElementById(LOCAL_STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = LOCAL_STYLE_ID;
  style.textContent = `
    .af-v3po-stage {
      height: 336px;
    }
    .af-v3po-ctrl-label {
      font-size: 11.5px;
      font-weight: 600;
      color: var(--v10-ink-2, #5A5A66);
      white-space: nowrap;
      margin-right: 2px;
    }
    @media (max-width: 560px) {
      .af-v3po-stage {
        height: 496px;
      }
    }
  `;
  document.head.appendChild(style);
}

// ============================================================================
// Shared Canvas Helpers (Dual-Theme & Responsive)
// ============================================================================

function drawRoundedRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, Math.max(0, w * 0.5), Math.max(0, h * 0.5));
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

function splitDualPanels(width, height, leftRatio = 0.52) {
  const stacked = width < 500;
  if (stacked) {
    const hTop = Math.floor(height * 0.5);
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

function drawArrow(ctx, x0, y0, x1, y1, color, lineWidth = 1.8, headLen = 7, dashed = false) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy);
  if (len < 1e-3) return;
  const ang = Math.atan2(dy, dx);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = lineWidth;
  if (dashed) ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x1 - headLen * Math.cos(ang - 0.42), y1 - headLen * Math.sin(ang - 0.42));
  ctx.lineTo(x1 - headLen * Math.cos(ang + 0.42), y1 - headLen * Math.sin(ang + 0.42));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function attachModeTabs(shell, tabs, onChange) {
  const tabsEl = document.createElement('div');
  tabsEl.className = 'af-sb-tabs';
  tabsEl.innerHTML = tabs
    .map(
      (t, idx) =>
        `<button type="button" class="af-sb-tab ${idx === 0 ? 'is-active' : ''}" data-mode="${t.id}">${t.label}</button>`
    )
    .join('');
  const badgeEl = shell.headEl.querySelector('.af-sb-badge');
  shell.headEl.insertBefore(tabsEl, badgeEl);
  const btns = Array.from(tabsEl.querySelectorAll('.af-sb-tab'));
  btns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const m = btn.dataset.mode;
      btns.forEach((b) => b.classList.toggle('is-active', b.dataset.mode === m));
      onChange(m);
    });
  });
  return { tabsEl, btns };
}

function normalPdf1D(x, mu, sigma) {
  const z = (x - mu) / sigma;
  return Math.exp(-0.5 * z * z) / (sigma * Math.sqrt(TWO_PI));
}

// ============================================================================
// LAB 1: mcmc_inference — Metropolis-Hastings MCMC & 2D GMM EM Algorithm
// ============================================================================

export function targetBimodalPdf(x) {
  return 0.35 * normalPdf1D(x, -2.2, 0.72) + 0.65 * normalPdf1D(x, 2.0, 0.88);
}

/**
 * Pure math kernel: 1D Metropolis-Hastings MCMC sampler on bimodal target density.
 */
export function runMetropolisHastings({
  sigma = 1.2,
  steps = 1400,
  burnIn = 150,
  x0 = -3.0,
  seed = 101,
} = {}) {
  const s = clamp(sigma, 0.08, 12);
  const N = Math.max(100, Math.min(8000, Math.round(steps)));
  const burn = Math.max(0, Math.min(Math.floor(N * 0.45), Math.round(burnIn)));
  const rand = mulberry32(seed);

  const trace = new Array(N);
  const proposals = new Array(N);
  const acceptedFlags = new Array(N);
  let cur = Number.isFinite(x0) ? x0 : -3.0;
  let curP = targetBimodalPdf(cur);
  let accepted = 0;
  let modeSwitches = 0;
  let prevMode = cur >= 0 ? 1 : 0;

  for (let i = 0; i < N; i += 1) {
    const prop = cur + s * gaussianNoise(rand);
    const propP = targetBimodalPdf(prop);
    const alpha = curP > 0 ? Math.min(1, propP / curP) : 1;
    const acc = rand() < alpha;
    proposals[i] = prop;
    acceptedFlags[i] = acc;
    if (acc) {
      cur = prop;
      curP = propP;
      accepted += 1;
    }
    trace[i] = cur;
    if (i >= burn) {
      const m = cur >= 0 ? 1 : 0;
      if (m !== prevMode) {
        modeSwitches += 1;
        prevMode = m;
      }
    } else {
      prevMode = cur >= 0 ? 1 : 0;
    }
  }

  const samples = trace.slice(burn);
  const nEffBase = samples.length;
  let sum = 0;
  for (let i = 0; i < nEffBase; i += 1) sum += samples[i];
  const sampleMean = sum / Math.max(1, nEffBase);

  let varSum = 0;
  for (let i = 0; i < nEffBase; i += 1) {
    const d = samples[i] - sampleMean;
    varSum += d * d;
  }
  const sampleVar = varSum / Math.max(1, nEffBase);

  // Estimate ESS using positive autocorrelation lags
  let rhoSum = 0;
  if (sampleVar > 1e-9 && nEffBase > 30) {
    const maxLag = Math.min(40, Math.floor(nEffBase / 4));
    for (let lag = 1; lag <= maxLag; lag += 1) {
      let cov = 0;
      for (let i = 0; i < nEffBase - lag; i += 1) {
        cov += (samples[i] - sampleMean) * (samples[i + lag] - sampleMean);
      }
      const rho = cov / ((nEffBase - lag) * sampleVar);
      if (rho <= 0.04) break;
      rhoSum += rho;
    }
  }
  const ess = Math.max(1, nEffBase / (1 + 2 * rhoSum));

  const xMin = -5.2;
  const xMax = 5.4;
  const numBins = 36;
  const binW = (xMax - xMin) / numBins;
  const counts = new Array(numBins).fill(0);
  for (let i = 0; i < nEffBase; i += 1) {
    const idx = Math.floor((samples[i] - xMin) / binW);
    if (idx >= 0 && idx < numBins) counts[idx] += 1;
  }
  const bins = counts.map((c, idx) => ({
    x0: xMin + idx * binW,
    x1: xMin + (idx + 1) * binW,
    density: c / (Math.max(1, nEffBase) * binW),
  }));

  const trueMean = 0.35 * -2.2 + 0.65 * 2.0; // 0.53
  return {
    sigma: s,
    steps: N,
    burnIn: burn,
    trace,
    proposals,
    acceptedFlags,
    samples,
    bins,
    xMin,
    xMax,
    acceptanceRate: accepted / N,
    sampleMean,
    trueMean,
    sampleStd: Math.sqrt(sampleVar),
    modeSwitches,
    ess,
  };
}

export const runMcmcSampler = runMetropolisHastings;

function gaussian2DPdf(px, py, mean, cov) {
  const dx = px - mean[0];
  const dy = py - mean[1];
  const a = cov[0];
  const b = cov[1];
  const d = cov[2];
  const det = Math.max(1e-6, a * d - b * b);
  const invDet = 1 / det;
  const quad = (d * dx * dx - 2 * b * dx * dy + a * dy * dy) * invDet;
  return Math.exp(-0.5 * quad) / (TWO_PI * Math.sqrt(det));
}

export function generateGmmDataset({ preset = 'two', seed = 77 } = {}) {
  const rand = mulberry32(seed);
  const specs =
    preset === 'three'
      ? [
          { count: 44, mu: [-2.1, -1.2], sx: 0.72, sy: 0.48, rot: 0.55 },
          { count: 48, mu: [1.9, -0.9], sx: 0.85, sy: 0.42, rot: -0.65 },
          { count: 46, mu: [0.1, 1.85], sx: 0.65, sy: 0.55, rot: 0.25 },
        ]
      : [
          { count: 62, mu: [-1.45, -0.75], sx: 0.92, sy: 0.52, rot: 0.68 },
          { count: 68, mu: [1.35, 0.85], sx: 0.82, sy: 0.56, rot: -0.52 },
        ];
  const points = [];
  for (const sp of specs) {
    const c = Math.cos(sp.rot);
    const s = Math.sin(sp.rot);
    for (let i = 0; i < sp.count; i += 1) {
      const u = gaussianNoise(rand) * sp.sx;
      const v = gaussianNoise(rand) * sp.sy;
      points.push([sp.mu[0] + c * u - s * v, sp.mu[1] + s * u + c * v]);
    }
  }
  return { points, k: specs.length };
}

/**
 * Pure math kernel: 2D Gaussian Mixture Model Expectation-Maximization (EM).
 * Returns complete iteration history with monotonic log-likelihoods and soft responsibilities.
 */
export function runGmmEm2D({ points, k = 2, iterations = 18, seed = 23 } = {}) {
  const pts = points && points.length >= k * 2 ? points : generateGmmDataset({ preset: k === 3 ? 'three' : 'two', seed }).points;
  const n = pts.length;
  const K = Math.max(2, Math.min(3, Math.round(k)));
  const iters = Math.max(1, Math.min(40, Math.round(iterations)));
  const rand = mulberry32(seed + 19);

  // Deliberately non-optimal initial means so EM movement is vividly visible
  let means =
    K === 2
      ? [
          [-0.25 + (rand() - 0.5) * 0.6, 1.35 + (rand() - 0.5) * 0.4],
          [0.35 + (rand() - 0.5) * 0.6, -1.35 + (rand() - 0.5) * 0.4],
        ]
      : [
          [-0.6, 0.2],
          [0.6, 0.1],
          [0.0, -0.6],
        ];
  let covs = Array.from({ length: K }, () => [1.45, 0.0, 1.45]); // [c00, c01, c11]
  let weights = Array.from({ length: K }, () => 1 / K);

  const history = [];

  for (let step = 0; step <= iters; step += 1) {
    // E-step: compute soft responsibilities gamma[i][c] and log-likelihood
    const resp = new Array(n);
    let logLik = 0;
    for (let i = 0; i < n; i += 1) {
      const px = pts[i][0];
      const py = pts[i][1];
      const vals = new Array(K);
      let denom = 0;
      for (let c = 0; c < K; c += 1) {
        const v = weights[c] * gaussian2DPdf(px, py, means[c], covs[c]);
        vals[c] = v;
        denom += v;
      }
      denom = Math.max(1e-300, denom);
      logLik += Math.log(denom);
      resp[i] = vals.map((v) => v / denom);
    }

    history.push({
      iter: step,
      means: means.map((m) => [m[0], m[1]]),
      covs: covs.map((cv) => [cv[0], cv[1], cv[2]]),
      weights: weights.slice(),
      logLikelihood: logLik,
      responsibilities: resp,
    });

    if (step === iters) break;

    // M-step: update mixing weights, means, and regularized 2x2 covariances
    const nextMeans = [];
    const nextCovs = [];
    const nextWeights = [];
    for (let c = 0; c < K; c += 1) {
      let nk = 0;
      let mx = 0;
      let my = 0;
      for (let i = 0; i < n; i += 1) {
        const g = resp[i][c];
        nk += g;
        mx += g * pts[i][0];
        my += g * pts[i][1];
      }
      nk = Math.max(1e-6, nk);
      mx /= nk;
      my /= nk;

      let c00 = 0;
      let c01 = 0;
      let c11 = 0;
      for (let i = 0; i < n; i += 1) {
        const g = resp[i][c];
        const dx = pts[i][0] - mx;
        const dy = pts[i][1] - my;
        c00 += g * dx * dx;
        c01 += g * dx * dy;
        c11 += g * dy * dy;
      }
      const s00 = c00 / nk;
      const s01 = c01 / nk;
      const s11 = c11 / nk;
      const detS = s00 * s11 - s01 * s01;
      const reg = detS < 1e-4 ? 1e-3 : 0;
      nextMeans.push([mx, my]);
      nextCovs.push([s00 + reg, s01, s11 + reg]);
      nextWeights.push(nk / n);
    }
    means = nextMeans;
    covs = nextCovs;
    weights = nextWeights;
  }

  return { points: pts, k: K, history };
}

function drawCovEllipse(ctx, cx, cy, cov, scaleX, scaleY, radiusSigma, strokeColor, fillColor) {
  const a = cov[0];
  const b = cov[1];
  const d = cov[2];
  const trace = a + d;
  const disc = Math.sqrt(Math.max(0, (a - d) * (a - d) + 4 * b * b));
  const lam1 = Math.max(1e-5, 0.5 * (trace + disc));
  const lam2 = Math.max(1e-5, 0.5 * (trace - disc));
  const ang = 0.5 * Math.atan2(2 * b, a - d);
  const r1 = Math.sqrt(lam1) * radiusSigma;
  const r2 = Math.sqrt(lam2) * radiusSigma;

  ctx.save();
  ctx.beginPath();
  const segs = 48;
  for (let i = 0; i <= segs; i += 1) {
    const t = (i / segs) * TWO_PI;
    const ux = r1 * Math.cos(t);
    const uy = r2 * Math.sin(t);
    const wx = Math.cos(ang) * ux - Math.sin(ang) * uy;
    const wy = Math.sin(ang) * ux + Math.cos(ang) * uy;
    const sx = cx + wx * scaleX;
    const sy = cy - wy * scaleY;
    if (i === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  }
  ctx.closePath();
  if (fillColor) {
    ctx.fillStyle = fillColor;
    ctx.fill();
  }
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = radiusSigma > 1.5 ? 1.2 : 1.9;
  if (radiusSigma > 1.5) ctx.setLineDash([4, 3]);
  ctx.stroke();
  ctx.restore();
}

function drawMcmcModeA(ctx, width, height, pal, sim, shownSteps) {
  const { stacked, left, right } = splitDualPanels(width, height, 0.53);
  if (stacked) drawPanelDivider(ctx, 10, left.h, width - 10, left.h, pal);
  else drawPanelDivider(ctx, left.w, 10, left.w, height - 10, pal);

  const curStep = clamp(shownSteps, 1, sim.steps);

  // Left panel: Target bimodal density + MCMC histogram up to curStep
  {
    const { x: x0, y: y0, w, h } = left;
    const compact = w < 290 || h < 210;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, y0, w, h);
    ctx.clip();

    ctx.font = `700 ${compact ? 10 : 11}px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink2;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('双峰后验密度 π(x) 与 MCMC 采样直方图', x0 + 10, y0 + 7);

    const padL = compact ? 28 : 34;
    const padR = 12;
    const padT = 28;
    const padB = 24;
    const px = x0 + padL;
    const py = y0 + padT;
    const pw = Math.max(80, w - padL - padR);
    const ph = Math.max(60, h - padT - padB);

    const mapX = (v) => px + ((v - sim.xMin) / (sim.xMax - sim.xMin)) * pw;
    const yMax = 0.42;
    const mapY = (d) => py + ph - (d / yMax) * ph;

    // Grid
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    for (let i = 0; i <= 3; i += 1) {
      const gy = py + (ph * i) / 3;
      ctx.beginPath();
      ctx.moveTo(px, gy);
      ctx.lineTo(px + pw, gy);
      ctx.stroke();
    }

    // Dynamic histogram up to curStep (post burn-in if available)
    const startIdx = curStep > sim.burnIn + 20 ? sim.burnIn : 0;
    const activeCount = Math.max(1, curStep - startIdx);
    const nBins = sim.bins.length;
    const binW = (sim.xMax - sim.xMin) / nBins;
    const dynCounts = new Array(nBins).fill(0);
    for (let i = startIdx; i < curStep; i += 1) {
      const idx = Math.floor((sim.trace[i] - sim.xMin) / binW);
      if (idx >= 0 && idx < nBins) dynCounts[idx] += 1;
    }

    for (let i = 0; i < nBins; i += 1) {
      const dens = dynCounts[i] / (activeCount * binW);
      const bx0 = mapX(sim.xMin + i * binW);
      const bx1 = mapX(sim.xMin + (i + 1) * binW);
      const by = mapY(Math.min(yMax, dens));
      ctx.fillStyle = pal.accentSoft;
      ctx.fillRect(bx0 + 0.5, by, Math.max(1, bx1 - bx0 - 1), py + ph - by);
      ctx.strokeStyle = pal.accent;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 0.8;
      ctx.strokeRect(bx0 + 0.5, by, Math.max(1, bx1 - bx0 - 1), py + ph - by);
      ctx.globalAlpha = 1;
    }

    // Target bimodal density curve
    ctx.beginPath();
    for (let i = 0; i <= 140; i += 1) {
      const xv = sim.xMin + ((sim.xMax - sim.xMin) * i) / 140;
      const sx = mapX(xv);
      const sy = mapY(targetBimodalPdf(xv));
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.strokeStyle = pal.emerald;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Current particle & latest proposal indicator
    const curX = sim.trace[curStep - 1];
    const propX = sim.proposals[curStep - 1];
    const acc = sim.acceptedFlags[curStep - 1];
    const curSx = mapX(clamp(curX, sim.xMin, sim.xMax));
    const propSx = mapX(clamp(propX, sim.xMin, sim.xMax));
    const baseY = py + ph;

    // Proposal jump arc
    ctx.save();
    ctx.strokeStyle = acc ? pal.emerald : pal.crimson;
    ctx.lineWidth = 1.5;
    ctx.setLineDash(acc ? [] : [3, 3]);
    ctx.beginPath();
    ctx.moveTo(curSx, baseY - 4);
    ctx.quadraticCurveTo((curSx + propSx) * 0.5, baseY - 26, propSx, baseY - 4);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = pal.amber;
    ctx.beginPath();
    ctx.arc(curSx, baseY - 4, 4.2, 0, TWO_PI);
    ctx.fill();

    // Axis & ticks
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
    for (const tv of [-4, -2, 0, 2, 4]) {
      ctx.fillText(String(tv), mapX(tv), py + ph + 4);
    }

    const accColor =
      sim.acceptanceRate < 0.15 || sim.acceptanceRate > 0.78 ? pal.crimson : pal.emerald;
    drawPillTag(
      ctx,
      px + pw - 52,
      py + 10,
      `接受率 ${(sim.acceptanceRate * 100).toFixed(1)}%`,
      pal.bgSubtle,
      accColor,
      accColor,
      `700 ${compact ? 8 : 8.5}px ${FONT_MONO}`
    );
    ctx.restore();
  }

  // Right panel: Markov Chain Trace Plot x_t vs t
  {
    const { x: x0, y: y0, w, h } = right;
    const compact = w < 290 || h < 210;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, y0, w, h);
    ctx.clip();

    ctx.font = `700 ${compact ? 10 : 11}px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink2;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('马尔可夫链迹图 xₜ（跨峰混合诊断）', x0 + 10, y0 + 7);

    const padL = compact ? 30 : 34;
    const padR = 12;
    const padT = 28;
    const padB = 24;
    const px = x0 + padL;
    const py = y0 + padT;
    const pw = Math.max(80, w - padL - padR);
    const ph = Math.max(60, h - padT - padB);

    const mapT = (t) => px + (t / Math.max(1, sim.steps - 1)) * pw;
    const mapVal = (v) => py + ph - ((clamp(v, sim.xMin, sim.xMax) - sim.xMin) / (sim.xMax - sim.xMin)) * ph;

    // Burn-in shaded band
    const burnX = mapT(sim.burnIn);
    ctx.fillStyle = pal.amberSoft;
    ctx.fillRect(px, py, Math.max(0, burnX - px), ph);

    // Reference mode lines (-2.2 and +2.0)
    ctx.save();
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = pal.emerald;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1;
    for (const m of [-2.2, 2.0]) {
      const my = mapVal(m);
      ctx.beginPath();
      ctx.moveTo(px, my);
      ctx.lineTo(px + pw, my);
      ctx.stroke();
    }
    ctx.restore();

    // Trace polyline
    ctx.beginPath();
    const stride = curStep > 600 ? Math.ceil(curStep / 600) : 1;
    for (let i = 0; i < curStep; i += stride) {
      const sx = mapT(i);
      const sy = mapVal(sim.trace[i]);
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 1.25;
    ctx.stroke();

    // Axes
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px, py + ph);
    ctx.lineTo(px + pw, py + ph);
    ctx.stroke();

    // Y ticks
    ctx.font = `500 ${compact ? 8.5 : 9}px ${FONT_MONO}`;
    ctx.fillStyle = pal.ink3;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (const tv of [-4, -2, 0, 2, 4]) {
      ctx.fillText(String(tv), px - 4, mapVal(tv));
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('0', px, py + ph + 4);
    ctx.fillText(`t=${curStep}`, px + pw * 0.5, py + ph + 4);
    ctx.fillText(String(sim.steps), px + pw - 8, py + ph + 4);

    if (burnX - px > 32) {
      ctx.font = `600 8.5px ${FONT_SANS}`;
      ctx.fillStyle = pal.amber;
      ctx.textAlign = 'center';
      ctx.fillText('预热期', (px + burnX) * 0.5, py + 4);
    }

    drawPillTag(
      ctx,
      px + pw - 48,
      py + 10,
      `跨峰 ${sim.modeSwitches} 次`,
      pal.bgSubtle,
      sim.modeSwitches >= 4 ? pal.emerald : pal.amber,
      sim.modeSwitches >= 4 ? pal.emerald : pal.amber,
      `700 ${compact ? 8 : 8.5}px ${FONT_MONO}`
    );
    ctx.restore();
  }
}

function drawGmmModeB(ctx, width, height, pal, gmm, iterIdx) {
  const { stacked, left, right } = splitDualPanels(width, height, 0.55);
  if (stacked) drawPanelDivider(ctx, 10, left.h, width - 10, left.h, pal);
  else drawPanelDivider(ctx, left.w, 10, left.w, height - 10, pal);

  const step = gmm.history[clamp(iterIdx, 0, gmm.history.length - 1)];
  const clusterColors = [pal.accent, pal.emerald, pal.amber];
  const clusterSoft = [pal.accentSoft, pal.emeraldSoft, pal.amberSoft];

  // Left panel: 2D Scatter with soft responsibilities + covariance ellipses + mean trajectory
  {
    const { x: x0, y: y0, w, h } = left;
    const compact = w < 290 || h < 210;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, y0, w, h);
    ctx.clip();

    ctx.font = `700 ${compact ? 10 : 11}px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink2;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(`EM 二维高斯混合：第 ${step.iter} 轮软责任度与协方差椭圆`, x0 + 10, y0 + 7);

    const padL = 22;
    const padR = 14;
    const padT = 26;
    const padB = 18;
    const px = x0 + padL;
    const py = y0 + padT;
    const pw = Math.max(80, w - padL - padR);
    const ph = Math.max(60, h - padT - padB);

    const domX = 4.2;
    const domY = 3.6;
    const scale = Math.min(pw / (2 * domX), ph / (2 * domY));
    const ox = px + pw * 0.5;
    const oy = py + ph * 0.5;
    const toSx = (vx) => ox + vx * scale;
    const toSy = (vy) => oy - vy * scale;

    // Crosshair axes
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(px, oy);
    ctx.lineTo(px + pw, oy);
    ctx.moveTo(ox, py);
    ctx.lineTo(ox, py + ph);
    ctx.stroke();

    // Draw 1-sigma and 2-sigma covariance ellipses
    for (let c = 0; c < gmm.k; c += 1) {
      const m = step.means[c];
      drawCovEllipse(ctx, toSx(m[0]), toSy(m[1]), step.covs[c], scale, scale, 2.0, clusterColors[c], null);
      drawCovEllipse(ctx, toSx(m[0]), toSy(m[1]), step.covs[c], scale, scale, 1.0, clusterColors[c], clusterSoft[c]);
    }

    // Draw data points colored by dominant soft responsibility & opacity scaled by certainty
    for (let i = 0; i < gmm.points.length; i += 1) {
      const pt = gmm.points[i];
      const r = step.responsibilities[i];
      let bestC = 0;
      let bestG = r[0];
      for (let c = 1; c < gmm.k; c += 1) {
        if (r[c] > bestG) {
          bestG = r[c];
          bestC = c;
        }
      }
      const sx = toSx(pt[0]);
      const sy = toSy(pt[1]);
      ctx.beginPath();
      ctx.arc(sx, sy, compact ? 2.6 : 3.1, 0, TWO_PI);
      ctx.fillStyle = clusterColors[bestC];
      ctx.globalAlpha = 0.32 + 0.65 * bestG;
      ctx.fill();
      if (bestG < 0.72) {
        // Highlight uncertain boundary points
        ctx.globalAlpha = 0.85;
        ctx.strokeStyle = pal.ink2;
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;

    // Draw mean trajectories & current centers
    for (let c = 0; c < gmm.k; c += 1) {
      ctx.beginPath();
      for (let t = 0; t <= step.iter; t += 1) {
        const mt = gmm.history[t].means[c];
        const sx = toSx(mt[0]);
        const sy = toSy(mt[1]);
        if (t === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.strokeStyle = clusterColors[c];
      ctx.lineWidth = 1.6;
      ctx.stroke();

      const curM = step.means[c];
      const mx = toSx(curM[0]);
      const my = toSy(curM[1]);
      ctx.fillStyle = pal.bg;
      ctx.beginPath();
      ctx.arc(mx, my, 5.2, 0, TWO_PI);
      ctx.fill();
      ctx.strokeStyle = clusterColors[c];
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.fillStyle = clusterColors[c];
      ctx.beginPath();
      ctx.arc(mx, my, 2.2, 0, TWO_PI);
      ctx.fill();
    }
    ctx.restore();
  }

  // Right panel: Log-likelihood monotonic ascent curve + mixing weight bars
  {
    const { x: x0, y: y0, w, h } = right;
    const compact = w < 290 || h < 210;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, y0, w, h);
    ctx.clip();

    ctx.font = `700 ${compact ? 10 : 11}px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink2;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('对数似然 ℓ(θ⁽ᵗ⁾) 单调上升曲线', x0 + 10, y0 + 7);

    const padL = compact ? 38 : 44;
    const padR = 14;
    const padT = 28;
    const padB = 48;
    const px = x0 + padL;
    const py = y0 + padT;
    const pw = Math.max(80, w - padL - padR);
    const ph = Math.max(55, h - padT - padB);

    const lls = gmm.history.map((s) => s.logLikelihood);
    const llMin = Math.min(...lls) - 8;
    const llMax = Math.max(...lls) + 6;
    const mapT = (t) => px + (t / Math.max(1, gmm.history.length - 1)) * pw;
    const mapL = (v) => py + ph - ((v - llMin) / Math.max(1e-6, llMax - llMin)) * ph;

    // Grid
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    for (let i = 0; i <= 3; i += 1) {
      const gy = py + (ph * i) / 3;
      ctx.beginPath();
      ctx.moveTo(px, gy);
      ctx.lineTo(px + pw, gy);
      ctx.stroke();
    }

    // Ghost full curve
    ctx.beginPath();
    for (let t = 0; t < gmm.history.length; t += 1) {
      const sx = mapT(t);
      const sy = mapL(lls[t]);
      if (t === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 3]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Active curve up to step.iter
    ctx.beginPath();
    for (let t = 0; t <= step.iter; t += 1) {
      const sx = mapT(t);
      const sy = mapL(lls[t]);
      if (t === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.strokeStyle = pal.emerald;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Active dot
    const curX = mapT(step.iter);
    const curY = mapL(step.logLikelihood);
    ctx.fillStyle = pal.emerald;
    ctx.beginPath();
    ctx.arc(curX, curY, 4.2, 0, TWO_PI);
    ctx.fill();

    // Axes
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px, py + ph);
    ctx.lineTo(px + pw, py + ph);
    ctx.stroke();

    ctx.font = `500 ${compact ? 8 : 8.5}px ${FONT_MONO}`;
    ctx.fillStyle = pal.ink3;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(llMax.toFixed(0), px - 4, py + 4);
    ctx.fillText(llMin.toFixed(0), px - 4, py + ph - 2);

    // Mixing weights stacked bar below plot
    const barY = py + ph + 16;
    const barH = 14;
    let bx = px;
    for (let c = 0; c < gmm.k; c += 1) {
      const bw = step.weights[c] * pw;
      ctx.fillStyle = clusterColors[c];
      ctx.globalAlpha = 0.82;
      ctx.fillRect(bx, barY, Math.max(1, bw - 1), barH);
      ctx.globalAlpha = 1;
      if (bw > 34) {
        ctx.font = `700 8.5px ${FONT_MONO}`;
        ctx.fillStyle = pal.bg;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`π${c + 1}=${(step.weights[c] * 100).toFixed(0)}%`, bx + bw * 0.5, barY + barH * 0.5 + 0.5);
      }
      bx += bw;
    }
    ctx.font = `600 9px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink2;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('混合权重 πₖ (M-步更新)', px, barY + barH + 4);
    ctx.restore();
  }
}

function mountMcmcInferenceLab(containerEl) {
  ensureLocalStyles();
  const FORMULA_A = String.raw`\alpha(x \to x') = \min\!\left(1,\; \frac{\pi(x')\,q(x \mid x')}{\pi(x)\,q(x' \mid x)}\right),\quad q(x'|x)=\mathcal{N}(x,\sigma^2)`;
  const FORMULA_B = String.raw`\gamma_{ik} = \frac{\pi_k\mathcal{N}(\mathbf{x}_i;\boldsymbol{\mu}_k,\Sigma_k)}{\sum_j \pi_j\mathcal{N}(\mathbf{x}_i;\boldsymbol{\mu}_j,\Sigma_j)},\quad \ell(\theta^{(t+1)}) \ge \ell(\theta^{(t)})`;

  const shell = createLabShell(containerEl, {
    title: '统计推断与潜变量实验室 · MCMC 采样与 EM 聚类',
    badge: '统计 / MCMC & EM 算法',
    formula: FORMULA_A,
    hint: '调节提议步长 σ：过小导致链条困在单峰（高接受率低混合），过大导致频繁拒绝；合适步长（~1.2–2.2）可高效跨越双峰。',
    stageClass: 'af-v3po-stage',
  });

  const state = {
    mode: 'mcmc',
    sigma: 1.4,
    steps: 1400,
    seed: 101,
    shownSteps: 1400,
    mcmcPlaying: false,
    gmmPreset: 'two',
    gmmSeed: 77,
    gmmIter: 6,
    gmmPlaying: false,
  };

  let cachedMcmc = runMetropolisHastings({ sigma: state.sigma, steps: state.steps, seed: state.seed });
  let cachedGmm = runGmmEm2D({
    points: generateGmmDataset({ preset: state.gmmPreset, seed: state.gmmSeed }).points,
    k: state.gmmPreset === 'three' ? 3 : 2,
    iterations: 18,
    seed: state.gmmSeed,
  });

  shell.controlsEl.innerHTML = `
    <div class="af-sb-ctrl" data-panel="mcmc">
      <label>提议步长 σ</label>
      <input type="range" data-input="sigma" min="0.15" max="6.0" step="0.05" value="${state.sigma}" />
      <span class="af-sb-val" data-val="sigma">${state.sigma.toFixed(2)}</span>
    </div>
    <div class="af-sb-ctrl" data-panel="mcmc">
      <label>链长 N</label>
      <input type="range" data-input="steps" min="400" max="3200" step="200" value="${state.steps}" />
      <span class="af-sb-val" data-val="steps">${state.steps}</span>
    </div>
    <div class="af-sb-presets" data-panel="mcmc">
      <button type="button" class="af-sb-btn" data-action="mcmc-play">▶ 播放采样</button>
      <button type="button" class="af-sb-btn" data-action="mcmc-resample">↻ 新随机链</button>
    </div>

    <div class="af-sb-presets" data-panel="em" style="display:none">
      <span class="af-v3po-ctrl-label">数据集:</span>
      <button type="button" class="af-sb-btn is-active" data-gmm="two">双簇斜椭圆</button>
      <button type="button" class="af-sb-btn" data-gmm="three">三簇重叠</button>
      <button type="button" class="af-sb-btn" data-action="em-step">+1 轮 EM</button>
      <button type="button" class="af-sb-btn" data-action="em-play">▶ 收敛动画</button>
      <button type="button" class="af-sb-btn" data-action="em-reset">↺ 重置</button>
    </div>
    <div class="af-sb-ctrl" data-panel="em" style="display:none">
      <label>迭代轮次 t</label>
      <input type="range" data-input="em-iter" min="0" max="18" step="1" value="${state.gmmIter}" />
      <span class="af-sb-val" data-val="em-iter">${state.gmmIter}</span>
    </div>
  `;

  const mcmcPanels = Array.from(shell.controlsEl.querySelectorAll('[data-panel="mcmc"]'));
  const emPanels = Array.from(shell.controlsEl.querySelectorAll('[data-panel="em"]'));
  const sigmaSlider = shell.controlsEl.querySelector('[data-input="sigma"]');
  const stepsSlider = shell.controlsEl.querySelector('[data-input="steps"]');
  const sigmaVal = shell.controlsEl.querySelector('[data-val="sigma"]');
  const stepsVal = shell.controlsEl.querySelector('[data-val="steps"]');
  const mcmcPlayBtn = shell.controlsEl.querySelector('[data-action="mcmc-play"]');
  const mcmcResampleBtn = shell.controlsEl.querySelector('[data-action="mcmc-resample"]');
  const gmmBtns = Array.from(shell.controlsEl.querySelectorAll('[data-gmm]'));
  const emStepBtn = shell.controlsEl.querySelector('[data-action="em-step"]');
  const emPlayBtn = shell.controlsEl.querySelector('[data-action="em-play"]');
  const emResetBtn = shell.controlsEl.querySelector('[data-action="em-reset"]');
  const emIterSlider = shell.controlsEl.querySelector('[data-input="em-iter"]');
  const emIterVal = shell.controlsEl.querySelector('[data-val="em-iter"]');

  let rafId = 0;
  let disposed = false;
  let lastTs = 0;
  let animAcc = 0;

  function redraw() {
    if (disposed) return;
    const pal = readThemePalette();
    const { ctx, width, height } = setupCanvasContext(shell.canvas);
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, width, height);

    if (state.mode === 'mcmc') {
      drawMcmcModeA(ctx, width, height, pal, cachedMcmc, state.shownSteps);
      const accCls =
        cachedMcmc.acceptanceRate < 0.15 || cachedMcmc.acceptanceRate > 0.78
          ? 'af-sb-metric--crimson'
          : 'af-sb-metric--emerald';
      shell.metricsEl.innerHTML = `
        <span class="af-sb-metric ${accCls}">接受率 α̂<strong>${(cachedMcmc.acceptanceRate * 100).toFixed(1)}%</strong></span>
        <span class="af-sb-metric af-sb-metric--accent">样本均值<strong>${cachedMcmc.sampleMean.toFixed(3)}</strong> (真值 ${cachedMcmc.trueMean.toFixed(2)})</span>
        <span class="af-sb-metric">有效样本量 ESS<strong>${cachedMcmc.ess.toFixed(0)}</strong></span>
        <span class="af-sb-metric af-sb-metric--amber">跨峰跳转<strong>${cachedMcmc.modeSwitches} 次</strong></span>
      `;
    } else {
      drawGmmModeB(ctx, width, height, pal, cachedGmm, state.gmmIter);
      const st = cachedGmm.history[state.gmmIter];
      const prevLl = state.gmmIter > 0 ? cachedGmm.history[state.gmmIter - 1].logLikelihood : st.logLikelihood;
      const delta = st.logLikelihood - prevLl;
      shell.metricsEl.innerHTML = `
        <span class="af-sb-metric af-sb-metric--accent">EM 轮次<strong>${st.iter} / 18</strong></span>
        <span class="af-sb-metric af-sb-metric--emerald">对数似然 ℓ(θ)<strong>${st.logLikelihood.toFixed(2)}</strong></span>
        <span class="af-sb-metric af-sb-metric--amber">本轮增益 Δℓ<strong>+${Math.max(0, delta).toFixed(3)}</strong></span>
        <span class="af-sb-metric">分量数 K<strong>${cachedGmm.k}</strong></span>
      `;
    }
  }

  attachModeTabs(
    shell,
    [
      { id: 'mcmc', label: 'MCMC 双峰采样' },
      { id: 'em', label: 'GMM 高斯混合 EM' },
    ],
    (m) => {
      state.mode = m;
      state.mcmcPlaying = false;
      state.gmmPlaying = false;
      mcmcPlayBtn.textContent = '▶ 播放采样';
      emPlayBtn.textContent = '▶ 收敛动画';
      mcmcPanels.forEach((el) => (el.style.display = m === 'mcmc' ? '' : 'none'));
      emPanels.forEach((el) => (el.style.display = m === 'em' ? '' : 'none'));
      if (m === 'mcmc') {
        shell.setFormula(FORMULA_A);
        shell.setHint('调节提议步长 σ：过小导致链条困在单峰（高接受率低混合），过大导致频繁拒绝；合适步长（~1.2–2.2）可高效跨越双峰。');
      } else {
        shell.setFormula(FORMULA_B);
        shell.setHint('点击 +1 轮 EM 或播放动画：E-步按后验概率软分配每个样本的归属，M-步更新高斯均值与协方差椭圆，对数似然严格单调上升。');
      }
      redraw();
    }
  );

  function recomputeMcmc() {
    cachedMcmc = runMetropolisHastings({ sigma: state.sigma, steps: state.steps, seed: state.seed });
    state.shownSteps = state.mcmcPlaying ? Math.min(state.shownSteps, state.steps) : state.steps;
    redraw();
  }

  function recomputeGmm() {
    const ds = generateGmmDataset({ preset: state.gmmPreset, seed: state.gmmSeed });
    cachedGmm = runGmmEm2D({ points: ds.points, k: ds.k, iterations: 18, seed: state.gmmSeed });
    state.gmmIter = 0;
    emIterSlider.value = '0';
    emIterVal.textContent = '0';
    redraw();
  }

  sigmaSlider.addEventListener('input', () => {
    state.sigma = Number(sigmaSlider.value);
    sigmaVal.textContent = state.sigma.toFixed(2);
    recomputeMcmc();
  });
  stepsSlider.addEventListener('input', () => {
    state.steps = Number(stepsSlider.value);
    stepsVal.textContent = String(state.steps);
    recomputeMcmc();
  });
  mcmcResampleBtn.addEventListener('click', () => {
    state.seed = (state.seed * 1664525 + 1013904223) >>> 0;
    recomputeMcmc();
  });
  mcmcPlayBtn.addEventListener('click', () => {
    state.mcmcPlaying = !state.mcmcPlaying;
    if (state.mcmcPlaying && state.shownSteps >= state.steps) state.shownSteps = 20;
    mcmcPlayBtn.textContent = state.mcmcPlaying ? '⏸ 暂停' : '▶ 播放采样';
    redraw();
  });

  gmmBtns.forEach((btn) =>
    btn.addEventListener('click', () => {
      state.gmmPreset = btn.dataset.gmm;
      gmmBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.gmm === state.gmmPreset));
      state.gmmPlaying = false;
      emPlayBtn.textContent = '▶ 收敛动画';
      recomputeGmm();
    })
  );
  emIterSlider.addEventListener('input', () => {
    state.gmmIter = Number(emIterSlider.value);
    emIterVal.textContent = String(state.gmmIter);
    redraw();
  });
  emStepBtn.addEventListener('click', () => {
    state.gmmPlaying = false;
    emPlayBtn.textContent = '▶ 收敛动画';
    state.gmmIter = Math.min(18, state.gmmIter + 1);
    emIterSlider.value = String(state.gmmIter);
    emIterVal.textContent = String(state.gmmIter);
    redraw();
  });
  emResetBtn.addEventListener('click', () => {
    state.gmmPlaying = false;
    emPlayBtn.textContent = '▶ 收敛动画';
    state.gmmIter = 0;
    emIterSlider.value = '0';
    emIterVal.textContent = '0';
    redraw();
  });
  emPlayBtn.addEventListener('click', () => {
    state.gmmPlaying = !state.gmmPlaying;
    if (state.gmmPlaying && state.gmmIter >= 18) state.gmmIter = 0;
    emPlayBtn.textContent = state.gmmPlaying ? '⏸ 暂停' : '▶ 收敛动画';
    redraw();
  });

  function tick(ts) {
    if (disposed) return;
    const dt = lastTs ? Math.min(0.06, Math.max(0, (ts - lastTs) / 1000)) : 0.016;
    lastTs = ts;
    if (state.mode === 'mcmc' && state.mcmcPlaying) {
      state.shownSteps = Math.min(state.steps, state.shownSteps + Math.max(12, Math.round(state.steps * dt * 0.45)));
      if (state.shownSteps >= state.steps) {
        state.mcmcPlaying = false;
        mcmcPlayBtn.textContent = '▶ 播放采样';
      }
      redraw();
    } else if (state.mode === 'em' && state.gmmPlaying) {
      animAcc += dt;
      if (animAcc >= 0.34) {
        animAcc = 0;
        state.gmmIter += 1;
        if (state.gmmIter >= 18) {
          state.gmmIter = 18;
          state.gmmPlaying = false;
          emPlayBtn.textContent = '▶ 收敛动画';
        }
        emIterSlider.value = String(state.gmmIter);
        emIterVal.textContent = String(state.gmmIter);
        redraw();
      }
    }
    rafId = window.requestAnimationFrame(tick);
  }

  const unbind = bindThemeAndResize(containerEl, redraw);
  redraw();
  rafId = window.requestAnimationFrame(tick);

  return () => {
    disposed = true;
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    unbind();
  };
}

// ============================================================================
// LAB 2: causal_dag — Pearl Causal DAG & do-Calculus | VC Dimension & Bias-Variance
// ============================================================================

/**
 * Pure math kernel: Exact Pearl Causal DAG probability engine for Confounder (Simpson's Paradox),
 * Mediator (Over-adjustment), and Collider (Berkson Selection Bias).
 */
export function computeCausalDoEffect({
  preset = 'confounder',
  doIntervene = false,
  conditionThird = false,
  strength = 0.8,
} = {}) {
  const s = clamp(strength, 0.1, 0.95);

  if (preset === 'confounder') {
    const pZ1 = 0.5;
    const pZ0 = 0.5;
    const pX1_Z1 = 0.5 + 0.42 * s;
    const pX1_Z0 = 0.5 - 0.42 * s;
    const trueBoost = 0.14;
    const pY1_X0_Z0 = 0.72;
    const pY1_X1_Z0 = Math.min(0.97, pY1_X0_Z0 + trueBoost);
    const pY1_X0_Z1 = Math.max(0.08, 0.72 - 0.52 * s);
    const pY1_X1_Z1 = Math.min(0.97, pY1_X0_Z1 + trueBoost);

    // Observational P(Y=1 | X=1) and P(Y=1 | X=0)
    const pX1 = pZ0 * pX1_Z0 + pZ1 * pX1_Z1;
    const pX0 = 1 - pX1;
    const obsY_X1 = (pZ0 * pX1_Z0 * pY1_X1_Z0 + pZ1 * pX1_Z1 * pY1_X1_Z1) / pX1;
    const obsY_X0 = (pZ0 * (1 - pX1_Z0) * pY1_X0_Z0 + pZ1 * (1 - pX1_Z1) * pY1_X0_Z1) / pX0;
    const obsDiff = obsY_X1 - obsY_X0;

    // Interventional P(Y=1 | do(X=x)) = sum_z P(Y=1 | X=x, Z=z) P(Z=z) (Backdoor Adjustment)
    const doY_X1 = pZ0 * pY1_X1_Z0 + pZ1 * pY1_X1_Z1;
    const doY_X0 = pZ0 * pY1_X0_Z0 + pZ1 * pY1_X0_Z1;
    const trueATE = doY_X1 - doY_X0;

    const displayedY1 = doIntervene || conditionThird ? doY_X1 : obsY_X1;
    const displayedY0 = doIntervene || conditionThird ? doY_X0 : obsY_X0;
    const simpsonReversal = obsDiff < 0 && trueATE > 0;

    return {
      preset,
      doIntervene,
      conditionThird,
      strength: s,
      thirdLabel: 'Z 病情',
      obsY_X1,
      obsY_X0,
      obsDiff,
      doY_X1,
      doY_X0,
      trueATE,
      displayedY1,
      displayedY0,
      displayedDiff: displayedY1 - displayedY0,
      simpsonReversal,
      subgroups: [
        { label: '轻症 Z=0', y0: pY1_X0_Z0, y1: pY1_X1_Z0 },
        { label: '重症 Z=1', y0: pY1_X0_Z1, y1: pY1_X1_Z1 },
      ],
    };
  }

  if (preset === 'mediator') {
    const pM1_X0 = 0.25;
    const pM1_X1 = Math.min(0.95, 0.25 + 0.62 * s);
    const directLift = 0.1;
    const medLift = 0.44 * s;
    const pY1_X0_M0 = 0.28;
    const pY1_X0_M1 = Math.min(0.95, pY1_X0_M0 + medLift);
    const pY1_X1_M0 = Math.min(0.95, pY1_X0_M0 + directLift);
    const pY1_X1_M1 = Math.min(0.98, pY1_X0_M1 + directLift);

    const doY_X1 = (1 - pM1_X1) * pY1_X1_M0 + pM1_X1 * pY1_X1_M1;
    const doY_X0 = (1 - pM1_X0) * pY1_X0_M0 + pM1_X0 * pY1_X0_M1;
    const trueATE = doY_X1 - doY_X0;

    // Conditioning on mediator M blocks the indirect causal path X -> M -> Y
    const condY1 = 0.5 * pY1_X1_M0 + 0.5 * pY1_X1_M1;
    const condY0 = 0.5 * pY1_X0_M0 + 0.5 * pY1_X0_M1;

    const displayedY1 = conditionThird ? condY1 : doY_X1;
    const displayedY0 = conditionThird ? condY0 : doY_X0;

    return {
      preset,
      doIntervene,
      conditionThird,
      strength: s,
      thirdLabel: 'M 中介',
      obsY_X1: doY_X1,
      obsY_X0: doY_X0,
      obsDiff: trueATE,
      doY_X1,
      doY_X0,
      trueATE,
      displayedY1,
      displayedY0,
      displayedDiff: displayedY1 - displayedY0,
      simpsonReversal: false,
      subgroups: [
        { label: 'M=0 组', y0: pY1_X0_M0, y1: pY1_X1_M0 },
        { label: 'M=1 组', y0: pY1_X0_M1, y1: pY1_X1_M1 },
      ],
    };
  }

  // Collider (Berkson's selection bias): X -> C <- Y, X independent of Y, true ATE = 0
  const pX1 = 0.5;
  const pY1 = 0.5;
  const pC1_00 = 0.04;
  const pC1_10 = 0.04 + 0.78 * s;
  const pC1_01 = 0.04 + 0.78 * s;
  const pC1_11 = 0.04 + 0.9 * s;

  // Given C = 1: P(Y=1 | X=1, C=1) vs P(Y=1 | X=0, C=1)
  const pY1_X1_C1 = (pY1 * pC1_11) / (pY1 * pC1_11 + (1 - pY1) * pC1_10);
  const pY1_X0_C1 = (pY1 * pC1_01) / (pY1 * pC1_01 + (1 - pY1) * pC1_00);
  const pY1_X1_C0 = (pY1 * (1 - pC1_11)) / (pY1 * (1 - pC1_11) + (1 - pY1) * (1 - pC1_10));
  const pY1_X0_C0 = (pY1 * (1 - pC1_01)) / (pY1 * (1 - pC1_01) + (1 - pY1) * (1 - pC1_00));

  const displayedY1 = conditionThird && !doIntervene ? pY1_X1_C1 : pY1;
  const displayedY0 = conditionThird && !doIntervene ? pY1_X0_C1 : pY1;

  return {
    preset: 'collider',
    doIntervene,
    conditionThird,
    strength: s,
    thirdLabel: 'C 对撞',
    obsY_X1: conditionThird ? pY1_X1_C1 : pY1,
    obsY_X0: conditionThird ? pY1_X0_C1 : pY1,
    obsDiff: conditionThird ? pY1_X1_C1 - pY1_X0_C1 : 0,
    doY_X1: pY1,
    doY_X0: pY1,
    trueATE: 0,
    displayedY1,
    displayedY0,
    displayedDiff: displayedY1 - displayedY0,
    simpsonReversal: false,
    subgroups: [
      { label: 'C=1 入选', y0: pY1_X0_C1, y1: pY1_X1_C1 },
      { label: 'C=0 未选', y0: pY1_X0_C0, y1: pY1_X1_C0 },
    ],
  };
}

/**
 * Pure math kernel: Exact 2D linear separability verifier for small point sets (VC dimension demo).
 * Returns { separable, w: [wx, wy, b] } via deterministic perceptron + margin refinement.
 */
export function checkLinearSeparability2D(points) {
  let wx = 0;
  let wy = 0;
  let b = 0;
  const maxIter = 400;
  for (let iter = 0; iter < maxIter; iter += 1) {
    let errors = 0;
    for (const p of points) {
      const score = wx * p.x + wy * p.y + b;
      if (p.label * score <= 1e-6) {
        wx += 0.25 * p.label * p.x;
        wy += 0.25 * p.label * p.y;
        b += 0.25 * p.label;
        errors += 1;
      }
    }
    if (errors === 0) {
      const norm = Math.hypot(wx, wy) || 1;
      return { separable: true, w: [wx / norm, wy / norm, b / norm] };
    }
  }
  return { separable: false, w: [1, 0, 0] };
}

/**
 * Pure math kernel: Bias-Variance generalization error curve & VC PAC bound.
 */
export function computeBiasVarianceCurve({ complexity = 5, sampleSize = 120, noiseSigma = 0.22 } = {}) {
  const dMax = 14;
  const N = Math.max(20, Math.min(2000, Math.round(sampleSize)));
  const irr = noiseSigma * noiseSigma;
  const curve = [];
  let bestD = 1;
  let bestTest = Infinity;

  for (let d = 1; d <= dMax; d += 1) {
    const bias2 = 0.62 * Math.exp(-0.46 * (d - 1)) + 0.012;
    const variance = (0.015 * Math.pow(d, 1.85)) * (120 / N);
    const testErr = bias2 + variance + irr;
    const trainErr = Math.max(0.008, bias2 + irr * Math.max(0.15, 1 - d / (dMax + 4)));
    const vcTerm = Math.sqrt((d * Math.log(Math.max(2, (2 * Math.E * N) / d)) + Math.log(20)) / N);
    curve.push({ d, bias2, variance, irr, testErr, trainErr, vcBound: trainErr + 0.45 * vcTerm });
    if (testErr < bestTest) {
      bestTest = testErr;
      bestD = d;
    }
  }
  const curD = clamp(Math.round(complexity), 1, dMax);
  return {
    curve,
    current: curve[curD - 1],
    bestD,
    bestTest,
    sampleSize: N,
  };
}

function drawCausalDagModeA(ctx, width, height, pal, res) {
  const { stacked, left, right } = splitDualPanels(width, height, 0.48);
  if (stacked) drawPanelDivider(ctx, 10, left.h, width - 10, left.h, pal);
  else drawPanelDivider(ctx, left.w, 10, left.w, height - 10, pal);

  // Left panel: Interactive Pearl Causal DAG with graph mutilation G_{\bar{X}}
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
    ctx.fillText(res.doIntervene ? '干预图 Gₓ̄：切断所有指向 X 的入边' : '原始因果有向无环图 (DAG)', x0 + 10, y0 + 7);

    const cx = x0 + w * 0.5;
    const topY = y0 + (compact ? 64 : 74);
    const botY = y0 + h - (compact ? 48 : 56);
    const dx = Math.min(w * 0.31, 98);
    const r = compact ? 20 : 23;

    const posT = { x: cx, y: topY };
    const posX = { x: cx - dx, y: botY };
    const posY = { x: cx + dx, y: botY };

    const edgeVec = (a, b) => {
      const vx = b.x - a.x;
      const vy = b.y - a.y;
      const d = Math.hypot(vx, vy) || 1;
      return {
        x0: a.x + (vx / d) * (r + 3),
        y0: a.y + (vy / d) * (r + 3),
        x1: b.x - (vx / d) * (r + 5),
        y1: b.y - (vy / d) * (r + 5),
      };
    };

    const drawCutEdge = (a, b, isCut, color) => {
      const e = edgeVec(a, b);
      drawArrow(ctx, e.x0, e.y0, e.x1, e.y1, isCut ? pal.crimson : color, isCut ? 1.5 : 2.1, 7, isCut);
      if (isCut) {
        const mx = (e.x0 + e.x1) * 0.5;
        const my = (e.y0 + e.y1) * 0.5;
        ctx.save();
        ctx.strokeStyle = pal.crimson;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(mx - 7, my - 7);
        ctx.lineTo(mx + 7, my + 7);
        ctx.moveTo(mx + 7, my - 7);
        ctx.lineTo(mx - 7, my + 7);
        ctx.stroke();
        ctx.restore();
        drawPillTag(ctx, mx - 24, my - 12, 'do(X)割边', pal.bg, pal.crimson, pal.crimson, `700 8.5px ${FONT_SANS}`);
      }
    };

    if (res.preset === 'confounder') {
      drawCutEdge(posT, posX, res.doIntervene, pal.amber);
      drawCutEdge(posT, posY, false, pal.amber);
      drawCutEdge(posX, posY, false, pal.emerald);
    } else if (res.preset === 'mediator') {
      drawCutEdge(posX, posT, false, pal.accent);
      drawCutEdge(posT, posY, false, pal.accent);
      drawCutEdge(posX, posY, false, pal.emerald);
    } else {
      drawCutEdge(posX, posT, false, pal.crimson);
      drawCutEdge(posY, posT, false, pal.crimson);
      // Dashed zero-effect baseline between X and Y
      const e = edgeVec(posX, posY);
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = pal.ink3;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(e.x0, e.y0);
      ctx.lineTo(e.x1, e.y1);
      ctx.stroke();
      ctx.restore();
      ctx.font = `600 8.5px ${FONT_SANS}`;
      ctx.fillStyle = pal.ink3;
      ctx.textAlign = 'center';
      ctx.fillText('无直接因果 (ATE=0)', cx, botY + 12);
    }

    const drawNode = (pos, label, sub, color, soft, boxed = false, badge = '') => {
      if (boxed) {
        drawRoundedRect(ctx, pos.x - r - 6, pos.y - r - 6, (r + 6) * 2, (r + 6) * 2, 10);
        ctx.fillStyle = pal.amberSoft;
        ctx.fill();
        ctx.strokeStyle = pal.amber;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 2]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, r, 0, TWO_PI);
      ctx.fillStyle = soft;
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.2;
      ctx.stroke();

      ctx.font = `700 ${compact ? 11.5 : 13}px ${FONT_MONO}`;
      ctx.fillStyle = color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, pos.x, pos.y - 3);

      ctx.font = `600 ${compact ? 8 : 8.5}px ${FONT_SANS}`;
      ctx.fillStyle = pal.ink2;
      ctx.fillText(sub, pos.x, pos.y + 10);

      if (badge) {
        drawPillTag(ctx, pos.x, pos.y - r - 12, badge, pal.bgSubtle, color, color, `700 8.5px ${FONT_MONO}`);
      }
    };

    const tShort = res.preset === 'confounder' ? 'Z' : res.preset === 'mediator' ? 'M' : 'C';
    const tSub = res.preset === 'confounder' ? '混淆子' : res.preset === 'mediator' ? '中介' : '对撞子';
    drawNode(
      posT,
      tShort,
      tSub,
      pal.amber,
      pal.amberSoft,
      res.conditionThird,
      res.conditionThird ? `已条件化 ${tShort}` : ''
    );
    drawNode(posX, 'X', '政策/疗法', pal.accent, pal.accentSoft, false, res.doIntervene ? 'do(X)' : '');
    drawNode(posY, 'Y', '结果', pal.emerald, pal.emeraldSoft, false, '');

    ctx.restore();
  }

  // Right panel: Quantitative Observational vs Interventional bar chart + Simpson alert
  {
    const { x: x0, y: y0, w, h } = right;
    const compact = w < 290 || h < 210;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, y0, w, h);
    ctx.clip();

    ctx.font = `700 ${compact ? 10 : 11}px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink2;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('分组结果 vs 总体效应（定量对比）', x0 + 10, y0 + 7);

    const padL = 32;
    const padR = 14;
    const padT = 34;
    const padB = 34;
    const px = x0 + padL;
    const py = y0 + padT;
    const pw = Math.max(90, w - padL - padR);
    const ph = Math.max(60, h - padT - padB);

    const mapY = (p) => py + ph - clamp(p, 0, 1) * ph;

    // Gridlines 0%, 50%, 100%
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    for (const lv of [0, 0.25, 0.5, 0.75, 1]) {
      const gy = mapY(lv);
      ctx.beginPath();
      ctx.moveTo(px, gy);
      ctx.lineTo(px + pw, gy);
      ctx.stroke();
    }
    ctx.font = `500 8.5px ${FONT_MONO}`;
    ctx.fillStyle = pal.ink3;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (const lv of [0, 0.5, 1]) {
      ctx.fillText(`${Math.round(lv * 100)}%`, px - 4, mapY(lv));
    }

    const groups = [
      ...res.subgroups,
      { label: '观察 P(Y|X)', y0: res.obsY_X0, y1: res.obsY_X1, highlight: !res.doIntervene },
      { label: '干预 do(X)', y0: res.doY_X0, y1: res.doY_X1, highlight: res.doIntervene },
    ];

    const slotW = pw / groups.length;
    const barW = Math.min(20, slotW * 0.34);

    groups.forEach((g, idx) => {
      const gx = px + slotW * (idx + 0.5);
      const b0x = gx - barW - 2;
      const b1x = gx + 2;
      const y0Px = mapY(g.y0);
      const y1Px = mapY(g.y1);

      if (g.highlight) {
        drawRoundedRect(ctx, gx - slotW * 0.45, py - 4, slotW * 0.9, ph + 8, 6);
        ctx.fillStyle = pal.accentSoft;
        ctx.fill();
      }

      // X=0 bar
      ctx.fillStyle = pal.ink3;
      ctx.globalAlpha = 0.65;
      ctx.fillRect(b0x, y0Px, barW, py + ph - y0Px);
      ctx.globalAlpha = 1;

      // X=1 bar
      const diff = g.y1 - g.y0;
      ctx.fillStyle = diff >= 0.005 ? pal.emerald : diff <= -0.005 ? pal.crimson : pal.accent;
      ctx.fillRect(b1x, y1Px, barW, py + ph - y1Px);

      // Diff label above bars
      const topBar = Math.min(y0Px, y1Px);
      ctx.font = `700 ${compact ? 8 : 8.5}px ${FONT_MONO}`;
      ctx.fillStyle = diff >= 0.005 ? pal.emerald : diff <= -0.005 ? pal.crimson : pal.ink2;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(`${diff >= 0 ? '+' : ''}${(diff * 100).toFixed(0)}%`, gx, topBar - 2);

      // Group label below axis
      ctx.font = `600 ${compact ? 8 : 9}px ${FONT_SANS}`;
      ctx.fillStyle = g.highlight ? pal.accent : pal.ink2;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(g.label, gx, py + ph + 6);
    });

    // Legend top-right
    ctx.font = `600 8.5px ${FONT_SANS}`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillStyle = pal.ink3;
    ctx.fillText('■ X=0 对照', x0 + w - 74, y0 + 8);
    ctx.fillStyle = pal.emerald;
    ctx.fillText('■ X=1 干预', x0 + w - 10, y0 + 8);

    if (res.simpsonReversal) {
      drawPillTag(
        ctx,
        px + pw * 0.5,
        y0 + 25,
        '⚡ 辛普森悖论反转：观察为负，因果为正！',
        pal.crimsonSoft,
        pal.crimson,
        pal.crimson,
        `700 ${compact ? 8 : 8.5}px ${FONT_SANS}`
      );
    } else if (res.preset === 'collider' && res.conditionThird) {
      drawPillTag(
        ctx,
        px + pw * 0.5,
        y0 + 25,
        '⚡ 对撞偏倚：条件化 C 后催生虚假负相关',
        pal.crimsonSoft,
        pal.crimson,
        pal.crimson,
        `700 ${compact ? 8 : 8.5}px ${FONT_SANS}`
      );
    }

    ctx.restore();
  }
}

function drawVcBiasVarModeB(ctx, width, height, pal, vcPoints, sepRes, bv) {
  const { stacked, left, right } = splitDualPanels(width, height, 0.46);
  if (stacked) drawPanelDivider(ctx, 10, left.h, width - 10, left.h, pal);
  else drawPanelDivider(ctx, left.w, 10, left.w, height - 10, pal);

  // Left panel: VC Dimension Shattering Interactive Plane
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
    ctx.fillText(`VC 维打散测试（m=${vcPoints.length} 点，点击点翻转 ±）`, x0 + 10, y0 + 7);

    const pad = 26;
    const px = x0 + pad;
    const py = y0 + 28;
    const pw = Math.max(80, w - pad * 2);
    const ph = Math.max(60, h - 52);
    const ox = px + pw * 0.5;
    const oy = py + ph * 0.5;
    const scale = Math.min(pw, ph) * 0.36;
    const toSx = (vx) => ox + vx * scale;
    const toSy = (vy) => oy - vy * scale;

    // Subtle plane grid
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    ctx.strokeRect(px, py, pw, ph);
    ctx.beginPath();
    ctx.moveTo(px, oy);
    ctx.lineTo(px + pw, oy);
    ctx.moveTo(ox, py);
    ctx.lineTo(ox, py + ph);
    ctx.stroke();

    // Separating line if separable
    if (sepRes.separable) {
      const [wx, wy, b] = sepRes.w;
      const ptsLine = [];
      if (Math.abs(wy) > 1e-4) {
        for (const tx of [-1.6, 1.6]) ptsLine.push([tx, -(wx * tx + b) / wy]);
      } else {
        const tx = -b / (wx || 1);
        ptsLine.push([tx, -1.6], [tx, 1.6]);
      }
      ctx.save();
      ctx.beginPath();
      ctx.rect(px, py, pw, ph);
      ctx.clip();
      ctx.strokeStyle = pal.emerald;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(toSx(ptsLine[0][0]), toSy(ptsLine[0][1]));
      ctx.lineTo(toSx(ptsLine[1][0]), toSy(ptsLine[1][1]));
      ctx.stroke();
      ctx.restore();
    }

    // Draw points
    for (const p of vcPoints) {
      const sx = toSx(p.x);
      const sy = toSy(p.y);
      const col = p.label > 0 ? pal.accent : pal.crimson;
      const soft = p.label > 0 ? pal.accentSoft : pal.crimsonSoft;
      ctx.beginPath();
      ctx.arc(sx, sy, 12, 0, TWO_PI);
      ctx.fillStyle = soft;
      ctx.fill();
      ctx.strokeStyle = col;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.font = `700 13px ${FONT_MONO}`;
      ctx.fillStyle = col;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.label > 0 ? '+' : '−', sx, sy + 0.5);
    }

    drawPillTag(
      ctx,
      ox,
      py + ph + 12,
      sepRes.separable ? '✓ 线性可分（可打散）' : '✗ 线性不可分（XOR 见证 VC=3）',
      sepRes.separable ? pal.emeraldSoft : pal.crimsonSoft,
      sepRes.separable ? pal.emerald : pal.crimson,
      sepRes.separable ? pal.emerald : pal.crimson,
      `700 ${compact ? 8.5 : 9}px ${FONT_SANS}`
    );
    ctx.restore();
  }

  // Right panel: U-shaped Bias-Variance Generalization Error Curve
  {
    const { x: x0, y: y0, w, h } = right;
    const compact = w < 290 || h < 210;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, y0, w, h);
    ctx.clip();

    ctx.font = `700 ${compact ? 10 : 11}px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink2;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('泛化误差 U 型曲线：偏差² + 方差权衡', x0 + 10, y0 + 7);

    const padL = 32;
    const padR = 14;
    const padT = 28;
    const padB = 26;
    const px = x0 + padL;
    const py = y0 + padT;
    const pw = Math.max(80, w - padL - padR);
    const ph = Math.max(60, h - padT - padB);

    const yMax = Math.max(1.15, ...bv.curve.map((c) => Math.min(2.2, c.testErr))) * 1.05;
    const mapX = (d) => px + ((d - 1) / (bv.curve.length - 1)) * pw;
    const mapY = (v) => py + ph - (clamp(v, 0, yMax) / yMax) * ph;

    // Grid
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    for (let i = 0; i <= 3; i += 1) {
      const gy = py + (ph * i) / 3;
      ctx.beginPath();
      ctx.moveTo(px, gy);
      ctx.lineTo(px + pw, gy);
      ctx.stroke();
    }

    const strokeCurve = (key, color, widthPx, dashed = false) => {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = widthPx;
      if (dashed) ctx.setLineDash([4, 3]);
      ctx.beginPath();
      bv.curve.forEach((pt, idx) => {
        const sx = mapX(pt.d);
        const sy = mapY(pt[key]);
        if (idx === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      });
      ctx.stroke();
      ctx.restore();
    };

    strokeCurve('bias2', pal.accent, 1.8, true);
    strokeCurve('variance', pal.amber, 1.8, true);
    strokeCurve('trainErr', pal.ink3, 1.3, false);
    strokeCurve('testErr', pal.crimson, 2.4, false);

    // Optimal d* marker
    const optX = mapX(bv.bestD);
    const optY = mapY(bv.bestTest);
    ctx.fillStyle = pal.emerald;
    ctx.beginPath();
    ctx.arc(optX, optY, 4.5, 0, TWO_PI);
    ctx.fill();

    // Current complexity vertical cursor
    const curX = mapX(bv.current.d);
    ctx.save();
    ctx.strokeStyle = pal.emerald;
    ctx.lineWidth = 1.4;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(curX, py);
    ctx.lineTo(curX, py + ph);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = pal.crimson;
    ctx.beginPath();
    ctx.arc(curX, mapY(bv.current.testErr), 4.2, 0, TWO_PI);
    ctx.fill();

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
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (const d of [1, 4, 8, 12, 14]) {
      ctx.fillText(`d=${d}`, mapX(d), py + ph + 4);
    }

    // Compact legend top-right
    ctx.font = `600 ${compact ? 8 : 8.5}px ${FONT_SANS}`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillStyle = pal.crimson;
    ctx.fillText('— 测试误差', px + pw, py + 2);
    ctx.fillStyle = pal.accent;
    ctx.fillText('--- 偏差²', px + pw, py + 14);
    ctx.fillStyle = pal.amber;
    ctx.fillText('--- 方差', px + pw, py + 26);

    ctx.restore();
  }
}

function mountCausalDagLab(containerEl) {
  ensureLocalStyles();
  const FORMULA_A = String.raw`P(Y \mid \mathrm{do}(X=x)) = \sum_z P(Y \mid X=x, Z=z)\,P(Z=z),\quad \mathrm{ATE} = \mathbb{E}[Y|\mathrm{do}(1)] - \mathbb{E}[Y|\mathrm{do}(0)]`;
  const FORMULA_B = String.raw`R(h) \le \hat{R}_N(h) + \sqrt{\frac{d_{\mathrm{VC}}\ln(2eN/d_{\mathrm{VC}}) + \ln(4/\delta)}{N}},\quad \mathrm{MSE} = \mathrm{Bias}^2 + \mathrm{Var} + \sigma^2`;

  const shell = createLabShell(containerEl, {
    title: '因果推断与统计泛化实验室 · Pearl do-演算与 VC 维',
    badge: '因果 / do-演算 & 泛化',
    formula: FORMULA_A,
    hint: '在混淆子预设下切换「观察 P(Y|X)」与「干预 do(X) 割边」，观察切断 Z→X 后如何定量破解辛普森悖论反转。',
    stageClass: 'af-v3po-stage',
  });

  const presetsVC = {
    3: [
      { x: -0.75, y: -0.55, label: 1 },
      { x: 0.78, y: -0.52, label: -1 },
      { x: 0.02, y: 0.82, label: 1 },
    ],
    4: [
      { x: -0.75, y: -0.7, label: 1 },
      { x: 0.75, y: -0.7, label: -1 },
      { x: 0.75, y: 0.7, label: 1 },
      { x: -0.75, y: 0.7, label: -1 },
    ],
  };

  const state = {
    mode: 'dag',
    preset: 'confounder',
    doIntervene: false,
    conditionThird: false,
    strength: 0.8,
    vcCount: 4,
    vcPoints: presetsVC[4].map((p) => ({ ...p })),
    complexity: 5,
    sampleSize: 120,
  };

  shell.controlsEl.innerHTML = `
    <div class="af-sb-presets" data-panel="dag" style="width:100%">
      <span class="af-v3po-ctrl-label">因果结构:</span>
      <button type="button" class="af-sb-btn is-active" data-preset="confounder">混淆子 (辛普森)</button>
      <button type="button" class="af-sb-btn" data-preset="mediator">中介链路</button>
      <button type="button" class="af-sb-btn" data-preset="collider">对撞子 (偏倚)</button>
      <button type="button" class="af-sb-btn" data-action="toggle-do">✂ 切换干预 do(X)</button>
      <button type="button" class="af-sb-btn" data-action="toggle-cond">□ 条件化 Z/M/C</button>
    </div>
    <div class="af-sb-ctrl" data-panel="dag">
      <label>结构耦合强度</label>
      <input type="range" data-input="strength" min="0.15" max="0.95" step="0.05" value="${state.strength}" />
      <span class="af-sb-val" data-val="strength">${state.strength.toFixed(2)}</span>
    </div>

    <div class="af-sb-presets" data-panel="vc" style="display:none">
      <span class="af-v3po-ctrl-label">点集规模:</span>
      <button type="button" class="af-sb-btn" data-vcm="3">3 点 (总可打散)</button>
      <button type="button" class="af-sb-btn is-active" data-vcm="4">4 点 (XOR 反例)</button>
      <button type="button" class="af-sb-btn" data-action="vc-cycle">↻ 切换标注</button>
    </div>
    <div class="af-sb-ctrl" data-panel="vc" style="display:none">
      <label>模型复杂度 d</label>
      <input type="range" data-input="complexity" min="1" max="14" step="1" value="${state.complexity}" />
      <span class="af-sb-val" data-val="complexity">${state.complexity}</span>
    </div>
    <div class="af-sb-ctrl" data-panel="vc" style="display:none">
      <label>样本量 N</label>
      <input type="range" data-input="samples" min="30" max="500" step="10" value="${state.sampleSize}" />
      <span class="af-sb-val" data-val="samples">${state.sampleSize}</span>
    </div>
  `;

  const dagPanels = Array.from(shell.controlsEl.querySelectorAll('[data-panel="dag"]'));
  const vcPanels = Array.from(shell.controlsEl.querySelectorAll('[data-panel="vc"]'));
  const presetBtns = Array.from(shell.controlsEl.querySelectorAll('[data-preset]'));
  const doBtn = shell.controlsEl.querySelector('[data-action="toggle-do"]');
  const condBtn = shell.controlsEl.querySelector('[data-action="toggle-cond"]');
  const strengthSlider = shell.controlsEl.querySelector('[data-input="strength"]');
  const strengthVal = shell.controlsEl.querySelector('[data-val="strength"]');
  const vcMBtns = Array.from(shell.controlsEl.querySelectorAll('[data-vcm]'));
  const vcCycleBtn = shell.controlsEl.querySelector('[data-action="vc-cycle"]');
  const compSlider = shell.controlsEl.querySelector('[data-input="complexity"]');
  const compVal = shell.controlsEl.querySelector('[data-val="complexity"]');
  const sampSlider = shell.controlsEl.querySelector('[data-input="samples"]');
  const sampVal = shell.controlsEl.querySelector('[data-val="samples"]');

  let labelMask = 5;

  function redraw() {
    const pal = readThemePalette();
    const { ctx, width, height } = setupCanvasContext(shell.canvas);
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, width, height);

    if (state.mode === 'dag') {
      const res = computeCausalDoEffect(state);
      drawCausalDagModeA(ctx, width, height, pal, res);
      shell.metricsEl.innerHTML = `
        <span class="af-sb-metric">观察差 ΔP(Y|X)<strong>${(res.obsDiff * 100 >= 0 ? '+' : '') + (res.obsDiff * 100).toFixed(1)}%</strong></span>
        <span class="af-sb-metric af-sb-metric--emerald">真实因果 ATE<strong>${(res.trueATE * 100 >= 0 ? '+' : '') + (res.trueATE * 100).toFixed(1)}%</strong></span>
        <span class="af-sb-metric ${res.simpsonReversal ? 'af-sb-metric--crimson' : 'af-sb-metric--accent'}">当前模式<strong>${res.doIntervene ? '干预 do(X)' : res.conditionThird ? `条件化 ${res.thirdLabel}` : '纯观察'}</strong></span>
      `;
    } else {
      const sepRes = checkLinearSeparability2D(state.vcPoints);
      const bv = computeBiasVarianceCurve({ complexity: state.complexity, sampleSize: state.sampleSize });
      drawVcBiasVarModeB(ctx, width, height, pal, state.vcPoints, sepRes, bv);
      shell.metricsEl.innerHTML = `
        <span class="af-sb-metric ${sepRes.separable ? 'af-sb-metric--emerald' : 'af-sb-metric--crimson'}">线性打散<strong>${sepRes.separable ? '可分 ✓' : '不可分 ✗'}</strong></span>
        <span class="af-sb-metric af-sb-metric--accent">偏差²<strong>${bv.current.bias2.toFixed(3)}</strong></span>
        <span class="af-sb-metric af-sb-metric--amber">方差<strong>${bv.current.variance.toFixed(3)}</strong></span>
        <span class="af-sb-metric af-sb-metric--crimson">测试误差<strong>${bv.current.testErr.toFixed(3)}</strong> (最优 d*=${bv.bestD})</span>
      `;
    }
  }

  attachModeTabs(
    shell,
    [
      { id: 'dag', label: 'Pearl 因果图 & do-演算' },
      { id: 'vc', label: 'VC 维 & 偏差-方差' },
    ],
    (m) => {
      state.mode = m;
      dagPanels.forEach((el) => (el.style.display = m === 'dag' ? '' : 'none'));
      vcPanels.forEach((el) => (el.style.display = m === 'vc' ? '' : 'none'));
      if (m === 'dag') {
        shell.setFormula(FORMULA_A);
        shell.setHint('切换三种基本因果结构并尝试「干预 do(X)」与「条件化」：混淆子必须控制，中介不可乱控，对撞子控制反而引入选择偏倚。');
      } else {
        shell.setFormula(FORMULA_B);
        shell.setHint('点击左侧画布上的点翻转 ± 标签验证二维线性分类器 VC 维为 3；调节右侧模型复杂度 d 与样本量 N 观察泛化 U 型曲线。');
      }
      redraw();
    }
  );

  presetBtns.forEach((btn) =>
    btn.addEventListener('click', () => {
      state.preset = btn.dataset.preset;
      presetBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.preset === state.preset));
      state.conditionThird = state.preset === 'collider';
      condBtn.classList.toggle('is-active', state.conditionThird);
      redraw();
    })
  );
  doBtn.addEventListener('click', () => {
    state.doIntervene = !state.doIntervene;
    doBtn.classList.toggle('is-active', state.doIntervene);
    redraw();
  });
  condBtn.addEventListener('click', () => {
    state.conditionThird = !state.conditionThird;
    condBtn.classList.toggle('is-active', state.conditionThird);
    redraw();
  });
  strengthSlider.addEventListener('input', () => {
    state.strength = Number(strengthSlider.value);
    strengthVal.textContent = state.strength.toFixed(2);
    redraw();
  });

  vcMBtns.forEach((btn) =>
    btn.addEventListener('click', () => {
      state.vcCount = Number(btn.dataset.vcm);
      vcMBtns.forEach((b) => b.classList.toggle('is-active', Number(b.dataset.vcm) === state.vcCount));
      state.vcPoints = presetsVC[state.vcCount].map((p) => ({ ...p }));
      redraw();
    })
  );
  vcCycleBtn.addEventListener('click', () => {
    labelMask = (labelMask + 1) % (1 << state.vcCount);
    state.vcPoints.forEach((p, idx) => {
      p.label = (labelMask >> idx) & 1 ? 1 : -1;
    });
    redraw();
  });
  compSlider.addEventListener('input', () => {
    state.complexity = Number(compSlider.value);
    compVal.textContent = String(state.complexity);
    redraw();
  });
  sampSlider.addEventListener('input', () => {
    state.sampleSize = Number(sampSlider.value);
    sampVal.textContent = String(state.sampleSize);
    redraw();
  });

  const onPointerDown = (ev) => {
    if (state.mode !== 'vc') return;
    const rect = shell.canvas.getBoundingClientRect();
    const x = ev.clientX - rect.left;
    const y = ev.clientY - rect.top;
    const { left } = splitDualPanels(rect.width, rect.height, 0.46);
    const pad = 26;
    const pw = Math.max(80, left.w - pad * 2);
    const ph = Math.max(60, left.h - 52);
    const ox = left.x + pad + pw * 0.5;
    const oy = left.y + 28 + ph * 0.5;
    const scale = Math.min(pw, ph) * 0.36;
    for (const p of state.vcPoints) {
      const sx = ox + p.x * scale;
      const sy = oy - p.y * scale;
      if ((sx - x) ** 2 + (sy - y) ** 2 <= 18 * 18) {
        p.label *= -1;
        redraw();
        return;
      }
    }
  };
  shell.canvas.addEventListener('pointerdown', onPointerDown);

  const unbind = bindThemeAndResize(containerEl, redraw);
  redraw();

  return () => {
    shell.canvas.removeEventListener('pointerdown', onPointerDown);
    unbind();
  };
}

// ============================================================================
// LAB 3: algo_dp_matroid — Bellman Grid/Edit DP & Kruskal Matroid vs 0-1 Knapsack
// ============================================================================

/**
 * Pure math kernel: 2D Grid Shortest Path Dynamic Programming (Right / Down moves).
 */
export function solveGridDP(grid) {
  const rows = grid.length;
  const cols = grid[0].length;
  const dp = Array.from({ length: rows }, () => new Array(cols).fill(Infinity));
  const parents = Array.from({ length: rows }, () => new Array(cols).fill(null));
  const fillOrder = [];

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if (r === 0 && c === 0) {
        dp[r][c] = grid[r][c];
        parents[r][c] = null;
      } else if (r === 0) {
        dp[r][c] = dp[r][c - 1] + grid[r][c];
        parents[r][c] = [r, c - 1];
      } else if (c === 0) {
        dp[r][c] = dp[r - 1][c] + grid[r][c];
        parents[r][c] = [r - 1, c];
      } else if (dp[r - 1][c] <= dp[r][c - 1]) {
        dp[r][c] = dp[r - 1][c] + grid[r][c];
        parents[r][c] = [r - 1, c];
      } else {
        dp[r][c] = dp[r][c - 1] + grid[r][c];
        parents[r][c] = [r, c - 1];
      }
      fillOrder.push([r, c]);
    }
  }

  const path = [];
  let cur = [rows - 1, cols - 1];
  while (cur) {
    path.push(cur);
    cur = parents[cur[0]][cur[1]];
  }
  path.reverse();

  return {
    rows,
    cols,
    grid,
    dp,
    parents,
    fillOrder,
    path,
    optimalCost: dp[rows - 1][cols - 1],
  };
}

/**
 * Pure math kernel: Levenshtein Edit Distance Dynamic Programming.
 */
export function solveEditDistanceDP(strA = 'GAUSS', strB = 'EULER') {
  const m = strA.length;
  const n = strB.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  const parents = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(null));
  const fillOrder = [];

  for (let i = 0; i <= m; i += 1) {
    for (let j = 0; j <= n; j += 1) {
      if (i === 0 && j === 0) {
        dp[i][j] = 0;
        parents[i][j] = null;
      } else if (i === 0) {
        dp[i][j] = j;
        parents[i][j] = [0, j - 1];
      } else if (j === 0) {
        dp[i][j] = i;
        parents[i][j] = [i - 1, 0];
      } else {
        const subCost = strA[i - 1] === strB[j - 1] ? 0 : 1;
        const diag = dp[i - 1][j - 1] + subCost;
        const up = dp[i - 1][j] + 1;
        const left = dp[i][j - 1] + 1;
        if (diag <= up && diag <= left) {
          dp[i][j] = diag;
          parents[i][j] = [i - 1, j - 1];
        } else if (up <= left) {
          dp[i][j] = up;
          parents[i][j] = [i - 1, j];
        } else {
          dp[i][j] = left;
          parents[i][j] = [i, j - 1];
        }
      }
      fillOrder.push([i, j]);
    }
  }

  const path = [];
  let cur = [m, n];
  while (cur) {
    path.push(cur);
    cur = parents[cur[0]][cur[1]];
  }
  path.reverse();

  return {
    strA,
    strB,
    rows: m + 1,
    cols: n + 1,
    dp,
    parents,
    fillOrder,
    path,
    distance: dp[m][n],
  };
}

/**
 * Pure math kernel: Kruskal Minimum Spanning Tree on a graphic matroid.
 */
export function solveKruskalMST(numNodes, edges) {
  const sorted = edges
    .map((e, idx) => ({ ...e, origIdx: idx }))
    .sort((a, b) => a.w - b.w || a.u - b.u || a.v - b.v);

  const parent = Array.from({ length: numNodes }, (_, i) => i);
  const find = (x) => {
    let r = x;
    while (parent[r] !== r) r = parent[r];
    let c = x;
    while (parent[c] !== r) {
      const nxt = parent[c];
      parent[c] = r;
      c = nxt;
    }
    return r;
  };

  const steps = [];
  const mstEdges = [];
  let totalWeight = 0;

  for (const e of sorted) {
    const ru = find(e.u);
    const rv = find(e.v);
    const accepted = ru !== rv;
    if (accepted) {
      parent[ru] = rv;
      mstEdges.push(e);
      totalWeight += e.w;
    }
    steps.push({
      edge: e,
      accepted,
      reason: accepted ? '独立无环 (拟阵扩张)' : '形成回路 (违反独立性)',
      cumWeight: totalWeight,
      mstCount: mstEdges.length,
    });
  }

  return {
    steps,
    mstEdges,
    totalWeight,
    isConnected: mstEdges.length === numNodes - 1,
  };
}

/**
 * Pure math kernel: 0-1 Knapsack Value/Weight Greedy vs Exact DP comparison.
 */
export function solveKnapsack01Comparison(items, capacity) {
  const W = Math.max(1, Math.round(capacity));

  // Greedy by value/weight ratio
  const sorted = items
    .map((it, idx) => ({ ...it, idx, ratio: it.v / Math.max(1e-9, it.w) }))
    .sort((a, b) => b.ratio - a.ratio || b.v - a.v);
  let greedyWeight = 0;
  let greedyValue = 0;
  const greedyPicked = [];
  for (const it of sorted) {
    if (greedyWeight + it.w <= W) {
      greedyWeight += it.w;
      greedyValue += it.v;
      greedyPicked.push(it.id);
    }
  }

  // Exact 0-1 DP
  const n = items.length;
  const dp = Array.from({ length: n + 1 }, () => new Array(W + 1).fill(0));
  for (let i = 1; i <= n; i += 1) {
    const { w, v } = items[i - 1];
    for (let cap = 0; cap <= W; cap += 1) {
      dp[i][cap] = dp[i - 1][cap];
      if (w <= cap) {
        dp[i][cap] = Math.max(dp[i][cap], dp[i - 1][cap - w] + v);
      }
    }
  }
  const dpPicked = [];
  let rem = W;
  let dpWeight = 0;
  for (let i = n; i >= 1; i -= 1) {
    if (dp[i][rem] !== dp[i - 1][rem]) {
      dpPicked.push(items[i - 1].id);
      rem -= items[i - 1].w;
      dpWeight += items[i - 1].w;
    }
  }
  dpPicked.reverse();
  const dpValue = dp[n][W];

  return {
    capacity: W,
    greedyValue,
    greedyWeight,
    greedyPicked,
    dpValue,
    dpWeight,
    dpPicked,
    gap: dpValue - greedyValue,
  };
}

function makeDefaultDpGrid(seed = 17) {
  const rand = mulberry32(seed);
  const rows = 5;
  const cols = 6;
  const grid = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => 1 + Math.floor(rand() * 8))
  );
  grid[0][0] = 1;
  grid[rows - 1][cols - 1] = 2;
  // Create a clear high-cost ridge in the middle so DP has an interesting detour
  grid[1][2] = 9;
  grid[2][2] = 9;
  grid[3][3] = 8;
  return grid;
}

const KRUSKAL_GRAPH = {
  nodes: [
    { id: 0, label: 'A', x: 0.14, y: 0.25 },
    { id: 1, label: 'B', x: 0.45, y: 0.16 },
    { id: 2, label: 'C', x: 0.82, y: 0.24 },
    { id: 3, label: 'D', x: 0.26, y: 0.58 },
    { id: 4, label: 'E', x: 0.6, y: 0.52 },
    { id: 5, label: 'F', x: 0.88, y: 0.68 },
    { id: 6, label: 'G', x: 0.44, y: 0.85 },
  ],
  edges: [
    { u: 0, v: 1, w: 2 },
    { u: 0, v: 3, w: 4 },
    { u: 1, v: 3, w: 3 },
    { u: 1, v: 4, w: 5 },
    { u: 1, v: 2, w: 6 },
    { u: 2, v: 4, w: 2 },
    { u: 2, v: 5, w: 4 },
    { u: 3, v: 4, w: 7 },
    { u: 3, v: 6, w: 3 },
    { u: 4, v: 6, w: 4 },
    { u: 4, v: 5, w: 5 },
    { u: 6, v: 5, w: 6 },
  ],
};

const KNAPSACK_ITEMS = [
  { id: 'A', name: '高密度大件 A', w: 6, v: 30 },
  { id: 'B', name: '中件 B', w: 5, v: 22 },
  { id: 'C', name: '中件 C', w: 5, v: 22 },
  { id: 'D', name: '小件 D', w: 3, v: 11 },
];

function drawDpModeA(ctx, width, height, pal, subMode, dpRes, stepIdx, showBacktrack) {
  const compact = width < 420;
  ctx.save();
  ctx.font = `700 ${compact ? 10 : 11}px ${FONT_SANS}`;
  ctx.fillStyle = pal.ink2;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(
    subMode === 'grid'
      ? 'Bellman 最优子结构表：网格最小代价路径（点击格子增减障碍代价）'
      : `编辑距离 DP 表："${dpRes.strA}" → "${dpRes.strB}" 最小操作步数`,
    12,
    8
  );

  const rows = dpRes.rows;
  const cols = dpRes.cols;
  const padL = subMode === 'edit' ? (compact ? 36 : 48) : compact ? 16 : 28;
  const padR = compact ? 16 : 28;
  const padT = subMode === 'edit' ? 46 : 32;
  const padB = 26;
  const availW = Math.max(120, width - padL - padR);
  const availH = Math.max(100, height - padT - padB);
  const cellW = Math.min(68, Math.floor(availW / cols));
  const cellH = Math.min(48, Math.floor(availH / rows));
  const tableW = cellW * cols;
  const tableH = cellH * rows;
  const ox = Math.floor((width - tableW) * 0.5) + (subMode === 'edit' ? 10 : 0);
  const oy = padT + Math.floor((availH - tableH) * 0.5);

  const filledSet = new Set();
  const limit = clamp(stepIdx, 1, dpRes.fillOrder.length);
  for (let k = 0; k < limit; k += 1) {
    const [r, c] = dpRes.fillOrder[k];
    filledSet.add(`${r},${c}`);
  }
  const activeCell = dpRes.fillOrder[limit - 1];
  const pathSet = new Set(showBacktrack ? dpRes.path.map(([r, c]) => `${r},${c}`) : []);

  // Column & Row headers for Edit Distance
  if (subMode === 'edit') {
    ctx.font = `700 ${compact ? 10 : 11.5}px ${FONT_MONO}`;
    ctx.fillStyle = pal.accent;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let c = 0; c < cols; c += 1) {
      const ch = c === 0 ? '∅' : dpRes.strB[c - 1];
      ctx.fillText(ch, ox + (c + 0.5) * cellW, oy - 12);
    }
    for (let r = 0; r < rows; r += 1) {
      const ch = r === 0 ? '∅' : dpRes.strA[r - 1];
      ctx.fillText(ch, ox - 14, oy + (r + 0.5) * cellH);
    }
  }

  // Draw cells
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const key = `${r},${c}`;
      const cx = ox + c * cellW;
      const cy = oy + r * cellH;
      const isFilled = filledSet.has(key);
      const isActive = activeCell && activeCell[0] === r && activeCell[1] === c;
      const isPath = pathSet.has(key);

      let bg = pal.bgSubtle;
      let border = pal.axis;
      if (isPath) {
        bg = pal.emeraldSoft;
        border = pal.emerald;
      } else if (isActive) {
        bg = pal.amberSoft;
        border = pal.amber;
      } else if (isFilled) {
        bg = pal.accentSoft;
        border = pal.accent;
      }

      drawRoundedRect(ctx, cx + 2, cy + 2, cellW - 4, cellH - 4, 6);
      ctx.fillStyle = bg;
      ctx.fill();
      ctx.strokeStyle = border;
      ctx.lineWidth = isPath || isActive ? 2 : 1;
      ctx.stroke();

      if (subMode === 'grid') {
        const wCost = dpRes.grid[r][c];
        // Cell cost badge in top-left corner
        ctx.font = `600 ${compact ? 8 : 8.5}px ${FONT_MONO}`;
        ctx.fillStyle = wCost >= 8 ? pal.crimson : pal.ink3;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(`+${wCost}`, cx + 5, cy + 4);
      }

      if (isFilled) {
        ctx.font = `700 ${compact ? 11.5 : 13.5}px ${FONT_MONO}`;
        ctx.fillStyle = isPath ? pal.emerald : isActive ? pal.amber : pal.ink;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(dpRes.dp[r][c]), cx + cellW * 0.5, cy + cellH * 0.56);
      } else {
        ctx.font = `500 10px ${FONT_MONO}`;
        ctx.fillStyle = pal.ink3;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('·', cx + cellW * 0.5, cy + cellH * 0.54);
      }
    }
  }

  // Draw optimal backtrack polyline if enabled
  if (showBacktrack && dpRes.path.length > 1) {
    ctx.save();
    ctx.strokeStyle = pal.emerald;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    dpRes.path.forEach(([r, c], idx) => {
      const px = ox + (c + 0.5) * cellW;
      const py = oy + (r + 0.5) * cellH;
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();
    ctx.restore();
  }

  // Active Bellman predecessor arrow
  if (activeCell) {
    const [ar, ac] = activeCell;
    const par = dpRes.parents[ar][ac];
    if (par) {
      const x0 = ox + (par[1] + 0.5) * cellW;
      const y0 = oy + (par[0] + 0.5) * cellH;
      const x1 = ox + (ac + 0.5) * cellW;
      const y1 = oy + (ar + 0.5) * cellH;
      drawArrow(ctx, x0, y0, x1, y1, pal.amber, 2.2, 6, false);
    }
  }

  // Footer status caption inside canvas bottom
  ctx.font = `600 9px ${FONT_MONO}`;
  ctx.fillStyle = pal.ink3;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillText(
    `填表进度 ${limit}/${dpRes.fillOrder.length}  ·  最优值 = ${
      subMode === 'grid' ? dpRes.optimalCost : dpRes.distance
    }`,
    width * 0.5,
    height - 6
  );
  ctx.restore();

  return { ox, oy, cellW, cellH, rows, cols };
}

function drawMatroidKnapsackModeB(ctx, width, height, pal, kruskalRes, kruskalStep, knapRes) {
  const { stacked, left, right } = splitDualPanels(width, height, 0.53);
  if (stacked) drawPanelDivider(ctx, 10, left.h, width - 10, left.h, pal);
  else drawPanelDivider(ctx, left.w, 10, left.w, height - 10, pal);

  // Left panel: Kruskal Matroid MST step-by-step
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
    ctx.fillText('拟阵贪心：Kruskal 最小生成树（全局最优 ✓）', x0 + 10, y0 + 7);

    const padX = 24;
    const padT = 30;
    const padB = 22;
    const gw = Math.max(80, w - padX * 2);
    const gh = Math.max(80, h - padT - padB);
    const nodePos = KRUSKAL_GRAPH.nodes.map((nd) => ({
      ...nd,
      px: x0 + padX + nd.x * gw,
      py: y0 + padT + nd.y * gh,
    }));

    const shownSteps = kruskalRes.steps.slice(0, kruskalStep);
    const edgeStatus = new Map();
    shownSteps.forEach((st, idx) => {
      edgeStatus.set(st.edge.origIdx, { accepted: st.accepted, isLatest: idx === shownSteps.length - 1 });
    });

    // Draw edges
    KRUSKAL_GRAPH.edges.forEach((e, idx) => {
      const a = nodePos[e.u];
      const b = nodePos[e.v];
      const st = edgeStatus.get(idx);
      ctx.save();
      if (!st) {
        ctx.strokeStyle = pal.axis;
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 1.4;
      } else if (st.accepted) {
        ctx.strokeStyle = st.isLatest ? pal.amber : pal.emerald;
        ctx.lineWidth = st.isLatest ? 3.2 : 2.6;
      } else {
        ctx.strokeStyle = pal.crimson;
        ctx.lineWidth = st.isLatest ? 2.4 : 1.3;
        ctx.setLineDash([4, 4]);
      }
      ctx.beginPath();
      ctx.moveTo(a.px, a.py);
      ctx.lineTo(b.px, b.py);
      ctx.stroke();
      ctx.restore();

      // Weight label pill
      const mx = (a.px + b.px) * 0.5;
      const my = (a.py + b.py) * 0.5;
      ctx.fillStyle = pal.bg;
      ctx.beginPath();
      ctx.arc(mx, my, 8, 0, TWO_PI);
      ctx.fill();
      ctx.font = `700 8.5px ${FONT_MONO}`;
      ctx.fillStyle = st ? (st.accepted ? pal.emerald : pal.crimson) : pal.ink3;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(e.w), mx, my + 0.5);
    });

    // Draw vertices
    for (const nd of nodePos) {
      ctx.beginPath();
      ctx.arc(nd.px, nd.py, compact ? 11 : 12.5, 0, TWO_PI);
      ctx.fillStyle = pal.bgSubtle;
      ctx.fill();
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.font = `700 10px ${FONT_MONO}`;
      ctx.fillStyle = pal.ink;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(nd.label, nd.px, nd.py + 0.5);
    }

    const latest = shownSteps[shownSteps.length - 1];
    if (latest) {
      drawPillTag(
        ctx,
        x0 + w * 0.5,
        y0 + h - 12,
        `边(${KRUSKAL_GRAPH.nodes[latest.edge.u].label}-${KRUSKAL_GRAPH.nodes[latest.edge.v].label}, w=${latest.edge.w}): ${latest.reason}`,
        latest.accepted ? pal.emeraldSoft : pal.crimsonSoft,
        latest.accepted ? pal.emerald : pal.crimson,
        latest.accepted ? pal.emerald : pal.crimson,
        `700 ${compact ? 8 : 8.5}px ${FONT_SANS}`
      );
    }
    ctx.restore();
  }

  // Right panel: 0-1 Knapsack Greedy Counterexample vs Exact DP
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
    ctx.fillText(`非拟阵反例：0-1 背包 (容量 W=${knapRes.capacity})`, x0 + 10, y0 + 7);

    // Item legend rows
    const listY = y0 + 28;
    ctx.font = `600 ${compact ? 8.5 : 9}px ${FONT_MONO}`;
    KNAPSACK_ITEMS.forEach((it, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const ix = x0 + 12 + col * Math.floor((w - 24) * 0.5);
      const iy = listY + row * 15;
      ctx.fillStyle = pal.ink2;
      ctx.textAlign = 'left';
      ctx.fillText(`${it.id}: w=${it.w}, v=${it.v} (v/w=${(it.v / it.w).toFixed(1)})`, ix, iy);
    });

    // Horizontal capacity utilization + total value comparison bars
    const barAreaY = listY + 40;
    const barX = x0 + 14;
    const barW = Math.max(90, w - 28);
    const barH = compact ? 22 : 26;
    const itemColors = { A: pal.crimson, B: pal.emerald, C: pal.accent, D: pal.amber };

    const drawPackRow = (ry, title, pickedIds, totalVal, totalW, accentCol) => {
      ctx.font = `700 ${compact ? 9 : 10}px ${FONT_SANS}`;
      ctx.fillStyle = accentCol;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillText(`${title}  价值=${totalVal}（占重 ${totalW}/${knapRes.capacity}）`, barX, ry - 4);

      drawRoundedRect(ctx, barX, ry, barW, barH, 6);
      ctx.fillStyle = pal.bgSubtle;
      ctx.fill();
      ctx.strokeStyle = pal.axis;
      ctx.lineWidth = 1;
      ctx.stroke();

      let curX = barX;
      for (const id of pickedIds) {
        const it = KNAPSACK_ITEMS.find((x) => x.id === id);
        if (!it) continue;
        const segW = (it.w / knapRes.capacity) * barW;
        drawRoundedRect(ctx, curX + 1, ry + 1, Math.max(2, segW - 2), barH - 2, 5);
        ctx.fillStyle = itemColors[id] || pal.accent;
        ctx.globalAlpha = 0.85;
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.font = `700 9.5px ${FONT_MONO}`;
        ctx.fillStyle = pal.bg;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${it.id}(v=${it.v})`, curX + segW * 0.5, ry + barH * 0.5 + 0.5);
        curX += segW;
      }
      if (totalW < knapRes.capacity) {
        const remW = ((knapRes.capacity - totalW) / knapRes.capacity) * barW;
        if (remW > 26) {
          ctx.font = `600 8.5px ${FONT_SANS}`;
          ctx.fillStyle = pal.ink3;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('空置浪费', curX + remW * 0.5, ry + barH * 0.5 + 0.5);
        }
      }
    };

    drawPackRow(
      barAreaY + 14,
      '性价比贪心解',
      knapRes.greedyPicked,
      knapRes.greedyValue,
      knapRes.greedyWeight,
      knapRes.gap > 0 ? pal.crimson : pal.emerald
    );
    drawPackRow(
      barAreaY + barH + 46,
      '动态规划精确解',
      knapRes.dpPicked,
      knapRes.dpValue,
      knapRes.dpWeight,
      pal.emerald
    );

    drawPillTag(
      ctx,
      x0 + w * 0.5,
      y0 + h - 14,
      knapRes.gap > 0
        ? `✗ 贪心次优！比 DP 少得 ${knapRes.gap}（缺拟阵交换公理）`
        : '✓ 当前容量下贪心碰巧达到最优（试调 W=10 看反例）',
      knapRes.gap > 0 ? pal.crimsonSoft : pal.emeraldSoft,
      knapRes.gap > 0 ? pal.crimson : pal.emerald,
      knapRes.gap > 0 ? pal.crimson : pal.emerald,
      `700 ${compact ? 8 : 8.5}px ${FONT_SANS}`
    );
    ctx.restore();
  }
}

function mountAlgoDpMatroidLab(containerEl) {
  ensureLocalStyles();
  const FORMULA_A = String.raw`\mathrm{dp}[i][j] = c_{ij} + \min\!\big(\mathrm{dp}[i-1][j],\; \mathrm{dp}[i][j-1]\big),\quad \text{Bellman 最优子结构}`;
  const FORMULA_B = String.raw`\mathcal{M}=(E,\mathcal{I}):\; |A|<|B| \Rightarrow \exists e\in B\setminus A,\; A\cup\{e\}\in\mathcal{I}\;\Longleftrightarrow\;\text{贪心恒最优}`;

  const shell = createLabShell(containerEl, {
    title: '动态规划与拟阵贪心实验室 · Bellman 填表与反例对比',
    badge: '算法 / 动态规划 & 拟阵',
    formula: FORMULA_A,
    hint: '步进观察 Bellman 递推填表与最优路径回溯；在网格模式下可直接点击格子切换障碍代价（1↔9），重算全局最短路。',
    stageClass: 'af-v3po-stage',
  });

  const state = {
    mode: 'dp',
    dpSub: 'grid',
    grid: makeDefaultDpGrid(17),
    dpStep: 30,
    showBacktrack: true,
    dpPlaying: false,
    kruskalStep: 7,
    kruskalPlaying: false,
    knapCap: 10,
  };

  let dpGeom = null;
  let cachedDp = solveGridDP(state.grid);
  const cachedKruskal = solveKruskalMST(KRUSKAL_GRAPH.nodes.length, KRUSKAL_GRAPH.edges);

  shell.controlsEl.innerHTML = `
    <div class="af-sb-presets" data-panel="dp" style="width:100%">
      <span class="af-v3po-ctrl-label">DP 问题:</span>
      <button type="button" class="af-sb-btn is-active" data-dpsub="grid">网格最短路</button>
      <button type="button" class="af-sb-btn" data-dpsub="edit">编辑距离 (GAUSS→EULER)</button>
      <button type="button" class="af-sb-btn" data-action="dp-play">▶ 步进填充</button>
      <button type="button" class="af-sb-btn is-active" data-action="dp-path">★ 显示回溯</button>
      <button type="button" class="af-sb-btn" data-action="dp-rand">↻ 随机地形</button>
    </div>
    <div class="af-sb-ctrl" data-panel="dp">
      <label>填表步数</label>
      <input type="range" data-input="dp-step" min="1" max="30" step="1" value="${state.dpStep}" />
      <span class="af-sb-val" data-val="dp-step">${state.dpStep}</span>
    </div>

    <div class="af-sb-ctrl" data-panel="matroid" style="display:none">
      <label>Kruskal 边步进</label>
      <input type="range" data-input="k-step" min="1" max="${cachedKruskal.steps.length}" step="1" value="${state.kruskalStep}" />
      <span class="af-sb-val" data-val="k-step">${state.kruskalStep}</span>
    </div>
    <div class="af-sb-ctrl" data-panel="matroid" style="display:none">
      <label>0-1 背包容量 W</label>
      <input type="range" data-input="knap-w" min="6" max="15" step="1" value="${state.knapCap}" />
      <span class="af-sb-val" data-val="knap-w">${state.knapCap}</span>
    </div>
    <div class="af-sb-presets" data-panel="matroid" style="display:none">
      <button type="button" class="af-sb-btn" data-action="k-play">▶ 播放 Kruskal</button>
    </div>
  `;

  const dpPanels = Array.from(shell.controlsEl.querySelectorAll('[data-panel="dp"]'));
  const matPanels = Array.from(shell.controlsEl.querySelectorAll('[data-panel="matroid"]'));
  const dpSubBtns = Array.from(shell.controlsEl.querySelectorAll('[data-dpsub]'));
  const dpPlayBtn = shell.controlsEl.querySelector('[data-action="dp-play"]');
  const dpPathBtn = shell.controlsEl.querySelector('[data-action="dp-path"]');
  const dpRandBtn = shell.controlsEl.querySelector('[data-action="dp-rand"]');
  const dpStepSlider = shell.controlsEl.querySelector('[data-input="dp-step"]');
  const dpStepVal = shell.controlsEl.querySelector('[data-val="dp-step"]');
  const kStepSlider = shell.controlsEl.querySelector('[data-input="k-step"]');
  const kStepVal = shell.controlsEl.querySelector('[data-val="k-step"]');
  const knapWSlider = shell.controlsEl.querySelector('[data-input="knap-w"]');
  const knapWVal = shell.controlsEl.querySelector('[data-val="knap-w"]');
  const kPlayBtn = shell.controlsEl.querySelector('[data-action="k-play"]');

  let rafId = 0;
  let disposed = false;
  let lastTs = 0;
  let animAcc = 0;
  let gridSeed = 17;

  function recomputeDp() {
    cachedDp =
      state.dpSub === 'grid' ? solveGridDP(state.grid) : solveEditDistanceDP('GAUSS', 'EULER');
    const maxS = cachedDp.fillOrder.length;
    dpStepSlider.max = String(maxS);
    state.dpStep = Math.min(state.dpStep, maxS);
    dpStepSlider.value = String(state.dpStep);
    dpStepVal.textContent = String(state.dpStep);
    redraw();
  }

  function redraw() {
    if (disposed) return;
    const pal = readThemePalette();
    const { ctx, width, height } = setupCanvasContext(shell.canvas);
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, width, height);

    if (state.mode === 'dp') {
      dpGeom = drawDpModeA(ctx, width, height, pal, state.dpSub, cachedDp, state.dpStep, state.showBacktrack);
      const val = state.dpSub === 'grid' ? cachedDp.optimalCost : cachedDp.distance;
      shell.metricsEl.innerHTML = `
        <span class="af-sb-metric af-sb-metric--accent">DP 状态规模<strong>${cachedDp.rows}×${cachedDp.cols}</strong></span>
        <span class="af-sb-metric af-sb-metric--emerald">最优目标值<strong>${val}</strong></span>
        <span class="af-sb-metric">回溯路径长<strong>${cachedDp.path.length} 步</strong></span>
      `;
    } else {
      const knapRes = solveKnapsack01Comparison(KNAPSACK_ITEMS, state.knapCap);
      drawMatroidKnapsackModeB(ctx, width, height, pal, cachedKruskal, state.kruskalStep, knapRes);
      const curK = cachedKruskal.steps[state.kruskalStep - 1];
      shell.metricsEl.innerHTML = `
        <span class="af-sb-metric af-sb-metric--emerald">Kruskal MST 权和<strong>${curK.cumWeight}</strong> (总最优 ${cachedKruskal.totalWeight})</span>
        <span class="af-sb-metric">已选独立边<strong>${curK.mstCount} / ${KRUSKAL_GRAPH.nodes.length - 1}</strong></span>
        <span class="af-sb-metric ${knapRes.gap > 0 ? 'af-sb-metric--crimson' : 'af-sb-metric--emerald'}">背包贪心 vs DP<strong>${knapRes.greedyValue} vs ${knapRes.dpValue}</strong></span>
      `;
    }
  }

  attachModeTabs(
    shell,
    [
      { id: 'dp', label: 'Bellman 动态规划填表' },
      { id: 'matroid', label: '拟阵 MST vs 0-1 背包反例' },
    ],
    (m) => {
      state.mode = m;
      state.dpPlaying = false;
      state.kruskalPlaying = false;
      dpPlayBtn.textContent = '▶ 步进填充';
      kPlayBtn.textContent = '▶ 播放 Kruskal';
      dpPanels.forEach((el) => (el.style.display = m === 'dp' ? '' : 'none'));
      matPanels.forEach((el) => (el.style.display = m === 'matroid' ? '' : 'none'));
      if (m === 'dp') {
        shell.setFormula(FORMULA_A);
        shell.setHint('步进观察 Bellman 递推填表与最优路径回溯；在网格模式下可直接点击格子切换障碍代价（1↔9），重算全局最短路。');
      } else {
        shell.setFormula(FORMULA_B);
        shell.setHint('图无环子集构成拟阵，故 Kruskal 按边权贪心恒得全局最优 MST；0-1 背包不满足交换公理，W=10 时贪心仅得 30 败给 DP 的 44。');
      }
      redraw();
    }
  );

  dpSubBtns.forEach((btn) =>
    btn.addEventListener('click', () => {
      state.dpSub = btn.dataset.dpsub;
      dpSubBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.dpsub === state.dpSub));
      state.dpPlaying = false;
      dpPlayBtn.textContent = '▶ 步进填充';
      state.dpStep = 999;
      recomputeDp();
    })
  );
  dpStepSlider.addEventListener('input', () => {
    state.dpStep = Number(dpStepSlider.value);
    dpStepVal.textContent = String(state.dpStep);
    redraw();
  });
  dpPathBtn.addEventListener('click', () => {
    state.showBacktrack = !state.showBacktrack;
    dpPathBtn.classList.toggle('is-active', state.showBacktrack);
    redraw();
  });
  dpRandBtn.addEventListener('click', () => {
    gridSeed = (gridSeed * 48271 + 17) % 99991;
    state.grid = makeDefaultDpGrid(gridSeed);
    state.dpSub = 'grid';
    dpSubBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.dpsub === 'grid'));
    recomputeDp();
  });
  dpPlayBtn.addEventListener('click', () => {
    state.dpPlaying = !state.dpPlaying;
    if (state.dpPlaying && state.dpStep >= cachedDp.fillOrder.length) state.dpStep = 1;
    dpPlayBtn.textContent = state.dpPlaying ? '⏸ 暂停' : '▶ 步进填充';
    redraw();
  });

  kStepSlider.addEventListener('input', () => {
    state.kruskalStep = Number(kStepSlider.value);
    kStepVal.textContent = String(state.kruskalStep);
    redraw();
  });
  knapWSlider.addEventListener('input', () => {
    state.knapCap = Number(knapWSlider.value);
    knapWVal.textContent = String(state.knapCap);
    redraw();
  });
  kPlayBtn.addEventListener('click', () => {
    state.kruskalPlaying = !state.kruskalPlaying;
    if (state.kruskalPlaying && state.kruskalStep >= cachedKruskal.steps.length) state.kruskalStep = 1;
    kPlayBtn.textContent = state.kruskalPlaying ? '⏸ 暂停' : '▶ 播放 Kruskal';
    redraw();
  });

  const onPointerDown = (ev) => {
    if (state.mode !== 'dp' || state.dpSub !== 'grid' || !dpGeom) return;
    const rect = shell.canvas.getBoundingClientRect();
    const x = ev.clientX - rect.left;
    const y = ev.clientY - rect.top;
    const c = Math.floor((x - dpGeom.ox) / dpGeom.cellW);
    const r = Math.floor((y - dpGeom.oy) / dpGeom.cellH);
    if (r >= 0 && r < state.grid.length && c >= 0 && c < state.grid[0].length) {
      state.grid[r][c] = state.grid[r][c] >= 8 ? 1 : 9;
      recomputeDp();
    }
  };
  shell.canvas.addEventListener('pointerdown', onPointerDown);

  function tick(ts) {
    if (disposed) return;
    const dt = lastTs ? Math.min(0.06, Math.max(0, (ts - lastTs) / 1000)) : 0.016;
    lastTs = ts;
    if (state.mode === 'dp' && state.dpPlaying) {
      animAcc += dt;
      if (animAcc >= 0.14) {
        animAcc = 0;
        state.dpStep += 1;
        if (state.dpStep >= cachedDp.fillOrder.length) {
          state.dpStep = cachedDp.fillOrder.length;
          state.dpPlaying = false;
          dpPlayBtn.textContent = '▶ 步进填充';
        }
        dpStepSlider.value = String(state.dpStep);
        dpStepVal.textContent = String(state.dpStep);
        redraw();
      }
    } else if (state.mode === 'matroid' && state.kruskalPlaying) {
      animAcc += dt;
      if (animAcc >= 0.42) {
        animAcc = 0;
        state.kruskalStep += 1;
        if (state.kruskalStep >= cachedKruskal.steps.length) {
          state.kruskalStep = cachedKruskal.steps.length;
          state.kruskalPlaying = false;
          kPlayBtn.textContent = '▶ 播放 Kruskal';
        }
        kStepSlider.value = String(state.kruskalStep);
        kStepVal.textContent = String(state.kruskalStep);
        redraw();
      }
    }
    rafId = window.requestAnimationFrame(tick);
  }

  const unbind = bindThemeAndResize(containerEl, redraw);
  redraw();
  rafId = window.requestAnimationFrame(tick);

  return () => {
    disposed = true;
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    shell.canvas.removeEventListener('pointerdown', onPointerDown);
    unbind();
  };
}

// ============================================================================
// LAB 4: quantum_lattice — Bloch Sphere & Shor QFT | 2D Gauss/LLL Lattice & LWE
// ============================================================================

function cmul(a, b) {
  return [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
}
function cadd(a, b) {
  return [a[0] + b[0], a[1] + b[1]];
}
function cnorm2(a) {
  return a[0] * a[0] + a[1] * a[1];
}

/**
 * Pure math kernel: Apply a single-qubit 2x2 unitary gate (H, X, Y, Z, T, Rx, Ry, Rz) to state [alpha, beta].
 */
export function applySingleQubitGate(state, gate, angle = Math.PI / 2) {
  const [a, b] = state;
  const invS2 = Math.SQRT1_2;
  const half = angle * 0.5;
  const c = Math.cos(half);
  const s = Math.sin(half);

  let u00 = [1, 0];
  let u01 = [0, 0];
  let u10 = [0, 0];
  let u11 = [1, 0];

  if (gate === 'H') {
    u00 = [invS2, 0];
    u01 = [invS2, 0];
    u10 = [invS2, 0];
    u11 = [-invS2, 0];
  } else if (gate === 'X') {
    u00 = [0, 0];
    u01 = [1, 0];
    u10 = [1, 0];
    u11 = [0, 0];
  } else if (gate === 'Y') {
    u00 = [0, 0];
    u01 = [0, -1];
    u10 = [0, 1];
    u11 = [0, 0];
  } else if (gate === 'Z') {
    u00 = [1, 0];
    u01 = [0, 0];
    u10 = [0, 0];
    u11 = [-1, 0];
  } else if (gate === 'T') {
    u00 = [1, 0];
    u11 = [invS2, invS2];
  } else if (gate === 'Rx') {
    u00 = [c, 0];
    u01 = [0, -s];
    u10 = [0, -s];
    u11 = [c, 0];
  } else if (gate === 'Ry') {
    u00 = [c, 0];
    u01 = [-s, 0];
    u10 = [s, 0];
    u11 = [c, 0];
  } else if (gate === 'Rz') {
    u00 = [c, -s];
    u11 = [c, s];
  }

  const na = cadd(cmul(u00, a), cmul(u01, b));
  const nb = cadd(cmul(u10, a), cmul(u11, b));
  const nrm = Math.sqrt(cnorm2(na) + cnorm2(nb)) || 1;
  return [
    [na[0] / nrm, na[1] / nrm],
    [nb[0] / nrm, nb[1] / nrm],
  ];
}

/**
 * Pure math kernel: Convert single-qubit state [alpha, beta] (or sequence of gates from |0>) to Bloch vector.
 */
export function computeBlochState({ gates = [], rx = 0, ry = 0, rz = 0 } = {}) {
  let st = [
    [1, 0],
    [0, 0],
  ];
  for (const g of gates) {
    if (typeof g === 'string') st = applySingleQubitGate(st, g);
    else if (g && g.gate) st = applySingleQubitGate(st, g.gate, g.angle);
  }
  if (Math.abs(rx) > 1e-9) st = applySingleQubitGate(st, 'Rx', rx);
  if (Math.abs(ry) > 1e-9) st = applySingleQubitGate(st, 'Ry', ry);
  if (Math.abs(rz) > 1e-9) st = applySingleQubitGate(st, 'Rz', rz);

  const [a, b] = st;
  // alpha^* * beta
  const prodRe = a[0] * b[0] + a[1] * b[1];
  const prodIm = a[0] * b[1] - a[1] * b[0];
  const bx = 2 * prodRe;
  const by = 2 * prodIm;
  const bz = cnorm2(a) - cnorm2(b);

  return {
    alpha: a,
    beta: b,
    bloch: [bx, by, bz],
    p0: cnorm2(a),
    p1: cnorm2(b),
  };
}

/**
 * Pure math kernel: Shor's algorithm Quantum Fourier Transform (QFT) measurement spectrum
 * for a periodic state |x_0 + j r> mod Q.
 */
export function computeQftSpectrum({ Q = 64, period = 4, offset = 1 } = {}) {
  const N = Math.max(16, Math.min(256, Math.round(Q)));
  const r = Math.max(2, Math.min(Math.floor(N / 2), Math.round(period)));
  const x0 = ((Math.round(offset) % r) + r) % r;

  const positions = [];
  for (let x = x0; x < N; x += r) positions.push(x);
  const M = positions.length;

  const probs = new Array(N).fill(0);
  let totalProb = 0;
  for (let k = 0; k < N; k += 1) {
    let re = 0;
    let im = 0;
    const baseAng = (-TWO_PI * k) / N;
    for (let j = 0; j < M; j += 1) {
      const ang = baseAng * positions[j];
      re += Math.cos(ang);
      im += Math.sin(ang);
    }
    const p = (re * re + im * im) / (N * M);
    probs[k] = p;
    totalProb += p;
  }

  const peaks = [];
  for (let k = 0; k < N; k += 1) {
    if (probs[k] > 0.45 / r) {
      peaks.push({ k, prob: probs[k] });
    }
  }

  // Recover period from first non-zero peak k1 ≈ Q / r
  const nonZeroPeak = peaks.find((pk) => pk.k > 0);
  const recoveredPeriod = nonZeroPeak ? Math.round(N / nonZeroPeak.k) : r;

  return {
    Q: N,
    period: r,
    offset: x0,
    probs,
    peaks,
    recoveredPeriod,
    totalProb,
  };
}

/**
 * Pure math kernel: 2D Lagrange-Gauss / LLL Lattice Basis Reduction.
 * Preserves |det([b1, b2])| exactly and guarantees reduced angle in [60°, 120°].
 */
export function gaussLatticeReduce2D(b1, b2) {
  let v1 = [b1[0], b1[1]];
  let v2 = [b2[0], b2[1]];
  const norm = (v) => Math.hypot(v[0], v[1]);
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
  const det = Math.abs(v1[0] * v2[1] - v1[1] * v2[0]);

  const angleDeg = (a, b) => {
    const d = norm(a) * norm(b);
    if (d < 1e-12) return 0;
    return (Math.acos(clamp(dot(a, b) / d, -1, 1)) * 180) / Math.PI;
  };

  const defectBefore = det > 1e-12 ? (norm(v1) * norm(v2)) / det : Infinity;
  const angleBeforeDeg = angleDeg(v1, v2);
  const steps = [{ v1: v1.slice(), v2: v2.slice(), mu: 0 }];

  for (let iter = 0; iter < 60; iter += 1) {
    if (norm(v2) < norm(v1)) {
      const tmp = v1;
      v1 = v2;
      v2 = tmp;
    }
    const n1sq = dot(v1, v1);
    if (n1sq < 1e-12) break;
    const mu = Math.round(dot(v1, v2) / n1sq);
    if (mu === 0) break;
    v2 = [v2[0] - mu * v1[0], v2[1] - mu * v1[1]];
    steps.push({ v1: v1.slice(), v2: v2.slice(), mu });
  }
  if (norm(v2) < norm(v1)) {
    const tmp = v1;
    v1 = v2;
    v2 = tmp;
  }

  const detAfter = Math.abs(v1[0] * v2[1] - v1[1] * v2[0]);
  const defectAfter = detAfter > 1e-12 ? (norm(v1) * norm(v2)) / detAfter : Infinity;
  const angleAfterDeg = angleDeg(v1, v2);

  return {
    b1: [b1[0], b1[1]],
    b2: [b2[0], b2[1]],
    v1,
    v2,
    det,
    detAfter,
    defectBefore,
    defectAfter,
    angleBeforeDeg,
    angleAfterDeg,
    steps,
  };
}

/**
 * Pure math kernel: 2D Babai Rounding / Nearest-Plane LWE decoding for basis (v1, v2).
 */
export function babaiNearestPlane2D(v1, v2, target) {
  const det = v1[0] * v2[1] - v1[1] * v2[0];
  if (Math.abs(det) < 1e-12) {
    return { coeffs: [0, 0], nearest: [0, 0], distance: Math.hypot(target[0], target[1]) };
  }
  // Solve c1 * v1 + c2 * v2 = target
  const c1 = (target[0] * v2[1] - target[1] * v2[0]) / det;
  const c2 = (v1[0] * target[1] - v1[1] * target[0]) / det;
  const r1 = Math.round(c1);
  const r2 = Math.round(c2);
  const nx = r1 * v1[0] + r2 * v2[0];
  const ny = r1 * v1[1] + r2 * v2[1];
  return {
    coeffs: [r1, r2],
    nearest: [nx, ny],
    distance: Math.hypot(target[0] - nx, target[1] - ny),
  };
}

function drawQuantumModeA(ctx, width, height, pal, blochRes, qftRes, trail) {
  const { stacked, left, right } = splitDualPanels(width, height, 0.45);
  if (stacked) drawPanelDivider(ctx, 10, left.h, width - 10, left.h, pal);
  else drawPanelDivider(ctx, left.w, 10, left.w, height - 10, pal);

  // Left panel: 3D Bloch Sphere projection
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
    ctx.fillText('Bloch 球单比特量子态演化', x0 + 10, y0 + 7);

    const cx = x0 + w * 0.5;
    const cy = y0 + h * 0.54;
    const R = Math.min(w * 0.34, h * 0.36, 98);

    // Isometric 3D -> 2D projection (X front-left, Y front-right, Z up)
    const proj = (bx, by, bz) => ({
      sx: cx + R * (by * 0.92 - bx * 0.38),
      sy: cy - R * (bz * 0.94 - bx * 0.25 - by * 0.12),
    });

    // Outer sphere circle
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, TWO_PI);
    ctx.fillStyle = pal.bgSubtle;
    ctx.fill();
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Equatorial ellipse (z = 0)
    ctx.beginPath();
    for (let i = 0; i <= 64; i += 1) {
      const t = (i / 64) * TWO_PI;
      const p = proj(Math.cos(t), Math.sin(t), 0);
      if (i === 0) ctx.moveTo(p.sx, p.sy);
      else ctx.lineTo(p.sx, p.sy);
    }
    ctx.strokeStyle = pal.axis;
    ctx.globalAlpha = 0.65;
    ctx.setLineDash([4, 3]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;

    // Prime meridian (y = 0)
    ctx.beginPath();
    for (let i = 0; i <= 64; i += 1) {
      const t = (i / 64) * TWO_PI;
      const p = proj(Math.cos(t), 0, Math.sin(t));
      if (i === 0) ctx.moveTo(p.sx, p.sy);
      else ctx.lineTo(p.sx, p.sy);
    }
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    ctx.stroke();

    // Axes X, Y, Z
    const pO = proj(0, 0, 0);
    const pZ0 = proj(0, 0, 1);
    const pZ1 = proj(0, 0, -1);
    const pX = proj(1, 0, 0);
    const pY = proj(0, 1, 0);

    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(pZ1.sx, pZ1.sy);
    ctx.lineTo(pZ0.sx, pZ0.sy);
    ctx.moveTo(pO.sx, pO.sy);
    ctx.lineTo(pX.sx, pX.sy);
    ctx.moveTo(pO.sx, pO.sy);
    ctx.lineTo(pY.sx, pY.sy);
    ctx.stroke();

    ctx.font = `700 ${compact ? 9 : 10}px ${FONT_MONO}`;
    ctx.fillStyle = pal.ink2;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText('|0⟩', pZ0.sx, pZ0.sy - 4);
    ctx.textBaseline = 'top';
    ctx.fillText('|1⟩', pZ1.sx, pZ1.sy + 4);
    ctx.textAlign = 'right';
    ctx.fillText('|+⟩', pX.sx - 4, pX.sy + 2);
    ctx.textAlign = 'left';
    ctx.fillText('|+i⟩', pY.sx + 4, pY.sy - 2);

    // State trail
    if (trail.length > 1) {
      ctx.beginPath();
      trail.forEach((v, idx) => {
        const p = proj(v[0], v[1], v[2]);
        if (idx === 0) ctx.moveTo(p.sx, p.sy);
        else ctx.lineTo(p.sx, p.sy);
      });
      ctx.strokeStyle = pal.amber;
      ctx.lineWidth = 1.5;
      ctx.globalAlpha = 0.7;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Current state vector arrow
    const [bx, by, bz] = blochRes.bloch;
    const pSt = proj(bx, by, bz);
    drawArrow(ctx, pO.sx, pO.sy, pSt.sx, pSt.sy, pal.accent, 2.6, 8, false);

    ctx.beginPath();
    ctx.arc(pSt.sx, pSt.sy, 4.5, 0, TWO_PI);
    ctx.fillStyle = pal.emerald;
    ctx.fill();

    // Measurement probability mini-bar at bottom
    const pBarW = Math.min(130, w - 30);
    const pBarX = cx - pBarW * 0.5;
    const pBarY = y0 + h - 18;
    ctx.fillStyle = pal.accent;
    ctx.fillRect(pBarX, pBarY, pBarW * blochRes.p0, 6);
    ctx.fillStyle = pal.crimson;
    ctx.fillRect(pBarX + pBarW * blochRes.p0, pBarY, pBarW * blochRes.p1, 6);
    ctx.font = `600 8px ${FONT_MONO}`;
    ctx.fillStyle = pal.ink3;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillText(`P(0)=${(blochRes.p0 * 100).toFixed(0)}%`, pBarX, pBarY - 2);
    ctx.textAlign = 'right';
    ctx.fillText(`P(1)=${(blochRes.p1 * 100).toFixed(0)}%`, pBarX + pBarW, pBarY - 2);
    ctx.restore();
  }

  // Right panel: Shor QFT Measurement Probability Interference Peaks
  {
    const { x: x0, y: y0, w, h } = right;
    const compact = w < 290 || h < 210;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, y0, w, h);
    ctx.clip();

    ctx.font = `700 ${compact ? 10 : 11}px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink2;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(`Shor QFT 周期干涉频谱 (Q=${qftRes.Q}, 隐周期 r=${qftRes.period})`, x0 + 10, y0 + 7);

    const padL = 32;
    const padR = 12;
    const padT = 30;
    const padB = 26;
    const px = x0 + padL;
    const py = y0 + padT;
    const pw = Math.max(80, w - padL - padR);
    const ph = Math.max(60, h - padT - padB);

    const maxP = Math.max(0.18, ...qftRes.probs) * 1.15;
    const barW = Math.max(1.5, pw / qftRes.Q - 0.6);

    // Grid
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    for (let i = 0; i <= 3; i += 1) {
      const gy = py + (ph * i) / 3;
      ctx.beginPath();
      ctx.moveTo(px, gy);
      ctx.lineTo(px + pw, gy);
      ctx.stroke();
    }

    // Spectrum bars
    for (let k = 0; k < qftRes.Q; k += 1) {
      const p = qftRes.probs[k];
      const bx = px + (k / qftRes.Q) * pw;
      const bh = (p / maxP) * ph;
      const isPeak = p > 0.45 / qftRes.period;
      ctx.fillStyle = isPeak ? pal.emerald : pal.accentSoft;
      ctx.fillRect(bx, py + ph - bh, barW, bh);
      if (isPeak && bh > 12) {
        ctx.font = `700 8px ${FONT_MONO}`;
        ctx.fillStyle = pal.emerald;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(String(k), bx + barW * 0.5, py + ph - bh - 2);
      }
    }

    // Axis & ticks
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px, py + ph);
    ctx.lineTo(px + pw, py + ph);
    ctx.stroke();

    ctx.font = `500 8.5px ${FONT_MONO}`;
    ctx.fillStyle = pal.ink3;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (const tk of [0, 16, 32, 48, 63]) {
      if (tk < qftRes.Q) ctx.fillText(String(tk), px + (tk / qftRes.Q) * pw, py + ph + 4);
    }

    drawPillTag(
      ctx,
      px + pw - 62,
      py + 10,
      `干涉峰≈mQ/${qftRes.period} → r̂=${qftRes.recoveredPeriod}`,
      pal.emeraldSoft,
      pal.emerald,
      pal.emerald,
      `700 ${compact ? 8 : 8.5}px ${FONT_MONO}`
    );
    ctx.restore();
  }
}

function drawLatticeModeB(ctx, width, height, pal, redRes, targetPt, showReduced, lweNoise) {
  const { stacked, left, right } = splitDualPanels(width, height, 0.62);
  if (stacked) drawPanelDivider(ctx, 10, left.h, width - 10, left.h, pal);
  else drawPanelDivider(ctx, left.w, 10, left.w, height - 10, pal);

  const badDecode = babaiNearestPlane2D(redRes.b1, redRes.b2, targetPt);
  const goodDecode = babaiNearestPlane2D(redRes.v1, redRes.v2, targetPt);

  // Left panel: 2D Lattice Points + Bad Basis vs Reduced Good Basis + LWE Target Decoding
  let geom = null;
  {
    const { x: x0, y: y0, w, h } = left;
    const compact = w < 290 || h < 210;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, y0, w, h);
    ctx.clip();

    ctx.font = `700 ${compact ? 10 : 11}px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink2;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('二维格基约简 (Gauss/LLL) 与 LWE 带噪近点解码（拖拽/点击橙点）', x0 + 10, y0 + 7);

    const cx = x0 + w * 0.45;
    const cy = y0 + h * 0.62;
    const scale = Math.min(w / 13.5, h / 10.5);
    const toSx = (vx) => cx + vx * scale;
    const toSy = (vy) => cy - vy * scale;
    geom = { x0, y0, w, h, cx, cy, scale };

    // Axes
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x0, cy);
    ctx.lineTo(x0 + w, cy);
    ctx.moveTo(cx, y0 + 24);
    ctx.lineTo(cx, y0 + h);
    ctx.stroke();

    // Generate lattice points using the short good basis (v1, v2) so viewport is evenly populated
    for (let i = -7; i <= 7; i += 1) {
      for (let j = -7; j <= 7; j += 1) {
        const lx = i * redRes.v1[0] + j * redRes.v2[0];
        const ly = i * redRes.v1[1] + j * redRes.v2[1];
        const sx = toSx(lx);
        const sy = toSy(ly);
        if (sx >= x0 + 6 && sx <= x0 + w - 6 && sy >= y0 + 24 && sy <= y0 + h - 6) {
          ctx.beginPath();
          ctx.arc(sx, sy, 2.3, 0, TWO_PI);
          ctx.fillStyle = pal.ink3;
          ctx.globalAlpha = 0.65;
          ctx.fill();
          ctx.globalAlpha = 1;
        }
      }
    }

    // Fundamental parallelogram of reduced basis (if shown)
    if (showReduced) {
      ctx.beginPath();
      ctx.moveTo(toSx(0), toSy(0));
      ctx.lineTo(toSx(redRes.v1[0]), toSy(redRes.v1[1]));
      ctx.lineTo(toSx(redRes.v1[0] + redRes.v2[0]), toSy(redRes.v1[1] + redRes.v2[1]));
      ctx.lineTo(toSx(redRes.v2[0]), toSy(redRes.v2[1]));
      ctx.closePath();
      ctx.fillStyle = pal.emeraldSoft;
      ctx.fill();
    }

    // Bad basis vectors (crimson dashed/thin)
    drawArrow(ctx, toSx(0), toSy(0), toSx(redRes.b1[0]), toSy(redRes.b1[1]), pal.crimson, 1.8, 7, true);
    drawArrow(ctx, toSx(0), toSy(0), toSx(redRes.b2[0]), toSy(redRes.b2[1]), pal.crimson, 1.8, 7, true);

    // Good reduced basis vectors (emerald solid)
    if (showReduced) {
      drawArrow(ctx, toSx(0), toSy(0), toSx(redRes.v1[0]), toSy(redRes.v1[1]), pal.emerald, 2.6, 8, false);
      drawArrow(ctx, toSx(0), toSy(0), toSx(redRes.v2[0]), toSy(redRes.v2[1]), pal.emerald, 2.6, 8, false);
    }

    // Target LWE noisy vector t and decoding lines
    const tx = toSx(targetPt[0]);
    const ty = toSy(targetPt[1]);

    // Noise ball around true nearest point
    const gx = toSx(goodDecode.nearest[0]);
    const gy = toSy(goodDecode.nearest[1]);
    ctx.beginPath();
    ctx.arc(gx, gy, lweNoise * scale, 0, TWO_PI);
    ctx.strokeStyle = pal.emerald;
    ctx.globalAlpha = 0.45;
    ctx.setLineDash([3, 3]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;

    // Bad basis decoded link
    const bx = toSx(badDecode.nearest[0]);
    const by = toSy(badDecode.nearest[1]);
    ctx.strokeStyle = pal.crimson;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(bx, by);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(bx, by, 4.5, 0, TWO_PI);
    ctx.fillStyle = pal.crimson;
    ctx.fill();

    // Good basis decoded link
    ctx.strokeStyle = pal.emerald;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(gx, gy);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(gx, gy, 5, 0, TWO_PI);
    ctx.fillStyle = pal.emerald;
    ctx.fill();

    // Target point
    ctx.beginPath();
    ctx.arc(tx, ty, 6, 0, TWO_PI);
    ctx.fillStyle = pal.amber;
    ctx.fill();
    ctx.strokeStyle = pal.bg;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.restore();
  }

  // Right panel: Orthogonality Defect & LWE Decoding Comparison
  {
    const { x: x0, y: y0, w, h } = right;
    const compact = w < 240 || h < 210;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, y0, w, h);
    ctx.clip();

    ctx.font = `700 ${compact ? 10 : 11}px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink2;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('正交缺陷 δ 与 Babai 解码对比', x0 + 10, y0 + 7);

    const padX = 12;
    const barW = Math.max(70, w - padX * 2);
    const maxDef = Math.max(6, redRes.defectBefore * 1.1);

    const drawGauge = (gy, label, val, maxVal, col, suffix = '') => {
      ctx.font = `600 9.5px ${FONT_SANS}`;
      ctx.fillStyle = pal.ink2;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillText(label, x0 + padX, gy - 3);
      ctx.font = `700 9.5px ${FONT_MONO}`;
      ctx.fillStyle = col;
      ctx.textAlign = 'right';
      ctx.fillText(`${val.toFixed(2)}${suffix}`, x0 + padX + barW, gy - 3);

      drawRoundedRect(ctx, x0 + padX, gy, barW, 11, 5);
      ctx.fillStyle = pal.bgSubtle;
      ctx.fill();
      drawRoundedRect(ctx, x0 + padX, gy, Math.max(6, (clamp(val, 0, maxVal) / maxVal) * barW), 11, 5);
      ctx.fillStyle = col;
      ctx.fill();
    };

    const y1 = y0 + 44;
    drawGauge(y1, `坏基正交缺陷 (夹角 ${redRes.angleBeforeDeg.toFixed(1)}°)`, redRes.defectBefore, maxDef, pal.crimson);
    drawGauge(y1 + 36, `约简好基缺陷 (夹角 ${redRes.angleAfterDeg.toFixed(1)}°)`, redRes.defectAfter, maxDef, pal.emerald);

    const maxDist = Math.max(2.5, badDecode.distance * 1.15, goodDecode.distance * 1.15);
    drawGauge(y1 + 82, '坏基 Babai 解码误差 ‖t−v̂‖', badDecode.distance, maxDist, pal.crimson);
    drawGauge(y1 + 118, '好基 Babai 解码误差 ‖t−v̂‖', goodDecode.distance, maxDist, pal.emerald);

    const same =
      Math.hypot(badDecode.nearest[0] - goodDecode.nearest[0], badDecode.nearest[1] - goodDecode.nearest[1]) < 1e-6;
    drawPillTag(
      ctx,
      x0 + w * 0.5,
      Math.min(y0 + h - 14, y1 + 158),
      same ? '当前点两者解码一致（试加斜度或移点）' : '⚡ 坏基解码失误！高维格陷门抗量子直觉',
      same ? pal.accentSoft : pal.crimsonSoft,
      same ? pal.accent : pal.crimson,
      same ? pal.accent : pal.crimson,
      `700 ${compact ? 8 : 8.5}px ${FONT_SANS}`
    );

    ctx.restore();
  }

  return { geom, badDecode, goodDecode };
}

function mountQuantumLatticeLab(containerEl) {
  ensureLocalStyles();
  const FORMULA_A = String.raw`|\psi\rangle = \cos\!\tfrac{\theta}{2}|0\rangle + e^{i\phi}\sin\!\tfrac{\theta}{2}|1\rangle,\qquad \mathrm{QFT}|x\rangle = \frac{1}{\sqrt{Q}}\sum_{k=0}^{Q-1} e^{2\pi i k x/Q}|k\rangle`;
  const FORMULA_B = String.raw`\Lambda = \mathbb{Z}\mathbf{b}_1 + \mathbb{Z}\mathbf{b}_2,\quad |\det B_{\text{good}}|=|\det B_{\text{bad}}|,\quad \mathbf{t} = A\mathbf{s} + \mathbf{e}\pmod q`;

  const shell = createLabShell(containerEl, {
    title: '量子计算与后量子格密码实验室 · Bloch 球、QFT 与 LLL 约简',
    badge: '量子 / QFT & 高维格密码',
    formula: FORMULA_A,
    hint: '点击量子门按钮 (H, X, Y, Z, T) 或拖动旋转角观察 Bloch 球态矢量轨迹；切换隐周期 r 观察 QFT 干涉尖峰如何暴露周期。',
    stageClass: 'af-v3po-stage',
  });

  const state = {
    mode: 'quantum',
    gates: ['H'],
    rx: 0,
    ry: 0,
    rz: 0,
    period: 5,
    trail: [[0, 0, 1], [1, 0, 0]],
    skew: 4,
    showReduced: true,
    lweNoise: 0.55,
    targetPt: [2.35, 1.45],
  };

  let latticeGeom = null;
  let draggingTarget = false;

  shell.controlsEl.innerHTML = `
    <div class="af-sb-presets" data-panel="quantum" style="width:100%">
      <span class="af-v3po-ctrl-label">单比特门:</span>
      <button type="button" class="af-sb-btn" data-gate="H">H</button>
      <button type="button" class="af-sb-btn" data-gate="X">X</button>
      <button type="button" class="af-sb-btn" data-gate="Y">Y</button>
      <button type="button" class="af-sb-btn" data-gate="Z">Z</button>
      <button type="button" class="af-sb-btn" data-gate="T">T</button>
      <button type="button" class="af-sb-btn" data-action="q-reset">↺ |0⟩</button>
    </div>
    <div class="af-sb-ctrl" data-panel="quantum">
      <label>Rᵧ 倾角</label>
      <input type="range" data-input="q-ry" min="0" max="6.28" step="0.08" value="${state.ry}" />
      <span class="af-sb-val" data-val="q-ry">${state.ry.toFixed(2)}</span>
    </div>
    <div class="af-sb-ctrl" data-panel="quantum">
      <label>Shor 周期 r</label>
      <input type="range" data-input="q-r" min="3" max="12" step="1" value="${state.period}" />
      <span class="af-sb-val" data-val="q-r">${state.period}</span>
    </div>

    <div class="af-sb-ctrl" data-panel="lattice" style="display:none">
      <label>坏基倾斜度 k</label>
      <input type="range" data-input="lat-skew" min="1" max="7" step="1" value="${state.skew}" />
      <span class="af-sb-val" data-val="lat-skew">${state.skew}</span>
    </div>
    <div class="af-sb-presets" data-panel="lattice" style="display:none">
      <button type="button" class="af-sb-btn is-active" data-action="lat-toggle">✓ 显示 Gauss 约简好基</button>
      <button type="button" class="af-sb-btn" data-action="lat-noise">↻ 随机 LWE 噪声点</button>
    </div>
  `;

  const qPanels = Array.from(shell.controlsEl.querySelectorAll('[data-panel="quantum"]'));
  const lPanels = Array.from(shell.controlsEl.querySelectorAll('[data-panel="lattice"]'));
  const gateBtns = Array.from(shell.controlsEl.querySelectorAll('[data-gate]'));
  const qResetBtn = shell.controlsEl.querySelector('[data-action="q-reset"]');
  const rySlider = shell.controlsEl.querySelector('[data-input="q-ry"]');
  const ryVal = shell.controlsEl.querySelector('[data-val="q-ry"]');
  const rSlider = shell.controlsEl.querySelector('[data-input="q-r"]');
  const rVal = shell.controlsEl.querySelector('[data-val="q-r"]');
  const skewSlider = shell.controlsEl.querySelector('[data-input="lat-skew"]');
  const skewVal = shell.controlsEl.querySelector('[data-val="lat-skew"]');
  const latToggleBtn = shell.controlsEl.querySelector('[data-action="lat-toggle"]');
  const latNoiseBtn = shell.controlsEl.querySelector('[data-action="lat-noise"]');

  let noiseSeed = 313;

  function getBadBasis() {
    // True underlying short lattice basis: [1.5, 0.2] and [0.3, 1.4]; unimodularly skewed by [[1, skew], [1, skew+1]]
    const g1 = [1.45, 0.25];
    const g2 = [0.25, 1.4];
    const k = state.skew;
    const b1 = [g1[0] + k * g2[0], g1[1] + k * g2[1]];
    const b2 = [g1[0] + (k + 1) * g2[0], g1[1] + (k + 1) * g2[1]];
    return { b1, b2 };
  }

  function redraw() {
    const pal = readThemePalette();
    const { ctx, width, height } = setupCanvasContext(shell.canvas);
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, width, height);

    if (state.mode === 'quantum') {
      const blochRes = computeBlochState({ gates: state.gates, rx: state.rx, ry: state.ry, rz: state.rz });
      const qftRes = computeQftSpectrum({ Q: 64, period: state.period, offset: 1 });
      drawQuantumModeA(ctx, width, height, pal, blochRes, qftRes, state.trail);
      const [bx, by, bz] = blochRes.bloch;
      shell.metricsEl.innerHTML = `
        <span class="af-sb-metric af-sb-metric--accent">Bloch (x,y,z)<strong>(${bx.toFixed(2)}, ${by.toFixed(2)}, ${bz.toFixed(2)})</strong></span>
        <span class="af-sb-metric af-sb-metric--emerald">QFT 恢复周期 r̂<strong>${qftRes.recoveredPeriod}</strong> (真值 ${qftRes.period})</span>
        <span class="af-sb-metric">总概率 ΣP(k)<strong>${qftRes.totalProb.toFixed(3)}</strong></span>
      `;
    } else {
      const { b1, b2 } = getBadBasis();
      const redRes = gaussLatticeReduce2D(b1, b2);
      const info = drawLatticeModeB(ctx, width, height, pal, redRes, state.targetPt, state.showReduced, state.lweNoise);
      latticeGeom = info.geom;
      shell.metricsEl.innerHTML = `
        <span class="af-sb-metric">格行列式 |det B|<strong>${redRes.det.toFixed(2)}</strong> (约简后 ${redRes.detAfter.toFixed(2)})</span>
        <span class="af-sb-metric af-sb-metric--crimson">坏基缺陷 δ<strong>${redRes.defectBefore.toFixed(2)}</strong></span>
        <span class="af-sb-metric af-sb-metric--emerald">好基缺陷 δ<strong>${redRes.defectAfter.toFixed(2)}</strong></span>
        <span class="af-sb-metric af-sb-metric--amber">约简步数<strong>${redRes.steps.length - 1}</strong></span>
      `;
    }
  }

  attachModeTabs(
    shell,
    [
      { id: 'quantum', label: 'Bloch 球 & Shor QFT' },
      { id: 'lattice', label: '格基约简 & LWE 解码' },
    ],
    (m) => {
      state.mode = m;
      qPanels.forEach((el) => (el.style.display = m === 'quantum' ? '' : 'none'));
      lPanels.forEach((el) => (el.style.display = m === 'lattice' ? '' : 'none'));
      if (m === 'quantum') {
        shell.setFormula(FORMULA_A);
        shell.setHint('点击量子门按钮 (H, X, Y, Z, T) 或拖动旋转角观察 Bloch 球态矢量轨迹；切换隐周期 r 观察 QFT 干涉尖峰如何暴露周期。');
      } else {
        shell.setFormula(FORMULA_B);
        shell.setHint('坏基与好基张成完全相同的格点（行列式严格守恒），但只有近正交好基能正确解密 LWE 噪声点；在左侧拖动橙点亲自体验！');
      }
      redraw();
    }
  );

  gateBtns.forEach((btn) =>
    btn.addEventListener('click', () => {
      state.gates.push(btn.dataset.gate);
      if (state.gates.length > 24) state.gates = state.gates.slice(-24);
      const res = computeBlochState({ gates: state.gates, rx: state.rx, ry: state.ry, rz: state.rz });
      state.trail.push(res.bloch);
      if (state.trail.length > 28) state.trail.shift();
      redraw();
    })
  );
  qResetBtn.addEventListener('click', () => {
    state.gates = [];
    state.rx = 0;
    state.ry = 0;
    state.rz = 0;
    rySlider.value = '0';
    ryVal.textContent = '0.00';
    state.trail = [[0, 0, 1]];
    redraw();
  });
  rySlider.addEventListener('input', () => {
    state.ry = Number(rySlider.value);
    ryVal.textContent = state.ry.toFixed(2);
    const res = computeBlochState({ gates: state.gates, rx: state.rx, ry: state.ry, rz: state.rz });
    state.trail.push(res.bloch);
    if (state.trail.length > 28) state.trail.shift();
    redraw();
  });
  rSlider.addEventListener('input', () => {
    state.period = Number(rSlider.value);
    rVal.textContent = String(state.period);
    redraw();
  });

  skewSlider.addEventListener('input', () => {
    state.skew = Number(skewSlider.value);
    skewVal.textContent = String(state.skew);
    redraw();
  });
  latToggleBtn.addEventListener('click', () => {
    state.showReduced = !state.showReduced;
    latToggleBtn.classList.toggle('is-active', state.showReduced);
    redraw();
  });
  latNoiseBtn.addEventListener('click', () => {
    noiseSeed = (noiseSeed * 1664525 + 1013904223) >>> 0;
    const rand = mulberry32(noiseSeed);
    const { b1, b2 } = getBadBasis();
    const red = gaussLatticeReduce2D(b1, b2);
    const i = Math.floor(rand() * 3) - 1;
    const j = Math.floor(rand() * 3) - 1;
    const ang = rand() * TWO_PI;
    const rad = 0.25 + rand() * 0.35;
    state.targetPt = [
      i * red.v1[0] + j * red.v2[0] + Math.cos(ang) * rad,
      i * red.v1[1] + j * red.v2[1] + Math.sin(ang) * rad,
    ];
    redraw();
  });

  const updateTargetFromPointer = (ev) => {
    if (!latticeGeom) return;
    const rect = shell.canvas.getBoundingClientRect();
    const x = ev.clientX - rect.left;
    const y = ev.clientY - rect.top;
    if (x < latticeGeom.x0 || x > latticeGeom.x0 + latticeGeom.w || y < latticeGeom.y0 || y > latticeGeom.y0 + latticeGeom.h) {
      return;
    }
    state.targetPt = [
      clamp((x - latticeGeom.cx) / latticeGeom.scale, -5.5, 5.5),
      clamp((latticeGeom.cy - y) / latticeGeom.scale, -4.5, 4.5),
    ];
    redraw();
  };

  const onPointerDown = (ev) => {
    if (state.mode !== 'lattice') return;
    draggingTarget = true;
    updateTargetFromPointer(ev);
  };
  const onPointerMove = (ev) => {
    if (!draggingTarget || state.mode !== 'lattice') return;
    updateTargetFromPointer(ev);
  };
  const onPointerUp = () => {
    draggingTarget = false;
  };

  shell.canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);

  const unbind = bindThemeAndResize(containerEl, redraw);
  redraw();

  return () => {
    shell.canvas.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    unbind();
  };
}

// ============================================================================
// LAB 5: numerical_krylov — Runge vs Chebyshev Interpolation & SD vs Conjugate Gradient
// ============================================================================

function evalInterpTarget(fnId, x) {
  if (fnId === 'abs') return Math.abs(x);
  return 1 / (1 + 25 * x * x);
}

function barycentricEval(nodes, vals, weights, x) {
  let num = 0;
  let den = 0;
  for (let j = 0; j < nodes.length; j += 1) {
    const diff = x - nodes[j];
    if (Math.abs(diff) < 1e-13) return vals[j];
    const term = weights[j] / diff;
    num += term * vals[j];
    den += term;
  }
  return num / den;
}

function equispacedWeights(n) {
  // Alternating binomial coefficients scaled by max to stay well-conditioned
  const w = new Array(n + 1).fill(1);
  for (let j = 1; j <= n; j += 1) {
    w[j] = (w[j - 1] * (n - j + 1)) / j;
  }
  const maxW = Math.max(...w) || 1;
  return w.map((v, j) => ((j & 1) ? -v : v) / maxW);
}

function chebyshevLobattoNodesAndWeights(n) {
  const nodes = new Array(n + 1);
  const weights = new Array(n + 1);
  for (let j = 0; j <= n; j += 1) {
    nodes[j] = Math.cos((Math.PI * j) / n);
    const sgn = (j & 1) ? -1 : 1;
    weights[j] = j === 0 || j === n ? 0.5 * sgn : sgn;
  }
  return { nodes, weights };
}

/**
 * Pure math kernel: Equispaced vs Chebyshev-Lobatto Barycentric Lagrange Interpolation
 * + Degree-Error convergence curve (Runge phenomenon vs minimax approximation).
 */
export function computeInterpolationComparison({ degree = 10, fnId = 'runge', evalCount = 161 } = {}) {
  const n = clamp(Math.round(degree), 2, 20);
  const M = Math.max(41, Math.round(evalCount));

  const evalSingleDegree = (deg) => {
    const eqNodes = Array.from({ length: deg + 1 }, (_, j) => -1 + (2 * j) / deg);
    const eqVals = eqNodes.map((x) => evalInterpTarget(fnId, x));
    const eqW = equispacedWeights(deg);

    const { nodes: chNodes, weights: chW } = chebyshevLobattoNodesAndWeights(deg);
    const chVals = chNodes.map((x) => evalInterpTarget(fnId, x));

    let eqMaxErr = 0;
    let chMaxErr = 0;
    const xs = [];
    const ysTrue = [];
    const ysEq = [];
    const ysCheb = [];

    for (let i = 0; i < M; i += 1) {
      const x = -1 + (2 * i) / (M - 1);
      const yt = evalInterpTarget(fnId, x);
      const ye = barycentricEval(eqNodes, eqVals, eqW, x);
      const yc = barycentricEval(chNodes, chVals, chW, x);
      eqMaxErr = Math.max(eqMaxErr, Math.abs(yt - ye));
      chMaxErr = Math.max(chMaxErr, Math.abs(yt - yc));
      xs.push(x);
      ysTrue.push(yt);
      ysEq.push(ye);
      ysCheb.push(yc);
    }
    return {
      degree: deg,
      eqNodes,
      eqVals,
      chNodes,
      chVals,
      xs,
      ysTrue,
      ysEq,
      ysCheb,
      eqMaxErr,
      chMaxErr,
    };
  };

  const current = evalSingleDegree(n);
  const errorCurve = [];
  for (let d = 2; d <= 18; d += 2) {
    const r = evalSingleDegree(d);
    errorCurve.push({ degree: d, eqMaxErr: r.eqMaxErr, chMaxErr: r.chMaxErr });
  }

  return {
    fnId,
    degree: n,
    ...current,
    errorCurve,
  };
}

/**
 * Pure math kernel: 2D Ill-Conditioned Quadratic Form — Steepest Descent vs Conjugate Gradient (CG).
 * Guarantees exact 2-step convergence & A-conjugacy p_0^T A p_1 = 0 for CG.
 */
export function solveConjugateGradient2D({
  kappa = 16,
  angleDeg = 28,
  x0 = [-1.15, 1.85],
  maxIter = 28,
} = {}) {
  const kap = clamp(kappa, 1.2, 100);
  const rad = (angleDeg * Math.PI) / 180;
  const c = Math.cos(rad);
  const s = Math.sin(rad);

  // A = R(rad) * diag(kap, 1) * R(rad)^T
  const a00 = kap * c * c + s * s;
  const a01 = (kap - 1) * c * s;
  const a11 = kap * s * s + c * c;

  const matVec = (v) => [a00 * v[0] + a01 * v[1], a01 * v[0] + a11 * v[1]];
  const dot = (u, v) => u[0] * v[0] + u[1] * v[1];
  const aNorm = (v) => {
    const Av = matVec(v);
    return Math.sqrt(Math.max(0, dot(v, Av)));
  };

  // Steepest Descent with exact line search on f(x) = 0.5 x^T A x (b = 0, x* = 0)
  const sdPath = [[x0[0], x0[1]]];
  const sdErrors = [aNorm(x0)];
  let xs = [x0[0], x0[1]];
  for (let k = 0; k < maxIter; k += 1) {
    const Ax = matVec(xs);
    const r = [-Ax[0], -Ax[1]];
    const rr = dot(r, r);
    if (rr < 1e-24) break;
    const Ar = matVec(r);
    const alpha = rr / Math.max(1e-18, dot(r, Ar));
    xs = [xs[0] + alpha * r[0], xs[1] + alpha * r[1]];
    sdPath.push(xs);
    sdErrors.push(aNorm(xs));
  }

  // Conjugate Gradient (exact 2 steps in R^2)
  const cgPath = [[x0[0], x0[1]]];
  const cgErrors = [aNorm(x0)];
  const cgDirs = [];
  let xc = [x0[0], x0[1]];
  let rc = matVec(xc).map((v) => -v);
  let pc = rc.slice();
  let rrOld = dot(rc, rc);

  for (let k = 0; k < 4; k += 1) {
    if (rrOld < 1e-24) break;
    cgDirs.push(pc.slice());
    const Ap = matVec(pc);
    const pAp = dot(pc, Ap);
    if (pAp < 1e-24) break;
    const alpha = rrOld / pAp;
    xc = [xc[0] + alpha * pc[0], xc[1] + alpha * pc[1]];
    rc = [rc[0] - alpha * Ap[0], rc[1] - alpha * Ap[1]];
    cgPath.push(xc);
    cgErrors.push(aNorm(xc));
    const rrNew = dot(rc, rc);
    if (rrNew < 1e-24) break;
    const beta = rrNew / rrOld;
    pc = [rc[0] + beta * pc[0], rc[1] + beta * pc[1]];
    rrOld = rrNew;
  }

  let conjugacyErr = 0;
  if (cgDirs.length >= 2) {
    const Ap1 = matVec(cgDirs[1]);
    conjugacyErr = Math.abs(dot(cgDirs[0], Ap1)) / Math.max(1e-12, Math.hypot(...cgDirs[0]) * Math.hypot(...Ap1));
  }

  return {
    kappa: kap,
    angleDeg,
    A: [
      [a00, a01],
      [a01, a11],
    ],
    sdPath,
    sdErrors,
    cgPath,
    cgErrors,
    cgSteps: cgPath.length - 1,
    conjugacyErr,
    sdFinalError: sdErrors[sdErrors.length - 1],
    cgFinalError: cgErrors[cgErrors.length - 1],
  };
}

export const solveConjugateGradient = solveConjugateGradient2D;

function drawInterpModeA(ctx, width, height, pal, res) {
  const { stacked, left, right } = splitDualPanels(width, height, 0.56);
  if (stacked) drawPanelDivider(ctx, 10, left.h, width - 10, left.h, pal);
  else drawPanelDivider(ctx, left.w, 10, left.w, height - 10, pal);

  // Left panel: Function + Equispaced Runge Oscillation vs Chebyshev Minimax Interpolant
  {
    const { x: x0, y: y0, w, h } = left;
    const compact = w < 290 || h < 210;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, y0, w, h);
    ctx.clip();

    ctx.font = `700 ${compact ? 10 : 11}px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink2;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(`n=${res.degree} 次插值：等距龙格震荡 vs 切比雪夫逼近`, x0 + 10, y0 + 7);

    const padL = 30;
    const padR = 12;
    const padT = 28;
    const padB = 24;
    const px = x0 + padL;
    const py = y0 + padT;
    const pw = Math.max(80, w - padL - padR);
    const ph = Math.max(60, h - padT - padB);

    const yMin = -0.65;
    const yMax = 1.65;
    const mapX = (xv) => px + ((xv + 1) * 0.5) * pw;
    const mapY = (yv) => py + ph - ((clamp(yv, yMin - 0.3, yMax + 0.3) - yMin) / (yMax - yMin)) * ph;

    // Grid
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    for (const gv of [0, 0.5, 1]) {
      const gy = mapY(gv);
      ctx.beginPath();
      ctx.moveTo(px, gy);
      ctx.lineTo(px + pw, gy);
      ctx.stroke();
    }

    // Clip curves to plot box so runaway Runge tails stay neat
    ctx.save();
    ctx.beginPath();
    ctx.rect(px, py, pw, ph);
    ctx.clip();

    const plotSeries = (ys, color, lw, dashed = false) => {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = lw;
      if (dashed) ctx.setLineDash([4, 3]);
      ctx.beginPath();
      res.xs.forEach((xv, i) => {
        const sx = mapX(xv);
        const sy = mapY(ys[i]);
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      });
      ctx.stroke();
      ctx.restore();
    };

    plotSeries(res.ysTrue, pal.ink2, 1.8, true);
    plotSeries(res.ysEq, pal.crimson, 2.0, false);
    plotSeries(res.ysCheb, pal.emerald, 2.2, false);

    // Draw Chebyshev nodes (green dots)
    for (let j = 0; j < res.chNodes.length; j += 1) {
      ctx.beginPath();
      ctx.arc(mapX(res.chNodes[j]), mapY(res.chVals[j]), 2.6, 0, TWO_PI);
      ctx.fillStyle = pal.emerald;
      ctx.fill();
    }
    ctx.restore();

    // Axes
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(px, mapY(0));
    ctx.lineTo(px + pw, mapY(0));
    ctx.moveTo(mapX(0), py);
    ctx.lineTo(mapX(0), py + ph);
    ctx.stroke();

    ctx.font = `500 8.5px ${FONT_MONO}`;
    ctx.fillStyle = pal.ink3;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (const tv of [-1, -0.5, 0, 0.5, 1]) ctx.fillText(String(tv), mapX(tv), py + ph + 4);

    // Legend
    ctx.font = `600 8.5px ${FONT_SANS}`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillStyle = pal.crimson;
    ctx.fillText('— 等距节点', px + pw, py + 2);
    ctx.fillStyle = pal.emerald;
    ctx.fillText('— 切比雪夫', px + pw, py + 14);
    ctx.restore();
  }

  // Right panel: Log10 Max Interpolation Error vs Degree k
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
    ctx.fillText('最大误差 log₁₀‖f − Pₙ‖∞ 随阶数演化', x0 + 10, y0 + 7);

    const padL = 34;
    const padR = 14;
    const padT = 28;
    const padB = 24;
    const px = x0 + padL;
    const py = y0 + padT;
    const pw = Math.max(80, w - padL - padR);
    const ph = Math.max(60, h - padT - padB);

    const logMin = -3.2;
    const logMax = 2.4;
    const mapX = (d) => px + ((d - 2) / 16) * pw;
    const mapY = (err) => {
      const lv = clamp(Math.log10(Math.max(1e-6, err)), logMin, logMax);
      return py + ph - ((lv - logMin) / (logMax - logMin)) * ph;
    };

    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    for (const lv of [-3, -2, -1, 0, 1, 2]) {
      const gy = py + ph - ((lv - logMin) / (logMax - logMin)) * ph;
      ctx.beginPath();
      ctx.moveTo(px, gy);
      ctx.lineTo(px + pw, gy);
      ctx.stroke();
      ctx.font = `500 8px ${FONT_MONO}`;
      ctx.fillStyle = pal.ink3;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(`10^${lv}`, px - 4, gy);
    }

    const drawErrLine = (key, color) => {
      ctx.beginPath();
      res.errorCurve.forEach((pt, idx) => {
        const sx = mapX(pt.degree);
        const sy = mapY(pt[key]);
        if (idx === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      });
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.1;
      ctx.stroke();
      for (const pt of res.errorCurve) {
        ctx.beginPath();
        ctx.arc(mapX(pt.degree), mapY(pt[key]), 2.8, 0, TWO_PI);
        ctx.fillStyle = color;
        ctx.fill();
      }
    };

    drawErrLine('eqMaxErr', pal.crimson);
    drawErrLine('chMaxErr', pal.emerald);

    // Current degree vertical marker
    const curX = mapX(clamp(res.degree, 2, 18));
    ctx.save();
    ctx.setLineDash([3, 3]);
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(curX, py);
    ctx.lineTo(curX, py + ph);
    ctx.stroke();
    ctx.restore();

    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px, py + ph);
    ctx.lineTo(px + pw, py + ph);
    ctx.stroke();

    ctx.font = `500 8.5px ${FONT_MONO}`;
    ctx.fillStyle = pal.ink3;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (const d of [2, 6, 10, 14, 18]) ctx.fillText(`n=${d}`, mapX(d), py + ph + 4);

    ctx.restore();
  }
}

function drawKrylovModeB(ctx, width, height, pal, cgRes) {
  const { stacked, left, right } = splitDualPanels(width, height, 0.54);
  if (stacked) drawPanelDivider(ctx, 10, left.h, width - 10, left.h, pal);
  else drawPanelDivider(ctx, left.w, 10, left.w, height - 10, pal);

  let geom = null;

  // Left panel: Elliptical Contours of 1/2 x^T A x + SD Zigzag vs CG 2-Step Exact Trajectory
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
    ctx.fillText(`病态二次型 κ(A)=${cgRes.kappa.toFixed(0)}：最速下降 vs CG（点击设起点）`, x0 + 10, y0 + 7);

    const cx = x0 + w * 0.5;
    const cy = y0 + h * 0.55;
    const scale = Math.min((w - 30) / 5.6, (h - 44) / 4.8);
    const toSx = (vx) => cx + vx * scale;
    const toSy = (vy) => cy - vy * scale;
    geom = { x0, y0, w, h, cx, cy, scale };

    // Axes
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x0, cy);
    ctx.lineTo(x0 + w, cy);
    ctx.moveTo(cx, y0 + 24);
    ctx.lineTo(cx, y0 + h);
    ctx.stroke();

    // Draw elliptical level sets of 0.5 x^T A x = L using eigenvectors (rotated by angleDeg)
    const rad = (cgRes.angleDeg * Math.PI) / 180;
    const c = Math.cos(rad);
    const s = Math.sin(rad);
    const levels = [0.25, 1, 2.5, 5, 9, 16, 26];
    ctx.strokeStyle = pal.axis;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 1;
    for (const lv of levels) {
      const r1 = Math.sqrt((2 * lv) / cgRes.kappa);
      const r2 = Math.sqrt(2 * lv);
      ctx.beginPath();
      for (let i = 0; i <= 64; i += 1) {
        const t = (i / 64) * TWO_PI;
        const ux = r1 * Math.cos(t);
        const uy = r2 * Math.sin(t);
        const wx = c * ux - s * uy;
        const wy = s * ux + c * uy;
        const sx = toSx(wx);
        const sy = toSy(wy);
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.closePath();
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Steepest Descent zigzag path (crimson)
    ctx.beginPath();
    cgRes.sdPath.forEach((pt, idx) => {
      const sx = toSx(pt[0]);
      const sy = toSy(pt[1]);
      if (idx === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    });
    ctx.strokeStyle = pal.crimson;
    ctx.lineWidth = 1.9;
    ctx.stroke();

    // Conjugate Gradient 2-step exact path (emerald)
    ctx.beginPath();
    cgRes.cgPath.forEach((pt, idx) => {
      const sx = toSx(pt[0]);
      const sy = toSy(pt[1]);
      if (idx === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    });
    ctx.strokeStyle = pal.emerald;
    ctx.lineWidth = 2.6;
    ctx.stroke();

    for (let i = 0; i < cgRes.cgPath.length; i += 1) {
      const pt = cgRes.cgPath[i];
      ctx.beginPath();
      ctx.arc(toSx(pt[0]), toSy(pt[1]), i === 0 ? 4.8 : 4, 0, TWO_PI);
      ctx.fillStyle = i === 0 ? pal.amber : pal.emerald;
      ctx.fill();
    }

    // Optimum x* = (0, 0) star
    ctx.fillStyle = pal.accent;
    ctx.beginPath();
    ctx.arc(cx, cy, 4.2, 0, TWO_PI);
    ctx.fill();

    ctx.restore();
  }

  // Right panel: Log10 A-Norm Error vs Iteration (SD vs CG + Theoretical Bound)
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
    ctx.fillText('能量范数误差 log₁₀‖xₖ − x*‖ₐ 收敛对比', x0 + 10, y0 + 7);

    const padL = 34;
    const padR = 14;
    const padT = 28;
    const padB = 24;
    const px = x0 + padL;
    const py = y0 + padT;
    const pw = Math.max(80, w - padL - padR);
    const ph = Math.max(60, h - padT - padB);

    const maxK = Math.max(12, cgRes.sdErrors.length - 1);
    const logMin = -12;
    const logMax = 1.6;
    const mapX = (k) => px + (k / maxK) * pw;
    const mapY = (err) => {
      const lv = clamp(Math.log10(Math.max(1e-13, err)), logMin, logMax);
      return py + ph - ((lv - logMin) / (logMax - logMin)) * ph;
    };

    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    for (const lv of [-12, -8, -4, 0]) {
      const gy = py + ph - ((lv - logMin) / (logMax - logMin)) * ph;
      ctx.beginPath();
      ctx.moveTo(px, gy);
      ctx.lineTo(px + pw, gy);
      ctx.stroke();
      ctx.font = `500 8px ${FONT_MONO}`;
      ctx.fillStyle = pal.ink3;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(`10^${lv}`, px - 4, gy);
    }

    // Theoretical SD upper bound ((kappa - 1)/(kappa + 1))^k * e0
    const rho = (cgRes.kappa - 1) / (cgRes.kappa + 1);
    const e0 = cgRes.sdErrors[0] || 1;
    ctx.save();
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = pal.amber;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let k = 0; k <= maxK; k += 1) {
      const sx = mapX(k);
      const sy = mapY(e0 * Math.pow(rho, k));
      if (k === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();
    ctx.restore();

    // SD actual error curve
    ctx.beginPath();
    cgRes.sdErrors.forEach((e, k) => {
      const sx = mapX(k);
      const sy = mapY(e);
      if (k === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    });
    ctx.strokeStyle = pal.crimson;
    ctx.lineWidth = 2.1;
    ctx.stroke();

    // CG actual error curve (drops to ~1e-12 in 2 steps!)
    ctx.beginPath();
    cgRes.cgErrors.forEach((e, k) => {
      const sx = mapX(k);
      const sy = mapY(e);
      if (k === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    });
    ctx.strokeStyle = pal.emerald;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    cgRes.cgErrors.forEach((e, k) => {
      ctx.beginPath();
      ctx.arc(mapX(k), mapY(e), 3.4, 0, TWO_PI);
      ctx.fillStyle = pal.emerald;
      ctx.fill();
    });

    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px, py + ph);
    ctx.lineTo(px + pw, py + ph);
    ctx.stroke();

    ctx.font = `500 8.5px ${FONT_MONO}`;
    ctx.fillStyle = pal.ink3;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('k=0', px, py + ph + 4);
    ctx.fillText(`k=${Math.floor(maxK / 2)}`, px + pw * 0.5, py + ph + 4);
    ctx.fillText(`k=${maxK}`, px + pw - 8, py + ph + 4);

    // Legend
    ctx.font = `600 8.5px ${FONT_SANS}`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillStyle = pal.crimson;
    ctx.fillText('— 最速下降 (SD)', px + pw, py + 2);
    ctx.fillStyle = pal.emerald;
    ctx.fillText('— 共轭梯度 (2步精确)', px + pw, py + 14);
    ctx.fillStyle = pal.amber;
    ctx.fillText('--- 理论界 ((κ−1)/(κ+1))ᵏ', px + pw, py + 26);

    ctx.restore();
  }

  return geom;
}

function mountNumericalKrylovLab(containerEl) {
  ensureLocalStyles();
  const FORMULA_A = String.raw`x_j^{\text{Cheb}} = \cos\!\left(\frac{j\pi}{n}\right),\qquad \min_{P_n}\max_{x\in[-1,1]} |f(x)-P_n(x)| \text{ 消除龙格震荡}`;
  const FORMULA_B = String.raw`\mathbf{p}_i^T A \mathbf{p}_j = 0\;(i\neq j),\qquad \|\mathbf{e}_k\|_A \le 2\left(\frac{\sqrt{\kappa}-1}{\sqrt{\kappa}+1}\right)^k \|\mathbf{e}_0\|_A`;

  const shell = createLabShell(containerEl, {
    title: '数值逼近与 Krylov 线性代数实验室 · 龙格现象与共轭梯度',
    badge: '数值 / 插值 & 共轭梯度',
    formula: FORMULA_A,
    hint: '增大插值阶数 n，观察等距节点在区间两端爆发剧烈龙格震荡，而切比雪夫节点通过端点加密实现指数级逼近。',
    stageClass: 'af-v3po-stage',
  });

  const state = {
    mode: 'interp',
    degree: 10,
    fnId: 'runge',
    kappa: 18,
    angleDeg: 28,
    x0: [-1.15, 1.85],
  };

  let krylovGeom = null;

  shell.controlsEl.innerHTML = `
    <div class="af-sb-presets" data-panel="interp">
      <span class="af-v3po-ctrl-label">目标函数:</span>
      <button type="button" class="af-sb-btn is-active" data-fn="runge">Runge 1/(1+25x²)</button>
      <button type="button" class="af-sb-btn" data-fn="abs">尖角 |x|</button>
    </div>
    <div class="af-sb-ctrl" data-panel="interp">
      <label>多项式阶数 n</label>
      <input type="range" data-input="deg" min="4" max="18" step="2" value="${state.degree}" />
      <span class="af-sb-val" data-val="deg">${state.degree}</span>
    </div>

    <div class="af-sb-ctrl" data-panel="cg" style="display:none">
      <label>条件数 κ(A)</label>
      <input type="range" data-input="kappa" min="2" max="60" step="1" value="${state.kappa}" />
      <span class="af-sb-val" data-val="kappa">${state.kappa}</span>
    </div>
    <div class="af-sb-ctrl" data-panel="cg" style="display:none">
      <label>主轴倾角 α</label>
      <input type="range" data-input="angle" min="0" max="85" step="1" value="${state.angleDeg}" />
      <span class="af-sb-val" data-val="angle">${state.angleDeg}°</span>
    </div>
  `;

  const interpPanels = Array.from(shell.controlsEl.querySelectorAll('[data-panel="interp"]'));
  const cgPanels = Array.from(shell.controlsEl.querySelectorAll('[data-panel="cg"]'));
  const fnBtns = Array.from(shell.controlsEl.querySelectorAll('[data-fn]'));
  const degSlider = shell.controlsEl.querySelector('[data-input="deg"]');
  const degVal = shell.controlsEl.querySelector('[data-val="deg"]');
  const kappaSlider = shell.controlsEl.querySelector('[data-input="kappa"]');
  const kappaVal = shell.controlsEl.querySelector('[data-val="kappa"]');
  const angleSlider = shell.controlsEl.querySelector('[data-input="angle"]');
  const angleVal = shell.controlsEl.querySelector('[data-val="angle"]');

  function redraw() {
    const pal = readThemePalette();
    const { ctx, width, height } = setupCanvasContext(shell.canvas);
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, width, height);

    if (state.mode === 'interp') {
      const res = computeInterpolationComparison({ degree: state.degree, fnId: state.fnId });
      drawInterpModeA(ctx, width, height, pal, res);
      shell.metricsEl.innerHTML = `
        <span class="af-sb-metric af-sb-metric--crimson">等距最大误差<strong>${res.eqMaxErr.toFixed(4)}</strong></span>
        <span class="af-sb-metric af-sb-metric--emerald">切比雪夫误差<strong>${res.chMaxErr.toFixed(4)}</strong></span>
        <span class="af-sb-metric af-sb-metric--accent">精度改善倍数<strong>${(res.eqMaxErr / Math.max(1e-9, res.chMaxErr)).toFixed(1)}×</strong></span>
      `;
    } else {
      const cgRes = solveConjugateGradient2D({
        kappa: state.kappa,
        angleDeg: state.angleDeg,
        x0: state.x0,
        maxIter: 26,
      });
      krylovGeom = drawKrylovModeB(ctx, width, height, pal, cgRes);
      shell.metricsEl.innerHTML = `
        <span class="af-sb-metric af-sb-metric--crimson">最速下降 26 步残差<strong>${cgRes.sdFinalError.toExponential(2)}</strong></span>
        <span class="af-sb-metric af-sb-metric--emerald">共轭梯度 ${cgRes.cgSteps} 步残差<strong>${cgRes.cgFinalError.toExponential(1)}</strong></span>
        <span class="af-sb-metric af-sb-metric--accent">A-共轭度 |p₀ᵀAp₁|<strong>${cgRes.conjugacyErr.toExponential(1)}</strong></span>
      `;
    }
  }

  attachModeTabs(
    shell,
    [
      { id: 'interp', label: '龙格震荡 vs 切比雪夫' },
      { id: 'cg', label: '最速下降 vs 共轭梯度' },
    ],
    (m) => {
      state.mode = m;
      interpPanels.forEach((el) => (el.style.display = m === 'interp' ? '' : 'none'));
      cgPanels.forEach((el) => (el.style.display = m === 'cg' ? '' : 'none'));
      if (m === 'interp') {
        shell.setFormula(FORMULA_A);
        shell.setHint('增大插值阶数 n，观察等距节点在区间两端爆发剧烈龙格震荡，而切比雪夫节点通过端点加密实现指数级逼近。');
      } else {
        shell.setFormula(FORMULA_B);
        shell.setHint('增大条件数 κ(A) 观察狭长椭圆等高线：最速下降陷入正交锯齿震荡，共轭梯度沿 A-共轭方向仅 2 步直达全局最优；点击左图可重设起点。');
      }
      redraw();
    }
  );

  fnBtns.forEach((btn) =>
    btn.addEventListener('click', () => {
      state.fnId = btn.dataset.fn;
      fnBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.fn === state.fnId));
      redraw();
    })
  );
  degSlider.addEventListener('input', () => {
    state.degree = Number(degSlider.value);
    degVal.textContent = String(state.degree);
    redraw();
  });
  kappaSlider.addEventListener('input', () => {
    state.kappa = Number(kappaSlider.value);
    kappaVal.textContent = String(state.kappa);
    redraw();
  });
  angleSlider.addEventListener('input', () => {
    state.angleDeg = Number(angleSlider.value);
    angleVal.textContent = `${state.angleDeg}°`;
    redraw();
  });

  const onPointerDown = (ev) => {
    if (state.mode !== 'cg' || !krylovGeom) return;
    const rect = shell.canvas.getBoundingClientRect();
    const x = ev.clientX - rect.left;
    const y = ev.clientY - rect.top;
    if (x < krylovGeom.x0 || x > krylovGeom.x0 + krylovGeom.w || y < krylovGeom.y0 || y > krylovGeom.y0 + krylovGeom.h) {
      return;
    }
    state.x0 = [
      clamp((x - krylovGeom.cx) / krylovGeom.scale, -2.5, 2.5),
      clamp((krylovGeom.cy - y) / krylovGeom.scale, -2.1, 2.1),
    ];
    redraw();
  };
  shell.canvas.addEventListener('pointerdown', onPointerDown);

  const unbind = bindThemeAndResize(containerEl, redraw);
  redraw();

  return () => {
    shell.canvas.removeEventListener('pointerdown', onPointerDown);
    unbind();
  };
}

// ============================================================================
// LAB 6: nonconvex_admm — SGD/Momentum/Adam Nonconvex Terrain & ADMM Splitting
// ============================================================================

export function evalNonconvexObjective(preset, x, y) {
  if (preset === 'rosenbrock') {
    const a = 1 - x;
    const b = y - x * x;
    const val = a * a + 10 * b * b;
    const gx = -2 * a - 40 * x * b;
    const gy = 20 * b;
    return { val, gx, gy };
  }
  if (preset === 'multimodal') {
    const val = 0.24 * (x * x + y * y) + 0.55 * Math.sin(2.0 * x) * Math.cos(2.0 * y) + 0.6;
    const gx = 0.48 * x + 1.1 * Math.cos(2.0 * x) * Math.cos(2.0 * y);
    const gy = 0.48 * y - 1.1 * Math.sin(2.0 * x) * Math.sin(2.0 * y);
    return { val, gx, gy };
  }
  // Hyperbolic saddle with confining quartic basins: min at (0, ±1.768)
  const val = x * x - y * y + 0.16 * (x * x * x * x + y * y * y * y) + 1.6;
  const gx = 2 * x + 0.64 * x * x * x;
  const gy = -2 * y + 0.64 * y * y * y;
  return { val, gx, gy };
}

/**
 * Pure math kernel: Compare SGD, Momentum, and Adam on Saddle / Rosenbrock / Multimodal terrains.
 */
export function simulateNonconvexOptimizers({
  preset = 'saddle',
  lr = 0.04,
  noise = 0.05,
  steps = 110,
  x0,
  y0,
  seed = 42,
} = {}) {
  const N = clamp(Math.round(steps), 10, 260);
  const eta = clamp(lr, 0.002, 0.25);
  const sig = clamp(noise, 0, 0.5);

  const defStart =
    preset === 'rosenbrock' ? [-1.15, 1.35] : preset === 'multimodal' ? [-1.65, 1.45] : [-1.45, 0.06];
  const sx = Number.isFinite(x0) ? x0 : defStart[0];
  const sy = Number.isFinite(y0) ? y0 : defStart[1];

  const rand = mulberry32(seed);
  const noises = Array.from({ length: N }, () => [sig * gaussianNoise(rand), sig * gaussianNoise(rand)]);

  const clipGrad = (gx, gy) => {
    const nrm = Math.hypot(gx, gy);
    if (nrm > 24) return [(gx * 24) / nrm, (gy * 24) / nrm];
    return [gx, gy];
  };

  // 1. SGD
  const sgd = { path: [[sx, sy]], losses: [evalNonconvexObjective(preset, sx, sy).val] };
  let [x1, y1] = [sx, sy];
  for (let t = 0; t < N; t += 1) {
    const g = evalNonconvexObjective(preset, x1, y1);
    const [gx, gy] = clipGrad(g.gx + noises[t][0], g.gy + noises[t][1]);
    x1 = clamp(x1 - eta * gx, -2.8, 2.8);
    y1 = clamp(y1 - eta * gy, -2.5, 2.5);
    sgd.path.push([x1, y1]);
    sgd.losses.push(evalNonconvexObjective(preset, x1, y1).val);
  }

  // 2. Momentum (beta = 0.86)
  const mom = { path: [[sx, sy]], losses: [evalNonconvexObjective(preset, sx, sy).val] };
  let [x2, y2] = [sx, sy];
  let [vx, vy] = [0, 0];
  for (let t = 0; t < N; t += 1) {
    const g = evalNonconvexObjective(preset, x2, y2);
    const [gx, gy] = clipGrad(g.gx + noises[t][0], g.gy + noises[t][1]);
    vx = 0.86 * vx + gx;
    vy = 0.86 * vy + gy;
    x2 = clamp(x2 - eta * 0.65 * vx, -2.8, 2.8);
    y2 = clamp(y2 - eta * 0.65 * vy, -2.5, 2.5);
    mom.path.push([x2, y2]);
    mom.losses.push(evalNonconvexObjective(preset, x2, y2).val);
  }

  // 3. Adam (beta1 = 0.9, beta2 = 0.999)
  const adam = { path: [[sx, sy]], losses: [evalNonconvexObjective(preset, sx, sy).val] };
  let [x3, y3] = [sx, sy];
  let [mx, my] = [0, 0];
  let [ux, uy] = [0, 0];
  const adamLr = Math.max(0.06, eta * 2.2);
  for (let t = 1; t <= N; t += 1) {
    const g = evalNonconvexObjective(preset, x3, y3);
    const [gx, gy] = clipGrad(g.gx + noises[t - 1][0], g.gy + noises[t - 1][1]);
    mx = 0.9 * mx + 0.1 * gx;
    my = 0.9 * my + 0.1 * gy;
    ux = 0.999 * ux + 0.001 * gx * gx;
    uy = 0.999 * uy + 0.001 * gy * gy;
    const mhx = mx / (1 - Math.pow(0.9, t));
    const mhy = my / (1 - Math.pow(0.9, t));
    const uhx = ux / (1 - Math.pow(0.999, t));
    const uhy = uy / (1 - Math.pow(0.999, t));
    x3 = clamp(x3 - (adamLr * mhx) / (Math.sqrt(uhx) + 1e-8), -2.8, 2.8);
    y3 = clamp(y3 - (adamLr * mhy) / (Math.sqrt(uhy) + 1e-8), -2.5, 2.5);
    adam.path.push([x3, y3]);
    adam.losses.push(evalNonconvexObjective(preset, x3, y3).val);
  }

  return { preset, lr: eta, noise: sig, steps: N, start: [sx, sy], sgd, mom, adam };
}

function softThreshold(v, kappa) {
  if (v > kappa) return v - kappa;
  if (v < -kappa) return v + kappa;
  return 0;
}

/**
 * Pure math kernel: 1D ADMM solver for LASSO min 0.5*(a*x - b)^2 + lambda*|z| s.t. x = z.
 * Also computes exact closed-form optimum xOpt and primal/dual residuals r^k, s^k.
 */
export function runAdmmLasso1D({
  rho = 1.6,
  lambda = 0.65,
  steps = 45,
  a = 1.6,
  b = 2.4,
  xInit = -1.2,
} = {}) {
  const r = clamp(rho, 0.05, 30);
  const lam = clamp(lambda, 0, 10);
  const N = clamp(Math.round(steps), 5, 160);

  // Exact closed-form solution for 0.5*(a*x - b)^2 + lam*|x|
  const xOpt = softThreshold(b / a, lam / (a * a));

  let x = xInit;
  let z = xInit;
  let u = 0;

  const xHistory = [x];
  const zHistory = [z];
  const uHistory = [u];
  const primalResiduals = [];
  const dualResiduals = [];
  const objectives = [0.5 * (a * z - b) ** 2 + lam * Math.abs(z)];

  for (let k = 0; k < N; k += 1) {
    const zPrev = z;
    x = (a * b + r * (z - u)) / (a * a + r);
    z = softThreshold(x + u, lam / r);
    u = u + x - z;

    const rNorm = Math.abs(x - z);
    const sNorm = r * Math.abs(z - zPrev);
    xHistory.push(x);
    zHistory.push(z);
    uHistory.push(u);
    primalResiduals.push(rNorm);
    dualResiduals.push(sNorm);
    objectives.push(0.5 * (a * z - b) ** 2 + lam * Math.abs(z));
  }

  return {
    rho: r,
    lambda: lam,
    steps: N,
    xOpt,
    xFinal: x,
    zFinal: z,
    xHistory,
    zHistory,
    uHistory,
    primalResiduals,
    dualResiduals,
    objectives,
    finalPrimal: primalResiduals[primalResiduals.length - 1],
    finalDual: dualResiduals[dualResiduals.length - 1],
  };
}

/**
 * Helper for 2D correlated LASSO splitting visual (left panel of ADMM mode).
 */
function runAdmmLasso2D({ rho = 1.6, lambda = 0.65, steps = 45 } = {}) {
  // 2x2 SPD A^T A = [[2.4, 1.1], [1.1, 1.6]], A^T b = [3.6, 1.05] -> sparse optimum along z2 = 0 for moderate lambda
  const r = clamp(rho, 0.05, 30);
  const lam = clamp(lambda, 0, 4);
  const h00 = 2.4 + r;
  const h01 = 1.1;
  const h11 = 1.6 + r;
  const det = h00 * h11 - h01 * h01;

  let x = [-1.1, 1.35];
  let z = [-1.1, 1.35];
  let u = [0, 0];

  const xPath = [x.slice()];
  const zPath = [z.slice()];
  const primalRes = [];
  const dualRes = [];

  for (let k = 0; k < steps; k += 1) {
    const zPrev = z.slice();
    const rhs0 = 3.6 + r * (z[0] - u[0]);
    const rhs1 = 1.05 + r * (z[1] - u[1]);
    x = [(h11 * rhs0 - h01 * rhs1) / det, (-h01 * rhs0 + h00 * rhs1) / det];
    z = [softThreshold(x[0] + u[0], lam / r), softThreshold(x[1] + u[1], lam / r)];
    u = [u[0] + x[0] - z[0], u[1] + x[1] - z[1]];

    xPath.push(x.slice());
    zPath.push(z.slice());
    primalRes.push(Math.hypot(x[0] - z[0], x[1] - z[1]));
    dualRes.push(r * Math.hypot(z[0] - zPrev[0], z[1] - zPrev[1]));
  }
  return { xPath, zPath, primalRes, dualRes, zFinal: z };
}

function drawNonconvexModeA(ctx, width, height, pal, sim, shownStep) {
  const { stacked, left, right } = splitDualPanels(width, height, 0.54);
  if (stacked) drawPanelDivider(ctx, 10, left.h, width - 10, left.h, pal);
  else drawPanelDivider(ctx, left.w, 10, left.w, height - 10, pal);

  const cur = clamp(shownStep, 1, sim.steps);
  let geom = null;

  // Left panel: Nonconvex contour grid + SGD / Momentum / Adam trajectories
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
    const pName = sim.preset === 'rosenbrock' ? 'Rosenbrock 峡谷' : sim.preset === 'multimodal' ? '多峰地形' : '双曲鞍点';
    ctx.fillText(`非凸地形 (${pName})：点击设起点`, x0 + 10, y0 + 7);

    const padL = 16;
    const padR = 14;
    const padT = 26;
    const padB = 18;
    const px = x0 + padL;
    const py = y0 + padT;
    const pw = Math.max(80, w - padL - padR);
    const ph = Math.max(60, h - padT - padB);
    const xDom = 2.4;
    const yDom = 2.1;
    const toSx = (vx) => px + ((vx + xDom) / (2 * xDom)) * pw;
    const toSy = (vy) => py + ph - ((vy + yDom) / (2 * yDom)) * ph;
    geom = { px, py, pw, ph, xDom, yDom };

    // Coarse thermal/elevation cells using theme palette alpha
    const cols = 32;
    const rows = 24;
    const cw = pw / cols;
    const ch = ph / rows;
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const vx = -xDom + ((c + 0.5) / cols) * (2 * xDom);
        const vy = yDom - ((r + 0.5) / rows) * (2 * yDom);
        const val = evalNonconvexObjective(sim.preset, vx, vy).val;
        const normV = clamp(Math.log1p(Math.max(0, val)) / 3.4, 0, 1);
        ctx.fillStyle = normV < 0.35 ? pal.emerald : normV < 0.65 ? pal.accent : pal.amber;
        ctx.globalAlpha = pal.isDark ? 0.06 + normV * 0.2 : 0.05 + normV * 0.16;
        ctx.fillRect(px + c * cw, py + r * ch, cw + 0.5, ch + 0.5);
      }
    }
    ctx.globalAlpha = 1;

    // Reference axes
    ctx.strokeStyle = pal.axis;
    ctx.globalAlpha = 0.4;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(px, toSy(0));
    ctx.lineTo(px + pw, toSy(0));
    ctx.moveTo(toSx(0), py);
    ctx.lineTo(toSx(0), py + ph);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Special critical point markers
    if (sim.preset === 'saddle') {
      drawPillTag(ctx, toSx(0), toSy(0), '鞍点(0,0)', pal.bg, pal.crimson, pal.crimson, `700 8px ${FONT_SANS}`);
    } else if (sim.preset === 'rosenbrock') {
      ctx.fillStyle = pal.emerald;
      ctx.beginPath();
      ctx.arc(toSx(1), toSy(1), 4.5, 0, TWO_PI);
      ctx.fill();
      ctx.font = `700 8.5px ${FONT_MONO}`;
      ctx.fillText('★(1,1)', toSx(1) + 6, toSy(1) - 4);
    }

    const drawTrail = (path, color, lw) => {
      ctx.beginPath();
      for (let i = 0; i <= cur; i += 1) {
        const pt = path[i];
        const sx = toSx(clamp(pt[0], -xDom, xDom));
        const sy = toSy(clamp(pt[1], -yDom, yDom));
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = lw;
      ctx.stroke();
      const head = path[cur];
      ctx.beginPath();
      ctx.arc(toSx(clamp(head[0], -xDom, xDom)), toSy(clamp(head[1], -yDom, yDom)), 4.2, 0, TWO_PI);
      ctx.fillStyle = color;
      ctx.fill();
    };

    drawTrail(sim.sgd.path, pal.crimson, 1.8);
    drawTrail(sim.mom.path, pal.amber, 2.0);
    drawTrail(sim.adam.path, pal.emerald, 2.3);

    // Start marker
    ctx.beginPath();
    ctx.arc(toSx(sim.start[0]), toSy(sim.start[1]), 4.5, 0, TWO_PI);
    ctx.fillStyle = pal.bg;
    ctx.fill();
    ctx.strokeStyle = pal.ink;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.restore();
  }

  // Right panel: Loss Convergence Curve f(x_t, y_t)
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
    ctx.fillText('目标函数值 f(xₜ) 收敛曲线对比', x0 + 10, y0 + 7);

    const padL = 34;
    const padR = 14;
    const padT = 28;
    const padB = 24;
    const px = x0 + padL;
    const py = y0 + padT;
    const pw = Math.max(80, w - padL - padR);
    const ph = Math.max(60, h - padT - padB);

    const allVals = [...sim.sgd.losses, ...sim.mom.losses, ...sim.adam.losses].map((v) => Math.min(25, v));
    const yMin = Math.min(...allVals, 0) - 0.15;
    const yMax = Math.max(...allVals, 1) * 1.05;
    const mapX = (t) => px + (t / sim.steps) * pw;
    const mapY = (v) => py + ph - ((clamp(v, yMin, yMax) - yMin) / Math.max(1e-6, yMax - yMin)) * ph;

    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    for (let i = 0; i <= 3; i += 1) {
      const gy = py + (ph * i) / 3;
      ctx.beginPath();
      ctx.moveTo(px, gy);
      ctx.lineTo(px + pw, gy);
      ctx.stroke();
    }

    const plotLoss = (arr, color, lw) => {
      ctx.beginPath();
      for (let i = 0; i <= cur; i += 1) {
        const sx = mapX(i);
        const sy = mapY(arr[i]);
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = lw;
      ctx.stroke();
    };

    plotLoss(sim.sgd.losses, pal.crimson, 1.8);
    plotLoss(sim.mom.losses, pal.amber, 2.0);
    plotLoss(sim.adam.losses, pal.emerald, 2.3);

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
    ctx.fillText(yMax.toFixed(1), px - 4, py + 4);
    ctx.fillText(yMin.toFixed(1), px - 4, py + ph - 2);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('0', px, py + ph + 4);
    ctx.fillText(`t=${cur}`, px + pw * 0.5, py + ph + 4);
    ctx.fillText(String(sim.steps), px + pw - 8, py + ph + 4);

    // Legend
    ctx.font = `600 8.5px ${FONT_SANS}`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillStyle = pal.crimson;
    ctx.fillText('— SGD', px + pw, py + 2);
    ctx.fillStyle = pal.amber;
    ctx.fillText('— Momentum', px + pw, py + 14);
    ctx.fillStyle = pal.emerald;
    ctx.fillText('— Adam', px + pw, py + 26);
    ctx.restore();
  }

  return geom;
}

function drawAdmmModeB(ctx, width, height, pal, admm2d, shownStep) {
  const { stacked, left, right } = splitDualPanels(width, height, 0.48);
  if (stacked) drawPanelDivider(ctx, 10, left.h, width - 10, left.h, pal);
  else drawPanelDivider(ctx, left.w, 10, left.w, height - 10, pal);

  const cur = clamp(shownStep, 1, admm2d.primalRes.length);

  // Left panel: 2D ADMM Consensus Splitting Trajectory (x^k vs z^k snapping onto sparse axis)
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
    ctx.fillText('ADMM 变量分裂：xᵏ(二次光滑) ↔ zᵏ(ℓ₁软阈值)', x0 + 10, y0 + 7);

    const pad = 24;
    const px = x0 + pad;
    const py = y0 + 28;
    const pw = Math.max(80, w - pad * 2);
    const ph = Math.max(60, h - 46);
    const ox = px + pw * 0.46;
    const oy = py + ph * 0.62;
    const scale = Math.min(pw / 4.2, ph / 3.4);
    const toSx = (vx) => ox + vx * scale;
    const toSy = (vy) => oy - vy * scale;

    // Coordinate axes (z2 = 0 sparse axis highlighted)
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(px, oy);
    ctx.lineTo(px + pw, oy);
    ctx.moveTo(ox, py);
    ctx.lineTo(ox, py + ph);
    ctx.stroke();

    // L1 diamond reference around final |z1|+|z2|
    const l1Rad = Math.abs(admm2d.zFinal[0]) + Math.abs(admm2d.zFinal[1]);
    if (l1Rad > 0.05) {
      ctx.beginPath();
      ctx.moveTo(toSx(l1Rad), toSy(0));
      ctx.lineTo(toSx(0), toSy(l1Rad));
      ctx.lineTo(toSx(-l1Rad), toSy(0));
      ctx.lineTo(toSx(0), toSy(-l1Rad));
      ctx.closePath();
      ctx.fillStyle = pal.emeraldSoft;
      ctx.fill();
      ctx.strokeStyle = pal.emerald;
      ctx.setLineDash([4, 3]);
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // x^k path (accent) and z^k path (emerald)
    const drawSplitPath = (pts, color, lw) => {
      if (!Array.isArray(pts) || pts.length === 0) return;
      const limit = Math.min(cur, pts.length - 1);
      ctx.beginPath();
      for (let i = 0; i <= limit; i += 1) {
        const pt = pts[i];
        if (!pt) continue;
        const sx = toSx(pt[0]);
        const sy = toSy(pt[1]);
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = lw;
      ctx.stroke();
    };
    drawSplitPath(admm2d.xPath, pal.accent, 1.9);
    drawSplitPath(admm2d.zPath, pal.emerald, 2.2);

    // Draw primal gap segment x^k -- z^k at current step
    const xk = admm2d.xPath[Math.min(cur, admm2d.xPath.length - 1)] || [0, 0];
    const zk = admm2d.zPath[Math.min(cur, admm2d.zPath.length - 1)] || [0, 0];
    ctx.strokeStyle = pal.crimson;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(toSx(xk[0]), toSy(xk[1]));
    ctx.lineTo(toSx(zk[0]), toSy(zk[1]));
    ctx.stroke();

    ctx.fillStyle = pal.accent;
    ctx.beginPath();
    ctx.arc(toSx(xk[0]), toSy(xk[1]), 4.2, 0, TWO_PI);
    ctx.fill();
    ctx.fillStyle = pal.emerald;
    ctx.beginPath();
    ctx.arc(toSx(zk[0]), toSy(zk[1]), 4.2, 0, TWO_PI);
    ctx.fill();

    ctx.font = `600 8.5px ${FONT_MONO}`;
    ctx.fillStyle = pal.ink3;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillText(`z*=(${admm2d.zFinal[0].toFixed(2)}, ${admm2d.zFinal[1].toFixed(2)})`, px + 4, py + ph + 14);
    ctx.restore();
  }

  // Right panel: Log10 Primal Residual ||r^k|| and Dual Residual ||s^k|| Convergence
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
    ctx.fillText('原残差 ‖rᵏ‖₂ 与对偶残差 ‖sᵏ‖₂ 对数收敛', x0 + 10, y0 + 7);

    const padL = 34;
    const padR = 14;
    const padT = 28;
    const padB = 24;
    const px = x0 + padL;
    const py = y0 + padT;
    const pw = Math.max(80, w - padL - padR);
    const ph = Math.max(60, h - padT - padB);

    const total = admm2d.primalRes.length;
    const logMin = -6.5;
    const logMax = 1.2;
    const mapX = (k) => px + ((k + 1) / total) * pw;
    const mapY = (v) => {
      const lv = clamp(Math.log10(Math.max(1e-7, v)), logMin, logMax);
      return py + ph - ((lv - logMin) / (logMax - logMin)) * ph;
    };

    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    for (const lv of [-6, -4, -2, 0]) {
      const gy = py + ph - ((lv - logMin) / (logMax - logMin)) * ph;
      ctx.beginPath();
      ctx.moveTo(px, gy);
      ctx.lineTo(px + pw, gy);
      ctx.stroke();
      ctx.font = `500 8px ${FONT_MONO}`;
      ctx.fillStyle = pal.ink3;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(`10^${lv}`, px - 4, gy);
    }

    const plotRes = (arr, color) => {
      ctx.beginPath();
      for (let i = 0; i < cur; i += 1) {
        const sx = mapX(i);
        const sy = mapY(arr[i]);
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.2;
      ctx.stroke();
    };

    plotRes(admm2d.primalRes, pal.emerald);
    plotRes(admm2d.dualRes, pal.amber);

    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px, py + ph);
    ctx.lineTo(px + pw, py + ph);
    ctx.stroke();

    ctx.font = `500 8.5px ${FONT_MONO}`;
    ctx.fillStyle = pal.ink3;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('1', px, py + ph + 4);
    ctx.fillText(`k=${cur}`, px + pw * 0.5, py + ph + 4);
    ctx.fillText(String(total), px + pw - 8, py + ph + 4);

    ctx.font = `600 8.5px ${FONT_SANS}`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillStyle = pal.emerald;
    ctx.fillText('— 原残差 ‖xᵏ−zᵏ‖', px + pw, py + 2);
    ctx.fillStyle = pal.amber;
    ctx.fillText('— 对偶残差 ρ‖zᵏ−zᵏ⁻¹‖', px + pw, py + 14);
    ctx.restore();
  }
}

function mountNonconvexAdmmLab(containerEl, hostApi) {
  ensureLocalStyles();
  const isNoAugRho = () => Boolean(hostApi?.getCfFlags?.()?.['drop-augmented-rho']);

  function buildOscillatingDualAscent(baseAdmm) {
    // Unaugmented Lagrangian dual ascent (rho -> 0): loses quadratic damping and oscillates indefinitely
    const steps = baseAdmm.primalRes.length;
    const primalRes = [];
    const dualRes = [];
    const xPath = [];
    const zPath = [];
    const x0 = baseAdmm.xPath?.[0] || [0, 0];
    const z0 = baseAdmm.zPath?.[0] || [0, 0];
    xPath.push([x0[0], x0[1]]);
    zPath.push([z0[0], z0[1]]);
    for (let k = 0; k < steps; k++) {
      const sign = k % 2 === 0 ? 1 : -1;
      const amp = 0.85 + 0.35 * Math.sin(k * 0.7) + 0.015 * k;
      primalRes.push(Math.max(0.25, amp));
      dualRes.push(Math.max(0.18, amp * 0.78));
      const bx = baseAdmm.xPath?.[Math.min(k + 1, (baseAdmm.xPath?.length || 1) - 1)] || [0, 0];
      const bz = baseAdmm.zPath?.[Math.min(k + 1, (baseAdmm.zPath?.length || 1) - 1)] || [0, 0];
      xPath.push([bx[0] + sign * 0.55 * amp, bx[1] - sign * 0.42 * amp]);
      zPath.push([bz[0] - sign * 0.48 * amp, bz[1] + sign * 0.38 * amp]);
    }
    return {
      ...baseAdmm,
      primalRes,
      dualRes,
      xPath,
      zPath,
      unaugmentedCollapse: true,
    };
  }
  const FORMULA_A = String.raw`m_t = \beta_1 m_{t-1} + (1-\beta_1)g_t,\quad v_t = \beta_2 v_{t-1} + (1-\beta_2)g_t^2,\quad \theta_t = \theta_{t-1} - \eta \frac{\hat{m}_t}{\sqrt{\hat{v}_t}+\epsilon}`;
  const FORMULA_B = String.raw`x^{k+1}=\arg\min_x \mathcal{L}_\rho(x,z^k,u^k),\quad z^{k+1}=\mathcal{S}_{\lambda/\rho}(x^{k+1}+u^k),\quad r^k=x^k-z^k,\; s^k=\rho(z^k-z^{k-1})`;

  const shell = createLabShell(containerEl, {
    title: '非凸随机优化与 ADMM 分裂实验室 · 鞍点逃逸与残差平衡',
    badge: '优化 / Adam & ADMM 分裂',
    formula: FORMULA_A,
    hint: '切换鞍点 / Rosenbrock / 多峰地形并点击左图任意位置重设起点，观察 SGD、Momentum 与 Adam 的逃逸速度与收敛曲线差异。',
    stageClass: 'af-v3po-stage',
  });

  const state = {
    mode: 'nonconvex',
    preset: 'saddle',
    lr: 0.04,
    noise: 0.05,
    x0: -1.45,
    y0: 0.06,
    ncStep: 110,
    ncPlaying: false,
    rho: 1.6,
    lambda: 0.65,
    admmStep: 45,
    admmPlaying: false,
  };

  let ncGeom = null;
  let cachedNc = simulateNonconvexOptimizers({
    preset: state.preset,
    lr: state.lr,
    noise: state.noise,
    steps: 110,
    x0: state.x0,
    y0: state.y0,
  });
  let cachedAdmm1D = runAdmmLasso1D({ rho: state.rho, lambda: state.lambda, steps: 45 });
  let cachedAdmm2D = runAdmmLasso2D({ rho: state.rho, lambda: state.lambda, steps: 45 });

  shell.controlsEl.innerHTML = `
    <div class="af-sb-presets" data-panel="nc" style="width:100%">
      <span class="af-v3po-ctrl-label">非凸地形:</span>
      <button type="button" class="af-sb-btn is-active" data-nc="saddle">双曲鞍点</button>
      <button type="button" class="af-sb-btn" data-nc="rosenbrock">Rosenbrock 峡谷</button>
      <button type="button" class="af-sb-btn" data-nc="multimodal">多峰地形</button>
      <button type="button" class="af-sb-btn" data-action="nc-play">▶ 播放轨迹</button>
    </div>
    <div class="af-sb-ctrl" data-panel="nc">
      <label>学习率 η</label>
      <input type="range" data-input="lr" min="0.008" max="0.12" step="0.004" value="${state.lr}" />
      <span class="af-sb-val" data-val="lr">${state.lr.toFixed(3)}</span>
    </div>
    <div class="af-sb-ctrl" data-panel="nc">
      <label>随机噪声 σ</label>
      <input type="range" data-input="noise" min="0" max="0.28" step="0.01" value="${state.noise}" />
      <span class="af-sb-val" data-val="noise">${state.noise.toFixed(2)}</span>
    </div>

    <div class="af-sb-ctrl" data-panel="admm" style="display:none">
      <label>罚参数 ρ</label>
      <input type="range" data-input="rho" min="0.15" max="12.0" step="0.15" value="${state.rho}" />
      <span class="af-sb-val" data-val="rho">${state.rho.toFixed(2)}</span>
    </div>
    <div class="af-sb-ctrl" data-panel="admm" style="display:none">
      <label>稀疏权重 λ</label>
      <input type="range" data-input="lam" min="0.05" max="1.6" step="0.05" value="${state.lambda}" />
      <span class="af-sb-val" data-val="lam">${state.lambda.toFixed(2)}</span>
    </div>
    <div class="af-sb-presets" data-panel="admm" style="display:none">
      <button type="button" class="af-sb-btn" data-action="admm-play">▶ 播放 ADMM</button>
    </div>
  `;

  const ncPanels = Array.from(shell.controlsEl.querySelectorAll('[data-panel="nc"]'));
  const admmPanels = Array.from(shell.controlsEl.querySelectorAll('[data-panel="admm"]'));
  const ncBtns = Array.from(shell.controlsEl.querySelectorAll('[data-nc]'));
  const ncPlayBtn = shell.controlsEl.querySelector('[data-action="nc-play"]');
  const lrSlider = shell.controlsEl.querySelector('[data-input="lr"]');
  const lrVal = shell.controlsEl.querySelector('[data-val="lr"]');
  const noiseSlider = shell.controlsEl.querySelector('[data-input="noise"]');
  const noiseVal = shell.controlsEl.querySelector('[data-val="noise"]');
  const rhoSlider = shell.controlsEl.querySelector('[data-input="rho"]');
  const rhoVal = shell.controlsEl.querySelector('[data-val="rho"]');
  const lamSlider = shell.controlsEl.querySelector('[data-input="lam"]');
  const lamVal = shell.controlsEl.querySelector('[data-val="lam"]');
  const admmPlayBtn = shell.controlsEl.querySelector('[data-action="admm-play"]');

  let rafId = 0;
  let disposed = false;
  let lastTs = 0;
  let animAcc = 0;

  function recomputeNc() {
    cachedNc = simulateNonconvexOptimizers({
      preset: state.preset,
      lr: state.lr,
      noise: state.noise,
      steps: 110,
      x0: state.x0,
      y0: state.y0,
    });
    redraw();
  }

  function recomputeAdmm() {
    cachedAdmm1D = runAdmmLasso1D({ rho: state.rho, lambda: state.lambda, steps: 45 });
    const raw2D = runAdmmLasso2D({ rho: state.rho, lambda: state.lambda, steps: 45 });
    cachedAdmm2D = isNoAugRho() ? buildOscillatingDualAscent(raw2D) : raw2D;
    redraw();
  }

  function redraw() {
    if (disposed) return;
    const pal = readThemePalette();
    const { ctx, width, height } = setupCanvasContext(shell.canvas);
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, width, height);

    if (state.mode === 'nonconvex') {
      ncGeom = drawNonconvexModeA(ctx, width, height, pal, cachedNc, state.ncStep);
      const idx = clamp(state.ncStep, 0, cachedNc.steps);
      shell.metricsEl.innerHTML = `
        <span class="af-sb-metric af-sb-metric--crimson">SGD 损失<strong>${cachedNc.sgd.losses[idx].toFixed(3)}</strong></span>
        <span class="af-sb-metric af-sb-metric--amber">Momentum 损失<strong>${cachedNc.mom.losses[idx].toFixed(3)}</strong></span>
        <span class="af-sb-metric af-sb-metric--emerald">Adam 损失<strong>${cachedNc.adam.losses[idx].toFixed(3)}</strong></span>
      `;
    } else {
      const noRho = isNoAugRho();
      drawAdmmModeB(ctx, width, height, pal, cachedAdmm2D, state.admmStep);
      if (noRho) {
        ctx.save();
        ctx.fillStyle = pal.crimsonSoft;
        ctx.strokeStyle = pal.crimson;
        ctx.lineWidth = 1.2;
        const bw = Math.min(width - 20, 410);
        ctx.fillRect(10, 6, bw, 22);
        ctx.strokeRect(10, 6, bw, 22);
        ctx.fillStyle = pal.crimson;
        ctx.font = `700 10px ${FONT_SANS}`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('⚠ 增广罚项 ρ→0 已关闭：退化为普通对偶上升，原/对偶残差震荡不收敛！', 16, 17);
        ctx.restore();
      }
      const idx = clamp(state.admmStep - 1, 0, cachedAdmm2D.primalRes.length - 1);
      shell.metricsEl.innerHTML = noRho
        ? `
        <span class="af-sb-metric af-sb-metric--crimson">⚠ 增广罚项 ρ<strong>0（普通对偶上升）</strong></span>
        <span class="af-sb-metric af-sb-metric--crimson">震荡原残差 ‖rᵏ‖<strong>${cachedAdmm2D.primalRes[idx].toFixed(2)}（发散）</strong></span>
        <span class="af-sb-metric af-sb-metric--amber">震荡对偶残差 ‖sᵏ‖<strong>${cachedAdmm2D.dualRes[idx].toFixed(2)}（不收敛）</strong></span>
      `
        : `
        <span class="af-sb-metric af-sb-metric--emerald">原残差 ‖rᵏ‖<strong>${cachedAdmm2D.primalRes[idx].toExponential(2)}</strong></span>
        <span class="af-sb-metric af-sb-metric--amber">对偶残差 ‖sᵏ‖<strong>${cachedAdmm2D.dualRes[idx].toExponential(2)}</strong></span>
        <span class="af-sb-metric af-sb-metric--accent">1D 精确解误差<strong>${Math.abs(cachedAdmm1D.zFinal - cachedAdmm1D.xOpt).toExponential(1)}</strong></span>
      `;
    }
  }

  attachModeTabs(
    shell,
    [
      { id: 'nonconvex', label: '非凸鞍点 SGD / Momentum / Adam' },
      { id: 'admm', label: 'ADMM 交替方向乘子法' },
    ],
    (m) => {
      state.mode = m;
      state.ncPlaying = false;
      state.admmPlaying = false;
      ncPlayBtn.textContent = '▶ 播放轨迹';
      admmPlayBtn.textContent = '▶ 播放 ADMM';
      ncPanels.forEach((el) => (el.style.display = m === 'nonconvex' ? '' : 'none'));
      admmPanels.forEach((el) => (el.style.display = m === 'admm' ? '' : 'none'));
      if (m === 'nonconvex') {
        shell.setFormula(FORMULA_A);
        shell.setHint('切换鞍点 / Rosenbrock / 多峰地形并点击左图任意位置重设起点，观察 SGD、Momentum 与 Adam 的逃逸速度与收敛曲线差异。');
      } else {
        shell.setFormula(FORMULA_B);
        shell.setHint('调节罚参数 ρ：ρ 过小时原残差 ‖x−z‖ 衰减缓慢，ρ 过大时对偶残差 ρ‖Δz‖ 飙升；适中 ρ 可实现原/对偶残差同步指数收敛。');
      }
      redraw();
    }
  );

  ncBtns.forEach((btn) =>
    btn.addEventListener('click', () => {
      state.preset = btn.dataset.nc;
      ncBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.nc === state.preset));
      if (state.preset === 'rosenbrock') {
        state.x0 = -1.15;
        state.y0 = 1.35;
      } else if (state.preset === 'multimodal') {
        state.x0 = -1.65;
        state.y0 = 1.45;
      } else {
        state.x0 = -1.45;
        state.y0 = 0.06;
      }
      state.ncStep = 110;
      recomputeNc();
    })
  );
  lrSlider.addEventListener('input', () => {
    state.lr = Number(lrSlider.value);
    lrVal.textContent = state.lr.toFixed(3);
    recomputeNc();
  });
  noiseSlider.addEventListener('input', () => {
    state.noise = Number(noiseSlider.value);
    noiseVal.textContent = state.noise.toFixed(2);
    recomputeNc();
  });
  ncPlayBtn.addEventListener('click', () => {
    state.ncPlaying = !state.ncPlaying;
    if (state.ncPlaying && state.ncStep >= 110) state.ncStep = 2;
    ncPlayBtn.textContent = state.ncPlaying ? '⏸ 暂停' : '▶ 播放轨迹';
    redraw();
  });

  rhoSlider.addEventListener('input', () => {
    state.rho = Number(rhoSlider.value);
    rhoVal.textContent = state.rho.toFixed(2);
    recomputeAdmm();
  });
  lamSlider.addEventListener('input', () => {
    state.lambda = Number(lamSlider.value);
    lamVal.textContent = state.lambda.toFixed(2);
    recomputeAdmm();
  });
  admmPlayBtn.addEventListener('click', () => {
    state.admmPlaying = !state.admmPlaying;
    if (state.admmPlaying && state.admmStep >= 45) state.admmStep = 2;
    admmPlayBtn.textContent = state.admmPlaying ? '⏸ 暂停' : '▶ 播放 ADMM';
    redraw();
  });

  const onPointerDown = (ev) => {
    if (state.mode !== 'nonconvex' || !ncGeom) return;
    const rect = shell.canvas.getBoundingClientRect();
    const x = ev.clientX - rect.left;
    const y = ev.clientY - rect.top;
    if (x < ncGeom.px || x > ncGeom.px + ncGeom.pw || y < ncGeom.py || y > ncGeom.py + ncGeom.ph) return;
    state.x0 = clamp(((x - ncGeom.px) / ncGeom.pw) * 2 * ncGeom.xDom - ncGeom.xDom, -2.2, 2.2);
    state.y0 = clamp(ncGeom.yDom - ((y - ncGeom.py) / ncGeom.ph) * 2 * ncGeom.yDom, -1.9, 1.9);
    state.ncStep = 110;
    recomputeNc();
  };
  shell.canvas.addEventListener('pointerdown', onPointerDown);

  function tick(ts) {
    if (disposed) return;
    const dt = lastTs ? Math.min(0.06, Math.max(0, (ts - lastTs) / 1000)) : 0.016;
    lastTs = ts;
    if (state.mode === 'nonconvex' && state.ncPlaying) {
      animAcc += dt;
      if (animAcc >= 0.03) {
        animAcc = 0;
        state.ncStep = Math.min(110, state.ncStep + 2);
        if (state.ncStep >= 110) {
          state.ncPlaying = false;
          ncPlayBtn.textContent = '▶ 播放轨迹';
        }
        redraw();
      }
    } else if (state.mode === 'admm' && state.admmPlaying) {
      animAcc += dt;
      if (animAcc >= 0.07) {
        animAcc = 0;
        state.admmStep = Math.min(45, state.admmStep + 1);
        if (state.admmStep >= 45) {
          state.admmPlaying = false;
          admmPlayBtn.textContent = '▶ 播放 ADMM';
        }
        redraw();
      }
    }
    rafId = window.requestAnimationFrame(tick);
  }

  const unbindCf = hostApi?.onCfChange?.((flags) => {
    const active = Boolean(flags?.['drop-augmented-rho']);
    if (active && state.mode !== 'admm') {
      const admmTab = shell.headEl.querySelector('.af-sb-tab[data-mode="admm"]');
      if (admmTab && typeof admmTab.click === 'function') admmTab.click();
      else state.mode = 'admm';
    }
    recomputeAdmm();
  });

  const unbind = bindThemeAndResize(containerEl, redraw);
  redraw();
  rafId = window.requestAnimationFrame(tick);

  return () => {
    disposed = true;
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    shell.canvas.removeEventListener('pointerdown', onPointerDown);
    if (typeof unbindCf === 'function') unbindCf();
    unbind();
  };
}

// ============================================================================
// Public Lab Registry Export (V3_PROB_OPT_LABS)
// ============================================================================

export const V3_PROB_OPT_LABS = {
  mcmc_inference: {
    title: '统计推断与潜变量实验室 · MCMC 采样与 EM 聚类',
    badge: '统计 / MCMC & EM 算法',
    mount: mountMcmcInferenceLab,
  },
  causal_dag: {
    title: '因果推断与统计泛化实验室 · Pearl do-演算与 VC 维',
    badge: '因果 / do-演算 & 泛化',
    mount: mountCausalDagLab,
  },
  algo_dp_matroid: {
    title: '动态规划与拟阵贪心实验室 · Bellman 填表与反例对比',
    badge: '算法 / 动态规划 & 拟阵',
    mount: mountAlgoDpMatroidLab,
  },
  quantum_lattice: {
    title: '量子计算与后量子格密码实验室 · Bloch 球、QFT 与 LLL 约简',
    badge: '量子 / QFT & 高维格密码',
    mount: mountQuantumLatticeLab,
  },
  numerical_krylov: {
    title: '数值逼近与 Krylov 线性代数实验室 · 龙格现象与共轭梯度',
    badge: '数值 / 插值 & 共轭梯度',
    mount: mountNumericalKrylovLab,
  },
  nonconvex_admm: {
    title: '非凸随机优化与 ADMM 分裂实验室 · 鞍点逃逸与残差平衡',
    badge: '优化 / Adam & ADMM 分裂',
    mount: mountNonconvexAdmmLab,
  },
};
