// 数理经纬 · AxiomForge — Differential Geometry & Relativistic Navigation Lab
// Dual-Mode High-Precision Interactive Simulation:
//   Mode A: Schwarzschild Spacetime Metric & GPS Relativistic Timekeeping
//   Mode B: Riemannian Curvature, Geodesic Parallel Transport & Gauss-Bonnet Holonomy

import {
  createLabShell,
  readThemePalette,
  setupCanvasContext,
  bindThemeAndResize,
} from './lab-kit.js';

const FONT_SANS = 'Inter, "Noto Sans SC", -apple-system, BlinkMacSystemFont, sans-serif';
const FONT_MONO = '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';
const RAD2DEG = 180 / Math.PI;
const TWO_PI = Math.PI * 2;

export const GPS_CONSTANTS = Object.freeze({
  GM: 3.986004418e14,       // m^3 / s^2 (WGS-84)
  R_EARTH: 6.378137e6,      // m (equatorial radius)
  C: 2.99792458e8,          // m / s (exact)
  V_EARTH: 465.1,           // m / s (equatorial surface speed)
  SECONDS_PER_DAY: 86400,   // s / day
});

const GPS_PRESETS = [
  { id: 'iss', label: 'ISS 近地 (420km)', hKm: 420, e: 0.0006 },
  { id: 'zero', label: '零漂临界 (3189km)', hKm: 3189, e: 0.005 },
  { id: 'gps', label: 'GPS MEO (20200km)', hKm: 20200, e: 0.01 },
  { id: 'geo', label: '同步 GEO (35786km)', hKm: 35786, e: 0.002 },
];

const HOLONOMY_PRESETS = [
  { id: 'sphere', label: '球面 K=+1', K: 1.0, alpha: 1.0 },
  { id: 'flat', label: '欧氏平面 K=0', K: 0.0, alpha: 1.0 },
  { id: 'hyperbolic', label: '双曲空间 K=-1', K: -1.0, alpha: 1.0 },
];

const FORMULA_GPS =
  'd\\tau^2 = \\left(1-\\frac{2GM}{rc^2}\\right)dt^2 - \\frac{v^2}{c^2}dt^2,\\;\\; \\frac{\\Delta f}{f} \\approx \\frac{GM}{c^2}\\left(\\frac{1}{R_\\oplus}-\\frac{1}{r}\\right) - \\frac{v^2-v_\\oplus^2}{2c^2}';

const FORMULA_HOLONOMY =
  '\\Delta\\theta = \\iint_{\\Omega} K\\,dA = (\\angle A + \\angle B + \\angle C) - \\pi';

const HINT_GPS =
  '切换轨道预设或调节高度 h 与偏心率 e，观察引力蓝移 (GR) 与运动膨胀 (SR) 的博弈：约 3189 km 处二者近乎抵消；GPS 轨道若关闭相对论频偏校正，24 小时定位漂移约 11.6 km。';

const HINT_HOLONOMY =
  '拖拽球面可调节视角，拖动进度滑块 s 或播放动画观察切向量沿测地三角形的列维-奇维塔平行移动；绕行一周回到起点后的和乐旋转角 Δθ 严格满足 Gauss-Bonnet 定理 Δθ = K·A。';

// ============================================================================
// Pure Mathematical Core Solvers (Node-testable, zero DOM dependency)
// ============================================================================

function clamp(v, lo, hi) {
  if (!Number.isFinite(v)) return lo;
  return v < lo ? lo : v > hi ? hi : v;
}

function safeFinite(v, fallback = 0) {
  return Number.isFinite(v) ? v : fallback;
}

function wrapAnglePi(a) {
  let x = a;
  while (x > Math.PI) x -= TWO_PI;
  while (x < -Math.PI) x += TWO_PI;
  return x;
}

/**
 * Solves Kepler's equation E - e*sin(E) = M via Newton-Raphson.
 */
export function solveKepler(M, e) {
  const ecc = clamp(e, 0, 0.95);
  const mNorm = ((M % TWO_PI) + TWO_PI) % TWO_PI;
  let E = mNorm + ecc * Math.sin(mNorm);
  for (let i = 0; i < 6; i++) {
    const f = E - ecc * Math.sin(E) - mNorm;
    const fp = 1 - ecc * Math.cos(E);
    const step = f / Math.max(1e-12, fp);
    E -= step;
    if (Math.abs(step) < 1e-13) break;
  }
  return E;
}

/**
 * Computes weak-field Schwarzschild + SR relativistic timekeeping quantities for an Earth orbit.
 * @param {number} altitudeKm - Orbital altitude above Earth's equatorial radius (km)
 * @param {number} eccentricity - Orbital eccentricity e in [0, 0.06]
 * @param {number} [timeSec=0] - Elapsed time in seconds (0..86400)
 */
export function computeSchwarzschildGps(altitudeKm, eccentricity = 0.01, timeSec = 0) {
  const { GM, R_EARTH, C, V_EARTH, SECONDS_PER_DAY } = GPS_CONSTANTS;
  const hKm = clamp(altitudeKm, 200, 50000);
  const e = clamp(eccentricity, 0, 0.06);
  const t = Math.max(0, safeFinite(timeSec, 0));

  const a = R_EARTH + hKm * 1000;
  const c2 = C * C;

  // Dimensionless fractional frequency shifts (df / f)
  const deltaGR = (GM / c2) * (1 / R_EARTH - 1 / a);
  const deltaSR = -(GM / a - V_EARTH * V_EARTH) / (2 * c2);
  const deltaNet = deltaGR + deltaSR;

  // Secular daily clock shifts in microseconds per day (us/day)
  const usPerDayScale = SECONDS_PER_DAY * 1e6;
  const grUsPerDay = deltaGR * usPerDayScale;
  const srUsPerDay = deltaSR * usPerDayScale;
  const netUsPerDay = deltaNet * usPerDayScale;

  // Orbital period & instantaneous anomaly
  const periodSec = TWO_PI * Math.sqrt((a * a * a) / GM);
  const meanAnomaly = (TWO_PI * t) / periodSec;
  const E = solveKepler(meanAnomaly, e);
  const cosE = Math.cos(E);
  const sinE = Math.sin(E);
  const trueAnomaly = Math.atan2(Math.sqrt(Math.max(0, 1 - e * e)) * sinE, cosE - e);

  // Instantaneous radius and vis-viva speed
  const rInst = a * (1 - e * cosE);
  const v2Inst = Math.max(0, GM * (2 / rInst - 1 / a));
  const vOrbCircular = Math.sqrt(GM / a);

  // Periodic eccentricity relativistic clock term: dt_ecc(E) = -(2*sqrt(GM*a)/c^2) * e * sin(E)
  const eccAmpSec = (2 * Math.sqrt(GM * a) / c2) * e;
  const eccAmpNs = eccAmpSec * 1e9;
  const eccAmpMeters = eccAmpSec * C;
  const eccInstSec = -eccAmpSec * sinE;
  const eccInstNs = eccInstSec * 1e9;

  // Instantaneous fractional clock rate vs ground clock
  const deltaInst = (GM / c2) * (1 / R_EARTH - 1 / rInst) - (v2Inst - V_EARTH * V_EARTH) / (2 * c2);
  const instUsPerDay = deltaInst * usPerDayScale;

  // Accumulated errors at 24h & instantaneous time t
  const dayDriftKm = (C * Math.abs(deltaNet * SECONDS_PER_DAY)) / 1000;
  const uncorrTimeErrSec = deltaNet * t + eccInstSec;
  const uncorrRangeKm = (C * Math.abs(uncorrTimeErrSec)) / 1000;
  const corrRangeKm = (C * Math.abs(eccInstSec)) / 1000;
  const corrRangeMeters = C * Math.abs(eccInstSec);

  return {
    hKm,
    a,
    e,
    t,
    periodSec,
    periodHours: periodSec / 3600,
    vOrbKms: vOrbCircular / 1000,
    meanAnomaly,
    E,
    trueAnomaly,
    rInst,
    deltaGR,
    deltaSR,
    deltaNet,
    deltaInst,
    grUsPerDay,
    srUsPerDay,
    netUsPerDay,
    instUsPerDay,
    eccAmpSec,
    eccAmpNs,
    eccAmpMeters,
    eccInstSec,
    eccInstNs,
    dayDriftKm,
    uncorrRangeKm,
    corrRangeKm,
    corrRangeMeters,
  };
}

/**
 * Computes exact constant-curvature geodesic triangle geometry & Gauss-Bonnet invariants.
 * - K > 0: Spherical polar-equatorial great-circle triangle (exact 1/8 sphere at K=1, alpha=1 -> holonomy = +90 deg)
 * - K = 0: Flat Euclidean equilateral triangle (holonomy = 0 deg)
 * - K < 0: Hyperbolic Poincaré disk orthogonal-arc equilateral triangle (exact -90 deg at K=-1, alpha=1)
 */
export function computeHolonomyGeometry(KInput, alphaInput = 1.0) {
  const Kraw = clamp(KInput, -1.2, 1.2);
  const alpha = clamp(alphaInput, 0.35, 1.35);
  const isFlat = Math.abs(Kraw) <= 0.005;
  const K = isFlat ? 0 : Kraw;

  const nominalArea = (Math.PI * 0.5) * alpha * alpha;
  const MAX_HOLONOMY = 2.55; // rad (~146 deg), keeps spherical triangle on visible front hemisphere & hyperbolic triangle inside disk

  if (K > 0) {
    const rawPhi = K * nominalArea;
    const deltaPhi = clamp(rawPhi, 0.03, MAX_HOLONOMY);
    const area = deltaPhi / K;
    const holonomyRad = K * area; // === deltaPhi
    const angleA = deltaPhi;
    const angleB = Math.PI * 0.5;
    const angleC = Math.PI * 0.5;
    const angleSumRad = angleA + angleB + angleC; // === pi + holonomyRad

    return {
      kind: 'sphere',
      K,
      alpha,
      radiusScale: 1 / Math.sqrt(K),
      deltaPhi,
      area,
      anglesRad: [angleA, angleB, angleC],
      anglesDeg: [angleA * RAD2DEG, angleB * RAD2DEG, angleC * RAD2DEG],
      angleSumRad,
      angleSumDeg: angleSumRad * RAD2DEG,
      holonomyRad,
      holonomyDeg: holonomyRad * RAD2DEG,
    };
  }

  if (K < 0) {
    const absK = Math.abs(K);
    const absHolonomy = clamp(absK * nominalArea, 0.03, MAX_HOLONOMY);
    const area = absHolonomy / absK;
    const holonomyRad = -absHolonomy; // === K * area
    const beta = (Math.PI - absHolonomy) / 3;
    const angleSumRad = 3 * beta; // === pi + holonomyRad

    // Exact Poincaré disk vertex radius r = tanh(rho/2) where cosh(rho) = 1 / (sqrt(3) * tan(beta/2))
    const tanHalf = Math.tan(beta * 0.5);
    const coshRho = Math.max(1.0001, 1 / (Math.sqrt(3) * Math.max(1e-6, tanHalf)));
    const diskR = Math.sqrt((coshRho - 1) / (coshRho + 1));

    // Exact orthogonal circular arcs for symmetric CCW vertices at pi/2, 7pi/6, 11pi/6
    const vertexAngles = [Math.PI * 0.5, Math.PI * 0.5 + TWO_PI / 3, Math.PI * 0.5 + (2 * TWO_PI) / 3];
    const vertices = vertexAngles.map((ang) => ({
      x: diskR * Math.cos(ang),
      y: diskR * Math.sin(ang),
    }));

    const D = diskR + 1 / diskR;
    const arcRadius = Math.sqrt(Math.max(1e-8, D * D - 1));
    const edges = [];
    for (let k = 0; k < 3; k++) {
      const p0 = vertices[k];
      const p1 = vertices[(k + 1) % 3];
      const midAng = vertexAngles[k] + Math.PI / 3;
      const cx = D * Math.cos(midAng);
      const cy = D * Math.sin(midAng);
      const a0 = Math.atan2(p0.y - cy, p0.x - cx);
      const a1 = Math.atan2(p1.y - cy, p1.x - cx);
      const dAlpha = wrapAnglePi(a1 - a0); // negative (clockwise arc), equals holonomyRad / 3
      edges.push({ cx, cy, R: arcRadius, a0, a1, dAlpha });
    }

    return {
      kind: 'hyperbolic',
      K,
      alpha,
      radiusScale: 1 / Math.sqrt(absK),
      diskR,
      vertices,
      edges,
      area,
      anglesRad: [beta, beta, beta],
      anglesDeg: [beta * RAD2DEG, beta * RAD2DEG, beta * RAD2DEG],
      angleSumRad,
      angleSumDeg: angleSumRad * RAD2DEG,
      holonomyRad,
      holonomyDeg: holonomyRad * RAD2DEG,
    };
  }

  // Flat Euclidean plane (K === 0)
  const area = nominalArea;
  const angle = Math.PI / 3;
  return {
    kind: 'flat',
    K: 0,
    alpha,
    radiusScale: Infinity,
    area,
    anglesRad: [angle, angle, angle],
    anglesDeg: [60, 60, 60],
    angleSumRad: Math.PI,
    angleSumDeg: 180,
    holonomyRad: 0,
    holonomyDeg: 0,
  };
}

/**
 * Evaluates exact Levi-Civita parallel transport at progress s in [0, 3].
 */
export function sampleHolonomyTransport(geom, sInput) {
  const s = clamp(sInput, 0, 3);

  if (geom.kind === 'sphere') {
    const phi1 = -geom.deltaPhi * 0.5;
    const phi2 = geom.deltaPhi * 0.5;
    let theta = 0;
    let phi = phi1;
    let edgeIdx = 0;
    let accruedHolonomy = 0;

    if (s <= 1) {
      edgeIdx = 0;
      theta = s * Math.PI * 0.5;
      phi = phi1;
      accruedHolonomy = 0;
    } else if (s <= 2) {
      edgeIdx = 1;
      theta = Math.PI * 0.5;
      phi = phi1 + (s - 1) * geom.deltaPhi;
      accruedHolonomy = (s - 1) * geom.holonomyRad;
    } else {
      edgeIdx = 2;
      theta = (3 - s) * Math.PI * 0.5;
      phi = phi2;
      accruedHolonomy = geom.holonomyRad;
    }

    const st = Math.sin(theta);
    const ct = Math.cos(theta);
    const cp = Math.cos(phi);
    const sp = Math.sin(phi);

    // 3D position on unit sphere & exact parallel-transported tangent vector e_theta(theta, phi)
    const pos3 = [st * cp, st * sp, ct];
    const vec3 = [ct * cp, ct * sp, -st];
    const startVec3 = [Math.cos(phi1), Math.sin(phi1), 0];
    const endVec3 = [Math.cos(phi2), Math.sin(phi2), 0];

    return {
      kind: 'sphere',
      s,
      edgeIdx,
      pos3,
      vec3,
      startVec3,
      endVec3,
      accruedHolonomy,
    };
  }

  if (geom.kind === 'hyperbolic') {
    const k = s >= 3 ? 2 : Math.floor(s);
    const u = s >= 3 ? 1 : s - k;
    const edge = geom.edges[k];
    const ang = edge.a0 + u * edge.dAlpha;
    const x = edge.cx + edge.R * Math.cos(ang);
    const y = edge.cy + edge.R * Math.sin(ang);

    const startDir = geom.edges[0].a0 - Math.PI * 0.5;
    const accruedHolonomy = (s / 3) * geom.holonomyRad;
    const vecDir = startDir + accruedHolonomy;

    return {
      kind: 'hyperbolic',
      s,
      edgeIdx: k,
      pos2: [x, y],
      vecDir,
      startDir,
      endDir: startDir + geom.holonomyRad,
      accruedHolonomy,
    };
  }

  // Flat Euclidean equilateral triangle (CCW: A top -> B bottom-left -> C bottom-right -> A)
  const triR = 0.42 + 0.34 * ((geom.alpha - 0.35) / 1.0);
  const vAngles = [Math.PI * 0.5, Math.PI * 0.5 + TWO_PI / 3, Math.PI * 0.5 + (2 * TWO_PI) / 3];
  const verts = vAngles.map((a) => [triR * Math.cos(a), triR * Math.sin(a)]);
  const k = s >= 3 ? 2 : Math.floor(s);
  const u = s >= 3 ? 1 : s - k;
  const p0 = verts[k];
  const p1 = verts[(k + 1) % 3];
  const x = p0[0] + (p1[0] - p0[0]) * u;
  const y = p0[1] + (p1[1] - p0[1]) * u;
  const startDir = Math.atan2(verts[1][1] - verts[0][1], verts[1][0] - verts[0][0]);

  return {
    kind: 'flat',
    s,
    edgeIdx: k,
    verts,
    pos2: [x, y],
    vecDir: startDir,
    startDir,
    endDir: startDir,
    accruedHolonomy: 0,
  };
}

// ============================================================================
// Canvas Utility Primitives
// ============================================================================

function drawRoundedRect(ctx, x, y, w, h, r) {
  const rr = Math.max(0, Math.min(r, w * 0.5, h * 0.5));
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function drawArrow(ctx, x0, y0, x1, y1, { color, width = 2.2, headLen = 8, dashed = false } = {}) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy);
  if (len < 1.5) return;
  const ang = Math.atan2(dy, dx);
  const hLen = Math.min(headLen, len * 0.48);

  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  if (dashed) ctx.setLineDash([4, 3]);
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1 - Math.cos(ang) * (hLen * 0.7), y1 - Math.sin(ang) * (hLen * 0.7));
  ctx.stroke();

  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x1 - hLen * Math.cos(ang - 0.42), y1 - hLen * Math.sin(ang - 0.42));
  ctx.lineTo(x1 - hLen * Math.cos(ang + 0.42), y1 - hLen * Math.sin(ang + 0.42));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function formatSigned(val, digits = 2) {
  const n = safeFinite(val, 0);
  const rounded = Math.abs(n) < Math.pow(10, -(digits + 1)) ? 0 : n;
  const sign = rounded > 0 ? '+' : '';
  return `${sign}${rounded.toFixed(digits)}`;
}

function niceAxisMax(rawMax) {
  const v = Math.max(0.2, safeFinite(rawMax, 1));
  const exp = Math.floor(Math.log10(v));
  const base = Math.pow(10, exp);
  const frac = v / base;
  let nice;
  if (frac <= 1.2) nice = 1.2;
  else if (frac <= 1.5) nice = 1.5;
  else if (frac <= 2.0) nice = 2.0;
  else if (frac <= 3.0) nice = 3.0;
  else if (frac <= 4.0) nice = 4.0;
  else if (frac <= 5.0) nice = 5.0;
  else if (frac <= 6.0) nice = 6.0;
  else if (frac <= 8.0) nice = 8.0;
  else nice = 10.0;
  return nice * base;
}

// ============================================================================
// Mode A Renderer: Schwarzschild Metric & GPS Relativistic Timekeeping
// ============================================================================

function drawMiniClock(ctx, cx, cy, r, handAngle, label, subText, accentColor, pal, compact) {
  ctx.save();
  // Clock face
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TWO_PI);
  ctx.fillStyle = pal.bg;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = accentColor;
  ctx.stroke();

  // 4 cardinal ticks
  ctx.strokeStyle = pal.axis;
  ctx.lineWidth = 1;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (r - 3.5), cy + Math.sin(a) * (r - 3.5));
    ctx.lineTo(cx + Math.cos(a) * (r - 1.2), cy + Math.sin(a) * (r - 1.2));
    ctx.stroke();
  }

  // Rotating atomic reference hand
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 1.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(handAngle - Math.PI / 2) * (r * 0.72), cy + Math.sin(handAngle - Math.PI / 2) * (r * 0.72));
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, 1.8, 0, TWO_PI);
  ctx.fillStyle = accentColor;
  ctx.fill();

  // Label to the right of clock
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = `600 ${compact ? 9.5 : 10.5}px ${FONT_SANS}`;
  ctx.fillStyle = pal.ink;
  ctx.fillText(label, cx + r + 6, cy - (compact ? 4.5 : 5.5));
  ctx.font = `700 ${compact ? 9 : 10}px ${FONT_MONO}`;
  ctx.fillStyle = accentColor;
  ctx.fillText(subText, cx + r + 6, cy + (compact ? 5.5 : 6.5));
  ctx.restore();
}

function drawPotentialWellPanel(ctx, x0, y0, w, h, pal, state, gps) {
  const compact = w < 300 || h < 175;
  const cx = x0 + w * 0.5;
  const wellCenterY = y0 + h * (compact ? 0.45 : 0.44);

  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, y0, w, h);
  ctx.clip();

  // Subtle top title
  ctx.font = `700 ${compact ? 10 : 11}px ${FONT_SANS}`;
  ctx.fillStyle = pal.ink2;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(compact ? '史瓦西引力势井与卫星' : '史瓦西弯曲势井与卫星授时', x0 + 10, y0 + 7);

  // Regime status pill at top-right
  let regimeText = '零漂平衡';
  let regimeColor = pal.emerald;
  let regimeBg = pal.emeraldSoft;
  if (gps.netUsPerDay > 0.6) {
    regimeText = compact ? 'GR 主导 (+快)' : 'GR 引力主导 (+快)';
    regimeColor = pal.cyan;
    regimeBg = pal.accentSoft;
  } else if (gps.netUsPerDay < -0.6) {
    regimeText = compact ? 'SR 主导 (-慢)' : 'SR 速度主导 (-慢)';
    regimeColor = pal.amber;
    regimeBg = pal.amberSoft;
  }
  ctx.font = `600 ${compact ? 9.5 : 10}px ${FONT_SANS}`;
  const pillW = ctx.measureText(regimeText).width + 12;
  const pillH = compact ? 16 : 18;
  const pillX = x0 + w - pillW - 8;
  const pillY = y0 + 5;
  drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 9);
  ctx.fillStyle = regimeBg;
  ctx.fill();
  ctx.fillStyle = regimeColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(regimeText, pillX + pillW * 0.5, pillY + pillH * 0.5 + 0.5);

  // 1. Curved Pseudo-Riemannian Potential Funnel Grid: z(r) = -depth / (r + r0)
  const maxRx = Math.min(w * 0.44, h * (compact ? 0.54 : 0.48));
  const maxRy = maxRx * 0.36;
  const wellDepth = Math.min(h * (compact ? 0.34 : 0.32), 68);
  const wellTopY = wellCenterY - wellDepth * 0.25;

  const projectWell = (uRad, phi) => {
    // uRad in [0.16, 1.0]
    const dip = wellDepth * (0.2 / (uRad + 0.085) - 0.2 / 1.085);
    const sx = cx + Math.cos(phi) * uRad * maxRx;
    const sy = wellTopY + Math.sin(phi) * uRad * maxRy + dip;
    return [sx, sy];
  };

  // Concentric curved rings (equipotential contours of g_00 = 1 - 2GM/rc^2)
  const ringRadii = [0.22, 0.36, 0.52, 0.70, 0.86, 1.0];
  ctx.lineWidth = 1;
  for (let ri = 0; ri < ringRadii.length; ri++) {
    const ur = ringRadii[ri];
    ctx.beginPath();
    const steps = 48;
    for (let i = 0; i <= steps; i++) {
      const phi = (i / steps) * TWO_PI;
      const [px, py] = projectWell(ur, phi);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    const alpha = pal.isDark ? 0.14 + (1 - ur) * 0.24 : 0.12 + (1 - ur) * 0.24;
    ctx.strokeStyle = pal.isDark
      ? `rgba(129, 140, 248, ${alpha.toFixed(2)})`
      : `rgba(67, 56, 202, ${alpha.toFixed(2)})`;
    ctx.stroke();
  }

  // Radial curved meridians dipping into the gravity well
  const radialCount = 12;
  for (let k = 0; k < radialCount; k++) {
    const phi = (k / radialCount) * TWO_PI;
    ctx.beginPath();
    const steps = 20;
    for (let i = 0; i <= steps; i++) {
      const ur = 0.2 + (i / steps) * 0.8;
      const [px, py] = projectWell(ur, phi);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = pal.isDark ? 'rgba(129, 140, 248, 0.17)' : 'rgba(67, 56, 202, 0.14)';
    ctx.stroke();
  }

  // 2. Earth at the bottom-center of the Schwarzschild well
  const earthR = clamp(Math.min(w, h) * (compact ? 0.088 : 0.072), 11, 18);
  const earthY = wellTopY + wellDepth * 0.44;

  // Atmosphere glow
  const glow = ctx.createRadialGradient(cx, earthY, earthR * 0.5, cx, earthY, earthR * 2.1);
  glow.addColorStop(0, pal.isDark ? 'rgba(56, 189, 248, 0.34)' : 'rgba(3, 105, 161, 0.22)');
  glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, earthY, earthR * 2.1, 0, TWO_PI);
  ctx.fill();

  // Earth body
  const earthGrad = ctx.createRadialGradient(
    cx - earthR * 0.32,
    earthY - earthR * 0.32,
    earthR * 0.15,
    cx,
    earthY,
    earthR
  );
  earthGrad.addColorStop(0, pal.isDark ? '#60A5FA' : '#38BDF8');
  earthGrad.addColorStop(0.65, pal.isDark ? '#3B82F6' : '#1D4ED8');
  earthGrad.addColorStop(1, pal.isDark ? '#1E3A8A' : '#1E3A5F');
  ctx.beginPath();
  ctx.arc(cx, earthY, earthR, 0, TWO_PI);
  ctx.fillStyle = earthGrad;
  ctx.fill();

  // Subtle equator ellipse on Earth
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.ellipse(cx, earthY, earthR * 0.96, earthR * 0.32, -0.12, 0, Math.PI);
  ctx.stroke();

  // Ground station dot on equator
  const gsAngle = state.visualPhase * 0.35;
  const gsX = cx + Math.cos(gsAngle) * earthR * 0.72;
  const gsY = earthY + Math.sin(gsAngle) * earthR * 0.24;
  ctx.beginPath();
  ctx.arc(gsX, gsY, 2.4, 0, TWO_PI);
  ctx.fillStyle = pal.emerald;
  ctx.fill();

  // 3. Orbital ellipse (logarithmic altitude mapping so ISS..GEO all sit cleanly inside well)
  const normAlt = (Math.log(gps.a / GPS_CONSTANTS.R_EARTH) / Math.log(42500 / 6378));
  const orbU = clamp(0.30 + normAlt * 0.66, 0.30, 0.96);
  const orbRx = orbU * maxRx;
  const orbRy = orbU * maxRy;
  // Gently exaggerate visual eccentricity so e=0.01..0.06 is perceptually clear while keeping Earth at focus
  const visE = clamp(gps.e * 4.2, 0, 0.30);
  const orbA = orbRx;
  const orbB = orbRy * Math.sqrt(1 - visE * visE);
  const focusShiftX = orbA * visE; // Earth at right focus, perigee on right, apogee on left
  const orbCenterX = cx - focusShiftX;
  const orbBaseY = wellTopY + wellDepth * (0.2 / (orbU + 0.085) - 0.2 / 1.085) * 0.55;

  // Draw orbit ellipse
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(orbCenterX, orbBaseY, orbA, orbB, 0, 0, TWO_PI);
  ctx.strokeStyle = state.correctionOn ? pal.emerald : pal.amber;
  ctx.lineWidth = 1.6;
  ctx.setLineDash([5, 4]);
  ctx.stroke();
  ctx.restore();

  // Satellite position using true anomaly
  const nu = gps.trueAnomaly;
  const satX = orbCenterX + Math.cos(nu) * orbA;
  const satY = orbBaseY + Math.sin(nu) * orbB;

  // Radio timing signal line + animated wavefronts toward Earth
  const dxE = cx - satX;
  const dyE = earthY - satY;
  const distE = Math.hypot(dxE, dyE);
  if (distE > earthR + 4) {
    const sigAng = Math.atan2(dyE, dxE);
    ctx.save();
    ctx.strokeStyle = state.correctionOn
      ? (pal.isDark ? 'rgba(45, 212, 191, 0.45)' : 'rgba(15, 118, 110, 0.4)')
      : (pal.isDark ? 'rgba(251, 113, 133, 0.45)' : 'rgba(190, 18, 60, 0.38)');
    ctx.lineWidth = 1.1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(satX, satY);
    ctx.lineTo(cx, earthY);
    ctx.stroke();
    ctx.setLineDash([]);

    // 3 traveling wavefront arcs
    const waveColor = state.correctionOn ? pal.emerald : pal.crimson;
    for (let k = 0; k < 3; k++) {
      const frac = ((state.visualPhase * 0.55 + k / 3) % 1);
      const rWave = frac * (distE - earthR);
      if (rWave > 6) {
        ctx.strokeStyle = waveColor;
        ctx.globalAlpha = (1 - frac) * 0.65;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(satX, satY, rWave, sigAng - 0.28, sigAng + 0.28);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // Satellite spacecraft icon (gold/indigo bus + solar panels)
  ctx.save();
  ctx.translate(satX, satY);
  const satTilt = Math.atan2(dyE, dxE) + Math.PI * 0.5;
  ctx.rotate(satTilt);
  // Solar panels
  ctx.fillStyle = pal.cyan;
  ctx.fillRect(-11, -2.2, 7.5, 4.4);
  ctx.fillRect(3.5, -2.2, 7.5, 4.4);
  // Core body
  ctx.fillStyle = state.correctionOn ? pal.emerald : pal.amber;
  ctx.strokeStyle = pal.bg;
  ctx.lineWidth = 1.2;
  ctx.fillRect(-3.4, -3.4, 6.8, 6.8);
  ctx.strokeRect(-3.4, -3.4, 6.8, 6.8);
  ctx.restore();

  // Perigee / Apogee markers when eccentricity is noticeable and not tiny
  if (!compact && gps.e >= 0.015) {
    const periX = orbCenterX + orbA;
    const apoX = orbCenterX - orbA;
    ctx.font = `600 9px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink3;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('近地点', clamp(periX, x0 + 24, x0 + w - 24), orbBaseY + 6);
    ctx.fillText('远地点', clamp(apoX, x0 + 24, x0 + w - 24), orbBaseY + 6);
  }

  // 4. Dual Atomic Clock Readouts (bottom corners, completely clear of well & Earth)
  const clockR = compact ? 10 : 12.5;
  const clockY = y0 + h - (compact ? 17 : 22);
  const groundAngle = state.visualPhase * 1.1;
  // Visually exaggerate tick rate difference (still faithful to sign & relative magnitude!)
  const rateFactor = state.correctionOn ? 1.0 : 1.0 + clamp(gps.netUsPerDay / 55, -0.45, 0.45);
  const satAngle = state.visualPhase * 1.1 * rateFactor;

  const satBadgeText = state.correctionOn
    ? '已校正 ≈ 0'
    : `${formatSigned(gps.netUsPerDay, 1)} μs/d`;
  const satColor = state.correctionOn
    ? pal.emerald
    : gps.netUsPerDay > 0.5
      ? pal.cyan
      : gps.netUsPerDay < -0.5
        ? pal.amber
        : pal.emerald;

  drawMiniClock(
    ctx,
    x0 + 10 + clockR,
    clockY,
    clockR,
    groundAngle,
    compact ? '地面钟' : '地面原子钟',
    '基准 0.0 μs/d',
    pal.accent,
    pal,
    compact
  );

  const rightClockX = Math.max(x0 + w * 0.52 + clockR, x0 + w - (compact ? 104 : 124));
  drawMiniClock(
    ctx,
    rightClockX,
    clockY,
    clockR,
    satAngle,
    compact ? '星载钟' : '星载原子钟',
    satBadgeText,
    satColor,
    pal,
    compact
  );

  ctx.restore();
}

function drawDriftAndBreakdownPanel(ctx, x0, y0, w, h, pal, state, gps, stackedCompact) {
  const compact = w < 250 || stackedCompact;
  const showBars = !stackedCompact && h >= 210;
  const chartH = showBars ? Math.round(h * 0.67) : h;
  const barY0 = y0 + chartH;
  const barH = h - chartH;

  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, y0, w, h);
  ctx.clip();

  // --- Upper: 0-24h Cumulative Positioning Drift Chart ---
  const padL = compact ? 36 : 42;
  const padR = 12;
  const padT = compact ? 24 : 30;
  const padB = compact ? 20 : 24;
  const plotX = x0 + padL;
  const plotY = y0 + padT;
  const plotW = Math.max(60, w - padL - padR);
  const plotH = Math.max(46, chartH - padT - padB);

  // Title & clean non-overlapping legend strictly above plot area
  ctx.font = `700 ${compact ? 10 : 11}px ${FONT_SANS}`;
  ctx.fillStyle = pal.ink2;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(compact ? '24h 定位漂移 (km)' : '0–24h 累计定位误差 (km)', x0 + 10, y0 + 7);

  // Legend top-right
  const legY = y0 + (compact ? 11 : 12);
  ctx.font = `600 ${compact ? 9 : 9.5}px ${FONT_SANS}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'right';
  const corrLabel = '已校正';
  const uncorrLabel = '未校正';
  const rx = x0 + w - 10;
  ctx.fillStyle = pal.emerald;
  ctx.fillText(corrLabel, rx, legY);
  const corrW = ctx.measureText(corrLabel).width;
  ctx.fillStyle = pal.emerald;
  ctx.fillRect(rx - corrW - 12, legY - 1.5, 9, 3);

  const uncorrRx = rx - corrW - 18;
  ctx.fillStyle = pal.crimson;
  ctx.fillText(uncorrLabel, uncorrRx, legY);
  const uncorrW = ctx.measureText(uncorrLabel).width;
  ctx.fillStyle = pal.crimson;
  ctx.fillRect(uncorrRx - uncorrW - 12, legY - 1.5, 9, 3);

  // Sample 0..24h curves
  const N = 96;
  const uncorrPts = new Array(N + 1);
  const corrPts = new Array(N + 1);
  let rawMaxKm = 0.05;
  for (let i = 0; i <= N; i++) {
    const tSec = (i / N) * GPS_CONSTANTS.SECONDS_PER_DAY;
    const sample = computeSchwarzschildGps(state.hKm, state.e, tSec);
    uncorrPts[i] = sample.uncorrRangeKm;
    corrPts[i] = sample.corrRangeKm;
    if (sample.uncorrRangeKm > rawMaxKm) rawMaxKm = sample.uncorrRangeKm;
    if (sample.corrRangeKm > rawMaxKm) rawMaxKm = sample.corrRangeKm;
  }
  const yMax = niceAxisMax(Math.max(rawMaxKm * 1.12, 0.5));

  const mapX = (hr) => plotX + (hr / 24) * plotW;
  const mapY = (km) => plotY + plotH - clamp(km / yMax, 0, 1) * plotH;

  // Gridlines & Y ticks
  const yTicks = compact ? 2 : 3;
  ctx.font = `500 ${compact ? 8.5 : 9.5}px ${FONT_MONO}`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (let i = 0; i <= yTicks; i++) {
    const frac = i / yTicks;
    const val = frac * yMax;
    const yy = plotY + plotH - frac * plotH;
    ctx.strokeStyle = i === 0 ? pal.axis : pal.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(plotX, yy);
    ctx.lineTo(plotX + plotW, yy);
    ctx.stroke();

    ctx.fillStyle = pal.ink3;
    const txt = val >= 10 ? val.toFixed(0) : val.toFixed(1);
    ctx.fillText(txt, plotX - 5, yy);
  }

  // X axis ticks (0h..24h)
  const xTickHours = compact ? [0, 12, 24] : [0, 6, 12, 18, 24];
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  for (const hr of xTickHours) {
    const xx = mapX(hr);
    ctx.strokeStyle = hr === 0 ? pal.axis : pal.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(xx, plotY);
    ctx.lineTo(xx, plotY + plotH);
    ctx.stroke();
    ctx.fillStyle = pal.ink3;
    ctx.fillText(`${hr}h`, xx, plotY + plotH + 4);
  }

  // Uncorrected drift curve (crimson/amber)
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i <= N; i++) {
    const xx = plotX + (i / N) * plotW;
    const yy = mapY(uncorrPts[i]);
    if (i === 0) ctx.moveTo(xx, yy);
    else ctx.lineTo(xx, yy);
  }
  if (!state.correctionOn) {
    // Soft fill under active uncorrected curve
    ctx.save();
    ctx.lineTo(plotX + plotW, plotY + plotH);
    ctx.lineTo(plotX, plotY + plotH);
    ctx.closePath();
    ctx.fillStyle = pal.crimsonSoft;
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = pal.crimson;
    ctx.lineWidth = 2.2;
    ctx.stroke();
  } else {
    ctx.strokeStyle = pal.crimson;
    ctx.globalAlpha = 0.42;
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 3]);
    ctx.stroke();
  }
  ctx.restore();

  // Corrected curve (emerald, hugging 0 baseline)
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i <= N; i++) {
    const xx = plotX + (i / N) * plotW;
    const yy = mapY(corrPts[i]);
    if (i === 0) ctx.moveTo(xx, yy);
    else ctx.lineTo(xx, yy);
  }
  ctx.strokeStyle = pal.emerald;
  ctx.lineWidth = state.correctionOn ? 2.4 : 1.3;
  ctx.globalAlpha = state.correctionOn ? 1.0 : 0.55;
  ctx.stroke();
  ctx.restore();

  // Live synchronized time marker
  const curHr = (gps.t / 3600) % 24;
  const activeKm = state.correctionOn ? gps.corrRangeKm : gps.uncorrRangeKm;
  const curX = mapX(curHr);
  const curY = mapY(activeKm);
  ctx.save();
  ctx.strokeStyle = pal.axis;
  ctx.setLineDash([2, 2]);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(curX, plotY);
  ctx.lineTo(curX, plotY + plotH);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.beginPath();
  ctx.arc(curX, curY, 4.2, 0, TWO_PI);
  ctx.fillStyle = state.correctionOn ? pal.emerald : pal.crimson;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = pal.bg;
  ctx.stroke();
  ctx.restore();

  // End-of-day callout badge at 24h (only when enough room & never overlapping legend)
  const endKm = state.correctionOn ? gps.eccAmpMeters / 1000 : gps.dayDriftKm;
  const endTag = state.correctionOn
    ? `残余 ±${gps.eccAmpMeters.toFixed(1)}m`
    : `${endKm.toFixed(2)} km`;
  ctx.font = `700 ${compact ? 9 : 10}px ${FONT_MONO}`;
  const tagW = ctx.measureText(endTag).width + 10;
  const tagH = 16;
  const tagX = plotX + plotW - tagW - 4;
  const rawTagY = mapY(endKm) - tagH - 5;
  const tagY = clamp(rawTagY, plotY + 2, plotY + plotH - tagH - 2);
  drawRoundedRect(ctx, tagX, tagY, tagW, tagH, 5);
  ctx.fillStyle = pal.bg;
  ctx.globalAlpha = 0.9;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = state.correctionOn ? pal.emerald : pal.crimson;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = state.correctionOn ? pal.emerald : pal.crimson;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(endTag, tagX + tagW * 0.5, tagY + tagH * 0.5 + 0.5);

  // --- Lower: GR vs SR Decomposition Bars (desktop / wide) ---
  if (showBars) {
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x0 + 10, barY0 + 1);
    ctx.lineTo(x0 + w - 10, barY0 + 1);
    ctx.stroke();

    ctx.font = `700 10px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink2;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('相对论频偏分解 (μs/天)', x0 + 10, barY0 + 6);

    const rows = [
      { label: 'GR 引力', val: gps.grUsPerDay, color: pal.cyan },
      { label: 'SR 速度', val: gps.srUsPerDay, color: pal.amber },
      {
        label: '净钟漂',
        val: gps.netUsPerDay,
        color: Math.abs(gps.netUsPerDay) < 0.8 ? pal.emerald : gps.netUsPerDay > 0 ? pal.accent : pal.crimson,
      },
    ];

    const maxBarAbs = 56; // covers GEO (+51) to ISS SR (-28) cleanly on unified scale
    const lblW = 48;
    const valW = 54;
    const trackX = x0 + 10 + lblW;
    const trackW = Math.max(50, w - 20 - lblW - valW);
    const zeroX = trackX + trackW * 0.42; // slightly left of center since GR reaches +51 and SR reaches -28
    const posSpan = trackX + trackW - zeroX;
    const negSpan = zeroX - trackX;
    const rowTop = barY0 + 24;
    const rowStep = Math.min(20, (barH - 28) / 3);

    // Zero reference line
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(zeroX, rowTop - 2);
    ctx.lineTo(zeroX, rowTop + rowStep * 3 - 4);
    ctx.stroke();

    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const cy = rowTop + i * rowStep + rowStep * 0.42;
      const barThickness = 7;

      // Label
      ctx.font = `600 9.5px ${FONT_SANS}`;
      ctx.fillStyle = pal.ink2;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(r.label, x0 + 10, cy);

      // Track bg
      drawRoundedRect(ctx, trackX, cy - barThickness * 0.5, trackW, barThickness, 3.5);
      ctx.fillStyle = pal.grid;
      ctx.fill();

      // Signed fill bar
      const frac = clamp(r.val / maxBarAbs, -1, 1);
      const bx = frac >= 0 ? zeroX : zeroX + frac * negSpan * 1.4;
      const bw = frac >= 0 ? frac * posSpan : -frac * negSpan * 1.4;
      const clampedX = clamp(bx, trackX, trackX + trackW);
      const clampedW = clamp(bx + bw, trackX, trackX + trackW) - clampedX;
      if (clampedW > 0.8) {
        drawRoundedRect(ctx, clampedX, cy - barThickness * 0.5, clampedW, barThickness, 3.5);
        ctx.fillStyle = r.color;
        ctx.fill();
      }

      // Numeric value
      ctx.font = `700 9.5px ${FONT_MONO}`;
      ctx.fillStyle = r.color;
      ctx.textAlign = 'right';
      ctx.fillText(formatSigned(r.val, 1), x0 + w - 10, cy);
    }
  }

  ctx.restore();
}

function drawModeGps(ctx, width, height, pal, state, gps) {
  ctx.fillStyle = pal.bg;
  ctx.fillRect(0, 0, width, height);

  if (width >= 500) {
    const leftW = Math.round(width * 0.55);
    const rightW = width - leftW;
    drawPotentialWellPanel(ctx, 0, 0, leftW, height, pal, state, gps);

    // Subtle vertical divider
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(leftW + 0.5, 8);
    ctx.lineTo(leftW + 0.5, height - 8);
    ctx.stroke();

    drawDriftAndBreakdownPanel(ctx, leftW, 0, rightW, height, pal, state, gps, false);
  } else {
    // Stacked responsive layout for mobile (~320px)
    const topH = Math.round(height * 0.53);
    const botH = height - topH;
    drawPotentialWellPanel(ctx, 0, 0, width, topH, pal, state, gps);

    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(8, topH + 0.5);
    ctx.lineTo(width - 8, topH + 0.5);
    ctx.stroke();

    drawDriftAndBreakdownPanel(ctx, 0, topH, width, botH, pal, state, gps, true);
  }
}

// ============================================================================
// Mode B Renderer: Riemannian Curvature, Parallel Transport & Holonomy
// ============================================================================

function projectSpherePoint(p3, yaw, pitch, cx, cy, R) {
  // Rotate around Z by yaw, then tilt by pitch (elevation above equatorial +x axis)
  const cyaw = Math.cos(yaw);
  const syaw = Math.sin(yaw);
  const x1 = p3[0] * cyaw - p3[1] * syaw;
  const y1 = p3[0] * syaw + p3[1] * cyaw;
  const z1 = p3[2];

  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  // Camera looks from (+cos(pitch), 0, +sin(pitch)) toward origin
  const depth = x1 * cp + z1 * sp;
  const up = -x1 * sp + z1 * cp;

  return {
    x: cx + y1 * R,
    y: cy - up * R,
    depth,
  };
}

function drawSphereManifold(ctx, x0, y0, w, h, pal, state, geom, sample) {
  const compact = w < 240;
  const cx = x0 + w * 0.5;
  const cy = y0 + h * 0.54;
  const R = Math.min(w * 0.42, h * 0.39);
  const yaw = state.sphereYaw;
  const pitch = state.spherePitch;

  const proj = (p3) => projectSpherePoint(p3, yaw, pitch, cx, cy, R);

  // Sphere shaded disc
  const sphGrad = ctx.createRadialGradient(cx - R * 0.3, cy - R * 0.32, R * 0.1, cx, cy, R);
  if (pal.isDark) {
    sphGrad.addColorStop(0, 'rgba(129, 140, 248, 0.17)');
    sphGrad.addColorStop(0.75, 'rgba(30, 41, 59, 0.38)');
    sphGrad.addColorStop(1, 'rgba(15, 23, 42, 0.65)');
  } else {
    sphGrad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    sphGrad.addColorStop(0.7, 'rgba(238, 242, 255, 0.72)');
    sphGrad.addColorStop(1, 'rgba(199, 210, 254, 0.48)');
  }
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, TWO_PI);
  ctx.fillStyle = sphGrad;
  ctx.fill();
  ctx.strokeStyle = pal.axis;
  ctx.lineWidth = 1.25;
  ctx.stroke();

  // Faint latitude & longitude graticule (front hemisphere only)
  ctx.save();
  ctx.strokeStyle = pal.grid;
  ctx.lineWidth = 0.9;
  const lats = [-Math.PI / 3, -Math.PI / 6, 0, Math.PI / 6, Math.PI / 3];
  for (const lat of lats) {
    const theta = Math.PI * 0.5 - lat;
    let penDown = false;
    ctx.beginPath();
    for (let i = 0; i <= 72; i++) {
      const phi = (i / 72) * TWO_PI;
      const p = proj([Math.sin(theta) * Math.cos(phi), Math.sin(theta) * Math.sin(phi), Math.cos(theta)]);
      if (p.depth >= -0.02) {
        if (!penDown) {
          ctx.moveTo(p.x, p.y);
          penDown = true;
        } else {
          ctx.lineTo(p.x, p.y);
        }
      } else {
        penDown = false;
      }
    }
    ctx.stroke();
  }
  for (let m = 0; m < 8; m++) {
    const phi = (m / 8) * Math.PI;
    let penDown = false;
    ctx.beginPath();
    for (let i = 0; i <= 64; i++) {
      const theta = (i / 64) * TWO_PI;
      const p = proj([Math.sin(theta) * Math.cos(phi), Math.sin(theta) * Math.sin(phi), Math.cos(theta)]);
      if (p.depth >= -0.02) {
        if (!penDown) {
          ctx.moveTo(p.x, p.y);
          penDown = true;
        } else {
          ctx.lineTo(p.x, p.y);
        }
      } else {
        penDown = false;
      }
    }
    ctx.stroke();
  }
  ctx.restore();

  // Exact geodesic triangle A -> B -> C -> A
  const phi1 = -geom.deltaPhi * 0.5;
  const phi2 = geom.deltaPhi * 0.5;
  const polyPts = [];
  const segSteps = 28;

  // Edge 1: A -> B (meridian phi1)
  for (let i = 0; i <= segSteps; i++) {
    const th = (i / segSteps) * Math.PI * 0.5;
    polyPts.push(proj([Math.sin(th) * Math.cos(phi1), Math.sin(th) * Math.sin(phi1), Math.cos(th)]));
  }
  // Edge 2: B -> C (equator)
  for (let i = 1; i <= segSteps; i++) {
    const ph = phi1 + (i / segSteps) * geom.deltaPhi;
    polyPts.push(proj([Math.cos(ph), Math.sin(ph), 0]));
  }
  // Edge 3: C -> A (meridian phi2)
  for (let i = 1; i <= segSteps; i++) {
    const th = (1 - i / segSteps) * Math.PI * 0.5;
    polyPts.push(proj([Math.sin(th) * Math.cos(phi2), Math.sin(th) * Math.sin(phi2), Math.cos(th)]));
  }

  // Translucent shaded spherical triangle
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < polyPts.length; i++) {
    if (i === 0) ctx.moveTo(polyPts[i].x, polyPts[i].y);
    else ctx.lineTo(polyPts[i].x, polyPts[i].y);
  }
  ctx.closePath();
  ctx.fillStyle = pal.accentSoft;
  ctx.fill();
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = 2.0;
  ctx.stroke();
  ctx.restore();

  // Subtle ghost transported arrows along already-traversed path
  const vecScale = Math.max(0.32, Math.min(0.42, 36 / Math.max(40, R)));
  const ghostCount = 6;
  for (let g = 1; g <= ghostCount; g++) {
    const sg = (g / (ghostCount + 1)) * 3;
    if (sg < sample.s - 0.12) {
      const gs = sampleHolonomyTransport(geom, sg);
      const p0 = proj(gs.pos3);
      const p1 = proj([
        gs.pos3[0] + gs.vec3[0] * vecScale * 0.72,
        gs.pos3[1] + gs.vec3[1] * vecScale * 0.72,
        gs.pos3[2] + gs.vec3[2] * vecScale * 0.72,
      ]);
      if (p0.depth > -0.15) {
        ctx.save();
        ctx.globalAlpha = 0.28;
        drawArrow(ctx, p0.x, p0.y, p1.x, p1.y, { color: pal.crimson, width: 1.5, headLen: 5.5 });
        ctx.restore();
      }
    }
  }

  // Vertex markers A (North Pole), B, C
  const pA = proj([0, 0, 1]);
  const pB = proj([Math.cos(phi1), Math.sin(phi1), 0]);
  const pC = proj([Math.cos(phi2), Math.sin(phi2), 0]);

  const drawVertex = (pt, lbl, ox, oy) => {
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 3.2, 0, TWO_PI);
    ctx.fillStyle = pal.accent;
    ctx.fill();
    ctx.font = `700 ${compact ? 9.5 : 10.5}px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(lbl, pt.x + ox, pt.y + oy);
  };
  drawVertex(pA, compact ? 'A' : 'A (极点)', 0, -11);
  drawVertex(pB, 'B', -11, 9);
  drawVertex(pC, 'C', 11, 9);

  // Dashed initial vector V0 pinned at North Pole A
  const pAStartTip = proj([
    sample.startVec3[0] * vecScale,
    sample.startVec3[1] * vecScale,
    1 + sample.startVec3[2] * vecScale,
  ]);
  drawArrow(ctx, pA.x, pA.y, pAStartTip.x, pAStartTip.y, {
    color: pal.ink2,
    width: 1.8,
    headLen: 6.5,
    dashed: true,
  });

  // Holonomy wedge directly at A when loop nears completion
  if (sample.s > 2.75) {
    const wedgeAlpha = clamp((sample.s - 2.75) / 0.25, 0, 1);
    ctx.save();
    ctx.globalAlpha = wedgeAlpha * 0.32;
    ctx.beginPath();
    ctx.moveTo(pA.x, pA.y);
    const wSteps = 18;
    for (let i = 0; i <= wSteps; i++) {
      const ph = phi1 + (i / wSteps) * geom.deltaPhi;
      const wp = proj([Math.cos(ph) * vecScale * 0.65, Math.sin(ph) * vecScale * 0.65, 1]);
      ctx.lineTo(wp.x, wp.y);
    }
    ctx.closePath();
    ctx.fillStyle = pal.crimson;
    ctx.fill();
    ctx.restore();
  }

  // Active parallel-transported vector V(s)
  const pCur = proj(sample.pos3);
  const pCurTip = proj([
    sample.pos3[0] + sample.vec3[0] * vecScale,
    sample.pos3[1] + sample.vec3[1] * vecScale,
    sample.pos3[2] + sample.vec3[2] * vecScale,
  ]);
  drawArrow(ctx, pCur.x, pCur.y, pCurTip.x, pCurTip.y, {
    color: pal.crimson,
    width: 2.5,
    headLen: 8,
  });
  ctx.beginPath();
  ctx.arc(pCur.x, pCur.y, 3.6, 0, TWO_PI);
  ctx.fillStyle = pal.crimson;
  ctx.fill();
  ctx.strokeStyle = pal.bg;
  ctx.lineWidth = 1.2;
  ctx.stroke();
}

function drawFlatManifold(ctx, x0, y0, w, h, pal, geom, sample) {
  const compact = w < 240;
  const cx = x0 + w * 0.5;
  const cy = y0 + h * 0.55;
  const scale = Math.min(w * 0.42, h * 0.39);
  const toScr = (pt) => [cx + pt[0] * scale, cy - pt[1] * scale];

  // Clean Euclidean grid
  ctx.save();
  const gridR = scale * 1.06;
  ctx.beginPath();
  drawRoundedRect(ctx, cx - gridR, cy - gridR * 0.88, gridR * 2, gridR * 1.76, 10);
  ctx.clip();

  const step = Math.max(16, Math.round(scale / 4));
  ctx.strokeStyle = pal.grid;
  ctx.lineWidth = 1;
  for (let gx = cx % step; gx < x0 + w; gx += step) {
    ctx.beginPath();
    ctx.moveTo(gx, y0);
    ctx.lineTo(gx, y0 + h);
    ctx.stroke();
  }
  for (let gy = cy % step; gy < y0 + h; gy += step) {
    ctx.beginPath();
    ctx.moveTo(x0, gy);
    ctx.lineTo(x0 + w, gy);
    ctx.stroke();
  }
  ctx.restore();

  // Equilateral geodesic triangle
  const pts = sample.verts.map(toScr);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  ctx.lineTo(pts[1][0], pts[1][1]);
  ctx.lineTo(pts[2][0], pts[2][1]);
  ctx.closePath();
  ctx.fillStyle = pal.emeraldSoft;
  ctx.fill();
  ctx.strokeStyle = pal.emerald;
  ctx.lineWidth = 2.0;
  ctx.stroke();
  ctx.restore();

  // Ghost arrows
  const vecLen = Math.min(34, scale * 0.42);
  for (let g = 1; g <= 6; g++) {
    const sg = (g / 7) * 3;
    if (sg < sample.s - 0.12) {
      const gs = sampleHolonomyTransport(geom, sg);
      const [gx, gy] = toScr(gs.pos2);
      ctx.save();
      ctx.globalAlpha = 0.28;
      drawArrow(
        ctx,
        gx,
        gy,
        gx + Math.cos(gs.vecDir) * vecLen * 0.72,
        gy - Math.sin(gs.vecDir) * vecLen * 0.72,
        { color: pal.crimson, width: 1.5, headLen: 5.5 }
      );
      ctx.restore();
    }
  }

  // Vertices
  const labels = ['A', 'B', 'C'];
  const offsets = [
    [0, -12],
    [-12, 9],
    [12, 9],
  ];
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(pts[i][0], pts[i][1], 3.2, 0, TWO_PI);
    ctx.fillStyle = pal.emerald;
    ctx.fill();
    ctx.font = `700 ${compact ? 9.5 : 10.5}px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(labels[i], pts[i][0] + offsets[i][0], pts[i][1] + offsets[i][1]);
  }

  // Initial dashed V0 at A
  drawArrow(
    ctx,
    pts[0][0],
    pts[0][1],
    pts[0][0] + Math.cos(sample.startDir) * vecLen,
    pts[0][1] - Math.sin(sample.startDir) * vecLen,
    { color: pal.ink2, width: 1.8, headLen: 6.5, dashed: true }
  );

  // Active crimson V(s)
  const [px, py] = toScr(sample.pos2);
  drawArrow(
    ctx,
    px,
    py,
    px + Math.cos(sample.vecDir) * vecLen,
    py - Math.sin(sample.vecDir) * vecLen,
    { color: pal.crimson, width: 2.5, headLen: 8 }
  );
  ctx.beginPath();
  ctx.arc(px, py, 3.6, 0, TWO_PI);
  ctx.fillStyle = pal.crimson;
  ctx.fill();
  ctx.strokeStyle = pal.bg;
  ctx.lineWidth = 1.2;
  ctx.stroke();
}

function drawHyperbolicManifold(ctx, x0, y0, w, h, pal, geom, sample) {
  const compact = w < 240;
  const cx = x0 + w * 0.5;
  const cy = y0 + h * 0.54;
  const diskR = Math.min(w * 0.42, h * 0.39);
  // Keep small-|K| triangles clearly legible while preserving exact conformal angles
  const viewZoom = geom.diskR < 0.28 ? clamp(0.28 / Math.max(geom.diskR, 0.08), 1, 2.1) : 1;
  const R = diskR * viewZoom;
  const toScr = (pt) => [cx + pt[0] * R, cy - pt[1] * R];

  // Poincaré disk background & boundary |z| = 1
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, diskR, 0, TWO_PI);
  ctx.fillStyle = pal.isDark ? 'rgba(15, 23, 42, 0.58)' : 'rgba(248, 250, 252, 0.92)';
  ctx.fill();
  ctx.strokeStyle = pal.axis;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.clip();

  // Concentric hyperbolic distance rings + radial geodesics inside disk
  ctx.strokeStyle = pal.grid;
  ctx.lineWidth = 0.9;
  for (const rFrac of [0.3, 0.56, 0.78, 0.92]) {
    ctx.beginPath();
    ctx.arc(cx, cy, rFrac * R, 0, TWO_PI);
    ctx.stroke();
  }
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 6;
    ctx.beginPath();
    ctx.moveTo(cx - Math.cos(a) * R, cy - Math.sin(a) * R);
    ctx.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
    ctx.stroke();
  }

  // Orthogonal-arc geodesic triangle fill & border
  ctx.beginPath();
  const segSteps = 32;
  let first = true;
  for (let k = 0; k < 3; k++) {
    const e = geom.edges[k];
    for (let i = 0; i <= segSteps; i++) {
      if (k > 0 && i === 0) continue;
      const a = e.a0 + (i / segSteps) * e.dAlpha;
      const sx = cx + (e.cx + e.R * Math.cos(a)) * R;
      const sy = cy - (e.cy + e.R * Math.sin(a)) * R;
      if (first) {
        ctx.moveTo(sx, sy);
        first = false;
      } else {
        ctx.lineTo(sx, sy);
      }
    }
  }
  ctx.closePath();
  ctx.fillStyle = pal.amberSoft;
  ctx.fill();
  ctx.strokeStyle = pal.amber;
  ctx.lineWidth = 2.0;
  ctx.stroke();

  // Subtle ghost arrows along traversed hyperbolic geodesics
  const vecLen = Math.min(32, diskR * 0.42);
  for (let g = 1; g <= 6; g++) {
    const sg = (g / 7) * 3;
    if (sg < sample.s - 0.12) {
      const gs = sampleHolonomyTransport(geom, sg);
      const [gx, gy] = toScr(gs.pos2);
      ctx.save();
      ctx.globalAlpha = 0.28;
      drawArrow(
        ctx,
        gx,
        gy,
        gx + Math.cos(gs.vecDir) * vecLen * 0.72,
        gy - Math.sin(gs.vecDir) * vecLen * 0.72,
        { color: pal.crimson, width: 1.5, headLen: 5.5 }
      );
      ctx.restore();
    }
  }

  // Holonomy wedge at A when loop nears completion
  const pA = toScr([geom.vertices[0].x, geom.vertices[0].y]);
  if (sample.s > 2.75) {
    const wedgeAlpha = clamp((sample.s - 2.75) / 0.25, 0, 1);
    ctx.save();
    ctx.globalAlpha = wedgeAlpha * 0.30;
    ctx.beginPath();
    ctx.moveTo(pA[0], pA[1]);
    // Note canvas y is flipped so screen angle = -mathAngle
    ctx.arc(pA[0], pA[1], vecLen * 0.65, -sample.startDir, -sample.endDir, false);
    ctx.closePath();
    ctx.fillStyle = pal.crimson;
    ctx.fill();
    ctx.restore();
  }

  // Vertices
  const labels = ['A', 'B', 'C'];
  const offsets = [
    [0, -11],
    [-11, 9],
    [11, 9],
  ];
  for (let i = 0; i < 3; i++) {
    const pt = toScr([geom.vertices[i].x, geom.vertices[i].y]);
    ctx.beginPath();
    ctx.arc(pt[0], pt[1], 3.2, 0, TWO_PI);
    ctx.fillStyle = pal.amber;
    ctx.fill();
    ctx.font = `700 ${compact ? 9.5 : 10.5}px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(labels[i], pt[0] + offsets[i][0], pt[1] + offsets[i][1]);
  }

  // Initial dashed V0 at A
  drawArrow(
    ctx,
    pA[0],
    pA[1],
    pA[0] + Math.cos(sample.startDir) * vecLen,
    pA[1] - Math.sin(sample.startDir) * vecLen,
    { color: pal.ink2, width: 1.8, headLen: 6.5, dashed: true }
  );

  // Active parallel-transported vector V(s)
  const [px, py] = toScr(sample.pos2);
  drawArrow(
    ctx,
    px,
    py,
    px + Math.cos(sample.vecDir) * vecLen,
    py - Math.sin(sample.vecDir) * vecLen,
    { color: pal.crimson, width: 2.5, headLen: 8 }
  );
  ctx.beginPath();
  ctx.arc(px, py, 3.6, 0, TWO_PI);
  ctx.fillStyle = pal.crimson;
  ctx.fill();
  ctx.strokeStyle = pal.bg;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.restore();

  // Small Poincaré boundary label
  if (!compact) {
    ctx.font = `500 9px ${FONT_MONO}`;
    ctx.fillStyle = pal.ink3;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(viewZoom > 1.05 ? `∂𝔻 (放大 ${viewZoom.toFixed(1)}×)` : '庞加莱边界 |z| = 1', cx, cy + diskR + 3);
  }
}

function drawHolonomyCompassAndBar(ctx, x0, y0, w, h, pal, geom, sample) {
  const compact = w < 185;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, y0, w, h);
  ctx.clip();

  // --- Upper: Tangent Space Holonomy Compass ---
  const compH = Math.round(h * 0.60);
  const compCx = x0 + w * 0.5;
  const compCy = y0 + 24 + (compH - 34) * 0.52;
  const compR = Math.max(24, Math.min(w * 0.34, (compH - 42) * 0.48));

  ctx.font = `700 ${compact ? 9.5 : 11}px ${FONT_SANS}`;
  ctx.fillStyle = pal.ink2;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(compact ? '切空间和乐角' : '切空间 TₐM 和乐角罗盘', x0 + 8, y0 + 7);

  // Compass dial
  ctx.beginPath();
  ctx.arc(compCx, compCy, compR, 0, TWO_PI);
  ctx.fillStyle = pal.bgSubtle;
  ctx.fill();
  ctx.strokeStyle = pal.axis;
  ctx.lineWidth = 1.1;
  ctx.stroke();

  // Cardinal crosshairs & degree ticks
  ctx.strokeStyle = pal.grid;
  ctx.lineWidth = 0.9;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(compCx + Math.cos(a) * (compR - 5), compCy + Math.sin(a) * (compR - 5));
    ctx.lineTo(compCx + Math.cos(a) * compR, compCy + Math.sin(a) * compR);
    ctx.stroke();
  }

  // Reference initial direction pointing straight up (+pi/2 in math, -pi/2 in canvas)
  const baseMathAng = Math.PI * 0.5;
  const curRot = sample.accruedHolonomy; // positive = CCW (K>0), negative = CW (K<0)
  const curMathAng = baseMathAng + curRot;
  const finalMathAng = baseMathAng + geom.holonomyRad;

  // Shaded wedge between V0 and V(s)
  if (Math.abs(curRot) > 0.008) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(compCx, compCy);
    // In canvas coordinates, math angle +theta corresponds to canvas angle -theta
    // Positive curRot (CCW in math) goes from -baseMathAng counter-clockwise (anticlockwise=true) to -curMathAng
    ctx.arc(compCx, compCy, compR * 0.72, -baseMathAng, -curMathAng, curRot > 0);
    ctx.closePath();
    ctx.fillStyle = geom.K > 0 ? pal.accentSoft : pal.amberSoft;
    ctx.fill();
    ctx.strokeStyle = geom.K > 0 ? pal.accent : pal.amber;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(compCx, compCy, compR * 0.72, -baseMathAng, -curMathAng, curRot > 0);
    ctx.stroke();
    ctx.restore();
  }

  // Ghost target final vector if still mid-transport
  if (sample.s < 2.98 && Math.abs(geom.holonomyRad) > 0.01) {
    ctx.save();
    ctx.globalAlpha = 0.25;
    drawArrow(
      ctx,
      compCx,
      compCy,
      compCx + Math.cos(finalMathAng) * (compR * 0.88),
      compCy - Math.sin(finalMathAng) * (compR * 0.88),
      { color: pal.crimson, width: 1.4, headLen: 5.5 }
    );
    ctx.restore();
  }

  // Initial dashed vector V0
  drawArrow(
    ctx,
    compCx,
    compCy,
    compCx + Math.cos(baseMathAng) * (compR * 0.90),
    compCy - Math.sin(baseMathAng) * (compR * 0.90),
    { color: pal.ink2, width: 1.8, headLen: 6.5, dashed: true }
  );

  // Active solid crimson vector V(s)
  drawArrow(
    ctx,
    compCx,
    compCy,
    compCx + Math.cos(curMathAng) * (compR * 0.90),
    compCy - Math.sin(curMathAng) * (compR * 0.90),
    { color: pal.crimson, width: 2.4, headLen: 7.5 }
  );

  // Center pivot
  ctx.beginPath();
  ctx.arc(compCx, compCy, 2.8, 0, TWO_PI);
  ctx.fillStyle = pal.crimson;
  ctx.fill();

  // Compass readout directly beneath dial
  const curDeg = curRot * RAD2DEG;
  const readoutText = compact
    ? `Δθ ${formatSigned(curDeg, 1)}°`
    : `Δθ = ${formatSigned(curDeg, 1)}° (${geom.K > 0 ? '逆时针' : geom.K < 0 ? '顺时针' : '零旋转'})`;
  ctx.font = `700 ${compact ? 9.5 : 10.5}px ${FONT_MONO}`;
  ctx.fillStyle = geom.K === 0 ? pal.emerald : pal.crimson;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(readoutText, compCx, compCy + compR + 6);

  // --- Lower: Gauss-Bonnet Interior Angle Sum Bar ---
  const barY0 = y0 + compH + 4;
  ctx.strokeStyle = pal.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x0 + 8, barY0);
  ctx.lineTo(x0 + w - 8, barY0);
  ctx.stroke();

  ctx.font = `700 ${compact ? 9.5 : 10.5}px ${FONT_SANS}`;
  ctx.fillStyle = pal.ink2;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(compact ? '内角和 vs 180°' : 'Gauss-Bonnet 内角和对照', x0 + 8, barY0 + 7);

  const trackX = x0 + 10;
  const trackW = Math.max(40, w - 20);
  const trackY = barY0 + (compact ? 25 : 28);
  const trackH = 12;
  const maxDeg = 360;
  const mapDegX = (deg) => trackX + clamp(deg / maxDeg, 0, 1) * trackW;

  // Track background
  drawRoundedRect(ctx, trackX, trackY, trackW, trackH, 6);
  ctx.fillStyle = pal.grid;
  ctx.fill();

  // Base 0..min(sum, 180) fill
  const sumDeg = geom.angleSumDeg;
  const x180 = mapDegX(180);
  const xSum = mapDegX(sumDeg);

  drawRoundedRect(ctx, trackX, trackY, Math.max(4, Math.min(xSum, x180) - trackX), trackH, 6);
  ctx.fillStyle = pal.emerald;
  ctx.globalAlpha = 0.72;
  ctx.fill();
  ctx.globalAlpha = 1;

  // Excess (> 180) or Deficit (< 180) highlight segment
  if (sumDeg > 180.2) {
    drawRoundedRect(ctx, x180, trackY, Math.max(3, xSum - x180), trackH, 4);
    ctx.fillStyle = pal.accent;
    ctx.fill();
  } else if (sumDeg < 179.8) {
    ctx.save();
    ctx.fillStyle = pal.amberSoft;
    ctx.fillRect(xSum, trackY + 1, Math.max(2, x180 - xSum), trackH - 2);
    ctx.strokeStyle = pal.amber;
    ctx.lineWidth = 1.2;
    ctx.setLineDash([3, 2]);
    ctx.strokeRect(xSum, trackY + 1, Math.max(2, x180 - xSum), trackH - 2);
    ctx.restore();
  }

  // 180° Euclidean reference line
  ctx.strokeStyle = pal.ink;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(x180, trackY - 3);
  ctx.lineTo(x180, trackY + trackH + 3);
  ctx.stroke();

  // Tick labels under bar
  ctx.font = `600 ${compact ? 8.5 : 9}px ${FONT_MONO}`;
  ctx.fillStyle = pal.ink3;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('0°', trackX, trackY + trackH + 4);
  ctx.textAlign = 'center';
  ctx.fillStyle = pal.ink2;
  ctx.fillText('180°', x180, trackY + trackH + 4);
  ctx.textAlign = 'right';
  ctx.fillStyle = pal.ink3;
  ctx.fillText('360°', trackX + trackW, trackY + trackH + 4);

  // Individual vertex angles readout
  const angY = trackY + trackH + (compact ? 19 : 22);
  ctx.font = `600 ${compact ? 8.5 : 10}px ${FONT_MONO}`;
  ctx.fillStyle = pal.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  const [aA, aB, aC] = geom.anglesDeg;
  const angSummary = compact
    ? `Σ=${sumDeg.toFixed(1)}°`
    : `∠A ${aA.toFixed(0)}° · ∠B ${aB.toFixed(0)}° · ∠C ${aC.toFixed(0)}°`;
  ctx.fillText(angSummary, x0 + w * 0.5, angY);

  if (!compact) {
    ctx.font = `700 10px ${FONT_MONO}`;
    ctx.fillStyle = geom.K > 0 ? pal.accent : geom.K < 0 ? pal.amber : pal.emerald;
    ctx.fillText(`Σ∠ᵢ = ${sumDeg.toFixed(1)}° = 180° ${formatSigned(geom.holonomyDeg, 1)}°`, x0 + w * 0.5, angY + 15);
  }

  ctx.restore();
}

function drawModeHolonomy(ctx, width, height, pal, state, geom, sample) {
  ctx.fillStyle = pal.bg;
  ctx.fillRect(0, 0, width, height);

  const leftFrac = width < 500 ? 0.58 : 0.56;
  const leftW = Math.round(width * leftFrac);
  const rightW = width - leftW;
  const compactLeft = leftW < 240;

  // Left manifold title
  ctx.save();
  ctx.font = `700 ${compactLeft ? 9.5 : 11}px ${FONT_SANS}`;
  ctx.fillStyle = pal.ink2;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  const leftTitle =
    geom.kind === 'sphere'
      ? compactLeft
        ? '球面 (K>0) 大圆三角形'
        : '球面空间 (K > 0) · 极点—赤道大圆三角形'
      : geom.kind === 'hyperbolic'
        ? compactLeft
          ? '双曲盘 (K<0) 测地三角形'
          : '双曲庞加莱圆盘 (K < 0) · 正交圆弧三角形'
        : compactLeft
          ? '欧氏平面 (K=0)'
          : '欧氏平面 (K = 0) · 平直测地三角形';
  ctx.fillText(leftTitle, 10, 7);

  // Subtle step badge at bottom-left of manifold panel
  const edgeNames = ['边 1: A→B', '边 2: B→C', '边 3: C→A'];
  const stepText = sample.s >= 2.99 ? '已闭合回归 A' : edgeNames[sample.edgeIdx];
  ctx.font = `600 ${compactLeft ? 9 : 9.5}px ${FONT_SANS}`;
  ctx.fillStyle = pal.crimson;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  ctx.fillText(stepText, 10, height - 6);
  ctx.restore();

  if (geom.kind === 'sphere') {
    drawSphereManifold(ctx, 0, 0, leftW, height, pal, state, geom, sample);
  } else if (geom.kind === 'hyperbolic') {
    drawHyperbolicManifold(ctx, 0, 0, leftW, height, pal, geom, sample);
  } else {
    drawFlatManifold(ctx, 0, 0, leftW, height, pal, geom, sample);
  }

  // Vertical divider
  ctx.strokeStyle = pal.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(leftW + 0.5, 8);
  ctx.lineTo(leftW + 0.5, height - 8);
  ctx.stroke();

  drawHolonomyCompassAndBar(ctx, leftW, 0, rightW, height, pal, geom, sample);
}

// ============================================================================
// Interactive Lab Mount & Lifecycle
// ============================================================================

export function mountRiemannGpsLab(containerEl) {
  const shell = createLabShell(containerEl, {
    title: '实时仿真 · 黎曼时空度规、GPS 相对论授时与曲率平行移动',
    badge: '微分几何 / 相对论导航',
    formula: FORMULA_GPS,
    hint: HINT_GPS,
    stageClass: 'af-sb-stage--lab',
    // Intentionally omit dragTip to avoid occluding axes or legends
  });

  // Insert dual-mode tab bar inside header
  const tabBar = document.createElement('div');
  tabBar.className = 'af-sb-tabs';
  tabBar.innerHTML = `
    <button type="button" class="af-sb-tab is-active" data-mode="gps">史瓦西度规 · GPS 相对论授时</button>
    <button type="button" class="af-sb-tab" data-mode="holonomy">黎曼曲率 · 测地线平行移动与和乐角</button>
  `;
  const badgeEl = shell.headEl.querySelector('.af-sb-badge');
  shell.headEl.insertBefore(tabBar, badgeEl);

  const state = {
    mode: 'gps',
    // Mode A (GPS)
    hKm: 20200,
    e: 0.01,
    correctionOn: false,
    playingGps: true,
    simTimeSec: 18000, // Start at ~5h for an immediately clear curve cursor
    visualPhase: 0,
    // Mode B (Holonomy)
    K: 1.0,
    alpha: 1.0,
    transportS: 3.0, // Show complete 90 deg holonomy immediately on entry, then dwell & cycle
    playingHolonomy: true,
    holonomyDwell: 1.6,
    sphereYaw: 0.0,
    spherePitch: 0.58,
    draggingSphere: false,
    dragLastX: 0,
    dragLastY: 0,
  };

  // Build controls for both modes
  shell.controlsEl.innerHTML = `
    <div class="af-sb-presets" data-panel="gps">
      ${GPS_PRESETS.map(
        (p) =>
          `<button type="button" class="af-sb-btn${p.id === 'gps' ? ' is-active' : ''}" data-gps-preset="${p.id}">${p.label}</button>`
      ).join('')}
      <button type="button" class="af-sb-btn" data-act="toggle-corr">相对论频偏校正: 已关闭</button>
      <button type="button" class="af-sb-btn is-on" data-act="play-gps">❚❚ 暂停公转</button>
    </div>
    <div class="af-sb-ctrl" data-panel="gps">
      <label for="af-rg-h">轨道高度 h</label>
      <input id="af-rg-h" type="range" min="400" max="36000" step="10" value="20200" />
      <span class="af-sb-val" data-val="h">20200 km</span>
    </div>
    <div class="af-sb-ctrl" data-panel="gps">
      <label for="af-rg-e">偏心率 e</label>
      <input id="af-rg-e" type="range" min="0" max="0.06" step="0.001" value="0.01" />
      <span class="af-sb-val" data-val="e">0.010</span>
    </div>

    <div class="af-sb-presets" data-panel="holonomy" style="display:none">
      ${HOLONOMY_PRESETS.map(
        (p) =>
          `<button type="button" class="af-sb-btn${p.id === 'sphere' ? ' is-active' : ''}" data-holo-preset="${p.id}">${p.label}</button>`
      ).join('')}
      <button type="button" class="af-sb-btn is-on" data-act="play-holo">❚❚ 暂停平行移动</button>
    </div>
    <div class="af-sb-ctrl" data-panel="holonomy" style="display:none">
      <label for="af-rg-k">高斯曲率 K</label>
      <input id="af-rg-k" type="range" min="-1.2" max="1.2" step="0.05" value="1.0" />
      <span class="af-sb-val" data-val="k">+1.00</span>
    </div>
    <div class="af-sb-ctrl" data-panel="holonomy" style="display:none">
      <label for="af-rg-alpha">尺度 α</label>
      <input id="af-rg-alpha" type="range" min="0.35" max="1.35" step="0.01" value="1.0" />
      <span class="af-sb-val" data-val="alpha">1.00</span>
    </div>
    <div class="af-sb-ctrl" data-panel="holonomy" style="display:none">
      <label for="af-rg-s">行进进度 s</label>
      <input id="af-rg-s" type="range" min="0" max="3" step="0.01" value="3.0" />
      <span class="af-sb-val" data-val="s">3.00</span>
    </div>
  `;

  const tabBtns = tabBar.querySelectorAll('.af-sb-tab');
  const gpsPanels = shell.controlsEl.querySelectorAll('[data-panel="gps"]');
  const holoPanels = shell.controlsEl.querySelectorAll('[data-panel="holonomy"]');

  const gpsPresetBtns = shell.controlsEl.querySelectorAll('[data-gps-preset]');
  const corrBtn = shell.controlsEl.querySelector('[data-act="toggle-corr"]');
  const playGpsBtn = shell.controlsEl.querySelector('[data-act="play-gps"]');
  const hSlider = shell.controlsEl.querySelector('#af-rg-h');
  const hValEl = shell.controlsEl.querySelector('[data-val="h"]');
  const eSlider = shell.controlsEl.querySelector('#af-rg-e');
  const eValEl = shell.controlsEl.querySelector('[data-val="e"]');

  const holoPresetBtns = shell.controlsEl.querySelectorAll('[data-holo-preset]');
  const playHoloBtn = shell.controlsEl.querySelector('[data-act="play-holo"]');
  const kSlider = shell.controlsEl.querySelector('#af-rg-k');
  const kValEl = shell.controlsEl.querySelector('[data-val="k"]');
  const alphaSlider = shell.controlsEl.querySelector('#af-rg-alpha');
  const alphaValEl = shell.controlsEl.querySelector('[data-val="alpha"]');
  const sSlider = shell.controlsEl.querySelector('#af-rg-s');
  const sValEl = shell.controlsEl.querySelector('[data-val="s"]');

  let rafId = 0;
  let lastTs = 0;
  let disposed = false;

  function syncGpsPresetHighlight() {
    gpsPresetBtns.forEach((btn) => {
      const p = GPS_PRESETS.find((item) => item.id === btn.dataset.gpsPreset);
      const match = p && Math.abs(state.hKm - p.hKm) < 15;
      btn.classList.toggle('is-active', Boolean(match));
    });
  }

  function syncHoloPresetHighlight() {
    holoPresetBtns.forEach((btn) => {
      const p = HOLONOMY_PRESETS.find((item) => item.id === btn.dataset.holoPreset);
      const match = p && Math.abs(state.K - p.K) < 0.03 && Math.abs(state.alpha - p.alpha) < 0.03;
      btn.classList.toggle('is-active', Boolean(match));
    });
  }

  function updateMetrics(gps, geom) {
    if (state.mode === 'gps') {
      const driftClass = state.correctionOn
        ? 'af-sb-metric--emerald'
        : gps.dayDriftKm > 0.5
          ? 'af-sb-metric--crimson'
          : 'af-sb-metric--emerald';
      const driftText = state.correctionOn
        ? `已校正 · 残余 ±${gps.eccAmpMeters.toFixed(1)} m`
        : `${formatSigned(gps.netUsPerDay, 2)} μs/天 · ${gps.dayDriftKm.toFixed(2)} km`;

      shell.metricsEl.innerHTML = `
        <span class="af-sb-metric af-sb-metric--accent">GR 引力项<strong>${formatSigned(gps.grUsPerDay, 2)} μs/天</strong></span>
        <span class="af-sb-metric af-sb-metric--amber">SR 速度项<strong>${formatSigned(gps.srUsPerDay, 2)} μs/天</strong></span>
        <span class="af-sb-metric ${driftClass}">净钟漂 / 24h误差<strong>${driftText}</strong></span>
        <span class="af-sb-metric">偏心率周期项<strong>±${gps.eccAmpNs.toFixed(1)} ns (±${gps.eccAmpMeters.toFixed(1)} m)</strong></span>
      `;
    } else {
      const sumClass =
        geom.K > 0 ? 'af-sb-metric--emerald' : geom.K < 0 ? 'af-sb-metric--amber' : '';
      shell.metricsEl.innerHTML = `
        <span class="af-sb-metric af-sb-metric--accent">高斯曲率 K<strong>${formatSigned(geom.K, 2)}</strong></span>
        <span class="af-sb-metric">三角形面积 A<strong>${geom.area.toFixed(3)}</strong></span>
        <span class="af-sb-metric ${sumClass}">内角和 Σ∠ᵢ<strong>${geom.angleSumDeg.toFixed(1)}°</strong></span>
        <span class="af-sb-metric af-sb-metric--crimson">和乐旋转角 Δθ = K·A<strong>${formatSigned(geom.holonomyDeg, 1)}°</strong></span>
      `;
    }
  }

  function redraw() {
    if (disposed) return;
    const pal = readThemePalette();
    const { ctx, width, height } = setupCanvasContext(shell.canvas);

    if (state.mode === 'gps') {
      const gps = computeSchwarzschildGps(state.hKm, state.e, state.simTimeSec);
      drawModeGps(ctx, width, height, pal, state, gps);
      updateMetrics(gps, null);
    } else {
      const geom = computeHolonomyGeometry(state.K, state.alpha);
      const sample = sampleHolonomyTransport(geom, state.transportS);
      drawModeHolonomy(ctx, width, height, pal, state, geom, sample);
      updateMetrics(null, geom);
    }
  }

  function switchMode(nextMode) {
    if (state.mode === nextMode) return;
    state.mode = nextMode;
    tabBtns.forEach((btn) => btn.classList.toggle('is-active', btn.dataset.mode === nextMode));
    gpsPanels.forEach((el) => {
      el.style.display = nextMode === 'gps' ? '' : 'none';
    });
    holoPanels.forEach((el) => {
      el.style.display = nextMode === 'holonomy' ? '' : 'none';
    });

    shell.setFormula(nextMode === 'gps' ? FORMULA_GPS : FORMULA_HOLONOMY);
    shell.setHint(nextMode === 'gps' ? HINT_GPS : HINT_HOLONOMY);
    shell.canvas.style.cursor = nextMode === 'holonomy' && state.K > 0.005 ? 'grab' : 'default';

    if (nextMode === 'holonomy') {
      state.transportS = 3.0;
      state.holonomyDwell = 1.6;
      sSlider.value = '3.00';
      sValEl.textContent = '3.00';
    }
    redraw();
  }

  // Event bindings: Tabs
  tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => switchMode(btn.dataset.mode));
  });

  // Event bindings: Mode A
  gpsPresetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = GPS_PRESETS.find((item) => item.id === btn.dataset.gpsPreset);
      if (!p) return;
      state.hKm = p.hKm;
      state.e = p.e;
      hSlider.value = String(p.hKm);
      hValEl.textContent = `${Math.round(p.hKm)} km`;
      eSlider.value = String(p.e);
      eValEl.textContent = p.e.toFixed(3);
      syncGpsPresetHighlight();
      redraw();
    });
  });

  corrBtn.addEventListener('click', () => {
    state.correctionOn = !state.correctionOn;
    corrBtn.textContent = state.correctionOn ? '相对论频偏校正: 已开启' : '相对论频偏校正: 已关闭';
    corrBtn.classList.toggle('is-on', state.correctionOn);
    redraw();
  });

  playGpsBtn.addEventListener('click', () => {
    state.playingGps = !state.playingGps;
    playGpsBtn.textContent = state.playingGps ? '❚❚ 暂停公转' : '▶ 播放公转';
    playGpsBtn.classList.toggle('is-on', state.playingGps);
  });

  hSlider.addEventListener('input', () => {
    state.hKm = Number(hSlider.value);
    hValEl.textContent = `${Math.round(state.hKm)} km`;
    syncGpsPresetHighlight();
    redraw();
  });

  eSlider.addEventListener('input', () => {
    state.e = Number(eSlider.value);
    eValEl.textContent = state.e.toFixed(3);
    redraw();
  });

  // Event bindings: Mode B
  holoPresetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = HOLONOMY_PRESETS.find((item) => item.id === btn.dataset.holoPreset);
      if (!p) return;
      state.K = p.K;
      state.alpha = p.alpha;
      state.transportS = 3.0;
      state.holonomyDwell = 1.6;
      kSlider.value = String(p.K);
      kValEl.textContent = formatSigned(p.K, 2);
      alphaSlider.value = String(p.alpha);
      alphaValEl.textContent = p.alpha.toFixed(2);
      sSlider.value = '3.00';
      sValEl.textContent = '3.00';
      shell.canvas.style.cursor = state.K > 0.005 ? 'grab' : 'default';
      syncHoloPresetHighlight();
      redraw();
    });
  });

  playHoloBtn.addEventListener('click', () => {
    state.playingHolonomy = !state.playingHolonomy;
    if (state.playingHolonomy && state.transportS >= 2.99) {
      state.transportS = 0;
      state.holonomyDwell = 0;
    }
    playHoloBtn.textContent = state.playingHolonomy ? '❚❚ 暂停平行移动' : '▶ 播放平行移动';
    playHoloBtn.classList.toggle('is-on', state.playingHolonomy);
  });

  kSlider.addEventListener('input', () => {
    state.K = Number(kSlider.value);
    kValEl.textContent = formatSigned(state.K, 2);
    shell.canvas.style.cursor = state.K > 0.005 ? 'grab' : 'default';
    syncHoloPresetHighlight();
    redraw();
  });

  alphaSlider.addEventListener('input', () => {
    state.alpha = Number(alphaSlider.value);
    alphaValEl.textContent = state.alpha.toFixed(2);
    syncHoloPresetHighlight();
    redraw();
  });

  sSlider.addEventListener('input', () => {
    state.transportS = Number(sSlider.value);
    sValEl.textContent = state.transportS.toFixed(2);
    state.playingHolonomy = false;
    playHoloBtn.textContent = '▶ 播放平行移动';
    playHoloBtn.classList.remove('is-on');
    redraw();
  });

  // Gentle 3D sphere drag rotation in Mode B (K > 0)
  const onPointerDown = (ev) => {
    if (state.mode !== 'holonomy' || state.K <= 0.005) return;
    const rect = shell.canvas.getBoundingClientRect();
    const relX = ev.clientX - rect.left;
    if (relX > rect.width * 0.6) return;
    state.draggingSphere = true;
    state.dragLastX = ev.clientX;
    state.dragLastY = ev.clientY;
    shell.canvas.style.cursor = 'grabbing';
    if (shell.canvas.setPointerCapture) {
      try {
        shell.canvas.setPointerCapture(ev.pointerId);
      } catch {
        // ignore synthetic events
      }
    }
  };

  const onPointerMove = (ev) => {
    if (!state.draggingSphere) return;
    const dx = ev.clientX - state.dragLastX;
    const dy = ev.clientY - state.dragLastY;
    state.dragLastX = ev.clientX;
    state.dragLastY = ev.clientY;
    state.sphereYaw = clamp(state.sphereYaw - dx * 0.009, -1.25, 1.25);
    state.spherePitch = clamp(state.spherePitch + dy * 0.009, 0.05, 1.35);
    redraw();
  };

  const onPointerUp = () => {
    if (!state.draggingSphere) return;
    state.draggingSphere = false;
    shell.canvas.style.cursor = state.mode === 'holonomy' && state.K > 0.005 ? 'grab' : 'default';
  };

  shell.canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);

  // Animation loop
  function tick(ts) {
    if (disposed) return;
    const dt = lastTs ? Math.min(0.06, Math.max(0, (ts - lastTs) / 1000)) : 0.016;
    lastTs = ts;

    let needsRedraw = false;
    if (state.mode === 'gps' && state.playingGps) {
      // Advance 24h in ~18 seconds for smooth live orbit + drift tracking
      state.simTimeSec = (state.simTimeSec + dt * 4800) % GPS_CONSTANTS.SECONDS_PER_DAY;
      state.visualPhase += dt * 2.2;
      needsRedraw = true;
    } else if (state.mode === 'holonomy' && state.playingHolonomy) {
      if (state.holonomyDwell > 0) {
        state.holonomyDwell = Math.max(0, state.holonomyDwell - dt);
        if (state.holonomyDwell === 0 && state.transportS >= 2.99) {
          state.transportS = 0;
          needsRedraw = true;
        }
      } else {
        state.transportS += dt * 0.58;
        if (state.transportS >= 3.0) {
          state.transportS = 3.0;
          state.holonomyDwell = 1.8;
        }
        sSlider.value = state.transportS.toFixed(2);
        sValEl.textContent = state.transportS.toFixed(2);
        needsRedraw = true;
      }
    }

    if (needsRedraw) redraw();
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
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('pointercancel', onPointerUp);
    unbindObservers();
  };
}

export const RIEMANN_GPS_LAB = {
  riemann_gps: {
    title: '实时仿真 · 黎曼时空度规、GPS 相对论授时与曲率平行移动',
    badge: '微分几何 / 相对论导航',
    mount: mountRiemannGpsLab,
  },
};
