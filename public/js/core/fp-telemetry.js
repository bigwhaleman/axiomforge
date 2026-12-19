// Shared Dual-Site Core — First-Principles Telemetry, 6-Dim Radar & SimSnapshot Bus
// 100% isomorphic across AxiomForge and QuantaForge via SITE_CONFIG

import { SITE_CONFIG, RADAR_DIM_IDS } from './site-config.js';
import { getAuthState, isBackendAvailable } from '../sso-ai.js';

export const FP_EVENTS_STORAGE_KEY = `${SITE_CONFIG.storagePrefix}_fp_events_v1`;
const FP_PENDING_STORAGE_KEY = `${SITE_CONFIG.storagePrefix}_fp_pending_v1`;
const FP_SNAPSHOT_SESSION_KEY = `${SITE_CONFIG.storagePrefix}_sim_snapshots_v1`;
export const FP_CUSTOM_EVENT_NAME = `${SITE_CONFIG.eventPrefix}:fp-event`;

const MAX_RING_EVENTS = 500;
const MAX_BATCH_SIZE = 50;
const FLUSH_DEBOUNCE_MS = 1500;
const DAY_MS = 24 * 60 * 60 * 1000;

// Shared radar scoring constants (MUST stay identical to server/api.mjs)
const RADAR_DECAY = 0.92;
const RADAR_MAX_PER_DIM = 40;
const RADAR_PRIOR_WEIGHT = 2.0;
const RADAR_PRIOR_MEAN = 0.35;

const telemetryListeners = new Set();
let flushTimer = null;
let flushingPromise = null;
let cachedCloudRadar = null;

// In-memory SimSnapshot cache (also mirrored to sessionStorage)
let latestGlobalSnapshot = null;
const snapshotsByLab = new Map();

function clamp01(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(1, n));
}

function escapeXml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function makeEventId() {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return `fp_${crypto.randomUUID()}`;
    }
  } catch {
    // fallback below
  }
  return `fp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

function toMs(val) {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string' && val.trim()) {
    const parsed = Date.parse(val);
    if (Number.isFinite(parsed)) return parsed;
  }
  return Date.now();
}

export function inferCapabilityDim(ev = {}) {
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

function inferDomain(ev = {}, capabilityDim = 'prediction') {
  const raw = String(ev.domain ?? '').trim().toLowerCase();
  if (raw === 'poe_sim' || raw === 'counterfactual' || raw === 'dojo_fp' || raw === 'socratic' || raw === 'retention') {
    return raw;
  }
  const sub = String(ev.subtype ?? ev.kind ?? '').trim().toLowerCase();
  if (sub === 'poe_predict' || sub === 'prediction') return 'poe_sim';
  if (sub === 'counterfactual_toggle' || sub === 'axiom_toggle') return 'counterfactual';
  if (sub === 'socratic_turn' || sub === 'draft_audit') return 'socratic';
  if (sub === 'srs_review' || sub === 'furnace_clear') return 'retention';
  if (
    sub === 'proof_bug' ||
    sub === 'axiom_ablation' ||
    sub === 'counterexample_builder' ||
    sub === 'fermi_order' ||
    sub === 'dim_scaling_audit' ||
    sub === 'limit_boundary_diag' ||
    sub === 'mcq'
  ) {
    return 'dojo_fp';
  }
  if (capabilityDim === 'socratic') return 'socratic';
  if (capabilityDim === 'counterfactual') return 'counterfactual';
  if (capabilityDim === 'retention') return 'retention';
  if (capabilityDim === 'prediction') return 'poe_sim';
  return 'dojo_fp';
}

export function normalizeFpEvent(raw = {}) {
  const capabilityDim = inferCapabilityDim(raw);
  const domain = inferDomain(raw, capabilityDim);
  const subtype = String(raw.subtype ?? raw.kind ?? capabilityDim).trim().slice(0, 64) || 'event';
  const ts = toMs(raw.ts ?? raw.createdAt ?? raw.created_at);
  let score;
  if (raw.score !== undefined && raw.score !== null && Number.isFinite(Number(raw.score))) {
    score = clamp01(raw.score);
  } else if (typeof raw.passed === 'boolean') {
    score = raw.passed ? 1 : 0;
  } else if (typeof raw.hit === 'boolean') {
    score = raw.hit ? 1 : 0;
  } else {
    score = domain === 'counterfactual' ? 0.85 : 0.5;
  }

  const errRaw = raw.errorMag ?? raw.error_mag ?? raw.errorMetric ?? raw.errorRatio;
  const errorMag = errRaw !== undefined && errRaw !== null && Number.isFinite(Number(errRaw))
    ? Number(errRaw)
    : null;

  const metaObj = raw.meta && typeof raw.meta === 'object'
    ? raw.meta
    : raw.snapshot && typeof raw.snapshot === 'object'
      ? { snapshot: raw.snapshot }
      : {};

  return {
    eventId: String(raw.eventId ?? raw.event_id ?? makeEventId()).trim().slice(0, 100),
    domain,
    subtype,
    capabilityDim,
    topicId: String(raw.topicId ?? raw.topic_id ?? '').trim().slice(0, 80),
    pillarId: String(raw.pillarId ?? raw.pillar_id ?? '').trim().slice(0, 80),
    labId: String(raw.labId ?? raw.lab_id ?? '').trim().slice(0, 80),
    questionId: String(raw.questionId ?? raw.question_id ?? raw.qId ?? '').trim().slice(0, 80),
    score,
    errorMag,
    meta: metaObj,
    ts,
    createdAt: new Date(ts).toISOString(),
  };
}

function readLocalList(key) {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalList(key, list) {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(key, JSON.stringify(list));
  } catch {
    // ignore quota errors
  }
}

let memoryEvents = readLocalList(FP_EVENTS_STORAGE_KEY);
let pendingQueue = readLocalList(FP_PENDING_STORAGE_KEY);

export function getLocalFpEvents() {
  return memoryEvents.slice();
}

export function onFpEventRecorded(fn) {
  if (typeof fn !== 'function') return () => {};
  telemetryListeners.add(fn);
  return () => telemetryListeners.delete(fn);
}

function scheduleFlush() {
  if (flushTimer) clearTimeout(flushTimer);
  flushTimer = setTimeout(() => {
    flushTimer = null;
    flushFpEvents().catch(() => {});
  }, FLUSH_DEBOUNCE_MS);
}

/**
 * Records a first-principles telemetry event into the local 500-item ring buffer
 * and schedules debounced batch POST to `/api/fp/events`.
 */
export function recordFpEvent(ev) {
  const normalized = normalizeFpEvent(ev);

  // Dedupe by eventId inside ring buffer
  if (!memoryEvents.some((e) => e.eventId === normalized.eventId)) {
    memoryEvents.push(normalized);
    if (memoryEvents.length > MAX_RING_EVENTS) {
      memoryEvents = memoryEvents.slice(memoryEvents.length - MAX_RING_EVENTS);
    }
    writeLocalList(FP_EVENTS_STORAGE_KEY, memoryEvents);

    pendingQueue.push(normalized);
    if (pendingQueue.length > MAX_RING_EVENTS) {
      pendingQueue = pendingQueue.slice(pendingQueue.length - MAX_RING_EVENTS);
    }
    writeLocalList(FP_PENDING_STORAGE_KEY, pendingQueue);
  }

  for (const fn of telemetryListeners) {
    try {
      fn(normalized);
    } catch {
      // isolate subscriber errors
    }
  }

  scheduleFlush();
  return normalized;
}

function buildApiHeaders(extra = {}) {
  let userSub = 'guest';
  try {
    const auth = typeof getAuthState === 'function' ? getAuthState() : null;
    if (auth?.userSub) userSub = auth.userSub;
  } catch {
    userSub = 'guest';
  }
  return {
    'Content-Type': 'application/json',
    'X-Visitor-Sub': userSub,
    ...extra,
  };
}

/**
 * Flushes pending local events to POST /api/fp/events in idempotent batches of <= 50.
 */
export async function flushFpEvents() {
  if (flushingPromise) return flushingPromise;
  if (!pendingQueue.length) return { ok: true, flushed: 0, radar: cachedCloudRadar };
  if (typeof fetch !== 'function' || !isBackendAvailable()) {
    return { ok: false, offline: true, flushed: 0, radar: null };
  }

  flushingPromise = (async () => {
    let totalFlushed = 0;
    let latestRadar = cachedCloudRadar;

    try {
      while (pendingQueue.length > 0) {
        const batch = pendingQueue.slice(0, MAX_BATCH_SIZE);
        const res = await fetch(`${SITE_CONFIG.apiBase}/fp/events`, {
          method: 'POST',
          headers: buildApiHeaders(),
          body: JSON.stringify({ events: batch }),
        });

        if (!res.ok) {
          return { ok: false, status: res.status, flushed: totalFlushed, radar: latestRadar };
        }

        const data = await res.json().catch(() => ({}));
        const ackIds = new Set(batch.map((e) => e.eventId));
        pendingQueue = pendingQueue.filter((e) => !ackIds.has(e.eventId));
        writeLocalList(FP_PENDING_STORAGE_KEY, pendingQueue);

        totalFlushed += batch.length;
        if (data?.radar) {
          latestRadar = data.radar;
          cachedCloudRadar = data.radar;
        }
      }
      return { ok: true, flushed: totalFlushed, radar: latestRadar };
    } catch {
      return { ok: false, offline: true, flushed: totalFlushed, radar: latestRadar };
    } finally {
      flushingPromise = null;
    }
  })();

  return flushingPromise;
}

// ============================================================================
// 6-Dimensional First-Principles Capability Radar (Isomorphic with server/api.mjs)
// ============================================================================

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

function buildRecommendedFilter(weakestDim) {
  const isMath = SITE_CONFIG.domain === 'math';
  const dimMeta = SITE_CONFIG.radarDims.find((d) => d.id === weakestDim) || SITE_CONFIG.radarDims[0];
  const map = {
    prediction: {
      dim: 'prediction',
      label: dimMeta.label,
      view: 'curriculum',
      mode: 'train',
      dojoKind: null,
      actionText: isMath
        ? '在训练模式下打开专题仿真，先做 POE 猜想押注'
        : '在训练模式下打开物理仿真，先作标度律 POE 押注',
    },
    counterfactual: {
      dim: 'counterfactual',
      label: dimMeta.label,
      view: 'dojo',
      mode: 'train',
      dojoKind: isMath ? 'axiom_ablation' : 'limit_boundary_diag',
      actionText: isMath
        ? '靶向训练：公理依赖剥离判别 & 仿真公理开关'
        : '靶向训练：反事实物理开关 & 极限退化诊断',
    },
    falsification: {
      dim: 'falsification',
      label: dimMeta.label,
      view: 'dojo',
      mode: 'train',
      dojoKind: isMath ? 'proof_bug' : 'limit_boundary_diag',
      actionText: isMath
        ? '靶向训练：伪证明逐行抓虫与反例构造'
        : '靶向训练：模型失效边界诊断与概念排雷',
    },
    scaling: {
      dim: 'scaling',
      label: dimMeta.label,
      view: 'dojo',
      mode: 'train',
      dojoKind: isMath ? 'counterexample_builder' : 'fermi_order',
      actionText: isMath
        ? '靶向训练：渐近标度与反例参数构造'
        : '靶向训练：费米数量级估算与量纲标度排雷',
    },
    socratic: {
      dim: 'socratic',
      label: dimMeta.label,
      view: 'research',
      mode: 'socratic',
      dojoKind: null,
      actionText: '进入 AI 科研台「苏格拉底教练」完成一轮自主推演',
    },
    retention: {
      dim: 'retention',
      label: dimMeta.label,
      view: 'dojo',
      subtab: 'srs',
      dojoKind: null,
      actionText: '前往艾宾浩斯 SRS 复习与错题熔炉清零',
    },
  };
  return map[weakestDim] || map.prediction;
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

  // Blend retention with SRS metrics if supplied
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

/**
 * Pure deterministic 6-dim radar computation (100% isomorphic with server/api.mjs).
 */
export function computeLocalRadar(events = [], srsMetrics = null, nowMs = Date.now()) {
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

  const dims = SITE_CONFIG.radarDims.map((meta) => ({
    ...meta,
    score: scores[meta.id] || 0,
    count: counts[meta.id] || 0,
    delta14d: deltaScores[meta.id] || 0,
  }));

  return {
    scores,
    counts,
    dims,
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

export function getRadarSummary(srsMetrics = null) {
  return computeLocalRadar(memoryEvents, srsMetrics);
}

export async function fetchCloudRadar() {
  if (typeof fetch !== 'function' || !isBackendAvailable()) {
    return null;
  }
  try {
    const res = await fetch(`${SITE_CONFIG.apiBase}/fp/radar`, {
      method: 'GET',
      headers: buildApiHeaders(),
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const data = await res.json().catch(() => null);
    if (data?.ok && data.radar) {
      cachedCloudRadar = data.radar;
      return data.radar;
    }
    return null;
  } catch {
    return null;
  }
}

// ============================================================================
// Dual-Theme Adaptive SVG 6-Dim Hexagon Radar Chart
// ============================================================================

export function renderRadarSvg(radar, opts = {}) {
  const safeRadar = radar && radar.scores ? radar : getRadarSummary();
  const isCompact = Boolean(opts.compact);
  const size = isCompact
    ? Math.max(96, Number(opts.size) || 110)
    : Math.max(200, Number(opts.size) || 260);
  const padX = isCompact ? 10 : Math.max(58, Math.round(size * 0.24));
  const padY = isCompact ? 10 : Math.max(12, Math.round(size * 0.05));
  const viewW = size + padX * 2;
  const viewH = size + padY * 2;
  const cx = viewW / 2;
  const cy = viewH / 2;
  const radius = isCompact ? size * 0.42 : size * 0.30;
  const labelRadius = radius + Math.max(18, size * 0.085);
  const dims = Array.isArray(safeRadar.dims) && safeRadar.dims.length === 6
    ? safeRadar.dims
    : SITE_CONFIG.radarDims.map((d) => ({ ...d, score: safeRadar.scores?.[d.id] || 0, count: safeRadar.counts?.[d.id] || 0 }));

  const isEmpty = Number(safeRadar.sampleCount || 0) === 0;
  const levels = [0.25, 0.5, 0.75, 1.0];

  const pointAt = (index, ratio) => {
    const angle = -Math.PI / 2 + (index * Math.PI * 2) / 6;
    return {
      x: cx + Math.cos(angle) * radius * ratio,
      y: cy + Math.sin(angle) * radius * ratio,
    };
  };

  const ringPolys = levels
    .map((lv) => {
      const pts = dims
        .map((_, idx) => {
          const p = pointAt(idx, lv);
          return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
        })
        .join(' ');
      const strokeOpacity = lv === 1 ? '0.9' : '0.55';
      return `<polygon points="${pts}" fill="none" stroke="var(--af-border-strong, rgba(128,128,140,0.22))" stroke-width="1" stroke-opacity="${strokeOpacity}" />`;
    })
    .join('');

  const spokes = dims
    .map((_, idx) => {
      const p = pointAt(idx, 1);
      return `<line x1="${cx.toFixed(1)}" y1="${cy.toFixed(1)}" x2="${p.x.toFixed(1)}" y2="${p.y.toFixed(1)}" stroke="var(--af-border, rgba(128,128,140,0.16))" stroke-width="1" />`;
    })
    .join('');

  let dataLayer = '';
  if (isEmpty) {
    const baselinePts = dims
      .map((_, idx) => {
        const p = pointAt(idx, 0.28);
        return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
      })
      .join(' ');
    dataLayer = isCompact
      ? `
      <polygon points="${baselinePts}" fill="var(--af-accent-soft, rgba(67,56,202,0.08))" stroke="var(--af-accent, #4338CA)" stroke-width="1.5" stroke-dasharray="4 3" stroke-opacity="0.65" />
      <text x="${cx.toFixed(1)}" y="${(cy + 3.5).toFixed(1)}" text-anchor="middle" fill="var(--af-ink-3, #838390)" font-size="10" font-weight="600">待采样</text>
    `
      : `
      <polygon points="${baselinePts}" fill="var(--af-accent-soft, rgba(67,56,202,0.08))" stroke="var(--af-accent, #4338CA)" stroke-width="1.5" stroke-dasharray="4 3" stroke-opacity="0.65" />
      <text x="${cx.toFixed(1)}" y="${(cy - 3).toFixed(1)}" text-anchor="middle" fill="var(--af-ink-2, #5A5A66)" font-size="11" font-weight="600">暂无采样</text>
      <text x="${cx.toFixed(1)}" y="${(cy + 13).toFixed(1)}" text-anchor="middle" fill="var(--af-ink-3, #838390)" font-size="9.5">完成 POE / 推演点亮</text>
    `;
  } else {
    const dataPts = dims.map((d, idx) => pointAt(idx, Math.max(0.06, clamp01((d.score || 0) / 100))));
    const polyStr = dataPts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
    const dots = dataPts
      .map((p, idx) => {
        const isWeak = dims[idx].id === safeRadar.weakestDim;
        const fill = isWeak ? 'var(--af-amber, #B45309)' : 'var(--af-accent, #4338CA)';
        return `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${isWeak ? 4 : 3.2}" fill="${fill}" stroke="var(--af-surface, #FFFFFF)" stroke-width="1.4" />`;
      })
      .join('');
    dataLayer = `
      <polygon points="${polyStr}" fill="var(--af-accent-soft, rgba(67,56,202,0.16))" stroke="var(--af-accent, #4338CA)" stroke-width="2" stroke-linejoin="round" />
      ${dots}
    `;
  }

  const labels = isCompact
    ? ''
    : dims
        .map((d, idx) => {
          const angle = -Math.PI / 2 + (idx * Math.PI * 2) / 6;
          const lx = cx + Math.cos(angle) * labelRadius;
          const ly = cy + Math.sin(angle) * labelRadius;
          const cosA = Math.cos(angle);
          const anchor = Math.abs(cosA) < 0.2 ? 'middle' : cosA > 0 ? 'start' : 'end';
          const isWeak = !isEmpty && d.id === safeRadar.weakestDim;
          const lblColor = isWeak ? 'var(--af-amber, #B45309)' : 'var(--af-ink-2, #5A5A66)';
          const scoreColor = isWeak ? 'var(--af-amber, #B45309)' : 'var(--af-ink, #141416)';
          return `
        <g class="fp-radar-axis-label" data-dim="${escapeXml(d.id)}">
          <text x="${lx.toFixed(1)}" y="${(ly - 2).toFixed(1)}" text-anchor="${anchor}" fill="${lblColor}" font-size="10.5" font-weight="600">${escapeXml(d.shortLabel || d.label)}</text>
          <text x="${lx.toFixed(1)}" y="${(ly + 11).toFixed(1)}" text-anchor="${anchor}" fill="${scoreColor}" font-size="10" font-weight="700" style="font-variant-numeric:tabular-nums">${isEmpty ? '--' : `${d.score}`}</text>
        </g>
      `;
        })
        .join('');

  return `
    <svg class="fp-radar-svg" viewBox="0 0 ${viewW} ${viewH}" role="img" aria-label="第一性原理六维能力雷达图" style="width:100%;max-width:${viewW}px;height:auto;">
      <g class="fp-radar-grid">${ringPolys}${spokes}</g>
      <g class="fp-radar-data">${dataLayer}</g>
      ${labels ? `<g class="fp-radar-labels">${labels}</g>` : ''}
    </svg>
  `.trim();
}

// ============================================================================
// Latest Simulation Snapshot Bus (Lab POE -> Socratic Coach)
// ============================================================================

function loadSessionSnapshots() {
  try {
    if (typeof sessionStorage === 'undefined') return;
    const raw = sessionStorage.getItem(FP_SNAPSHOT_SESSION_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      if (parsed.latest) latestGlobalSnapshot = parsed.latest;
      if (parsed.byLab && typeof parsed.byLab === 'object') {
        for (const [k, v] of Object.entries(parsed.byLab)) {
          snapshotsByLab.set(k, v);
        }
      }
    }
  } catch {
    // ignore
  }
}

function saveSessionSnapshots() {
  try {
    if (typeof sessionStorage === 'undefined') return;
    const byLab = {};
    for (const [k, v] of snapshotsByLab.entries()) {
      byLab[k] = v;
    }
    sessionStorage.setItem(FP_SNAPSHOT_SESSION_KEY, JSON.stringify({ latest: latestGlobalSnapshot, byLab }));
  } catch {
    // ignore
  }
}

loadSessionSnapshots();

export function setLatestSimSnapshot(snap) {
  if (!snap || typeof snap !== 'object') return null;
  const normalized = {
    labId: String(snap.labId || '').trim(),
    topicId: String(snap.topicId || '').trim(),
    params: snap.params && typeof snap.params === 'object' ? { ...snap.params } : {},
    metrics: snap.metrics && typeof snap.metrics === 'object' ? { ...snap.metrics } : {},
    prediction: snap.prediction ?? null,
    observed: snap.observed ?? null,
    hit: typeof snap.hit === 'boolean' ? snap.hit : null,
    errorRatio: Number.isFinite(Number(snap.errorRatio)) ? Number(snap.errorRatio) : null,
    togglesOff: Array.isArray(snap.togglesOff) ? [...snap.togglesOff] : [],
    ts: Number(snap.ts) || Date.now(),
  };
  latestGlobalSnapshot = normalized;
  if (normalized.labId) {
    snapshotsByLab.set(normalized.labId, normalized);
  }
  saveSessionSnapshots();
  return normalized;
}

export function getLatestSimSnapshot(labId = '') {
  if (labId && snapshotsByLab.has(labId)) {
    return snapshotsByLab.get(labId);
  }
  return latestGlobalSnapshot;
}

// ============================================================================
// Unified First-Principles Extractor for Socratic Coach (Math + Physics)
// ============================================================================

function toCleanString(item) {
  if (!item) return '';
  if (typeof item === 'string') return item.trim();
  if (typeof item === 'object') {
    const parts = [
      item.name ||
        item.title ||
        item.group ||
        item.groupOrPrinciple ||
        item.principleName ||
        item.symbol ||
        item.droppedLabel ||
        item.droppedAxiom ||
        item.falseClaim ||
        item.claimBroken ||
        item.condition,
      item.statement ||
        item.latex ||
        item.actionLatex ||
        item.exprLatex ||
        item.formula ||
        item.limitLatex ||
        item.limitExpr ||
        item.criterion,
      item.role ||
        item.whyNeeded ||
        item.noetherLink ||
        item.variationalPath ||
        item.variationalMeaning ||
        item.meaning ||
        item.physicalMeaning ||
        item.behavior ||
        item.recovers ||
        item.collapse ||
        item.brokenTheorem ||
        item.object ||
        item.example ||
        item.phenomenon ||
        item.breaksWhen ||
        item.collapsePath,
    ].filter(Boolean);
    return parts.join('：').trim();
  }
  return String(item).trim();
}

function dedupeStrings(arr, max = 6) {
  const out = [];
  const seen = new Set();
  for (const x of arr) {
    const s = toCleanString(x);
    if (!s || seen.has(s)) continue;
    seen.add(s);
    out.push(s);
    if (out.length >= max) break;
  }
  return out;
}

/**
 * Normalizes either AxiomForge math firstPrinciples (`axiomMinimalSet/axiomDropTests/counterexamples/whyNotDefinedAs`)
 * or QuantaForge physics firstPrinciples (`symmetry/action/scalesAndDimensions/asymptoticLimits/validityBoundary`)
 * into a unified `{ axioms, invariants, limits, counterexamples, domainSummary }` packet.
 */
export function extractCoachFirstPrinciples(topic) {
  if (!topic || typeof topic !== 'object') {
    return {
      axioms: [],
      invariants: [],
      limits: [],
      counterexamples: [],
      domainSummary: '',
    };
  }

  const fp = topic.firstPrinciples && typeof topic.firstPrinciples === 'object'
    ? topic.firstPrinciples
    : topic;

  const axiomsRaw = [];
  const invariantsRaw = [];
  const limitsRaw = [];
  const counterexamplesRaw = [];

  // Math schema fields (AxiomForge V4 + aliases)
  if (Array.isArray(fp.axiomMinimalSet)) axiomsRaw.push(...fp.axiomMinimalSet);
  if (Array.isArray(fp.axioms)) axiomsRaw.push(...fp.axioms);
  if (Array.isArray(fp.whyNotDefinedAs)) {
    for (const w of fp.whyNotDefinedAs) {
      if (w?.forcedRefinement) axiomsRaw.push(w.forcedRefinement);
    }
  }
  if (Array.isArray(fp.axiomDropTests)) {
    for (const d of fp.axiomDropTests) {
      counterexamplesRaw.push(
        `${d.droppedLabel || '删公理'} → ${d.brokenTheorem || d.survivingStructure || ''}${d.minimalFailureWitness ? `（反证：${d.minimalFailureWitness}）` : ''}`
      );
    }
  }
  if (Array.isArray(fp.ablations)) {
    for (const ab of fp.ablations) {
      if (typeof ab === 'string') {
        counterexamplesRaw.push(ab);
      } else if (ab && typeof ab === 'object') {
        counterexamplesRaw.push(
          `删去「${ab.droppedAxiom || ab.droppedLabel || '公理'}」→ ${ab.collapse || ab.brokenTheorem || ''}${ab.minimalBrokenExample ? `（反例：${ab.minimalBrokenExample}）` : ''}`
        );
      }
    }
  }
  if (Array.isArray(fp.counterexamples)) {
    for (const ce of fp.counterexamples) {
      if (typeof ce === 'string') {
        counterexamplesRaw.push(ce);
      } else if (ce && typeof ce === 'object') {
        const claim = ce.falseClaim || ce.claimBroken || ce.title || '';
        const witness = ce.object || ce.example || ce.latex || '';
        counterexamplesRaw.push(
          `${claim ? `伪命题「${claim}」→ ` : ''}反例：${witness}${ce.takeaway ? `（${ce.takeaway}）` : ''}`
        );
      }
    }
  }
  if (Array.isArray(fp.conditionBoundaries)) {
    for (const cb of fp.conditionBoundaries) {
      limitsRaw.push(`${cb.theoremName || ''}条件 ${cb.condition || ''}（放宽后果：${cb.ifRelaxed || ''}）`.trim());
    }
  }
  if (Array.isArray(fp.limitsAndBoundaries)) {
    for (const lb of fp.limitsAndBoundaries) {
      if (typeof lb === 'string') limitsRaw.push(lb);
      else if (lb && typeof lb === 'object') {
        limitsRaw.push(`${lb.condition || ''} → ${lb.behavior || ''}`.trim());
      }
    }
  }

  // Physics schema fields (QuantaForge V3 + aliases)
  const sym = fp.symmetry;
  if (sym) {
    if (typeof sym === 'string') {
      invariantsRaw.push(sym);
    } else if (typeof sym === 'object') {
      const grp = sym.group || sym.groupOrPrinciple;
      if (grp) axiomsRaw.push(`对称性：${grp}${sym.transformationLatex ? ` (${sym.transformationLatex})` : ''}`);
      if (sym.conservedQuantity) invariantsRaw.push(`守恒律：${sym.conservedQuantity}${sym.noetherLink ? ` — ${sym.noetherLink}` : ''}`);
      if (sym.breakingNote) invariantsRaw.push(`对称破缺：${sym.breakingNote}`);
    }
  }

  const action = fp.action || fp.actionOrLaw;
  if (action) {
    if (typeof action === 'string') {
      axiomsRaw.push(`作用量/核心定律：${action}`);
    } else if (typeof action === 'object') {
      const pName = action.principleName || action.name || '作用量起点';
      const pLatex = action.actionLatex || action.latex || '';
      const pMeaning = action.variationalPath || action.variationalMeaning || '';
      axiomsRaw.push(`${pName}：${pLatex}${pMeaning ? ` — ${pMeaning}` : ''}`);
    }
  }

  const scales = fp.scalesAndDimensions || fp.dimensions;
  if (scales) {
    if (Array.isArray(scales)) {
      invariantsRaw.push(...scales);
    } else if (typeof scales === 'object') {
      const dnList = scales.dimensionlessNumbers || scales.dimensionlessGroups || [];
      for (const dn of dnList) {
        invariantsRaw.push(
          `无量纲数 ${dn.symbol || dn.name || ''}=${dn.exprLatex || dn.formula || ''}（${dn.regimes || dn.physicalMeaning || ''}）`
        );
      }
      const csList = scales.characteristicScales || scales.keyScales || [];
      for (const cs of csList) {
        invariantsRaw.push(
          `特征尺度 ${cs.symbol || ''}${cs.exprLatex ? `=${cs.exprLatex}` : ''}${cs.typicalOrder ? ` (${cs.typicalOrder})` : ''}（${cs.meaning || ''}）`
        );
      }
    }
  }

  const lims = fp.asymptoticLimits || fp.limits;
  if (Array.isArray(lims)) {
    for (const l of lims) {
      if (typeof l === 'string') {
        limitsRaw.push(l);
      } else if (l && typeof l === 'object') {
        limitsRaw.push(
          `${l.limitLatex || l.limitExpr || l.condition || ''} → ${l.reducedLatex || l.recovers || l.meaning || l.explanation || ''}`
        );
      }
    }
  }

  const vb = fp.validityBoundary || fp.failureBoundary;
  if (vb) {
    if (Array.isArray(vb)) {
      counterexamplesRaw.push(...vb);
    } else if (typeof vb === 'object') {
      if (Array.isArray(vb.assumptions)) {
        limitsRaw.push(...vb.assumptions.map((a) => `适用前提：${a}`));
      }
      if (Array.isArray(vb.breakdowns)) {
        for (const b of vb.breakdowns) {
          counterexamplesRaw.push(
            `失效判据 ${b.criterion || ''} → ${b.phenomenon || ''}${b.replacementTheory ? `（接管：${b.replacementTheory}）` : ''}`
          );
        }
      } else if (vb.criterion || vb.breaksWhen) {
        counterexamplesRaw.push(
          `失效判据 ${vb.criterion || ''} → ${vb.breaksWhen || ''}${vb.nextTheory ? `（接管：${vb.nextTheory}）` : ''}`
        );
      }
    }
  }

  // Fallback from base topic fields if firstPrinciples was sparse
  if (axiomsRaw.length === 0 && Array.isArray(topic.theoremSkeleton)) {
    for (const th of topic.theoremSkeleton.slice(0, 2)) {
      if (th?.name) axiomsRaw.push(`${th.name}：${th.statement || ''}`);
    }
  }
  if (invariantsRaw.length === 0 && Array.isArray(fp.invariants)) {
    invariantsRaw.push(...fp.invariants);
  }

  const axioms = dedupeStrings(axiomsRaw, 5);
  const invariants = dedupeStrings(invariantsRaw, 5);
  const limits = dedupeStrings(limitsRaw, 5);
  const counterexamples = dedupeStrings(counterexamplesRaw, 5);

  const summaryParts = [];
  if (axioms.length) summaryParts.push(`公理/起点：${axioms[0]}`);
  if (invariants.length) summaryParts.push(`不变量/尺度：${invariants[0]}`);
  if (limits.length) summaryParts.push(`边界/极限：${limits[0]}`);
  if (counterexamples.length) summaryParts.push(`反例/失效：${counterexamples[0]}`);

  return {
    axioms,
    invariants,
    limits,
    counterexamples,
    domainSummary: summaryParts.join('；'),
  };
}

// Auto-listen to site-prefixed custom telemetry events
if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  window.addEventListener(FP_CUSTOM_EVENT_NAME, (e) => {
    const detail = e?.detail;
    if (!detail || typeof detail !== 'object' || detail._recorded) return;
    recordFpEvent(detail);
  });
}
