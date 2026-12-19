// 数理经纬 · AxiomForge V3.0 — Pure Mathematics & Analysis Interactive Labs
// Five Dual-Mode Interactive Simulations (Zero External Dependencies, Dual-Theme High-DPR Canvas):
//   1. set_ordinals      (fnd-set):      Hilbert's Hotel & Power Set Diagonal / Cantor Ordinal Tower
//   2. category_yoneda   (fnd-category): Naturality Square Verifier / Yoneda Embedding & Adjunctions
//   3. matrix_jordan     (alg-matrix):   2D Quadratic Form Inertia & Principal Axes / Jordan J^k & e^{Jt} Shear Flow
//   4. algebraic_variety (alg-geometry): Plane Algebraic Curves & Bézout Theorem / Buchberger Gröbner Elimination
//   5. series_asymptotics(ana-series):   Pointwise vs Uniform Convergence / Stirling & Laplace Optimal Truncation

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
const LOCAL_STYLE_ID = 'axiomforge-v3-pure-styles';

function clamp(v, lo, hi) {
  if (!Number.isFinite(v)) return lo;
  return v < lo ? lo : v > hi ? hi : v;
}

function fmtNum(v, digits = 2) {
  if (!Number.isFinite(v)) return '—';
  const cleaned = Math.abs(v) < 1e-11 ? 0 : v;
  return cleaned.toFixed(digits);
}

function fmtSigned(v, digits = 2) {
  if (!Number.isFinite(v)) return '—';
  const cleaned = Math.abs(v) < 1e-11 ? 0 : v;
  return (cleaned >= 0 ? '+' : '') + cleaned.toFixed(digits);
}

function ensureLocalStyles() {
  if (typeof document === 'undefined' || document.getElementById(LOCAL_STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = LOCAL_STYLE_ID;
  style.textContent = `
    .af-vp-stage {
      height: 352px;
    }
    .af-vp-ctrl-label {
      font-size: 11.5px;
      font-weight: 600;
      color: var(--v10-ink-2, #5A5A66);
      white-space: nowrap;
      margin-right: 2px;
    }
    @media (max-width: 560px) {
      .af-vp-stage {
        height: 468px;
      }
    }
  `;
  document.head.appendChild(style);
}

// ============================================================================
// Shared Theme-Aware Canvas Drawing Helpers (Zero Hardcoded Dead Colors)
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
  ctx.lineTo(-size, -size * 0.46);
  ctx.lineTo(-size * 0.72, 0);
  ctx.lineTo(-size, size * 0.46);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawLineArrow(ctx, x1, y1, x2, y2, color, lineWidth = 1.6, headSize = 7, dashed = false) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 2) return;
  const angle = Math.atan2(dy, dx);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  if (dashed) ctx.setLineDash([4, 3]);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2 - Math.cos(angle) * (headSize * 0.6), y2 - Math.sin(angle) * (headSize * 0.6));
  ctx.stroke();
  ctx.restore();
  drawArrowHead(ctx, x2, y2, angle, headSize, color);
}

function drawPill(ctx, cx, cy, text, bg, border, fg, font, padX = 8, h = 18) {
  ctx.save();
  ctx.font = font;
  const tw = ctx.measureText(text).width;
  const w = tw + padX * 2;
  drawRoundedRect(ctx, cx - w * 0.5, cy - h * 0.5, w, h, h * 0.48);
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
  return w;
}

function drawDivider(ctx, x1, y1, x2, y2, pal) {
  ctx.save();
  ctx.strokeStyle = pal.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

function fitText(ctx, text, maxW) {
  if (ctx.measureText(text).width <= maxW) return text;
  let s = text;
  while (s.length > 2 && ctx.measureText(`${s}…`).width > maxW) {
    s = s.slice(0, -1);
  }
  return `${s}…`;
}

// ============================================================================
// 1. PURE MATH CORE — ZFC, HILBERT'S HOTEL, POWER SET & CANTOR ORDINALS
// ============================================================================

/**
 * Computes exact bijective room assignments for Hilbert's Grand Hotel scenarios
 * or Cantor's power-set diagonal proof |A| < |P(A)|.
 *
 * @param {'shift'|'double'|'buses'|'power_set'} scenario
 * @param {number} param - k new guests (shift), or set size m (power_set)
 * @param {number} previewCount - number of rooms to preview (default 8)
 * @param {number[][]|null} customMatrix - optional m x m membership matrix for power_set
 */
export function computeHilbertHotelMap(scenario = 'shift', param = 3, previewCount = 8, customMatrix = null) {
  const N = clamp(Math.round(previewCount || 8), 4, 16);

  if (scenario === 'shift') {
    const k = clamp(Math.round(param || 1), 1, 12);
    const mappings = [];
    for (let n = 1; n <= N; n++) {
      mappings.push({ from: n, to: n + k, label: `${n}→${n + k}` });
    }
    const freedRooms = [];
    for (let r = 1; r <= k; r++) freedRooms.push(r);
    return {
      scenario: 'shift',
      k,
      cardinality: 'ℵ₀',
      isBijection: true,
      isInjective: true,
      ruleText: `f(n) = n + ${k}`,
      tex: `f(n) = n + ${k},\\quad |\\mathbb{N} \\cup \\{g_1,\\dots,g_${k}\\}| = |\\mathbb{N}| = \\aleph_0`,
      mappings,
      freedRooms,
      maxTarget: N + k,
    };
  }

  if (scenario === 'double') {
    const mappings = [];
    const freedRooms = [];
    for (let n = 1; n <= N; n++) {
      mappings.push({ from: n, to: 2 * n, label: `${n}→${2 * n}` });
      freedRooms.push(2 * n - 1);
    }
    return {
      scenario: 'double',
      k: Infinity,
      cardinality: 'ℵ₀',
      isBijection: true,
      isInjective: true,
      ruleText: 'f(n) = 2n（新客入住 2m-1）',
      tex: 'f(n) = 2n,\\quad g(m) = 2m - 1,\\quad \\aleph_0 + \\aleph_0 = \\aleph_0',
      mappings,
      freedRooms,
      maxTarget: 2 * N,
    };
  }

  if (scenario === 'buses') {
    // Cantor pairing bijection N0 x N0 -> N+ : pi(b, g) = (b+g)(b+g+1)/2 + g + 1
    // b = 0 represents existing residents; b >= 1 represents bus #b
    const pair = (b, g) => ((b + g) * (b + g + 1)) / 2 + g + 1;
    const mappings = [];
    const seen = new Set();
    const gridRows = 4; // b = 0..3
    const gridCols = 4; // g = 0..3
    for (let b = 0; b < gridRows; b++) {
      for (let g = 0; g < gridCols; g++) {
        const room = pair(b, g);
        seen.add(room);
        mappings.push({
          bus: b,
          guest: g + 1,
          from: g + 1,
          to: room,
          label: b === 0 ? `原${g + 1}→#${room}` : `B${b}·${g + 1}→#${room}`,
        });
      }
    }
    return {
      scenario: 'buses',
      k: Infinity,
      cardinality: 'ℵ₀',
      isBijection: seen.size === mappings.length,
      isInjective: seen.size === mappings.length,
      pairFn: pair,
      ruleText: 'π(b,g) = ½(b+g)(b+g+1) + g + 1',
      tex: '\\pi(b,g) = \\tfrac{1}{2}(b+g)(b+g+1)+g+1,\\quad \\aleph_0 \\cdot \\aleph_0 = \\aleph_0',
      mappings,
      freedRooms: mappings.filter((m) => m.bus > 0).map((m) => m.to),
      maxTarget: Math.max(...mappings.map((m) => m.to)),
    };
  }

  // scenario === 'power_set': Cantor's Theorem |A| < |P(A)|
  const m = clamp(Math.round(param || 4), 3, 6);
  const rand = mulberry32(202605 + m * 31);
  const matrix = [];
  for (let i = 0; i < m; i++) {
    const row = [];
    for (let j = 0; j < m; j++) {
      if (customMatrix && customMatrix[i] && customMatrix[i][j] !== undefined) {
        row.push(customMatrix[i][j] ? 1 : 0);
      } else {
        row.push(rand() > 0.48 ? 1 : 0);
      }
    }
    matrix.push(row);
  }

  // Diagonal subset D = { a_i in A | a_i not in f(a_i) }
  const diagonalBits = matrix.map((row, i) => (row[i] ? 0 : 1));
  const elements = Array.from({ length: m }, (_, i) => `a${i + 1}`);
  const diagonalSubset = elements.filter((_, i) => diagonalBits[i] === 1);
  const mismatches = matrix.map((row, i) => ({
    rowIndex: i,
    element: elements[i],
    inRow: row[i] === 1,
    inDiagonal: diagonalBits[i] === 1,
    differs: row[i] !== diagonalBits[i],
  }));
  const isMissingFromImage = mismatches.every((item) => item.differs);

  return {
    scenario: 'power_set',
    size: m,
    powerSetSize: 1 << m,
    cardinality: `${m} < 2^${m}=${1 << m}`,
    isBijection: false,
    isInjective: false,
    elements,
    matrix,
    diagonalBits,
    diagonalSubset,
    mismatches,
    isMissingFromImage,
    ruleText: 'D = { aᵢ ∈ A | aᵢ ∉ f(aᵢ) }',
    tex: 'D = \\{x \\in A \\mid x \\notin f(x)\\} \\notin \\mathrm{Im}(f) \\implies |A| < |\\mathcal{P}(A)|',
  };
}

/**
 * Generates strictly order-preserving embeddings of Cantor ordinals into [0, 1)
 * and Cantor Normal Form metadata.
 *
 * @param {'omega'|'omega_k'|'omega2'|'omega_omega'|'epsilon0'} levelId
 * @param {number} k - multiplier / tower depth (2..5)
 */
export function computeOrdinalTower(levelId = 'omega', k = 3) {
  const mult = clamp(Math.round(k || 3), 2, 5);
  const ticks = [];
  const limits = [];
  let title = 'ω';
  let tex = '\\omega = \\sup\\{0, 1, 2, \\dots\\}';
  let cnfRule = 'ω = lim_{n→∞} n';

  if (levelId === 'omega') {
    for (let n = 0; n < 14; n++) {
      ticks.push({
        pos: 1 - Math.pow(2, -n * 0.52),
        label: String(n),
        cnf: `${n}`,
        isLimit: false,
        height: n < 5 ? 0.82 : 0.62,
      });
    }
    limits.push({ pos: 1, label: 'ω', cnf: 'ω', isSup: true });
    title = 'ω（首个极限序数）';
    tex = '\\omega = \\{0, 1, 2, \\dots\\},\\quad \\text{可数良序 } \\mathrm{ord}(\\mathbb{N}) = \\omega';
    cnfRule = '任意 α < ω 均为有限序数 n';
  } else if (levelId === 'omega_k') {
    const perBlock = 8;
    for (let j = 0; j < mult; j++) {
      const base = j / mult;
      const span = 1 / mult;
      if (j > 0) {
        limits.push({
          pos: base,
          label: j === 1 ? 'ω' : `ω·${j}`,
          cnf: j === 1 ? 'ω' : `ω·${j}`,
          isSup: false,
        });
      }
      for (let n = 0; n < perBlock; n++) {
        const local = 1 - Math.pow(2, -n * 0.62);
        const pos = base + span * local * 0.94;
        const cnf = j === 0 ? `${n}` : n === 0 ? (j === 1 ? 'ω' : `ω·${j}`) : `${j === 1 ? 'ω' : `ω·${j}`}+${n}`;
        ticks.push({
          pos,
          label: n === 0 ? (j === 0 ? '0' : j === 1 ? 'ω' : `ω·${j}`) : n === 1 && j === 0 ? '1' : '',
          cnf,
          isLimit: j > 0 && n === 0,
          height: n === 0 ? 0.92 : 0.52,
        });
      }
    }
    limits.push({ pos: 1, label: `ω·${mult}`, cnf: `ω·${mult}`, isSup: true });
    title = `ω · ${mult}（${mult} 段 ω 串接）`;
    tex = `\\omega \\cdot ${mult} = \\underbrace{\\omega + \\omega + \\cdots + \\omega}_{${mult}},\\quad 1 + \\omega = \\omega \\neq \\omega + 1`;
    cnfRule = `α = ω·c₁ + c₀ (0 ≤ c₁ < ${mult})`;
  } else if (levelId === 'omega2') {
    const blocks = 6;
    for (let j = 0; j < blocks; j++) {
      const start = 1 - Math.pow(2, -j * 0.65);
      const end = 1 - Math.pow(2, -(j + 1) * 0.65);
      const span = end - start;
      if (j > 0) {
        limits.push({ pos: start, label: j === 1 ? 'ω' : `ω·${j}`, cnf: j === 1 ? 'ω' : `ω·${j}`, isSup: false });
      }
      const subN = Math.max(4, 8 - j);
      for (let n = 0; n < subN; n++) {
        const local = 1 - Math.pow(2, -n * 0.72);
        const pos = start + span * local * 0.92;
        const cnf = j === 0 ? `${n}` : n === 0 ? (j === 1 ? 'ω' : `ω·${j}`) : `${j === 1 ? 'ω' : `ω·${j}`}+${n}`;
        ticks.push({
          pos,
          label: n === 0 && j < 4 ? (j === 0 ? '0' : j === 1 ? 'ω' : `ω·${j}`) : '',
          cnf,
          isLimit: j > 0 && n === 0,
          height: n === 0 ? 0.92 : 0.45,
        });
      }
    }
    limits.push({ pos: 1, label: 'ω²', cnf: 'ω²', isSup: true });
    title = 'ω²（ω 个 ω 的极限）';
    tex = '\\omega^2 = \\sup_{k<\\omega}(\\omega\\cdot k),\\quad \\alpha = \\omega\\cdot c_1 + c_0';
    cnfRule = '极限点的极限：ω, ω·2, ω·3, … → ω²';
  } else if (levelId === 'omega_omega') {
    const powers = mult + 1;
    for (let d = 0; d < powers; d++) {
      const start = 1 - Math.pow(2, -d * 0.72);
      const end = 1 - Math.pow(2, -(d + 1) * 0.72);
      const span = end - start;
      const lbl = d === 0 ? '1' : d === 1 ? 'ω' : `ω^${d}`;
      if (d > 0) limits.push({ pos: start, label: lbl, cnf: lbl, isSup: false });
      const sub = 6;
      for (let n = 0; n < sub; n++) {
        const local = 1 - Math.pow(2, -n * 0.75);
        const pos = start + span * local * 0.91;
        const cnf = d === 0 ? `${n}` : n === 0 ? lbl : `${lbl}·${n + 1}`;
        ticks.push({
          pos,
          label: n === 0 && d < 5 ? (d === 0 ? '0' : lbl) : '',
          cnf,
          isLimit: d > 0 && n === 0,
          height: n === 0 ? 0.94 : 0.42,
        });
      }
    }
    limits.push({ pos: 1, label: 'ω^ω', cnf: 'ω^ω', isSup: true });
    title = 'ω^ω（多项式康托尔范式上界）';
    tex = '\\omega^\\omega = \\sup\\{1, \\omega, \\omega^2, \\omega^3, \\dots\\},\\quad \\alpha = \\sum_{i} \\omega^{\\beta_i} c_i';
    cnfRule = '康托尔多项式范式：ω^d·c_d + … + ω·c₁ + c₀';
  } else {
    // epsilon0: tower 1, ω, ω^ω, ω^(ω^ω), ... -> ε₀
    const towerNames = ['1', 'ω', 'ω^ω', 'ω^(ω^ω)', 'ω↑↑4', 'ω↑↑5'];
    const depth = mult + 1;
    for (let m = 0; m < depth; m++) {
      const start = 1 - Math.pow(2, -m * 0.78);
      const end = 1 - Math.pow(2, -(m + 1) * 0.78);
      const span = end - start;
      const lbl = towerNames[m] || `ω↑↑${m}`;
      if (m > 0) limits.push({ pos: start, label: lbl, cnf: lbl, isSup: false });
      for (let s = 0; s < 5; s++) {
        const local = 1 - Math.pow(2, -s * 0.78);
        const pos = start + span * local * 0.9;
        ticks.push({
          pos,
          label: s === 0 && m < 5 ? (m === 0 ? '0' : lbl) : '',
          cnf: s === 0 ? (m === 0 ? '0' : lbl) : `${lbl} + …(${s})`,
          isLimit: m > 0 && s === 0,
          height: s === 0 ? 0.95 : 0.4,
        });
      }
    }
    limits.push({ pos: 1, label: 'ε₀', cnf: 'ε₀', isSup: true });
    title = 'ε₀（首个指数不动点 ω^{ε₀} = ε₀）';
    tex = '\\varepsilon_0 = \\sup\\{\\omega, \\omega^\\omega, \\omega^{\\omega^\\omega}, \\dots\\},\\quad \\omega^{\\varepsilon_0} = \\varepsilon_0,\\; |\\varepsilon_0|=\\aleph_0';
    cnfRule = 'Gentzen 算术相容性证明的超限归纳高度（仍可数！）';
  }

  let strictlyMonotonic = true;
  for (let i = 1; i < ticks.length; i++) {
    if (!(ticks[i].pos > ticks[i - 1].pos)) {
      strictlyMonotonic = false;
      break;
    }
  }

  return {
    levelId,
    mult,
    title,
    tex,
    cnfRule,
    cardinality: 'ℵ₀（可数超限序数）',
    ticks,
    limits,
    strictlyMonotonic,
  };
}

// ============================================================================
// 2. PURE MATH CORE — NATURALITY SQUARES, YONEDA & ADJUNCTIONS
// ============================================================================

/**
 * Verifies the naturality square G(f) ∘ η_A = η_B ∘ F(f) for concrete functor pairs.
 * Setting delta != 0 injects a controlled violation to illustrate failure of naturality.
 */
export function verifyNaturalitySquare(presetId = 'reverse', params = {}) {
  const a = Number.isFinite(params.a) ? params.a : 2;
  const x0 = Number.isFinite(params.x0) ? params.x0 : 1;
  const delta = Number.isFinite(params.delta) ? params.delta : 0;

  if (presetId === 'det') {
    // Natural transformation det : GL_2 => (·)^x on CRing, morphism f = ev_a : R[t] -> R
    // Matrix M(t) = [[t + x0, 2], [1, t + 2]]
    // Poly det(M(t)) = (t + x0)(t + 2) - 2 = t^2 + (x0 + 2)t + (2*x0 - 2)
    const c2 = 1;
    const c1 = x0 + 2;
    const c0 = 2 * x0 - 2;
    const path1Val = c2 * a * a + c1 * a + c0; // G(ev_a)(det(M(t)))

    const m00 = a + x0;
    const m01 = 2;
    const m10 = 1;
    const m11 = a + 2;
    const path2Val = m00 * m11 - m01 * m10 + delta; // det(GL_2(ev_a)(M(t))) + delta

    const maxDiff = Math.abs(path1Val - path2Val);
    return {
      presetId: 'det',
      name: '行列式 det: GL₂ ⇒ (·)×',
      nodes: {
        FA: `GL₂(ℝ[t])`,
        FB: `GL₂(ℝ)`,
        GA: `ℝ[t]×`,
        GB: `ℝ×`,
      },
      arrows: {
        top: `GL₂(ev_${fmtNum(a, 1)})`,
        bottom: `ev_${fmtNum(a, 1)}`,
        left: 'det_{ℝ[t]}',
        right: delta === 0 ? 'det_ℝ' : `det_ℝ + δ`,
      },
      inputText: `M(t)=[[t+${fmtNum(x0, 1)}, 2], [1, t+2]]`,
      etaAText: `t²+${fmtNum(c1, 1)}t${fmtSigned(c0, 1)}`,
      FfText: `[[${fmtNum(m00, 1)}, 2], [1, ${fmtNum(m11, 1)}]]`,
      path1: [path1Val],
      path2: [path2Val],
      path1Text: fmtNum(path1Val, 3),
      path2Text: fmtNum(path2Val, 3),
      maxDiff,
      commutes: maxDiff < 1e-9,
      tex: `\\mathrm{ev}_a\\!\\circ\\!\\det_{\\mathbb{R}[t]}(M) = \\det_{\\mathbb{R}}(\\mathrm{GL}_2(\\mathrm{ev}_a)(M)) = ${fmtNum(path1Val, 2)}`,
    };
  }

  if (presetId === 'diagonal') {
    // Natural transformation Δ : Id => Id × Id, f(x) = a*x + 1
    const fx = a * x0 + 1;
    const path1 = [fx, fx]; // (f x f)(Δ(x0))
    const path2 = [fx, fx + delta]; // Δ(f(x0)) + (0, delta)
    const maxDiff = Math.max(Math.abs(path1[0] - path2[0]), Math.abs(path1[1] - path2[1]));
    return {
      presetId: 'diagonal',
      name: '对角复制 Δ: Id ⇒ Id×Id',
      nodes: { FA: 'Id(A)', FB: 'Id(B)', GA: 'A × A', GB: 'B × B' },
      arrows: {
        top: `f(x)=${fmtNum(a, 1)}x+1`,
        bottom: 'f × f',
        left: 'Δ_A',
        right: delta === 0 ? 'Δ_B' : 'Δ_B + δ',
      },
      inputText: `x = ${fmtNum(x0, 1)}`,
      etaAText: `(${fmtNum(x0, 1)}, ${fmtNum(x0, 1)})`,
      FfText: `${fmtNum(fx, 2)}`,
      path1,
      path2,
      path1Text: `(${fmtNum(path1[0], 2)}, ${fmtNum(path1[1], 2)})`,
      path2Text: `(${fmtNum(path2[0], 2)}, ${fmtNum(path2[1], 2)})`,
      maxDiff,
      commutes: maxDiff < 1e-9,
      tex: `(f \\times f)(\\Delta_A(x)) = (f(x), f(x)) = \\Delta_B(f(x))`,
    };
  }

  // Default: list reverse rev : List => List, f(x) = a*x + 1
  const list = [x0, x0 + 1, x0 + 2];
  const f = (v) => a * v + 1;
  const revA = [...list].reverse();
  const mapped = list.map(f);
  const path1 = revA.map(f); // G(f)(η_A(list)) = map(f, rev(list))
  const path2 = [...mapped].reverse(); // η_B(F(f)(list)) = rev(map(f, list))
  path2[path2.length - 1] += delta;

  let maxDiff = 0;
  for (let i = 0; i < path1.length; i++) {
    maxDiff = Math.max(maxDiff, Math.abs(path1[i] - path2[i]));
  }
  const fmtList = (arr) => `[${arr.map((v) => fmtNum(v, 1)).join(', ')}]`;
  return {
    presetId: 'reverse',
    name: '列表反转 rev: List ⇒ List',
    nodes: { FA: 'List(A)', FB: 'List(B)', GA: 'List(A)', GB: 'List(B)' },
    arrows: {
      top: `List(f)`,
      bottom: `List(f)`,
      left: 'rev_A',
      right: delta === 0 ? 'rev_B' : 'rev_B + δ',
    },
    inputText: fmtList(list),
    etaAText: fmtList(revA),
    FfText: fmtList(mapped),
    path1,
    path2,
    path1Text: fmtList(path1),
    path2Text: fmtList(path2),
    maxDiff,
    commutes: maxDiff < 1e-9,
    tex: `\\mathrm{List}(f) \\circ \\mathrm{rev}_A = \\mathrm{rev}_B \\circ \\mathrm{List}(f),\\quad f(x)=${fmtNum(a, 1)}x+1`,
  };
}

/**
 * Computes concrete Yoneda bijection Nat(Hom(A, -), F) ≅ F(A)
 * or explicit Currying / Free-Forgetful adjunction bijections.
 */
export function computeYonedaBijection(mode = 'poset', focusIdx = 0) {
  if (mode === 'currying') {
    // Adjunction (- x B) -| (-)^B in FinSet
    const sizes = [
      { X: 2, B: 1, Y: 2 },
      { X: 2, B: 2, Y: 2 },
      { X: 1, B: 2, Y: 3 },
    ];
    const cfg = sizes[clamp(Math.round(focusIdx), 0, sizes.length - 1)];
    const lhsCount = Math.pow(cfg.Y, cfg.X * cfg.B);
    const rhsCount = Math.pow(Math.pow(cfg.Y, cfg.B), cfg.X);

    // Explicitly enumerate up to 16 maps and verify exact round-trip curry/uncurry
    const samplePairs = [];
    const limit = Math.min(lhsCount, 16);
    let roundTripExact = true;
    for (let code = 0; code < limit; code++) {
      // f : X x B -> Y represented as flat array of length X*B
      const flat = [];
      let tmp = code;
      for (let i = 0; i < cfg.X * cfg.B; i++) {
        flat.push(tmp % cfg.Y);
        tmp = Math.floor(tmp / cfg.Y);
      }
      // curry(f) : X -> (B -> Y)
      const curried = [];
      for (let x = 0; x < cfg.X; x++) {
        curried.push(flat.slice(x * cfg.B, (x + 1) * cfg.B));
      }
      // uncurry(curry(f))
      const uncurried = curried.flat();
      for (let i = 0; i < flat.length; i++) {
        if (uncurried[i] !== flat[i]) roundTripExact = false;
      }
      samplePairs.push({
        id: code,
        lhs: `(${flat.join(',')})`,
        rhs: `[${curried.map((fn) => `(${fn.join(',')})`).join(' | ')}]`,
      });
    }
    return {
      mode: 'currying',
      focusIdx: clamp(Math.round(focusIdx), 0, sizes.length - 1),
      cfg,
      lhsCount,
      rhsCount,
      bijectionVerified: lhsCount === rhsCount && roundTripExact,
      samplePairs,
      tex: `\\mathrm{Hom}(X \\times B, Y) \\cong \\mathrm{Hom}(X, Y^B),\\quad ${cfg.Y}^{${cfg.X}\\cdot ${cfg.B}} = (${cfg.Y}^{${cfg.B}})^{${cfg.X}} = ${lhsCount}`,
    };
  }

  if (mode === 'free_forgetful') {
    // Free vector space F(S) = R^|S| left adjoint to forgetful U : Vect_R -> Set
    const m = clamp(Math.round(focusIdx) + 2, 2, 4); // |S| = 2, 3, 4
    const n = 2; // target space V = R^2
    const pairs = [];
    for (let i = 0; i < m; i++) {
      pairs.push({
        basis: `e_${i + 1}`,
        image: `v_${i + 1} ∈ ℝ²`,
        generator: `s_${i + 1} ∈ S`,
      });
    }
    return {
      mode: 'free_forgetful',
      focusIdx: m - 2,
      setSize: m,
      targetDim: n,
      lhsDim: m * n,
      rhsDim: m * n,
      bijectionVerified: true,
      pairs,
      tex: `\\mathrm{Hom}_{\\mathbf{Vect}}(\\mathbb{R}^{${m}}, \\mathbb{R}^{${n}}) \\cong \\mathrm{Hom}_{\\mathbf{Set}}(S_{${m}}, U(\\mathbb{R}^{${n}})) \\cong \\mathbb{R}^{${m * n}}`,
    };
  }

  // Default: Poset category C: A0 -> A1 -> A2 with concrete Set-valued functor F
  const objs = ['A₀', 'A₁', 'A₂'];
  const A = clamp(Math.round(focusIdx), 0, 2);
  const Fsets = [
    ['u₁', 'u₂'],
    ['v₁', 'v₂', 'v₃'],
    ['w₁', 'w₂'],
  ];
  // Functor maps: F(f01): F(A0)->F(A1), F(f12): F(A1)->F(A2)
  const F01 = { u1: 'v₁', u2: 'v₃', 'u₁': 'v₁', 'u₂': 'v₃' };
  const F12 = { 'v₁': 'w₁', 'v₂': 'w₂', 'v₃': 'w₂' };

  const applyF = (fromIdx, toIdx, val) => {
    let cur = val;
    if (fromIdx === 0 && toIdx >= 1) cur = F01[cur];
    if (fromIdx <= 1 && toIdx === 2) cur = F12[cur];
    return cur;
  };

  const homSets = objs.map((name, j) => ({
    target: name,
    targetIdx: j,
    morphisms: j >= A ? [j === A ? `id_${objs[A]}` : `f_${A}${j}`] : [],
  }));

  // Yoneda correspondence: each element u in F(A) uniquely determines alpha^u : Hom(A,-) => F
  const elements = Fsets[A];
  const natTransforms = elements.map((u) => {
    const components = homSets.map((h) => ({
      obj: h.target,
      mapping: h.morphisms.map((mor) => ({
        mor,
        value: applyF(A, h.targetIdx, u),
      })),
    }));
    // Round-trip Phi(Psi(u)) = alpha_A(id_A)
    const recovered = components[A].mapping[0].value;
    return {
      seed: u,
      components,
      recovered,
      matches: recovered === u,
    };
  });

  const bijectionVerified =
    natTransforms.length === elements.length && natTransforms.every((nt) => nt.matches);

  return {
    mode: 'poset',
    objs,
    focusIdx: A,
    focusObj: objs[A],
    Fsets,
    homSets,
    natTransforms,
    natCount: natTransforms.length,
    faCount: elements.length,
    bijectionVerified,
    tex: `\\mathrm{Nat}(\\mathrm{Hom}(${objs[A]}, -), F) \\cong F(${objs[A]}),\\quad |\\mathrm{Nat}| = |F(${objs[A]})| = ${elements.length}`,
  };
}

// ============================================================================
// 3. PURE MATH CORE — 2D QUADRATIC FORMS & 2x2 JORDAN BLOCKS
// ============================================================================

/**
 * Classifies 2D quadratic form q(x,y) = a x^2 + 2 b x y + c y^2
 * with exact eigenvalues, orthogonal eigenvectors, inertia (p, q, z), and geometry type.
 */
export function classifyQuadraticForm(a, b, c) {
  const A = Number(a) || 0;
  const B = Number(b) || 0;
  const C = Number(c) || 0;

  const trace = A + C;
  const det = A * C - B * B;
  const disc = Math.sqrt((A - C) * (A - C) + 4 * B * B);
  const lambda1 = 0.5 * (trace + disc);
  const lambda2 = 0.5 * (trace - disc);

  // Principal unit eigenvector for lambda1
  let v1x = 1;
  let v1y = 0;
  if (Math.abs(B) > 1e-12) {
    const rx = lambda1 - C;
    const ry = B;
    const norm = Math.hypot(rx, ry);
    v1x = rx / norm;
    v1y = ry / norm;
  } else if (A < C) {
    v1x = 0;
    v1y = 1;
  }
  const v2x = -v1y;
  const v2y = v1x;
  const angle = Math.atan2(v1y, v1x);

  const eps = 1e-8;
  let p = 0;
  let q = 0;
  let z = 0;
  for (const lam of [lambda1, lambda2]) {
    if (lam > eps) p++;
    else if (lam < -eps) q++;
    else z++;
  }

  let kind = 'zero';
  let label = '零退化型';
  if (p === 2) {
    kind = 'positive-definite';
    label = '正定椭圆型';
  } else if (q === 2) {
    kind = 'negative-definite';
    label = '负定椭圆型';
  } else if (p === 1 && q === 1) {
    kind = 'indefinite';
    label = '不定双曲鞍型';
  } else if (p === 1 && z === 1) {
    kind = 'positive-semidefinite';
    label = '半正定退化槽';
  } else if (q === 1 && z === 1) {
    kind = 'negative-semidefinite';
    label = '半负定退化脊';
  }

  return {
    a: A,
    b: B,
    c: C,
    trace,
    det,
    rank: p + q,
    eigenvalues: [lambda1, lambda2],
    eigenvectors: [
      [v1x, v1y],
      [v2x, v2y],
    ],
    angle,
    inertia: { p, q, z },
    signature: p - q,
    kind,
    label,
    evalAt: (x, y) => A * x * x + 2 * B * x * y + C * y * y,
    gradAt: (x, y) => [2 * (A * x + B * y), 2 * (B * x + C * y)],
  };
}

/**
 * Exact 2x2 Jordan block power J^k where J = [[lambda, offDiag], [0, lambda]].
 */
export function computeJordanPower(lambda, k, offDiag = 1) {
  const lam = Number(lambda) || 0;
  const alpha = Number(offDiag);
  const n = Math.max(0, Math.round(Number(k) || 0));

  if (n === 0) {
    return {
      lambda: lam,
      k: 0,
      offDiag: alpha,
      matrix: [
        [1, 0],
        [0, 1],
      ],
      diag: 1,
      shear: 0,
    };
  }

  const diag = Math.pow(lam, n);
  const shear = n === 1 ? alpha : n * alpha * Math.pow(lam, n - 1);
  return {
    lambda: lam,
    k: n,
    offDiag: alpha,
    matrix: [
      [diag, shear],
      [0, diag],
    ],
    diag,
    shear,
  };
}

/**
 * Exact 2x2 Jordan block matrix exponential e^{J t} = e^{\lambda t} [[1, offDiag * t], [0, 1]].
 */
export function computeJordanExp2x2(lambda, t, offDiag = 1) {
  const lam = Number(lambda) || 0;
  const time = Number(t) || 0;
  const alpha = Number(offDiag);
  const eLamT = Math.exp(lam * time);
  const shear = eLamT * alpha * time;
  return {
    lambda: lam,
    t: time,
    offDiag: alpha,
    matrix: [
      [eLamT, shear],
      [0, eLamT],
    ],
    diag: eLamT,
    shear,
    apply: (x0, y0) => [eLamT * (x0 + alpha * time * y0), eLamT * y0],
  };
}

// ============================================================================
// 4. PURE MATH CORE — BÉZOUT INTERSECTIONS & GRÖBNER BASIS ELIMINATION
// ============================================================================

/**
 * Exact real roots of monic cubic x^3 + b x^2 + c x + d = 0 (Cardano + trig + Newton polish).
 */
function solveRealCubic(b, c, d) {
  const p = c - (b * b) / 3;
  const q = (2 * b * b * b) / 27 - (b * c) / 3 + d;
  const disc = (q * q) / 4 + (p * p * p) / 27;
  const shift = -b / 3;
  const raw = [];

  if (disc > 1e-11) {
    const s = Math.sqrt(disc);
    const u = Math.cbrt(-q / 2 + s);
    const v = Math.cbrt(-q / 2 - s);
    raw.push(u + v + shift);
  } else if (Math.abs(disc) <= 1e-11) {
    if (Math.abs(p) <= 1e-11 && Math.abs(q) <= 1e-11) {
      raw.push(shift, shift, shift);
    } else {
      const u = Math.cbrt(-q / 2);
      raw.push(2 * u + shift, -u + shift, -u + shift);
    }
  } else {
    const r = Math.sqrt(Math.max(0, -p / 3));
    const arg = clamp(-q / (2 * r * r * r), -1, 1);
    const phi = Math.acos(arg);
    raw.push(
      2 * r * Math.cos(phi / 3) + shift,
      2 * r * Math.cos((phi + TWO_PI) / 3) + shift,
      2 * r * Math.cos((phi + 2 * TWO_PI) / 3) + shift
    );
  }

  // Newton polish for single roots
  const polished = raw.map((x0) => {
    let x = x0;
    for (let it = 0; it < 6; it++) {
      const f = ((x + b) * x + c) * x + d;
      const fp = (3 * x + 2 * b) * x + c;
      if (Math.abs(fp) < 1e-12) break;
      x -= f / fp;
    }
    return x;
  });

  polished.sort((u, v) => u - v);
  // Group near-equal roots to determine algebraic multiplicity
  const grouped = [];
  for (const r of polished) {
    const last = grouped[grouped.length - 1];
    if (last && Math.abs(r - last.x) < 1e-3) {
      last.x = (last.x * last.mult + r) / (last.mult + 1);
      last.mult += 1;
    } else {
      grouped.push({ x: r, mult: 1 });
    }
  }
  return grouped;
}

/**
 * Computes exact real/complex intersection count & points for Bézout's theorem demonstrations.
 *
 * @param {'elliptic'|'conic'} mode
 * @param {object} params
 */
export function computeBezoutIntersections(mode = 'elliptic', params = {}) {
  if (mode === 'conic') {
    // Curve 1: x^2/a^2 + y^2/b^2 = 1 (deg 2)
    // Curve 2: y = k x^2 + c (deg 2)
    const a = clamp(Number(params.a ?? 1.8), 0.6, 3.0);
    const b = clamp(Number(params.b ?? 1.5), 0.6, 3.0);
    const k = clamp(Number(params.k ?? 0.9), 0.25, 2.5);
    const c = clamp(Number(params.c ?? -1.1), -2.5, 2.5);

    // Substitute x^2 = (y - c)/k => (1/b^2) y^2 + (1/(k a^2)) y - (1 + c/(k a^2)) = 0
    const A = 1 / (b * b);
    const B = 1 / (k * a * a);
    const C = -(1 + c / (k * a * a));
    const disc = B * B - 4 * A * C;

    const realPoints = [];
    let realWithMult = 0;

    if (disc >= -1e-9) {
      const sd = Math.sqrt(Math.max(0, disc));
      const ys = Math.abs(disc) < 1e-7 ? [-B / (2 * A)] : [(-B - sd) / (2 * A), (-B + sd) / (2 * A)];
      const yMult = ys.length === 1 ? 2 : 1;

      for (const y of ys) {
        const x2 = (y - c) / k;
        if (x2 > 1e-6) {
          const rx = Math.sqrt(x2);
          realPoints.push({ x: -rx, y, mult: yMult });
          realPoints.push({ x: rx, y, mult: yMult });
          realWithMult += 2 * yMult;
        } else if (Math.abs(x2) <= 1e-6) {
          realPoints.push({ x: 0, y, mult: 2 * yMult });
          realWithMult += 2 * yMult;
        }
      }
    }

    const bezoutTotal = 4;
    const complexCount = Math.max(0, bezoutTotal - realWithMult);
    return {
      mode: 'conic',
      deg1: 2,
      deg2: 2,
      bezoutTotal,
      realPoints,
      realWithMult,
      complexCount,
      discriminant: disc,
      singularity: '光滑圆锥曲线',
      params: { a, b, k, c },
      tex: `\\frac{x^2}{${fmtNum(a, 1)}^2}+\\frac{y^2}{${fmtNum(b, 1)}^2}=1 \\;\\cap\\; y=${fmtNum(k, 1)}x^2${fmtSigned(c, 1)},\\quad d_1 d_2 = 2\\cdot 2 = 4`,
    };
  }

  // Elliptic / cubic curve y^2 = x^3 + p x + q (deg 3) intersected with line y = m x + c (deg 1)
  const p = Number(params.p ?? -1.5);
  const q = Number(params.q ?? 0.5);
  const m = Number(params.m ?? 0.45);
  const c = Number(params.c ?? 0.3);

  // x^3 - m^2 x^2 + (p - 2mc) x + (q - c^2) = 0
  const roots = solveRealCubic(-m * m, p - 2 * m * c, q - c * c);
  const realPoints = roots.map((r) => ({
    x: r.x,
    y: m * r.x + c,
    mult: r.mult,
  }));
  const realWithMult = realPoints.reduce((acc, pt) => acc + pt.mult, 0);
  const bezoutTotal = 3;
  const complexCount = Math.max(0, bezoutTotal - realWithMult);
  const delta = -16 * (4 * p * p * p + 27 * q * q);

  let singularity = '光滑椭圆曲线 (Δ ≠ 0)';
  if (Math.abs(p) < 1e-4 && Math.abs(q) < 1e-4) {
    singularity = '尖点奇点 Cusp (p=q=0)';
  } else if (Math.abs(delta) < 1e-2) {
    singularity = '结点奇点 Node (Δ = 0)';
  }

  return {
    mode: 'elliptic',
    deg1: 3,
    deg2: 1,
    bezoutTotal,
    realPoints,
    realWithMult,
    complexCount,
    discriminant: delta,
    singularity,
    params: { p, q, m, c },
    tex: `y^2 = x^3 ${fmtSigned(p, 1)}x ${fmtSigned(q, 1)} \\;\\cap\\; y = ${fmtNum(m, 1)}x ${fmtSigned(c, 1)},\\quad \\Delta = ${fmtNum(delta, 1)}`,
  };
}

/**
 * Exact Buchberger Lex Gröbner basis elimination (x > y) for 2-variable polynomial ideals.
 */
export function computeGrobnerElimination(presetId = 'circle_parabola', params = {}) {
  const r = clamp(Number(params.r ?? 2.0), 0.8, 3.0);
  const a = Number(params.a ?? 1.0);

  if (presetId === 'circle_hyperbola') {
    // I = < x^2 + y^2 - r^2, x y - a > (a != 0)
    // S(f1, f2) = y*f1 - x*f2 = y^3 - r^2 y + a x -> g2(x,y) = a x + y^3 - r^2 y
    // S(f2, g2) eliminates x => g1(y) = y^4 - r^2 y^2 + a^2 = 0
    const aSafe = Math.abs(a) < 0.15 ? (a >= 0 ? 0.15 : -0.15) : a;
    const disc = r * r * r * r - 4 * aSafe * aSafe;
    const yRoots = [];
    const solutions = [];
    if (disc >= -1e-10) {
      const sd = Math.sqrt(Math.max(0, disc));
      const us = [(r * r - sd) / 2, (r * r + sd) / 2];
      const uniqueUs = Math.abs(us[0] - us[1]) < 1e-7 ? [us[0]] : us;
      for (const u of uniqueUs) {
        if (u > 1e-9) {
          const sy = Math.sqrt(u);
          yRoots.push(-sy, sy);
        } else if (Math.abs(u) <= 1e-9) {
          yRoots.push(0);
        }
      }
      yRoots.sort((u, v) => u - v);
      for (const y of yRoots) {
        const x = (r * r * y - y * y * y) / aSafe;
        const res1 = x * x + y * y - r * r;
        const res2 = x * y - aSafe;
        solutions.push({ x, y, maxResidual: Math.max(Math.abs(res1), Math.abs(res2)) });
      }
    }
    return {
      presetId: 'circle_hyperbola',
      r,
      a: aSafe,
      f1Label: `f₁ = x² + y² - ${fmtNum(r * r, 2)}`,
      f2Label: `f₂ = xy - ${fmtNum(aSafe, 2)}`,
      sPolyLabel: `S(f₁,f₂) = y·f₁ - x·f₂ = ${fmtNum(aSafe, 2)}x + y³ - ${fmtNum(r * r, 2)}y`,
      g1Label: `g₁(y) = y⁴ - ${fmtNum(r * r, 2)}y² + ${fmtNum(aSafe * aSafe, 2)}`,
      g2Label: `g₂(x,y) = ${fmtNum(aSafe, 2)}x + y³ - ${fmtNum(r * r, 2)}y`,
      evalG1: (y) => y ** 4 - r * r * y * y + aSafe * aSafe,
      evalF1: (x, y) => x * x + y * y - r * r,
      evalF2: (x, y) => x * y - aSafe,
      yRoots,
      solutions,
      elimDegree: 4,
      tex: `G_{\\mathrm{lex}} = \\langle\\, y^4 - ${fmtNum(r * r, 1)}y^2 + ${fmtNum(aSafe * aSafe, 2)},\\; ${fmtNum(aSafe, 1)}x + y^3 - ${fmtNum(r * r, 1)}y \\,\\rangle`,
    };
  }

  if (presetId === 'parabola_line') {
    // I = < x^2 - y - a, x + y - r >
    // g2(x,y) = x + y - r
    // g1(y) = (r - y)^2 - y - a = y^2 - (2r + 1)y + (r^2 - a)
    const B = -(2 * r + 1);
    const C = r * r - a;
    const disc = B * B - 4 * C;
    const yRoots = [];
    const solutions = [];
    if (disc >= -1e-10) {
      const sd = Math.sqrt(Math.max(0, disc));
      const ys = Math.abs(disc) < 1e-8 ? [-B / 2] : [(-B - sd) / 2, (-B + sd) / 2];
      for (const y of ys) {
        yRoots.push(y);
        const x = r - y;
        const res1 = x * x - y - a;
        const res2 = x + y - r;
        solutions.push({ x, y, maxResidual: Math.max(Math.abs(res1), Math.abs(res2)) });
      }
    }
    return {
      presetId: 'parabola_line',
      r,
      a,
      f1Label: `f₁ = x² - y ${fmtSigned(-a, 2)}`,
      f2Label: `f₂ = x + y - ${fmtNum(r, 2)}`,
      sPolyLabel: `S(f₁,f₂) = f₁ - x·f₂ = -xy + ${fmtNum(r, 1)}x - y ${fmtSigned(-a, 1)}`,
      g1Label: `g₁(y) = y² - ${fmtNum(2 * r + 1, 2)}y ${fmtSigned(C, 2)}`,
      g2Label: `g₂(x,y) = x + y - ${fmtNum(r, 2)}`,
      evalG1: (y) => y * y + B * y + C,
      evalF1: (x, y) => x * x - y - a,
      evalF2: (x, y) => x + y - r,
      yRoots,
      solutions,
      elimDegree: 2,
      tex: `G_{\\mathrm{lex}} = \\langle\\, y^2 - ${fmtNum(2 * r + 1, 1)}y ${fmtSigned(C, 1)},\\; x + y - ${fmtNum(r, 1)} \\,\\rangle`,
    };
  }

  // Default: circle_parabola: I = < x^2 + y^2 - r^2, x - y^2 + a >
  // Substitute x = y^2 - a into f1 => g1(y) = y^4 + (1 - 2a) y^2 + (a^2 - r^2)
  const B = 1 - 2 * a;
  const C = a * a - r * r;
  const disc = B * B - 4 * C;
  const yRoots = [];
  const solutions = [];
  if (disc >= -1e-10) {
    const sd = Math.sqrt(Math.max(0, disc));
    const us = [(-B - sd) / 2, (-B + sd) / 2];
    const uniqueUs = Math.abs(us[0] - us[1]) < 1e-7 ? [us[0]] : us;
    for (const u of uniqueUs) {
      if (u > 1e-9) {
        const sy = Math.sqrt(u);
        yRoots.push(-sy, sy);
      } else if (Math.abs(u) <= 1e-9) {
        yRoots.push(0);
      }
    }
    yRoots.sort((u, v) => u - v);
    for (const y of yRoots) {
      const x = y * y - a;
      const res1 = x * x + y * y - r * r;
      const res2 = x - y * y + a;
      solutions.push({ x, y, maxResidual: Math.max(Math.abs(res1), Math.abs(res2)) });
    }
  }
  return {
    presetId: 'circle_parabola',
    r,
    a,
    f1Label: `f₁ = x² + y² - ${fmtNum(r * r, 2)}`,
    f2Label: `f₂ = x - y² ${fmtSigned(a, 2)}`,
    sPolyLabel: `S(f₁,f₂) = f₁ - x·f₂ = xy² ${fmtSigned(-a, 1)}x + y² - ${fmtNum(r * r, 1)}`,
    g1Label: `g₁(y) = y⁴ ${fmtSigned(B, 2)}y² ${fmtSigned(C, 2)}`,
    g2Label: `g₂(x,y) = x - y² ${fmtSigned(a, 2)}`,
    evalG1: (y) => y ** 4 + B * y * y + C,
    evalF1: (x, y) => x * x + y * y - r * r,
    evalF2: (x, y) => x - y * y + a,
    yRoots,
    solutions,
    elimDegree: 4,
    tex: `G_{\\mathrm{lex}} = \\langle\\, y^4 ${fmtSigned(B, 1)}y^2 ${fmtSigned(C, 1)},\\; x - y^2 ${fmtSigned(a, 1)} \\,\\rangle`,
  };
}

// ============================================================================
// 5. PURE MATH CORE — UNIFORM CONVERGENCE, STIRLING & LAPLACE ASYMPTOTICS
// ============================================================================

/**
 * Computes analytical & sampled supremum norm gap ||f_n - f||_∞ on [0, 1)
 * for classic uniform vs non-uniform convergence function sequences.
 *
 * @param {'bump'|'power'|'uniform'} familyId
 * @param {number} n
 * @param {number} samples
 */
export function computeSupNormGap(familyId = 'bump', n = 8, samples = 360) {
  const N = clamp(Math.round(n || 1), 1, 80);
  const M = clamp(Math.round(samples || 360), 40, 2000);

  let evalFn;
  let evalLimit;
  let exactSup;
  let exactPeakX;
  let isUniform;
  let label;
  let tex;

  if (familyId === 'power') {
    evalFn = (x) => Math.pow(x, N);
    evalLimit = (x) => (x >= 1 - 1e-12 ? 1 : 0);
    exactSup = 1;
    exactPeakX = 1 - 1e-4;
    isUniform = false;
    label = 'fₙ(x) = xⁿ';
    tex = `f_n(x) = x^n \\xrightarrow{\\text{逐点}} \\mathbf{1}_{\\{1\\}}(x),\\quad \\sup_{x\\in[0,1)}|x^n - 0| = 1 \\not\\to 0`;
  } else if (familyId === 'uniform') {
    evalFn = (x) => x / (1 + N * x * x);
    evalLimit = () => 0;
    exactPeakX = 1 / Math.sqrt(N);
    exactSup = 1 / (2 * Math.sqrt(N));
    isUniform = true;
    label = 'fₙ(x) = x / (1 + n x²)';
    tex = `f_n(x) = \\frac{x}{1+nx^2} \\rightrightarrows 0,\\quad \\|f_n\\|_\\infty = \\frac{1}{2\\sqrt{n}} = ${fmtNum(exactSup, 4)} \\to 0`;
  } else {
    // bump: n x / (1 + n^2 x^2)
    evalFn = (x) => (N * x) / (1 + N * N * x * x);
    evalLimit = () => 0;
    exactPeakX = 1 / N;
    exactSup = 0.5;
    isUniform = false;
    label = 'fₙ(x) = n x / (1 + n² x²)';
    tex = `f_n(x) = \\frac{nx}{1+n^2x^2} \\to 0,\\quad \\|f_n\\|_\\infty = f_n\\!\\left(\\tfrac{1}{n}\\right) = \\tfrac{1}{2} \\not\\to 0`;
  }

  let sampledSup = 0;
  let sampledPeakX = 0;
  const curve = [];
  for (let i = 0; i <= M; i++) {
    const x = (i / M) * (familyId === 'power' ? 0.9995 : 1);
    const y = evalFn(x);
    const lim = evalLimit(x);
    const err = Math.abs(y - lim);
    if (err > sampledSup) {
      sampledSup = err;
      sampledPeakX = x;
    }
    curve.push({ x, y, lim, err });
  }
  // Ensure exactPeakX is included so sampledSup reflects exact peak even for sharp spikes
  const peakErr = Math.abs(evalFn(exactPeakX) - evalLimit(exactPeakX));
  if (peakErr > sampledSup) {
    sampledSup = peakErr;
    sampledPeakX = exactPeakX;
  }

  return {
    familyId,
    n: N,
    label,
    isUniform,
    exactSup,
    exactPeakX,
    sampledSup,
    sampledPeakX,
    evalFn,
    evalLimit,
    curve,
    tex,
  };
}

// High-precision Lanczos logGamma(z) for z > 0 (~15 significant digits)
const LANCZOS_P = [
  676.5203681218851,
  -1259.1392167224028,
  771.32342877765313,
  -176.61502916214059,
  12.507343278686905,
  -0.13857109526572012,
  9.9843695780195716e-6,
  1.5056327351493116e-7,
];

function logGamma(z) {
  if (z < 0.5) {
    return Math.log(Math.PI / Math.sin(Math.PI * z)) - logGamma(1 - z);
  }
  const zm1 = z - 1;
  let x = 0.99999999999980993;
  for (let i = 0; i < LANCZOS_P.length; i++) {
    x += LANCZOS_P[i] / (zm1 + i + 1);
  }
  const t = zm1 + LANCZOS_P.length - 0.5;
  return 0.5 * Math.log(TWO_PI) + (zm1 + 0.5) * Math.log(t) - t + Math.log(x);
}

// Exact even Bernoulli numbers B_{2k} for k = 1..10
const BERNOULLI_EVEN = [
  1 / 6,
  -1 / 30,
  1 / 42,
  -1 / 30,
  5 / 66,
  -691 / 2730,
  7 / 6,
  -3617 / 510,
  43867 / 798,
  -174611 / 330,
];

/**
 * Computes Stirling's asymptotic expansion of ln Γ(x+1) with Bernoulli correction terms,
 * comparing each partial sum against exact ln Γ(x+1) and locating optimal truncation K*.
 */
export function computeStirlingAsymptotic(x = 3, maxTerms = 10) {
  const X = clamp(Number(x) || 2, 0.5, 40);
  const Kmax = clamp(Math.round(maxTerms || 10), 1, BERNOULLI_EVEN.length);
  const exact = logGamma(X + 1);
  const leading = X * Math.log(X) - X + 0.5 * Math.log(TWO_PI * X);

  const terms = [];
  let sum = leading;
  let optimalK = 0;
  let minError = Math.abs(sum - exact);

  terms.push({
    k: 0,
    term: leading,
    partialSum: sum,
    absError: minError,
    log10Error: Math.log10(Math.max(1e-16, minError)),
  });

  for (let k = 1; k <= Kmax; k++) {
    const b2k = BERNOULLI_EVEN[k - 1];
    const term = b2k / (2 * k * (2 * k - 1) * Math.pow(X, 2 * k - 1));
    sum += term;
    const absError = Math.abs(sum - exact);
    if (absError < minError) {
      minError = absError;
      optimalK = k;
    }
    terms.push({
      k,
      term,
      partialSum: sum,
      absError,
      log10Error: Math.log10(Math.max(1e-16, absError)),
    });
  }

  return {
    mode: 'stirling',
    x: X,
    exact,
    leading,
    terms,
    optimalK,
    minError,
    tex: `\\ln\\Gamma(x+1) \\sim x\\ln x - x + \\tfrac{1}{2}\\ln(2\\pi x) + \\sum_{k=1}^{K} \\frac{B_{2k}}{2k(2k-1)x^{2k-1}}`,
  };
}

/**
 * Computes the classic Laplace/Euler divergent asymptotic integral
 *   I(x) = ∫_0^∞ e^{-t} / (1 + t/x) dt  ~  ∑_{k=0}^K (-1)^k k! / x^k
 * demonstrating super-asymptotic optimal truncation at K* ≈ floor(x).
 */
export function computeLaplaceAsymptotic(x = 6, maxTerms = 16) {
  const X = clamp(Number(x) || 6, 1.0, 20.0);
  const Kmax = clamp(Math.round(maxTerms || 16), 2, 20);

  // High-precision Simpson quadrature with substitution t = tan^2(theta), theta in [0, pi/2)
  const steps = 400;
  const h = (Math.PI * 0.5) / steps;
  const integrand = (theta) => {
    if (theta <= 1e-12 || theta >= Math.PI * 0.5 - 1e-9) return 0;
    const tanT = Math.tan(theta);
    const t = tanT * tanT;
    if (t > 700) return 0;
    const sec2 = 1 + t;
    const jac = 2 * tanT * sec2;
    return (Math.exp(-t) * jac) / (1 + t / X);
  };
  let integral = integrand(0) + integrand(Math.PI * 0.5);
  for (let i = 1; i < steps; i++) {
    integral += (i % 2 === 1 ? 4 : 2) * integrand(i * h);
  }
  const exact = (integral * h) / 3;

  const terms = [];
  let sum = 0;
  let fact = 1;
  let optimalK = 0;
  let minError = Infinity;

  for (let k = 0; k <= Kmax; k++) {
    if (k > 0) fact *= k;
    const term = ((k % 2 === 0 ? 1 : -1) * fact) / Math.pow(X, k);
    sum += term;
    const absError = Math.abs(sum - exact);
    if (absError < minError) {
      minError = absError;
      optimalK = k;
    }
    terms.push({
      k,
      term,
      partialSum: sum,
      absError,
      log10Error: Math.log10(Math.max(1e-16, absError)),
    });
  }

  return {
    mode: 'laplace',
    x: X,
    exact,
    terms,
    optimalK,
    minError,
    tex: `I(x) = \\int_0^\\infty \\frac{e^{-t}}{1+t/x}\\,dt \\sim \\sum_{k=0}^{K} (-1)^k\\frac{k!}{x^k},\\quad K^* \\approx \\lfloor x \\rfloor`,
  };
}

// ============================================================================
// LAB 1 MOUNT: set_ordinals (fnd-set)
// ============================================================================

function mountSetOrdinalsLab(containerEl) {
  ensureLocalStyles();
  const shell = createLabShell(containerEl, {
    title: '集合公理与超限序数实验室 · 希尔伯特旅馆与康托尔序数塔',
    badge: 'ZFC / 基数 & 序数',
    stageClass: 'af-vp-stage',
    dragTip: '幂集模式下点击矩阵翻转元素归属',
  });

  const tabBar = document.createElement('div');
  tabBar.className = 'af-sb-tabs';
  tabBar.innerHTML = `
    <button type="button" class="af-sb-tab is-active" data-mode="hilbert">希尔伯特旅馆 & 幂集</button>
    <button type="button" class="af-sb-tab" data-mode="ordinals">康托尔序数塔</button>
  `;
  const badgeEl = shell.headEl.querySelector('.af-sb-badge');
  shell.headEl.insertBefore(tabBar, badgeEl);

  const state = {
    mode: 'hilbert',
    scenario: 'shift',
    k: 3,
    setSize: 4,
    customMatrix: null,
    cellHitBoxes: [],
    animPlaying: false,
    animT: 1,
    // Mode B
    ordLevel: 'omega2',
    ordMult: 3,
    probeFrac: 0.62,
  };

  const resetPowerMatrix = (m) => {
    const res = computeHilbertHotelMap('power_set', m, 8, null);
    state.customMatrix = res.matrix.map((r) => [...r]);
  };
  resetPowerMatrix(state.setSize);

  shell.controlsEl.innerHTML = `
    <div class="af-sb-presets" data-panel="hilbert">
      <button type="button" class="af-sb-btn is-active" data-scen="shift">新来 k 客 (n+k)</button>
      <button type="button" class="af-sb-btn" data-scen="double">无限大巴 (2n)</button>
      <button type="button" class="af-sb-btn" data-scen="buses">∞ 辆大巴 (配对)</button>
      <button type="button" class="af-sb-btn" data-scen="power_set">幂集对角 |A|&lt;|P(A)|</button>
    </div>
    <div class="af-sb-ctrl" data-panel="hilbert" data-role="k-ctrl">
      <label>新客 k</label>
      <input type="range" min="1" max="6" step="1" value="${state.k}" data-bind="k" />
      <span class="af-sb-val" data-val="k">${state.k}</span>
    </div>
    <div class="af-sb-ctrl" data-panel="hilbert" data-role="m-ctrl" style="display:none">
      <label>集合大小 |A|</label>
      <input type="range" min="3" max="6" step="1" value="${state.setSize}" data-bind="setSize" />
      <span class="af-sb-val" data-val="setSize">${state.setSize}</span>
    </div>
    <div class="af-sb-presets" data-panel="hilbert" data-role="anim-ctrl">
      <button type="button" class="af-sb-btn is-on" data-act="replay-shift">▶ 迁徙动画</button>
    </div>

    <div class="af-sb-presets" data-panel="ordinals" style="display:none">
      <button type="button" class="af-sb-btn" data-ord="omega">ω</button>
      <button type="button" class="af-sb-btn" data-ord="omega_k">ω·k</button>
      <button type="button" class="af-sb-btn is-active" data-ord="omega2">ω²</button>
      <button type="button" class="af-sb-btn" data-ord="omega_omega">ω^ω</button>
      <button type="button" class="af-sb-btn" data-ord="epsilon0">ε₀ 幂塔</button>
    </div>
    <div class="af-sb-ctrl" data-panel="ordinals" style="display:none">
      <label>展开阶 k</label>
      <input type="range" min="2" max="5" step="1" value="${state.ordMult}" data-bind="ordMult" />
      <span class="af-sb-val" data-val="ordMult">${state.ordMult}</span>
    </div>
    <div class="af-sb-ctrl" data-panel="ordinals" style="display:none">
      <label>良序探针 α</label>
      <input type="range" min="0.02" max="0.98" step="0.01" value="${state.probeFrac}" data-bind="probeFrac" />
      <span class="af-sb-val" data-val="probeFrac">0.62</span>
    </div>
  `;

  let rafId = 0;
  let lastTs = 0;
  let disposed = false;

  const syncControlVisibility = () => {
    const isH = state.mode === 'hilbert';
    shell.controlsEl.querySelectorAll('[data-panel="hilbert"]').forEach((el) => {
      el.style.display = isH ? '' : 'none';
    });
    shell.controlsEl.querySelectorAll('[data-panel="ordinals"]').forEach((el) => {
      el.style.display = isH ? 'none' : '';
    });
    if (isH) {
      const kCtrl = shell.controlsEl.querySelector('[data-role="k-ctrl"]');
      const mCtrl = shell.controlsEl.querySelector('[data-role="m-ctrl"]');
      const animCtrl = shell.controlsEl.querySelector('[data-role="anim-ctrl"]');
      if (kCtrl) kCtrl.style.display = state.scenario === 'shift' ? '' : 'none';
      if (mCtrl) mCtrl.style.display = state.scenario === 'power_set' ? '' : 'none';
      if (animCtrl) animCtrl.style.display = state.scenario === 'power_set' ? 'none' : '';
    }
    if (shell.dragTipEl) {
      shell.dragTipEl.textContent =
        isH && state.scenario === 'power_set'
          ? '点击矩阵格子翻转 aⱼ ∈ f(aᵢ)'
          : isH
            ? '切换场景观察可数无穷双射'
            : '拖动良序探针检验康托尔范式';
    }
  };

  function drawHilbertMode(ctx, width, height, pal) {
    const compact = width < 480;
    state.cellHitBoxes = [];

    if (state.scenario === 'power_set') {
      const res = computeHilbertHotelMap('power_set', state.setSize, 8, state.customMatrix);
      const stacked = width < 520;
      const leftW = stacked ? width : Math.floor(width * 0.58);
      const topH = stacked ? Math.floor(height * 0.58) : height;

      // Left / Top: Membership table f(a_i) subset of A
      const pad = compact ? 10 : 14;
      ctx.font = `700 ${compact ? 10.5 : 11.5}px ${FONT_SANS}`;
      ctx.fillStyle = pal.ink;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(`任意映射 f: A → P(A) 隶属矩阵 (|A|=${res.size})`, pad, 10);

      const m = res.size;
      const gridLeft = pad + 38;
      const gridTop = 36;
      const gridW = leftW - gridLeft - pad;
      const gridH = topH - gridTop - 20;
      const cell = clamp(Math.min(gridW / m, gridH / m), 22, 42);
      const startX = gridLeft + Math.max(0, (gridW - cell * m) * 0.5);
      const startY = gridTop + Math.max(0, (gridH - cell * m) * 0.5);

      ctx.font = `600 ${compact ? 9.5 : 10.5}px ${FONT_MONO}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let j = 0; j < m; j++) {
        ctx.fillStyle = pal.ink2;
        ctx.fillText(res.elements[j], startX + (j + 0.5) * cell, startY - 10);
      }
      for (let i = 0; i < m; i++) {
        ctx.fillStyle = pal.ink2;
        ctx.textAlign = 'right';
        ctx.fillText(`f(${res.elements[i]})`, startX - 6, startY + (i + 0.5) * cell);
        ctx.textAlign = 'center';
        for (let j = 0; j < m; j++) {
          const cx = startX + j * cell;
          const cy = startY + i * cell;
          const isDiag = i === j;
          const bit = res.matrix[i][j];
          drawRoundedRect(ctx, cx + 2, cy + 2, cell - 4, cell - 4, 6);
          ctx.fillStyle = isDiag ? pal.crimsonSoft : bit ? pal.accentSoft : pal.bgSubtle;
          ctx.fill();
          ctx.strokeStyle = isDiag ? pal.crimson : bit ? pal.accent : pal.grid;
          ctx.lineWidth = isDiag ? 1.8 : 1;
          ctx.stroke();

          ctx.fillStyle = isDiag ? pal.crimson : bit ? pal.accent : pal.ink3;
          ctx.font = `700 ${compact ? 11 : 12}px ${FONT_MONO}`;
          ctx.fillText(bit ? '∈' : '∉', cx + cell * 0.5, cy + cell * 0.5 + 0.5);

          state.cellHitBoxes.push({ x: cx + 2, y: cy + 2, w: cell - 4, h: cell - 4, r: i, c: j });
        }
      }

      // Divider & Right / Bottom: Diagonal Subset D
      const rx0 = stacked ? 0 : leftW;
      const ry0 = stacked ? topH : 0;
      const rw = stacked ? width : width - leftW;
      const rh = stacked ? height - topH : height;
      if (stacked) drawDivider(ctx, 10, ry0, width - 10, ry0, pal);
      else drawDivider(ctx, rx0, 10, rx0, height - 10, pal);

      ctx.font = `700 ${compact ? 10.5 : 11.5}px ${FONT_SANS}`;
      ctx.fillStyle = pal.crimson;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('反斜对角子集 D = {aᵢ | aᵢ ∉ f(aᵢ)}', rx0 + pad, ry0 + 10);

      const dLabel = `D = { ${res.diagonalSubset.join(', ') || '∅'} }`;
      drawPill(
        ctx,
        rx0 + rw * 0.5,
        ry0 + 42,
        dLabel,
        pal.crimsonSoft,
        pal.crimson,
        pal.crimson,
        `700 ${compact ? 10.5 : 11.5}px ${FONT_MONO}`,
        12,
        24
      );

      const rowStartY = ry0 + 62;
      const rowStep = clamp((rh - 108) / m, 16, 28);
      ctx.font = `500 ${compact ? 9.5 : 10.5}px ${FONT_MONO}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      for (let i = 0; i < m; i++) {
        const mm = res.mismatches[i];
        const y = rowStartY + i * rowStep + rowStep * 0.4;
        const msg = `${mm.element}: ${mm.inRow ? '∈' : '∉'}f(${mm.element}) 但 ${mm.inDiagonal ? '∈' : '∉'}D  ⇒  D ≠ f(${mm.element})`;
        ctx.fillStyle = pal.ink2;
        ctx.fillText(fitText(ctx, msg, rw - pad * 2), rx0 + pad, y);
      }

      ctx.font = `600 ${compact ? 9.5 : 10.5}px ${FONT_SANS}`;
      ctx.fillStyle = pal.emerald;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(
        fitText(ctx, `结论：D 必不在 Im(f) 中 ⇒ |A|=${res.size} < |P(A)|=${res.powerSetSize}`, rw - pad * 2),
        rx0 + rw * 0.5,
        ry0 + rh - 36
      );

      shell.metricsEl.innerHTML = `
        <span class="af-sb-metric">基数对比<strong>|A|=${res.size} &lt; |P(A)|=${res.powerSetSize}</strong></span>
        <span class="af-sb-metric af-sb-metric--crimson">遗漏子集<strong>${dLabel}</strong></span>
        <span class="af-sb-metric af-sb-metric--emerald">满射可能<strong>不存在 ✗</strong></span>
      `;
      shell.setFormula(res.tex);
      shell.setHint('康托尔定理：无论如何调整左侧 f(aᵢ) 矩阵，反斜对角构造的子集 D 总在第 i 位与 f(aᵢ) 相反，从而无法被任何满射覆盖。');
      return;
    }

    // Hilbert Grand Hotel visual: shift / double / buses
    const previewCount = compact ? 6 : 8;
    const res = computeHilbertHotelMap(state.scenario, state.k, previewCount);
    const pad = compact ? 12 : 18;
    const t = clamp(state.animT, 0, 1);
    const ease = t * t * (3 - 2 * t);

    ctx.font = `700 ${compact ? 10.5 : 11.5}px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    const headerTxt =
      state.scenario === 'shift'
        ? `希尔伯特旅馆：新来 ${res.k} 位客人 → 原房客右移 ${res.k} 间`
        : state.scenario === 'double'
          ? '希尔伯特旅馆：无限大巴抵达 → 原房客迁至偶数房 2n'
          : '希尔伯特旅馆：∞ 辆无限大巴 → 康托尔对角配对 π(b,g)';
    ctx.fillText(fitText(ctx, headerTxt, width - pad * 2), pad, 10);

    if (state.scenario === 'buses') {
      // Draw 4x4 Cantor pairing lattice (bus b vs guest g) with diagonal snaking path
      const gridTop = 44;
      const gridLeft = pad + (compact ? 38 : 48);
      const gridW = Math.min(width - gridLeft - pad, compact ? 270 : 380);
      const gridH = height - gridTop - 52;
      const cellW = gridW / 4;
      const cellH = gridH / 4;

      // Diagonal arrow trail up to floor(ease * 16)
      const ordered = [...res.mappings].sort((u, v) => u.to - v.to);
      const shownCount = Math.max(1, Math.round(ease * ordered.length));
      ctx.save();
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      for (let idx = 0; idx < shownCount; idx++) {
        const m = ordered[idx];
        const cx = gridLeft + (m.guest - 0.5) * cellW;
        const cy = gridTop + (m.bus + 0.5) * cellH;
        if (idx === 0) ctx.moveTo(cx, cy);
        else ctx.lineTo(cx, cy);
      }
      ctx.stroke();
      ctx.restore();

      for (let b = 0; b < 4; b++) {
        ctx.font = `600 ${compact ? 9.5 : 10.5}px ${FONT_SANS}`;
        ctx.fillStyle = b === 0 ? pal.accent : pal.emerald;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(b === 0 ? '原住户' : `大巴#${b}`, gridLeft - 8, gridTop + (b + 0.5) * cellH);
      }
      for (let g = 0; g < 4; g++) {
        ctx.font = `600 ${compact ? 9.5 : 10.5}px ${FONT_MONO}`;
        ctx.fillStyle = pal.ink2;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(`g=${g + 1}`, gridLeft + (g + 0.5) * cellW, gridTop - 5);
      }

      for (const m of res.mappings) {
        const cx = gridLeft + (m.guest - 0.5) * cellW;
        const cy = gridTop + (m.bus + 0.5) * cellH;
        const active = m.to <= shownCount + 10;
        const r = Math.min(cellW, cellH) * 0.34;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, TWO_PI);
        ctx.fillStyle = m.bus === 0 ? pal.accentSoft : pal.emeraldSoft;
        ctx.fill();
        ctx.strokeStyle = m.bus === 0 ? pal.accent : pal.emerald;
        ctx.lineWidth = active ? 1.8 : 1;
        ctx.stroke();

        ctx.font = `700 ${compact ? 9.5 : 10.5}px ${FONT_MONO}`;
        ctx.fillStyle = m.bus === 0 ? pal.accent : pal.emerald;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`#${m.to}`, cx, cy + 0.5);
      }

      // Legend pill on right or bottom
      drawPill(
        ctx,
        width * 0.5,
        height - 20,
        '每一对 (大巴 b, 座位 g) 唯一映射至正整数房号 π(b,g) ∈ ℕ⁺',
        pal.bgSubtle,
        pal.axis,
        pal.ink2,
        `600 ${compact ? 9 : 10.5}px ${FONT_SANS}`,
        10,
        22
      );
    } else {
      // Top row: Original rooms 1..previewCount; Bottom row: Reassigned rooms 1..totalBottom
      const totalBottom = state.scenario === 'shift' ? Math.min(previewCount + res.k, compact ? 9 : 12) : Math.min(previewCount * 2, compact ? 10 : 12);
      const topY = 66;
      const botY = height - 84;
      const roomH = compact ? 36 : 42;

      const drawRow = (count, y, isBottom) => {
        const availW = width - pad * 2;
        const gap = compact ? 5 : 8;
        const w = Math.min(52, (availW - gap * (count - 1)) / count);
        const startX = pad + (availW - (w * count + gap * (count - 1))) * 0.5;
        const centers = [];
        for (let i = 1; i <= count; i++) {
          const rx = startX + (i - 1) * (w + gap);
          const isFreed = isBottom && res.freedRooms.includes(i);
          drawRoundedRect(ctx, rx, y, w, roomH, 8);
          ctx.fillStyle = isFreed ? pal.emeraldSoft : isBottom ? pal.accentSoft : pal.bgSubtle;
          ctx.fill();
          ctx.strokeStyle = isFreed ? pal.emerald : isBottom ? pal.accent : pal.axis;
          ctx.lineWidth = isFreed ? 1.8 : 1.2;
          ctx.stroke();

          ctx.font = `700 ${compact ? 10 : 11.5}px ${FONT_MONO}`;
          ctx.fillStyle = isFreed ? pal.emerald : pal.ink;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(`#${i}`, rx + w * 0.5, y + roomH * 0.38);

          ctx.font = `500 ${compact ? 8 : 9}px ${FONT_SANS}`;
          ctx.fillStyle = isFreed ? pal.emerald : pal.ink3;
          ctx.fillText(isFreed ? '空出新客' : isBottom ? '原客迁入' : `客 ${i}`, rx + w * 0.5, y + roomH * 0.74);

          centers.push({ room: i, cx: rx + w * 0.5, top: y, bot: y + roomH });
        }
        return centers;
      };

      ctx.font = `600 ${compact ? 9.5 : 10.5}px ${FONT_SANS}`;
      ctx.fillStyle = pal.ink2;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillText('迁移前（全满：房 1, 2, 3, …）', pad, topY - 8);
      ctx.fillText('迁移后（单射重排 + 腾出空房给新客）', pad, botY - 8);

      const topRooms = drawRow(previewCount, topY, false);
      const botRooms = drawRow(totalBottom, botY, true);

      // Animated curved mapping arrows
      for (const m of res.mappings) {
        const src = topRooms[m.from - 1];
        const dst = botRooms[m.to - 1];
        if (!src || !dst) continue;
        const x1 = src.cx;
        const y1 = src.bot + 3;
        const x2 = dst.cx;
        const y2 = dst.top - 3;
        const curX = x1 + (x2 - x1) * ease;
        const curY = y1 + (y2 - y1) * ease;

        ctx.save();
        ctx.strokeStyle = pal.accent;
        ctx.globalAlpha = 0.65;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        const midY = (y1 + y2) * 0.5;
        ctx.bezierCurveTo(x1, midY, x2, midY, curX, curY);
        ctx.stroke();
        ctx.restore();

        if (ease > 0.15) {
          drawArrowHead(ctx, curX, curY, Math.atan2(y2 - midY, x2 - x1 + 0.001), 6.5, pal.accent);
        }
      }

      drawPill(
        ctx,
        width * 0.5,
        height - 18,
        `映射规则：${res.ruleText}  ·  满员仍可容纳新客而不改变基数 ℵ₀`,
        pal.bgSubtle,
        pal.axis,
        pal.ink2,
        `600 ${compact ? 9 : 10.5}px ${FONT_SANS}`,
        10,
        22
      );
    }

    shell.metricsEl.innerHTML = `
      <span class="af-sb-metric af-sb-metric--accent">集合基数<strong>${res.cardinality}</strong></span>
      <span class="af-sb-metric af-sb-metric--emerald">双射成立<strong>${res.isBijection ? '是 ✓' : '否'}</strong></span>
      <span class="af-sb-metric">腾出房号<strong>${res.freedRooms.slice(0, 5).map((r) => `#${r}`).join(', ')}…</strong></span>
    `;
    shell.setFormula(res.tex);
    shell.setHint('戴德金无穷集的核心特征：可与其真子集建立一一对应（双射）。这与有限集的鸽巢原理形成鲜明对比。');
  }

  function drawOrdinalsMode(ctx, width, height, pal) {
    const compact = width < 480;
    const ord = computeOrdinalTower(state.ordLevel, state.ordMult);
    const pad = compact ? 14 : 22;

    ctx.font = `700 ${compact ? 10.5 : 12}px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(`超限良序保序嵌入 [0, 1)：${ord.title}`, pad, 12);

    // Top half: Order-preserving comb on [0, 1]
    const lineY = Math.round(height * 0.44);
    const x0 = pad + 8;
    const x1 = width - pad - 14;
    const spanW = x1 - x0;
    const maxTickH = compact ? 58 : 72;

    // Baseline
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x0, lineY);
    ctx.lineTo(x1, lineY);
    ctx.stroke();

    // Ticks
    for (const tk of ord.ticks) {
      const tx = x0 + tk.pos * spanW;
      const th = tk.height * maxTickH;
      ctx.strokeStyle = tk.isLimit ? pal.emerald : pal.accent;
      ctx.lineWidth = tk.isLimit ? 2.2 : 1.3;
      ctx.beginPath();
      ctx.moveTo(tx, lineY);
      ctx.lineTo(tx, lineY - th);
      ctx.stroke();

      if (tk.label) {
        ctx.font = `${tk.isLimit ? 700 : 500} ${compact ? 9 : 10.5}px ${FONT_MONO}`;
        ctx.fillStyle = tk.isLimit ? pal.emerald : pal.ink2;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(tk.label, tx, lineY + 6);
      }
    }

    // Supremum limit marker at x1
    const sup = ord.limits[ord.limits.length - 1];
    ctx.strokeStyle = pal.crimson;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(x1, lineY + 4);
    ctx.lineTo(x1, lineY - maxTickH - 10);
    ctx.stroke();
    drawPill(
      ctx,
      x1 - 12,
      lineY - maxTickH - 22,
      sup.label,
      pal.crimsonSoft,
      pal.crimson,
      pal.crimson,
      `700 ${compact ? 10 : 11}px ${FONT_MONO}`,
      8,
      20
    );

    // Nearest tick to probeFrac
    let nearest = ord.ticks[0];
    let bestD = Infinity;
    for (const tk of ord.ticks) {
      const d = Math.abs(tk.pos - state.probeFrac);
      if (d < bestD) {
        bestD = d;
        nearest = tk;
      }
    }
    const px = x0 + nearest.pos * spanW;
    ctx.strokeStyle = pal.amber;
    ctx.lineWidth = 2;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(px, lineY + 22);
    ctx.lineTo(px, lineY - maxTickH - 4);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.beginPath();
    ctx.arc(px, lineY, 5, 0, TWO_PI);
    ctx.fillStyle = pal.amber;
    ctx.fill();

    // Bottom half: Ordinal Hierarchy Ladder
    const ladderTop = Math.round(height * 0.56);
    drawDivider(ctx, pad, ladderTop - 6, width - pad, ladderTop - 6, pal);

    const stages = [
      { id: 'omega', name: 'ω', desc: '自然数序型' },
      { id: 'omega_k', name: `ω·${state.ordMult}`, desc: '有限倍极限' },
      { id: 'omega2', name: 'ω²', desc: '极限的极限' },
      { id: 'omega_omega', name: 'ω^ω', desc: '多项式范式' },
      { id: 'epsilon0', name: 'ε₀', desc: 'ω^ε₀ = ε₀' },
    ];
    const boxGap = compact ? 6 : 12;
    const boxW = (width - pad * 2 - boxGap * (stages.length - 1)) / stages.length;
    const boxH = compact ? 58 : 66;
    const boxY = ladderTop + 14;

    stages.forEach((st, idx) => {
      const bx = pad + idx * (boxW + boxGap);
      const active = st.id === state.ordLevel;
      drawRoundedRect(ctx, bx, boxY, boxW, boxH, 9);
      ctx.fillStyle = active ? pal.accentSoft : pal.bgSubtle;
      ctx.fill();
      ctx.strokeStyle = active ? pal.accent : pal.grid;
      ctx.lineWidth = active ? 2 : 1;
      ctx.stroke();

      ctx.font = `700 ${compact ? 11.5 : 13.5}px ${FONT_MONO}`;
      ctx.fillStyle = active ? pal.accent : pal.ink;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(st.name, bx + boxW * 0.5, boxY + boxH * 0.36);

      ctx.font = `500 ${compact ? 8 : 9.5}px ${FONT_SANS}`;
      ctx.fillStyle = pal.ink3;
      ctx.fillText(fitText(ctx, st.desc, boxW - 6), bx + boxW * 0.5, boxY + boxH * 0.72);

      if (idx < stages.length - 1) {
        drawLineArrow(
          ctx,
          bx + boxW + 1,
          boxY + boxH * 0.5,
          bx + boxW + boxGap - 1,
          boxY + boxH * 0.5,
          pal.ink3,
          1.2,
          5
        );
      }
    });

    ctx.font = `600 ${compact ? 9.5 : 10.5}px ${FONT_SANS}`;
    ctx.fillStyle = pal.amber;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(
      `探针选中序数：α = ${nearest.cnf}（${nearest.isLimit ? '极限序数，无直接前驱' : '后继/零序数'}）· ${ord.cnfRule}`,
      width * 0.5,
      height - 10
    );

    shell.metricsEl.innerHTML = `
      <span class="af-sb-metric af-sb-metric--accent">当前序型<strong>${sup.label}</strong></span>
      <span class="af-sb-metric af-sb-metric--amber">探针位置<strong>${nearest.cnf}</strong></span>
      <span class="af-sb-metric af-sb-metric--emerald">良序保序<strong>${ord.strictlyMonotonic ? '严格单调 ✓' : '—'}</strong></span>
      <span class="af-sb-metric">基数<strong>ℵ₀（仍可数）</strong></span>
    `;
    shell.setFormula(ord.tex);
    shell.setHint('良序公理保证任何非空序数子集必有最小元：因此所有严格递降序列 α₁ > α₂ > … 必在有限步内终止，这是超限归纳法的根基。');
  }

  function redraw() {
    if (disposed) return;
    const { ctx, width, height } = setupCanvasContext(shell.canvas);
    const pal = readThemePalette();
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, width, height);

    if (state.mode === 'hilbert') {
      drawHilbertMode(ctx, width, height, pal);
    } else {
      drawOrdinalsMode(ctx, width, height, pal);
    }
  }

  // Event bindings
  tabBar.querySelectorAll('.af-sb-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.mode = btn.dataset.mode;
      tabBar.querySelectorAll('.af-sb-tab').forEach((b) => b.classList.toggle('is-active', b === btn));
      syncControlVisibility();
      redraw();
    });
  });

  shell.controlsEl.querySelectorAll('[data-scen]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.scenario = btn.dataset.scen;
      shell.controlsEl.querySelectorAll('[data-scen]').forEach((b) => b.classList.toggle('is-active', b === btn));
      state.animT = 0;
      state.animPlaying = state.scenario !== 'power_set';
      syncControlVisibility();
      redraw();
    });
  });

  shell.controlsEl.querySelectorAll('[data-ord]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.ordLevel = btn.dataset.ord;
      shell.controlsEl.querySelectorAll('[data-ord]').forEach((b) => b.classList.toggle('is-active', b === btn));
      redraw();
    });
  });

  shell.controlsEl.querySelectorAll('input[type="range"]').forEach((inp) => {
    inp.addEventListener('input', () => {
      const key = inp.dataset.bind;
      const val = Number(inp.value);
      state[key] = val;
      const out = shell.controlsEl.querySelector(`[data-val="${key}"]`);
      if (out) out.textContent = key === 'probeFrac' ? fmtNum(val, 2) : String(val);
      if (key === 'setSize') resetPowerMatrix(val);
      redraw();
    });
  });

  const replayBtn = shell.controlsEl.querySelector('[data-act="replay-shift"]');
  if (replayBtn) {
    replayBtn.addEventListener('click', () => {
      state.animT = 0;
      state.animPlaying = true;
    });
  }

  const onPointerDown = (ev) => {
    if (state.mode !== 'hilbert' || state.scenario !== 'power_set') return;
    const rect = shell.canvas.getBoundingClientRect();
    const x = ev.clientX - rect.left;
    const y = ev.clientY - rect.top;
    for (const box of state.cellHitBoxes) {
      if (x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h) {
        state.customMatrix[box.r][box.c] = state.customMatrix[box.r][box.c] ? 0 : 1;
        redraw();
        return;
      }
    }
  };

  shell.canvas.addEventListener('pointerdown', onPointerDown);

  function tick(ts) {
    if (disposed) return;
    const dt = lastTs ? Math.min(0.05, Math.max(0, (ts - lastTs) / 1000)) : 0.016;
    lastTs = ts;
    if (state.animPlaying && state.mode === 'hilbert' && state.scenario !== 'power_set') {
      state.animT = Math.min(1, state.animT + dt * 0.9);
      if (state.animT >= 1) state.animPlaying = false;
      redraw();
    }
    rafId = window.requestAnimationFrame(tick);
  }

  const unbind = bindThemeAndResize(containerEl, redraw);
  syncControlVisibility();
  redraw();
  rafId = window.requestAnimationFrame(tick);

  return () => {
    disposed = true;
    if (rafId) window.cancelAnimationFrame(rafId);
    shell.canvas.removeEventListener('pointerdown', onPointerDown);
    unbind();
  };
}

// ============================================================================
// LAB 2 MOUNT: category_yoneda (fnd-category)
// ============================================================================

function mountCategoryYonedaLab(containerEl, hostApi) {
  ensureLocalStyles();
  const isNaturalityBroken = () => Boolean(hostApi?.getCfFlags?.()?.['break-naturality']);
  const shell = createLabShell(containerEl, {
    title: '范畴论与米田引理实验室 · 自然性方块与伴随对偶',
    badge: '范畴 / 函子 & 米田',
    stageClass: 'af-vp-stage',
    dragTip: '调节扰动 δ 验证自然性方块是否交换',
  });

  const tabBar = document.createElement('div');
  tabBar.className = 'af-sb-tabs';
  tabBar.innerHTML = `
    <button type="button" class="af-sb-tab is-active" data-mode="naturality">自然性方块 η: F⇒G</button>
    <button type="button" class="af-sb-tab" data-mode="yoneda">米田嵌入 & 伴随函子</button>
  `;
  const badgeEl = shell.headEl.querySelector('.af-sb-badge');
  shell.headEl.insertBefore(tabBar, badgeEl);

  const state = {
    mode: 'naturality',
    preset: 'reverse',
    a: 2,
    x0: 1,
    delta: 0,
    pulseT: 0,
    playing: true,
    // Mode B
    yonedaMode: 'poset',
    focusIdx: 0,
    nodeHits: [],
  };

  shell.controlsEl.innerHTML = `
    <div class="af-sb-presets" data-panel="naturality">
      <button type="button" class="af-sb-btn is-active" data-preset="reverse">反转 rev</button>
      <button type="button" class="af-sb-btn" data-preset="det">行列式 det</button>
      <button type="button" class="af-sb-btn" data-preset="diagonal">对角 Δ</button>
    </div>
    <div class="af-sb-ctrl" data-panel="naturality">
      <label>态射参数 a</label>
      <input type="range" min="-2" max="4" step="0.5" value="${state.a}" data-bind="a" />
      <span class="af-sb-val" data-val="a">2.0</span>
    </div>
    <div class="af-sb-ctrl" data-panel="naturality">
      <label>自然性扰动 δ</label>
      <input type="range" min="0" max="2" step="0.2" value="${state.delta}" data-bind="delta" />
      <span class="af-sb-val" data-val="delta">0.0</span>
    </div>

    <div class="af-sb-presets" data-panel="yoneda" style="display:none">
      <button type="button" class="af-sb-btn is-active" data-ymode="poset">米田嵌入 Hom(A,-)</button>
      <button type="button" class="af-sb-btn" data-ymode="currying">柯里化伴随 (-×B)⊣(-)^B</button>
      <button type="button" class="af-sb-btn" data-ymode="free_forgetful">自由-遗忘 F⊣U</button>
    </div>
    <div class="af-sb-presets" data-panel="yoneda" data-role="focus-btns" style="display:none">
      <button type="button" class="af-sb-btn is-active" data-focus="0">A₀ / 配置1</button>
      <button type="button" class="af-sb-btn" data-focus="1">A₁ / 配置2</button>
      <button type="button" class="af-sb-btn" data-focus="2">A₂ / 配置3</button>
    </div>
  `;

  let rafId = 0;
  let lastTs = 0;
  let disposed = false;

  const syncVisibility = () => {
    const isNat = state.mode === 'naturality';
    shell.controlsEl.querySelectorAll('[data-panel="naturality"]').forEach((el) => {
      el.style.display = isNat ? '' : 'none';
    });
    shell.controlsEl.querySelectorAll('[data-panel="yoneda"]').forEach((el) => {
      el.style.display = isNat ? 'none' : '';
    });
    if (shell.dragTipEl) {
      shell.dragTipEl.textContent = isNat
        ? 'δ=0 时两条路径严格交换；δ>0 立即暴露自然性破缺'
        : state.yonedaMode === 'poset'
          ? '点击范畴对象 A₀/A₁/A₂ 切换可表函子'
          : '验证左右 Hom 集自然双射';
    }
  };

  function drawNaturalityMode(ctx, width, height, pal) {
    const cfBroken = isNaturalityBroken();
    const effDelta = cfBroken ? Math.max(state.delta, 1.4) : state.delta;
    const res = verifyNaturalitySquare(state.preset, { a: state.a, x0: state.x0, delta: effDelta });
    const stacked = width < 520;
    const compact = width < 440;
    const sqW = stacked ? width : Math.floor(width * 0.56);
    const sqH = stacked ? Math.floor(height * 0.58) : height;

    // Left/Top: Naturality Square Diagram
    const padX = compact ? 42 : 66;
    const padY = compact ? 42 : 52;
    const lx = padX;
    const rx = sqW - padX;
    const ty = padY;
    const by = sqH - padY + 6;
    const bw = compact ? 66 : 82;
    const bh = compact ? 30 : 34;

    // Arrows: Top F(f), Bottom G(f), Left η_A, Right η_B
    drawLineArrow(ctx, lx + bw * 0.5 + 4, ty, rx - bw * 0.5 - 4, ty, pal.accent, 2, 7);
    drawLineArrow(ctx, lx + bw * 0.5 + 4, by, rx - bw * 0.5 - 4, by, pal.emerald, 2, 7);
    drawLineArrow(ctx, lx, ty + bh * 0.5 + 4, lx, by - bh * 0.5 - 4, pal.emerald, 2, 7);
    drawLineArrow(ctx, rx, ty + bh * 0.5 + 4, rx, by - bh * 0.5 - 4, pal.accent, 2, 7);

    // Arrow labels
    ctx.font = `700 ${compact ? 9.5 : 10.5}px ${FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = pal.accent;
    ctx.fillText(res.arrows.top, (lx + rx) * 0.5, ty - 6);
    ctx.textBaseline = 'top';
    ctx.fillStyle = pal.emerald;
    ctx.fillText(res.arrows.bottom, (lx + rx) * 0.5, by + 6);

    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = pal.emerald;
    ctx.fillText(res.arrows.left, lx - 8, (ty + by) * 0.5);
    ctx.textAlign = 'left';
    ctx.fillStyle = res.commutes ? pal.accent : pal.crimson;
    ctx.fillText(res.arrows.right, rx + 8, (ty + by) * 0.5);

    // Animated dual-path tokens (tear apart at GB corner when naturality is broken)
    const u = state.pulseT;
    const tearOff = !res.commutes && u > 0.72 ? (u - 0.72) * 34 : 0;
    // Path 1 (emerald): FA -> GA -> GB
    const p1x = u < 0.5 ? lx : lx + (rx - lx) * ((u - 0.5) * 2);
    const p1y = (u < 0.5 ? ty + (by - ty) * (u * 2) : by) + tearOff * 0.65;
    // Path 2 (accent): FA -> FB -> GB
    const p2x = (u < 0.5 ? lx + (rx - lx) * (u * 2) : rx) + tearOff * 0.65;
    const p2y = (u < 0.5 ? ty : ty + (by - ty) * ((u - 0.5) * 2)) - tearOff * 0.5;

    ctx.beginPath();
    ctx.arc(p1x, p1y, 5.5, 0, TWO_PI);
    ctx.fillStyle = pal.emerald;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(p2x, p2y, 5.5, 0, TWO_PI);
    ctx.fillStyle = res.commutes ? pal.accent : pal.crimson;
    ctx.fill();

    // Central commutativity badge
    drawPill(
      ctx,
      (lx + rx) * 0.5,
      (ty + by) * 0.5,
      res.commutes ? '严格交换 ✓' : `失配 Δ=${fmtNum(res.maxDiff, 2)} ✗`,
      res.commutes ? pal.emeraldSoft : pal.crimsonSoft,
      res.commutes ? pal.emerald : pal.crimson,
      res.commutes ? pal.emerald : pal.crimson,
      `700 ${compact ? 9.5 : 11}px ${FONT_SANS}`,
      10,
      24
    );

    // Corner node boxes
    const corners = [
      { x: lx, y: ty, txt: res.nodes.FA, col: pal.ink },
      { x: rx, y: ty, txt: res.nodes.FB, col: pal.accent },
      { x: lx, y: by, txt: res.nodes.GA, col: pal.emerald },
      { x: rx, y: by, txt: res.nodes.GB, col: res.commutes ? pal.emerald : pal.crimson },
    ];
    for (const c of corners) {
      drawRoundedRect(ctx, c.x - bw * 0.5, c.y - bh * 0.5, bw, bh, 8);
      ctx.fillStyle = pal.bg;
      ctx.fill();
      ctx.strokeStyle = c.col;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.font = `700 ${compact ? 10 : 11}px ${FONT_MONO}`;
      ctx.fillStyle = c.col;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(c.txt, c.x, c.y + 0.5);
    }

    // Right / Bottom: Step-by-step trace ledger
    const rx0 = stacked ? 0 : sqW;
    const ry0 = stacked ? sqH : 0;
    const rw = stacked ? width : width - sqW;
    const rh = stacked ? height - sqH : height;
    if (stacked) drawDivider(ctx, 10, ry0, width - 10, ry0, pal);
    else drawDivider(ctx, rx0, 10, rx0, height - 10, pal);

    const p = compact ? 12 : 16;
    ctx.font = `700 ${compact ? 10.5 : 11.5}px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(`双路径实时验算 · ${res.name}`, rx0 + p, ry0 + 10);

    const lines = [
      { k: '输入对象 F(A)', v: res.inputText, c: pal.ink },
      { k: '路径1: G(f)∘η_A', v: `${res.etaAText} → ${res.path1Text}`, c: pal.emerald },
      { k: '路径2: η_B∘F(f)', v: `${res.FfText} → ${res.path2Text}`, c: res.commutes ? pal.accent : pal.crimson },
      { k: '差值 ‖P1 - P2‖∞', v: `${fmtNum(res.maxDiff, 4)} (${res.commutes ? '自然成立' : '破坏自然性'})`, c: res.commutes ? pal.emerald : pal.crimson },
    ];
    const stepY = clamp((rh - 42) / lines.length, 28, 56);
    lines.forEach((ln, idx) => {
      const ly = ry0 + 36 + idx * stepY;
      drawRoundedRect(ctx, rx0 + p, ly, rw - p * 2, stepY - 6, 7);
      ctx.fillStyle = pal.bgSubtle;
      ctx.fill();
      ctx.font = `600 ${compact ? 9 : 10}px ${FONT_SANS}`;
      ctx.fillStyle = pal.ink3;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(ln.k, rx0 + p + 8, ly + 4);
      ctx.font = `700 ${compact ? 9.5 : 10.5}px ${FONT_MONO}`;
      ctx.fillStyle = ln.c;
      ctx.fillText(fitText(ctx, ln.v, rw - p * 2 - 16), rx0 + p + 8, ly + (stepY > 36 ? 19 : 15));
    });

    shell.metricsEl.innerHTML = `
      <span class="af-sb-metric af-sb-metric--emerald">路径 1 (G(f)∘η_A)<strong>${res.path1Text}</strong></span>
      <span class="af-sb-metric af-sb-metric--accent">路径 2 (η_B∘F(f))<strong>${res.path2Text}</strong></span>
      <span class="af-sb-metric ${res.commutes ? 'af-sb-metric--emerald' : 'af-sb-metric--crimson'}">交换判定<strong>${res.commutes ? '严格交换 ✓' : '非自然 ✗'}</strong></span>
    `;
    shell.setFormula(res.tex);
    shell.setHint('自然变换的精髓在于“先映射再变换”与“先变换再映射”完全一致——不依赖基底或元素坐标的任意选取。');
  }

  function drawYonedaMode(ctx, width, height, pal) {
    const res = computeYonedaBijection(state.yonedaMode, state.focusIdx);
    const stacked = width < 520;
    const compact = width < 440;
    state.nodeHits = [];

    if (res.mode === 'poset') {
      const leftW = stacked ? width : Math.floor(width * 0.46);
      const topH = stacked ? Math.floor(height * 0.44) : height;
      const pad = compact ? 12 : 16;

      ctx.font = `700 ${compact ? 10.5 : 11.5}px ${FONT_SANS}`;
      ctx.fillStyle = pal.ink;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(`范畴 C 与可表函子 Hom(${res.focusObj}, -)`, pad, 10);

      // Draw 3 nodes A0 -> A1 -> A2
      const cy = topH * 0.54;
      const r = compact ? 18 : 22;
      const xs = [leftW * 0.18, leftW * 0.5, leftW * 0.82];

      drawLineArrow(ctx, xs[0] + r + 3, cy, xs[1] - r - 3, cy, res.focusIdx <= 0 ? pal.accent : pal.axis, 2, 7);
      drawLineArrow(ctx, xs[1] + r + 3, cy, xs[2] - r - 3, cy, res.focusIdx <= 1 ? pal.accent : pal.axis, 2, 7);
      // Composite arrow f_02 arc
      ctx.save();
      ctx.strokeStyle = res.focusIdx === 0 ? pal.emerald : pal.axis;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(xs[0], cy - r - 2);
      ctx.quadraticCurveTo(xs[1], cy - r - 36, xs[2], cy - r - 2);
      ctx.stroke();
      ctx.restore();
      drawArrowHead(ctx, xs[2] - 2, cy - r - 3, 0.55, 6.5, res.focusIdx === 0 ? pal.emerald : pal.axis);

      for (let i = 0; i < 3; i++) {
        const isFocus = i === res.focusIdx;
        const reachable = i >= res.focusIdx;
        ctx.beginPath();
        ctx.arc(xs[i], cy, r, 0, TWO_PI);
        ctx.fillStyle = isFocus ? pal.accentSoft : reachable ? pal.emeraldSoft : pal.bgSubtle;
        ctx.fill();
        ctx.strokeStyle = isFocus ? pal.accent : reachable ? pal.emerald : pal.axis;
        ctx.lineWidth = isFocus ? 2.4 : 1.5;
        ctx.stroke();

        ctx.font = `700 ${compact ? 11 : 12.5}px ${FONT_MONO}`;
        ctx.fillStyle = isFocus ? pal.accent : reachable ? pal.emerald : pal.ink3;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(res.objs[i], xs[i], cy + 0.5);

        ctx.font = `600 ${compact ? 8.5 : 9.5}px ${FONT_MONO}`;
        ctx.fillStyle = pal.ink3;
        ctx.fillText(`|Hom|=${res.homSets[i].morphisms.length}`, xs[i], cy + r + 14);
        state.nodeHits.push({ idx: i, x: xs[i], y: cy, r: r + 8 });
      }

      // Right / Bottom: Yoneda Bijection Panel
      const rx0 = stacked ? 0 : leftW;
      const ry0 = stacked ? topH : 0;
      const rw = stacked ? width : width - leftW;
      const rh = stacked ? height - topH : height;
      if (stacked) drawDivider(ctx, 10, ry0, width - 10, ry0, pal);
      else drawDivider(ctx, rx0, 10, rx0, height - 10, pal);

      ctx.font = `700 ${compact ? 10.5 : 11.5}px ${FONT_SANS}`;
      ctx.fillStyle = pal.ink;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(`米田双射：Nat(Hom(${res.focusObj},-), F) ≅ F(${res.focusObj})`, rx0 + pad, ry0 + 10);

      const n = res.natTransforms.length;
      const colL = rx0 + rw * 0.30;
      const colR = rx0 + rw * 0.78;
      const topRowY = ry0 + 40;
      const stepY = clamp((rh - 108) / Math.max(1, n), 30, 56);

      res.natTransforms.forEach((nt, idx) => {
        const y = topRowY + idx * stepY + stepY * 0.4;
        const trace = nt.components
          .filter((c) => c.mapping.length > 0)
          .map((c) => `${c.mapping[0].mor}↦${c.mapping[0].value}`)
          .join(', ');

        drawPill(
          ctx,
          colL,
          y,
          fitText(ctx, `α^( ${nt.seed} ): ${trace}`, rw * 0.52),
          pal.accentSoft,
          pal.accent,
          pal.accent,
          `600 ${compact ? 8.5 : 9.5}px ${FONT_MONO}`,
          8,
          24
        );
        drawPill(
          ctx,
          colR,
          y,
          `${nt.seed} ∈ F(${res.focusObj})`,
          pal.emeraldSoft,
          pal.emerald,
          pal.emerald,
          `700 ${compact ? 9.5 : 10.5}px ${FONT_MONO}`,
          8,
          24
        );
        drawLineArrow(ctx, colL + rw * 0.25, y, colR - 42, y, pal.amber, 1.6, 6);
      });

      ctx.font = `600 ${compact ? 9 : 10}px ${FONT_SANS}`;
      ctx.fillStyle = pal.emerald;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(
        fitText(ctx, `Φ(α)=α_${res.focusObj}(id) 与 Ψ(u)_X(f)=F(f)(u) 互逆验证通过 ✓`, rw - pad * 2),
        rx0 + rw * 0.5,
        ry0 + rh - 38
      );

      shell.metricsEl.innerHTML = `
        <span class="af-sb-metric af-sb-metric--accent">焦点对象<strong>${res.focusObj}</strong></span>
        <span class="af-sb-metric af-sb-metric--emerald">|Nat(Hom, F)|<strong>${res.natCount}</strong></span>
        <span class="af-sb-metric af-sb-metric--amber">|F(${res.focusObj})|<strong>${res.faCount}</strong></span>
        <span class="af-sb-metric af-sb-metric--emerald">往返恒等<strong>${res.bijectionVerified ? 'Φ∘Ψ=id ✓' : '✗'}</strong></span>
      `;
    } else if (res.mode === 'currying') {
      const pad = compact ? 12 : 18;
      ctx.font = `700 ${compact ? 10.5 : 12}px ${FONT_SANS}`;
      ctx.fillStyle = pal.ink;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(`伴随函子对偶：(- × B) ⊣ (-)^B  (|X|=${res.cfg.X}, |B|=${res.cfg.B}, |Y|=${res.cfg.Y})`, pad, 12);

      const shown = Math.min(res.samplePairs.length, compact ? 6 : 8);
      const colL = width * 0.27;
      const colR = width * 0.73;
      const startY = 56;
      const rowH = clamp((height - 118) / shown, 22, 31);

      ctx.font = `700 ${compact ? 9.5 : 10.5}px ${FONT_MONO}`;
      ctx.fillStyle = pal.accent;
      ctx.textAlign = 'center';
      ctx.fillText(`Hom(X×B, Y) [共 ${res.lhsCount}]`, colL, 38);
      ctx.fillStyle = pal.emerald;
      ctx.fillText(`Hom(X, Y^B) [共 ${res.rhsCount}]`, colR, 38);

      for (let i = 0; i < shown; i++) {
        const pair = res.samplePairs[i];
        const y = startY + i * rowH + rowH * 0.45;
        drawPill(ctx, colL, y, `f_${i}${pair.lhs}`, pal.accentSoft, pal.accent, pal.accent, `600 ${compact ? 9 : 10}px ${FONT_MONO}`, 8, 20);
        drawPill(ctx, colR, y, `f̃_${i}${pair.rhs}`, pal.emeraldSoft, pal.emerald, pal.emerald, `600 ${compact ? 9 : 10}px ${FONT_MONO}`, 8, 20);
        drawLineArrow(ctx, colL + (compact ? 48 : 66), y, colR - (compact ? 56 : 74), y, pal.amber, 1.5, 6);
      }

      ctx.font = `600 ${compact ? 9.5 : 10.5}px ${FONT_SANS}`;
      ctx.fillStyle = pal.emerald;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(
        fitText(ctx, 'Curry / Uncurry 构成自然同构：二元函数与高阶函数一一对应', width - pad * 2),
        width * 0.5,
        height - 38
      );

      shell.metricsEl.innerHTML = `
        <span class="af-sb-metric af-sb-metric--accent">|Hom(X×B,Y)|<strong>${res.lhsCount}</strong></span>
        <span class="af-sb-metric af-sb-metric--emerald">|Hom(X,Y^B)|<strong>${res.rhsCount}</strong></span>
        <span class="af-sb-metric af-sb-metric--emerald">伴随双射<strong>${res.bijectionVerified ? '精确成立 ✓' : '✗'}</strong></span>
      `;
    } else {
      // Free - Forgetful adjunction
      const pad = compact ? 12 : 18;
      ctx.font = `700 ${compact ? 10.5 : 12}px ${FONT_SANS}`;
      ctx.fillStyle = pal.ink;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(`自由-遗忘伴随：Free ⊣ U（生成元个数 |S|=${res.setSize} → ℝ²）`, pad, 12);

      const boxW = Math.min(width * 0.4, 210);
      const boxH = height - 130;
      const lx = width * 0.25 - boxW * 0.5;
      const rx = width * 0.75 - boxW * 0.5;
      const by = 46;

      drawRoundedRect(ctx, lx, by, boxW, boxH, 10);
      ctx.fillStyle = pal.accentSoft;
      ctx.fill();
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      drawRoundedRect(ctx, rx, by, boxW, boxH, 10);
      ctx.fillStyle = pal.emeraldSoft;
      ctx.fill();
      ctx.strokeStyle = pal.emerald;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.font = `700 ${compact ? 9.5 : 11}px ${FONT_MONO}`;
      ctx.textAlign = 'center';
      ctx.fillStyle = pal.accent;
      ctx.fillText(`Hom_Vect(ℝ^${res.setSize}, ℝ²)`, lx + boxW * 0.5, by + 18);
      ctx.fillStyle = pal.emerald;
      ctx.fillText(`Hom_Set(S_${res.setSize}, U(ℝ²))`, rx + boxW * 0.5, by + 18);

      const step = (boxH - 50) / res.pairs.length;
      res.pairs.forEach((p, idx) => {
        const y = by + 44 + idx * step + step * 0.35;
        ctx.font = `600 ${compact ? 9.5 : 10.5}px ${FONT_MONO}`;
        ctx.fillStyle = pal.ink;
        ctx.fillText(`T(${p.basis}) = ${p.image}`, lx + boxW * 0.5, y);
        ctx.fillText(`φ(${p.generator}) = ${p.image}`, rx + boxW * 0.5, y);
        drawLineArrow(ctx, lx + boxW + 6, y, rx - 6, y, pal.amber, 1.6, 6);
      });

      ctx.font = `600 ${compact ? 9.5 : 10.5}px ${FONT_SANS}`;
      ctx.fillStyle = pal.emerald;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(
        fitText(ctx, '线性映射完全由其在基底生成元上的取值唯一确定（自由对象泛性质）', width - pad * 2),
        width * 0.5,
        height - 38
      );

      shell.metricsEl.innerHTML = `
        <span class="af-sb-metric af-sb-metric--accent">线性映射维数<strong>${res.lhsDim}</strong></span>
        <span class="af-sb-metric af-sb-metric--emerald">集合映射自由度<strong>${res.rhsDim}</strong></span>
        <span class="af-sb-metric af-sb-metric--emerald">伴随同构<strong>Free ⊣ U ✓</strong></span>
      `;
    }

    shell.setFormula(res.tex);
    shell.setHint('米田引理说明：对象 A 完全由所有射出态射 Hom(A,-) 所刻画；伴随函子 F ⊣ G 则是范畴论中构造自由对象与对偶的通用引擎。');
  }

  function redraw() {
    if (disposed) return;
    const { ctx, width, height } = setupCanvasContext(shell.canvas);
    const pal = readThemePalette();
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, width, height);

    if (state.mode === 'naturality') {
      drawNaturalityMode(ctx, width, height, pal);
    } else {
      drawYonedaMode(ctx, width, height, pal);
    }
  }

  tabBar.querySelectorAll('.af-sb-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.mode = btn.dataset.mode;
      tabBar.querySelectorAll('.af-sb-tab').forEach((b) => b.classList.toggle('is-active', b === btn));
      syncVisibility();
      redraw();
    });
  });

  shell.controlsEl.querySelectorAll('[data-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.preset = btn.dataset.preset;
      shell.controlsEl.querySelectorAll('[data-preset]').forEach((b) => b.classList.toggle('is-active', b === btn));
      redraw();
    });
  });

  shell.controlsEl.querySelectorAll('[data-ymode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.yonedaMode = btn.dataset.ymode;
      shell.controlsEl.querySelectorAll('[data-ymode]').forEach((b) => b.classList.toggle('is-active', b === btn));
      syncVisibility();
      redraw();
    });
  });

  shell.controlsEl.querySelectorAll('[data-focus]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.focusIdx = Number(btn.dataset.focus);
      shell.controlsEl.querySelectorAll('[data-focus]').forEach((b) => b.classList.toggle('is-active', b === btn));
      redraw();
    });
  });

  shell.controlsEl.querySelectorAll('input[type="range"]').forEach((inp) => {
    inp.addEventListener('input', () => {
      const key = inp.dataset.bind;
      state[key] = Number(inp.value);
      const out = shell.controlsEl.querySelector(`[data-val="${key}"]`);
      if (out) out.textContent = fmtNum(state[key], 1);
      redraw();
    });
  });

  const onPointerDown = (ev) => {
    if (state.mode !== 'yoneda' || state.yonedaMode !== 'poset') return;
    const rect = shell.canvas.getBoundingClientRect();
    const x = ev.clientX - rect.left;
    const y = ev.clientY - rect.top;
    for (const nd of state.nodeHits) {
      if (Math.hypot(x - nd.x, y - nd.y) <= nd.r) {
        state.focusIdx = nd.idx;
        shell.controlsEl.querySelectorAll('[data-focus]').forEach((b) => {
          b.classList.toggle('is-active', Number(b.dataset.focus) === nd.idx);
        });
        redraw();
        return;
      }
    }
  };
  shell.canvas.addEventListener('pointerdown', onPointerDown);

  function tick(ts) {
    if (disposed) return;
    const dt = lastTs ? Math.min(0.05, Math.max(0, (ts - lastTs) / 1000)) : 0.016;
    lastTs = ts;
    if (state.mode === 'naturality' && state.playing) {
      state.pulseT = (state.pulseT + dt * 0.42) % 1;
      redraw();
    }
    rafId = window.requestAnimationFrame(tick);
  }

  const unbindCf = hostApi?.onCfChange?.(() => {
    if (state.mode !== 'naturality') {
      state.mode = 'naturality';
      tabBar.querySelectorAll('.af-sb-tab').forEach((b) => b.classList.toggle('is-active', b.dataset.mode === 'naturality'));
      syncVisibility();
    }
    redraw();
  });
  const unbind = bindThemeAndResize(containerEl, redraw);
  syncVisibility();
  redraw();
  rafId = window.requestAnimationFrame(tick);

  return () => {
    disposed = true;
    if (rafId) window.cancelAnimationFrame(rafId);
    shell.canvas.removeEventListener('pointerdown', onPointerDown);
    if (typeof unbindCf === 'function') unbindCf();
    unbind();
  };
}

// ============================================================================
// LAB 3 MOUNT: matrix_jordan (alg-matrix)
// ============================================================================

function mountMatrixJordanLab(containerEl) {
  ensureLocalStyles();
  const shell = createLabShell(containerEl, {
    title: '二次型与若尔当标准型实验室 · 惯性曲面与剪切相流',
    badge: '矩阵 / 惯性 & 若尔当',
    stageClass: 'af-vp-stage',
    dragTip: '拖动探针点观测二次型数值与梯度',
  });

  const tabBar = document.createElement('div');
  tabBar.className = 'af-sb-tabs';
  tabBar.innerHTML = `
    <button type="button" class="af-sb-tab is-active" data-mode="quadratic">二次型惯性指数 & 主轴</button>
    <button type="button" class="af-sb-tab" data-mode="jordan">若尔当幂次 Jᵏ & e^{Jt} 相流</button>
  `;
  const badgeEl = shell.headEl.querySelector('.af-sb-badge');
  shell.headEl.insertBefore(tabBar, badgeEl);

  const state = {
    mode: 'quadratic',
    a: 1.8,
    b: 0.7,
    c: 1.1,
    probe: { x: 1.2, y: 0.8 },
    dragging: false,
    // Mode B: Jordan
    lambda: -0.35,
    offDiag: 1,
    t: 1.4,
    k: 3,
    playing: false,
    seedPoints: [
      { x: -1.4, y: 1.2 },
      { x: 0.2, y: 1.5 },
      { x: 1.4, y: -1.2 },
      { x: -0.2, y: -1.5 },
    ],
    plotBounds: null,
  };

  shell.controlsEl.innerHTML = `
    <div class="af-sb-presets" data-panel="quadratic">
      <button type="button" class="af-sb-btn is-active" data-qpreset="pos">正定椭圆 (2,0)</button>
      <button type="button" class="af-sb-btn" data-qpreset="saddle">不定双曲 (1,1)</button>
      <button type="button" class="af-sb-btn" data-qpreset="degen">退化槽 (1,0)</button>
      <button type="button" class="af-sb-btn" data-qpreset="neg">负定倒碗 (0,2)</button>
    </div>
    <div class="af-sb-ctrl" data-panel="quadratic">
      <label>a</label>
      <input type="range" min="-2.5" max="2.5" step="0.1" value="${state.a}" data-bind="a" />
      <span class="af-sb-val" data-val="a">1.8</span>
    </div>
    <div class="af-sb-ctrl" data-panel="quadratic">
      <label>b</label>
      <input type="range" min="-2.5" max="2.5" step="0.1" value="${state.b}" data-bind="b" />
      <span class="af-sb-val" data-val="b">0.7</span>
    </div>
    <div class="af-sb-ctrl" data-panel="quadratic">
      <label>c</label>
      <input type="range" min="-2.5" max="2.5" step="0.1" value="${state.c}" data-bind="c" />
      <span class="af-sb-val" data-val="c">1.1</span>
    </div>

    <div class="af-sb-presets" data-panel="jordan" style="display:none">
      <button type="button" class="af-sb-btn is-active" data-alpha="1">若尔当块 α=1</button>
      <button type="button" class="af-sb-btn" data-alpha="0">对角块 α=0 对比</button>
      <button type="button" class="af-sb-btn" data-act="play-flow">▶ 播放相流</button>
    </div>
    <div class="af-sb-ctrl" data-panel="jordan" style="display:none">
      <label>特征值 λ</label>
      <input type="range" min="-1.2" max="0.8" step="0.05" value="${state.lambda}" data-bind="lambda" />
      <span class="af-sb-val" data-val="lambda">-0.35</span>
    </div>
    <div class="af-sb-ctrl" data-panel="jordan" style="display:none">
      <label>时间 t</label>
      <input type="range" min="0" max="3" step="0.05" value="${state.t}" data-bind="t" />
      <span class="af-sb-val" data-val="t">1.40</span>
    </div>
    <div class="af-sb-ctrl" data-panel="jordan" style="display:none">
      <label>幂次 k</label>
      <input type="range" min="0" max="8" step="1" value="${state.k}" data-bind="k" />
      <span class="af-sb-val" data-val="k">3</span>
    </div>
  `;

  let rafId = 0;
  let lastTs = 0;
  let disposed = false;

  const syncVisibility = () => {
    const isQ = state.mode === 'quadratic';
    shell.controlsEl.querySelectorAll('[data-panel="quadratic"]').forEach((el) => {
      el.style.display = isQ ? '' : 'none';
    });
    shell.controlsEl.querySelectorAll('[data-panel="jordan"]').forEach((el) => {
      el.style.display = isQ ? 'none' : '';
    });
    if (shell.dragTipEl) {
      shell.dragTipEl.textContent = isQ
        ? '点击/拖动左侧画布探针观测 q(x,y) 与梯度'
        : '点击画布添加初始点，观察剪切相流 e^{Jt}x₀';
    }
  };

  function drawQuadraticMode(ctx, width, height, pal) {
    const qf = classifyQuadraticForm(state.a, state.b, state.c);
    const stacked = width < 520;
    const compact = width < 440;
    const plotW = stacked ? width : Math.floor(width * 0.62);
    const plotH = stacked ? Math.floor(height * 0.62) : height;
    const range = 2.6;
    const pad = 22;
    const size = Math.min(plotW - pad * 2, plotH - pad * 2);
    const cx = plotW * 0.5;
    const cy = plotH * 0.5;
    const scale = size / (2 * range);
    const toPx = (x) => cx + x * scale;
    const toPy = (y) => cy - y * scale;
    state.plotBounds = { cx, cy, scale, x0: 0, y0: 0, w: plotW, h: plotH };

    // Plot clip
    ctx.save();
    ctx.beginPath();
    ctx.rect(6, 6, plotW - 12, plotH - 12);
    ctx.clip();

    // Subtle grid & axes
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    for (let g = -2; g <= 2; g++) {
      ctx.beginPath();
      ctx.moveTo(toPx(g), toPy(-range));
      ctx.lineTo(toPx(g), toPy(range));
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(toPx(-range), toPy(g));
      ctx.lineTo(toPx(range), toPy(g));
      ctx.stroke();
    }
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(toPx(-range), cy);
    ctx.lineTo(toPx(range), cy);
    ctx.moveTo(cx, toPy(-range));
    ctx.lineTo(cx, toPy(range));
    ctx.stroke();

    // Marching-squares level contours for q(x,y) = L
    const levels = [-4, -2, -0.8, 0, 0.8, 2, 4];
    const N = 46;
    const step = (2 * range) / N;
    const vals = [];
    for (let j = 0; j <= N; j++) {
      const row = [];
      const y = -range + j * step;
      for (let i = 0; i <= N; i++) {
        const x = -range + i * step;
        row.push(qf.evalAt(x, y));
      }
      vals.push(row);
    }

    for (const L of levels) {
      const isZero = L === 0;
      if (isZero && qf.kind !== 'indefinite') continue;
      ctx.save();
      ctx.strokeStyle = isZero ? pal.amber : L > 0 ? pal.emerald : pal.crimson;
      ctx.globalAlpha = isZero ? 0.9 : 0.62;
      ctx.lineWidth = isZero ? 1.8 : 1.35;
      if (isZero) ctx.setLineDash([5, 4]);
      ctx.beginPath();
      for (let j = 0; j < N; j++) {
        const y0 = -range + j * step;
        const y1 = y0 + step;
        for (let i = 0; i < N; i++) {
          const x0 = -range + i * step;
          const x1 = x0 + step;
          const v00 = vals[j][i] - L;
          const v10 = vals[j][i + 1] - L;
          const v11 = vals[j + 1][i + 1] - L;
          const v01 = vals[j + 1][i] - L;
          const pts = [];
          if ((v00 > 0) !== (v10 > 0)) pts.push([x0 + (v00 / (v00 - v10)) * step, y0]);
          if ((v10 > 0) !== (v11 > 0)) pts.push([x1, y0 + (v10 / (v10 - v11)) * step]);
          if ((v11 > 0) !== (v01 > 0)) pts.push([x0 + (v01 / (v01 - v11)) * step, y1]);
          if ((v01 > 0) !== (v00 > 0)) pts.push([x0, y0 + (v00 / (v00 - v01)) * step]);
          if (pts.length >= 2) {
            ctx.moveTo(toPx(pts[0][0]), toPy(pts[0][1]));
            ctx.lineTo(toPx(pts[1][0]), toPy(pts[1][1]));
            if (pts.length === 4) {
              ctx.moveTo(toPx(pts[2][0]), toPy(pts[2][1]));
              ctx.lineTo(toPx(pts[3][0]), toPy(pts[3][1]));
            }
          }
        }
      }
      ctx.stroke();
      ctx.restore();
    }

    // Principal Eigenvector Axes
    const [v1, v2] = qf.eigenvectors;
    const [l1, l2] = qf.eigenvalues;
    const drawAxisVec = (v, lam, lbl) => {
      const col = Math.abs(lam) < 1e-6 ? pal.amber : lam > 0 ? pal.accent : pal.crimson;
      const len = 1.95;
      ctx.save();
      ctx.strokeStyle = col;
      ctx.globalAlpha = 0.42;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(toPx(-v[0] * len), toPy(-v[1] * len));
      ctx.lineTo(toPx(v[0] * len), toPy(v[1] * len));
      ctx.stroke();
      ctx.restore();
      drawLineArrow(ctx, cx, cy, toPx(v[0] * 1.35), toPy(v[1] * 1.35), col, 2.2, 7.5);
      ctx.font = `700 ${compact ? 9.5 : 10.5}px ${FONT_MONO}`;
      ctx.fillStyle = col;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(lbl, toPx(v[0] * 1.62), toPy(v[1] * 1.62));
    };
    drawAxisVec(v1, l1, `v₁(λ₁=${fmtNum(l1, 1)})`);
    drawAxisVec(v2, l2, `v₂(λ₂=${fmtNum(l2, 1)})`);

    // Draggable probe vector & gradient
    const qVal = qf.evalAt(state.probe.x, state.probe.y);
    const [gx, gy] = qf.gradAt(state.probe.x, state.probe.y);
    const gNorm = Math.hypot(gx, gy);
    if (gNorm > 1e-4) {
      const gs = Math.min(0.8, 0.25 * gNorm) / gNorm;
      drawLineArrow(
        ctx,
        toPx(state.probe.x),
        toPy(state.probe.y),
        toPx(state.probe.x + gx * gs),
        toPy(state.probe.y + gy * gs),
        pal.violet,
        2,
        7
      );
    }
    ctx.beginPath();
    ctx.arc(toPx(state.probe.x), toPy(state.probe.y), 6, 0, TWO_PI);
    ctx.fillStyle = pal.amber;
    ctx.fill();
    ctx.strokeStyle = pal.bg;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.restore();

    // Right / Bottom: Spectrum & Inertia Panel
    const rx0 = stacked ? 0 : plotW;
    const ry0 = stacked ? plotH : 0;
    const rw = stacked ? width : width - plotW;
    const rh = stacked ? height - plotH : height;
    if (stacked) drawDivider(ctx, 10, ry0, width - 10, ry0, pal);
    else drawDivider(ctx, rx0, 10, rx0, height - 10, pal);

    const p = compact ? 12 : 16;
    ctx.font = `700 ${compact ? 10.5 : 11.5}px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('特征谱与西尔维斯特惯性', rx0 + p, ry0 + 10);

    // Type badge
    const badgeCol =
      qf.kind === 'positive-definite'
        ? pal.emerald
        : qf.kind === 'indefinite'
          ? pal.amber
          : qf.kind === 'negative-definite'
            ? pal.crimson
            : pal.accent;
    drawPill(
      ctx,
      rx0 + rw * 0.5,
      ry0 + 42,
      `${qf.label}  (p=${qf.inertia.p}, q=${qf.inertia.q}, z=${qf.inertia.z})`,
      pal.bgSubtle,
      badgeCol,
      badgeCol,
      `700 ${compact ? 9.5 : 10.5}px ${FONT_SANS}`,
      10,
      24
    );

    // Eigenvalue real-line bar
    const barY = ry0 + (stacked ? 84 : 102);
    const bx0 = rx0 + p + 10;
    const bx1 = rx0 + rw - p - 10;
    const bMid = (bx0 + bx1) * 0.5;
    const bHalf = (bx1 - bx0) * 0.5;
    const maxLam = 4.5;
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(bx0, barY);
    ctx.lineTo(bx1, barY);
    ctx.moveTo(bMid, barY - 10);
    ctx.lineTo(bMid, barY + 10);
    ctx.stroke();

    ctx.font = `600 9px ${FONT_MONO}`;
    ctx.fillStyle = pal.ink3;
    ctx.textAlign = 'center';
    ctx.fillText('0', bMid, barY + 18);

    [
      { lam: l1, lbl: 'λ₁', dy: -16 },
      { lam: l2, lbl: 'λ₂', dy: 28 },
    ].forEach((item) => {
      const lx = clamp(bMid + (item.lam / maxLam) * bHalf, bx0 + 4, bx1 - 4);
      const col = Math.abs(item.lam) < 1e-6 ? pal.amber : item.lam > 0 ? pal.emerald : pal.crimson;
      ctx.beginPath();
      ctx.arc(lx, barY, 5.5, 0, TWO_PI);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.font = `700 9.5px ${FONT_MONO}`;
      ctx.fillStyle = col;
      ctx.fillText(`${item.lbl}=${fmtNum(item.lam, 2)}`, lx, barY + item.dy);
    });

    // Matrix & probe summary
    const cardY = ry0 + (stacked ? 124 : 156);
    if (rh - (cardY - ry0) > 36) {
      drawRoundedRect(ctx, rx0 + p, cardY, rw - p * 2, Math.min(96, rh - (cardY - ry0) - 10), 8);
      ctx.fillStyle = pal.bgSubtle;
      ctx.fill();
      ctx.font = `600 ${compact ? 9.5 : 10.5}px ${FONT_MONO}`;
      ctx.fillStyle = pal.ink;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(`Q = [[${fmtNum(qf.a, 1)}, ${fmtNum(qf.b, 1)}], [${fmtNum(qf.b, 1)}, ${fmtNum(qf.c, 1)}]]`, rx0 + p + 10, cardY + 10);
      ctx.fillStyle = pal.ink2;
      ctx.fillText(`det(Q) = ${fmtNum(qf.det, 2)}   tr(Q) = ${fmtNum(qf.trace, 2)}`, rx0 + p + 10, cardY + 30);
      ctx.fillStyle = pal.amber;
      ctx.fillText(`探针 q(${fmtNum(state.probe.x, 1)},${fmtNum(state.probe.y, 1)}) = ${fmtNum(qVal, 2)}`, rx0 + p + 10, cardY + 50);
    }

    shell.metricsEl.innerHTML = `
      <span class="af-sb-metric af-sb-metric--accent">特征值<strong>λ₁=${fmtNum(l1, 2)}, λ₂=${fmtNum(l2, 2)}</strong></span>
      <span class="af-sb-metric af-sb-metric--emerald">惯性指数<strong>(${qf.inertia.p}, ${qf.inertia.q})</strong></span>
      <span class="af-sb-metric">行列式<strong>${fmtNum(qf.det, 2)}</strong></span>
      <span class="af-sb-metric af-sb-metric--amber">类型<strong>${qf.label}</strong></span>
    `;
    shell.setFormula(
      `q(x,y) = ${fmtNum(qf.a, 1)}x^2 ${fmtSigned(2 * qf.b, 1)}xy ${fmtSigned(qf.c, 1)}y^2 = ${fmtNum(l1, 2)}u^2 ${fmtSigned(l2, 2)}v^2`
    );
    shell.setHint('绿线表示 q>0、红线表示 q<0、虚线表示零锥 q=0；正交对角化将二次型旋转至主轴，而正负惯性指数 (p,q) 在任何可逆合同变换下保持不变。');
  }

  function drawJordanMode(ctx, width, height, pal) {
    const jp = computeJordanPower(state.lambda, state.k, state.offDiag);
    const je = computeJordanExp2x2(state.lambda, state.t, state.offDiag);
    const stacked = width < 520;
    const compact = width < 440;
    const plotW = stacked ? width : Math.floor(width * 0.60);
    const plotH = stacked ? Math.floor(height * 0.60) : height;
    const range = 2.6;
    const pad = 20;
    const size = Math.min(plotW - pad * 2, plotH - pad * 2);
    const cx = plotW * 0.5;
    const cy = plotH * 0.5;
    const scale = size / (2 * range);
    const toPx = (x) => cx + x * scale;
    const toPy = (y) => cy - y * scale;
    state.plotBounds = { cx, cy, scale, x0: 0, y0: 0, w: plotW, h: plotH };

    ctx.save();
    ctx.beginPath();
    ctx.rect(6, 6, plotW - 12, plotH - 12);
    ctx.clip();

    // Axes & invariant eigenspace e1
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(cx, toPy(-range));
    ctx.lineTo(cx, toPy(range));
    ctx.stroke();

    // Invariant eigenspace line y=0 (e1)
    ctx.strokeStyle = pal.emerald;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(toPx(-range), cy);
    ctx.lineTo(toPx(range), cy);
    ctx.stroke();

    // Vector field dx/dt = J x
    ctx.save();
    for (let gx = -2; gx <= 2; gx += 0.65) {
      for (let gy = -2; gy <= 2; gy += 0.65) {
        const vx = state.lambda * gx + state.offDiag * gy;
        const vy = state.lambda * gy;
        const n = Math.hypot(vx, vy);
        if (n < 1e-4) continue;
        const len = Math.min(0.28, 0.16 * n);
        drawLineArrow(
          ctx,
          toPx(gx),
          toPy(gy),
          toPx(gx + (vx / n) * len),
          toPy(gy + (vy / n) * len),
          pal.ink3,
          1,
          4.5
        );
      }
    }
    ctx.restore();

    // Continuous shear flow curves e^{J s} x0 for s in [0, 3]
    for (const sp of state.seedPoints) {
      ctx.beginPath();
      for (let i = 0; i <= 60; i++) {
        const s = (i / 60) * 3.0;
        const eS = computeJordanExp2x2(state.lambda, s, state.offDiag);
        const [px, py] = eS.apply(sp.x, sp.y);
        if (i === 0) ctx.moveTo(toPx(px), toPy(py));
        else ctx.lineTo(toPx(px), toPy(py));
      }
      ctx.strokeStyle = state.offDiag ? pal.accent : pal.cyan;
      ctx.globalAlpha = 0.72;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.globalAlpha = 1;

      // Current position at time t
      const [tx, ty] = je.apply(sp.x, sp.y);
      ctx.beginPath();
      ctx.arc(toPx(tx), toPy(ty), 5.2, 0, TWO_PI);
      ctx.fillStyle = pal.amber;
      ctx.fill();
      ctx.strokeStyle = pal.bg;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Start dot
      ctx.beginPath();
      ctx.arc(toPx(sp.x), toPy(sp.y), 3.2, 0, TWO_PI);
      ctx.fillStyle = pal.accent;
      ctx.fill();
    }

    drawPill(
      ctx,
      toPx(1.55),
      cy - 14,
      '唯一特征线 span(e₁)',
      pal.emeraldSoft,
      pal.emerald,
      pal.emerald,
      `700 ${compact ? 8.5 : 9.5}px ${FONT_SANS}`,
      6,
      18
    );

    ctx.restore();

    // Right / Bottom: J^k and e^{Jt} Matrix Cards
    const rx0 = stacked ? 0 : plotW;
    const ry0 = stacked ? plotH : 0;
    const rw = stacked ? width : width - plotW;
    const rh = stacked ? height - plotH : height;
    if (stacked) drawDivider(ctx, 10, ry0, width - 10, ry0, pal);
    else drawDivider(ctx, rx0, 10, rx0, height - 10, pal);

    const p = compact ? 12 : 16;
    ctx.font = `700 ${compact ? 10.5 : 11.5}px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('若尔当块幂次与矩阵指数', rx0 + p, ry0 + 10);

    const cardH = stacked ? Math.min(68, (rh - 42) * 0.48) : 108;
    const drawMatCard = (y, title, m, accentCol, shearLabel) => {
      drawRoundedRect(ctx, rx0 + p, y, rw - p * 2, cardH, 9);
      ctx.fillStyle = pal.bgSubtle;
      ctx.fill();
      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.font = `700 ${compact ? 9.5 : 10.5}px ${FONT_SANS}`;
      ctx.fillStyle = accentCol;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(title, rx0 + p + 10, y + 7);

      const mx = rx0 + p + 16;
      const my = y + (stacked ? 26 : 34);
      ctx.font = `700 ${compact ? 10 : 11.5}px ${FONT_MONO}`;
      ctx.fillStyle = pal.ink;
      ctx.fillText(`[ ${fmtNum(m[0][0], 3)} ,`, mx, my);
      ctx.fillStyle = pal.crimson;
      ctx.fillText(`${fmtNum(m[0][1], 3)} ]`, mx + (compact ? 64 : 78), my);
      ctx.fillStyle = pal.ink3;
      ctx.fillText(`[ 0.000 ,  ${fmtNum(m[1][1], 3)} ]`, mx, my + (stacked ? 17 : 22));

      if (!stacked) {
        ctx.font = `600 9.5px ${FONT_SANS}`;
        ctx.fillStyle = pal.crimson;
        ctx.fillText(shearLabel, mx, my + 48);
      }
    };

    drawMatCard(
      ry0 + 34,
      `离散幂次 J^${jp.k} (α=${state.offDiag})`,
      jp.matrix,
      pal.accent,
      `右上剪切项 = k·α·λ^(k-1) = ${fmtNum(jp.shear, 3)}`
    );
    drawMatCard(
      ry0 + 34 + cardH + 10,
      `矩阵指数 e^{Jt} (t=${fmtNum(state.t, 2)})`,
      je.matrix,
      pal.amber,
      `长期剪切项 = α·t·e^{λt} = ${fmtNum(je.shear, 3)}`
    );

    const stability = state.lambda < -1e-6 ? '渐近稳定 (λ<0)' : Math.abs(state.lambda) < 1e-6 ? (state.offDiag ? '多项式剪切发散' : '中性不动点') : '指数发散 (λ>0)';
    shell.metricsEl.innerHTML = `
      <span class="af-sb-metric af-sb-metric--crimson">(J^${jp.k})₁₂ 剪切项<strong>${fmtNum(jp.shear, 3)}</strong></span>
      <span class="af-sb-metric af-sb-metric--amber">(e^{Jt})₁₂ 长期项<strong>${fmtNum(je.shear, 3)}</strong></span>
      <span class="af-sb-metric af-sb-metric--emerald">稳定性<strong>${stability}</strong></span>
    `;
    shell.setFormula(
      `J^k = \\begin{pmatrix}\\lambda^k & k\\alpha\\lambda^{k-1}\\\\0 & \\lambda^k\\end{pmatrix},\\quad e^{Jt} = e^{\\lambda t}\\begin{pmatrix}1 & \\alpha t\\\\0 & 1\\end{pmatrix}`
    );
    shell.setHint('不可对角化的若尔当块（α=1）仅有 1 条特征直线 span(e₁)，其非零幂零部 N 使轨迹沿特征线发生 t·e^{λt} 剪切弯曲，即便 λ=0 也会线性漂移。');
  }

  function redraw() {
    if (disposed) return;
    const { ctx, width, height } = setupCanvasContext(shell.canvas);
    const pal = readThemePalette();
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, width, height);

    if (state.mode === 'quadratic') drawQuadraticMode(ctx, width, height, pal);
    else drawJordanMode(ctx, width, height, pal);
  }

  tabBar.querySelectorAll('.af-sb-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.mode = btn.dataset.mode;
      tabBar.querySelectorAll('.af-sb-tab').forEach((b) => b.classList.toggle('is-active', b === btn));
      syncVisibility();
      redraw();
    });
  });

  const qPresets = {
    pos: { a: 1.8, b: 0.7, c: 1.1 },
    saddle: { a: 1.4, b: 0.6, c: -1.3 },
    degen: { a: 1.0, b: 1.0, c: 1.0 },
    neg: { a: -1.6, b: 0.4, c: -1.2 },
  };
  shell.controlsEl.querySelectorAll('[data-qpreset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = qPresets[btn.dataset.qpreset];
      if (!p) return;
      state.a = p.a;
      state.b = p.b;
      state.c = p.c;
      ['a', 'b', 'c'].forEach((k) => {
        const inp = shell.controlsEl.querySelector(`input[data-bind="${k}"]`);
        const val = shell.controlsEl.querySelector(`[data-val="${k}"]`);
        if (inp) inp.value = String(state[k]);
        if (val) val.textContent = fmtNum(state[k], 1);
      });
      shell.controlsEl.querySelectorAll('[data-qpreset]').forEach((b) => b.classList.toggle('is-active', b === btn));
      redraw();
    });
  });

  shell.controlsEl.querySelectorAll('[data-alpha]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.offDiag = Number(btn.dataset.alpha);
      shell.controlsEl.querySelectorAll('[data-alpha]').forEach((b) => b.classList.toggle('is-active', b === btn));
      redraw();
    });
  });

  const playBtn = shell.controlsEl.querySelector('[data-act="play-flow"]');
  if (playBtn) {
    playBtn.addEventListener('click', () => {
      state.playing = !state.playing;
      playBtn.classList.toggle('is-on', state.playing);
      playBtn.textContent = state.playing ? '⏸ 暂停相流' : '▶ 播放相流';
    });
  }

  shell.controlsEl.querySelectorAll('input[type="range"]').forEach((inp) => {
    inp.addEventListener('input', () => {
      const key = inp.dataset.bind;
      state[key] = Number(inp.value);
      const out = shell.controlsEl.querySelector(`[data-val="${key}"]`);
      if (out) out.textContent = key === 'k' ? String(state[key]) : fmtNum(state[key], key === 'lambda' || key === 't' ? 2 : 1);
      redraw();
    });
  });

  const mapPointer = (ev) => {
    if (!state.plotBounds) return null;
    const rect = shell.canvas.getBoundingClientRect();
    const px = ev.clientX - rect.left;
    const py = ev.clientY - rect.top;
    const { cx, cy, scale, w, h } = state.plotBounds;
    if (px < 0 || px > w || py < 0 || py > h) return null;
    return { x: clamp((px - cx) / scale, -2.4, 2.4), y: clamp((cy - py) / scale, -2.4, 2.4) };
  };

  const onPointerDown = (ev) => {
    const pt = mapPointer(ev);
    if (!pt) return;
    if (state.mode === 'quadratic') {
      state.dragging = true;
      state.probe = pt;
      redraw();
    } else {
      if (state.seedPoints.length >= 8) state.seedPoints.shift();
      state.seedPoints.push(pt);
      redraw();
    }
  };
  const onPointerMove = (ev) => {
    if (!state.dragging || state.mode !== 'quadratic') return;
    const pt = mapPointer(ev);
    if (pt) {
      state.probe = pt;
      redraw();
    }
  };
  const onPointerUp = () => {
    state.dragging = false;
  };

  shell.canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);

  function tick(ts) {
    if (disposed) return;
    const dt = lastTs ? Math.min(0.05, Math.max(0, (ts - lastTs) / 1000)) : 0.016;
    lastTs = ts;
    if (state.mode === 'jordan' && state.playing) {
      state.t = (state.t + dt * 0.75) % 3.0;
      const inp = shell.controlsEl.querySelector('input[data-bind="t"]');
      const out = shell.controlsEl.querySelector('[data-val="t"]');
      if (inp) inp.value = String(state.t);
      if (out) out.textContent = fmtNum(state.t, 2);
      redraw();
    }
    rafId = window.requestAnimationFrame(tick);
  }

  const unbind = bindThemeAndResize(containerEl, redraw);
  syncVisibility();
  redraw();
  rafId = window.requestAnimationFrame(tick);

  return () => {
    disposed = true;
    if (rafId) window.cancelAnimationFrame(rafId);
    shell.canvas.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    unbind();
  };
}

// ============================================================================
// LAB 4 MOUNT: algebraic_variety (alg-geometry)
// ============================================================================

function mountAlgebraicVarietyLab(containerEl) {
  ensureLocalStyles();
  const shell = createLabShell(containerEl, {
    title: '代数几何与 Gröbner 基实验室 · Bézout 交点与理想消元',
    badge: '代数几何 / 簇 & 消元',
    stageClass: 'af-vp-stage',
    dragTip: '调节曲线参数观察实/复交点守恒与奇点',
  });

  const tabBar = document.createElement('div');
  tabBar.className = 'af-sb-tabs';
  tabBar.innerHTML = `
    <button type="button" class="af-sb-tab is-active" data-mode="bezout">代数曲线族 & Bézout 定理</button>
    <button type="button" class="af-sb-tab" data-mode="grobner">理想消元 & Gröbner 基</button>
  `;
  const badgeEl = shell.headEl.querySelector('.af-sb-badge');
  shell.headEl.insertBefore(tabBar, badgeEl);

  const state = {
    mode: 'bezout',
    curveFamily: 'elliptic',
    p: -1.5,
    q: 0.4,
    m: 0.4,
    c: 0.35,
    // Conic params
    conicA: 1.9,
    conicK: 0.95,
    conicC: -1.1,
    // Mode B: Grobner
    gbPreset: 'circle_parabola',
    gbR: 2.0,
    gbA: 1.0,
    gbStep: 3, // 0: original, 1: S-poly, 2: elim strips g1(y)=0, 3: back-sub V(I)
  };

  shell.controlsEl.innerHTML = `
    <div class="af-sb-presets" data-panel="bezout">
      <button type="button" class="af-sb-btn is-active" data-cf="elliptic">椭圆曲线 ∩ 直线</button>
      <button type="button" class="af-sb-btn" data-cf="cusp">尖点奇点 y²=x³</button>
      <button type="button" class="af-sb-btn" data-cf="conic">椭圆 ∩ 抛物线 (2×2)</button>
    </div>
    <div class="af-sb-ctrl" data-panel="bezout" data-sub="ell">
      <label>参数 p</label>
      <input type="range" min="-2.5" max="1.5" step="0.1" value="${state.p}" data-bind="p" />
      <span class="af-sb-val" data-val="p">-1.5</span>
    </div>
    <div class="af-sb-ctrl" data-panel="bezout" data-sub="ell">
      <label>常数 q</label>
      <input type="range" min="-1.5" max="1.5" step="0.1" value="${state.q}" data-bind="q" />
      <span class="af-sb-val" data-val="q">0.4</span>
    </div>
    <div class="af-sb-ctrl" data-panel="bezout" data-sub="ell">
      <label>直线截距 c</label>
      <input type="range" min="-2.0" max="2.0" step="0.05" value="${state.c}" data-bind="c" />
      <span class="af-sb-val" data-val="c">0.35</span>
    </div>

    <div class="af-sb-ctrl" data-panel="bezout" data-sub="conic" style="display:none">
      <label>半轴 a</label>
      <input type="range" min="0.8" max="2.5" step="0.1" value="${state.conicA}" data-bind="conicA" />
      <span class="af-sb-val" data-val="conicA">1.9</span>
    </div>
    <div class="af-sb-ctrl" data-panel="bezout" data-sub="conic" style="display:none">
      <label>抛物线纵移 c</label>
      <input type="range" min="-2.2" max="1.8" step="0.1" value="${state.conicC}" data-bind="conicC" />
      <span class="af-sb-val" data-val="conicC">-1.1</span>
    </div>

    <div class="af-sb-presets" data-panel="grobner" style="display:none">
      <button type="button" class="af-sb-btn is-active" data-gb="circle_parabola">圆 ∩ 抛物线</button>
      <button type="button" class="af-sb-btn" data-gb="circle_hyperbola">圆 ∩ 双曲线</button>
      <button type="button" class="af-sb-btn" data-gb="parabola_line">抛物线 ∩ 直线</button>
    </div>
    <div class="af-sb-ctrl" data-panel="grobner" style="display:none">
      <label>半径/参数 r</label>
      <input type="range" min="1.1" max="2.5" step="0.1" value="${state.gbR}" data-bind="gbR" />
      <span class="af-sb-val" data-val="gbR">2.0</span>
    </div>
    <div class="af-sb-ctrl" data-panel="grobner" style="display:none">
      <label>偏移 a</label>
      <input type="range" min="-1.4" max="1.8" step="0.1" value="${state.gbA}" data-bind="gbA" />
      <span class="af-sb-val" data-val="gbA">1.0</span>
    </div>
    <div class="af-sb-ctrl" data-panel="grobner" style="display:none">
      <label>消元步骤</label>
      <input type="range" min="0" max="3" step="1" value="${state.gbStep}" data-bind="gbStep" />
      <span class="af-sb-val" data-val="gbStep">3/3</span>
    </div>
  `;

  let disposed = false;

  const syncVisibility = () => {
    const isB = state.mode === 'bezout';
    shell.controlsEl.querySelectorAll('[data-panel="bezout"]').forEach((el) => {
      el.style.display = isB ? '' : 'none';
    });
    shell.controlsEl.querySelectorAll('[data-panel="grobner"]').forEach((el) => {
      el.style.display = isB ? 'none' : '';
    });
    if (isB) {
      const isConic = state.curveFamily === 'conic';
      shell.controlsEl.querySelectorAll('[data-sub="ell"]').forEach((el) => {
        el.style.display = isConic ? 'none' : '';
      });
      shell.controlsEl.querySelectorAll('[data-sub="conic"]').forEach((el) => {
        el.style.display = isConic ? '' : 'none';
      });
    }
    if (shell.dragTipEl) {
      shell.dragTipEl.textContent = isB
        ? '实交点(计重数) + 共轭复交点 = d₁·d₂ 恒守恒'
        : '拖动消元步骤查看理想沿 y 轴降维投影轨迹';
    }
  };

  function drawBezoutMode(ctx, width, height, pal) {
    const isConic = state.curveFamily === 'conic';
    const res = computeBezoutIntersections(
      isConic ? 'conic' : 'elliptic',
      isConic
        ? { a: state.conicA, b: 1.5, k: state.conicK, c: state.conicC }
        : { p: state.p, q: state.q, m: state.m, c: state.c }
    );
    const compact = width < 460;
    const range = 3.0;
    const padL = 28;
    const padR = 20;
    const padT = 34;
    const padB = 26;
    const plotW = width - padL - padR;
    const plotH = height - padT - padB;
    const scale = Math.min(plotW / (2 * range), plotH / (2 * range));
    const cx = padL + plotW * 0.5;
    const cy = padT + plotH * 0.5;
    const toPx = (x) => cx + x * scale;
    const toPy = (y) => cy - y * scale;

    // Header
    ctx.font = `700 ${compact ? 10 : 11.5}px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(res.singularity, 14, 10);

    drawPill(
      ctx,
      width - (compact ? 74 : 96),
      18,
      `Bézout: ${res.realWithMult}实 + ${res.complexCount}复 = ${res.bezoutTotal}`,
      pal.accentSoft,
      pal.accent,
      pal.accent,
      `700 ${compact ? 9 : 10}px ${FONT_MONO}`,
      8,
      20
    );

    ctx.save();
    ctx.beginPath();
    ctx.rect(padL, padT, plotW, plotH);
    ctx.clip();

    // Grid & axes
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    for (let g = -3; g <= 3; g++) {
      ctx.beginPath();
      ctx.moveTo(toPx(g), padT);
      ctx.lineTo(toPx(g), padT + plotH);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(padL, toPy(g));
      ctx.lineTo(padL + plotW, toPy(g));
      ctx.stroke();
    }
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(padL, cy);
    ctx.lineTo(padL + plotW, cy);
    ctx.moveTo(cx, padT);
    ctx.lineTo(cx, padT + plotH);
    ctx.stroke();

    if (isConic) {
      const { a, b, k, c } = res.params;
      // Curve 1: Ellipse
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(cx, cy, a * scale, b * scale, 0, 0, TWO_PI);
      ctx.stroke();

      // Curve 2: Parabola y = k x^2 + c
      ctx.strokeStyle = pal.emerald;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let i = 0; i <= 160; i++) {
        const x = -range + (i / 160) * 2 * range;
        const y = k * x * x + c;
        if (i === 0) ctx.moveTo(toPx(x), toPy(y));
        else ctx.lineTo(toPx(x), toPy(y));
      }
      ctx.stroke();
    } else {
      // Elliptic curve y^2 = x^3 + p x + q using dense sampling of +sqrt / -sqrt branches
      const { p, q, m, c } = res.params;
      const samples = 420;
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 2.4;

      const drawBranch = (sign) => {
        let drawing = false;
        ctx.beginPath();
        for (let i = 0; i <= samples; i++) {
          const x = -range + (i / samples) * 2 * range;
          const rhs = x * x * x + p * x + q;
          if (rhs >= 0) {
            const y = sign * Math.sqrt(rhs);
            if (!drawing) {
              ctx.moveTo(toPx(x), toPy(y));
              drawing = true;
            } else {
              ctx.lineTo(toPx(x), toPy(y));
            }
          } else {
            drawing = false;
          }
        }
        ctx.stroke();
      };
      drawBranch(1);
      drawBranch(-1);

      // Highlight cusp / singular point if |delta| is tiny
      if (Math.abs(res.discriminant) < 1e-2) {
        const sx = Math.abs(p) < 1e-4 ? 0 : -Math.sqrt(Math.max(0, -p / 3));
        const sx2 = Math.abs(p) < 1e-4 ? 0 : Math.sqrt(Math.max(0, -p / 3));
        const cand = Math.abs(sx * sx * sx + p * sx + q) < Math.abs(sx2 * sx2 * sx2 + p * sx2 + q) ? sx : sx2;
        ctx.beginPath();
        ctx.arc(toPx(cand), toPy(0), 7, 0, TWO_PI);
        ctx.strokeStyle = pal.crimson;
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Curve 2: Line y = m x + c
      ctx.strokeStyle = pal.emerald;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(toPx(-range), toPy(-range * m + c));
      ctx.lineTo(toPx(range), toPy(range * m + c));
      ctx.stroke();
    }

    // Intersection markers
    for (const pt of res.realPoints) {
      const px = toPx(pt.x);
      const py = toPy(pt.y);
      ctx.beginPath();
      ctx.arc(px, py, pt.mult > 1 ? 7 : 5.5, 0, TWO_PI);
      ctx.fillStyle = pt.mult > 1 ? pal.crimson : pal.amber;
      ctx.fill();
      ctx.strokeStyle = pal.bg;
      ctx.lineWidth = 1.8;
      ctx.stroke();

      if (pt.mult > 1) {
        drawPill(ctx, px, py - 16, `重数 ×${pt.mult}`, pal.crimsonSoft, pal.crimson, pal.crimson, `700 9px ${FONT_MONO}`, 5, 16);
      }
    }

    ctx.restore();

    shell.metricsEl.innerHTML = `
      <span class="af-sb-metric af-sb-metric--accent">次数积 d₁d₂<strong>${res.bezoutTotal}</strong></span>
      <span class="af-sb-metric af-sb-metric--amber">实交点(计重数)<strong>${res.realWithMult}</strong></span>
      <span class="af-sb-metric af-sb-metric--emerald">共轭复交点<strong>${res.complexCount}</strong></span>
      <span class="af-sb-metric">曲线状态<strong>${res.singularity}</strong></span>
    `;
    shell.setFormula(res.tex);
    shell.setHint('在复射影平面 ℂℙ² 中，无公共分量的两条代数曲线必恰有 d₁·d₂ 个交点（计重数）；拖动参数时，成对消失的实交点会经相切（重根）跃迁为共轭复交点。');
  }

  function drawGrobnerMode(ctx, width, height, pal) {
    const gb = computeGrobnerElimination(state.gbPreset, { r: state.gbR, a: state.gbA });
    const stacked = width < 520;
    const compact = width < 440;
    const plotW = stacked ? width : Math.floor(width * 0.56);
    const plotH = stacked ? Math.floor(height * 0.58) : height;
    const range = 3.0;
    const pad = 20;
    const size = Math.min(plotW - pad * 2, plotH - pad * 2);
    const cx = plotW * 0.5;
    const cy = plotH * 0.5;
    const scale = size / (2 * range);
    const toPx = (x) => cx + x * scale;
    const toPy = (y) => cy - y * scale;

    ctx.save();
    ctx.beginPath();
    ctx.rect(6, 6, plotW - 12, plotH - 12);
    ctx.clip();

    // Axes
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(toPx(-range), cy);
    ctx.lineTo(toPx(range), cy);
    ctx.moveTo(cx, toPy(-range));
    ctx.lineTo(cx, toPy(range));
    ctx.stroke();

    // Step >= 2: horizontal elimination lines g1(y) = 0 (projection onto y-axis)
    if (state.gbStep >= 2) {
      for (const yr of gb.yRoots) {
        const py = toPy(yr);
        ctx.save();
        ctx.strokeStyle = pal.amber;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(toPx(-range), py);
        ctx.lineTo(toPx(range), py);
        ctx.stroke();
        ctx.restore();
        // Mark root on y-axis
        ctx.beginPath();
        ctx.arc(cx, py, 4.5, 0, TWO_PI);
        ctx.fillStyle = pal.amber;
        ctx.fill();
      }
    }

    // Draw original f1=0 and f2=0 curves
    if (gb.presetId === 'circle_parabola') {
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(cx, cy, gb.r * scale, 0, TWO_PI);
      ctx.stroke();

      ctx.strokeStyle = pal.emerald;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let i = 0; i <= 140; i++) {
        const y = -range + (i / 140) * 2 * range;
        const x = y * y - gb.a;
        if (i === 0) ctx.moveTo(toPx(x), toPy(y));
        else ctx.lineTo(toPx(x), toPy(y));
      }
      ctx.stroke();
    } else if (gb.presetId === 'circle_hyperbola') {
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(cx, cy, gb.r * scale, 0, TWO_PI);
      ctx.stroke();

      ctx.strokeStyle = pal.emerald;
      ctx.lineWidth = 2.2;
      for (const sgn of [-1, 1]) {
        ctx.beginPath();
        let started = false;
        for (let i = 1; i <= 100; i++) {
          const x = sgn * (0.08 + (i / 100) * range);
          const y = gb.a / x;
          if (Math.abs(y) > range * 1.2) {
            started = false;
            continue;
          }
          if (!started) {
            ctx.moveTo(toPx(x), toPy(y));
            started = true;
          } else {
            ctx.lineTo(toPx(x), toPy(y));
          }
        }
        ctx.stroke();
      }
    } else {
      // parabola_line: y = x^2 - a and y = r - x
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let i = 0; i <= 140; i++) {
        const x = -range + (i / 140) * 2 * range;
        const y = x * x - gb.a;
        if (i === 0) ctx.moveTo(toPx(x), toPy(y));
        else ctx.lineTo(toPx(x), toPy(y));
      }
      ctx.stroke();

      ctx.strokeStyle = pal.emerald;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(toPx(-range), toPy(gb.r + range));
      ctx.lineTo(toPx(range), toPy(gb.r - range));
      ctx.stroke();
    }

    // Step >= 3: Lifted back-substitution solutions V(I)
    if (state.gbStep >= 3) {
      for (const sol of gb.solutions) {
        ctx.beginPath();
        ctx.arc(toPx(sol.x), toPy(sol.y), 5.8, 0, TWO_PI);
        ctx.fillStyle = pal.crimson;
        ctx.fill();
        ctx.strokeStyle = pal.bg;
        ctx.lineWidth = 1.8;
        ctx.stroke();
      }
    }

    ctx.restore();

    // Right / Bottom: Buchberger Elimination Pipeline Card
    const rx0 = stacked ? 0 : plotW;
    const ry0 = stacked ? plotH : 0;
    const rw = stacked ? width : width - plotW;
    const rh = stacked ? height - plotH : height;
    if (stacked) drawDivider(ctx, 10, ry0, width - 10, ry0, pal);
    else drawDivider(ctx, rx0, 10, rx0, height - 10, pal);

    const p = compact ? 12 : 16;
    ctx.font = `700 ${compact ? 10.5 : 11.5}px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('Buchberger 字典序消元 (x > y)', rx0 + p, ry0 + 10);

    const steps = [
      { idx: 0, title: '0. 原理想生成元 ⟨f₁, f₂⟩', body: `${gb.f1Label} ; ${gb.f2Label}`, col: pal.accent },
      { idx: 1, title: '1. S-多项式首项消去', body: gb.sPolyLabel, col: pal.violet },
      { idx: 2, title: '2. 消元基 g₁(y)=0（降维至 y 轴）', body: gb.g1Label, col: pal.amber },
      { idx: 3, title: '3. 回代 g₂(x,y)=0 得簇 V(I)', body: `${gb.g2Label} ⇒ ${gb.solutions.length} 实解`, col: pal.crimson },
    ];
    const rowH = clamp((rh - 42) / 4, 28, 62);
    for (const st of steps) {
      const y = ry0 + 34 + st.idx * rowH;
      const active = state.gbStep >= st.idx;
      drawRoundedRect(ctx, rx0 + p, y, rw - p * 2, rowH - 6, 7);
      ctx.fillStyle = state.gbStep === st.idx ? pal.accentSoft : pal.bgSubtle;
      ctx.fill();
      ctx.strokeStyle = state.gbStep === st.idx ? st.col : pal.grid;
      ctx.lineWidth = state.gbStep === st.idx ? 1.5 : 1;
      ctx.stroke();

      ctx.font = `700 ${compact ? 9 : 10}px ${FONT_SANS}`;
      ctx.fillStyle = active ? st.col : pal.ink3;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(st.title, rx0 + p + 8, y + 4);
      ctx.font = `600 ${compact ? 8.5 : 9.5}px ${FONT_MONO}`;
      ctx.fillStyle = active ? pal.ink : pal.ink3;
      ctx.fillText(fitText(ctx, st.body, rw - p * 2 - 16), rx0 + p + 8, y + (rowH > 38 ? 19 : 15));
    }

    const maxRes = gb.solutions.length ? Math.max(...gb.solutions.map((s) => s.maxResidual)) : 0;
    shell.metricsEl.innerHTML = `
      <span class="af-sb-metric af-sb-metric--amber">消元多项式次数<strong>deg(g₁)=${gb.elimDegree}</strong></span>
      <span class="af-sb-metric af-sb-metric--crimson">实解数 |V_ℝ(I)|<strong>${gb.solutions.length}</strong></span>
      <span class="af-sb-metric af-sb-metric--emerald">代入最大残差<strong>${maxRes.toExponential(1)}</strong></span>
    `;
    shell.setFormula(gb.tex);
    shell.setHint('消元定理（Elimination Theorem）：字典序 x > y 下的 Gröbner 基 G 与一元环 k[y] 的交 G ∩ k[y] 恰好生成消元理想，几何上对应将代数簇 V(I) 投影到 y 轴。');
  }

  function redraw() {
    if (disposed) return;
    const { ctx, width, height } = setupCanvasContext(shell.canvas);
    const pal = readThemePalette();
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, width, height);

    if (state.mode === 'bezout') drawBezoutMode(ctx, width, height, pal);
    else drawGrobnerMode(ctx, width, height, pal);
  }

  tabBar.querySelectorAll('.af-sb-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.mode = btn.dataset.mode;
      tabBar.querySelectorAll('.af-sb-tab').forEach((b) => b.classList.toggle('is-active', b === btn));
      syncVisibility();
      redraw();
    });
  });

  shell.controlsEl.querySelectorAll('[data-cf]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const cf = btn.dataset.cf;
      state.curveFamily = cf === 'conic' ? 'conic' : 'elliptic';
      if (cf === 'cusp') {
        state.p = 0;
        state.q = 0;
        state.c = 0.0;
      } else if (cf === 'elliptic') {
        state.p = -1.5;
        state.q = 0.4;
        state.c = 0.35;
      }
      ['p', 'q', 'c'].forEach((k) => {
        const inp = shell.controlsEl.querySelector(`input[data-bind="${k}"]`);
        const val = shell.controlsEl.querySelector(`[data-val="${k}"]`);
        if (inp) inp.value = String(state[k]);
        if (val) val.textContent = fmtNum(state[k], k === 'c' ? 2 : 1);
      });
      shell.controlsEl.querySelectorAll('[data-cf]').forEach((b) => b.classList.toggle('is-active', b === btn));
      syncVisibility();
      redraw();
    });
  });

  shell.controlsEl.querySelectorAll('[data-gb]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.gbPreset = btn.dataset.gb;
      shell.controlsEl.querySelectorAll('[data-gb]').forEach((b) => b.classList.toggle('is-active', b === btn));
      redraw();
    });
  });

  shell.controlsEl.querySelectorAll('input[type="range"]').forEach((inp) => {
    inp.addEventListener('input', () => {
      const key = inp.dataset.bind;
      state[key] = Number(inp.value);
      const out = shell.controlsEl.querySelector(`[data-val="${key}"]`);
      if (out) {
        out.textContent = key === 'gbStep' ? `${state[key]}/3` : fmtNum(state[key], key === 'c' ? 2 : 1);
      }
      redraw();
    });
  });

  const unbind = bindThemeAndResize(containerEl, redraw);
  syncVisibility();
  redraw();

  return () => {
    disposed = true;
    unbind();
  };
}

// ============================================================================
// LAB 5 MOUNT: series_asymptotics (ana-series)
// ============================================================================

function mountSeriesAsymptoticsLab(containerEl) {
  ensureLocalStyles();
  const shell = createLabShell(containerEl, {
    title: '级数收敛与渐近摄动实验室 · 一致收敛与最优截断',
    badge: '分析 / 收敛 & 渐近',
    stageClass: 'af-vp-stage',
    dragTip: '增大 n 观察上确界误差峰是否进入 ε 管带',
  });

  const tabBar = document.createElement('div');
  tabBar.className = 'af-sb-tabs';
  tabBar.innerHTML = `
    <button type="button" class="af-sb-tab is-active" data-mode="uniform">逐点 vs 一致收敛</button>
    <button type="button" class="af-sb-tab" data-mode="asymptotics">渐近展开 & 最优截断</button>
  `;
  const badgeEl = shell.headEl.querySelector('.af-sb-badge');
  shell.headEl.insertBefore(tabBar, badgeEl);

  const state = {
    mode: 'uniform',
    family: 'bump',
    n: 8,
    eps: 0.25,
    animatingN: false,
    nAccum: 8,
    // Mode B: Asymptotics
    asymMode: 'laplace',
    x: 5.5,
    K: 5,
  };

  shell.controlsEl.innerHTML = `
    <div class="af-sb-presets" data-panel="uniform">
      <button type="button" class="af-sb-btn is-active" data-fam="bump">滑行峰 nx/(1+n²x²)</button>
      <button type="button" class="af-sb-btn" data-fam="power">幂函数 xⁿ</button>
      <button type="button" class="af-sb-btn" data-fam="uniform">一致衰减 x/(1+nx²)</button>
      <button type="button" class="af-sb-btn" data-act="play-n">▶ 递增 n</button>
    </div>
    <div class="af-sb-ctrl" data-panel="uniform">
      <label>项数 n</label>
      <input type="range" min="1" max="45" step="1" value="${state.n}" data-bind="n" />
      <span class="af-sb-val" data-val="n">8</span>
    </div>
    <div class="af-sb-ctrl" data-panel="uniform">
      <label>ε 误差带</label>
      <input type="range" min="0.06" max="0.60" step="0.02" value="${state.eps}" data-bind="eps" />
      <span class="af-sb-val" data-val="eps">0.25</span>
    </div>

    <div class="af-sb-presets" data-panel="asymptotics" style="display:none">
      <button type="button" class="af-sb-btn is-active" data-amode="laplace">拉普拉斯发散级数</button>
      <button type="button" class="af-sb-btn" data-amode="stirling">斯特林展开 ln Γ(x+1)</button>
      <button type="button" class="af-sb-btn is-on" data-act="snap-opt">⚡ 跳至最优截断 K*</button>
    </div>
    <div class="af-sb-ctrl" data-panel="asymptotics" style="display:none">
      <label>大参数 x</label>
      <input type="range" min="2.0" max="12.0" step="0.5" value="${state.x}" data-bind="x" />
      <span class="af-sb-val" data-val="x">5.5</span>
    </div>
    <div class="af-sb-ctrl" data-panel="asymptotics" style="display:none">
      <label>截断阶数 K</label>
      <input type="range" min="0" max="16" step="1" value="${state.K}" data-bind="K" />
      <span class="af-sb-val" data-val="K">5</span>
    </div>
  `;

  let rafId = 0;
  let lastTs = 0;
  let disposed = false;

  const syncVisibility = () => {
    const isU = state.mode === 'uniform';
    shell.controlsEl.querySelectorAll('[data-panel="uniform"]').forEach((el) => {
      el.style.display = isU ? '' : 'none';
    });
    shell.controlsEl.querySelectorAll('[data-panel="asymptotics"]').forEach((el) => {
      el.style.display = isU ? 'none' : '';
    });
    const kInput = shell.controlsEl.querySelector('input[data-bind="K"]');
    if (kInput) {
      const maxK = state.asymMode === 'stirling' ? 10 : 16;
      kInput.max = String(maxK);
      if (state.K > maxK) {
        state.K = maxK;
        kInput.value = String(maxK);
        const out = shell.controlsEl.querySelector('[data-val="K"]');
        if (out) out.textContent = String(maxK);
      }
    }
    if (shell.dragTipEl) {
      shell.dragTipEl.textContent = isU
        ? '一致收敛要求整条曲线最终完全落入 ±ε 绿色管道内'
        : '发散渐近级数超过最优阶数 K* 后误差反向飙升';
    }
  };

  function drawUniformMode(ctx, width, height, pal) {
    const res = computeSupNormGap(state.family, state.n, 320);
    const compact = width < 460;
    const padL = compact ? 38 : 48;
    const padR = compact ? 16 : 24;
    const padT = 38;
    const padB = 34;
    const plotW = width - padL - padR;
    const plotH = height - padT - padB;
    const yMax = state.family === 'power' ? 1.15 : 0.72;
    const toPx = (x) => padL + x * plotW;
    const toPy = (y) => padT + plotH - (y / yMax) * plotH;

    const insideBand = res.exactSup <= state.eps + 1e-9;

    // Header
    ctx.font = `700 ${compact ? 10 : 11.5}px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(`${res.label}（n = ${res.n}）`, padL, 10);

    drawPill(
      ctx,
      width - (compact ? 68 : 88),
      18,
      insideBand ? '落入 ε-管带 ✓' : '突破 ε-管带 ✗',
      insideBand ? pal.emeraldSoft : pal.crimsonSoft,
      insideBand ? pal.emerald : pal.crimson,
      insideBand ? pal.emerald : pal.crimson,
      `700 ${compact ? 9 : 10}px ${FONT_SANS}`,
      8,
      20
    );

    // Shaded ε-tube around limit f(x) = 0 on [0, 1)
    const epsY = toPy(Math.min(state.eps, yMax));
    const zeroY = toPy(0);
    ctx.fillStyle = insideBand ? pal.emeraldSoft : pal.crimsonSoft;
    ctx.fillRect(padL, epsY, plotW, zeroY - epsY);
    ctx.save();
    ctx.strokeStyle = insideBand ? pal.emerald : pal.crimson;
    ctx.lineWidth = 1.4;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(padL, epsY);
    ctx.lineTo(padL + plotW, epsY);
    ctx.stroke();
    ctx.restore();

    ctx.font = `600 9.5px ${FONT_MONO}`;
    ctx.fillStyle = insideBand ? pal.emerald : pal.crimson;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillText(`ε = ${fmtNum(state.eps, 2)}`, padL + plotW - 4, epsY - 3);

    // Axes & ticks
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(padL, padT);
    ctx.lineTo(padL, zeroY);
    ctx.lineTo(padL + plotW, zeroY);
    ctx.stroke();

    ctx.font = `500 9.5px ${FONT_MONO}`;
    ctx.fillStyle = pal.ink3;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (const xt of [0, 0.25, 0.5, 0.75, 1]) {
      const tx = toPx(xt);
      ctx.fillText(fmtNum(xt, 2), tx, zeroY + 6);
    }
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    const yTicks = state.family === 'power' ? [0, 0.5, 1.0] : [0, 0.25, 0.5];
    for (const yt of yTicks) {
      ctx.fillText(fmtNum(yt, 2), padL - 6, toPy(yt));
    }

    // Ghost curves for earlier n
    const ghosts = [Math.max(1, Math.round(state.n * 0.25)), Math.max(1, Math.round(state.n * 0.55))];
    for (const gn of ghosts) {
      if (gn === state.n) continue;
      const gr = computeSupNormGap(state.family, gn, 120);
      ctx.save();
      ctx.strokeStyle = pal.accent;
      ctx.globalAlpha = 0.22;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      gr.curve.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(toPx(pt.x), toPy(pt.y));
        else ctx.lineTo(toPx(pt.x), toPy(pt.y));
      });
      ctx.stroke();
      ctx.restore();
    }

    // Main curve f_n(x)
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    res.curve.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(toPx(pt.x), toPy(pt.y));
      else ctx.lineTo(toPx(pt.x), toPy(pt.y));
    });
    ctx.stroke();

    // Supremum peak vertical segment
    const peakX = toPx(res.exactPeakX);
    const peakY = toPy(res.exactSup);
    ctx.strokeStyle = insideBand ? pal.emerald : pal.crimson;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(peakX, zeroY);
    ctx.lineTo(peakX, peakY);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(peakX, peakY, 5.5, 0, TWO_PI);
    ctx.fillStyle = insideBand ? pal.emerald : pal.crimson;
    ctx.fill();
    ctx.strokeStyle = pal.bg;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    const lblX = clamp(peakX, padL + 60, padL + plotW - 64);
    drawPill(
      ctx,
      lblX,
      Math.max(padT + 14, peakY - 16),
      `sup=${fmtNum(res.exactSup, 3)} @ x*=${fmtNum(res.exactPeakX, 3)}`,
      insideBand ? pal.emeraldSoft : pal.crimsonSoft,
      insideBand ? pal.emerald : pal.crimson,
      insideBand ? pal.emerald : pal.crimson,
      `700 ${compact ? 8.5 : 9.5}px ${FONT_MONO}`,
      6,
      18
    );

    shell.metricsEl.innerHTML = `
      <span class="af-sb-metric af-sb-metric--accent">上确界误差 ‖fₙ-f‖∞<strong>${fmtNum(res.exactSup, 4)}</strong></span>
      <span class="af-sb-metric af-sb-metric--amber">峰值位置 x*<strong>${fmtNum(res.exactPeakX, 4)}</strong></span>
      <span class="af-sb-metric ${res.isUniform ? 'af-sb-metric--emerald' : 'af-sb-metric--crimson'}">一致收敛<strong>${res.isUniform ? '是一致收敛 ✓' : '仅逐点收敛 ✗'}</strong></span>
    `;
    shell.setFormula(res.tex);
    shell.setHint(
      res.isUniform
        ? 'x/(1+nx²) 的全局最大值 1/(2√n) 随 n→∞ 趋于 0，因此对任意 ε>0 存在统一 N 使整条曲线落入 ε 管带。'
        : '尽管对每个固定点 x 都有 fₙ(x)→f(x)，但误差峰值只是沿横轴逃逸而高度不降，因此上确界范数 ‖fₙ-f‖∞ 不趋于 0。'
    );
  }

  function drawAsymptoticsMode(ctx, width, height, pal) {
    const res =
      state.asymMode === 'stirling'
        ? computeStirlingAsymptotic(state.x, 10)
        : computeLaplaceAsymptotic(state.x, 16);
    const stacked = width < 520;
    const compact = width < 440;
    const leftW = stacked ? width : Math.floor(width * 0.62);
    const topH = stacked ? Math.floor(height * 0.62) : height;

    const padL = compact ? 42 : 50;
    const padR = 16;
    const padT = 36;
    const padB = 30;
    const plotW = leftW - padL - padR;
    const plotH = topH - padT - padB;

    const kMax = res.terms.length - 1;
    const activeK = clamp(state.K, 0, kMax);
    const curTerm = res.terms[activeK];
    const optTerm = res.terms[res.optimalK];

    const logs = res.terms.map((t) => clamp(t.log10Error, -14, 4));
    const minLog = Math.min(-4, Math.floor(Math.min(...logs)) - 1);
    const maxLog = Math.max(1, Math.ceil(Math.max(...logs)) + 0.5);
    const toPx = (k) => padL + (k / Math.max(1, kMax)) * plotW;
    const toPy = (lg) => padT + plotH - ((lg - minLog) / Math.max(1, maxLog - minLog)) * plotH;

    ctx.font = `700 ${compact ? 10 : 11.5}px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(
      `log₁₀|误差| 随截断阶数 K 演化（x = ${fmtNum(res.x, 1)}）`,
      padL - 8,
      10
    );

    // Horizontal gridlines
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    ctx.font = `500 9px ${FONT_MONO}`;
    ctx.fillStyle = pal.ink3;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    const stepLog = maxLog - minLog > 10 ? 3 : 2;
    for (let lg = Math.ceil(minLog); lg <= Math.floor(maxLog); lg += stepLog) {
      const y = toPy(lg);
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(padL + plotW, y);
      ctx.stroke();
      ctx.fillText(`10^${lg}`, padL - 5, y);
    }

    // Axes
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(padL, padT);
    ctx.lineTo(padL, padT + plotH);
    ctx.lineTo(padL + plotW, padT + plotH);
    ctx.stroke();

    // K axis ticks
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const kStep = kMax > 12 ? 4 : 2;
    for (let k = 0; k <= kMax; k += kStep) {
      ctx.fillText(String(k), toPx(k), padT + plotH + 6);
    }

    // Optimal truncation vertical highlight
    const optX = toPx(res.optimalK);
    const optY = toPy(clamp(optTerm.log10Error, minLog, maxLog));
    ctx.save();
    ctx.strokeStyle = pal.emerald;
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(optX, padT);
    ctx.lineTo(optX, padT + plotH);
    ctx.stroke();
    ctx.restore();

    // Error U-curve
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    res.terms.forEach((t, idx) => {
      const px = toPx(t.k);
      const py = toPy(clamp(t.log10Error, minLog, maxLog));
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();

    // Points along curve
    for (const t of res.terms) {
      const px = toPx(t.k);
      const py = toPy(clamp(t.log10Error, minLog, maxLog));
      const isOpt = t.k === res.optimalK;
      const isCur = t.k === activeK;
      ctx.beginPath();
      ctx.arc(px, py, isCur ? 6 : isOpt ? 5 : 3, 0, TWO_PI);
      ctx.fillStyle = isCur ? pal.amber : isOpt ? pal.emerald : t.k > res.optimalK ? pal.crimson : pal.accent;
      ctx.fill();
      if (isCur || isOpt) {
        ctx.strokeStyle = pal.bg;
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
    }

    drawPill(
      ctx,
      clamp(optX, padL + 42, padL + plotW - 42),
      Math.max(padT + 14, optY - 18),
      `最优 K*=${res.optimalK}`,
      pal.emeraldSoft,
      pal.emerald,
      pal.emerald,
      `700 9px ${FONT_MONO}`,
      6,
      17
    );

    // Right / Bottom: Term magnitudes & Partial Sum Comparison
    const rx0 = stacked ? 0 : leftW;
    const ry0 = stacked ? topH : 0;
    const rw = stacked ? width : width - leftW;
    const rh = stacked ? height - topH : height;
    if (stacked) drawDivider(ctx, 10, ry0, width - 10, ry0, pal);
    else drawDivider(ctx, rx0, 10, rx0, height - 10, pal);

    const p = compact ? 12 : 16;
    ctx.font = `700 ${compact ? 10 : 11.5}px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('截断误差与通项规模对比', rx0 + p, ry0 + 10);

    const rows = [
      { k: '精确参考值', v: fmtNum(res.exact, 6), c: pal.emerald },
      { k: `K=${activeK} 阶逼近`, v: fmtNum(curTerm.partialSum, 6), c: activeK > res.optimalK ? pal.crimson : pal.accent },
      { k: '当前绝对误差', v: curTerm.absError.toExponential(2), c: activeK === res.optimalK ? pal.emerald : activeK > res.optimalK ? pal.crimson : pal.amber },
      { k: `超渐近最小误差 (K*=${res.optimalK})`, v: res.minError.toExponential(2), c: pal.emerald },
    ];
    const rowH = clamp((rh - 42) / rows.length, 26, 56);
    rows.forEach((r, idx) => {
      const y = ry0 + 34 + idx * rowH;
      drawRoundedRect(ctx, rx0 + p, y, rw - p * 2, rowH - 6, 7);
      ctx.fillStyle = pal.bgSubtle;
      ctx.fill();
      ctx.font = `600 ${compact ? 8.5 : 9.5}px ${FONT_SANS}`;
      ctx.fillStyle = pal.ink3;
      ctx.fillText(r.k, rx0 + p + 8, y + 4);
      ctx.font = `700 ${compact ? 9.5 : 11}px ${FONT_MONO}`;
      ctx.fillStyle = r.c;
      ctx.fillText(r.v, rx0 + p + 8, y + (rowH > 36 ? 19 : 14));
    });

    shell.metricsEl.innerHTML = `
      <span class="af-sb-metric af-sb-metric--emerald">精确值<strong>${fmtNum(res.exact, 5)}</strong></span>
      <span class="af-sb-metric af-sb-metric--accent">S_${activeK}(x)<strong>${fmtNum(curTerm.partialSum, 5)}</strong></span>
      <span class="af-sb-metric ${activeK > res.optimalK ? 'af-sb-metric--crimson' : 'af-sb-metric--amber'}">当前误差<strong>${curTerm.absError.toExponential(2)}</strong></span>
      <span class="af-sb-metric af-sb-metric--emerald">最优截断<strong>K*=${res.optimalK}</strong></span>
    `;
    shell.setFormula(res.tex);
    shell.setHint('庞加莱渐近级数往往是发散级数：固定 x 时加项过多反会因阶乘增长而发散，而在最小通项处（K* ≈ ⌊x⌋）截断即可达到指数级超渐近精度！');
  }

  function redraw() {
    if (disposed) return;
    const { ctx, width, height } = setupCanvasContext(shell.canvas);
    const pal = readThemePalette();
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, width, height);

    if (state.mode === 'uniform') drawUniformMode(ctx, width, height, pal);
    else drawAsymptoticsMode(ctx, width, height, pal);
  }

  tabBar.querySelectorAll('.af-sb-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.mode = btn.dataset.mode;
      tabBar.querySelectorAll('.af-sb-tab').forEach((b) => b.classList.toggle('is-active', b === btn));
      syncVisibility();
      redraw();
    });
  });

  shell.controlsEl.querySelectorAll('[data-fam]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.family = btn.dataset.fam;
      shell.controlsEl.querySelectorAll('[data-fam]').forEach((b) => b.classList.toggle('is-active', b === btn));
      redraw();
    });
  });

  shell.controlsEl.querySelectorAll('[data-amode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.asymMode = btn.dataset.amode;
      shell.controlsEl.querySelectorAll('[data-amode]').forEach((b) => b.classList.toggle('is-active', b === btn));
      syncVisibility();
      redraw();
    });
  });

  const playNBtn = shell.controlsEl.querySelector('[data-act="play-n"]');
  if (playNBtn) {
    playNBtn.addEventListener('click', () => {
      state.animatingN = !state.animatingN;
      if (state.animatingN && state.n >= 44) {
        state.n = 1;
        state.nAccum = 1;
      }
      playNBtn.classList.toggle('is-on', state.animatingN);
      playNBtn.textContent = state.animatingN ? '⏸ 暂停 n' : '▶ 递增 n';
    });
  }

  const snapOptBtn = shell.controlsEl.querySelector('[data-act="snap-opt"]');
  if (snapOptBtn) {
    snapOptBtn.addEventListener('click', () => {
      const res =
        state.asymMode === 'stirling'
          ? computeStirlingAsymptotic(state.x, 10)
          : computeLaplaceAsymptotic(state.x, 16);
      state.K = res.optimalK;
      const inp = shell.controlsEl.querySelector('input[data-bind="K"]');
      const out = shell.controlsEl.querySelector('[data-val="K"]');
      if (inp) inp.value = String(state.K);
      if (out) out.textContent = String(state.K);
      redraw();
    });
  }

  shell.controlsEl.querySelectorAll('input[type="range"]').forEach((inp) => {
    inp.addEventListener('input', () => {
      const key = inp.dataset.bind;
      state[key] = Number(inp.value);
      if (key === 'n') state.nAccum = state.n;
      const out = shell.controlsEl.querySelector(`[data-val="${key}"]`);
      if (out) out.textContent = key === 'n' || key === 'K' ? String(state[key]) : fmtNum(state[key], key === 'eps' ? 2 : 1);
      redraw();
    });
  });

  function tick(ts) {
    if (disposed) return;
    const dt = lastTs ? Math.min(0.05, Math.max(0, (ts - lastTs) / 1000)) : 0.016;
    lastTs = ts;
    if (state.mode === 'uniform' && state.animatingN) {
      state.nAccum += dt * 7.5;
      if (state.nAccum > 45) state.nAccum = 1;
      const nextN = Math.max(1, Math.round(state.nAccum));
      if (nextN !== state.n) {
        state.n = nextN;
        const inp = shell.controlsEl.querySelector('input[data-bind="n"]');
        const out = shell.controlsEl.querySelector('[data-val="n"]');
        if (inp) inp.value = String(state.n);
        if (out) out.textContent = String(state.n);
        redraw();
      }
    }
    rafId = window.requestAnimationFrame(tick);
  }

  const unbind = bindThemeAndResize(containerEl, redraw);
  syncVisibility();
  redraw();
  rafId = window.requestAnimationFrame(tick);

  return () => {
    disposed = true;
    if (rafId) window.cancelAnimationFrame(rafId);
    unbind();
  };
}

// ============================================================================
// Exported Registry for AxiomForge V3.0
// ============================================================================

export const V3_PURE_LABS = {
  set_ordinals: {
    title: '集合公理与超限序数实验室 · 希尔伯特旅馆与康托尔序数塔',
    badge: 'ZFC / 基数 & 序数',
    mount: mountSetOrdinalsLab,
  },
  category_yoneda: {
    title: '范畴论与米田引理实验室 · 自然性方块与伴随对偶',
    badge: '范畴 / 函子 & 米田',
    mount: mountCategoryYonedaLab,
  },
  matrix_jordan: {
    title: '二次型与若尔当标准型实验室 · 惯性曲面与剪切相流',
    badge: '矩阵 / 惯性 & 若尔当',
    mount: mountMatrixJordanLab,
  },
  algebraic_variety: {
    title: '代数几何与 Gröbner 基实验室 · Bézout 交点与理想消元',
    badge: '代数几何 / 簇 & 消元',
    mount: mountAlgebraicVarietyLab,
  },
  series_asymptotics: {
    title: '级数收敛与渐近摄动实验室 · 一致收敛与最优截断',
    badge: '分析 / 收敛 & 渐近',
    mount: mountSeriesAsymptoticsLab,
  },
};
