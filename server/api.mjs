// 数理经纬 · AxiomForge — Backend Worker API (oc-site SQLite, Zero Dependencies)

export const config = { timeoutMs: 30000 };

const SERVICE_NAME = 'axiomforge';
const SERVICE_VERSION = '4.1.0';
const SITE_DOMAIN = 'math';
const DEFAULT_NOTE_TITLE = '未命名科研笔记';

const MAX_STATE_BYTES = 500 * 1024; // 500 KB
const MAX_NOTE_CONTENT_BYTES = 60 * 1024; // 60 KB
const MAX_NOTE_TITLE_CHARS = 200;
const MAX_USER_SUB_CHARS = 120;
const MAX_FP_BATCH_BYTES = 64 * 1024; // 64 KB
const MAX_FP_BATCH_COUNT = 50;
const MAX_FP_META_BYTES = 4 * 1024; // 4 KB

const RADAR_DIM_IDS = [
  'prediction',
  'counterfactual',
  'falsification',
  'scaling',
  'socratic',
  'retention',
];
const RADAR_DECAY = 0.92;
const RADAR_MAX_PER_DIM = 40;
const RADAR_PRIOR_WEIGHT = 2.0;
const RADAR_PRIOR_MEAN = 0.35;
const DAY_MS = 24 * 60 * 60 * 1000;

const UPSTREAM_MODELS_URL = 'https://claudeai.chat/api/models';
const MODELS_CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const MODELS_FETCH_TIMEOUT_MS = 6000;

const MODEL_FAMILY_ORDER = {
  DeepSeek: 0,
  GPT: 1,
  Gemini: 2,
  Kimi: 3,
  其他: 4,
};

const FALLBACK_PLATFORM_MODELS = [
  {
    id: 'deepseek-v4-flash',
    label: 'DeepSeek V4.1 Flash (1M)',
    rawName: 'DeepSeek V4.1 Flash (1M)',
    family: 'DeepSeek',
    provider: 'opencodego',
    contextWindow: 1000000,
    costX: 0.5,
    tier: 'budget',
  },
  {
    id: 'gpt-6-luna',
    label: 'GPT-6-Luna',
    rawName: 'GPT-6-Luna',
    family: 'GPT',
    provider: 'codex',
    contextWindow: null,
    costX: 0.2,
    tier: 'budget',
  },
  {
    id: 'gpt-6-luna-1m',
    label: 'GPT-6-Luna (1M)',
    rawName: 'GPT-6-Luna',
    family: 'GPT',
    provider: 'codex',
    contextWindow: 1000000,
    costX: 0.2,
    tier: 'budget',
  },
  {
    id: 'gpt-6.2-sol',
    label: 'GPT-6.2-Sol',
    rawName: 'GPT-6.2-Sol',
    family: 'GPT',
    provider: 'codex',
    contextWindow: null,
    costX: 0.5,
    tier: 'budget',
  },
  {
    id: 'gpt-6.2-sol-1m',
    label: 'GPT-6.2-Sol (1M)',
    rawName: 'GPT-6.2-Sol',
    family: 'GPT',
    provider: 'codex',
    contextWindow: 1000000,
    costX: 0.8,
    tier: 'balanced',
  },
  {
    id: 'gpt-6.2-astra',
    label: 'GPT-6.2-Astra',
    rawName: 'GPT-6.2-Astra',
    family: 'GPT',
    provider: 'codex',
    contextWindow: null,
    costX: 4.1,
    tier: 'flagship',
  },
  {
    id: 'gpt-6.2-astra-1m',
    label: 'GPT-6.2-Astra (1M)',
    rawName: 'GPT-6.2-Astra',
    family: 'GPT',
    provider: 'codex',
    contextWindow: 1000000,
    costX: 6.1,
    tier: 'flagship',
  },
  {
    id: 'antigravity-gemini-4-hydrogen',
    label: 'Gemini 4 Hydrogen',
    rawName: 'Gemini 4 Hydrogen (Antigravity)',
    family: 'Gemini',
    provider: 'antigravity',
    contextWindow: 1048576,
    costX: 1.4,
    tier: 'balanced',
  },
  {
    id: 'antigravity-gemini-4-carbon',
    label: 'Gemini 4 Carbon',
    rawName: 'Gemini 4 Carbon (Antigravity)',
    family: 'Gemini',
    provider: 'antigravity',
    contextWindow: 1048576,
    costX: 1.8,
    tier: 'balanced',
  },
  {
    id: 'antigravity-gemini-4-neon',
    label: 'Gemini 4 Neon',
    rawName: 'Gemini 4 Neon (Antigravity)',
    family: 'Gemini',
    provider: 'antigravity',
    contextWindow: 1048576,
    costX: 2.7,
    tier: 'flagship',
  },
  {
    id: 'k3.1-pro',
    label: 'Kimi K3.1 Pro',
    rawName: 'Kimi K3.1 Pro',
    family: 'Kimi',
    provider: 'moonshot',
    contextWindow: 512000,
    costX: 4.1,
    tier: 'flagship',
  },
  {
    id: 'k3-256k',
    label: 'Kimi K3 256K',
    rawName: 'Kimi K3 256K',
    family: 'Kimi',
    provider: 'moonshot',
    contextWindow: 262144,
    costX: 4.1,
    tier: 'flagship',
  },
  {
    id: 'kimi-k3',
    label: 'Kimi K3',
    rawName: 'Kimi K3',
    family: 'Kimi',
    provider: 'moonshot',
    contextWindow: 512000,
    costX: 6.1,
    tier: 'flagship',
  },
];

let platformModelsCache = {
  models: null,
  fetchedAt: 0,
  syncedAt: '',
};

function classifyModelFamily(id, provider, rawName) {
  const lid = String(id || '').toLowerCase();
  const lprov = String(provider || '').toLowerCase();
  const lname = String(rawName || '').toLowerCase();

  if (lid.includes('deepseek') || lname.includes('deepseek')) return 'DeepSeek';
  if (lid.includes('gpt') || lprov === 'codex' || lprov === 'openai' || lname.includes('gpt')) {
    return 'GPT';
  }
  if (lid.includes('gemini') || lname.includes('gemini')) return 'Gemini';
  if (
    lid.includes('kimi') ||
    /^k\d+(?:[.-]|$)/i.test(lid) ||
    lprov === 'moonshot' ||
    lname.includes('kimi')
  ) {
    return 'Kimi';
  }
  return '其他';
}

function normalizeUpstreamModel(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const id = String(raw.id || '').trim();
  if (!id) return null;
  const rawName = String(raw.display_name || raw.name || id).trim();

  // Filter out internal orchestrator models
  if (/orchestrator/i.test(id) || /orchestrator/i.test(rawName)) {
    return null;
  }

  let label = rawName.replace(/\s*\(Antigravity\)\s*$/i, '').trim() || id;
  if (/-1m$/i.test(id) && !/1m/i.test(label)) {
    label = `${label} (1M)`;
  }

  const provider = String(raw.provider_id || raw.provider || '').trim();
  const family = classifyModelFamily(id, provider, rawName);

  const ctxRaw = raw.context_window ?? raw.contextWindow;
  const contextWindow =
    ctxRaw === null || ctxRaw === undefined || ctxRaw === ''
      ? null
      : Number.isFinite(Number(ctxRaw))
        ? Number(ctxRaw)
        : null;

  const costRaw = raw.cost_x ?? raw.costX;
  const costX =
    costRaw === null || costRaw === undefined || costRaw === ''
      ? null
      : Number.isFinite(Number(costRaw))
        ? Number(costRaw)
        : null;

  const tier =
    costX === null
      ? 'balanced'
      : costX <= 0.5
        ? 'budget'
        : costX <= 2.0
          ? 'balanced'
          : 'flagship';

  return {
    id,
    label,
    rawName,
    family,
    provider,
    contextWindow,
    costX,
    tier,
  };
}

function sortNormalizedModels(models) {
  return [...models].sort((a, b) => {
    const fa = MODEL_FAMILY_ORDER[a.family] ?? MODEL_FAMILY_ORDER['其他'];
    const fb = MODEL_FAMILY_ORDER[b.family] ?? MODEL_FAMILY_ORDER['其他'];
    if (fa !== fb) return fa - fb;
    const ca = typeof a.costX === 'number' && Number.isFinite(a.costX) ? a.costX : Infinity;
    const cb = typeof b.costX === 'number' && Number.isFinite(b.costX) ? b.costX : Infinity;
    if (ca !== cb) return ca - cb;
    return a.id.localeCompare(b.id);
  });
}

async function getPlatformModelsPayload({ forceRefresh = false } = {}) {
  const now = Date.now();
  if (
    !forceRefresh &&
    Array.isArray(platformModelsCache.models) &&
    platformModelsCache.models.length > 0 &&
    now - platformModelsCache.fetchedAt < MODELS_CACHE_TTL_MS
  ) {
    return {
      ok: true,
      models: platformModelsCache.models,
      count: platformModelsCache.models.length,
      source: 'cache',
      syncedAt: platformModelsCache.syncedAt,
    };
  }

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), MODELS_FETCH_TIMEOUT_MS) : null;

  try {
    const res = await fetch(UPSTREAM_MODELS_URL, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller ? controller.signal : undefined,
    });
    if (!res.ok) {
      throw new Error(`Upstream HTTP ${res.status}`);
    }
    const payload = await res.json();
    const rawList = Array.isArray(payload?.models)
      ? payload.models
      : Array.isArray(payload?.data)
        ? payload.data
        : Array.isArray(payload)
          ? payload
          : [];

    const seen = new Set();
    const normalized = [];
    for (const item of rawList) {
      const m = normalizeUpstreamModel(item);
      if (m && !seen.has(m.id)) {
        seen.add(m.id);
        normalized.push(m);
      }
    }

    if (normalized.length === 0) {
      throw new Error('Upstream returned empty model catalog');
    }

    const sorted = sortNormalizedModels(normalized);
    const syncedAt = new Date().toISOString();
    platformModelsCache = {
      models: sorted,
      fetchedAt: Date.now(),
      syncedAt,
    };

    return {
      ok: true,
      models: sorted,
      count: sorted.length,
      source: 'live',
      syncedAt,
    };
  } catch {
    const fallback = sortNormalizedModels(FALLBACK_PLATFORM_MODELS);
    return {
      ok: true,
      models: fallback,
      count: fallback.length,
      source: 'fallback',
      syncedAt: new Date().toISOString(),
    };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

const initializedDbs = new WeakSet();

function jsonRes(ctx, payload, status = 200) {
  if (typeof ctx.json === 'function') {
    return ctx.json(payload, status);
  }
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

function getHeader(req, name) {
  if (!req || !req.headers) return '';
  const lower = name.toLowerCase();
  if (typeof req.headers.get === 'function') {
    return String(req.headers.get(name) || req.headers.get(lower) || '');
  }
  if (typeof req.headers === 'object') {
    if (req.headers[lower] !== undefined) return String(req.headers[lower]);
    if (req.headers[name] !== undefined) return String(req.headers[name]);
    for (const [k, v] of Object.entries(req.headers)) {
      if (k.toLowerCase() === lower) return String(v ?? '');
    }
  }
  return '';
}

function sanitizeUserSub(raw) {
  const cleaned = String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9._:-]/g, '')
    .slice(0, MAX_USER_SUB_CHARS);
  return cleaned || 'guest';
}

function getPathname(req) {
  if (req?.path && typeof req.path === 'string') {
    return req.path.split('?')[0];
  }
  const rawUrl = String(req?.url || '/');
  try {
    return new URL(rawUrl, 'http://localhost').pathname;
  } catch {
    return rawUrl.split('?')[0] || '/';
  }
}

function getQueryParams(req) {
  if (req?.query && typeof req.query === 'object') {
    return new URLSearchParams(
      Object.entries(req.query).map(([k, v]) => [k, String(v ?? '')])
    );
  }
  const rawUrl = String(req?.url || req?.path || '/');
  try {
    return new URL(rawUrl, 'http://localhost').searchParams;
  } catch {
    const qIdx = rawUrl.indexOf('?');
    return new URLSearchParams(qIdx >= 0 ? rawUrl.slice(qIdx + 1) : '');
  }
}

async function readJsonBodyWithSize(req) {
  if (!req) return { body: {}, bytes: 0 };
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === 'string') {
      const trimmed = req.body.trim();
      return {
        body: trimmed ? JSON.parse(trimmed) : {},
        bytes: utf8ByteLength(req.body),
      };
    }
    const isNodeBuffer = typeof Buffer !== 'undefined' && Buffer.isBuffer(req.body);
    if (
      isNodeBuffer ||
      req.body instanceof Uint8Array ||
      req.body instanceof ArrayBuffer ||
      ArrayBuffer.isView(req.body)
    ) {
      const txt = new TextDecoder('utf-8').decode(req.body);
      const trimmed = txt.trim();
      return {
        body: trimmed ? JSON.parse(trimmed) : {},
        bytes: utf8ByteLength(txt),
      };
    }
    if (typeof req.body === 'object') {
      return {
        body: req.body,
        bytes: utf8ByteLength(JSON.stringify(req.body)),
      };
    }
  }
  if (typeof req.text === 'function') {
    const txt = String((await req.text()) || '');
    const trimmed = txt.trim();
    return {
      body: trimmed ? JSON.parse(trimmed) : {},
      bytes: utf8ByteLength(txt),
    };
  }
  if (typeof req.json === 'function') {
    const obj = await req.json();
    return {
      body: obj,
      bytes: utf8ByteLength(JSON.stringify(obj ?? {})),
    };
  }
  return { body: {}, bytes: 0 };
}

async function readJsonBody(req) {
  const { body } = await readJsonBodyWithSize(req);
  return body;
}

function utf8ByteLength(str) {
  return new TextEncoder().encode(String(str || '')).length;
}

function clampString(val, maxLen, fallback = '') {
  const s = String(val ?? '').trim();
  if (!s) return fallback;
  return s.slice(0, maxLen);
}

function toSafeInt(val, min = 0, max = 100000000) {
  const n = Math.round(Number(val));
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, n));
}

function clamp01(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(1, n));
}

function toMs(val) {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string' && val.trim()) {
    const s = val.trim();
    // Handle SQLite CURRENT_TIMESTAMP "YYYY-MM-DD HH:MM:SS" as UTC
    const iso = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}/.test(s)
      ? `${s.replace(' ', 'T')}Z`
      : s;
    const parsed = Date.parse(iso);
    if (Number.isFinite(parsed)) return parsed;
  }
  return Date.now();
}

function inferCapabilityDim(ev = {}) {
  const explicit = String(ev.capabilityDim ?? ev.capability_dim ?? '').trim().toLowerCase();
  if (RADAR_DIM_IDS.includes(explicit)) return explicit;

  const domain = String(ev.domain ?? '').trim().toLowerCase();
  const subtype = String(ev.subtype ?? ev.kind ?? '').trim().toLowerCase();

  if (domain === 'socratic' || subtype === 'socratic_turn' || subtype === 'draft_audit' || subtype === 'socratic') {
    return 'socratic';
  }
  if (domain === 'retention' || subtype === 'srs_review' || subtype === 'furnace_clear' || subtype === 'retention') {
    return 'retention';
  }
  if (
    domain === 'counterfactual' ||
    subtype === 'axiom_toggle' ||
    subtype === 'counterfactual_toggle' ||
    subtype === 'axiom_ablation' ||
    subtype === 'limit_check'
  ) {
    return 'counterfactual';
  }
  if (
    subtype === 'proof_bug' ||
    subtype === 'counterexample' ||
    subtype === 'counterexample_builder' ||
    subtype === 'limit_boundary_diag' ||
    subtype === 'falsification' ||
    subtype === 'pitfall'
  ) {
    return 'falsification';
  }
  if (
    subtype === 'fermi_order' ||
    subtype === 'fermi' ||
    subtype === 'dim_scaling_audit' ||
    subtype === 'dimension' ||
    subtype === 'scaling' ||
    subtype === 'modeling'
  ) {
    return 'scaling';
  }
  if (domain === 'poe_sim' || subtype === 'prediction' || subtype === 'poe_predict') {
    return 'prediction';
  }
  return 'prediction';
}

function scoreDimensionEvents(sortedDesc) {
  if (!sortedDesc || sortedDesc.length === 0) return 0;
  const slice = sortedDesc.slice(0, RADAR_MAX_PER_DIM);
  let weightSum = 0;
  let weightedScoreSum = 0;
  for (let i = 0; i < slice.length; i += 1) {
    const w = Math.pow(RADAR_DECAY, i);
    weightSum += w;
    weightedScoreSum += w * clamp01(slice[i].score);
  }
  const shrunk = (weightedScoreSum + RADAR_PRIOR_WEIGHT * RADAR_PRIOR_MEAN) / (weightSum + RADAR_PRIOR_WEIGHT);
  return Math.round(Math.max(0, Math.min(100, shrunk * 100)));
}

function computeDimScoresMap(eventsList, srsMetrics = null) {
  const buckets = Object.fromEntries(RADAR_DIM_IDS.map((id) => [id, []]));
  for (const raw of eventsList || []) {
    const dim = inferCapabilityDim(raw);
    const ts = toMs(raw.ts ?? raw.createdAt ?? raw.created_at);
    const score = clamp01(raw.score ?? (raw.passed ? 1 : 0));
    if (buckets[dim]) {
      buckets[dim].push({ ts, score });
    }
  }

  const scores = {};
  const counts = {};
  for (const dim of RADAR_DIM_IDS) {
    buckets[dim].sort((a, b) => b.ts - a.ts);
    counts[dim] = buckets[dim].length;
    scores[dim] = scoreDimensionEvents(buckets[dim]);
  }

  if (srsMetrics && typeof srsMetrics === 'object') {
    const trackedCount = Math.max(0, Number(srsMetrics.trackedCount ?? srsMetrics.trackedTopicsCount ?? 0));
    const furnaceTotal = Math.max(0, Number(srsMetrics.furnaceTotal ?? 0));
    const furnaceCleared = Math.max(0, Number(srsMetrics.furnaceCleared ?? 0));
    if (trackedCount > 0 || furnaceTotal > 0) {
      const avgStability = Math.max(0, Number(srsMetrics.avgStability) || 0);
      const avgRetention = clamp01(srsMetrics.avgRetention ?? 0.5);
      const stabilityScore = Math.min(1, Math.log1p(avgStability) / Math.log1p(30));
      const furnaceRatio = furnaceTotal > 0 ? clamp01(furnaceCleared / furnaceTotal) : 0.7;
      const srsScore = Math.round(100 * (0.45 * stabilityScore + 0.35 * avgRetention + 0.20 * furnaceRatio));
      scores.retention = counts.retention > 0
        ? Math.round(0.65 * srsScore + 0.35 * scores.retention)
        : srsScore;
      counts.retention += trackedCount;
    }
  }

  return { scores, counts };
}

function buildRecommendedFilter(weakestDim) {
  const isMath = SITE_DOMAIN === 'math';
  const map = {
    prediction: {
      dim: 'prediction',
      view: 'curriculum',
      mode: 'train',
      dojoKind: null,
      actionText: isMath
        ? '在训练模式下打开专题仿真，先做 POE 猜想押注'
        : '在训练模式下打开物理仿真，先作标度律 POE 押注',
    },
    counterfactual: {
      dim: 'counterfactual',
      view: 'dojo',
      mode: 'train',
      dojoKind: isMath ? 'axiom_ablation' : 'limit_boundary_diag',
      actionText: isMath
        ? '靶向训练：公理依赖剥离判别 & 仿真公理开关'
        : '靶向训练：反事实物理开关 & 极限退化诊断',
    },
    falsification: {
      dim: 'falsification',
      view: 'dojo',
      mode: 'train',
      dojoKind: isMath ? 'proof_bug' : 'limit_boundary_diag',
      actionText: isMath
        ? '靶向训练：伪证明逐行抓虫与反例构造'
        : '靶向训练：模型失效边界诊断与概念排雷',
    },
    scaling: {
      dim: 'scaling',
      view: 'dojo',
      mode: 'train',
      dojoKind: isMath ? 'counterexample_builder' : 'fermi_order',
      actionText: isMath
        ? '靶向训练：渐近标度与反例参数构造'
        : '靶向训练：费米数量级估算与量纲标度排雷',
    },
    socratic: {
      dim: 'socratic',
      view: 'research',
      mode: 'socratic',
      dojoKind: null,
      actionText: '进入 AI 科研台「苏格拉底教练」完成一轮自主推演',
    },
    retention: {
      dim: 'retention',
      view: 'dojo',
      subtab: 'srs',
      dojoKind: null,
      actionText: '前往艾宾浩斯 SRS 复习与错题熔炉清零',
    },
  };
  return map[weakestDim] || map.prediction;
}

/**
 * Pure 6-dim radar computation (100% isomorphic with js/core/fp-telemetry.js).
 */
export function computeRadarFromEvents(events = [], srsMetrics = null, nowMs = Date.now()) {
  const list = Array.isArray(events) ? events : [];
  const { scores, counts } = computeDimScoresMap(list, srsMetrics);

  const cutoff14d = nowMs - 14 * DAY_MS;
  const olderEvents = list.filter((e) => toMs(e.ts ?? e.createdAt ?? e.created_at) < cutoff14d);
  const eventsLast14d = list.length - olderEvents.length;
  const { scores: prevScores } = computeDimScoresMap(olderEvents, null);
  const deltaScores = {};
  for (const dim of RADAR_DIM_IDS) {
    deltaScores[dim] = scores[dim] - (olderEvents.length > 0 ? prevScores[dim] : 0);
  }

  const sampleCount = RADAR_DIM_IDS.reduce((acc, id) => acc + (counts[id] || 0), 0);
  const overallScore = Math.round(
    RADAR_DIM_IDS.reduce((acc, id) => acc + (scores[id] || 0), 0) / RADAR_DIM_IDS.length
  );

  let weakestDim = 'prediction';
  if (sampleCount > 0) {
    let minScore = Infinity;
    for (const id of RADAR_DIM_IDS) {
      if (scores[id] < minScore) {
        minScore = scores[id];
        weakestDim = id;
      }
    }
  }

  return {
    scores,
    counts,
    overallScore,
    sampleCount,
    weakestDim,
    recommendedFilter: buildRecommendedFilter(weakestDim),
    trend14d: {
      eventsLast14d,
      deltaScores,
    },
    updatedAt: new Date(nowMs).toISOString(),
  };
}

function extractSrsMetricsFromState(stateObj, nowMs = Date.now()) {
  if (!stateObj || typeof stateObj !== 'object') return null;
  const srs = stateObj.srs && typeof stateObj.srs === 'object' ? stateObj.srs : {};
  const qStats = stateObj.questionStats && typeof stateObj.questionStats === 'object' ? stateObj.questionStats : {};

  let trackedCount = 0;
  let stabilitySum = 0;
  let retentionSum = 0;
  for (const rec of Object.values(srs)) {
    if (!rec || typeof rec !== 'object') continue;
    trackedCount += 1;
    const interval = Math.max(1, Number(rec.intervalDays) || 1);
    const ef = Math.max(1.3, Number(rec.easeFactor) || 2.5);
    const reps = Math.max(0, Number(rec.reps) || 0);
    const stability = Math.max(1.5, Math.min(90, interval * (1.8 + 0.55 * Math.min(reps, 5)) * (ef / 2.3)));
    const lastMs = toMs(rec.lastReviewedAt || nowMs);
    const daysSince = Math.max(0, (nowMs - lastMs) / DAY_MS);
    const retention = Math.max(0.05, Math.min(1, Math.exp(-daysSince / stability)));
    stabilitySum += stability;
    retentionSum += retention;
  }

  let furnaceTotal = 0;
  let furnaceCleared = 0;
  for (const st of Object.values(qStats)) {
    if (st && Number(st.wrongCount) > 0) {
      furnaceTotal += 1;
      if (st.masteredInFurnace) furnaceCleared += 1;
    }
  }

  if (trackedCount === 0 && furnaceTotal === 0) return null;
  return {
    trackedCount,
    avgStability: trackedCount > 0 ? stabilitySum / trackedCount : 0,
    avgRetention: trackedCount > 0 ? retentionSum / trackedCount : 0.5,
    furnaceTotal,
    furnaceCleared,
  };
}

// Unified async adapter for oc-site ctx.db (supports exec/get/all/run or prepare)
function createDbAdapter(db) {
  if (!db) {
    throw new Error('Database handle ctx.db is unavailable');
  }
  return {
    raw: db,
    async exec(sql) {
      if (typeof db.exec === 'function') {
        return await db.exec(sql);
      }
      if (typeof db.run === 'function') {
        return await db.run(sql);
      }
      if (typeof db.prepare === 'function') {
        return await db.prepare(sql).run();
      }
      throw new Error('Unsupported ctx.db exec interface');
    },
    async get(sql, params = []) {
      if (typeof db.get === 'function') {
        return await db.get(sql, params);
      }
      if (typeof db.prepare === 'function') {
        return await db.prepare(sql).get(...params);
      }
      if (typeof db.all === 'function') {
        const rows = await db.all(sql, params);
        return Array.isArray(rows) ? rows[0] : null;
      }
      throw new Error('Unsupported ctx.db get interface');
    },
    async all(sql, params = []) {
      if (typeof db.all === 'function') {
        const rows = await db.all(sql, params);
        return Array.isArray(rows) ? rows : [];
      }
      if (typeof db.prepare === 'function') {
        const rows = await db.prepare(sql).all(...params);
        return Array.isArray(rows) ? rows : [];
      }
      throw new Error('Unsupported ctx.db all interface');
    },
    async run(sql, params = []) {
      if (typeof db.run === 'function') {
        return await db.run(sql, params);
      }
      if (typeof db.prepare === 'function') {
        return await db.prepare(sql).run(...params);
      }
      throw new Error('Unsupported ctx.db run interface');
    },
  };
}

async function ensureSchema(db) {
  if (db.raw && typeof db.raw === 'object' && initializedDbs.has(db.raw)) return;
  await db.exec(`
    CREATE TABLE IF NOT EXISTS user_states (
      user_sub TEXT PRIMARY KEY,
      payload TEXT NOT NULL,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS research_notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_sub TEXT NOT NULL,
      title TEXT NOT NULL,
      topic_id TEXT DEFAULT '',
      mode TEXT DEFAULT 'theorem',
      content TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS ai_usage_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_sub TEXT NOT NULL,
      action TEXT NOT NULL,
      model TEXT NOT NULL,
      chars_in INTEGER DEFAULT 0,
      chars_out INTEGER DEFAULT 0,
      topic_id TEXT DEFAULT '',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_notes_user_sub ON research_notes(user_sub, id DESC);
    CREATE INDEX IF NOT EXISTS idx_usage_user_sub ON ai_usage_logs(user_sub, id DESC);

    CREATE TABLE IF NOT EXISTS fp_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_sub TEXT NOT NULL,
      event_id TEXT NOT NULL,
      domain TEXT NOT NULL,
      subtype TEXT NOT NULL,
      capability_dim TEXT NOT NULL,
      topic_id TEXT DEFAULT '',
      pillar_id TEXT DEFAULT '',
      lab_id TEXT DEFAULT '',
      question_id TEXT DEFAULT '',
      score REAL DEFAULT 0,
      error_mag REAL DEFAULT NULL,
      meta_json TEXT DEFAULT '{}',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(user_sub, event_id)
    );
    CREATE INDEX IF NOT EXISTS idx_fp_events_user_domain ON fp_events(user_sub, domain, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_fp_events_user_topic ON fp_events(user_sub, topic_id);
    CREATE INDEX IF NOT EXISTS idx_fp_events_user_dim ON fp_events(user_sub, capability_dim, created_at DESC);

    CREATE TABLE IF NOT EXISTS fp_radar_snapshots (
      user_sub TEXT PRIMARY KEY,
      radar_json TEXT NOT NULL,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS radio_audio (
      track_id TEXT PRIMARY KEY,
      mime TEXT NOT NULL DEFAULT 'audio/mpeg',
      size_bytes INTEGER NOT NULL,
      sha256 TEXT DEFAULT '',
      data_b64 TEXT NOT NULL,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);
  if (db.raw && typeof db.raw === 'object') {
    initializedDbs.add(db.raw);
  }
}

function mapNoteRow(row) {
  if (!row) return null;
  return {
    id: Number(row.id),
    title: String(row.title || ''),
    topicId: String(row.topic_id || ''),
    mode: String(row.mode || 'theorem'),
    content: String(row.content || ''),
    createdAt: String(row.created_at || ''),
    updatedAt: String(row.created_at || ''),
  };
}

function mapFpEventRow(row) {
  if (!row) return null;
  let meta = {};
  if (typeof row.meta_json === 'string' && row.meta_json) {
    try {
      meta = JSON.parse(row.meta_json);
    } catch {
      meta = {};
    }
  }
  return {
    id: Number(row.id),
    eventId: String(row.event_id || ''),
    domain: String(row.domain || ''),
    subtype: String(row.subtype || ''),
    capabilityDim: String(row.capability_dim || ''),
    topicId: String(row.topic_id || ''),
    pillarId: String(row.pillar_id || ''),
    labId: String(row.lab_id || ''),
    questionId: String(row.question_id || ''),
    score: Number(row.score ?? 0),
    errorMag: row.error_mag === null || row.error_mag === undefined ? null : Number(row.error_mag),
    meta,
    createdAt: String(row.created_at || ''),
  };
}

async function recomputeAndStoreRadar(db, userSub) {
  const rows = await db.all(
    `SELECT domain, subtype, capability_dim, score, created_at
     FROM fp_events
     WHERE user_sub = ?
     ORDER BY id DESC
     LIMIT 600`,
    [userSub]
  );

  let srsMetrics = null;
  const stateRow = await db.get('SELECT payload FROM user_states WHERE user_sub = ?', [userSub]);
  if (stateRow && typeof stateRow.payload === 'string') {
    try {
      srsMetrics = extractSrsMetricsFromState(JSON.parse(stateRow.payload));
    } catch {
      srsMetrics = null;
    }
  }

  const radar = computeRadarFromEvents(rows, srsMetrics);
  const serialized = JSON.stringify(radar);

  await db.run(
    `INSERT INTO fp_radar_snapshots (user_sub, radar_json, updated_at)
     VALUES (?, ?, CURRENT_TIMESTAMP)
     ON CONFLICT(user_sub) DO UPDATE SET
       radar_json = excluded.radar_json,
       updated_at = CURRENT_TIMESTAMP`,
    [userSub, serialized]
  );

  return radar;
}

const audioBufferCache = new Map();
const MAX_AUDIO_CACHE_ITEMS = 4;
const AUDIO_TRACK_ID_RE = /^[a-z0-9_-]{2,80}$/;

function getCachedAudio(trackId) {
  if (!audioBufferCache.has(trackId)) return null;
  const entry = audioBufferCache.get(trackId);
  audioBufferCache.delete(trackId);
  audioBufferCache.set(trackId, entry);
  return entry;
}

function setCachedAudio(trackId, entry) {
  if (audioBufferCache.has(trackId)) audioBufferCache.delete(trackId);
  audioBufferCache.set(trackId, entry);
  while (audioBufferCache.size > MAX_AUDIO_CACHE_ITEMS) {
    const oldest = audioBufferCache.keys().next().value;
    audioBufferCache.delete(oldest);
  }
}

function parseByteRange(rangeHeader, total) {
  if (!rangeHeader || typeof rangeHeader !== 'string') return null;
  const m = /^bytes=(\d*)-(\d*)$/i.exec(rangeHeader.trim());
  if (!m) return null;
  let start;
  let end;
  if (m[1] === '' && m[2] !== '') {
    const suffix = Number(m[2]);
    if (!Number.isFinite(suffix) || suffix <= 0) return null;
    start = Math.max(0, total - suffix);
    end = total - 1;
  } else {
    start = Number(m[1]);
    end = m[2] === '' ? total - 1 : Number(m[2]);
  }
  if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || start >= total || end < start) {
    return { invalid: true };
  }
  return { start, end: Math.min(end, total - 1) };
}

function makeBinaryRes(status, headers, buf) {
  return { status, headers, body: buf };
}

async function handleAudioRoutes(ctx, db, method, pathname) {
  // POST /api/audio/upload (strictly gated by AUDIO_UPLOAD_TOKEN env var; sealed when unset)
  if (method === 'POST' && pathname === '/api/audio/upload') {
    const expected = String(ctx?.env?.AUDIO_UPLOAD_TOKEN || '').trim();
    const provided = String(getHeader(ctx.req, 'x-audio-upload-token') || '').trim();
    if (!expected || !provided || provided !== expected) {
      return jsonRes(ctx, { ok: false, error: 'Audio upload is disabled or unauthorized' }, 403);
    }
    let body;
    try {
      body = await readJsonBody(ctx.req);
    } catch {
      return jsonRes(ctx, { ok: false, error: 'Invalid JSON body' }, 400);
    }
    const trackId = String(body?.trackId || '').trim();
    const dataB64 = String(body?.dataB64 || '').trim();
    const sha256 = clampString(body?.sha256, 64, '');
    if (!AUDIO_TRACK_ID_RE.test(trackId) || !dataB64) {
      return jsonRes(ctx, { ok: false, error: 'Invalid trackId or empty dataB64' }, 400);
    }
    const buf = Buffer.from(dataB64, 'base64');
    if (!buf.length || buf.length > 2 * 1024 * 1024) {
      return jsonRes(ctx, { ok: false, error: 'Audio payload out of bounds (1B..2MiB)' }, 413);
    }
    await db.run(
      `INSERT INTO radio_audio (track_id, mime, size_bytes, sha256, data_b64, updated_at)
       VALUES (?, 'audio/mpeg', ?, ?, ?, CURRENT_TIMESTAMP)
       ON CONFLICT(track_id) DO UPDATE SET
         mime = excluded.mime,
         size_bytes = excluded.size_bytes,
         sha256 = excluded.sha256,
         data_b64 = excluded.data_b64,
         updated_at = CURRENT_TIMESTAMP`,
      [trackId, buf.length, sha256, dataB64]
    );
    audioBufferCache.delete(trackId);
    return jsonRes(ctx, { ok: true, trackId, sizeBytes: buf.length }, 201);
  }

  // GET / HEAD /api/audio/:trackId(.mp3)
  if ((method === 'GET' || method === 'HEAD') && pathname.startsWith('/api/audio/')) {
    const rawId = pathname.slice('/api/audio/'.length).replace(/\.mp3$/i, '');
    if (!AUDIO_TRACK_ID_RE.test(rawId)) {
      return jsonRes(ctx, { ok: false, error: 'Invalid audio track id' }, 400);
    }
    let entry = getCachedAudio(rawId);
    if (!entry) {
      const row = await db.get(
        'SELECT mime, size_bytes, sha256, data_b64 FROM radio_audio WHERE track_id = ?',
        [rawId]
      );
      if (!row || !row.data_b64) {
        return jsonRes(ctx, { ok: false, error: 'Audio track not found' }, 404);
      }
      const buf = Buffer.from(String(row.data_b64), 'base64');
      entry = {
        buf,
        mime: String(row.mime || 'audio/mpeg'),
        etag: row.sha256 ? `"${String(row.sha256).slice(0, 16)}"` : `"${rawId}-${buf.length}"`,
      };
      setCachedAudio(rawId, entry);
    }

    const total = entry.buf.length;
    const baseHeaders = {
      'content-type': entry.mime,
      'accept-ranges': 'bytes',
      'cache-control': 'public, max-age=31536000, immutable',
      etag: entry.etag,
    };

    const inm = getHeader(ctx.req, 'if-none-match');
    if (inm && inm.trim() === entry.etag) {
      return makeBinaryRes(304, baseHeaders, Buffer.alloc(0));
    }

    const rangeHeader = getHeader(ctx.req, 'range');
    if (rangeHeader) {
      const parsed = parseByteRange(rangeHeader, total);
      if (parsed && parsed.invalid) {
        return makeBinaryRes(
          416,
          { ...baseHeaders, 'content-range': `bytes */${total}` },
          Buffer.alloc(0)
        );
      }
      if (parsed) {
        const chunk = entry.buf.subarray(parsed.start, parsed.end + 1);
        return makeBinaryRes(
          206,
          {
            ...baseHeaders,
            'content-range': `bytes ${parsed.start}-${parsed.end}/${total}`,
            'content-length': String(chunk.length),
          },
          method === 'HEAD' ? Buffer.alloc(0) : chunk
        );
      }
    }

    return makeBinaryRes(
      200,
      { ...baseHeaders, 'content-length': String(total) },
      method === 'HEAD' ? Buffer.alloc(0) : entry.buf
    );
  }

  return null;
}

export default async function handler(ctx) {
  const req = ctx?.req || {};
  const method = String(req.method || 'GET').toUpperCase();
  const pathname = getPathname(req);

  if (method === 'OPTIONS') {
    return jsonRes(ctx, { ok: true }, 200);
  }

  // 0. GET /api/ai/models (Proxy & 10-min cache for claudeai.chat/api/models, no DB required)
  if (method === 'GET' && pathname === '/api/ai/models') {
    const qs = getQueryParams(req);
    const refreshParam = String(qs.get('refresh') || '').trim().toLowerCase();
    const forceRefresh = refreshParam === '1' || refreshParam === 'true';
    const result = await getPlatformModelsPayload({ forceRefresh });
    return jsonRes(ctx, result, 200);
  }

  let db;
  try {
    db = createDbAdapter(ctx?.db);
    await ensureSchema(db);
  } catch (err) {
    return jsonRes(
      ctx,
      { ok: false, error: `Database initialization failed: ${err?.message || 'unknown'}` },
      500
    );
  }

  const userSub = sanitizeUserSub(getHeader(req, 'x-visitor-sub'));

  try {
    // 0.5. Radio Audio streaming & gated upload (/api/audio/*)
    if (pathname.startsWith('/api/audio/')) {
      const audioRes = await handleAudioRoutes(ctx, db, method, pathname);
      if (audioRes) return audioRes;
    }

    // 1. GET /api/health
    if (method === 'GET' && pathname === '/api/health') {
      const usersRow = await db.get('SELECT COUNT(*) AS cnt FROM user_states', []);
      const notesRow = await db.get('SELECT COUNT(*) AS cnt FROM research_notes', []);
      const aiRow = await db.get('SELECT COUNT(*) AS cnt FROM ai_usage_logs', []);
      const fpRow = await db.get('SELECT COUNT(*) AS cnt FROM fp_events', []);
      const audioRow = await db.get('SELECT COUNT(*) AS cnt FROM radio_audio', []);

      return jsonRes(ctx, {
        ok: true,
        service: SERVICE_NAME,
        version: SERVICE_VERSION,
        stats: {
          users: Number(usersRow?.cnt || 0),
          notes: Number(notesRow?.cnt || 0),
          aiCalls: Number(aiRow?.cnt || 0),
          fpEvents: Number(fpRow?.cnt || 0),
          radioTracks: Number(audioRow?.cnt || 0),
        },
      });
    }

    // 2. GET /api/state
    if (method === 'GET' && pathname === '/api/state') {
      const row = await db.get(
        'SELECT payload, updated_at FROM user_states WHERE user_sub = ?',
        [userSub]
      );
      let state = null;
      if (row && typeof row.payload === 'string') {
        try {
          state = JSON.parse(row.payload);
        } catch {
          state = null;
        }
      }
      return jsonRes(ctx, {
        ok: true,
        userSub,
        state,
        updatedAt: row?.updated_at || null,
      });
    }

    // 3. PUT /api/state
    if (method === 'PUT' && pathname === '/api/state') {
      let body;
      try {
        body = await readJsonBody(req);
      } catch {
        return jsonRes(ctx, { ok: false, error: 'Invalid JSON request body' }, 400);
      }

      const statePayload =
        body && typeof body === 'object' && body.state && typeof body.state === 'object'
          ? body.state
          : body;

      if (!statePayload || typeof statePayload !== 'object' || Array.isArray(statePayload)) {
        return jsonRes(ctx, { ok: false, error: 'State payload must be a JSON object' }, 400);
      }

      const serialized = JSON.stringify(statePayload);
      if (utf8ByteLength(serialized) > MAX_STATE_BYTES) {
        return jsonRes(
          ctx,
          { ok: false, error: 'State payload exceeds 500KB size limit' },
          413
        );
      }

      await db.run(
        `INSERT INTO user_states (user_sub, payload, updated_at)
         VALUES (?, ?, CURRENT_TIMESTAMP)
         ON CONFLICT(user_sub) DO UPDATE SET
           payload = excluded.payload,
           updated_at = CURRENT_TIMESTAMP`,
        [userSub, serialized]
      );

      return jsonRes(ctx, {
        ok: true,
        userSub,
        bytes: utf8ByteLength(serialized),
      });
    }

    // 4. GET /api/notes
    if (method === 'GET' && pathname === '/api/notes') {
      const rows = await db.all(
        `SELECT id, title, topic_id, mode, content, created_at
         FROM research_notes
         WHERE user_sub = ?
         ORDER BY id DESC
         LIMIT 200`,
        [userSub]
      );
      return jsonRes(ctx, {
        ok: true,
        notes: rows.map(mapNoteRow).filter(Boolean),
      });
    }

    // 5. POST /api/notes
    if (method === 'POST' && pathname === '/api/notes') {
      let body;
      try {
        body = await readJsonBody(req);
      } catch {
        return jsonRes(ctx, { ok: false, error: 'Invalid JSON request body' }, 400);
      }

      const title = clampString(body?.title, MAX_NOTE_TITLE_CHARS, DEFAULT_NOTE_TITLE);
      const topicId = clampString(body?.topicId ?? body?.topic_id, 80, '');
      const mode = clampString(body?.mode, 40, 'theorem');
      const content = String(body?.content ?? '').trim();

      if (!content) {
        return jsonRes(ctx, { ok: false, error: 'Note content is required' }, 400);
      }
      if (utf8ByteLength(content) > MAX_NOTE_CONTENT_BYTES) {
        return jsonRes(
          ctx,
          { ok: false, error: 'Note content exceeds 60KB limit' },
          413
        );
      }

      const insertRes = await db.run(
        `INSERT INTO research_notes (user_sub, title, topic_id, mode, content)
         VALUES (?, ?, ?, ?, ?)`,
        [userSub, title, topicId, mode, content]
      );

      const insertedId = Number(
        insertRes?.lastInsertRowid ?? insertRes?.lastID ?? insertRes?.meta?.last_row_id ?? 0
      );

      let row = null;
      if (insertedId > 0) {
        row = await db.get(
          `SELECT id, title, topic_id, mode, content, created_at
           FROM research_notes
           WHERE id = ? AND user_sub = ?`,
          [insertedId, userSub]
        );
      }
      if (!row) {
        row = await db.get(
          `SELECT id, title, topic_id, mode, content, created_at
           FROM research_notes
           WHERE user_sub = ?
           ORDER BY id DESC
           LIMIT 1`,
          [userSub]
        );
      }

      return jsonRes(
        ctx,
        {
          ok: true,
          note: mapNoteRow(row) || {
            id: insertedId || Date.now(),
            title,
            topicId,
            mode,
            content,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        },
        201
      );
    }

    // 6. DELETE /api/notes/:id
    const deleteNoteMatch = pathname.match(/^\/api\/notes\/(\d+)$/);
    if (method === 'DELETE' && deleteNoteMatch) {
      const noteId = Number(deleteNoteMatch[1]);
      if (!Number.isSafeInteger(noteId) || noteId <= 0) {
        return jsonRes(ctx, { ok: false, error: 'Invalid note id' }, 400);
      }

      const existing = await db.get(
        'SELECT id FROM research_notes WHERE id = ? AND user_sub = ?',
        [noteId, userSub]
      );
      if (!existing) {
        return jsonRes(ctx, { ok: false, error: 'Note not found' }, 404);
      }

      await db.run(
        'DELETE FROM research_notes WHERE id = ? AND user_sub = ?',
        [noteId, userSub]
      );

      return jsonRes(ctx, { ok: true, deleted: true, id: noteId });
    }

    // 7. POST /api/usage (and alias POST /api/ai/log)
    if (method === 'POST' && (pathname === '/api/usage' || pathname === '/api/ai/log')) {
      let body;
      try {
        body = await readJsonBody(req);
      } catch {
        return jsonRes(ctx, { ok: false, error: 'Invalid JSON request body' }, 400);
      }

      const action = clampString(body?.action, 64, 'research');
      const model = clampString(body?.model, 120, 'platform-ai');
      const charsIn = toSafeInt(body?.charsIn ?? body?.chars_in, 0, 5_000_000);
      const charsOut = toSafeInt(body?.charsOut ?? body?.chars_out, 0, 5_000_000);
      const topicId = clampString(body?.topicId ?? body?.topic_id, 80, '');

      await db.run(
        `INSERT INTO ai_usage_logs (user_sub, action, model, chars_in, chars_out, topic_id)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [userSub, action, model, charsIn, charsOut, topicId]
      );

      return jsonRes(ctx, { ok: true }, 201);
    }

    // 8. GET /api/usage (and alias GET /api/ai/log)
    if (method === 'GET' && (pathname === '/api/usage' || pathname === '/api/ai/log')) {
      const agg = await db.get(
        `SELECT
           COUNT(*) AS total_calls,
           COALESCE(SUM(chars_in), 0) AS total_chars_in,
           COALESCE(SUM(chars_out), 0) AS total_chars_out
         FROM ai_usage_logs
         WHERE user_sub = ?`,
        [userSub]
      );

      const rows = await db.all(
        `SELECT id, action, model, chars_in, chars_out, topic_id, created_at
         FROM ai_usage_logs
         WHERE user_sub = ?
         ORDER BY id DESC
         LIMIT 20`,
        [userSub]
      );

      return jsonRes(ctx, {
        ok: true,
        userSub,
        summary: {
          totalCalls: Number(agg?.total_calls || 0),
          totalCharsIn: Number(agg?.total_chars_in || 0),
          totalCharsOut: Number(agg?.total_chars_out || 0),
        },
        recent: rows.map((r) => ({
          id: Number(r.id),
          action: String(r.action || ''),
          model: String(r.model || ''),
          charsIn: Number(r.chars_in || 0),
          charsOut: Number(r.chars_out || 0),
          topicId: String(r.topic_id || ''),
          createdAt: String(r.created_at || ''),
        })),
      });
    }

    // 9. POST /api/fp/events (single event or batch <= 50, <= 64KB, idempotent INSERT OR IGNORE)
    if (method === 'POST' && pathname === '/api/fp/events') {
      let parsed;
      try {
        parsed = await readJsonBodyWithSize(req);
      } catch {
        return jsonRes(ctx, { ok: false, error: 'Invalid JSON request body' }, 400);
      }

      if (parsed.bytes > MAX_FP_BATCH_BYTES) {
        return jsonRes(ctx, { ok: false, error: 'FP events payload exceeds 64KB limit' }, 413);
      }

      const body = parsed.body;
      const items = Array.isArray(body)
        ? body
        : Array.isArray(body?.events)
          ? body.events
          : body && typeof body === 'object' && (body.eventId || body.event_id || body.domain || body.subtype || body.kind)
            ? [body]
            : null;

      if (!items || items.length === 0) {
        return jsonRes(ctx, { ok: false, error: 'Expected event object or non-empty events array' }, 400);
      }
      if (items.length > MAX_FP_BATCH_COUNT) {
        return jsonRes(ctx, { ok: false, error: `Maximum ${MAX_FP_BATCH_COUNT} events per batch` }, 400);
      }

      let accepted = 0;
      for (const raw of items) {
        if (!raw || typeof raw !== 'object') continue;
        const capabilityDim = inferCapabilityDim(raw);
        const domain = clampString(raw.domain, 40, capabilityDim === 'prediction' ? 'poe_sim' : 'dojo_fp');
        const subtype = clampString(raw.subtype ?? raw.kind, 64, capabilityDim);
        const eventId = clampString(
          raw.eventId ?? raw.event_id,
          100,
          `fp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`
        );
        const topicId = clampString(raw.topicId ?? raw.topic_id, 80, '');
        const pillarId = clampString(raw.pillarId ?? raw.pillar_id, 80, '');
        const labId = clampString(raw.labId ?? raw.lab_id, 80, '');
        const questionId = clampString(raw.questionId ?? raw.question_id ?? raw.qId, 80, '');
        const score = clamp01(raw.score ?? (raw.passed ? 1 : 0));
        const errRaw = raw.errorMag ?? raw.error_mag ?? raw.errorMetric;
        const errorMag = errRaw !== undefined && errRaw !== null && Number.isFinite(Number(errRaw))
          ? Number(errRaw)
          : null;

        let metaJson = '{}';
        try {
          const rawMeta = typeof raw.meta_json === 'string'
            ? raw.meta_json
            : JSON.stringify(raw.meta && typeof raw.meta === 'object' ? raw.meta : {});
          metaJson = utf8ByteLength(rawMeta) <= MAX_FP_META_BYTES ? rawMeta : '{}';
        } catch {
          metaJson = '{}';
        }

        const createdAt = raw.createdAt || raw.created_at
          ? new Date(toMs(raw.createdAt || raw.created_at)).toISOString()
          : new Date().toISOString();

        const res = await db.run(
          `INSERT OR IGNORE INTO fp_events (
             user_sub, event_id, domain, subtype, capability_dim,
             topic_id, pillar_id, lab_id, question_id, score, error_mag, meta_json, created_at
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            userSub,
            eventId,
            domain,
            subtype,
            capabilityDim,
            topicId,
            pillarId,
            labId,
            questionId,
            score,
            errorMag,
            metaJson,
            createdAt,
          ]
        );
        const changes = Number(res?.changes ?? res?.meta?.changes ?? 1);
        if (changes > 0) accepted += 1;
      }

      const radar = await recomputeAndStoreRadar(db, userSub);
      return jsonRes(ctx, { ok: true, accepted, radar }, 201);
    }

    // 10. GET /api/fp/radar
    if (method === 'GET' && pathname === '/api/fp/radar') {
      const radar = await recomputeAndStoreRadar(db, userSub);
      return jsonRes(ctx, {
        ok: true,
        userSub,
        radar,
        updatedAt: radar.updatedAt,
      });
    }

    // 11. GET /api/fp/events
    if (method === 'GET' && pathname === '/api/fp/events') {
      const qs = getQueryParams(req);
      const topicId = clampString(qs.get('topicId') || qs.get('topic_id'), 80, '');
      const domain = clampString(qs.get('domain'), 40, '');
      const capabilityDim = clampString(qs.get('capabilityDim') || qs.get('capability_dim'), 40, '');
      const limit = toSafeInt(qs.get('limit') || 50, 1, 200);

      const where = ['user_sub = ?'];
      const params = [userSub];
      if (topicId) {
        where.push('topic_id = ?');
        params.push(topicId);
      }
      if (domain) {
        where.push('domain = ?');
        params.push(domain);
      }
      if (capabilityDim) {
        where.push('capability_dim = ?');
        params.push(capabilityDim);
      }
      params.push(limit);

      const rows = await db.all(
        `SELECT id, event_id, domain, subtype, capability_dim, topic_id, pillar_id,
                lab_id, question_id, score, error_mag, meta_json, created_at
         FROM fp_events
         WHERE ${where.join(' AND ')}
         ORDER BY id DESC
         LIMIT ?`,
        params
      );

      return jsonRes(ctx, {
        ok: true,
        userSub,
        events: rows.map(mapFpEventRow).filter(Boolean),
      });
    }

    return jsonRes(ctx, { ok: false, error: `Route not found: ${method} ${pathname}` }, 404);
  } catch (err) {
    return jsonRes(
      ctx,
      { ok: false, error: err?.message || 'Internal server error' },
      500
    );
  }
}
