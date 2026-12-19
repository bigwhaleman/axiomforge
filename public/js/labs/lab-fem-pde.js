// 数理经纬 · AxiomForge — Numerical PDE & Finite Element Method (FEM) Interactive Lab
// Dual-Mode High-Precision Simulation:
//   Mode A: 2D P1 Triangular Galerkin FEM (-∇²u = f, u|∂Ω = 0) on L-Shape / Holed Plate / Rectangle
//           with CSR Sparse Stiffness Assembly, Conjugate Gradient Solver, Gradient Stress |∇u|,
//           Interactive 1-Ring Hat Support Patch, and Synchronized Sparse K Spy Plot.
//   Mode B: 1D Variational Weak Solution (-u'' = f, u(0)=u(1)=0), 3-Point Gauss-Legendre Assembly,
//           O(N) Thomas Algorithm, Interactive Weighted Hat Basis Functions, Adaptive Mesh Refinement,
//           and Exact Log-Log O(h²) Convergence Curve.

import {
  createLabShell,
  readThemePalette,
  setupCanvasContext,
  bindThemeAndResize,
} from './lab-kit.js';

const FONT_SANS = 'Inter, "Noto Sans SC", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
const FONT_MONO = '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';
const FEM_STYLE_ID = 'axiomforge-fem-pde-styles';

function ensureFemStyles() {
  if (typeof document === 'undefined' || document.getElementById(FEM_STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = FEM_STYLE_ID;
  style.textContent = `
    .af-sb-stage--fem {
      height: 344px;
    }
    .af-fem-ctrl-group {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
    }
    .af-fem-ctrl-sep {
      width: 1px;
      height: 18px;
      background: var(--v10-border-strong, rgba(24,24,27,0.14));
      margin: 0 2px;
    }
    @media (max-width: 520px) {
      .af-sb-stage--fem {
        height: 436px;
      }
      .af-fem-ctrl-sep {
        display: none;
      }
    }
  `;
  document.head.appendChild(style);
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function safeNum(v, fallback = 0) {
  return Number.isFinite(v) ? v : fallback;
}

function fmtFixed(v, digits = 3) {
  if (!Number.isFinite(v)) return '0';
  const r = Math.abs(v) < 1e-12 ? 0 : v;
  return r.toFixed(digits);
}

function fmtSci(v) {
  if (!Number.isFinite(v)) return '0';
  const a = Math.abs(v);
  if (a === 0) return '0.0e+0';
  if (a >= 1e-2 && a < 1e3) return v.toFixed(3);
  return v.toExponential(1);
}

function parseHexColor(hex) {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function sampleColorStops(stops, t) {
  const u = clamp(safeNum(t, 0), 0, 1);
  const scaled = u * (stops.length - 1);
  const idx = Math.min(stops.length - 2, Math.floor(scaled));
  const frac = scaled - idx;
  const c0 = stops[idx];
  const c1 = stops[idx + 1];
  const r = Math.round(lerp(c0[0], c1[0], frac));
  const g = Math.round(lerp(c0[1], c1[1], frac));
  const b = Math.round(lerp(c0[2], c1[2], frac));
  return `rgb(${r},${g},${b})`;
}

const CMAP_U_LIGHT = ['#EEF2FF', '#A5B4FC', '#38BDF8', '#14B8A6', '#F59E0B'].map(parseHexColor);
const CMAP_U_DARK = ['#171C2E', '#4F46E5', '#0284C7', '#14B8A6', '#FBBF24'].map(parseHexColor);
const CMAP_GRAD_LIGHT = ['#F5F3FF', '#C4B5FD', '#F59E0B', '#EA580C', '#BE123C'].map(parseHexColor);
const CMAP_GRAD_DARK = ['#1A192A', '#6D28D9', '#D97706', '#F97316', '#FB7185'].map(parseHexColor);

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

function drawPill(ctx, text, x, y, { bg, border, color, font, align = 'left' }) {
  ctx.save();
  ctx.font = font || `600 10.5px ${FONT_SANS}`;
  const m = ctx.measureText(text);
  const padX = 7;
  const h = 18;
  const w = m.width + padX * 2;
  let rx = x;
  if (align === 'center') rx = x - w / 2;
  else if (align === 'right') rx = x - w;
  const ry = y - h / 2;

  ctx.fillStyle = bg;
  ctx.strokeStyle = border;
  ctx.lineWidth = 1;
  drawRoundedRect(ctx, rx, ry, w, h, 5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, rx + w / 2, ry + h / 2 + 0.5);
  ctx.restore();
  return w;
}

// ============================================================================
// Pure Mathematical Core: Mode A — 2D P1 Triangular Galerkin FEM Solver
// ============================================================================

export const DOMAIN_PRESETS = {
  lshape: { label: 'L 型凹角域', short: 'L 型域' },
  hole: { label: '带孔承力板', short: '带孔板' },
  rect: { label: '矩形热传导板', short: '矩形板' },
};

export const DENSITY_PRESETS = {
  coarse: { label: '粗网格', M: 8 },
  medium: { label: '中网格', M: 12 },
  fine: { label: '细网格', M: 16 },
};

export const LOAD_PRESETS = {
  uniform: { label: '均匀载荷 f=1' },
  hotspot: { label: '局部集中热源' },
};

function isCellActive(domain, ix, iy, M) {
  if (ix < 0 || ix >= M || iy < 0 || iy >= M) return false;
  if (domain === 'lshape') {
    const half = M >> 1;
    return !(ix >= half && iy >= half);
  }
  if (domain === 'hole') {
    const q1 = M >> 2;
    const q3 = M - q1;
    return !(ix >= q1 && ix < q3 && iy >= q1 && iy < q3);
  }
  return true;
}

function eval2DLoad(domain, loadType, x, y) {
  if (loadType === 'uniform') return 1.0;
  let cx = 0.36;
  let cy = 0.36;
  let sigma = 0.11;
  if (domain === 'hole') {
    cx = 0.17;
    cy = 0.22;
    sigma = 0.105;
  } else if (domain === 'rect') {
    cx = 0.34;
    cy = 0.62;
    sigma = 0.12;
  }
  const dx = x - cx;
  const dy = y - cy;
  return 0.2 + 14.0 * Math.exp(-(dx * dx + dy * dy) / (2 * sigma * sigma));
}

/**
 * Generates an exact non-inverted CCW triangular mesh on the requested engineering domain.
 * Applies a mild acute-angle shear on odd interior rows so every triangle is strictly CCW
 * with high angle quality and genuine 1-ring P1 stiffness coupling (5–7 nonzeros per row).
 */
export function build2DMesh(domain = 'lshape', M = 12) {
  const stride = M + 1;
  const gridToNode = new Int32Array(stride * stride).fill(-1);
  const nodes = [];
  const dofMap = [];
  const dofToNode = [];

  for (let iy = 0; iy <= M; iy++) {
    for (let ix = 0; ix <= M; ix++) {
      const c00 = isCellActive(domain, ix - 1, iy - 1, M);
      const c10 = isCellActive(domain, ix, iy - 1, M);
      const c01 = isCellActive(domain, ix - 1, iy, M);
      const c11 = isCellActive(domain, ix, iy, M);
      if (!(c00 || c10 || c01 || c11)) continue;

      const isInterior = c00 && c10 && c01 && c11;
      let x = ix / M;
      const y = iy / M;
      if (isInterior && (iy & 1) === 1) {
        x += 0.26 / M;
      }

      const nid = nodes.length;
      gridToNode[iy * stride + ix] = nid;
      nodes.push({ x, y, isInterior, ix, iy });
      if (isInterior) {
        const dof = dofToNode.length;
        dofMap.push(dof);
        dofToNode.push(nid);
      } else {
        dofMap.push(-1);
      }
    }
  }

  const triangles = [];
  const nodeTriangles = Array.from({ length: nodes.length }, () => []);
  const edgeCounts = new Map();

  const registerEdge = (a, b) => {
    const lo = a < b ? a : b;
    const hi = a < b ? b : a;
    const key = lo * 100000 + hi;
    edgeCounts.set(key, (edgeCounts.get(key) || 0) + 1);
  };

  const addTri = (a, b, c) => {
    const pa = nodes[a];
    const pb = nodes[b];
    const pc = nodes[c];
    const twoA = (pb.x - pa.x) * (pc.y - pa.y) - (pc.x - pa.x) * (pb.y - pa.y);
    let v0 = a;
    let v1 = b;
    let v2 = c;
    let area2 = twoA;
    if (area2 < 0) {
      v1 = c;
      v2 = b;
      area2 = -twoA;
    }
    const tid = triangles.length;
    triangles.push([v0, v1, v2, area2 * 0.5]);
    nodeTriangles[v0].push(tid);
    nodeTriangles[v1].push(tid);
    nodeTriangles[v2].push(tid);
    registerEdge(v0, v1);
    registerEdge(v1, v2);
    registerEdge(v2, v0);
  };

  for (let iy = 0; iy < M; iy++) {
    for (let ix = 0; ix < M; ix++) {
      if (!isCellActive(domain, ix, iy, M)) continue;
      const n00 = gridToNode[iy * stride + ix];
      const n10 = gridToNode[iy * stride + (ix + 1)];
      const n01 = gridToNode[(iy + 1) * stride + ix];
      const n11 = gridToNode[(iy + 1) * stride + (ix + 1)];

      const p00 = nodes[n00];
      const p10 = nodes[n10];
      const p01 = nodes[n01];
      const p11 = nodes[n11];

      const d0 = (p11.x - p00.x) ** 2 + (p11.y - p00.y) ** 2;
      const d1 = (p01.x - p10.x) ** 2 + (p01.y - p10.y) ** 2;
      if (d0 <= d1) {
        addTri(n00, n10, n11);
        addTri(n00, n11, n01);
      } else {
        addTri(n00, n10, n01);
        addTri(n10, n11, n01);
      }
    }
  }

  const boundaryEdges = [];
  for (const [key, count] of edgeCounts.entries()) {
    if (count === 1) {
      const lo = Math.floor(key / 100000);
      const hi = key - lo * 100000;
      boundaryEdges.push([lo, hi]);
    }
  }

  return {
    domain,
    M,
    nodes,
    dofMap,
    dofToNode,
    nDof: dofToNode.length,
    triangles,
    nodeTriangles,
    boundaryEdges,
  };
}

/**
 * Assembles the exact P1 Galerkin global stiffness matrix K_int in CSR format
 * and consistent load vector F_int, then solves K_int U = F_int via Conjugate Gradient.
 */
export function solve2DFemPoisson(domain = 'lshape', M = 12, loadType = 'uniform') {
  const mesh = build2DMesh(domain, M);
  const { nodes, dofMap, dofToNode, nDof, triangles } = mesh;

  const rowMaps = Array.from({ length: nDof }, () => new Map());
  const F = new Float64Array(nDof);
  const triGrads = new Array(triangles.length);

  for (let t = 0; t < triangles.length; t++) {
    const [v0, v1, v2, area] = triangles[t];
    const p0 = nodes[v0];
    const p1 = nodes[v1];
    const p2 = nodes[v2];
    const inv2A = 1 / (2 * area);

    const gx0 = (p1.y - p2.y) * inv2A;
    const gy0 = (p2.x - p1.x) * inv2A;
    const gx1 = (p2.y - p0.y) * inv2A;
    const gy1 = (p0.x - p2.x) * inv2A;
    const gx2 = (p0.y - p1.y) * inv2A;
    const gy2 = (p1.x - p0.x) * inv2A;

    triGrads[t] = [gx0, gy0, gx1, gy1, gx2, gy2];

    const gx = [gx0, gx1, gx2];
    const gy = [gy0, gy1, gy2];
    const vs = [v0, v1, v2];
    const dofs = [dofMap[v0], dofMap[v1], dofMap[v2]];

    // 3-midpoint quadrature on triangle (exact for degree-2 polynomials)
    const f01 = eval2DLoad(domain, loadType, 0.5 * (p0.x + p1.x), 0.5 * (p0.y + p1.y));
    const f12 = eval2DLoad(domain, loadType, 0.5 * (p1.x + p2.x), 0.5 * (p1.y + p2.y));
    const f20 = eval2DLoad(domain, loadType, 0.5 * (p2.x + p0.x), 0.5 * (p2.y + p0.y));
    const fLoc = [
      (area / 6) * (f01 + f20),
      (area / 6) * (f01 + f12),
      (area / 6) * (f12 + f20),
    ];

    for (let a = 0; a < 3; a++) {
      const da = dofs[a];
      if (da < 0) continue;
      F[da] += fLoc[a];
      const mapA = rowMaps[da];
      for (let b = 0; b < 3; b++) {
        const db = dofs[b];
        if (db < 0) continue;
        const ke = area * (gx[a] * gx[b] + gy[a] * gy[b]);
        mapA.set(db, (mapA.get(db) || 0) + ke);
      }
    }
    void vs;
  }

  // Convert rowMaps to sorted CSR, pruning exact numerical zeros
  const rowPtr = new Int32Array(nDof + 1);
  const colList = [];
  const valList = [];
  for (let i = 0; i < nDof; i++) {
    rowPtr[i] = colList.length;
    const cols = Array.from(rowMaps[i].keys()).sort((a, b) => a - b);
    for (let k = 0; k < cols.length; k++) {
      const c = cols[k];
      const val = rowMaps[i].get(c);
      if (c === i || Math.abs(val) > 1e-12) {
        colList.push(c);
        valList.push(val);
      }
    }
  }
  rowPtr[nDof] = colList.length;
  const colIdx = Int32Array.from(colList);
  const values = Float64Array.from(valList);
  const nnz = values.length;
  const density = nDof > 0 ? (nnz / (nDof * nDof)) * 100 : 0;

  // Sparse matrix-vector multiply: y = K * x
  const matVec = (x, out) => {
    for (let i = 0; i < nDof; i++) {
      let s = 0;
      const start = rowPtr[i];
      const end = rowPtr[i + 1];
      for (let p = start; p < end; p++) {
        s += values[p] * x[colIdx[p]];
      }
      out[i] = s;
    }
  };

  // Conjugate Gradient (CG) solver
  const U = new Float64Array(nDof);
  const r = new Float64Array(nDof);
  const p = new Float64Array(nDof);
  const Ap = new Float64Array(nDof);
  let fNormSq = 0;
  for (let i = 0; i < nDof; i++) {
    r[i] = F[i];
    p[i] = F[i];
    fNormSq += F[i] * F[i];
  }
  const fNorm = Math.sqrt(fNormSq) || 1;
  let rsOld = fNormSq;
  const tolSq = (1e-10 * fNorm) ** 2;
  const maxIter = Math.max(250, 5 * nDof);
  let cgIters = 0;

  if (rsOld > 1e-30) {
    for (let iter = 1; iter <= maxIter; iter++) {
      matVec(p, Ap);
      let pAp = 0;
      for (let i = 0; i < nDof; i++) pAp += p[i] * Ap[i];
      if (pAp <= 1e-30) break;
      const alpha = rsOld / pAp;
      let rsNew = 0;
      for (let i = 0; i < nDof; i++) {
        U[i] += alpha * p[i];
        r[i] -= alpha * Ap[i];
        rsNew += r[i] * r[i];
      }
      cgIters = iter;
      if (rsNew <= tolSq) break;
      const beta = rsNew / rsOld;
      for (let i = 0; i < nDof; i++) {
        p[i] = r[i] + beta * p[i];
      }
      rsOld = rsNew;
    }
  }

  // Exact residual verification ||KU - F||_2 / ||F||_2
  matVec(U, Ap);
  let resSq = 0;
  for (let i = 0; i < nDof; i++) {
    const d = Ap[i] - F[i];
    resSq += d * d;
  }
  const residual = Math.sqrt(resSq) / fNorm;

  // Map interior DOFs back to full nodal vector
  const uNodes = new Float64Array(nodes.length);
  let maxU = 0;
  for (let i = 0; i < nDof; i++) {
    const val = U[i];
    uNodes[dofToNode[i]] = val;
    if (val > maxU) maxU = val;
  }

  // Per-element mean u and exact piecewise-constant gradient magnitude |∇u_h|
  const triU = new Float64Array(triangles.length);
  const triGradMag = new Float64Array(triangles.length);
  let maxGrad = 0;
  for (let t = 0; t < triangles.length; t++) {
    const [v0, v1, v2] = triangles[t];
    const u0 = uNodes[v0];
    const u1 = uNodes[v1];
    const u2 = uNodes[v2];
    triU[t] = (u0 + u1 + u2) / 3;
    const [gx0, gy0, gx1, gy1, gx2, gy2] = triGrads[t];
    const dudx = u0 * gx0 + u1 * gx1 + u2 * gx2;
    const dudy = u0 * gy0 + u1 * gy1 + u2 * gy2;
    const gmag = Math.hypot(dudx, dudy);
    triGradMag[t] = gmag;
    if (gmag > maxGrad) maxGrad = gmag;
  }

  // Pick a signature default interior DOF near the most interesting geometric feature
  let targetX = 0.5;
  let targetY = 0.5;
  if (domain === 'lshape') {
    targetX = 0.42;
    targetY = 0.42;
  } else if (domain === 'hole') {
    targetX = 0.17;
    targetY = 0.25;
  }
  let defaultDof = 0;
  let bestDist = Infinity;
  for (let i = 0; i < nDof; i++) {
    const nd = nodes[dofToNode[i]];
    const d = Math.hypot(nd.x - targetX, nd.y - targetY);
    if (d < bestDist) {
      bestDist = d;
      defaultDof = i;
    }
  }

  return {
    mesh,
    rowPtr,
    colIdx,
    values,
    F,
    U,
    uNodes,
    triU,
    triGradMag,
    nnz,
    density,
    cgIters,
    residual,
    maxU: Math.max(maxU, 1e-12),
    maxGrad: Math.max(maxGrad, 1e-12),
    defaultDof,
  };
}

// ============================================================================
// Pure Mathematical Core: Mode B — 1D Variational FEM, Hat Basis & O(h²)
// ============================================================================

const GL3_X = [-Math.sqrt(3 / 5), 0, Math.sqrt(3 / 5)];
const GL3_W = [5 / 9, 8 / 9, 5 / 9];

const GL5_X = [
  -0.906179845938664,
  -0.5384693101056831,
  0,
  0.5384693101056831,
  0.906179845938664,
];
const GL5_W = [
  0.2369268850561891,
  0.4786286704993665,
  0.5688888888888889,
  0.4786286704993665,
  0.2369268850561891,
];

export const CASE_1D_PRESETS = {
  smooth: { label: '双频光滑波' },
  peak: { label: '局部尖峰热源' },
};

function get1DBenchmark(caseId) {
  if (caseId === 'peak') {
    const x0 = 0.72;
    const sig = 0.065;
    const invS2 = 1 / (sig * sig);
    const g = (x) => Math.exp(-0.5 * (x - x0) * (x - x0) * invS2);
    const g0 = g(0);
    const g1 = g(1);
    return {
      u: (x) => g(x) - (1 - x) * g0 - x * g1,
      du: (x) => -(x - x0) * invS2 * g(x) + g0 - g1,
      f: (x) => {
        const d = x - x0;
        return invS2 * (1 - d * d * invS2) * g(x);
      },
      monitor: (x) => {
        const d = x - x0;
        // Dip-free optimal equidistribution envelope for |u''(x)|^(2/5) around the peak
        return 0.48 + 5.2 * Math.exp(-0.5 * (d * d) / (0.11 * 0.11));
      },
    };
  }
  const pi = Math.PI;
  const pi2 = pi * pi;
  return {
    u: (x) => Math.sin(pi * x) + 0.4 * Math.sin(3 * pi * x),
    du: (x) => pi * Math.cos(pi * x) + 1.2 * pi * Math.cos(3 * pi * x),
    f: (x) => pi2 * Math.sin(pi * x) + 3.6 * pi2 * Math.sin(3 * pi * x),
    monitor: (x) => {
      const u2 = Math.abs(pi2 * Math.sin(pi * x) + 3.6 * pi2 * Math.sin(3 * pi * x));
      return 1.2 + Math.pow(u2, 0.45);
    },
  };
}

function build1DNodes(N, caseId, meshType) {
  const xs = new Float64Array(N + 1);
  if (meshType !== 'adaptive') {
    for (let i = 0; i <= N; i++) xs[i] = i / N;
    return xs;
  }
  const bm = get1DBenchmark(caseId);
  const M = 400;
  const cdf = new Float64Array(M + 1);
  cdf[0] = 0;
  let prevM = bm.monitor(0);
  for (let k = 1; k <= M; k++) {
    const xk = k / M;
    const curM = bm.monitor(xk);
    cdf[k] = cdf[k - 1] + 0.5 * (prevM + curM) / M;
    prevM = curM;
  }
  const total = cdf[M] || 1;
  xs[0] = 0;
  xs[N] = 1;
  let ptr = 0;
  for (let i = 1; i < N; i++) {
    const target = (i / N) * total;
    while (ptr < M - 1 && cdf[ptr + 1] < target) ptr++;
    const c0 = cdf[ptr];
    const c1 = cdf[ptr + 1];
    const frac = c1 > c0 ? (target - c0) / (c1 - c0) : 0;
    xs[i] = (ptr + frac) / M;
  }
  return xs;
}

/**
 * Solves 1D -u''(x) = f(x), u(0)=u(1)=0 via P1 Galerkin FEM with exact 3-point Gauss-Legendre
 * load assembly and O(N) Thomas algorithm, plus exact high-order L2 & H1 error norms.
 */
export function solve1DFemPoisson(N = 8, caseId = 'smooth', meshType = 'uniform') {
  const nElem = clamp(Math.round(N), 3, 64);
  const bm = get1DBenchmark(caseId);
  const xs = build1DNodes(nElem, caseId, meshType);
  const m = nElem - 1; // interior DOFs

  const hs = new Float64Array(nElem);
  let hMax = 0;
  let hMin = Infinity;
  for (let k = 0; k < nElem; k++) {
    hs[k] = xs[k + 1] - xs[k];
    if (hs[k] > hMax) hMax = hs[k];
    if (hs[k] < hMin) hMin = hs[k];
  }

  // Tridiagonal stiffness K (sub a, diag b, sup c) and load F
  const a = new Float64Array(m);
  const b = new Float64Array(m);
  const c = new Float64Array(m);
  const F = new Float64Array(m);

  for (let j = 0; j < m; j++) {
    b[j] = 1 / hs[j] + 1 / hs[j + 1];
    if (j > 0) a[j] = -1 / hs[j];
    if (j < m - 1) c[j] = -1 / hs[j + 1];
  }

  // Assemble RHS with composite 3-point Gauss-Legendre quadrature per element
  // (6 sub-panels x 3-pt GL ensures exact nodal superconvergence even on coarse graded meshes)
  const RHS_SUB = 6;
  for (let k = 0; k < nElem; k++) {
    const xL = xs[k];
    const hk = hs[k];
    const subH = hk / RHS_SUB;
    let fL = 0;
    let fR = 0;
    for (let s = 0; s < RHS_SUB; s++) {
      const sa = xL + s * subH;
      const smid = sa + 0.5 * subH;
      const shalf = 0.5 * subH;
      for (let q = 0; q < 3; q++) {
        const x = smid + shalf * GL3_X[q];
        const w = GL3_W[q] * shalf;
        const fx = bm.f(x);
        const t = (x - xL) / hk;
        fL += w * fx * (1 - t);
        fR += w * fx * t;
      }
    }
    if (k > 0) F[k - 1] += fL;
    if (k < nElem - 1) F[k] += fR;
  }

  // O(N) Thomas Algorithm for SPD tridiagonal system
  const cPrime = new Float64Array(m);
  const dPrime = new Float64Array(m);
  cPrime[0] = m > 1 ? c[0] / b[0] : 0;
  dPrime[0] = F[0] / b[0];
  for (let i = 1; i < m; i++) {
    const denom = b[i] - a[i] * cPrime[i - 1];
    cPrime[i] = i < m - 1 ? c[i] / denom : 0;
    dPrime[i] = (F[i] - a[i] * dPrime[i - 1]) / denom;
  }
  const U = new Float64Array(nElem + 1);
  U[0] = 0;
  U[nElem] = 0;
  if (m > 0) {
    U[m] = dPrime[m - 1];
    for (let i = m - 2; i >= 0; i--) {
      U[i + 1] = dPrime[i] - cPrime[i] * U[i + 2];
    }
  }

  // Exact high-order composite Gauss-Legendre error integration (4 sub-cells x 5 pts per element)
  let errL2Sq = 0;
  let exactL2Sq = 0;
  let errH1Sq = 0;
  const SUB = 4;
  for (let k = 0; k < nElem; k++) {
    const xL = xs[k];
    const hk = hs[k];
    const uL = U[k];
    const uR = U[k + 1];
    const slope = (uR - uL) / hk;
    const subH = hk / SUB;
    for (let s = 0; s < SUB; s++) {
      const sa = xL + s * subH;
      const smid = sa + 0.5 * subH;
      const shalf = 0.5 * subH;
      for (let q = 0; q < 5; q++) {
        const x = smid + shalf * GL5_X[q];
        const w = shalf * GL5_W[q];
        const t = (x - xL) / hk;
        const uh = uL + (uR - uL) * t;
        const uEx = bm.u(x);
        const duEx = bm.du(x);
        const e = uEx - uh;
        const de = duEx - slope;
        errL2Sq += w * e * e;
        exactL2Sq += w * uEx * uEx;
        errH1Sq += w * de * de;
      }
    }
  }

  const l2Err = Math.sqrt(Math.max(0, errL2Sq));
  const exactL2 = Math.sqrt(Math.max(1e-18, exactL2Sq));
  const relL2Pct = (l2Err / exactL2) * 100;
  const h1Err = Math.sqrt(Math.max(0, errH1Sq));

  // Signature default highlighted interior node (largest |U_j|)
  let peakNode = 1;
  let peakAbs = -1;
  for (let j = 1; j < nElem; j++) {
    if (Math.abs(U[j]) > peakAbs) {
      peakAbs = Math.abs(U[j]);
      peakNode = j;
    }
  }

  return {
    N: nElem,
    caseId,
    meshType,
    xs,
    hs,
    U,
    hMax,
    hMin,
    l2Err,
    relL2Pct,
    h1Err,
    peakNode,
  };
}

/**
 * Evaluates the full log-log convergence curve and empirical order p for Mode B.
 */
export function compute1DConvergence(currentN, caseId, meshType) {
  const sampleNs = [4, 6, 8, 12, 16, 24];
  const points = sampleNs.map((n) => {
    const res = solve1DFemPoisson(n, caseId, meshType);
    return {
      N: n,
      h: res.hMax,
      l2Err: Math.max(res.l2Err, 1e-14),
      h1Err: Math.max(res.h1Err, 1e-14),
    };
  });

  const cur = solve1DFemPoisson(currentN, caseId, meshType);
  const refined = solve1DFemPoisson(Math.min(64, currentN * 2), caseId, meshType);
  const denom = Math.log(Math.max(cur.hMax, 1e-12) / Math.max(refined.hMax, 1e-12));
  const num = Math.log(Math.max(cur.l2Err, 1e-14) / Math.max(refined.l2Err, 1e-14));
  const order = Math.abs(denom) > 1e-9 && Number.isFinite(num / denom) ? num / denom : 2.0;

  return {
    current: cur,
    points,
    order,
  };
}

// ============================================================================
// Rendering & Interactive Mount: mountFemPoissonLab
// ============================================================================

const FORMULA_2D =
  'a(u_h, v_h) = \\int_\\Omega \\nabla u_h \\cdot \\nabla v_h\\,dx = \\int_\\Omega f v_h\\,dx,\\;\\; K_{ij} = \\int_\\Omega \\nabla\\phi_i \\cdot \\nabla\\phi_j\\,dx';
const FORMULA_1D =
  'u_h(x)=\\sum_{j=1}^{N-1} U_j \\phi_j(x),\\;\\; \\|u - u_h\\|_{L^2} \\le C h^2 \\|u\'\'\\|_{L^2}';

const HINT_2D =
  '交互提示：悬停或点击左侧 2D 网格的任意内部节点（或右侧刚度矩阵任意行），同步高亮帽子基函数 φᵢ 的 1-环紧支集星形 Patch 与稀疏刚度阵 K 的对应非零元；切换到「应力场 |∇u|」可直击 L 型凹角奇异应力集中热点。';
const HINT_1D =
  '交互提示：拖动滑块改变单元数 N，并在左侧悬停或点击任意节点突出对应的加权帽子基函数 Uⱼφⱼ(x)；切换「局部尖峰热源」+「自适应局部加密」直观对比误差骤降与右图 O(h²) 双对数收敛阶。';

function mountFemPoissonLab(containerEl) {
  ensureFemStyles();

  const shell = createLabShell(containerEl, {
    title: '实时仿真 · 有限元弱解 (FEM)、稀疏刚度矩阵与帽子基函数',
    badge: '数值 PDE / 有限元仿真',
    formula: FORMULA_2D,
    hint: HINT_2D,
    stageClass: 'af-sb-stage--fem',
    dragTip: '',
  });

  // Insert 2-mode switch tabs cleanly in card header
  const tabBar = document.createElement('div');
  tabBar.className = 'af-sb-tabs';
  tabBar.innerHTML = `
    <button type="button" class="af-sb-tab is-active" data-mode="2d">2D 复杂几何与稀疏刚度阵</button>
    <button type="button" class="af-sb-tab" data-mode="1d">1D 帽子基函数与 O(h²) 收敛</button>
  `;
  const badgeEl = shell.headEl.querySelector('.af-sb-badge');
  shell.headEl.insertBefore(tabBar, badgeEl);

  const state = {
    mode: '2d',
    // Mode A (2D)
    domain: 'lshape',
    density: 'medium',
    loadType: 'uniform',
    fieldView: 'u', // 'u' | 'grad'
    showMesh: true,
    selectedDof: null,
    hoveredDof: null,
    sol2d: null,
    // Mode B (1D)
    n1d: 8,
    case1d: 'smooth',
    mesh1d: 'uniform',
    selectedNode1d: null,
    hoveredNode1d: null,
    sol1d: null,
  };

  // Interactive hit-testing layout geometry (updated every draw)
  const hitGeom = {
    // 2D left panel transform
    x0: 0,
    y0: 0,
    scale: 1,
    // 2D right spy plot box
    spyX: 0,
    spyY: 0,
    spySize: 100,
    // 1D left plot box
    p1X: 0,
    p1Y: 0,
    p1W: 100,
    p1H: 100,
  };

  let disposed = false;
  let rafId = 0;

  function recompute2D(resetSelection = true) {
    const M = DENSITY_PRESETS[state.density].M;
    state.sol2d = solve2DFemPoisson(state.domain, M, state.loadType);
    if (resetSelection || state.selectedDof === null || state.selectedDof >= state.sol2d.mesh.nDof) {
      state.selectedDof = state.sol2d.defaultDof;
    }
    state.hoveredDof = null;
  }

  function recompute1D(resetSelection = true) {
    state.sol1d = compute1DConvergence(state.n1d, state.case1d, state.mesh1d);
    if (
      resetSelection ||
      state.selectedNode1d === null ||
      state.selectedNode1d < 1 ||
      state.selectedNode1d >= state.sol1d.current.N
    ) {
      state.selectedNode1d = state.sol1d.current.peakNode;
    }
    state.hoveredNode1d = null;
  }

  // Build controls DOM (toggled cleanly by mode)
  shell.controlsEl.innerHTML = `
    <div class="af-fem-ctrl-group" data-panel="2d">
      <div class="af-sb-presets" data-group="domain">
        <button type="button" class="af-sb-btn is-active" data-domain="lshape">L 型凹角域</button>
        <button type="button" class="af-sb-btn" data-domain="hole">带孔承力板</button>
        <button type="button" class="af-sb-btn" data-domain="rect">矩形热传导板</button>
      </div>
      <span class="af-fem-ctrl-sep"></span>
      <div class="af-sb-presets" data-group="density">
        <button type="button" class="af-sb-btn" data-density="coarse">粗网格</button>
        <button type="button" class="af-sb-btn is-active" data-density="medium">中网格</button>
        <button type="button" class="af-sb-btn" data-density="fine">细网格</button>
      </div>
      <span class="af-fem-ctrl-sep"></span>
      <div class="af-sb-presets" data-group="load">
        <button type="button" class="af-sb-btn is-active" data-load="uniform">均匀载荷 f=1</button>
        <button type="button" class="af-sb-btn" data-load="hotspot">局部集中热源</button>
      </div>
      <span class="af-fem-ctrl-sep"></span>
      <div class="af-sb-presets" data-group="view">
        <button type="button" class="af-sb-btn is-active" data-view="u">解场 u(x,y)</button>
        <button type="button" class="af-sb-btn" data-view="grad">应力场 |∇u|</button>
        <button type="button" class="af-sb-btn is-on" data-action="toggle-mesh">网格线</button>
      </div>
    </div>

    <div class="af-fem-ctrl-group" data-panel="1d" style="display:none;width:100%;">
      <div class="af-sb-ctrl" style="max-width:260px;">
        <label for="af-fem-n1d">单元数 N</label>
        <input id="af-fem-n1d" type="range" min="3" max="24" step="1" value="8" />
        <span class="af-sb-val" data-val="n1d">N = 8</span>
      </div>
      <span class="af-fem-ctrl-sep"></span>
      <div class="af-sb-presets" data-group="case1d">
        <button type="button" class="af-sb-btn is-active" data-case1d="smooth">双频光滑波</button>
        <button type="button" class="af-sb-btn" data-case1d="peak">局部尖峰热源</button>
      </div>
      <span class="af-fem-ctrl-sep"></span>
      <div class="af-sb-presets" data-group="mesh1d">
        <button type="button" class="af-sb-btn is-active" data-mesh1d="uniform">均匀网格</button>
        <button type="button" class="af-sb-btn" data-mesh1d="adaptive">自适应局部加密</button>
      </div>
    </div>
  `;

  const panel2dEl = shell.controlsEl.querySelector('[data-panel="2d"]');
  const panel1dEl = shell.controlsEl.querySelector('[data-panel="1d"]');
  const n1dSlider = shell.controlsEl.querySelector('#af-fem-n1d');
  const n1dValEl = shell.controlsEl.querySelector('[data-val="n1d"]');
  const meshBtn = shell.controlsEl.querySelector('[data-action="toggle-mesh"]');

  const domainBtns = Array.from(shell.controlsEl.querySelectorAll('[data-domain]'));
  const densityBtns = Array.from(shell.controlsEl.querySelectorAll('[data-density]'));
  const loadBtns = Array.from(shell.controlsEl.querySelectorAll('[data-load]'));
  const viewBtns = Array.from(shell.controlsEl.querySelectorAll('[data-view]'));
  const case1dBtns = Array.from(shell.controlsEl.querySelectorAll('[data-case1d]'));
  const mesh1dBtns = Array.from(shell.controlsEl.querySelectorAll('[data-mesh1d]'));
  const modeBtns = Array.from(tabBar.querySelectorAll('[data-mode]'));

  function scheduleRedraw() {
    if (disposed || rafId) return;
    rafId = requestAnimationFrame(() => {
      rafId = 0;
      if (!disposed) redraw();
    });
  }

  function syncModeUI() {
    const is2D = state.mode === '2d';
    modeBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.mode === state.mode));
    panel2dEl.style.display = is2D ? 'flex' : 'none';
    panel1dEl.style.display = is2D ? 'none' : 'flex';
    shell.setFormula(is2D ? FORMULA_2D : FORMULA_1D);
    shell.setHint(is2D ? HINT_2D : HINT_1D);
    scheduleRedraw();
  }

  modeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (state.mode === btn.dataset.mode) return;
      state.mode = btn.dataset.mode;
      syncModeUI();
    });
  });

  domainBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.domain = btn.dataset.domain;
      domainBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
      recompute2D(true);
      scheduleRedraw();
    });
  });

  densityBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.density = btn.dataset.density;
      densityBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
      recompute2D(true);
      scheduleRedraw();
    });
  });

  loadBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.loadType = btn.dataset.load;
      loadBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
      recompute2D(false);
      scheduleRedraw();
    });
  });

  viewBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.fieldView = btn.dataset.view;
      viewBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
      scheduleRedraw();
    });
  });

  meshBtn.addEventListener('click', () => {
    state.showMesh = !state.showMesh;
    meshBtn.classList.toggle('is-on', state.showMesh);
    scheduleRedraw();
  });

  n1dSlider.addEventListener('input', () => {
    state.n1d = clamp(Math.round(Number(n1dSlider.value)), 3, 24);
    n1dValEl.textContent = `N = ${state.n1d}`;
    recompute1D(true);
    scheduleRedraw();
  });

  case1dBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.case1d = btn.dataset.case1d;
      case1dBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
      recompute1D(true);
      scheduleRedraw();
    });
  });

  mesh1dBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.mesh1d = btn.dataset.mesh1d;
      mesh1dBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
      recompute1D(true);
      scheduleRedraw();
    });
  });

  // ==========================================================================
  // Metrics Rendering (Strict NaN / Infinity / undefined Guard)
  // ==========================================================================

  function updateMetrics() {
    if (state.mode === '2d') {
      const sol = state.sol2d;
      if (!sol) return;
      const activeDof = state.hoveredDof !== null ? state.hoveredDof : state.selectedDof;
      const rowNnz =
        activeDof !== null && activeDof >= 0 && activeDof < sol.mesh.nDof
          ? sol.rowPtr[activeDof + 1] - sol.rowPtr[activeDof]
          : 0;
      const neighborCnt = Math.max(0, rowNnz - 1);
      const isGrad = state.fieldView === 'grad';
      const maxVal = isGrad ? sol.maxGrad : sol.maxU;
      const maxLabel = isGrad ? '峰值 |∇u|' : '峰值 u';
      const maxCls = isGrad ? 'af-sb-metric--crimson' : 'af-sb-metric--emerald';

      shell.metricsEl.innerHTML = `
        <span class="af-sb-metric">三角单元<strong>${sol.mesh.triangles.length}</strong></span>
        <span class="af-sb-metric af-sb-metric--accent">内部自由度 N<sub>dof</sub><strong>${sol.mesh.nDof}</strong></span>
        <span class="af-sb-metric af-sb-metric--amber">K 非零密度<strong>${fmtFixed(sol.density, 1)}%</strong></span>
        <span class="af-sb-metric">CG 迭代/残差<strong>${sol.cgIters} 步 · ${fmtSci(sol.residual)}</strong></span>
        <span class="af-sb-metric ${maxCls}">${maxLabel}<strong>${fmtFixed(maxVal, 4)}</strong></span>
        <span class="af-sb-metric af-sb-metric--accent">节点 #${safeNum(activeDof, 0)} 耦合<strong>${neighborCnt} 邻点 (${rowNnz} 非零)</strong></span>
      `;
    } else {
      const pack = state.sol1d;
      if (!pack) return;
      const cur = pack.current;
      shell.metricsEl.innerHTML = `
        <span class="af-sb-metric">单元数 N<strong>${cur.N}</strong></span>
        <span class="af-sb-metric">最大步长 h<strong>${fmtFixed(cur.hMax, 3)}</strong></span>
        <span class="af-sb-metric af-sb-metric--crimson">L² 相对误差<strong>${fmtFixed(cur.relL2Pct, 2)}%</strong></span>
        <span class="af-sb-metric af-sb-metric--amber">能量误差 |e|<sub>H¹</sub><strong>${fmtFixed(cur.h1Err, 3)}</strong></span>
        <span class="af-sb-metric af-sb-metric--emerald">实测收敛阶 p<strong>${fmtFixed(pack.order, 2)}</strong></span>
      `;
    }
  }

  // ==========================================================================
  // Canvas Drawing: Mode A (2D FEM Field + 1-Ring Patch + Sparse K Spy Plot)
  // ==========================================================================

  function drawMode2D(ctx, width, height, pal) {
    const sol = state.sol2d;
    if (!sol) return;
    const { mesh, triU, triGradMag, uNodes, rowPtr, colIdx, nnz, density } = sol;
    const isStacked = width < 500;
    const isCompact = width < 560;
    const isGrad = state.fieldView === 'grad';
    const cmap = isGrad
      ? pal.isDark
        ? CMAP_GRAD_DARK
        : CMAP_GRAD_LIGHT
      : pal.isDark
        ? CMAP_U_DARK
        : CMAP_U_LIGHT;

    const leftRect = isStacked
      ? { x: 0, y: 0, w: width, h: Math.round(height * 0.56) }
      : { x: 0, y: 0, w: Math.round(width * 0.59), h: height };
    const rightRect = isStacked
      ? { x: 0, y: leftRect.h, w: width, h: height - leftRect.h }
      : { x: leftRect.w, y: 0, w: width - leftRect.w, h: height };

    // Subtle right panel background & divider
    ctx.fillStyle = pal.bgSubtle;
    ctx.globalAlpha = pal.isDark ? 0.42 : 0.52;
    ctx.fillRect(rightRect.x, rightRect.y, rightRect.w, rightRect.h);
    ctx.globalAlpha = 1;

    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1;
    ctx.beginPath();
    if (isStacked) {
      ctx.moveTo(0, leftRect.h + 0.5);
      ctx.lineTo(width, leftRect.h + 0.5);
    } else {
      ctx.moveTo(leftRect.w + 0.5, 0);
      ctx.lineTo(leftRect.w + 0.5, height);
    }
    ctx.stroke();

    // ---- LEFT PANEL: 2D P1 FEM Field + 1-Ring Hat Support Patch ----
    const padL = isCompact ? 12 : 16;
    const headerH = 26;
    const cbarW = isCompact ? 9 : 11;
    const cbarGap = isCompact ? 8 : 12;
    const cbarLabelW = isCompact ? 34 : 42;
    const availW = leftRect.w - padL * 2 - cbarW - cbarGap - cbarLabelW;
    const availH = leftRect.h - headerH - 16;
    const geomSize = Math.max(96, Math.min(availW, availH));
    const gx0 = leftRect.x + padL + Math.max(0, (availW - geomSize) * 0.5);
    const gy0 = leftRect.y + headerH + Math.max(0, (availH - geomSize) * 0.5);

    hitGeom.x0 = gx0;
    hitGeom.y0 = gy0;
    hitGeom.scale = geomSize;

    const toScreenX = (x) => gx0 + x * geomSize;
    const toScreenY = (y) => gy0 + (1 - y) * geomSize;

    // Left panel header
    ctx.font = `700 ${isCompact ? 11 : 12}px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const leftTitle = isCompact
      ? `${DOMAIN_PRESETS[state.domain].short} · ${isGrad ? '|∇u| 应力' : 'u(x,y)'}`
      : `2D P1 有限元 · ${DOMAIN_PRESETS[state.domain].label} (${isGrad ? '梯度应力 |∇u|' : '位移/温度场 u'})`;
    ctx.fillText(leftTitle, leftRect.x + padL, leftRect.y + 14);

    // Subtle top-right interactive hint pill inside left panel header (only if plenty of space)
    if (!isCompact) {
      drawPill(ctx, '悬停/点击节点看 φᵢ 紧支集', leftRect.x + leftRect.w - 10, leftRect.y + 14, {
        bg: pal.bgSubtle,
        border: pal.axis,
        color: pal.ink2,
        font: `600 10px ${FONT_SANS}`,
        align: 'right',
      });
    }

    // Draw shaded triangles
    const vals = isGrad ? triGradMag : triU;
    const maxVal = isGrad ? sol.maxGrad : sol.maxU;
    for (let t = 0; t < mesh.triangles.length; t++) {
      const [v0, v1, v2] = mesh.triangles[t];
      const p0 = mesh.nodes[v0];
      const p1 = mesh.nodes[v1];
      const p2 = mesh.nodes[v2];
      const norm = clamp(vals[t] / maxVal, 0, 1);
      // Slight gamma lift on gradient stress so hotspot & transition both read vividly
      const col = sampleColorStops(cmap, isGrad ? Math.pow(norm, 0.85) : norm);

      ctx.beginPath();
      ctx.moveTo(toScreenX(p0.x), toScreenY(p0.y));
      ctx.lineTo(toScreenX(p1.x), toScreenY(p1.y));
      ctx.lineTo(toScreenX(p2.x), toScreenY(p2.y));
      ctx.closePath();
      ctx.fillStyle = col;
      ctx.fill();
      ctx.strokeStyle = col;
      ctx.lineWidth = 0.65;
      ctx.stroke();
    }

    // Exact linear contour isolines on P1 triangles when viewing solution field u(x,y)
    if (!isGrad) {
      const nLevels = 7;
      ctx.save();
      ctx.strokeStyle = pal.isDark ? 'rgba(255,255,255,0.22)' : 'rgba(20,20,22,0.18)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      for (let lv = 1; lv <= nLevels; lv++) {
        const c = (lv / (nLevels + 1)) * sol.maxU;
        for (let t = 0; t < mesh.triangles.length; t++) {
          const [v0, v1, v2] = mesh.triangles[t];
          const u0 = uNodes[v0];
          const u1 = uNodes[v1];
          const u2 = uNodes[v2];
          if ((u0 < c && u1 < c && u2 < c) || (u0 > c && u1 > c && u2 > c)) continue;
          const pts = [];
          const edges = [
            [v0, v1, u0, u1],
            [v1, v2, u1, u2],
            [v2, v0, u2, u0],
          ];
          for (let e = 0; e < 3; e++) {
            const [a, b, ua, ub] = edges[e];
            if ((ua <= c && ub > c) || (ub <= c && ua > c)) {
              const frac = (c - ua) / (ub - ua);
              const pa = mesh.nodes[a];
              const pb = mesh.nodes[b];
              pts.push([lerp(pa.x, pb.x, frac), lerp(pa.y, pb.y, frac)]);
            }
          }
          if (pts.length === 2) {
            ctx.moveTo(toScreenX(pts[0][0]), toScreenY(pts[0][1]));
            ctx.lineTo(toScreenX(pts[1][0]), toScreenY(pts[1][1]));
          }
        }
      }
      ctx.stroke();
      ctx.restore();
    }

    // Optional triangle wireframe overlay
    if (state.showMesh) {
      ctx.save();
      ctx.strokeStyle = pal.isDark ? 'rgba(255,255,255,0.18)' : 'rgba(20,20,22,0.16)';
      ctx.lineWidth = 0.65;
      ctx.beginPath();
      for (let t = 0; t < mesh.triangles.length; t++) {
        const [v0, v1, v2] = mesh.triangles[t];
        const p0 = mesh.nodes[v0];
        const p1 = mesh.nodes[v1];
        const p2 = mesh.nodes[v2];
        ctx.moveTo(toScreenX(p0.x), toScreenY(p0.y));
        ctx.lineTo(toScreenX(p1.x), toScreenY(p1.y));
        ctx.lineTo(toScreenX(p2.x), toScreenY(p2.y));
        ctx.closePath();
      }
      ctx.stroke();
      ctx.restore();
    }

    // Domain exact boundary outline
    ctx.save();
    ctx.strokeStyle = pal.ink;
    ctx.lineWidth = 1.65;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i < mesh.boundaryEdges.length; i++) {
      const [a, b] = mesh.boundaryEdges[i];
      const pa = mesh.nodes[a];
      const pb = mesh.nodes[b];
      ctx.moveTo(toScreenX(pa.x), toScreenY(pa.y));
      ctx.lineTo(toScreenX(pb.x), toScreenY(pb.y));
    }
    ctx.stroke();
    ctx.restore();

    // Re-entrant corner / stress singularity callout on L-shape in stress view
    if (state.domain === 'lshape' && isGrad) {
      const cx = toScreenX(0.5);
      const cy = toScreenY(0.5);
      ctx.save();
      ctx.strokeStyle = pal.crimson;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([3, 2]);
      ctx.beginPath();
      ctx.arc(cx, cy, 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      if (!isCompact) {
        drawPill(ctx, '凹角应力奇异点', cx + 13, cy - 11, {
          bg: pal.bg,
          border: pal.crimson,
          color: pal.crimson,
          font: `600 9.5px ${FONT_SANS}`,
          align: 'left',
        });
      }
      ctx.restore();
    }

    // Highlight active interior node + 1-ring star patch (compact support of φ_i)
    const activeDof = state.hoveredDof !== null ? state.hoveredDof : state.selectedDof;
    if (activeDof !== null && activeDof >= 0 && activeDof < mesh.nDof) {
      const centerNid = mesh.dofToNode[activeDof];
      const incTris = mesh.nodeTriangles[centerNid];

      // Fill star patch triangles with bright highlight overlay
      ctx.save();
      for (let k = 0; k < incTris.length; k++) {
        const [v0, v1, v2] = mesh.triangles[incTris[k]];
        const p0 = mesh.nodes[v0];
        const p1 = mesh.nodes[v1];
        const p2 = mesh.nodes[v2];
        ctx.beginPath();
        ctx.moveTo(toScreenX(p0.x), toScreenY(p0.y));
        ctx.lineTo(toScreenX(p1.x), toScreenY(p1.y));
        ctx.lineTo(toScreenX(p2.x), toScreenY(p2.y));
        ctx.closePath();
        ctx.fillStyle = pal.isDark ? 'rgba(251, 191, 36, 0.28)' : 'rgba(245, 158, 11, 0.28)';
        ctx.fill();
        ctx.strokeStyle = pal.amber;
        ctx.lineWidth = 1.45;
        ctx.stroke();
      }

      // Highlight coupled interior neighbor nodes (matching Spy Plot row nonzeros)
      const rowStart = rowPtr[activeDof];
      const rowEnd = rowPtr[activeDof + 1];
      for (let p = rowStart; p < rowEnd; p++) {
        const nbDof = colIdx[p];
        if (nbDof === activeDof) continue;
        const nbNode = mesh.nodes[mesh.dofToNode[nbDof]];
        const nx = toScreenX(nbNode.x);
        const ny = toScreenY(nbNode.y);
        ctx.beginPath();
        ctx.arc(nx, ny, 3.6, 0, Math.PI * 2);
        ctx.fillStyle = pal.bg;
        ctx.fill();
        ctx.strokeStyle = pal.amber;
        ctx.lineWidth = 1.8;
        ctx.stroke();
      }

      // Highlight central node i
      const cNode = mesh.nodes[centerNid];
      const sx = toScreenX(cNode.x);
      const sy = toScreenY(cNode.y);
      ctx.beginPath();
      ctx.arc(sx, sy, 5.2, 0, Math.PI * 2);
      ctx.fillStyle = pal.crimson;
      ctx.fill();
      ctx.strokeStyle = pal.bg;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.restore();
    }

    // Colorbar next to 2D domain
    const cbX = gx0 + geomSize + cbarGap;
    const cbY = gy0 + 4;
    const cbH = Math.max(60, geomSize - 8);
    const grad = ctx.createLinearGradient(0, cbY + cbH, 0, cbY);
    for (let i = 0; i < cmap.length; i++) {
      const c = cmap[i];
      grad.addColorStop(i / (cmap.length - 1), `rgb(${c[0]},${c[1]},${c[2]})`);
    }
    ctx.save();
    drawRoundedRect(ctx, cbX, cbY, cbarW, cbH, 3);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 0.8;
    ctx.stroke();

    ctx.font = `600 9.5px ${FONT_MONO}`;
    ctx.fillStyle = pal.ink2;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(fmtFixed(maxVal, maxVal >= 1 ? 2 : 3), cbX + cbarW + 4, cbY - 1);
    ctx.textBaseline = 'middle';
    ctx.fillText(fmtFixed(maxVal * 0.5, maxVal >= 1 ? 2 : 3), cbX + cbarW + 4, cbY + cbH * 0.5);
    ctx.textBaseline = 'bottom';
    ctx.fillText('0.00', cbX + cbarW + 4, cbY + cbH + 1);
    ctx.restore();

    // ---- RIGHT PANEL: Sparse Stiffness Matrix K Spy Plot ----
    const rPad = isCompact ? 12 : 16;
    const rHeadH = 26;
    const rFootH = 22;
    const maxSpy = Math.min(rightRect.w - rPad * 2 - 14, rightRect.h - rHeadH - rFootH - 8);
    const spySize = Math.max(82, Math.floor(maxSpy));
    const spyX = Math.round(rightRect.x + (rightRect.w - spySize) * 0.5) + 4;
    const spyY = Math.round(rightRect.y + rHeadH + Math.max(0, (rightRect.h - rHeadH - rFootH - spySize) * 0.5));

    hitGeom.spyX = spyX;
    hitGeom.spyY = spyY;
    hitGeom.spySize = spySize;

    // Right panel header
    ctx.font = `700 ${isCompact ? 11 : 12}px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`刚度阵 K 稀疏结构 (${mesh.nDof}×${mesh.nDof})`, rightRect.x + rPad, rightRect.y + 14);

    // Matrix box background
    ctx.save();
    ctx.fillStyle = pal.bg;
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1;
    ctx.fillRect(spyX, spyY, spySize, spySize);

    // Subtle 4x4 grid guide inside matrix
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    for (let k = 1; k < 4; k++) {
      const off = (spySize * k) / 4;
      ctx.moveTo(spyX + off, spyY);
      ctx.lineTo(spyX + off, spyY + spySize);
      ctx.moveTo(spyX, spyY + off);
      ctx.lineTo(spyX + spySize, spyY + off);
    }
    ctx.stroke();

    const n = Math.max(1, mesh.nDof);
    const cell = spySize / n;

    // Crosshair row/col highlight for activeDof
    if (activeDof !== null && activeDof >= 0 && activeDof < n) {
      const band = Math.max(2.2, cell);
      const ry = spyY + activeDof * cell;
      const rx = spyX + activeDof * cell;
      ctx.fillStyle = pal.isDark ? 'rgba(245, 158, 11, 0.16)' : 'rgba(245, 158, 11, 0.14)';
      ctx.fillRect(spyX, ry, spySize, band);
      ctx.fillRect(rx, spyY, band, spySize);
    }

    // Plot all nonzeros (batch off-diagonal and diagonal for high speed)
    const dotSize = clamp(cell * 0.78, 1.5, 4.8);
    const halfDot = dotSize * 0.5;

    ctx.fillStyle = pal.isDark ? 'rgba(56, 189, 248, 0.72)' : 'rgba(15, 118, 110, 0.68)';
    for (let i = 0; i < n; i++) {
      const py = spyY + (i + 0.5) * cell;
      const s = rowPtr[i];
      const e = rowPtr[i + 1];
      for (let p = s; p < e; p++) {
        const j = colIdx[p];
        if (j === i) continue;
        const px = spyX + (j + 0.5) * cell;
        ctx.fillRect(px - halfDot, py - halfDot, dotSize, dotSize);
      }
    }

    // Main diagonal entries
    ctx.fillStyle = pal.accent;
    for (let i = 0; i < n; i++) {
      const px = spyX + (i + 0.5) * cell;
      const py = spyY + (i + 0.5) * cell;
      ctx.fillRect(px - halfDot, py - halfDot, dotSize, dotSize);
    }

    // Highlight activeDof row & column nonzeros prominently
    if (activeDof !== null && activeDof >= 0 && activeDof < n) {
      const s = rowPtr[activeDof];
      const e = rowPtr[activeDof + 1];
      const hiRadius = clamp(cell * 0.72, 2.2, 4.4);
      for (let p = s; p < e; p++) {
        const j = colIdx[p];
        const isSelf = j === activeDof;
        const px1 = spyX + (j + 0.5) * cell;
        const py1 = spyY + (activeDof + 0.5) * cell;
        ctx.beginPath();
        ctx.arc(px1, py1, isSelf ? hiRadius + 1.0 : hiRadius, 0, Math.PI * 2);
        ctx.fillStyle = isSelf ? pal.crimson : pal.amber;
        ctx.fill();

        if (!isSelf) {
          const px2 = spyX + (activeDof + 0.5) * cell;
          const py2 = spyY + (j + 0.5) * cell;
          ctx.beginPath();
          ctx.arc(px2, py2, hiRadius, 0, Math.PI * 2);
          ctx.fillStyle = pal.amber;
          ctx.fill();
        }
      }
    }

    // Matrix border
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1;
    ctx.strokeRect(spyX + 0.5, spyY + 0.5, spySize - 1, spySize - 1);

    // Compact row/col index markers & bottom sparsity caption
    ctx.font = `500 9.5px ${FONT_MONO}`;
    ctx.fillStyle = pal.ink3;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillText('0', spyX - 3, spyY);
    ctx.textBaseline = 'bottom';
    ctx.fillText(String(n - 1), spyX - 3, spyY + spySize);

    const activeNnz =
      activeDof !== null && activeDof >= 0 && activeDof < n ? rowPtr[activeDof + 1] - rowPtr[activeDof] : 0;
    ctx.font = `600 10px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink2;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const footText =
      activeDof !== null
        ? `nnz=${nnz} (${fmtFixed(density, 1)}%) · 第 #${activeDof} 行仅 ${activeNnz} 非零元`
        : `nnz=${nnz} · 稀疏密度 ${fmtFixed(density, 1)}%`;
    ctx.fillText(footText, rightRect.x + rightRect.w * 0.5, rightRect.y + rightRect.h - 11);
    ctx.restore();
  }

  // ==========================================================================
  // Canvas Drawing: Mode B (1D Hat Basis Functions + O(h²) Log-Log Convergence)
  // ==========================================================================

  function drawMode1D(ctx, width, height, pal) {
    const pack = state.sol1d;
    if (!pack) return;
    const { current, points, order } = pack;
    const { N, xs, U, caseId } = current;
    const bm = get1DBenchmark(caseId);

    const isStacked = width < 500;
    const isCompact = width < 560;

    const leftRect = isStacked
      ? { x: 0, y: 0, w: width, h: Math.round(height * 0.56) }
      : { x: 0, y: 0, w: Math.round(width * 0.61), h: height };
    const rightRect = isStacked
      ? { x: 0, y: leftRect.h, w: width, h: height - leftRect.h }
      : { x: leftRect.w, y: 0, w: width - leftRect.w, h: height };

    ctx.fillStyle = pal.bgSubtle;
    ctx.globalAlpha = pal.isDark ? 0.36 : 0.48;
    ctx.fillRect(rightRect.x, rightRect.y, rightRect.w, rightRect.h);
    ctx.globalAlpha = 1;

    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1;
    ctx.beginPath();
    if (isStacked) {
      ctx.moveTo(0, leftRect.h + 0.5);
      ctx.lineTo(width, leftRect.h + 0.5);
    } else {
      ctx.moveTo(leftRect.w + 0.5, 0);
      ctx.lineTo(leftRect.w + 0.5, height);
    }
    ctx.stroke();

    // ---- LEFT PANEL: Exact u(x), FEM u_h(x) & Weighted Hat Basis Functions ----
    const padL = isCompact ? 34 : 40;
    const padR = 14;
    const padT = 30;
    const padB = 26;
    const pX = leftRect.x + padL;
    const pY = leftRect.y + padT;
    const pW = Math.max(80, leftRect.w - padL - padR);
    const pH = Math.max(70, leftRect.h - padT - padB);

    hitGeom.p1X = pX;
    hitGeom.p1Y = pY;
    hitGeom.p1W = pW;
    hitGeom.p1H = pH;

    // Compute exact curve samples & y-range
    const SAMPLES = 200;
    const exY = new Float64Array(SAMPLES + 1);
    let yMin = 0;
    let yMax = 0.2;
    for (let i = 0; i <= SAMPLES; i++) {
      const x = i / SAMPLES;
      const y = bm.u(x);
      exY[i] = y;
      if (y < yMin) yMin = y;
      if (y > yMax) yMax = y;
    }
    for (let j = 0; j <= N; j++) {
      if (U[j] < yMin) yMin = U[j];
      if (U[j] > yMax) yMax = U[j];
    }
    const ySpan = Math.max(0.25, yMax - yMin);
    const yLo = yMin - ySpan * 0.14;
    const yHi = yMax + ySpan * 0.18;

    const toSX = (x) => pX + x * pW;
    const toSY = (y) => pY + ((yHi - y) / (yHi - yLo)) * pH;
    const yZero = toSY(0);

    // Header + compact inline legend
    ctx.font = `700 ${isCompact ? 11 : 12}px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      isCompact ? '1D 弱解与帽子基函数' : '1D 变分弱解 uₕ(x) 与加权帽子基函数 Uⱼφⱼ(x)',
      leftRect.x + 12,
      leftRect.y + 14
    );

    if (!isCompact) {
      // Compact legend right-aligned in header bar (never collides with curves)
      const ly = leftRect.y + 14;
      let rx = leftRect.x + leftRect.w - 12;
      ctx.font = `600 10px ${FONT_SANS}`;
      ctx.textAlign = 'right';
      ctx.fillStyle = pal.amber;
      ctx.fillText('Uⱼφⱼ', rx, ly);
      rx -= 30;
      ctx.fillStyle = pal.accent;
      ctx.fillText('— uₕ(x)', rx, ly);
      rx -= 46;
      ctx.fillStyle = pal.emerald;
      ctx.fillText('-- u(x)', rx, ly);
    }

    // Horizontal gridlines & y-axis ticks
    ctx.save();
    ctx.font = `500 9.5px ${FONT_MONO}`;
    const nTicks = 4;
    for (let i = 0; i <= nTicks; i++) {
      const val = lerp(yLo, yHi, i / nTicks);
      const sy = toSY(val);
      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pX, sy);
      ctx.lineTo(pX + pW, sy);
      ctx.stroke();

      ctx.fillStyle = pal.ink3;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(fmtFixed(val, 1), pX - 5, sy);
    }

    // Zero baseline
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(pX, yZero);
    ctx.lineTo(pX + pW, yZero);
    ctx.stroke();

    // Vertical mesh node ticks along x-axis (shows adaptive refinement density vividly!)
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1;
    for (let j = 0; j <= N; j++) {
      const sx = toSX(xs[j]);
      ctx.beginPath();
      ctx.moveTo(sx, pY + pH);
      ctx.lineTo(sx, pY + pH + 4);
      ctx.stroke();
    }

    // X-axis numeric ticks
    ctx.fillStyle = pal.ink3;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (const xv of [0, 0.25, 0.5, 0.75, 1]) {
      ctx.fillText(xv === 0 || xv === 1 ? String(xv) : xv.toFixed(2), toSX(xv), pY + pH + 6);
    }

    // Plot box subtle border
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1;
    ctx.strokeRect(pX + 0.5, pY + 0.5, pW - 1, pH - 1);

    // Clip to plot area for basis functions and curves
    ctx.beginPath();
    ctx.rect(pX + 1, pY + 1, pW - 2, pH - 2);
    ctx.clip();

    // Draw all weighted hat basis functions U_j * phi_j(x) softly
    const activeNode = state.hoveredNode1d !== null ? state.hoveredNode1d : state.selectedNode1d;
    for (let j = 1; j < N; j++) {
      const xL = toSX(xs[j - 1]);
      const xC = toSX(xs[j]);
      const xR = toSX(xs[j + 1]);
      const yPeak = toSY(U[j]);
      const isHi = j === activeNode;

      ctx.beginPath();
      ctx.moveTo(xL, yZero);
      ctx.lineTo(xC, yPeak);
      ctx.lineTo(xR, yZero);
      ctx.closePath();

      if (isHi) {
        ctx.fillStyle = pal.isDark ? 'rgba(245, 158, 11, 0.28)' : 'rgba(245, 158, 11, 0.22)';
        ctx.fill();
        ctx.strokeStyle = pal.amber;
        ctx.lineWidth = 1.8;
        ctx.stroke();
      } else {
        ctx.fillStyle = pal.isDark ? 'rgba(129, 140, 248, 0.09)' : 'rgba(67, 56, 202, 0.07)';
        ctx.fill();
        ctx.strokeStyle = pal.isDark ? 'rgba(129, 140, 248, 0.28)' : 'rgba(67, 56, 202, 0.22)';
        ctx.lineWidth = 0.9;
        ctx.stroke();
      }
    }

    // Draw exact analytical solution u(x) — emerald dashed
    ctx.strokeStyle = pal.emerald;
    ctx.lineWidth = 2.0;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    for (let i = 0; i <= SAMPLES; i++) {
      const sx = toSX(i / SAMPLES);
      const sy = toSY(exY[i]);
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw FEM weak solution u_h(x) — solid indigo/accent polyline
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 2.2;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let j = 0; j <= N; j++) {
      const sx = toSX(xs[j]);
      const sy = toSY(U[j]);
      if (j === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();

    // Draw nodal points
    for (let j = 0; j <= N; j++) {
      const sx = toSX(xs[j]);
      const sy = toSY(U[j]);
      const isHi = j === activeNode;
      ctx.beginPath();
      ctx.arc(sx, sy, isHi ? 4.8 : j === 0 || j === N ? 3.0 : 3.3, 0, Math.PI * 2);
      ctx.fillStyle = isHi ? pal.amber : j === 0 || j === N ? pal.ink2 : pal.bg;
      ctx.fill();
      ctx.strokeStyle = isHi ? pal.crimson : pal.accent;
      ctx.lineWidth = isHi ? 1.8 : 1.5;
      ctx.stroke();
    }

    // Highlighted hat basis label (strictly clamped inside plot bounds)
    if (activeNode !== null && activeNode >= 1 && activeNode < N) {
      const sx = toSX(xs[activeNode]);
      const sy = toSY(U[activeNode]);
      const tag = `U${activeNode}φ${activeNode}(x) = ${fmtFixed(U[activeNode], 2)}`;
      const labelY = clamp(U[activeNode] >= 0 ? sy - 16 : sy + 16, pY + 13, pY + pH - 13);
      const labelX = clamp(sx, pX + 54, pX + pW - 54);
      drawPill(ctx, tag, labelX, labelY, {
        bg: pal.bg,
        border: pal.amber,
        color: pal.amber,
        font: `600 9.5px ${FONT_MONO}`,
        align: 'center',
      });
    }
    ctx.restore();

    // ---- RIGHT PANEL: Log-Log Convergence Curve log10 ||u - u_h||_L2 vs log10(h) ----
    const rPadL = isCompact ? 38 : 44;
    const rPadR = 14;
    const rPadT = 30;
    const rPadB = 28;
    const cX = rightRect.x + rPadL;
    const cY = rightRect.y + rPadT;
    const cW = Math.max(74, rightRect.w - rPadL - rPadR);
    const cH = Math.max(66, rightRect.h - rPadT - rPadB);

    // Header
    ctx.font = `700 ${isCompact ? 11 : 12}px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      isCompact ? `L² 收敛阶 p≈${fmtFixed(order, 2)}` : `双对数 L² 收敛阶 (实测 p = ${fmtFixed(order, 2)})`,
      rightRect.x + 12,
      rightRect.y + 14
    );

    const allPts = [
      ...points.map((pt) => ({ logH: Math.log10(pt.h), logE: Math.log10(pt.l2Err) })),
      { logH: Math.log10(current.hMax), logE: Math.log10(Math.max(current.l2Err, 1e-14)) },
    ];
    let xLo = Infinity;
    let xHi = -Infinity;
    let eLo = Infinity;
    let eHi = -Infinity;
    for (const pt of allPts) {
      if (pt.logH < xLo) xLo = pt.logH;
      if (pt.logH > xHi) xHi = pt.logH;
      if (pt.logE < eLo) eLo = pt.logE;
      if (pt.logE > eHi) eHi = pt.logE;
    }
    const xPad = Math.max(0.12, (xHi - xLo) * 0.16);
    const ePad = Math.max(0.28, (eHi - eLo) * 0.18);
    xLo -= xPad;
    xHi += xPad;
    eLo -= ePad;
    eHi += ePad;

    const toCX = (lh) => cX + ((lh - xLo) / (xHi - xLo)) * cW;
    const toCY = (le) => cY + ((eHi - le) / (eHi - eLo)) * cH;

    // Background & grid
    ctx.save();
    ctx.fillStyle = pal.bg;
    ctx.fillRect(cX, cY, cW, cH);

    ctx.font = `500 9px ${FONT_MONO}`;
    for (let i = 0; i <= 3; i++) {
      const ev = lerp(eLo, eHi, i / 3);
      const sy = toCY(ev);
      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cX, sy);
      ctx.lineTo(cX + cW, sy);
      ctx.stroke();

      ctx.fillStyle = pal.ink3;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(fmtFixed(ev, 1), cX - 4, sy);
    }

    for (let i = 0; i <= 2; i++) {
      const hv = lerp(xLo, xHi, i / 2);
      const sx = toCX(hv);
      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(sx, cY);
      ctx.lineTo(sx, cY + cH);
      ctx.stroke();

      ctx.fillStyle = pal.ink3;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(fmtFixed(hv, 2), sx, cY + cH + 3);
    }

    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1;
    ctx.strokeRect(cX + 0.5, cY + 0.5, cW - 1, cH - 1);

    // Axis titles
    ctx.font = `600 9.5px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink2;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText('log₁₀(h)', cX + cW * 0.5, rightRect.y + rightRect.h - 2);

    // Clip convergence plot area
    ctx.save();
    ctx.beginPath();
    ctx.rect(cX + 1, cY + 1, cW - 2, cH - 2);
    ctx.clip();

    // Reference O(h²) slope=2 dashed line anchored slightly below/above finest point
    const refAnchor = points[points.length - 1];
    const refLogH0 = Math.log10(points[0].h);
    const refLogH1 = Math.log10(refAnchor.h);
    const refShift = -0.24;
    const refE1 = Math.log10(refAnchor.l2Err) + refShift;
    const refE0 = refE1 + 2.0 * (refLogH0 - refLogH1);

    ctx.strokeStyle = pal.emerald;
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(toCX(refLogH1), toCY(refE1));
    ctx.lineTo(toCX(refLogH0), toCY(refE0));
    ctx.stroke();
    ctx.setLineDash([]);

    // Reference slope tag
    const midRefX = toCX(0.5 * (refLogH0 + refLogH1));
    const midRefY = toCY(0.5 * (refE0 + refE1));
    ctx.font = `600 9.5px ${FONT_MONO}`;
    ctx.fillStyle = pal.emerald;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('O(h²)', clamp(midRefX + 4, cX + 4, cX + cW - 36), clamp(midRefY + 3, cY + 4, cY + cH - 14));

    // Actual FEM error curve
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    for (let i = 0; i < points.length; i++) {
      const sx = toCX(Math.log10(points[i].h));
      const sy = toCY(Math.log10(points[i].l2Err));
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();

    for (let i = 0; i < points.length; i++) {
      const sx = toCX(Math.log10(points[i].h));
      const sy = toCY(Math.log10(points[i].l2Err));
      ctx.beginPath();
      ctx.arc(sx, sy, 3.0, 0, Math.PI * 2);
      ctx.fillStyle = pal.bg;
      ctx.fill();
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }

    // Current N highlighted crimson dot
    const curSX = toCX(Math.log10(current.hMax));
    const curSY = toCY(Math.log10(Math.max(current.l2Err, 1e-14)));
    ctx.beginPath();
    ctx.arc(curSX, curSY, 5.0, 0, Math.PI * 2);
    ctx.fillStyle = pal.crimson;
    ctx.fill();
    ctx.strokeStyle = pal.bg;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    drawPill(
      ctx,
      `N=${current.N}`,
      clamp(curSX, cX + 24, cX + cW - 24),
      clamp(curSY - 14, cY + 12, cY + cH - 12),
      {
        bg: pal.bg,
        border: pal.crimson,
        color: pal.crimson,
        font: `700 9.5px ${FONT_MONO}`,
        align: 'center',
      }
    );

    ctx.restore();
    ctx.restore();
  }

  function redraw() {
    const pal = readThemePalette();
    const { ctx, width, height } = setupCanvasContext(shell.canvas);
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, width, height);

    if (state.mode === '2d') {
      drawMode2D(ctx, width, height, pal);
    } else {
      drawMode1D(ctx, width, height, pal);
    }
    updateMetrics();
  }

  // ==========================================================================
  // Pointer Interaction (Hover & Click for 2D Star Patch / Spy Plot / 1D Hats)
  // ==========================================================================

  function getPointerPos(ev) {
    const rect = shell.canvas.getBoundingClientRect();
    return {
      x: ev.clientX - rect.left,
      y: ev.clientY - rect.top,
    };
  }

  function pick2DDof(pt) {
    const sol = state.sol2d;
    if (!sol) return null;
    const { nodes, dofToNode, nDof } = sol.mesh;

    // 1. Check Spy Plot hit (row selection)
    if (
      pt.x >= hitGeom.spyX &&
      pt.x <= hitGeom.spyX + hitGeom.spySize &&
      pt.y >= hitGeom.spyY &&
      pt.y <= hitGeom.spyY + hitGeom.spySize
    ) {
      const row = Math.floor(((pt.y - hitGeom.spyY) / hitGeom.spySize) * nDof);
      return clamp(row, 0, nDof - 1);
    }

    // 2. Check 2D mesh interior node hit
    let bestDof = null;
    let bestDist = 24;
    for (let i = 0; i < nDof; i++) {
      const nd = nodes[dofToNode[i]];
      const sx = hitGeom.x0 + nd.x * hitGeom.scale;
      const sy = hitGeom.y0 + (1 - nd.y) * hitGeom.scale;
      const d = Math.hypot(pt.x - sx, pt.y - sy);
      if (d < bestDist) {
        bestDist = d;
        bestDof = i;
      }
    }
    return bestDof;
  }

  function pick1DNode(pt) {
    const pack = state.sol1d;
    if (!pack) return null;
    const { N, xs } = pack.current;
    if (
      pt.x < hitGeom.p1X - 10 ||
      pt.x > hitGeom.p1X + hitGeom.p1W + 10 ||
      pt.y < hitGeom.p1Y - 10 ||
      pt.y > hitGeom.p1Y + hitGeom.p1H + 10
    ) {
      return null;
    }
    let bestJ = null;
    let bestDx = 24;
    for (let j = 1; j < N; j++) {
      const sx = hitGeom.p1X + xs[j] * hitGeom.p1W;
      const dx = Math.abs(pt.x - sx);
      if (dx < bestDx) {
        bestDx = dx;
        bestJ = j;
      }
    }
    return bestJ;
  }

  function onPointerMove(ev) {
    const pt = getPointerPos(ev);
    if (state.mode === '2d') {
      const dof = pick2DDof(pt);
      shell.canvas.style.cursor = dof !== null ? 'pointer' : 'default';
      if (dof !== state.hoveredDof) {
        state.hoveredDof = dof;
        scheduleRedraw();
      }
    } else {
      const nid = pick1DNode(pt);
      shell.canvas.style.cursor = nid !== null ? 'pointer' : 'default';
      if (nid !== state.hoveredNode1d) {
        state.hoveredNode1d = nid;
        scheduleRedraw();
      }
    }
  }

  function onPointerDown(ev) {
    const pt = getPointerPos(ev);
    if (state.mode === '2d') {
      const dof = pick2DDof(pt);
      if (dof !== null) {
        state.selectedDof = dof;
        state.hoveredDof = dof;
        scheduleRedraw();
      }
    } else {
      const nid = pick1DNode(pt);
      if (nid !== null) {
        state.selectedNode1d = nid;
        state.hoveredNode1d = nid;
        scheduleRedraw();
      }
    }
  }

  function onPointerLeave() {
    shell.canvas.style.cursor = 'default';
    if (state.hoveredDof !== null || state.hoveredNode1d !== null) {
      state.hoveredDof = null;
      state.hoveredNode1d = null;
      scheduleRedraw();
    }
  }

  shell.canvas.addEventListener('pointermove', onPointerMove);
  shell.canvas.addEventListener('pointerdown', onPointerDown);
  shell.canvas.addEventListener('pointerleave', onPointerLeave);

  // Initial solve & mount
  recompute2D(true);
  recompute1D(true);
  const unbindObservers = bindThemeAndResize(containerEl, () => scheduleRedraw());
  redraw();

  return () => {
    disposed = true;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    shell.canvas.removeEventListener('pointermove', onPointerMove);
    shell.canvas.removeEventListener('pointerdown', onPointerDown);
    shell.canvas.removeEventListener('pointerleave', onPointerLeave);
    unbindObservers();
  };
}

export const FEM_PDE_LAB = {
  fem_poisson: {
    title: '实时仿真 · 有限元弱解 (FEM)、稀疏刚度矩阵与帽子基函数',
    badge: '数值 PDE / 有限元仿真',
    mount: mountFemPoissonLab,
  },
};
