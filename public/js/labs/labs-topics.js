// 数理经纬 · AxiomForge — Thematic Mathematics Interactive Simulation Labs
// 4 numerical simulation engines: SVD/LoRA, Lorenz/Logistic Chaos, Vietoris-Rips TDA, Simplex & Strong Duality

import {
  createLabShell,
  readThemePalette,
  setupCanvasContext,
  bindThemeAndResize,
  mulberry32,
  gaussianNoise,
} from './lab-kit.js';

const FONT_SANS = 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
const FONT_MONO = '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function fmt(v, digits = 2) {
  if (!Number.isFinite(v)) return '∞';
  const rounded = Math.abs(v) < 1e-9 ? 0 : v;
  return rounded.toFixed(digits);
}

function normalizeAngle(theta) {
  let a = theta;
  while (a > Math.PI) a -= 2 * Math.PI;
  while (a <= -Math.PI) a += 2 * Math.PI;
  return a;
}

function drawArrow(ctx, x1, y1, x2, y2, color, lineWidth = 2, headLen = 9, dashed = false) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 1e-3) return;
  const ux = dx / len;
  const uy = dy / len;
  const actualHead = Math.min(headLen, len * 0.45);

  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  if (dashed) ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2 - ux * actualHead * 0.72, y2 - uy * actualHead * 0.72);
  ctx.stroke();

  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - ux * actualHead - uy * actualHead * 0.44, y2 - uy * actualHead + ux * actualHead * 0.44);
  ctx.lineTo(x2 - ux * actualHead + uy * actualHead * 0.44, y2 - uy * actualHead - ux * actualHead * 0.44);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawPillLabel(ctx, text, x, y, { bg, border, color, font, align = 'center' }) {
  ctx.save();
  ctx.font = font || `600 10.5px ${FONT_SANS}`;
  const m = ctx.measureText(text);
  const padX = 6;
  const h = 18;
  const w = m.width + padX * 2;
  let rx = x - w / 2;
  if (align === 'left') rx = x;
  if (align === 'right') rx = x - w;
  const ry = y - h / 2;

  ctx.fillStyle = bg;
  ctx.strokeStyle = border;
  ctx.lineWidth = 1;
  ctx.beginPath();
  if (ctx.roundRect) {
    ctx.roundRect(rx, ry, w, h, 5);
  } else {
    ctx.rect(rx, ry, w, h);
  }
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, rx + w / 2, ry + h / 2 + 0.5);
  ctx.restore();
}

function getCanvasPoint(canvas, ev) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ev.clientX - rect.left,
    y: ev.clientY - rect.top,
  };
}

// ============================================================================
// Pure Numerical Kernels
// ============================================================================

/**
 * Exact 2x2 SVD: A = U * diag(s1, s2) * V^T
 * A = [[a11, a12], [a21, a22]], with columns a1=(a11,a21), a2=(a12,a22)
 * Guarantees U^T U = I, V^T V = I, det(V) = +1, s1 >= s2 >= 0.
 */
function computeSvd2x2(a11, a12, a21, a22) {
  const g11 = a11 * a11 + a21 * a21;
  const g22 = a12 * a12 + a22 * a22;
  const g12 = a11 * a12 + a21 * a22;

  const trace = g11 + g22;
  const diff = g11 - g22;
  const disc = Math.hypot(diff, 2 * g12);

  const detA = a11 * a22 - a12 * a21;
  const l1 = Math.max(0, 0.5 * (trace + disc));
  const s1 = Math.sqrt(l1);
  // Use |det(A)| / s1 to avoid sqrt(eps_mach) catastrophic cancellation near rank-deficiency
  const s2 = s1 > 1e-14 ? Math.abs(detA) / s1 : 0;

  const phi = disc > 1e-13 ? 0.5 * Math.atan2(2 * g12, diff) : 0;
  const cp = Math.cos(phi);
  const sp = Math.sin(phi);

  // V = [[cp, -sp], [sp, cp]], right singular vectors are columns v1, v2
  const v1 = [cp, sp];
  const v2 = [-sp, cp];

  const detSign = detA < -1e-12 ? -1 : 1;

  // w1 = A * v1
  const w1x = a11 * v1[0] + a12 * v1[1];
  const w1y = a21 * v1[0] + a22 * v1[1];
  const normW1 = Math.hypot(w1x, w1y);

  let u1;
  if (normW1 > 1e-11) {
    u1 = [w1x / normW1, w1y / normW1];
  } else {
    u1 = [1, 0];
  }

  // Orthogonal completion with exact sign matching det(A) = det(U) * s1 * s2
  const u2 = [-detSign * u1[1], detSign * u1[0]];
  const theta = normalizeAngle(Math.atan2(u1[1], u1[0]));

  return {
    s1,
    s2,
    v1,
    v2,
    u1,
    u2,
    phi: normalizeAngle(phi),
    theta,
    detA,
    detU: detSign,
  };
}

/**
 * Interpolates M(s) for s in [0, 3]:
 * s in [0, 1]: V^T rotation R(-t1 * phi)
 * s in [1, 2]: axial stretch diag(1 + t2*(s1-1), 1 + t2*(s2-1))
 * s in [2, 3]: U rotation (+ smooth reflection if det(U) = -1)
 * Exact at s=0 (I), s=1 (V^T), s=2 (Sigma V^T), s=3 (U Sigma V^T = A).
 */
function evalSvdStageMatrix(svd, s) {
  const t1 = clamp(s, 0, 1);
  const t2 = clamp(s - 1, 0, 1);
  const t3 = clamp(s - 2, 0, 1);

  // M1 = R(-t1 * phi)
  const a1 = -t1 * svd.phi;
  const c1 = Math.cos(a1);
  const s1r = Math.sin(a1);

  // Diagonal scaling in Stage 2
  const sx = 1 + t2 * (svd.s1 - 1);
  const sy = 1 + t2 * (svd.s2 - 1);

  // Stage 3: R(t3 * theta) * diag(1, reflectY)
  const a3 = t3 * svd.theta;
  const c3 = Math.cos(a3);
  const s3r = Math.sin(a3);
  const refY = svd.detU < 0 ? 1 - 2 * t3 : 1;

  // First: B = diag(sx, sy * refY) * M1
  const b00 = sx * c1;
  const b01 = sx * -s1r;
  const b10 = sy * refY * s1r;
  const b11 = sy * refY * c1;

  // Then: M = R(a3) * B
  return [
    c3 * b00 - s3r * b10,
    c3 * b01 - s3r * b11,
    s3r * b00 + c3 * b10,
    s3r * b01 + c3 * b11,
  ];
}

/**
 * Builds a structured 16x16 simulated LoRA weight update matrix DeltaW
 * and computes its exact full SVD via cyclic Jacobi eigendecomposition on DeltaW^T DeltaW.
 */
function buildLoraDemoSvd(n = 16) {
  const rand = mulberry32(20260417);
  const W = new Float64Array(n * n);

  // 4 distinct structured low-rank modes + subtle neural weight noise
  for (let i = 0; i < n; i++) {
    const xi = (i + 0.5) / n;
    const u0 = Math.sin(Math.PI * xi);
    const u1 = Math.cos(2 * Math.PI * xi);
    const u2 = i < n / 2 ? 0.85 : -0.85;
    const u3 = Math.sin(3 * Math.PI * xi);

    for (let j = 0; j < n; j++) {
      const xj = (j + 0.5) / n;
      const v0 = Math.sin(Math.PI * xj + 0.35);
      const v1 = Math.sin(2 * Math.PI * xj);
      const v2 = j < n / 2 ? 0.85 : -0.85;
      const v3 = Math.cos(3 * Math.PI * xj);

      const val =
        1.15 * u0 * v0 +
        0.72 * u1 * v1 +
        0.46 * u2 * v2 +
        0.28 * u3 * v3 +
        0.16 * gaussianNoise(rand);
      W[i * n + j] = val;
    }
  }

  // Form symmetric Gram matrix G = W^T * W
  const G = new Float64Array(n * n);
  for (let i = 0; i < n; i++) {
    for (let j = i; j < n; j++) {
      let sum = 0;
      for (let k = 0; k < n; k++) {
        sum += W[k * n + i] * W[k * n + j];
      }
      G[i * n + j] = sum;
      G[j * n + i] = sum;
    }
  }

  // Eigenvector matrix V initialized to identity
  const V = new Float64Array(n * n);
  for (let i = 0; i < n; i++) V[i * n + i] = 1;

  // Cyclic Jacobi symmetric eigendecomposition
  for (let sweep = 0; sweep < 60; sweep++) {
    let maxOff = 0;
    for (let p = 0; p < n - 1; p++) {
      for (let q = p + 1; q < n; q++) {
        const gpq = G[p * n + q];
        const absGpq = Math.abs(gpq);
        if (absGpq > maxOff) maxOff = absGpq;
        if (absGpq < 1e-13) continue;

        const gpp = G[p * n + p];
        const gqq = G[q * n + q];
        const tau = (gqq - gpp) / (2 * gpq);
        const t = (tau >= 0 ? 1 : -1) / (Math.abs(tau) + Math.sqrt(1 + tau * tau));
        const c = 1 / Math.sqrt(1 + t * t);
        const s = t * c;

        // Update G = J^T G J
        G[p * n + p] = gpp - t * gpq;
        G[q * n + q] = gqq + t * gpq;
        G[p * n + q] = 0;
        G[q * n + p] = 0;

        for (let r = 0; r < n; r++) {
          if (r === p || r === q) continue;
          const grp = G[r * n + p];
          const grq = G[r * n + q];
          const nrp = c * grp - s * grq;
          const nrq = s * grp + c * grq;
          G[r * n + p] = nrp;
          G[p * n + r] = nrp;
          G[r * n + q] = nrq;
          G[q * n + r] = nrq;
        }

        // Accumulate V = V J
        for (let r = 0; r < n; r++) {
          const vrp = V[r * n + p];
          const vrq = V[r * n + q];
          V[r * n + p] = c * vrp - s * vrq;
          V[r * n + q] = s * vrp + c * vrq;
        }
      }
    }
    if (maxOff < 1e-12) break;
  }

  // Sort eigenvalues descending
  const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => G[b * n + b] - G[a * n + a]);
  const sigmas = new Float64Array(n);
  const Vsorted = new Float64Array(n * n);
  const Usorted = new Float64Array(n * n);

  for (let col = 0; col < n; col++) {
    const src = order[col];
    const lam = Math.max(0, G[src * n + src]);
    const sigma = Math.sqrt(lam);
    sigmas[col] = sigma;
    for (let r = 0; r < n; r++) {
      Vsorted[r * n + col] = V[r * n + src];
    }
    if (sigma > 1e-10) {
      for (let i = 0; i < n; i++) {
        let sum = 0;
        for (let j = 0; j < n; j++) {
          sum += W[i * n + j] * Vsorted[j * n + col];
        }
        Usorted[i * n + col] = sum / sigma;
      }
    }
  }

  let totalEnergy = 0;
  let maxAbsW = 0;
  for (let i = 0; i < n; i++) totalEnergy += sigmas[i] * sigmas[i];
  for (let k = 0; k < W.length; k++) maxAbsW = Math.max(maxAbsW, Math.abs(W[k]));

  const reconstruct = (rank) => {
    const R = new Float64Array(n * n);
    const kMax = clamp(rank, 1, n);
    for (let k = 0; k < kMax; k++) {
      const sk = sigmas[k];
      for (let i = 0; i < n; i++) {
        const su = sk * Usorted[i * n + k];
        for (let j = 0; j < n; j++) {
          R[i * n + j] += su * Vsorted[j * n + k];
        }
      }
    }
    return R;
  };

  return { n, W, sigmas, U: Usorted, V: Vsorted, totalEnergy, maxAbsW, reconstruct };
}

/**
 * Exact 4th-order Runge-Kutta step for the Lorenz system.
 */
function rk4LorenzStep(state, rho, dt = 0.006, sigma = 10, beta = 8 / 3) {
  const deriv = (x, y, z) => [
    sigma * (y - x),
    x * (rho - z) - y,
    x * y - beta * z,
  ];
  const [x, y, z] = state;
  const k1 = deriv(x, y, z);
  const k2 = deriv(x + 0.5 * dt * k1[0], y + 0.5 * dt * k1[1], z + 0.5 * dt * k1[2]);
  const k3 = deriv(x + 0.5 * dt * k2[0], y + 0.5 * dt * k2[1], z + 0.5 * dt * k2[2]);
  const k4 = deriv(x + dt * k3[0], y + dt * k3[1], z + dt * k3[2]);

  return [
    x + (dt / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]),
    y + (dt / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]),
    z + (dt / 6) * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]),
  ];
}

/**
 * Exact Vietoris-Rips Persistence (H0 via Kruskal Union-Find + H1 via F2 bitset column reduction).
 * Supports up to n <= 22 points (E <= 231 edges, fits in 8x32 = 256-bit word vectors).
 */
function computeVietorisRipsPersistence(points) {
  const n = points.length;
  const distMatrix = Array.from({ length: n }, () => new Float64Array(n));
  const edges = [];

  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const d = Math.hypot(points[i].x - points[j].x, points[i].y - points[j].y);
      distMatrix[i][j] = d;
      distMatrix[j][i] = d;
      edges.push({ i, j, d });
    }
  }

  edges.sort((a, b) => a.d - b.d || a.i - b.i || a.j - b.j);
  const E = edges.length;
  const edgeIndex = Array.from({ length: n }, () => new Int32Array(n).fill(-1));
  for (let idx = 0; idx < E; idx++) {
    const e = edges[idx];
    edgeIndex[e.i][e.j] = idx;
    edgeIndex[e.j][e.i] = idx;
  }

  // H0 via Union-Find (Kruskal MST)
  const parent = Int32Array.from({ length: n }, (_, i) => i);
  const find = (x) => {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  };

  const h0Bars = [];
  const isTreeEdge = new Uint8Array(E);
  for (let idx = 0; idx < E; idx++) {
    const e = edges[idx];
    const ra = find(e.i);
    const rb = find(e.j);
    if (ra !== rb) {
      parent[rb] = ra;
      isTreeEdge[idx] = 1;
      h0Bars.push({ birth: 0, death: e.d, essential: false });
    }
  }
  if (n > 0) {
    h0Bars.push({ birth: 0, death: Infinity, essential: true });
  }

  // Enumerate all 2-simplices (triangles) sorted by filtration value = max edge length
  const triangles = [];
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const dij = distMatrix[i][j];
      for (let k = j + 1; k < n; k++) {
        const d = Math.max(dij, distMatrix[i][k], distMatrix[j][k]);
        triangles.push({ i, j, k, d });
      }
    }
  }
  triangles.sort((a, b) => a.d - b.d || a.i - b.i || a.j - b.j || a.k - b.k);

  // Exact F2 boundary matrix reduction on d2 (triangles -> edges) using Uint32 bitsets
  const words = Math.max(1, Math.ceil(E / 32));
  const T = triangles.length;
  const cols = new Uint32Array(T * words);
  const pivotOwner = new Int32Array(E).fill(-1);
  const h1Bars = [];

  const getLow = (colIdx) => {
    const base = colIdx * words;
    for (let w = words - 1; w >= 0; w--) {
      const word = cols[base + w];
      if (word !== 0) {
        return w * 32 + (31 - Math.clz32(word));
      }
    }
    return -1;
  };

  for (let c = 0; c < T; c++) {
    const tri = triangles[c];
    const e1 = edgeIndex[tri.i][tri.j];
    const e2 = edgeIndex[tri.i][tri.k];
    const e3 = edgeIndex[tri.j][tri.k];
    const base = c * words;
    cols[base + (e1 >>> 5)] ^= 1 << (e1 & 31);
    cols[base + (e2 >>> 5)] ^= 1 << (e2 & 31);
    cols[base + (e3 >>> 5)] ^= 1 << (e3 & 31);

    let low = getLow(c);
    while (low !== -1 && pivotOwner[low] !== -1) {
      const ownerBase = pivotOwner[low] * words;
      for (let w = 0; w < words; w++) {
        cols[base + w] ^= cols[ownerBase + w];
      }
      low = getLow(c);
    }

    if (low !== -1) {
      pivotOwner[low] = c;
      const birth = edges[low].d;
      const death = tri.d;
      if (death - birth > 1e-7) {
        h1Bars.push({ birth, death, persistence: death - birth, essential: false });
      }
    }
  }

  // Any cycle-creating edge never killed by a triangle would be an essential H1 bar
  for (let idx = 0; idx < E; idx++) {
    if (!isTreeEdge[idx] && pivotOwner[idx] === -1) {
      h1Bars.push({ birth: edges[idx].d, death: Infinity, persistence: Infinity, essential: true });
    }
  }

  h0Bars.sort((a, b) => (b.essential ? 1 : 0) - (a.essential ? 1 : 0) || b.death - a.death);
  h1Bars.sort((a, b) => b.persistence - a.persistence || a.birth - b.birth);

  return { edges, triangles, h0Bars, h1Bars };
}

/**
 * Exact 2D LP Polytope Vertex Enumeration, Simplex Edge Walk, and Dual Shadow Prices.
 * Constraints: a*x1 + d*x2 <= b
 */
function solveLpPolytope(b1, c1, c2) {
  const constraints = [
    { id: 0, name: 'C₁ 算力', short: 'C₁', a: 2, d: 1, b: b1, isResource: true },
    { id: 1, name: 'C₂ 带宽', short: 'C₂', a: 1, d: 2, b: 11.0, isResource: true },
    { id: 2, name: 'C₃ 功耗', short: 'C₃', a: 1, d: 1, b: 6.5, isResource: true },
    { id: 3, name: 'x₁ ≥ 0', short: 'x₁≥0', a: -1, d: 0, b: 0, isResource: false },
    { id: 4, name: 'x₂ ≥ 0', short: 'x₂≥0', a: 0, d: -1, b: 0, isResource: false },
  ];

  const eps = 1e-7;
  const rawVerts = [];
  for (let i = 0; i < constraints.length; i++) {
    for (let j = i + 1; j < constraints.length; j++) {
      const ci = constraints[i];
      const cj = constraints[j];
      const det = ci.a * cj.d - cj.a * ci.d;
      if (Math.abs(det) < 1e-9) continue;
      const x1 = (ci.b * cj.d - cj.b * ci.d) / det;
      const x2 = (ci.a * cj.b - cj.a * ci.b) / det;

      let feasible = true;
      for (const ck of constraints) {
        if (ck.a * x1 + ck.d * x2 > ck.b + eps) {
          feasible = false;
          break;
        }
      }
      if (!feasible) continue;

      const existing = rawVerts.find((v) => Math.hypot(v.x1 - x1, v.x2 - x2) < 1e-5);
      if (!existing) {
        const tight = [];
        for (const ck of constraints) {
          if (Math.abs(ck.a * x1 + ck.d * x2 - ck.b) < 1e-5) tight.push(ck.id);
        }
        rawVerts.push({
          x1: Math.abs(x1) < 1e-9 ? 0 : x1,
          x2: Math.abs(x2) < 1e-9 ? 0 : x2,
          tight,
        });
      }
    }
  }

  // Sort counterclockwise around centroid
  const cx = rawVerts.reduce((s, v) => s + v.x1, 0) / Math.max(1, rawVerts.length);
  const cy = rawVerts.reduce((s, v) => s + v.x2, 0) / Math.max(1, rawVerts.length);
  rawVerts.sort((u, v) => Math.atan2(u.x2 - cy, u.x1 - cx) - Math.atan2(v.x2 - cy, v.x1 - cx));

  const m = rawVerts.length;
  const obj = (v) => c1 * v.x1 + c2 * v.x2;

  // Find origin vertex (0,0) as simplex start
  let startIdx = 0;
  let bestOriginDist = Infinity;
  for (let i = 0; i < m; i++) {
    const d0 = Math.hypot(rawVerts[i].x1, rawVerts[i].x2);
    if (d0 < bestOriginDist) {
      bestOriginDist = d0;
      startIdx = i;
    }
  }

  // Simplex vertex-to-vertex walk along polygon edges strictly improving c^T x
  const pathIndices = [startIdx];
  let cur = startIdx;
  for (let guard = 0; guard < m + 2 && m > 1; guard++) {
    const prevIdx = (cur - 1 + m) % m;
    const nextIdx = (cur + 1) % m;
    const curVal = obj(rawVerts[cur]);
    const prevVal = obj(rawVerts[prevIdx]);
    const nextVal = obj(rawVerts[nextIdx]);

    let chosen = -1;
    if (prevVal > curVal + 1e-8 && prevVal >= nextVal - 1e-10) {
      chosen = prevIdx;
    } else if (nextVal > curVal + 1e-8) {
      chosen = nextIdx;
    }
    if (chosen === -1 || pathIndices.includes(chosen)) break;
    pathIndices.push(chosen);
    cur = chosen;
  }

  const optIdx = pathIndices[pathIndices.length - 1];
  const optVert = rawVerts[optIdx] || { x1: 0, x2: 0, tight: [3, 4] };
  const zPrimal = obj(optVert);

  // Solve KKT dual shadow prices A_B^T * lambda = c over active tight constraints at optVert
  const y = [0, 0, 0];
  let activeBasis = [];
  const tightIds = optVert.tight;

  let solvedDual = false;
  for (let p = 0; p < tightIds.length && !solvedDual; p++) {
    for (let q = p + 1; q < tightIds.length && !solvedDual; q++) {
      const ci = constraints[tightIds[p]];
      const cj = constraints[tightIds[q]];
      const det = ci.a * cj.d - cj.a * ci.d;
      if (Math.abs(det) < 1e-9) continue;
      // Solve [[ci.a, cj.a], [ci.d, cj.d]] * [li, lj] = [c1, c2]
      const li = (c1 * cj.d - c2 * cj.a) / det;
      const lj = (ci.a * c2 - ci.d * c1) / det;
      if (li >= -1e-6 && lj >= -1e-6) {
        y[0] = 0;
        y[1] = 0;
        y[2] = 0;
        if (ci.isResource) y[ci.id] = Math.max(0, li);
        if (cj.isResource) y[cj.id] = Math.max(0, lj);
        activeBasis = [ci.id, cj.id];
        solvedDual = true;
      }
    }
  }

  const zDual = constraints[0].b * y[0] + constraints[1].b * y[1] + constraints[2].b * y[2];

  return {
    constraints,
    vertices: rawVerts,
    pathIndices,
    optIdx,
    optVert,
    zPrimal,
    zDual,
    shadowPrices: y,
    activeBasis,
  };
}

// ============================================================================
// Lab 1: SVD Geometry + LoRA Low-Rank Approximation
// ============================================================================

function mountSvdGeometryLab(containerEl) {
  const shell = createLabShell(containerEl, {
    title: '实时仿真 · SVD 奇异值几何分解与 LoRA 低秩逼近',
    badge: '线性代数 / LoRA 低秩',
    formula: 'A = U\\Sigma V^{\\top} = \\sum_{i=1}^{r} \\sigma_i u_i v_i^{\\top}',
    hint: '拖拽画布上的列向量端点 a₁、a₂ 实时改变矩阵 A，并拖动分步滑块观察单位圆如何经 Vᵀ 旋转、Σ 轴向缩放、U 旋转变为椭圆。',
    stageClass: 'af-sb-stage--lab',
    dragTip: '拖拽 a₁ / a₂ 端点',
  });

  // Add mode switch tabs cleanly inside header
  const tabBar = document.createElement('div');
  tabBar.className = 'af-sb-tabs';
  tabBar.innerHTML = `
    <button type="button" class="af-sb-tab is-active" data-mode="geometry">几何动作 A = UΣVᵀ</button>
    <button type="button" class="af-sb-tab" data-mode="lora">LoRA 低秩矩阵逼近</button>
  `;
  const badgeEl = shell.headEl.querySelector('.af-sb-badge');
  shell.headEl.insertBefore(tabBar, badgeEl);

  const PRESETS = {
    shear: { label: '剪切拉伸', a1: [1.45, 0.35], a2: [0.75, 1.15] },
    rank1: { label: '秩亏压扁', a1: [1.35, 0.9], a2: [0.9, 0.6] },
    rotscale: { label: '旋转缩放', a1: [1.2, 0.85], a2: [-0.65, 1.05] },
  };

  const loraData = buildLoraDemoSvd(16);

  const state = {
    mode: 'geometry',
    a1: [...PRESETS.shear.a1],
    a2: [...PRESETS.shear.a2],
    stageS: 3.0,
    playingStage: false,
    loraRank: 3,
    dragging: null, // 'a1' | 'a2' | null
    hovered: null,
  };

  let rafId = 0;
  let lastTs = 0;
  let disposed = false;

  // Build controls for both modes
  shell.controlsEl.innerHTML = `
    <div class="af-sb-presets" data-panel="geometry">
      <button type="button" class="af-sb-btn is-active" data-preset="shear">剪切拉伸</button>
      <button type="button" class="af-sb-btn" data-preset="rank1">秩亏压扁</button>
      <button type="button" class="af-sb-btn" data-preset="rotscale">旋转缩放</button>
      <button type="button" class="af-sb-btn" data-act="play-stage">▶ 分步演示</button>
    </div>
    <div class="af-sb-ctrl" data-panel="geometry">
      <label for="af-svd-s">变形阶段 s</label>
      <input id="af-svd-s" type="range" min="0" max="3" step="0.01" value="3.00" />
      <span class="af-sb-val" data-val="stage">3.00</span>
    </div>
    <div class="af-sb-presets" data-panel="lora" style="display:none">
      <button type="button" class="af-sb-btn" data-rank="1">r = 1</button>
      <button type="button" class="af-sb-btn is-active" data-rank="3">r = 3</button>
      <button type="button" class="af-sb-btn" data-rank="6">r = 6</button>
      <button type="button" class="af-sb-btn" data-rank="12">r = 12</button>
    </div>
    <div class="af-sb-ctrl" data-panel="lora" style="display:none">
      <label for="af-svd-rank">LoRA 秩 r</label>
      <input id="af-svd-rank" type="range" min="1" max="12" step="1" value="3" />
      <span class="af-sb-val" data-val="rank">r = 3</span>
    </div>
  `;

  const stageSlider = shell.controlsEl.querySelector('#af-svd-s');
  const stageValEl = shell.controlsEl.querySelector('[data-val="stage"]');
  const playStageBtn = shell.controlsEl.querySelector('[data-act="play-stage"]');
  const rankSlider = shell.controlsEl.querySelector('#af-svd-rank');
  const rankValEl = shell.controlsEl.querySelector('[data-val="rank"]');
  const geomPanels = shell.controlsEl.querySelectorAll('[data-panel="geometry"]');
  const loraPanels = shell.controlsEl.querySelectorAll('[data-panel="lora"]');
  const presetBtns = shell.controlsEl.querySelectorAll('[data-preset]');
  const rankBtns = shell.controlsEl.querySelectorAll('[data-rank]');
  const modeTabs = tabBar.querySelectorAll('[data-mode]');

  // Coordinate mapping for Mode A (saved per draw for pointer hit-testing)
  let geomMapper = { cx: 200, cy: 150, scale: 55 };

  const toScreenA = (x, y) => ({
    x: geomMapper.cx + x * geomMapper.scale,
    y: geomMapper.cy - y * geomMapper.scale,
  });
  const toWorldA = (px, py) => ({
    x: clamp((px - geomMapper.cx) / geomMapper.scale, -2.35, 2.35),
    y: clamp((geomMapper.cy - py) / geomMapper.scale, -2.15, 2.15),
  });

  function updateModeUI() {
    const isGeom = state.mode === 'geometry';
    modeTabs.forEach((btn) => btn.classList.toggle('is-active', btn.dataset.mode === state.mode));
    geomPanels.forEach((el) => {
      el.style.display = isGeom ? '' : 'none';
    });
    loraPanels.forEach((el) => {
      el.style.display = isGeom ? 'none' : '';
    });
    if (shell.dragTipEl) {
      shell.dragTipEl.style.display = isGeom ? '' : 'none';
    }
    shell.canvas.style.cursor = isGeom ? 'grab' : 'default';
    if (isGeom) {
      shell.setFormula('A = U\\Sigma V^{\\top},\\quad M(s):\\; I \\xrightarrow{V^{\\top}} \\text{旋转} \\xrightarrow{\\Sigma} \\text{缩放} \\xrightarrow{U} \\text{定向}');
      shell.setHint('拖拽画布上的列向量端点 a₁、a₂ 实时改变矩阵 A，观察单位圆如何经 Vᵀ 旋转、Σ 轴向缩放、U 旋转映射为椭圆。');
    } else {
      shell.setFormula('\\Delta W \\approx B A = \\sum_{i=1}^{r} \\sigma_i u_i v_i^{\\top},\\quad \\text{压缩比} = \\frac{2nr}{n^2}');
      shell.setHint('16×16 模拟权重增量 ΔW 经真实 Jacobi SVD 分解：仅保留前 r 个奇异分量即可捕获绝大多数 Frobenius 能量。');
    }
    render();
  }

  function divergingColor(val, maxAbs, isDark) {
    const t = clamp(val / Math.max(1e-6, maxAbs), -1, 1);
    const a = Math.abs(t);
    if (isDark) {
      // Dark slate center -> cyan/indigo negative, coral/amber positive
      const baseR = 24, baseG = 28, baseB = 42;
      if (t >= 0) {
        const r = Math.round(baseR + (244 - baseR) * a);
        const g = Math.round(baseG + (108 - baseG) * a);
        const b = Math.round(baseB + (132 - baseB) * a);
        return `rgb(${r},${g},${b})`;
      }
      const r = Math.round(baseR + (76 - baseR) * a);
      const g = Math.round(baseG + (175 - baseG) * a);
      const b = Math.round(baseB + (248 - baseB) * a);
      return `rgb(${r},${g},${b})`;
    }
    // Warm paper center -> indigo negative, crimson positive
    const baseR = 250, baseG = 249, baseB = 246;
    if (t >= 0) {
      const r = Math.round(baseR + (190 - baseR) * a);
      const g = Math.round(baseG + (24 - baseG) * a);
      const b = Math.round(baseB + (68 - baseB) * a);
      return `rgb(${r},${g},${b})`;
    }
    const r = Math.round(baseR + (67 - baseR) * a);
    const g = Math.round(baseG + (56 - baseG) * a);
    const b = Math.round(baseB + (202 - baseB) * a);
    return `rgb(${r},${g},${b})`;
  }

  function renderGeometryMode(ctx, width, height, pal) {
    const compact = width < 420;
    const scale = Math.min((width - 44) / 5.2, (height - 46) / 4.4);
    const cx = width * 0.5;
    const cy = height * 0.52;
    geomMapper = { cx, cy, scale };

    // Grid
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    const step = 0.5;
    for (let gx = -4; gx <= 4; gx += step) {
      const sx = cx + gx * scale;
      if (sx < 6 || sx > width - 6) continue;
      ctx.beginPath();
      ctx.moveTo(sx, 8);
      ctx.lineTo(sx, height - 8);
      ctx.stroke();
    }
    for (let gy = -3; gy <= 3; gy += step) {
      const sy = cy - gy * scale;
      if (sy < 8 || sy > height - 8) continue;
      ctx.beginPath();
      ctx.moveTo(8, sy);
      ctx.lineTo(width - 8, sy);
      ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(10, cy);
    ctx.lineTo(width - 10, cy);
    ctx.moveTo(cx, 10);
    ctx.lineTo(cx, height - 10);
    ctx.stroke();

    const svd = computeSvd2x2(state.a1[0], state.a2[0], state.a1[1], state.a2[1]);
    const M = evalSvdStageMatrix(svd, state.stageS);
    const applyM = (x, y) => [M[0] * x + M[1] * y, M[2] * x + M[3] * y];

    // Reference unit circle
    ctx.save();
    ctx.strokeStyle = pal.ink3;
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(cx, cy, scale, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Right singular orthogonal basis v1, v2 on unit circle (reference)
    const pv1 = toScreenA(svd.v1[0], svd.v1[1]);
    const pv2 = toScreenA(svd.v2[0], svd.v2[1]);
    ctx.save();
    ctx.globalAlpha = state.stageS < 0.15 ? 0.95 : 0.42;
    drawArrow(ctx, cx, cy, pv1.x, pv1.y, pal.cyan, 1.7, 7, true);
    drawArrow(ctx, cx, cy, pv2.x, pv2.y, pal.violet, 1.7, 7, true);
    ctx.font = `600 10.5px ${FONT_SANS}`;
    ctx.fillStyle = pal.cyan;
    ctx.fillText('v₁', pv1.x + (svd.v1[0] >= 0 ? 6 : -14), pv1.y + (svd.v1[1] >= 0 ? -4 : 11));
    ctx.fillStyle = pal.violet;
    ctx.fillText('v₂', pv2.x + (svd.v2[0] >= 0 ? 6 : -14), pv2.y + (svd.v2[1] >= 0 ? -4 : 11));
    ctx.restore();

    // Transformed ellipse M(s) * S^1
    const samples = 128;
    ctx.save();
    ctx.beginPath();
    for (let i = 0; i <= samples; i++) {
      const ang = (i / samples) * Math.PI * 2;
      const [ex, ey] = applyM(Math.cos(ang), Math.sin(ang));
      const sp = toScreenA(ex, ey);
      if (i === 0) ctx.moveTo(sp.x, sp.y);
      else ctx.lineTo(sp.x, sp.y);
    }
    ctx.closePath();
    ctx.fillStyle = pal.accentSoft;
    ctx.fill();
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.restore();

    // Active singular axes: M(s)*v1 (morphs v1 -> e1 -> s1*e1 -> s1*u1) & M(s)*v2
    const mv1 = applyM(svd.v1[0], svd.v1[1]);
    const mv2 = applyM(svd.v2[0], svd.v2[1]);
    const pmv1 = toScreenA(mv1[0], mv1[1]);
    const pmv2 = toScreenA(mv2[0], mv2[1]);
    drawArrow(ctx, cx, cy, pmv1.x, pmv1.y, pal.emerald, 2.5, 9, false);
    if (Math.hypot(mv2[0], mv2[1]) > 0.04) {
      drawArrow(ctx, cx, cy, pmv2.x, pmv2.y, pal.amber, 2.3, 8.5, false);
    }

    // Label principal axes
    const label1 = state.stageS < 1.0 ? 'Vᵀv₁' : state.stageS < 2.0 ? 'σ₁e₁' : 'σ₁u₁';
    const label2 = state.stageS < 1.0 ? 'Vᵀv₂' : state.stageS < 2.0 ? 'σ₂e₂' : 'σ₂u₂';
    ctx.save();
    ctx.font = `700 ${compact ? 10.5 : 11.5}px ${FONT_SANS}`;
    ctx.fillStyle = pal.emerald;
    ctx.fillText(
      label1,
      clamp(pmv1.x + (mv1[0] >= 0 ? 7 : -30), 10, width - 38),
      clamp(pmv1.y + (mv1[1] >= 0 ? -6 : 14), 18, height - 10)
    );
    if (Math.hypot(mv2[0], mv2[1]) > 0.14) {
      ctx.fillStyle = pal.amber;
      ctx.fillText(
        label2,
        clamp(pmv2.x + (mv2[0] >= 0 ? 7 : -30), 10, width - 38),
        clamp(pmv2.y + (mv2[1] >= 0 ? -6 : 14), 18, height - 10)
      );
    }
    ctx.restore();

    // Column vectors a1, a2 (draggable targets)
    const pa1 = toScreenA(state.a1[0], state.a1[1]);
    const pa2 = toScreenA(state.a2[0], state.a2[1]);
    const ghostCols = state.stageS < 2.98;
    drawArrow(ctx, cx, cy, pa1.x, pa1.y, pal.accent, ghostCols ? 1.5 : 2.1, 8, ghostCols);
    drawArrow(ctx, cx, cy, pa2.x, pa2.y, pal.crimson, ghostCols ? 1.5 : 2.1, 8, ghostCols);

    // Draw draggable circular handles for a1 and a2
    const handles = [
      { key: 'a1', p: pa1, color: pal.accent, label: 'a₁', vec: state.a1 },
      { key: 'a2', p: pa2, color: pal.crimson, label: 'a₂', vec: state.a2 },
    ];
    for (const h of handles) {
      const active = state.dragging === h.key || state.hovered === h.key;
      ctx.save();
      ctx.beginPath();
      ctx.arc(h.p.x, h.p.y, active ? 10 : 7.5, 0, Math.PI * 2);
      ctx.fillStyle = pal.bg;
      ctx.fill();
      ctx.lineWidth = active ? 2.8 : 2.2;
      ctx.strokeStyle = h.color;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(h.p.x, h.p.y, 3, 0, Math.PI * 2);
      ctx.fillStyle = h.color;
      ctx.fill();

      ctx.font = `700 ${compact ? 10.5 : 11.5}px ${FONT_SANS}`;
      ctx.fillStyle = h.color;
      const lx = clamp(h.p.x + (h.vec[0] >= 0 ? 11 : -24), 8, width - 30);
      const ly = clamp(h.p.y + (h.vec[1] >= 0 ? -9 : 16), 16, height - 8);
      ctx.fillText(h.label, lx, ly);
      ctx.restore();
    }

    // Stage badge in top-left
    const stageText =
      state.stageS <= 0.02
        ? 's = 0.00 · 初始单位圆'
        : state.stageS <= 1.0
          ? `阶段 1/3 · Vᵀ 旋转 (${fmt(state.stageS, 2)})`
          : state.stageS <= 2.0
            ? `阶段 2/3 · Σ 轴向缩放 (${fmt(state.stageS, 2)})`
            : `阶段 3/3 · U 定向${svd.detU < 0 ? '(含镜像)' : ''} (${fmt(state.stageS, 2)})`;

    drawPillLabel(ctx, compact ? stageText.replace('阶段 ', '') : stageText, 10, 18, {
      bg: pal.bgSubtle,
      border: pal.axis,
      color: pal.ink,
      font: `600 ${compact ? 10 : 11}px ${FONT_SANS}`,
      align: 'left',
    });

    // Update metrics bar
    const cond = svd.s2 > 1e-6 ? fmt(svd.s1 / svd.s2, 2) : '∞ (奇异)';
    shell.metricsEl.innerHTML = `
      <span class="af-sb-metric af-sb-metric--emerald">σ₁<strong>${fmt(svd.s1, 3)}</strong></span>
      <span class="af-sb-metric af-sb-metric--amber">σ₂<strong>${fmt(svd.s2, 3)}</strong></span>
      <span class="af-sb-metric af-sb-metric--accent">条件数 κ<strong>${cond}</strong></span>
      <span class="af-sb-metric af-sb-metric--crimson">det(A)<strong>${fmt(svd.detA, 3)}</strong></span>
    `;
  }

  function drawHeatmap(ctx, mat, n, x0, y0, size, maxAbs, pal, title) {
    const cell = size / n;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        ctx.fillStyle = divergingColor(mat[i * n + j], maxAbs, pal.isDark);
        ctx.fillRect(x0 + j * cell, y0 + i * cell, Math.ceil(cell), Math.ceil(cell));
      }
    }
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1;
    ctx.strokeRect(x0, y0, size, size);

    ctx.fillStyle = pal.ink;
    ctx.font = `600 11px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(title, x0 + size / 2, y0 - 5);
  }

  function renderLoraMode(ctx, width, height, pal) {
    const { n, W, sigmas, totalEnergy, maxAbsW, reconstruct } = loraData;
    const r = state.loraRank;
    const Wapprox = reconstruct(r);
    const compact = width < 430;

    let hm1X, hm1Y, hm2X, hm2Y, hmSize;
    let barX, barY, barW, barH;

    if (!compact) {
      const padX = 14;
      const gap = 14;
      const topPad = 28;
      const botPad = 18;
      hmSize = Math.floor(Math.min(height - topPad - botPad, (width - padX * 2 - gap * 2) * 0.30));
      hm1X = padX;
      hm1Y = topPad + Math.floor((height - topPad - botPad - hmSize) * 0.5);
      hm2X = hm1X + hmSize + gap;
      hm2Y = hm1Y;

      barX = hm2X + hmSize + gap + 6;
      barY = topPad;
      barW = Math.max(100, width - barX - padX);
      barH = height - topPad - botPad - 10;
    } else {
      // Stacked responsive layout for mobile (~320px)
      const padX = 10;
      const topPad = 22;
      const gap = 12;
      hmSize = Math.floor(Math.min(118, (width - padX * 2 - gap) / 2));
      const totalHmW = hmSize * 2 + gap;
      hm1X = Math.floor((width - totalHmW) / 2);
      hm1Y = topPad;
      hm2X = hm1X + hmSize + gap;
      hm2Y = topPad;

      barX = padX + 20;
      barY = hm1Y + hmSize + 24;
      barW = width - barX - padX;
      barH = Math.max(54, height - barY - 18);
    }

    drawHeatmap(ctx, W, n, hm1X, hm1Y, hmSize, maxAbsW, pal, '原矩阵 ΔW (16×16)');
    drawHeatmap(ctx, Wapprox, n, hm2X, hm2Y, hmSize, maxAbsW, pal, `LoRA 秩-${r} 重建 BA`);

    // Singular value spectrum bar chart
    ctx.save();
    ctx.fillStyle = pal.ink;
    ctx.font = `600 11px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillText(compact ? '奇异值谱 σᵢ 与累计能量' : '奇异值衰减 σ₁…σ₁₆ (前 r 项高亮)', barX, barY - 5);

    // Background panel for chart
    ctx.fillStyle = pal.bgSubtle;
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    ctx.fillRect(barX, barY, barW, barH);
    ctx.strokeRect(barX, barY, barW, barH);

    // Horizontal guide lines
    for (let g = 1; g <= 3; g++) {
      const gy = barY + (barH * g) / 4;
      ctx.strokeStyle = pal.grid;
      ctx.beginPath();
      ctx.moveTo(barX, gy);
      ctx.lineTo(barX + barW, gy);
      ctx.stroke();
    }

    const maxS = Math.max(1e-6, sigmas[0]);
    const slotW = barW / n;
    const bw = Math.max(3, slotW * 0.68);
    let cumEnergy = 0;
    const cumPts = [];

    for (let i = 0; i < n; i++) {
      const h = (sigmas[i] / maxS) * (barH - 10);
      const bx = barX + i * slotW + (slotW - bw) / 2;
      const by = barY + barH - h;
      const kept = i < r;
      ctx.fillStyle = kept ? pal.accent : pal.ink3;
      ctx.globalAlpha = kept ? 0.92 : 0.34;
      ctx.fillRect(bx, by, bw, h);

      cumEnergy += sigmas[i] * sigmas[i];
      const pct = cumEnergy / Math.max(1e-12, totalEnergy);
      cumPts.push({
        x: barX + (i + 0.5) * slotW,
        y: barY + barH - pct * (barH - 8) - 4,
      });
    }
    ctx.globalAlpha = 1;

    // Rank cutoff dashed vertical line
    const cutX = barX + r * slotW;
    ctx.strokeStyle = pal.crimson;
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(cutX, barY);
    ctx.lineTo(cutX, barY + barH);
    ctx.stroke();
    ctx.setLineDash([]);

    // Cumulative energy polyline
    ctx.strokeStyle = pal.emerald;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    cumPts.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    });
    ctx.stroke();

    // Dot at rank r on cumulative energy curve
    const curPt = cumPts[r - 1];
    if (curPt) {
      ctx.fillStyle = pal.emerald;
      ctx.beginPath();
      ctx.arc(curPt.x, curPt.y, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // X-axis tick labels
    ctx.fillStyle = pal.ink2;
    ctx.font = `500 9.5px ${FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    [1, 4, 8, 12, 16].forEach((idx) => {
      const tx = barX + (idx - 0.5) * slotW;
      ctx.fillText(String(idx), tx, barY + barH + 3);
    });
    ctx.restore();

    // Exact Frobenius metrics
    let keptEnergy = 0;
    for (let i = 0; i < r; i++) keptEnergy += sigmas[i] * sigmas[i];
    const energyRatio = (keptEnergy / Math.max(1e-12, totalEnergy)) * 100;

    let diffSq = 0;
    let origSq = 0;
    for (let k = 0; k < W.length; k++) {
      const d = W[k] - Wapprox[k];
      diffSq += d * d;
      origSq += W[k] * W[k];
    }
    const relErr = Math.sqrt(diffSq / Math.max(1e-12, origSq)) * 100;
    const paramRatio = ((2 * n * r) / (n * n)) * 100;

    shell.metricsEl.innerHTML = `
      <span class="af-sb-metric af-sb-metric--emerald">保留能量<strong>${fmt(energyRatio, 1)}%</strong></span>
      <span class="af-sb-metric af-sb-metric--crimson">相对误差<strong>${fmt(relErr, 1)}%</strong></span>
      <span class="af-sb-metric af-sb-metric--accent">参数占比 2nr/n²<strong>${fmt(paramRatio, 1)}% (${2 * n * r}/${n * n})</strong></span>
    `;
  }

  function render() {
    if (disposed) return;
    const { ctx, width, height } = setupCanvasContext(shell.canvas);
    const pal = readThemePalette();
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, width, height);

    if (state.mode === 'geometry') {
      renderGeometryMode(ctx, width, height, pal);
    } else {
      renderLoraMode(ctx, width, height, pal);
    }
  }

  function stepStageAnim(ts) {
    if (disposed || !state.playingStage) return;
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    state.stageS += dt * 0.72;
    if (state.stageS >= 3.0) {
      state.stageS = 3.0;
      state.playingStage = false;
      playStageBtn.textContent = '▶ 分步演示';
      playStageBtn.classList.remove('is-on');
    }
    stageSlider.value = state.stageS.toFixed(2);
    stageValEl.textContent = state.stageS.toFixed(2);
    render();
    if (state.playingStage) {
      rafId = requestAnimationFrame(stepStageAnim);
    }
  }

  function hitTestHandle(px, py) {
    const p1 = toScreenA(state.a1[0], state.a1[1]);
    const p2 = toScreenA(state.a2[0], state.a2[1]);
    const d1 = Math.hypot(px - p1.x, py - p1.y);
    const d2 = Math.hypot(px - p2.x, py - p2.y);
    if (d1 <= 20 && d1 <= d2) return 'a1';
    if (d2 <= 20) return 'a2';
    return null;
  }

  const onPointerDown = (ev) => {
    if (state.mode !== 'geometry') return;
    const pt = getCanvasPoint(shell.canvas, ev);
    const hit = hitTestHandle(pt.x, pt.y);
    if (hit) {
      state.dragging = hit;
      shell.canvas.style.cursor = 'grabbing';
      if (shell.canvas.setPointerCapture) {
        try {
          shell.canvas.setPointerCapture(ev.pointerId);
        } catch {
          // ignore
        }
      }
      render();
    }
  };

  const onPointerMove = (ev) => {
    if (state.mode !== 'geometry') return;
    const pt = getCanvasPoint(shell.canvas, ev);
    if (state.dragging) {
      const w = toWorldA(pt.x, pt.y);
      state[state.dragging] = [w.x, w.y];
      presetBtns.forEach((b) => b.classList.remove('is-active'));
      render();
    } else {
      const hit = hitTestHandle(pt.x, pt.y);
      if (hit !== state.hovered) {
        state.hovered = hit;
        shell.canvas.style.cursor = hit ? 'grab' : 'default';
        render();
      }
    }
  };

  const onPointerUp = () => {
    if (state.dragging) {
      state.dragging = null;
      shell.canvas.style.cursor = state.hovered ? 'grab' : 'default';
      render();
    }
  };

  shell.canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);

  modeTabs.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.mode = btn.dataset.mode;
      if (state.mode !== 'geometry') {
        state.playingStage = false;
        cancelAnimationFrame(rafId);
        playStageBtn.textContent = '▶ 分步演示';
        playStageBtn.classList.remove('is-on');
      }
      updateModeUI();
    });
  });

  presetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const preset = PRESETS[btn.dataset.preset];
      if (!preset) return;
      state.a1 = [...preset.a1];
      state.a2 = [...preset.a2];
      presetBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
      render();
    });
  });

  stageSlider.addEventListener('input', () => {
    state.playingStage = false;
    cancelAnimationFrame(rafId);
    playStageBtn.textContent = '▶ 分步演示';
    playStageBtn.classList.remove('is-on');
    state.stageS = parseFloat(stageSlider.value);
    stageValEl.textContent = state.stageS.toFixed(2);
    render();
  });

  playStageBtn.addEventListener('click', () => {
    if (state.playingStage) {
      state.playingStage = false;
      cancelAnimationFrame(rafId);
      playStageBtn.textContent = '▶ 分步演示';
      playStageBtn.classList.remove('is-on');
    } else {
      if (state.stageS >= 2.98) state.stageS = 0;
      state.playingStage = true;
      lastTs = 0;
      playStageBtn.textContent = '⏸ 暂停';
      playStageBtn.classList.add('is-on');
      rafId = requestAnimationFrame(stepStageAnim);
    }
  });

  const setRank = (r) => {
    state.loraRank = clamp(Math.round(r), 1, 12);
    rankSlider.value = String(state.loraRank);
    rankValEl.textContent = `r = ${state.loraRank}`;
    rankBtns.forEach((b) => b.classList.toggle('is-active', Number(b.dataset.rank) === state.loraRank));
    render();
  };

  rankSlider.addEventListener('input', () => setRank(Number(rankSlider.value)));
  rankBtns.forEach((btn) => btn.addEventListener('click', () => setRank(Number(btn.dataset.rank))));

  const unbindObservers = bindThemeAndResize(containerEl, () => render());
  updateModeUI();

  return () => {
    disposed = true;
    cancelAnimationFrame(rafId);
    shell.canvas.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('pointercancel', onPointerUp);
    unbindObservers();
  };
}

// ============================================================================
// Lab 2: Lorenz 3D Chaos Attractor + Logistic Map Bifurcation & Cobweb
// ============================================================================

function mountChaosLorenzLab(containerEl, hostApi) {
  const is2DCf = () => Boolean(hostApi?.getCfFlags?.()?.['drop-3d-to-2d']);

  function rk4Planar2DStep(pt, rho, dt) {
    // Forced 2D autonomous planar flow (z frozen at rho - 1, damped Van-der-Pol-like planar oscillator)
    // By Poincaré-Bendixson theorem, chaos is strictly impossible in 2D autonomous continuous flows.
    const zFixed = rho - 1;
    const f2d = (x, y) => {
      const r2 = (x * x + y * y) / 64;
      const dx = 10 * (y - x) * 0.35 + (1 - r2) * x * 1.4 - y * 3.2;
      const dy = x * 3.2 + (1 - r2) * y * 1.4 - 0.35 * y;
      return [dx, dy];
    };
    const [x, y] = pt;
    const k1 = f2d(x, y);
    const k2 = f2d(x + 0.5 * dt * k1[0], y + 0.5 * dt * k1[1]);
    const k3 = f2d(x + 0.5 * dt * k2[0], y + 0.5 * dt * k2[1]);
    const k4 = f2d(x + dt * k3[0], y + dt * k3[1]);
    return [
      x + (dt / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]),
      y + (dt / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]),
      zFixed,
    ];
  }
  const shell = createLabShell(containerEl, {
    title: '实时仿真 · 洛伦兹蝴蝶吸引子与 Logistic 倍周期分岔',
    badge: '非线性动力 / 混沌分岔',
    formula: '\\dot{x}=\\sigma(y-x),\\; \\dot{y}=x(\\rho-z)-y,\\; \\dot{z}=xy-\\beta z',
    hint: '拖拽画布旋转 3D 视角；拖动瑞利数 ρ 跨过临界值 24.74 观察稳定螺旋点分岔为双翼混沌吸引子，并从右下角观察指数发散。',
    stageClass: 'af-sb-stage--lab',
    dragTip: '拖拽旋转 3D 视角',
  });

  const tabBar = document.createElement('div');
  tabBar.className = 'af-sb-tabs';
  tabBar.innerHTML = `
    <button type="button" class="af-sb-tab is-active" data-mode="lorenz">3D 洛伦兹蝴蝶效应</button>
    <button type="button" class="af-sb-tab" data-mode="logistic">Logistic 倍周期分岔图</button>
  `;
  const badgeEl = shell.headEl.querySelector('.af-sb-badge');
  shell.headEl.insertBefore(tabBar, badgeEl);

  shell.controlsEl.innerHTML = `
    <div class="af-sb-ctrl" data-panel="lorenz">
      <label for="af-lor-rho">瑞利数 ρ</label>
      <input id="af-lor-rho" type="range" min="12" max="36" step="0.2" value="28" />
      <span class="af-sb-val" data-val="rho">28.0</span>
    </div>
    <div class="af-sb-ctrl" data-panel="lorenz">
      <label for="af-lor-k">初值差 10⁻ᵏ</label>
      <input id="af-lor-k" type="range" min="1" max="5" step="1" value="3" />
      <span class="af-sb-val" data-val="k">10⁻³</span>
    </div>
    <div class="af-sb-presets" data-panel="lorenz">
      <button type="button" class="af-sb-btn is-on" data-act="toggle-play">⏸ 暂停</button>
      <button type="button" class="af-sb-btn" data-act="reset-lorenz">重置轨迹</button>
    </div>
    <div class="af-sb-ctrl" data-panel="logistic" style="display:none">
      <label for="af-log-r">增长参数 r</label>
      <input id="af-log-r" type="range" min="2.4" max="4.0" step="0.002" value="3.52" />
      <span class="af-sb-val" data-val="r">3.520</span>
    </div>
    <div class="af-sb-presets" data-panel="logistic" style="display:none">
      <button type="button" class="af-sb-btn" data-r="2.80">周期1</button>
      <button type="button" class="af-sb-btn" data-r="3.20">周期2</button>
      <button type="button" class="af-sb-btn is-active" data-r="3.52">周期4</button>
      <button type="button" class="af-sb-btn" data-r="3.72">混沌</button>
      <button type="button" class="af-sb-btn" data-r="3.832">周期3窗口</button>
    </div>
  `;

  const modeTabs = tabBar.querySelectorAll('[data-mode]');
  const lorenzPanels = shell.controlsEl.querySelectorAll('[data-panel="lorenz"]');
  const logisticPanels = shell.controlsEl.querySelectorAll('[data-panel="logistic"]');
  const rhoSlider = shell.controlsEl.querySelector('#af-lor-rho');
  const rhoValEl = shell.controlsEl.querySelector('[data-val="rho"]');
  const kSlider = shell.controlsEl.querySelector('#af-lor-k');
  const kValEl = shell.controlsEl.querySelector('[data-val="k"]');
  const playBtn = shell.controlsEl.querySelector('[data-act="toggle-play"]');
  const resetBtn = shell.controlsEl.querySelector('[data-act="reset-lorenz"]');
  const rSlider = shell.controlsEl.querySelector('#af-log-r');
  const rValEl = shell.controlsEl.querySelector('[data-val="r"]');
  const rPresetBtns = shell.controlsEl.querySelectorAll('[data-r]');

  const MAX_TRAIL = 1800;
  const DT = 0.006;

  const state = {
    mode: 'lorenz',
    rho: 28.0,
    expK: 3,
    playing: true,
    yaw: 0.62,
    pitch: 0.28,
    p1: [1.0, 1.0, 18.0],
    p2: [1.001, 1.0, 18.0],
    trail1: [],
    trail2: [],
    sepHistory: [], // { t, log10d }
    simTime: 0,
    lyapEstimate: 0.9,
    logisticR: 3.52,
    dragging3D: false,
    draggingR: false,
    lastPtr: { x: 0, y: 0 },
  };

  let bifRect = { x: 24, y: 20, w: 300, h: 200 };
  let bifCache = { canvas: null, w: 0, h: 0, isDark: null };
  let rafId = 0;
  let disposed = false;

  const SUP_DIGITS = { 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵' };

  function resetLorenz() {
    const delta0 = Math.pow(10, -state.expK);
    state.p1 = [1.0, 1.0, 18.0];
    state.p2 = [1.0 + delta0, 1.0, 18.0];
    state.trail1 = [[...state.p1]];
    state.trail2 = [[...state.p2]];
    state.sepHistory = [{ t: 0, log10d: Math.log10(delta0) }];
    state.simTime = 0;
    state.lyapEstimate = NaN;

    // Pre-integrate 90 steps so attractor is immediately alive on screen
    advanceLorenz(90);
  }

  function advanceLorenz(steps) {
    const cf2D = is2DCf();
    for (let s = 0; s < steps; s++) {
      state.p1 = cf2D ? rk4Planar2DStep(state.p1, state.rho, DT) : rk4LorenzStep(state.p1, state.rho, DT);
      state.p2 = cf2D ? rk4Planar2DStep(state.p2, state.rho, DT) : rk4LorenzStep(state.p2, state.rho, DT);
      state.simTime += DT;

      state.trail1.push([...state.p1]);
      state.trail2.push([...state.p2]);
      if (state.trail1.length > MAX_TRAIL) {
        state.trail1.shift();
        state.trail2.shift();
      }

      if (Math.round(state.simTime / DT) % 4 === 0) {
        const dist = Math.hypot(
          state.p1[0] - state.p2[0],
          state.p1[1] - state.p2[1],
          state.p1[2] - state.p2[2]
        );
        const log10d = Math.log10(Math.max(1e-8, dist));
        state.sepHistory.push({ t: state.simTime, log10d });
        if (state.sepHistory.length > 360) state.sepHistory.shift();
      }
    }

    // Estimate Lyapunov exponent from exponential phase before saturation
    const d0 = Math.pow(10, -state.expK);
    const lowThresh = Math.log10(d0) + 0.25;
    const highThresh = 0.65; // ~4.5 units before wing saturation
    const pts = state.sepHistory.filter((p) => p.t > 0.3 && p.log10d >= lowThresh && p.log10d <= highThresh);
    if (pts.length >= 8) {
      let sx = 0, sy = 0, sxx = 0, sxy = 0;
      const n = pts.length;
      for (const p of pts) {
        const lnD = p.log10d * Math.LN10;
        sx += p.t;
        sy += lnD;
        sxx += p.t * p.t;
        sxy += p.t * lnD;
      }
      const denom = n * sxx - sx * sx;
      if (Math.abs(denom) > 1e-6) {
        state.lyapEstimate = (n * sxy - sx * sy) / denom;
      }
    } else if (state.sepHistory.length >= 12) {
      const a = state.sepHistory[0];
      const b = state.sepHistory[state.sepHistory.length - 1];
      if (b.t - a.t > 0.5) {
        state.lyapEstimate = ((b.log10d - a.log10d) * Math.LN10) / (b.t - a.t);
      }
    }
  }

  function project3D(pt, cx, cy, scale) {
    const x = pt[0];
    const y = pt[1];
    const z = pt[2] - (state.rho - 1);

    const cyaw = Math.cos(state.yaw);
    const syaw = Math.sin(state.yaw);
    const cpitch = Math.cos(state.pitch);
    const spitch = Math.sin(state.pitch);

    const x1 = x * cyaw - y * syaw;
    const y1 = x * syaw + y * cyaw;
    const z2 = z * cpitch - y1 * spitch;
    const depth = z * spitch + y1 * cpitch;

    const persp = 92 / (92 + depth * 0.55);
    return {
      x: cx + x1 * scale * persp,
      y: cy - z2 * scale * persp,
      depth,
    };
  }

  function renderLorenzMode(ctx, width, height, pal) {
    const cf2D = is2DCf();
    const compact = width < 420;
    const scale = Math.min(width, height) * (compact ? 0.0175 : 0.0195);
    const cx = width * (compact ? 0.44 : 0.43);
    const cy = height * 0.52;

    if (cf2D) {
      ctx.save();
      ctx.fillStyle = pal.crimsonSoft;
      ctx.strokeStyle = pal.crimson;
      ctx.lineWidth = 1.2;
      const bw = Math.min(width - 20, 410);
      ctx.fillRect(10, 8, bw, 22);
      ctx.strokeRect(10, 8, bw, 22);
      ctx.fillStyle = pal.crimson;
      ctx.font = `700 10px ${FONT_SANS}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('⚠ 2D 自治平面降维 (z≡ρ−1)：庞加莱-本迪克松禁止混沌，退化为极限环/不动点！', 16, 19);
      ctx.restore();
    }

    // Subtle 3D origin & equilibrium markers C+ and C-
    if (state.rho > 1) {
      const eqXY = Math.sqrt((8 / 3) * (state.rho - 1));
      const eqZ = state.rho - 1;
      const cPlus = project3D([eqXY, eqXY, eqZ], cx, cy, scale);
      const cMinus = project3D([-eqXY, -eqXY, eqZ], cx, cy, scale);
      ctx.save();
      for (const [pt, lbl] of [[cPlus, 'C⁺'], [cMinus, 'C⁻']]) {
        ctx.strokeStyle = pal.ink3;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 4.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = pal.ink3;
        ctx.font = `600 10px ${FONT_SANS}`;
        ctx.fillText(lbl, pt.x + 6, pt.y - 4);
      }
      ctx.restore();
    }

    // Draw trajectories in fading segments
    const drawTrail = (trail, color) => {
      const len = trail.length;
      if (len < 2) return;
      const segs = 10;
      const chunk = Math.max(1, Math.floor((len - 1) / segs));
      for (let g = 0; g < segs; g++) {
        const i0 = g * chunk;
        const i1 = g === segs - 1 ? len - 1 : Math.min(len - 1, (g + 1) * chunk);
        if (i1 <= i0) continue;
        ctx.save();
        ctx.strokeStyle = color;
        ctx.globalAlpha = 0.14 + 0.82 * ((g + 1) / segs);
        ctx.lineWidth = 1.1 + 0.8 * ((g + 1) / segs);
        ctx.beginPath();
        for (let i = i0; i <= i1; i++) {
          const p = project3D(trail[i], cx, cy, scale);
          if (i === i0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
        ctx.stroke();
        ctx.restore();
      }
      // Glowing head dot
      const head = project3D(trail[len - 1], cx, cy, scale);
      ctx.save();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(head.x, head.y, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = pal.bg;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();
    };

    drawTrail(state.trail1, pal.accent);
    drawTrail(state.trail2, pal.crimson);

    // Top-left regime badge
    const isChaotic = state.rho >= 24.74;
    drawPillLabel(
      ctx,
      isChaotic
        ? (compact ? `混沌 ρ=${fmt(state.rho, 1)}` : `混沌双翼吸引子 · ρ = ${fmt(state.rho, 1)} > 24.74`)
        : (compact ? `稳态 ρ=${fmt(state.rho, 1)}` : `稳定螺旋收敛 · ρ = ${fmt(state.rho, 1)} < 24.74`),
      10,
      18,
      {
        bg: isChaotic ? pal.crimsonSoft : pal.emeraldSoft,
        border: isChaotic ? pal.crimson : pal.emerald,
        color: isChaotic ? pal.crimson : pal.emerald,
        font: `600 ${compact ? 10 : 11}px ${FONT_SANS}`,
        align: 'left',
      }
    );

    // Bottom-right embedded log10(||Δx(t)||) divergence inset
    const inW = compact ? Math.min(132, Math.floor(width * 0.42)) : Math.min(200, Math.floor(width * 0.34));
    const inH = compact ? 72 : 94;
    const inX = width - inW - 10;
    const inY = height - inH - 26;

    ctx.save();
    ctx.fillStyle = pal.isDark ? 'rgba(17,19,27,0.88)' : 'rgba(255,255,255,0.92)';
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(inX, inY, inW, inH, 8);
    else ctx.rect(inX, inY, inW, inH);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = pal.ink2;
    ctx.font = `600 ${compact ? 9 : 10}px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('log₁₀‖Δx(t)‖ 分离曲线', inX + 7, inY + 5);

    const px0 = inX + 22;
    const py0 = inY + 19;
    const pw = inW - 28;
    const ph = inH - 28;
    const minLog = -6;
    const maxLog = 2;

    // Grid inside inset
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    for (const lv of [-4, -2, 0]) {
      const gy = py0 + ((maxLog - lv) / (maxLog - minLog)) * ph;
      ctx.beginPath();
      ctx.moveTo(px0, gy);
      ctx.lineTo(px0 + pw, gy);
      ctx.stroke();
      ctx.fillStyle = pal.ink3;
      ctx.font = `500 8.5px ${FONT_MONO}`;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(lv), px0 - 3, gy);
    }

    // Plot curve
    const hist = state.sepHistory;
    if (hist.length >= 2) {
      const tMin = hist[0].t;
      const tMax = Math.max(tMin + 6, hist[hist.length - 1].t);
      ctx.strokeStyle = pal.crimson;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i < hist.length; i++) {
        const hx = px0 + ((hist[i].t - tMin) / (tMax - tMin)) * pw;
        const hy = py0 + ((maxLog - clamp(hist[i].log10d, minLog, maxLog)) / (maxLog - minLog)) * ph;
        if (i === 0) ctx.moveTo(hx, hy);
        else ctx.lineTo(hx, hy);
      }
      ctx.stroke();
    }
    ctx.restore();

    const curDist = Math.hypot(
      state.p1[0] - state.p2[0],
      state.p1[1] - state.p2[1],
      state.p1[2] - state.p2[2]
    );
    const lyapTxt = Number.isFinite(state.lyapEstimate) ? fmt(state.lyapEstimate, 2) : '—';
    shell.metricsEl.innerHTML = `
      <span class="af-sb-metric af-sb-metric--accent">ρ<strong>${fmt(state.rho, 1)}</strong></span>
      <span class="af-sb-metric">δ₀<strong>10⁻${SUP_DIGITS[state.expK] || state.expK}</strong></span>
      <span class="af-sb-metric af-sb-metric--crimson">‖Δx(t)‖<strong>${curDist < 0.01 ? curDist.toExponential(1) : fmt(curDist, 2)}</strong></span>
      <span class="af-sb-metric af-sb-metric--emerald">估计 λ₁<strong>${lyapTxt}</strong></span>
    `;
  }

  function ensureBifurcationCache(w, h, pal) {
    const cw = Math.max(80, Math.round(w));
    const ch = Math.max(80, Math.round(h));
    if (bifCache.canvas && bifCache.w === cw && bifCache.h === ch && bifCache.isDark === pal.isDark) {
      return bifCache.canvas;
    }
    const off = document.createElement('canvas');
    off.width = cw;
    off.height = ch;
    const octx = off.getContext('2d');
    octx.clearRect(0, 0, cw, ch);

    const rMin = 2.4;
    const rMax = 4.0;
    octx.fillStyle = pal.isDark ? 'rgba(129, 140, 248, 0.24)' : 'rgba(67, 56, 202, 0.22)';

    for (let px = 0; px < cw; px++) {
      const r = rMin + (px / Math.max(1, cw - 1)) * (rMax - rMin);
      // Use non-dyadic seed so r=4.0 does not land on unstable preimages (0.5 -> 1 -> 0 or 0.25 -> 0.75)
      let x = 0.37123456789;
      for (let i = 0; i < 240; i++) x = r * x * (1 - x);
      for (let i = 0; i < 120; i++) {
        x = r * x * (1 - x);
        const py = Math.round((1 - x) * (ch - 1));
        octx.fillRect(px, py, 1, 1);
      }
    }

    bifCache = { canvas: off, w: cw, h: ch, isDark: pal.isDark };
    return off;
  }

  function analyzeLogisticR(r) {
    let x = 0.37123456789;
    for (let i = 0; i < 360; i++) x = r * x * (1 - x);
    const orbit = [];
    let lyapSum = 0;
    const N = 220;
    for (let i = 0; i < N; i++) {
      const deriv = Math.abs(r * (1 - 2 * x));
      lyapSum += Math.log(Math.max(1e-12, deriv));
      x = r * x * (1 - x);
      orbit.push(x);
    }
    const lyap = lyapSum / N;

    // Detect period up to 16 only when not in positive-Lyapunov chaos
    const last = orbit[orbit.length - 1];
    let period = 0;
    if (lyap <= 0.02) {
      for (let p = 1; p <= 16; p++) {
        let ok = true;
        for (let j = 0; j < 24; j++) {
          if (Math.abs(orbit[orbit.length - 1 - j] - orbit[orbit.length - 1 - j - p]) > 2e-3) {
            ok = false;
            break;
          }
        }
        if (ok) {
          period = p;
          break;
        }
      }
    }
    return { lyap, period, last };
  }

  function renderLogisticMode(ctx, width, height, pal) {
    const compact = width < 430;
    const padL = compact ? 22 : 30;
    const padR = 12;
    const padT = 24;
    const padB = 24;
    const gap = compact ? 10 : 16;

    const usableW = width - padL - padR - gap;
    const usableH = height - padT - padB;
    const cobSize = Math.min(usableH, Math.floor(usableW * (compact ? 0.42 : 0.38)));
    const bifW = Math.max(90, usableW - cobSize);
    const bifH = usableH;

    bifRect = { x: padL, y: padT, w: bifW, h: bifH };

    // Left: Bifurcation diagram box
    ctx.fillStyle = pal.bgSubtle;
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1;
    ctx.fillRect(bifRect.x, bifRect.y, bifRect.w, bifRect.h);

    const cache = ensureBifurcationCache(bifRect.w, bifRect.h, pal);
    ctx.drawImage(cache, bifRect.x, bifRect.y, bifRect.w, bifRect.h);
    ctx.strokeRect(bifRect.x, bifRect.y, bifRect.w, bifRect.h);

    // Titles
    ctx.fillStyle = pal.ink;
    ctx.font = `600 ${compact ? 10 : 11}px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillText(compact ? '分岔图 (点击/拖拽选 r)' : 'Logistic 倍周期分岔图 (点击/拖拽调节 r)', bifRect.x, bifRect.y - 5);

    // R ticks
    const rMin = 2.4;
    const rMax = 4.0;
    const ticks = compact ? [2.4, 3.0, 3.57, 4.0] : [2.4, 3.0, 3.45, 3.57, 3.83, 4.0];
    ctx.font = `500 9.5px ${FONT_MONO}`;
    ctx.fillStyle = pal.ink2;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (const rv of ticks) {
      const tx = bifRect.x + ((rv - rMin) / (rMax - rMin)) * bifRect.w;
      ctx.strokeStyle = pal.grid;
      ctx.beginPath();
      ctx.moveTo(tx, bifRect.y);
      ctx.lineTo(tx, bifRect.y + bifRect.h);
      ctx.stroke();
      ctx.fillText(rv.toFixed(rv === 3.57 || rv === 3.83 ? 2 : 1), tx, bifRect.y + bifRect.h + 4);
    }

    // Y ticks (0, 0.5, 1)
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (const yv of [0, 0.5, 1]) {
      const ty = bifRect.y + (1 - yv) * bifRect.h;
      ctx.fillText(yv === 0.5 ? '.5' : String(yv), bifRect.x - 4, ty);
    }

    // Active vertical cursor line at r
    const curRx = bifRect.x + ((state.logisticR - rMin) / (rMax - rMin)) * bifRect.w;
    ctx.save();
    ctx.strokeStyle = pal.crimson;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(curRx, bifRect.y);
    ctx.lineTo(curRx, bifRect.y + bifRect.h);
    ctx.stroke();

    // Small cursor diamond
    ctx.fillStyle = pal.crimson;
    ctx.beginPath();
    ctx.arc(curRx, bifRect.y + 6, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Right: Linked Cobweb Plot
    const cobX = bifRect.x + bifRect.w + gap;
    const cobY = padT + Math.floor((usableH - cobSize) * 0.5);
    ctx.fillStyle = pal.bgSubtle;
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1;
    ctx.fillRect(cobX, cobY, cobSize, cobSize);
    ctx.strokeRect(cobX, cobY, cobSize, cobSize);

    ctx.fillStyle = pal.ink;
    ctx.font = `600 ${compact ? 10 : 11}px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillText(`蛛网图 (r=${state.logisticR.toFixed(3)})`, cobX, cobY - 5);

    const toCob = (u, v) => ({ x: cobX + u * cobSize, y: cobY + (1 - v) * cobSize });

    // Diagonal y = x
    ctx.save();
    ctx.strokeStyle = pal.ink3;
    ctx.setLineDash([4, 3]);
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(cobX, cobY + cobSize);
    ctx.lineTo(cobX + cobSize, cobY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Parabola y = r*x*(1-x)
    const r = state.logisticR;
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= 80; i++) {
      const xv = i / 80;
      const yv = r * xv * (1 - xv);
      const p = toCob(xv, yv);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();

    // Cobweb trajectory: transient (soft) + attractor (vivid crimson)
    let x = 0.37123456789;
    ctx.strokeStyle = pal.ink3;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 1;
    ctx.beginPath();
    let p0 = toCob(x, 0);
    ctx.moveTo(p0.x, p0.y);
    for (let i = 0; i < 36; i++) {
      const nx = r * x * (1 - x);
      const pV = toCob(x, nx);
      const pH = toCob(nx, nx);
      ctx.lineTo(pV.x, pV.y);
      ctx.lineTo(pH.x, pH.y);
      x = nx;
    }
    ctx.stroke();

    ctx.strokeStyle = pal.crimson;
    ctx.globalAlpha = 0.85;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    p0 = toCob(x, x);
    ctx.moveTo(p0.x, p0.y);
    for (let i = 0; i < 54; i++) {
      const nx = r * x * (1 - x);
      const pV = toCob(x, nx);
      const pH = toCob(nx, nx);
      ctx.lineTo(pV.x, pV.y);
      ctx.lineTo(pH.x, pH.y);
      x = nx;
    }
    ctx.stroke();
    ctx.restore();

    const info = analyzeLogisticR(r);
    const regime = info.period > 0 ? `周期 ${info.period} 轨道` : '混沌态 (非周期)';
    shell.metricsEl.innerHTML = `
      <span class="af-sb-metric af-sb-metric--accent">参数 r<strong>${r.toFixed(3)}</strong></span>
      <span class="af-sb-metric ${info.period > 0 ? 'af-sb-metric--emerald' : 'af-sb-metric--crimson'}">动力态<strong>${regime}</strong></span>
      <span class="af-sb-metric ${info.lyap > 0 ? 'af-sb-metric--crimson' : 'af-sb-metric--emerald'}">李雅普诺夫 λ(r)<strong>${fmt(info.lyap, 3)}</strong></span>
    `;
  }

  function render() {
    if (disposed) return;
    const { ctx, width, height } = setupCanvasContext(shell.canvas);
    const pal = readThemePalette();
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, width, height);

    if (state.mode === 'lorenz') {
      renderLorenzMode(ctx, width, height, pal);
    } else {
      renderLogisticMode(ctx, width, height, pal);
    }
  }

  function loop() {
    if (disposed) return;
    if (state.mode === 'lorenz' && state.playing) {
      advanceLorenz(5);
      render();
      rafId = requestAnimationFrame(loop);
    }
  }

  function startLoopIfNeeded() {
    cancelAnimationFrame(rafId);
    if (state.mode === 'lorenz' && state.playing && !disposed) {
      rafId = requestAnimationFrame(loop);
    }
  }

  function updateModeUI() {
    const isLorenz = state.mode === 'lorenz';
    modeTabs.forEach((b) => b.classList.toggle('is-active', b.dataset.mode === state.mode));
    lorenzPanels.forEach((el) => {
      el.style.display = isLorenz ? '' : 'none';
    });
    logisticPanels.forEach((el) => {
      el.style.display = isLorenz ? 'none' : '';
    });
    if (shell.dragTipEl) {
      shell.dragTipEl.textContent = isLorenz ? '拖拽旋转 3D 视角' : '点击/拖拽分岔图选 r';
    }
    shell.canvas.style.cursor = isLorenz ? 'grab' : 'crosshair';
    if (isLorenz) {
      shell.setFormula('\\dot{x}=\\sigma(y-x),\\; \\dot{y}=x(\\rho-z)-y,\\; \\dot{z}=xy-\\beta z,\\quad \\sigma=10,\\; \\beta=\\tfrac{8}{3}');
      shell.setHint('拖拽画布旋转 3D 视角；拖动瑞利数 ρ 跨过临界值 24.74 观察稳定螺旋点分岔为双翼混沌吸引子，并从右下角观察指数分离。');
    } else {
      shell.setFormula('x_{n+1} = r x_n (1 - x_n),\\quad \\lambda(r) = \\lim_{N\\to\\infty}\\frac{1}{N}\\sum_{n=0}^{N-1}\\ln|r(1-2x_n)|');
      shell.setHint('在左侧分岔图点击或左右拖拽光标线，实时联动右侧蛛网迭代图：观察周期 1 → 2 → 4 → Feigenbaum 混沌与 r ≈ 3.83 周期 3 窗口。');
    }
    render();
    startLoopIfNeeded();
  }

  function setLogisticR(val) {
    state.logisticR = clamp(val, 2.4, 4.0);
    rSlider.value = state.logisticR.toFixed(3);
    rValEl.textContent = state.logisticR.toFixed(3);
    rPresetBtns.forEach((b) => b.classList.toggle('is-active', Math.abs(parseFloat(b.dataset.r) - state.logisticR) < 0.008));
    render();
  }

  const scrubRFromPointer = (pt) => {
    const ratio = clamp((pt.x - bifRect.x) / Math.max(1, bifRect.w), 0, 1);
    setLogisticR(2.4 + ratio * 1.6);
  };

  const onPointerDown = (ev) => {
    const pt = getCanvasPoint(shell.canvas, ev);
    if (state.mode === 'lorenz') {
      state.dragging3D = true;
      state.lastPtr = pt;
      shell.canvas.style.cursor = 'grabbing';
    } else if (pt.x >= bifRect.x - 6 && pt.x <= bifRect.x + bifRect.w + 6) {
      state.draggingR = true;
      scrubRFromPointer(pt);
    }
  };

  const onPointerMove = (ev) => {
    const pt = getCanvasPoint(shell.canvas, ev);
    if (state.dragging3D) {
      const dx = pt.x - state.lastPtr.x;
      const dy = pt.y - state.lastPtr.y;
      state.lastPtr = pt;
      state.yaw += dx * 0.011;
      state.pitch = clamp(state.pitch + dy * 0.011, -1.25, 1.25);
      render();
    } else if (state.draggingR) {
      scrubRFromPointer(pt);
    }
  };

  const onPointerUp = () => {
    if (state.dragging3D) {
      state.dragging3D = false;
      shell.canvas.style.cursor = 'grab';
    }
    state.draggingR = false;
  };

  shell.canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);

  modeTabs.forEach((b) => {
    b.addEventListener('click', () => {
      state.mode = b.dataset.mode;
      updateModeUI();
    });
  });

  rhoSlider.addEventListener('input', () => {
    state.rho = parseFloat(rhoSlider.value);
    rhoValEl.textContent = state.rho.toFixed(1);
    resetLorenz();
    render();
  });

  kSlider.addEventListener('input', () => {
    state.expK = parseInt(kSlider.value, 10);
    kValEl.textContent = `10⁻${SUP_DIGITS[state.expK] || state.expK}`;
    resetLorenz();
    render();
  });

  playBtn.addEventListener('click', () => {
    state.playing = !state.playing;
    playBtn.textContent = state.playing ? '⏸ 暂停' : '▶ 播放';
    playBtn.classList.toggle('is-on', state.playing);
    startLoopIfNeeded();
  });

  resetBtn.addEventListener('click', () => {
    resetLorenz();
    render();
  });

  rSlider.addEventListener('input', () => setLogisticR(parseFloat(rSlider.value)));
  rPresetBtns.forEach((b) => b.addEventListener('click', () => setLogisticR(parseFloat(b.dataset.r))));

  resetLorenz();
  const unbindCf = hostApi?.onCfChange?.(() => {
    if (state.mode !== 'lorenz') {
      state.mode = 'lorenz';
      updateModeUI();
    }
    resetLorenz();
    render();
  });
  const unbindObservers = bindThemeAndResize(containerEl, () => render());
  updateModeUI();

  return () => {
    disposed = true;
    cancelAnimationFrame(rafId);
    shell.canvas.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('pointercancel', onPointerUp);
    if (typeof unbindCf === 'function') unbindCf();
    unbindObservers();
  };
}

// ============================================================================
// Lab 3: Vietoris-Rips Simplicial Filtration & Persistent Homology Barcode
// ============================================================================

function mountTdaRipsLab(containerEl) {
  const shell = createLabShell(containerEl, {
    title: '实时仿真 · Vietoris-Rips 单纯复形滤流与持续同调条形码',
    badge: '代数拓扑 / TDA 持续同调',
    formula: '\\mathrm{VR}_\\epsilon(X) = \\{\\sigma \\subseteq X : \\mathrm{diam}(\\sigma) \\le \\epsilon\\},\\quad \\beta_k(\\epsilon) = \\mathrm{rank}\\, H_k(\\mathrm{VR}_\\epsilon; \\mathbb{F}_2)',
    hint: '左侧点击空白处添加点（最多 22 点）或拖拽任意点实时重构复形；右侧基于 𝔽₂ 边界矩阵列约化精确计算 H₀ 与 H₁ 条形码。',
    stageClass: 'af-sb-stage--lab',
    dragTip: '',
  });

  const MAX_POINTS = 22;
  const EPS_MAX = 1.6;

  function makePresetPoints(kind) {
    const rand = mulberry32(kind === 'cavities' ? 911 : kind === 'ring' ? 404 : 777);
    const pts = [];
    if (kind === 'cavities') {
      // Two adjoining protein pocket loops: larger left loop + smaller right loop
      const nLeft = 9;
      for (let i = 0; i < nLeft; i++) {
        const ang = (i / nLeft) * Math.PI * 2 + 0.12;
        const r = 0.56 + 0.04 * (rand() - 0.5);
        pts.push({ x: -0.48 + Math.cos(ang) * r, y: Math.sin(ang) * r });
      }
      const nRight = 7;
      for (let i = 0; i < nRight; i++) {
        const ang = (i / nRight) * Math.PI * 2 + 0.3;
        const r = 0.41 + 0.03 * (rand() - 0.5);
        const x = 0.56 + Math.cos(ang) * r;
        const y = Math.sin(ang) * r;
        // Avoid overlapping right onto shared bridge
        if (Math.hypot(x - 0.08, y) > 0.24) {
          pts.push({ x, y });
        }
      }
      return pts;
    }
    if (kind === 'ring') {
      const n = 14;
      for (let i = 0; i < n; i++) {
        const ang = (i / n) * Math.PI * 2;
        const r = 0.72 + 0.06 * (rand() - 0.5);
        pts.push({ x: Math.cos(ang) * r, y: Math.sin(ang) * r });
      }
      return pts;
    }
    // Two noisy clusters
    for (let i = 0; i < 8; i++) {
      pts.push({
        x: clamp(-0.68 + 0.21 * gaussianNoise(rand), -1.25, 1.25),
        y: clamp(0.05 + 0.23 * gaussianNoise(rand), -0.9, 0.9),
      });
    }
    for (let i = 0; i < 8; i++) {
      pts.push({
        x: clamp(0.68 + 0.21 * gaussianNoise(rand), -1.25, 1.25),
        y: clamp(-0.05 + 0.23 * gaussianNoise(rand), -0.9, 0.9),
      });
    }
    return pts;
  }

  shell.controlsEl.innerHTML = `
    <div class="af-sb-presets">
      <button type="button" class="af-sb-btn is-active" data-preset="cavities">蛋白双孔腔</button>
      <button type="button" class="af-sb-btn" data-preset="ring">单环圆圈</button>
      <button type="button" class="af-sb-btn" data-preset="clusters">噪声双簇</button>
      <button type="button" class="af-sb-btn" data-act="scan">▶ 自动扫描</button>
    </div>
    <div class="af-sb-ctrl">
      <label for="af-tda-eps">滤流半径 ε</label>
      <input id="af-tda-eps" type="range" min="0" max="1.6" step="0.01" value="0.58" />
      <span class="af-sb-val" data-val="eps">0.58</span>
    </div>
  `;

  const presetBtns = shell.controlsEl.querySelectorAll('[data-preset]');
  const scanBtn = shell.controlsEl.querySelector('[data-act="scan"]');
  const epsSlider = shell.controlsEl.querySelector('#af-tda-eps');
  const epsValEl = shell.controlsEl.querySelector('[data-val="eps"]');

  const state = {
    preset: 'cavities',
    points: makePresetPoints('cavities'),
    eps: 0.58,
    scanning: false,
    draggingPt: -1,
    draggingEps: false,
    persistence: null,
  };

  let layout = {
    left: { x: 0, y: 0, w: 300, h: 260, cx: 150, cy: 130, scale: 90 },
    right: { x: 310, y: 0, w: 200, h: 260, bx: 330, bw: 165 },
  };
  let rafId = 0;
  let lastTs = 0;
  let disposed = false;

  function recomputePersistence() {
    state.persistence = computeVietorisRipsPersistence(state.points);
  }

  const worldToLeft = (wx, wy) => ({
    x: layout.left.cx + wx * layout.left.scale,
    y: layout.left.cy - wy * layout.left.scale,
  });
  const leftToWorld = (px, py) => ({
    x: clamp((px - layout.left.cx) / layout.left.scale, -1.35, 1.35),
    y: clamp((layout.left.cy - py) / layout.left.scale, -0.95, 0.95),
  });

  function render() {
    if (disposed) return;
    const { ctx, width, height } = setupCanvasContext(shell.canvas);
    const pal = readThemePalette();
    const compact = width < 430;

    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, width, height);

    const splitRatio = compact ? 0.54 : 0.58;
    const leftW = Math.floor(width * splitRatio);
    const rightX = leftW;
    const rightW = width - rightX;

    const scale = Math.min((leftW - 22) / 2.9, (height - 38) / 2.2);
    layout = {
      left: { x: 0, y: 0, w: leftW, h: height, cx: leftW * 0.5, cy: height * 0.53, scale },
      right: {
        x: rightX,
        y: 0,
        w: rightW,
        h: height,
        bx: rightX + (compact ? 24 : 30),
        bw: Math.max(60, rightW - (compact ? 32 : 44)),
      },
    };

    const { edges, triangles, h0Bars, h1Bars } = state.persistence;
    const eps = state.eps;
    const pts = state.points;

    // --- Left Panel: Vietoris-Rips Simplicial Complex ---
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, leftW, height);
    ctx.clip();

    // Subtle background grid
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    for (let gx = -1.5; gx <= 1.5; gx += 0.5) {
      const sx = layout.left.cx + gx * scale;
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx, height);
      ctx.stroke();
    }
    for (let gy = -1; gy <= 1; gy += 0.5) {
      const sy = layout.left.cy - gy * scale;
      ctx.beginPath();
      ctx.moveTo(0, sy);
      ctx.lineTo(leftW, sy);
      ctx.stroke();
    }

    // 1. Semi-transparent eps/2 radius balls around points
    const ballR = (eps * 0.5) * scale;
    if (ballR > 0.5) {
      ctx.fillStyle = pal.isDark ? 'rgba(56, 189, 248, 0.11)' : 'rgba(67, 56, 202, 0.08)';
      ctx.strokeStyle = pal.isDark ? 'rgba(56, 189, 248, 0.24)' : 'rgba(67, 56, 202, 0.19)';
      ctx.lineWidth = 1;
      for (const p of pts) {
        const sp = worldToLeft(p.x, p.y);
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, ballR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    // 2. Filled 2-simplices (triangles with diam <= eps)
    let activeTriCount = 0;
    ctx.fillStyle = pal.isDark ? 'rgba(129, 140, 248, 0.18)' : 'rgba(67, 56, 202, 0.14)';
    for (const tri of triangles) {
      if (tri.d > eps) break;
      activeTriCount++;
      const a = worldToLeft(pts[tri.i].x, pts[tri.i].y);
      const b = worldToLeft(pts[tri.j].x, pts[tri.j].y);
      const c = worldToLeft(pts[tri.k].x, pts[tri.k].y);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(c.x, c.y);
      ctx.closePath();
      ctx.fill();
    }

    // 3. 1-simplices (edges with dist <= eps)
    let activeEdgeCount = 0;
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 1.45;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    for (const e of edges) {
      if (e.d > eps) break;
      activeEdgeCount++;
      const a = worldToLeft(pts[e.i].x, pts[e.i].y);
      const b = worldToLeft(pts[e.j].x, pts[e.j].y);
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;

    // 4. Vertices
    for (let i = 0; i < pts.length; i++) {
      const sp = worldToLeft(pts[i].x, pts[i].y);
      const isDrag = state.draggingPt === i;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, isDrag ? 6 : 4.2, 0, Math.PI * 2);
      ctx.fillStyle = isDrag ? pal.crimson : pal.ink;
      ctx.fill();
      ctx.strokeStyle = pal.bg;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    drawPillLabel(ctx, compact ? `Rips (${pts.length}/${MAX_POINTS})` : `Vietoris-Rips · ${pts.length}/${MAX_POINTS} 点 (点击加点/拖拽)`, 10, 16, {
      bg: pal.bgSubtle,
      border: pal.axis,
      color: pal.ink,
      font: `600 ${compact ? 9.5 : 10.5}px ${FONT_SANS}`,
      align: 'left',
    });
    ctx.restore();

    // Divider line
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(rightX, 0);
    ctx.lineTo(rightX, height);
    ctx.stroke();

    // --- Right Panel: Exact Persistence Barcode ---
    ctx.fillStyle = pal.bgSubtle;
    ctx.fillRect(rightX + 1, 0, rightW - 1, height);

    const bx = layout.right.bx;
    const bw = layout.right.bw;
    const topY = 26;
    const botY = height - 24;
    const midY = topY + Math.floor((botY - topY) * 0.52);

    ctx.fillStyle = pal.ink;
    ctx.font = `600 ${compact ? 10 : 11}px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillText(compact ? '持续同调条形码' : '持续同调条形码 (H₀ / H₁)', bx, topY - 6);

    const epsToX = (val) => bx + clamp(val / EPS_MAX, 0, 1) * bw;

    // Axis ticks for barcode
    const epsTicks = compact ? [0, 0.8, 1.6] : [0, 0.4, 0.8, 1.2, 1.6];
    ctx.font = `500 9px ${FONT_MONO}`;
    for (const tv of epsTicks) {
      const tx = epsToX(tv);
      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(tx, topY);
      ctx.lineTo(tx, botY);
      ctx.stroke();

      ctx.fillStyle = pal.ink2;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(tv.toFixed(1), tx, botY + 4);
    }

    // Section labels H0 / H1
    ctx.font = `700 10px ${FONT_SANS}`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = pal.emerald;
    ctx.fillText('H₀', bx - 5, topY + (midY - topY) * 0.5);
    ctx.fillStyle = pal.crimson;
    ctx.fillText('H₁', bx - 5, midY + (botY - midY) * 0.5);

    // Mid divider between H0 and H1
    ctx.strokeStyle = pal.axis;
    ctx.beginPath();
    ctx.moveTo(bx, midY);
    ctx.lineTo(bx + bw, midY);
    ctx.stroke();

    // Draw H0 bars
    const h0AreaH = midY - topY - 8;
    const h0Show = h0Bars.slice(0, Math.min(h0Bars.length, 16));
    const h0Step = h0AreaH / Math.max(1, h0Show.length);
    for (let i = 0; i < h0Show.length; i++) {
      const bar = h0Show[i];
      const y = topY + 4 + (i + 0.5) * h0Step;
      const x1 = epsToX(bar.birth);
      const x2 = bar.essential ? bx + bw : epsToX(bar.death);
      const alive = bar.birth <= eps && eps < bar.death;
      ctx.strokeStyle = alive ? pal.emerald : pal.ink3;
      ctx.globalAlpha = alive ? 0.95 : 0.4;
      ctx.lineWidth = bar.essential ? 2.8 : Math.min(2.6, Math.max(1.4, h0Step * 0.48));
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x1, y);
      ctx.lineTo(x2, y);
      ctx.stroke();
      if (bar.essential) {
        // Infinity arrow tip
        ctx.beginPath();
        ctx.moveTo(x2 - 4, y - 3);
        ctx.lineTo(x2 + 1, y);
        ctx.lineTo(x2 - 4, y + 3);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;

    // Draw H1 bars
    const h1AreaH = botY - midY - 10;
    const h1Show = h1Bars.slice(0, Math.min(h1Bars.length, 10));
    if (h1Show.length === 0) {
      ctx.fillStyle = pal.ink3;
      ctx.font = `500 10px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('无 1-维环路特征', bx + bw / 2, midY + (botY - midY) * 0.5);
    } else {
      const h1Step = h1AreaH / Math.max(1, h1Show.length);
      for (let i = 0; i < h1Show.length; i++) {
        const bar = h1Show[i];
        const y = midY + 5 + (i + 0.5) * h1Step;
        const x1 = epsToX(bar.birth);
        const x2 = bar.essential ? bx + bw : epsToX(bar.death);
        const alive = bar.birth <= eps && eps < bar.death;
        const longLived = bar.persistence >= 0.22;

        ctx.strokeStyle = longLived ? pal.crimson : pal.amber;
        ctx.globalAlpha = alive ? 1.0 : longLived ? 0.62 : 0.32;
        ctx.lineWidth = longLived ? 3.4 : 1.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x1, y);
        ctx.lineTo(Math.max(x1 + 2, x2), y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    // Vertical epsilon scanline across barcode
    const scanX = epsToX(eps);
    ctx.save();
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 1.8;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(scanX, topY - 2);
    ctx.lineTo(scanX, botY + 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = pal.accent;
    ctx.beginPath();
    ctx.arc(scanX, topY - 2, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Compute exact active Betti numbers at current eps
    let beta0 = 0;
    for (const b of h0Bars) {
      if (b.birth <= eps && eps < b.death) beta0++;
    }
    let beta1 = 0;
    for (const b of h1Bars) {
      if (b.birth <= eps && eps < b.death) beta1++;
    }

    const topLoop = h1Bars[0];
    const loopTxt = topLoop
      ? `[${fmt(topLoop.birth, 2)}, ${Number.isFinite(topLoop.death) ? fmt(topLoop.death, 2) : '∞'}]`
      : '无';

    shell.metricsEl.innerHTML = `
      <span class="af-sb-metric af-sb-metric--accent">ε<strong>${fmt(eps, 2)}</strong></span>
      <span class="af-sb-metric af-sb-metric--emerald">β₀<strong>${beta0}</strong></span>
      <span class="af-sb-metric af-sb-metric--crimson">β₁<strong>${beta1}</strong></span>
      <span class="af-sb-metric">边 / 三角形<strong>${activeEdgeCount} / ${activeTriCount}</strong></span>
      <span class="af-sb-metric af-sb-metric--amber">最长 H₁ 环<strong>${loopTxt}</strong></span>
    `;
  }

  function stepScan(ts) {
    if (disposed || !state.scanning) return;
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    state.eps += dt * 0.28;
    if (state.eps > EPS_MAX) state.eps = 0;
    epsSlider.value = state.eps.toFixed(2);
    epsValEl.textContent = state.eps.toFixed(2);
    render();
    rafId = requestAnimationFrame(stepScan);
  }

  const updateEpsFromBarcode = (px) => {
    const ratio = clamp((px - layout.right.bx) / Math.max(1, layout.right.bw), 0, 1);
    state.eps = ratio * EPS_MAX;
    epsSlider.value = state.eps.toFixed(2);
    epsValEl.textContent = state.eps.toFixed(2);
    render();
  };

  const onPointerDown = (ev) => {
    const pt = getCanvasPoint(shell.canvas, ev);
    if (pt.x >= layout.right.x) {
      state.draggingEps = true;
      state.scanning = false;
      cancelAnimationFrame(rafId);
      scanBtn.textContent = '▶ 自动扫描';
      scanBtn.classList.remove('is-on');
      updateEpsFromBarcode(pt.x);
      return;
    }

    // Left panel: hit test existing points
    let bestIdx = -1;
    let bestDist = 16;
    for (let i = 0; i < state.points.length; i++) {
      const sp = worldToLeft(state.points[i].x, state.points[i].y);
      const d = Math.hypot(pt.x - sp.x, pt.y - sp.y);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }

    if (bestIdx !== -1) {
      state.draggingPt = bestIdx;
      shell.canvas.style.cursor = 'grabbing';
      render();
    } else if (state.points.length < MAX_POINTS) {
      const w = leftToWorld(pt.x, pt.y);
      state.points.push(w);
      state.draggingPt = state.points.length - 1;
      recomputePersistence();
      render();
    }
  };

  const onPointerMove = (ev) => {
    const pt = getCanvasPoint(shell.canvas, ev);
    if (state.draggingPt !== -1) {
      state.points[state.draggingPt] = leftToWorld(pt.x, pt.y);
      recomputePersistence();
      render();
    } else if (state.draggingEps) {
      updateEpsFromBarcode(pt.x);
    }
  };

  const onPointerUp = () => {
    if (state.draggingPt !== -1) {
      state.draggingPt = -1;
      shell.canvas.style.cursor = 'crosshair';
      render();
    }
    state.draggingEps = false;
  };

  shell.canvas.style.cursor = 'crosshair';
  shell.canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);

  presetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.preset = btn.dataset.preset;
      state.points = makePresetPoints(state.preset);
      presetBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
      recomputePersistence();
      render();
    });
  });

  epsSlider.addEventListener('input', () => {
    state.scanning = false;
    cancelAnimationFrame(rafId);
    scanBtn.textContent = '▶ 自动扫描';
    scanBtn.classList.remove('is-on');
    state.eps = parseFloat(epsSlider.value);
    epsValEl.textContent = state.eps.toFixed(2);
    render();
  });

  scanBtn.addEventListener('click', () => {
    state.scanning = !state.scanning;
    scanBtn.textContent = state.scanning ? '⏸ 暂停扫描' : '▶ 自动扫描';
    scanBtn.classList.toggle('is-on', state.scanning);
    cancelAnimationFrame(rafId);
    if (state.scanning) {
      lastTs = 0;
      rafId = requestAnimationFrame(stepScan);
    }
  });

  recomputePersistence();
  const unbindObservers = bindThemeAndResize(containerEl, () => render());
  render();

  return () => {
    disposed = true;
    cancelAnimationFrame(rafId);
    shell.canvas.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('pointercancel', onPointerUp);
    unbindObservers();
  };
}

// ============================================================================
// Lab 4: Convex Polytope Simplex Pivot Walk & Strong Duality Shadow Prices
// ============================================================================

function mountSimplexPolytopeLab(containerEl, hostApi) {
  const isNonConvexCf = () => Boolean(hostApi?.getCfFlags?.()?.['break-convexity']);
  const shell = createLabShell(containerEl, {
    title: '实时仿真 · 凸多面体单纯形跃迁与强对偶影子价格',
    badge: '凸优化 / 线性规划对偶',
    formula: '\\max_{Ax\\le b,\\,x\\ge 0} c^{\\top} x = \\min_{A^{\\top} y \\ge c,\\, y\\ge 0} b^{\\top} y,\\quad \\frac{\\partial z^*}{\\partial b_i} = y_i^*',
    hint: '直接拖拽红色目标梯度向量 c 旋转最优方向，并用滑块调节资源 C₁ 上限 b₁，验证强对偶 cᵀx* = bᵀy* 与影子价格 Δz* ≈ y₁*·Δb₁。',
    stageClass: 'af-sb-stage--lab',
    dragTip: '',
  });

  shell.controlsEl.innerHTML = `
    <div class="af-sb-ctrl">
      <label for="af-lp-b1">资源 C₁ 上限 b₁</label>
      <input id="af-lp-b1" type="range" min="4.0" max="15.0" step="0.1" value="10.0" />
      <span class="af-sb-val" data-val="b1">10.0</span>
    </div>
    <div class="af-sb-presets">
      <button type="button" class="af-sb-btn" data-act="step">单步跃迁</button>
      <button type="button" class="af-sb-btn" data-act="play">▶ 播放动画</button>
      <button type="button" class="af-sb-btn" data-act="reset-c">重置 c=(3,2)</button>
    </div>
  `;

  const b1Slider = shell.controlsEl.querySelector('#af-lp-b1');
  const b1ValEl = shell.controlsEl.querySelector('[data-val="b1"]');
  const stepBtn = shell.controlsEl.querySelector('[data-act="step"]');
  const playBtn = shell.controlsEl.querySelector('[data-act="play"]');
  const resetCBtn = shell.controlsEl.querySelector('[data-act="reset-c"]');

  const state = {
    b1: 10.0,
    c1: 3.0,
    c2: 2.0,
    b1Anchor: 10.0,
    zAnchor: 16.5,
    y1Anchor: 1.0,
    simplexStep: 99, // clamped to path.length - 1
    playing: false,
    playTimer: 0,
    draggingC: false,
    hoveredC: false,
    sol: null,
  };

  let mapper = { x0: 40, y0: 250, xEnd: 420, yTop: 14, scale: 36, maxX: 11.2, maxY: 6.8 };
  let rafId = 0;
  let lastTs = 0;
  let disposed = false;

  function solveCurrent() {
    state.sol = solveLpPolytope(state.b1, state.c1, state.c2);
    state.simplexStep = clamp(state.simplexStep, 0, Math.max(0, state.sol.pathIndices.length - 1));
  }

  function snapshotAnchor() {
    solveCurrent();
    state.b1Anchor = state.b1;
    state.zAnchor = state.sol.zPrimal;
    state.y1Anchor = state.sol.shadowPrices[0];
  }

  const toScreen = (x1, x2) => ({
    x: mapper.x0 + x1 * mapper.scale,
    y: mapper.y0 - x2 * mapper.scale,
  });
  const toWorld = (px, py) => ({
    x1: (px - mapper.x0) / mapper.scale,
    x2: (mapper.y0 - py) / mapper.scale,
  });

  function drawHaloText(ctx, text, x, y, fill, pal, align = 'center', baseline = 'middle') {
    ctx.save();
    ctx.textAlign = align;
    ctx.textBaseline = baseline;
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3.6;
    ctx.strokeStyle = pal.bg;
    ctx.strokeText(text, x, y);
    ctx.fillStyle = fill;
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function drawConstraintLine(ctx, con, isTight, pal, compact) {
    // Intersect a*x1 + d*x2 = b with bounded domain [0, maxX] x [0, maxY]
    const pts = [];
    const maxX = mapper.maxX;
    const maxY = mapper.maxY;
    if (Math.abs(con.d) > 1e-8) {
      const yAt0 = con.b / con.d;
      if (yAt0 >= -1e-4 && yAt0 <= maxY + 1e-4) pts.push([0, clamp(yAt0, 0, maxY)]);
      const yAtMax = (con.b - con.a * maxX) / con.d;
      if (yAtMax >= -1e-4 && yAtMax <= maxY + 1e-4) pts.push([maxX, clamp(yAtMax, 0, maxY)]);
    }
    if (Math.abs(con.a) > 1e-8) {
      const xAt0 = con.b / con.a;
      if (xAt0 >= -1e-4 && xAt0 <= maxX + 1e-4) pts.push([clamp(xAt0, 0, maxX), 0]);
      const xAtMax = (con.b - con.d * maxY) / con.a;
      if (xAtMax >= -1e-4 && xAtMax <= maxX + 1e-4) pts.push([clamp(xAtMax, 0, maxX), maxY]);
    }
    const uniq = [];
    for (const p of pts) {
      if (!uniq.some((u) => Math.hypot(u[0] - p[0], u[1] - p[1]) < 1e-3)) uniq.push(p);
    }
    if (uniq.length < 2) return;

    const pA = toScreen(uniq[0][0], uniq[0][1]);
    const pB = toScreen(uniq[1][0], uniq[1][1]);

    ctx.save();
    const color = con.id === 0 ? pal.amber : isTight ? pal.emerald : pal.ink3;
    ctx.strokeStyle = color;
    ctx.lineWidth = isTight ? 2.4 : 1.3;
    ctx.globalAlpha = isTight ? 0.95 : 0.48;
    if (!isTight) ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(pA.x, pA.y);
    ctx.lineTo(pB.x, pB.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;

    // Place each constraint label on an outer tail clear of polytope vertices
    let lwX, lwY, dxPx = 0, dyPx = 0;
    if (con.id === 0) {
      // C1: 2*x1 + x2 = b1 -> upper tail near y = 6.0 (well above vertices)
      lwY = Math.min(5.9, con.b - 0.6);
      lwX = (con.b - lwY) / 2;
      if (lwX < 0.4) {
        lwX = Math.min(con.b / 2, maxX - 1.2);
        lwY = Math.max(0.5, con.b - 2 * lwX);
      }
      dxPx = 22;
      dyPx = -2;
    } else if (con.id === 1) {
      // C2: x1 + 2*x2 = 11 -> open right tail at x1 = 8.4
      lwX = Math.min(8.4, maxX - 1.2);
      lwY = (11 - lwX) / 2;
      dxPx = 0;
      dyPx = -10;
    } else {
      // C3: x1 + x2 = 6.5 -> lower-right outer tail near x-intercept (6.1, 0.4)
      lwX = 6.05;
      lwY = 0.45;
      dxPx = 24;
      dyPx = -3;
    }
    const lp = toScreen(lwX, lwY);
    const lx = clamp(lp.x + dxPx, mapper.x0 + 24, mapper.xEnd - 24);
    const ly = clamp(lp.y + dyPx, mapper.yTop + 12, mapper.y0 - 12);

    ctx.font = `700 ${compact ? 9.5 : 10.5}px ${FONT_SANS}`;
    drawHaloText(ctx, isTight ? `${con.short}(紧)` : con.short, lx, ly, color, pal, 'center', 'middle');
    ctx.restore();
  }

  function render() {
    if (disposed) return;
    const { ctx, width, height } = setupCanvasContext(shell.canvas);
    const pal = readThemePalette();
    const compact = width < 440;

    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, width, height);

    const cardW = compact ? 0 : Math.min(240, Math.max(176, Math.floor(width * 0.28)));
    const leftAvailW = width - cardW - (compact ? 22 : 44);
    const plotH = height - 42;
    const maxX = 11.2;
    const maxY = 6.8;
    const scale = Math.min(leftAvailW / maxX, plotH / maxY);
    const plotPixelW = maxX * scale;
    const plotPixelH = maxY * scale;
    const leftBase = compact ? 26 : 36;
    const x0 = leftBase + Math.max(0, Math.floor((leftAvailW - plotPixelW) * 0.48));
    const y0 = height - 24;
    mapper = {
      x0,
      y0,
      xEnd: x0 + plotPixelW,
      yTop: y0 - plotPixelH,
      scale,
      maxX,
      maxY,
    };

    const sol = state.sol;
    const { constraints, vertices, pathIndices, optVert, shadowPrices, activeBasis } = sol;

    // Grid inside bounded domain [0, 11.2] x [0, 6.8]
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    for (let gx = 0; gx <= Math.floor(maxX); gx++) {
      const sx = mapper.x0 + gx * scale;
      ctx.beginPath();
      ctx.moveTo(sx, mapper.yTop);
      ctx.lineTo(sx, mapper.y0);
      ctx.stroke();
    }
    for (let gy = 0; gy <= Math.floor(maxY); gy++) {
      const sy = mapper.y0 - gy * scale;
      ctx.beginPath();
      ctx.moveTo(mapper.x0, sy);
      ctx.lineTo(mapper.xEnd, sy);
      ctx.stroke();
    }

    // Axes + ticks
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(mapper.x0, mapper.y0);
    ctx.lineTo(mapper.xEnd, mapper.y0);
    ctx.moveTo(mapper.x0, mapper.y0);
    ctx.lineTo(mapper.x0, mapper.yTop);
    ctx.stroke();

    ctx.fillStyle = pal.ink2;
    ctx.font = `500 9.5px ${FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (let gx = 0; gx <= Math.floor(maxX); gx += 2) {
      ctx.fillText(String(gx), mapper.x0 + gx * scale, mapper.y0 + 4);
    }
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let gy = 0; gy <= Math.floor(maxY); gy += 2) {
      ctx.fillText(String(gy), mapper.x0 - 6, mapper.y0 - gy * scale);
    }

    // Feasible convex polytope fill
    if (vertices.length >= 3) {
      ctx.save();
      ctx.beginPath();
      vertices.forEach((v, i) => {
        const sp = toScreen(v.x1, v.x2);
        if (i === 0) ctx.moveTo(sp.x, sp.y);
        else ctx.lineTo(sp.x, sp.y);
      });
      ctx.closePath();
      ctx.fillStyle = pal.accentSoft;
      ctx.fill();
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }

    // Parallel objective contour lines c^T x = z clipped to bounded plot box
    const cNorm = Math.hypot(state.c1, state.c2);
    if (cNorm > 1e-4) {
      const tx = -state.c2 / cNorm;
      const ty = state.c1 / cNorm;
      const curStepVert = vertices[pathIndices[state.simplexStep]] || optVert;
      const zCur = state.c1 * curStepVert.x1 + state.c2 * curStepVert.x2;

      ctx.save();
      ctx.beginPath();
      ctx.rect(mapper.x0, mapper.yTop, mapper.xEnd - mapper.x0, mapper.y0 - mapper.yTop);
      ctx.clip();

      const levels = [0.35, 0.7, 1.0];
      for (const frac of levels) {
        const zVal = zCur * frac;
        if (Math.abs(zVal) < 1e-4 && frac < 1) continue;
        const px = (zVal / (cNorm * cNorm)) * state.c1;
        const py = (zVal / (cNorm * cNorm)) * state.c2;
        const p1 = toScreen(px - tx * 16, py - ty * 16);
        const p2 = toScreen(px + tx * 16, py + ty * 16);
        const isOptLine = frac === 1.0;
        ctx.strokeStyle = isOptLine ? pal.crimson : pal.ink3;
        ctx.lineWidth = isOptLine ? 1.8 : 1;
        ctx.globalAlpha = isOptLine ? 0.85 : 0.35;
        ctx.setLineDash(isOptLine ? [6, 4] : [3, 4]);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Resource constraint lines C1, C2, C3
    for (let i = 0; i < 3; i++) {
      const isTight = activeBasis.includes(i);
      drawConstraintLine(ctx, constraints[i], isTight, pal, compact);
    }

    // Simplex walk edges & arrows up to state.simplexStep
    for (let k = 0; k < state.simplexStep && k < pathIndices.length - 1; k++) {
      const vA = vertices[pathIndices[k]];
      const vB = vertices[pathIndices[k + 1]];
      const pA = toScreen(vA.x1, vA.x2);
      const pB = toScreen(vB.x1, vB.x2);
      drawArrow(ctx, pA.x, pA.y, pB.x, pB.y, pal.emerald, 3.0, 10, false);
    }

    // Draw all polytope vertices + cleanly offset haloed labels
    const centX = vertices.reduce((s, v) => s + v.x1, 0) / Math.max(1, vertices.length);
    const centY = vertices.reduce((s, v) => s + v.x2, 0) / Math.max(1, vertices.length);
    const curVertIdx = pathIndices[state.simplexStep];

    vertices.forEach((v, i) => {
      const sp = toScreen(v.x1, v.x2);
      const isOrigin = v.x1 < 1e-4 && v.x2 < 1e-4;
      const isCur = i === curVertIdx;
      const isOpt = i === sol.optIdx && state.simplexStep === pathIndices.length - 1;
      const visited = pathIndices.slice(0, state.simplexStep + 1).includes(i);

      ctx.save();
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, isCur ? 6.5 : 4.2, 0, Math.PI * 2);
      ctx.fillStyle = isOpt ? pal.crimson : isCur ? pal.emerald : visited ? pal.accent : pal.bg;
      ctx.fill();
      ctx.strokeStyle = isOpt ? pal.crimson : pal.accent;
      ctx.lineWidth = isCur ? 2.4 : 1.7;
      ctx.stroke();

      // Skip origin label unless origin is active/optimal (axes already mark 0)
      if ((!isOrigin || isCur || isOpt) && (!compact || isCur || isOpt)) {
        let tx = sp.x;
        let ty = sp.y;
        let align = 'center';
        if (isOrigin) {
          tx = sp.x + 8;
          ty = sp.y - 12;
          align = 'left';
        } else if (v.x1 < 1e-4) {
          tx = sp.x + 8;
          ty = sp.y - 5;
          align = 'left';
        } else if (v.x2 < 1e-4) {
          tx = sp.x;
          ty = sp.y - 14;
          align = 'center';
        } else {
          const dx = v.x1 - centX;
          const dy = v.x2 - centY;
          const d = Math.hypot(dx, dy) || 1;
          tx = sp.x + (dx / d) * 14 + (dx >= 0 ? 6 : -6);
          ty = sp.y - (dy / d) * 14;
          align = dx >= 0 ? 'left' : 'right';
        }
        tx = clamp(tx, mapper.x0 + 6, mapper.xEnd - 6);
        ty = clamp(ty, mapper.yTop + 12, mapper.y0 - 10);
        ctx.font = `${isCur || isOpt ? 700 : 500} 9.5px ${FONT_MONO}`;
        drawHaloText(ctx, `(${fmt(v.x1, 1)},${fmt(v.x2, 1)})`, tx, ty, isOpt ? pal.crimson : pal.ink, pal, align, 'middle');
      }
      ctx.restore();
    });

    // Draggable Objective Gradient Vector c = (c1, c2) rooted at origin
    const pOrigin = toScreen(0, 0);
    const pC = toScreen(state.c1, state.c2);
    drawArrow(ctx, pOrigin.x, pOrigin.y, pC.x, pC.y, pal.crimson, 2.5, 9, false);

    ctx.save();
    ctx.beginPath();
    ctx.arc(pC.x, pC.y, state.draggingC || state.hoveredC ? 9.5 : 7.5, 0, Math.PI * 2);
    ctx.fillStyle = pal.bg;
    ctx.fill();
    ctx.strokeStyle = pal.crimson;
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(pC.x, pC.y, 3, 0, Math.PI * 2);
    ctx.fillStyle = pal.crimson;
    ctx.fill();

    ctx.font = `700 10.5px ${FONT_SANS}`;
    const cLabelX = clamp(pC.x, mapper.x0 + 36, mapper.xEnd - 44);
    const cLabelY = clamp(pC.y + 18, mapper.yTop + 14, mapper.y0 - 12);
    drawHaloText(ctx, `c=(${fmt(state.c1, 1)},${fmt(state.c2, 1)})`, cLabelX, cLabelY, pal.crimson, pal, 'center', 'middle');
    ctx.restore();

    // Simplex step pill top-left
    drawPillLabel(
      ctx,
      compact
        ? `跃迁: ${state.simplexStep}/${Math.max(0, pathIndices.length - 1)}`
        : `单纯形跃迁: 步 ${state.simplexStep}/${Math.max(0, pathIndices.length - 1)} · 拖拽梯度 c`,
      mapper.x0 + 4,
      16,
      {
        bg: pal.bgSubtle,
        border: pal.axis,
        color: pal.ink,
        font: `600 ${compact ? 9.5 : 10.5}px ${FONT_SANS}`,
        align: 'left',
      }
    );

    // Desktop right-side Shadow Price & Strong Duality Card
    if (!compact && cardW >= 130) {
      const cx0 = width - cardW - 8;
      const cy0 = 12;
      const ch = height - 24;
      ctx.save();
      ctx.fillStyle = pal.bgSubtle;
      ctx.strokeStyle = pal.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(cx0, cy0, cardW, ch, 10);
      else ctx.rect(cx0, cy0, cardW, ch);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = pal.ink;
      ctx.font = `700 11px ${FONT_SANS}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('对偶影子价格 y*', cx0 + 10, cy0 + 10);

      const maxYVal = Math.max(2.0, ...shadowPrices);
      const labels = ['y₁* (C₁ 算力)', 'y₂* (C₂ 带宽)', 'y₃* (C₃ 功耗)'];
      const colors = [pal.amber, pal.emerald, pal.accent];

      for (let i = 0; i < 3; i++) {
        const rowY = cy0 + 34 + i * 44;
        const tight = activeBasis.includes(i);
        ctx.fillStyle = tight ? pal.ink : pal.ink3;
        ctx.font = `600 10px ${FONT_SANS}`;
        ctx.textAlign = 'left';
        ctx.fillText(labels[i], cx0 + 10, rowY);

        ctx.font = `700 10.5px ${FONT_MONO}`;
        ctx.textAlign = 'right';
        ctx.fillStyle = tight ? colors[i] : pal.ink3;
        ctx.fillText(fmt(shadowPrices[i], 2), cx0 + cardW - 10, rowY);

        const barW = cardW - 20;
        ctx.fillStyle = pal.grid;
        ctx.fillRect(cx0 + 10, rowY + 16, barW, 7);
        const fillW = (shadowPrices[i] / maxYVal) * barW;
        ctx.fillStyle = tight ? colors[i] : pal.ink3;
        ctx.fillRect(cx0 + 10, rowY + 16, fillW, 7);

        ctx.font = `500 9px ${FONT_SANS}`;
        ctx.textAlign = 'left';
        ctx.fillStyle = tight ? pal.emerald : pal.ink3;
        ctx.fillText(tight ? '● 紧约束激活' : '○ 松弛 (y*=0)', cx0 + 10, rowY + 27);
      }

      // Strong duality summary inside card
      const sumY = cy0 + ch - 52;
      ctx.strokeStyle = pal.grid;
      ctx.beginPath();
      ctx.moveTo(cx0 + 10, sumY - 6);
      ctx.lineTo(cx0 + cardW - 10, sumY - 6);
      ctx.stroke();

      ctx.font = `600 10px ${FONT_SANS}`;
      ctx.fillStyle = pal.ink2;
      ctx.textAlign = 'left';
      ctx.fillText('强对偶验证', cx0 + 10, sumY);
      ctx.font = `700 10.5px ${FONT_MONO}`;
      ctx.fillStyle = pal.emerald;
      ctx.fillText(`cᵀx* = ${fmt(sol.zPrimal, 2)}`, cx0 + 10, sumY + 16);
      ctx.fillStyle = pal.accent;
      ctx.fillText(`bᵀy* = ${fmt(sol.zDual, 2)}`, cx0 + 10, sumY + 31);
      ctx.restore();
    }

    // Sensitivity comparison against anchor
    const cfNonConvex = isNonConvexCf();
    if (cfNonConvex) {
      // Draw a carved non-convex circular indentation into the feasible polytope and highlight local trap vs global optimum
      const holeWorld = { x1: Math.min(optVert.x1 * 0.65, 2.2), x2: Math.min(optVert.x2 * 0.72 + 1.1, 3.6) };
      const holePx = toScreen(holeWorld.x1, holeWorld.x2);
      const holeR = 1.25 * mapper.scale;
      ctx.save();
      ctx.beginPath();
      ctx.arc(holePx.x, holePx.y, holeR, 0, Math.PI * 2);
      ctx.fillStyle = pal.bg;
      ctx.fill();
      ctx.strokeStyle = pal.crimson;
      ctx.lineWidth = 2.0;
      ctx.setLineDash([5, 3]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Show a false local optimum trap along the non-convex notch boundary
      const trapWorld = { x1: Math.max(0.4, holeWorld.x1 - 1.1), x2: Math.max(0.4, holeWorld.x2 + 0.6) };
      const trapPx = toScreen(trapWorld.x1, trapWorld.x2);
      const zTrap = state.c1 * trapWorld.x1 + state.c2 * trapWorld.x2;
      const dualGap = Math.max(0.5, Math.abs(sol.zPrimal - zTrap));

      ctx.fillStyle = pal.crimson;
      ctx.beginPath();
      ctx.arc(trapPx.x, trapPx.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = pal.bg;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.font = `700 10px ${FONT_SANS}`;
      drawHaloText(ctx, `局部陷阱 x_loc (z=${fmt(zTrap, 1)})`, trapPx.x + 8, trapPx.y - 12, pal.crimson, pal, 'left', 'middle');
      drawHaloText(ctx, '非凸凹陷 (违反凸集)', holePx.x, holePx.y, pal.crimson, pal, 'center', 'middle');

      // Banner at top of plot
      ctx.fillStyle = pal.crimsonSoft;
      ctx.strokeStyle = pal.crimson;
      ctx.lineWidth = 1.2;
      const bw = Math.min(mapper.xEnd - mapper.x0 - 8, 360);
      ctx.fillRect(mapper.x0 + 4, mapper.yTop + 4, bw, 22);
      ctx.strokeRect(mapper.x0 + 4, mapper.yTop + 4, bw, 22);
      ctx.fillStyle = pal.crimson;
      ctx.font = `700 10px ${FONT_SANS}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`⚠ 凸性破坏：局部/全局最优分裂，出现对偶间隙 Δ=${fmt(dualGap, 2)}`, mapper.x0 + 10, mapper.yTop + 15);
      ctx.restore();

      shell.metricsEl.innerHTML = `
        <span class="af-sb-metric af-sb-metric--crimson">⚠ 非凸陷阱 z_local<strong>${fmt(zTrap, 2)}</strong></span>
        <span class="af-sb-metric af-sb-metric--emerald">真实全局 z_global<strong>${fmt(sol.zPrimal, 2)}</strong></span>
        <span class="af-sb-metric af-sb-metric--crimson">强对偶间隙<strong>Δ = ${fmt(dualGap, 2)} (强对偶崩塌)</strong></span>
        <span class="af-sb-metric af-sb-metric--amber">KKT / 单纯形<strong>卡死局部极值</strong></span>
      `;
      return;
    }

    const dB1 = state.b1 - state.b1Anchor;
    const dZActual = sol.zPrimal - state.zAnchor;
    const dZPred = state.y1Anchor * dB1;
    const sensTxt =
      Math.abs(dB1) < 1e-4
        ? `y₁*=${fmt(shadowPrices[0], 2)} (拖动 b₁ 验证)`
        : `Δz*=${dZActual >= 0 ? '+' : ''}${fmt(dZActual, 2)} ≈ y₁*Δb₁=${dZPred >= 0 ? '+' : ''}${fmt(dZPred, 2)}`;

    shell.metricsEl.innerHTML = `
      <span class="af-sb-metric af-sb-metric--crimson">x*<strong>(${fmt(optVert.x1, 2)}, ${fmt(optVert.x2, 2)})</strong></span>
      <span class="af-sb-metric af-sb-metric--emerald">cᵀx* = bᵀy*<strong>${fmt(sol.zPrimal, 2)} = ${fmt(sol.zDual, 2)}</strong></span>
      <span class="af-sb-metric af-sb-metric--amber">影子价格 y*<strong>(${fmt(shadowPrices[0], 2)}, ${fmt(shadowPrices[1], 2)}, ${fmt(shadowPrices[2], 2)})</strong></span>
      <span class="af-sb-metric af-sb-metric--accent">边际印证<strong>${sensTxt}</strong></span>
    `;
  }

  function stepAnim(ts) {
    if (disposed || !state.playing) return;
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.1, (ts - lastTs) / 1000);
    lastTs = ts;
    state.playTimer += dt;
    if (state.playTimer >= 0.72) {
      state.playTimer = 0;
      const maxStep = Math.max(0, state.sol.pathIndices.length - 1);
      if (state.simplexStep < maxStep) {
        state.simplexStep++;
        render();
      } else {
        state.playing = false;
        playBtn.textContent = '▶ 播放动画';
        playBtn.classList.remove('is-on');
        return;
      }
    }
    rafId = requestAnimationFrame(stepAnim);
  }

  const hitTestC = (px, py) => {
    const pC = toScreen(state.c1, state.c2);
    return Math.hypot(px - pC.x, py - pC.y) <= 22;
  };

  const onPointerDown = (ev) => {
    const pt = getCanvasPoint(shell.canvas, ev);
    if (hitTestC(pt.x, pt.y)) {
      state.draggingC = true;
      shell.canvas.style.cursor = 'grabbing';
      render();
    }
  };

  const onPointerMove = (ev) => {
    const pt = getCanvasPoint(shell.canvas, ev);
    if (state.draggingC) {
      const w = toWorld(pt.x, pt.y);
      state.c1 = clamp(w.x1, -1.5, 6.2);
      state.c2 = clamp(w.x2, -1.2, 5.8);
      if (Math.hypot(state.c1, state.c2) < 0.35) {
        state.c1 = 0.4;
        state.c2 = 0.2;
      }
      state.simplexStep = 99;
      snapshotAnchor();
      render();
    } else {
      const over = hitTestC(pt.x, pt.y);
      if (over !== state.hoveredC) {
        state.hoveredC = over;
        shell.canvas.style.cursor = over ? 'grab' : 'default';
        render();
      }
    }
  };

  const onPointerUp = () => {
    if (state.draggingC) {
      state.draggingC = false;
      shell.canvas.style.cursor = state.hoveredC ? 'grab' : 'default';
      render();
    }
  };

  shell.canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);

  b1Slider.addEventListener('pointerdown', () => snapshotAnchor());
  b1Slider.addEventListener('input', () => {
    state.b1 = parseFloat(b1Slider.value);
    b1ValEl.textContent = state.b1.toFixed(1);
    state.simplexStep = 99;
    solveCurrent();
    render();
  });

  stepBtn.addEventListener('click', () => {
    state.playing = false;
    cancelAnimationFrame(rafId);
    playBtn.textContent = '▶ 播放动画';
    playBtn.classList.remove('is-on');
    const maxStep = Math.max(0, state.sol.pathIndices.length - 1);
    state.simplexStep = state.simplexStep >= maxStep ? 0 : state.simplexStep + 1;
    render();
  });

  playBtn.addEventListener('click', () => {
    if (state.playing) {
      state.playing = false;
      cancelAnimationFrame(rafId);
      playBtn.textContent = '▶ 播放动画';
      playBtn.classList.remove('is-on');
    } else {
      state.simplexStep = 0;
      state.playing = true;
      state.playTimer = 0;
      lastTs = 0;
      playBtn.textContent = '⏸ 暂停';
      playBtn.classList.add('is-on');
      render();
      rafId = requestAnimationFrame(stepAnim);
    }
  });

  resetCBtn.addEventListener('click', () => {
    state.c1 = 3.0;
    state.c2 = 2.0;
    state.b1 = 10.0;
    b1Slider.value = '10.0';
    b1ValEl.textContent = '10.0';
    state.simplexStep = 99;
    snapshotAnchor();
    render();
  });

  snapshotAnchor();
  const unbindCf = hostApi?.onCfChange?.(() => {
    render();
  });
  const unbindObservers = bindThemeAndResize(containerEl, () => render());
  render();

  return () => {
    disposed = true;
    cancelAnimationFrame(rafId);
    shell.canvas.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('pointercancel', onPointerUp);
    if (typeof unbindCf === 'function') unbindCf();
    unbindObservers();
  };
}

export const TOPIC_LABS = {
  svd_geometry: {
    title: '实时仿真 · SVD 奇异值几何分解与 LoRA 低秩逼近',
    badge: '线性代数 / LoRA 低秩',
    mount: mountSvdGeometryLab,
  },
  chaos_lorenz: {
    title: '实时仿真 · 洛伦兹蝴蝶吸引子与 Logistic 倍周期分岔',
    badge: '非线性动力 / 混沌分岔',
    mount: mountChaosLorenzLab,
  },
  tda_rips: {
    title: '实时仿真 · Vietoris-Rips 单纯复形滤流与持续同调条形码',
    badge: '代数拓扑 / TDA 持续同调',
    mount: mountTdaRipsLab,
  },
  simplex_polytope: {
    title: '实时仿真 · 凸多面体单纯形跃迁与强对偶影子价格',
    badge: '凸优化 / 线性规划对偶',
    mount: mountSimplexPolytopeLab,
  },
};
