// 数理经纬 · AxiomForge — Interactive Scientific Visualization & Intuition Sandbox
// Dual-theme (Warm Paper / Linear Obsidian) + High-DPR Canvas + Live KaTeX Formulas

import { renderLatex } from './math-render.js';
import {
  ensureSandboxStyles,
  readThemePalette,
  setupCanvasContext,
  bindThemeAndResize,
  mulberry32,
  gaussianNoise,
} from './labs/lab-kit.js';
import { CASE_LABS } from './labs/labs-cases.js';
import { TOPIC_LABS } from './labs/labs-topics.js';
import { RIEMANN_GPS_LAB } from './labs/lab-riemann-gps.js';
import { FEM_PDE_LAB } from './labs/lab-fem-pde.js';
import { RSA_ECC_LAB } from './labs/lab-rsa-ecc.js';
import { SHANNON_POLAR_LAB } from './labs/lab-shannon-polar.js';
import { VCG_AUCTION_LAB } from './labs/lab-vcg-auction.js';
import { FOUNDATIONS_LABS } from './labs/lab-foundations.js';
import { ALGEBRA_LABS } from './labs/lab-algebra.js';
import { ANALYSIS_LABS } from './labs/lab-analysis.js';
import { GEOMETRY_PDE_LABS } from './labs/lab-geometry-pde.js';
import { PROB_DISCRETE_LABS } from './labs/lab-prob-discrete.js';
import { V3_PURE_LABS } from './labs/lab-v3-pure.js';
import { V3_GEOM_DYN_LABS } from './labs/lab-v3-geom-dyn.js';
import { V3_PROB_OPT_LABS } from './labs/lab-v3-prob-opt.js';
import { LAB_FP_PROTOCOLS } from './data/lab-fp-protocols.js';
import { wrapLabWithPoe } from './core/poe-gate.js';
import { recordFpEvent } from './core/fp-telemetry.js';

// ============================================================================
// Math Solvers (Exact L1 Regression, L2 Regression)
// ============================================================================

function solveL2Regression(points) {
  const n = points.length;
  if (n < 2) return { slope: 0, intercept: 0 };
  let sx = 0;
  let sy = 0;
  let sxx = 0;
  let sxy = 0;
  for (const p of points) {
    sx += p.x;
    sy += p.y;
    sxx += p.x * p.x;
    sxy += p.x * p.y;
  }
  const denom = n * sxx - sx * sx;
  if (Math.abs(denom) < 1e-9) return { slope: 0, intercept: sy / n };
  const slope = (n * sxy - sx * sy) / denom;
  const intercept = (sy - slope * sx) / n;
  return { slope, intercept };
}

/**
 * Exact Least Absolute Deviations (L1 regression) via pairwise vertex enumeration.
 * For 2D line fitting, an exact global minimum of sum|y_i - a x_i - b| always passes through two data points.
 */
function solveExactL1Regression(points) {
  const n = points.length;
  if (n < 2) return { slope: 0, intercept: 0 };
  let bestLoss = Infinity;
  let best = { slope: 0, intercept: 0 };

  for (let i = 0; i < n; i += 1) {
    for (let j = i + 1; j < n; j += 1) {
      const dx = points[j].x - points[i].x;
      if (Math.abs(dx) < 1e-6) continue;
      const slope = (points[j].y - points[i].y) / dx;
      const intercept = points[i].y - slope * points[i].x;
      let loss = 0;
      for (let k = 0; k < n; k += 1) {
        loss += Math.abs(points[k].y - (slope * points[k].x + intercept));
      }
      if (loss < bestLoss) {
        bestLoss = loss;
        best = { slope, intercept };
      }
    }
  }
  return best;
}

// ============================================================================
// 1. Hero Sandbox (3-Second Mathematical Intuition)
// ============================================================================

export function mountHeroSandbox(containerEl) {
  if (!containerEl) return () => {};
  ensureSandboxStyles();

  let activeTab = 'fourier';
  let rafId = null;

  // Tab 1: Fourier state
  let fourierN = 7;
  let fourierPhase = 0;
  let fourierAnimating = false;

  // Tab 2: Gradient Descent state
  let gdEta = 0.24;
  let gdBeta = 0.45;
  let gdPath = [];
  let gdStepShown = 0;
  let gdLastFrame = 0;

  // Tab 3: L2 vs L1 Robust Regression state
  const basePoints = [
    { x: -3.2, y: -1.85 },
    { x: -2.6, y: -1.52 },
    { x: -1.9, y: -0.96 },
    { x: -1.3, y: -0.68 },
    { x: -0.7, y: -0.22 },
    { x: -0.1, y: 0.16 },
    { x: 0.5, y: 0.48 },
    { x: 1.2, y: 1.02 },
    { x: 1.8, y: 1.33 },
    { x: 2.5, y: 1.84 },
    { x: 3.1, y: 2.21 },
  ];
  let outlierOffset = 2.9;
  let extraOutliers = [];
  let draggingOutlier = false;

  containerEl.innerHTML = `
    <div class="af-sb-card">
      <div class="af-sb-head">
        <div class="af-sb-tabs" role="tablist">
          <button type="button" class="af-sb-tab is-active" data-sb-tab="fourier">傅里叶合成</button>
          <button type="button" class="af-sb-tab" data-sb-tab="gd">梯度下降</button>
          <button type="button" class="af-sb-tab" data-sb-tab="robust">L2 vs L1 稳健回归</button>
        </div>
        <span class="af-sb-badge">3 秒直觉沙盒</span>
      </div>
      <div class="af-sb-stage">
        <canvas class="af-sb-canvas"></canvas>
      </div>
      <div class="af-sb-controls"></div>
      <div class="af-sb-footer">
        <div class="af-sb-metrics"></div>
        <div class="af-sb-formula-row">
          <div class="af-sb-formula"></div>
        </div>
        <div class="af-sb-hint"></div>
        <div class="af-hero-poe-bar" style="margin-top:6px;padding-top:6px;border-top:1px dashed var(--af-border-strong);display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:11.5px;"></div>
      </div>
    </div>
  `;

  const canvas = containerEl.querySelector('.af-sb-canvas');
  const controlsEl = containerEl.querySelector('.af-sb-controls');
  const metricsEl = containerEl.querySelector('.af-sb-metrics');
  const formulaEl = containerEl.querySelector('.af-sb-formula');
  const hintEl = containerEl.querySelector('.af-sb-hint');
  const heroPoeEl = containerEl.querySelector('.af-hero-poe-bar');
  const tabBtns = Array.from(containerEl.querySelectorAll('[data-sb-tab]'));

  const HERO_QUICK_BETS = {
    fourier: {
      prompt: '🔮 3 秒押注：把方波谐波阶数 N 推到无穷大，跳变点旁的吉布斯过冲会消失吗？',
      options: [
        { id: 'vanish', label: '会完全消失至 0%' },
        { id: 'persist', label: '不会，恒定残留 ≈9%' },
      ],
      correctId: 'persist',
      explain: '命中！逐点收敛不等于一致收敛，间断点旁恒定残留约 8.95% 的吉布斯过冲。',
    },
    gd: {
      prompt: '🔮 3 秒押注：在狭长椭圆峡谷里把学习率 η 拉过临界值 2/L，梯度下降会怎样？',
      options: [
        { id: 'faster', label: '更快直达谷底' },
        { id: 'explode', label: '在陡壁来回震荡并指数发散' },
      ],
      correctId: 'explode',
      explain: '命中！最大曲率方向的特征值决定了步长上界 η < 2/λ_max，超界即发散。',
    },
    robust: {
      prompt: '🔮 3 秒押注：把单个红色离群点猛拉向下方，L1 与 L2 哪条回归线几乎纹丝不动？',
      options: [
        { id: 'l1', label: 'L1 绿线（中位数机制）' },
        { id: 'l2', label: 'L2 蓝线（均值机制）' },
      ],
      correctId: 'l1',
      explain: '命中！L1 的次梯度有界（±1），单个极端离群点无法无限拉偏拟合线。',
    },
  };
  const heroBetState = {};

  function renderHeroQuickBet() {
    if (!heroPoeEl) return;
    const spec = HERO_QUICK_BETS[activeTab];
    if (!spec) {
      heroPoeEl.innerHTML = '';
      return;
    }
    const picked = heroBetState[activeTab] || null;
    if (picked) {
      const hit = picked === spec.correctId;
      heroPoeEl.innerHTML = `
        <span style="color:${hit ? 'var(--af-emerald)' : 'var(--af-amber)'};font-weight:650;">
          ${hit ? '✓ ' : '⚡ '}${hit ? spec.explain : `直觉校准：${spec.explain}`}
        </span>
        <button type="button" class="af-sb-btn" data-hero-bet-reset style="padding:2px 8px;font-size:11px;">再猜一次</button>
      `;
      return;
    }
    heroPoeEl.innerHTML = `
      <span style="color:var(--af-ink-2);font-weight:600;">${spec.prompt}</span>
      <span style="display:inline-flex;align-items:center;gap:5px;flex-wrap:wrap;">
        ${spec.options
          .map(
            (o) =>
              `<button type="button" class="af-sb-btn" data-hero-bet="${o.id}" style="padding:3px 9px;font-size:11px;">${o.label}</button>`
          )
          .join('')}
      </span>
    `;
  }

  heroPoeEl?.addEventListener('click', (e) => {
    const resetBtn = e.target.closest('[data-hero-bet-reset]');
    if (resetBtn) {
      delete heroBetState[activeTab];
      renderHeroQuickBet();
      return;
    }
    const betBtn = e.target.closest('[data-hero-bet]');
    if (!betBtn) return;
    const choiceId = betBtn.getAttribute('data-hero-bet');
    const spec = HERO_QUICK_BETS[activeTab];
    if (!spec || !choiceId) return;
    heroBetState[activeTab] = choiceId;
    const hit = choiceId === spec.correctId;
    recordFpEvent({
      domain: 'poe_sim',
      subtype: 'poe_predict',
      capabilityDim: 'prediction',
      labId: `hero_${activeTab}`,
      score: hit ? 1 : 0,
      meta: { source: 'hero_quick_bet', choiceId, hit },
    });
    renderHeroQuickBet();
  });

  function cancelAnim() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function computeGdTrajectory() {
    // Anisotropic quadratic bowl f(x,y) = 0.5 * (0.4 x^2 + 3.6 y^2)
    let x = -2.35;
    let y = 0.92;
    let vx = 0;
    let vy = 0;
    const pts = [{ x, y, loss: 0.5 * (0.4 * x * x + 3.6 * y * y) }];
    let diverged = false;

    for (let step = 0; step < 52; step += 1) {
      const gx = 0.4 * x;
      const gy = 3.6 * y;
      vx = gdBeta * vx - gdEta * gx;
      vy = gdBeta * vy - gdEta * gy;
      x += vx;
      y += vy;
      const loss = 0.5 * (0.4 * x * x + 3.6 * y * y);
      pts.push({ x, y, loss });
      if (!Number.isFinite(loss) || Math.abs(x) > 9 || Math.abs(y) > 9) {
        diverged = true;
        break;
      }
      if (loss < 1e-4) break;
    }
    return { pts, diverged };
  }

  function getRobustPoints() {
    const mainOutlier = { x: 2.35, y: 0.65 * 2.35 + 0.2 - outlierOffset, isOutlier: true, primary: true };
    return [...basePoints, mainOutlier, ...extraOutliers];
  }

  // Coordinate helpers for Robust Regression canvas interaction
  function robustCoords(width, height) {
    const padL = 36;
    const padR = 16;
    const padT = 16;
    const padB = 26;
    const xMin = -3.8;
    const xMax = 3.8;
    const yMin = -3.2;
    const yMax = 3.4;
    const toPxX = (x) => padL + ((x - xMin) / (xMax - xMin)) * (width - padL - padR);
    const toPxY = (y) => height - padB - ((y - yMin) / (yMax - yMin)) * (height - padT - padB);
    const fromPxX = (px) => xMin + ((px - padL) / (width - padL - padR)) * (xMax - xMin);
    const fromPxY = (py) => yMin + ((height - padB - py) / (height - padT - padB)) * (yMax - yMin);
    return { padL, padR, padT, padB, xMin, xMax, yMin, yMax, toPxX, toPxY, fromPxX, fromPxY };
  }

  function drawFourier() {
    const { ctx, width, height } = setupCanvasContext(canvas);
    const pal = readThemePalette();
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, width, height);

    const padL = 36;
    const padR = 16;
    const padT = 18;
    const padB = 26;
    const plotW = width - padL - padR;
    const plotH = height - padT - padB;
    const toX = (t) => padL + ((t + Math.PI) / (2 * Math.PI)) * plotW;
    const toY = (v) => padT + ((1.55 - v) / 3.1) * plotH;

    // Grid
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    for (const yv of [-1, -0.5, 0, 0.5, 1]) {
      const py = toY(yv);
      ctx.beginPath();
      ctx.moveTo(padL, py);
      ctx.lineTo(width - padR, py);
      ctx.stroke();
    }
    for (const xv of [-Math.PI, -Math.PI / 2, 0, Math.PI / 2, Math.PI]) {
      const px = toX(xv);
      ctx.beginPath();
      ctx.moveTo(px, padT);
      ctx.lineTo(px, height - padB);
      ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(padL, toY(0));
    ctx.lineTo(width - padR, toY(0));
    ctx.moveTo(toX(0), padT);
    ctx.lineTo(toX(0), height - padB);
    ctx.stroke();

    // Axis ticks
    ctx.fillStyle = pal.ink3;
    ctx.font = '10px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'right';
    ctx.fillText('1.0', padL - 6, toY(1) + 3);
    ctx.fillText('0', padL - 6, toY(0) + 3);
    ctx.fillText('-1.0', padL - 6, toY(-1) + 3);
    ctx.textAlign = 'center';
    ctx.fillText('-π', toX(-Math.PI), height - 9);
    ctx.fillText('0', toX(0), height - 9);
    ctx.fillText('π', toX(Math.PI), height - 9);

    // Ideal square wave (dashed)
    ctx.save();
    ctx.strokeStyle = pal.ink3;
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    const steps = 280;
    for (let i = 0; i <= steps; i += 1) {
      const x = -Math.PI + (i / steps) * 2 * Math.PI;
      const shifted = Math.sin(x + fourierPhase);
      const y = shifted >= 0 ? 1 : -1;
      const px = toX(x);
      const py = toY(y);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();

    // Faint individual harmonics (up to first 4)
    const oddTerms = [];
    for (let k = 1; k <= fourierN; k += 2) oddTerms.push(k);
    ctx.save();
    ctx.lineWidth = 1;
    oddTerms.slice(0, 4).forEach((k, idx) => {
      ctx.strokeStyle = pal.isDark
        ? `rgba(129, 140, 248, ${Math.max(0.1, 0.28 - idx * 0.06)})`
        : `rgba(67, 56, 202, ${Math.max(0.08, 0.24 - idx * 0.05)})`;
      ctx.beginPath();
      for (let i = 0; i <= steps; i += 1) {
        const x = -Math.PI + (i / steps) * 2 * Math.PI;
        const y = (4 / Math.PI) * (Math.sin(k * (x + fourierPhase)) / k);
        const px = toX(x);
        const py = toY(y);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    });
    ctx.restore();

    // Synthesized Fourier sum
    let maxPeak = 0;
    let peakX = 0;
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let i = 0; i <= steps; i += 1) {
      const x = -Math.PI + (i / steps) * 2 * Math.PI;
      let sum = 0;
      for (const k of oddTerms) {
        sum += Math.sin(k * (x + fourierPhase)) / k;
      }
      sum *= 4 / Math.PI;
      if (sum > maxPeak) {
        maxPeak = sum;
        peakX = x;
      }
      const px = toX(x);
      const py = toY(sum);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Gibbs overshoot annotation when N >= 5
    if (fourierN >= 5) {
      const gx = toX(peakX);
      const gy = toY(maxPeak);
      ctx.fillStyle = pal.amber;
      ctx.beginPath();
      ctx.arc(gx, gy, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '600 10.5px system-ui, -apple-system, sans-serif';
      ctx.textAlign = gx > width - 110 ? 'right' : 'left';
      ctx.fillText(`Gibbs 过冲 ${(maxPeak * 100 - 100).toFixed(1)}%`, gx + (gx > width - 110 ? -8 : 8), Math.max(padT + 11, gy - 4));
    }

    // Analytical L2 RMS Error: sqrt(1 - (8/pi^2) * sum_{k odd <= N} 1/k^2)
    let energyCaptured = 0;
    for (const k of oddTerms) energyCaptured += 1 / (k * k);
    energyCaptured *= 8 / (Math.PI * Math.PI);
    const l2Err = Math.sqrt(Math.max(0, 1 - energyCaptured));

    metricsEl.innerHTML = `
      <span class="af-sb-metric af-sb-metric--accent">谐波项数<strong>${oddTerms.length} 项 (N=${fourierN})</strong></span>
      <span class="af-sb-metric af-sb-metric--emerald">L2 均方误差<strong>${l2Err.toFixed(3)}</strong></span>
      <span class="af-sb-metric af-sb-metric--amber">峰值过冲<strong>${maxPeak.toFixed(3)}</strong></span>
    `;
  }

  function drawGd() {
    const { ctx, width, height } = setupCanvasContext(canvas);
    const pal = readThemePalette();
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, width, height);

    const pad = 20;
    const xRange = 2.85;
    const yRange = 1.45;
    const toX = (x) => width / 2 + (x / xRange) * (width / 2 - pad);
    const toY = (y) => height / 2 - (y / yRange) * (height / 2 - pad);

    // Elliptical contour levels of f(x,y) = 0.5*(0.4 x^2 + 3.6 y^2) = c
    const levels = [0.06, 0.2, 0.45, 0.85, 1.4, 2.1, 3.0];
    levels.forEach((c, idx) => {
      const rx = Math.sqrt((2 * c) / 0.4);
      const ry = Math.sqrt((2 * c) / 3.6);
      const pxRx = (rx / xRange) * (width / 2 - pad);
      const pxRy = (ry / yRange) * (height / 2 - pad);
      ctx.beginPath();
      ctx.ellipse(toX(0), toY(0), pxRx, pxRy, 0, 0, Math.PI * 2);
      ctx.strokeStyle = pal.isDark
        ? `rgba(129, 140, 248, ${0.26 - idx * 0.025})`
        : `rgba(67, 56, 202, ${0.22 - idx * 0.022})`;
      ctx.lineWidth = idx === 0 ? 1.4 : 1;
      ctx.stroke();
    });

    // Crosshair axes
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad, toY(0));
    ctx.lineTo(width - pad, toY(0));
    ctx.moveTo(toX(0), pad);
    ctx.lineTo(toX(0), height - pad);
    ctx.stroke();

    // Global minimum target at (0, 0)
    ctx.fillStyle = pal.emerald;
    ctx.beginPath();
    ctx.arc(toX(0), toY(0), 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '600 10.5px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('最优解 (0,0)', toX(0) + 8, toY(0) + 4);

    // Trajectory
    const { pts, diverged } = gdPath.length ? { pts: gdPath, diverged: gdPath[gdPath.length - 1].loss > 8 } : computeGdTrajectory();
    const count = Math.max(1, Math.min(pts.length, gdStepShown || pts.length));
    const isOscillating = !diverged && gdEta > 0.36;
    const trajColor = diverged ? pal.crimson : isOscillating ? pal.amber : pal.accent;

    ctx.strokeStyle = trajColor;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    for (let i = 0; i < count; i += 1) {
      const px = toX(pts[i].x);
      const py = toY(pts[i].y);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Intermediate steps
    for (let i = 0; i < count; i += 1) {
      const px = toX(pts[i].x);
      const py = toY(pts[i].y);
      ctx.fillStyle = i === count - 1 ? trajColor : pal.bg;
      ctx.strokeStyle = trajColor;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(px, py, i === count - 1 ? 5 : 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    const last = pts[count - 1];
    const regimeText = diverged
      ? '步长过大 · 震荡发散'
      : isOscillating
        ? '谷壁锯齿震荡'
        : gdBeta >= 0.3
          ? '动量加速收敛'
          : '平滑梯度收敛';
    const regimeCls = diverged
      ? 'af-sb-metric--crimson'
      : isOscillating
        ? 'af-sb-metric--amber'
        : 'af-sb-metric--emerald';

    metricsEl.innerHTML = `
      <span class="af-sb-metric ${regimeCls}">动力学状态<strong>${regimeText}</strong></span>
      <span class="af-sb-metric">步数<strong>${count - 1}</strong></span>
      <span class="af-sb-metric af-sb-metric--accent">当前损失<strong>${last.loss > 99 ? '>99 (发散)' : last.loss.toFixed(4)}</strong></span>
    `;
  }

  function drawRobust() {
    const { ctx, width, height } = setupCanvasContext(canvas);
    const pal = readThemePalette();
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, width, height);

    const c = robustCoords(width, height);
    const points = getRobustPoints();
    const l2 = solveL2Regression(points);
    const l1 = solveExactL1Regression(points);

    // Subtle grid
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    for (let gx = -3; gx <= 3; gx += 1) {
      const px = c.toPxX(gx);
      ctx.beginPath();
      ctx.moveTo(px, c.padT);
      ctx.lineTo(px, height - c.padB);
      ctx.stroke();
    }
    for (let gy = -2; gy <= 3; gy += 1) {
      const py = c.toPxY(gy);
      ctx.beginPath();
      ctx.moveTo(c.padL, py);
      ctx.lineTo(width - c.padR, py);
      ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(c.padL, c.toPxY(0));
    ctx.lineTo(width - c.padR, c.toPxY(0));
    ctx.moveTo(c.toPxX(0), c.padT);
    ctx.lineTo(c.toPxX(0), height - c.padB);
    ctx.stroke();

    // Residual guide lines for outliers
    ctx.save();
    ctx.setLineDash([3, 3]);
    ctx.lineWidth = 1.1;
    for (const pt of points) {
      if (!pt.isOutlier) continue;
      const px = c.toPxX(pt.x);
      ctx.strokeStyle = pal.crimson;
      ctx.beginPath();
      ctx.moveTo(px, c.toPxY(pt.y));
      ctx.lineTo(px, c.toPxY(l2.slope * pt.x + l2.intercept));
      ctx.stroke();
    }
    ctx.restore();

    // L2 line (Blue/Indigo - pulled by outlier)
    ctx.save();
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 2.2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(c.toPxX(c.xMin), c.toPxY(l2.slope * c.xMin + l2.intercept));
    ctx.lineTo(c.toPxX(c.xMax), c.toPxY(l2.slope * c.xMax + l2.intercept));
    ctx.stroke();
    ctx.restore();

    // L1 line (Emerald Green - rock solid)
    ctx.strokeStyle = pal.emerald;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(c.toPxX(c.xMin), c.toPxY(l1.slope * c.xMin + l1.intercept));
    ctx.lineTo(c.toPxX(c.xMax), c.toPxY(l1.slope * c.xMax + l1.intercept));
    ctx.stroke();

    // Data points
    for (const pt of points) {
      const px = c.toPxX(pt.x);
      const py = c.toPxY(pt.y);
      ctx.beginPath();
      ctx.arc(px, py, pt.isOutlier ? 6 : 3.8, 0, Math.PI * 2);
      ctx.fillStyle = pt.isOutlier ? pal.crimson : pal.ink2;
      ctx.fill();
      if (pt.isOutlier) {
        ctx.strokeStyle = pal.bg;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }

    // Legend inside plot
    ctx.font = '600 11px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = pal.emerald;
    ctx.fillText(`━ L1 稳健回归 (斜率 ${l1.slope.toFixed(2)})`, c.padL + 8, c.padT + 14);
    ctx.fillStyle = pal.accent;
    ctx.fillText(`┄ L2 最小二乘 (斜率 ${l2.slope.toFixed(2)})`, c.padL + 8, c.padT + 30);

    const errL2 = Math.abs(l2.slope - 0.65);
    const errL1 = Math.abs(l1.slope - 0.65);
    metricsEl.innerHTML = `
      <span class="af-sb-metric">真实斜率<strong>0.65</strong></span>
      <span class="af-sb-metric af-sb-metric--accent">L2 偏移<strong>${errL2.toFixed(2)}</strong></span>
      <span class="af-sb-metric af-sb-metric--emerald">L1 偏移<strong>${errL1.toFixed(2)}</strong></span>
      <span class="af-sb-metric af-sb-metric--crimson">离群点数<strong>${1 + extraOutliers.length}</strong></span>
    `;
  }

  function redraw() {
    if (activeTab === 'fourier') drawFourier();
    else if (activeTab === 'gd') drawGd();
    else drawRobust();
  }

  function startGdReplay() {
    cancelAnim();
    const { pts } = computeGdTrajectory();
    gdPath = pts;
    gdStepShown = 1;
    gdLastFrame = 0;

    const tick = (ts) => {
      if (activeTab !== 'gd') return;
      if (!gdLastFrame || ts - gdLastFrame >= 48) {
        gdLastFrame = ts;
        gdStepShown += 1;
        drawGd();
      }
      if (gdStepShown < gdPath.length) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = null;
      }
    };
    drawGd();
    rafId = requestAnimationFrame(tick);
  }

  function startFourierAnim() {
    cancelAnim();
    const tick = () => {
      if (activeTab !== 'fourier' || !fourierAnimating) return;
      fourierPhase = (fourierPhase + 0.025) % (Math.PI * 2);
      drawFourier();
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
  }

  function renderControlsForTab() {
    cancelAnim();
    canvas.style.cursor = activeTab === 'robust' ? 'crosshair' : 'default';

    if (activeTab === 'fourier') {
      controlsEl.innerHTML = `
        <div class="af-sb-ctrl">
          <label>奇数谐波阶数 N</label>
          <input type="range" min="1" max="21" step="2" value="${fourierN}" data-ctrl="fourier-n">
          <span class="af-sb-val" data-val="fourier-n">${fourierN}</span>
        </div>
        <button type="button" class="af-sb-btn" data-ctrl="fourier-play">${fourierAnimating ? '暂停行波' : '动态相位'}</button>
      `;
      formulaEl.innerHTML = renderLatex('S_N(x) = \\frac{4}{\\pi}\\sum_{k=1,3,\\dots}^{N} \\frac{\\sin(kx)}{k}', false);
      hintEl.textContent = '频域叠加直觉：少量正弦基即可逼近方波，间断点处的 ~9% Gibbs 过冲揭示了 5G/OFDM 滤波与窗函数设计的数学本质。';

      const nInput = controlsEl.querySelector('[data-ctrl="fourier-n"]');
      const nVal = controlsEl.querySelector('[data-val="fourier-n"]');
      const playBtn = controlsEl.querySelector('[data-ctrl="fourier-play"]');

      nInput.addEventListener('input', () => {
        fourierN = Number(nInput.value);
        nVal.textContent = String(fourierN);
        drawFourier();
      });
      playBtn.addEventListener('click', () => {
        fourierAnimating = !fourierAnimating;
        playBtn.textContent = fourierAnimating ? '暂停行波' : '动态相位';
        if (fourierAnimating) startFourierAnim();
        else cancelAnim();
      });
      drawFourier();
    } else if (activeTab === 'gd') {
      controlsEl.innerHTML = `
        <div class="af-sb-ctrl">
          <label>学习率 η</label>
          <input type="range" min="0.05" max="1.05" step="0.02" value="${gdEta}" data-ctrl="gd-eta">
          <span class="af-sb-val" data-val="gd-eta">${gdEta.toFixed(2)}</span>
        </div>
        <div class="af-sb-ctrl">
          <label>动量 β</label>
          <input type="range" min="0" max="0.9" step="0.05" value="${gdBeta}" data-ctrl="gd-beta">
          <span class="af-sb-val" data-val="gd-beta">${gdBeta.toFixed(2)}</span>
        </div>
        <button type="button" class="af-sb-btn" data-ctrl="gd-replay">重放轨迹</button>
      `;
      formulaEl.innerHTML = renderLatex('v_{t+1} = \\beta v_t - \\eta \\nabla f(x_t), \\quad x_{t+1} = x_t + v_{t+1}', false);
      hintEl.textContent = '优化直觉：条件数狭长山谷中，学习率过大沿陡壁震荡发散，适度动量 β 能抑制横摆并沿平缓谷底加速冲向极小点。';

      const etaInput = controlsEl.querySelector('[data-ctrl="gd-eta"]');
      const etaVal = controlsEl.querySelector('[data-val="gd-eta"]');
      const betaInput = controlsEl.querySelector('[data-ctrl="gd-beta"]');
      const betaVal = controlsEl.querySelector('[data-val="gd-beta"]');
      const replayBtn = controlsEl.querySelector('[data-ctrl="gd-replay"]');

      const updateStatic = () => {
        gdEta = Number(etaInput.value);
        gdBeta = Number(betaInput.value);
        etaVal.textContent = gdEta.toFixed(2);
        betaVal.textContent = gdBeta.toFixed(2);
        const { pts } = computeGdTrajectory();
        gdPath = pts;
        gdStepShown = pts.length;
        drawGd();
      };
      etaInput.addEventListener('input', updateStatic);
      betaInput.addEventListener('input', updateStatic);
      replayBtn.addEventListener('click', startGdReplay);

      startGdReplay();
    } else {
      controlsEl.innerHTML = `
        <div class="af-sb-ctrl">
          <label>异常点偏移 Δy</label>
          <input type="range" min="-3.2" max="3.8" step="0.1" value="${outlierOffset}" data-ctrl="rob-off">
          <span class="af-sb-val" data-val="rob-off">${outlierOffset.toFixed(1)}</span>
        </div>
        <button type="button" class="af-sb-btn" data-ctrl="rob-reset">重置离群点</button>
      `;
      formulaEl.innerHTML = renderLatex('\\min_{a,b}\\sum_i |y_i - ax_i - b| \\;\\;\\text{vs}\\;\\; \\sum_i (y_i - ax_i - b)^2', false);
      hintEl.textContent = '点击或拖动画布添加/移动红色离群点：二次惩罚 (L2 蓝虚线) 被极端值剧烈拉偏，而 L1 绿实线稳如泰山——这正是稀疏统计与压缩感知的基石。';

      const offInput = controlsEl.querySelector('[data-ctrl="rob-off"]');
      const offVal = controlsEl.querySelector('[data-val="rob-off"]');
      const resetBtn = controlsEl.querySelector('[data-ctrl="rob-reset"]');

      offInput.addEventListener('input', () => {
        outlierOffset = Number(offInput.value);
        offVal.textContent = outlierOffset.toFixed(1);
        drawRobust();
      });
      resetBtn.addEventListener('click', () => {
        outlierOffset = 2.9;
        extraOutliers = [];
        offInput.value = String(outlierOffset);
        offVal.textContent = outlierOffset.toFixed(1);
        drawRobust();
      });
      drawRobust();
    }
    renderHeroQuickBet();
  }

  // Pointer interaction on canvas for Robust Regression tab
  const onPointerDown = (e) => {
    if (activeTab !== 'robust') return;
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const c = robustCoords(rect.width, rect.height);
    const x = Math.max(-3.5, Math.min(3.5, c.fromPxX(px)));
    const y = Math.max(-2.9, Math.min(3.1, c.fromPxY(py)));

    // Check if near primary outlier
    const mainY = 0.65 * 2.35 + 0.2 - outlierOffset;
    const distMain = Math.hypot(px - c.toPxX(2.35), py - c.toPxY(mainY));
    if (distMain < 24) {
      draggingOutlier = true;
      return;
    }

    // Add extra outlier (keep up to 3 extra points)
    extraOutliers = [...extraOutliers.slice(-2), { x, y, isOutlier: true }];
    drawRobust();
  };

  const onPointerMove = (e) => {
    if (!draggingOutlier || activeTab !== 'robust') return;
    const rect = canvas.getBoundingClientRect();
    const py = e.clientY - rect.top;
    const c = robustCoords(rect.width, rect.height);
    const y = Math.max(-2.9, Math.min(3.1, c.fromPxY(py)));
    outlierOffset = Math.max(-3.2, Math.min(3.8, 0.65 * 2.35 + 0.2 - y));
    const offInput = controlsEl.querySelector('[data-ctrl="rob-off"]');
    const offVal = controlsEl.querySelector('[data-val="rob-off"]');
    if (offInput) offInput.value = outlierOffset.toFixed(1);
    if (offVal) offVal.textContent = outlierOffset.toFixed(1);
    drawRobust();
  };

  const onPointerUp = () => {
    draggingOutlier = false;
  };

  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);

  tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.getAttribute('data-sb-tab');
      if (!next || next === activeTab) return;
      activeTab = next;
      tabBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
      renderControlsForTab();
    });
  });

  renderControlsForTab();
  const unbindObservers = bindThemeAndResize(containerEl, redraw);

  return () => {
    cancelAnim();
    unbindObservers();
    canvas.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
  };
}

// ============================================================================
// 2. Unified Simulation Lab Registry & Mount Entrypoints (48 Interactive Labs)
// ============================================================================

const BUILTIN_LAB_META = {
  fourier_fft: {
    title: '频域滤波微实验 · 含噪载波 FFT 提纯',
    badge: '5G / 信号处理',
    formula: 'X[k] = \\sum_{n=0}^{N-1} x[n] e^{-i 2\\pi kn / N}, \\quad \\hat{X}[k] = X[k]\\cdot \\mathbf{1}_{|X[k]| \\ge \\tau}',
    hint: '时域被强噪声淹没的双频信号，经傅里叶变换后能量高度聚焦在 k=3 与 k=7 两个窄谱峰；用频谱门限 τ 即可干净剥离宽带白噪声。',
  },
  kalman_filter: {
    title: '状态估计微实验 · 噪点观测 vs 卡尔曼滤波',
    badge: '阿波罗导航 / 状态空间',
    formula: 'K_k = P_{k|k-1}H^T(HP_{k|k-1}H^T + R)^{-1}, \\quad \\hat{x}_k = \\hat{x}_{k|k-1} + K_k(z_k - H\\hat{x}_{k|k-1})',
    hint: '调节传感器观测噪声 R 与动力学过程噪声 Q：卡尔曼增益 K 动态权衡「物理预测」与「含噪测量」，在不确定性中给出最小方差估计。',
  },
  sparse_l1: {
    title: '压缩感知微实验 · 欠采样 L2 混叠 vs L1 稀疏重构',
    badge: '黑洞成像 EHT / 凸优化',
    formula: '\\min_x \\; \\frac{1}{2}\\|Ax - y\\|_2^2 + \\lambda \\|x\\|_1',
    hint: '当观测方程数 M 远小于未知维度 N 时，最小能量 L2 解将能量涂抹成伪影；L1 稀疏先验（ISTA 迭代软阈值）能精准复原离散尖峰信号。',
  },
  sir_epidemic: {
    title: '微分方程微实验 · SIR 传染病动力学 (RK4 数值求解)',
    badge: '流行病学 / ODE 相变',
    formula: '\\frac{dS}{dt}=-\\beta SI,\\; \\frac{dI}{dt}=(\\beta S - \\gamma)I,\\; R_0 = \\frac{\\beta}{\\gamma}',
    hint: '实时拖动传染率 β、康复率 γ 与初始免疫比例 v₀：观察基本再生数 R₀=1 的相变临界点与「压平感染峰值」的群体免疫数学机制。',
  },
};

// 48 Interactive Labs total across BUILTIN_LAB_META + CASE_LABS + TOPIC_LABS + EXTRA_LABS
const EXTRA_LABS = {
  ...RIEMANN_GPS_LAB,
  ...FEM_PDE_LAB,
  ...RSA_ECC_LAB,
  ...SHANNON_POLAR_LAB,
  ...VCG_AUCTION_LAB,
  ...FOUNDATIONS_LABS,
  ...ALGEBRA_LABS,
  ...ANALYSIS_LABS,
  ...GEOMETRY_PDE_LABS,
  ...PROB_DISCRETE_LABS,
  ...V3_PURE_LABS,
  ...V3_GEOM_DYN_LABS,
  ...V3_PROB_OPT_LABS,
};

export const LAB_REGISTRY = {
  ...Object.fromEntries(
    Object.entries(BUILTIN_LAB_META).map(([id, m]) => [id, { id, title: m.title, badge: m.badge }])
  ),
  ...Object.fromEntries(
    Object.entries(CASE_LABS).map(([id, m]) => [id, { id, title: m.title, badge: m.badge }])
  ),
  ...Object.fromEntries(
    Object.entries(TOPIC_LABS).map(([id, m]) => [id, { id, title: m.title, badge: m.badge }])
  ),
  ...Object.fromEntries(
    Object.entries(EXTRA_LABS).map(([id, m]) => [id, { id, title: m.title, badge: m.badge }])
  ),
};

export function getLabMeta(labId) {
  if (!labId) return null;
  return LAB_REGISTRY[labId] || null;
}

export function mountSimulationLab(containerEl, labId, opts = {}) {
  if (!containerEl || !labId) return () => {};

  let rawMountFn = null;
  if (CASE_LABS[labId]?.mount) {
    rawMountFn = (host, hostApi) => CASE_LABS[labId].mount(host, hostApi);
  } else if (TOPIC_LABS[labId]?.mount) {
    rawMountFn = (host, hostApi) => TOPIC_LABS[labId].mount(host, hostApi);
  } else if (EXTRA_LABS[labId]?.mount) {
    rawMountFn = (host, hostApi) => EXTRA_LABS[labId].mount(host, hostApi);
  } else if (BUILTIN_LAB_META[labId]) {
    rawMountFn = (host, hostApi) => mountBuiltinLab(host, labId, hostApi);
  }

  if (!rawMountFn) return () => {};

  const protocol = LAB_FP_PROTOCOLS?.[labId] || null;
  if (protocol && opts?.disablePoe !== true) {
    return wrapLabWithPoe(containerEl, labId, rawMountFn, protocol, {
      topicId: opts?.topicId || protocol.topicId || '',
      pillarId: opts?.pillarId || '',
      onAskCoach: typeof opts?.onAskCoach === 'function' ? opts.onAskCoach : undefined,
      onPoeSubmit: typeof opts?.onPoeSubmit === 'function' ? opts.onPoeSubmit : undefined,
      onCounterfactualToggle:
        typeof opts?.onCounterfactualToggle === 'function' ? opts.onCounterfactualToggle : undefined,
    });
  }

  return rawMountFn(containerEl);
}

export function mountCaseDemo(containerEl, demoType, opts = {}) {
  return mountSimulationLab(containerEl, demoType, opts);
}

function mountBuiltinLab(containerEl, demoType) {
  if (!containerEl || !demoType) return () => {};
  ensureSandboxStyles();

  const meta = BUILTIN_LAB_META[demoType];

  if (!meta) return () => {};

  containerEl.innerHTML = `
    <div class="af-sb-card">
      <div class="af-sb-head">
        <strong style="font-size:12.5px;">${meta.title}</strong>
        <span class="af-sb-badge">${meta.badge}</span>
      </div>
      <div class="af-sb-stage af-sb-stage--tall">
        <canvas class="af-sb-canvas"></canvas>
      </div>
      <div class="af-sb-controls"></div>
      <div class="af-sb-footer">
        <div class="af-sb-metrics"></div>
        <div class="af-sb-formula-row">
          <div class="af-sb-formula">${renderLatex(meta.formula, false)}</div>
        </div>
        <div class="af-sb-hint">${meta.hint}</div>
      </div>
    </div>
  `;

  const canvas = containerEl.querySelector('.af-sb-canvas');
  const controlsEl = containerEl.querySelector('.af-sb-controls');
  const metricsEl = containerEl.querySelector('.af-sb-metrics');

  let redraw = () => {};

  if (demoType === 'fourier_fft') {
    const N = 64;
    let noiseAmp = 0.65;
    let threshold = 0.28;
    let seed = 42;

    controlsEl.innerHTML = `
      <div class="af-sb-ctrl">
        <label>噪声强度 σ</label>
        <input type="range" min="0" max="1.4" step="0.05" value="${noiseAmp}" data-c="noise">
        <span class="af-sb-val" data-v="noise">${noiseAmp.toFixed(2)}</span>
      </div>
      <div class="af-sb-ctrl">
        <label>频谱门限 τ</label>
        <input type="range" min="0" max="0.7" step="0.02" value="${threshold}" data-c="thr">
        <span class="af-sb-val" data-v="thr">${threshold.toFixed(2)}</span>
      </div>
      <button type="button" class="af-sb-btn" data-c="reseed">换一组噪声</button>
    `;

    redraw = () => {
      const { ctx, width, height } = setupCanvasContext(canvas);
      const pal = readThemePalette();
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, width, height);

      const rand = mulberry32(seed);
      const clean = new Float64Array(N);
      const noisy = new Float64Array(N);
      for (let n = 0; n < N; n += 1) {
        const t = n / N;
        clean[n] = Math.sin(2 * Math.PI * 3 * t) + 0.6 * Math.cos(2 * Math.PI * 7 * t);
        noisy[n] = clean[n] + noiseAmp * gaussianNoise(rand);
      }

      // Exact DFT
      const re = new Float64Array(N);
      const im = new Float64Array(N);
      const mag = new Float64Array(N / 2);
      for (let k = 0; k < N; k += 1) {
        let sr = 0;
        let si = 0;
        for (let n = 0; n < N; n += 1) {
          const ang = (2 * Math.PI * k * n) / N;
          sr += noisy[n] * Math.cos(ang);
          si -= noisy[n] * Math.sin(ang);
        }
        re[k] = sr;
        im[k] = si;
        if (k < N / 2) mag[k] = (2 / N) * Math.hypot(sr, si);
      }

      // Thresholded Inverse DFT
      const denoised = new Float64Array(N);
      let keptBins = 0;
      const reF = new Float64Array(N);
      const imF = new Float64Array(N);
      for (let k = 0; k < N; k += 1) {
        const m = (2 / N) * Math.hypot(re[k], im[k]);
        if (m >= threshold) {
          reF[k] = re[k];
          imF[k] = im[k];
          if (k < N / 2) keptBins += 1;
        }
      }
      for (let n = 0; n < N; n += 1) {
        let s = 0;
        for (let k = 0; k < N; k += 1) {
          const ang = (2 * Math.PI * k * n) / N;
          s += reF[k] * Math.cos(ang) - imF[k] * Math.sin(ang);
        }
        denoised[n] = s / N;
      }

      // Compute SNR improvement
      let sigPow = 0;
      let rawErrPow = 0;
      let denErrPow = 0;
      for (let n = 0; n < N; n += 1) {
        sigPow += clean[n] * clean[n];
        rawErrPow += (noisy[n] - clean[n]) ** 2;
        denErrPow += (denoised[n] - clean[n]) ** 2;
      }
      const snrIn = 10 * Math.log10(sigPow / Math.max(1e-6, rawErrPow));
      const snrOut = 10 * Math.log10(sigPow / Math.max(1e-6, denErrPow));

      // Top half: Time domain
      const padL = 34;
      const padR = 14;
      const topH = Math.round(height * 0.54);
      const botTop = topH + 14;
      const botH = height - botTop - 22;
      const plotW = width - padL - padR;

      const toTimeX = (i) => padL + (i / (N - 1)) * plotW;
      const toTimeY = (v) => 16 + ((2.6 - v) / 5.2) * (topH - 22);

      // Divider
      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padL, toTimeY(0));
      ctx.lineTo(width - padR, toTimeY(0));
      ctx.moveTo(padL, topH + 4);
      ctx.lineTo(width - padR, topH + 4);
      ctx.stroke();

      // Noisy trace
      ctx.strokeStyle = pal.isDark ? 'rgba(143,149,163,0.42)' : 'rgba(90,90,102,0.34)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let i = 0; i < N; i += 1) {
        const px = toTimeX(i);
        const py = toTimeY(noisy[i]);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // True clean trace (emerald dashed)
      ctx.save();
      ctx.strokeStyle = pal.emerald;
      ctx.setLineDash([4, 3]);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let i = 0; i < N; i += 1) {
        const px = toTimeX(i);
        const py = toTimeY(clean[i]);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();

      // Denoised trace (accent)
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let i = 0; i < N; i += 1) {
        const px = toTimeX(i);
        const py = toTimeY(denoised[i]);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      ctx.fillStyle = pal.ink3;
      ctx.font = '600 10px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('时域：灰=含噪观测 · 绿虚=真值 · 靛蓝=FFT重构', padL, 12);

      // Bottom half: Frequency spectrum bars
      const maxMag = Math.max(1.25, ...mag);
      const barW = Math.max(3, plotW / (N / 2) - 2);
      for (let k = 0; k < N / 2; k += 1) {
        const bh = (mag[k] / maxMag) * botH;
        const bx = padL + (k / (N / 2)) * plotW;
        const by = botTop + botH - bh;
        ctx.fillStyle = mag[k] >= threshold ? pal.accent : pal.grid;
        ctx.fillRect(bx, by, barW, bh);
      }

      // Threshold line
      const thrY = botTop + botH - (threshold / maxMag) * botH;
      ctx.save();
      ctx.strokeStyle = pal.amber;
      ctx.setLineDash([4, 3]);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(padL, thrY);
      ctx.lineTo(width - padR, thrY);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = pal.ink3;
      ctx.fillText('频域幅度谱 |X[k]|（橙线 = 滤波门限 τ）', padL, botTop + 8);
      ctx.textAlign = 'center';
      ctx.fillText('k=3', padL + (3.4 / (N / 2)) * plotW, height - 6);
      ctx.fillText('k=7', padL + (7.4 / (N / 2)) * plotW, height - 6);

      metricsEl.innerHTML = `
        <span class="af-sb-metric">输入信噪比<strong>${snrIn.toFixed(1)} dB</strong></span>
        <span class="af-sb-metric af-sb-metric--emerald">滤波后信噪比<strong>${snrOut.toFixed(1)} dB</strong></span>
        <span class="af-sb-metric af-sb-metric--accent">保留谱峰<strong>${keptBins} / ${N / 2} 频点</strong></span>
      `;
    };

    const nIn = controlsEl.querySelector('[data-c="noise"]');
    const tIn = controlsEl.querySelector('[data-c="thr"]');
    nIn.addEventListener('input', () => {
      noiseAmp = Number(nIn.value);
      controlsEl.querySelector('[data-v="noise"]').textContent = noiseAmp.toFixed(2);
      redraw();
    });
    tIn.addEventListener('input', () => {
      threshold = Number(tIn.value);
      controlsEl.querySelector('[data-v="thr"]').textContent = threshold.toFixed(2);
      redraw();
    });
    controlsEl.querySelector('[data-c="reseed"]').addEventListener('click', () => {
      seed += 17;
      redraw();
    });
  } else if (demoType === 'kalman_filter') {
    let measR = 0.85;
    let procQ = 0.03;
    let seed = 108;

    controlsEl.innerHTML = `
      <div class="af-sb-ctrl">
        <label>观测噪声 R</label>
        <input type="range" min="0.08" max="2.4" step="0.06" value="${measR}" data-c="r">
        <span class="af-sb-val" data-v="r">${measR.toFixed(2)}</span>
      </div>
      <div class="af-sb-ctrl">
        <label>过程噪声 Q</label>
        <input type="range" min="0.002" max="0.25" step="0.005" value="${procQ}" data-c="q">
        <span class="af-sb-val" data-v="q">${procQ.toFixed(3)}</span>
      </div>
      <button type="button" class="af-sb-btn" data-c="reseed">重采雷达噪点</button>
    `;

    redraw = () => {
      const { ctx, width, height } = setupCanvasContext(canvas);
      const pal = readThemePalette();
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, width, height);

      const T = 56;
      const dt = 0.22;
      const rand = mulberry32(seed);
      const truePos = [];
      const obs = [];
      const est = [];
      const stdBand = [];

      // 2-state Constant-Velocity Kalman Filter: x = [p, v]^T
      let x0 = 0;
      let x1 = 0.5;
      let p00 = 1.2;
      let p01 = 0;
      let p10 = 0;
      let p11 = 0.5;
      let lastK0 = 0;

      for (let k = 0; k < T; k += 1) {
        const t = k * dt;
        const pTrue = 1.6 * Math.sin(0.55 * t) + 0.14 * t;
        const z = pTrue + Math.sqrt(measR) * gaussianNoise(rand);
        truePos.push(pTrue);
        obs.push(z);

        // Predict: x = F x, P = F P F^T + Q
        const xp0 = x0 + dt * x1;
        const xp1 = x1;
        const pp00 = p00 + dt * (p10 + p01) + dt * dt * p11 + procQ * 0.25 * dt * dt;
        const pp01 = p01 + dt * p11 + procQ * 0.5 * dt;
        const pp10 = p10 + dt * p11 + procQ * 0.5 * dt;
        const pp11 = p11 + procQ;

        // Update: H = [1, 0]
        const S = pp00 + measR;
        const K0 = pp00 / S;
        const K1 = pp10 / S;
        const innov = z - xp0;

        x0 = xp0 + K0 * innov;
        x1 = xp1 + K1 * innov;

        p00 = (1 - K0) * pp00;
        p01 = (1 - K0) * pp01;
        p10 = pp10 - K1 * pp00;
        p11 = pp11 - K1 * pp01;
        lastK0 = K0;

        est.push(x0);
        stdBand.push(Math.sqrt(Math.max(0, p00)));
      }

      let rawSq = 0;
      let kfSq = 0;
      for (let k = 0; k < T; k += 1) {
        rawSq += (obs[k] - truePos[k]) ** 2;
        kfSq += (est[k] - truePos[k]) ** 2;
      }
      const rawRmse = Math.sqrt(rawSq / T);
      const kfRmse = Math.sqrt(kfSq / T);
      const reduction = Math.max(0, (1 - kfRmse / Math.max(1e-6, rawRmse)) * 100);

      const padL = 36;
      const padR = 16;
      const padT = 24;
      const padB = 24;
      const minV = -2.8;
      const maxV = 4.2;
      const toX = (k) => padL + (k / (T - 1)) * (width - padL - padR);
      const toY = (v) => padT + ((maxV - v) / (maxV - minV)) * (height - padT - padB);

      // Grid
      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 1;
      for (const yv of [-2, 0, 2, 4]) {
        const py = toY(yv);
        ctx.beginPath();
        ctx.moveTo(padL, py);
        ctx.lineTo(width - padR, py);
        ctx.stroke();
      }

      // Uncertainty ±2σ band
      ctx.fillStyle = pal.accentSoft;
      ctx.beginPath();
      for (let k = 0; k < T; k += 1) {
        const px = toX(k);
        const py = toY(est[k] + 2 * stdBand[k]);
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      for (let k = T - 1; k >= 0; k -= 1) {
        ctx.lineTo(toX(k), toY(est[k] - 2 * stdBand[k]));
      }
      ctx.closePath();
      ctx.fill();

      // Raw noisy radar dots
      ctx.fillStyle = pal.crimson;
      for (let k = 0; k < T; k += 1) {
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.arc(toX(k), toY(obs[k]), 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // True orbital trajectory (emerald dashed)
      ctx.save();
      ctx.strokeStyle = pal.emerald;
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let k = 0; k < T; k += 1) {
        const px = toX(k);
        const py = toY(truePos[k]);
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();

      // Kalman posterior estimate (indigo)
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let k = 0; k < T; k += 1) {
        const px = toX(k);
        const py = toY(est[k]);
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      ctx.fillStyle = pal.ink3;
      ctx.font = '600 10.5px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('红点=含噪雷达测量 · 绿虚线=真实轨道 · 靛蓝=卡尔曼估计 (±2σ置信带)', padL, 14);

      metricsEl.innerHTML = `
        <span class="af-sb-metric af-sb-metric--crimson">原始观测 RMSE<strong>${rawRmse.toFixed(2)}</strong></span>
        <span class="af-sb-metric af-sb-metric--emerald">卡尔曼 RMSE<strong>${kfRmse.toFixed(2)}</strong></span>
        <span class="af-sb-metric af-sb-metric--accent">误差降幅<strong>-${reduction.toFixed(0)}%</strong></span>
        <span class="af-sb-metric">稳态增益 K<strong>${lastK0.toFixed(2)}</strong></span>
      `;
    };

    const rIn = controlsEl.querySelector('[data-c="r"]');
    const qIn = controlsEl.querySelector('[data-c="q"]');
    rIn.addEventListener('input', () => {
      measR = Number(rIn.value);
      controlsEl.querySelector('[data-v="r"]').textContent = measR.toFixed(2);
      redraw();
    });
    qIn.addEventListener('input', () => {
      procQ = Number(qIn.value);
      controlsEl.querySelector('[data-v="q"]').textContent = procQ.toFixed(3);
      redraw();
    });
    controlsEl.querySelector('[data-c="reseed"]').addEventListener('click', () => {
      seed += 29;
      redraw();
    });
  } else if (demoType === 'sparse_l1') {
    const N = 40;
    let samplePct = 42;
    let lambda = 0.08;

    // Ground truth sparse signal (4 nonzero spikes)
    const xTrue = new Float64Array(N);
    xTrue[6] = 1.0;
    xTrue[15] = -0.82;
    xTrue[24] = 0.92;
    xTrue[33] = 0.68;

    // Deterministic sensing matrix rows (normalized Gaussian projections)
    const maxM = N;
    const randA = mulberry32(2026);
    const fullA = [];
    for (let i = 0; i < maxM; i += 1) {
      const row = new Float64Array(N);
      let norm = 0;
      for (let j = 0; j < N; j += 1) {
        const v = gaussianNoise(randA);
        row[j] = v;
        norm += v * v;
      }
      norm = Math.sqrt(norm) || 1;
      for (let j = 0; j < N; j += 1) row[j] /= norm;
      fullA.push(row);
    }

    controlsEl.innerHTML = `
      <div class="af-sb-ctrl">
        <label>采样率 M/N</label>
        <input type="range" min="20" max="85" step="5" value="${samplePct}" data-c="pct">
        <span class="af-sb-val" data-v="pct">${samplePct}%</span>
      </div>
      <div class="af-sb-ctrl">
        <label>稀疏正则 λ</label>
        <input type="range" min="0.01" max="0.22" step="0.01" value="${lambda}" data-c="lam">
        <span class="af-sb-val" data-v="lam">${lambda.toFixed(2)}</span>
      </div>
    `;

    redraw = () => {
      const { ctx, width, height } = setupCanvasContext(canvas);
      const pal = readThemePalette();
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, width, height);

      const M = Math.max(6, Math.round((N * samplePct) / 100));
      const A = fullA.slice(0, M);
      const y = new Float64Array(M);
      for (let i = 0; i < M; i += 1) {
        let dot = 0;
        for (let j = 0; j < N; j += 1) dot += A[i][j] * xTrue[j];
        y[i] = dot;
      }

      // Fast L2 minimum-norm via gradient descent on 0.5||Ax - y||^2 (zero-init stays in row(A))
      const xL2 = new Float64Array(N);
      const stepL2 = 0.35;
      for (let it = 0; it < 90; it += 1) {
        const res = new Float64Array(M);
        for (let i = 0; i < M; i += 1) {
          let ax = 0;
          for (let j = 0; j < N; j += 1) ax += A[i][j] * xL2[j];
          res[i] = ax - y[i];
        }
        for (let j = 0; j < N; j += 1) {
          let g = 0;
          for (let i = 0; i < M; i += 1) g += A[i][j] * res[i];
          xL2[j] -= stepL2 * g;
        }
      }

      // FISTA (Accelerated Proximal Gradient) for L1: min 0.5||Ax - y||^2 + lambda ||x||_1
      const xL1 = new Float64Array(N);
      const z = new Float64Array(N);
      const xPrev = new Float64Array(N);
      const stepL1 = 0.28;
      let tFista = 1;
      for (let it = 0; it < 140; it += 1) {
        const res = new Float64Array(M);
        for (let i = 0; i < M; i += 1) {
          let az = 0;
          for (let j = 0; j < N; j += 1) az += A[i][j] * z[j];
          res[i] = az - y[i];
        }
        const tNext = 0.5 * (1 + Math.sqrt(1 + 4 * tFista * tFista));
        const mom = (tFista - 1) / tNext;
        for (let j = 0; j < N; j += 1) {
          xPrev[j] = xL1[j];
          let g = 0;
          for (let i = 0; i < M; i += 1) g += A[i][j] * res[i];
          const u = z[j] - stepL1 * g;
          const thr = stepL1 * lambda;
          const soft = Math.abs(u) <= thr ? 0 : Math.sign(u) * (Math.abs(u) - thr);
          xL1[j] = soft;
          z[j] = soft + mom * (soft - xPrev[j]);
        }
        tFista = tNext;
      }

      // Relative errors
      let normTrue = 0;
      let errL2 = 0;
      let errL1 = 0;
      for (let j = 0; j < N; j += 1) {
        normTrue += xTrue[j] ** 2;
        errL2 += (xL2[j] - xTrue[j]) ** 2;
        errL1 += (xL1[j] - xTrue[j]) ** 2;
      }
      const relL2 = (Math.sqrt(errL2 / normTrue) * 100);
      const relL1 = (Math.sqrt(errL1 / normTrue) * 100);

      // Draw two clean tracks: Top = L2 smeared vs True; Bottom = L1 sparse vs True
      const padL = 32;
      const padR = 14;
      const plotW = width - padL - padR;
      const mid1 = Math.round(height * 0.30);
      const mid2 = Math.round(height * 0.74);
      const ampScale = Math.round(height * 0.19);
      const toX = (j) => padL + ((j + 0.5) / N) * plotW;

      // Baselines
      ctx.strokeStyle = pal.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padL, mid1);
      ctx.lineTo(width - padR, mid1);
      ctx.moveTo(padL, mid2);
      ctx.lineTo(width - padR, mid2);
      ctx.stroke();

      const drawTrack = (midY, estArr, estColor) => {
        for (let j = 0; j < N; j += 1) {
          const px = toX(j);
          // Ground truth stem (emerald)
          if (Math.abs(xTrue[j]) > 0.01) {
            ctx.strokeStyle = pal.emerald;
            ctx.lineWidth = 3.2;
            ctx.globalAlpha = 0.35;
            ctx.beginPath();
            ctx.moveTo(px, midY);
            ctx.lineTo(px, midY - xTrue[j] * ampScale);
            ctx.stroke();
            ctx.globalAlpha = 1;
          }
          // Estimated stem
          const val = Math.max(-1.25, Math.min(1.25, estArr[j]));
          if (Math.abs(val) > 0.015) {
            ctx.strokeStyle = estColor;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(px, midY);
            ctx.lineTo(px, midY - val * ampScale);
            ctx.stroke();
            ctx.fillStyle = estColor;
            ctx.beginPath();
            ctx.arc(px, midY - val * ampScale, 2.4, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      };

      drawTrack(mid1, xL2, pal.amber);
      drawTrack(mid2, xL1, pal.accent);

      ctx.font = '600 10.5px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillStyle = pal.amber;
      ctx.fillText(`传统最小能量 L2 重构（误差 ${relL2.toFixed(0)}%，出现大量混叠毛刺）`, padL, 14);
      ctx.fillStyle = pal.accent;
      ctx.fillText(`压缩感知 L1 稀疏重构（误差 ${relL1.toFixed(0)}%，精准锁定 4 个真实尖峰 · 绿影=真值）`, padL, Math.round(height * 0.54));

      metricsEl.innerHTML = `
        <span class="af-sb-metric">欠采样维度<strong>M=${M} / N=${N} (${samplePct}%)</strong></span>
        <span class="af-sb-metric af-sb-metric--amber">L2 相对误差<strong>${relL2.toFixed(1)}%</strong></span>
        <span class="af-sb-metric af-sb-metric--emerald">L1 相对误差<strong>${relL1.toFixed(1)}%</strong></span>
      `;
    };

    const pctIn = controlsEl.querySelector('[data-c="pct"]');
    const lamIn = controlsEl.querySelector('[data-c="lam"]');
    pctIn.addEventListener('input', () => {
      samplePct = Number(pctIn.value);
      controlsEl.querySelector('[data-v="pct"]').textContent = `${samplePct}%`;
      redraw();
    });
    lamIn.addEventListener('input', () => {
      lambda = Number(lamIn.value);
      controlsEl.querySelector('[data-v="lam"]').textContent = lambda.toFixed(2);
      redraw();
    });
  } else if (demoType === 'sir_epidemic') {
    let beta = 0.38;
    let gamma = 0.12;
    let vaxPct = 0;

    controlsEl.innerHTML = `
      <div class="af-sb-ctrl">
        <label>传染率 β</label>
        <input type="range" min="0.08" max="0.95" step="0.02" value="${beta}" data-c="beta">
        <span class="af-sb-val" data-v="beta">${beta.toFixed(2)}</span>
      </div>
      <div class="af-sb-ctrl">
        <label>康复率 γ</label>
        <input type="range" min="0.04" max="0.45" step="0.01" value="${gamma}" data-c="gamma">
        <span class="af-sb-val" data-v="gamma">${gamma.toFixed(2)}</span>
      </div>
      <div class="af-sb-ctrl">
        <label>初始免疫 v₀</label>
        <input type="range" min="0" max="75" step="5" value="${vaxPct}" data-c="vax">
        <span class="af-sb-val" data-v="vax">${vaxPct}%</span>
      </div>
    `;

    redraw = () => {
      const { ctx, width, height } = setupCanvasContext(canvas);
      const pal = readThemePalette();
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, width, height);

      // RK4 solver for SIR model over t in [0, 100] days
      const days = 100;
      const dt = 0.5;
      const steps = Math.round(days / dt);
      const v0 = vaxPct / 100;
      let S = Math.max(0, 1 - v0 - 0.01);
      let I = 0.01;
      let R = v0;

      const sArr = [S];
      const iArr = [I];
      const rArr = [R];
      let peakI = I;
      let peakDay = 0;

      const deriv = (s, i) => ({
        ds: -beta * s * i,
        di: beta * s * i - gamma * i,
        dr: gamma * i,
      });

      for (let step = 1; step <= steps; step += 1) {
        const k1 = deriv(S, I);
        const k2 = deriv(S + 0.5 * dt * k1.ds, I + 0.5 * dt * k1.di);
        const k3 = deriv(S + 0.5 * dt * k2.ds, I + 0.5 * dt * k2.di);
        const k4 = deriv(S + dt * k3.ds, I + dt * k3.di);

        S = Math.max(0, S + (dt / 6) * (k1.ds + 2 * k2.ds + 2 * k3.ds + k4.ds));
        I = Math.max(0, I + (dt / 6) * (k1.di + 2 * k2.di + 2 * k3.di + k4.di));
        R = Math.min(1, Math.max(0, R + (dt / 6) * (k1.dr + 2 * k2.dr + 2 * k3.dr + k4.dr)));

        sArr.push(S);
        iArr.push(I);
        rArr.push(R);

        if (I > peakI) {
          peakI = I;
          peakDay = step * dt;
        }
      }

      const r0 = beta / Math.max(1e-4, gamma);
      const rEff = r0 * (1 - v0);
      const herdThreshold = r0 > 1 ? Math.max(0, (1 - 1 / r0) * 100) : 0;

      const padL = 38;
      const padR = 16;
      const padT = 24;
      const padB = 26;
      const toX = (idx) => padL + (idx / steps) * (width - padL - padR);
      const toY = (val) => padT + (1 - val) * (height - padT - padB);

      // Grid
      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 1;
      for (const yv of [0, 0.25, 0.5, 0.75, 1]) {
        const py = toY(yv);
        ctx.beginPath();
        ctx.moveTo(padL, py);
        ctx.lineTo(width - padR, py);
        ctx.stroke();
      }

      // Y ticks
      ctx.fillStyle = pal.ink3;
      ctx.font = '10px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'right';
      ctx.fillText('100%', padL - 5, toY(1) + 3);
      ctx.fillText('50%', padL - 5, toY(0.5) + 3);
      ctx.fillText('0%', padL - 5, toY(0) + 3);
      ctx.textAlign = 'center';
      ctx.fillText('Day 0', toX(0), height - 8);
      ctx.fillText('Day 50', toX(steps / 2), height - 8);
      ctx.fillText('Day 100', toX(steps), height - 8);

      // Area under I(t)
      ctx.fillStyle = pal.isDark ? 'rgba(251, 113, 133, 0.14)' : 'rgba(190, 18, 60, 0.10)';
      ctx.beginPath();
      ctx.moveTo(toX(0), toY(0));
      for (let idx = 0; idx <= steps; idx += 1) {
        ctx.lineTo(toX(idx), toY(iArr[idx]));
      }
      ctx.lineTo(toX(steps), toY(0));
      ctx.closePath();
      ctx.fill();

      const drawCurve = (arr, color, lw) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = lw;
        ctx.beginPath();
        for (let idx = 0; idx <= steps; idx += 1) {
          const px = toX(idx);
          const py = toY(arr[idx]);
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      };

      drawCurve(sArr, pal.accent, 2.0);
      drawCurve(rArr, pal.emerald, 2.0);
      drawCurve(iArr, pal.crimson, 2.5);

      // Peak marker
      const pkIdx = Math.round(peakDay / dt);
      const pkX = toX(pkIdx);
      const pkY = toY(peakI);
      ctx.fillStyle = pal.crimson;
      ctx.beginPath();
      ctx.arc(pkX, pkY, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '600 10.5px system-ui, -apple-system, sans-serif';
      ctx.textAlign = pkX > width - 110 ? 'right' : 'left';
      ctx.fillText(`感染峰 ${(peakI * 100).toFixed(1)}% (第${Math.round(peakDay)}天)`, pkX + (pkX > width - 110 ? -8 : 8), Math.max(padT + 10, pkY - 6));

      ctx.textAlign = 'left';
      ctx.fillStyle = pal.ink3;
      ctx.fillText('靛蓝=易感 S(t) · 绯红=感染 I(t) · 翠绿=康复/免疫 R(t)', padL, 14);

      const rCls = rEff > 1.05 ? 'af-sb-metric--crimson' : 'af-sb-metric--emerald';
      metricsEl.innerHTML = `
        <span class="af-sb-metric">基本再生数 R₀<strong>${r0.toFixed(2)}</strong></span>
        <span class="af-sb-metric ${rCls}">有效 R_eff<strong>${rEff.toFixed(2)} ${rEff <= 1 ? '(已阻断)' : '(爆发)'}</strong></span>
        <span class="af-sb-metric af-sb-metric--amber">群体免疫阈值<strong>${herdThreshold.toFixed(0)}%</strong></span>
      `;
    };

    const bIn = controlsEl.querySelector('[data-c="beta"]');
    const gIn = controlsEl.querySelector('[data-c="gamma"]');
    const vIn = controlsEl.querySelector('[data-c="vax"]');
    bIn.addEventListener('input', () => {
      beta = Number(bIn.value);
      controlsEl.querySelector('[data-v="beta"]').textContent = beta.toFixed(2);
      redraw();
    });
    gIn.addEventListener('input', () => {
      gamma = Number(gIn.value);
      controlsEl.querySelector('[data-v="gamma"]').textContent = gamma.toFixed(2);
      redraw();
    });
    vIn.addEventListener('input', () => {
      vaxPct = Number(vIn.value);
      controlsEl.querySelector('[data-v="vax"]').textContent = `${vaxPct}%`;
      redraw();
    });
  }

  redraw();
  const unbindObservers = bindThemeAndResize(containerEl, redraw);
  return () => {
    unbindObservers();
  };
}
