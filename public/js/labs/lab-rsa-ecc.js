// 数理经纬 · AxiomForge — Number-Theoretic Cryptography Lab
// Dual-Mode High-Precision Interactive Simulation:
//   Mode A: RSA Trapdoor Modular Exponentiation & Euler Multiplicative Group
//   Mode B: Finite-Field Elliptic Curve Group E(F_p) & ECDLP One-Way Scattering

import {
  createLabShell,
  readThemePalette,
  setupCanvasContext,
  bindThemeAndResize,
} from './lab-kit.js';

const FONT_SANS = 'Inter, "Noto Sans SC", -apple-system, BlinkMacSystemFont, sans-serif';
const FONT_MONO = '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';
const TWO_PI = Math.PI * 2;
const LOCAL_STYLE_ID = 'axiomforge-rsa-ecc-styles';

export const ECC_INFINITY = Object.freeze({ inf: true, x: null, y: null });

export const RSA_PRESETS = Object.freeze([
  { id: 'p11_13', label: '(11,13) N=143', p: 11, q: 13, defaultE: 17, defaultM: 42 },
  { id: 'p17_19', label: '(17,19) N=323', p: 17, q: 19, defaultE: 17, defaultM: 65 },
  { id: 'p23_29', label: '(23,29) N=667', p: 23, q: 29, defaultE: 17, defaultM: 123 },
  { id: 'p31_37', label: '(31,37) N=1147', p: 31, q: 37, defaultE: 17, defaultM: 314 },
]);

export const ECC_PRESETS = Object.freeze([
  { id: 'f17', label: 'y²=x³+2x+2 (mod 17)', a: 2, b: 2, p: 17, defaultP: { x: 5, y: 1 } },
  { id: 'f23', label: 'y²=x³+x+6 (mod 23)', a: 1, b: 6, p: 23, defaultP: { x: 1, y: 10 } },
  { id: 'f37', label: 'y²=x³-x+1 (mod 37)', a: -1, b: 1, p: 37, defaultP: { x: 1, y: 1 } },
  { id: 'f47', label: 'y²=x³+2x+3 (mod 47)', a: 2, b: 3, p: 47, defaultP: { x: 3, y: 6 } },
]);

const CANDIDATE_EXPONENTS = [3, 5, 7, 11, 17, 23, 65537];

const FORMULA_RSA =
  'm^{ed} \\equiv m \\pmod{N},\\quad e\\cdot d \\equiv 1 \\pmod{\\varphi(N)},\\quad \\varphi(pq)=(p-1)(q-1)';

const FORMULA_ECC =
  'E(\\mathbb{F}_p):\\; y^2 \\equiv x^3 + ax + b \\pmod{p},\\quad \\Delta = -16(4a^3+27b^2)\\not\\equiv 0,\\quad |\\#E - (p+1)| \\le 2\\sqrt{p}';

const HINT_RSA =
  '切换素数对与公钥指数 e，拖动明文 m 观察 ℤ_N 圆环上的二进制“平方-乘”正向加密轨迹与私钥 d 陷门还原；右侧对照 GNFS 与 Pollard-ρ 复杂度曲线（256-bit ECC ≈ 3072-bit RSA）。';

const HINT_ECC =
  '点击左侧 𝔽_p×𝔽_p 网格任意群点可重选基点 P；拖动标量 k 或播放倍点动画，观察模回绕弦切线与关于 y=p/2 的垂直翻转群律，以及右侧 k ↦ x(kP) 毫无单调规律的离散对数散射。';

// ============================================================================
// Pure Mathematical Core Solvers (Node-testable, zero DOM dependency)
// ============================================================================

function clamp(v, lo, hi) {
  if (!Number.isFinite(v)) return lo;
  return v < lo ? lo : v > hi ? hi : v;
}

function posMod(a, m) {
  return ((a % m) + m) % m;
}

function toSafeNumberOrString(bigVal) {
  const maxSafe = BigInt(Number.MAX_SAFE_INTEGER);
  if (bigVal >= -maxSafe && bigVal <= maxSafe) {
    return Number(bigVal);
  }
  return bigVal.toString();
}

/**
 * Deterministic primality test for small-to-medium integers.
 */
export function isPrime(n) {
  if (!Number.isInteger(n) || n < 2) return false;
  if (n === 2 || n === 3) return true;
  if (n % 2 === 0 || n % 3 === 0) return false;
  for (let d = 5; d * d <= n; d += 6) {
    if (n % d === 0 || n % (d + 2) === 0) return false;
  }
  return true;
}

/**
 * Extended Euclidean Algorithm using BigInt for overflow-free exactness.
 * Returns { gcd, x, y, steps, verified } satisfying a*x + b*y = gcd >= 0.
 */
export function extendedGcd(a, b) {
  const A = BigInt(a);
  const B = BigInt(b);
  if (A === 0n && B === 0n) {
    return { gcd: 0, x: 0, y: 0, steps: [], verified: true };
  }

  const signA = A < 0n ? -1n : 1n;
  const signB = B < 0n ? -1n : 1n;
  let r0 = A < 0n ? -A : A;
  let r1 = B < 0n ? -B : B;
  let s0 = 1n;
  let s1 = 0n;
  let t0 = 0n;
  let t1 = 1n;

  const steps = [];
  let idx = 1;

  while (r1 !== 0n) {
    const q = r0 / r1;
    const r2 = r0 - q * r1;
    const s2 = s0 - q * s1;
    const t2 = t0 - q * t1;

    steps.push({
      step: idx++,
      dividend: toSafeNumberOrString(r0),
      divisor: toSafeNumberOrString(r1),
      quotient: toSafeNumberOrString(q),
      remainder: toSafeNumberOrString(r2),
      x: toSafeNumberOrString(signA * s2),
      y: toSafeNumberOrString(signB * t2),
    });

    r0 = r1;
    r1 = r2;
    s0 = s1;
    s1 = s2;
    t0 = t1;
    t1 = t2;
  }

  const xBig = signA * s0;
  const yBig = signB * t0;
  const verified = A * xBig + B * yBig === r0;

  return {
    gcd: toSafeNumberOrString(r0),
    x: toSafeNumberOrString(xBig),
    y: toSafeNumberOrString(yBig),
    steps,
    verified,
  };
}

/**
 * Modular multiplicative inverse a^(-1) mod m, or null if gcd(a, m) !== 1.
 */
export function modInverse(a, m) {
  const modBig = BigInt(m);
  if (modBig <= 0n) return null;
  const aNorm = ((BigInt(a) % modBig) + modBig) % modBig;
  const eg = extendedGcd(aNorm, modBig);
  if (BigInt(eg.gcd) !== 1n) return null;
  const inv = ((BigInt(eg.x) % modBig) + modBig) % modBig;
  return toSafeNumberOrString(inv);
}

/**
 * Binary Square-and-Multiply modular exponentiation with full step-by-step trace.
 * Uses BigInt internally so large exponents (e.g. e = 65537) never lose precision.
 */
export function modPowTrace(base, exp, mod) {
  const mBig = BigInt(mod);
  const eBig = BigInt(exp);
  if (mBig <= 0n) {
    throw new RangeError('Modulus must be a positive integer.');
  }
  if (eBig < 0n) {
    throw new RangeError('Exponent must be a non-negative integer.');
  }

  const bNorm = ((BigInt(base) % mBig) + mBig) % mBig;
  if (mBig === 1n) {
    return {
      result: 0,
      base: 0,
      exp: toSafeNumberOrString(eBig),
      mod: 1,
      binary: eBig.toString(2),
      bitLength: eBig.toString(2).length,
      squarings: 0,
      multiplications: 0,
      totalOps: 0,
      steps: [],
    };
  }

  const binary = eBig.toString(2);
  if (eBig === 0n) {
    return {
      result: 1,
      base: toSafeNumberOrString(bNorm),
      exp: 0,
      mod: toSafeNumberOrString(mBig),
      binary: '0',
      bitLength: 1,
      squarings: 0,
      multiplications: 0,
      totalOps: 0,
      steps: [
        {
          step: 1,
          bitIndex: 0,
          bit: 0,
          prev: 1,
          afterSquare: 1,
          afterMul: 1,
          result: 1,
          expSoFar: 0,
          operation: '零次幂恒等',
        },
      ],
    };
  }

  let acc = 1n;
  let expSoFar = 0n;
  let squarings = 0;
  let multiplications = 0;
  const steps = [];

  for (let i = 0; i < binary.length; i++) {
    const bit = binary[i] === '1' ? 1 : 0;
    const prev = acc;
    const squared = (acc * acc) % mBig;
    expSoFar *= 2n;
    if (i > 0) squarings += 1;

    let next = squared;
    if (bit === 1) {
      next = (squared * bNorm) % mBig;
      expSoFar += 1n;
      if (i > 0) multiplications += 1;
    }

    steps.push({
      step: i + 1,
      bitIndex: binary.length - 1 - i,
      bit,
      prev: toSafeNumberOrString(prev),
      afterSquare: toSafeNumberOrString(squared),
      afterMul: toSafeNumberOrString(next),
      result: toSafeNumberOrString(next),
      expSoFar: toSafeNumberOrString(expSoFar),
      operation: bit === 1 ? '平方并乘底' : '仅平方',
    });

    acc = next;
  }

  return {
    result: toSafeNumberOrString(acc),
    base: toSafeNumberOrString(bNorm),
    exp: toSafeNumberOrString(eBig),
    mod: toSafeNumberOrString(mBig),
    binary,
    bitLength: binary.length,
    squarings,
    multiplications,
    totalOps: squarings + multiplications,
    steps,
  };
}

/**
 * Exact modular exponentiation base^exp mod mod using BigInt.
 */
export function modPow(base, exp, mod) {
  return modPowTrace(base, exp, mod).result;
}

/**
 * Lists valid small coprime public exponents for Euler totient phi(N).
 */
export function getValidPublicExponents(phi) {
  const valid = [];
  for (const cand of CANDIDATE_EXPONENTS) {
    if (cand > 1 && extendedGcd(cand, phi).gcd === 1 && cand % phi !== 1) {
      valid.push(cand);
    }
  }
  if (valid.length === 0) {
    for (let cand = 3; cand < phi; cand += 2) {
      if (extendedGcd(cand, phi).gcd === 1 && cand % phi !== 1) {
        valid.push(cand);
        if (valid.length >= 4) break;
      }
    }
  }
  return valid;
}

/**
 * Computes full RSA key-pair, encryption/decryption traces, CRT acceleration,
 * and trial-division attacker cost.
 */
export function computeRsaState(p, q, e, m) {
  if (!isPrime(p) || !isPrime(q) || p === q) {
    return { valid: false, error: 'p 与 q 必须为两个不同的素数' };
  }

  const N = p * q;
  const phi = (p - 1) * (q - 1);
  const bezout = extendedGcd(e, phi);
  if (!Number.isInteger(e) || e <= 1 || bezout.gcd !== 1) {
    return { valid: false, error: `公钥指数 e=${e} 与 φ(N)=${phi} 不互素`, p, q, N, phi, bezout };
  }

  const d = Number(((BigInt(bezout.x) % BigInt(phi)) + BigInt(phi)) % BigInt(phi));
  const kPhi = toSafeNumberOrString((BigInt(e) * BigInt(d) - 1n) / BigInt(phi));
  const mNorm = posMod(Math.round(m), N);

  const encryptTrace = modPowTrace(mNorm, e, N);
  const c = encryptTrace.result;
  const decryptTrace = modPowTrace(c, d, N);
  const mDecrypted = decryptTrace.result;
  const roundTripOk = mDecrypted === mNorm;
  const coprimeToN = extendedGcd(mNorm, N).gcd === 1;

  // CRT acceleration: mp = c^(d mod (p-1)) mod p, mq = c^(d mod (q-1)) mod q
  const dp = d % (p - 1);
  const dq = d % (q - 1);
  const qInv = modInverse(q, p);
  const mp = modPow(c % p, dp, p);
  const mq = modPow(c % q, dq, q);
  const h = posMod((mp - mq) * qInv, p);
  const mCrt = mq + h * q;

  // Attacker naive trial-division step counts up to min(p, q)
  const minFactor = Math.min(p, q);
  const sqrtN = Math.floor(Math.sqrt(N));
  const trialDivSteps = minFactor === 2 ? 1 : 1 + Math.floor((minFactor - 1) / 2);
  let primeDivSteps = 0;
  for (let cand = 2; cand <= minFactor; cand++) {
    if (isPrime(cand)) primeDivSteps += 1;
  }

  return {
    valid: true,
    p,
    q,
    N,
    phi,
    e,
    d,
    kPhi,
    m: mNorm,
    c,
    mDecrypted,
    roundTripOk,
    coprimeToN,
    bezout,
    encryptTrace,
    decryptTrace,
    crt: {
      dp,
      dq,
      qInv,
      mp,
      mq,
      mCrt,
      verified: mCrt === mDecrypted,
    },
    attacker: {
      minFactor,
      sqrtN,
      trialDivSteps,
      primeDivSteps,
    },
  };
}

/**
 * Computes asymptotic GNFS complexity log2(L_N[1/3, (64/9)^(1/3)]) and
 * NIST-calibrated RSA vs ECC Pollard-rho (2^(b/2)) key-size equivalence curve.
 */
export function securityEquivalenceCurve() {
  const LN2 = Math.LN2;
  const GNFS_C = Math.cbrt(64 / 9); // ≈ 1.9229994

  // Raw asymptotic GNFS work factor in bits for RSA modulus bit-length B
  const gnfsRawBits = (rsaBits) => {
    const lnN = Math.max(4, rsaBits * LN2);
    return (GNFS_C * Math.cbrt(lnN) * Math.pow(Math.log(lnN), 2 / 3)) / LN2;
  };

  // Standard constant shift aligning GNFS sub-exponential curve to 3072-bit RSA = 128-bit security
  const calibrationShiftBits = gnfsRawBits(3072) - 128;

  const gnfsCalibratedSecurityBits = (rsaBits) =>
    Math.max(1, gnfsRawBits(rsaBits) - calibrationShiftBits);

  // Invert GNFS curve via bisection to find RSA bit-length for target symmetric security bits
  const invertGnfsForSecurity = (targetSecBits) => {
    let lo = 128;
    let hi = 65536;
    for (let i = 0; i < 42; i++) {
      const mid = (lo + hi) * 0.5;
      if (gnfsCalibratedSecurityBits(mid) < targetSecBits) lo = mid;
      else hi = mid;
    }
    return Math.round((lo + hi) * 0.5);
  };

  const nistTable = [
    { securityBits: 80, rsaNistBits: 1024 },
    { securityBits: 112, rsaNistBits: 2048 },
    { securityBits: 128, rsaNistBits: 3072 },
    { securityBits: 192, rsaNistBits: 7680 },
    { securityBits: 256, rsaNistBits: 15360 },
  ];

  const milestones = nistTable.map(({ securityBits, rsaNistBits }) => {
    const eccBits = securityBits * 2; // Pollard-rho complexity O(2^(b/2)) => b = 2s
    const rsaGnfsBits = invertGnfsForSecurity(securityBits);
    const gnfsRawBitsAtNist = Number(gnfsRawBits(rsaNistBits).toFixed(2));
    return {
      securityBits,
      eccBits,
      rsaNistBits,
      rsaGnfsBits,
      gnfsRawBitsAtNist,
      ratio: Number((rsaNistBits / eccBits).toFixed(2)),
    };
  });

  const samples = [];
  for (let sec = 64; sec <= 256; sec += 4) {
    samples.push({
      securityBits: sec,
      eccBits: sec * 2,
      rsaBits: invertGnfsForSecurity(sec),
    });
  }

  return {
    gnfsConstant: Number(GNFS_C.toFixed(6)),
    calibrationShiftBits: Number(calibrationShiftBits.toFixed(3)),
    milestones,
    samples,
    highlight128: {
      securityBits: 128,
      eccBits: 256,
      rsaBits: 3072,
      ratio: 12,
    },
  };
}

/**
 * Enumerates all affine points on E(F_p): y^2 = x^3 + ax + b (mod p),
 * validates non-singularity 4a^3 + 27b^2 != 0 (mod p), and checks Hasse's bound.
 */
export function enumerateEccPoints(a, b, p) {
  if (!isPrime(p) || p <= 3) {
    return {
      valid: false,
      singular: false,
      error: '素数模 p 必须大于 3',
      points: [],
      order: 0,
      hasseOk: false,
    };
  }

  const aMod = posMod(a, p);
  const bMod = posMod(b, p);
  const disc = posMod(4 * aMod * aMod * aMod + 27 * bMod * bMod, p);

  if (disc === 0) {
    return {
      valid: false,
      singular: true,
      a,
      b,
      aMod,
      bMod,
      p,
      discriminant: 0,
      points: [],
      affineCount: 0,
      order: 0,
      hasseDeviation: 0,
      hasseBound: 2 * Math.sqrt(p),
      hasseOk: false,
    };
  }

  // O(p) quadratic residue lookup table
  const qrMap = new Map();
  for (let y = 0; y < p; y++) {
    const y2 = (y * y) % p;
    let bucket = qrMap.get(y2);
    if (!bucket) {
      bucket = [];
      qrMap.set(y2, bucket);
    }
    bucket.push(y);
  }

  const points = [];
  for (let x = 0; x < p; x++) {
    const rhs = posMod(x * x * x + aMod * x + bMod, p);
    const ys = qrMap.get(rhs);
    if (ys) {
      for (const y of ys) {
        points.push({ x, y, inf: false });
      }
    }
  }

  const order = points.length + 1; // +1 for point at infinity O
  const hasseDeviation = Math.abs(order - (p + 1));
  const hasseBound = 2 * Math.sqrt(p);
  const hasseOk = hasseDeviation <= hasseBound + 1e-9;

  return {
    valid: true,
    singular: false,
    a,
    b,
    aMod,
    bMod,
    p,
    discriminant: disc,
    points,
    affineCount: points.length,
    order,
    hasseDeviation,
    hasseBound,
    hasseOk,
  };
}

function isInfPoint(P) {
  return !P || Boolean(P.inf);
}

/**
 * Exact elliptic curve chord-and-tangent addition P + Q over F_p.
 * Handles P = O, Q = O, P = -Q, and vertical tangent doubling (y1 = 0).
 */
export function eccAdd(P, Q, a, p) {
  if (isInfPoint(P)) {
    return isInfPoint(Q)
      ? ECC_INFINITY
      : { x: posMod(Q.x, p), y: posMod(Q.y, p), inf: false };
  }
  if (isInfPoint(Q)) {
    return { x: posMod(P.x, p), y: posMod(P.y, p), inf: false };
  }

  const x1 = posMod(P.x, p);
  const y1 = posMod(P.y, p);
  const x2 = posMod(Q.x, p);
  const y2 = posMod(Q.y, p);
  const aMod = posMod(a, p);

  let lambda;
  let isDoubling = false;

  if (x1 === x2) {
    // Either P = -Q (y1 + y2 === 0 mod p) or doubling with vertical tangent (y1 === 0)
    if (posMod(y1 + y2, p) === 0) {
      return ECC_INFINITY;
    }
    isDoubling = true;
    const num = posMod(3 * x1 * x1 + aMod, p);
    const denInv = modInverse(posMod(2 * y1, p), p);
    if (denInv === null) return ECC_INFINITY;
    lambda = posMod(num * denInv, p);
  } else {
    const num = posMod(y2 - y1, p);
    const denInv = modInverse(posMod(x2 - x1, p), p);
    if (denInv === null) return ECC_INFINITY;
    lambda = posMod(num * denInv, p);
  }

  const x3 = posMod(lambda * lambda - x1 - x2, p);
  const y3 = posMod(lambda * (x1 - x3) - y1, p);
  const yReflectRaw = posMod(p - y3, p);

  return {
    x: x3,
    y: y3,
    inf: false,
    slope: lambda,
    isDoubling,
    preReflectY: yReflectRaw,
  };
}

/**
 * Computes exact scalar multiplication kP on E(F_p), subgroup order ord(P),
 * step-by-step path [P, 2P, ..., kP], and binary Double-and-Add operation count.
 */
export function eccScalarMul(k, P, a, p) {
  const kInt = Math.max(0, Math.floor(k));
  if (isInfPoint(P)) {
    return {
      k: kInt,
      P: ECC_INFINITY,
      result: ECC_INFINITY,
      order: 1,
      path: [ECC_INFINITY],
      subgroupPoints: [ECC_INFINITY],
      doubleAndAddOps: { doublings: 0, additions: 0, totalOps: 0, binary: kInt.toString(2) },
      lastStep: null,
    };
  }

  const base = { x: posMod(P.x, p), y: posMod(P.y, p), inf: false };

  // Compute full cyclic subgroup <P> and exact order ord(P)
  const maxOrderBound = p + 2 * Math.ceil(Math.sqrt(p)) + 4;
  const subgroupPoints = [base];
  let cur = base;
  let order = 1;
  while (!isInfPoint(cur) && order <= maxOrderBound) {
    const next = eccAdd(cur, base, a, p);
    order += 1;
    subgroupPoints.push(next);
    cur = next;
  }

  // Exact binary Double-and-Add for kP
  let acc = ECC_INFINITY;
  let addend = base;
  let n = kInt;
  let doublings = 0;
  let additions = 0;
  const binary = kInt.toString(2);

  while (n > 0) {
    if (n & 1) {
      if (!isInfPoint(acc)) additions += 1;
      acc = eccAdd(acc, addend, a, p);
    }
    n >>= 1;
    if (n > 0) {
      addend = eccAdd(addend, addend, a, p);
      doublings += 1;
    }
  }

  // Step-by-step trajectory [P, 2P, ..., kP] (capped safely if huge k is passed)
  const path = [];
  if (kInt === 0) {
    path.push(ECC_INFINITY);
  } else {
    const pathLen = Math.min(kInt, Math.max(order, 256));
    let stepPt = ECC_INFINITY;
    for (let i = 1; i <= pathLen; i++) {
      stepPt = eccAdd(stepPt, base, a, p);
      path.push(stepPt);
    }
  }

  // Geometry of the final step (k-1)P + P = kP for canvas visualization
  let lastStep = null;
  if (kInt >= 2) {
    const prevIdx = (kInt - 1) % order;
    const prevPoint = prevIdx === 0 ? ECC_INFINITY : subgroupPoints[prevIdx - 1];
    const sumRes = eccAdd(prevPoint, base, a, p);
    const isVerticalToInf = !isInfPoint(prevPoint) && isInfPoint(sumRes);
    lastStep = {
      prevPoint,
      addend: base,
      result: sumRes,
      slope: sumRes.inf ? null : sumRes.slope,
      isDoubling: Boolean(!sumRes.inf && sumRes.isDoubling),
      preReflectY: sumRes.inf ? null : sumRes.preReflectY,
      isVerticalToInf,
    };
  } else if (kInt === 1) {
    lastStep = {
      prevPoint: ECC_INFINITY,
      addend: base,
      result: base,
      slope: null,
      isDoubling: false,
      preReflectY: posMod(p - base.y, p),
      isVerticalToInf: false,
    };
  }

  return {
    k: kInt,
    P: base,
    result: acc,
    order,
    path,
    subgroupPoints,
    doubleAndAddOps: {
      doublings,
      additions,
      totalOps: doublings + additions,
      binary,
    },
    lastStep,
  };
}

// ============================================================================
// Scoped Responsive Stage Style & Canvas Drawing Primitives
// ============================================================================

function ensureLocalStyles() {
  if (typeof document === 'undefined' || document.getElementById(LOCAL_STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = LOCAL_STYLE_ID;
  style.textContent = `
    .af-rsa-stage {
      height: 336px;
    }
    .af-rsa-ctrl-label {
      font-size: 11.5px;
      font-weight: 600;
      color: var(--v10-ink-2, #5A5A66);
      white-space: nowrap;
      margin-right: 2px;
    }
    @media (max-width: 560px) {
      .af-rsa-stage {
        height: 492px;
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

function quadPoint(p0, cp, p1, t) {
  const u = 1 - t;
  return {
    x: u * u * p0.x + 2 * u * t * cp.x + t * t * p1.x,
    y: u * u * p0.y + 2 * u * t * cp.y + t * t * p1.y,
  };
}

function quadTangentAngle(p0, cp, p1, t) {
  const dx = 2 * (1 - t) * (cp.x - p0.x) + 2 * t * (p1.x - cp.x);
  const dy = 2 * (1 - t) * (cp.y - p0.y) + 2 * t * (p1.y - cp.y);
  return Math.atan2(dy, dx);
}

function formatCurveEqShort(a, b) {
  const aTerm = a === 0 ? '' : a === 1 ? '+x' : a === -1 ? '-x' : a > 0 ? `+${a}x` : `${a}x`;
  const bTerm = b === 0 ? '' : b > 0 ? `+${b}` : `${b}`;
  return `y²=x³${aTerm}${bTerm}`;
}

// ============================================================================
// Mode A Renderer: RSA Modular Ring & GNFS vs ECC Asymmetry Curve
// ============================================================================

function drawRsaRingPanel(ctx, x0, y0, w, h, pal, state, rsa) {
  const compact = w < 290 || h < 240;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, y0, w, h);
  ctx.clip();

  // Header & Legend
  ctx.font = `700 ${compact ? 10 : 11}px ${FONT_SANS}`;
  ctx.fillStyle = pal.ink2;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(
    compact ? `模数环 ℤ_${rsa.N} 陷门映射` : `模数环 ℤ_N 陷门双向映射 (N = ${rsa.N})`,
    x0 + 10,
    y0 + 7
  );

  // Legend top-right
  const legY = y0 + (compact ? 11 : 12);
  ctx.font = `600 ${compact ? 8.5 : 9.5}px ${FONT_SANS}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'right';
  const rx = x0 + w - 10;
  const decTxt = '解密 cᵈ';
  const encTxt = '加密 mᵉ';
  ctx.fillStyle = pal.emerald;
  ctx.fillText(decTxt, rx, legY);
  const decW = ctx.measureText(decTxt).width;
  ctx.fillRect(rx - decW - 11, legY - 1.5, 8, 3);

  const encRx = rx - decW - 16;
  ctx.fillStyle = pal.accent;
  ctx.fillText(encTxt, encRx, legY);
  const encW = ctx.measureText(encTxt).width;
  ctx.fillRect(encRx - encW - 11, legY - 1.5, 8, 3);

  // Ring geometry (strictly clear of top header and bottom strip)
  const topPad = compact ? 28 : 34;
  const botPad = compact ? 30 : 34;
  const availH = Math.max(100, h - topPad - botPad);
  const availW = Math.max(120, w - 36);
  const R = clamp(Math.min(availW, availH) * 0.42, 46, 108);
  const cx = x0 + w * 0.5;
  const cy = y0 + topPad + availH * 0.5;

  const angleOf = (val) => -Math.PI * 0.5 + (posMod(val, rsa.N) / rsa.N) * TWO_PI;
  const ptOnRing = (val, radius = R) => {
    const a = angleOf(val);
    return { x: cx + Math.cos(a) * radius, y: cy + Math.sin(a) * radius, a };
  };

  // Subtle background glow inside ring
  const ringGrad = ctx.createRadialGradient(cx, cy, R * 0.12, cx, cy, R * 1.05);
  ringGrad.addColorStop(0, pal.isDark ? 'rgba(129,140,248,0.06)' : 'rgba(67,56,202,0.035)');
  ringGrad.addColorStop(1, 'rgba(67,56,202,0)');
  ctx.fillStyle = ringGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, R * 1.05, 0, TWO_PI);
  ctx.fill();

  // Outer Z_N ring
  ctx.strokeStyle = pal.axis;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, TWO_PI);
  ctx.stroke();

  // Subtle residue tick marks around ring
  const tickCount = 24;
  for (let i = 0; i < tickCount; i++) {
    const ang = -Math.PI * 0.5 + (i / tickCount) * TWO_PI;
    const major = i % 6 === 0;
    const r0 = R - (major ? 4 : 2);
    const r1 = R + (major ? 4 : 2);
    ctx.strokeStyle = major ? pal.axis : pal.grid;
    ctx.lineWidth = major ? 1.2 : 0.9;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
    ctx.lineTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
    ctx.stroke();
  }

  // Cardinal residue labels (0, N/4, N/2, 3N/4)
  const cardinals = [
    { val: 0, dx: 0, dy: -1, align: 'center', base: 'bottom' },
    { val: Math.floor(rsa.N / 4), dx: 1, dy: 0, align: 'left', base: 'middle' },
    { val: Math.floor(rsa.N / 2), dx: 0, dy: 1, align: 'center', base: 'top' },
    { val: Math.floor((3 * rsa.N) / 4), dx: -1, dy: 0, align: 'right', base: 'middle' },
  ];
  ctx.font = `500 ${compact ? 8.5 : 9}px ${FONT_MONO}`;
  ctx.fillStyle = pal.ink3;
  for (const cItem of cardinals) {
    const pTick = ptOnRing(cItem.val, R + 7);
    ctx.textAlign = cItem.align;
    ctx.textBaseline = cItem.base;
    ctx.fillText(String(cItem.val), pTick.x, pTick.y);
  }

  // Square-and-Multiply intermediate hop polyline (1 -> step1 -> ... -> c)
  const steps = rsa.encryptTrace.steps;
  const hopVals = [1];
  for (const s of steps) {
    if (hopVals[hopVals.length - 1] !== s.result) {
      hopVals.push(s.result);
    }
  }
  if (hopVals[hopVals.length - 1] !== rsa.c) hopVals.push(rsa.c);

  const phase = state.rsaPhase; // 0..1 cycle
  const inEncrypt = phase < 0.48;
  const inDecrypt = phase >= 0.56 && phase < 0.92;

  // Draw square-and-multiply chords
  const hopCount = Math.max(1, hopVals.length - 1);
  const activeHopProgress = inEncrypt ? clamp(phase / 0.45, 0, 1) * hopCount : hopCount;

  for (let i = 0; i < hopVals.length - 1; i++) {
    const pA = ptOnRing(hopVals[i], R * 0.96);
    const pB = ptOnRing(hopVals[i + 1], R * 0.96);
    const segFrac = clamp(activeHopProgress - i, 0, 1);

    ctx.save();
    ctx.strokeStyle = pal.accent;
    ctx.globalAlpha = segFrac > 0 ? (inEncrypt ? 0.44 : 0.24) : 0.12;
    ctx.lineWidth = segFrac > 0 && inEncrypt ? 1.5 : 1.0;
    ctx.beginPath();
    ctx.moveTo(pA.x, pA.y);
    const midX = (pA.x + pB.x) * 0.5 * 0.72 + cx * 0.28;
    const midY = (pA.y + pB.y) * 0.5 * 0.72 + cy * 0.28;
    ctx.quadraticCurveTo(midX, midY, pB.x, pB.y);
    ctx.stroke();

    // Small intermediate hop node
    if (i > 0) {
      ctx.beginPath();
      ctx.arc(pA.x, pA.y, 2.3, 0, TWO_PI);
      ctx.fillStyle = pal.accent;
      ctx.globalAlpha = segFrac > 0 ? 0.7 : 0.28;
      ctx.fill();
    }
    ctx.restore();
  }

  // Main Forward Encryption Arc (m -> c, indigo) and Trapdoor Decryption Arc (c -> m', emerald)
  const pM = ptOnRing(rsa.m, R);
  const pC = ptOnRing(rsa.c, R);
  const samePoint = rsa.m === rsa.c;

  let encCp;
  let decCp;
  if (!samePoint) {
    const midX = (pM.x + pC.x) * 0.5;
    const midY = (pM.y + pC.y) * 0.5;
    const dx = pC.x - pM.x;
    const dy = pC.y - pM.y;
    const len = Math.max(1, Math.hypot(dx, dy));
    // Normal vector perpendicular to chord m->c so forward and return arcs separate cleanly
    const nx = -dy / len;
    const ny = dx / len;
    const sep = clamp(R * 0.30, 14, 28);
    // Pull gently toward ring center too so both arcs stay gracefully inside the ring
    const baseMidX = midX * 0.65 + cx * 0.35;
    const baseMidY = midY * 0.65 + cy * 0.35;
    encCp = { x: baseMidX + nx * sep, y: baseMidY + ny * sep };
    decCp = { x: baseMidX - nx * sep, y: baseMidY - ny * sep };

    // Forward encryption arc m -> c
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(pM.x, pM.y);
    ctx.quadraticCurveTo(encCp.x, encCp.y, pC.x, pC.y);
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = inEncrypt ? 2.4 : 1.7;
    ctx.globalAlpha = inEncrypt ? 0.95 : 0.58;
    ctx.stroke();
    const encTip = quadPoint(pM, encCp, pC, 0.88);
    const encAng = quadTangentAngle(pM, encCp, pC, 0.88);
    drawArrowHead(ctx, encTip.x, encTip.y, encAng, 7.5, pal.accent);
    ctx.restore();

    // Trapdoor decryption arc c -> m'
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(pC.x, pC.y);
    ctx.quadraticCurveTo(decCp.x, decCp.y, pM.x, pM.y);
    ctx.strokeStyle = pal.emerald;
    ctx.lineWidth = inDecrypt ? 2.5 : 1.7;
    ctx.setLineDash([5, 3]);
    ctx.globalAlpha = inDecrypt ? 0.96 : 0.65;
    ctx.stroke();
    ctx.setLineDash([]);
    const decTip = quadPoint(pC, decCp, pM, 0.88);
    const decAng = quadTangentAngle(pC, decCp, pM, 0.88);
    drawArrowHead(ctx, decTip.x, decTip.y, decAng, 7.5, pal.emerald);
    ctx.restore();

    // Animated traveling particle
    if (inEncrypt) {
      const t = clamp(phase / 0.46, 0, 1);
      // Particle on direct forward arc
      const pt = quadPoint(pM, encCp, pC, t);
      ctx.save();
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 4.8, 0, TWO_PI);
      ctx.fillStyle = pal.accent;
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = pal.bg;
      ctx.stroke();
      ctx.restore();

      // Secondary glowing bead on square-and-multiply step path
      if (hopVals.length >= 2) {
        const hopPos = t * (hopVals.length - 1);
        const hi = Math.min(hopVals.length - 2, Math.floor(hopPos));
        const hf = hopPos - hi;
        const hA = ptOnRing(hopVals[hi], R * 0.96);
        const hB = ptOnRing(hopVals[hi + 1], R * 0.96);
        const hMid = {
          x: (hA.x + hB.x) * 0.5 * 0.72 + cx * 0.28,
          y: (hA.y + hB.y) * 0.5 * 0.72 + cy * 0.28,
        };
        const hPt = quadPoint(hA, hMid, hB, hf);
        ctx.save();
        ctx.beginPath();
        ctx.arc(hPt.x, hPt.y, 3.2, 0, TWO_PI);
        ctx.fillStyle = pal.violet;
        ctx.fill();
        ctx.restore();
      }
    } else if (inDecrypt) {
      const t = clamp((phase - 0.56) / 0.35, 0, 1);
      const pt = quadPoint(pC, decCp, pM, t);
      ctx.save();
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 4.8, 0, TWO_PI);
      ctx.fillStyle = pal.emerald;
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = pal.bg;
      ctx.stroke();
      ctx.restore();
    }
  } else {
    // Fixed point m == c: draw a neat self-loop halo
    ctx.save();
    ctx.beginPath();
    ctx.arc(pM.x, pM.y, 11, 0, TWO_PI);
    ctx.strokeStyle = pal.emerald;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([3, 2]);
    ctx.stroke();
    ctx.restore();
  }

  // Highlight nodes m (amber) and c (accent)
  const drawNode = (pt, fill, radius) => {
    ctx.save();
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, radius + 3, 0, TWO_PI);
    ctx.fillStyle = fill;
    ctx.globalAlpha = 0.2;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, radius, 0, TWO_PI);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = pal.bg;
    ctx.stroke();
    ctx.restore();
  };

  drawNode(pM, pal.amber, 5.4);
  if (!samePoint) drawNode(pC, pal.accent, 5.4);

  // Non-overlapping node pill labels
  const pillFont = `700 ${compact ? 9 : 9.5}px ${FONT_MONO}`;
  const clampPillPos = (px, py, padX = 28) => ({
    x: clamp(px, x0 + padX, x0 + w - padX),
    y: clamp(py, y0 + topPad + 2, y0 + h - botPad - 4),
  });

  if (samePoint) {
    const out = ptOnRing(rsa.m, R + 17);
    const pos = clampPillPos(out.x, out.y, 34);
    drawPillTag(ctx, pos.x, pos.y, `m=c=${rsa.m}`, pal.bg, pal.emerald, pal.emerald, pillFont);
  } else {
    let angM = pM.a;
    let angC = pC.a;
    let diff = Math.atan2(Math.sin(angC - angM), Math.cos(angC - angM));
    if (Math.abs(diff) < 0.42) {
      const nudge = (0.42 - Math.abs(diff)) * 0.55;
      if (diff >= 0) {
        angM -= nudge;
        angC += nudge;
      } else {
        angM += nudge;
        angC -= nudge;
      }
    }
    const labelR = R + (compact ? 15 : 18);
    const posM = clampPillPos(cx + Math.cos(angM) * labelR, cy + Math.sin(angM) * labelR, 26);
    const posC = clampPillPos(cx + Math.cos(angC) * labelR, cy + Math.sin(angC) * labelR, 26);

    drawPillTag(ctx, posM.x, posM.y, `m=${rsa.m}`, pal.bg, pal.amber, pal.amber, pillFont);
    drawPillTag(ctx, posC.x, posC.y, `c=${rsa.c}`, pal.bg, pal.accent, pal.accent, pillFont);
  }

  // Subtle center phase status badge
  const phaseLabel = inEncrypt
    ? `平方-乘 ${rsa.encryptTrace.bitLength}bit`
    : inDecrypt
      ? `陷门解密 d=${rsa.d}`
      : phase >= 0.92
        ? `m'=${rsa.mDecrypted} ✓`
        : `密文 c=${rsa.c}`;
  const phaseColor = inEncrypt ? pal.accent : inDecrypt || phase >= 0.92 ? pal.emerald : pal.amber;
  drawPillTag(
    ctx,
    cx,
    cy,
    phaseLabel,
    pal.bgSubtle,
    phaseColor,
    phaseColor,
    `700 ${compact ? 8.5 : 9.5}px ${FONT_MONO}`
  );

  // Bottom annotation strip
  const botY = y0 + h - (compact ? 11 : 12);
  ctx.font = `600 ${compact ? 8.5 : 9.5}px ${FONT_SANS}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = pal.accent;
  ctx.fillText(
    `正向平方-乘: ${rsa.encryptTrace.totalOps} 次模乘`,
    x0 + 10,
    botY
  );
  ctx.textAlign = 'right';
  ctx.fillStyle = pal.ink2;
  ctx.fillText(
    compact
      ? `试除: ${rsa.attacker.trialDivSteps} 步`
      : `无陷门试除: ${rsa.attacker.trialDivSteps} 步 (大数亚指数难解)`,
    x0 + w - 10,
    botY
  );

  ctx.restore();
}

function drawSecurityAsymmetryPanel(ctx, x0, y0, w, h, pal, rsa, secCurve) {
  const compact = w < 290 || h < 235;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, y0, w, h);
  ctx.clip();

  // Reserve bottom card for Bezout & CRT summary
  const cardH = compact ? 56 : 66;
  const chartH = Math.max(108, h - cardH - 8);

  // Title & Legend
  ctx.font = `700 ${compact ? 10 : 11}px ${FONT_SANS}`;
  ctx.fillStyle = pal.ink2;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(compact ? 'RSA vs ECC 密钥位长' : '攻防不对称：RSA vs ECC 密钥位长', x0 + 10, y0 + 7);

  const legY = y0 + (compact ? 11 : 12);
  ctx.font = `600 ${compact ? 8.5 : 9.5}px ${FONT_SANS}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'right';
  const rx = x0 + w - 10;
  ctx.fillStyle = pal.emerald;
  ctx.fillText('ECC', rx, legY);
  const eccW = ctx.measureText('ECC').width;
  ctx.fillRect(rx - eccW - 10, legY - 1.5, 8, 3);

  const rsaRx = rx - eccW - 15;
  ctx.fillStyle = pal.crimson;
  ctx.fillText('RSA', rsaRx, legY);
  const rsaW = ctx.measureText('RSA').width;
  ctx.fillRect(rsaRx - rsaW - 10, legY - 1.5, 8, 3);

  // Plot box (log-Y for key bits: 128 .. 32768)
  const padL = compact ? 34 : 40;
  const padR = 14;
  const padT = compact ? 24 : 28;
  const padB = compact ? 20 : 22;
  const plotX = x0 + padL;
  const plotY = y0 + padT;
  const plotW = Math.max(80, w - padL - padR);
  const plotH = Math.max(54, chartH - padT - padB);

  const minSec = 64;
  const maxSec = 256;
  const logYMin = Math.log2(128);
  const logYMax = Math.log2(32768);

  const mapX = (sec) => plotX + ((sec - minSec) / (maxSec - minSec)) * plotW;
  const mapY = (bits) => {
    const lv = clamp(Math.log2(Math.max(128, bits)), logYMin, logYMax);
    return plotY + plotH - ((lv - logYMin) / (logYMax - logYMin)) * plotH;
  };

  // Y gridlines (log2 powers)
  const yTicks = [
    { val: 256, label: '256' },
    { val: 1024, label: '1k' },
    { val: 4096, label: '4k' },
    { val: 16384, label: '16k' },
  ];
  ctx.font = `500 ${compact ? 8 : 9}px ${FONT_MONO}`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (const yt of yTicks) {
    const yy = mapY(yt.val);
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(plotX, yy);
    ctx.lineTo(plotX + plotW, yy);
    ctx.stroke();
    ctx.fillStyle = pal.ink3;
    ctx.fillText(yt.label, plotX - 5, yy);
  }

  // Baseline axis
  ctx.strokeStyle = pal.axis;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(plotX, plotY);
  ctx.lineTo(plotX, plotY + plotH);
  ctx.lineTo(plotX + plotW, plotY + plotH);
  ctx.stroke();

  // X ticks (NIST security levels)
  const xTicks = compact ? [80, 128, 192, 256] : [80, 112, 128, 192, 256];
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  for (const sec of xTicks) {
    const xx = mapX(sec);
    ctx.strokeStyle = sec === 128 ? pal.amber : pal.grid;
    ctx.lineWidth = sec === 128 ? 1.1 : 1;
    if (sec === 128) ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(xx, plotY);
    ctx.lineTo(xx, plotY + plotH);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = sec === 128 ? pal.amber : pal.ink3;
    ctx.fillText(`${sec}`, xx, plotY + plotH + 4);
  }
  ctx.textAlign = 'right';
  ctx.textBaseline = 'bottom';
  ctx.fillStyle = pal.ink3;
  ctx.font = `500 ${compact ? 8 : 8.5}px ${FONT_SANS}`;
  ctx.fillText('安全强度 (bit)', plotX + plotW - 3, plotY + plotH - 3);

  // Soft shaded gap between RSA (GNFS) and ECC (Pollard-rho)
  const samples = secCurve.samples;
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < samples.length; i++) {
    const xx = mapX(samples[i].securityBits);
    const yy = mapY(samples[i].rsaBits);
    if (i === 0) ctx.moveTo(xx, yy);
    else ctx.lineTo(xx, yy);
  }
  for (let i = samples.length - 1; i >= 0; i--) {
    ctx.lineTo(mapX(samples[i].securityBits), mapY(samples[i].eccBits));
  }
  ctx.closePath();
  ctx.fillStyle = pal.crimsonSoft;
  ctx.fill();
  ctx.restore();

  // RSA GNFS curve
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < samples.length; i++) {
    const xx = mapX(samples[i].securityBits);
    const yy = mapY(samples[i].rsaBits);
    if (i === 0) ctx.moveTo(xx, yy);
    else ctx.lineTo(xx, yy);
  }
  ctx.strokeStyle = pal.crimson;
  ctx.lineWidth = 2.1;
  ctx.stroke();
  ctx.restore();

  // ECC Pollard-rho curve
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < samples.length; i++) {
    const xx = mapX(samples[i].securityBits);
    const yy = mapY(samples[i].eccBits);
    if (i === 0) ctx.moveTo(xx, yy);
    else ctx.lineTo(xx, yy);
  }
  ctx.strokeStyle = pal.emerald;
  ctx.lineWidth = 2.1;
  ctx.stroke();
  ctx.restore();

  // Milestone markers
  for (const ms of secCurve.milestones) {
    const xx = mapX(ms.securityBits);
    const yRsa = mapY(ms.rsaNistBits);
    const yEcc = mapY(ms.eccBits);
    const is128 = ms.securityBits === 128;

    ctx.beginPath();
    ctx.arc(xx, yRsa, is128 ? 4.2 : 2.6, 0, TWO_PI);
    ctx.fillStyle = pal.crimson;
    ctx.fill();
    if (is128) {
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = pal.bg;
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.arc(xx, yEcc, is128 ? 4.2 : 2.6, 0, TWO_PI);
    ctx.fillStyle = pal.emerald;
    ctx.fill();
    if (is128) {
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = pal.bg;
      ctx.stroke();
    }
  }

  // Prominent 128-bit equivalence callout: 256-bit ECC ≈ 3072-bit RSA
  const x128 = mapX(128);
  const yRsa128 = mapY(3072);
  const yEcc128 = mapY(256);

  // Double-headed gap indicator at 128-bit
  ctx.save();
  ctx.strokeStyle = pal.amber;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(x128, yRsa128 + 5);
  ctx.lineTo(x128, yEcc128 - 5);
  ctx.stroke();
  ctx.restore();

  const badgeText = compact ? '256b ECC ≈ 3072b RSA' : '256-bit ECC ≈ 3072-bit RSA (12×)';
  const badgeFont = `700 ${compact ? 8.5 : 9.2}px ${FONT_MONO}`;
  ctx.font = badgeFont;
  const bw = ctx.measureText(badgeText).width + 12;
  const bx = clamp(x128 + bw * 0.5 + 7, plotX + bw * 0.5 + 2, plotX + plotW - bw * 0.5 - 2);
  const by = clamp((yRsa128 + yEcc128) * 0.5, plotY + 12, plotY + plotH - 12);
  drawPillTag(ctx, bx, by, badgeText, pal.bg, pal.amber, pal.amber, badgeFont);

  // Lower summary card: Real-time Bezout Inverse & CRT Trapdoor
  const cardX = x0 + 10;
  const cardY = y0 + chartH + 4;
  const cardW = w - 20;
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH - 4, 8);
  ctx.fillStyle = pal.bgSubtle;
  ctx.fill();
  ctx.strokeStyle = pal.grid;
  ctx.lineWidth = 1;
  ctx.stroke();

  const padInnerX = cardX + 9;
  const row1Y = cardY + (compact ? 14 : 16);
  const row2Y = cardY + (compact ? 31 : 35);
  const row3Y = cardY + (compact ? 45 : 51);

  ctx.font = `700 ${compact ? 8.5 : 9.5}px ${FONT_SANS}`;
  ctx.fillStyle = pal.ink2;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`裴蜀逆元 (扩展欧几里得 · ${rsa.bezout.steps.length} 步)`, padInnerX, row1Y);

  ctx.font = `700 ${compact ? 9 : 10}px ${FONT_MONO}`;
  ctx.fillStyle = pal.accent;
  const bezLine = compact
    ? `${rsa.e}·${rsa.d} ≡ 1 (mod ${rsa.phi})`
    : `${rsa.e}·${rsa.d} - ${rsa.kPhi}·${rsa.phi} = 1  ⇒  e·d ≡ 1 (mod ${rsa.phi})`;
  ctx.fillText(bezLine, padInnerX, row2Y);

  ctx.font = `600 ${compact ? 8.5 : 9.2}px ${FONT_MONO}`;
  ctx.fillStyle = pal.emerald;
  ctx.fillText(
    compact
      ? `CRT: mₚ=${rsa.crt.mp}(mod ${rsa.p}), m_q=${rsa.crt.mq}(mod ${rsa.q}) → ${rsa.crt.mCrt}`
      : `CRT 分量: mₚ=${rsa.crt.mp} (mod ${rsa.p}), m_q=${rsa.crt.mq} (mod ${rsa.q}) → m'=${rsa.crt.mCrt}`,
    padInnerX,
    row3Y
  );

  ctx.restore();
}

function drawModeRsa(ctx, width, height, pal, state, rsa, secCurve) {
  ctx.fillStyle = pal.bg;
  ctx.fillRect(0, 0, width, height);

  if (width >= 520) {
    const leftW = Math.round(width * 0.51);
    const rightW = width - leftW;
    drawRsaRingPanel(ctx, 0, 0, leftW, height, pal, state, rsa);

    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(leftW + 0.5, 8);
    ctx.lineTo(leftW + 0.5, height - 8);
    ctx.stroke();

    drawSecurityAsymmetryPanel(ctx, leftW, 0, rightW, height, pal, rsa, secCurve);
  } else {
    const topH = Math.round(height * 0.53);
    const botH = height - topH;
    drawRsaRingPanel(ctx, 0, 0, width, topH, pal, state, rsa);

    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(8, topH + 0.5);
    ctx.lineTo(width - 8, topH + 0.5);
    ctx.stroke();

    drawSecurityAsymmetryPanel(ctx, 0, topH, width, botH, pal, rsa, secCurve);
  }
}

// ============================================================================
// Mode B Renderer: Finite-Field Elliptic Curve Grid & ECDLP Scatter Plot
// ============================================================================

function drawModularWrapLine(ctx, x1, y1, lambda, p, mapX, mapY, pal, highlightPts) {
  const s = lambda <= p / 2 ? lambda : lambda - p;

  if (s === 0) {
    ctx.save();
    ctx.strokeStyle = pal.amber;
    ctx.lineWidth = 1.6;
    ctx.globalAlpha = 0.72;
    ctx.beginPath();
    ctx.moveTo(mapX(-0.35), mapY(y1));
    ctx.lineTo(mapX(p - 0.65), mapY(y1));
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Exact torus wrap sheets: y_unwrapped(x) = y1 + s * (x - x1)
  const yAt0 = y1 + s * (0 - x1);
  const yAtP = y1 + s * (p - x1);
  const yMin = Math.min(yAt0, yAtP);
  const yMax = Math.max(yAt0, yAtP);
  const wStart = Math.floor(yMin / p);
  const wEnd = Math.floor(yMax / p);

  // Identify sheets directly passing through Q, P, or R' so they render crisply
  const keySheets = new Set();
  for (const pt of highlightPts) {
    if (!pt || pt.inf) continue;
    const rawY = y1 + s * (pt.x - x1);
    keySheets.add(Math.round((rawY - pt.y) / p));
  }

  const baseAlpha = clamp(0.55 / Math.sqrt(Math.max(1, Math.abs(s) / 3)), 0.14, 0.52);

  for (let w = wStart; w <= wEnd; w++) {
    const t0 = (w * p - y1) / s + x1;
    const t1 = ((w + 1) * p - y1) / s + x1;
    const xLo = Math.max(0, Math.min(t0, t1));
    const xHi = Math.min(p, Math.max(t0, t1));
    if (xHi <= xLo + 1e-5) continue;

    const yLo = y1 + s * (xLo - x1) - w * p;
    const yHi = y1 + s * (xHi - x1) - w * p;
    const isKey = keySheets.has(w);

    ctx.save();
    ctx.strokeStyle = isKey ? pal.amber : pal.violet;
    ctx.lineWidth = isKey ? 1.65 : 1.0;
    ctx.globalAlpha = isKey ? 0.78 : baseAlpha;
    if (!isKey) ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(mapX(xLo), mapY(yLo));
    ctx.lineTo(mapX(xHi), mapY(yHi));
    ctx.stroke();
    ctx.restore();
  }
}

function drawEccGridPanel(ctx, x0, y0, w, h, pal, state, eccGroup, mulData) {
  const compact = w < 290 || h < 235;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, y0, w, h);
  ctx.clip();

  const p = eccGroup.p;
  // Title & interactive click tip
  ctx.font = `700 ${compact ? 10 : 11}px ${FONT_SANS}`;
  ctx.fillStyle = pal.ink2;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(
    `E(𝔽_${p}): ${formatCurveEqShort(eccGroup.a, eccGroup.b)}`,
    x0 + 10,
    y0 + 7
  );

  ctx.font = `600 ${compact ? 8.5 : 9.5}px ${FONT_SANS}`;
  ctx.fillStyle = pal.accent;
  ctx.textAlign = 'right';
  ctx.fillText(compact ? '点选基点 P' : '点击网格点可切换基点 P', x0 + w - 10, y0 + 8);

  // Plot geometry (slightly padded [-0.6, p - 0.4] so edge lattice points stay clean)
  const padL = compact ? 28 : 34;
  const padR = compact ? 14 : 18;
  const padT = compact ? 26 : 30;
  const padB = compact ? 22 : 24;
  const availW = Math.max(80, w - padL - padR);
  const availH = Math.max(80, h - padT - padB);
  const side = Math.min(availW, availH);
  const plotW = availW > side * 1.18 ? Math.min(availW, side * 1.18) : side;
  const plotH = availH;
  const plotX = x0 + padL + Math.round((availW - plotW) * 0.5);
  const plotY = y0 + padT;

  const domainMin = -0.6;
  const domainMax = p - 0.4;
  const domainSpan = domainMax - domainMin;
  const mapX = (vx) => plotX + ((vx - domainMin) / domainSpan) * plotW;
  const mapY = (vy) => plotY + plotH - ((vy - domainMin) / domainSpan) * plotH;

  // Store hit-box for canvas click-to-select P
  state.eccHitBox = {
    x0,
    y0,
    w,
    h,
    plotX,
    plotY,
    plotW,
    plotH,
    p,
    mapX,
    mapY,
    points: eccGroup.points,
  };

  // Plot background frame
  ctx.fillStyle = pal.isDark ? 'rgba(255,255,255,0.018)' : 'rgba(20,20,22,0.015)';
  ctx.fillRect(plotX, plotY, plotW, plotH);

  // Grid ticks
  const tickStep = p <= 19 ? 4 : p <= 25 ? 5 : p <= 39 ? 6 : 10;
  ctx.font = `500 ${compact ? 8 : 9}px ${FONT_MONO}`;
  for (let v = 0; v < p; v += tickStep) {
    const xx = mapX(v);
    const yy = mapY(v);
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(xx, plotY);
    ctx.lineTo(xx, plotY + plotH);
    ctx.moveTo(plotX, yy);
    ctx.lineTo(plotX + plotW, yy);
    ctx.stroke();

    ctx.fillStyle = pal.ink3;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(String(v), xx, plotY + plotH + 4);

    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(v), plotX - 5, yy);
  }

  // Border axes
  ctx.strokeStyle = pal.axis;
  ctx.lineWidth = 1;
  ctx.strokeRect(plotX, plotY, plotW, plotH);

  // Symmetry line y = p / 2
  const symY = mapY(p * 0.5);
  ctx.save();
  ctx.strokeStyle = pal.cyan;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 1.1;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(plotX, symY);
  ctx.lineTo(plotX + plotW, symY);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.font = `600 ${compact ? 8 : 8.5}px ${FONT_MONO}`;
  ctx.fillStyle = pal.cyan;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'bottom';
  ctx.fillText('y=p/2', plotX + plotW - 3, symY - 2);
  ctx.restore();

  // Clip torus geometry to plot frame
  ctx.save();
  ctx.beginPath();
  ctx.rect(plotX, plotY, plotW, plotH);
  ctx.clip();

  // Modular wrap-around chord/tangent line & reflection arrow for lastStep
  const lastStep = mulData.lastStep;
  const curPt = mulData.result;
  const baseP = mulData.P;

  if (lastStep && mulData.k >= 2) {
    if (lastStep.isVerticalToInf && !isInfPoint(lastStep.prevPoint)) {
      // Vertical chord Q + P = O shooting to infinity
      const vx = mapX(baseP.x);
      ctx.save();
      ctx.strokeStyle = pal.crimson;
      ctx.lineWidth = 1.8;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(vx, mapY(0));
      ctx.lineTo(vx, plotY + 6);
      ctx.stroke();
      ctx.setLineDash([]);
      drawArrowHead(ctx, vx, plotY + 5, -Math.PI * 0.5, 7, pal.crimson);
      ctx.restore();
    } else if (lastStep.slope !== null && !isInfPoint(lastStep.prevPoint) && !isInfPoint(curPt)) {
      const rPrime = { x: curPt.x, y: lastStep.preReflectY, inf: false };
      drawModularWrapLine(
        ctx,
        lastStep.prevPoint.x,
        lastStep.prevPoint.y,
        lastStep.slope,
        p,
        mapX,
        mapY,
        pal,
        [lastStep.prevPoint, baseP, rPrime]
      );

      // Draw R' (pre-reflection intersection) and vertical reflection arrow across y = p/2 -> kP
      const rx = mapX(rPrime.x);
      const ryPrime = mapY(rPrime.y);
      const ryFinal = mapY(curPt.y);

      if (rPrime.y !== curPt.y) {
        ctx.save();
        // Reflection arrow R' -> R
        ctx.strokeStyle = pal.emerald;
        ctx.lineWidth = 1.8;
        ctx.setLineDash([3, 2]);
        ctx.beginPath();
        ctx.moveTo(rx, ryPrime);
        ctx.lineTo(rx, ryFinal);
        ctx.stroke();
        ctx.setLineDash([]);
        const dirAng = ryFinal > ryPrime ? Math.PI * 0.5 : -Math.PI * 0.5;
        const tipY = ryFinal > ryPrime ? ryFinal - 6 : ryFinal + 6;
        drawArrowHead(ctx, rx, tipY, dirAng, 6.5, pal.emerald);

        // Hollow marker at R'
        ctx.beginPath();
        ctx.arc(rx, ryPrime, 4.2, 0, TWO_PI);
        ctx.fillStyle = pal.bg;
        ctx.fill();
        ctx.strokeStyle = pal.amber;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
      }
    }
  } else if (mulData.k === 1 && !isInfPoint(baseP)) {
    // Show inverse -P reflection across y = p/2
    const invY = posMod(p - baseP.y, p);
    if (invY !== baseP.y) {
      const px = mapX(baseP.x);
      ctx.save();
      ctx.strokeStyle = pal.cyan;
      ctx.globalAlpha = 0.65;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(px, mapY(baseP.y));
      ctx.lineTo(px, mapY(invY));
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(px, mapY(invY), 3.8, 0, TWO_PI);
      ctx.strokeStyle = pal.cyan;
      ctx.stroke();
      ctx.restore();
    }
  }

  // Visited trail set (1P .. (k-1)P)
  const visitedSet = new Set();
  for (let i = 0; i < Math.min(mulData.k - 1, mulData.path.length); i++) {
    const pt = mulData.path[i];
    if (!isInfPoint(pt)) visitedSet.add(`${pt.x},${pt.y}`);
  }

  // Draw all affine curve points
  const dotR = p <= 23 ? 3.2 : p <= 37 ? 2.5 : 2.1;
  for (const pt of eccGroup.points) {
    const px = mapX(pt.x);
    const py = mapY(pt.y);
    const isVisited = visitedSet.has(`${pt.x},${pt.y}`);
    ctx.beginPath();
    ctx.arc(px, py, isVisited ? dotR + 0.6 : dotR, 0, TWO_PI);
    ctx.fillStyle = isVisited
      ? (pal.isDark ? 'rgba(129,140,248,0.72)' : 'rgba(67,56,202,0.58)')
      : (pal.isDark ? 'rgba(143,149,163,0.42)' : 'rgba(90,90,102,0.34)');
    ctx.fill();
  }

  // Key highlighted points: P (amber), (k-1)P (accent), kP (emerald)
  const drawKeyDot = (pt, fill, radius) => {
    const px = mapX(pt.x);
    const py = mapY(pt.y);
    ctx.save();
    ctx.beginPath();
    ctx.arc(px, py, radius + 3.2, 0, TWO_PI);
    ctx.fillStyle = fill;
    ctx.globalAlpha = 0.22;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.arc(px, py, radius, 0, TWO_PI);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = pal.bg;
    ctx.stroke();
    ctx.restore();
    return { x: px, y: py };
  };

  const placedLabels = [];
  const placeSmartLabel = (px, py, text, color) => {
    const font = `700 ${compact ? 8.5 : 9.2}px ${FONT_MONO}`;
    ctx.font = font;
    const tw = ctx.measureText(text).width + 8;
    const th = 14;
    const candidates = [
      { dx: 0, dy: -14 },
      { dx: 16, dy: 0 },
      { dx: -16, dy: 0 },
      { dx: 0, dy: 14 },
      { dx: 14, dy: -12 },
      { dx: -14, dy: 12 },
    ];
    let best = { x: px, y: py - 14 };
    for (const c of candidates) {
      const cx = clamp(px + c.dx, plotX + tw * 0.5 + 2, plotX + plotW - tw * 0.5 - 2);
      const cy = clamp(py + c.dy, plotY + th * 0.5 + 2, plotY + plotH - th * 0.5 - 2);
      const overlaps = placedLabels.some(
        (b) => Math.abs(cx - b.x) < (tw + b.w) * 0.5 + 2 && Math.abs(cy - b.y) < (th + b.h) * 0.5 + 2
      );
      if (!overlaps) {
        best = { x: cx, y: cy };
        break;
      }
    }
    placedLabels.push({ x: best.x, y: best.y, w: tw, h: th });
    drawPillTag(ctx, best.x, best.y, text, pal.bg, color, color, font);
  };

  const prevPt = lastStep && mulData.k >= 2 ? lastStep.prevPoint : null;
  if (prevPt && !isInfPoint(prevPt) && (prevPt.x !== baseP.x || prevPt.y !== baseP.y)) {
    const posPrev = drawKeyDot(prevPt, pal.accent, 4.8);
    placeSmartLabel(posPrev.x, posPrev.y, `${mulData.k - 1}P`, pal.accent);
  }

  const posP = drawKeyDot(baseP, pal.amber, 5.0);
  if (mulData.k === 1) {
    placeSmartLabel(posP.x, posP.y, 'P', pal.amber);
  } else if (!isInfPoint(curPt) && curPt.x === baseP.x && curPt.y === baseP.y) {
    placeSmartLabel(posP.x, posP.y, `P=${mulData.k}P`, pal.emerald);
  } else {
    placeSmartLabel(posP.x, posP.y, 'P', pal.amber);
  }

  if (!isInfPoint(curPt) && (mulData.k > 1 && (curPt.x !== baseP.x || curPt.y !== baseP.y))) {
    const posCur = drawKeyDot(curPt, pal.emerald, 5.4);
    placeSmartLabel(posCur.x, posCur.y, `${mulData.k}P`, pal.emerald);
  } else if (isInfPoint(curPt)) {
    drawPillTag(
      ctx,
      clamp(mapX(baseP.x), plotX + 44, plotX + plotW - 44),
      plotY + 13,
      `${mulData.k}P = 𝒪 (无穷远点)`,
      pal.bg,
      pal.crimson,
      pal.crimson,
      `700 ${compact ? 8.5 : 9.2}px ${FONT_MONO}`
    );
  }

  ctx.restore(); // end plot clip
  ctx.restore(); // end panel clip
}

function drawEcdlpScatterPanel(ctx, x0, y0, w, h, pal, eccGroup, mulData) {
  const compact = w < 290 || h < 235;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, y0, w, h);
  ctx.clip();

  const ord = mulData.order;
  const p = eccGroup.p;
  const cardH = compact ? 52 : 60;
  const chartH = Math.max(106, h - cardH - 8);

  // Title & Lagrange order badge
  ctx.font = `700 ${compact ? 10 : 11}px ${FONT_SANS}`;
  ctx.fillStyle = pal.ink2;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(compact ? 'ECDLP 散射 k ↦ x(kP)' : '离散对数单向散射 k ↦ x(kP)', x0 + 10, y0 + 7);

  ctx.font = `600 ${compact ? 8.5 : 9.5}px ${FONT_MONO}`;
  ctx.fillStyle = pal.emerald;
  ctx.textAlign = 'right';
  ctx.fillText(`ord(P)=${ord} | #E=${eccGroup.order}`, x0 + w - 10, y0 + 8);

  const padL = compact ? 30 : 36;
  const padR = 14;
  const padT = compact ? 24 : 28;
  const padB = compact ? 20 : 22;
  const plotX = x0 + padL;
  const plotY = y0 + padT;
  const plotW = Math.max(80, w - padL - padR);
  const plotH = Math.max(54, chartH - padT - padB);

  const maxK = Math.max(2, ord);
  const mapX = (kv) => plotX + ((kv - 1) / Math.max(1, maxK - 1)) * plotW;
  const mapY = (xv) => plotY + plotH - (xv / Math.max(1, p - 1)) * plotH;

  // Y gridlines (x-coordinate 0 .. p-1)
  const yStep = p <= 19 ? 4 : p <= 25 ? 5 : p <= 39 ? 8 : 10;
  ctx.font = `500 ${compact ? 8 : 9}px ${FONT_MONO}`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (let yv = 0; yv < p; yv += yStep) {
    const yy = mapY(yv);
    ctx.strokeStyle = yv === 0 ? pal.axis : pal.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(plotX, yy);
    ctx.lineTo(plotX + plotW, yy);
    ctx.stroke();
    ctx.fillStyle = pal.ink3;
    ctx.fillText(String(yv), plotX - 5, yy);
  }

  // Axes frame
  ctx.strokeStyle = pal.axis;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(plotX, plotY);
  ctx.lineTo(plotX, plotY + plotH);
  ctx.lineTo(plotX + plotW, plotY + plotH);
  ctx.stroke();

  // X ticks (scalar k)
  const xStep = ord <= 12 ? 2 : ord <= 24 ? 4 : ord <= 40 ? 8 : 10;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  for (let kv = 1; kv <= ord; kv += xStep) {
    const xx = mapX(kv);
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(xx, plotY);
    ctx.lineTo(xx, plotY + plotH);
    ctx.stroke();
    ctx.fillStyle = pal.ink3;
    ctx.fillText(String(kv), xx, plotY + plotH + 4);
  }
  // Ensure final ord tick is shown if far enough from previous
  if ((ord - 1) % xStep >= Math.ceil(xStep * 0.45)) {
    ctx.fillStyle = pal.ink3;
    ctx.fillText(String(ord), mapX(ord), plotY + plotH + 4);
  }

  // Chaotic connecting polyline for 1..ord-1
  const subPts = mulData.subgroupPoints; // index j-1 holds jP
  ctx.save();
  ctx.beginPath();
  let started = false;
  for (let j = 1; j <= ord; j++) {
    const pt = subPts[j - 1];
    if (!pt || pt.inf) {
      started = false;
      continue;
    }
    const xx = mapX(j);
    const yy = mapY(pt.x);
    if (!started) {
      ctx.moveTo(xx, yy);
      started = true;
    } else {
      ctx.lineTo(xx, yy);
    }
  }
  ctx.strokeStyle = pal.isDark ? 'rgba(129,140,248,0.34)' : 'rgba(67,56,202,0.26)';
  ctx.lineWidth = 1.25;
  ctx.stroke();
  ctx.restore();

  // Active prefix polyline 1..k
  ctx.save();
  ctx.beginPath();
  let startedAct = false;
  for (let j = 1; j <= Math.min(mulData.k, ord); j++) {
    const pt = subPts[j - 1];
    if (!pt || pt.inf) {
      startedAct = false;
      continue;
    }
    const xx = mapX(j);
    const yy = mapY(pt.x);
    if (!startedAct) {
      ctx.moveTo(xx, yy);
      startedAct = true;
    } else {
      ctx.lineTo(xx, yy);
    }
  }
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.restore();

  // Scatter dots
  for (let j = 1; j <= ord; j++) {
    const pt = subPts[j - 1];
    if (!pt || pt.inf) continue;
    const xx = mapX(j);
    const yy = mapY(pt.x);
    const active = j <= mulData.k;
    ctx.beginPath();
    ctx.arc(xx, yy, active ? 3.0 : 2.1, 0, TWO_PI);
    ctx.fillStyle = active ? pal.accent : pal.ink3;
    ctx.globalAlpha = active ? 0.92 : 0.42;
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Vertical guide + glowing marker at current k
  const curK = clamp(mulData.k, 1, ord);
  const curX = mapX(curK);
  ctx.save();
  ctx.strokeStyle = isInfPoint(mulData.result) ? pal.crimson : pal.emerald;
  ctx.lineWidth = 1.1;
  ctx.setLineDash([3, 3]);
  ctx.beginPath();
  ctx.moveTo(curX, plotY);
  ctx.lineTo(curX, plotY + plotH);
  ctx.stroke();
  ctx.setLineDash([]);

  if (!isInfPoint(mulData.result)) {
    const curY = mapY(mulData.result.x);
    ctx.beginPath();
    ctx.arc(curX, curY, 4.8, 0, TWO_PI);
    ctx.fillStyle = pal.emerald;
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = pal.bg;
    ctx.stroke();

    const tagText = `k=${curK}, x=${mulData.result.x}`;
    const tagFont = `700 ${compact ? 8.5 : 9.2}px ${FONT_MONO}`;
    ctx.font = tagFont;
    const tw = ctx.measureText(tagText).width + 10;
    const tx = clamp(curX, plotX + tw * 0.5 + 2, plotX + plotW - tw * 0.5 - 2);
    const ty = curY > plotY + 24 ? curY - 14 : curY + 14;
    drawPillTag(ctx, tx, ty, tagText, pal.bg, pal.emerald, pal.emerald, tagFont);
  } else {
    drawPillTag(
      ctx,
      clamp(curX, plotX + 34, plotX + plotW - 34),
      plotY + 12,
      `k=${curK} → 𝒪`,
      pal.bg,
      pal.crimson,
      pal.crimson,
      `700 ${compact ? 8.5 : 9.2}px ${FONT_MONO}`
    );
  }
  ctx.restore();

  // Bottom complexity & Lagrange divisibility card
  const cardX = x0 + 10;
  const cardY = y0 + chartH + 4;
  const cardW = w - 20;
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH - 4, 8);
  ctx.fillStyle = pal.bgSubtle;
  ctx.fill();
  ctx.strokeStyle = pal.grid;
  ctx.lineWidth = 1;
  ctx.stroke();

  const ops = mulData.doubleAndAddOps;
  const lagrangeQ = eccGroup.order / ord;
  const padInnerX = cardX + 9;
  const r1Y = cardY + (compact ? 15 : 17);
  const r2Y = cardY + (compact ? 34 : 38);

  const narrowCard = cardW < 340;
  ctx.font = `700 ${compact ? 8.5 : 9.5}px ${FONT_MONO}`;
  ctx.fillStyle = pal.accent;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    narrowCard
      ? `Double-and-Add: ${ops.doublings}倍+${ops.additions}加=${ops.totalOps}步 (${ops.binary}₂)`
      : `正向 Double-and-Add: ${ops.doublings}倍点 + ${ops.additions}加法 = ${ops.totalOps}步 (k=${ops.binary}₂)`,
    padInnerX,
    r1Y
  );

  ctx.font = `600 ${compact ? 8.5 : 9.2}px ${FONT_SANS}`;
  ctx.fillStyle = pal.emerald;
  ctx.fillText(
    narrowCard
      ? `逆向 ECDLP 无规律 · ord(P)=${ord} ∣ #E=${eccGroup.order} (${lagrangeQ}×)`
      : `逆向 ECDLP 无单调性可循 · 拉格朗日定理: ord(P)=${ord} ∣ #E=${eccGroup.order} (${lagrangeQ}×)`,
    padInnerX,
    r2Y
  );

  ctx.restore();
}

function drawModeEcc(ctx, width, height, pal, state, eccGroup, mulData) {
  ctx.fillStyle = pal.bg;
  ctx.fillRect(0, 0, width, height);

  if (width >= 520) {
    const leftW = Math.round(width * 0.51);
    const rightW = width - leftW;
    drawEccGridPanel(ctx, 0, 0, leftW, height, pal, state, eccGroup, mulData);

    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(leftW + 0.5, 8);
    ctx.lineTo(leftW + 0.5, height - 8);
    ctx.stroke();

    drawEcdlpScatterPanel(ctx, leftW, 0, rightW, height, pal, eccGroup, mulData);
  } else {
    const topH = Math.round(height * 0.54);
    const botH = height - topH;
    drawEccGridPanel(ctx, 0, 0, width, topH, pal, state, eccGroup, mulData);

    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(8, topH + 0.5);
    ctx.lineTo(width - 8, topH + 0.5);
    ctx.stroke();

    drawEcdlpScatterPanel(ctx, 0, topH, width, botH, pal, eccGroup, mulData);
  }
}

// ============================================================================
// Interactive Lab Mount & Lifecycle
// ============================================================================

export function mountRsaEccLab(containerEl) {
  ensureLocalStyles();

  const shell = createLabShell(containerEl, {
    title: '实时仿真 · RSA 陷门模幂与有限域椭圆曲线群律',
    badge: '数论密码 / 有限域群',
    formula: FORMULA_RSA,
    hint: HINT_RSA,
    stageClass: 'af-sb-stage--lab af-rsa-stage',
  });

  // Insert dual-mode tab bar inside header
  const tabBar = document.createElement('div');
  tabBar.className = 'af-sb-tabs';
  tabBar.innerHTML = `
    <button type="button" class="af-sb-tab is-active" data-mode="rsa">RSA 陷门模幂与欧拉群</button>
    <button type="button" class="af-sb-tab" data-mode="ecc">有限域椭圆曲线群 E(𝔽_p)</button>
  `;
  const badgeEl = shell.headEl.querySelector('.af-sb-badge');
  shell.headEl.insertBefore(tabBar, badgeEl);

  const secCurve = securityEquivalenceCurve();

  const initRsaPreset = RSA_PRESETS[0];
  const initEccPreset = ECC_PRESETS[0];

  const state = {
    mode: 'rsa',
    // Mode A (RSA)
    rsaPresetId: initRsaPreset.id,
    p: initRsaPreset.p,
    q: initRsaPreset.q,
    e: initRsaPreset.defaultE,
    m: initRsaPreset.defaultM,
    playingRsa: true,
    rsaPhase: 0.22,
    // Mode B (ECC)
    eccPresetId: initEccPreset.id,
    eccA: initEccPreset.a,
    eccB: initEccPreset.b,
    eccP: initEccPreset.p,
    basePoint: { ...initEccPreset.defaultP, inf: false },
    eccK: 4,
    playingEcc: true,
    eccStepTimer: 0,
    eccHitBox: null,
  };

  // Cache current ECC group enumeration
  let cachedEccGroup = enumerateEccPoints(state.eccA, state.eccB, state.eccP);

  function pickValidBasePoint(group, preferred) {
    if (preferred) {
      const exact = group.points.find((pt) => pt.x === preferred.x && pt.y === preferred.y);
      if (exact) return { x: exact.x, y: exact.y, inf: false };
    }
    // Fallback: pick a point with maximum cyclic order
    let bestPt = group.points[0] || ECC_INFINITY;
    let bestOrd = 0;
    for (const pt of group.points) {
      const ord = eccScalarMul(1, pt, group.a, group.p).order;
      if (ord > bestOrd) {
        bestOrd = ord;
        bestPt = pt;
      }
      if (bestOrd === group.order) break;
    }
    return { x: bestPt.x, y: bestPt.y, inf: false };
  }

  state.basePoint = pickValidBasePoint(cachedEccGroup, initEccPreset.defaultP);
  const initMul = eccScalarMul(state.eccK, state.basePoint, state.eccA, state.eccP);

  // Build controls for both modes
  shell.controlsEl.innerHTML = `
    <div class="af-sb-presets" data-panel="rsa">
      ${RSA_PRESETS.map(
        (pr) =>
          `<button type="button" class="af-sb-btn${pr.id === state.rsaPresetId ? ' is-active' : ''}" data-rsa-preset="${pr.id}">${pr.label}</button>`
      ).join('')}
      <button type="button" class="af-sb-btn is-on" data-act="play-rsa">❚❚ 暂停动画</button>
    </div>
    <div class="af-sb-presets" data-panel="rsa" data-role="exp-group"></div>
    <div class="af-sb-ctrl" data-panel="rsa">
      <label for="af-rsa-m">明文消息 m</label>
      <input id="af-rsa-m" type="range" min="2" max="${state.p * state.q - 2}" step="1" value="${state.m}" />
      <span class="af-sb-val" data-val="m">${state.m}</span>
    </div>

    <div class="af-sb-presets" data-panel="ecc" style="display:none">
      ${ECC_PRESETS.map(
        (ep) =>
          `<button type="button" class="af-sb-btn${ep.id === state.eccPresetId ? ' is-active' : ''}" data-ecc-preset="${ep.id}">${ep.label}</button>`
      ).join('')}
      <button type="button" class="af-sb-btn is-on" data-act="play-ecc">❚❚ 暂停倍点</button>
    </div>
    <div class="af-sb-ctrl" data-panel="ecc" style="display:none">
      <label for="af-ecc-k">私钥标量 k</label>
      <input id="af-ecc-k" type="range" min="1" max="${initMul.order}" step="1" value="${state.eccK}" />
      <span class="af-sb-val" data-val="k">${state.eccK}</span>
    </div>
  `;

  const tabBtns = tabBar.querySelectorAll('.af-sb-tab');
  const rsaPanels = shell.controlsEl.querySelectorAll('[data-panel="rsa"]');
  const eccPanels = shell.controlsEl.querySelectorAll('[data-panel="ecc"]');

  const rsaPresetBtns = shell.controlsEl.querySelectorAll('[data-rsa-preset]');
  const expGroupEl = shell.controlsEl.querySelector('[data-role="exp-group"]');
  const playRsaBtn = shell.controlsEl.querySelector('[data-act="play-rsa"]');
  const mSlider = shell.controlsEl.querySelector('#af-rsa-m');
  const mValEl = shell.controlsEl.querySelector('[data-val="m"]');

  const eccPresetBtns = shell.controlsEl.querySelectorAll('[data-ecc-preset]');
  const playEccBtn = shell.controlsEl.querySelector('[data-act="play-ecc"]');
  const kSlider = shell.controlsEl.querySelector('#af-ecc-k');
  const kValEl = shell.controlsEl.querySelector('[data-val="k"]');

  let rafId = 0;
  let lastTs = 0;
  let disposed = false;

  function renderExponentButtons() {
    const phi = (state.p - 1) * (state.q - 1);
    const validExps = getValidPublicExponents(phi);
    if (!validExps.includes(state.e)) {
      state.e = validExps.includes(17) ? 17 : validExps[0];
    }
    expGroupEl.innerHTML =
      `<span class="af-rsa-ctrl-label">公钥指数 e:</span>` +
      validExps
        .map(
          (ev) =>
            `<button type="button" class="af-sb-btn${ev === state.e ? ' is-active' : ''}" data-exp="${ev}">e=${ev}</button>`
        )
        .join('');
    expGroupEl.querySelectorAll('[data-exp]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.e = Number(btn.dataset.exp);
        state.rsaPhase = 0;
        expGroupEl.querySelectorAll('[data-exp]').forEach((b) => {
          b.classList.toggle('is-active', Number(b.dataset.exp) === state.e);
        });
        redraw();
      });
    });
  }

  renderExponentButtons();

  function syncEccKSlider(order) {
    kSlider.max = String(Math.max(1, order));
    state.eccK = clamp(state.eccK, 1, Math.max(1, order));
    kSlider.value = String(state.eccK);
    kValEl.textContent = String(state.eccK);
  }

  function updateMetrics(rsa, eccGroup, mulData) {
    if (state.mode === 'rsa' && rsa && rsa.valid) {
      shell.metricsEl.innerHTML = `
        <span class="af-sb-metric">模数 N=p·q<strong>${rsa.N} (${rsa.p}×${rsa.q})</strong></span>
        <span class="af-sb-metric">欧拉函数 φ(N)<strong>${rsa.phi}</strong></span>
        <span class="af-sb-metric af-sb-metric--accent">私钥 d<strong>${rsa.d}</strong></span>
        <span class="af-sb-metric af-sb-metric--amber">密文 c = mᵉ mod N<strong>${rsa.c}</strong></span>
        <span class="af-sb-metric af-sb-metric--emerald">验算 cᵈ mod N<strong>${rsa.mDecrypted} ${rsa.roundTripOk ? '= m ✓' : '✗'}</strong></span>
      `;
    } else if (state.mode === 'ecc' && eccGroup && mulData) {
      const pTxt = `(${mulData.P.x}, ${mulData.P.y})`;
      const kPTxt = isInfPoint(mulData.result)
        ? '𝒪 (无穷远点)'
        : `(${mulData.result.x}, ${mulData.result.y})`;
      const kPClass = isInfPoint(mulData.result) ? 'af-sb-metric--crimson' : 'af-sb-metric--emerald';
      shell.metricsEl.innerHTML = `
        <span class="af-sb-metric af-sb-metric--amber">基点 P (画布可点选)<strong>${pTxt}</strong></span>
        <span class="af-sb-metric ${kPClass}">倍点 ${mulData.k}P<strong>${kPTxt}</strong></span>
        <span class="af-sb-metric af-sb-metric--accent">群阶 #E(𝔽_${eccGroup.p})<strong>${eccGroup.order} (Hasse ${eccGroup.hasseOk ? '✓' : '✗'})</strong></span>
        <span class="af-sb-metric">子群阶 ord(P)<strong>${mulData.order} (${eccGroup.order / mulData.order}×整除)</strong></span>
      `;
    }
  }

  function redraw() {
    if (disposed) return;
    const pal = readThemePalette();
    const { ctx, width, height } = setupCanvasContext(shell.canvas);

    if (state.mode === 'rsa') {
      const rsa = computeRsaState(state.p, state.q, state.e, state.m);
      if (rsa.valid) {
        drawModeRsa(ctx, width, height, pal, state, rsa, secCurve);
        updateMetrics(rsa, null, null);
      }
    } else {
      const mulData = eccScalarMul(state.eccK, state.basePoint, state.eccA, state.eccP);
      syncEccKSlider(mulData.order);
      drawModeEcc(ctx, width, height, pal, state, cachedEccGroup, mulData);
      updateMetrics(null, cachedEccGroup, mulData);
    }
  }

  function switchMode(nextMode) {
    if (state.mode === nextMode) return;
    state.mode = nextMode;
    tabBtns.forEach((btn) => btn.classList.toggle('is-active', btn.dataset.mode === nextMode));
    rsaPanels.forEach((el) => {
      el.style.display = nextMode === 'rsa' ? '' : 'none';
    });
    eccPanels.forEach((el) => {
      el.style.display = nextMode === 'ecc' ? '' : 'none';
    });

    shell.setFormula(nextMode === 'rsa' ? FORMULA_RSA : FORMULA_ECC);
    shell.setHint(nextMode === 'rsa' ? HINT_RSA : HINT_ECC);
    shell.canvas.style.cursor = nextMode === 'ecc' ? 'crosshair' : 'default';
    redraw();
  }

  // Event bindings: Tabs
  tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => switchMode(btn.dataset.mode));
  });

  // Event bindings: Mode A (RSA)
  rsaPresetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const preset = RSA_PRESETS.find((pr) => pr.id === btn.dataset.rsaPreset);
      if (!preset) return;
      state.rsaPresetId = preset.id;
      state.p = preset.p;
      state.q = preset.q;
      state.e = preset.defaultE;
      state.m = preset.defaultM;
      state.rsaPhase = 0;

      const N = state.p * state.q;
      mSlider.min = '2';
      mSlider.max = String(N - 2);
      mSlider.value = String(state.m);
      mValEl.textContent = String(state.m);

      rsaPresetBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.rsaPreset === preset.id));
      renderExponentButtons();
      redraw();
    });
  });

  playRsaBtn.addEventListener('click', () => {
    state.playingRsa = !state.playingRsa;
    playRsaBtn.textContent = state.playingRsa ? '❚❚ 暂停动画' : '▶ 播放动画';
    playRsaBtn.classList.toggle('is-on', state.playingRsa);
  });

  mSlider.addEventListener('input', () => {
    state.m = Number(mSlider.value);
    mValEl.textContent = String(state.m);
    state.rsaPhase = 0.25;
    redraw();
  });

  // Event bindings: Mode B (ECC)
  eccPresetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const preset = ECC_PRESETS.find((ep) => ep.id === btn.dataset.eccPreset);
      if (!preset) return;
      state.eccPresetId = preset.id;
      state.eccA = preset.a;
      state.eccB = preset.b;
      state.eccP = preset.p;
      cachedEccGroup = enumerateEccPoints(state.eccA, state.eccB, state.eccP);
      state.basePoint = pickValidBasePoint(cachedEccGroup, preset.defaultP);
      state.eccK = 4;
      state.eccStepTimer = 0;

      eccPresetBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.eccPreset === preset.id));
      const mulData = eccScalarMul(state.eccK, state.basePoint, state.eccA, state.eccP);
      syncEccKSlider(mulData.order);
      redraw();
    });
  });

  playEccBtn.addEventListener('click', () => {
    state.playingEcc = !state.playingEcc;
    playEccBtn.textContent = state.playingEcc ? '❚❚ 暂停倍点' : '▶ 播放倍点';
    playEccBtn.classList.toggle('is-on', state.playingEcc);
  });

  kSlider.addEventListener('input', () => {
    state.eccK = Number(kSlider.value);
    kValEl.textContent = String(state.eccK);
    state.playingEcc = false;
    playEccBtn.textContent = '▶ 播放倍点';
    playEccBtn.classList.remove('is-on');
    redraw();
  });

  // Canvas pointer click to select base point P in Mode B
  const findNearestEccPoint = (clientX, clientY, maxDist = 20) => {
    const hb = state.eccHitBox;
    if (!hb || state.mode !== 'ecc') return null;
    const rect = shell.canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    if (x < hb.x0 || x > hb.x0 + hb.w || y < hb.y0 || y > hb.y0 + hb.h) return null;

    let best = null;
    let bestD2 = maxDist * maxDist;
    for (const pt of hb.points) {
      const px = hb.mapX(pt.x);
      const py = hb.mapY(pt.y);
      const d2 = (px - x) * (px - x) + (py - y) * (py - y);
      if (d2 < bestD2) {
        bestD2 = d2;
        best = pt;
      }
    }
    return best;
  };

  const onPointerDown = (ev) => {
    if (state.mode !== 'ecc') return;
    const nearest = findNearestEccPoint(ev.clientX, ev.clientY, 22);
    if (!nearest) return;
    state.basePoint = { x: nearest.x, y: nearest.y, inf: false };
    const mulData = eccScalarMul(state.eccK, state.basePoint, state.eccA, state.eccP);
    state.eccK = clamp(state.eccK, 1, mulData.order);
    syncEccKSlider(mulData.order);
    redraw();
  };

  const onPointerMove = (ev) => {
    if (state.mode !== 'ecc') return;
    const nearest = findNearestEccPoint(ev.clientX, ev.clientY, 16);
    shell.canvas.style.cursor = nearest ? 'pointer' : 'default';
  };

  shell.canvas.addEventListener('pointerdown', onPointerDown);
  shell.canvas.addEventListener('pointermove', onPointerMove);

  // Animation loop
  function tick(ts) {
    if (disposed) return;
    const dt = lastTs ? Math.min(0.06, Math.max(0, (ts - lastTs) / 1000)) : 0.016;
    lastTs = ts;

    let needsRedraw = false;
    if (state.mode === 'rsa' && state.playingRsa) {
      state.rsaPhase = (state.rsaPhase + dt * 0.165) % 1;
      needsRedraw = true;
    } else if (state.mode === 'ecc' && state.playingEcc) {
      state.eccStepTimer += dt;
      if (state.eccStepTimer >= 1.15) {
        state.eccStepTimer = 0;
        const maxOrd = Math.max(1, Number(kSlider.max) || 1);
        state.eccK = state.eccK >= maxOrd ? 1 : state.eccK + 1;
        kSlider.value = String(state.eccK);
        kValEl.textContent = String(state.eccK);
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
    shell.canvas.removeEventListener('pointermove', onPointerMove);
    unbindObservers();
  };
}

export const RSA_ECC_LAB = {
  rsa_ecc: {
    title: '实时仿真 · RSA 陷门模幂与有限域椭圆曲线群律',
    badge: '数论密码 / 有限域群',
    mount: mountRsaEccLab,
  },
};
