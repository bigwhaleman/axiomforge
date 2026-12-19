// 数理经纬 · AxiomForge V3.0 — Measure Theory, Geometry & Nonlinear Dynamics Labs
// Five Dual-Mode Pure-Math Interactive Simulations (Zero External Dependencies):
//   1. measure_lebesgue:   Riemann vs Lebesgue Integration / Cantor Ternary Set & L^p Unit Balls
//   2. projective_voronoi: Projective Homography, Vanishing Points & Cross-Ratio / Interactive Voronoi-Delaunay Dual
//   3. symplectic_phase:   Störmer-Verlet vs Explicit Euler (Liouville Area & Kepler) / Fiber Bundle Holonomy on S^2
//   4. laplace_z_control:  s-Plane Pole Placement & Time Response / z-Plane Unit Circle & Digital Filter Spectrum
//   5. nonlinear_pde:      Burgers Shock Characteristics & KdV Two-Soliton Collision / 2D Gray-Scott Turing Patterns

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
const LOCAL_STYLE_ID = 'axiomforge-v3-geomdyn-styles';

function clamp(v, lo, hi) {
  if (!Number.isFinite(v)) return lo;
  return v < lo ? lo : v > hi ? hi : v;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function ensureLocalStyles() {
  if (typeof document === 'undefined' || document.getElementById(LOCAL_STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = LOCAL_STYLE_ID;
  style.textContent = `
    .af-gd-stage {
      height: 336px;
    }
    .af-gd-ctrl-label {
      font-size: 11.5px;
      font-weight: 600;
      color: var(--v10-ink-2, #5A5A66);
      white-space: nowrap;
      margin-right: 2px;
    }
    @media (max-width: 560px) {
      .af-gd-stage {
        height: 468px;
      }
      .af-gd-stage--single {
        height: 320px;
      }
    }
  `;
  document.head.appendChild(style);
}

// ============================================================================
// THEME-AWARE COLOR & CANVAS DRAWING HELPERS
// ============================================================================

function parseColorToRgb(colorStr) {
  if (!colorStr || typeof colorStr !== 'string') return [100, 116, 139];
  const s = colorStr.trim();
  if (s.startsWith('#')) {
    const hex = s.slice(1);
    if (hex.length === 3) {
      return [
        parseInt(hex[0] + hex[0], 16),
        parseInt(hex[1] + hex[1], 16),
        parseInt(hex[2] + hex[2], 16),
      ];
    }
    if (hex.length >= 6) {
      return [
        parseInt(hex.slice(0, 2), 16),
        parseInt(hex.slice(2, 4), 16),
        parseInt(hex.slice(4, 6), 16),
      ];
    }
  }
  const m = s.match(/rgba?\(\s*([\d.]+)\s*[,\s]\s*([\d.]+)\s*[,\s]\s*([\d.]+)/i);
  if (m) {
    return [Number(m[1]), Number(m[2]), Number(m[3])];
  }
  return [100, 116, 139];
}

function withAlpha(colorStr, alpha) {
  const [r, g, b] = parseColorToRgb(colorStr);
  return `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${clamp(alpha, 0, 1).toFixed(3)})`;
}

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

function drawPillTag(ctx, cx, cy, text, bg, border, fg, font = `600 10.5px ${FONT_SANS}`) {
  ctx.save();
  ctx.font = font;
  const tw = ctx.measureText(text).width;
  const pw = tw + 12;
  const ph = 18;
  drawRoundedRect(ctx, cx - pw * 0.5, cy - ph * 0.5, pw, ph, 6);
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

function drawPanelDivider(ctx, x1, y1, x2, y2, pal) {
  ctx.save();
  ctx.strokeStyle = pal.axis;
  ctx.lineWidth = 1;
  ctx.setLineDash([3, 3]);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

function getCanvasPointerPos(canvas, e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: e.clientX - rect.left,
    y: e.clientY - rect.top,
  };
}

// ============================================================================
// PURE MATH CORE 1: MEASURE THEORY, CANTOR SET & L^p GEOMETRY
// ============================================================================

export function evalMeasureFunction(kind, x) {
  if (kind === 'step') {
    if (x < 0.35) return 0.24;
    if (x < 0.72) return 0.84;
    return 0.48;
  }
  if (kind === 'dirichlet') {
    // Symbolic indicator of rational numbers Q cap [0,1] (for display sampling)
    const denom = 12;
    const nearest = Math.round(x * denom) / denom;
    return Math.abs(x - nearest) < 1e-9 ? 1 : 0;
  }
  // Default 'smooth': exact integral on [0,1] is 0.50
  return 0.5 + 0.34 * Math.sin(TWO_PI * x) - 0.12 * Math.cos(4 * Math.PI * x);
}

/**
 * Compares Riemann vertical domain partitioning against Lebesgue horizontal range partitioning.
 * Supports kind in {'smooth', 'step', 'dirichlet'}.
 */
export function computeLebesgueVsRiemann(kind = 'smooth', N = 12) {
  const n = Math.max(2, Math.min(64, Math.round(N)));

  if (kind === 'dirichlet') {
    return {
      kind,
      N: n,
      riemannUpper: 1,
      riemannLower: 0,
      riemannMid: 0.5,
      lebesgueSum: 0,
      exactIntegral: 0,
      gap: 1,
      riemannIntegrable: false,
      verticalBars: Array.from({ length: n }, (_, i) => ({
        x0: i / n,
        x1: (i + 1) / n,
        lower: 0,
        upper: 1,
        mid: 0.5,
      })),
      levelSets: [
        { y0: 0, y1: 1 / n, yMid: 0, measure: 1, label: 'E₀ = [0,1]\\ℚ' },
        { y0: 1 - 1 / n, y1: 1, yMid: 1, measure: 0, label: 'E₁ = ℚ∩[0,1]' },
      ],
    };
  }

  const exactIntegral =
    kind === 'step'
      ? 0.24 * 0.35 + 0.84 * 0.37 + 0.48 * 0.28 // 0.5292
      : 0.5;

  // Vertical Riemann Darboux sums
  const dx = 1 / n;
  const verticalBars = [];
  let riemannUpper = 0;
  let riemannLower = 0;
  let riemannMid = 0;
  const subSamples = 24;

  for (let i = 0; i < n; i++) {
    const x0 = i * dx;
    const x1 = (i + 1) * dx;
    let lo = Infinity;
    let hi = -Infinity;
    for (let s = 0; s <= subSamples; s++) {
      const xs = x0 + (s / subSamples) * dx;
      const val = evalMeasureFunction(kind, xs);
      if (val < lo) lo = val;
      if (val > hi) hi = val;
    }
    const mid = evalMeasureFunction(kind, 0.5 * (x0 + x1));
    riemannUpper += hi * dx;
    riemannLower += lo * dx;
    riemannMid += mid * dx;
    verticalBars.push({ x0, x1, lower: lo, upper: hi, mid });
  }

  // Horizontal Lebesgue range partitioning on [0, 1]
  const dy = 1 / n;
  const fineM = 2000;
  const counts = new Uint32Array(n);
  for (let m = 0; m < fineM; m++) {
    const x = (m + 0.5) / fineM;
    const y = evalMeasureFunction(kind, x);
    const bin = Math.min(n - 1, Math.max(0, Math.floor(y / dy)));
    counts[bin] += 1;
  }

  let lebesgueSum = 0;
  const levelSets = [];
  for (let k = 0; k < n; k++) {
    const y0 = k * dy;
    const y1 = (k + 1) * dy;
    const yMid = (k + 0.5) * dy;
    const measure = counts[k] / fineM;
    lebesgueSum += yMid * measure;
    levelSets.push({ y0, y1, yMid, measure });
  }

  return {
    kind,
    N: n,
    riemannUpper,
    riemannLower,
    riemannMid,
    lebesgueSum,
    exactIntegral,
    gap: riemannUpper - riemannLower,
    riemannIntegrable: true,
    verticalBars,
    levelSets,
  };
}

/**
 * Computes exact Cantor ternary set iteration C_n measure, interval count,
 * Hausdorff dimension log(2)/log(3), and explicit intervals for n <= 8.
 */
export function computeCantorMeasure(n) {
  const iter = Math.max(0, Math.round(n));
  const intervalCount = Math.pow(2, iter);
  const intervalLength = Math.pow(3, -iter);
  const remainingMeasure = Math.pow(2 / 3, iter);
  const removedMeasure = 1 - remainingMeasure;
  const hausdorffDim = Math.LN2 / Math.log(3);

  let intervals = [[0, 1]];
  if (iter <= 8) {
    for (let k = 0; k < iter; k++) {
      const next = [];
      for (let i = 0; i < intervals.length; i++) {
        const [a, b] = intervals[i];
        const third = (b - a) / 3;
        next.push([a, a + third], [b - third, b]);
      }
      intervals = next;
    }
  } else {
    intervals = [];
  }

  return {
    n: iter,
    intervalCount,
    intervalLength,
    remainingMeasure,
    removedMeasure,
    hausdorffDim,
    intervals,
  };
}

/**
 * Computes the 2D L^p (quasi-)norm (|x|^p + |y|^p)^(1/p).
 */
export function computeLpNorm(x, y, p) {
  const ax = Math.abs(x);
  const ay = Math.abs(y);
  if (!Number.isFinite(p) || p > 1e6) return Math.max(ax, ay);
  if (p <= 0) return NaN;
  return Math.pow(Math.pow(ax, p) + Math.pow(ay, p), 1 / p);
}

/**
 * Samples the boundary of the 2D L^p unit ball { |x|^p + |y|^p = 1 } and its area.
 */
export function sampleLpUnitBall(p, numPoints = 160) {
  const pp = clamp(p, 0.2, 50);
  const pts = [];
  let area = 0;
  for (let i = 0; i <= numPoints; i++) {
    const theta = (i / numPoints) * TWO_PI;
    const c = Math.cos(theta);
    const s = Math.sin(theta);
    const denom = Math.pow(Math.abs(c), pp) + Math.pow(Math.abs(s), pp);
    const r = Math.pow(denom, -1 / pp);
    pts.push({ x: r * c, y: r * s });
  }
  for (let i = 0; i < numPoints; i++) {
    area += pts[i].x * pts[i + 1].y - pts[i + 1].x * pts[i].y;
  }
  area = 0.5 * Math.abs(area);
  return {
    p: pp,
    isConvex: pp >= 1 - 1e-9,
    area,
    points: pts,
  };
}

// ============================================================================
// PURE MATH CORE 2: PROJECTIVE HOMOGRAPHY, CROSS-RATIO, DELAUNAY & VORONOI
// ============================================================================

/**
 * Builds an invertible 3x3 perspective homography matrix H mapping ground plane (u,v,1)
 * to image plane (X/W, Y/W) with tilt (pitch), yaw, and focal scale.
 */
export function buildPerspectiveHomography(tiltRad = 0.88, yawRad = 0.55, focal = 1.15) {
  const ct = Math.cos(tiltRad);
  const st = Math.sin(tiltRad);
  const cp = Math.cos(yawRad);
  const sp = Math.sin(yawRad);
  const d = 2.65;
  const yOff = -0.14 * focal;
  // Row-major 3x3 matrix
  return [
    focal * cp,
    -focal * sp,
    0,
    focal * sp * ct,
    focal * cp * ct,
    yOff,
    sp * st,
    cp * st,
    d,
  ];
}

/**
 * Applies a 3x3 homography H to point (x, y) (or homogeneous point at infinity if w=0).
 */
export function applyHomography(H, x, y, w = 1) {
  const X = H[0] * x + H[1] * y + H[2] * w;
  const Y = H[3] * x + H[4] * y + H[5] * w;
  const W = H[6] * x + H[7] * y + H[8] * w;
  const safeW = Math.abs(W) < 1e-12 ? (W >= 0 ? 1e-12 : -1e-12) : W;
  return { x: X / safeW, y: Y / safeW, w: W };
}

/**
 * Computes the projective cross-ratio (A, B; C, D) = ((C-A)(D-B)) / ((C-B)(D-A))
 * for four collinear 2D points (or 1D scalars). Strictly invariant under all homographies.
 */
export function computeCrossRatio(A, B, C, D) {
  if (typeof A === 'number') {
    const num = (C - A) * (D - B);
    const den = (C - B) * (D - A);
    return Math.abs(den) < 1e-15 ? Infinity : num / den;
  }
  // Choose a non-degenerate direction vector along the line
  let dx = B.x - A.x;
  let dy = B.y - A.y;
  let len = Math.hypot(dx, dy);
  if (len < 1e-12) {
    dx = D.x - A.x;
    dy = D.y - A.y;
    len = Math.hypot(dx, dy) || 1;
  }
  const ux = dx / len;
  const uy = dy / len;
  const proj = (P) => (P.x - A.x) * ux + (P.y - A.y) * uy;
  const tA = 0;
  const tB = proj(B);
  const tC = proj(C);
  const tD = proj(D);
  const num = (tC - tA) * (tD - tB);
  const den = (tC - tB) * (tD - tA);
  return Math.abs(den) < 1e-15 ? Infinity : num / den;
}

function triangleCircumcircle(a, b, c) {
  const ax = a.x;
  const ay = a.y;
  const bx = b.x;
  const by = b.y;
  const cx = c.x;
  const cy = c.y;
  const d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
  if (Math.abs(d) < 1e-12) return null;
  const a2 = ax * ax + ay * ay;
  const b2 = bx * bx + by * by;
  const c2 = cx * cx + cy * cy;
  const ux = (a2 * (by - cy) + b2 * (cy - ay) + c2 * (ay - by)) / d;
  const uy = (a2 * (cx - bx) + b2 * (ax - cx) + c2 * (bx - ax)) / d;
  const r2 = (ax - ux) * (ax - ux) + (ay - uy) * (ay - uy);
  return { cx: ux, cy: uy, r2, r: Math.sqrt(r2) };
}

/**
 * Exact Bowyer-Watson Delaunay triangulation of 2D sites.
 * Returns triangles (vertex index triples), unique edges, and circumcircles.
 */
export function computeDelaunayTriangulation(points) {
  const n = points.length;
  if (n < 3) {
    const edges = n === 2 ? [[0, 1]] : [];
    return { triangles: [], edges, circumcircles: [] };
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < n; i++) {
    if (points[i].x < minX) minX = points[i].x;
    if (points[i].y < minY) minY = points[i].y;
    if (points[i].x > maxX) maxX = points[i].x;
    if (points[i].y > maxY) maxY = points[i].y;
  }
  const span = Math.max(maxX - minX, maxY - minY, 1) * 16;
  const midX = 0.5 * (minX + maxX);
  const midY = 0.5 * (minY + maxY);

  const pts = points.map((p) => ({ x: p.x, y: p.y }));
  const s0 = n;
  const s1 = n + 1;
  const s2 = n + 2;
  pts.push(
    { x: midX - span, y: midY - span * 0.6 },
    { x: midX + span, y: midY - span * 0.6 },
    { x: midX, y: midY + span * 1.4 }
  );

  let tris = [[s0, s1, s2]];

  for (let pi = 0; pi < n; pi++) {
    const p = pts[pi];
    const bad = [];
    const good = [];
    for (let ti = 0; ti < tris.length; ti++) {
      const t = tris[ti];
      const cc = triangleCircumcircle(pts[t[0]], pts[t[1]], pts[t[2]]);
      if (!cc) {
        bad.push(t);
        continue;
      }
      const dist2 = (p.x - cc.cx) * (p.x - cc.cx) + (p.y - cc.cy) * (p.y - cc.cy);
      if (dist2 < cc.r2 - 1e-10) {
        bad.push(t);
      } else {
        good.push(t);
      }
    }

    // Collect boundary edges of polygonal hole
    const edgeCount = new Map();
    const edgePair = new Map();
    for (let bi = 0; bi < bad.length; bi++) {
      const t = bad[bi];
      const triEdges = [
        [t[0], t[1]],
        [t[1], t[2]],
        [t[2], t[0]],
      ];
      for (let ei = 0; ei < 3; ei++) {
        const u = triEdges[ei][0];
        const v = triEdges[ei][1];
        const key = u < v ? `${u}_${v}` : `${v}_${u}`;
        edgeCount.set(key, (edgeCount.get(key) || 0) + 1);
        edgePair.set(key, [u, v]);
      }
    }

    for (const [key, count] of edgeCount.entries()) {
      if (count === 1) {
        const [u, v] = edgePair.get(key);
        good.push([u, v, pi]);
      }
    }
    tris = good;
  }

  // Filter out super-triangle vertices
  const finalTris = [];
  const circumcircles = [];
  const edgeSet = new Map();
  for (let i = 0; i < tris.length; i++) {
    const [a, b, c] = tris[i];
    if (a >= n || b >= n || c >= n) continue;
    const cc = triangleCircumcircle(points[a], points[b], points[c]);
    if (!cc) continue;
    finalTris.push([a, b, c]);
    circumcircles.push(cc);
    const pairs = [
      [a, b],
      [b, c],
      [c, a],
    ];
    for (let k = 0; k < 3; k++) {
      const u = Math.min(pairs[k][0], pairs[k][1]);
      const v = Math.max(pairs[k][0], pairs[k][1]);
      edgeSet.set(`${u}_${v}`, [u, v]);
    }
  }

  return {
    triangles: finalTris,
    edges: Array.from(edgeSet.values()),
    circumcircles,
  };
}

function clipPolygonHalfPlane(poly, mx, my, nx, ny) {
  if (!poly.length) return [];
  const out = [];
  const inside = (p) => (p.x - mx) * nx + (p.y - my) * ny <= 1e-11;
  const intersect = (a, b) => {
    const da = (a.x - mx) * nx + (a.y - my) * ny;
    const db = (b.x - mx) * nx + (b.y - my) * ny;
    const denom = da - db;
    const t = Math.abs(denom) < 1e-14 ? 0.5 : da / denom;
    return { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) };
  };

  for (let i = 0; i < poly.length; i++) {
    const cur = poly[i];
    const prev = poly[(i + poly.length - 1) % poly.length];
    const curIn = inside(cur);
    const prevIn = inside(prev);
    if (curIn) {
      if (!prevIn) out.push(intersect(prev, cur));
      out.push(cur);
    } else if (prevIn) {
      out.push(intersect(prev, cur));
    }
  }
  return out;
}

/**
 * Exact half-plane clipped Voronoi diagram within bounding box.
 * Returns array of convex polygon vertex lists, one per site.
 */
export function computeVoronoiCells(points, bounds = { minX: 0, minY: 0, maxX: 1, maxY: 1 }) {
  const { minX, minY, maxX, maxY } = bounds;
  const baseRect = [
    { x: minX, y: minY },
    { x: maxX, y: minY },
    { x: maxX, y: maxY },
    { x: minX, y: maxY },
  ];

  return points.map((pi, i) => {
    let poly = baseRect;
    for (let j = 0; j < points.length; j++) {
      if (i === j) continue;
      const pj = points[j];
      const mx = 0.5 * (pi.x + pj.x);
      const my = 0.5 * (pi.y + pj.y);
      const nx = pj.x - pi.x;
      const ny = pj.y - pi.y;
      if (nx * nx + ny * ny < 1e-14) continue;
      poly = clipPolygonHalfPlane(poly, mx, my, nx, ny);
      if (poly.length < 3) break;
    }
    return poly;
  });
}

// ============================================================================
// PURE MATH CORE 3: SYMPLECTIC INTEGRATORS & FIBER BUNDLE HOLONOMY
// ============================================================================

export function hamiltonianPendulum(q, p) {
  return 0.5 * p * p + (1 - Math.cos(q));
}

/**
 * Symplectic 2nd-order Störmer-Verlet step for separable Hamiltonian H = p^2/2 + V(q).
 * Strictly preserves symplectic 2-form dq ^ dp (det(J) = 1).
 */
export function stepSymplecticVerlet(q, p, dt, forceFn = (x) => -Math.sin(x)) {
  const pHalf = p + 0.5 * dt * forceFn(q);
  const qNext = q + dt * pHalf;
  const pNext = pHalf + 0.5 * dt * forceFn(qNext);
  return { q: qNext, p: pNext };
}

/**
 * Non-symplectic Explicit Euler step for comparison (exhibits secular energy & phase-area blow-up).
 */
export function stepExplicitEuler(q, p, dt, forceFn = (x) => -Math.sin(x)) {
  const qNext = q + dt * p;
  const pNext = p + dt * forceFn(q);
  return { q: qNext, p: pNext };
}

/**
 * Computes unsigned polygon area via the shoelace formula (used to verify Liouville area conservation).
 */
export function computePolygonArea(points) {
  const n = points.length;
  if (n < 3) return 0;
  let sum = 0;
  for (let i = 0; i < n; i++) {
    const a = points[i];
    const b = points[(i + 1) % n];
    const ax = a.q !== undefined ? a.q : a.x;
    const ay = a.p !== undefined ? a.p : a.y;
    const bx = b.q !== undefined ? b.q : b.x;
    const by = b.p !== undefined ? b.p : b.y;
    sum += ax * by - bx * ay;
  }
  return 0.5 * Math.abs(sum);
}

export function keplerEnergy(s) {
  const r = Math.hypot(s.x, s.y);
  return 0.5 * (s.vx * s.vx + s.vy * s.vy) - 1 / Math.max(1e-6, r);
}

export function keplerAngularMomentum(s) {
  return s.x * s.vy - s.y * s.vx;
}

/**
 * Symplectic Störmer-Verlet step for 2D Kepler problem H = |v|^2/2 - 1/|r|.
 */
export function stepKeplerVerlet(s, dt) {
  const r0 = Math.max(1e-4, Math.hypot(s.x, s.y));
  const invR3_0 = 1 / (r0 * r0 * r0);
  const vxHalf = s.vx - 0.5 * dt * s.x * invR3_0;
  const vyHalf = s.vy - 0.5 * dt * s.y * invR3_0;
  const xNext = s.x + dt * vxHalf;
  const yNext = s.y + dt * vyHalf;
  const r1 = Math.max(1e-4, Math.hypot(xNext, yNext));
  const invR3_1 = 1 / (r1 * r1 * r1);
  const vxNext = vxHalf - 0.5 * dt * xNext * invR3_1;
  const vyNext = vyHalf - 0.5 * dt * yNext * invR3_1;
  return { x: xNext, y: yNext, vx: vxNext, vy: vyNext };
}

/**
 * Explicit Euler step for 2D Kepler problem (spirals outward with growing energy).
 */
export function stepKeplerEuler(s, dt) {
  const r0 = Math.max(1e-4, Math.hypot(s.x, s.y));
  const invR3_0 = 1 / (r0 * r0 * r0);
  return {
    x: s.x + dt * s.vx,
    y: s.y + dt * s.vy,
    vx: s.vx - dt * s.x * invR3_0,
    vy: s.vy - dt * s.y * invR3_0,
  };
}

/**
 * Exact Levi-Civita parallel transport around a spherical wedge loop on unit S^2:
 *   North Pole (theta=0) -> (theta0, 0) -> (theta0, deltaPhi) -> North Pole.
 * Exact holonomy equals enclosed Gaussian curvature integral = solid angle = deltaPhi * (1 - cos(theta0)).
 */
export function computeSphericalHolonomy(colatitudeRad, deltaPhiRad, progress = 1) {
  const theta0 = clamp(colatitudeRad, 0.05, Math.PI * 0.92);
  const dPhi = clamp(deltaPhiRad, 0.05, TWO_PI);
  const s = clamp(progress, 0, 1);

  const enclosedSolidAngle = dPhi * (1 - Math.cos(theta0));
  const holonomyRad = enclosedSolidAngle;

  let theta = 0;
  let phi = 0;
  let psi = 0; // angle relative to local e_theta
  let segment = 0;
  let accumulatedHolonomy = 0;

  if (s <= 1 / 3) {
    segment = 0;
    const u = s * 3;
    theta = u * theta0;
    phi = 0;
    psi = 0;
    accumulatedHolonomy = 0;
  } else if (s <= 2 / 3) {
    segment = 1;
    const u = (s - 1 / 3) * 3;
    theta = theta0;
    phi = u * dPhi;
    psi = -phi * Math.cos(theta0);
    accumulatedHolonomy = phi * (1 - Math.cos(theta0));
  } else {
    segment = 2;
    const u = (s - 2 / 3) * 3;
    theta = (1 - u) * theta0;
    phi = dPhi;
    psi = -dPhi * Math.cos(theta0);
    accumulatedHolonomy = holonomyRad;
  }

  const st = Math.sin(theta);
  const ct = Math.cos(theta);
  const sp = Math.sin(phi);
  const cp = Math.cos(phi);

  const pos = { x: st * cp, y: st * sp, z: ct };
  const eTheta = { x: ct * cp, y: ct * sp, z: -st };
  const ePhi = { x: -sp, y: cp, z: 0 };

  const cPsi = Math.cos(psi);
  const sPsi = Math.sin(psi);
  const tangentVec = {
    x: cPsi * eTheta.x + sPsi * ePhi.x,
    y: cPsi * eTheta.y + sPsi * ePhi.y,
    z: cPsi * eTheta.z + sPsi * ePhi.z,
  };

  return {
    colatitudeRad: theta0,
    deltaPhiRad: dPhi,
    progress: s,
    segment,
    holonomyRad,
    holonomyDeg: (holonomyRad * 180) / Math.PI,
    enclosedSolidAngle,
    accumulatedHolonomy,
    theta,
    phi,
    psi,
    position3D: pos,
    tangentVec3D: tangentVec,
  };
}

// ============================================================================
// PURE MATH CORE 4: LAPLACE s-PLANE & Z-PLANE DIGITAL FILTER
// ============================================================================

/**
 * Computes complex poles and stability regime for standard 2nd-order transfer function
 * H(s) = wn^2 / (s^2 + 2*zeta*wn*s + wn^2).
 */
export function computeSecondOrderPoles(zeta, wn) {
  const w = Math.max(0.05, wn);
  const z = zeta;
  let p1;
  let p2;
  if (Math.abs(z) < 1 - 1e-6) {
    const re = -z * w;
    const im = w * Math.sqrt(1 - z * z);
    p1 = { re, im };
    p2 = { re, im: -im };
  } else {
    const disc = Math.sqrt(Math.max(0, z * z - 1));
    p1 = { re: w * (-z + disc), im: 0 };
    p2 = { re: w * (-z - disc), im: 0 };
  }

  let regime = 'underdamped';
  if (z < -1e-4) regime = 'unstable';
  else if (Math.abs(z) <= 1e-4) regime = 'undamped';
  else if (Math.abs(z - 1) < 1e-3) regime = 'critical';
  else if (z > 1) regime = 'overdamped';

  const overshoot =
    z > 0 && z < 1 ? Math.exp((-Math.PI * z) / Math.sqrt(1 - z * z)) : z <= 0 ? Infinity : 0;

  return {
    p1,
    p2,
    regime,
    stable: z > 0,
    overshoot,
    settlingTime2Pct: z > 0.01 ? 4 / (z * w) : Infinity,
  };
}

/**
 * Exact closed-form unit step response y(t) of H(s) = wn^2 / (s^2 + 2*zeta*wn*s + wn^2).
 */
export function computeSecondOrderStepResponse(t, zeta, wn) {
  if (t <= 0) return 0;
  const w = Math.max(0.05, wn);
  if (Math.abs(zeta - 1) < 1e-5) {
    return 1 - (1 + w * t) * Math.exp(-w * t);
  }
  if (Math.abs(zeta + 1) < 1e-5) {
    return 1 - (1 - w * t) * Math.exp(w * t);
  }
  if (Math.abs(zeta) < 1) {
    const rt = Math.sqrt(1 - zeta * zeta);
    const wd = w * rt;
    return 1 - Math.exp(-zeta * w * t) * (Math.cos(wd * t) + (zeta / rt) * Math.sin(wd * t));
  }
  const r = Math.sqrt(zeta * zeta - 1);
  const s1 = w * (-zeta + r);
  const s2 = w * (-zeta - r);
  return 1 + (s2 * Math.exp(s1 * t) - s1 * Math.exp(s2 * t)) / (s1 - s2);
}

/**
 * Exact closed-form unit impulse response h(t) of H(s) = wn^2 / (s^2 + 2*zeta*wn*s + wn^2).
 */
export function computeSecondOrderImpulseResponse(t, zeta, wn) {
  if (t < 0) return 0;
  const w = Math.max(0.05, wn);
  if (Math.abs(zeta - 1) < 1e-5) {
    return w * w * t * Math.exp(-w * t);
  }
  if (Math.abs(zeta + 1) < 1e-5) {
    return w * w * t * Math.exp(w * t);
  }
  if (Math.abs(zeta) < 1) {
    const rt = Math.sqrt(1 - zeta * zeta);
    const wd = w * rt;
    return (w / rt) * Math.exp(-zeta * w * t) * Math.sin(wd * t);
  }
  const r = Math.sqrt(zeta * zeta - 1);
  const s1 = w * (-zeta + r);
  const s2 = w * (-zeta - r);
  return ((w * w) / (s1 - s2)) * (Math.exp(s1 * t) - Math.exp(s2 * t));
}

function getDigitalFilterCoeffs(r, omega0, filterType = 'bandpass') {
  const c0 = Math.cos(omega0);
  const a1 = -2 * r * c0;
  const a2 = r * r;
  let b0 = 1;
  let b1 = 0;
  let b2 = -1;
  let gain = 1;

  if (filterType === 'lowpass') {
    b0 = 1;
    b1 = 2;
    b2 = 1;
    gain = Math.max(0.02, (1 + a1 + a2) / 4);
  } else if (filterType === 'notch') {
    b0 = 1;
    b1 = -2 * c0;
    b2 = 1;
    gain = 0.5 * (1 + r * r);
  } else {
    // bandpass resonator with zeros at z = +1, -1
    b0 = 1;
    b1 = 0;
    b2 = -1;
    // Normalize gain smoothly so peak magnitude ~1 when stable
    const denomPeak = Math.max(0.08, Math.abs(1 - r));
    gain = 0.5 * denomPeak * Math.max(0.25, Math.sin(omega0));
  }
  return { b0: b0 * gain, b1: b1 * gain, b2: b2 * gain, a1, a2 };
}

/**
 * Evaluates discrete-time frequency response H(e^{j*omega}) for a 2nd-order digital filter
 * with conjugate poles at r*e^{\pm j*omega0}.
 */
export function computeDigitalFilterFreqResponse(omega, r, omega0, filterType = 'bandpass') {
  const { b0, b1, b2, a1, a2 } = getDigitalFilterCoeffs(r, omega0, filterType);
  const c1 = Math.cos(omega);
  const s1 = -Math.sin(omega);
  const c2 = Math.cos(2 * omega);
  const s2 = -Math.sin(2 * omega);

  const numRe = b0 + b1 * c1 + b2 * c2;
  const numIm = b1 * s1 + b2 * s2;
  const denRe = 1 + a1 * c1 + a2 * c2;
  const denIm = a1 * s1 + a2 * s2;

  const denMag2 = Math.max(1e-12, denRe * denRe + denIm * denIm);
  const re = (numRe * denRe + numIm * denIm) / denMag2;
  const im = (numIm * denRe - numRe * denIm) / denMag2;
  const mag = Math.hypot(re, im);
  const magDb = 20 * Math.log10(Math.max(1e-5, mag));
  const phase = Math.atan2(im, re);
  return { re, im, mag, magDb, phase };
}

/**
 * Computes exact discrete-time impulse response h[0..N-1] via difference equation recursion.
 */
export function computeDigitalImpulseResponse(N, r, omega0, filterType = 'bandpass') {
  const { b0, b1, b2, a1, a2 } = getDigitalFilterCoeffs(r, omega0, filterType);
  const h = new Float64Array(N);
  for (let n = 0; n < N; n++) {
    const x0 = n === 0 ? 1 : 0;
    const x1 = n === 1 ? 1 : 0;
    const x2 = n === 2 ? 1 : 0;
    const y1 = n >= 1 ? h[n - 1] : 0;
    const y2 = n >= 2 ? h[n - 2] : 0;
    h[n] = clamp(b0 * x0 + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2, -1e6, 1e6);
  }
  return Array.from(h);
}

// ============================================================================
// PURE MATH CORE 5: BURGERS SHOCK, KdV TWO-SOLITON & 2D GRAY-SCOTT TURING PDE
// ============================================================================

export function initBurgersProfile(N = 128, kind = 'sine') {
  const u = new Float64Array(N);
  for (let i = 0; i < N; i++) {
    const x = i / N;
    if (kind === 'bump') {
      const d = x - 0.3;
      u[i] = 0.15 + 0.85 * Math.exp(-(d * d) / (2 * 0.09 * 0.09));
    } else {
      u[i] = 0.52 + 0.44 * Math.sin(TWO_PI * x);
    }
  }
  return u;
}

function burgersGodunovFlux(uL, uR) {
  if (uL >= uR) {
    // Shock wave
    const s = 0.5 * (uL + uR);
    return s > 0 ? 0.5 * uL * uL : 0.5 * uR * uR;
  }
  // Rarefaction wave
  if (uL > 0) return 0.5 * uL * uL;
  if (uR < 0) return 0.5 * uR * uR;
  return 0;
}

/**
 * Conservative finite-volume Godunov + viscous diffusion step for 1D Burgers equation
 * u_t + (u^2/2)_x = nu * u_xx on periodic [0, 1]. Strictly conserves discrete integral sum(u)*dx.
 */
export function stepBurgers1D(u, nu, dt, dx) {
  const N = u.length;
  let maxU = 0.01;
  for (let i = 0; i < N; i++) {
    const a = Math.abs(u[i]);
    if (a > maxU) maxU = a;
  }
  const cfl = (maxU * dt) / dx + (2 * nu * dt) / (dx * dx);
  const subSteps = Math.max(1, Math.ceil(cfl / 0.4));
  const h = dt / subSteps;

  let cur = Float64Array.from(u);
  let next = new Float64Array(N);
  const flux = new Float64Array(N);

  for (let s = 0; s < subSteps; s++) {
    for (let i = 0; i < N; i++) {
      const ip = (i + 1) % N;
      flux[i] = burgersGodunovFlux(cur[i], cur[ip]) - (nu * (cur[ip] - cur[i])) / dx;
    }
    for (let i = 0; i < N; i++) {
      const im = (i + N - 1) % N;
      next[i] = cur[i] - (h / dx) * (flux[i] - flux[im]);
    }
    const tmp = cur;
    cur = next;
    next = tmp;
  }
  return cur;
}

/**
 * Exact overflow-safe Hirota two-soliton analytical solution of the KdV equation
 * u_t + 6 u u_x + u_xxx = 0.
 */
export function computeTwoSolitonKdV(x, t, k1 = 1.6, k2 = 1.0, x10 = -6.0, x20 = -1.2) {
  const eta1 = k1 * (x - x10 - k1 * k1 * t);
  const eta2 = k2 * (x - x20 - k2 * k2 * t);
  const ratio = (k1 - k2) / (k1 + k2);
  const A12 = ratio * ratio;
  const logA12 = A12 > 0 ? Math.log(A12) : -1e9;
  const eta12 = eta1 + eta2 + logA12;

  const M = Math.max(0, eta1, eta2, eta12);
  const e0 = Math.exp(-M);
  const e1 = Math.exp(eta1 - M);
  const e2 = Math.exp(eta2 - M);
  const e12 = A12 > 0 ? Math.exp(eta12 - M) : 0;

  const tau = e0 + e1 + e2 + e12;
  const tauX = k1 * e1 + k2 * e2 + (k1 + k2) * e12;
  const tauXX = k1 * k1 * e1 + k2 * k2 * e2 + (k1 + k2) * (k1 + k2) * e12;
  return (2 * (tauXX * tau - tauX * tauX)) / (tau * tau);
}

/**
 * Exact elastic collision phase shifts for KdV two-soliton interaction (k1 > k2 > 0).
 */
export function computeKdVPhaseShift(k1, k2) {
  const logFactor = Math.log(Math.abs((k1 + k2) / (k1 - k2)));
  return {
    shiftFast: logFactor / k1,
    shiftSlow: -logFactor / k2,
    ampFast: 0.5 * k1 * k1,
    ampSlow: 0.5 * k2 * k2,
  };
}

/**
 * Initializes a periodic 2D Gray-Scott reaction-diffusion grid with deterministic seeded nuclei.
 */
export function initGrayScottGrid(size = 64, seed = 2026) {
  const N = size;
  const u = new Float32Array(N * N);
  const v = new Float32Array(N * N);
  u.fill(1.0);
  v.fill(0.0);

  const rand = mulberry32(seed);
  // Seed several localized nuclei + subtle noise for rapid symmetric-breaking Turing instability
  const numSeeds = 9;
  for (let s = 0; s < numSeeds; s++) {
    const cx = Math.floor((0.16 + 0.68 * rand()) * N);
    const cy = Math.floor((0.16 + 0.68 * rand()) * N);
    const rad = 2 + Math.floor(rand() * 2);
    for (let dy = -rad; dy <= rad; dy++) {
      for (let dx = -rad; dx <= rad; dx++) {
        if (dx * dx + dy * dy <= rad * rad + 1) {
          const x = (cx + dx + N) % N;
          const y = (cy + dy + N) % N;
          const idx = y * N + x;
          u[idx] = 0.5 + 0.04 * (rand() - 0.5);
          v[idx] = 0.25 + 0.04 * (rand() - 0.5);
        }
      }
    }
  }
  return { size: N, u, v };
}

/**
 * Advances 2D Gray-Scott reaction-diffusion PDE by one step using 9-point isotropic Laplacian:
 *   dU/dt = Du * lap(U) - U*V^2 + F*(1 - U)
 *   dV/dt = Dv * lap(V) + U*V^2 - (F + k)*V
 */
export function stepGrayScott2D(u, v, size, F, k, Du = 0.16, Dv = 0.08, dt = 1.0) {
  const N = size;
  const uNext = new Float32Array(N * N);
  const vNext = new Float32Array(N * N);

  for (let y = 0; y < N; y++) {
    const ym = ((y - 1 + N) % N) * N;
    const y0 = y * N;
    const yp = ((y + 1) % N) * N;

    for (let x = 0; x < N; x++) {
      const xm = (x - 1 + N) % N;
      const xp = (x + 1) % N;
      const idx = y0 + x;

      const uc = u[idx];
      const vc = v[idx];

      const lapU =
        0.2 * (u[y0 + xm] + u[y0 + xp] + u[ym + x] + u[yp + x]) +
        0.05 * (u[ym + xm] + u[ym + xp] + u[yp + xm] + u[yp + xp]) -
        uc;

      const lapV =
        0.2 * (v[y0 + xm] + v[y0 + xp] + v[ym + x] + v[yp + x]) +
        0.05 * (v[ym + xm] + v[ym + xp] + v[yp + xm] + v[yp + xp]) -
        vc;

      const uvv = uc * vc * vc;
      uNext[idx] = clamp(uc + dt * (Du * lapU - uvv + F * (1 - uc)), 0, 1);
      vNext[idx] = clamp(vc + dt * (Dv * lapV + uvv - (F + k) * vc), 0, 1);
    }
  }
  return { u: uNext, v: vNext };
}

// ============================================================================
// LAB 1 UI: measure_lebesgue
// ============================================================================

function mountMeasureLebesgueLab(containerEl, hostApi) {
  ensureLocalStyles();
  const isNoCountableAdd = () => Boolean(hostApi?.getCfFlags?.()?.['drop-countable-additivity']);
  let savedFuncBeforeCf = null;
  const shell = createLabShell(containerEl, {
    title: '实分析与测度实验室 · 勒贝格积分、康托尔集与 L^p 几何',
    badge: '实分析 / 测度 & L^p 空间',
    stageClass: 'af-gd-stage',
    formula: '\\int_E f\\,d\\mu = \\sup\\left\\{\\sum_{k} y_k \\mu(E_k)\\right\\}, \\quad \\mu(\\mathbb{Q}\\cap[0,1]) = 0',
    hint: '模式 A 对比黎曼按定义域竖切与勒贝格按值域横切：切换至“狄利克雷病态函数”可见黎曼上下和恒差 1 不可积，而勒贝格利用有理集零测度直接得积分为 0。',
  });

  const tabsEl = document.createElement('div');
  tabsEl.className = 'af-sb-tabs';
  tabsEl.innerHTML = `
    <button type="button" class="af-sb-tab is-active" data-mode="integral">黎曼竖切 vs 勒贝格横切</button>
    <button type="button" class="af-sb-tab" data-mode="cantor_lp">康托尔三分集 & L^p 单位球</button>
  `;
  const badgeEl = shell.headEl.querySelector('.af-sb-badge');
  shell.headEl.insertBefore(tabsEl, badgeEl);

  const state = {
    mode: 'integral',
    funcKind: 'smooth',
    N: 12,
    cantorIter: 4,
    lp: 2.0,
  };

  shell.controlsEl.innerHTML = `
    <div class="af-sb-presets" data-panel="integral">
      <span class="af-gd-ctrl-label">被积函数</span>
      <button type="button" class="af-sb-btn is-active" data-fn="smooth">光滑波动函数</button>
      <button type="button" class="af-sb-btn" data-fn="step">分段阶跃函数</button>
      <button type="button" class="af-sb-btn" data-fn="dirichlet">狄利克雷 1_ℚ</button>
    </div>
    <div class="af-sb-ctrl" data-panel="integral">
      <label>切分数 N</label>
      <input type="range" data-input="N" min="4" max="36" step="1" value="${state.N}" />
      <span class="af-sb-val" data-val="N">${state.N}</span>
    </div>

    <div class="af-sb-ctrl" data-panel="cantor_lp" style="display:none">
      <label>康托尔迭代 n</label>
      <input type="range" data-input="cantorIter" min="0" max="7" step="1" value="${state.cantorIter}" />
      <span class="af-sb-val" data-val="cantorIter">${state.cantorIter}</span>
    </div>
    <div class="af-sb-ctrl" data-panel="cantor_lp" style="display:none">
      <label>范数指数 p</label>
      <input type="range" data-input="lp" min="0.5" max="8" step="0.1" value="${state.lp}" />
      <span class="af-sb-val" data-val="lp">${state.lp.toFixed(1)}</span>
    </div>
    <div class="af-sb-presets" data-panel="cantor_lp" style="display:none">
      <button type="button" class="af-sb-btn" data-lppreset="0.5">p=0.5 非凸</button>
      <button type="button" class="af-sb-btn" data-lppreset="1">p=1 L¹</button>
      <button type="button" class="af-sb-btn is-active" data-lppreset="2">p=2 L²</button>
      <button type="button" class="af-sb-btn" data-lppreset="8">p=8 → L∞</button>
    </div>
  `;

  const tabBtns = Array.from(tabsEl.querySelectorAll('.af-sb-tab'));
  const fnBtns = Array.from(shell.controlsEl.querySelectorAll('[data-fn]'));
  const nSlider = shell.controlsEl.querySelector('[data-input="N"]');
  const nVal = shell.controlsEl.querySelector('[data-val="N"]');
  const cSlider = shell.controlsEl.querySelector('[data-input="cantorIter"]');
  const cVal = shell.controlsEl.querySelector('[data-val="cantorIter"]');
  const lpSlider = shell.controlsEl.querySelector('[data-input="lp"]');
  const lpVal = shell.controlsEl.querySelector('[data-val="lp"]');
  const lpBtns = Array.from(shell.controlsEl.querySelectorAll('[data-lppreset]'));

  function drawIntegralMode(ctx, width, height, pal) {
    const stacked = width < 500;
    const pad = stacked ? 12 : 16;
    const boxL = stacked
      ? { x: pad, y: pad + 12, w: width - pad * 2, h: height * 0.47 - pad }
      : { x: pad, y: pad + 14, w: width * 0.48 - pad * 1.4, h: height - pad * 2 - 18 };
    const boxR = stacked
      ? { x: pad, y: height * 0.52 + 12, w: width - pad * 2, h: height * 0.46 - pad }
      : { x: width * 0.52 + pad * 0.4, y: pad + 14, w: width * 0.48 - pad * 1.4, h: height - pad * 2 - 18 };

    if (stacked) {
      drawPanelDivider(ctx, pad, height * 0.5, width - pad, height * 0.5, pal);
    } else {
      drawPanelDivider(ctx, width * 0.5, pad, width * 0.5, height - pad, pal);
    }

    const res = computeLebesgueVsRiemann(state.funcKind, state.N);

    const drawAxes = (box, title, subLabel) => {
      const mL = 28;
      const mR = 10;
      const mT = 18;
      const mB = 22;
      const px = box.x + mL;
      const py = box.y + mT;
      const pw = Math.max(80, box.w - mL - mR);
      const ph = Math.max(60, box.h - mT - mB);

      ctx.fillStyle = pal.ink;
      ctx.font = `700 11.5px ${FONT_SANS}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(title, box.x, box.y - 2);

      if (subLabel) {
        ctx.fillStyle = pal.ink3;
        ctx.font = `500 10px ${FONT_MONO}`;
        ctx.textAlign = 'right';
        ctx.fillText(subLabel, box.x + box.w, box.y - 1);
      }

      // Grid lines
      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 1;
      for (let k = 0; k <= 4; k++) {
        const yy = py + (k / 4) * ph;
        ctx.beginPath();
        ctx.moveTo(px, yy);
        ctx.lineTo(px + pw, yy);
        ctx.stroke();
      }
      ctx.strokeStyle = pal.axis;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px, py + ph);
      ctx.lineTo(px + pw, py + ph);
      ctx.stroke();

      ctx.fillStyle = pal.ink3;
      ctx.font = `500 9.5px ${FONT_MONO}`;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText('1.0', px - 4, py + 2);
      ctx.fillText('0.5', px - 4, py + ph * 0.5);
      ctx.fillText('0', px - 4, py + ph);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText('0', px, py + ph + 4);
      ctx.fillText('0.5', px + pw * 0.5, py + ph + 4);
      ctx.fillText('1', px + pw, py + ph + 4);

      return { px, py, pw, ph };
    };

    const drawCurve = (plot, color) => {
      if (state.funcKind === 'dirichlet') {
        // Visualize dense rationals at y=1 and irrationals at y=0
        ctx.fillStyle = withAlpha(pal.crimson, 0.85);
        for (let q = 1; q <= 18; q++) {
          for (let p = 0; p <= q; p++) {
            const rx = plot.px + (p / q) * plot.pw;
            ctx.beginPath();
            ctx.arc(rx, plot.py + 2, 1.8, 0, TWO_PI);
            ctx.fill();
          }
        }
        ctx.strokeStyle = pal.emerald;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(plot.px, plot.py + plot.ph - 1);
        ctx.lineTo(plot.px + plot.pw, plot.py + plot.ph - 1);
        ctx.stroke();
        return;
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      const steps = 180;
      for (let i = 0; i <= steps; i++) {
        const x = i / steps;
        const y = evalMeasureFunction(state.funcKind, x);
        const sx = plot.px + x * plot.pw;
        const sy = plot.py + (1 - y) * plot.ph;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
    };

    // LEFT: Riemann vertical bars
    const pL = drawAxes(boxL, '黎曼竖切 · 定义域划分', `U−L=${res.gap.toFixed(3)}`);
    for (let i = 0; i < res.verticalBars.length; i++) {
      const b = res.verticalBars[i];
      const rx = pL.px + b.x0 * pL.pw;
      const rw = (b.x1 - b.x0) * pL.pw;
      const yLo = pL.py + (1 - b.lower) * pL.ph;
      const yHi = pL.py + (1 - b.upper) * pL.ph;

      // Upper-Lower Darboux uncertainty band
      ctx.fillStyle =
        state.funcKind === 'dirichlet'
          ? withAlpha(pal.crimson, 0.22)
          : withAlpha(pal.amber, 0.28);
      ctx.fillRect(rx + 0.5, yHi, Math.max(1, rw - 1), Math.max(0, yLo - yHi));

      // Lower Darboux rectangle
      ctx.fillStyle = withAlpha(pal.accent, 0.24);
      ctx.fillRect(rx + 0.5, yLo, Math.max(1, rw - 1), pL.py + pL.ph - yLo);

      ctx.strokeStyle = withAlpha(pal.accent, 0.6);
      ctx.lineWidth = 0.8;
      ctx.strokeRect(rx + 0.5, yHi, Math.max(1, rw - 1), pL.py + pL.ph - yHi);
    }
    drawCurve(pL, pal.ink);
    if (state.funcKind === 'dirichlet') {
      drawPillTag(
        ctx,
        pL.px + pL.pw * 0.5,
        pL.py + pL.ph * 0.48,
        'U(P)=1, L(P)=0 ⇒ 黎曼不可积',
        withAlpha(pal.bg, 0.92),
        pal.crimson,
        pal.crimson
      );
    }

    // RIGHT: Lebesgue horizontal level-set slices + projected measure bars
    const noCountableAdd = isNoCountableAdd();
    const pR = drawAxes(
      boxR,
      noCountableAdd ? '⚠ 仅有限可加（可数可加性已关闭）' : '勒贝格横切 · 值域水平集',
      noCountableAdd ? 'μ(ℚ)=未定义' : `L=${res.lebesgueSum.toFixed(3)}`
    );
    if (noCountableAdd) {
      // Without countable additivity, countably many singleton zeros {q_n} cannot legally sum to 0!
      ctx.fillStyle = withAlpha(pal.crimson, 0.19);
      ctx.fillRect(pR.px, pR.py, pR.pw, pR.ph);
      drawCurve(pR, pal.ink);
      drawPillTag(
        ctx,
        pR.px + pR.pw * 0.5,
        pR.py + pR.ph * 0.32,
        '⚠ μ(⋃{qₙ}) ≠ ∑μ({qₙ})：无法推导 μ(ℚ)=0',
        withAlpha(pal.bg, 0.94),
        pal.crimson,
        pal.crimson
      );
      drawPillTag(
        ctx,
        pR.px + pR.pw * 0.5,
        pR.py + pR.ph * 0.68,
        '勒贝格积分 & 控制收敛定理同步崩塌！',
        withAlpha(pal.bg, 0.94),
        pal.crimson,
        pal.crimson
      );
    } else if (state.funcKind === 'dirichlet') {
      // Show horizontal level y=1 (measure 0) and y=0 (measure 1)
      ctx.fillStyle = withAlpha(pal.emerald, 0.24);
      ctx.fillRect(pR.px, pR.py + pR.ph - 10, pR.pw, 10);
      drawCurve(pR, pal.ink);
      drawPillTag(
        ctx,
        pR.px + pR.pw * 0.5,
        pR.py + pR.ph * 0.32,
        'y=1: μ(ℚ∩[0,1]) = 0 (可数零测)',
        withAlpha(pal.bg, 0.92),
        pal.crimson,
        pal.crimson
      );
      drawPillTag(
        ctx,
        pR.px + pR.pw * 0.5,
        pR.py + pR.ph * 0.68,
        'y=0: μ([0,1]\\ℚ) = 1 ⇒ ∫fdμ = 0',
        withAlpha(pal.bg, 0.92),
        pal.emerald,
        pal.emerald
      );
    } else {
      const fine = 240;
      const dy = 1 / res.N;
      // Draw horizontal value bands and active preimage intervals
      for (let k = 0; k < res.N; k++) {
        const y0 = k * dy;
        const y1 = (k + 1) * dy;
        const sy1 = pR.py + (1 - y1) * pR.ph;
        const sh = dy * pR.ph;

        // Horizontal slice guide
        ctx.strokeStyle = withAlpha(pal.emerald, 0.25);
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(pR.px, sy1);
        ctx.lineTo(pR.px + pR.pw, sy1);
        ctx.stroke();

        // Shade area where f(x) >= y_k (layer-cake representation)
        const sliceCol = k % 2 === 0 ? withAlpha(pal.emerald, 0.26) : withAlpha(pal.cyan, 0.22);
        ctx.fillStyle = sliceCol;
        let runStart = -1;
        for (let m = 0; m <= fine; m++) {
          const x = m / fine;
          const active = m < fine && evalMeasureFunction(state.funcKind, x) >= y0 + 0.5 * dy;
          if (active && runStart < 0) runStart = x;
          if (!active && runStart >= 0) {
            ctx.fillRect(pR.px + runStart * pR.pw, sy1, (x - runStart) * pR.pw, sh);
            runStart = -1;
          }
        }

        // Right-edge measure bar showing mu(E_k)
        const measW = res.levelSets[k].measure * (pR.pw * 0.42);
        if (measW > 0.5) {
          ctx.fillStyle = withAlpha(pal.emerald, 0.78);
          ctx.fillRect(pR.px + pR.pw - measW, sy1 + 1, measW, Math.max(1.5, sh - 2));
        }
      }
      drawCurve(pR, pal.ink);
    }

    shell.metricsEl.innerHTML = noCountableAdd
      ? `
      <span class="af-sb-metric af-sb-metric--crimson">可数可加性<strong>已关闭（仅有限可加）</strong></span>
      <span class="af-sb-metric af-sb-metric--crimson">μ(ℚ∩[0,1])<strong>无法归零（未定义）</strong></span>
      <span class="af-sb-metric af-sb-metric--amber">勒贝格积分<strong>退化失效</strong></span>
    `
      : `
      <span class="af-sb-metric af-sb-metric--accent">黎曼上/下和:<strong>${res.riemannUpper.toFixed(4)} / ${res.riemannLower.toFixed(4)}</strong></span>
      <span class="af-sb-metric af-sb-metric--emerald">勒贝格和:<strong>${res.lebesgueSum.toFixed(4)}</strong></span>
      <span class="af-sb-metric ${res.riemannIntegrable ? 'af-sb-metric--amber' : 'af-sb-metric--crimson'}">精确积分:<strong>${res.exactIntegral.toFixed(4)} (${res.riemannIntegrable ? 'R/L一致' : '仅勒贝格可积'})</strong></span>
    `;
  }

  function drawCantorLpMode(ctx, width, height, pal) {
    const stacked = width < 500;
    const pad = stacked ? 12 : 16;
    const boxL = stacked
      ? { x: pad, y: pad + 10, w: width - pad * 2, h: height * 0.47 - pad }
      : { x: pad, y: pad + 12, w: width * 0.52 - pad * 1.4, h: height - pad * 2 - 16 };
    const boxR = stacked
      ? { x: pad, y: height * 0.52 + 10, w: width - pad * 2, h: height * 0.46 - pad }
      : { x: width * 0.55, y: pad + 12, w: width * 0.45 - pad, h: height - pad * 2 - 16 };

    if (stacked) {
      drawPanelDivider(ctx, pad, height * 0.5, width - pad, height * 0.5, pal);
    } else {
      drawPanelDivider(ctx, width * 0.53, pad, width * 0.53, height - pad, pal);
    }

    // LEFT: Cantor Ternary Set iterations C_0 .. C_n
    const cantor = computeCantorMeasure(state.cantorIter);
    ctx.fillStyle = pal.ink;
    ctx.font = `700 11.5px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(`康托尔三分集 C_${cantor.n}`, boxL.x, boxL.y - 2);

    ctx.fillStyle = pal.ink3;
    ctx.font = `500 10px ${FONT_MONO}`;
    ctx.textAlign = 'right';
    ctx.fillText(`μ=(2/3)^${cantor.n}=${cantor.remainingMeasure.toFixed(4)}`, boxL.x + boxL.w, boxL.y - 1);

    const rows = state.cantorIter + 1;
    const topY = boxL.y + 20;
    const availH = Math.max(80, boxL.h - 46);
    const rowStep = availH / Math.max(rows, 1);
    const barH = clamp(rowStep * 0.58, 6, 18);
    const labelW = 24;
    const barX = boxL.x + labelW;
    const barW = Math.max(60, boxL.w - labelW - 4);

    for (let k = 0; k <= state.cantorIter; k++) {
      const ck = computeCantorMeasure(k);
      const y = topY + k * rowStep + (rowStep - barH) * 0.5;

      ctx.fillStyle = pal.ink3;
      ctx.font = `600 9.5px ${FONT_MONO}`;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(`C${k}`, barX - 5, y + barH * 0.5);

      // Faint background track representing removed middle thirds
      ctx.fillStyle = withAlpha(pal.crimson, 0.11);
      ctx.fillRect(barX, y, barW, barH);

      ctx.fillStyle = k === state.cantorIter ? pal.accent : withAlpha(pal.accent, 0.72);
      for (let i = 0; i < ck.intervals.length; i++) {
        const [a, b] = ck.intervals[i];
        const x0 = barX + a * barW;
        const w = Math.max(1.2, (b - a) * barW);
        ctx.fillRect(x0, y, w, barH);
      }
    }

    // Bottom measure bar showing remaining vs removed length
    const mbY = boxL.y + boxL.h - 16;
    ctx.fillStyle = withAlpha(pal.crimson, 0.25);
    drawRoundedRect(ctx, barX, mbY, barW, 10, 4);
    ctx.fill();
    ctx.fillStyle = pal.accent;
    drawRoundedRect(ctx, barX, mbY, barW * cantor.remainingMeasure, 10, 4);
    ctx.fill();

    ctx.fillStyle = pal.ink2;
    ctx.font = `500 9.5px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillText(
      `保留测度 ${(cantor.remainingMeasure * 100).toFixed(1)}% · 移去 ${(cantor.removedMeasure * 100).toFixed(1)}% · dim_H≈0.631`,
      barX,
      mbY - 3
    );

    // RIGHT: L^p unit ball
    const ball = sampleLpUnitBall(state.lp, 180);
    ctx.fillStyle = pal.ink;
    ctx.font = `700 11.5px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(`L^p 单位球 (p=${state.lp.toFixed(1)})`, boxR.x, boxR.y - 2);

    ctx.fillStyle = ball.isConvex ? pal.emerald : pal.crimson;
    ctx.font = `700 10px ${FONT_SANS}`;
    ctx.textAlign = 'right';
    ctx.fillText(ball.isConvex ? '凸范数 (满足三角不等式)' : '非凸准范数 (p<1)', boxR.x + boxR.w, boxR.y - 1);

    const cx = boxR.x + boxR.w * 0.5;
    const cy = boxR.y + 18 + (boxR.h - 24) * 0.5;
    const R = Math.max(36, Math.min(boxR.w - 32, boxR.h - 38) * 0.44);

    // Axes
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - R * 1.18, cy);
    ctx.lineTo(cx + R * 1.18, cy);
    ctx.moveTo(cx, cy - R * 1.18);
    ctx.lineTo(cx, cy + R * 1.18);
    ctx.stroke();

    // Reference L^1, L^2, L^inf outlines
    ctx.save();
    ctx.setLineDash([3, 3]);
    ctx.strokeStyle = withAlpha(pal.ink3, 0.45);
    ctx.lineWidth = 1;
    // L^inf square
    ctx.strokeRect(cx - R, cy - R, 2 * R, 2 * R);
    // L^2 circle
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, TWO_PI);
    ctx.stroke();
    // L^1 diamond
    ctx.beginPath();
    ctx.moveTo(cx + R, cy);
    ctx.lineTo(cx, cy - R);
    ctx.lineTo(cx - R, cy);
    ctx.lineTo(cx, cy + R);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();

    // Filled L^p ball
    const ballColor = ball.isConvex ? pal.emerald : pal.crimson;
    ctx.beginPath();
    for (let i = 0; i < ball.points.length; i++) {
      const px = cx + ball.points[i].x * R;
      const py = cy - ball.points[i].y * R;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = withAlpha(ballColor, 0.22);
    ctx.fill();
    ctx.strokeStyle = ballColor;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Convexity chord test between (1,0) and (0,1)
    ctx.strokeStyle = pal.amber;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx + R, cy);
    ctx.lineTo(cx, cy - R);
    ctx.stroke();

    const midNorm = computeLpNorm(0.5, 0.5, state.lp);
    ctx.fillStyle = midNorm <= 1 + 1e-6 ? pal.emerald : pal.crimson;
    ctx.beginPath();
    ctx.arc(cx + 0.5 * R, cy - 0.5 * R, 3.8, 0, TWO_PI);
    ctx.fill();

    ctx.fillStyle = pal.ink3;
    ctx.font = `500 9.5px ${FONT_MONO}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('1', cx + R + 4, cy + 8);
    ctx.fillText('L∞', cx + R - 14, cy - R - 7);

    shell.metricsEl.innerHTML = `
      <span class="af-sb-metric af-sb-metric--accent">康托尔区间数:<strong>2^${cantor.n} = ${cantor.intervalCount}</strong></span>
      <span class="af-sb-metric af-sb-metric--amber">μ(C_${cantor.n}):<strong>${cantor.remainingMeasure.toFixed(5)}</strong></span>
      <span class="af-sb-metric ${ball.isConvex ? 'af-sb-metric--emerald' : 'af-sb-metric--crimson'}">||(0.5,0.5)||_p:<strong>${midNorm.toFixed(3)} (${ball.isConvex ? '≤1 凸' : '>1 非凸'})</strong></span>
      <span class="af-sb-metric">L^p 面积:<strong>${ball.area.toFixed(3)}</strong></span>
    `;
  }

  function redraw() {
    const pal = readThemePalette();
    const { ctx, width, height } = setupCanvasContext(shell.canvas);
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, width, height);

    if (state.mode === 'integral') {
      drawIntegralMode(ctx, width, height, pal);
    } else {
      drawCantorLpMode(ctx, width, height, pal);
    }
  }

  function setMode(mode) {
    state.mode = mode;
    tabBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.mode === mode));
    shell.controlsEl.querySelectorAll('[data-panel]').forEach((el) => {
      el.style.display = el.dataset.panel === mode ? '' : 'none';
    });
    if (mode === 'integral') {
      shell.setFormula('\\int_E f\\,d\\mu = \\sup\\left\\{\\sum_k y_k \\mu(E_k)\\right\\}, \\quad \\mu(\\mathbb{Q}\\cap[0,1]) = 0');
      shell.setHint('模式 A 对比黎曼竖切与勒贝格横切：光滑/阶跃函数两者收敛一致；切至狄利克雷函数 1_ℚ 时，黎曼上下和恒差 1，而勒贝格积分为 0。');
    } else {
      shell.setFormula('\\mu(C_n) = \\left(\\tfrac{2}{3}\\right)^n \\to 0, \\quad \\dim_H(C) = \\tfrac{\\ln 2}{\\ln 3} \\approx 0.631, \\quad \\|x\\|_p = (|x_1|^p+|x_2|^p)^{1/p}');
      shell.setHint('模式 B 展示零测度不可数康托尔三分集，以及 L^p 单位球随 p∈[0.5,8] 从非凸星形连续演化至 L¹ 菱形、L² 欧氏圆与 L∞ 正方形。');
    }
    redraw();
  }

  tabBtns.forEach((btn) => btn.addEventListener('click', () => setMode(btn.dataset.mode)));
  fnBtns.forEach((btn) =>
    btn.addEventListener('click', () => {
      state.funcKind = btn.dataset.fn;
      fnBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
      redraw();
    })
  );
  nSlider.addEventListener('input', () => {
    state.N = Number(nSlider.value);
    nVal.textContent = String(state.N);
    redraw();
  });
  cSlider.addEventListener('input', () => {
    state.cantorIter = Number(cSlider.value);
    cVal.textContent = String(state.cantorIter);
    redraw();
  });
  lpSlider.addEventListener('input', () => {
    state.lp = Number(lpSlider.value);
    lpVal.textContent = state.lp.toFixed(1);
    lpBtns.forEach((b) => b.classList.toggle('is-active', Math.abs(Number(b.dataset.lppreset) - state.lp) < 0.05));
    redraw();
  });
  lpBtns.forEach((btn) =>
    btn.addEventListener('click', () => {
      state.lp = Number(btn.dataset.lppreset);
      lpSlider.value = String(state.lp);
      lpVal.textContent = state.lp.toFixed(1);
      lpBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
      redraw();
    })
  );

  const unbindCf = hostApi?.onCfChange?.((flags) => {
    const active = Boolean(flags?.['drop-countable-additivity']);
    if (active) {
      if (state.mode !== 'integral') setMode('integral');
      if (savedFuncBeforeCf === null) savedFuncBeforeCf = state.funcKind;
      state.funcKind = 'dirichlet';
      fnBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.fn === 'dirichlet'));
    } else if (savedFuncBeforeCf !== null) {
      state.funcKind = savedFuncBeforeCf;
      fnBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.fn === state.funcKind));
      savedFuncBeforeCf = null;
    }
    redraw();
  });

  const unbind = bindThemeAndResize(containerEl, redraw);
  redraw();

  return () => {
    if (typeof unbindCf === 'function') unbindCf();
    unbind();
  };
}

// ============================================================================
// LAB 2 UI: projective_voronoi
// ============================================================================

function mountProjectiveVoronoiLab(containerEl) {
  ensureLocalStyles();
  const shell = createLabShell(containerEl, {
    title: '射影与计算几何实验室 · 单应交比与 Voronoi-Delaunay 对偶',
    badge: '几何 / 射影不变量 & 空间剖分',
    stageClass: 'af-gd-stage',
    dragTip: '拖动直线点 C / D 或画布站点',
    formula: '(A,B;C,D) = \\frac{(x_C-x_A)(x_D-x_B)}{(x_C-x_B)(x_D-x_A)} \\equiv (A\',B\';C\',D\'), \\quad \\mathbf{x}\' \\sim H\\mathbf{x}',
    hint: '模式 A 中长度与比例在透视投影下严重畸变，但四点交比 (A,B;C,D) 严格不变（误差 < 10⁻¹²）；模式 B 可点击添加站点、拖拽实时重构 Voronoi 与 Delaunay 对偶网。',
  });

  const tabsEl = document.createElement('div');
  tabsEl.className = 'af-sb-tabs';
  tabsEl.innerHTML = `
    <button type="button" class="af-sb-tab is-active" data-mode="projective">射影单应 · 灭点与交比</button>
    <button type="button" class="af-sb-tab" data-mode="voronoi">Voronoi / Delaunay 对偶</button>
  `;
  const badgeEl = shell.headEl.querySelector('.af-sb-badge');
  shell.headEl.insertBefore(tabsEl, badgeEl);

  function makeInitialSites(seed = 42) {
    const rand = mulberry32(seed);
    const pts = [];
    for (let i = 0; i < 9; i++) {
      pts.push({
        x: 0.14 + 0.72 * rand(),
        y: 0.16 + 0.68 * rand(),
      });
    }
    return pts;
  }

  const state = {
    mode: 'projective',
    tiltDeg: 54,
    yawDeg: 32,
    tC: 0.38,
    tD: 0.76,
    sites: makeInitialSites(42),
    seedCounter: 42,
    showVoronoi: true,
    showDelaunay: true,
    showCircumcircle: true,
    selectedTriIdx: 0,
    draggingSite: -1,
    draggingProjPt: null,
    projLeftBox: null,
    voronoiBox: null,
  };

  shell.controlsEl.innerHTML = `
    <div class="af-sb-ctrl" data-panel="projective">
      <label>俯仰透视 θ</label>
      <input type="range" data-input="tilt" min="16" max="72" step="1" value="${state.tiltDeg}" />
      <span class="af-sb-val" data-val="tilt">${state.tiltDeg}°</span>
    </div>
    <div class="af-sb-ctrl" data-panel="projective">
      <label>偏航角 φ</label>
      <input type="range" data-input="yaw" min="-58" max="58" step="1" value="${state.yawDeg}" />
      <span class="af-sb-val" data-val="yaw">${state.yawDeg}°</span>
    </div>
    <div class="af-sb-ctrl" data-panel="projective">
      <label>点 C 位置</label>
      <input type="range" data-input="tC" min="0.14" max="0.62" step="0.01" value="${state.tC}" />
      <span class="af-sb-val" data-val="tC">${state.tC.toFixed(2)}</span>
    </div>
    <div class="af-sb-presets" data-panel="projective">
      <button type="button" class="af-sb-btn is-active" data-ppreset="slam">双灭点 SLAM</button>
      <button type="button" class="af-sb-btn" data-ppreset="frontal">正视弱畸变</button>
      <button type="button" class="af-sb-btn" data-ppreset="steep">强透视地平线</button>
    </div>

    <div class="af-sb-presets" data-panel="voronoi" style="display:none">
      <button type="button" class="af-sb-btn is-on" data-vtoggle="voronoi">Voronoi 胞腔: 开</button>
      <button type="button" class="af-sb-btn is-on" data-vtoggle="delaunay">Delaunay 三角: 开</button>
      <button type="button" class="af-sb-btn is-on" data-vtoggle="circle">空外接圆: 开</button>
      <button type="button" class="af-sb-btn" data-vaction="reseed">随机站点</button>
      <button type="button" class="af-sb-btn" data-vaction="reset">重置 9 点</button>
    </div>
  `;

  const tabBtns = Array.from(tabsEl.querySelectorAll('.af-sb-tab'));
  const tiltSlider = shell.controlsEl.querySelector('[data-input="tilt"]');
  const tiltVal = shell.controlsEl.querySelector('[data-val="tilt"]');
  const yawSlider = shell.controlsEl.querySelector('[data-input="yaw"]');
  const yawVal = shell.controlsEl.querySelector('[data-val="yaw"]');
  const tcSlider = shell.controlsEl.querySelector('[data-input="tC"]');
  const tcVal = shell.controlsEl.querySelector('[data-val="tC"]');
  const pPresetBtns = Array.from(shell.controlsEl.querySelectorAll('[data-ppreset]'));

  function drawProjectiveMode(ctx, width, height, pal) {
    const stacked = width < 500;
    const pad = stacked ? 12 : 16;
    const boxL = stacked
      ? { x: pad, y: pad + 10, w: width - pad * 2, h: height * 0.45 - pad }
      : { x: pad, y: pad + 12, w: width * 0.42 - pad * 1.4, h: height - pad * 2 - 16 };
    const boxR = stacked
      ? { x: pad, y: height * 0.5 + 10, w: width - pad * 2, h: height * 0.48 - pad }
      : { x: width * 0.45, y: pad + 12, w: width * 0.55 - pad, h: height - pad * 2 - 16 };

    if (stacked) {
      drawPanelDivider(ctx, pad, height * 0.48, width - pad, height * 0.48, pal);
    } else {
      drawPanelDivider(ctx, width * 0.435, pad, width * 0.435, height - pad, pal);
    }

    const tiltRad = (state.tiltDeg * Math.PI) / 180;
    const yawRad = (state.yawDeg * Math.PI) / 180;
    const H = buildPerspectiveHomography(tiltRad, yawRad, 1.15);

    // 4 collinear points on diagonal line from (-0.82, -0.72) to (0.82, 0.72)
    const pStart = { x: -0.82, y: -0.72 };
    const pEnd = { x: 0.82, y: 0.72 };
    const ptOnLine = (t) => ({ x: lerp(pStart.x, pEnd.x, t), y: lerp(pStart.y, pEnd.y, t) });
    const A = ptOnLine(0.06);
    const C = ptOnLine(state.tC);
    const D = ptOnLine(state.tD);
    const B = ptOnLine(0.94);

    const Ap = applyHomography(H, A.x, A.y, 1);
    const Bp = applyHomography(H, B.x, B.y, 1);
    const Cp = applyHomography(H, C.x, C.y, 1);
    const Dp = applyHomography(H, D.x, D.y, 1);

    const crOrig = computeCrossRatio(A, B, C, D);
    const crProj = computeCrossRatio(Ap, Bp, Cp, Dp);
    const crErr = Math.abs(crOrig - crProj);
    const ratioOrig = Math.hypot(C.x - A.x, C.y - A.y) / Math.hypot(B.x - C.x, B.y - C.y);
    const ratioProj = Math.hypot(Cp.x - Ap.x, Cp.y - Ap.y) / Math.hypot(Bp.x - Cp.x, Bp.y - Cp.y);

    // LEFT: Euclidean ground plane
    ctx.fillStyle = pal.ink;
    ctx.font = `700 11.5px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('原像平面 (欧氏网格)', boxL.x, boxL.y - 2);

    const lCx = boxL.x + boxL.w * 0.5;
    const lCy = boxL.y + 18 + (boxL.h - 22) * 0.5;
    const lScale = Math.min(boxL.w - 30, boxL.h - 34) * 0.46;
    state.projLeftBox = { cx: lCx, cy: lCy, scale: lScale, pStart, pEnd };
    const toL = (p) => ({ x: lCx + p.x * lScale, y: lCy - p.y * lScale });

    // Ground grid
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    for (let i = -3; i <= 3; i++) {
      const v = i / 3;
      const a1 = toL({ x: -1, y: v });
      const b1 = toL({ x: 1, y: v });
      ctx.beginPath();
      ctx.moveTo(a1.x, a1.y);
      ctx.lineTo(b1.x, b1.y);
      ctx.stroke();

      const a2 = toL({ x: v, y: -1 });
      const b2 = toL({ x: v, y: 1 });
      ctx.beginPath();
      ctx.moveTo(a2.x, a2.y);
      ctx.lineTo(b2.x, b2.y);
      ctx.stroke();
    }
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1.4;
    const g00 = toL({ x: -1, y: -1 });
    const g11 = toL({ x: 1, y: 1 });
    ctx.strokeRect(g00.x, g11.y, g11.x - g00.x, g00.y - g11.y);

    // Line & 4 points A, C, D, B
    const lA = toL(A);
    const lB = toL(B);
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(lA.x, lA.y);
    ctx.lineTo(lB.x, lB.y);
    ctx.stroke();

    const ptsL = [
      { p: A, name: 'A', col: pal.accent },
      { p: C, name: 'C', col: pal.emerald },
      { p: D, name: 'D', col: pal.amber },
      { p: B, name: 'B', col: pal.crimson },
    ];
    for (const item of ptsL) {
      const sp = toL(item.p);
      ctx.fillStyle = item.col;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 4.8, 0, TWO_PI);
      ctx.fill();
      ctx.strokeStyle = pal.bg;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = pal.ink;
      ctx.font = `700 10.5px ${FONT_MONO}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillText(item.name, sp.x + 5, sp.y - 4);
    }

    // RIGHT: Perspective Homography Image Plane + Horizon + Vanishing Points
    ctx.fillStyle = pal.ink;
    ctx.font = `700 11.5px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('射影成像面 H·x (灭点与地平线)', boxR.x, boxR.y - 2);

    ctx.save();
    ctx.beginPath();
    ctx.rect(boxR.x, boxR.y + 15, boxR.w, boxR.h - 15);
    ctx.clip();

    const rCx = boxR.x + boxR.w * 0.5;
    const rCy = boxR.y + 18 + (boxR.h - 22) * 0.62;
    const rScale = Math.min(boxR.w, boxR.h) * 0.62;
    const toR = (p) => ({ x: rCx + p.x * rScale, y: rCy - p.y * rScale });

    // Horizon line l_inf: y = f * cot(tilt)
    const yHorizon = 1.15 / Math.tan(tiltRad);
    const hy = toR({ x: 0, y: yHorizon }).y;
    if (hy > boxR.y + 16 && hy < boxR.y + boxR.h - 6) {
      ctx.strokeStyle = withAlpha(pal.amber, 0.72);
      ctx.lineWidth = 1.2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(boxR.x + 4, hy);
      ctx.lineTo(boxR.x + boxR.w - 4, hy);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = pal.amber;
      ctx.font = `600 9.5px ${FONT_MONO}`;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillText('无穷远直线 l∞ (地平线)', boxR.x + boxR.w - 6, hy - 3);
    }

    // Projected grid lines
    const Vx = applyHomography(H, 1, 0, 0);
    const Vy = applyHomography(H, 0, 1, 0);

    for (let i = -3; i <= 3; i++) {
      const v = i / 3;
      const p1 = toR(applyHomography(H, -1, v, 1));
      const p2 = toR(applyHomography(H, 1, v, 1));
      ctx.strokeStyle = i === -3 || i === 3 ? pal.axis : withAlpha(pal.accent, 0.28);
      ctx.lineWidth = i === -3 || i === 3 ? 1.4 : 1;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();

      // Extension ray toward Vx if visible
      if (Math.abs(Vx.w) > 0.08) {
        const vp = toR(Vx);
        ctx.strokeStyle = withAlpha(pal.cyan, 0.14);
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(p2.x, p2.y);
        ctx.lineTo(vp.x, vp.y);
        ctx.stroke();
      }

      const q1 = toR(applyHomography(H, v, -1, 1));
      const q2 = toR(applyHomography(H, v, 1, 1));
      ctx.strokeStyle = i === -3 || i === 3 ? pal.axis : withAlpha(pal.emerald, 0.28);
      ctx.lineWidth = i === -3 || i === 3 ? 1.4 : 1;
      ctx.beginPath();
      ctx.moveTo(q1.x, q1.y);
      ctx.lineTo(q2.x, q2.y);
      ctx.stroke();

      if (Math.abs(Vy.w) > 0.08) {
        const vp = toR(Vy);
        ctx.strokeStyle = withAlpha(pal.emerald, 0.14);
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(q2.x, q2.y);
        ctx.lineTo(vp.x, vp.y);
        ctx.stroke();
      }
    }

    // Draw Vanishing points if in bounds
    const drawVP = (V, label, col) => {
      if (Math.abs(V.w) < 0.08) return;
      const sp = toR(V);
      if (sp.x >= boxR.x + 8 && sp.x <= boxR.x + boxR.w - 8 && sp.y >= boxR.y + 18 && sp.y <= boxR.y + boxR.h - 8) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 4.2, 0, TWO_PI);
        ctx.fill();
        ctx.font = `700 9.5px ${FONT_MONO}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(label, sp.x, sp.y - 5);
      }
    };
    drawVP(Vx, 'Vx', pal.cyan);
    drawVP(Vy, 'Vy', pal.emerald);

    // Projected line & A', C', D', B'
    const rA = toR(Ap);
    const rB = toR(Bp);
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(rA.x, rA.y);
    ctx.lineTo(rB.x, rB.y);
    ctx.stroke();

    const ptsR = [
      { p: Ap, name: "A'", col: pal.accent },
      { p: Cp, name: "C'", col: pal.emerald },
      { p: Dp, name: "D'", col: pal.amber },
      { p: Bp, name: "B'", col: pal.crimson },
    ];
    for (const item of ptsR) {
      const sp = toR(item.p);
      ctx.fillStyle = item.col;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 4.8, 0, TWO_PI);
      ctx.fill();
      ctx.strokeStyle = pal.bg;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = pal.ink;
      ctx.font = `700 10.5px ${FONT_MONO}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillText(item.name, sp.x + 5, sp.y - 4);
    }

    ctx.restore();

    shell.metricsEl.innerHTML = `
      <span class="af-sb-metric af-sb-metric--crimson">单比 |AC|/|CB| → |A'C'|/|C'B'|:<strong>${ratioOrig.toFixed(3)} → ${ratioProj.toFixed(3)} (畸变!)</strong></span>
      <span class="af-sb-metric af-sb-metric--emerald">交比 (A,B;C,D):<strong>${crOrig.toFixed(5)}</strong></span>
      <span class="af-sb-metric af-sb-metric--accent">像交比 (A',B';C',D'):<strong>${crProj.toFixed(5)} (|Δ|=${crErr.toExponential(1)})</strong></span>
    `;
  }

  function drawVoronoiMode(ctx, width, height, pal) {
    const pad = 12;
    const box = { x: pad, y: pad + 16, w: width - pad * 2, h: height - pad * 2 - 16 };
    state.voronoiBox = box;

    ctx.fillStyle = pal.ink;
    ctx.font = `700 11.5px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('Voronoi 泰森多边形 & Delaunay 对偶三角网', pad, 6);

    ctx.fillStyle = pal.ink3;
    ctx.font = `500 10px ${FONT_SANS}`;
    ctx.textAlign = 'right';
    ctx.fillText('点击空白加点 · 拖动站点实时重构', width - pad, 7);

    const toPx = (p) => ({ x: box.x + p.x * box.w, y: box.y + p.y * box.h });
    const cells = computeVoronoiCells(state.sites, { minX: 0, minY: 0, maxX: 1, maxY: 1 });
    const del = computeDelaunayTriangulation(state.sites);

    ctx.save();
    drawRoundedRect(ctx, box.x, box.y, box.w, box.h, 8);
    ctx.clip();

    const cellPalette = [pal.accent, pal.emerald, pal.amber, pal.cyan, pal.violet, pal.crimson];

    // 1. Voronoi cells
    if (state.showVoronoi) {
      for (let i = 0; i < cells.length; i++) {
        const poly = cells[i];
        if (poly.length < 3) continue;
        ctx.beginPath();
        for (let k = 0; k < poly.length; k++) {
          const sp = toPx(poly[k]);
          if (k === 0) ctx.moveTo(sp.x, sp.y);
          else ctx.lineTo(sp.x, sp.y);
        }
        ctx.closePath();
        ctx.fillStyle = withAlpha(cellPalette[i % cellPalette.length], pal.isDark ? 0.16 : 0.11);
        ctx.fill();
        ctx.strokeStyle = withAlpha(pal.accent, 0.72);
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
    }

    // 2. Highlight one empty Delaunay circumcircle
    if (state.showCircumcircle && del.circumcircles.length > 0) {
      const idx = clamp(state.selectedTriIdx, 0, del.circumcircles.length - 1);
      const cc = del.circumcircles[idx];
      const tri = del.triangles[idx];
      const cPx = toPx({ x: cc.cx, y: cc.cy });
      // Note: x and y scales may differ slightly; draw exact ellipse in pixel space
      ctx.save();
      ctx.strokeStyle = pal.amber;
      ctx.fillStyle = withAlpha(pal.amber, 0.12);
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.ellipse(cPx.x, cPx.y, cc.r * box.w, cc.r * box.h, 0, 0, TWO_PI);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Highlight triangle & circumcenter (which is a Voronoi vertex!)
      const pa = toPx(state.sites[tri[0]]);
      const pb = toPx(state.sites[tri[1]]);
      const pc = toPx(state.sites[tri[2]]);
      ctx.fillStyle = withAlpha(pal.amber, 0.16);
      ctx.beginPath();
      ctx.moveTo(pa.x, pa.y);
      ctx.lineTo(pb.x, pb.y);
      ctx.lineTo(pc.x, pc.y);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = pal.amber;
      ctx.beginPath();
      ctx.arc(cPx.x, cPx.y, 3.6, 0, TWO_PI);
      ctx.fill();
    }

    // 3. Delaunay dual edges
    if (state.showDelaunay) {
      ctx.strokeStyle = withAlpha(pal.emerald, 0.85);
      ctx.lineWidth = 1.3;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      for (let i = 0; i < del.edges.length; i++) {
        const [u, v] = del.edges[i];
        const pu = toPx(state.sites[u]);
        const pv = toPx(state.sites[v]);
        ctx.moveTo(pu.x, pu.y);
        ctx.lineTo(pv.x, pv.y);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 4. Sites
    for (let i = 0; i < state.sites.length; i++) {
      const sp = toPx(state.sites[i]);
      ctx.fillStyle = i === state.draggingSite ? pal.crimson : pal.ink;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, i === state.draggingSite ? 6 : 4.5, 0, TWO_PI);
      ctx.fill();
      ctx.strokeStyle = pal.bg;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }

    ctx.restore();

    // Outer frame
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1;
    drawRoundedRect(ctx, box.x, box.y, box.w, box.h, 8);
    ctx.stroke();

    const eulerVal = state.sites.length - del.edges.length + del.triangles.length;
    shell.metricsEl.innerHTML = `
      <span class="af-sb-metric af-sb-metric--accent">站点数 V:<strong>${state.sites.length}</strong></span>
      <span class="af-sb-metric af-sb-metric--emerald">Delaunay 边 E / 三角 F:<strong>${del.edges.length} / ${del.triangles.length}</strong></span>
      <span class="af-sb-metric af-sb-metric--amber">平面欧拉式 V−E+F:<strong>${eulerVal} (含外区域=2)</strong></span>
    `;
  }

  function redraw() {
    const pal = readThemePalette();
    const { ctx, width, height } = setupCanvasContext(shell.canvas);
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, width, height);
    if (state.mode === 'projective') {
      drawProjectiveMode(ctx, width, height, pal);
    } else {
      drawVoronoiMode(ctx, width, height, pal);
    }
  }

  function setMode(mode) {
    state.mode = mode;
    tabBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.mode === mode));
    shell.controlsEl.querySelectorAll('[data-panel]').forEach((el) => {
      el.style.display = el.dataset.panel === mode ? '' : 'none';
    });
    if (shell.dragTipEl) {
      shell.dragTipEl.textContent = mode === 'projective' ? '拖动原像点 C / D' : '点击加点 · 拖动站点';
    }
    if (mode === 'projective') {
      shell.setFormula('(A,B;C,D) = \\frac{(x_C-x_A)(x_D-x_B)}{(x_C-x_B)(x_D-x_A)} \\equiv (A\',B\';C\',D\'), \\quad \\mathbf{x}\' \\sim H\\mathbf{x}');
      shell.setHint('调节俯仰/偏航角或拖动左图点 C/D：普通长度比严重失真，而四点交比在射影单应变换下保持绝对不变（视觉 SLAM 与单目位姿估计基石）。');
    } else {
      shell.setFormula('\\mathcal{V}(p_i)=\\{x:\\|x-p_i\\|\\le\\|x-p_j\\|\\}, \\quad \\text{Delaunay 空外接圆} \\iff \\text{Voronoi 顶点}');
      shell.setHint('点击空白区域新增站点（最多 24 个）或拖动现有站点：每个 Delaunay 三角形的外心恰好是三个相邻 Voronoi 胞腔的交点，且外接圆内不含其他站点。');
    }
    redraw();
  }

  // Pointer interactions
  function onPointerDown(e) {
    const pos = getCanvasPointerPos(shell.canvas, e);
    if (state.mode === 'projective' && state.projLeftBox) {
      const { cx, cy, scale, pStart, pEnd } = state.projLeftBox;
      const toPx = (t) => ({
        x: cx + lerp(pStart.x, pEnd.x, t) * scale,
        y: cy - lerp(pStart.y, pEnd.y, t) * scale,
      });
      const pC = toPx(state.tC);
      const pD = toPx(state.tD);
      if (Math.hypot(pos.x - pC.x, pos.y - pC.y) < 18) {
        state.draggingProjPt = 'C';
        shell.canvas.setPointerCapture?.(e.pointerId);
      } else if (Math.hypot(pos.x - pD.x, pos.y - pD.y) < 18) {
        state.draggingProjPt = 'D';
        shell.canvas.setPointerCapture?.(e.pointerId);
      }
      return;
    }

    if (state.mode === 'voronoi' && state.voronoiBox) {
      const box = state.voronoiBox;
      if (pos.x < box.x || pos.x > box.x + box.w || pos.y < box.y || pos.y > box.y + box.h) return;
      const nx = clamp((pos.x - box.x) / box.w, 0.03, 0.97);
      const ny = clamp((pos.y - box.y) / box.h, 0.03, 0.97);

      let nearest = -1;
      let bestDist = 18;
      for (let i = 0; i < state.sites.length; i++) {
        const sx = box.x + state.sites[i].x * box.w;
        const sy = box.y + state.sites[i].y * box.h;
        const d = Math.hypot(pos.x - sx, pos.y - sy);
        if (d < bestDist) {
          bestDist = d;
          nearest = i;
        }
      }
      if (nearest >= 0) {
        state.draggingSite = nearest;
        shell.canvas.setPointerCapture?.(e.pointerId);
        redraw();
      } else if (state.sites.length < 24) {
        state.sites.push({ x: nx, y: ny });
        state.draggingSite = state.sites.length - 1;
        state.selectedTriIdx = (state.selectedTriIdx + 1) % Math.max(1, state.sites.length - 2);
        shell.canvas.setPointerCapture?.(e.pointerId);
        redraw();
      }
    }
  }

  function onPointerMove(e) {
    const pos = getCanvasPointerPos(shell.canvas, e);
    if (state.mode === 'projective' && state.draggingProjPt && state.projLeftBox) {
      const { cx, cy, scale, pStart, pEnd } = state.projLeftBox;
      const gx = (pos.x - cx) / scale;
      const gy = (cy - pos.y) / scale;
      const dx = pEnd.x - pStart.x;
      const dy = pEnd.y - pStart.y;
      const t = ((gx - pStart.x) * dx + (gy - pStart.y) * dy) / (dx * dx + dy * dy);
      if (state.draggingProjPt === 'C') {
        state.tC = clamp(t, 0.14, state.tD - 0.1);
        tcSlider.value = state.tC.toFixed(2);
        tcVal.textContent = state.tC.toFixed(2);
      } else {
        state.tD = clamp(t, state.tC + 0.1, 0.86);
      }
      redraw();
      return;
    }

    if (state.mode === 'voronoi' && state.draggingSite >= 0 && state.voronoiBox) {
      const box = state.voronoiBox;
      state.sites[state.draggingSite] = {
        x: clamp((pos.x - box.x) / box.w, 0.03, 0.97),
        y: clamp((pos.y - box.y) / box.h, 0.03, 0.97),
      };
      redraw();
    }
  }

  function onPointerUp() {
    state.draggingSite = -1;
    state.draggingProjPt = null;
  }

  shell.canvas.addEventListener('pointerdown', onPointerDown);
  shell.canvas.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);

  tabBtns.forEach((btn) => btn.addEventListener('click', () => setMode(btn.dataset.mode)));
  tiltSlider.addEventListener('input', () => {
    state.tiltDeg = Number(tiltSlider.value);
    tiltVal.textContent = `${state.tiltDeg}°`;
    redraw();
  });
  yawSlider.addEventListener('input', () => {
    state.yawDeg = Number(yawSlider.value);
    yawVal.textContent = `${state.yawDeg}°`;
    redraw();
  });
  tcSlider.addEventListener('input', () => {
    state.tC = clamp(Number(tcSlider.value), 0.14, state.tD - 0.08);
    tcVal.textContent = state.tC.toFixed(2);
    redraw();
  });
  pPresetBtns.forEach((btn) =>
    btn.addEventListener('click', () => {
      const id = btn.dataset.ppreset;
      if (id === 'frontal') {
        state.tiltDeg = 20;
        state.yawDeg = 8;
      } else if (id === 'steep') {
        state.tiltDeg = 68;
        state.yawDeg = 42;
      } else {
        state.tiltDeg = 54;
        state.yawDeg = 32;
      }
      tiltSlider.value = String(state.tiltDeg);
      tiltVal.textContent = `${state.tiltDeg}°`;
      yawSlider.value = String(state.yawDeg);
      yawVal.textContent = `${state.yawDeg}°`;
      pPresetBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
      redraw();
    })
  );

  shell.controlsEl.querySelectorAll('[data-vtoggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.vtoggle;
      if (key === 'voronoi') {
        state.showVoronoi = !state.showVoronoi;
        btn.classList.toggle('is-on', state.showVoronoi);
        btn.textContent = `Voronoi 胞腔: ${state.showVoronoi ? '开' : '关'}`;
      } else if (key === 'delaunay') {
        state.showDelaunay = !state.showDelaunay;
        btn.classList.toggle('is-on', state.showDelaunay);
        btn.textContent = `Delaunay 三角: ${state.showDelaunay ? '开' : '关'}`;
      } else if (key === 'circle') {
        state.showCircumcircle = !state.showCircumcircle;
        btn.classList.toggle('is-on', state.showCircumcircle);
        btn.textContent = `空外接圆: ${state.showCircumcircle ? '开' : '关'}`;
      }
      redraw();
    });
  });

  shell.controlsEl.querySelectorAll('[data-vaction]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.dataset.vaction === 'reseed') {
        state.seedCounter += 17;
        state.sites = makeInitialSites(state.seedCounter);
      } else {
        state.sites = makeInitialSites(42);
      }
      state.selectedTriIdx = 0;
      redraw();
    });
  });

  const unbind = bindThemeAndResize(containerEl, redraw);
  redraw();

  return () => {
    shell.canvas.removeEventListener('pointerdown', onPointerDown);
    shell.canvas.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    unbind();
  };
}

// ============================================================================
// LAB 3 UI: symplectic_phase
// ============================================================================

function mountSymplecticPhaseLab(containerEl) {
  ensureLocalStyles();
  const shell = createLabShell(containerEl, {
    title: '辛几何与纤维丛实验室 · 保结构积分与平行移动和乐',
    badge: '几何 / 辛流形 & 规范曲率',
    stageClass: 'af-gd-stage',
    formula: '\\omega = dq \\wedge dp, \\quad \\Phi_h^*\\omega = \\omega \\;(\\text{Liouville 保面积}), \\quad \\Delta\\alpha = \\iint_D K\\,dA',
    hint: '模式 A 对比辛 Störmer-Verlet 积分器与显式欧拉法：Verlet 保持相空间液滴面积严格守恒与能量有界，欧拉法则迅速膨胀发散；模式 B 演示球面底空间闭环平行移动产生的和乐偏转角。',
  });

  const tabsEl = document.createElement('div');
  tabsEl.className = 'af-sb-tabs';
  tabsEl.innerHTML = `
    <button type="button" class="af-sb-tab is-active" data-mode="symplectic">辛积分 vs 欧拉 (相空间)</button>
    <button type="button" class="af-sb-tab" data-mode="holonomy">纤维丛平行移动与和乐</button>
  `;
  const badgeEl = shell.headEl.querySelector('.af-sb-badge');
  shell.headEl.insertBefore(tabsEl, badgeEl);

  function makePendulumBlob() {
    const pts = [];
    const count = 28;
    const q0 = 1.05;
    const p0 = 0.0;
    const rq = 0.34;
    const rp = 0.34;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * TWO_PI;
      pts.push({ q: q0 + rq * Math.cos(a), p: p0 + rp * Math.sin(a) });
    }
    return pts;
  }

  function makeKeplerInit() {
    const e = 0.55;
    return { x: 1 - e, y: 0, vx: 0, vy: Math.sqrt((1 + e) / (1 - e)) };
  }

  const state = {
    mode: 'symplectic',
    sysKind: 'pendulum',
    dt: 0.16,
    playing: true,
    t: 0,
    // Pendulum state
    vBlob: makePendulumBlob(),
    eBlob: makePendulumBlob(),
    vCenter: { q: 1.05, p: 0 },
    eCenter: { q: 1.05, p: 0 },
    initArea: 0,
    vEnergyHist: [],
    eEnergyHist: [],
    // Kepler state
    kv: makeKeplerInit(),
    ke: makeKeplerInit(),
    kvTrail: [],
    keTrail: [],
    // Holonomy state
    colatDeg: 78,
    dPhiDeg: 90,
    holoProgress: 1.0,
    holoPlaying: true,
  };

  function resetSymplectic() {
    state.t = 0;
    state.vBlob = makePendulumBlob();
    state.eBlob = makePendulumBlob();
    state.initArea = computePolygonArea(state.vBlob);
    state.vCenter = { q: 1.05, p: 0 };
    state.eCenter = { q: 1.05, p: 0 };
    state.vEnergyHist = [hamiltonianPendulum(1.05, 0)];
    state.eEnergyHist = [hamiltonianPendulum(1.05, 0)];

    state.kv = makeKeplerInit();
    state.ke = makeKeplerInit();
    state.kvTrail = [{ x: state.kv.x, y: state.kv.y }];
    state.keTrail = [{ x: state.ke.x, y: state.ke.y }];
  }
  resetSymplectic();

  shell.controlsEl.innerHTML = `
    <div class="af-sb-presets" data-panel="symplectic">
      <button type="button" class="af-sb-btn is-active" data-sys="pendulum">非线性摆 (刘维尔面积)</button>
      <button type="button" class="af-sb-btn" data-sys="kepler">开普勒轨道</button>
      <button type="button" class="af-sb-btn is-on" data-action="toggle-play">暂停</button>
      <button type="button" class="af-sb-btn" data-action="reset-symp">重置</button>
    </div>
    <div class="af-sb-ctrl" data-panel="symplectic">
      <label>时间步长 Δt</label>
      <input type="range" data-input="dt" min="0.06" max="0.34" step="0.02" value="${state.dt}" />
      <span class="af-sb-val" data-val="dt">${state.dt.toFixed(2)}</span>
    </div>

    <div class="af-sb-ctrl" data-panel="holonomy" style="display:none">
      <label>余纬 θ₀</label>
      <input type="range" data-input="colat" min="20" max="90" step="2" value="${state.colatDeg}" />
      <span class="af-sb-val" data-val="colat">${state.colatDeg}°</span>
    </div>
    <div class="af-sb-ctrl" data-panel="holonomy" style="display:none">
      <label>经度跨度 Δφ</label>
      <input type="range" data-input="dPhi" min="20" max="180" step="5" value="${state.dPhiDeg}" />
      <span class="af-sb-val" data-val="dPhi">${state.dPhiDeg}°</span>
    </div>
    <div class="af-sb-presets" data-panel="holonomy" style="display:none">
      <button type="button" class="af-sb-btn is-on" data-action="toggle-holo">动画: 开</button>
      <button type="button" class="af-sb-btn" data-hpreset="octant">正八分球 (90°)</button>
    </div>
  `;

  const tabBtns = Array.from(tabsEl.querySelectorAll('.af-sb-tab'));
  const sysBtns = Array.from(shell.controlsEl.querySelectorAll('[data-sys]'));
  const playBtn = shell.controlsEl.querySelector('[data-action="toggle-play"]');
  const resetBtn = shell.controlsEl.querySelector('[data-action="reset-symp"]');
  const dtSlider = shell.controlsEl.querySelector('[data-input="dt"]');
  const dtVal = shell.controlsEl.querySelector('[data-val="dt"]');
  const colatSlider = shell.controlsEl.querySelector('[data-input="colat"]');
  const colatVal = shell.controlsEl.querySelector('[data-val="colat"]');
  const dPhiSlider = shell.controlsEl.querySelector('[data-input="dPhi"]');
  const dPhiVal = shell.controlsEl.querySelector('[data-val="dPhi"]');
  const holoPlayBtn = shell.controlsEl.querySelector('[data-action="toggle-holo"]');
  const octantBtn = shell.controlsEl.querySelector('[data-hpreset="octant"]');

  function stepSimulation() {
    if (state.mode === 'symplectic' && state.playing) {
      const dt = state.dt;
      if (state.sysKind === 'pendulum') {
        state.vBlob = state.vBlob.map((pt) => stepSymplecticVerlet(pt.q, pt.p, dt));
        // Clamp Euler slightly if wildly diverged to keep numbers finite
        state.eBlob = state.eBlob.map((pt) =>
          Math.abs(pt.p) < 12 ? stepExplicitEuler(pt.q, pt.p, dt) : pt
        );
        state.vCenter = stepSymplecticVerlet(state.vCenter.q, state.vCenter.p, dt);
        if (Math.abs(state.eCenter.p) < 12) {
          state.eCenter = stepExplicitEuler(state.eCenter.q, state.eCenter.p, dt);
        }
        state.t += dt;
        state.vEnergyHist.push(hamiltonianPendulum(state.vCenter.q, state.vCenter.p));
        state.eEnergyHist.push(hamiltonianPendulum(state.eCenter.q, state.eCenter.p));
        if (state.vEnergyHist.length > 160) {
          state.vEnergyHist.shift();
          state.eEnergyHist.shift();
        }
        if (state.t > 45) resetSymplectic();
      } else {
        const kdt = dt * 0.35;
        state.kv = stepKeplerVerlet(state.kv, kdt);
        if (Math.hypot(state.ke.x, state.ke.y) < 10) {
          state.ke = stepKeplerEuler(state.ke, kdt);
        }
        state.t += kdt;
        state.kvTrail.push({ x: state.kv.x, y: state.kv.y });
        state.keTrail.push({ x: state.ke.x, y: state.ke.y });
        if (state.kvTrail.length > 260) {
          state.kvTrail.shift();
          state.keTrail.shift();
        }
        state.vEnergyHist.push(keplerEnergy(state.kv));
        state.eEnergyHist.push(keplerEnergy(state.ke));
        if (state.vEnergyHist.length > 160) {
          state.vEnergyHist.shift();
          state.eEnergyHist.shift();
        }
      }
    } else if (state.mode === 'holonomy' && state.holoPlaying) {
      state.holoProgress = (state.holoProgress + 0.0055) % 1.0;
    }
  }

  function drawSymplecticMode(ctx, width, height, pal) {
    const stacked = width < 500;
    const pad = stacked ? 12 : 16;
    const boxL = stacked
      ? { x: pad, y: pad + 10, w: width - pad * 2, h: height * 0.56 - pad }
      : { x: pad, y: pad + 12, w: width * 0.57 - pad * 1.4, h: height - pad * 2 - 16 };
    const boxR = stacked
      ? { x: pad, y: height * 0.6 + 8, w: width - pad * 2, h: height * 0.38 - pad }
      : { x: width * 0.6, y: pad + 12, w: width * 0.4 - pad, h: height - pad * 2 - 16 };

    if (stacked) {
      drawPanelDivider(ctx, pad, height * 0.58, width - pad, height * 0.58, pal);
    } else {
      drawPanelDivider(ctx, width * 0.585, pad, width * 0.585, height - pad, pal);
    }

    if (state.sysKind === 'pendulum') {
      ctx.fillStyle = pal.ink;
      ctx.font = `700 11.5px ${FONT_SANS}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('非线性摆相空间 (q, p) · 刘维尔液滴演化', boxL.x, boxL.y - 2);

      const cx = boxL.x + boxL.w * 0.5;
      const cy = boxL.y + 18 + (boxL.h - 22) * 0.5;
      const sx = (boxL.w - 28) / (2.4 * Math.PI);
      const sy = (boxL.h - 32) / 5.4;
      const toPx = (q, p) => ({ x: cx + q * sx, y: cy - p * sy });

      ctx.save();
      ctx.beginPath();
      ctx.rect(boxL.x, boxL.y + 16, boxL.w, boxL.h - 16);
      ctx.clip();

      // Background Hamiltonian energy contours
      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 1;
      for (const E of [0.4, 1.0, 1.8, 2.0, 2.8]) {
        ctx.beginPath();
        let started = false;
        for (let i = -90; i <= 90; i++) {
          const q = (i / 90) * Math.PI * 1.15;
          const p2 = 2 * (E - (1 - Math.cos(q)));
          if (p2 >= 0) {
            const pt = toPx(q, Math.sqrt(p2));
            if (!started) {
              ctx.moveTo(pt.x, pt.y);
              started = true;
            } else ctx.lineTo(pt.x, pt.y);
          } else {
            started = false;
          }
        }
        ctx.stroke();
        ctx.beginPath();
        started = false;
        for (let i = -90; i <= 90; i++) {
          const q = (i / 90) * Math.PI * 1.15;
          const p2 = 2 * (E - (1 - Math.cos(q)));
          if (p2 >= 0) {
            const pt = toPx(q, -Math.sqrt(p2));
            if (!started) {
              ctx.moveTo(pt.x, pt.y);
              started = true;
            } else ctx.lineTo(pt.x, pt.y);
          } else {
            started = false;
          }
        }
        ctx.stroke();
      }

      // Axes
      ctx.strokeStyle = pal.axis;
      ctx.beginPath();
      ctx.moveTo(boxL.x, cy);
      ctx.lineTo(boxL.x + boxL.w, cy);
      ctx.moveTo(cx, boxL.y + 16);
      ctx.lineTo(cx, boxL.y + boxL.h);
      ctx.stroke();

      // Draw Euler blob (crimson)
      ctx.beginPath();
      for (let i = 0; i < state.eBlob.length; i++) {
        const pt = toPx(state.eBlob[i].q, state.eBlob[i].p);
        if (i === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.closePath();
      ctx.fillStyle = withAlpha(pal.crimson, 0.2);
      ctx.fill();
      ctx.strokeStyle = pal.crimson;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Draw Verlet blob (emerald)
      ctx.beginPath();
      for (let i = 0; i < state.vBlob.length; i++) {
        const pt = toPx(state.vBlob[i].q, state.vBlob[i].p);
        if (i === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.closePath();
      ctx.fillStyle = withAlpha(pal.emerald, 0.34);
      ctx.fill();
      ctx.strokeStyle = pal.emerald;
      ctx.lineWidth = 2.1;
      ctx.stroke();

      ctx.restore();

      // RIGHT: Energy H(t) drift chart
      drawEnergyHistory(ctx, boxR, pal, '哈密顿能量 H(t) 对比', 0, Math.max(2.6, Math.min(8, Math.max(...state.eEnergyHist) * 1.1)));

      const vArea = computePolygonArea(state.vBlob);
      const eArea = computePolygonArea(state.eBlob);
      const vE = state.vEnergyHist[state.vEnergyHist.length - 1] ?? 0;
      const eE = state.eEnergyHist[state.eEnergyHist.length - 1] ?? 0;
      shell.metricsEl.innerHTML = `
        <span class="af-sb-metric af-sb-metric--emerald">Verlet 面积比:<strong>${(vArea / Math.max(1e-6, state.initArea)).toFixed(3)}×</strong></span>
        <span class="af-sb-metric af-sb-metric--crimson">欧拉面积比:<strong>${(eArea / Math.max(1e-6, state.initArea)).toFixed(2)}×</strong></span>
        <span class="af-sb-metric af-sb-metric--accent">H_Verlet / H_Euler:<strong>${vE.toFixed(3)} / ${eE.toFixed(3)}</strong></span>
      `;
    } else {
      // KEPLER ORBIT MODE
      ctx.fillStyle = pal.ink;
      ctx.font = `700 11.5px ${FONT_SANS}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('开普勒二体轨道 · Verlet 保结构 vs 欧拉逃逸', boxL.x, boxL.y - 2);

      const cx = boxL.x + boxL.w * 0.62;
      const cy = boxL.y + 18 + (boxL.h - 22) * 0.5;
      const scale = Math.min(boxL.w * 0.3, boxL.h * 0.34);
      const toPx = (x, y) => ({ x: cx + x * scale, y: cy - y * scale });

      ctx.save();
      ctx.beginPath();
      ctx.rect(boxL.x, boxL.y + 16, boxL.w, boxL.h - 16);
      ctx.clip();

      // Sun at origin
      ctx.fillStyle = pal.amber;
      ctx.beginPath();
      ctx.arc(cx, cy, 6, 0, TWO_PI);
      ctx.fill();

      // Euler trail
      ctx.strokeStyle = withAlpha(pal.crimson, 0.78);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      state.keTrail.forEach((p, idx) => {
        const sp = toPx(p.x, p.y);
        if (idx === 0) ctx.moveTo(sp.x, sp.y);
        else ctx.lineTo(sp.x, sp.y);
      });
      ctx.stroke();

      // Verlet trail
      ctx.strokeStyle = pal.emerald;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      state.kvTrail.forEach((p, idx) => {
        const sp = toPx(p.x, p.y);
        if (idx === 0) ctx.moveTo(sp.x, sp.y);
        else ctx.lineTo(sp.x, sp.y);
      });
      ctx.stroke();

      // Current planets
      const pv = toPx(state.kv.x, state.kv.y);
      ctx.fillStyle = pal.emerald;
      ctx.beginPath();
      ctx.arc(pv.x, pv.y, 4.5, 0, TWO_PI);
      ctx.fill();

      const pe = toPx(state.ke.x, state.ke.y);
      ctx.fillStyle = pal.crimson;
      ctx.beginPath();
      ctx.arc(pe.x, pe.y, 4.2, 0, TWO_PI);
      ctx.fill();

      ctx.restore();

      drawEnergyHistory(ctx, boxR, pal, '轨道总能量 E(t) (精确=-0.5)', -0.75, 0.25);

      const vE = keplerEnergy(state.kv);
      const eE = keplerEnergy(state.ke);
      const vL = keplerAngularMomentum(state.kv);
      const eL = keplerAngularMomentum(state.ke);
      shell.metricsEl.innerHTML = `
        <span class="af-sb-metric af-sb-metric--emerald">Verlet E / L:<strong>${vE.toFixed(4)} / ${vL.toFixed(4)}</strong></span>
        <span class="af-sb-metric af-sb-metric--crimson">欧拉 E / L:<strong>${eE.toFixed(3)} / ${eL.toFixed(3)}</strong></span>
      `;
    }
  }

  function drawEnergyHistory(ctx, box, pal, title, yMin, yMax) {
    ctx.fillStyle = pal.ink;
    ctx.font = `700 11px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(title, box.x, box.y - 2);

    const px = box.x + 28;
    const py = box.y + 18;
    const pw = Math.max(60, box.w - 34);
    const ph = Math.max(50, box.h - 34);

    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px, py + ph);
    ctx.lineTo(px + pw, py + ph);
    ctx.stroke();

    const mapY = (val) => py + ph - clamp((val - yMin) / Math.max(1e-6, yMax - yMin), 0, 1) * ph;

    // Initial energy dashed baseline
    const e0 = state.vEnergyHist[0] ?? 0;
    const y0 = mapY(e0);
    ctx.strokeStyle = withAlpha(pal.ink3, 0.5);
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(px, y0);
    ctx.lineTo(px + pw, y0);
    ctx.stroke();
    ctx.setLineDash([]);

    const drawSeries = (arr, color, lw) => {
      if (arr.length < 2) return;
      ctx.strokeStyle = color;
      ctx.lineWidth = lw;
      ctx.beginPath();
      for (let i = 0; i < arr.length; i++) {
        const sx = px + (i / (arr.length - 1)) * pw;
        const sy = mapY(arr[i]);
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
    };

    drawSeries(state.eEnergyHist, pal.crimson, 1.6);
    drawSeries(state.vEnergyHist, pal.emerald, 2.2);

    // Legend
    ctx.font = `600 9.5px ${FONT_SANS}`;
    ctx.fillStyle = pal.emerald;
    ctx.textAlign = 'left';
    ctx.fillText('■ Verlet (辛)', px + 4, py + ph + 4);
    ctx.fillStyle = pal.crimson;
    ctx.fillText('■ 显式欧拉', px + 76, py + ph + 4);
  }

  function drawHolonomyMode(ctx, width, height, pal) {
    const stacked = width < 500;
    const pad = stacked ? 12 : 16;
    const boxL = stacked
      ? { x: pad, y: pad + 10, w: width - pad * 2, h: height * 0.55 - pad }
      : { x: pad, y: pad + 12, w: width * 0.56 - pad * 1.4, h: height - pad * 2 - 16 };
    const boxR = stacked
      ? { x: pad, y: height * 0.59 + 8, w: width - pad * 2, h: height * 0.39 - pad }
      : { x: width * 0.59, y: pad + 12, w: width * 0.41 - pad, h: height - pad * 2 - 16 };

    if (stacked) {
      drawPanelDivider(ctx, pad, height * 0.57, width - pad, height * 0.57, pal);
    } else {
      drawPanelDivider(ctx, width * 0.575, pad, width * 0.575, height - pad, pal);
    }

    const colatRad = (state.colatDeg * Math.PI) / 180;
    const dPhiRad = (state.dPhiDeg * Math.PI) / 180;
    const holo = computeSphericalHolonomy(colatRad, dPhiRad, state.holoProgress);

    // LEFT: 3D Sphere S^2 with base loop & parallel-transported vector
    ctx.fillStyle = pal.ink;
    ctx.font = `700 11.5px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('底空间 S² 闭环平行移动', boxL.x, boxL.y - 2);

    const cx = boxL.x + boxL.w * 0.5;
    const cy = boxL.y + 16 + (boxL.h - 20) * 0.52;
    const R = Math.max(46, Math.min(boxL.w - 30, boxL.h - 32) * 0.45);

    // Isometric camera rotation looking from front-right-above
    const camYaw = -0.58;
    const camPitch = 0.46;
    const cyw = Math.cos(camYaw);
    const syw = Math.sin(camYaw);
    const cp = Math.cos(camPitch);
    const sp = Math.sin(camPitch);

    const proj3D = (v) => {
      // Rotate around z by camYaw, then tilt around x by camPitch
      const x1 = v.x * cyw - v.y * syw;
      const y1 = v.x * syw + v.y * cyw;
      const z1 = v.z;
      const sx = x1;
      const sy = z1 * cp - y1 * sp;
      const depth = y1 * cp + z1 * sp;
      return { x: cx + sx * R, y: cy - sy * R, depth };
    };

    // Sphere silhouette
    const grad = ctx.createRadialGradient(cx - R * 0.3, cy - R * 0.32, R * 0.1, cx, cy, R);
    grad.addColorStop(0, withAlpha(pal.accent, pal.isDark ? 0.16 : 0.08));
    grad.addColorStop(1, withAlpha(pal.bgSubtle, 0.85));
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, TWO_PI);
    ctx.fill();
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1.3;
    ctx.stroke();

    // Subtle latitude & meridian wireframe
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 0.8;
    for (const lat of [Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4]) {
      ctx.beginPath();
      let started = false;
      for (let i = 0; i <= 60; i++) {
        const ph = (i / 60) * TWO_PI;
        const p = proj3D({ x: Math.sin(lat) * Math.cos(ph), y: Math.sin(lat) * Math.sin(ph), z: Math.cos(lat) });
        if (p.depth > -0.15) {
          if (!started) {
            ctx.moveTo(p.x, p.y);
            started = true;
          } else ctx.lineTo(p.x, p.y);
        } else started = false;
      }
      ctx.stroke();
    }

    // Shaded enclosed spherical patch D
    const patchPts = [];
    for (let i = 0; i <= 18; i++) {
      const th = (i / 18) * colatRad;
      patchPts.push(proj3D({ x: Math.sin(th), y: 0, z: Math.cos(th) }));
    }
    for (let i = 1; i <= 24; i++) {
      const ph = (i / 24) * dPhiRad;
      patchPts.push(proj3D({ x: Math.sin(colatRad) * Math.cos(ph), y: Math.sin(colatRad) * Math.sin(ph), z: Math.cos(colatRad) }));
    }
    for (let i = 1; i <= 18; i++) {
      const th = (1 - i / 18) * colatRad;
      patchPts.push(proj3D({ x: Math.sin(th) * Math.cos(dPhiRad), y: Math.sin(th) * Math.sin(dPhiRad), z: Math.cos(th) }));
    }
    ctx.beginPath();
    patchPts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();
    ctx.fillStyle = withAlpha(pal.accent, 0.22);
    ctx.fill();
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Draw initial vector at North Pole (dashed emerald)
    const np = proj3D({ x: 0, y: 0, z: 1 });
    const vInitTip = proj3D({ x: 0.42, y: 0, z: 1 });
    ctx.strokeStyle = pal.emerald;
    ctx.lineWidth = 2;
    ctx.setLineDash([3, 2]);
    ctx.beginPath();
    ctx.moveTo(np.x, np.y);
    ctx.lineTo(vInitTip.x, vInitTip.y);
    ctx.stroke();
    ctx.setLineDash([]);
    drawArrowHead(ctx, vInitTip.x, vInitTip.y, Math.atan2(vInitTip.y - np.y, vInitTip.x - np.x), 7, pal.emerald);

    // Draw currently transported tangent vector along loop
    const curBase = proj3D(holo.position3D);
    const vScale = 0.44;
    const curTip = proj3D({
      x: holo.position3D.x + holo.tangentVec3D.x * vScale,
      y: holo.position3D.y + holo.tangentVec3D.y * vScale,
      z: holo.position3D.z + holo.tangentVec3D.z * vScale,
    });
    ctx.strokeStyle = pal.crimson;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(curBase.x, curBase.y);
    ctx.lineTo(curTip.x, curTip.y);
    ctx.stroke();
    drawArrowHead(ctx, curTip.x, curTip.y, Math.atan2(curTip.y - curBase.y, curTip.x - curBase.x), 8.5, pal.crimson);

    ctx.fillStyle = pal.crimson;
    ctx.beginPath();
    ctx.arc(curBase.x, curBase.y, 4, 0, TWO_PI);
    ctx.fill();

    // RIGHT: Fiber SO(2) / U(1) Holonomy Phase Dial
    ctx.fillStyle = pal.ink;
    ctx.font = `700 11px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('纤维 SO(2) 和乐偏转角 Δα', boxR.x, boxR.y - 2);

    const dCx = boxR.x + boxR.w * 0.5;
    const dCy = boxR.y + 16 + (boxR.h - 22) * 0.52;
    const dR = Math.max(32, Math.min(boxR.w - 32, boxR.h - 38) * 0.44);

    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(dCx, dCy, dR, 0, TWO_PI);
    ctx.stroke();

    // Filled wedge for accumulated holonomy angle
    ctx.fillStyle = withAlpha(pal.amber, 0.25);
    ctx.beginPath();
    ctx.moveTo(dCx, dCy);
    ctx.arc(dCx, dCy, dR, 0, -holo.accumulatedHolonomy, true);
    ctx.closePath();
    ctx.fill();

    // Initial vector (angle 0)
    ctx.strokeStyle = pal.emerald;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(dCx, dCy);
    ctx.lineTo(dCx + dR, dCy);
    ctx.stroke();
    drawArrowHead(ctx, dCx + dR, dCy, 0, 7, pal.emerald);

    // Parallel transported angle
    const ang = -holo.accumulatedHolonomy;
    const tx = dCx + dR * Math.cos(ang);
    const ty = dCy + dR * Math.sin(ang);
    ctx.strokeStyle = pal.crimson;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(dCx, dCy);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    drawArrowHead(ctx, tx, ty, ang, 8, pal.crimson);

    drawPillTag(
      ctx,
      dCx,
      dCy + dR + 13,
      `Δα = ${holo.holonomyDeg.toFixed(1)}°`,
      withAlpha(pal.amber, 0.16),
      pal.amber,
      pal.amber
    );

    shell.metricsEl.innerHTML = `
      <span class="af-sb-metric af-sb-metric--accent">立体角曲率通量 ∬KdA:<strong>${holo.enclosedSolidAngle.toFixed(4)} sr</strong></span>
      <span class="af-sb-metric af-sb-metric--crimson">和乐偏转角 Δα:<strong>${holo.holonomyDeg.toFixed(2)}°</strong></span>
      <span class="af-sb-metric af-sb-metric--emerald">公式检验 Δφ(1−cosθ₀):<strong>${holo.holonomyRad.toFixed(4)} rad</strong></span>
    `;
  }

  function redraw() {
    const pal = readThemePalette();
    const { ctx, width, height } = setupCanvasContext(shell.canvas);
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, width, height);
    if (state.mode === 'symplectic') {
      drawSymplecticMode(ctx, width, height, pal);
    } else {
      drawHolonomyMode(ctx, width, height, pal);
    }
  }

  function setMode(mode) {
    state.mode = mode;
    tabBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.mode === mode));
    shell.controlsEl.querySelectorAll('[data-panel]').forEach((el) => {
      el.style.display = el.dataset.panel === mode ? '' : 'none';
    });
    if (mode === 'symplectic') {
      shell.setFormula('\\omega = dq\\wedge dp,\\quad \\Phi_h^*\\omega=\\omega\\;(\\text{Störmer-Verlet 辛保面积}),\\quad \\det J_{\\text{Euler}} > 1');
      shell.setHint('观察绿色辛积分液滴在相空间沿等能面剪切但面积严格不变，红色显式欧拉液滴却不断膨胀发散；切至开普勒模式可对比轨道长期能量守恒。');
    } else {
      shell.setFormula('\\Delta\\alpha = \\oint_\\gamma A = \\iint_D F = \\Delta\\phi(1-\\cos\\theta_0)\\quad (\\text{Ambrose-Singer 曲率-和乐定理})');
      shell.setHint('调节闭环余纬 θ₀ 与经度跨度 Δφ：矢量沿弯曲球面闭环平行移动一周后，在纤维 SO(2) 中偏转的和乐角恰好等于闭环包围的高斯曲率通量！');
    }
    redraw();
  }

  tabBtns.forEach((btn) => btn.addEventListener('click', () => setMode(btn.dataset.mode)));
  sysBtns.forEach((btn) =>
    btn.addEventListener('click', () => {
      state.sysKind = btn.dataset.sys;
      sysBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
      resetSymplectic();
      redraw();
    })
  );
  playBtn.addEventListener('click', () => {
    state.playing = !state.playing;
    playBtn.classList.toggle('is-on', state.playing);
    playBtn.textContent = state.playing ? '暂停' : '继续';
  });
  resetBtn.addEventListener('click', () => {
    resetSymplectic();
    redraw();
  });
  dtSlider.addEventListener('input', () => {
    state.dt = Number(dtSlider.value);
    dtVal.textContent = state.dt.toFixed(2);
    resetSymplectic();
    redraw();
  });
  colatSlider.addEventListener('input', () => {
    state.colatDeg = Number(colatSlider.value);
    colatVal.textContent = `${state.colatDeg}°`;
    redraw();
  });
  dPhiSlider.addEventListener('input', () => {
    state.dPhiDeg = Number(dPhiSlider.value);
    dPhiVal.textContent = `${state.dPhiDeg}°`;
    redraw();
  });
  holoPlayBtn.addEventListener('click', () => {
    state.holoPlaying = !state.holoPlaying;
    holoPlayBtn.classList.toggle('is-on', state.holoPlaying);
    holoPlayBtn.textContent = `动画: ${state.holoPlaying ? '开' : '关'}`;
  });
  octantBtn.addEventListener('click', () => {
    state.colatDeg = 90;
    state.dPhiDeg = 90;
    state.holoProgress = 1.0;
    colatSlider.value = '90';
    colatVal.textContent = '90°';
    dPhiSlider.value = '90';
    dPhiVal.textContent = '90°';
    redraw();
  });

  let rafId = 0;
  let disposed = false;
  let frameCount = 0;

  function tick() {
    if (disposed) return;
    frameCount += 1;
    if (frameCount % 2 === 0) {
      stepSimulation();
      redraw();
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
// LAB 4 UI: laplace_z_control
// ============================================================================

function mountLaplaceZControlLab(containerEl) {
  ensureLocalStyles();
  const shell = createLabShell(containerEl, {
    title: '变换与控制实验室 · s-平面极点与 z-平面离散滤波器',
    badge: '控制 / Laplace & Z-变换',
    stageClass: 'af-gd-stage',
    dragTip: '直接拖动 s/z 平面极点 ×',
    formula: 'H(s) = \\frac{\\omega_n^2}{s^2 + 2\\zeta\\omega_n s + \\omega_n^2}, \\quad s_{1,2} = -\\zeta\\omega_n \\pm \\omega_n\\sqrt{\\zeta^2 - 1}',
    hint: '直接拖动左图 s-平面复极点 ×（或滑块调节 ζ、ω_n），实时联动右图时域阶跃/脉冲响应；切至模式 B 拖动 z-平面极点穿越单位圆 |z|=1，见证离散系统失稳！',
  });

  const tabsEl = document.createElement('div');
  tabsEl.className = 'af-sb-tabs';
  tabsEl.innerHTML = `
    <button type="button" class="af-sb-tab is-active" data-mode="s_plane">s-平面极点 & 时域响应</button>
    <button type="button" class="af-sb-tab" data-mode="z_plane">z-平面单位圆 & 离散滤波</button>
  `;
  const badgeEl = shell.headEl.querySelector('.af-sb-badge');
  shell.headEl.insertBefore(tabsEl, badgeEl);

  const state = {
    mode: 's_plane',
    zeta: 0.28,
    wn: 2.8,
    respKind: 'step',
    zR: 0.84,
    zOmegaNorm: 0.35, // fraction of pi
    filterType: 'bandpass',
    draggingPole: false,
    planeBox: null,
  };

  shell.controlsEl.innerHTML = `
    <div class="af-sb-ctrl" data-panel="s_plane">
      <label>阻尼比 ζ</label>
      <input type="range" data-input="zeta" min="-0.22" max="1.80" step="0.02" value="${state.zeta}" />
      <span class="af-sb-val" data-val="zeta">${state.zeta.toFixed(2)}</span>
    </div>
    <div class="af-sb-ctrl" data-panel="s_plane">
      <label>自然频率 ω_n</label>
      <input type="range" data-input="wn" min="0.8" max="5.0" step="0.1" value="${state.wn}" />
      <span class="af-sb-val" data-val="wn">${state.wn.toFixed(1)}</span>
    </div>
    <div class="af-sb-presets" data-panel="s_plane">
      <button type="button" class="af-sb-btn is-active" data-resp="step">阶跃响应</button>
      <button type="button" class="af-sb-btn" data-resp="impulse">脉冲响应</button>
      <button type="button" class="af-sb-btn" data-spreset="0.25">欠阻尼</button>
      <button type="button" class="af-sb-btn" data-spreset="1.0">临界阻尼</button>
      <button type="button" class="af-sb-btn" data-spreset="-0.12">右半平面失稳</button>
    </div>

    <div class="af-sb-ctrl" data-panel="z_plane" style="display:none">
      <label>极点半径 r</label>
      <input type="range" data-input="zR" min="0.15" max="1.12" step="0.01" value="${state.zR}" />
      <span class="af-sb-val" data-val="zR">${state.zR.toFixed(2)}</span>
    </div>
    <div class="af-sb-ctrl" data-panel="z_plane" style="display:none">
      <label>谐振角 ω₀/π</label>
      <input type="range" data-input="zW" min="0.08" max="0.92" step="0.02" value="${state.zOmegaNorm}" />
      <span class="af-sb-val" data-val="zW">${state.zOmegaNorm.toFixed(2)}π</span>
    </div>
    <div class="af-sb-presets" data-panel="z_plane" style="display:none">
      <button type="button" class="af-sb-btn is-active" data-ftype="bandpass">带通谐振</button>
      <button type="button" class="af-sb-btn" data-ftype="lowpass">低通滤波</button>
      <button type="button" class="af-sb-btn" data-ftype="notch">陷波滤波</button>
    </div>
  `;

  const tabBtns = Array.from(tabsEl.querySelectorAll('.af-sb-tab'));
  const zetaSlider = shell.controlsEl.querySelector('[data-input="zeta"]');
  const zetaVal = shell.controlsEl.querySelector('[data-val="zeta"]');
  const wnSlider = shell.controlsEl.querySelector('[data-input="wn"]');
  const wnVal = shell.controlsEl.querySelector('[data-val="wn"]');
  const respBtns = Array.from(shell.controlsEl.querySelectorAll('[data-resp]'));
  const zRSlider = shell.controlsEl.querySelector('[data-input="zR"]');
  const zRVal = shell.controlsEl.querySelector('[data-val="zR"]');
  const zWSlider = shell.controlsEl.querySelector('[data-input="zW"]');
  const zWVal = shell.controlsEl.querySelector('[data-val="zW"]');
  const ftypeBtns = Array.from(shell.controlsEl.querySelectorAll('[data-ftype]'));

  function drawSPlaneMode(ctx, width, height, pal) {
    const stacked = width < 500;
    const pad = stacked ? 12 : 16;
    const boxL = stacked
      ? { x: pad, y: pad + 10, w: width - pad * 2, h: height * 0.46 - pad }
      : { x: pad, y: pad + 12, w: width * 0.44 - pad * 1.4, h: height - pad * 2 - 16 };
    const boxR = stacked
      ? { x: pad, y: height * 0.51 + 10, w: width - pad * 2, h: height * 0.47 - pad }
      : { x: width * 0.47, y: pad + 12, w: width * 0.53 - pad, h: height - pad * 2 - 16 };

    if (stacked) {
      drawPanelDivider(ctx, pad, height * 0.49, width - pad, height * 0.49, pal);
    } else {
      drawPanelDivider(ctx, width * 0.455, pad, width * 0.455, height - pad, pal);
    }

    const poles = computeSecondOrderPoles(state.zeta, state.wn);

    // LEFT: s-plane
    ctx.fillStyle = pal.ink;
    ctx.font = `700 11.5px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('s-复平面极点分布 (拖动 ×)', boxL.x, boxL.y - 2);

    const sx0 = boxL.x + 12;
    const sy0 = boxL.y + 18;
    const sw = boxL.w - 20;
    const sh = boxL.h - 24;
    // Domain: sigma in [-6.5, 2.2], omega in [-5.2, 5.2]
    const reMin = -6.5;
    const reMax = 2.2;
    const imMax = 5.2;
    const toPx = (re, im) => ({
      x: sx0 + ((re - reMin) / (reMax - reMin)) * sw,
      y: sy0 + (0.5 - im / (2 * imMax)) * sh,
    });
    state.planeBox = { kind: 's', sx0, sy0, sw, sh, reMin, reMax, imMax };

    const origin = toPx(0, 0);

    // Stability half-plane shading
    ctx.fillStyle = withAlpha(pal.emerald, pal.isDark ? 0.08 : 0.06);
    ctx.fillRect(sx0, sy0, origin.x - sx0, sh);
    ctx.fillStyle = withAlpha(pal.crimson, pal.isDark ? 0.11 : 0.07);
    ctx.fillRect(origin.x, sy0, sx0 + sw - origin.x, sh);

    // Constant-wn semicircle
    ctx.save();
    ctx.beginPath();
    ctx.rect(sx0, sy0, sw, sh);
    ctx.clip();
    const rx = (state.wn / (reMax - reMin)) * sw;
    const ry = (state.wn / (2 * imMax)) * sh;
    ctx.strokeStyle = withAlpha(pal.accent, 0.25);
    ctx.setLineDash([3, 3]);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(origin.x, origin.y, rx, ry, 0, Math.PI * 0.5, Math.PI * 1.5);
    ctx.stroke();
    ctx.setLineDash([]);

    // Axes
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(sx0, origin.y);
    ctx.lineTo(sx0 + sw, origin.y);
    ctx.moveTo(origin.x, sy0);
    ctx.lineTo(origin.x, sy0 + sh);
    ctx.stroke();

    // Draw poles X
    const poleCol = poles.stable ? pal.accent : pal.crimson;
    const drawCross = (p) => {
      const sp = toPx(p.re, p.im);
      ctx.strokeStyle = poleCol;
      ctx.lineWidth = 2.6;
      const r = 6;
      ctx.beginPath();
      ctx.moveTo(sp.x - r, sp.y - r);
      ctx.lineTo(sp.x + r, sp.y + r);
      ctx.moveTo(sp.x + r, sp.y - r);
      ctx.lineTo(sp.x - r, sp.y + r);
      ctx.stroke();
    };
    drawCross(poles.p1);
    drawCross(poles.p2);

    ctx.fillStyle = pal.emerald;
    ctx.font = `600 9.5px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('稳定 Re(s)<0', sx0 + 4, sy0 + 4);
    ctx.fillStyle = pal.crimson;
    ctx.textAlign = 'right';
    ctx.fillText('失稳', sx0 + sw - 4, sy0 + 4);

    ctx.restore();

    // RIGHT: Time-domain response y(t)
    const isStep = state.respKind === 'step';
    ctx.fillStyle = pal.ink;
    ctx.font = `700 11.5px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(isStep ? '时域单位阶跃响应 y(t)' : '时域单位脉冲响应 h(t)', boxR.x, boxR.y - 2);

    const regimeMap = {
      underdamped: '欠阻尼振荡',
      critical: '临界阻尼',
      overdamped: '过阻尼',
      undamped: '等幅振荡',
      unstable: '发散不稳定',
    };
    ctx.fillStyle = poles.stable ? pal.emerald : pal.crimson;
    ctx.font = `700 10px ${FONT_SANS}`;
    ctx.textAlign = 'right';
    ctx.fillText(regimeMap[poles.regime] || '', boxR.x + boxR.w, boxR.y - 1);

    const px = boxR.x + 28;
    const py = boxR.y + 18;
    const pw = Math.max(80, boxR.w - 36);
    const ph = Math.max(60, boxR.h - 36);
    const tMax = 8.0;
    const yLo = isStep ? -0.6 : -2.2;
    const yHi = isStep ? 2.2 : 2.6;
    const mapX = (t) => px + (t / tMax) * pw;
    const mapY = (y) => py + ph - ((clamp(y, yLo, yHi) - yLo) / (yHi - yLo)) * ph;

    // Grid & reference lines
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    const yZero = mapY(0);
    ctx.beginPath();
    ctx.moveTo(px, yZero);
    ctx.lineTo(px + pw, yZero);
    ctx.stroke();

    if (isStep) {
      const yOne = mapY(1);
      ctx.strokeStyle = withAlpha(pal.emerald, 0.6);
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(px, yOne);
      ctx.lineTo(px + pw, yOne);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.strokeStyle = pal.axis;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px, py + ph);
    ctx.lineTo(px + pw, py + ph);
    ctx.stroke();

    // Response curve
    ctx.strokeStyle = poles.stable ? pal.accent : pal.crimson;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    const steps = 220;
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * tMax;
      const y = isStep
        ? computeSecondOrderStepResponse(t, state.zeta, state.wn)
        : computeSecondOrderImpulseResponse(t, state.zeta, state.wn);
      const cx = mapX(t);
      const cy = mapY(y);
      if (i === 0) ctx.moveTo(cx, cy);
      else ctx.lineTo(cx, cy);
    }
    ctx.stroke();

    // Y ticks
    ctx.fillStyle = pal.ink3;
    ctx.font = `500 9.5px ${FONT_MONO}`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText('0', px - 4, yZero);
    if (isStep) ctx.fillText('1', px - 4, mapY(1));
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('t=0', px, py + ph + 4);
    ctx.fillText('t=4s', px + pw * 0.5, py + ph + 4);
    ctx.fillText('t=8s', px + pw, py + ph + 4);

    const pStr =
      Math.abs(poles.p1.im) > 1e-3
        ? `${poles.p1.re.toFixed(2)} ± ${Math.abs(poles.p1.im).toFixed(2)}j`
        : `${poles.p1.re.toFixed(2)}, ${poles.p2.re.toFixed(2)}`;
    const osStr = Number.isFinite(poles.overshoot) ? `${(poles.overshoot * 100).toFixed(1)}%` : '∞ (发散)';
    shell.metricsEl.innerHTML = `
      <span class="af-sb-metric af-sb-metric--accent">极点 s₁,₂:<strong>${pStr}</strong></span>
      <span class="af-sb-metric ${poles.stable ? 'af-sb-metric--emerald' : 'af-sb-metric--crimson'}">超调量 M_p:<strong>${osStr}</strong></span>
      <span class="af-sb-metric af-sb-metric--amber">调节时间 t_s(2%):<strong>${Number.isFinite(poles.settlingTime2Pct) ? poles.settlingTime2Pct.toFixed(2) + 's' : '∞'}</strong></span>
    `;
  }

  function drawZPlaneMode(ctx, width, height, pal) {
    const stacked = width < 500;
    const pad = stacked ? 12 : 16;
    const boxL = stacked
      ? { x: pad, y: pad + 10, w: width - pad * 2, h: height * 0.45 - pad }
      : { x: pad, y: pad + 12, w: width * 0.43 - pad * 1.4, h: height - pad * 2 - 16 };
    const boxR = stacked
      ? { x: pad, y: height * 0.5 + 10, w: width - pad * 2, h: height * 0.48 - pad }
      : { x: width * 0.46, y: pad + 12, w: width * 0.54 - pad, h: height - pad * 2 - 16 };

    if (stacked) {
      drawPanelDivider(ctx, pad, height * 0.48, width - pad, height * 0.48, pal);
    } else {
      drawPanelDivider(ctx, width * 0.445, pad, width * 0.445, height - pad, pal);
    }

    const omega0 = state.zOmegaNorm * Math.PI;
    const stable = state.zR < 1.0 - 1e-6;

    // LEFT: z-plane unit circle
    ctx.fillStyle = pal.ink;
    ctx.font = `700 11.5px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('z-平面单位圆 |z|=1 (拖动 ×)', boxL.x, boxL.y - 2);

    const cx = boxL.x + boxL.w * 0.5;
    const cy = boxL.y + 18 + (boxL.h - 22) * 0.5;
    const R = Math.max(40, Math.min(boxL.w - 30, boxL.h - 32) * 0.38);
    state.planeBox = { kind: 'z', cx, cy, R };

    // Stable disk interior
    ctx.fillStyle = withAlpha(pal.emerald, pal.isDark ? 0.12 : 0.08);
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, TWO_PI);
    ctx.fill();
    ctx.strokeStyle = stable ? pal.emerald : pal.crimson;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Axes
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - R * 1.25, cy);
    ctx.lineTo(cx + R * 1.25, cy);
    ctx.moveTo(cx, cy - R * 1.25);
    ctx.lineTo(cx, cy + R * 1.25);
    ctx.stroke();

    // Zeros O
    const zeros =
      state.filterType === 'lowpass'
        ? [{ re: -1, im: 0 }]
        : state.filterType === 'notch'
        ? [
            { re: Math.cos(omega0), im: Math.sin(omega0) },
            { re: Math.cos(omega0), im: -Math.sin(omega0) },
          ]
        : [
            { re: 1, im: 0 },
            { re: -1, im: 0 },
          ];

    ctx.strokeStyle = pal.amber;
    ctx.lineWidth = 2;
    for (const z0 of zeros) {
      ctx.beginPath();
      ctx.arc(cx + z0.re * R, cy - z0.im * R, 5, 0, TWO_PI);
      ctx.stroke();
    }

    // Conjugate poles X
    const pRe = state.zR * Math.cos(omega0);
    const pIm = state.zR * Math.sin(omega0);
    const pCol = stable ? pal.accent : pal.crimson;
    for (const sign of [1, -1]) {
      const px = cx + pRe * R;
      const py = cy - sign * pIm * R;
      ctx.strokeStyle = pCol;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(px - 5.5, py - 5.5);
      ctx.lineTo(px + 5.5, py + 5.5);
      ctx.moveTo(px + 5.5, py - 5.5);
      ctx.lineTo(px - 5.5, py + 5.5);
      ctx.stroke();
    }

    // RIGHT TOP: Frequency response |H(e^{j\omega})|, RIGHT BOTTOM: Discrete h[n] stems
    const topH = Math.round((boxR.h - 22) * 0.54);
    const botY = boxR.y + 18 + topH + 14;
    const botH = Math.max(42, boxR.h - 18 - topH - 22);

    ctx.fillStyle = pal.ink;
    ctx.font = `700 11px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('幅频响应 |H(e^{jω})| (ω ∈ [0, π])', boxR.x, boxR.y - 2);

    const fx = boxR.x + 26;
    const fy = boxR.y + 16;
    const fw = Math.max(70, boxR.w - 32);
    const fh = topH;

    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(fx, fy + fh);
    ctx.lineTo(fx + fw, fy + fh);
    ctx.stroke();

    // Frequency curve
    const freqPts = [];
    let maxMag = 1.2;
    for (let i = 0; i <= 140; i++) {
      const w = (i / 140) * Math.PI;
      const rFreq = computeDigitalFilterFreqResponse(w, state.zR, omega0, state.filterType);
      const m = Math.min(8, rFreq.mag);
      if (m > maxMag) maxMag = m;
      freqPts.push({ w, mag: m });
    }

    ctx.beginPath();
    for (let i = 0; i < freqPts.length; i++) {
      const sx = fx + (freqPts[i].w / Math.PI) * fw;
      const sy = fy + fh - (freqPts[i].mag / (maxMag * 1.08)) * fh;
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Resonant marker
    const w0x = fx + state.zOmegaNorm * fw;
    ctx.strokeStyle = withAlpha(pal.amber, 0.7);
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(w0x, fy);
    ctx.lineTo(w0x, fy + fh);
    ctx.stroke();
    ctx.setLineDash([]);

    // Discrete impulse response h[n] stems
    ctx.fillStyle = pal.ink2;
    ctx.font = `600 10px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillText(`离散脉冲响应 h[n] (${stable ? '收敛稳定' : 'r≥1 发散失稳!'})`, fx, botY - 2);

    const hArr = computeDigitalImpulseResponse(28, state.zR, omega0, state.filterType);
    let maxH = 0.2;
    for (let i = 0; i < hArr.length; i++) {
      const a = Math.abs(hArr[i]);
      if (a > maxH) maxH = a;
    }
    maxH = Math.min(maxH, 12);
    const midY = botY + botH * 0.5;
    ctx.strokeStyle = pal.axis;
    ctx.beginPath();
    ctx.moveTo(fx, midY);
    ctx.lineTo(fx + fw, midY);
    ctx.stroke();

    const stemCol = stable ? pal.emerald : pal.crimson;
    for (let i = 0; i < hArr.length; i++) {
      const sx = fx + ((i + 0.5) / hArr.length) * fw;
      const sy = midY - (clamp(hArr[i], -maxH, maxH) / maxH) * (botH * 0.44);
      ctx.strokeStyle = stemCol;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(sx, midY);
      ctx.lineTo(sx, sy);
      ctx.stroke();
      ctx.fillStyle = stemCol;
      ctx.beginPath();
      ctx.arc(sx, sy, 2.3, 0, TWO_PI);
      ctx.fill();
    }

    const peakH = computeDigitalFilterFreqResponse(omega0, state.zR, omega0, state.filterType);
    shell.metricsEl.innerHTML = `
      <span class="af-sb-metric ${stable ? 'af-sb-metric--emerald' : 'af-sb-metric--crimson'}">极点模 |p|=r:<strong>${state.zR.toFixed(2)} (${stable ? '稳定 |p|<1' : '失稳 |p|≥1'})</strong></span>
      <span class="af-sb-metric af-sb-metric--accent">谐振频率 ω₀:<strong>${state.zOmegaNorm.toFixed(2)}π</strong></span>
      <span class="af-sb-metric af-sb-metric--amber">|H(e^{jω₀})|:<strong>${peakH.mag.toFixed(2)} (${peakH.magDb.toFixed(1)} dB)</strong></span>
    `;
  }

  function redraw() {
    const pal = readThemePalette();
    const { ctx, width, height } = setupCanvasContext(shell.canvas);
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, width, height);
    if (state.mode === 's_plane') {
      drawSPlaneMode(ctx, width, height, pal);
    } else {
      drawZPlaneMode(ctx, width, height, pal);
    }
  }

  function updatePoleFromPointer(pos) {
    if (!state.planeBox) return;
    if (state.mode === 's_plane' && state.planeBox.kind === 's') {
      const { sx0, sy0, sw, sh, reMin, reMax, imMax } = state.planeBox;
      const re = clamp(reMin + ((pos.x - sx0) / sw) * (reMax - reMin), -5.0, 1.0);
      const im = Math.abs((0.5 - (pos.y - sy0) / sh) * 2 * imMax);
      const wn = clamp(Math.hypot(re, im), 0.8, 5.0);
      const zeta = clamp(-re / wn, -0.22, 1.8);
      state.wn = wn;
      state.zeta = zeta;
      wnSlider.value = wn.toFixed(1);
      wnVal.textContent = wn.toFixed(1);
      zetaSlider.value = zeta.toFixed(2);
      zetaVal.textContent = zeta.toFixed(2);
      redraw();
    } else if (state.mode === 'z_plane' && state.planeBox.kind === 'z') {
      const { cx, cy, R } = state.planeBox;
      const re = (pos.x - cx) / R;
      const im = Math.abs((cy - pos.y) / R);
      state.zR = clamp(Math.hypot(re, im), 0.15, 1.12);
      state.zOmegaNorm = clamp(Math.atan2(im, re) / Math.PI, 0.08, 0.92);
      zRSlider.value = state.zR.toFixed(2);
      zRVal.textContent = state.zR.toFixed(2);
      zWSlider.value = state.zOmegaNorm.toFixed(2);
      zWVal.textContent = `${state.zOmegaNorm.toFixed(2)}π`;
      redraw();
    }
  }

  function onPointerDown(e) {
    const pos = getCanvasPointerPos(shell.canvas, e);
    if (!state.planeBox) return;
    if (state.mode === 's_plane' && state.planeBox.kind === 's') {
      const { sx0, sy0, sw, sh } = state.planeBox;
      if (pos.x >= sx0 && pos.x <= sx0 + sw && pos.y >= sy0 && pos.y <= sy0 + sh) {
        state.draggingPole = true;
        shell.canvas.setPointerCapture?.(e.pointerId);
        updatePoleFromPointer(pos);
      }
    } else if (state.mode === 'z_plane' && state.planeBox.kind === 'z') {
      const { cx, cy, R } = state.planeBox;
      if (Math.hypot(pos.x - cx, pos.y - cy) <= R * 1.45) {
        state.draggingPole = true;
        shell.canvas.setPointerCapture?.(e.pointerId);
        updatePoleFromPointer(pos);
      }
    }
  }
  function onPointerMove(e) {
    if (!state.draggingPole) return;
    updatePoleFromPointer(getCanvasPointerPos(shell.canvas, e));
  }
  function onPointerUp() {
    state.draggingPole = false;
  }

  shell.canvas.addEventListener('pointerdown', onPointerDown);
  shell.canvas.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);

  function setMode(mode) {
    state.mode = mode;
    tabBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.mode === mode));
    shell.controlsEl.querySelectorAll('[data-panel]').forEach((el) => {
      el.style.display = el.dataset.panel === mode ? '' : 'none';
    });
    if (mode === 's_plane') {
      shell.setFormula('H(s) = \\frac{\\omega_n^2}{s^2 + 2\\zeta\\omega_n s + \\omega_n^2}, \\quad \\operatorname{Re}(s_i) < 0 \\iff \\text{BIBO 稳定}');
      shell.setHint('拖动左图 s-平面复极点 ×：左移加快衰减，远离实轴提高振荡频率，越过虚轴进入右半平面即发生指数发散失稳。');
    } else {
      shell.setFormula('H(z) = G\\frac{b_0+b_1 z^{-1}+b_2 z^{-2}}{1-2r\\cos\\omega_0 z^{-1}+r^2 z^{-2}}, \\quad |p|=r<1 \\iff \\text{离散稳定}');
      shell.setHint('拖动 z-平面极点接近单位圆 |z|=1 可获得尖锐频谱谐振峰；一旦越出单位圆 (r ≥ 1)，离散脉冲响应 h[n] 将指数发散！');
    }
    redraw();
  }

  tabBtns.forEach((btn) => btn.addEventListener('click', () => setMode(btn.dataset.mode)));
  zetaSlider.addEventListener('input', () => {
    state.zeta = Number(zetaSlider.value);
    zetaVal.textContent = state.zeta.toFixed(2);
    redraw();
  });
  wnSlider.addEventListener('input', () => {
    state.wn = Number(wnSlider.value);
    wnVal.textContent = state.wn.toFixed(1);
    redraw();
  });
  respBtns.forEach((btn) =>
    btn.addEventListener('click', () => {
      state.respKind = btn.dataset.resp;
      respBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
      redraw();
    })
  );
  shell.controlsEl.querySelectorAll('[data-spreset]').forEach((btn) =>
    btn.addEventListener('click', () => {
      state.zeta = Number(btn.dataset.spreset);
      zetaSlider.value = state.zeta.toFixed(2);
      zetaVal.textContent = state.zeta.toFixed(2);
      redraw();
    })
  );
  zRSlider.addEventListener('input', () => {
    state.zR = Number(zRSlider.value);
    zRVal.textContent = state.zR.toFixed(2);
    redraw();
  });
  zWSlider.addEventListener('input', () => {
    state.zOmegaNorm = Number(zWSlider.value);
    zWVal.textContent = `${state.zOmegaNorm.toFixed(2)}π`;
    redraw();
  });
  ftypeBtns.forEach((btn) =>
    btn.addEventListener('click', () => {
      state.filterType = btn.dataset.ftype;
      ftypeBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
      redraw();
    })
  );

  const unbind = bindThemeAndResize(containerEl, redraw);
  redraw();

  return () => {
    shell.canvas.removeEventListener('pointerdown', onPointerDown);
    shell.canvas.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    unbind();
  };
}

// ============================================================================
// LAB 5 UI: nonlinear_pde
// ============================================================================

const TURING_PRESETS = {
  spots: { label: '猎豹斑点', F: 0.035, k: 0.065 },
  stripes: { label: '迷宫条纹', F: 0.037, k: 0.06 },
  mitosis: { label: '细胞分裂', F: 0.028, k: 0.062 },
  waves: { label: '孤波脉冲', F: 0.014, k: 0.045 },
};

function mountNonlinearPdeLab(containerEl, hostApi) {
  ensureLocalStyles();
  const isNoNonlinear = () => Boolean(hostApi?.getCfFlags?.()?.['drop-nonlinear-convection']);

  function stepLinearHeatAdvection1D(u, nu, dt, dx) {
    const N = u.length;
    const out = new Float64Array(N);
    const c = 0.52;
    const effNu = Math.max(nu, 0.0045);
    const subSteps = 4;
    const h = dt / subSteps;
    let cur = Float64Array.from(u);
    for (let s = 0; s < subSteps; s++) {
      for (let i = 0; i < N; i++) {
        const im = (i - 1 + N) % N;
        const ip = (i + 1) % N;
        const adv = -c * (cur[i] - cur[im]) / dx;
        const diff = effNu * (cur[ip] - 2 * cur[i] + cur[im]) / (dx * dx);
        out[i] = cur[i] + h * (adv + diff);
      }
      cur = Float64Array.from(out);
    }
    return cur;
  }
  const shell = createLabShell(containerEl, {
    title: '非线性 PDE 实验室 · 激波孤立子与图灵形态发生',
    badge: '非线性 PDE / 激波 · 孤立子 · 图灵斑图',
    stageClass: 'af-gd-stage',
    dragTip: '图灵模式可点击画布播撒催化剂',
    formula: 'u_t + u u_x = \\nu u_{xx}, \\quad u_t + 6uu_x + u_{xxx} = 0, \\quad \\partial_t V = D_v\\nabla^2 V + UV^2 - (F+k)V',
    hint: '模式 A 演示 Burgers 方程特征线相交产生激波与 KdV 双孤立子弹性穿行碰撞；模式 B 实时求解二维 Gray-Scott 反应-扩散方程，点击画布即可触发图灵斑图自组织！',
  });

  const tabsEl = document.createElement('div');
  tabsEl.className = 'af-sb-tabs';
  tabsEl.innerHTML = `
    <button type="button" class="af-sb-tab is-active" data-mode="shock_soliton">Burgers 激波 & KdV 孤立子</button>
    <button type="button" class="af-sb-tab" data-mode="turing">2D 图灵斑图 (Gray-Scott)</button>
  `;
  const badgeEl = shell.headEl.querySelector('.af-sb-badge');
  shell.headEl.insertBefore(tabsEl, badgeEl);

  const BURGERS_N = 128;
  const BURGERS_DX = 1 / BURGERS_N;
  const GS_SIZE = 64;

  const state = {
    mode: 'shock_soliton',
    subWave: 'burgers',
    nu: 0.0018,
    burgersU: initBurgersProfile(BURGERS_N, 'sine'),
    burgersT: 0,
    burgersMass0: 0,
    kdvK1: 1.65,
    kdvT: -1.6,
    playing: true,
    // Gray-Scott Turing
    gsPreset: 'spots',
    gsF: TURING_PRESETS.spots.F,
    gsK: TURING_PRESETS.spots.k,
    gsSeed: 2026,
    gsSteps: 0,
    gsGrid: null,
    gsBox: null,
    gsPainting: false,
    gsOffscreen: null,
  };

  function resetBurgers() {
    state.burgersU = initBurgersProfile(BURGERS_N, 'sine');
    state.burgersT = 0;
    let sum = 0;
    for (let i = 0; i < BURGERS_N; i++) sum += state.burgersU[i];
    state.burgersMass0 = sum * BURGERS_DX;
  }

  function resetGrayScott(warmSteps = 220) {
    state.gsGrid = initGrayScottGrid(GS_SIZE, state.gsSeed);
    state.gsSteps = 0;
    for (let i = 0; i < warmSteps; i++) {
      const next = stepGrayScott2D(state.gsGrid.u, state.gsGrid.v, GS_SIZE, state.gsF, state.gsK);
      state.gsGrid.u = next.u;
      state.gsGrid.v = next.v;
      state.gsSteps += 1;
    }
  }

  resetBurgers();
  resetGrayScott(220);

  shell.controlsEl.innerHTML = `
    <div class="af-sb-presets" data-panel="shock_soliton">
      <button type="button" class="af-sb-btn is-active" data-subwave="burgers">Burgers 特征线激波</button>
      <button type="button" class="af-sb-btn" data-subwave="kdv">KdV 双孤立子碰撞</button>
      <button type="button" class="af-sb-btn is-on" data-action="toggle-wave-play">暂停</button>
      <button type="button" class="af-sb-btn" data-action="reset-wave">重播</button>
    </div>
    <div class="af-sb-ctrl" data-panel="shock_soliton" data-subctrl="burgers">
      <label>粘性系数 ν</label>
      <input type="range" data-input="nu" min="0" max="0.012" step="0.0006" value="${state.nu}" />
      <span class="af-sb-val" data-val="nu">${state.nu.toFixed(4)}</span>
    </div>
    <div class="af-sb-ctrl" data-panel="shock_soliton" data-subctrl="kdv" style="display:none">
      <label>快孤子波数 k₁</label>
      <input type="range" data-input="k1" min="1.30" max="2.10" step="0.05" value="${state.kdvK1}" />
      <span class="af-sb-val" data-val="k1">${state.kdvK1.toFixed(2)}</span>
    </div>

    <div class="af-sb-presets" data-panel="turing" style="display:none">
      ${Object.entries(TURING_PRESETS)
        .map(
          ([id, cfg], idx) =>
            `<button type="button" class="af-sb-btn ${idx === 0 ? 'is-active' : ''}" data-gspreset="${id}">${cfg.label}</button>`
        )
        .join('')}
      <button type="button" class="af-sb-btn" data-action="gs-reseed">重新播撒</button>
    </div>
    <div class="af-sb-ctrl" data-panel="turing" style="display:none">
      <label>补给率 F</label>
      <input type="range" data-input="gsF" min="0.012" max="0.062" step="0.001" value="${state.gsF}" />
      <span class="af-sb-val" data-val="gsF">${state.gsF.toFixed(3)}</span>
    </div>
    <div class="af-sb-ctrl" data-panel="turing" style="display:none">
      <label>衰减率 k</label>
      <input type="range" data-input="gsK" min="0.044" max="0.068" step="0.001" value="${state.gsK}" />
      <span class="af-sb-val" data-val="gsK">${state.gsK.toFixed(3)}</span>
    </div>
  `;

  const tabBtns = Array.from(tabsEl.querySelectorAll('.af-sb-tab'));
  const subWaveBtns = Array.from(shell.controlsEl.querySelectorAll('[data-subwave]'));
  const playBtn = shell.controlsEl.querySelector('[data-action="toggle-wave-play"]');
  const resetWaveBtn = shell.controlsEl.querySelector('[data-action="reset-wave"]');
  const nuSlider = shell.controlsEl.querySelector('[data-input="nu"]');
  const nuVal = shell.controlsEl.querySelector('[data-val="nu"]');
  const k1Slider = shell.controlsEl.querySelector('[data-input="k1"]');
  const k1Val = shell.controlsEl.querySelector('[data-val="k1"]');
  const burgersCtrl = shell.controlsEl.querySelector('[data-subctrl="burgers"]');
  const kdvCtrl = shell.controlsEl.querySelector('[data-subctrl="kdv"]');
  const gsPresetBtns = Array.from(shell.controlsEl.querySelectorAll('[data-gspreset]'));
  const gsFSlider = shell.controlsEl.querySelector('[data-input="gsF"]');
  const gsFVal = shell.controlsEl.querySelector('[data-val="gsF"]');
  const gsKSlider = shell.controlsEl.querySelector('[data-input="gsK"]');
  const gsKVal = shell.controlsEl.querySelector('[data-val="gsK"]');
  const gsReseedBtn = shell.controlsEl.querySelector('[data-action="gs-reseed"]');

  function drawShockSolitonMode(ctx, width, height, pal) {
    const stacked = width < 500;
    const pad = stacked ? 12 : 16;
    const boxL = stacked
      ? { x: pad, y: pad + 10, w: width - pad * 2, h: height * 0.48 - pad }
      : { x: pad, y: pad + 12, w: width * 0.54 - pad * 1.4, h: height - pad * 2 - 16 };
    const boxR = stacked
      ? { x: pad, y: height * 0.53 + 8, w: width - pad * 2, h: height * 0.45 - pad }
      : { x: width * 0.57, y: pad + 12, w: width * 0.43 - pad, h: height - pad * 2 - 16 };

    if (stacked) {
      drawPanelDivider(ctx, pad, height * 0.51, width - pad, height * 0.51, pal);
    } else {
      drawPanelDivider(ctx, width * 0.555, pad, width * 0.555, height - pad, pal);
    }

    if (state.subWave === 'burgers') {
      const noNl = isNoNonlinear();
      // LEFT: Burgers waveform u(x, t)
      ctx.fillStyle = noNl ? pal.crimson : pal.ink;
      ctx.font = `700 11.5px ${FONT_SANS}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(
        noNl
          ? `⚠ 线性热平流退化 (uu_x=0, t=${state.burgersT.toFixed(2)})`
          : `Burgers 方程波形 u(x, t=${state.burgersT.toFixed(2)})`,
        boxL.x,
        boxL.y - 2
      );

      const px = boxL.x + 26;
      const py = boxL.y + 18;
      const pw = Math.max(80, boxL.w - 34);
      const ph = Math.max(60, boxL.h - 34);

      ctx.strokeStyle = pal.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px, py + ph);
      ctx.lineTo(px + pw, py + ph);
      ctx.stroke();

      // Initial u_0(x) dashed reference
      const u0 = initBurgersProfile(BURGERS_N, 'sine');
      ctx.strokeStyle = withAlpha(pal.ink3, 0.5);
      ctx.setLineDash([4, 3]);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let i = 0; i < BURGERS_N; i++) {
        const sx = px + (i / (BURGERS_N - 1)) * pw;
        const sy = py + (1 - u0[i]) * ph;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Evolved u(x, t)
      ctx.beginPath();
      ctx.moveTo(px, py + ph);
      for (let i = 0; i < BURGERS_N; i++) {
        const sx = px + (i / (BURGERS_N - 1)) * pw;
        const sy = py + (1 - clamp(state.burgersU[i], 0, 1.05)) * ph;
        ctx.lineTo(sx, sy);
      }
      ctx.lineTo(px + pw, py + ph);
      ctx.closePath();
      ctx.fillStyle = withAlpha(pal.accent, 0.16);
      ctx.fill();

      ctx.beginPath();
      for (let i = 0; i < BURGERS_N; i++) {
        const sx = px + (i / (BURGERS_N - 1)) * pw;
        const sy = py + (1 - clamp(state.burgersU[i], 0, 1.05)) * ph;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // RIGHT: Characteristic lines x(t) = x0 + u0(x0)*t (or parallel constant-speed lines when uu_x=0)
      ctx.fillStyle = noNl ? pal.crimson : pal.ink;
      ctx.font = `700 11px ${FONT_SANS}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(
        noNl ? '⚠ 线性特征线平行 · 激波彻底消失' : '特征线时空图 (x, t) · 焦散激波',
        boxR.x,
        boxR.y - 2
      );

      const cx0 = boxR.x + 22;
      const cy0 = boxR.y + 18;
      const cw = Math.max(70, boxR.w - 28);
      const ch = Math.max(60, boxR.h - 34);
      const tSpan = 0.85;
      const tShock = 1 / (0.44 * TWO_PI); // ~0.3617

      ctx.save();
      ctx.beginPath();
      ctx.rect(cx0, cy0, cw, ch);
      ctx.clip();

      for (let k = 0; k < 22; k++) {
        const x0 = k / 22;
        const vel = noNl ? 0.52 : 0.52 + 0.44 * Math.sin(TWO_PI * x0);
        const x1 = x0 + vel * tSpan;
        ctx.strokeStyle = noNl
          ? withAlpha(pal.emerald, 0.55)
          : vel > 0.52
            ? withAlpha(pal.crimson, 0.45)
            : withAlpha(pal.cyan, 0.45);
        ctx.lineWidth = 1.1;
        // Draw wrapped copies
        for (const shift of [-1, 0]) {
          ctx.beginPath();
          ctx.moveTo(cx0 + (x0 + shift) * cw, cy0 + ch);
          ctx.lineTo(cx0 + (x1 + shift) * cw, cy0);
          ctx.stroke();
        }
      }

      // Shock formation time line t_s
      const yShock = cy0 + ch * (1 - tShock / tSpan);
      ctx.strokeStyle = pal.amber;
      ctx.setLineDash([4, 3]);
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(cx0, yShock);
      ctx.lineTo(cx0 + cw, yShock);
      ctx.stroke();
      ctx.setLineDash([]);

      // Current time horizontal scanline
      const yCur = cy0 + ch * (1 - clamp(state.burgersT / tSpan, 0, 1));
      ctx.strokeStyle = pal.emerald;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx0, yCur);
      ctx.lineTo(cx0 + cw, yCur);
      ctx.stroke();

      ctx.restore();

      ctx.strokeStyle = pal.axis;
      ctx.strokeRect(cx0, cy0, cw, ch);

      let maxGrad = 0;
      let mass = 0;
      for (let i = 0; i < BURGERS_N; i++) {
        mass += state.burgersU[i] * BURGERS_DX;
        const ip = (i + 1) % BURGERS_N;
        const g = Math.abs((state.burgersU[ip] - state.burgersU[i]) / BURGERS_DX);
        if (g > maxGrad) maxGrad = g;
      }

      shell.metricsEl.innerHTML = `
        <span class="af-sb-metric af-sb-metric--accent">当前时刻 / 激波时刻 t_s:<strong>${state.burgersT.toFixed(2)} / ${tShock.toFixed(2)}</strong></span>
        <span class="af-sb-metric af-sb-metric--crimson">最大梯度 |u_x|_max:<strong>${maxGrad.toFixed(1)}</strong></span>
        <span class="af-sb-metric af-sb-metric--emerald">守恒质量 ∫u dx:<strong>${mass.toFixed(4)} (Δ=${Math.abs(mass - state.burgersMass0).toExponential(1)})</strong></span>
      `;
    } else {
      // KdV TWO-SOLITON ELASTIC COLLISION
      const k1 = state.kdvK1;
      const k2 = 1.0;
      const x10 = -3.8;
      const x20 = -0.6;
      const ps = computeKdVPhaseShift(k1, k2);

      ctx.fillStyle = pal.ink;
      ctx.font = `700 11.5px ${FONT_SANS}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(`KdV 双孤立子弹性碰撞 (t=${state.kdvT.toFixed(2)})`, boxL.x, boxL.y - 2);

      const px = boxL.x + 26;
      const py = boxL.y + 18;
      const pw = Math.max(80, boxL.w - 34);
      const ph = Math.max(60, boxL.h - 34);
      const xMin = -11;
      const xMax = 13;
      const yMax = Math.max(2.3, ps.ampFast * 1.15);

      ctx.strokeStyle = pal.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px, py + ph);
      ctx.lineTo(px + pw, py + ph);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(px, py + ph);
      for (let i = 0; i <= 200; i++) {
        const x = lerp(xMin, xMax, i / 200);
        const u = computeTwoSolitonKdV(x, state.kdvT, k1, k2, x10, x20);
        const sx = px + (i / 200) * pw;
        const sy = py + ph - clamp(u / yMax, 0, 1) * ph;
        ctx.lineTo(sx, sy);
      }
      ctx.lineTo(px + pw, py + ph);
      ctx.closePath();
      ctx.fillStyle = withAlpha(pal.emerald, 0.2);
      ctx.fill();

      ctx.beginPath();
      for (let i = 0; i <= 200; i++) {
        const x = lerp(xMin, xMax, i / 200);
        const u = computeTwoSolitonKdV(x, state.kdvT, k1, k2, x10, x20);
        const sx = px + (i / 200) * pw;
        const sy = py + ph - clamp(u / yMax, 0, 1) * ph;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.strokeStyle = pal.emerald;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // RIGHT: Space-time collision diagram showing exact phase shift
      ctx.fillStyle = pal.ink;
      ctx.font = `700 11px ${FONT_SANS}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('时空轨迹 (x, t) · 碰撞相移', boxR.x, boxR.y - 2);

      const cx0 = boxR.x + 22;
      const cy0 = boxR.y + 18;
      const cw = Math.max(70, boxR.w - 28);
      const ch = Math.max(60, boxR.h - 34);
      const tLo = -1.6;
      const tHi = 4.2;

      const toST = (x, t) => ({
        x: cx0 + ((x - xMin) / (xMax - xMin)) * cw,
        y: cy0 + ch * (1 - (t - tLo) / (tHi - tLo)),
      });

      ctx.save();
      ctx.beginPath();
      ctx.rect(cx0, cy0, cw, ch);
      ctx.clip();

      // Draw pre-collision and post-collision asymptotic trajectories
      const tColl = (x20 - x10) / (k1 * k1 - k2 * k2);
      const drawTrack = (x0, c, shift, col) => {
        const p0 = toST(x0 + c * tLo, tLo);
        const pm = toST(x0 + c * tColl, tColl);
        const pm2 = toST(x0 + c * tColl + shift, tColl);
        const p1 = toST(x0 + c * tHi + shift, tHi);
        ctx.strokeStyle = col;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(pm.x, pm.y);
        ctx.lineTo(pm2.x, pm2.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
      };
      drawTrack(x10, k1 * k1, ps.shiftFast, pal.accent);
      drawTrack(x20, k2 * k2, ps.shiftSlow, pal.amber);

      const curY = toST(0, state.kdvT).y;
      ctx.strokeStyle = pal.crimson;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(cx0, curY);
      ctx.lineTo(cx0 + cw, curY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      ctx.strokeStyle = pal.axis;
      ctx.strokeRect(cx0, cy0, cw, ch);

      shell.metricsEl.innerHTML = `
        <span class="af-sb-metric af-sb-metric--accent">快/慢孤子振幅:<strong>${ps.ampFast.toFixed(2)} / ${ps.ampSlow.toFixed(2)}</strong></span>
        <span class="af-sb-metric af-sb-metric--emerald">碰撞相移 Δx₁ / Δx₂:<strong>+${ps.shiftFast.toFixed(2)} / ${ps.shiftSlow.toFixed(2)}</strong></span>
        <span class="af-sb-metric af-sb-metric--amber">碰撞性质:<strong>严格弹性 (波形零损耗)</strong></span>
      `;
    }
  }

  function drawTuringMode(ctx, width, height, pal) {
    const stacked = width < 500;
    const pad = stacked ? 12 : 16;
    const sizePx = stacked
      ? Math.min(width - pad * 2, height * 0.62 - pad)
      : Math.min(height - pad * 2 - 18, width * 0.56 - pad);
    const gx = stacked ? (width - sizePx) * 0.5 : pad;
    const gy = pad + 18;
    state.gsBox = { x: gx, y: gy, size: sizePx };

    ctx.fillStyle = pal.ink;
    ctx.font = `700 11.5px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(`二维 Gray-Scott 图灵形态发生 (${GS_SIZE}×${GS_SIZE})`, gx, 6);

    // Render 2D concentration field V via theme-aware palette offscreen canvas
    if (!state.gsOffscreen && typeof document !== 'undefined') {
      state.gsOffscreen = document.createElement('canvas');
      state.gsOffscreen.width = GS_SIZE;
      state.gsOffscreen.height = GS_SIZE;
    }

    const bgRgb = parseColorToRgb(pal.bgSubtle);
    const midRgb = parseColorToRgb(pal.accent);
    const hiRgb = parseColorToRgb(pal.emerald);
    const peakRgb = parseColorToRgb(pal.amber);

    let sumV = 0;
    let sumV2 = 0;
    const N2 = GS_SIZE * GS_SIZE;
    const vArr = state.gsGrid.v;

    if (state.gsOffscreen) {
      const octx = state.gsOffscreen.getContext('2d');
      const img = octx.createImageData(GS_SIZE, GS_SIZE);
      const data = img.data;
      for (let i = 0; i < N2; i++) {
        const val = vArr[i];
        sumV += val;
        sumV2 += val * val;
        const t = clamp(val * 2.85, 0, 1);
        let r;
        let g;
        let b;
        if (t < 0.45) {
          const u = t / 0.45;
          r = lerp(bgRgb[0], midRgb[0], u);
          g = lerp(bgRgb[1], midRgb[1], u);
          b = lerp(bgRgb[2], midRgb[2], u);
        } else if (t < 0.82) {
          const u = (t - 0.45) / 0.37;
          r = lerp(midRgb[0], hiRgb[0], u);
          g = lerp(midRgb[1], hiRgb[1], u);
          b = lerp(midRgb[2], hiRgb[2], u);
        } else {
          const u = (t - 0.82) / 0.18;
          r = lerp(hiRgb[0], peakRgb[0], u);
          g = lerp(hiRgb[1], peakRgb[1], u);
          b = lerp(hiRgb[2], peakRgb[2], u);
        }
        const p4 = i * 4;
        data[p4] = r;
        data[p4 + 1] = g;
        data[p4 + 2] = b;
        data[p4 + 3] = 255;
      }
      octx.putImageData(img, 0, 0);

      ctx.save();
      drawRoundedRect(ctx, gx, gy, sizePx, sizePx, 8);
      ctx.clip();
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(state.gsOffscreen, gx, gy, sizePx, sizePx);
      ctx.restore();
    }

    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1.2;
    drawRoundedRect(ctx, gx, gy, sizePx, sizePx, 8);
    ctx.stroke();

    // Side panel: (F, k) Turing Parameter Phase Map
    const boxR = stacked
      ? { x: pad, y: gy + sizePx + 14, w: width - pad * 2, h: Math.max(88, height - (gy + sizePx + 22)) }
      : { x: gx + sizePx + 18, y: gy, w: Math.max(120, width - (gx + sizePx + 18) - pad), h: sizePx };

    ctx.fillStyle = pal.ink;
    ctx.font = `700 11px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('图灵分岔参数相图 (k vs F)', boxR.x, boxR.y);

    const mx = boxR.x + 28;
    const my = boxR.y + 18;
    const mw = Math.max(70, boxR.w - 36);
    const mh = Math.max(46, boxR.h - 36);

    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1;
    ctx.strokeRect(mx, my, mw, mh);

    // Map k in [0.042, 0.070], F in [0.010, 0.065]
    const mapK = (k) => mx + ((k - 0.042) / (0.07 - 0.042)) * mw;
    const mapF = (F) => my + mh - ((F - 0.01) / (0.065 - 0.01)) * mh;

    // Draw Turing instability band curve guide
    ctx.strokeStyle = withAlpha(pal.emerald, 0.35);
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(mapK(0.045), mapF(0.014));
    ctx.quadraticCurveTo(mapK(0.06), mapF(0.032), mapK(0.065), mapF(0.042));
    ctx.stroke();

    // Preset landmarks
    for (const [id, cfg] of Object.entries(TURING_PRESETS)) {
      const px = mapK(cfg.k);
      const py = mapF(cfg.F);
      ctx.fillStyle = id === state.gsPreset ? pal.accent : pal.ink3;
      ctx.beginPath();
      ctx.arc(px, py, 3.2, 0, TWO_PI);
      ctx.fill();
      ctx.font = `500 9px ${FONT_SANS}`;
      ctx.fillStyle = pal.ink2;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      if (px + 34 < mx + mw) ctx.fillText(cfg.label, px + 5, py);
    }

    // Active (F, k) crosshair
    const curX = mapK(state.gsK);
    const curY = mapF(state.gsF);
    ctx.fillStyle = pal.crimson;
    ctx.beginPath();
    ctx.arc(curX, curY, 5.2, 0, TWO_PI);
    ctx.fill();
    ctx.strokeStyle = pal.bg;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = pal.ink3;
    ctx.font = `500 9px ${FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('衰减率 k →', mx + mw * 0.5, my + mh + 4);

    const meanV = sumV / N2;
    const varV = Math.max(0, sumV2 / N2 - meanV * meanV);
    shell.metricsEl.innerHTML = `
      <span class="af-sb-metric af-sb-metric--accent">迭代步数:<strong>${state.gsSteps}</strong></span>
      <span class="af-sb-metric af-sb-metric--emerald">形态方差 Var(V):<strong>${varV.toFixed(4)}</strong></span>
      <span class="af-sb-metric af-sb-metric--amber">(F, k):<strong>(${state.gsF.toFixed(3)}, ${state.gsK.toFixed(3)})</strong></span>
    `;
  }

  function redraw() {
    const pal = readThemePalette();
    const { ctx, width, height } = setupCanvasContext(shell.canvas);
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, width, height);
    if (state.mode === 'shock_soliton') {
      drawShockSolitonMode(ctx, width, height, pal);
    } else {
      drawTuringMode(ctx, width, height, pal);
    }
  }

  function seedAtPointer(pos) {
    if (state.mode !== 'turing' || !state.gsBox) return;
    const { x, y, size } = state.gsBox;
    if (pos.x < x || pos.x > x + size || pos.y < y || pos.y > y + size) return;
    const gx = Math.floor(((pos.x - x) / size) * GS_SIZE);
    const gy = Math.floor(((pos.y - y) / size) * GS_SIZE);
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        if (dx * dx + dy * dy <= 5) {
          const ix = (gx + dx + GS_SIZE) % GS_SIZE;
          const iy = (gy + dy + GS_SIZE) % GS_SIZE;
          const idx = iy * GS_SIZE + ix;
          state.gsGrid.u[idx] = 0.45;
          state.gsGrid.v[idx] = 0.28;
        }
      }
    }
  }

  function onPointerDown(e) {
    if (state.mode === 'turing') {
      state.gsPainting = true;
      shell.canvas.setPointerCapture?.(e.pointerId);
      seedAtPointer(getCanvasPointerPos(shell.canvas, e));
    }
  }
  function onPointerMove(e) {
    if (state.mode === 'turing' && state.gsPainting) {
      seedAtPointer(getCanvasPointerPos(shell.canvas, e));
    }
  }
  function onPointerUp() {
    state.gsPainting = false;
  }

  shell.canvas.addEventListener('pointerdown', onPointerDown);
  shell.canvas.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);

  function setMode(mode) {
    state.mode = mode;
    tabBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.mode === mode));
    shell.controlsEl.querySelectorAll('[data-panel]').forEach((el) => {
      const matchPanel = el.dataset.panel === mode;
      if (matchPanel && el.dataset.subctrl) {
        el.style.display = el.dataset.subctrl === state.subWave ? '' : 'none';
      } else {
        el.style.display = matchPanel ? '' : 'none';
      }
    });
    if (shell.dragTipEl) {
      shell.dragTipEl.style.display = mode === 'turing' ? '' : 'none';
    }
    if (mode === 'shock_soliton') {
      shell.setFormula('u_t + u u_x = \\nu u_{xx}\\;(\\text{Burgers 激波}), \\quad u_t + 6uu_x + u_{xxx} = 0\\;(\\text{KdV 孤立子})');
      shell.setHint('在 Burgers 模式降低粘性 ν 观察特征线交叉形成陡峭激波；切至 KdV 模式观察快慢双孤立子非线性碰撞后毫发无损穿行并产生精确相移。');
    } else {
      shell.setFormula('\\partial_t U = D_u\\nabla^2 U - UV^2 + F(1-U), \\quad \\partial_t V = D_v\\nabla^2 V + UV^2 - (F+k)V');
      shell.setHint('切换“猎豹斑点 / 迷宫条纹 / 细胞分裂 / 孤波脉冲”预设或在画布点击播撒扰动，实时目睹扩散驱动的图灵斑图自组织过程！');
    }
    redraw();
  }

  tabBtns.forEach((btn) => btn.addEventListener('click', () => setMode(btn.dataset.mode)));
  subWaveBtns.forEach((btn) =>
    btn.addEventListener('click', () => {
      state.subWave = btn.dataset.subwave;
      subWaveBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
      burgersCtrl.style.display = state.subWave === 'burgers' ? '' : 'none';
      kdvCtrl.style.display = state.subWave === 'kdv' ? '' : 'none';
      if (state.subWave === 'burgers') resetBurgers();
      else state.kdvT = -1.6;
      redraw();
    })
  );
  playBtn.addEventListener('click', () => {
    state.playing = !state.playing;
    playBtn.classList.toggle('is-on', state.playing);
    playBtn.textContent = state.playing ? '暂停' : '继续';
  });
  resetWaveBtn.addEventListener('click', () => {
    if (state.subWave === 'burgers') resetBurgers();
    else state.kdvT = -1.6;
    redraw();
  });
  nuSlider.addEventListener('input', () => {
    state.nu = Number(nuSlider.value);
    nuVal.textContent = state.nu.toFixed(4);
  });
  k1Slider.addEventListener('input', () => {
    state.kdvK1 = Number(k1Slider.value);
    k1Val.textContent = state.kdvK1.toFixed(2);
    redraw();
  });

  gsPresetBtns.forEach((btn) =>
    btn.addEventListener('click', () => {
      const id = btn.dataset.gspreset;
      const cfg = TURING_PRESETS[id];
      if (!cfg) return;
      state.gsPreset = id;
      state.gsF = cfg.F;
      state.gsK = cfg.k;
      gsFSlider.value = cfg.F.toFixed(3);
      gsFVal.textContent = cfg.F.toFixed(3);
      gsKSlider.value = cfg.k.toFixed(3);
      gsKVal.textContent = cfg.k.toFixed(3);
      gsPresetBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
      resetGrayScott(220);
      redraw();
    })
  );
  gsFSlider.addEventListener('input', () => {
    state.gsF = Number(gsFSlider.value);
    gsFVal.textContent = state.gsF.toFixed(3);
  });
  gsKSlider.addEventListener('input', () => {
    state.gsK = Number(gsKSlider.value);
    gsKVal.textContent = state.gsK.toFixed(3);
  });
  gsReseedBtn.addEventListener('click', () => {
    state.gsSeed += 31;
    resetGrayScott(180);
    redraw();
  });

  let rafId = 0;
  let disposed = false;

  function tick() {
    if (disposed) return;
    if (state.mode === 'shock_soliton' && state.playing) {
      if (state.subWave === 'burgers') {
        const dt = 0.004;
        state.burgersU = isNoNonlinear()
          ? stepLinearHeatAdvection1D(state.burgersU, state.nu, dt, BURGERS_DX)
          : stepBurgers1D(state.burgersU, state.nu, dt, BURGERS_DX);
        state.burgersT += dt;
        if (state.burgersT > 0.85) resetBurgers();
      } else {
        state.kdvT += 0.025;
        if (state.kdvT > 4.2) state.kdvT = -1.6;
      }
      redraw();
    } else if (state.mode === 'turing') {
      for (let s = 0; s < 6; s++) {
        const next = stepGrayScott2D(state.gsGrid.u, state.gsGrid.v, GS_SIZE, state.gsF, state.gsK);
        state.gsGrid.u = next.u;
        state.gsGrid.v = next.v;
        state.gsSteps += 1;
      }
      redraw();
    }
    rafId = window.requestAnimationFrame(tick);
  }

  const unbindCf = hostApi?.onCfChange?.(() => {
    if (state.mode !== 'shock_soliton') setMode('shock_soliton');
    resetBurgers();
    redraw();
  });

  if (shell.dragTipEl) shell.dragTipEl.style.display = 'none';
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
    shell.canvas.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    if (typeof unbindCf === 'function') unbindCf();
    unbind();
  };
}

// ============================================================================
// LAB REGISTRY EXPORT (V3_GEOM_DYN_LABS)
// ============================================================================

export const V3_GEOM_DYN_LABS = {
  measure_lebesgue: {
    title: '实分析与测度实验室 · 勒贝格积分、康托尔集与 L^p 几何',
    badge: '实分析 / 测度 & L^p 空间',
    mount: mountMeasureLebesgueLab,
  },
  projective_voronoi: {
    title: '射影与计算几何实验室 · 单应交比与 Voronoi-Delaunay 对偶',
    badge: '几何 / 射影不变量 & 空间剖分',
    mount: mountProjectiveVoronoiLab,
  },
  symplectic_phase: {
    title: '辛几何与纤维丛实验室 · 保结构积分与平行移动和乐',
    badge: '几何 / 辛流形 & 规范曲率',
    mount: mountSymplecticPhaseLab,
  },
  laplace_z_control: {
    title: '变换与控制实验室 · s-平面极点与 z-平面离散滤波器',
    badge: '控制 / Laplace & Z-变换',
    mount: mountLaplaceZControlLab,
  },
  nonlinear_pde: {
    title: '非线性 PDE 实验室 · 激波孤立子与图灵形态发生',
    badge: '非线性 PDE / 激波 · 孤立子 · 图灵斑图',
    mount: mountNonlinearPdeLab,
  },
};
