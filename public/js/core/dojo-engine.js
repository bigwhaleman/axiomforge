// Shared Dual-Site Core — Pluggable First-Principles Dojo Question Engine
// 100% isomorphic across AxiomForge and QuantaForge via SITE_CONFIG

import { RADAR_DIM_IDS } from './site-config.js';
import { recordFpEvent } from './fp-telemetry.js';
import { renderMarkdownMath } from '../math-render.js';

const registry = new Map();
const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderRichText(text) {
  const s = String(text ?? '');
  if (!s) return '';
  try {
    if (s.includes('$') || s.includes('\\(') || s.includes('\\[')) {
      return renderMarkdownMath(s);
    }
  } catch {
    // fallback below
  }
  return escapeHtml(s);
}

export function normalizeKind(raw) {
  const s = String(raw ?? '').trim().toLowerCase();
  if (!s || s === 'mcq4' || s === 'choice' || s === 'single_choice') return 'mcq';
  return s;
}

/**
 * Normalizes any question object so `q.kind` is always populated (`'mcq'` default,
 * compatible with legacy `q.interaction` and `'mcq4'`).
 */
export function normalizeQuestion(q) {
  if (!q || typeof q !== 'object') {
    return { id: '', kind: 'mcq', options: [], answer: 0 };
  }
  const kind = normalizeKind(q.kind || q.interaction);
  const capabilityDim = q.capabilityDim || mapKindToCapabilityDim(kind, q);
  return {
    ...q,
    kind,
    capabilityDim,
  };
}

/**
 * Maps a question kind (and optional question metadata) to one of the 6 radar capability dimensions.
 */
export function mapKindToCapabilityDim(kind, q = null) {
  if (q?.capabilityDim && RADAR_DIM_IDS.includes(q.capabilityDim)) {
    return q.capabilityDim;
  }
  const k = normalizeKind(kind);
  switch (k) {
    case 'proof_bug':
    case 'counterexample_builder':
    case 'counterexample':
      return 'falsification';
    case 'axiom_ablation':
      return 'counterfactual';
    case 'fermi_order':
    case 'dim_scaling_audit':
      return 'scaling';
    case 'limit_boundary_diag':
      return 'falsification';
    case 'mcq': {
      const qType = String(q?.type || '').toLowerCase();
      if (qType === 'pitfall') return 'falsification';
      if (qType === 'modeling') return 'scaling';
      if (qType === 'derivation') return 'counterfactual';
      return 'prediction';
    }
    default:
      return 'counterfactual';
  }
}

/**
 * Registers a question kind plugin:
 * `{ label, shortLabel?, badge?, capabilityDim?, render(containerEl, q, state, callbacks), grade(q, response), getSummary?(q, response, gradeRes) }`
 */
export function registerQuestionKind(kind, plugin) {
  const key = normalizeKind(kind);
  if (!plugin || typeof plugin.render !== 'function' || typeof plugin.grade !== 'function') {
    throw new Error(`Invalid dojo question plugin for kind "${key}": render and grade functions are required`);
  }
  const entry = {
    kind: key,
    label: String(plugin.label || key),
    shortLabel: String(plugin.shortLabel || plugin.label || key),
    badge: String(plugin.badge || ''),
    capabilityDim: plugin.capabilityDim || mapKindToCapabilityDim(key),
    render: plugin.render,
    grade: plugin.grade,
    getSummary: typeof plugin.getSummary === 'function' ? plugin.getSummary : null,
  };
  registry.set(key, entry);
  return entry;
}

export function getQuestionKind(kind) {
  const key = normalizeKind(kind);
  return registry.get(key) || registry.get('mcq') || null;
}

export function listQuestionKinds() {
  return Array.from(registry.values()).map((p) => ({
    kind: p.kind,
    label: p.label,
    shortLabel: p.shortLabel,
    badge: p.badge,
    capabilityDim: p.capabilityDim,
  }));
}

/**
 * Renders the interactive body of any registered question kind inside `containerEl`.
 * Supports BOTH plugin signatures:
 *   1) `render(containerEl, q, state, callbacksObj)` where `callbacksObj = { onChange, onSubmit, onSelect }`
 *   2) `render(containerEl, q, state, onChangeFn, mathRender)`
 */
export function renderQuestionInteractive(containerEl, q, state = {}, callbacks = {}) {
  if (!containerEl) return () => {};
  const nq = normalizeQuestion(q);
  const plugin = getQuestionKind(nq.kind);
  if (!plugin) return () => {};

  const cbObj = typeof callbacks === 'function' ? { onChange: callbacks } : callbacks || {};

  const submitHandler = (response) => {
    const gradeRes = gradeQuestion(nq, response);
    if (cbObj.recordTelemetry !== false) {
      recordFpEvent({
        domain: 'dojo_fp',
        subtype: nq.kind,
        capabilityDim: gradeRes.capabilityDim,
        topicId: nq.topicId || '',
        pillarId: nq.pillarId || nq.pillar || '',
        questionId: nq.id || '',
        score: gradeRes.score,
        errorMag: gradeRes.errorMag ?? null,
        meta: {
          kind: nq.kind,
          isCorrect: gradeRes.isCorrect,
          grade: gradeRes.grade,
          diagnostic: gradeRes.diagnostic,
          trapTag: gradeRes.trapTag || '',
        },
      });
    }
    if (typeof cbObj.onSubmit === 'function') {
      cbObj.onSubmit(response, gradeRes);
    }
    return gradeRes;
  };

  // Hybrid callable object so plugins expecting `onChange(resp)` OR `callbacks.onSubmit(resp)` both work
  const hybridCallback = (response) => {
    if (typeof cbObj.onChange === 'function') {
      cbObj.onChange(response);
    } else if (typeof cbObj.onSelect === 'function') {
      cbObj.onSelect(response);
    }
  };
  hybridCallback.onChange = (response) => {
    if (typeof cbObj.onChange === 'function') cbObj.onChange(response);
  };
  hybridCallback.onSelect = (response) => {
    if (typeof cbObj.onSelect === 'function') cbObj.onSelect(response);
    if (typeof cbObj.onChange === 'function') cbObj.onChange(response);
  };
  hybridCallback.onSubmit = submitHandler;
  hybridCallback.recordTelemetry = cbObj.recordTelemetry;

  const mathRenderFn = typeof cbObj.mathRender === 'function' ? cbObj.mathRender : renderRichText;
  return plugin.render(containerEl, nq, state || {}, hybridCallback, mathRenderFn);
}

/**
 * Deterministically grades a user response for any question kind without backend calls.
 * Normalizes both `isCorrect` and `correct` boolean fields for cross-plugin compatibility.
 */
export function gradeQuestion(q, response) {
  const nq = normalizeQuestion(q);
  const plugin = getQuestionKind(nq.kind);
  const raw = plugin ? plugin.grade(nq, response) : { isCorrect: false, score: 0, diagnostic: '未知题型' };

  const isCorrect = Boolean(raw?.isCorrect ?? raw?.correct);
  const score = Number.isFinite(Number(raw?.score))
    ? Math.max(0, Math.min(1, Number(raw.score)))
    : isCorrect
      ? 1
      : 0;
  const grade = raw?.grade || (isCorrect ? (score >= 0.95 ? 'gold' : 'pass') : 'fail');
  const srsQuality = Number.isFinite(Number(raw?.srsQuality))
    ? Math.max(1, Math.min(5, Math.round(Number(raw.srsQuality))))
    : isCorrect
      ? grade === 'gold'
        ? 5
        : 4
      : 2;

  return {
    isCorrect,
    correct: isCorrect,
    score,
    grade,
    diagnostic: String(raw?.diagnostic || (isCorrect ? '回答正确' : '存在偏差，建议复盘解析并入炉巩固')),
    trapTag: String(raw?.trapTag || nq.trapTag || ''),
    details: raw?.details ?? null,
    errorMag: Number.isFinite(Number(raw?.errorMag)) ? Number(raw.errorMag) : null,
    srsQuality,
    capabilityDim: raw?.capabilityDim || mapKindToCapabilityDim(nq.kind, nq),
    kind: nq.kind,
  };
}

/**
 * Generates a targeted training queue prioritized by the user's weakest capability
 * dimension on the 6-dim radar, preferring interactive first-principles question kinds.
 */
export function createTargetedQueue(questions = [], radar = null, opts = {}) {
  const list = Array.isArray(questions) ? questions.map(normalizeQuestion) : [];
  if (list.length === 0) return [];

  const limit = Math.max(1, Number(opts.limit) || 12);
  const preferFpKinds = opts.preferFpKinds !== false;
  const targetDim = opts.targetDim || radar?.weakestDim || 'falsification';

  // Rank dimensions by ascending radar score so weakest comes first
  const scores = radar?.scores || {};
  const dimOrder = [...RADAR_DIM_IDS].sort((a, b) => {
    if (a === targetDim && b !== targetDim) return -1;
    if (b === targetDim && a !== targetDim) return 1;
    return (Number(scores[a]) || 0) - (Number(scores[b]) || 0);
  });
  const dimRank = new Map(dimOrder.map((d, idx) => [d, idx]));

  const masteredSet = new Set(Array.isArray(opts.clearedIds) ? opts.clearedIds : []);
  const mistakeSet = new Set(Array.isArray(opts.mistakeIds) ? opts.mistakeIds : []);

  const scored = list.map((q, origIdx) => {
    const dim = mapKindToCapabilityDim(q.kind, q);
    const rank = dimRank.has(dim) ? dimRank.get(dim) : 99;
    let priority = (6 - rank) * 20;
    if (dim === targetDim) priority += 40;
    if (preferFpKinds && q.kind !== 'mcq') priority += 25;
    if (mistakeSet.has(q.id)) priority += 18;
    if (masteredSet.has(q.id)) priority -= 12;
    return { q, priority, origIdx };
  });

  scored.sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority;
    return a.origIdx - b.origIdx;
  });

  // Ensure topic diversity in the top `limit` slice
  const picked = [];
  const usedIds = new Set();
  const topicCount = new Map();

  for (const item of scored) {
    if (picked.length >= limit) break;
    if (usedIds.has(item.q.id)) continue;
    const tid = item.q.topicId || '__none__';
    const cur = topicCount.get(tid) || 0;
    if (cur >= 2 && scored.length > limit * 1.5) continue;
    usedIds.add(item.q.id);
    topicCount.set(tid, cur + 1);
    picked.push(item.q);
  }

  // Fill remaining slots if diversity filter left room
  if (picked.length < limit) {
    for (const item of scored) {
      if (picked.length >= limit) break;
      if (usedIds.has(item.q.id)) continue;
      usedIds.add(item.q.id);
      picked.push(item.q);
    }
  }

  return picked;
}

// ============================================================================
// Built-in 'mcq' Compatibility Plugin (Zero Regression for 192 AF + 160 QF MCQs)
// ============================================================================

function extractMcqIndex(response) {
  if (typeof response === 'number' && Number.isInteger(response)) return response;
  if (response && typeof response === 'object') {
    if (Number.isInteger(response.index)) return response.index;
    if (Number.isInteger(response.selectedIndex)) return response.selectedIndex;
    if (Number.isInteger(response.chosenIndex)) return response.chosenIndex;
  }
  const parsed = Number(response);
  return Number.isInteger(parsed) ? parsed : -1;
}

registerQuestionKind('mcq', {
  label: '经典单选',
  shortLabel: '单选',
  badge: 'MCQ',
  render(containerEl, q, state = {}, callbacks = {}) {
    const options = Array.isArray(q.options) ? q.options : [];
    const answered = Boolean(state.answered || state.locked);
    const chosenIdx = extractMcqIndex(state.response ?? state.selectedIndex ?? state.chosenIndex);
    const correctIdx = Number(q.answer ?? 0);

    containerEl.innerHTML = `
      <div class="fp-dojo-stage fp-mcq-list" role="radiogroup" aria-label="选择题选项">
        ${options
          .map((opt, idx) => {
            const letter = OPTION_LETTERS[idx] || String(idx + 1);
            let cls = 'fp-mcq-opt';
            if (answered) {
              if (idx === correctIdx) cls += ' is-correct';
              else if (idx === chosenIdx) cls += ' is-wrong';
            } else if (idx === chosenIdx) {
              cls += ' is-selected';
            }
            return `
              <button type="button" class="${cls}" data-mcq-idx="${idx}" ${answered ? 'disabled' : ''}>
                <span class="fp-mcq-letter">${letter}</span>
                <span class="fp-mcq-text">${renderRichText(opt)}</span>
              </button>
            `;
          })
          .join('')}
      </div>
    `;

    const handleClick = (e) => {
      if (answered) return;
      const btn = e.target?.closest?.('[data-mcq-idx]');
      if (!btn) return;
      const idx = Number(btn.getAttribute('data-mcq-idx'));
      if (!Number.isInteger(idx)) return;
      if (typeof callbacks?.onSelect === 'function') {
        callbacks.onSelect(idx);
      }
      if (typeof callbacks?.onSubmit === 'function') {
        callbacks.onSubmit(idx);
      }
    };

    containerEl.addEventListener('click', handleClick);
    return () => containerEl.removeEventListener('click', handleClick);
  },
  grade(q, response) {
    const chosenIdx = extractMcqIndex(response);
    const correctIdx = Number(q.answer ?? 0);
    const isCorrect = chosenIdx === correctIdx;
    const correctLetter = OPTION_LETTERS[correctIdx] || String(correctIdx + 1);
    const chosenLetter = chosenIdx >= 0 ? OPTION_LETTERS[chosenIdx] || String(chosenIdx + 1) : '未作答';
    return {
      isCorrect,
      score: isCorrect ? 1 : 0,
      grade: isCorrect ? 'gold' : 'fail',
      srsQuality: isCorrect ? 5 : 2,
      diagnostic: isCorrect
        ? `命中正确选项 ${correctLetter}`
        : `你选择了 ${chosenLetter}，正确选项为 ${correctLetter}`,
      details: { chosenIdx, correctIdx },
      capabilityDim: mapKindToCapabilityDim('mcq', q),
    };
  },
  getSummary(q, response, gradeRes) {
    const idx = extractMcqIndex(response);
    const letter = idx >= 0 ? OPTION_LETTERS[idx] || String(idx + 1) : '—';
    return `选项 ${letter}（${gradeRes?.isCorrect ? '正确' : '错误'}）`;
  },
});
