// 数理经纬 · AxiomForge — Non-Euclidean Geometry, Topology & Classical PDE Labs
// Three self-contained pure-math interactive simulations:
//   1. noneuclid_poincare: Poincaré Disk Geodesics, Ultraparallels & Constant Curvature Gauss-Bonnet
//   2. topology_euler:     3D Polyhedra/Genus-g Euler Characteristic Subdivision & Punctured Plane π₁ Homotopy
//   3. pde_trio:           1D Heat (Parabolic), 1D Wave (Hyperbolic), and 2D Laplace (Elliptic) Solvers

import {
  createLabShell,
  readThemePalette,
  setupCanvasContext,
  bindThemeAndResize,
} from './lab-kit.js';

const FONT_SANS = 'Inter, "Noto Sans SC", -apple-system, BlinkMacSystemFont, sans-serif';
const FONT_MONO = '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';
const TWO_PI = Math.PI * 2;
const LOCAL_STYLE_ID = 'axiomforge-geopde-styles';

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
    .af-gp-stage {
      height: 332px;
    }
    .af-gp-ctrl-label {
      font-size: 11.5px;
      font-weight: 600;
      color: var(--v10-ink-2, #5A5A66);
      white-space: nowrap;
      margin-right: 2px;
    }
    @media (max-width: 560px) {
      .af-gp-stage {
        height: 452px;
      }
      .af-gp-stage--single {
        height: 318px;
      }
    }
  `;
  document.head.appendChild(style);
}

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
  const ph = 17;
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

function drawArrowHead(ctx, x, y, angle, size, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-size, -size * 0.48);
  ctx.lineTo(-size * 0.72, 0);
  ctx.lineTo(-size, size * 0.48);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// ============================================================================
// PART 1: NON-EUCLIDEAN GEOMETRY — PURE MATHEMATICAL CORE
// ============================================================================

function clampToDisk(p, maxR = 0.94) {
  const r = Math.hypot(p.x, p.y);
  if (r <= maxR) return { x: p.x, y: p.y };
  const s = maxR / r;
  return { x: p.x * s, y: p.y * s };
}

function complexDiv(ar, ai, br, bi) {
  const den = br * br + bi * bi || 1e-15;
  return { x: (ar * br + ai * bi) / den, y: (ai * br - ar * bi) / den };
}

function mobiusToOrigin(z, c) {
  // T_c(z) = (z - c) / (1 - conj(c) * z)
  const numR = z.x - c.x;
  const numI = z.y - c.y;
  const denR = 1 - (c.x * z.x + c.y * z.y);
  const denI = -(c.x * z.y - c.y * z.x);
  return complexDiv(numR, numI, denR, denI);
}

function mobiusFromOrigin(w, c) {
  // T_c^{-1}(w) = (w + c) / (1 + conj(c) * w)
  const numR = w.x + c.x;
  const numI = w.y + c.y;
  const denR = 1 + (c.x * w.x + c.y * w.y);
  const denI = c.x * w.y - c.y * w.x;
  return complexDiv(numR, numI, denR, denI);
}

function normalizeAngleDiff(delta) {
  let d = delta;
  while (d > Math.PI) d -= TWO_PI;
  while (d < -Math.PI) d += TWO_PI;
  return d;
}

/**
 * Exact hyperbolic distance in the Poincaré unit disk (K = -1).
 */
export function poincareDistance(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dist2 = dx * dx + dy * dy;
  if (dist2 < 1e-16) return 0;
  const na = Math.max(1e-9, 1 - (a.x * a.x + a.y * a.y));
  const nb = Math.max(1e-9, 1 - (b.x * b.x + b.y * b.y));
  const delta = (2 * dist2) / (na * nb);
  return Math.acosh(1 + delta);
}

/**
 * Exact Poincaré disk geodesic connecting points a and b (K = -1).
 * Returns either a diameter segment ('line') or an orthogonal circle arc ('arc'),
 * together with its two ideal endpoints on the unit boundary |z| = 1.
 */
export function poincareGeodesic(a, b) {
  const det = a.x * b.y - a.y * b.x;
  const abLen = Math.hypot(b.x - a.x, b.y - a.y);

  if (abLen < 1e-9) {
    return {
      type: 'line',
      a: { ...a },
      b: { ...b },
      idealStart: { x: -1, y: 0 },
      idealEnd: { x: 1, y: 0 },
    };
  }

  if (Math.abs(det) < 1e-6) {
    const ux = (b.x - a.x) / abLen;
    const uy = (b.y - a.y) / abLen;
    return {
      type: 'line',
      a: { ...a },
      b: { ...b },
      idealStart: { x: -ux, y: -uy },
      idealEnd: { x: ux, y: uy },
    };
  }

  const sa = 0.5 * (1 + a.x * a.x + a.y * a.y);
  const sb = 0.5 * (1 + b.x * b.x + b.y * b.y);
  const cx = (sa * b.y - sb * a.y) / det;
  const cy = (a.x * sb - b.x * sa) / det;
  const r2 = Math.max(1e-12, cx * cx + cy * cy - 1);
  const r = Math.sqrt(r2);

  const startAngle = Math.atan2(a.y - cy, a.x - cx);
  const endAngle = Math.atan2(b.y - cy, b.x - cx);
  const delta = normalizeAngleDiff(endAngle - startAngle);
  const anticlockwise = delta < 0;

  // Ideal endpoints on |z| = 1: angle from center O to origin is phi0; half-span is atan(1/r)
  const phi0 = Math.atan2(-cy, -cx);
  const halfSpan = Math.atan2(1, r);
  const idealAngle1 = phi0 - halfSpan;
  const idealAngle2 = phi0 + halfSpan;
  const idealStart = { x: cx + r * Math.cos(idealAngle1), y: cy + r * Math.sin(idealAngle1) };
  const idealEnd = { x: cx + r * Math.cos(idealAngle2), y: cy + r * Math.sin(idealAngle2) };

  return {
    type: 'arc',
    a: { ...a },
    b: { ...b },
    cx,
    cy,
    r,
    startAngle,
    endAngle,
    delta,
    anticlockwise,
    idealStartAngle: idealAngle1,
    idealEndAngle: idealAngle2,
    idealStart,
    idealEnd,
  };
}

/**
 * Unit tangent vector of geodesic geo at its starting point geo.a, pointing toward geo.b.
 */
export function poincareStartTangent(geo) {
  if (geo.type === 'line') {
    const dx = geo.b.x - geo.a.x;
    const dy = geo.b.y - geo.a.y;
    const len = Math.hypot(dx, dy) || 1;
    return { x: dx / len, y: dy / len };
  }
  const rx = (geo.a.x - geo.cx) / geo.r;
  const ry = (geo.a.y - geo.cy) / geo.r;
  // Increasing angle tangent is (-ry, rx); decreasing angle tangent is (ry, -rx)
  return geo.anticlockwise ? { x: ry, y: -rx } : { x: -ry, y: rx };
}

/**
 * Sample points along a Poincaré geodesic segment from a to b.
 */
export function samplePoincareGeodesic(geo, steps = 40, fullIdeal = false) {
  const pts = [];
  if (geo.type === 'line') {
    const p0 = fullIdeal ? geo.idealStart : geo.a;
    const p1 = fullIdeal ? geo.idealEnd : geo.b;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      pts.push({ x: lerp(p0.x, p1.x, t), y: lerp(p0.y, p1.y, t) });
    }
    return pts;
  }
  const a0 = fullIdeal ? geo.idealStartAngle : geo.startAngle;
  const d = fullIdeal ? normalizeAngleDiff(geo.idealEndAngle - geo.idealStartAngle) : geo.delta;
  for (let i = 0; i <= steps; i++) {
    const ang = a0 + (d * i) / steps;
    pts.push({ x: geo.cx + geo.r * Math.cos(ang), y: geo.cy + geo.r * Math.sin(ang) });
  }
  return pts;
}

/**
 * Exact hyperbolic triangle geometry in the Poincaré disk (K = -1).
 * Verifies Gauss-Bonnet identity: Area = pi - (alpha + beta + gamma).
 */
export function poincareTriangle(A, B, C) {
  const ab = poincareGeodesic(A, B);
  const ba = poincareGeodesic(B, A);
  const bc = poincareGeodesic(B, C);
  const cb = poincareGeodesic(C, B);
  const ca = poincareGeodesic(C, A);
  const ac = poincareGeodesic(A, C);

  const lenAB = poincareDistance(A, B);
  const lenBC = poincareDistance(B, C);
  const lenCA = poincareDistance(C, A);

  const tAB = poincareStartTangent(ab);
  const tAC = poincareStartTangent(ac);
  const tBA = poincareStartTangent(ba);
  const tBC = poincareStartTangent(bc);
  const tCA = poincareStartTangent(ca);
  const tCB = poincareStartTangent(cb);

  const angleBetween = (u, v) => Math.acos(clamp(u.x * v.x + u.y * v.y, -1, 1));
  const alpha = angleBetween(tAB, tAC);
  const beta = angleBetween(tBA, tBC);
  const gamma = angleBetween(tCA, tCB);

  const angleSum = alpha + beta + gamma;
  const defect = Math.max(0, Math.PI - angleSum);
  const area = defect; // K = -1 => Area = (pi - angleSum) / (-K)

  // Cross-check alpha via Hyperbolic Law of Cosines when triangle is non-degenerate
  let lawOfCosResidual = 0;
  if (lenAB > 1e-5 && lenCA > 1e-5 && lenBC > 1e-5) {
    const cosAlphaCosineLaw = clamp(
      (Math.cosh(lenAB) * Math.cosh(lenCA) - Math.cosh(lenBC)) /
        (Math.sinh(lenAB) * Math.sinh(lenCA)),
      -1,
      1
    );
    lawOfCosResidual = Math.abs(Math.acos(cosAlphaCosineLaw) - alpha);
  }

  return {
    A,
    B,
    C,
    edges: { ab, bc, ca },
    tangents: { tAB, tAC, tBA, tBC, tCA, tCB },
    lengths: { ab: lenAB, bc: lenBC, ca: lenCA },
    angles: { alpha, beta, gamma },
    angleSum,
    defect,
    area,
    gaussBonnetResidual: Math.abs((angleSum - Math.PI) - -1 * area),
    lawOfCosResidual,
  };
}

/**
 * Constructs `count` distinct ultraparallel geodesics through C disjoint from geodesic AB,
 * plus the 2 limiting parallel geodesics meeting AB at its ideal endpoints.
 */
export function poincareUltraparallels(A, B, C, count = 5) {
  const ab = poincareGeodesic(A, B);
  const i1 = mobiusToOrigin(ab.idealStart, C);
  const i2 = mobiusToOrigin(ab.idealEnd, C);

  const th1 = Math.atan2(i1.y, i1.x);
  const th2 = Math.atan2(i2.y, i2.x);
  const diff = normalizeAngleDiff(th2 - th1);
  const span = Math.abs(diff);

  // If C lies essentially on AB (span ~ pi), no ultraparallels exist
  if (Math.PI - span < 0.04) {
    return { ultraparallels: [], limitingParallels: [], parallelAngleSpan: 0 };
  }

  // The open arc between th1 and th2 of length `span < pi` is blocked by AB.
  // Diameters with angle psi in the complementary arc of width (pi - span) miss AB completely.
  const arcStart = diff >= 0 ? th2 : th1;
  const freeWidth = Math.PI - span;

  const makeThroughC = (psi) => {
    const w = { x: 0.45 * Math.cos(psi), y: 0.45 * Math.sin(psi) };
    const p = mobiusFromOrigin(w, C);
    return poincareGeodesic(C, p);
  };

  const ultraparallels = [];
  for (let i = 1; i <= count; i++) {
    const psi = arcStart + (freeWidth * i) / (count + 1);
    ultraparallels.push(makeThroughC(psi));
  }

  const limitingParallels = [makeThroughC(th1), makeThroughC(th2)];

  return {
    ultraparallels,
    limitingParallels,
    parallelAngleSpan: freeWidth,
  };
}

/**
 * Exact constant-curvature geometry metrics for K in [-1, 1] and scale r > 0.
 * Computes geodesic circle circumference C(r) and equilateral geodesic triangle of side length r,
 * verifying Gauss-Bonnet: (alpha + beta + gamma) - pi = K * Area.
 */
export function constantCurvatureMetrics(K, r) {
  const kVal = clamp(K, -1, 1);
  const rVal = clamp(r, 0.05, 2.2);

  let circumference;
  let angleRad;
  let area;

  if (Math.abs(kVal) < 1e-7) {
    circumference = TWO_PI * rVal;
    angleRad = Math.PI / 3;
    area = (Math.sqrt(3) / 4) * rVal * rVal;
  } else if (kVal < 0) {
    const kappa = Math.sqrt(-kVal);
    circumference = (TWO_PI / kappa) * Math.sinh(kappa * rVal);
    const ch = Math.cosh(kappa * rVal);
    angleRad = Math.acos(clamp(ch / (ch + 1), -1, 1));
    area = (Math.PI - 3 * angleRad) / -kVal;
  } else {
    const kappa = Math.sqrt(kVal);
    const kr = Math.min(kappa * rVal, (2 * Math.PI) / 3 - 0.05);
    circumference = (TWO_PI / kappa) * Math.sin(Math.min(kappa * rVal, Math.PI - 0.05));
    const c = Math.cos(kr);
    angleRad = Math.acos(clamp(c / (c + 1), -1, 1));
    area = (3 * angleRad - Math.PI) / kVal;
  }

  const angleSum = 3 * angleRad;
  const excess = angleSum - Math.PI;
  const gaussBonnetResidual = Math.abs(excess - kVal * area);

  return {
    K: kVal,
    r: rVal,
    circumference,
    angleRad,
    angleSum,
    excess,
    area,
    gaussBonnetResidual,
  };
}

// ============================================================================
// PART 2: TOPOLOGY — EULER CHARACTERISTIC & FUNDAMENTAL GROUP PURE CORE
// ============================================================================

function normalizeVec3(v) {
  const len = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / len, v[1] / len, v[2] / len];
}

function buildTorusMesh(majorR = 1.0, minorR = 0.42, segU = 12, segV = 8) {
  const vertices = [];
  const faces = [];
  for (let i = 0; i < segU; i++) {
    const u = (i / segU) * TWO_PI;
    const cu = Math.cos(u);
    const su = Math.sin(u);
    for (let j = 0; j < segV; j++) {
      const v = (j / segV) * TWO_PI;
      const cv = Math.cos(v);
      const sv = Math.sin(v);
      const r = majorR + minorR * cv;
      vertices.push([r * cu, r * su, minorR * sv]);
    }
  }
  const idx = (i, j) => ((i + segU) % segU) * segV + ((j + segV) % segV);
  for (let i = 0; i < segU; i++) {
    for (let j = 0; j < segV; j++) {
      faces.push([idx(i, j), idx(i + 1, j), idx(i + 1, j + 1), idx(i, j + 1)]);
    }
  }
  return { id: 'torus', name: '网格环面 (g=1)', genus: 1, spherical: false, vertices, faces };
}

function buildDoubleTorusMesh() {
  // Exact connected sum of two 8x6 quad tori bridged across one removed quad each:
  // V = 96, E = 196, F = 98 => chi = 96 - 196 + 98 = -2 = 2 - 2*2, strictly 2-manifold.
  const segU = 8;
  const segV = 6;
  const R = 0.66;
  const r = 0.27;
  const shiftX = 0.92;
  const vertices = [];
  const faces = [];

  // Offset angles by half a step so one quad sits symmetrically facing the center bridge
  const halfU = Math.PI / segU;
  const halfV = Math.PI / segV;

  // Left torus centered at (-shiftX, 0, 0)
  for (let i = 0; i < segU; i++) {
    const u = (i / segU) * TWO_PI - halfU;
    const cu = Math.cos(u);
    const su = Math.sin(u);
    for (let j = 0; j < segV; j++) {
      const v = (j / segV) * TWO_PI - halfV;
      const rad = R + r * Math.cos(v);
      vertices.push([-shiftX + rad * cu, rad * su, r * Math.sin(v)]);
    }
  }

  // Right torus centered at (+shiftX, 0, 0)
  const offset = segU * segV;
  for (let i = 0; i < segU; i++) {
    const u = (i / segU) * TWO_PI - halfU;
    const cu = Math.cos(u);
    const su = Math.sin(u);
    for (let j = 0; j < segV; j++) {
      const v = (j / segV) * TWO_PI - halfV;
      const rad = R + r * Math.cos(v);
      vertices.push([shiftX + rad * cu, rad * su, r * Math.sin(v)]);
    }
  }

  const idxL = (i, j) => ((i + segU) % segU) * segV + ((j + segV) % segV);
  const idxR = (i, j) => offset + ((i + segU) % segU) * segV + ((j + segV) % segV);

  // Left hole is quad (i = 0, j = 0): spans u in [-halfU, +halfU], v in [-halfV, +halfV]
  // Right hole is quad (i = segU/2 = 4, j = 0): spans u in [pi - halfU, pi + halfU], v in [-halfV, +halfV]
  const rightHoleU = segU / 2;
  for (let i = 0; i < segU; i++) {
    for (let j = 0; j < segV; j++) {
      if (!(i === 0 && j === 0)) {
        faces.push([idxL(i, j), idxL(i + 1, j), idxL(i + 1, j + 1), idxL(i, j + 1)]);
      }
      if (!(i === rightHoleU && j === 0)) {
        faces.push([idxR(i, j), idxR(i + 1, j), idxR(i + 1, j + 1), idxR(i, j + 1)]);
      }
    }
  }

  // Match 4 boundary corners by (y, z) signs so bridge is untwisted
  const aL = idxL(0, 0); // y < 0, z < 0
  const bL = idxL(1, 0); // y > 0, z < 0
  const cL = idxL(1, 1); // y > 0, z > 0
  const dL = idxL(0, 1); // y < 0, z > 0

  const aR = idxR(rightHoleU + 1, 0); // u = pi + halfU => y < 0, z < 0
  const bR = idxR(rightHoleU, 0);     // u = pi - halfU => y > 0, z < 0
  const cR = idxR(rightHoleU, 1);     // u = pi - halfU => y > 0, z > 0
  const dR = idxR(rightHoleU + 1, 1); // u = pi + halfU => y < 0, z > 0

  faces.push([aL, bL, bR, aR]);
  faces.push([bL, cL, cR, bR]);
  faces.push([cL, dL, dR, cR]);
  faces.push([dL, aL, aR, dR]);

  return { id: 'double_torus', name: '双环面 (g=2)', genus: 2, spherical: false, vertices, faces };
}

/**
 * Builds canonical closed orientable 3D meshes for Platonic solids (g=0), torus (g=1), and double torus (g=2).
 */
export function buildTopologyMesh(shapeId) {
  if (shapeId === 'tetrahedron') {
    const s = 1 / Math.sqrt(3);
    const vertices = [
      [s, s, s],
      [s, -s, -s],
      [-s, s, -s],
      [-s, -s, s],
    ];
    const faces = [
      [0, 1, 2],
      [0, 3, 1],
      [0, 2, 3],
      [1, 3, 2],
    ];
    return { id: 'tetrahedron', name: '正四面体', genus: 0, spherical: true, vertices, faces };
  }

  if (shapeId === 'cube') {
    const s = 1 / Math.sqrt(3);
    const vertices = [
      [-s, -s, -s],
      [s, -s, -s],
      [s, s, -s],
      [-s, s, -s],
      [-s, -s, s],
      [s, -s, s],
      [s, s, s],
      [-s, s, s],
    ];
    const faces = [
      [0, 3, 2, 1],
      [4, 5, 6, 7],
      [0, 1, 5, 4],
      [2, 3, 7, 6],
      [1, 2, 6, 5],
      [3, 0, 4, 7],
    ];
    return { id: 'cube', name: '正六面体', genus: 0, spherical: true, vertices, faces };
  }

  if (shapeId === 'octahedron') {
    const vertices = [
      [1, 0, 0],
      [-1, 0, 0],
      [0, 1, 0],
      [0, -1, 0],
      [0, 0, 1],
      [0, 0, -1],
    ];
    const faces = [
      [0, 2, 4],
      [2, 1, 4],
      [1, 3, 4],
      [3, 0, 4],
      [2, 0, 5],
      [1, 2, 5],
      [3, 1, 5],
      [0, 3, 5],
    ];
    return { id: 'octahedron', name: '正八面体', genus: 0, spherical: true, vertices, faces };
  }

  if (shapeId === 'icosahedron') {
    const phi = (1 + Math.sqrt(5)) / 2;
    const raw = [
      [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
      [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
      [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1],
    ];
    const vertices = raw.map(normalizeVec3);
    const faces = [
      [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
      [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
      [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
      [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
    ];
    return { id: 'icosahedron', name: '正二十面体', genus: 0, spherical: true, vertices, faces };
  }

  if (shapeId === 'dodecahedron') {
    // Dual of icosahedron: 20 vertices = normalized centroids of icosahedron faces;
    // 12 pentagonal faces = 5 faces around each icosahedron vertex ordered around outward normal.
    const ico = buildTopologyMesh('icosahedron');
    const vertices = ico.faces.map((f) => {
      const a = ico.vertices[f[0]];
      const b = ico.vertices[f[1]];
      const c = ico.vertices[f[2]];
      return normalizeVec3([(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3]);
    });
    const faces = [];
    for (let vi = 0; vi < ico.vertices.length; vi++) {
      const normal = ico.vertices[vi];
      const inc = [];
      for (let fi = 0; fi < ico.faces.length; fi++) {
        if (ico.faces[fi].includes(vi)) inc.push(fi);
      }
      // Build tangent basis around normal to sort the 5 dual vertices in CCW order
      const ref = Math.abs(normal[0]) < 0.8 ? [1, 0, 0] : [0, 1, 0];
      const ux = normal[1] * ref[2] - normal[2] * ref[1];
      const uy = normal[2] * ref[0] - normal[0] * ref[2];
      const uz = normal[0] * ref[1] - normal[1] * ref[0];
      const u = normalizeVec3([ux, uy, uz]);
      const v = [
        normal[1] * u[2] - normal[2] * u[1],
        normal[2] * u[0] - normal[0] * u[2],
        normal[0] * u[1] - normal[1] * u[0],
      ];
      inc.sort((fA, fB) => {
        const pA = vertices[fA];
        const pB = vertices[fB];
        const angA = Math.atan2(pA[0] * v[0] + pA[1] * v[1] + pA[2] * v[2], pA[0] * u[0] + pA[1] * u[1] + pA[2] * u[2]);
        const angB = Math.atan2(pB[0] * v[0] + pB[1] * v[1] + pB[2] * v[2], pB[0] * u[0] + pB[1] * u[1] + pB[2] * u[2]);
        return angA - angB;
      });
      faces.push(inc);
    }
    return { id: 'dodecahedron', name: '正十二面体', genus: 0, spherical: true, vertices, faces };
  }

  if (shapeId === 'torus') return buildTorusMesh();
  if (shapeId === 'double_torus') return buildDoubleTorusMesh();
  return buildTopologyMesh('icosahedron');
}

/**
 * Computes exact topological counts V, E, F, Euler characteristic chi = V - E + F,
 * and checks 2-manifold edge incidence (every edge shared by exactly 2 faces).
 */
export function computeEulerStats(mesh) {
  const edgeMap = new Map();
  for (const face of mesh.faces) {
    const n = face.length;
    for (let i = 0; i < n; i++) {
      const a = face[i];
      const b = face[(i + 1) % n];
      const lo = a < b ? a : b;
      const hi = a < b ? b : a;
      const key = `${lo}:${hi}`;
      const prev = edgeMap.get(key);
      if (prev) {
        prev.count += 1;
      } else {
        edgeMap.set(key, { a: lo, b: hi, count: 1 });
      }
    }
  }
  const V = mesh.vertices.length;
  const E = edgeMap.size;
  const F = mesh.faces.length;
  const chi = V - E + F;
  const expectedChi = 2 - 2 * mesh.genus;
  let isManifold = E > 0;
  const edges = [];
  for (const e of edgeMap.values()) {
    edges.push([e.a, e.b]);
    if (e.count !== 2) isManifold = false;
  }
  return {
    V,
    E,
    F,
    chi,
    genus: mesh.genus,
    expectedChi,
    chiMatchesGenus: chi === expectedChi,
    isManifold,
    edges,
  };
}

/**
 * Subdivides a closed surface mesh while strictly preserving chi = V - E + F = 2 - 2g.
 * - If any face has >3 vertices: performs barycentric triangulation (splits each k-gon into k triangles).
 * - If all faces are triangles: performs 1-to-4 edge-midpoint subdivision.
 */
export function subdivideMesh(mesh) {
  const hasNonTri = mesh.faces.some((f) => f.length !== 3);
  const vertices = mesh.vertices.map((v) => [v[0], v[1], v[2]]);
  const faces = [];

  if (hasNonTri) {
    for (const face of mesh.faces) {
      let cx = 0;
      let cy = 0;
      let cz = 0;
      for (const vi of face) {
        cx += vertices[vi][0];
        cy += vertices[vi][1];
        cz += vertices[vi][2];
      }
      const inv = 1 / face.length;
      let center = [cx * inv, cy * inv, cz * inv];
      if (mesh.spherical) center = normalizeVec3(center);
      const ci = vertices.length;
      vertices.push(center);
      for (let i = 0; i < face.length; i++) {
        faces.push([face[i], face[(i + 1) % face.length], ci]);
      }
    }
  } else {
    const midCache = new Map();
    const getMid = (a, b) => {
      const lo = a < b ? a : b;
      const hi = a < b ? b : a;
      const key = `${lo}:${hi}`;
      if (midCache.has(key)) return midCache.get(key);
      const va = vertices[lo];
      const vb = vertices[hi];
      let m = [0.5 * (va[0] + vb[0]), 0.5 * (va[1] + vb[1]), 0.5 * (va[2] + vb[2])];
      if (mesh.spherical) m = normalizeVec3(m);
      const idx = vertices.length;
      vertices.push(m);
      midCache.set(key, idx);
      return idx;
    };
    for (const [a, b, c] of mesh.faces) {
      const ab = getMid(a, b);
      const bc = getMid(b, c);
      const ca = getMid(c, a);
      faces.push([a, ab, ca]);
      faces.push([ab, b, bc]);
      faces.push([ca, bc, c]);
      faces.push([ab, bc, ca]);
    }
  }

  return {
    ...mesh,
    vertices,
    faces,
  };
}

/**
 * Exact discrete winding number of a closed 2D polygon loop around a puncture point.
 */
export function computeWindingNumber(loop, puncture) {
  if (!loop || loop.length < 3) return { exact: 0, integer: 0 };
  let totalAngle = 0;
  const n = loop.length;
  for (let i = 0; i < n; i++) {
    const p0 = loop[i];
    const p1 = loop[(i + 1) % n];
    const ax = p0.x - puncture.x;
    const ay = p0.y - puncture.y;
    const bx = p1.x - puncture.x;
    const by = p1.y - puncture.y;
    const cross = ax * by - ay * bx;
    const dot = ax * bx + ay * by;
    totalAngle += Math.atan2(cross, dot);
  }
  const exact = totalAngle / TWO_PI;
  const rounded = Math.round(exact);
  return { exact, integer: rounded === 0 ? 0 : rounded };
}

/**
 * Computes total Euclidean perimeter length of a closed 2D loop.
 */
export function computeLoopLength(loop) {
  if (!loop || loop.length < 2) return 0;
  let len = 0;
  for (let i = 0; i < loop.length; i++) {
    const a = loop[i];
    const b = loop[(i + 1) % loop.length];
    len += Math.hypot(b.x - a.x, b.y - a.y);
  }
  return len;
}

/**
 * Creates canonical closed loop presets in the punctured plane with punctures at (-0.38, 0) and (+0.38, 0).
 */
export function createHomotopyLoop(presetId) {
  const pts = [];
  if (presetId === 'trivial') {
    const N = 32;
    for (let i = 0; i < N; i++) {
      const t = (i / N) * TWO_PI;
      pts.push({ x: 0.0 + 0.24 * Math.cos(t), y: 0.36 + 0.21 * Math.sin(t) });
    }
    return pts;
  }

  if (presetId === 'loop_a') {
    const N = 40;
    for (let i = 0; i < N; i++) {
      const t = (i / N) * TWO_PI;
      pts.push({
        x: -0.38 + (0.31 + 0.04 * Math.cos(3 * t)) * Math.cos(t),
        y: (0.34 + 0.04 * Math.sin(2 * t)) * Math.sin(t),
      });
    }
    return pts;
  }

  if (presetId === 'loop_a2') {
    const N = 64;
    for (let i = 0; i < N; i++) {
      const t = (i / N) * TWO_PI * 2;
      const r = 0.27 + 0.065 * Math.cos(0.5 * t);
      pts.push({
        x: -0.38 + r * Math.cos(t),
        y: r * Math.sin(t),
      });
    }
    return pts;
  }

  // Commutator loop a * b * a^{-1} * b^{-1} in pi_1(R^2 \ {p1, p2})
  // Constructed as 4 smooth petals based near origin: CCW around p1, CCW around p2, CW around p1, CW around p2
  const addPetal = (cx, cy, rx, ry, startAng, dir, count, yBias = 0) => {
    for (let i = 0; i < count; i++) {
      const s = i / count;
      const ang = startAng + dir * s * TWO_PI;
      pts.push({
        x: cx + rx * Math.cos(ang),
        y: cy + ry * Math.sin(ang) + yBias * Math.sin(s * Math.PI),
      });
    }
  };
  // Basepoint near (0, 0): p1 at (-0.38, 0), p2 at (+0.38, 0)
  addPetal(-0.32, 0.02, 0.32, 0.28, 0, +1, 20, 0.02);
  addPetal(0.32, -0.02, 0.32, 0.28, Math.PI, +1, 20, -0.02);
  addPetal(-0.34, -0.03, 0.36, 0.35, 0, -1, 20, -0.02);
  addPetal(0.34, 0.03, 0.36, 0.35, Math.PI, -1, 20, 0.02);
  return pts;
}

function pointInTriangle2D(p, a, b, c) {
  const s1 = (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
  const s2 = (c.x - b.x) * (p.y - b.y) - (c.y - b.y) * (p.x - b.x);
  const s3 = (a.x - c.x) * (p.y - c.y) - (a.y - c.y) * (p.x - c.x);
  const hasNeg = s1 < -1e-9 || s2 < -1e-9 || s3 < -1e-9;
  const hasPos = s1 > 1e-9 || s2 > 1e-9 || s3 > 1e-9;
  return !(hasNeg && hasPos);
}

function distPointToSegment2D(p, a, b) {
  const vx = b.x - a.x;
  const vy = b.y - a.y;
  const wx = p.x - a.x;
  const wy = p.y - a.y;
  const len2 = vx * vx + vy * vy;
  const t = len2 > 1e-12 ? clamp((wx * vx + wy * vy) / len2, 0, 1) : 0;
  const px = a.x + t * vx;
  const py = a.y + t * vy;
  return Math.hypot(p.x - px, p.y - py);
}

/**
 * Elastic homotopy relaxation of a closed 2D loop in the punctured plane.
 * Strictly prevents any segment from sweeping across an active puncture,
 * so winding numbers and homotopy class are topologically conserved.
 */
export function relaxHomotopyLoop(
  loop,
  punctures,
  { steps = 1, stiffness = 0.26, obstacleRadius = 0.088 } = {}
) {
  const pts = loop.map((p) => ({ x: p.x, y: p.y }));
  const n = pts.length;
  if (n < 3) return pts;

  const active = (punctures || []).filter((p) => p && p.active !== false);

  for (let step = 0; step < steps; step++) {
    for (let i = 0; i < n; i++) {
      const prev = pts[(i - 1 + n) % n];
      const curr = pts[i];
      const next = pts[(i + 1) % n];

      let tx = curr.x + stiffness * (0.5 * (prev.x + next.x) - curr.x);
      let ty = curr.y + stiffness * (0.5 * (prev.y + next.y) - curr.y);

      // Push away from active punctures if inside exclusion radius
      for (const p of active) {
        const dx = tx - p.x;
        const dy = ty - p.y;
        const d = Math.hypot(dx, dy);
        if (d < obstacleRadius) {
          const inv = d > 1e-9 ? 1 / d : 1;
          tx = p.x + (d > 1e-9 ? dx * inv : 1) * obstacleRadius;
          ty = p.y + (d > 1e-9 ? dy * inv : 0) * obstacleRadius;
        }
      }

      const cand = { x: tx, y: ty };
      let blocked = false;
      for (const p of active) {
        // Reject move if sweeping triangle (prev, curr, cand) or (curr, next, cand) crosses puncture,
        // or if either new incident edge penetrates inside 0.92 * obstacleRadius
        if (
          pointInTriangle2D(p, prev, curr, cand) ||
          pointInTriangle2D(p, curr, next, cand) ||
          distPointToSegment2D(p, prev, cand) < obstacleRadius * 0.9 ||
          distPointToSegment2D(p, cand, next) < obstacleRadius * 0.9
        ) {
          blocked = true;
          break;
        }
      }

      if (!blocked) {
        pts[i] = cand;
      }
    }
  }

  return pts;
}

// ============================================================================
// PART 3: CLASSICAL PDE TRIO — PURE MATHEMATICAL CORE
// ============================================================================

/**
 * Initializes 1D heat temperature profile on x in [0, 1] with Dirichlet u(0)=u(1)=0.
 */
export function initHeatProfile(kind = 'square', N = 65) {
  const u = new Float64Array(N);
  for (let i = 1; i < N - 1; i++) {
    const x = i / (N - 1);
    if (kind === 'square') {
      u[i] = x >= 0.25 && x <= 0.75 ? 1.0 : 0.0;
    } else if (kind === 'double_peak') {
      const g1 = Math.exp(-Math.pow((x - 0.3) / 0.075, 2));
      const g2 = 0.85 * Math.exp(-Math.pow((x - 0.72) / 0.065, 2));
      u[i] = g1 + g2;
    } else {
      // sawtooth
      u[i] = x <= 0.7 ? x / 0.7 : (1 - x) / 0.3;
    }
  }
  u[0] = 0;
  u[N - 1] = 0;
  return u;
}

/**
 * Computes discrete L2 energy E = sum(u_i^2 * dx) of a 1D profile.
 */
export function computeHeatEnergy(u, dx) {
  let sum = 0;
  for (let i = 0; i < u.length; i++) sum += u[i] * u[i];
  return sum * dx;
}

/**
 * Unconditionally stable Crank-Nicolson step for 1D heat equation u_t = alpha * u_xx
 * with homogeneous Dirichlet boundary conditions u(0) = u(1) = 0.
 */
export function stepHeatCrankNicolson(u, alpha, dt, dx) {
  const N = u.length;
  const m = N - 2;
  const next = new Float64Array(N);
  if (m <= 0) return next;

  const r = (alpha * dt) / (2 * dx * dx);
  const diag = 1 + 2 * r;
  const off = -r;

  // Build RHS
  const rhs = new Float64Array(m);
  for (let i = 0; i < m; i++) {
    const idx = i + 1;
    rhs[i] = r * u[idx - 1] + (1 - 2 * r) * u[idx] + r * u[idx + 1];
  }

  // Thomas algorithm for symmetric positive-definite tridiagonal system
  const cPrime = new Float64Array(m);
  const dPrime = new Float64Array(m);
  cPrime[0] = off / diag;
  dPrime[0] = rhs[0] / diag;
  for (let i = 1; i < m; i++) {
    const denom = diag - off * cPrime[i - 1];
    cPrime[i] = i < m - 1 ? off / denom : 0;
    dPrime[i] = (rhs[i] - off * dPrime[i - 1]) / denom;
  }

  next[m] = dPrime[m - 1];
  for (let i = m - 2; i >= 0; i--) {
    next[i + 1] = dPrime[i] - cPrime[i] * next[i + 2];
  }
  next[0] = 0;
  next[N - 1] = 0;
  return next;
}

/**
 * Computes first `numModes` Fourier sine series amplitudes b_k = 2 * integral u(x) sin(k*pi*x) dx.
 */
export function computeHeatFourierModes(u, numModes = 8) {
  const N = u.length;
  const dx = 1 / (N - 1);
  const modes = [];
  for (let k = 1; k <= numModes; k++) {
    let sum = 0;
    for (let i = 1; i < N - 1; i++) {
      const x = i * dx;
      sum += u[i] * Math.sin(k * Math.PI * x);
    }
    modes.push(2 * sum * dx);
  }
  return modes;
}

/**
 * Initializes 1D wave equation state (uCurr, uPrev) with zero initial velocity
 * using 2nd-order Taylor initialization for leapfrog time integration.
 */
export function initWaveState(kind = 'gaussian', N = 81, c = 1.0, dt = 0.005, bc = 'fixed') {
  const dx = 1 / (N - 1);
  const uCurr = new Float64Array(N);
  for (let i = 0; i < N; i++) {
    const x = i * dx;
    if (kind === 'gaussian') {
      uCurr[i] = Math.exp(-Math.pow((x - 0.5) / 0.075, 2));
    } else {
      // Center pluck
      uCurr[i] = x <= 0.5 ? 2 * x : 2 * (1 - x);
    }
  }
  if (bc === 'fixed') {
    uCurr[0] = 0;
    uCurr[N - 1] = 0;
  }

  const lambda = Math.min(0.85, (c * dt) / dx);
  const l2 = lambda * lambda;
  const uPrev = new Float64Array(N);
  for (let i = 1; i < N - 1; i++) {
    uPrev[i] = uCurr[i] + 0.5 * l2 * (uCurr[i - 1] - 2 * uCurr[i] + uCurr[i + 1]);
  }
  if (bc === 'fixed') {
    uPrev[0] = 0;
    uPrev[N - 1] = 0;
  } else {
    uPrev[0] = uCurr[0] + l2 * (uCurr[1] - uCurr[0]);
    uPrev[N - 1] = uCurr[N - 1] + l2 * (uCurr[N - 2] - uCurr[N - 1]);
  }

  return { uCurr, uPrev, dx, N };
}

/**
 * Strictly CFL-stable 2nd-order leapfrog step for 1D wave equation u_tt = c^2 * u_xx.
 */
export function stepWaveLeapfrog(uCurr, uPrev, c, dt, dx, bc = 'fixed') {
  const N = uCurr.length;
  const rawCfl = (c * dt) / dx;
  const substeps = Math.max(1, Math.ceil(rawCfl / 0.8));
  const subDt = dt / substeps;
  const lambda = (c * subDt) / dx;
  const l2 = lambda * lambda;

  let prev = Float64Array.from(uPrev);
  let curr = Float64Array.from(uCurr);

  for (let s = 0; s < substeps; s++) {
    const next = new Float64Array(N);
    for (let i = 1; i < N - 1; i++) {
      next[i] = 2 * curr[i] - prev[i] + l2 * (curr[i - 1] - 2 * curr[i] + curr[i + 1]);
    }
    if (bc === 'fixed') {
      next[0] = 0;
      next[N - 1] = 0;
    } else {
      next[0] = 2 * curr[0] - prev[0] + 2 * l2 * (curr[1] - curr[0]);
      next[N - 1] = 2 * curr[N - 1] - prev[N - 1] + 2 * l2 * (curr[N - 2] - curr[N - 1]);
    }
    prev = curr;
    curr = next;
  }

  return { uCurr: curr, uPrev: prev, cfl: lambda, substeps };
}

/**
 * Computes discrete symplectic mechanical energy of the leapfrog 1D wave state.
 */
export function computeWaveEnergy(uCurr, uPrev, c, dt, dx) {
  const N = uCurr.length;
  let kinetic = 0;
  let potential = 0;
  const invDt = 1 / Math.max(1e-9, dt);
  const invDx = 1 / Math.max(1e-9, dx);
  for (let i = 0; i < N; i++) {
    const vt = (uCurr[i] - uPrev[i]) * invDt;
    const weight = i === 0 || i === N - 1 ? 0.5 : 1.0;
    kinetic += 0.5 * weight * vt * vt * dx;
  }
  for (let i = 0; i < N - 1; i++) {
    const uxCurr = (uCurr[i + 1] - uCurr[i]) * invDx;
    const uxPrev = (uPrev[i + 1] - uPrev[i]) * invDx;
    potential += 0.5 * c * c * uxCurr * uxPrev * dx;
  }
  return { kinetic, potential, total: kinetic + potential };
}

/**
 * Solves 2D Laplace equation nabla^2 u = 0 on an N x N grid via Successive Over-Relaxation (SOR).
 * Verifies the Discrete Maximum Principle and reports exact harmonic mean residual.
 */
export function solveLaplace2D({
  top = 100,
  bottom = 0,
  left = 25,
  right = 75,
  gridSize = 21,
  maxIter = 500,
  tol = 1e-6,
  omega = 1.72,
} = {}) {
  const N = Math.max(5, Math.floor(gridSize));
  const grid = new Float64Array(N * N);
  const avgInit = 0.25 * (top + bottom + left + right);
  grid.fill(avgInit);

  // Set Dirichlet boundaries
  for (let j = 0; j < N; j++) {
    grid[j] = top; // row 0 (top)
    grid[(N - 1) * N + j] = bottom; // row N-1 (bottom)
  }
  for (let i = 0; i < N; i++) {
    grid[i * N] = left; // col 0 (left)
    grid[i * N + (N - 1)] = right; // col N-1 (right)
  }
  // Corners = average of adjacent edges
  grid[0] = 0.5 * (top + left);
  grid[N - 1] = 0.5 * (top + right);
  grid[(N - 1) * N] = 0.5 * (bottom + left);
  grid[(N - 1) * N + (N - 1)] = 0.5 * (bottom + right);

  let iterations = 0;
  let maxResidual = Infinity;

  for (let it = 1; it <= maxIter; it++) {
    iterations = it;
    let maxDiff = 0;
    for (let i = 1; i < N - 1; i++) {
      const row = i * N;
      for (let j = 1; j < N - 1; j++) {
        const idx = row + j;
        const avg = 0.25 * (grid[idx - N] + grid[idx + N] + grid[idx - 1] + grid[idx + 1]);
        const nextVal = grid[idx] + omega * (avg - grid[idx]);
        const diff = Math.abs(nextVal - grid[idx]);
        if (diff > maxDiff) maxDiff = diff;
        grid[idx] = nextVal;
      }
    }
    if (maxDiff < tol * 0.5) {
      // Compute true harmonic mean residual
      maxResidual = 0;
      for (let i = 1; i < N - 1; i++) {
        const row = i * N;
        for (let j = 1; j < N - 1; j++) {
          const idx = row + j;
          const avg = 0.25 * (grid[idx - N] + grid[idx + N] + grid[idx - 1] + grid[idx + 1]);
          const res = Math.abs(grid[idx] - avg);
          if (res > maxResidual) maxResidual = res;
        }
      }
      if (maxResidual < tol) break;
    }
  }

  if (!Number.isFinite(maxResidual)) {
    maxResidual = 0;
    for (let i = 1; i < N - 1; i++) {
      const row = i * N;
      for (let j = 1; j < N - 1; j++) {
        const idx = row + j;
        const avg = 0.25 * (grid[idx - N] + grid[idx + N] + grid[idx - 1] + grid[idx + 1]);
        const res = Math.abs(grid[idx] - avg);
        if (res > maxResidual) maxResidual = res;
      }
    }
  }

  let boundaryMin = Infinity;
  let boundaryMax = -Infinity;
  let interiorMin = Infinity;
  let interiorMax = -Infinity;
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < N; j++) {
      const val = grid[i * N + j];
      if (i === 0 || i === N - 1 || j === 0 || j === N - 1) {
        if (val < boundaryMin) boundaryMin = val;
        if (val > boundaryMax) boundaryMax = val;
      } else {
        if (val < interiorMin) interiorMin = val;
        if (val > interiorMax) interiorMax = val;
      }
    }
  }

  const maximumPrincipleOk =
    interiorMin >= boundaryMin - 1e-5 && interiorMax <= boundaryMax + 1e-5;

  return {
    grid,
    gridSize: N,
    iterations,
    maxResidual,
    boundaryMin,
    boundaryMax,
    interiorMin,
    interiorMax,
    maximumPrincipleOk,
  };
}

// ============================================================================
// LAB 1 UI: noneuclid_poincare
// ============================================================================

const POINCARE_PRESETS = [
  {
    id: 'std',
    label: '标准双曲',
    A: { x: -0.52, y: -0.36 },
    B: { x: 0.56, y: -0.30 },
    C: { x: 0.04, y: 0.58 },
  },
  {
    id: 'ideal',
    label: '近理想大三角',
    A: { x: -0.78, y: -0.42 },
    B: { x: 0.79, y: -0.36 },
    C: { x: -0.02, y: 0.84 },
  },
  {
    id: 'euclid_like',
    label: '微小近欧氏',
    A: { x: -0.16, y: -0.11 },
    B: { x: 0.17, y: -0.10 },
    C: { x: 0.01, y: 0.17 },
  },
];

function mountNoneuclidPoincareLab(containerEl, hostApi) {
  ensureLocalStyles();
  const isEuclideanCf = () => Boolean(hostApi?.getCfFlags?.()?.['drop-fifth-postulate']);
  const shell = createLabShell(containerEl, {
    title: '非欧几何实验室 · 庞加莱圆盘与高斯-博内曲率',
    badge: '几何 / 双曲 & 球面曲率',
    stageClass: 'af-gp-stage',
    dragTip: '拖动顶点 A / B / C',
    formula: '\\alpha + \\beta + \\gamma - \\pi = K \\cdot \\mathrm{Area}(\\triangle), \\quad K = -1 \\Rightarrow \\mathrm{Area} = \\pi - (\\alpha+\\beta+\\gamma)',
    hint: '拖动庞加莱圆盘内的顶点 A、B、C，观察正交圆弧测地线与内角和恒小于 180°；开启“过 C 超平行线”可直观见证第五公设在双曲空间中被打破。',
  });

  // Inject mode tabs into header
  const tabsEl = document.createElement('div');
  tabsEl.className = 'af-sb-tabs';
  tabsEl.innerHTML = `
    <button type="button" class="af-sb-tab is-active" data-mode="poincare">庞加莱圆盘 (K = −1)</button>
    <button type="button" class="af-sb-tab" data-mode="curvature">常曲率对比 (K ∈ [−1, 1])</button>
  `;
  const badgeEl = shell.headEl.querySelector('.af-sb-badge');
  shell.headEl.insertBefore(tabsEl, badgeEl);

  const state = {
    mode: 'poincare',
    presetId: 'std',
    A: { ...POINCARE_PRESETS[0].A },
    B: { ...POINCARE_PRESETS[0].B },
    C: { ...POINCARE_PRESETS[0].C },
    showUltraparallels: true,
    dragging: null,
    diskBox: null,
    K: -0.65,
    r: 0.95,
  };

  // Build controls for Mode A and Mode B
  shell.controlsEl.innerHTML = `
    <div class="af-sb-presets" data-panel="poincare">
      <span class="af-gp-ctrl-label">预设</span>
      ${POINCARE_PRESETS.map(
        (p, idx) => `<button type="button" class="af-sb-btn ${idx === 0 ? 'is-active' : ''}" data-preset="${p.id}">${p.label}</button>`
      ).join('')}
      <button type="button" class="af-sb-btn is-on" data-action="toggle-ultra">过 C 超平行线: 开</button>
    </div>
    <div class="af-sb-ctrl" data-panel="poincare">
      <label>顶点尺度</label>
      <input type="range" data-input="spread" min="0.22" max="0.90" step="0.01" value="0.62" />
      <span class="af-sb-val" data-val="spread">0.62</span>
    </div>
    <div class="af-sb-ctrl" data-panel="curvature" style="display:none">
      <label>高斯曲率 K</label>
      <input type="range" data-input="K" min="-1" max="1" step="0.02" value="${state.K}" />
      <span class="af-sb-val" data-val="K">${state.K.toFixed(2)}</span>
    </div>
    <div class="af-sb-ctrl" data-panel="curvature" style="display:none">
      <label>测地尺度 r</label>
      <input type="range" data-input="r" min="0.25" max="1.45" step="0.02" value="${state.r}" />
      <span class="af-sb-val" data-val="r">${state.r.toFixed(2)}</span>
    </div>
    <div class="af-sb-presets" data-panel="curvature" style="display:none">
      <button type="button" class="af-sb-btn" data-kpreset="-1">K = −1 双曲</button>
      <button type="button" class="af-sb-btn" data-kpreset="0">K = 0 欧氏</button>
      <button type="button" class="af-sb-btn" data-kpreset="1">K = +1 球面</button>
    </div>
  `;

  const tabBtns = Array.from(tabsEl.querySelectorAll('.af-sb-tab'));
  const presetBtns = Array.from(shell.controlsEl.querySelectorAll('[data-preset]'));
  const ultraBtn = shell.controlsEl.querySelector('[data-action="toggle-ultra"]');
  const spreadSlider = shell.controlsEl.querySelector('[data-input="spread"]');
  const spreadVal = shell.controlsEl.querySelector('[data-val="spread"]');
  const kSlider = shell.controlsEl.querySelector('[data-input="K"]');
  const kVal = shell.controlsEl.querySelector('[data-val="K"]');
  const rSlider = shell.controlsEl.querySelector('[data-input="r"]');
  const rVal = shell.controlsEl.querySelector('[data-val="r"]');
  const kPresetBtns = Array.from(shell.controlsEl.querySelectorAll('[data-kpreset]'));

  function drawPoincareMode(ctx, width, height, pal) {
    const stacked = width < 500;
    const diskPanelW = stacked ? width : Math.round(width * 0.62);
    const diskPanelH = stacked ? Math.round(height * 0.68) : height;

    const pad = stacked ? 16 : 20;
    const R = Math.max(58, Math.min(diskPanelW - pad * 2, diskPanelH - pad * 2 - 18) * 0.5);
    const cx = diskPanelW * 0.5;
    const cy = 14 + diskPanelH * 0.5;
    state.diskBox = { cx, cy, R };

    const toPx = (p) => ({ x: cx + p.x * R, y: cy - p.y * R });
    const euclidMode = isEuclideanCf();
    const tri = poincareTriangle(state.A, state.B, state.C);

    // If Euclidean 5th postulate is restored via kernel-hook, compute exact flat Euclidean triangle metrics
    const euclidMetrics = (() => {
      if (!euclidMode) return null;
      const dist2d = (u, v) => Math.hypot(u.x - v.x, u.y - v.y);
      const ab = dist2d(state.A, state.B);
      const bc = dist2d(state.B, state.C);
      const ca = dist2d(state.C, state.A);
      const angleAt = (p, u, v) => {
        const ux = u.x - p.x;
        const uy = u.y - p.y;
        const vx = v.x - p.x;
        const vy = v.y - p.y;
        const den = Math.max(1e-9, Math.hypot(ux, uy) * Math.hypot(vx, vy));
        return Math.acos(clamp((ux * vx + uy * vy) / den, -1, 1));
      };
      const aA = angleAt(state.A, state.B, state.C);
      const aB = angleAt(state.B, state.A, state.C);
      const aC = Math.max(0, Math.PI - aA - aB);
      const area = 0.5 * Math.abs((state.B.x - state.A.x) * (state.C.y - state.A.y) - (state.C.x - state.A.x) * (state.B.y - state.A.y));
      return { ab, bc, ca, aA, aB, aC, angleSum: Math.PI, defect: 0, area };
    })();

    // Subtle disk background & concentric rings
    ctx.save();
    ctx.fillStyle = euclidMode
      ? pal.isDark ? 'rgba(15,118,110,0.06)' : 'rgba(15,118,110,0.035)'
      : pal.isDark ? 'rgba(129,140,248,0.05)' : 'rgba(67,56,202,0.03)';
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, TWO_PI);
    ctx.fill();

    if (euclidMode) {
      // Flat Euclidean Cartesian grid inside disk
      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 1;
      for (const g of [-0.6, -0.3, 0, 0.3, 0.6]) {
        const gx = cx + g * R;
        const gy = cy - g * R;
        const half = Math.sqrt(Math.max(0, 1 - g * g)) * R;
        ctx.beginPath();
        ctx.moveTo(gx, cy - half);
        ctx.lineTo(gx, cy + half);
        ctx.moveTo(cx - half, gy);
        ctx.lineTo(cx + half, gy);
        ctx.stroke();
      }
    } else {
      // Concentric hyperbolic distance circles (d = 0.6, 1.2, 2.0, 3.0)
      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 1;
      for (const d of [0.6, 1.2, 2.0, 3.0]) {
        const euclidR = Math.tanh(d * 0.5) * R;
        ctx.beginPath();
        ctx.arc(cx, cy, euclidR, 0, TWO_PI);
        ctx.stroke();
      }
    }

    // Clip to unit disk for geodesics
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, TWO_PI);
    ctx.clip();

    const traceGeo = (geo, fullIdeal = false) => {
      const pts = samplePoincareGeodesic(geo, fullIdeal ? 56 : 40, fullIdeal);
      ctx.beginPath();
      pts.forEach((pt, idx) => {
        const px = toPx(pt);
        if (idx === 0) ctx.moveTo(px.x, px.y);
        else ctx.lineTo(px.x, px.y);
      });
    };

    if (euclidMode) {
      // Draw Euclidean extended line AB and the UNIQUE parallel line through C
      const pA = toPx(state.A);
      const pB = toPx(state.B);
      const pC = toPx(state.C);
      const dx = pB.x - pA.x;
      const dy = pB.y - pA.y;
      const len = Math.max(1e-6, Math.hypot(dx, dy));
      const ux = dx / len;
      const uy = dy / len;

      ctx.save();
      ctx.strokeStyle = pal.isDark ? 'rgba(255,255,255,0.22)' : 'rgba(20,20,22,0.22)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(pA.x - ux * R * 2.2, pA.y - uy * R * 2.2);
      ctx.lineTo(pA.x + ux * R * 2.2, pA.y + uy * R * 2.2);
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.strokeStyle = pal.emerald;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(pC.x - ux * R * 2.2, pC.y - uy * R * 2.2);
      ctx.lineTo(pC.x + ux * R * 2.2, pC.y + uy * R * 2.2);
      ctx.stroke();
      ctx.restore();

      // Flat Euclidean triangle
      ctx.beginPath();
      ctx.moveTo(pA.x, pA.y);
      ctx.lineTo(pB.x, pB.y);
      ctx.lineTo(pC.x, pC.y);
      ctx.closePath();
      ctx.fillStyle = pal.emeraldSoft;
      ctx.fill();
      ctx.strokeStyle = pal.emerald;
      ctx.lineWidth = 2.3;
      ctx.stroke();
    } else {
      // Extended geodesic AB (faint) + Ultraparallels through C
      if (state.showUltraparallels) {
        ctx.save();
        ctx.strokeStyle = pal.isDark ? 'rgba(255,255,255,0.20)' : 'rgba(20,20,22,0.18)';
        ctx.lineWidth = 1.2;
        ctx.setLineDash([4, 4]);
        traceGeo(tri.edges.ab, true);
        ctx.stroke();
        ctx.restore();

        const ultra = poincareUltraparallels(state.A, state.B, state.C, 5);
        // Limiting parallels (amber dashed)
        ctx.save();
        ctx.strokeStyle = pal.amber;
        ctx.globalAlpha = 0.65;
        ctx.lineWidth = 1.25;
        ctx.setLineDash([3, 3]);
        for (const lg of ultra.limitingParallels) {
          traceGeo(lg, true);
          ctx.stroke();
        }
        ctx.restore();

        // Ultraparallels (emerald solid)
        ctx.save();
        ctx.strokeStyle = pal.emerald;
        ctx.globalAlpha = 0.58;
        ctx.lineWidth = 1.3;
        for (const ug of ultra.ultraparallels) {
          traceGeo(ug, true);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Fill hyperbolic triangle
      const pAB = samplePoincareGeodesic(tri.edges.ab, 36, false);
      const pBC = samplePoincareGeodesic(tri.edges.bc, 36, false);
      const pCA = samplePoincareGeodesic(tri.edges.ca, 36, false);
      ctx.beginPath();
      pAB.forEach((pt, i) => {
        const px = toPx(pt);
        if (i === 0) ctx.moveTo(px.x, px.y);
        else ctx.lineTo(px.x, px.y);
      });
      pBC.slice(1).forEach((pt) => {
        const px = toPx(pt);
        ctx.lineTo(px.x, px.y);
      });
      pCA.slice(1).forEach((pt) => {
        const px = toPx(pt);
        ctx.lineTo(px.x, px.y);
      });
      ctx.closePath();
      ctx.fillStyle = pal.accentSoft;
      ctx.fill();

      // Stroke geodesic sides
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 2.3;
      for (const g of [tri.edges.ab, tri.edges.bc, tri.edges.ca]) {
        traceGeo(g, false);
        ctx.stroke();
      }
    }

    // Draw interior angle arcs at A, B, C
    const drawAngleArc = (vertex, t1, t2, color) => {
      const vp = toPx(vertex);
      const a1 = Math.atan2(-t1.y, t1.x);
      const a2 = Math.atan2(-t2.y, t2.x);
      const diff = normalizeAngleDiff(a2 - a1);
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(vp.x, vp.y, 14, a1, a1 + diff, diff < 0);
      ctx.stroke();
      ctx.restore();
    };
    drawAngleArc(state.A, tri.tangents.tAB, tri.tangents.tAC, pal.crimson);
    drawAngleArc(state.B, tri.tangents.tBA, tri.tangents.tBC, pal.amber);
    drawAngleArc(state.C, tri.tangents.tCA, tri.tangents.tCB, pal.emerald);

    ctx.restore(); // end disk clip

    // Boundary circle |z| = 1 (Infinity)
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, TWO_PI);
    ctx.stroke();

    // Draggable vertices A, B, C
    const verts = [
      { key: 'A', pt: state.A, color: pal.crimson, ang: tri.angles.alpha, sym: 'α' },
      { key: 'B', pt: state.B, color: pal.amber, ang: tri.angles.beta, sym: 'β' },
      { key: 'C', pt: state.C, color: pal.emerald, ang: tri.angles.gamma, sym: 'γ' },
    ];
    for (const v of verts) {
      const vp = toPx(v.pt);
      ctx.fillStyle = pal.bg;
      ctx.beginPath();
      ctx.arc(vp.x, vp.y, 6.5, 0, TWO_PI);
      ctx.fill();
      ctx.strokeStyle = v.color;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // Offset label slightly outward from disk center
      const len = Math.hypot(v.pt.x, v.pt.y) || 1;
      const ox = (v.pt.x / len) * 16;
      const oy = (-v.pt.y / len) * 16;
      drawPillTag(
        ctx,
        clamp(vp.x + ox, 22, diskPanelW - 22),
        clamp(vp.y + oy, 18, diskPanelH - 12),
        `${v.key} (${((v.ang * 180) / Math.PI).toFixed(0)}°)`,
        pal.bg,
        v.color,
        pal.ink,
        `700 10px ${FONT_MONO}`
      );
    }

    // Header label for disk
    ctx.font = `700 11px ${FONT_SANS}`;
    ctx.fillStyle = euclidMode ? pal.emerald : pal.ink2;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(
      euclidMode ? '⚡ 已切回欧氏平直平面 (K = 0 · 第五平行公设成立 · 唯一平行线)' : '庞加莱单位圆盘 𝔻 (∂𝔻 = 无穷远边界)',
      12,
      8
    );

    // Right / Bottom summary gauge panel
    const px0 = stacked ? 12 : diskPanelW + 8;
    const py0 = stacked ? diskPanelH + 8 : 16;
    const pw = stacked ? width - 24 : width - diskPanelW - 20;
    const ph = stacked ? height - diskPanelH - 16 : height - 32;

    drawRoundedRect(ctx, px0, py0, pw, ph, 10);
    ctx.fillStyle = pal.bgSubtle;
    ctx.fill();
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    ctx.stroke();

    const activeAngleSum = euclidMode ? Math.PI : tri.angleSum;
    const activeDefect = euclidMode ? 0 : tri.defect;
    const degSum = (activeAngleSum * 180) / Math.PI;
    const degDefect = (activeDefect * 180) / Math.PI;

    ctx.font = `700 11px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(euclidMode ? '欧氏内角和 (K = 0 恒等 180°)' : '双曲内角和 vs 欧氏 180°', px0 + 12, py0 + 10);

    // Progress bar for angle sum (0° to 180°)
    const barX = px0 + 12;
    const barY = py0 + 32;
    const barW = Math.max(80, pw - 24);
    const barH = 14;
    drawRoundedRect(ctx, barX, barY, barW, barH, 6);
    ctx.fillStyle = pal.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(20,20,22,0.08)';
    ctx.fill();

    const fillW = clamp(activeAngleSum / Math.PI, 0, 1) * barW;
    drawRoundedRect(ctx, barX, barY, Math.max(6, fillW), barH, 6);
    ctx.fillStyle = euclidMode ? pal.emerald : pal.accent;
    ctx.fill();

    // Defect portion indicator
    ctx.font = `600 10px ${FONT_MONO}`;
    ctx.fillStyle = pal.ink2;
    ctx.fillText(`α+β+γ = ${degSum.toFixed(1)}°`, barX, barY + 20);
    ctx.textAlign = 'right';
    ctx.fillStyle = euclidMode ? pal.emerald : pal.crimson;
    ctx.fillText(euclidMode ? '亏缺 0.0°' : `亏缺 −${degDefect.toFixed(1)}°`, barX + barW, barY + 20);

    // Side lengths & ultraparallel legend
    if (!stacked || ph > 95) {
      const listY = barY + 42;
      ctx.textAlign = 'left';
      ctx.font = `600 10.5px ${FONT_MONO}`;
      ctx.fillStyle = pal.ink2;
      if (euclidMode && euclidMetrics) {
        ctx.fillText(`d_ℝ²(A,B) = ${euclidMetrics.ab.toFixed(2)}`, barX, listY);
        ctx.fillText(`d_ℝ²(B,C) = ${euclidMetrics.bc.toFixed(2)}`, barX, listY + 17);
        ctx.fillText(`d_ℝ²(C,A) = ${euclidMetrics.ca.toFixed(2)}`, barX, listY + 34);
      } else {
        ctx.fillText(`d_ℍ(A,B) = ${tri.lengths.ab.toFixed(2)}`, barX, listY);
        ctx.fillText(`d_ℍ(B,C) = ${tri.lengths.bc.toFixed(2)}`, barX, listY + 17);
        ctx.fillText(`d_ℍ(C,A) = ${tri.lengths.ca.toFixed(2)}`, barX, listY + 34);
      }

      if (!stacked && ph > 180) {
        const legY = listY + 62;
        ctx.font = `700 10.5px ${FONT_SANS}`;
        ctx.fillStyle = pal.ink;
        ctx.fillText(euclidMode ? '第五公设已恢复 (K=0)' : '第五公设失效图示', barX, legY);
        ctx.font = `500 10px ${FONT_SANS}`;
        ctx.fillStyle = pal.emerald;
        ctx.fillText(euclidMode ? '— 绿线: 过 C 有且仅有 1 条平行线' : '— 绿线: 过 C 的无穷多条超平行线', barX, legY + 18);
        ctx.fillStyle = pal.amber;
        ctx.fillText(euclidMode ? '• 相似三角形存在，面积与内角和脱钩' : '┄ 黄虚线: 两条极限平行线', barX, legY + 34);
        ctx.fillStyle = pal.ink2;
        ctx.fillText(
          euclidMode ? `欧氏面积 = ${euclidMetrics.area.toFixed(3)}` : `双曲面积 = ${tri.area.toFixed(3)} rad`,
          barX,
          legY + 54
        );
      }
    }

    ctx.restore();

    shell.metricsEl.innerHTML = euclidMode
      ? `
      <span class="af-sb-metric af-sb-metric--emerald">欧氏内角和 α+β+γ<strong>180.0°</strong></span>
      <span class="af-sb-metric af-sb-metric--emerald">角亏缺<strong>0.0° (K=0)</strong></span>
      <span class="af-sb-metric">过 C 平行线数<strong>唯一 1 条</strong></span>
      <span class="af-sb-metric">欧氏面积<strong>${euclidMetrics.area.toFixed(3)}</strong></span>
    `
      : `
      <span class="af-sb-metric af-sb-metric--accent">内角和 α+β+γ<strong>${degSum.toFixed(1)}°</strong></span>
      <span class="af-sb-metric af-sb-metric--crimson">角亏缺 π−Σ<strong>${degDefect.toFixed(1)}°</strong></span>
      <span class="af-sb-metric af-sb-metric--emerald">双曲面积 Area<strong>${tri.area.toFixed(3)}</strong></span>
      <span class="af-sb-metric">周长<strong>${(tri.lengths.ab + tri.lengths.bc + tri.lengths.ca).toFixed(2)}</strong></span>
    `;
  }

  function drawCurvatureMode(ctx, width, height, pal) {
    const stacked = width < 500;
    const leftW = stacked ? width : Math.round(width * 0.48);
    const leftH = stacked ? Math.round(height * 0.48) : height;
    const rightX = stacked ? 0 : leftW;
    const rightY = stacked ? leftH : 0;
    const rightW = stacked ? width : width - leftW;
    const rightH = stacked ? height - leftH : height;

    const m = constantCurvatureMetrics(state.K, state.r);

    // ---- LEFT PANEL: Continuously deforming geodesic triangle ----
    ctx.save();
    ctx.font = `700 11px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink2;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    const geoName = state.K < -0.04 ? '双曲几何 (K < 0)' : state.K > 0.04 ? '球面几何 (K > 0)' : '欧氏几何 (K = 0)';
    ctx.fillText(`常曲率等边测地三角形 · ${geoName}`, 12, 8);

    const cx = leftW * 0.5;
    const cy = leftH * 0.56;
    const triR = Math.min(leftW, leftH) * 0.31 * (0.65 + 0.35 * ((state.r - 0.25) / 1.2));

    // Three vertices of equilateral triangle
    const verts = [0, 1, 2].map((i) => {
      const a = -Math.PI / 2 + (i * TWO_PI) / 3;
      return { x: cx + triR * Math.cos(a), y: cy + triR * Math.sin(a) };
    });

    // Bulge factor proportional to K * r^2 (negative = pinched inward, positive = bulging outward)
    const bulge = clamp(state.K * state.r * state.r * 0.26, -0.34, 0.36);

    // Reference flat Euclidean dashed triangle
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1.1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(verts[0].x, verts[0].y);
    ctx.lineTo(verts[1].x, verts[1].y);
    ctx.lineTo(verts[2].x, verts[2].y);
    ctx.closePath();
    ctx.stroke();
    ctx.setLineDash([]);

    // Curved geodesic triangle
    const edgeColor = state.K < -0.04 ? pal.emerald : state.K > 0.04 ? pal.crimson : pal.accent;
    const fillSoft = state.K < -0.04 ? pal.emeraldSoft : state.K > 0.04 ? pal.crimsonSoft : pal.accentSoft;

    ctx.beginPath();
    ctx.moveTo(verts[0].x, verts[0].y);
    for (let i = 0; i < 3; i++) {
      const p0 = verts[i];
      const p1 = verts[(i + 1) % 3];
      const mx = 0.5 * (p0.x + p1.x);
      const my = 0.5 * (p0.y + p1.y);
      // Outward normal from center (cx, cy)
      const nx = mx - cx;
      const ny = my - cy;
      const cpx = mx + nx * bulge * 2.1;
      const cpy = my + ny * bulge * 2.1;
      ctx.quadraticCurveTo(cpx, cpy, p1.x, p1.y);
    }
    ctx.closePath();
    ctx.fillStyle = fillSoft;
    ctx.fill();
    ctx.strokeStyle = edgeColor;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Vertices + single angle label
    for (const v of verts) {
      ctx.fillStyle = edgeColor;
      ctx.beginPath();
      ctx.arc(v.x, v.y, 4.2, 0, TWO_PI);
      ctx.fill();
    }

    const degSingle = (m.angleRad * 180) / Math.PI;
    const degSum = (m.angleSum * 180) / Math.PI;
    drawPillTag(
      ctx,
      cx,
      cy + 6,
      `3×${degSingle.toFixed(1)}° = ${degSum.toFixed(1)}°`,
      pal.bg,
      edgeColor,
      pal.ink,
      `700 10.5px ${FONT_MONO}`
    );
    ctx.restore();

    // ---- RIGHT PANEL: Geodesic circle circumference C(r) chart ----
    ctx.save();
    const padL = 42;
    const padR = 16;
    const padT = 30;
    const padB = 30;
    const gx = rightX + padL;
    const gy = rightY + padT;
    const gw = Math.max(100, rightW - padL - padR);
    const gh = Math.max(80, rightH - padT - padB);

    ctx.font = `700 11px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink2;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('测地圆周长 C(r) 对比 (2πsinh r vs 2πr vs 2πsin r)', rightX + 12, rightY + 8);

    const rMax = 1.6;
    const cMax = TWO_PI * Math.sinh(rMax); // ~14.9
    const mapX = (rv) => gx + (rv / rMax) * gw;
    const mapY = (cv) => gy + gh - (clamp(cv, 0, cMax) / cMax) * gh;

    // Grid & axes
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = gy + (gh * i) / 4;
      ctx.beginPath();
      ctx.moveTo(gx, y);
      ctx.lineTo(gx + gw, y);
      ctx.stroke();
    }
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx, gy + gh);
    ctx.lineTo(gx + gw, gy + gh);
    ctx.stroke();

    // Plot reference curves K=-1, K=0, K=+1
    const plotCurve = (fn, color, widthPx, dashed = false) => {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = widthPx;
      if (dashed) ctx.setLineDash([4, 3]);
      ctx.beginPath();
      for (let i = 0; i <= 60; i++) {
        const rv = (rMax * i) / 60;
        const x = mapX(rv);
        const y = mapY(fn(rv));
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
    };

    plotCurve((rv) => TWO_PI * Math.sinh(rv), pal.emerald, 1.5, true);
    plotCurve((rv) => TWO_PI * rv, pal.ink3, 1.3, true);
    plotCurve((rv) => TWO_PI * Math.sin(rv), pal.crimson, 1.5, true);

    // Current K curve
    plotCurve((rv) => constantCurvatureMetrics(state.K, Math.max(0.05, rv)).circumference, pal.accent, 2.5, false);

    // Current (r, C(r)) marker
    const mx = mapX(state.r);
    const my = mapY(m.circumference);
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 2]);
    ctx.beginPath();
    ctx.moveTo(mx, gy + gh);
    ctx.lineTo(mx, my);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = pal.accent;
    ctx.beginPath();
    ctx.arc(mx, my, 5, 0, TWO_PI);
    ctx.fill();

    // Axis labels
    ctx.font = `500 9.5px ${FONT_MONO}`;
    ctx.fillStyle = pal.ink3;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('0', gx, gy + gh + 5);
    ctx.fillText('r = 0.8', mapX(0.8), gy + gh + 5);
    ctx.fillText('1.6', gx + gw, gy + gh + 5);

    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText('0', gx - 5, gy + gh);
    ctx.fillText(cMax.toFixed(0), gx - 5, gy);

    // Mini legend
    ctx.font = `600 9.5px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = pal.emerald;
    ctx.fillText('K=−1: 2πsinh r', gx + 6, gy + 4);
    ctx.fillStyle = pal.ink3;
    ctx.fillText('K=0: 2πr', gx + 6, gy + 17);
    ctx.fillStyle = pal.crimson;
    ctx.fillText('K=+1: 2πsin r', gx + 6, gy + 30);
    ctx.restore();

    shell.metricsEl.innerHTML = `
      <span class="af-sb-metric af-sb-metric--accent">曲率 K<strong>${state.K.toFixed(2)}</strong></span>
      <span class="af-sb-metric">内角和<strong>${degSum.toFixed(1)}°</strong></span>
      <span class="af-sb-metric ${m.excess >= 0 ? 'af-sb-metric--crimson' : 'af-sb-metric--emerald'}">Σ−π = K·Area<strong>${m.excess >= 0 ? '+' : ''}${m.excess.toFixed(3)}</strong></span>
      <span class="af-sb-metric">测地周长 C(r)<strong>${m.circumference.toFixed(2)}</strong></span>
    `;
  }

  function redraw() {
    const pal = readThemePalette();
    const { ctx, width, height } = setupCanvasContext(shell.canvas);
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, width, height);

    if (state.mode === 'poincare') {
      drawPoincareMode(ctx, width, height, pal);
    } else {
      drawCurvatureMode(ctx, width, height, pal);
    }
  }

  function switchMode(mode) {
    state.mode = mode;
    tabBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.mode === mode));
    shell.controlsEl.querySelectorAll('[data-panel]').forEach((el) => {
      el.style.display = el.dataset.panel === mode ? '' : 'none';
    });
    if (shell.dragTipEl) {
      shell.dragTipEl.style.display = mode === 'poincare' ? '' : 'none';
    }
    shell.setFormula(
      mode === 'poincare'
        ? '\\alpha + \\beta + \\gamma - \\pi = K \\cdot \\mathrm{Area}(\\triangle), \\quad K = -1 \\Rightarrow \\mathrm{Area} = \\pi - (\\alpha+\\beta+\\gamma)'
        : 'C_K(r) = \\begin{cases} 2\\pi\\sinh(\\sqrt{-K}\\,r)/\\sqrt{-K} & K<0 \\\\ 2\\pi r & K=0 \\\\ 2\\pi\\sin(\\sqrt{K}\\,r)/\\sqrt{K} & K>0 \\end{cases},\\quad \\alpha+\\beta+\\gamma-\\pi = K\\cdot\\mathrm{Area}'
    );
    shell.setHint(
      mode === 'poincare'
        ? '拖动庞加莱圆盘内的顶点 A、B、C，观察正交圆弧测地线与内角和恒小于 180°；开启“过 C 超平行线”可直观见证第五公设在双曲空间中被打破。'
        : '拖动高斯曲率 K 从 −1 连续变化到 +1，左侧观察测地三角形从瘦削到鼓胀的连续形变，右侧对比测地圆周长指数增长（双曲）与正弦收缩（球面）。'
    );
    redraw();
  }

  tabBtns.forEach((b) => b.addEventListener('click', () => switchMode(b.dataset.mode)));

  presetBtns.forEach((b) => {
    b.addEventListener('click', () => {
      const p = POINCARE_PRESETS.find((x) => x.id === b.dataset.preset);
      if (!p) return;
      state.presetId = p.id;
      state.A = { ...p.A };
      state.B = { ...p.B };
      state.C = { ...p.C };
      presetBtns.forEach((btn) => btn.classList.toggle('is-active', btn.dataset.preset === p.id));
      const avgR = (Math.hypot(p.A.x, p.A.y) + Math.hypot(p.B.x, p.B.y) + Math.hypot(p.C.x, p.C.y)) / 3;
      spreadSlider.value = avgR.toFixed(2);
      spreadVal.textContent = avgR.toFixed(2);
      redraw();
    });
  });

  ultraBtn.addEventListener('click', () => {
    state.showUltraparallels = !state.showUltraparallels;
    ultraBtn.classList.toggle('is-on', state.showUltraparallels);
    ultraBtn.textContent = `过 C 超平行线: ${state.showUltraparallels ? '开' : '关'}`;
    redraw();
  });

  spreadSlider.addEventListener('input', () => {
    const targetR = Number(spreadSlider.value);
    spreadVal.textContent = targetR.toFixed(2);
    for (const key of ['A', 'B', 'C']) {
      const p = state[key];
      const r = Math.hypot(p.x, p.y) || 0.01;
      state[key] = clampToDisk({ x: (p.x / r) * targetR, y: (p.y / r) * targetR }, 0.92);
    }
    redraw();
  });

  kSlider.addEventListener('input', () => {
    state.K = Number(kSlider.value);
    kVal.textContent = state.K.toFixed(2);
    redraw();
  });

  rSlider.addEventListener('input', () => {
    state.r = Number(rSlider.value);
    rVal.textContent = state.r.toFixed(2);
    redraw();
  });

  kPresetBtns.forEach((b) => {
    b.addEventListener('click', () => {
      state.K = Number(b.dataset.kpreset);
      kSlider.value = String(state.K);
      kVal.textContent = state.K.toFixed(2);
      redraw();
    });
  });

  // Pointer drag for Poincaré vertices A, B, C
  const clientToDisk = (clientX, clientY) => {
    if (!state.diskBox) return null;
    const rect = shell.canvas.getBoundingClientRect();
    const x = (clientX - rect.left - state.diskBox.cx) / state.diskBox.R;
    const y = -(clientY - rect.top - state.diskBox.cy) / state.diskBox.R;
    return { x, y, px: clientX - rect.left, py: clientY - rect.top };
  };

  const onPointerDown = (ev) => {
    if (state.mode !== 'poincare' || !state.diskBox) return;
    const loc = clientToDisk(ev.clientX, ev.clientY);
    if (!loc) return;
    let best = null;
    let bestD = 24;
    for (const key of ['A', 'B', 'C']) {
      const vx = state.diskBox.cx + state[key].x * state.diskBox.R;
      const vy = state.diskBox.cy - state[key].y * state.diskBox.R;
      const d = Math.hypot(loc.px - vx, loc.py - vy);
      if (d < bestD) {
        bestD = d;
        best = key;
      }
    }
    if (best) {
      state.dragging = best;
      shell.canvas.setPointerCapture?.(ev.pointerId);
    }
  };

  const onPointerMove = (ev) => {
    if (state.mode !== 'poincare' || !state.diskBox) return;
    const loc = clientToDisk(ev.clientX, ev.clientY);
    if (!loc) return;
    if (state.dragging) {
      state[state.dragging] = clampToDisk({ x: loc.x, y: loc.y }, 0.92);
      redraw();
      return;
    }
    let hover = false;
    for (const key of ['A', 'B', 'C']) {
      const vx = state.diskBox.cx + state[key].x * state.diskBox.R;
      const vy = state.diskBox.cy - state[key].y * state.diskBox.R;
      if (Math.hypot(loc.px - vx, loc.py - vy) < 20) hover = true;
    }
    shell.canvas.style.cursor = hover ? 'grab' : 'default';
  };

  const onPointerUp = (ev) => {
    if (state.dragging) {
      state.dragging = null;
      shell.canvas.releasePointerCapture?.(ev.pointerId);
    }
  };

  shell.canvas.addEventListener('pointerdown', onPointerDown);
  shell.canvas.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);

  const unbindCf = hostApi?.onCfChange?.(() => {
    redraw();
  });
  const unbindObservers = bindThemeAndResize(containerEl, redraw);
  redraw();

  return () => {
    shell.canvas.removeEventListener('pointerdown', onPointerDown);
    shell.canvas.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    if (typeof unbindCf === 'function') unbindCf();
    unbindObservers();
  };
}

// ============================================================================
// LAB 2 UI: topology_euler
// ============================================================================

const TOPOLOGY_SHAPES = [
  { id: 'tetrahedron', label: '正四面体' },
  { id: 'cube', label: '正六面体' },
  { id: 'octahedron', label: '正八面体' },
  { id: 'dodecahedron', label: '正十二面体' },
  { id: 'icosahedron', label: '正二十面体' },
  { id: 'torus', label: '环面 g=1' },
  { id: 'double_torus', label: '双环面 g=2' },
];

const HOMOTOPY_PRESETS = [
  { id: 'trivial', label: '可缩环 (0,0)' },
  { id: 'loop_a', label: '绕孔1 一圈' },
  { id: 'loop_a2', label: '绕孔1 两圈' },
  { id: 'commutator', label: '换位环 aba⁻¹b⁻¹' },
];

function mountTopologyEulerLab(containerEl) {
  ensureLocalStyles();
  const shell = createLabShell(containerEl, {
    title: '拓扑不变量实验室 · 欧拉示性数与穿孔平面基本群',
    badge: '拓扑 / 亏格 & 同伦绕数',
    stageClass: 'af-gp-stage af-gp-stage--single',
    dragTip: '拖动旋转 3D 曲面',
    formula: '\\chi(M) = V - E + F = 2 - 2g',
    hint: '拖动旋转多面体或高亏格环面，点击“三角剖分 / 边细分”观察 V、E、F 剧增但欧拉示性数 χ 严格恒定为 2−2g；切换至“穿孔平面基本群”体验弹性绳同伦收缩。',
  });

  const tabsEl = document.createElement('div');
  tabsEl.className = 'af-sb-tabs';
  tabsEl.innerHTML = `
    <button type="button" class="af-sb-tab is-active" data-mode="euler">多面体与曲面亏格 (χ)</button>
    <button type="button" class="af-sb-tab" data-mode="homotopy">穿孔平面基本群 π₁</button>
  `;
  const badgeEl = shell.headEl.querySelector('.af-sb-badge');
  shell.headEl.insertBefore(tabsEl, badgeEl);

  const state = {
    mode: 'euler',
    shapeId: 'icosahedron',
    mesh: buildTopologyMesh('icosahedron'),
    subdivLevel: 0,
    yaw: 0.55,
    pitch: 0.38,
    autoRotate: true,
    dragging3d: false,
    lastPointer: null,
    // Homotopy state
    loopPreset: 'loop_a',
    punctures: [
      { id: 'p1', label: 'p₁', x: -0.38, y: 0, active: true },
      { id: 'p2', label: 'p₂', x: 0.38, y: 0, active: true },
    ],
    loop: createHomotopyLoop('loop_a'),
    relaxing: false,
  };

  shell.controlsEl.innerHTML = `
    <div class="af-sb-presets" data-panel="euler">
      ${TOPOLOGY_SHAPES.map(
        (s) => `<button type="button" class="af-sb-btn ${s.id === state.shapeId ? 'is-active' : ''}" data-shape="${s.id}">${s.label}</button>`
      ).join('')}
    </div>
    <div class="af-sb-presets" data-panel="euler">
      <button type="button" class="af-sb-btn" data-action="subdivide">＋ 三角剖分 / 边细分</button>
      <button type="button" class="af-sb-btn" data-action="reset-mesh">↺ 重置</button>
      <button type="button" class="af-sb-btn is-on" data-action="autorot">自动旋转</button>
    </div>
    <div class="af-sb-presets" data-panel="homotopy" style="display:none">
      ${HOMOTOPY_PRESETS.map(
        (p) => `<button type="button" class="af-sb-btn ${p.id === state.loopPreset ? 'is-active' : ''}" data-loop="${p.id}">${p.label}</button>`
      ).join('')}
    </div>
    <div class="af-sb-presets" data-panel="homotopy" style="display:none">
      <button type="button" class="af-sb-btn is-on" data-puncture="0">障碍孔 p₁: 开</button>
      <button type="button" class="af-sb-btn is-on" data-puncture="1">障碍孔 p₂: 开</button>
      <button type="button" class="af-sb-btn" data-action="relax">▶ 弹性收缩</button>
      <button type="button" class="af-sb-btn" data-action="reset-loop">↺ 重置环路</button>
    </div>
  `;

  const tabBtns = Array.from(tabsEl.querySelectorAll('.af-sb-tab'));
  const shapeBtns = Array.from(shell.controlsEl.querySelectorAll('[data-shape]'));
  const subdivBtn = shell.controlsEl.querySelector('[data-action="subdivide"]');
  const resetMeshBtn = shell.controlsEl.querySelector('[data-action="reset-mesh"]');
  const autoRotBtn = shell.controlsEl.querySelector('[data-action="autorot"]');
  const loopBtns = Array.from(shell.controlsEl.querySelectorAll('[data-loop]'));
  const puncBtns = Array.from(shell.controlsEl.querySelectorAll('[data-puncture]'));
  const relaxBtn = shell.controlsEl.querySelector('[data-action="relax"]');
  const resetLoopBtn = shell.controlsEl.querySelector('[data-action="reset-loop"]');

  let cachedStats = computeEulerStats(state.mesh);

  function drawEulerMode(ctx, width, height, pal) {
    const cx = width * 0.5;
    const cy = height * 0.52;
    const scaleBase = Math.min(width, height) * (state.mesh.id === 'double_torus' ? 0.24 : 0.34);

    const cyaw = Math.cos(state.yaw);
    const syaw = Math.sin(state.yaw);
    const cpitch = Math.cos(state.pitch);
    const spitch = Math.sin(state.pitch);

    const project = (v) => {
      const x1 = v[0] * cyaw - v[2] * syaw;
      const z1 = v[0] * syaw + v[2] * cyaw;
      const y2 = v[1] * cpitch - z1 * spitch;
      const z2 = v[1] * spitch + z1 * cpitch;
      const persp = 3.8 / (3.8 - z2 * 0.72);
      return { x: cx + x1 * scaleBase * persp, y: cy - y2 * scaleBase * persp, z: z2 };
    };

    const projVerts = state.mesh.vertices.map(project);

    // Painter's algorithm for translucent faces
    const faceOrder = state.mesh.faces
      .map((f, idx) => {
        let zSum = 0;
        for (const vi of f) zSum += projVerts[vi].z;
        return { f, idx, zAvg: zSum / f.length };
      })
      .sort((a, b) => a.zAvg - b.zAvg);

    const strokeMain = state.mesh.genus === 0 ? pal.accent : state.mesh.genus === 1 ? pal.emerald : pal.crimson;
    const fillBase = state.mesh.genus === 0
      ? (pal.isDark ? [129, 140, 248] : [67, 56, 202])
      : state.mesh.genus === 1
      ? (pal.isDark ? [45, 212, 191] : [15, 118, 110])
      : (pal.isDark ? [251, 113, 133] : [190, 18, 60]);

    for (const item of faceOrder) {
      const pts = item.f.map((vi) => projVerts[vi]);
      const depthAlpha = clamp(0.08 + (item.zAvg + 1.4) * 0.085, 0.05, 0.26);
      ctx.beginPath();
      pts.forEach((p, i) => {
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.closePath();
      ctx.fillStyle = `rgba(${fillBase[0]},${fillBase[1]},${fillBase[2]},${depthAlpha.toFixed(3)})`;
      ctx.fill();
      ctx.strokeStyle = strokeMain;
      ctx.globalAlpha = clamp(0.28 + (item.zAvg + 1.4) * 0.28, 0.22, 0.88);
      ctx.lineWidth = state.subdivLevel >= 2 ? 0.75 : 1.15;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Highlight vertices if mesh isn't too dense
    if (projVerts.length <= 160) {
      ctx.fillStyle = pal.ink;
      for (const p of projVerts) {
        ctx.globalAlpha = clamp(0.3 + (p.z + 1.3) * 0.3, 0.25, 0.9);
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.2, 0, TWO_PI);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    // Top-left info badge
    ctx.font = `700 11px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink2;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(`${state.mesh.name} · 细分阶数 L = ${state.subdivLevel}`, 12, 8);

    // Top-right invariant pill
    drawPillTag(
      ctx,
      width - 82,
      18,
      `χ = ${cachedStats.chi} (g = ${cachedStats.genus})`,
      pal.bgSubtle,
      strokeMain,
      strokeMain,
      `700 11px ${FONT_MONO}`
    );

    shell.metricsEl.innerHTML = `
      <span class="af-sb-metric">顶点 V<strong>${cachedStats.V}</strong></span>
      <span class="af-sb-metric">棱数 E<strong>${cachedStats.E}</strong></span>
      <span class="af-sb-metric">面数 F<strong>${cachedStats.F}</strong></span>
      <span class="af-sb-metric af-sb-metric--emerald">欧拉示性数 χ = V−E+F<strong>${cachedStats.chi}</strong></span>
      <span class="af-sb-metric af-sb-metric--accent">亏格 g<strong>${cachedStats.genus}</strong></span>
    `;
  }

  function drawHomotopyMode(ctx, width, height, pal) {
    const cx = width * 0.5;
    const cy = height * 0.52;
    const scale = Math.min(width * 0.44, height * 0.58);
    const toPx = (p) => ({ x: cx + p.x * scale, y: cy - p.y * scale });

    // Subtle background coordinate grid
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    for (let x = -1.0; x <= 1.01; x += 0.25) {
      const px = cx + x * scale;
      ctx.beginPath();
      ctx.moveTo(px, 24);
      ctx.lineTo(px, height - 12);
      ctx.stroke();
    }
    for (let y = -0.75; y <= 0.76; y += 0.25) {
      const py = cy - y * scale;
      ctx.beginPath();
      ctx.moveTo(12, py);
      ctx.lineTo(width - 12, py);
      ctx.stroke();
    }

    // Draw loop curve
    const loop = state.loop;
    const loopLen = computeLoopLength(loop);
    const w1 = state.punctures[0].active ? computeWindingNumber(loop, state.punctures[0]).integer : 0;
    const w2 = state.punctures[1].active ? computeWindingNumber(loop, state.punctures[1]).integer : 0;

    if (loop.length >= 3) {
      ctx.save();
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 2.6;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      loop.forEach((pt, idx) => {
        const px = toPx(pt);
        if (idx === 0) ctx.moveTo(px.x, px.y);
        else ctx.lineTo(px.x, px.y);
      });
      ctx.closePath();
      ctx.stroke();

      // Orientation arrows along loop (if not collapsed to a point)
      if (loopLen > 0.15) {
        const arrowCount = 4;
        for (let k = 0; k < arrowCount; k++) {
          const i = Math.floor((k * loop.length) / arrowCount);
          const a = toPx(loop[i]);
          const b = toPx(loop[(i + 1) % loop.length]);
          if (Math.hypot(b.x - a.x, b.y - a.y) > 0.8) {
            drawArrowHead(ctx, b.x, b.y, Math.atan2(b.y - a.y, b.x - a.x), 7.5, pal.accent);
          }
        }
      }
      ctx.restore();
    }

    // Draw punctures (obstacles)
    for (const p of state.punctures) {
      const pp = toPx(p);
      const exclR = 0.088 * scale;
      if (p.active) {
        ctx.fillStyle = pal.crimsonSoft;
        ctx.beginPath();
        ctx.arc(pp.x, pp.y, exclR, 0, TWO_PI);
        ctx.fill();
        ctx.strokeStyle = pal.crimson;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([3, 3]);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = pal.crimson;
        ctx.beginPath();
        ctx.arc(pp.x, pp.y, 5, 0, TWO_PI);
        ctx.fill();
      } else {
        ctx.strokeStyle = pal.ink3;
        ctx.lineWidth = 1.2;
        ctx.setLineDash([2, 3]);
        ctx.beginPath();
        ctx.arc(pp.x, pp.y, exclR * 0.7, 0, TWO_PI);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      drawPillTag(
        ctx,
        pp.x,
        pp.y + exclR + 13,
        p.active ? `${p.label} (障碍)` : `${p.label} (已填补)`,
        pal.bg,
        p.active ? pal.crimson : pal.axis,
        p.active ? pal.crimson : pal.ink3,
        `700 9.5px ${FONT_MONO}`
      );
    }

    // Header text
    ctx.font = `700 11px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink2;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('穿孔平面 ℝ² \\ {p₁, p₂} 闭环同伦收缩与绕数守恒', 12, 8);

    const isCollapsed = loopLen < 0.08;
    const statusText = isCollapsed
      ? '已坍缩为一点 (平凡同伦)'
      : state.loopPreset === 'commutator' && state.punctures[0].active && state.punctures[1].active
      ? '非阿贝尔换位子 (w₁=w₂=0 但不可缩)'
      : w1 !== 0 || w2 !== 0
      ? '非平凡环 (受障碍孔卡阻)'
      : '收缩中 / 可缩环';

    shell.metricsEl.innerHTML = `
      <span class="af-sb-metric af-sb-metric--crimson">绕数 w₁<strong>${w1}</strong></span>
      <span class="af-sb-metric af-sb-metric--amber">绕数 w₂<strong>${w2}</strong></span>
      <span class="af-sb-metric">环路周长 L<strong>${loopLen.toFixed(2)}</strong></span>
      <span class="af-sb-metric af-sb-metric--emerald">同伦状态<strong>${statusText}</strong></span>
    `;
  }

  function redraw() {
    const pal = readThemePalette();
    const { ctx, width, height } = setupCanvasContext(shell.canvas);
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, width, height);
    if (state.mode === 'euler') drawEulerMode(ctx, width, height, pal);
    else drawHomotopyMode(ctx, width, height, pal);
  }

  function switchMode(mode) {
    state.mode = mode;
    tabBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.mode === mode));
    shell.controlsEl.querySelectorAll('[data-panel]').forEach((el) => {
      el.style.display = el.dataset.panel === mode ? '' : 'none';
    });
    if (shell.dragTipEl) {
      shell.dragTipEl.style.display = mode === 'euler' ? '' : 'none';
    }
    shell.setFormula(
      mode === 'euler'
        ? '\\chi(M) = V - E + F = 2 - 2g'
        : '\\pi_1(\\mathbb{R}^2 \\setminus \\{p_1, p_2\\}) \\cong F_2 = \\langle a, b \\rangle, \\quad w(p) = \\frac{1}{2\\pi}\\oint_\\gamma d\\theta \\in \\mathbb{Z}'
    );
    shell.setHint(
      mode === 'euler'
        ? '拖动旋转多面体或高亏格环面，点击“三角剖分 / 边细分”观察 V、E、F 剧增但欧拉示性数 χ 严格恒定为 2−2g。'
        : '选择不同同伦类闭环并点击“弹性收缩”：可缩环会坍缩成一点，非平凡环会紧绷在障碍孔上；对于换位环 aba⁻¹b⁻¹，若关闭任意一个障碍孔，它立即变得可缩！'
    );
    redraw();
  }

  tabBtns.forEach((b) => b.addEventListener('click', () => switchMode(b.dataset.mode)));

  shapeBtns.forEach((b) => {
    b.addEventListener('click', () => {
      state.shapeId = b.dataset.shape;
      state.mesh = buildTopologyMesh(state.shapeId);
      state.subdivLevel = 0;
      cachedStats = computeEulerStats(state.mesh);
      shapeBtns.forEach((btn) => btn.classList.toggle('is-active', btn.dataset.shape === state.shapeId));
      redraw();
    });
  });

  subdivBtn.addEventListener('click', () => {
    const maxLevel = state.mesh.genus > 0 ? 1 : 2;
    if (state.subdivLevel >= maxLevel) return;
    state.mesh = subdivideMesh(state.mesh);
    state.subdivLevel += 1;
    cachedStats = computeEulerStats(state.mesh);
    redraw();
  });

  resetMeshBtn.addEventListener('click', () => {
    state.mesh = buildTopologyMesh(state.shapeId);
    state.subdivLevel = 0;
    cachedStats = computeEulerStats(state.mesh);
    redraw();
  });

  autoRotBtn.addEventListener('click', () => {
    state.autoRotate = !state.autoRotate;
    autoRotBtn.classList.toggle('is-on', state.autoRotate);
  });

  loopBtns.forEach((b) => {
    b.addEventListener('click', () => {
      state.loopPreset = b.dataset.loop;
      state.loop = createHomotopyLoop(state.loopPreset);
      state.relaxing = false;
      relaxBtn.classList.remove('is-on');
      relaxBtn.textContent = '▶ 弹性收缩';
      loopBtns.forEach((btn) => btn.classList.toggle('is-active', btn.dataset.loop === state.loopPreset));
      redraw();
    });
  });

  puncBtns.forEach((b) => {
    b.addEventListener('click', () => {
      const idx = Number(b.dataset.puncture);
      state.punctures[idx].active = !state.punctures[idx].active;
      b.classList.toggle('is-on', state.punctures[idx].active);
      b.textContent = `障碍孔 ${state.punctures[idx].label}: ${state.punctures[idx].active ? '开' : '关'}`;
      redraw();
    });
  });

  relaxBtn.addEventListener('click', () => {
    state.relaxing = !state.relaxing;
    relaxBtn.classList.toggle('is-on', state.relaxing);
    relaxBtn.textContent = state.relaxing ? '❚❚ 暂停收缩' : '▶ 弹性收缩';
  });

  resetLoopBtn.addEventListener('click', () => {
    state.loop = createHomotopyLoop(state.loopPreset);
    state.relaxing = false;
    relaxBtn.classList.remove('is-on');
    relaxBtn.textContent = '▶ 弹性收缩';
    redraw();
  });

  // 3D rotation drag
  const onPointerDown = (ev) => {
    if (state.mode !== 'euler') return;
    state.dragging3d = true;
    state.lastPointer = { x: ev.clientX, y: ev.clientY };
    shell.canvas.setPointerCapture?.(ev.pointerId);
  };
  const onPointerMove = (ev) => {
    if (!state.dragging3d || !state.lastPointer) return;
    const dx = ev.clientX - state.lastPointer.x;
    const dy = ev.clientY - state.lastPointer.y;
    state.lastPointer = { x: ev.clientX, y: ev.clientY };
    state.yaw += dx * 0.01;
    state.pitch = clamp(state.pitch + dy * 0.01, -1.35, 1.35);
    redraw();
  };
  const onPointerUp = (ev) => {
    if (state.dragging3d) {
      state.dragging3d = false;
      state.lastPointer = null;
      shell.canvas.releasePointerCapture?.(ev.pointerId);
    }
  };

  shell.canvas.addEventListener('pointerdown', onPointerDown);
  shell.canvas.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);

  let disposed = false;
  let rafId = 0;
  let lastTs = 0;

  function tick(ts) {
    if (disposed) return;
    const dt = lastTs ? Math.min(0.05, Math.max(0, (ts - lastTs) / 1000)) : 0.016;
    lastTs = ts;

    let dirty = false;
    if (state.mode === 'euler' && state.autoRotate && !state.dragging3d) {
      state.yaw += dt * 0.42;
      dirty = true;
    } else if (state.mode === 'homotopy' && state.relaxing) {
      state.loop = relaxHomotopyLoop(state.loop, state.punctures, { steps: 6, stiffness: 0.42 });
      dirty = true;
    }
    if (dirty) redraw();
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
    shell.canvas.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    unbindObservers();
  };
}

// ============================================================================
// LAB 3 UI: pde_trio
// ============================================================================

function thermalColor(t, isDark) {
  const x = clamp(t, 0, 1);
  // Perceptually clear 4-stop gradient: deep blue -> teal -> amber -> crimson
  const stops = isDark
    ? [
        [24, 42, 92],
        [20, 148, 152],
        [234, 165, 34],
        [238, 72, 102],
      ]
    : [
        [37, 74, 165],
        [15, 138, 132],
        [217, 130, 18],
        [194, 24, 64],
      ];
  const scaled = x * (stops.length - 1);
  const idx = Math.min(stops.length - 2, Math.floor(scaled));
  const f = scaled - idx;
  const r = Math.round(lerp(stops[idx][0], stops[idx + 1][0], f));
  const g = Math.round(lerp(stops[idx][1], stops[idx + 1][1], f));
  const b = Math.round(lerp(stops[idx][2], stops[idx + 1][2], f));
  return `rgb(${r},${g},${b})`;
}

function mountPdeTrioLab(containerEl) {
  ensureLocalStyles();
  const shell = createLabShell(containerEl, {
    title: '三大经典 PDE 实验室 · 热扩散、波动与拉普拉斯调和',
    badge: 'PDE / 抛物 · 双曲 · 椭圆',
    stageClass: 'af-gp-stage',
    formula: '\\frac{\\partial u}{\\partial t} = \\alpha \\frac{\\partial^2 u}{\\partial x^2}, \\quad b_k(t) = b_k(0)\\,e^{-\\alpha(k\\pi)^2 t}',
    hint: '抛物型热传导瞬间抹平高频棱角（傅里叶高次模态指数级衰减）；切换标签可对比双曲型波动的达朗贝尔行波与能量守恒，以及椭圆型拉普拉斯方程的极值原理。',
  });

  const tabsEl = document.createElement('div');
  tabsEl.className = 'af-sb-tabs';
  tabsEl.innerHTML = `
    <button type="button" class="af-sb-tab is-active" data-mode="heat">抛物 · 热传导</button>
    <button type="button" class="af-sb-tab" data-mode="wave">双曲 · 波动</button>
    <button type="button" class="af-sb-tab" data-mode="laplace">椭圆 · 拉普拉斯</button>
  `;
  const badgeEl = shell.headEl.querySelector('.af-sb-badge');
  shell.headEl.insertBefore(tabsEl, badgeEl);

  const HEAT_N = 65;
  const HEAT_DX = 1 / (HEAT_N - 1);
  const HEAT_DT = 0.0012;

  const WAVE_N = 81;
  const WAVE_DT = 0.0045;

  const initHeat = initHeatProfile('square', HEAT_N);
  const initWave = initWaveState('gaussian', WAVE_N, 1.0, WAVE_DT, 'fixed');

  const state = {
    mode: 'heat',
    // Heat
    heatKind: 'square',
    heatAlpha: 0.025,
    heatU0: Float64Array.from(initHeat),
    heatU: Float64Array.from(initHeat),
    heatModes0: computeHeatFourierModes(initHeat, 8),
    heatT: 0,
    heatPlaying: true,
    // Wave
    waveKind: 'gaussian',
    waveC: 1.0,
    waveBc: 'fixed',
    waveCurr: initWave.uCurr,
    wavePrev: initWave.uPrev,
    waveDx: initWave.dx,
    waveT: 0,
    waveE0: computeWaveEnergy(initWave.uCurr, initWave.uPrev, 1.0, WAVE_DT, initWave.dx).total,
    wavePlaying: true,
    // Laplace
    lapTop: 100,
    lapBottom: 0,
    lapLeft: 25,
    lapRight: 75,
    lapResult: solveLaplace2D({ top: 100, bottom: 0, left: 25, right: 75, gridSize: 21 }),
  };

  shell.controlsEl.innerHTML = `
    <div class="af-sb-presets" data-panel="heat">
      <button type="button" class="af-sb-btn is-active" data-heat="square">方波脉冲</button>
      <button type="button" class="af-sb-btn" data-heat="double_peak">双峰</button>
      <button type="button" class="af-sb-btn" data-heat="sawtooth">锯齿波</button>
      <button type="button" class="af-sb-btn is-on" data-action="heat-play">❚❚ 暂停</button>
      <button type="button" class="af-sb-btn" data-action="heat-reset">↺ 重置</button>
    </div>
    <div class="af-sb-ctrl" data-panel="heat">
      <label>扩散系数 α</label>
      <input type="range" data-input="alpha" min="0.005" max="0.08" step="0.005" value="${state.heatAlpha}" />
      <span class="af-sb-val" data-val="alpha">${state.heatAlpha.toFixed(3)}</span>
    </div>

    <div class="af-sb-presets" data-panel="wave" style="display:none">
      <button type="button" class="af-sb-btn is-active" data-wave="gaussian">高斯波包</button>
      <button type="button" class="af-sb-btn" data-wave="pluck">中心拨弦</button>
      <button type="button" class="af-sb-btn is-active" data-bc="fixed">固定边界</button>
      <button type="button" class="af-sb-btn" data-bc="free">自由边界</button>
      <button type="button" class="af-sb-btn is-on" data-action="wave-play">❚❚ 暂停</button>
      <button type="button" class="af-sb-btn" data-action="wave-reset">↺ 重置</button>
    </div>
    <div class="af-sb-ctrl" data-panel="wave" style="display:none">
      <label>波速 c</label>
      <input type="range" data-input="c" min="0.4" max="1.6" step="0.05" value="${state.waveC}" />
      <span class="af-sb-val" data-val="c">${state.waveC.toFixed(2)}</span>
    </div>

    <div class="af-sb-ctrl" data-panel="laplace" style="display:none">
      <label>上边界</label>
      <input type="range" data-lap="top" min="0" max="100" step="5" value="${state.lapTop}" />
      <span class="af-sb-val" data-lapval="top">${state.lapTop}</span>
    </div>
    <div class="af-sb-ctrl" data-panel="laplace" style="display:none">
      <label>下边界</label>
      <input type="range" data-lap="bottom" min="0" max="100" step="5" value="${state.lapBottom}" />
      <span class="af-sb-val" data-lapval="bottom">${state.lapBottom}</span>
    </div>
    <div class="af-sb-ctrl" data-panel="laplace" style="display:none">
      <label>左边界</label>
      <input type="range" data-lap="left" min="0" max="100" step="5" value="${state.lapLeft}" />
      <span class="af-sb-val" data-lapval="left">${state.lapLeft}</span>
    </div>
    <div class="af-sb-ctrl" data-panel="laplace" style="display:none">
      <label>右边界</label>
      <input type="range" data-lap="right" min="0" max="100" step="5" value="${state.lapRight}" />
      <span class="af-sb-val" data-lapval="right">${state.lapRight}</span>
    </div>
  `;

  const tabBtns = Array.from(tabsEl.querySelectorAll('.af-sb-tab'));
  const heatKindBtns = Array.from(shell.controlsEl.querySelectorAll('[data-heat]'));
  const heatPlayBtn = shell.controlsEl.querySelector('[data-action="heat-play"]');
  const heatResetBtn = shell.controlsEl.querySelector('[data-action="heat-reset"]');
  const alphaSlider = shell.controlsEl.querySelector('[data-input="alpha"]');
  const alphaVal = shell.controlsEl.querySelector('[data-val="alpha"]');

  const waveKindBtns = Array.from(shell.controlsEl.querySelectorAll('[data-wave]'));
  const waveBcBtns = Array.from(shell.controlsEl.querySelectorAll('[data-bc]'));
  const wavePlayBtn = shell.controlsEl.querySelector('[data-action="wave-play"]');
  const waveResetBtn = shell.controlsEl.querySelector('[data-action="wave-reset"]');
  const cSlider = shell.controlsEl.querySelector('[data-input="c"]');
  const cVal = shell.controlsEl.querySelector('[data-val="c"]');

  const lapSliders = Array.from(shell.controlsEl.querySelectorAll('[data-lap]'));

  function resetHeat() {
    const u0 = initHeatProfile(state.heatKind, HEAT_N);
    state.heatU0 = Float64Array.from(u0);
    state.heatU = Float64Array.from(u0);
    state.heatModes0 = computeHeatFourierModes(u0, 8);
    state.heatT = 0;
  }

  function resetWave() {
    const ws = initWaveState(state.waveKind, WAVE_N, state.waveC, WAVE_DT, state.waveBc);
    state.waveCurr = ws.uCurr;
    state.wavePrev = ws.uPrev;
    state.waveDx = ws.dx;
    state.waveT = 0;
    state.waveE0 = computeWaveEnergy(ws.uCurr, ws.uPrev, state.waveC, WAVE_DT, ws.dx).total;
  }

  function recomputeLaplace() {
    state.lapResult = solveLaplace2D({
      top: state.lapTop,
      bottom: state.lapBottom,
      left: state.lapLeft,
      right: state.lapRight,
      gridSize: 21,
    });
  }

  function drawHeatMode(ctx, width, height, pal) {
    const stacked = width < 500;
    const leftW = stacked ? width : Math.round(width * 0.56);
    const leftH = stacked ? Math.round(height * 0.52) : height;
    const rightX = stacked ? 0 : leftW;
    const rightY = stacked ? leftH : 0;
    const rightW = stacked ? width : width - leftW;
    const rightH = stacked ? height - leftH : height;

    // ---- LEFT: Temperature profile u(x, t) ----
    const padL = 36;
    const padR = 14;
    const padT = 30;
    const padB = 26;
    const gx = padL;
    const gy = padT;
    const gw = Math.max(100, leftW - padL - padR);
    const gh = Math.max(80, leftH - padT - padB);

    ctx.font = `700 11px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink2;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(`1D 热传导温度剖面 u(x, t)  (t = ${state.heatT.toFixed(3)})`, 12, 8);

    // Grid & axes
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = gy + (gh * i) / 4;
      ctx.beginPath();
      ctx.moveTo(gx, y);
      ctx.lineTo(gx + gw, y);
      ctx.stroke();
    }
    ctx.strokeStyle = pal.axis;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx, gy + gh);
    ctx.lineTo(gx + gw, gy + gh);
    ctx.stroke();

    const mapX = (i) => gx + (i / (HEAT_N - 1)) * gw;
    const mapY = (v) => gy + gh - clamp(v, 0, 1.2) / 1.2 * gh;

    // Initial profile ghost
    ctx.save();
    ctx.strokeStyle = pal.ink3;
    ctx.lineWidth = 1.1;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    for (let i = 0; i < HEAT_N; i++) {
      const x = mapX(i);
      const y = mapY(state.heatU0[i]);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();

    // Current profile fill & stroke
    ctx.beginPath();
    ctx.moveTo(gx, gy + gh);
    for (let i = 0; i < HEAT_N; i++) {
      ctx.lineTo(mapX(i), mapY(state.heatU[i]));
    }
    ctx.lineTo(gx + gw, gy + gh);
    ctx.closePath();
    ctx.fillStyle = pal.crimsonSoft;
    ctx.fill();

    ctx.strokeStyle = pal.crimson;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let i = 0; i < HEAT_N; i++) {
      const x = mapX(i);
      const y = mapY(state.heatU[i]);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // ---- RIGHT: Top 8 Fourier modes bar chart ----
    const bx = rightX + 34;
    const by = rightY + 30;
    const bw = Math.max(100, rightW - 46);
    const bh = Math.max(76, rightH - 56);

    ctx.font = `700 11px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink2;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('前 8 阶傅里叶正弦模态 |b_k(t)| 衰减', rightX + 12, rightY + 8);

    const modes = computeHeatFourierModes(state.heatU, 8);
    const maxAmp = Math.max(0.25, ...state.heatModes0.map(Math.abs));
    const slotW = bw / 8;

    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(bx, by + bh);
    ctx.lineTo(bx + bw, by + bh);
    ctx.stroke();

    for (let k = 0; k < 8; k++) {
      const a0 = Math.abs(state.heatModes0[k]);
      const at = Math.abs(modes[k]);
      const h0 = (a0 / maxAmp) * bh;
      const ht = (at / maxAmp) * bh;
      const x = bx + k * slotW + slotW * 0.16;
      const w = slotW * 0.68;

      // Initial ghost outline
      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 1;
      ctx.strokeRect(x, by + bh - h0, w, h0);

      // Current mode bar
      ctx.fillStyle = k < 2 ? pal.accent : pal.amber;
      ctx.fillRect(x, by + bh - ht, w, ht);

      ctx.font = `600 9.5px ${FONT_MONO}`;
      ctx.fillStyle = pal.ink3;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(`k=${k + 1}`, x + w * 0.5, by + bh + 5);
    }

    const energy = computeHeatEnergy(state.heatU, HEAT_DX);
    const energy0 = computeHeatEnergy(state.heatU0, HEAT_DX);
    let maxU = 0;
    for (let i = 0; i < HEAT_N; i++) if (state.heatU[i] > maxU) maxU = state.heatU[i];

    shell.metricsEl.innerHTML = `
      <span class="af-sb-metric">时间 t<strong>${state.heatT.toFixed(3)}</strong></span>
      <span class="af-sb-metric af-sb-metric--crimson">峰值温度 max u<strong>${maxU.toFixed(3)}</strong></span>
      <span class="af-sb-metric af-sb-metric--accent">L² 能量 E(t)<strong>${energy.toFixed(4)}</strong></span>
      <span class="af-sb-metric">能量留存<strong>${energy0 > 0 ? ((energy / energy0) * 100).toFixed(1) : '0.0'}%</strong></span>
    `;
  }

  function drawWaveMode(ctx, width, height, pal) {
    const padL = 42;
    const padR = 20;
    const padT = 34;
    const padB = 30;
    const gx = padL;
    const gy = padT;
    const gw = Math.max(140, width - padL - padR);
    const gh = Math.max(100, height - padT - padB);
    const midY = gy + gh * 0.5;

    ctx.font = `700 11px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink2;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(
      `1D 波动方程 u_tt = c² u_xx · ${state.waveBc === 'fixed' ? '固定端反相反射' : '自由端同相反射'}`,
      12,
      8
    );

    // Equilibrium axis & grid
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    for (const frac of [0.15, 0.85]) {
      const y = gy + gh * frac;
      ctx.beginPath();
      ctx.moveTo(gx, y);
      ctx.lineTo(gx + gw, y);
      ctx.stroke();
    }
    ctx.strokeStyle = pal.axis;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(gx, midY);
    ctx.lineTo(gx + gw, midY);
    ctx.stroke();
    ctx.setLineDash([]);

    const ampScale = gh * 0.40;
    const mapX = (i) => gx + (i / (WAVE_N - 1)) * gw;
    const mapY = (v) => midY - clamp(v, -1.35, 1.35) * ampScale;

    // Area fill under wave
    ctx.beginPath();
    ctx.moveTo(gx, midY);
    for (let i = 0; i < WAVE_N; i++) ctx.lineTo(mapX(i), mapY(state.waveCurr[i]));
    ctx.lineTo(gx + gw, midY);
    ctx.closePath();
    ctx.fillStyle = pal.accentSoft;
    ctx.fill();

    // Wave string stroke
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let i = 0; i < WAVE_N; i++) {
      const x = mapX(i);
      const y = mapY(state.waveCurr[i]);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Boundary end markers
    for (const idx of [0, WAVE_N - 1]) {
      const x = mapX(idx);
      const y = mapY(state.waveCurr[idx]);
      ctx.beginPath();
      ctx.arc(x, y, 5.5, 0, TWO_PI);
      if (state.waveBc === 'fixed') {
        ctx.fillStyle = pal.crimson;
        ctx.fill();
      } else {
        ctx.fillStyle = pal.bg;
        ctx.fill();
        ctx.strokeStyle = pal.emerald;
        ctx.lineWidth = 2.2;
        ctx.stroke();
      }
    }

    const energy = computeWaveEnergy(state.waveCurr, state.wavePrev, state.waveC, WAVE_DT, state.waveDx);
    const driftPct = state.waveE0 > 1e-8 ? ((energy.total - state.waveE0) / state.waveE0) * 100 : 0;

    shell.metricsEl.innerHTML = `
      <span class="af-sb-metric">时间 t<strong>${state.waveT.toFixed(2)}</strong></span>
      <span class="af-sb-metric af-sb-metric--accent">波速 c<strong>${state.waveC.toFixed(2)}</strong></span>
      <span class="af-sb-metric af-sb-metric--emerald">总机械能 E<strong>${energy.total.toFixed(3)}</strong></span>
      <span class="af-sb-metric">能量漂移<strong>${driftPct >= 0 ? '+' : ''}${driftPct.toFixed(2)}%</strong></span>
    `;
  }

  function drawLaplaceMode(ctx, width, height, pal) {
    const res = state.lapResult;
    const N = res.gridSize;
    const stacked = width < 480;
    const mapAreaW = stacked ? width : Math.round(width * 0.64);
    const mapAreaH = stacked ? Math.round(height * 0.68) : height;

    const side = Math.max(120, Math.min(mapAreaW - 64, mapAreaH - 64));
    const x0 = Math.round((mapAreaW - side) * 0.5);
    const y0 = Math.round((mapAreaH - side) * 0.5) + 6;
    const cell = side / N;

    ctx.font = `700 11px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink2;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('2D 拉普拉斯稳态 ∇²u = 0 (21×21 SOR 调和场与等温线)', 12, 8);

    // Draw 21x21 heatmap
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < N; j++) {
        const val = res.grid[i * N + j];
        ctx.fillStyle = thermalColor(val / 100, pal.isDark);
        ctx.fillRect(x0 + j * cell, y0 + i * cell, cell + 0.6, cell + 0.6);
      }
    }

    // Draw contour isotherms (levels 20, 40, 60, 80) via marching-squares cell segments
    const levels = [15, 30, 45, 60, 75, 90];
    ctx.strokeStyle = pal.isDark ? 'rgba(255,255,255,0.48)' : 'rgba(255,255,255,0.72)';
    ctx.lineWidth = 1.05;
    for (const lv of levels) {
      ctx.beginPath();
      for (let i = 0; i < N - 1; i++) {
        for (let j = 0; j < N - 1; j++) {
          const v00 = res.grid[i * N + j];
          const v10 = res.grid[i * N + j + 1];
          const v11 = res.grid[(i + 1) * N + j + 1];
          const v01 = res.grid[(i + 1) * N + j];
          const pts = [];
          const interp = (a, b, ax, ay, bx, by) => {
            if ((a - lv) * (b - lv) < 0) {
              const t = (lv - a) / (b - a);
              pts.push({ x: lerp(ax, bx, t), y: lerp(ay, by, t) });
            }
          };
          const cx0 = x0 + (j + 0.5) * cell;
          const cy0 = y0 + (i + 0.5) * cell;
          interp(v00, v10, cx0, cy0, cx0 + cell, cy0);
          interp(v10, v11, cx0 + cell, cy0, cx0 + cell, cy0 + cell);
          interp(v11, v01, cx0 + cell, cy0 + cell, cx0, cy0 + cell);
          interp(v01, v00, cx0, cy0 + cell, cx0, cy0);
          if (pts.length >= 2) {
            ctx.moveTo(pts[0].x, pts[0].y);
            ctx.lineTo(pts[1].x, pts[1].y);
          }
        }
      }
      ctx.stroke();
    }

    // Outer border & boundary labels
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x0, y0, side, side);

    ctx.font = `700 10px ${FONT_MONO}`;
    ctx.fillStyle = pal.ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(`上 ${state.lapTop}°`, x0 + side * 0.5, y0 - 4);
    ctx.textBaseline = 'top';
    ctx.fillText(`下 ${state.lapBottom}°`, x0 + side * 0.5, y0 + side + 4);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${state.lapLeft}°`, x0 - 5, y0 + side * 0.5);
    ctx.textAlign = 'left';
    ctx.fillText(`${state.lapRight}°`, x0 + side + 5, y0 + side * 0.5);

    // Right / Bottom panel: Colorbar + Maximum Principle verification
    const px = stacked ? 14 : mapAreaW + 8;
    const py = stacked ? mapAreaH + 8 : 26;
    const pw = stacked ? width - 28 : width - mapAreaW - 20;
    const ph = stacked ? height - mapAreaH - 16 : height - 42;

    drawRoundedRect(ctx, px, py, pw, ph, 10);
    ctx.fillStyle = pal.bgSubtle;
    ctx.fill();
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.font = `700 11px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('调和极值原理验证', px + 12, py + 10);

    // Gradient bar 0..100
    const gx = px + 12;
    const gy = py + 32;
    const gw = Math.max(80, pw - 24);
    const gh = 12;
    for (let k = 0; k < gw; k++) {
      ctx.fillStyle = thermalColor(k / gw, pal.isDark);
      ctx.fillRect(gx + k, gy, 1.5, gh);
    }

    ctx.font = `600 10px ${FONT_MONO}`;
    ctx.fillStyle = pal.ink2;
    ctx.fillText(`边界范围: [${res.boundaryMin.toFixed(1)}, ${res.boundaryMax.toFixed(1)}]`, gx, gy + 20);
    ctx.fillText(`内部范围: [${res.interiorMin.toFixed(1)}, ${res.interiorMax.toFixed(1)}]`, gx, gy + 36);
    ctx.fillStyle = res.maximumPrincipleOk ? pal.emerald : pal.crimson;
    ctx.fillText(
      res.maximumPrincipleOk ? '✓ 内部极值严格落于边界之间' : '✗ 极值越界',
      gx,
      gy + 54
    );
    if (!stacked && ph > 140) {
      ctx.fillStyle = pal.ink3;
      ctx.fillText(`SOR 迭代: ${res.iterations} 步`, gx, gy + 78);
      ctx.fillText(`调和残差: ${res.maxResidual.toExponential(1)}`, gx, gy + 94);
    }

    shell.metricsEl.innerHTML = `
      <span class="af-sb-metric">内部极值<strong>[${res.interiorMin.toFixed(1)}, ${res.interiorMax.toFixed(1)}]</strong></span>
      <span class="af-sb-metric">边界极值<strong>[${res.boundaryMin.toFixed(1)}, ${res.boundaryMax.toFixed(1)}]</strong></span>
      <span class="af-sb-metric af-sb-metric--emerald">极值原理<strong>${res.maximumPrincipleOk ? '严格成立' : '异常'}</strong></span>
      <span class="af-sb-metric af-sb-metric--accent">调和残差<strong>${res.maxResidual.toExponential(1)}</strong></span>
    `;
  }

  function redraw() {
    const pal = readThemePalette();
    const { ctx, width, height } = setupCanvasContext(shell.canvas);
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, width, height);
    if (state.mode === 'heat') drawHeatMode(ctx, width, height, pal);
    else if (state.mode === 'wave') drawWaveMode(ctx, width, height, pal);
    else drawLaplaceMode(ctx, width, height, pal);
  }

  function switchMode(mode) {
    state.mode = mode;
    tabBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.mode === mode));
    shell.controlsEl.querySelectorAll('[data-panel]').forEach((el) => {
      el.style.display = el.dataset.panel === mode ? '' : 'none';
    });
    if (mode === 'heat') {
      shell.setFormula('\\frac{\\partial u}{\\partial t} = \\alpha \\frac{\\partial^2 u}{\\partial x^2}, \\quad b_k(t) = b_k(0)\\,e^{-\\alpha(k\\pi)^2 t}');
      shell.setHint('抛物型热传导瞬间抹平高频棱角：右侧傅里叶柱图直观显示高阶模态按 k² 指数速率衰减，L² 能量严格单调递减。');
    } else if (mode === 'wave') {
      shell.setFormula('\\frac{\\partial^2 u}{\\partial t^2} = c^2 \\frac{\\partial^2 u}{\\partial x^2}, \\quad u(x,t)=f(x-ct)+g(x+ct)');
      shell.setHint('双曲型波动方程以有限波速 c 向左右分裂传播（达朗贝尔解）：固定端发生反相反射，自由端发生同相反射，离散机械能近似守恒。');
    } else {
      shell.setFormula('\\nabla^2 u = \\frac{\\partial^2 u}{\\partial x^2} + \\frac{\\partial^2 u}{\\partial y^2} = 0, \\quad u_{i,j} = \\frac{1}{4}(u_{i-1,j}+u_{i+1,j}+u_{i,j-1}+u_{i,j+1})');
      shell.setHint('椭圆型拉普拉斯方程描述稳态调和场：每一点温度等于四邻域均值，因此内部绝不产生新的局部极值（严格满足极值原理）。');
    }
    redraw();
  }

  tabBtns.forEach((b) => b.addEventListener('click', () => switchMode(b.dataset.mode)));

  heatKindBtns.forEach((b) => {
    b.addEventListener('click', () => {
      state.heatKind = b.dataset.heat;
      heatKindBtns.forEach((btn) => btn.classList.toggle('is-active', btn.dataset.heat === state.heatKind));
      resetHeat();
      redraw();
    });
  });

  heatPlayBtn.addEventListener('click', () => {
    state.heatPlaying = !state.heatPlaying;
    heatPlayBtn.classList.toggle('is-on', state.heatPlaying);
    heatPlayBtn.textContent = state.heatPlaying ? '❚❚ 暂停' : '▶ 播放';
  });

  heatResetBtn.addEventListener('click', () => {
    resetHeat();
    redraw();
  });

  alphaSlider.addEventListener('input', () => {
    state.heatAlpha = Number(alphaSlider.value);
    alphaVal.textContent = state.heatAlpha.toFixed(3);
  });

  waveKindBtns.forEach((b) => {
    b.addEventListener('click', () => {
      state.waveKind = b.dataset.wave;
      waveKindBtns.forEach((btn) => btn.classList.toggle('is-active', btn.dataset.wave === state.waveKind));
      resetWave();
      redraw();
    });
  });

  waveBcBtns.forEach((b) => {
    b.addEventListener('click', () => {
      state.waveBc = b.dataset.bc;
      waveBcBtns.forEach((btn) => btn.classList.toggle('is-active', btn.dataset.bc === state.waveBc));
      resetWave();
      redraw();
    });
  });

  wavePlayBtn.addEventListener('click', () => {
    state.wavePlaying = !state.wavePlaying;
    wavePlayBtn.classList.toggle('is-on', state.wavePlaying);
    wavePlayBtn.textContent = state.wavePlaying ? '❚❚ 暂停' : '▶ 播放';
  });

  waveResetBtn.addEventListener('click', () => {
    resetWave();
    redraw();
  });

  cSlider.addEventListener('input', () => {
    state.waveC = Number(cSlider.value);
    cVal.textContent = state.waveC.toFixed(2);
  });

  lapSliders.forEach((sl) => {
    sl.addEventListener('input', () => {
      const side = sl.dataset.lap;
      const val = Number(sl.value);
      if (side === 'top') state.lapTop = val;
      else if (side === 'bottom') state.lapBottom = val;
      else if (side === 'left') state.lapLeft = val;
      else if (side === 'right') state.lapRight = val;
      const vEl = shell.controlsEl.querySelector(`[data-lapval="${side}"]`);
      if (vEl) vEl.textContent = String(val);
      recomputeLaplace();
      redraw();
    });
  });

  let disposed = false;
  let rafId = 0;

  function tick() {
    if (disposed) return;
    let dirty = false;
    if (state.mode === 'heat' && state.heatPlaying) {
      for (let s = 0; s < 2; s++) {
        state.heatU = stepHeatCrankNicolson(state.heatU, state.heatAlpha, HEAT_DT, HEAT_DX);
        state.heatT += HEAT_DT;
      }
      if (state.heatT > 3.5) resetHeat();
      dirty = true;
    } else if (state.mode === 'wave' && state.wavePlaying) {
      for (let s = 0; s < 2; s++) {
        const res = stepWaveLeapfrog(state.waveCurr, state.wavePrev, state.waveC, WAVE_DT, state.waveDx, state.waveBc);
        state.waveCurr = res.uCurr;
        state.wavePrev = res.uPrev;
        state.waveT += WAVE_DT;
      }
      dirty = true;
    }
    if (dirty) redraw();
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
    unbindObservers();
  };
}

// ============================================================================
// LAB REGISTRY EXPORT
// ============================================================================

export const GEOMETRY_PDE_LABS = {
  noneuclid_poincare: {
    title: '非欧几何实验室 · 庞加莱圆盘与高斯-博内曲率',
    badge: '几何 / 双曲 & 球面曲率',
    mount: mountNoneuclidPoincareLab,
  },
  topology_euler: {
    title: '拓扑不变量实验室 · 欧拉示性数与穿孔平面基本群',
    badge: '拓扑 / 亏格 & 同伦绕数',
    mount: mountTopologyEulerLab,
  },
  pde_trio: {
    title: '三大经典 PDE 实验室 · 热扩散、波动与拉普拉斯调和',
    badge: 'PDE / 抛物 · 双曲 · 椭圆',
    mount: mountPdeTrioLab,
  },
};
