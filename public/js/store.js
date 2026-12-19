// 数理经纬 · AxiomForge — Unified Learning State, SM-2 / Ebbinghaus SRS & SQLite Sync Store

import { getAuthState, isBackendAvailable } from './sso-ai.js';
import {
  getLearningMode as getCoreLearningMode,
  setLearningMode as setCoreLearningMode,
  normalizeLearningMode,
  onLearningModeChange,
} from './core/study-mode.js';
import { recordFpEvent } from './core/fp-telemetry.js';

export const LS_STATE_KEY = 'axiomforge_state_v1';
const DAY_MS = 24 * 60 * 60 * 1000;

// Canonical fallback catalog strictly aligned with CONTRACT.md 1.1 & 1.3
const FALLBACK_PILLARS = [
  { id: 'foundations', name: '逻辑、集合与数论', shortName: '数理基础', color: '#4338CA' },
  { id: 'algebra', name: '代数与对称结构', shortName: '代数结构', color: '#0F766E' },
  { id: 'analysis', name: '分析与微积分', shortName: '分析微积', color: '#1D4ED8' },
  { id: 'geometry', name: '几何与拓扑流形', shortName: '几何拓扑', color: '#7C3AED' },
  { id: 'dynamics', name: '微分方程与动力系统', shortName: '方程动力', color: '#B45309' },
  { id: 'probability', name: '概率、随机与信息论', shortName: '随机信息', color: '#0369A1' },
  { id: 'discrete', name: '离散数学、算法与博弈', shortName: '离散博弈', color: '#BE123C' },
  { id: 'optimization', name: '最优化与科学计算', shortName: '优化计算', color: '#047857' },
];

const FALLBACK_TOPICS = [
  // Foundations (6)
  { id: 'fnd-logic', pillarId: 'foundations', level: 1, title: '公理化体系与数学证明法' },
  { id: 'fnd-number', pillarId: 'foundations', level: 1, title: '初等数论、同余与欧几里得算法' },
  { id: 'fnd-set', pillarId: 'foundations', level: 2, title: '集合公理 ZFC、序关系与超限归纳' },
  { id: 'fnd-primes', pillarId: 'foundations', level: 2, title: '素数分布、模算术与现代密码数论' },
  { id: 'fnd-category', pillarId: 'foundations', level: 3, title: '范畴论、函子、自然变换与米田引理' },
  { id: 'fnd-godel', pillarId: 'foundations', level: 4, title: '集合基数、可计算性与哥德尔不完备定理' },
  // Algebra (6)
  { id: 'alg-linalg', pillarId: 'algebra', level: 1, title: '线性空间、特征谱与奇异值分解 SVD' },
  { id: 'alg-matrix', pillarId: 'algebra', level: 2, title: '二次型、若尔当标准型与矩阵分解体系' },
  { id: 'alg-group', pillarId: 'algebra', level: 2, title: '群论、对称变换与不变量' },
  { id: 'alg-galois', pillarId: 'algebra', level: 3, title: '环、有限域与伽罗瓦理论' },
  { id: 'alg-geometry', pillarId: 'algebra', level: 3, title: '多项式理想、Gröbner 基与代数几何初阶' },
  { id: 'alg-tensor', pillarId: 'algebra', level: 4, title: '张量代数、李群与表示论初阶' },
  // Analysis (6)
  { id: 'ana-calculus', pillarId: 'analysis', level: 1, title: '极限、导数与微积分基本定理' },
  { id: 'ana-series', pillarId: 'analysis', level: 2, title: '无穷级数、一致收敛与渐近摄动分析' },
  { id: 'ana-vector', pillarId: 'analysis', level: 2, title: '多元微积分、散度旋度与 Stokes 统一公式' },
  { id: 'ana-measure', pillarId: 'analysis', level: 3, title: '实分析、勒贝格测度与 Lᵖ 积分理论' },
  { id: 'ana-complex', pillarId: 'analysis', level: 3, title: '复分析、解析函数与留数定理' },
  { id: 'ana-functional', pillarId: 'analysis', level: 4, title: '泛函分析、巴拿赫与希尔伯特空间' },
  // Geometry (6)
  { id: 'geo-noneuclid', pillarId: 'geometry', level: 1, title: '欧氏公理与双曲/球面非欧几何' },
  { id: 'geo-projective', pillarId: 'geometry', level: 2, title: '射影几何、齐次坐标与计算几何' },
  { id: 'geo-topology', pillarId: 'geometry', level: 3, title: '点集拓扑、同伦群与欧拉示性数' },
  { id: 'geo-riemann', pillarId: 'geometry', level: 3, title: '微分几何、联络与黎曼曲率张量' },
  { id: 'geo-symplectic', pillarId: 'geometry', level: 4, title: '微分流形、辛几何与纤维丛规范场' },
  { id: 'geo-tda', pillarId: 'geometry', level: 4, title: '代数拓扑、持续同调与拓扑数据分析' },
  // Dynamics (6)
  { id: 'dyn-transform', pillarId: 'dynamics', level: 1, title: '差分方程、拉普拉斯/Z 变换与传递函数' },
  { id: 'dyn-ode', pillarId: 'dynamics', level: 2, title: '常微分方程、相平面与李雅普诺夫稳定性' },
  { id: 'dyn-fourier', pillarId: 'dynamics', level: 2, title: '傅里叶变换、频域对偶与小波多尺度分析' },
  { id: 'dyn-pde', pillarId: 'dynamics', level: 2, title: '三大经典偏微分方程与边值问题' },
  { id: 'dyn-chaos', pillarId: 'dynamics', level: 3, title: '非线性动力系统、分岔与混沌吸引子' },
  { id: 'dyn-nonlinear-pde', pillarId: 'dynamics', level: 4, title: '非线性 PDE、激波、孤立子与图灵斑图' },
  // Probability (6)
  { id: 'prb-bayes', pillarId: 'probability', level: 1, title: '概率公理体系与贝叶斯推断更新' },
  { id: 'prb-clt', pillarId: 'probability', level: 2, title: '大数定律、中心极限定理与统计检验' },
  { id: 'prb-inference', pillarId: 'probability', level: 2, title: '数理统计、回归推断与蒙特卡洛 MCMC' },
  { id: 'prb-stochastic', pillarId: 'probability', level: 3, title: '马尔可夫链、布朗运动与伊藤随机微积分' },
  { id: 'prb-info', pillarId: 'probability', level: 3, title: '香农熵、互信息、KL 散度与信道容量' },
  { id: 'prb-causal', pillarId: 'probability', level: 4, title: '因果推断、do-演算与统计学习泛化理论' },
  // Discrete (6)
  { id: 'dsc-graph', pillarId: 'discrete', level: 1, title: '图论、最短路、最大流与谱图理论' },
  { id: 'dsc-comb', pillarId: 'discrete', level: 2, title: '组合计数、递推关系与生成函数' },
  { id: 'dsc-algo', pillarId: 'discrete', level: 2, title: '动态规划、拟阵贪心与随机化算法数学' },
  { id: 'dsc-complexity', pillarId: 'discrete', level: 3, title: '图灵机、计算复杂性与 P vs NP' },
  { id: 'dsc-game', pillarId: 'discrete', level: 3, title: '博弈论、纳什均衡与拍卖机制设计' },
  { id: 'dsc-quantum', pillarId: 'discrete', level: 4, title: '代数编码、高维格密码与量子计算数学' },
  // Optimization (6)
  { id: 'opt-numerical', pillarId: 'optimization', level: 1, title: '数值分析、浮点误差、插值与共轭梯度' },
  { id: 'opt-convex', pillarId: 'optimization', level: 2, title: '凸集凸函数、拉格朗日对偶与 KKT 条件' },
  { id: 'opt-variational', pillarId: 'optimization', level: 3, title: '变分法、欧拉-拉格朗日方程与最优控制' },
  { id: 'opt-fem', pillarId: 'optimization', level: 3, title: '数值 PDE、弱解形式与有限元方法 FEM' },
  { id: 'opt-sgd', pillarId: 'optimization', level: 4, title: '随机非凸优化、动量加速与 ADMM 分裂' },
  { id: 'opt-sparse', pillarId: 'optimization', level: 4, title: '压缩感知、L1 稀疏恢复与最优传输' },
];

let catalogPillars = FALLBACK_PILLARS;
let catalogTopics = FALLBACK_TOPICS;
let catalogTopicMap = new Map(FALLBACK_TOPICS.map((t) => [t.id, t]));
let catalogQuestions = [];
let catalogQuestionMap = new Map();
let catalogLoadedPromise = null;

function refreshCatalogMaps() {
  catalogTopicMap = new Map(catalogTopics.map((t) => [t.id, t]));
  catalogQuestionMap = new Map(catalogQuestions.map((q) => [String(q.id), q]));
}

async function loadCatalogData() {
  if (catalogLoadedPromise) return catalogLoadedPromise;
  catalogLoadedPromise = Promise.allSettled([
    import('./data/curriculum-data.js'),
    import('./data/dojo-questions.js'),
    import('./data/dojo-fp-math.js'),
  ]).then(([currRes, dojoRes, fpDojoRes]) => {
    if (currRes.status === 'fulfilled' && currRes.value) {
      if (Array.isArray(currRes.value.PILLARS) && currRes.value.PILLARS.length > 0) {
        catalogPillars = currRes.value.PILLARS;
      }
      if (Array.isArray(currRes.value.TOPICS) && currRes.value.TOPICS.length > 0) {
        catalogTopics = currRes.value.TOPICS;
      }
    }
    const mergedQuestions = [];
    if (dojoRes.status === 'fulfilled' && dojoRes.value) {
      if (Array.isArray(dojoRes.value.QUESTIONS) && dojoRes.value.QUESTIONS.length > 0) {
        mergedQuestions.push(...dojoRes.value.QUESTIONS);
      }
    }
    if (fpDojoRes.status === 'fulfilled' && fpDojoRes.value) {
      const fpList = fpDojoRes.value.MATH_FP_QUESTIONS || fpDojoRes.value.default;
      if (Array.isArray(fpList) && fpList.length > 0) {
        mergedQuestions.push(...fpList);
      }
    }
    if (mergedQuestions.length > 0) {
      catalogQuestions = mergedQuestions;
    }
    refreshCatalogMaps();
  });
  return catalogLoadedPromise;
}

function createEmptyState() {
  return {
    version: 1,
    preferences: {
      learningMode: getCoreLearningMode(),
    },
    masteredTopics: {},
    questionStats: {},
    wrongIds: [],
    srs: {},
    notes: [],
    aiHistory: [],
    updatedAt: new Date().toISOString(),
  };
}

function normalizeState(raw) {
  const base = createEmptyState();
  if (!raw || typeof raw !== 'object') return base;

  const masteredTopics = {};
  if (raw.masteredTopics && typeof raw.masteredTopics === 'object') {
    for (const [topicId, entry] of Object.entries(raw.masteredTopics)) {
      if (!entry || typeof entry !== 'object') continue;
      const lvl = entry.level === 'mastered' ? 'mastered' : entry.level === 'learning' ? 'learning' : null;
      if (lvl) {
        masteredTopics[topicId] = {
          level: lvl,
          updatedAt: String(entry.updatedAt || new Date().toISOString()),
        };
      }
    }
  }

  const questionStats = {};
  if (raw.questionStats && typeof raw.questionStats === 'object') {
    for (const [qId, st] of Object.entries(raw.questionStats)) {
      if (!st || typeof st !== 'object') continue;
      questionStats[String(qId)] = {
        attempts: Math.max(0, Number(st.attempts) || 0),
        correct: Math.max(0, Number(st.correct) || 0),
        wrongCount: Math.max(0, Number(st.wrongCount) || 0),
        lastWrongAt: st.lastWrongAt ? String(st.lastWrongAt) : null,
        lastAnsweredAt: st.lastAnsweredAt ? String(st.lastAnsweredAt) : null,
        lastChosenIndex: st.lastChosenIndex !== undefined ? st.lastChosenIndex : null,
        lastResponse: st.lastResponse !== undefined ? st.lastResponse : null,
        lastScore: Number.isFinite(Number(st.lastScore)) ? Number(st.lastScore) : null,
        lastDiagnostic: st.lastDiagnostic ? String(st.lastDiagnostic) : '',
        lastTrapTag: st.lastTrapTag ? String(st.lastTrapTag) : '',
        kind: String(st.kind || 'mcq'),
        masteredInFurnace: Boolean(st.masteredInFurnace),
        clearedAt: st.clearedAt ? String(st.clearedAt) : null,
        topicId: String(st.topicId || ''),
        pillarId: String(st.pillarId || ''),
      };
    }
  }

  const wrongIdsSet = new Set();
  for (const [qId, st] of Object.entries(questionStats)) {
    if (st.wrongCount > 0 && !st.masteredInFurnace) {
      wrongIdsSet.add(qId);
    }
  }
  if (Array.isArray(raw.wrongIds)) {
    for (const wid of raw.wrongIds) {
      const k = String(wid || '').trim();
      if (k && (!questionStats[k] || !questionStats[k].masteredInFurnace)) {
        wrongIdsSet.add(k);
      }
    }
  }

  const rawLearningMode = raw.preferences?.learningMode ?? raw.learningMode ?? getCoreLearningMode();
  const preferences = {
    ...(raw.preferences && typeof raw.preferences === 'object' ? raw.preferences : {}),
    learningMode: normalizeLearningMode(rawLearningMode),
  };

  const srs = {};
  if (raw.srs && typeof raw.srs === 'object') {
    for (const [topicId, rec] of Object.entries(raw.srs)) {
      if (!rec || typeof rec !== 'object') continue;
      srs[topicId] = {
        intervalDays: Math.max(0.5, Number(rec.intervalDays) || 1),
        easeFactor: Math.min(3.0, Math.max(1.3, Number(rec.easeFactor) || 2.5)),
        reps: Math.max(0, Math.round(Number(rec.reps) || 0)),
        nextReviewAt: String(rec.nextReviewAt || new Date().toISOString()),
        lastReviewedAt: String(rec.lastReviewedAt || rec.updatedAt || new Date().toISOString()),
        lastScore: Math.min(5, Math.max(0, Number(rec.lastScore) || 3)),
      };
    }
  }

  const notes = Array.isArray(raw.notes)
    ? raw.notes
        .filter((n) => n && typeof n === 'object' && String(n.content || '').trim())
        .map((n) => ({
          id: n.id ?? `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          title: String(n.title || '未命名科研笔记'),
          topicId: String(n.topicId || n.topic_id || ''),
          mode: String(n.mode || 'theorem'),
          content: String(n.content || ''),
          createdAt: String(n.createdAt || n.created_at || new Date().toISOString()),
          updatedAt: String(n.updatedAt || n.createdAt || n.created_at || new Date().toISOString()),
        }))
        .slice(0, 200)
    : [];

  const aiHistory = Array.isArray(raw.aiHistory)
    ? raw.aiHistory
        .filter((h) => h && typeof h === 'object')
        .map((h) => ({
          id: String(h.id || `ai-${Date.now()}`),
          mode: String(h.mode || 'theorem'),
          contextLabel: String(h.contextLabel || ''),
          messages: Array.isArray(h.messages) ? h.messages.slice(-24) : [],
          createdAt: String(h.createdAt || new Date().toISOString()),
        }))
        .slice(0, 30)
    : [];

  return {
    version: 1,
    preferences,
    masteredTopics,
    questionStats,
    wrongIds: Array.from(wrongIdsSet),
    srs,
    notes,
    aiHistory,
    updatedAt: String(raw.updatedAt || new Date().toISOString()),
  };
}

function syncWrongIdsList(targetState) {
  const ids = [];
  for (const [qId, st] of Object.entries(targetState.questionStats || {})) {
    if (st && st.wrongCount > 0 && !st.masteredInFurnace) {
      ids.push(qId);
    }
  }
  targetState.wrongIds = ids;
  return ids;
}

function toTimestamp(iso) {
  const t = Date.parse(iso || '');
  return Number.isFinite(t) ? t : 0;
}

function mergeStates(localState, cloudState) {
  const loc = normalizeState(localState);
  if (!cloudState || typeof cloudState !== 'object') return loc;
  const cld = normalizeState(cloudState);

  const merged = createEmptyState();
  merged.preferences = {
    ...(cld.preferences || {}),
    ...(loc.preferences || {}),
    learningMode: normalizeLearningMode(
      toTimestamp(loc.updatedAt) >= toTimestamp(cld.updatedAt)
        ? loc.preferences?.learningMode ?? cld.preferences?.learningMode
        : cld.preferences?.learningMode ?? loc.preferences?.learningMode
    ),
  };

  // Merge masteredTopics (newer updatedAt wins)
  const topicIds = new Set([...Object.keys(loc.masteredTopics), ...Object.keys(cld.masteredTopics)]);
  for (const tid of topicIds) {
    const a = loc.masteredTopics[tid];
    const b = cld.masteredTopics[tid];
    if (a && !b) merged.masteredTopics[tid] = a;
    else if (!a && b) merged.masteredTopics[tid] = b;
    else merged.masteredTopics[tid] = toTimestamp(a.updatedAt) >= toTimestamp(b.updatedAt) ? a : b;
  }

  // Merge questionStats (keep higher attempts / latest activity)
  const qIds = new Set([...Object.keys(loc.questionStats), ...Object.keys(cld.questionStats)]);
  for (const qid of qIds) {
    const a = loc.questionStats[qid];
    const b = cld.questionStats[qid];
    if (a && !b) {
      merged.questionStats[qid] = a;
    } else if (!a && b) {
      merged.questionStats[qid] = b;
    } else {
      const aTime = Math.max(toTimestamp(a.lastAnsweredAt), toTimestamp(a.lastWrongAt), toTimestamp(a.clearedAt));
      const bTime = Math.max(toTimestamp(b.lastAnsweredAt), toTimestamp(b.lastWrongAt), toTimestamp(b.clearedAt));
      const newer = aTime >= bTime ? a : b;
      merged.questionStats[qid] = {
        ...newer,
        attempts: Math.max(a.attempts, b.attempts),
        correct: Math.max(a.correct, b.correct),
        wrongCount: Math.max(a.wrongCount, b.wrongCount),
        topicId: newer.topicId || a.topicId || b.topicId,
        pillarId: newer.pillarId || a.pillarId || b.pillarId,
      };
    }
  }

  // Merge SRS (newer lastReviewedAt wins)
  const srsIds = new Set([...Object.keys(loc.srs), ...Object.keys(cld.srs)]);
  for (const tid of srsIds) {
    const a = loc.srs[tid];
    const b = cld.srs[tid];
    if (a && !b) merged.srs[tid] = a;
    else if (!a && b) merged.srs[tid] = b;
    else merged.srs[tid] = toTimestamp(a.lastReviewedAt) >= toTimestamp(b.lastReviewedAt) ? a : b;
  }

  // Merge notes (dedupe by id or title+content prefix)
  merged.notes = mergeNoteLists(loc.notes, cld.notes);

  // Merge aiHistory
  const histSeen = new Set();
  const combinedHist = [...loc.aiHistory, ...cld.aiHistory].sort(
    (a, b) => toTimestamp(b.createdAt) - toTimestamp(a.createdAt)
  );
  for (const h of combinedHist) {
    if (!histSeen.has(h.id)) {
      histSeen.add(h.id);
      merged.aiHistory.push(h);
    }
    if (merged.aiHistory.length >= 30) break;
  }

  syncWrongIdsList(merged);
  merged.updatedAt = new Date().toISOString();
  return merged;
}

function mergeNoteLists(primaryNotes = [], secondaryNotes = []) {
  const result = [];
  const seenIds = new Set();
  const seenFingerprints = new Set();

  const all = [...primaryNotes, ...secondaryNotes].sort(
    (a, b) => toTimestamp(b.createdAt) - toTimestamp(a.createdAt)
  );

  for (const n of all) {
    if (!n || !String(n.content || '').trim()) continue;
    const idKey = String(n.id);
    const fp = `${String(n.title || '').trim()}::${String(n.content || '').slice(0, 120)}`;
    if (seenIds.has(idKey) || seenFingerprints.has(fp)) continue;
    seenIds.add(idKey);
    seenFingerprints.add(fp);
    result.push(n);
    if (result.length >= 200) break;
  }
  return result;
}

// ============================================================================
// Internal Store Instance
// ============================================================================

let state = loadLocalState();
const listeners = new Set();
let syncTimer = null;

// Keep store.preferences.learningMode in lockstep with core study-mode switch
onLearningModeChange((nextMode) => {
  const norm = normalizeLearningMode(nextMode);
  if (!state.preferences) state.preferences = { learningMode: norm };
  if (state.preferences.learningMode !== norm) {
    state.preferences.learningMode = norm;
    persistLocalState();
    notify();
    scheduleCloudSync();
  }
});

function loadLocalState() {
  try {
    if (typeof localStorage === 'undefined') return createEmptyState();
    const raw = localStorage.getItem(LS_STATE_KEY);
    if (!raw) return createEmptyState();
    return normalizeState(JSON.parse(raw));
  } catch {
    return createEmptyState();
  }
}

function persistLocalState() {
  try {
    if (typeof localStorage === 'undefined') return;
    state.updatedAt = new Date().toISOString();
    localStorage.setItem(LS_STATE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota failures
  }
}

function notify() {
  for (const fn of listeners) {
    try {
      fn(state);
    } catch {
      // isolate subscriber exceptions
    }
  }
}

function scheduleCloudSync() {
  if (!isBackendAvailable()) return;
  if (syncTimer) clearTimeout(syncTimer);
  syncTimer = setTimeout(() => {
    syncTimer = null;
    store.syncToCloud().catch(() => {});
  }, 850);
}

function getApiHeaders(extra = {}) {
  const auth = getAuthState();
  return {
    'X-Visitor-Sub': auth.userSub || 'guest',
    ...extra,
  };
}

/**
 * Computes Ebbinghaus memory stability S (in days) from an SM-2 SRS record.
 * Memory retention obeys R(t) = exp(-t / S).
 */
function computeStabilityDays(srsRec) {
  if (!srsRec) return 2.2;
  const interval = Math.max(1, Number(srsRec.intervalDays) || 1);
  const ef = Math.max(1.3, Number(srsRec.easeFactor) || 2.5);
  const reps = Math.max(0, Number(srsRec.reps) || 0);
  // At t = intervalDays, target retention ~0.82 => S ~= interval / -ln(0.82) ~= interval * 5.0
  const baseS = interval * (1.8 + 0.55 * Math.min(reps, 5)) * (ef / 2.3);
  return Math.max(1.5, Math.min(90, baseS));
}

function computeTheoreticalSrsRetention(day) {
  // Models standard spaced repetition reviews at days 1, 3, 7, 15 with growing stability
  if (day <= 0) return 1;
  if (day <= 1) return Math.exp(-day / 2.2);
  if (day <= 3) return Math.exp(-(day - 1) / 5.5);
  if (day <= 7) return Math.exp(-(day - 3) / 12.5);
  if (day <= 15) return Math.exp(-(day - 7) / 26.0);
  return Math.exp(-(day - 15) / 52.0);
}

export const store = {
  /**
   * Loads catalog metadata, restores local state, and merges cloud SQLite state & notes.
   */
  async init() {
    state = loadLocalState();
    await loadCatalogData();
    notify();

    if (typeof fetch !== 'function' || !isBackendAvailable()) {
      return;
    }

    try {
      const headers = getApiHeaders();
      const [stateRes, notesRes] = await Promise.allSettled([
        fetch('/api/state', { method: 'GET', headers, cache: 'no-store' }),
        fetch('/api/notes', { method: 'GET', headers, cache: 'no-store' }),
      ]);

      let changed = false;

      if (stateRes.status === 'fulfilled' && stateRes.value.ok) {
        const ct = (stateRes.value.headers.get('content-type') || '').toLowerCase();
        if (ct.includes('application/json')) {
          const data = await stateRes.value.json().catch(() => null);
          if (data?.ok && data.state && typeof data.state === 'object') {
            state = mergeStates(state, data.state);
            changed = true;
          }
        }
      }

      if (notesRes.status === 'fulfilled' && notesRes.value.ok) {
        const ct = (notesRes.value.headers.get('content-type') || '').toLowerCase();
        if (ct.includes('application/json')) {
          const data = await notesRes.value.json().catch(() => null);
          if (data?.ok && Array.isArray(data.notes) && data.notes.length > 0) {
            state.notes = mergeNoteLists(data.notes, state.notes);
            changed = true;
          }
        }
      }

      if (changed) {
        if (state.preferences?.learningMode) {
          setCoreLearningMode(state.preferences.learningMode, { persist: true, source: 'cloud-sync' });
        }
        persistLocalState();
        notify();
      }
    } catch {
      // Silent fallback to localStorage
    }
  },

  subscribe(fn) {
    if (typeof fn !== 'function') return () => {};
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },

  getState() {
    return state;
  },

  getLearningMode() {
    return getCoreLearningMode();
  },

  setLearningMode(mode, opts = {}) {
    const next = setCoreLearningMode(mode, { source: 'store', ...opts });
    if (!state.preferences) state.preferences = { learningMode: next };
    state.preferences.learningMode = next;
    persistLocalState();
    notify();
    scheduleCloudSync();
    return next;
  },

  setTopicStatus(topicId, status) {
    const id = String(topicId || '').trim();
    if (!id) return;
    const now = new Date().toISOString();

    if (status === 'none' || !status) {
      delete state.masteredTopics[id];
    } else if (status === 'learning' || status === 'mastered') {
      state.masteredTopics[id] = { level: status, updatedAt: now };

      // Seed SRS schedule when user begins learning or masters a topic
      if (!state.srs[id]) {
        const initDays = status === 'mastered' ? 3 : 1;
        state.srs[id] = {
          intervalDays: initDays,
          easeFactor: status === 'mastered' ? 2.5 : 2.3,
          reps: status === 'mastered' ? 2 : 1,
          nextReviewAt: new Date(Date.now() + initDays * DAY_MS).toISOString(),
          lastReviewedAt: now,
          lastScore: status === 'mastered' ? 5 : 3,
        };
      }
    }

    persistLocalState();
    notify();
    scheduleCloudSync();
  },

  /**
   * Records a Dojo answer, feeds Mistake Furnace on wrong answers, clears in-place on redo,
   * and updates topic SM-2 SRS.
   * Compatible with:
   *  1) legacy `recordAnswer(q, isCorrectBool, chosenIndex)`
   *  2) MCQ index `recordAnswer(q, chosenIndexInt, meta)`
   *  3) plugin grade result `recordAnswer(q, { correct, isCorrect, score, diagnostic, trapTag, srsQuality, response }, meta)`
   */
  recordAnswer(question, resOrCorrect, metaOrIdx = null) {
    const qObj = typeof question === 'object' && question ? question : catalogQuestionMap.get(String(question)) || {};
    const qId = String(typeof question === 'string' ? question : qObj.id || '').trim();
    if (!qId) return;

    let isCorrect = false;
    let chosenIndex = null;
    let responseVal = null;
    let scoreVal = null;
    let diagnostic = '';
    let trapTag = '';
    let explicitSrsQuality = null;
    let meta = {};

    if (resOrCorrect && typeof resOrCorrect === 'object') {
      isCorrect = Boolean(resOrCorrect.isCorrect ?? resOrCorrect.correct);
      scoreVal = Number.isFinite(Number(resOrCorrect.score)) ? Number(resOrCorrect.score) : isCorrect ? 1 : 0;
      diagnostic = String(resOrCorrect.diagnostic || '');
      trapTag = String(resOrCorrect.trapTag || '');
      responseVal = resOrCorrect.response !== undefined ? resOrCorrect.response : null;
      if (Number.isInteger(resOrCorrect.chosenIndex)) chosenIndex = resOrCorrect.chosenIndex;
      else if (Number.isInteger(responseVal)) chosenIndex = responseVal;
      if (Number.isFinite(Number(resOrCorrect.srsQuality))) {
        explicitSrsQuality = Math.max(1, Math.min(5, Math.round(Number(resOrCorrect.srsQuality))));
      }
      if (metaOrIdx && typeof metaOrIdx === 'object') meta = metaOrIdx;
    } else if (typeof resOrCorrect === 'number' && Number.isInteger(resOrCorrect)) {
      chosenIndex = resOrCorrect;
      responseVal = resOrCorrect;
      isCorrect = resOrCorrect === Number(qObj.answer ?? -1);
      scoreVal = isCorrect ? 1 : 0;
      if (metaOrIdx && typeof metaOrIdx === 'object') meta = metaOrIdx;
    } else {
      isCorrect = Boolean(resOrCorrect);
      scoreVal = isCorrect ? 1 : 0;
      if (typeof metaOrIdx === 'number' || metaOrIdx === null) {
        chosenIndex = metaOrIdx;
        responseVal = metaOrIdx;
      } else if (metaOrIdx && typeof metaOrIdx === 'object') {
        meta = metaOrIdx;
        if (meta.chosenIndex !== undefined) chosenIndex = meta.chosenIndex;
        if (meta.response !== undefined) responseVal = meta.response;
      }
    }

    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    const topicId = String(qObj.topicId || meta.topicId || state.questionStats[qId]?.topicId || '').trim();
    const topicMeta = topicId ? catalogTopicMap.get(topicId) : null;
    const pillarId = String(qObj.pillarId || meta.pillarId || topicMeta?.pillarId || state.questionStats[qId]?.pillarId || '').trim();
    const kind = String(qObj.kind || qObj.interaction || meta.kind || state.questionStats[qId]?.kind || 'mcq');

    const prev = state.questionStats[qId] || {
      attempts: 0,
      correct: 0,
      wrongCount: 0,
      lastWrongAt: null,
      lastAnsweredAt: null,
      lastChosenIndex: null,
      lastResponse: null,
      lastScore: null,
      lastDiagnostic: '',
      lastTrapTag: '',
      kind,
      masteredInFurnace: false,
      clearedAt: null,
      topicId,
      pillarId,
    };

    const wasInFurnace = prev.wrongCount > 0 && !prev.masteredInFurnace;
    const clearedNow = Boolean(isCorrect && (wasInFurnace || meta.fromFurnace || meta.clearOnCorrect));

    const next = {
      ...prev,
      attempts: prev.attempts + 1,
      correct: prev.correct + (isCorrect ? 1 : 0),
      wrongCount: prev.wrongCount + (isCorrect ? 0 : 1),
      lastWrongAt: isCorrect ? prev.lastWrongAt : nowIso,
      lastAnsweredAt: nowIso,
      lastChosenIndex: chosenIndex,
      lastResponse: responseVal !== null ? responseVal : prev.lastResponse,
      lastScore: scoreVal,
      lastDiagnostic: diagnostic || prev.lastDiagnostic || '',
      lastTrapTag: trapTag || prev.lastTrapTag || '',
      kind: kind || prev.kind || 'mcq',
      masteredInFurnace: isCorrect ? (clearedNow ? true : prev.masteredInFurnace) : false,
      clearedAt: clearedNow ? nowIso : isCorrect ? prev.clearedAt : null,
      topicId: topicId || prev.topicId,
      pillarId: pillarId || prev.pillarId,
    };
    state.questionStats[qId] = next;
    syncWrongIdsList(state);

    if (clearedNow) {
      recordFpEvent({
        domain: 'retention',
        subtype: 'furnace_clear',
        capabilityDim: 'retention',
        topicId,
        pillarId,
        questionId: qId,
        score: 1,
        meta: { kind, clearedInPlace: true },
      });
    }

    // Update topic SRS via SM-2 / Ebbinghaus scheduling
    if (topicId) {
      const curSrs = state.srs[topicId] || {
        intervalDays: 1,
        easeFactor: 2.5,
        reps: 0,
        nextReviewAt: nowIso,
        lastReviewedAt: nowIso,
        lastScore: 3,
      };

      const quality = explicitSrsQuality ?? (isCorrect ? (prev.wrongCount === 0 ? 5 : 4) : 1);
      let reps = curSrs.reps;
      let intervalDays = curSrs.intervalDays;
      let easeFactor = curSrs.easeFactor;

      if (quality < 3) {
        reps = 0;
        intervalDays = 1;
        easeFactor = Math.max(1.3, Number((easeFactor - 0.2).toFixed(3)));
      } else {
        reps += 1;
        if (reps === 1) intervalDays = 1;
        else if (reps === 2) intervalDays = 3;
        else if (reps === 3) intervalDays = 7;
        else intervalDays = Math.min(90, Math.round(intervalDays * easeFactor));

        const efDelta = 0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02);
        easeFactor = Math.min(3.0, Math.max(1.3, Number((easeFactor + efDelta).toFixed(3))));
      }

      state.srs[topicId] = {
        intervalDays,
        easeFactor,
        reps,
        nextReviewAt: new Date(nowMs + intervalDays * DAY_MS).toISOString(),
        lastReviewedAt: nowIso,
        lastScore: quality,
      };

      if (curSrs.reps > 0 || meta.fromSrs) {
        recordFpEvent({
          domain: 'retention',
          subtype: 'srs_review',
          capabilityDim: 'retention',
          topicId,
          pillarId,
          questionId: qId,
          score: isCorrect ? Math.min(1, 0.75 + 0.05 * Math.min(reps, 5)) : 0.25,
          meta: { quality, intervalDays, reps },
        });
      }

      // Auto-mark untouched topic as 'learning'
      if (!state.masteredTopics[topicId]) {
        state.masteredTopics[topicId] = { level: 'learning', updatedAt: nowIso };
      }
    }

    persistLocalState();
    notify();
    scheduleCloudSync();
    return next;
  },

  clearMistake(qId) {
    const key = String(qId || '').trim();
    if (!key || !state.questionStats[key]) return;
    const prev = state.questionStats[key];
    state.questionStats[key] = {
      ...prev,
      masteredInFurnace: true,
      clearedAt: new Date().toISOString(),
    };
    syncWrongIdsList(state);
    recordFpEvent({
      domain: 'retention',
      subtype: 'furnace_clear',
      capabilityDim: 'retention',
      topicId: prev.topicId || '',
      pillarId: prev.pillarId || '',
      questionId: key,
      score: 1,
      meta: { kind: prev.kind || 'mcq' },
    });
    persistLocalState();
    notify();
    scheduleCloudSync();
  },

  clearAllMistakes() {
    const nowIso = new Date().toISOString();
    let changed = false;
    for (const [qId, st] of Object.entries(state.questionStats)) {
      if (st.wrongCount > 0 && !st.masteredInFurnace) {
        state.questionStats[qId] = {
          ...st,
          masteredInFurnace: true,
          clearedAt: nowIso,
        };
        changed = true;
      }
    }
    if (changed) {
      syncWrongIdsList(state);
      persistLocalState();
      notify();
      scheduleCloudSync();
    }
  },

  getWrongIds() {
    return syncWrongIdsList(state).slice();
  },

  /**
   * Returns active (uncleared) mistakes sorted by wrongCount DESC then recency.
   */
  getMistakes() {
    const list = [];
    for (const [qId, st] of Object.entries(state.questionStats)) {
      if (st.wrongCount > 0 && !st.masteredInFurnace) {
        const q = catalogQuestionMap.get(qId) || null;
        const topicId = q?.topicId || st.topicId || '';
        const topic = topicId ? catalogTopicMap.get(topicId) || null : null;
        const pillarId = q?.pillarId || topic?.pillarId || st.pillarId || '';
        list.push({
          id: qId,
          qId,
          topicId,
          topicTitle: topic?.title || topicId,
          pillarId,
          kind: q?.kind || q?.interaction || st.kind || 'mcq',
          wrongCount: st.wrongCount,
          attempts: st.attempts,
          correct: st.correct,
          lastWrongAt: st.lastWrongAt,
          lastDiagnostic: st.lastDiagnostic || '',
          lastTrapTag: st.lastTrapTag || '',
          lastResponse: st.lastResponse ?? null,
          isHighRisk: st.wrongCount >= 2,
          question: q,
          // Convenience mirrors for direct rendering
          stem: q?.stem || '',
          options: q?.options || [],
          answer: q?.answer ?? 0,
          hint: q?.hint || '',
          explanation: q?.explanation || '',
          formulaLatex: q?.formulaLatex || '',
          type: q?.type || 'intuition',
          level: q?.level || topic?.level || 1,
        });
      }
    }
    return list.sort((a, b) => {
      if (b.wrongCount !== a.wrongCount) return b.wrongCount - a.wrongCount;
      return toTimestamp(b.lastWrongAt) - toTimestamp(a.lastWrongAt);
    });
  },

  /**
   * Returns SRS & Mistake Furnace metrics formatted for `getRadarSummary(srsMetrics)`.
   */
  getSrsRetentionMetrics() {
    const due = this.getDueReviews();
    let totalWrongEver = 0;
    let clearedWrong = 0;
    for (const st of Object.values(state.questionStats || {})) {
      if (st && st.wrongCount > 0) {
        totalWrongEver += 1;
        if (st.masteredInFurnace) clearedWrong += 1;
      }
    }
    const furnaceClearRate = totalWrongEver > 0 ? clearedWrong / totalWrongEver : null;
    return {
      trackedCount: due.trackedCount,
      dueCount: due.dueCount,
      averageRetention: due.averageRetention,
      avgStabilityDays: due.avgStabilityDays,
      furnaceClearRate,
      clearedWrong,
      totalWrongEver,
    };
  },

  /**
   * Returns topics due for review plus Ebbinghaus forgetting curve points R(t) = e^(-t/S).
   */
  getDueReviews() {
    const nowMs = Date.now();
    const trackedTopics = [];
    let stabilitySum = 0;
    let retentionSum = 0;

    for (const [topicId, rec] of Object.entries(state.srs)) {
      const topic = catalogTopicMap.get(topicId) || null;
      const lastMs = toTimestamp(rec.lastReviewedAt) || nowMs;
      const nextMs = toTimestamp(rec.nextReviewAt) || nowMs;
      const daysSinceReview = Math.max(0, (nowMs - lastMs) / DAY_MS);
      const overdueDays = (nowMs - nextMs) / DAY_MS;
      const stability = computeStabilityDays(rec);
      const retention = Math.max(0.05, Math.min(1, Math.exp(-daysSinceReview / stability)));
      const isDue = nowMs >= nextMs || retention < 0.72 || rec.lastScore < 3;

      stabilitySum += stability;
      retentionSum += retention;

      trackedTopics.push({
        topicId,
        topic,
        title: topic?.title || topicId,
        pillarId: topic?.pillarId || '',
        level: topic?.level || 1,
        intervalDays: rec.intervalDays,
        easeFactor: rec.easeFactor,
        reps: rec.reps,
        lastScore: rec.lastScore,
        nextReviewAt: rec.nextReviewAt,
        lastReviewedAt: rec.lastReviewedAt,
        daysSinceReview: Number(daysSinceReview.toFixed(2)),
        overdueDays: Number(Math.max(0, overdueDays).toFixed(1)),
        stabilityDays: Number(stability.toFixed(2)),
        retention: Number(retention.toFixed(4)),
        retentionPct: Math.round(retention * 100),
        isDue,
        status: overdueDays > 1 ? 'overdue' : isDue ? 'due' : retention < 0.85 ? 'consolidating' : 'stable',
      });
    }

    trackedTopics.sort((a, b) => {
      if (a.isDue !== b.isDue) return a.isDue ? -1 : 1;
      return a.retention - b.retention;
    });

    const dueTopics = trackedTopics.filter((t) => t.isDue);
    const avgStability = trackedTopics.length > 0 ? stabilitySum / trackedTopics.length : 8.5;
    const averageRetention = trackedTopics.length > 0 ? retentionSum / trackedTopics.length : 1;

    // Sample Ebbinghaus retention curves R(t) = e^(-t/S) over 30 days
    const sampleDays = [0, 0.5, 1, 2, 3, 4, 5, 7, 10, 14, 18, 21, 25, 30];
    const curvePoints = sampleDays.map((day) => ({
      day,
      baselineRetention: Number(Math.exp(-day / 2.2).toFixed(4)),
      srsRetention: Number(computeTheoreticalSrsRetention(day).toFixed(4)),
      userRetention: Number(Math.exp(-day / avgStability).toFixed(4)),
    }));

    const markers = trackedTopics.slice(0, 12).map((t) => ({
      day: Math.min(30, Number(t.daysSinceReview.toFixed(2))),
      retention: t.retention,
      topicId: t.topicId,
      title: t.title,
      isDue: t.isDue,
    }));

    return {
      dueTopics,
      trackedTopics,
      dueCount: dueTopics.length,
      trackedCount: trackedTopics.length,
      averageRetention: Number(averageRetention.toFixed(4)),
      avgStabilityDays: Number(avgStability.toFixed(1)),
      curvePoints,
      markers,
    };
  },

  /**
   * Returns mastery & Dojo accuracy stats across all 8 mathematical pillars.
   */
  getPillarProgress() {
    return catalogPillars.map((pillar) => {
      const pillarId = pillar.id;
      const topicsInPillar = catalogTopics.filter((t) => t.pillarId === pillarId);
      const total = topicsInPillar.length || 6;
      let mastered = 0;
      let learning = 0;

      for (const t of topicsInPillar) {
        const st = state.masteredTopics[t.id];
        if (st?.level === 'mastered') mastered += 1;
        else if (st?.level === 'learning') learning += 1;
      }

      let answeredQuestions = 0;
      let correctQuestions = 0;
      for (const [qId, qst] of Object.entries(state.questionStats)) {
        const q = catalogQuestionMap.get(qId);
        const qPillar = q?.pillarId || qst.pillarId || catalogTopicMap.get(qst.topicId)?.pillarId;
        if (qPillar === pillarId) {
          answeredQuestions += qst.attempts;
          correctQuestions += qst.correct;
        }
      }

      const untouched = Math.max(0, total - mastered - learning);
      const percent = Math.round((mastered / total) * 100);
      const weightedPercent = Math.round(((mastered + learning * 0.45) / total) * 100);
      const accuracy = answeredQuestions > 0 ? Math.round((correctQuestions / answeredQuestions) * 100) : 0;

      return {
        id: pillarId,
        pillarId,
        name: pillar.name,
        shortName: pillar.shortName || pillar.name,
        color: pillar.color || '#4338CA',
        total,
        mastered,
        learning,
        untouched,
        percent,
        weightedPercent,
        answeredQuestions,
        correctQuestions,
        accuracy,
      };
    });
  },

  async saveResearchNote({ title = '', topicId = '', mode = 'theorem', content = '' } = {}) {
    const cleanContent = String(content || '').trim();
    if (!cleanContent) {
      throw new Error('笔记内容不能为空');
    }
    const cleanTitle = String(title || '').trim() || '未命名科研笔记';
    const nowIso = new Date().toISOString();

    const localNote = {
      id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: cleanTitle,
      topicId: String(topicId || '').trim(),
      mode: String(mode || 'theorem').trim(),
      content: cleanContent,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    state.notes = [localNote, ...state.notes].slice(0, 200);
    persistLocalState();
    notify();

    if (typeof fetch === 'function' && isBackendAvailable()) {
      try {
        const res = await fetch('/api/notes', {
          method: 'POST',
          headers: getApiHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({
            title: localNote.title,
            topicId: localNote.topicId,
            mode: localNote.mode,
            content: localNote.content,
          }),
        });
        if (res.ok) {
          const data = await res.json().catch(() => null);
          if (data?.ok && data.note) {
            const idx = state.notes.findIndex((n) => n.id === localNote.id);
            if (idx !== -1) {
              state.notes[idx] = {
                ...localNote,
                ...data.note,
                updatedAt: data.note.updatedAt || data.note.createdAt || nowIso,
              };
              persistLocalState();
              notify();
              return state.notes[idx];
            }
          }
        }
      } catch {
        // Keep local note intact
      }
    }

    scheduleCloudSync();
    return localNote;
  },

  async deleteResearchNote(id) {
    const targetId = String(id ?? '');
    if (!targetId) return;

    state.notes = state.notes.filter((n) => String(n.id) !== targetId);
    persistLocalState();
    notify();

    if (typeof fetch === 'function' && isBackendAvailable() && /^\d+$/.test(targetId)) {
      try {
        await fetch(`/api/notes/${encodeURIComponent(targetId)}`, {
          method: 'DELETE',
          headers: getApiHeaders(),
        });
      } catch {
        // ignore network errors
      }
    }
    scheduleCloudSync();
  },

  addAiHistory({ mode = 'theorem', contextLabel = '', messages = [] } = {}) {
    if (!Array.isArray(messages) || messages.length === 0) return;
    const entry = {
      id: `ai-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      mode: String(mode || 'theorem'),
      contextLabel: String(contextLabel || ''),
      messages: messages.slice(-24),
      createdAt: new Date().toISOString(),
    };
    state.aiHistory = [entry, ...state.aiHistory].slice(0, 30);
    persistLocalState();
    notify();
    scheduleCloudSync();
    return entry;
  },

  exportBackupJson() {
    const snapshot = {
      ...state,
      preferences: {
        ...(state.preferences || {}),
        learningMode: getCoreLearningMode(),
      },
    };
    return JSON.stringify(
      {
        app: 'axiomforge',
        version: '4.0',
        exportedAt: new Date().toISOString(),
        learningMode: getCoreLearningMode(),
        state: snapshot,
      },
      null,
      2
    );
  },

  importBackupJson(raw) {
    try {
      const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
      const incoming = parsed?.state && typeof parsed.state === 'object' ? parsed.state : parsed;
      if (!incoming || typeof incoming !== 'object') return false;
      const hasKnownKeys =
        'masteredTopics' in incoming ||
        'questionStats' in incoming ||
        'srs' in incoming ||
        'notes' in incoming ||
        'aiHistory' in incoming ||
        'preferences' in incoming;
      if (!hasKnownKeys) return false;

      if (parsed?.learningMode && !incoming.preferences?.learningMode) {
        incoming.preferences = { ...(incoming.preferences || {}), learningMode: parsed.learningMode };
      }

      state = mergeStates(state, incoming);
      if (state.preferences?.learningMode) {
        setCoreLearningMode(state.preferences.learningMode, { persist: true, source: 'import' });
      }
      persistLocalState();
      notify();
      this.syncToCloud().catch(() => {});
      return true;
    } catch {
      return false;
    }
  },

  async syncToCloud() {
    if (typeof fetch !== 'function' || !isBackendAvailable()) {
      return false;
    }
    try {
      const res = await fetch('/api/state', {
        method: 'PUT',
        headers: getApiHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ state }),
      });
      if (!res.ok) return false;
      const data = await res.json().catch(() => null);
      return Boolean(data?.ok);
    } catch {
      return false;
    }
  },

  // Cross-site unified aliases
  saveNote(payload) {
    return this.saveResearchNote(payload);
  },
  deleteNote(id) {
    return this.deleteResearchNote(id);
  },
  syncWithCloud() {
    return this.syncToCloud();
  },
  exportJson() {
    return this.exportBackupJson();
  },
  importJson(raw) {
    return this.importBackupJson(raw);
  },
};
