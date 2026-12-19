// 数理经纬 · AxiomForge — Game Theory & Mechanism Design Interactive Lab
// Dual-Mode High-Precision Interactive Simulation:
//   Mode A: VCG Externality Pricing, Dominant-Strategy Incentive Compatibility (DSIC),
//           First-Price & Generalized Second-Price (GSP) Utility Curves, and Counterfactual Breakdown
//   Mode B: Multi-Round Repeated Auction Dynamics (First-Price Edelman-Ostrovsky Sawtooth Cycles
//           vs VCG Immediate Truthful Equilibrium)

import {
  createLabShell,
  readThemePalette,
  setupCanvasContext,
  bindThemeAndResize,
} from './lab-kit.js';

const FONT_SANS = 'Inter, "Noto Sans SC", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
const FONT_MONO = '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';
const VCG_STYLE_ID = 'axiomforge-vcg-auction-styles';

export const VCG_PRESETS = Object.freeze([
  {
    id: 'search3',
    label: '搜索广告 3 坑位',
    ctrs: [1.0, 0.65, 0.35],
    trueValues: [72, 85, 58, 34],
    defaultBid1: 72,
  },
  {
    id: 'gsp_fail',
    label: 'GSP 失真反例',
    ctrs: [1.0, 0.85, 0.2],
    trueValues: [86, 78, 52, 20],
    defaultBid1: 65,
  },
  {
    id: 'spectrum',
    label: '频谱/算力稀缺竞价',
    ctrs: [1.0, 0.45, 0.15],
    trueValues: [65, 92, 60, 28],
    defaultBid1: 65,
  },
]);

export const DYNAMICS_PRESETS = Object.freeze([
  {
    id: 'fierce',
    label: '激烈竞争',
    trueValues: [88, 82, 74, 56],
    ctrs: [1.0, 0.65, 0.35],
    shadeStep: 3.0,
    jumpMargin: 2.4,
  },
  {
    id: 'spread',
    label: '估值悬殊',
    trueValues: [96, 72, 46, 22],
    ctrs: [1.0, 0.65, 0.35],
    shadeStep: 3.0,
    jumpMargin: 2.2,
  },
]);

const BIDDER_NAMES = ['你 (玩家1)', '对手 B', '对手 C', '对手 D'];
const BIDDER_SHORT = ['你(1)', 'B', 'C', 'D'];
const SLOT_LABELS = ['第 1 槽', '第 2 槽', '第 3 槽'];

const FORMULA_DSIC =
  'p_i^{\\text{VCG}}(b)=\\max_{a}\\sum_{j\\neq i}b_j\\alpha_{a(j)}-\\sum_{j\\neq i}b_j\\alpha_{a^*(j)}=\\sum_{j\\neq i}\\Delta\\alpha_j\\,b_j,\\quad u_i=v_i\\alpha_{a^*(i)}-p_i';

const FORMULA_DYNAMICS =
  '\\eta(t)=\\frac{W(t)}{W^*}=\\frac{\\sum_i v_i\\alpha_{a_t(i)}}{\\max_a\\sum_i v_i\\alpha_{a(i)}},\\quad b_i^{\\text{VCG}}(t)\\equiv v_i\\;\\Longrightarrow\\;\\eta^{\\text{VCG}}(t)\\equiv 100\\%';

const HINT_DSIC =
  '可在左图直接左右拖拽报价标线 b₁ 或点击预设场景：VCG 阶梯曲线（翡翠绿）在 b₁ = v₁ 处必达全局最高点；切换到「GSP 失真反例」可见 GSP 在压价区间出现高于诚实报价的套利峰，而第一价格在诚实报价处净效用直接归零。';

const HINT_DYNAMICS =
  '第一价格拍卖中理性竞标者为追求正效用被迫不断压价试探、被反超后阶跃跳价再回落，形成经典的 Edelman–Ostrovsky 锯齿周期震荡与资源错配；VCG 以外部性定价彻底消除策略内耗，一步收敛至 100% 配置效率。';

// ============================================================================
// Pure Utility Helpers
// ============================================================================

function clamp(v, lo, hi) {
  if (!Number.isFinite(v)) return lo;
  return v < lo ? lo : v > hi ? hi : v;
}

function safeNum(v, fallback = 0) {
  return Number.isFinite(v) ? v : fallback;
}

function fmtSigned(v, digits = 1) {
  const n = Math.abs(v) < 1e-9 ? 0 : safeNum(v, 0);
  return `${n >= 0 ? '+' : ''}${n.toFixed(digits)}`;
}

function fmtVal(v, digits = 1) {
  const n = Math.abs(v) < 1e-9 ? 0 : safeNum(v, 0);
  return n.toFixed(digits);
}

function ensureVcgStyles() {
  if (typeof document === 'undefined' || document.getElementById(VCG_STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = VCG_STYLE_ID;
  style.textContent = `
    .af-sb-stage--vcg {
      height: 364px;
    }
    .af-vcg-controls-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px 12px;
      width: 100%;
    }
    .af-vcg-btn-accent {
      background: var(--v10-emerald-soft, rgba(15,118,110,0.12)) !important;
      border-color: rgba(15,118,110,0.38) !important;
      color: var(--v10-emerald, #0F766E) !important;
    }
    .af-vcg-btn-accent:hover {
      filter: brightness(0.96);
    }
    @media (max-width: 600px) {
      .af-sb-stage--vcg {
        height: 510px;
      }
      .af-vcg-card .af-sb-tab {
        white-space: normal;
        text-align: left;
        font-size: 11.5px;
        padding: 4px 8px;
      }
    }
  `;
  document.head.appendChild(style);
}

// ============================================================================
// Pure Mathematical Solvers (Zero DOM Dependency, Node-Testable)
// ============================================================================

/**
 * Solves a multi-slot position auction under VCG, First-Price, and Generalized Second-Price (GSP).
 *
 * Allocation a* maximizes sum_i b_i * alpha_{a(i)} by sorting bidders in descending order of bid
 * with deterministic tie-breaking by ascending bidder index.
 *
 * For every bidder i:
 *   p_i^VCG = max_a sum_{j != i} b_j * alpha_{a(j)} - sum_{j != i} b_j * alpha_{a*(j)}
 *           = sum_{j != i} (alpha_{a_{-i}^*(j)} - alpha_{a*(j)}) * b_j
 *
 * @param {number[]} bids - Submitted bids for each bidder (length N)
 * @param {number[]} [trueValues] - True private valuations (length N; defaults to bids)
 * @param {number[]} [ctrs=[1.0, 0.65, 0.35]] - Non-increasing slot click-through weights (length M)
 */
export function solveSponsoredAuction(bids, trueValues, ctrs = [1.0, 0.65, 0.35]) {
  const cleanBids = (Array.isArray(bids) ? bids : []).map((b) => Math.max(0, safeNum(Number(b), 0)));
  const n = cleanBids.length;
  const cleanValues =
    Array.isArray(trueValues) && trueValues.length === n
      ? trueValues.map((v) => Math.max(0, safeNum(Number(v), 0)))
      : cleanBids.slice();
  const cleanCtrs = (Array.isArray(ctrs) ? ctrs : [1.0, 0.65, 0.35])
    .map((c) => Math.max(0, safeNum(Number(c), 0)))
    .sort((a, b) => b - a);
  const m = cleanCtrs.length;

  const ctrAtRank = (rank) => (rank >= 0 && rank < m ? cleanCtrs[rank] : 0);

  // Rank bidders descending by bid, deterministic tie-break by ascending index
  const order = Array.from({ length: n }, (_, idx) => idx).sort((a, b) => {
    if (cleanBids[b] !== cleanBids[a]) return cleanBids[b] - cleanBids[a];
    return a - b;
  });

  const rankOf = new Array(n).fill(-1);
  order.forEach((bidderIdx, rank) => {
    rankOf[bidderIdx] = rank;
  });

  // First-best optimal true welfare W* (sorting by true values descending)
  const trueOrder = Array.from({ length: n }, (_, idx) => idx).sort((a, b) => {
    if (cleanValues[b] !== cleanValues[a]) return cleanValues[b] - cleanValues[a];
    return a - b;
  });

  let optimalWelfare = 0;
  for (let rank = 0; rank < Math.min(m, n); rank++) {
    optimalWelfare += cleanValues[trueOrder[rank]] * ctrAtRank(rank);
  }

  let socialWelfare = 0;
  let revenueVcg = 0;
  let revenueFirstPrice = 0;
  let revenueGsp = 0;

  const bidders = new Array(n);

  for (let i = 0; i < n; i++) {
    const rank = rankOf[i];
    const slot = rank < m && ctrAtRank(rank) > 0 ? rank : -1;
    const ctr = slot >= 0 ? ctrAtRank(slot) : 0;

    socialWelfare += cleanValues[i] * ctr;

    // Counterfactual allocation a_{-i}^* without bidder i:
    // Remaining bidders preserve descending bid order.
    const orderWithout = order.filter((idx) => idx !== i);
    let othersWelfareWith = 0;
    let othersWelfareWithout = 0;
    const externalityBreakdown = [];

    for (let r = 0; r < orderWithout.length; r++) {
      const j = orderWithout[r];
      const rankWith = rankOf[j];
      const ctrWith = ctrAtRank(rankWith);
      const ctrWithout = ctrAtRank(r);
      const deltaCtr = ctrWithout - ctrWith;
      const contrib = deltaCtr * cleanBids[j];

      othersWelfareWith += cleanBids[j] * ctrWith;
      othersWelfareWithout += cleanBids[j] * ctrWithout;

      if (deltaCtr > 1e-12) {
        externalityBreakdown.push({
          bidderIndex: j,
          bid: cleanBids[j],
          slotWith: rankWith < m ? rankWith : -1,
          slotWithout: r < m ? r : -1,
          ctrWith,
          ctrWithout,
          deltaCtr,
          externality: contrib,
        });
      }
    }

    const vcgPayment = Math.max(0, othersWelfareWithout - othersWelfareWith);
    const externalitySum = externalityBreakdown.reduce((acc, item) => acc + item.externality, 0);

    const nextBid = rank + 1 < n ? cleanBids[order[rank + 1]] : 0;
    const firstPricePayment = slot >= 0 ? ctr * cleanBids[i] : 0;
    const gspPayment = slot >= 0 ? ctr * nextBid : 0;

    const vcgCpc = ctr > 0 ? vcgPayment / ctr : 0;
    const firstPriceCpc = ctr > 0 ? cleanBids[i] : 0;
    const gspCpc = ctr > 0 ? nextBid : 0;

    const grossValue = cleanValues[i] * ctr;
    const vcgUtility = grossValue - vcgPayment;
    const firstPriceUtility = grossValue - firstPricePayment;
    const gspUtility = grossValue - gspPayment;

    revenueVcg += vcgPayment;
    revenueFirstPrice += firstPricePayment;
    revenueGsp += gspPayment;

    bidders[i] = {
      index: i,
      bid: cleanBids[i],
      trueValue: cleanValues[i],
      rank,
      slot,
      ctr,
      grossValue,
      vcgPayment,
      externalitySum,
      othersWelfareWith,
      othersWelfareWithout,
      externalityBreakdown,
      orderWithout,
      vcgCpc,
      vcgUtility,
      firstPricePayment,
      firstPriceCpc,
      firstPriceUtility,
      gspPayment,
      gspCpc,
      gspUtility,
    };
  }

  const efficiency = optimalWelfare > 1e-12 ? clamp(socialWelfare / optimalWelfare, 0, 1) : 1;
  const isEfficient = optimalWelfare - socialWelfare <= 1e-9;

  return {
    n,
    m,
    ctrs: cleanCtrs,
    order,
    trueOrder,
    bidders,
    socialWelfare,
    optimalWelfare,
    efficiency,
    isEfficient,
    revenueVcg,
    revenueFirstPrice,
    revenueGsp,
  };
}

/**
 * Scans player 1's (bidder index 0) net utility curve u_1(b_1) across b_1 in [0, maxBid]
 * for VCG, First-Price, and GSP mechanisms, including exact discontinuity brackets around rival bids.
 *
 * @param {number[]} trueValues - True values [v1, v2, ..., vN]
 * @param {number[]} rivalBids - Rival bids [b2, ..., bN] (defaults to trueValues.slice(1))
 * @param {number[]} [ctrs=[1.0, 0.65, 0.35]] - Slot CTRs
 * @param {number} [maxBid=120] - Maximum bid scanned on horizontal axis
 * @param {number} [steps=240] - Base uniform sample count
 */
export function scanBidUtilityCurve(
  trueValues,
  rivalBids,
  ctrs = [1.0, 0.65, 0.35],
  maxBid = 120,
  steps = 240
) {
  const cleanValues = (Array.isArray(trueValues) ? trueValues : [72, 85, 58, 34]).map((v) =>
    Math.max(0, safeNum(Number(v), 0))
  );
  const v1 = cleanValues[0] ?? 0;
  const cleanRivals =
    Array.isArray(rivalBids) && rivalBids.length === cleanValues.length - 1
      ? rivalBids.map((b) => Math.max(0, safeNum(Number(b), 0)))
      : cleanValues.slice(1);
  const upper = Math.max(10, safeNum(Number(maxBid), 120));
  const nSteps = Math.max(40, Math.round(safeNum(Number(steps), 240)));

  // Build dense grid plus exact threshold brackets so staircase discontinuities are razor-sharp
  const eps = 1e-4;
  const gridSet = new Set([0, upper]);
  if (v1 >= 0 && v1 <= upper) gridSet.add(v1);

  for (let s = 0; s <= nSteps; s++) {
    gridSet.add((s / nSteps) * upper);
  }
  for (const rb of cleanRivals) {
    if (rb >= 0 && rb <= upper) {
      gridSet.add(rb);
      if (rb - eps >= 0) gridSet.add(rb - eps);
      if (rb + eps <= upper) gridSet.add(rb + eps);
    }
  }

  const bidGrid = Array.from(gridSet).sort((a, b) => a - b);

  let maxVcgUtility = -Infinity;
  let maxGspUtility = -Infinity;
  let bestFirstPrice = null;

  const points = bidGrid.map((b1) => {
    const res = solveSponsoredAuction([b1, ...cleanRivals], cleanValues, ctrs);
    const p0 = res.bidders[0];
    const pt = {
      bid: b1,
      slot: p0.slot,
      ctr: p0.ctr,
      vcgUtility: p0.vcgUtility,
      firstPriceUtility: p0.firstPriceUtility,
      gspUtility: p0.gspUtility,
      vcgPayment: p0.vcgPayment,
      firstPricePayment: p0.firstPricePayment,
      gspPayment: p0.gspPayment,
    };
    if (pt.vcgUtility > maxVcgUtility) maxVcgUtility = pt.vcgUtility;
    if (pt.gspUtility > maxGspUtility) maxGspUtility = pt.gspUtility;
    if (!bestFirstPrice || pt.firstPriceUtility > bestFirstPrice.firstPriceUtility) {
      bestFirstPrice = pt;
    }
    return pt;
  });

  // Choose the midpoint of the optimal GSP plateau for clean visual annotation
  const gspOptPts = points.filter((pt) => pt.gspUtility >= maxGspUtility - 1e-6);
  const bestGsp =
    gspOptPts.length > 0 ? gspOptPts[Math.floor(gspOptPts.length * 0.5)] : points[0] || null;

  const truthfulRes = solveSponsoredAuction([v1, ...cleanRivals], cleanValues, ctrs);
  const truthfulP0 = truthfulRes.bidders[0];
  const truthfulVcgUtility = truthfulP0.vcgUtility;
  const truthfulGspUtility = truthfulP0.gspUtility;
  const truthfulFirstPriceUtility = truthfulP0.firstPriceUtility;

  const dsicHolds = truthfulVcgUtility >= maxVcgUtility - 1e-9;
  const gspDeviationGain = bestGsp ? bestGsp.gspUtility - truthfulGspUtility : 0;
  const gspIncentiveToDeviate = gspDeviationGain > 1e-6;

  const thresholds = Array.from(
    new Set(cleanRivals.filter((rb) => rb > 0 && rb <= upper))
  ).sort((a, b) => a - b);

  return {
    trueValue1: v1,
    maxBid: upper,
    thresholds,
    points,
    truthfulVcgUtility,
    truthfulGspUtility,
    truthfulFirstPriceUtility,
    maxVcgUtility,
    dsicHolds,
    bestFirstPrice,
    bestGsp,
    gspDeviationGain,
    gspIncentiveToDeviate,
  };
}

/**
 * Simulates T rounds of repeated multi-slot bidding under:
 *   1) First-Price asynchronous myopic best-response (shading when holding slack + leapfrogging
 *      or retreating to a cheaper slot -> classic Edelman-Ostrovsky sawtooth cycles)
 *   2) VCG dominant-strategy truthful equilibrium (b_i(t) === v_i every round)
 *
 * @param {object} [opts]
 * @param {number[]} [opts.trueValues=[88, 82, 74, 56]]
 * @param {number[]} [opts.ctrs=[1.0, 0.65, 0.35]]
 * @param {number} [opts.rounds=60]
 * @param {number} [opts.shadeStep=3.0]
 * @param {number} [opts.jumpMargin=2.4]
 */
export function simulateAuctionDynamics({
  trueValues = [88, 82, 74, 56],
  ctrs = [1.0, 0.65, 0.35],
  rounds = 60,
  shadeStep = 3.0,
  jumpMargin = 2.4,
} = {}) {
  const cleanValues = (Array.isArray(trueValues) ? trueValues : [88, 82, 74, 56]).map((v) =>
    Math.max(5, safeNum(Number(v), 50))
  );
  const n = cleanValues.length;
  const cleanCtrs = (Array.isArray(ctrs) ? ctrs : [1.0, 0.65, 0.35])
    .map((c) => Math.max(0, safeNum(Number(c), 0)))
    .sort((a, b) => b - a);
  const m = cleanCtrs.length;
  const totalRounds = clamp(Math.round(safeNum(Number(rounds), 60)), 10, 200);
  const step = clamp(safeNum(Number(shadeStep), 3.0), 0.5, 10.0);
  const margin = clamp(safeNum(Number(jumpMargin), 2.4), 0.5, 8.0);
  const floorGap = 0.8;

  // Initial conservatively shaded First-Price bids
  let fpBids = cleanValues.map((v, idx) =>
    Math.max(2, Number((v * (0.56 - idx * 0.015)).toFixed(3)))
  );
  const vcgBids = cleanValues.slice();

  const fpHistory = [];
  const vcgHistory = [];
  let fpMisallocatedRounds = 0;
  let vcgMisallocatedRounds = 0;
  let fpEffSum = 0;
  let vcgEffSum = 0;
  let fpRevSum = 0;
  let vcgRevSum = 0;
  let fpDeltaSum = 0;
  let fpDeltaSqSum = 0;
  let fpDeltaCount = 0;

  let lastJumper = -1;

  for (let t = 0; t < totalRounds; t++) {
    const fpSol = solveSponsoredAuction(fpBids, cleanValues, cleanCtrs);
    const vcgSol = solveSponsoredAuction(vcgBids, cleanValues, cleanCtrs);

    const fpEntry = {
      round: t + 1,
      bids: fpBids.slice(),
      slots: fpSol.bidders.map((b) => b.slot),
      revenue: fpSol.revenueFirstPrice,
      welfare: fpSol.socialWelfare,
      optimalWelfare: fpSol.optimalWelfare,
      efficiency: fpSol.efficiency,
      misallocated: !fpSol.isEfficient,
    };
    const vcgEntry = {
      round: t + 1,
      bids: vcgBids.slice(),
      slots: vcgSol.bidders.map((b) => b.slot),
      revenue: vcgSol.revenueVcg,
      welfare: vcgSol.socialWelfare,
      optimalWelfare: vcgSol.optimalWelfare,
      efficiency: vcgSol.efficiency,
      misallocated: !vcgSol.isEfficient,
    };

    fpHistory.push(fpEntry);
    vcgHistory.push(vcgEntry);

    fpEffSum += fpSol.efficiency;
    vcgEffSum += vcgSol.efficiency;
    fpRevSum += fpSol.revenueFirstPrice;
    vcgRevSum += vcgSol.revenueVcg;
    if (!fpSol.isEfficient) fpMisallocatedRounds += 1;
    if (!vcgSol.isEfficient) vcgMisallocatedRounds += 1;

    // Advance First-Price bids for round t + 1 via myopic best-response dynamics
    if (t < totalRounds - 1) {
      const nextBids = fpBids.slice();

      // Evaluate every bidder's best slot-switching move (climb up OR retreat to cheaper slot)
      let chosenMover = -1;
      let chosenBid = 0;
      let bestMoveScore = 0.45; // minimum utility gain threshold to switch slot

      for (let i = 0; i < n; i++) {
        const curSlot = fpSol.bidders[i].slot;
        const curCtr = curSlot >= 0 ? cleanCtrs[curSlot] : 0;
        const curUtil = (cleanValues[i] - fpBids[i]) * curCtr;

        // Sorted rival bids descending
        const rivalSorted = fpBids
          .filter((_, idx) => idx !== i)
          .sort((a, b) => b - a);

        let localBestGain = 0;
        let localTargetBid = fpBids[i];

        for (let s = 0; s < m; s++) {
          if (s === curSlot) continue;
          const thresh = rivalSorted[s] ?? 0;
          const isClimbing = curSlot < 0 || s < curSlot;
          const targetBid = isClimbing
            ? thresh + margin
            : Math.max(2, thresh + floorGap);

          if (targetBid >= cleanValues[i] - 0.4) continue;
          const targetUtil = (cleanValues[i] - targetBid) * cleanCtrs[s];
          const gain = targetUtil - curUtil;
          if (gain > localBestGain) {
            localBestGain = gain;
            localTargetBid = targetBid;
          }
        }

        // Slight hysteresis penalty if the same bidder jumped last round to model reaction latency
        const score = i === lastJumper ? localBestGain * 0.72 : localBestGain;
        if (score > bestMoveScore) {
          bestMoveScore = score;
          chosenMover = i;
          chosenBid = clamp(localTargetBid, 1, cleanValues[i] - 0.4);
        }
      }

      // All slot-holding bidders other than the mover gradually shade downward when they have slack
      for (let i = 0; i < n; i++) {
        if (i === chosenMover) {
          nextBids[i] = chosenBid;
          continue;
        }
        const curSlot = fpSol.bidders[i].slot;
        const rivalSorted = fpBids
          .filter((_, idx) => idx !== i)
          .sort((a, b) => b - a);

        if (curSlot >= 0) {
          const thresh = rivalSorted[curSlot] ?? 0;
          const safeFloor = Math.max(1.5, thresh + floorGap);
          if (fpBids[i] > safeFloor + 0.05) {
            nextBids[i] = Math.max(safeFloor, fpBids[i] - step);
          } else if (curSlot === 0 && chosenMover === -1) {
            // Leader gently probes downward even at tight margin if market is momentarily quiet
            nextBids[i] = Math.max(1.5, fpBids[i] - step * 0.65);
          }
        } else {
          // Unallocated bidder softly probes upward toward their budget ceiling to maintain pressure
          const bottomThresh = rivalSorted[m - 1] ?? 0;
          const maxProbe = cleanValues[i] * 0.92;
          if (fpBids[i] < maxProbe && bottomThresh + margin >= cleanValues[i]) {
            nextBids[i] = Math.min(maxProbe, fpBids[i] + step * 0.35);
          } else if (fpBids[i] > maxProbe) {
            nextBids[i] = Math.max(2, fpBids[i] - step * 0.5);
          }
        }
      }

      // Track bid volatility (mean absolute bid step & RMS step)
      for (let i = 0; i < n; i++) {
        const diff = Math.abs(nextBids[i] - fpBids[i]);
        fpDeltaSum += diff;
        fpDeltaSqSum += diff * diff;
        fpDeltaCount += 1;
      }

      lastJumper = chosenMover;
      fpBids = nextBids;
    }
  }

  const fpAvgEfficiency = fpEffSum / totalRounds;
  const vcgAvgEfficiency = vcgEffSum / totalRounds;
  const fpAvgRevenue = fpRevSum / totalRounds;
  const vcgAvgRevenue = vcgRevSum / totalRounds;
  const fpMisallocationRate = fpMisallocatedRounds / totalRounds;
  const vcgMisallocationRate = vcgMisallocatedRounds / totalRounds;
  const fpVolatility = fpDeltaCount > 0 ? Math.sqrt(fpDeltaSqSum / fpDeltaCount) : 0;
  const fpMeanStep = fpDeltaCount > 0 ? fpDeltaSum / fpDeltaCount : 0;

  return {
    trueValues: cleanValues,
    ctrs: cleanCtrs,
    rounds: totalRounds,
    shadeStep: step,
    jumpMargin: margin,
    fpHistory,
    vcgHistory,
    summary: {
      fpAvgEfficiency,
      vcgAvgEfficiency,
      fpMisallocatedRounds,
      vcgMisallocatedRounds,
      fpMisallocationRate,
      vcgMisallocationRate,
      fpAvgRevenue,
      vcgAvgRevenue,
      fpVolatility,
      fpMeanStep,
      vcgVolatility: 0,
    },
  };
}

// ============================================================================
// Canvas Drawing Primitives
// ============================================================================

function getBidderColors(pal) {
  return [pal.emerald, pal.accent, pal.amber, pal.violet];
}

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

function drawPill(ctx, text, x, y, { bg, border, color, font, align = 'left' }) {
  ctx.save();
  ctx.font = font || `600 10px ${FONT_SANS}`;
  const m = ctx.measureText(text);
  const padX = 6;
  const h = 17;
  const w = m.width + padX * 2;
  let bx = x;
  if (align === 'center') bx = x - w * 0.5;
  else if (align === 'right') bx = x - w;
  const by = y - h * 0.5;

  drawRoundedRect(ctx, bx, by, w, h, 5);
  ctx.fillStyle = bg;
  ctx.fill();
  if (border) {
    ctx.strokeStyle = border;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, bx + w * 0.5, y + 0.5);
  ctx.restore();
  return { x: bx, y: by, w, h };
}

function niceStep(range, targetTicks = 4) {
  const raw = Math.max(1e-6, range / Math.max(1, targetTicks));
  const pow = Math.pow(10, Math.floor(Math.log10(raw)));
  const norm = raw / pow;
  if (norm <= 1.2) return 1 * pow;
  if (norm <= 2.5) return 2 * pow;
  if (norm <= 6) return 5 * pow;
  return 10 * pow;
}

// ============================================================================
// Mode A Rendering: DSIC Utility Curves + Counterfactual Externality Breakdown
// ============================================================================

function drawUtilityCurvePanel(ctx, x0, y0, w, h, pal, state, curve, currentSol) {
  const compact = w < 290 || h < 230;
  const padL = compact ? 34 : 42;
  const padR = compact ? 10 : 16;
  const padT = compact ? 38 : 42;
  const padB = compact ? 26 : 30;

  const plotX = x0 + padL;
  const plotY = y0 + padT;
  const plotW = Math.max(80, w - padL - padR);
  const plotH = Math.max(60, h - padT - padB);
  const maxBid = curve.maxBid;

  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, y0, w, h);
  ctx.clip();

  // Panel Title
  ctx.font = `700 ${compact ? 10.5 : 11.5}px ${FONT_SANS}`;
  ctx.fillStyle = pal.ink;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(
    compact ? '净效用曲线 u₁(b₁) · 拖拽调价' : '净效用曲线 u₁(b₁)（DSIC 诚实占优几何铁证）',
    x0 + 10,
    y0 + 7
  );

  // Legend row cleanly beneath title, strictly above plot
  const legY = y0 + (compact ? 25 : 27);
  const items = [
    { label: 'VCG', color: pal.emerald, dash: [] },
    { label: 'GSP', color: pal.amber, dash: [5, 2, 2, 2] },
    { label: '第一价格', color: pal.crimson, dash: [4, 3] },
  ];
  ctx.font = `600 ${compact ? 9 : 9.8}px ${FONT_SANS}`;
  let lx = x0 + 10;
  for (const item of items) {
    ctx.save();
    ctx.strokeStyle = item.color;
    ctx.lineWidth = 2.2;
    ctx.setLineDash(item.dash);
    ctx.beginPath();
    ctx.moveTo(lx, legY);
    ctx.lineTo(lx + 14, legY);
    ctx.stroke();
    ctx.restore();
    lx += 18;
    ctx.fillStyle = pal.ink2;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(item.label, lx, legY);
    lx += ctx.measureText(item.label).width + (compact ? 10 : 14);
  }

  // Determine Y-axis bounds covering all 3 curves, keeping y=0 visible
  let yMinRaw = 0;
  let yMaxRaw = 10;
  for (const pt of curve.points) {
    const lo = Math.min(pt.vcgUtility, pt.gspUtility, pt.firstPriceUtility);
    const hi = Math.max(pt.vcgUtility, pt.gspUtility, pt.firstPriceUtility);
    if (lo < yMinRaw) yMinRaw = lo;
    if (hi > yMaxRaw) yMaxRaw = hi;
  }
  const yStep = niceStep(Math.max(20, yMaxRaw - yMinRaw), compact ? 3 : 4);
  const yMin = Math.floor(Math.min(-yStep * 0.4, yMinRaw - yStep * 0.12) / yStep) * yStep;
  const yMax = Math.ceil((yMaxRaw + Math.max(8, yStep * 0.6)) / yStep) * yStep;

  const mapX = (b) => plotX + (clamp(b, 0, maxBid) / maxBid) * plotW;
  const mapY = (u) => plotY + plotH - ((clamp(u, yMin, yMax) - yMin) / Math.max(1e-6, yMax - yMin)) * plotH;

  const yZero = mapY(0);

  // Shaded Winner's Curse zone (u < 0) — label placed bottom-left away from First-Price descent
  if (yZero < plotY + plotH) {
    ctx.fillStyle = pal.crimsonSoft;
    ctx.fillRect(plotX, yZero, plotW, plotY + plotH - yZero);
    if (plotY + plotH - yZero >= 14) {
      ctx.font = `600 ${compact ? 8.5 : 9.5}px ${FONT_SANS}`;
      ctx.fillStyle = pal.crimson;
      ctx.globalAlpha = 0.88;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillText('赢家诅咒亏损区 (u₁ < 0)', plotX + 6, plotY + plotH - 3);
      ctx.globalAlpha = 1;
    }
  }

  // Subtle shading of underbidding loss region where b1 < v1 and VCG utility < truthful optimal
  const truthfulY = mapY(curve.truthfulVcgUtility);
  ctx.save();
  ctx.beginPath();
  let hasLossShade = false;
  for (const pt of curve.points) {
    if (pt.bid <= state.v1 + 1e-6 && pt.vcgUtility < curve.truthfulVcgUtility - 1e-6) {
      const px = mapX(pt.bid);
      const py = mapY(pt.vcgUtility);
      if (!hasLossShade) {
        ctx.moveTo(px, truthfulY);
        hasLossShade = true;
      }
      ctx.lineTo(px, py);
    }
  }
  if (hasLossShade) {
    // Close back along the truthful optimal level
    const v1X = mapX(state.v1);
    ctx.lineTo(v1X, truthfulY);
    ctx.closePath();
    ctx.fillStyle = pal.amberSoft;
    ctx.fill();
  }
  ctx.restore();

  // Horizontal gridlines & Y labels
  ctx.font = `500 ${compact ? 8.5 : 9.5}px ${FONT_MONO}`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (let val = yMin; val <= yMax + 1e-6; val += yStep) {
    const yy = mapY(val);
    if (yy < plotY - 2 || yy > plotY + plotH + 2) continue;
    const isZero = Math.abs(val) < 1e-6;
    ctx.strokeStyle = isZero ? pal.axis : pal.grid;
    ctx.lineWidth = isZero ? 1.25 : 1;
    ctx.beginPath();
    ctx.moveTo(plotX, yy);
    ctx.lineTo(plotX + plotW, yy);
    ctx.stroke();

    ctx.fillStyle = isZero ? pal.ink2 : pal.ink3;
    ctx.fillText(Math.round(val).toString(), plotX - 5, yy);
  }

  // Vertical X gridlines & labels
  const xTicks = compact ? [0, 40, 80, 120] : [0, 20, 40, 60, 80, 100, 120];
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  for (const xv of xTicks) {
    if (xv > maxBid + 1e-6) continue;
    const xx = mapX(xv);
    ctx.strokeStyle = xv === 0 ? pal.axis : pal.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(xx, plotY);
    ctx.lineTo(xx, plotY + plotH);
    ctx.stroke();

    ctx.fillStyle = pal.ink3;
    ctx.fillText(String(xv), xx, plotY + plotH + 4);
  }

  // X-axis title on bottom right
  ctx.font = `600 ${compact ? 8.5 : 9.5}px ${FONT_SANS}`;
  ctx.fillStyle = pal.ink3;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'top';
  ctx.fillText('报价 b₁', plotX + plotW, plotY + plotH + (compact ? 14 : 15));

  // Rival threshold tick markers along top of plot
  ctx.save();
  ctx.strokeStyle = pal.isDark ? 'rgba(255,255,255,0.12)' : 'rgba(20,20,22,0.11)';
  ctx.lineWidth = 1;
  ctx.setLineDash([2, 3]);
  for (const th of curve.thresholds) {
    const tx = mapX(th);
    ctx.beginPath();
    ctx.moveTo(tx, plotY);
    ctx.lineTo(tx, plotY + plotH);
    ctx.stroke();
  }
  ctx.restore();

  // Plot helper for a curve series
  const strokeSeries = (accessor, color, lineWidth, dash) => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(plotX, plotY, plotW, plotH);
    ctx.clip();

    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.setLineDash(dash);
    ctx.beginPath();
    curve.points.forEach((pt, idx) => {
      const px = mapX(pt.bid);
      const py = mapY(accessor(pt));
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();
    ctx.restore();
  };

  // Draw First-Price (crimson dashed), GSP (amber dash-dot), VCG (emerald solid bold)
  strokeSeries((p) => p.firstPriceUtility, pal.crimson, 1.85, [5, 4]);
  strokeSeries((p) => p.gspUtility, pal.amber, 2.0, [7, 3, 2, 3]);
  strokeSeries((p) => p.vcgUtility, pal.emerald, 2.7, []);

  // Vertical reference line for True Valuation v1
  const v1X = mapX(state.v1);
  ctx.save();
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = 1.3;
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  ctx.moveTo(v1X, plotY);
  ctx.lineTo(v1X, plotY + plotH);
  ctx.stroke();
  ctx.restore();

  // Global optimum marker on VCG curve at b1 = v1
  const optY = mapY(curve.truthfulVcgUtility);
  ctx.beginPath();
  ctx.arc(v1X, optY, 5.8, 0, Math.PI * 2);
  ctx.fillStyle = pal.emeraldSoft;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(v1X, optY, 3.6, 0, Math.PI * 2);
  ctx.fillStyle = pal.emerald;
  ctx.fill();
  ctx.strokeStyle = pal.bg;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Draggable vertical line for current Bid b1
  const b1X = mapX(state.b1);
  ctx.save();
  ctx.strokeStyle = pal.ink;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(b1X, plotY);
  ctx.lineTo(b1X, plotY + plotH);
  ctx.stroke();
  ctx.restore();

  // Live points on the 3 curves at current b1
  const p0 = currentSol.bidders[0];
  const liveDots = [
    { val: p0.firstPriceUtility, color: pal.crimson },
    { val: p0.gspUtility, color: pal.amber },
    { val: p0.vcgUtility, color: pal.emerald },
  ];
  for (const d of liveDots) {
    const dy = mapY(d.val);
    if (dy >= plotY && dy <= plotY + plotH) {
      ctx.beginPath();
      ctx.arc(b1X, dy, 4.2, 0, Math.PI * 2);
      ctx.fillStyle = d.color;
      ctx.fill();
      ctx.strokeStyle = pal.bg;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
  }

  // Non-overlapping top badges for b1 and v1 (always kept in top header band, side-by-side if close)
  const b1PillX = clamp(b1X, plotX + 36, plotX + plotW - 36);
  let v1PillX = clamp(v1X, plotX + 26, plotX + plotW - 26);
  const minCenterGap = 62;
  if (Math.abs(v1PillX - b1PillX) < minCenterGap) {
    const tryRight = b1PillX + minCenterGap;
    const tryLeft = b1PillX - minCenterGap;
    v1PillX = tryRight <= plotX + plotW - 26 ? tryRight : Math.max(plotX + 26, tryLeft);
  }

  drawPill(ctx, `v₁=${Math.round(state.v1)}`, v1PillX, plotY + 11, {
    bg: pal.bg,
    border: pal.accent,
    color: pal.accent,
    font: `700 9.5px ${FONT_MONO}`,
    align: 'center',
  });

  drawPill(ctx, `◀ b₁=${Math.round(state.b1)} ▶`, b1PillX, plotY + 11, {
    bg: pal.ink,
    border: pal.ink,
    color: pal.bg,
    font: `700 9.5px ${FONT_MONO}`,
    align: 'center',
  });

  // Annotate GSP deviation peak LAST (highest z-order) with leader line clear of VCG curve & b1 cursor
  if (curve.gspIncentiveToDeviate && curve.bestGsp) {
    const gx = mapX(curve.bestGsp.bid);
    const gy = mapY(curve.bestGsp.gspUtility);
    const vcgYAtG = mapY(curve.bestGsp.vcgUtility);

    ctx.beginPath();
    ctx.arc(gx, gy, 4.2, 0, Math.PI * 2);
    ctx.fillStyle = pal.amber;
    ctx.fill();
    ctx.strokeStyle = pal.bg;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Offset horizontally away from the black b1 cursor line if close
    let pillX = gx;
    if (Math.abs(gx - b1X) < 52) {
      const shiftLeft = gx - 58;
      const shiftRight = gx + 58;
      pillX = shiftLeft >= plotX + 54 ? shiftLeft : Math.min(plotX + plotW - 56, shiftRight);
    }
    pillX = clamp(pillX, plotX + 54, plotX + plotW - 56);

    // Place cleanly above the VCG curve if headroom allows, else cleanly below the GSP curve
    const aboveY = Math.min(gy, vcgYAtG) - 18;
    const belowY = gy + 22;
    const pillY =
      aboveY >= plotY + 30
        ? aboveY
        : clamp(belowY, plotY + 30, plotY + plotH - 24);

    // Subtle leader line from amber peak dot to the pill
    ctx.save();
    ctx.strokeStyle = pal.amber;
    ctx.lineWidth = 1.1;
    ctx.setLineDash([2, 2]);
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(pillX, pillY);
    ctx.stroke();
    ctx.restore();

    drawPill(ctx, `GSP 压价套利 +${fmtVal(curve.gspDeviationGain, 1)}`, pillX, pillY, {
      bg: pal.bg,
      border: pal.amber,
      color: pal.amber,
      font: `700 ${compact ? 8.5 : 9.2}px ${FONT_SANS}`,
      align: 'center',
    });
  }

  ctx.restore();

  return { x: plotX, y: plotY, w: plotW, h: plotH, maxBid };
}

function drawExternalityPanel(ctx, x0, y0, w, h, pal, currentSol) {
  const compact = w < 290 || h < 230;
  const bidderColors = getBidderColors(pal);
  const p0 = currentSol.bidders[0];

  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, y0, w, h);
  ctx.clip();

  // Panel Title
  ctx.font = `700 ${compact ? 10.5 : 11.5}px ${FONT_SANS}`;
  ctx.fillStyle = pal.ink;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('VCG 反事实外部性拆解 (a* vs a₋₁*)', x0 + 10, y0 + 7);

  // Split right panel into Upper (counterfactual slot comparison) & Lower (stacked externality bar)
  const topY = y0 + (compact ? 26 : 30);
  const lowerH = compact ? 78 : 92;
  const upperH = Math.max(96, h - (topY - y0) - lowerH - 6);

  const innerPadX = compact ? 10 : 14;
  const colW = Math.min(compact ? 124 : 146, Math.floor((w - innerPadX * 2 - (compact ? 38 : 54)) * 0.5));
  const useShortNames = compact || colW < 126;
  const leftColX = x0 + innerPadX;
  const rightColX = x0 + w - innerPadX - colW;

  // Column headers
  ctx.font = `700 ${compact ? 9.5 : 10}px ${FONT_SANS}`;
  ctx.fillStyle = pal.ink2;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('有你参与 a*', leftColX + colW * 0.5, topY);
  ctx.fillText('移除你后 a₋₁*', rightColX + colW * 0.5, topY);

  const rowsTop = topY + 16;
  const numRows = 4; // 3 slots + 1 unallocated row
  const rowGap = compact ? 4 : 6;
  const rowH = clamp(Math.floor((upperH - 18 - rowGap * (numRows - 1)) / numRows), 20, 32);

  // Build row center positions for displacement arrows
  const leftPosByBidder = new Map();
  const rightPosByBidder = new Map();

  // Draw Left Column (Actual allocation a*)
  for (let r = 0; r < numRows; r++) {
    const ry = rowsTop + r * (rowH + rowGap);
    const bidderIdx = currentSol.order[r];
    const bInfo = currentSol.bidders[bidderIdx];
    const isSlot = r < currentSol.m;
    const isYou = bidderIdx === 0;
    const col = bidderColors[bidderIdx % bidderColors.length];

    leftPosByBidder.set(bidderIdx, { x: leftColX + colW, y: ry + rowH * 0.5 });

    drawRoundedRect(ctx, leftColX, ry, colW, rowH, 6);
    ctx.fillStyle = isYou
      ? pal.emeraldSoft
      : isSlot
        ? pal.bgSubtle
        : pal.isDark
          ? 'rgba(255,255,255,0.03)'
          : 'rgba(20,20,22,0.025)';
    ctx.fill();
    ctx.strokeStyle = isYou ? pal.emerald : pal.grid;
    ctx.lineWidth = isYou ? 1.5 : 1;
    ctx.stroke();

    // Left color accent bar
    drawRoundedRect(ctx, leftColX + 2, ry + 3, 3.5, rowH - 6, 2);
    ctx.fillStyle = col;
    ctx.fill();

    // Slot tag + bidder name + bid
    const slotTag = isSlot ? `S${r + 1}` : '落选';
    ctx.font = `700 ${compact ? 8.5 : 9.2}px ${FONT_MONO}`;
    ctx.fillStyle = isSlot ? pal.ink3 : pal.crimson;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(slotTag, leftColX + 9, ry + rowH * 0.5);

    ctx.font = `700 ${compact ? 9.5 : 10}px ${FONT_SANS}`;
    ctx.fillStyle = isYou ? pal.emerald : pal.ink;
    const nameStr = useShortNames ? BIDDER_SHORT[bidderIdx] : BIDDER_NAMES[bidderIdx];
    ctx.fillText(nameStr, leftColX + (isSlot ? 26 : 33), ry + rowH * 0.5);

    ctx.font = `600 ${compact ? 8.8 : 9.5}px ${FONT_MONO}`;
    ctx.fillStyle = pal.ink2;
    ctx.textAlign = 'right';
    ctx.fillText(`b=${Math.round(bInfo.bid)}`, leftColX + colW - 6, ry + rowH * 0.5);
  }

  // Draw Right Column (Counterfactual without Player 1: a_{-1}^*)
  const orderWithout = p0.orderWithout;
  for (let r = 0; r < numRows; r++) {
    const ry = rowsTop + r * (rowH + rowGap);
    const isSlot = r < currentSol.m;
    const bidderIdx = orderWithout[r];

    drawRoundedRect(ctx, rightColX, ry, colW, rowH, 6);
    if (bidderIdx !== undefined) {
      const bInfo = currentSol.bidders[bidderIdx];
      const col = bidderColors[bidderIdx % bidderColors.length];
      const displaced = p0.externalityBreakdown.some((item) => item.bidderIndex === bidderIdx);
      rightPosByBidder.set(bidderIdx, { x: rightColX, y: ry + rowH * 0.5 });

      ctx.fillStyle = displaced
        ? pal.isDark
          ? 'rgba(255,255,255,0.06)'
          : 'rgba(67,56,202,0.055)'
        : pal.bgSubtle;
      ctx.fill();
      ctx.strokeStyle = displaced ? col : pal.grid;
      ctx.lineWidth = displaced ? 1.4 : 1;
      ctx.stroke();

      drawRoundedRect(ctx, rightColX + 2, ry + 3, 3.5, rowH - 6, 2);
      ctx.fillStyle = col;
      ctx.fill();

      ctx.font = `700 ${compact ? 8.5 : 9.2}px ${FONT_MONO}`;
      ctx.fillStyle = pal.ink3;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(isSlot ? `S${r + 1}` : '空位', rightColX + 9, ry + rowH * 0.5);

      ctx.font = `700 ${compact ? 9.5 : 10}px ${FONT_SANS}`;
      ctx.fillStyle = pal.ink;
      ctx.fillText(
        useShortNames ? BIDDER_SHORT[bidderIdx] : BIDDER_NAMES[bidderIdx],
        rightColX + 26,
        ry + rowH * 0.5
      );

      ctx.font = `600 ${compact ? 8.5 : 9.2}px ${FONT_MONO}`;
      ctx.fillStyle = pal.ink2;
      ctx.textAlign = 'right';
      const alphaStr = isSlot ? `α=${currentSol.ctrs[r].toFixed(2)}` : 'α=0';
      ctx.fillText(alphaStr, rightColX + colW - 6, ry + rowH * 0.5);
    } else {
      ctx.fillStyle = 'transparent';
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = `500 9px ${FONT_SANS}`;
      ctx.fillStyle = pal.ink3;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('（你已移除）', rightColX + colW * 0.5, ry + rowH * 0.5);
    }
  }

  // Draw curved displacement arrows for rivals lifted upward when Player 1 is removed
  const midX = (leftColX + colW + rightColX) * 0.5;
  for (const item of p0.externalityBreakdown) {
    const pFrom = leftPosByBidder.get(item.bidderIndex);
    const pTo = rightPosByBidder.get(item.bidderIndex);
    if (!pFrom || !pTo) continue;
    const col = bidderColors[item.bidderIndex % bidderColors.length];

    ctx.save();
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(pFrom.x + 2, pFrom.y);
    ctx.bezierCurveTo(midX, pFrom.y, midX, pTo.y, pTo.x - 4, pTo.y);
    ctx.stroke();

    // Arrowhead
    const ang = Math.atan2(pTo.y - pFrom.y, pTo.x - pFrom.x) * 0.35;
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(pTo.x - 2, pTo.y);
    ctx.lineTo(pTo.x - 8, pTo.y - 3.6 - ang * 2);
    ctx.lineTo(pTo.x - 8, pTo.y + 3.6 - ang * 2);
    ctx.closePath();
    ctx.fill();

    // Small delta-alpha pill on the connector if corridor is wide enough
    if (rightColX - (leftColX + colW) >= 34) {
      const mx = midX;
      const my = (pFrom.y + pTo.y) * 0.5;
      drawPill(ctx, `+${item.deltaCtr.toFixed(2)}`, mx, my, {
        bg: pal.bg,
        border: col,
        color: col,
        font: `700 8px ${FONT_MONO}`,
        align: 'center',
      });
    }
    ctx.restore();
  }

  // Lower Section: Stacked Externality Bar & Exact Equation
  const barSectionY = y0 + h - lowerH;
  ctx.strokeStyle = pal.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x0 + 10, barSectionY);
  ctx.lineTo(x0 + w - 10, barSectionY);
  ctx.stroke();

  const barX = x0 + innerPadX;
  const barW = w - innerPadX * 2;
  const barY = barSectionY + (compact ? 22 : 26);
  const barH = compact ? 18 : 22;

  ctx.font = `700 ${compact ? 9.5 : 10.5}px ${FONT_SANS}`;
  ctx.fillStyle = pal.ink2;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('你的 VCG 外部性总支付拆解', barX, barSectionY + 6);

  ctx.font = `700 ${compact ? 10 : 11}px ${FONT_MONO}`;
  ctx.fillStyle = pal.emerald;
  ctx.textAlign = 'right';
  ctx.fillText(`p₁ = ${fmtVal(p0.vcgPayment, 2)}`, barX + barW, barSectionY + 6);

  // Stacked bar background
  drawRoundedRect(ctx, barX, barY, barW, barH, 6);
  ctx.fillStyle = pal.bgSubtle;
  ctx.fill();
  ctx.strokeStyle = pal.grid;
  ctx.lineWidth = 1;
  ctx.stroke();

  if (p0.vcgPayment > 1e-6 && p0.externalityBreakdown.length > 0) {
    // Clip to rounded bar interior
    ctx.save();
    drawRoundedRect(ctx, barX, barY, barW, barH, 6);
    ctx.clip();
    let curX = barX;
    for (const item of p0.externalityBreakdown) {
      const segW = (item.externality / p0.vcgPayment) * barW;
      const col = bidderColors[item.bidderIndex % bidderColors.length];
      ctx.fillStyle = col;
      ctx.fillRect(curX, barY, Math.max(2, segW - 1), barH);
      if (segW >= 40) {
        ctx.font = `700 ${compact ? 8.2 : 9}px ${FONT_MONO}`;
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${BIDDER_SHORT[item.bidderIndex]}:${fmtVal(item.externality, 1)}`, curX + segW * 0.5, barY + barH * 0.5);
      }
      curX += segW;
    }
    ctx.restore();
  } else {
    ctx.font = `600 9.5px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink3;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('未挤占任何对手，外部性支付 p₁ = 0.00', barX + barW * 0.5, barY + barH * 0.5);
  }

  // Exact arithmetic equation line
  const eqY = barY + barH + (compact ? 7 : 9);
  ctx.font = `500 ${compact ? 8.3 : 9.2}px ${FONT_MONO}`;
  ctx.fillStyle = pal.ink2;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  if (p0.externalityBreakdown.length > 0) {
    const terms = p0.externalityBreakdown
      .map((it) => `${it.deltaCtr.toFixed(2)}×${Math.round(it.bid)}`)
      .join(' + ');
    ctx.fillText(`ΣΔα·b = ${terms} = ${fmtVal(p0.externalitySum, 2)}`, barX, eqY);
  } else {
    ctx.fillText('ΣΔα·b = 0.00（你未入选槽位，不造成外部性）', barX, eqY);
  }

  // Bottom quick payment comparison across all 3 mechanisms
  const cmpY = eqY + (compact ? 14 : 16);
  ctx.font = `600 ${compact ? 8.4 : 9.2}px ${FONT_MONO}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = pal.emerald;
  ctx.fillText(`VCG ${fmtVal(p0.vcgPayment, 1)}`, barX, cmpY);

  ctx.fillStyle = pal.amber;
  ctx.textAlign = 'center';
  ctx.fillText(`GSP ${fmtVal(p0.gspPayment, 1)}`, barX + barW * 0.5, cmpY);

  ctx.fillStyle = pal.crimson;
  ctx.textAlign = 'right';
  ctx.fillText(`一价 ${fmtVal(p0.firstPricePayment, 1)}`, barX + barW, cmpY);

  ctx.restore();
}

function drawModeDsic(ctx, width, height, pal, state, curve, currentSol) {
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = pal.bg;
  ctx.fillRect(0, 0, width, height);

  const stacked = width < 560;
  let leftPlotRect;

  if (stacked) {
    const topH = Math.round(height * 0.51);
    const botH = height - topH;
    leftPlotRect = drawUtilityCurvePanel(ctx, 0, 0, width, topH, pal, state, curve, currentSol);

    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(10, topH + 0.5);
    ctx.lineTo(width - 10, topH + 0.5);
    ctx.stroke();

    drawExternalityPanel(ctx, 0, topH, width, botH, pal, currentSol);
  } else {
    const leftW = Math.round(width * 0.54);
    const rightW = width - leftW;
    leftPlotRect = drawUtilityCurvePanel(ctx, 0, 0, leftW, height, pal, state, curve, currentSol);

    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(leftW + 0.5, 10);
    ctx.lineTo(leftW + 0.5, height - 10);
    ctx.stroke();

    drawExternalityPanel(ctx, leftW, 0, rightW, height, pal, currentSol);
  }

  return leftPlotRect;
}

// ============================================================================
// Mode B Rendering: 60-Round Dynamics (First-Price Sawtooth vs VCG Steady State)
// ============================================================================

function drawTrajectoriesPanel(ctx, x0, y0, w, h, pal, sim, shownRound) {
  const compact = w < 290 || h < 230;
  const bidderColors = getBidderColors(pal);
  const T = sim.rounds;
  const curIdx = clamp(Math.round(shownRound) - 1, 0, T - 1);

  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, y0, w, h);
  ctx.clip();

  // Header + bidder color legend
  ctx.font = `700 ${compact ? 10 : 11}px ${FONT_SANS}`;
  ctx.fillStyle = pal.ink;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(compact ? '60 轮报价轨迹对比' : '60 轮报价演化轨迹（一价锯齿震荡 vs VCG 一步稳态）', x0 + 10, y0 + 7);

  // Bidder legend strip on top right (or second row on compact)
  const legY = compact ? y0 + 23 : y0 + 12;
  ctx.font = `600 ${compact ? 8.4 : 9.2}px ${FONT_MONO}`;
  ctx.textBaseline = 'middle';
  let rx = x0 + w - 10;
  for (let i = sim.trueValues.length - 1; i >= 0; i--) {
    const lbl = `${BIDDER_SHORT[i]}(${Math.round(sim.trueValues[i])})`;
    const tw = ctx.measureText(lbl).width;
    ctx.fillStyle = pal.ink2;
    ctx.textAlign = 'right';
    ctx.fillText(lbl, rx, legY);
    rx -= tw + 4;
    ctx.fillStyle = bidderColors[i % bidderColors.length];
    ctx.fillRect(rx - 7, legY - 2, 7, 4);
    rx -= 12;
  }

  const topOffset = compact ? 33 : 26;
  const availH = h - topOffset - 6;
  const topTrackH = Math.round(availH * 0.54);
  const botTrackH = availH - topTrackH;

  const yMax = Math.ceil((Math.max(...sim.trueValues) + 10) / 20) * 20;
  const yMin = 0;

  const drawTrack = (ty0, th, history, title, isFirstPrice) => {
    const padL = compact ? 30 : 36;
    const padR = 10;
    const padT = 18;
    const padB = isFirstPrice ? 8 : 20;
    const px = x0 + padL;
    const py = ty0 + padT;
    const pw = Math.max(70, w - padL - padR);
    const ph = Math.max(40, th - padT - padB);

    const mapX = (roundIdx) => px + (roundIdx / Math.max(1, T - 1)) * pw;
    const mapY = (val) => py + ph - ((clamp(val, yMin, yMax) - yMin) / Math.max(1, yMax - yMin)) * ph;

    // Sub-track title
    ctx.font = `700 ${compact ? 9 : 10}px ${FONT_SANS}`;
    ctx.fillStyle = isFirstPrice ? pal.crimson : pal.emerald;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(title, px, ty0 + 3);

    if (isFirstPrice) {
      ctx.font = `600 ${compact ? 8 : 8.8}px ${FONT_SANS}`;
      ctx.fillStyle = pal.crimson;
      ctx.textAlign = 'right';
      ctx.fillText('浅红带 = 资源错配轮', px + pw, ty0 + 4);
    } else {
      ctx.font = `600 ${compact ? 8 : 8.8}px ${FONT_SANS}`;
      ctx.fillStyle = pal.emerald;
      ctx.textAlign = 'right';
      ctx.fillText('bᵢ(t) ≡ vᵢ · 零错配', px + pw, ty0 + 4);
    }

    // Highlight misallocated rounds on First-Price track
    if (isFirstPrice) {
      const colStep = pw / Math.max(1, T - 1);
      ctx.fillStyle = pal.crimsonSoft;
      for (let t = 0; t < T; t++) {
        if (history[t].misallocated) {
          const sx = mapX(t) - colStep * 0.45;
          ctx.fillRect(Math.max(px, sx), py, Math.min(colStep * 0.9, px + pw - Math.max(px, sx)), ph);
        }
      }
    }

    // Gridlines
    const yTicks = [0, Math.round(yMax * 0.5), yMax];
    ctx.font = `500 ${compact ? 8 : 9}px ${FONT_MONO}`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (const yv of yTicks) {
      const yy = mapY(yv);
      ctx.strokeStyle = yv === 0 ? pal.axis : pal.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(px, yy);
      ctx.lineTo(px + pw, yy);
      ctx.stroke();
      ctx.fillStyle = pal.ink3;
      ctx.fillText(String(yv), px - 4, yy);
    }

    // Faint true valuation reference lines
    ctx.save();
    ctx.setLineDash([2, 3]);
    ctx.lineWidth = 1;
    for (let i = 0; i < sim.trueValues.length; i++) {
      const yy = mapY(sim.trueValues[i]);
      ctx.strokeStyle = bidderColors[i % bidderColors.length];
      ctx.globalAlpha = isFirstPrice ? 0.22 : 0.16;
      ctx.beginPath();
      ctx.moveTo(px, yy);
      ctx.lineTo(px + pw, yy);
      ctx.stroke();
    }
    ctx.restore();

    // Draw bidder lines: faint full trajectory + bold active trajectory up to curIdx
    for (let i = 0; i < sim.trueValues.length; i++) {
      const col = bidderColors[i % bidderColors.length];

      // Faint preview beyond curIdx
      if (curIdx < T - 1) {
        ctx.save();
        ctx.strokeStyle = col;
        ctx.globalAlpha = 0.22;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        for (let t = curIdx; t < T; t++) {
          const xx = mapX(t);
          const yy = mapY(history[t].bids[i]);
          if (t === curIdx) ctx.moveTo(xx, yy);
          else ctx.lineTo(xx, yy);
        }
        ctx.stroke();
        ctx.restore();
      }

      // Bold active trajectory 0..curIdx
      ctx.save();
      ctx.strokeStyle = col;
      ctx.lineWidth = isFirstPrice ? 1.9 : 2.1;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (let t = 0; t <= curIdx; t++) {
        const xx = mapX(t);
        const yy = mapY(history[t].bids[i]);
        if (t === 0) ctx.moveTo(xx, yy);
        else ctx.lineTo(xx, yy);
      }
      ctx.stroke();
      ctx.restore();

      // Current round dot
      const cx = mapX(curIdx);
      const cy = mapY(history[curIdx].bids[i]);
      ctx.beginPath();
      ctx.arc(cx, cy, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.strokeStyle = pal.bg;
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }

    // Active round vertical cursor
    const curX = mapX(curIdx);
    ctx.save();
    ctx.strokeStyle = pal.ink3;
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(curX, py);
    ctx.lineTo(curX, py + ph);
    ctx.stroke();
    ctx.restore();

    // X-axis ticks on bottom track
    if (!isFirstPrice) {
      const xLabels = [1, 15, 30, 45, T];
      ctx.font = `500 ${compact ? 8 : 9}px ${FONT_MONO}`;
      ctx.fillStyle = pal.ink3;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      for (const r of xLabels) {
        const xx = mapX(r - 1);
        ctx.fillText(`t=${r}`, xx, py + ph + 4);
      }
    }
  };

  drawTrack(y0 + topOffset, topTrackH, sim.fpHistory, '第一价格 · 压价试探与跳价反超震荡', true);
  drawTrack(y0 + topOffset + topTrackH, botTrackH, sim.vcgHistory, 'VCG 机制 · 占优策略一步稳态', false);

  ctx.restore();
}

function drawDynamicsStatsPanel(ctx, x0, y0, w, h, pal, sim, shownRound) {
  const compact = w < 260 || h < 220;
  const s = sim.summary;
  const curIdx = clamp(Math.round(shownRound) - 1, 0, sim.rounds - 1);

  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, y0, w, h);
  ctx.clip();

  const padX = compact ? 10 : 14;
  const innerW = w - padX * 2;

  ctx.font = `700 ${compact ? 10 : 11}px ${FONT_SANS}`;
  ctx.fillStyle = pal.ink;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('配置效率与平台收益统计 (60 轮)', x0 + padX, y0 + 7);

  // 1. Comparative Efficiency & Revenue Bars
  const drawCompareBar = (by, label, fpVal, vcgVal, maxVal, formatFn) => {
    ctx.font = `700 ${compact ? 9 : 10}px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink2;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(label, x0 + padX, by);

    const barH = compact ? 11 : 13;
    const row1Y = by + 15;
    const row2Y = row1Y + barH + 5;
    const labelW = 30;
    const valW = compact ? 42 : 48;
    const trackX = x0 + padX + labelW;
    const trackW = Math.max(40, innerW - labelW - valW);

    const rows = [
      { tag: '一价', val: fpVal, color: pal.crimson, ry: row1Y },
      { tag: 'VCG', val: vcgVal, color: pal.emerald, ry: row2Y },
    ];

    for (const row of rows) {
      ctx.font = `700 ${compact ? 8.5 : 9.2}px ${FONT_SANS}`;
      ctx.fillStyle = row.color;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(row.tag, x0 + padX, row.ry + barH * 0.5);

      drawRoundedRect(ctx, trackX, row.ry, trackW, barH, 4);
      ctx.fillStyle = pal.bgSubtle;
      ctx.fill();

      const frac = clamp(row.val / Math.max(1e-6, maxVal), 0, 1);
      if (frac > 0.01) {
        drawRoundedRect(ctx, trackX, row.ry, Math.max(4, trackW * frac), barH, 4);
        ctx.fillStyle = row.color;
        ctx.fill();
      }

      ctx.font = `700 ${compact ? 8.8 : 9.5}px ${FONT_MONO}`;
      ctx.fillStyle = pal.ink;
      ctx.textAlign = 'right';
      ctx.fillText(formatFn(row.val), x0 + padX + innerW, row.ry + barH * 0.5);
    }

    return row2Y + barH + (compact ? 9 : 12);
  };

  let curY = y0 + (compact ? 25 : 30);
  curY = drawCompareBar(
    curY,
    '平均社会福利效率 W/W*',
    s.fpAvgEfficiency * 100,
    s.vcgAvgEfficiency * 100,
    100,
    (v) => `${v.toFixed(1)}%`
  );

  const maxRev = Math.max(10, s.fpAvgRevenue, s.vcgAvgRevenue) * 1.15;
  curY = drawCompareBar(
    curY,
    '平台平均每轮收益 R̄',
    s.fpAvgRevenue,
    s.vcgAvgRevenue,
    maxRev,
    (v) => v.toFixed(1)
  );

  // 2. Two compact KPI cards (Misallocation rounds & Bid Volatility)
  const cardGap = 8;
  const cardW = (innerW - cardGap) * 0.5;
  const cardH = compact ? 42 : 48;

  const drawKpi = (kx, ky, title, mainText, subText, accentColor) => {
    drawRoundedRect(ctx, kx, ky, cardW, cardH, 7);
    ctx.fillStyle = pal.bgSubtle;
    ctx.fill();
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.font = `600 ${compact ? 8.3 : 9}px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink3;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(title, kx + 7, ky + 5);

    ctx.font = `700 ${compact ? 10.5 : 12}px ${FONT_MONO}`;
    ctx.fillStyle = accentColor;
    ctx.fillText(mainText, kx + 7, ky + (compact ? 16 : 18));

    ctx.font = `500 ${compact ? 7.8 : 8.5}px ${FONT_MONO}`;
    ctx.fillStyle = pal.ink2;
    ctx.fillText(subText, kx + 7, ky + (compact ? 29 : 33));
  };

  drawKpi(
    x0 + padX,
    curY,
    '一价资源错配轮次',
    `${s.fpMisallocatedRounds}/${sim.rounds} 轮`,
    `占比 ${(s.fpMisallocationRate * 100).toFixed(1)}% · VCG 0%`,
    s.fpMisallocatedRounds > 0 ? pal.crimson : pal.emerald
  );
  drawKpi(
    x0 + padX + cardW + cardGap,
    curY,
    '出价波动率 (策略内耗)',
    `σ=${s.fpVolatility.toFixed(2)}`,
    `VCG 波动 σ=0.00`,
    pal.amber
  );

  curY += cardH + (compact ? 8 : 10);

  // 3. Round-by-Round Efficiency Sparkline (if vertical space allows)
  const sparkH = y0 + h - curY - 14;
  if (sparkH >= 34) {
    ctx.font = `700 ${compact ? 8.5 : 9.2}px ${FONT_SANS}`;
    ctx.fillStyle = pal.ink2;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('逐轮效率轨迹 η(t)', x0 + padX, curY);

    const sy = curY + 14;
    const sh = Math.max(20, sparkH - 12);
    const sx = x0 + padX;
    const sw = innerW;

    let minEff = 0.85;
    for (const e of sim.fpHistory) {
      if (e.efficiency < minEff) minEff = e.efficiency;
    }
    const effFloor = Math.max(0.5, Math.floor(minEff * 20) / 20 - 0.03);
    const mapEX = (i) => sx + (i / Math.max(1, sim.rounds - 1)) * sw;
    const mapEY = (eff) => sy + sh - ((clamp(eff, effFloor, 1.02) - effFloor) / (1.02 - effFloor)) * sh;

    drawRoundedRect(ctx, sx, sy, sw, sh, 5);
    ctx.fillStyle = pal.bgSubtle;
    ctx.fill();

    // 100% VCG baseline
    const y100 = mapEY(1.0);
    ctx.strokeStyle = pal.emerald;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(sx + 2, y100);
    ctx.lineTo(sx + sw - 2, y100);
    ctx.stroke();

    // First-Price efficiency curve
    ctx.strokeStyle = pal.crimson;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let t = 0; t <= curIdx; t++) {
      const xx = mapEX(t);
      const yy = mapEY(sim.fpHistory[t].efficiency);
      if (t === 0) ctx.moveTo(xx, yy);
      else ctx.lineTo(xx, yy);
    }
    ctx.stroke();

    // Current dot
    const cx = mapEX(curIdx);
    const cy = mapEY(sim.fpHistory[curIdx].efficiency);
    ctx.beginPath();
    ctx.arc(cx, cy, 3, 0, Math.PI * 2);
    ctx.fillStyle = pal.crimson;
    ctx.fill();

    // Right-aligned live value
    ctx.font = `700 8.8px ${FONT_MONO}`;
    ctx.fillStyle = pal.crimson;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillText(
      `t=${curIdx + 1}: ${(sim.fpHistory[curIdx].efficiency * 100).toFixed(1)}%`,
      sx + sw,
      curY
    );
  }

  ctx.restore();
}

function drawModeDynamics(ctx, width, height, pal, sim, shownRound) {
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = pal.bg;
  ctx.fillRect(0, 0, width, height);

  const stacked = width < 560;
  if (stacked) {
    const topH = Math.round(height * 0.54);
    const botH = height - topH;
    drawTrajectoriesPanel(ctx, 0, 0, width, topH, pal, sim, shownRound);

    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(10, topH + 0.5);
    ctx.lineTo(width - 10, topH + 0.5);
    ctx.stroke();

    drawDynamicsStatsPanel(ctx, 0, topH, width, botH, pal, sim, shownRound);
  } else {
    const leftW = Math.round(width * 0.6);
    const rightW = width - leftW;
    drawTrajectoriesPanel(ctx, 0, 0, leftW, height, pal, sim, shownRound);

    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(leftW + 0.5, 10);
    ctx.lineTo(leftW + 0.5, height - 10);
    ctx.stroke();

    drawDynamicsStatsPanel(ctx, leftW, 0, rightW, height, pal, sim, shownRound);
  }
}

// ============================================================================
// Interactive Lab Mount & Lifecycle
// ============================================================================

export function mountVcgAuctionLab(containerEl, hostApi) {
  if (!containerEl) return () => {};
  ensureVcgStyles();
  const isFirstPriceCf = () => Boolean(hostApi?.getCfFlags?.()?.['switch-first-price']);

  const shell = createLabShell(containerEl, {
    title: '实时仿真 · VCG 外部性定价、占优策略激励相容与一价/二价博弈',
    badge: '博弈论 / 机制设计',
    formula: FORMULA_DSIC,
    hint: HINT_DSIC,
    stageClass: 'af-sb-stage--vcg',
  });
  shell.card.classList.add('af-vcg-card');

  // Dual-mode tabs in header
  const tabBar = document.createElement('div');
  tabBar.className = 'af-sb-tabs';
  tabBar.setAttribute('role', 'tablist');
  tabBar.innerHTML = `
    <button type="button" class="af-sb-tab is-active" data-mode="dsic">VCG 外部性定价与诚实占优检验 (DSIC)</button>
    <button type="button" class="af-sb-tab" data-mode="dynamics">多轮重复竞价动力学（一价震荡 vs VCG 稳态）</button>
  `;
  const badgeEl = shell.headEl.querySelector('.af-sb-badge');
  shell.headEl.insertBefore(tabBar, badgeEl);

  const initialPreset = VCG_PRESETS[0];
  const initialDyn = DYNAMICS_PRESETS[0];

  const state = {
    mode: 'dsic',
    // Mode A
    presetId: initialPreset.id,
    ctrs: initialPreset.ctrs.slice(),
    baseRivalValues: initialPreset.trueValues.slice(1),
    v1: initialPreset.trueValues[0],
    b1: initialPreset.defaultBid1,
    rivalHeat: 1.0,
    maxBid: 120,
    draggingBid: false,
    leftPlotRect: null,
    // Mode B
    dynPresetId: initialDyn.id,
    dynTrueValues: initialDyn.trueValues.slice(),
    dynCtrs: initialDyn.ctrs.slice(),
    shadeStep: initialDyn.shadeStep,
    jumpMargin: initialDyn.jumpMargin,
    rounds: 60,
    shownRound: 60,
    playingDyn: false,
    dynAccum: 0,
    dynSimCache: null,
  };

  function getModeAValues() {
    const scaledRivals = state.baseRivalValues.map((v) =>
      Math.round(clamp(v * state.rivalHeat, 6, 114))
    );
    return {
      trueValues: [state.v1, ...scaledRivals],
      rivalBids: scaledRivals,
    };
  }

  function rebuildDynSim() {
    state.dynSimCache = simulateAuctionDynamics({
      trueValues: state.dynTrueValues,
      ctrs: state.dynCtrs,
      rounds: state.rounds,
      shadeStep: state.shadeStep,
      jumpMargin: state.jumpMargin,
    });
  }
  rebuildDynSim();

  // Build controls DOM for both modes
  shell.controlsEl.innerHTML = `
    <div class="af-vcg-controls-row" data-panel="dsic">
      <div class="af-sb-presets">
        ${VCG_PRESETS.map(
          (p) =>
            `<button type="button" class="af-sb-btn${p.id === state.presetId ? ' is-active' : ''}" data-vcg-preset="${p.id}">${p.label}</button>`
        ).join('')}
        <button type="button" class="af-sb-btn af-vcg-btn-accent" data-act="truthful">一键诚实报价 (b₁ = v₁)</button>
      </div>
    </div>
    <div class="af-sb-ctrl" data-panel="dsic">
      <label for="af-vcg-v1">真实估值 v₁</label>
      <input id="af-vcg-v1" type="range" min="15" max="110" step="1" value="${state.v1}" />
      <span class="af-sb-val" data-val="v1">${state.v1}</span>
    </div>
    <div class="af-sb-ctrl" data-panel="dsic">
      <label for="af-vcg-b1">策略报价 b₁</label>
      <input id="af-vcg-b1" type="range" min="0" max="120" step="1" value="${state.b1}" />
      <span class="af-sb-val" data-val="b1">${state.b1}</span>
    </div>
    <div class="af-sb-ctrl" data-panel="dsic">
      <label for="af-vcg-heat">对手竞争热度</label>
      <input id="af-vcg-heat" type="range" min="0.7" max="1.25" step="0.05" value="1.00" />
      <span class="af-sb-val" data-val="heat">1.00×</span>
    </div>

    <div class="af-vcg-controls-row" data-panel="dynamics" style="display:none">
      <div class="af-sb-presets">
        ${DYNAMICS_PRESETS.map(
          (p) =>
            `<button type="button" class="af-sb-btn${p.id === state.dynPresetId ? ' is-active' : ''}" data-dyn-preset="${p.id}">${p.label}</button>`
        ).join('')}
        <button type="button" class="af-sb-btn" data-act="dyn-play">▶ 播放演化</button>
        <button type="button" class="af-sb-btn" data-act="dyn-step">⏭ 单步</button>
        <button type="button" class="af-sb-btn" data-act="dyn-reset">↺ 重置</button>
      </div>
    </div>
    <div class="af-sb-ctrl" data-panel="dynamics" style="display:none">
      <label for="af-vcg-shade">博弈试探激进度 (压价步长)</label>
      <input id="af-vcg-shade" type="range" min="1.0" max="6.5" step="0.5" value="${state.shadeStep.toFixed(1)}" />
      <span class="af-sb-val" data-val="shade">${state.shadeStep.toFixed(1)}</span>
    </div>
  `;

  const tabBtns = tabBar.querySelectorAll('.af-sb-tab');
  const dsicPanels = shell.controlsEl.querySelectorAll('[data-panel="dsic"]');
  const dynPanels = shell.controlsEl.querySelectorAll('[data-panel="dynamics"]');

  const presetBtns = shell.controlsEl.querySelectorAll('[data-vcg-preset]');
  const truthfulBtn = shell.controlsEl.querySelector('[data-act="truthful"]');
  const v1Slider = shell.controlsEl.querySelector('#af-vcg-v1');
  const v1ValEl = shell.controlsEl.querySelector('[data-val="v1"]');
  const b1Slider = shell.controlsEl.querySelector('#af-vcg-b1');
  const b1ValEl = shell.controlsEl.querySelector('[data-val="b1"]');
  const heatSlider = shell.controlsEl.querySelector('#af-vcg-heat');
  const heatValEl = shell.controlsEl.querySelector('[data-val="heat"]');

  const dynPresetBtns = shell.controlsEl.querySelectorAll('[data-dyn-preset]');
  const dynPlayBtn = shell.controlsEl.querySelector('[data-act="dyn-play"]');
  const dynStepBtn = shell.controlsEl.querySelector('[data-act="dyn-step"]');
  const dynResetBtn = shell.controlsEl.querySelector('[data-act="dyn-reset"]');
  const shadeSlider = shell.controlsEl.querySelector('#af-vcg-shade');
  const shadeValEl = shell.controlsEl.querySelector('[data-val="shade"]');

  let rafId = 0;
  let lastTs = 0;
  let disposed = false;

  function syncModeAInputs() {
    v1Slider.value = String(Math.round(state.v1));
    v1ValEl.textContent = String(Math.round(state.v1));
    b1Slider.value = String(Math.round(state.b1));
    b1ValEl.textContent = String(Math.round(state.b1));
    heatSlider.value = state.rivalHeat.toFixed(2);
    heatValEl.textContent = `${state.rivalHeat.toFixed(2)}×`;
  }

  function updateMetrics(sol, curve) {
    const fpCf = isFirstPriceCf();
    if (state.mode === 'dsic') {
      const p0 = sol.bidders[0];
      const slotText =
        p0.slot >= 0 ? `${SLOT_LABELS[p0.slot]} (α=${p0.ctr.toFixed(2)})` : '未入选 (α=0.00)';
      if (fpCf) {
        const fpPay = p0.fpPayment ?? (p0.ctr > 0 ? state.b1 * p0.ctr : 0);
        const fpUtil = p0.fpUtility ?? (p0.ctr > 0 ? (state.v1 - state.b1) * p0.ctr : 0);
        const truthfulFpUtil = 0;
        const bestFpUtil = Math.max(0, ...(curve?.points || []).map((pt) => pt.fpUtility || 0));
        shell.metricsEl.innerHTML = `
          <span class="af-sb-metric af-sb-metric--crimson">⚠ 一价机制（DSIC 崩塌）<strong>${slotText}</strong></span>
          <span class="af-sb-metric af-sb-metric--crimson">一价支付 b₁·α<strong>${fmtVal(fpPay, 2)}</strong></span>
          <span class="af-sb-metric ${fpUtil > 0 ? 'af-sb-metric--amber' : 'af-sb-metric--crimson'}">一价净效用 (v₁-b₁)α<strong>${fmtVal(fpUtil, 2)} (诚实报价=${truthfulFpUtil.toFixed(1)})</strong></span>
          <span class="af-sb-metric af-sb-metric--amber">压价套利空间<strong>+${fmtVal(Math.max(0, bestFpUtil - fpUtil), 2)}</strong></span>
        `;
        return;
      }
      const deltaOpt = p0.vcgUtility - curve.truthfulVcgUtility;
      const utilClass =
        p0.vcgUtility < -1e-6
          ? 'af-sb-metric--crimson'
          : Math.abs(deltaOpt) < 1e-6
            ? 'af-sb-metric--emerald'
            : 'af-sb-metric--amber';
      const deltaLabel =
        Math.abs(deltaOpt) < 1e-6
          ? '已达诚实最优'
          : `较诚实最优 ${fmtSigned(deltaOpt, 2)}`;
      const effClass = sol.isEfficient ? 'af-sb-metric--emerald' : 'af-sb-metric--crimson';

      shell.metricsEl.innerHTML = `
        <span class="af-sb-metric af-sb-metric--accent">获得坑位<strong>${slotText}</strong></span>
        <span class="af-sb-metric af-sb-metric--emerald">VCG 支付 p₁<strong>${fmtVal(p0.vcgPayment, 2)}${p0.ctr > 0 ? ` (CPC ${fmtVal(p0.vcgCpc, 1)})` : ''}</strong></span>
        <span class="af-sb-metric ${utilClass}">VCG 净效用 u₁<strong>${fmtVal(p0.vcgUtility, 2)} · ${deltaLabel}</strong></span>
        <span class="af-sb-metric ${effClass}">社会福利效率<strong>${(sol.efficiency * 100).toFixed(1)}%</strong></span>
      `;
    } else {
      const sim = state.dynSimCache;
      const s = sim.summary;
      const rIdx = clamp(Math.round(state.shownRound), 1, sim.rounds);
      shell.metricsEl.innerHTML = `
        <span class="af-sb-metric af-sb-metric--accent">演化进度<strong>第 ${rIdx} / ${sim.rounds} 轮</strong></span>
        <span class="af-sb-metric af-sb-metric--crimson">一价平均效率<strong>${(s.fpAvgEfficiency * 100).toFixed(1)}%（错配 ${s.fpMisallocatedRounds} 轮）</strong></span>
        <span class="af-sb-metric af-sb-metric--emerald">VCG 平均效率<strong>${(s.vcgAvgEfficiency * 100).toFixed(1)}%（错配 0 轮）</strong></span>
        <span class="af-sb-metric af-sb-metric--amber">策略波动率 / 平台均收<strong>σ=${s.fpVolatility.toFixed(2)} · R̄ ${s.fpAvgRevenue.toFixed(1)} vs ${s.vcgAvgRevenue.toFixed(1)}</strong></span>
      `;
    }
  }

  function redraw() {
    if (disposed) return;
    const pal = readThemePalette();
    const { ctx, width, height } = setupCanvasContext(shell.canvas);

    if (state.mode === 'dsic') {
      const { trueValues, rivalBids } = getModeAValues();
      const bids = [state.b1, ...rivalBids];
      const sol = solveSponsoredAuction(bids, trueValues, state.ctrs);
      const curve = scanBidUtilityCurve(trueValues, rivalBids, state.ctrs, state.maxBid, 240);
      state.leftPlotRect = drawModeDsic(ctx, width, height, pal, state, curve, sol);
      if (isFirstPriceCf() && state.leftPlotRect) {
        const p = state.leftPlotRect;
        // Overlay bold crimson First-Price highlight banner & truthful zero-utility marker
        ctx.save();
        const xTruth = p.x + clamp(state.v1 / state.maxBid, 0, 1) * p.w;
        ctx.fillStyle = pal.crimson;
        ctx.beginPath();
        ctx.arc(xTruth, p.y + p.h * 0.65, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = pal.bg;
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = pal.crimsonSoft;
        ctx.strokeStyle = pal.crimson;
        ctx.lineWidth = 1.2;
        const bx = p.x + 6;
        const by = p.y + 4;
        const bw = Math.min(width - 16, p.w - 12);
        ctx.fillRect(bx, by, bw, 22);
        ctx.strokeRect(bx, by, bw, 22);
        ctx.fillStyle = pal.crimson;
        ctx.font = `700 10px ${FONT_SANS}`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('⚠ 第一价格模式：诚实报价 b₁=v₁ 净效用 u₁≡0，压价才得正收益（激励相容崩溃）', bx + 7, by + 11);
        ctx.restore();
      }
      updateMetrics(sol, curve);
    } else {
      state.leftPlotRect = null;
      drawModeDynamics(ctx, width, height, pal, state.dynSimCache, state.shownRound);
      updateMetrics(null, null);
    }
  }

  function switchMode(nextMode) {
    if (state.mode === nextMode) return;
    state.mode = nextMode;
    tabBtns.forEach((btn) => btn.classList.toggle('is-active', btn.dataset.mode === nextMode));
    dsicPanels.forEach((el) => {
      el.style.display = nextMode === 'dsic' ? '' : 'none';
    });
    dynPanels.forEach((el) => {
      el.style.display = nextMode === 'dynamics' ? '' : 'none';
    });
    shell.setFormula(nextMode === 'dsic' ? FORMULA_DSIC : FORMULA_DYNAMICS);
    shell.setHint(nextMode === 'dsic' ? HINT_DSIC : HINT_DYNAMICS);
    shell.canvas.style.cursor = 'default';
    if (nextMode === 'dynamics') {
      state.shownRound = state.rounds;
      state.playingDyn = false;
      dynPlayBtn.textContent = '▶ 播放演化';
      dynPlayBtn.classList.remove('is-on');
    }
    redraw();
  }

  // Event bindings: Tabs
  tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => switchMode(btn.dataset.mode));
  });

  // Event bindings: Mode A
  presetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = VCG_PRESETS.find((item) => item.id === btn.dataset.vcgPreset);
      if (!p) return;
      state.presetId = p.id;
      state.ctrs = p.ctrs.slice();
      state.baseRivalValues = p.trueValues.slice(1);
      state.v1 = p.trueValues[0];
      state.b1 = p.defaultBid1;
      state.rivalHeat = 1.0;
      presetBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.vcgPreset === p.id));
      syncModeAInputs();
      redraw();
    });
  });

  truthfulBtn.addEventListener('click', () => {
    state.b1 = state.v1;
    syncModeAInputs();
    redraw();
  });

  v1Slider.addEventListener('input', () => {
    state.v1 = Number(v1Slider.value);
    v1ValEl.textContent = String(Math.round(state.v1));
    redraw();
  });

  b1Slider.addEventListener('input', () => {
    state.b1 = Number(b1Slider.value);
    b1ValEl.textContent = String(Math.round(state.b1));
    redraw();
  });

  heatSlider.addEventListener('input', () => {
    state.rivalHeat = Number(heatSlider.value);
    heatValEl.textContent = `${state.rivalHeat.toFixed(2)}×`;
    redraw();
  });

  // Direct drag interaction on Mode A left utility chart
  function updateBidFromClientX(clientX) {
    const plot = state.leftPlotRect;
    if (!plot || plot.w <= 0) return;
    const rect = shell.canvas.getBoundingClientRect();
    const relX = clientX - rect.left;
    const frac = clamp((relX - plot.x) / plot.w, 0, 1);
    const nextBid = Math.round(frac * plot.maxBid);
    if (nextBid !== state.b1) {
      state.b1 = nextBid;
      b1Slider.value = String(nextBid);
      b1ValEl.textContent = String(nextBid);
      redraw();
    }
  }

  function isInsideLeftPlot(clientX, clientY) {
    const plot = state.leftPlotRect;
    if (!plot) return false;
    const rect = shell.canvas.getBoundingClientRect();
    const rx = clientX - rect.left;
    const ry = clientY - rect.top;
    return rx >= plot.x - 10 && rx <= plot.x + plot.w + 10 && ry >= plot.y - 12 && ry <= plot.y + plot.h + 12;
  }

  const onPointerDown = (ev) => {
    if (state.mode !== 'dsic') return;
    if (!isInsideLeftPlot(ev.clientX, ev.clientY)) return;
    state.draggingBid = true;
    shell.canvas.style.cursor = 'ew-resize';
    if (shell.canvas.setPointerCapture) {
      try {
        shell.canvas.setPointerCapture(ev.pointerId);
      } catch {
        // ignore synthetic pointer events
      }
    }
    updateBidFromClientX(ev.clientX);
  };

  const onPointerMove = (ev) => {
    if (state.mode !== 'dsic') return;
    if (state.draggingBid) {
      updateBidFromClientX(ev.clientX);
    } else {
      shell.canvas.style.cursor = isInsideLeftPlot(ev.clientX, ev.clientY) ? 'ew-resize' : 'default';
    }
  };

  const onPointerUp = () => {
    if (!state.draggingBid) return;
    state.draggingBid = false;
    shell.canvas.style.cursor = 'default';
  };

  shell.canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);

  // Event bindings: Mode B
  dynPresetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = DYNAMICS_PRESETS.find((item) => item.id === btn.dataset.dynPreset);
      if (!p) return;
      state.dynPresetId = p.id;
      state.dynTrueValues = p.trueValues.slice();
      state.dynCtrs = p.ctrs.slice();
      state.jumpMargin = p.jumpMargin;
      dynPresetBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.dynPreset === p.id));
      rebuildDynSim();
      state.shownRound = state.rounds;
      redraw();
    });
  });

  dynPlayBtn.addEventListener('click', () => {
    state.playingDyn = !state.playingDyn;
    if (state.playingDyn && state.shownRound >= state.rounds) {
      state.shownRound = 1;
    }
    dynPlayBtn.textContent = state.playingDyn ? '❚❚ 暂停演化' : '▶ 播放演化';
    dynPlayBtn.classList.toggle('is-on', state.playingDyn);
    redraw();
  });

  dynStepBtn.addEventListener('click', () => {
    state.playingDyn = false;
    dynPlayBtn.textContent = '▶ 播放演化';
    dynPlayBtn.classList.remove('is-on');
    state.shownRound = state.shownRound >= state.rounds ? 1 : state.shownRound + 1;
    redraw();
  });

  dynResetBtn.addEventListener('click', () => {
    state.playingDyn = false;
    dynPlayBtn.textContent = '▶ 播放演化';
    dynPlayBtn.classList.remove('is-on');
    state.shownRound = 1;
    redraw();
  });

  shadeSlider.addEventListener('input', () => {
    state.shadeStep = Number(shadeSlider.value);
    shadeValEl.textContent = state.shadeStep.toFixed(1);
    rebuildDynSim();
    redraw();
  });

  // Animation loop for Mode B playback
  function tick(ts) {
    if (disposed) return;
    const dt = lastTs ? Math.min(0.08, Math.max(0, (ts - lastTs) / 1000)) : 0.016;
    lastTs = ts;

    if (state.mode === 'dynamics' && state.playingDyn) {
      state.dynAccum += dt * 9.5; // ~9.5 rounds per second
      if (state.dynAccum >= 1) {
        const inc = Math.floor(state.dynAccum);
        state.dynAccum -= inc;
        state.shownRound += inc;
        if (state.shownRound >= state.rounds) {
          state.shownRound = state.rounds;
          state.playingDyn = false;
          dynPlayBtn.textContent = '▶ 播放演化';
          dynPlayBtn.classList.remove('is-on');
        }
        redraw();
      }
    }
    rafId = window.requestAnimationFrame(tick);
  }

  const unbindCf = hostApi?.onCfChange?.(() => {
    redraw();
  });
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
    if (typeof unbindCf === 'function') unbindCf();
    unbindObservers();
  };
}

export const VCG_AUCTION_LAB = {
  vcg_auction: {
    title: '实时仿真 · VCG 外部性定价、占优策略激励相容与一价/二价博弈',
    badge: '博弈论 / 机制设计',
    mount: mountVcgAuctionLab,
  },
};
