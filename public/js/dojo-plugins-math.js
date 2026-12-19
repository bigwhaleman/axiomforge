// 数理经纬 · AxiomForge V4.0 — 数学第一性原理道场新题型插件
// 注册三种确定性纯前端判分题型：
//   1. proof_bug              — 伪证明逐行抓虫（定位首处逻辑断裂 + 归因）
//   2. axiom_ablation         — 公理删减推崩塌（删去公理后推演结构/定理崩塌后果）
//   3. counterexample_builder — 反例参数/特征构造器（滑块/槽位实时构造并确定性校验）

import { registerQuestionKind } from './core/dojo-engine.js';

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderText(text, mathRender) {
  const s = String(text ?? '');
  if (!s) return '';
  if (typeof mathRender === 'function') {
    try {
      return mathRender(s);
    } catch {
      return escapeHtml(s);
    }
  }
  return escapeHtml(s);
}

function renderLatexInline(latex, mathRender) {
  const raw = String(latex ?? '').trim();
  if (!raw) return '';
  const wrapped = raw.includes('$') ? raw : `$${raw}$`;
  return renderText(wrapped, mathRender);
}

function emitChange(onChange, payload) {
  if (!onChange) return;
  if (typeof onChange.onChange === 'function') {
    onChange.onChange(payload);
  } else if (typeof onChange === 'function') {
    onChange(payload);
  }
}

function emitSubmit(onChange, payload) {
  if (!onChange) return null;
  if (typeof onChange.onSubmit === 'function') {
    return onChange.onSubmit(payload);
  }
  if (typeof onChange === 'function') {
    onChange(payload);
  }
  return null;
}

// ============================================================================
// Pure Mathematical Helpers (Zero eval, 100% Deterministic)
// ============================================================================

function intGcd(a, b) {
  let x = Math.abs(Math.round(Number(a) || 0));
  let y = Math.abs(Math.round(Number(b) || 0));
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x;
}

function isPrimeInt(n) {
  const k = Math.round(Number(n));
  if (!Number.isFinite(k) || k < 2) return false;
  if (k === 2 || k === 3) return true;
  if (k % 2 === 0 || k % 3 === 0) return false;
  for (let i = 5; i * i <= k; i += 6) {
    if (k % i === 0 || k % (i + 2) === 0) return false;
  }
  return true;
}

function isPrimePower(n) {
  let k = Math.round(Number(n));
  if (!Number.isFinite(k) || k < 2) return false;
  for (let p = 2; p * p <= k; p += 1) {
    if (k % p === 0) {
      while (k % p === 0) k /= p;
      return k === 1;
    }
  }
  return true; // k itself is prime
}

function numVal(obj, key, fallback = 0) {
  const v = Number(obj?.[key]);
  return Number.isFinite(v) ? v : fallback;
}

function approxEq(a, b, eps = 1e-6) {
  return Math.abs(a - b) <= eps;
}

function makeCheck(label, pass, detail) {
  return { label, pass: Boolean(pass), detail: String(detail || '') };
}

// ============================================================================
// Deterministic Counterexample Predicate Evaluator
// ============================================================================

const NUMERIC_RULE_EVALUATORS = {
  mat2_zero_divisor(v) {
    const a11 = numVal(v, 'a11'), a12 = numVal(v, 'a12'), a21 = numVal(v, 'a21'), a22 = numVal(v, 'a22');
    const b11 = numVal(v, 'b11'), b12 = numVal(v, 'b12'), b21 = numVal(v, 'b21'), b22 = numVal(v, 'b22');
    const aNonZero = !(approxEq(a11, 0) && approxEq(a12, 0) && approxEq(a21, 0) && approxEq(a22, 0));
    const bNonZero = !(approxEq(b11, 0) && approxEq(b12, 0) && approxEq(b21, 0) && approxEq(b22, 0));
    const c11 = a11 * b11 + a12 * b21;
    const c12 = a11 * b12 + a12 * b22;
    const c21 = a21 * b11 + a22 * b21;
    const c22 = a21 * b12 + a22 * b22;
    const abZero = approxEq(c11, 0) && approxEq(c12, 0) && approxEq(c21, 0) && approxEq(c22, 0);
    const checks = [
      makeCheck('A ≠ 0', aNonZero, aNonZero ? '矩阵 A 非零' : '矩阵 A 全为零，不能作为零因子反例'),
      makeCheck('B ≠ 0', bNonZero, bNonZero ? '矩阵 B 非零' : '矩阵 B 全为零，不能作为零因子反例'),
      makeCheck('AB = 0', abZero, abZero ? 'AB 严格为零矩阵' : `当前 AB = [[${c11}, ${c12}], [${c21}, ${c22}]] ≠ 0`),
    ];
    return {
      pass: aNonZero && bNonZero && abZero,
      checks,
      preview: `AB = [[${c11}, ${c12}], [${c21}, ${c22}]]`,
    };
  },

  mat2_defective(v) {
    const a = numVal(v, 'a'), b = numVal(v, 'b'), c = numVal(v, 'c'), d = numVal(v, 'd');
    const disc = (a - d) * (a - d) + 4 * b * c;
    const repeatedEig = approxEq(disc, 0);
    const notScalar = !(approxEq(b, 0) && approxEq(c, 0) && approxEq(a, d));
    const checks = [
      makeCheck('特征值重合 Δ=(a-d)²+4bc = 0', repeatedEig, repeatedEig ? `Δ = 0，二重特征值 λ = ${(a + d) / 2}` : `当前判别式 Δ = ${disc.toFixed(2)} ≠ 0，特征值相异必可对角化`),
      makeCheck('非标量矩阵 (A ≠ λI)', notScalar, notScalar ? '几何重数为 1 < 代数重数 2，不可对角化' : '当前为标量矩阵 λI，天然可对角化'),
    ];
    return {
      pass: repeatedEig && notScalar,
      checks,
      preview: `A = [[${a}, ${b}], [${c}, ${d}]], Δ = ${disc.toFixed(2)}`,
    };
  },

  mod_cancel_fail(v) {
    const a = Math.round(numVal(v, 'a'));
    const b = Math.round(numVal(v, 'b'));
    const c = Math.round(numVal(v, 'c'));
    const m = Math.round(numVal(v, 'm'));
    const validM = m >= 2;
    const mod = (x) => ((x % m) + m) % m;
    const aNeqB = validM && mod(a) !== mod(b);
    const cNonZero = validM && mod(c) !== 0;
    const prodEq = validM && mod(a * c) === mod(b * c);
    const checks = [
      makeCheck('c ≢ 0 (mod m)', cNonZero, cNonZero ? `${c} ≢ 0 (mod ${m})` : `c 在模 ${m} 下为 0，违背题设前提`),
      makeCheck('a ≢ b (mod m)', aNeqB, aNeqB ? `${a} ≢ ${b} (mod ${m})` : `a 与 b 模 ${m} 同余，未击穿结论`),
      makeCheck('ac ≡ bc (mod m)', prodEq, prodEq ? `${a * c} ≡ ${b * c} (mod ${m}) 成立！` : `${a * c} mod ${m} = ${validM ? mod(a * c) : '?'} ≠ ${validM ? mod(b * c) : '?'}`),
    ];
    return {
      pass: validM && aNeqB && cNonZero && prodEq,
      checks,
      preview: `${a}×${c} ≡ ${validM ? mod(a * c) : '?'}, ${b}×${c} ≡ ${validM ? mod(b * c) : '?'} (mod ${m})`,
    };
  },

  euler_poly_composite(v) {
    const n = Math.round(numVal(v, 'n'));
    const val = n * n + n + 41;
    const nonNeg = n >= 0;
    const composite = val > 1 && !isPrimeInt(val);
    const checks = [
      makeCheck('n 为非负整数', nonNeg, `当前 n = ${n}`),
      makeCheck('f(n) = n² + n + 41 为合数', composite, composite ? `f(${n}) = ${val} 是合数，成功击穿！` : `f(${n}) = ${val} 依然是素数`),
    ];
    return {
      pass: nonNeg && composite,
      checks,
      preview: `f(${n}) = ${val} (${composite ? '合数' : '素数'})`,
    };
  },

  finite_field_order_invalid(v) {
    const q = Math.round(numVal(v, 'q'));
    const ge2 = q >= 2;
    const notPP = ge2 && !isPrimePower(q);
    const checks = [
      makeCheck('阶数 q ≥ 2', ge2, `当前 q = ${q}`),
      makeCheck('q 不是素数幂 pⁿ', notPP, notPP ? `${q} 含至少两个不同素因子，不存在 ${q} 阶有限域！` : `${q} 是素数幂，存在唯一有限域 F_${q}`),
    ];
    return {
      pass: ge2 && notPP,
      checks,
      preview: `q = ${q} → ${notPP ? '非素数幂（无有限域）' : '素数幂（存在有限域）'}`,
    };
  },

  p_series_cond_conv(v) {
    const p = numVal(v, 'p');
    const convAlt = p > 0;
    const divAbs = p <= 1;
    const checks = [
      makeCheck('交错级数收敛 (p > 0)', convAlt, convAlt ? `p = ${p} > 0，通项单调趋零满足莱布尼茨判别法` : `p = ${p} ≤ 0，通项不趋零，原级数发散`),
      makeCheck('绝对级数发散 (p ≤ 1)', divAbs, divAbs ? `p = ${p} ≤ 1，∑ 1/n^p 发散，故仅条件收敛！` : `p = ${p} > 1，级数绝对收敛，不能重排改和`),
    ];
    return {
      pass: convAlt && divAbs,
      checks,
      preview: `∑ (-1)ⁿ / n^(${p})`,
    };
  },

  lp_non_convex_triangle(v) {
    const p = numVal(v, 'p');
    const pos = p > 0;
    const sumNorm = pos ? Math.pow(2, 1 / p) : Infinity;
    const failsTri = pos && p < 1;
    const checks = [
      makeCheck('指数 p > 0', pos, `p = ${p}`),
      makeCheck('打破三角不等式 ‖e₁+e₂‖ₚ > ‖e₁‖ₚ + ‖e₂‖ₚ', failsTri, failsTri ? `‖(1,1)‖_${p} = ${sumNorm.toFixed(2)} > 2 = 1 + 1，单位球内凹非凸！` : `‖(1,1)‖_${p} = ${sumNorm.toFixed(2)} ≤ 2，仍满足闵可夫斯基三角不等式`),
    ];
    return {
      pass: failsTri,
      checks,
      preview: `‖(1,1)‖_${p} = ${Number.isFinite(sumNorm) ? sumNorm.toFixed(2) : '∞'} vs ‖e₁‖+‖e₂‖ = 2`,
    };
  },

  non_euclid_angle_sum(v) {
    const K = numVal(v, 'K');
    const area = numVal(v, 'area');
    const sumDeg = 180 + (K * area * 180) / Math.PI;
    const nonFlat = Math.abs(K) >= 0.05;
    const validTri = area > 0 && sumDeg > 1 && sumDeg < 539;
    const neq180 = Math.abs(sumDeg - 180) >= 2;
    const checks = [
      makeCheck('非零常曲率 K ≠ 0', nonFlat, nonFlat ? `K = ${K}（${K < 0 ? '双曲几何' : '球面几何'}）` : 'K = 0 为平直欧氏几何'),
      makeCheck('合法测地三角形面积与内角和', validTri, validTri ? `内角和 = ${sumDeg.toFixed(1)}°` : `当前参数超出合法测地三角形内角和范围 (0°, 540°)`),
      makeCheck('内角和严格偏离 180°', neq180, neq180 ? `偏离量 ${(sumDeg - 180).toFixed(1)}° ≠ 0` : '内角和等于 180°'),
    ];
    return {
      pass: nonFlat && validTri && neq180,
      checks,
      preview: `α+β+γ = 180° + K·Area = ${sumDeg.toFixed(1)}°`,
    };
  },

  laplace_fvt_fail(v) {
    const sigma = numVal(v, 'sigma');
    const breaks = sigma >= 0;
    const checks = [
      makeCheck('极点实部 Re(p) ≥ 0（违背开左半平面条件）', breaks, breaks ? `极点在 s = ${sigma}，时域 e^(${sigma}t) 不收敛（发散或常值振荡），终值定理给假结论！` : `极点实部 ${sigma} < 0 严格稳定，终值定理成立`),
    ];
    return {
      pass: breaks,
      checks,
      preview: `F(s) = 1/(s - (${sigma})), 极点 Re(p) = ${sigma}`,
    };
  },

  nyquist_aliasing(v) {
    const fSig = numVal(v, 'fSig');
    const fSample = numVal(v, 'fSample');
    const validPos = fSig > 0 && fSample > 0;
    const aliased = validPos && fSample <= 2 * fSig;
    const checks = [
      makeCheck('违反奈奎斯特下界 fₛ ≤ 2 f_max', aliased, aliased ? `fₛ = ${fSample} Hz ≤ 2×${fSig} = ${2 * fSig} Hz，高频折叠发生不可逆混叠！` : `fₛ = ${fSample} Hz > ${2 * fSig} Hz，满足奈奎斯特无损重建条件`),
    ];
    return {
      pass: aliased,
      checks,
      preview: `f_max = ${fSig} Hz, 奈奎斯特门槛 = ${2 * fSig} Hz, 当前 fₛ = ${fSample} Hz`,
    };
  },

  cauchy_heavy_tail_alpha(v) {
    const alpha = numVal(v, 'alpha');
    const valid = alpha > 0 && alpha < 2;
    const checks = [
      makeCheck('稳定分布尾指数 0 < α < 2（方差发散至 ∞）', valid, valid ? `α = ${alpha} < 2 导致二阶矩 ∞，经典 CLT 高斯极限崩溃${alpha <= 1 ? '（且期望亦不存在，连大数定律也失效！）' : ''}` : `α = ${alpha} ≥ 2 具有有限方差，经典 CLT 依然成立`),
    ];
    return {
      pass: valid,
      checks,
      preview: `幂律尾指数 α = ${alpha} → ${valid ? '方差 = ∞（CLT 失效）' : '方差有限（CLT 成立）'}`,
    };
  },

  bayes_base_rate_trap(v) {
    const prevPct = numVal(v, 'prevPct'); // 0.05..20 (%)
    const fpPct = numVal(v, 'fpPct');     // 0.5..10 (%)
    const sens = 0.99;
    const pD = prevPct / 100;
    const fp = fpPct / 100;
    const post = (sens * pD) / (sens * pD + fp * (1 - pD));
    const breaks = pD > 0 && fp > 0 && post < 0.25;
    const checks = [
      makeCheck('阳性后验概率 P(患病|阳性) < 25%', breaks, breaks ? `尽管灵敏度高达 99%，后验真阳性率仅为 ${(post * 100).toFixed(1)}% < 25%，彻底击穿“99%检测准⇒99%患病”谬误！` : `当前后验真阳性率高达 ${(post * 100).toFixed(1)}%，尚未凸显罕见病基础率陷阱（请调低患病率或调高假阳性率）`),
    ];
    return {
      pass: breaks,
      checks,
      preview: `患病率 ${prevPct}%, 假阳性率 ${fpPct}% ⇒ P(患病|+) = ${(post * 100).toFixed(1)}%`,
    };
  },

  ito_vol_drag(v) {
    const mu = numVal(v, 'mu');
    const sigma = numVal(v, 'sigma');
    const posDrift = mu > 0;
    const logDrift = mu - 0.5 * sigma * sigma;
    const decays = logDrift < 0;
    const checks = [
      makeCheck('期望收益率 μ > 0', posDrift, posDrift ? `μ = ${(mu * 100).toFixed(0)}% > 0，故 E[S_t] = S₀e^(μt) → +∞` : '需满足题设 μ > 0'),
      makeCheck('对数有效漂移 μ - ½σ² < 0', decays, decays ? `μ - ½σ² = ${(logDrift * 100).toFixed(1)}% < 0，几乎必然 S_t → 0！` : `当前 μ - ½σ² = +${(logDrift * 100).toFixed(1)}% ≥ 0，轨道仍增长（请增大波动率 σ 或降低 μ）`),
    ];
    return {
      pass: posDrift && decays,
      checks,
      preview: `μ = ${(mu * 100).toFixed(0)}%, ½σ² = ${(0.5 * sigma * sigma * 100).toFixed(1)}% ⇒ 净对数漂移 ${(logDrift * 100).toFixed(1)}%`,
    };
  },

  shannon_over_capacity(v) {
    const eps = numVal(v, 'eps');
    const R = numVal(v, 'R');
    const cap = 1 - eps;
    const valid = eps > 0 && eps < 1 && R > cap;
    const checks = [
      makeCheck('传输码率 R 严格超过信道容量 C = 1 - ε', valid, valid ? `R = ${R.toFixed(2)} > C = ${cap.toFixed(2)}，突破香农强逆红线，长码块误码率必趋向 1！` : `当前 R = ${R.toFixed(2)} ≤ C = ${cap.toFixed(2)}，处于香农可达可靠通信区内`),
    ];
    return {
      pass: valid,
      checks,
      preview: `BEC 容量 C = 1 - ${eps.toFixed(2)} = ${cap.toFixed(2)} vs 码率 R = ${R.toFixed(2)}`,
    };
  },

  knapsack_greedy_fail(v) {
    const W = numVal(v, 'W');
    const w1 = numVal(v, 'w1');
    const v1 = numVal(v, 'v1');
    const w2 = numVal(v, 'w2');
    const v2 = numVal(v, 'v2');
    const fit1 = w1 <= W && w1 > 0;
    const fit22 = 2 * w2 <= W && w2 > 0;
    const mutex = w1 + w2 > W;
    const greedyPrefers1 = fit1 && fit22 && v1 / w1 > v2 / w2;
    const dpBeatsGreedy = 2 * v2 > v1;
    const checks = [
      makeCheck('大件与两小件各自装得下且互斥', fit1 && fit22 && mutex, fit1 && fit22 && mutex ? `w₁=${w1}≤${W}, 2w₂=${2 * w2}≤${W}, w₁+w₂=${w1 + w2}>${W}` : `需满足 w₁≤W、2w₂≤W 且 w₁+w₂>W`),
      makeCheck('大件性价比更高 (v₁/w₁ > v₂/w₂)', greedyPrefers1, greedyPrefers1 ? `大件性价比 ${(v1 / w1).toFixed(2)} > 小件 ${(v2 / w2).toFixed(2)}，贪心必先选大件` : `大件性价比 ${(v1 / (w1 || 1)).toFixed(2)} 未超过小件 ${(v2 / (w2 || 1)).toFixed(2)}`),
      makeCheck('两小件总价值反超大件 (2v₂ > v₁)', dpBeatsGreedy, dpBeatsGreedy ? `两小件总值 ${2 * v2} > 贪心结果 ${v1}，成功击穿贪心算法！` : `两小件总值 ${2 * v2} ≤ 大件 ${v1}，贪心恰好仍最优`),
    ];
    return {
      pass: fit1 && fit22 && mutex && greedyPrefers1 && dpBeatsGreedy,
      checks,
      preview: `贪心选大件得 ${v1}（性价比 ${(v1 / (w1 || 1)).toFixed(2)}）vs 最优选两小件得 ${2 * v2}（性价比 ${(v2 / (w2 || 1)).toFixed(2)}）`,
    };
  },

  vcg_first_price_shade_wins(v) {
    const v1 = numVal(v, 'v1');
    const b1 = numVal(v, 'b1');
    const bOpp = numVal(v, 'bOpp');
    const shaded = b1 < v1;
    const wins = b1 > bOpp;
    const surplus = wins ? v1 - b1 : 0;
    const checks = [
      makeCheck('向下压价谎报 (b₁ < v₁)', shaded, shaded ? `报价 ${b1} < 真实估值 ${v1}` : `未压价（如实报 ${v1} 在一价拍卖中净收益为 0）`),
      makeCheck('压价后仍胜过对手 (b₁ > b_opp)', wins, wins ? `仍以 ${b1} > ${bOpp} 中标，净赚 ${surplus} > 0，证明一价拍卖不满足激励相容！` : `压价过狠 (${b1} ≤ ${bOpp}) 导致流标，净收益为 0`),
    ];
    return {
      pass: shaded && wins && surplus > 0,
      checks,
      preview: `一价如实报价净赚 0 vs 当前报价 b₁=${b1} 净赚 ${surplus}`,
    };
  },

  gd_step_diverge(v) {
    const L = numVal(v, 'L');
    const eta = numVal(v, 'eta');
    const factor = Math.abs(1 - eta * L);
    const diverges = L > 0 && eta > 0 && factor > 1;
    const checks = [
      makeCheck('步长越过稳定阈值 η > 2/L', diverges, diverges ? `|1 - ηL| = ${factor.toFixed(2)} > 1，迭代误差按几何级数指数炸飞！` : `|1 - ηL| = ${factor.toFixed(2)} ≤ 1，尚未发散（临界阈值 2/L = ${(2 / (L || 1)).toFixed(2)}）`),
    ];
    return {
      pass: diverges,
      checks,
      preview: `曲率 L = ${L}, 临界步长 2/L = ${(2 / (L || 1)).toFixed(2)}, 误差放大倍数 |1-ηL| = ${factor.toFixed(2)}`,
    };
  },

  cfl_heat_unstable(v) {
    const alpha = numVal(v, 'alpha');
    const dt = numVal(v, 'dt');
    const dx = numVal(v, 'dx');
    const r = dx > 0 ? (alpha * dt) / (dx * dx) : Infinity;
    const unstable = r > 0.5;
    const checks = [
      makeCheck('CFL 扩散数 r = αΔt / Δx² > 0.5', unstable, unstable ? `r = ${r.toFixed(3)} > 0.5，最高频放大因子 |1 - 4r| = ${Math.abs(1 - 4 * r).toFixed(2)} > 1，显式格式爆炸！` : `r = ${r.toFixed(3)} ≤ 0.5，满足冯·诺依曼稳定条件`),
    ];
    return {
      pass: unstable,
      checks,
      preview: `r = αΔt/Δx² = ${r.toFixed(3)} (稳定红线 0.500)`,
    };
  },

  l2_non_sparse(v) {
    const x1 = numVal(v, 'x1');
    const x2 = (2 - x1) / 2; // locked on feasible line x1 + 2*x2 = 2
    const norm2Sq = x1 * x1 + x2 * x2;
    const dense = Math.abs(x1) > 1e-4 && Math.abs(x2) > 1e-4;
    const beatsSparse = norm2Sq < 1 - 1e-4;
    const checks = [
      makeCheck('两分量全非零（失去稀疏性）', dense, dense ? `解 (${x1.toFixed(2)}, ${x2.toFixed(2)}) 稠密非稀疏` : '当前落在坐标轴稀疏点上'),
      makeCheck('‖x‖₂² < 1（严格优于稀疏真解 (0,1) 的 L2 能量）', beatsSparse, beatsSparse ? `‖x‖₂² = ${norm2Sq.toFixed(3)} < 1.000，证明 L2 最小化必偏爱非稀疏解！` : `‖x‖₂² = ${norm2Sq.toFixed(3)} ≥ 1.000，请把 x₁ 调入区间 (0, 0.8)`),
    ];
    return {
      pass: dense && beatsSparse,
      checks,
      preview: `可行解 (${x1.toFixed(2)}, ${x2.toFixed(2)}), ‖x‖₂² = ${norm2Sq.toFixed(3)} vs 稀疏解 ‖(0,1)‖₂² = 1.000`,
    };
  },

  sir_partial_vax_halt(v) {
    const r0 = numVal(v, 'r0');
    const vax = numVal(v, 'vax'); // percentage 0..100
    const s0 = 1 - vax / 100;
    const reff = r0 * s0;
    const partial = vax > 0 && vax < 95;
    const halted = r0 > 1 && reff < 1;
    const checks = [
      makeCheck('非全员免疫 (0% < v₀ < 95%)', partial, `当前免疫率 ${vax}%`),
      makeCheck('有效再生数 R_eff = R₀(1 - v₀) < 1', halted, halted ? `R_eff = ${reff.toFixed(2)} < 1，无需全员免疫即压平疫情！` : `当前 R_eff = ${reff.toFixed(2)} ≥ 1，疫情仍会起峰爆发（临界免疫率 ${((1 - 1 / r0) * 100).toFixed(0)}%）`),
    ];
    return {
      pass: partial && halted,
      checks,
      preview: `R₀ = ${r0}, 免疫 v₀ = ${vax}% ⇒ R_eff = ${reff.toFixed(2)}`,
    };
  },

  turing_no_pattern(v) {
    const Du = numVal(v, 'Du');
    const Dv = numVal(v, 'Dv');
    const ratio = Du > 0 ? Dv / Du : 0;
    const breaks = Du > 0 && Dv > 0 && Dv <= Du;
    const checks = [
      makeCheck('破坏抑制子快扩散条件 (Dᵥ ≤ Dᵤ)', breaks, breaks ? `Dᵥ/Dᵤ = ${ratio.toFixed(2)} ≤ 1，扩散只能均匀抹平扰动，图灵斑图彻底无法形成！` : `当前 Dᵥ/Dᵤ = ${ratio.toFixed(2)} > 1，抑制子扩散更快，允许图灵斑图涌现`),
    ];
    return {
      pass: breaks,
      checks,
      preview: `激活子 Dᵤ = ${Du}, 抑制子 Dᵥ = ${Dv}, 扩散比 Dᵥ/Dᵤ = ${ratio.toFixed(2)}`,
    };
  },

  numeric_bounds(v, spec) {
    const conds = Array.isArray(spec?.conditions) ? spec.conditions : [];
    const checks = conds.map((c) => {
      const val = numVal(v, c.key);
      let ok = false;
      if (c.op === 'lt') ok = val < c.val;
      else if (c.op === 'lte') ok = val <= c.val;
      else if (c.op === 'gt') ok = val > c.val;
      else if (c.op === 'gte') ok = val >= c.val;
      else if (c.op === 'eq') ok = approxEq(val, c.val, c.tol ?? 1e-6);
      else if (c.op === 'neq') ok = !approxEq(val, c.val, c.tol ?? 1e-6);
      else if (c.op === 'between') ok = val >= c.min && val <= c.max;
      return makeCheck(c.label || c.key, ok, ok ? (c.passMsg || `满足条件 (${c.key}=${val})`) : (c.failMsg || `当前 ${c.key}=${val} 未满足反例条件`));
    });
    return {
      pass: checks.length > 0 && checks.every((c) => c.pass),
      checks,
      preview: conds.map((c) => `${c.key}=${numVal(v, c.key)}`).join(', '),
    };
  },
};

export function evaluateCounterexamplePredicate(q, response) {
  const spec = q?.predicateSpec || {};
  const vals = response && typeof response === 'object' ? response : {};

  if (spec.rule === 'slots_match' || q?.builderType === 'slots') {
    const validCombos = Array.isArray(spec.validCombos) ? spec.validCombos : [];
    const slots = Array.isArray(q?.slots) ? q.slots : [];
    const missing = slots.filter((s) => !vals[s.key]);
    if (missing.length > 0) {
      return {
        pass: false,
        checks: missing.map((s) => makeCheck(s.label, false, '尚未选择该特征槽位')),
        preview: '请补全全部反例构造槽位后再检验',
      };
    }

    const matchedCombo = validCombos.find((combo) =>
      Object.entries(combo).every(([k, expected]) => {
        const picked = String(vals[k] ?? '');
        if (Array.isArray(expected)) return expected.map(String).includes(picked);
        return picked === String(expected);
      })
    );

    const previewParts = slots.map((s) => {
      const ch = (s.choices || []).find((c) => c.id === vals[s.key]);
      return `${s.label}: ${ch ? ch.label : vals[s.key]}`;
    });

    if (matchedCombo) {
      return {
        pass: true,
        checks: [makeCheck('反例逻辑击穿检验', true, '你构造的对象满足全部题设前提，并精准推翻了伪命题结论！')],
        preview: previewParts.join(' ｜ '),
      };
    }

    // Check custom diagnostic feedback rules
    const fbRules = Array.isArray(spec.feedbackRules) ? spec.feedbackRules : [];
    const hitFb = fbRules.find((r) =>
      r?.when &&
      Object.entries(r.when).every(([k, expected]) => {
        const picked = String(vals[k] ?? '');
        return Array.isArray(expected) ? expected.map(String).includes(picked) : picked === String(expected);
      })
    );

    // Per-slot hint against first valid combo
    const refCombo = validCombos[0] || {};
    const checks = slots.map((s) => {
      const exp = refCombo[s.key];
      const ok = Array.isArray(exp) ? exp.map(String).includes(String(vals[s.key])) : String(vals[s.key]) === String(exp);
      return makeCheck(s.label, ok, ok ? '该特征选择有助于构成有效反例' : '该槽位未能触发前提满足而结论崩塌的组合');
    });

    return {
      pass: false,
      checks,
      customDiagnostic: hitFb?.diagnostic || '',
      preview: previewParts.join(' ｜ '),
    };
  }

  // Numeric rule dispatch
  const evaluator = NUMERIC_RULE_EVALUATORS[spec.check] || NUMERIC_RULE_EVALUATORS[spec.rule];
  if (typeof evaluator === 'function') {
    return evaluator(vals, spec);
  }
  return {
    pass: false,
    checks: [makeCheck('校验器配置', false, `未注册的反例规则: ${spec.rule || spec.check || 'unknown'}`)],
    preview: '',
  };
}

// ============================================================================
// Pure Grading Functions (Unified Return Contract)
// { correct, isCorrect, score, diagnostic, trapTag, srsQuality, details }
// ============================================================================

export function gradeProofBug(q, response) {
  const stepIdx = response && typeof response === 'object' ? Number(response.stepIdx) : NaN;
  const reasonId = response && typeof response === 'object' ? String(response.reasonId ?? '') : '';
  const targetStep = Number(q?.bugStepIdx);
  const targetReason = String(q?.correctReasonId ?? '');

  const stepHit = Number.isInteger(stepIdx) && stepIdx === targetStep;
  const reasonHit = Boolean(reasonId) && reasonId === targetReason;
  const correct = stepHit && reasonHit;

  let score = 0;
  let diagnostic = '';
  let srsQuality = 1;

  if (correct) {
    score = 1;
    srsQuality = 5;
    diagnostic = `精准击中第 ${targetStep} 步逻辑断裂并锁定正确病根！`;
  } else if (stepHit && !reasonHit) {
    score = 0.5;
    srsQuality = 3;
    diagnostic = `你定位到了首次断裂的第 ${targetStep} 步，但漏洞归因有误——再对照公理前提核查该步究竟偷换了哪条条件。`;
  } else if (!stepHit && reasonHit) {
    score = 0.25;
    srsQuality = 1;
    diagnostic = `你看穿了概念陷阱，但选错断裂行（你选了第 ${Number.isInteger(stepIdx) ? stepIdx : '?'} 步，首次逻辑断裂发生在第 ${targetStep} 步）。`;
  } else {
    score = 0;
    srsQuality = 1;
    diagnostic = `未命中首次断裂行与病根（首次断裂发生在第 ${targetStep} 步），建议逐行检查隐含前提与量词顺序。`;
  }

  return {
    correct,
    isCorrect: correct,
    score,
    diagnostic,
    trapTag: String(q?.trapTag || 'proof_fallacy'),
    srsQuality,
    capabilityDim: q?.capabilityDim || 'falsification',
    details: { stepHit, reasonHit, stepIdx, reasonId, targetStep, targetReason },
  };
}

export function gradeAxiomAblation(q, response) {
  const pickedId =
    typeof response === 'string'
      ? response
      : response && typeof response === 'object'
        ? String(response.optionId ?? response.selectedId ?? response.id ?? '')
        : '';
  const targetId = String(q?.correctId ?? '');
  const correct = Boolean(pickedId) && pickedId === targetId;
  const correctOpt = (q?.options || []).find((o) => String(o.id) === targetId);
  const pickedOpt = (q?.options || []).find((o) => String(o.id) === pickedId);
  const droppedName = Array.isArray(q?.axioms) ? q.axioms[q.droppedIndex] || '该公理' : '该公理';

  return {
    correct,
    isCorrect: correct,
    score: correct ? 1 : 0,
    diagnostic: correct
      ? `准确推演了删去「${droppedName}」后的结构崩塌后果${correctOpt?.brokenObj ? `（典型见证：${correctOpt.brokenObj}）` : ''}。`
      : `判断有偏差${pickedOpt ? `（你选择了「${pickedOpt.label}」）` : ''}：删去「${droppedName}」后真正必然崩塌的是「${correctOpt?.label || targetId}」。`,
    trapTag: String(q?.trapTag || 'axiom_dependency'),
    srsQuality: correct ? 5 : 1,
    capabilityDim: q?.capabilityDim || 'counterfactual',
    details: { pickedId, targetId },
  };
}

export function gradeCounterexampleBuilder(q, response) {
  const evalRes = evaluateCounterexamplePredicate(q, response);
  const correct = Boolean(evalRes.pass);
  const failedChecks = (evalRes.checks || []).filter((c) => !c.pass);

  let diagnostic = '';
  if (correct) {
    diagnostic = `反例构造成功！${evalRes.preview ? `你构造的「${evalRes.preview}」` : '你的构造'}满足全部题设前提并一举击穿该伪命题。`;
  } else if (evalRes.customDiagnostic) {
    diagnostic = `尚未击穿伪命题：${evalRes.customDiagnostic}`;
  } else if (failedChecks.length > 0) {
    diagnostic = `构造对象未打穿伪命题：${failedChecks.map((c) => `${c.label}（${c.detail}）`).join('；')}。`;
  } else {
    diagnostic = `当前构造未击穿伪命题，可参考标准反例思路：${q?.validExampleText || ''}`;
  }

  return {
    correct,
    isCorrect: correct,
    score: correct ? 1 : 0,
    diagnostic,
    trapTag: String(q?.trapTag || 'counterexample'),
    srsQuality: correct ? 5 : 1,
    capabilityDim: q?.capabilityDim || 'falsification',
    details: { checks: evalRes.checks || [], preview: evalRes.preview || '' },
  };
}

// ============================================================================
// Interactive Renderers (.af-fp-* + .fp-* dual-compatible classes)
// ============================================================================

function renderProofBug(container, q, state = {}, onChange, mathRender) {
  const answered = Boolean(state?.answered || state?.locked);
  const cur = {
    stepIdx: Number.isInteger(state?.response?.stepIdx) ? state.response.stepIdx : null,
    reasonId: state?.response?.reasonId ? String(state.response.reasonId) : '',
  };

  function paint() {
    const steps = Array.isArray(q.steps) ? q.steps : [];
    const reasons = Array.isArray(q.bugReasonOptions) ? q.bugReasonOptions : [];
    const ready = Number.isInteger(cur.stepIdx) && Boolean(cur.reasonId);

    container.innerHTML = `
      <div class="af-fp-stage af-fp-proof-bug fp-dojo-stage">
        <div class="af-fp-claim-box fp-card">
          <div class="af-fp-eyebrow">待审计伪命题</div>
          <div class="af-fp-claim-text">${renderText(q.claim, mathRender)}</div>
        </div>

        <div class="af-fp-section-label">① 点击首次出现逻辑断裂的证明步骤：</div>
        <div class="af-fp-proof-steps fp-proof-steps" role="radiogroup" aria-label="伪证明步骤">
          ${steps
            .map((st) => {
              const isPicked = cur.stepIdx === st.idx;
              let cls = 'af-fp-proof-step fp-proof-step';
              if (answered) {
                if (st.idx === q.bugStepIdx) cls += ' is-correct';
                else if (isPicked) cls += ' is-wrong';
              } else if (isPicked) {
                cls += ' is-selected';
              }
              return `
                <button type="button" class="${cls}" data-af-step="${st.idx}" ${answered ? 'disabled' : ''}>
                  <span class="af-fp-step-idx">Step ${st.idx}</span>
                  <span class="af-fp-step-body">
                    <span class="af-fp-step-text">${renderText(st.text, mathRender)}</span>
                    ${st.latex ? `<span class="af-fp-step-latex">${renderLatexInline(st.latex, mathRender)}</span>` : ''}
                  </span>
                </button>
              `;
            })
            .join('')}
        </div>

        <div class="af-fp-section-label">② 指明该步违背的公理 / 逻辑漏洞：</div>
        <div class="af-fp-fault-tags fp-fault-tags" role="radiogroup" aria-label="漏洞归因">
          ${reasons
            .map((opt) => {
              const isPicked = cur.reasonId === String(opt.id);
              let cls = 'af-fp-fault-tag fp-fault-tag';
              if (answered) {
                if (String(opt.id) === String(q.correctReasonId)) cls += ' is-correct';
                else if (isPicked) cls += ' is-wrong';
              } else if (isPicked) {
                cls += ' is-selected';
              }
              return `
                <button type="button" class="${cls}" data-af-reason="${escapeHtml(opt.id)}" ${answered ? 'disabled' : ''}>
                  ${renderText(opt.label, mathRender)}
                </button>
              `;
            })
            .join('')}
        </div>

        ${
          !answered
            ? `<div class="af-fp-actions fp-poe-actions">
                <button type="button" class="af-fp-submit fp-poe-submit" data-af-submit="1" ${ready ? '' : 'disabled'}>
                  提交抓虫判定
                </button>
              </div>`
            : ''
        }
      </div>
    `;
  }

  const handleClick = (e) => {
    if (answered) return;
    const stepBtn = e.target?.closest?.('[data-af-step]');
    if (stepBtn) {
      cur.stepIdx = Number(stepBtn.getAttribute('data-af-step'));
      emitChange(onChange, { ...cur });
      paint();
      return;
    }
    const reasonBtn = e.target?.closest?.('[data-af-reason]');
    if (reasonBtn) {
      cur.reasonId = String(reasonBtn.getAttribute('data-af-reason') || '');
      emitChange(onChange, { ...cur });
      paint();
      return;
    }
    const submitBtn = e.target?.closest?.('[data-af-submit]');
    if (submitBtn && Number.isInteger(cur.stepIdx) && cur.reasonId) {
      emitSubmit(onChange, { ...cur });
    }
  };

  paint();
  container.addEventListener('click', handleClick);
  return () => container.removeEventListener('click', handleClick);
}

function renderAxiomAblation(container, q, state = {}, onChange, mathRender) {
  const answered = Boolean(state?.answered || state?.locked);
  let selectedId =
    typeof state?.response === 'string'
      ? state.response
      : String(state?.response?.optionId ?? state?.response?.selectedId ?? '');

  function paint() {
    const axioms = Array.isArray(q.axioms) ? q.axioms : [];
    const options = Array.isArray(q.options) ? q.options : [];
    container.innerHTML = `
      <div class="af-fp-stage af-fp-axiom-ablation fp-dojo-stage">
        <div class="af-fp-ablation-header">
          <span class="af-fp-struct-badge fp-ablation-badge">结构：${renderText(q.structureName, mathRender)}</span>
        </div>

        <div class="af-fp-ablation-axioms fp-ablation-axioms" aria-label="公理保留与删减状态">
          ${axioms
            .map((ax, idx) => {
              const dropped = idx === Number(q.droppedIndex);
              return `
                <div class="af-fp-axiom-pill fp-axiom-pill ${dropped ? 'is-dropped' : 'is-kept'}">
                  <span class="af-fp-axiom-state">${dropped ? '✕ 已删去' : '✓ 保留'}</span>
                  <span class="af-fp-axiom-text">${renderText(ax, mathRender)}</span>
                </div>
              `;
            })
            .join('')}
        </div>

        <div class="af-fp-prompt">${renderText(q.prompt, mathRender)}</div>

        <div class="af-fp-ablation-list fp-ablation-list" role="radiogroup" aria-label="公理删减后果选项">
          ${options
            .map((opt, idx) => {
              const isPicked = selectedId === String(opt.id);
              let cls = 'af-fp-ablation-item fp-ablation-item';
              if (answered) {
                if (String(opt.id) === String(q.correctId)) cls += ' is-correct';
                else if (isPicked) cls += ' is-wrong';
              } else if (isPicked) {
                cls += ' is-selected';
              }
              return `
                <button type="button" class="${cls}" data-af-opt="${escapeHtml(opt.id)}" ${answered ? 'disabled' : ''}>
                  <span class="af-fp-opt-letter fp-mcq-letter">${String.fromCharCode(65 + idx)}</span>
                  <span class="af-fp-opt-body">
                    <span class="af-fp-opt-label">${renderText(opt.label, mathRender)}</span>
                    ${opt.brokenObj ? `<span class="af-fp-opt-witness">见证对象：${renderText(opt.brokenObj, mathRender)}</span>` : ''}
                  </span>
                </button>
              `;
            })
            .join('')}
        </div>

        ${
          !answered
            ? `<div class="af-fp-actions fp-poe-actions">
                <button type="button" class="af-fp-submit fp-poe-submit" data-af-submit="1" ${selectedId ? '' : 'disabled'}>
                  提交公理推演
                </button>
              </div>`
            : ''
        }
      </div>
    `;
  }

  const handleClick = (e) => {
    if (answered) return;
    const optBtn = e.target?.closest?.('[data-af-opt]');
    if (optBtn) {
      selectedId = String(optBtn.getAttribute('data-af-opt') || '');
      emitChange(onChange, { optionId: selectedId });
      paint();
      return;
    }
    const submitBtn = e.target?.closest?.('[data-af-submit]');
    if (submitBtn && selectedId) {
      emitSubmit(onChange, { optionId: selectedId });
    }
  };

  paint();
  container.addEventListener('click', handleClick);
  return () => container.removeEventListener('click', handleClick);
}

function renderCounterexampleBuilder(container, q, state = {}, onChange, mathRender) {
  const answered = Boolean(state?.answered || state?.locked);
  const isSlots = q.builderType === 'slots';
  const cur = {};

  if (isSlots) {
    for (const s of q.slots || []) {
      cur[s.key] = state?.response?.[s.key] ?? '';
    }
  } else {
    for (const p of q.params || []) {
      const init = state?.response?.[p.key];
      cur[p.key] = Number.isFinite(Number(init)) ? Number(init) : Number(p.defaultVal ?? p.min ?? 0);
    }
  }

  function buildPreviewHtml() {
    const evalRes = evaluateCounterexamplePredicate(q, cur);
    return `
      <div class="af-fp-ce-preview">
        <div class="af-fp-ce-preview-label">当前构造对象实时预览</div>
        <div class="af-fp-ce-preview-val">${escapeHtml(evalRes.preview || '请调整参数或选择特征槽位')}</div>
      </div>
    `;
  }

  function paint() {
    const ready = isSlots ? (q.slots || []).every((s) => Boolean(cur[s.key])) : true;
    container.innerHTML = `
      <div class="af-fp-stage af-fp-ce-builder fp-dojo-stage">
        <div class="af-fp-claim-box fp-card">
          <div class="af-fp-eyebrow">待击穿伪命题</div>
          <div class="af-fp-claim-text">${renderText(q.falseClaim, mathRender)}</div>
        </div>
        <div class="af-fp-prompt">${renderText(q.prompt, mathRender)}</div>

        ${
          isSlots
            ? `<div class="af-fp-ce-slots fp-limit-slots">
                ${(q.slots || [])
                  .map(
                    (slot) => `
                  <div class="af-fp-ce-slot fp-limit-slot">
                    <div class="af-fp-slot-label fp-limit-slot-label">${renderText(slot.label, mathRender)}</div>
                    <div class="af-fp-slot-choices fp-fault-tags">
                      ${(slot.choices || [])
                        .map((ch) => {
                          const active = String(cur[slot.key]) === String(ch.id);
                          return `
                            <button type="button" class="af-fp-slot-btn fp-fault-tag ${active ? 'is-selected' : ''}" data-af-slot="${escapeHtml(slot.key)}" data-af-choice="${escapeHtml(ch.id)}" ${answered ? 'disabled' : ''}>
                              ${renderText(ch.label, mathRender)}
                            </button>
                          `;
                        })
                        .join('')}
                    </div>
                  </div>
                `
                  )
                  .join('')}
              </div>`
            : `<div class="af-fp-ce-grid fp-ce-grid">
                ${(q.params || [])
                  .map(
                    (p) => `
                  <label class="af-fp-ce-field fp-ce-field">
                    <span class="af-fp-field-head">
                      <span>${renderText(p.label, mathRender)}</span>
                      <strong class="af-fp-field-val" data-af-val="${escapeHtml(p.key)}">${cur[p.key]}${p.unit ? ` ${escapeHtml(p.unit)}` : ''}</strong>
                    </span>
                    <input
                      type="range"
                      class="af-fp-range fp-poe-range"
                      data-af-param="${escapeHtml(p.key)}"
                      min="${p.min}"
                      max="${p.max}"
                      step="${p.step ?? 1}"
                      value="${cur[p.key]}"
                      ${answered ? 'disabled' : ''}
                    />
                  </label>
                `
                  )
                  .join('')}
              </div>`
        }

        <div class="af-fp-ce-live" data-af-live="1">${buildPreviewHtml()}</div>

        ${
          !answered
            ? `<div class="af-fp-actions fp-poe-actions">
                <button type="button" class="af-fp-submit fp-poe-submit" data-af-submit="1" ${ready ? '' : 'disabled'}>
                  提交反例检验
                </button>
              </div>`
            : ''
        }
      </div>
    `;
  }

  const handleInput = (e) => {
    if (answered) return;
    const inp = e.target?.closest?.('[data-af-param]');
    if (!inp) return;
    const key = inp.getAttribute('data-af-param');
    const val = Number(inp.value);
    cur[key] = val;
    const pMeta = (q.params || []).find((x) => x.key === key);
    const valEl = container.querySelector(`[data-af-val="${key}"]`);
    if (valEl) valEl.textContent = `${val}${pMeta?.unit ? ` ${pMeta.unit}` : ''}`;
    const liveEl = container.querySelector('[data-af-live="1"]');
    if (liveEl) liveEl.innerHTML = buildPreviewHtml();
    emitChange(onChange, { ...cur });
  };

  const handleClick = (e) => {
    if (answered) return;
    const slotBtn = e.target?.closest?.('[data-af-slot]');
    if (slotBtn) {
      const key = slotBtn.getAttribute('data-af-slot');
      const choice = slotBtn.getAttribute('data-af-choice');
      cur[key] = choice;
      emitChange(onChange, { ...cur });
      paint();
      return;
    }
    const submitBtn = e.target?.closest?.('[data-af-submit]');
    if (submitBtn) {
      emitSubmit(onChange, { ...cur });
    }
  };

  paint();
  container.addEventListener('input', handleInput);
  container.addEventListener('click', handleClick);
  return () => {
    container.removeEventListener('input', handleInput);
    container.removeEventListener('click', handleClick);
  };
}

// ============================================================================
// Plugin Definitions & Registration
// ============================================================================

export const MATH_DOJO_PLUGINS = {
  proof_bug: {
    label: '伪证明抓虫',
    shortLabel: '抓虫',
    badge: '证伪审计',
    capabilityDim: 'falsification',
    render: renderProofBug,
    grade: gradeProofBug,
    getSummary(q, response, gradeRes) {
      const s = Number.isInteger(response?.stepIdx) ? `Step ${response.stepIdx}` : '未选步骤';
      return `${s}（${gradeRes?.correct ? '命中漏洞' : '未命中'}）`;
    },
  },
  axiom_ablation: {
    label: '公理删减推崩塌',
    shortLabel: '删公理',
    badge: '反事实推演',
    capabilityDim: 'counterfactual',
    render: renderAxiomAblation,
    grade: gradeAxiomAblation,
    getSummary(q, response, gradeRes) {
      const dropped = Array.isArray(q?.axioms) ? q.axioms[q.droppedIndex] : '公理';
      return `删去「${dropped}」（${gradeRes?.correct ? '推演正确' : '推演有误'}）`;
    },
  },
  counterexample_builder: {
    label: '反例构造器',
    shortLabel: '造反例',
    badge: '反例构造',
    capabilityDim: 'falsification',
    render: renderCounterexampleBuilder,
    grade: gradeCounterexampleBuilder,
    getSummary(q, response, gradeRes) {
      const preview = gradeRes?.details?.preview || '';
      return `${preview || '反例提交'}（${gradeRes?.correct ? '成功击穿' : '未击穿'}）`;
    },
  },
};

let registered = false;

export function registerMathDojoPlugins() {
  for (const [kind, plugin] of Object.entries(MATH_DOJO_PLUGINS)) {
    registerQuestionKind(kind, plugin);
  }
  registered = true;
  return Object.keys(MATH_DOJO_PLUGINS);
}

export function isMathDojoPluginsRegistered() {
  return registered;
}
