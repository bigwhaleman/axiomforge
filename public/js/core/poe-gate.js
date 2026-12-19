// Shared Dual-Site Core — Non-Destructive Lab POE Gate & Counterfactual Wrapper
// 100% isomorphic across AxiomForge and QuantaForge via SITE_CONFIG

import { SITE_CONFIG } from './site-config.js';
import { getLearningMode, onLearningModeChange } from './study-mode.js';
import { recordFpEvent, setLatestSimSnapshot } from './fp-telemetry.js';
import { renderLatex, renderMarkdownMath } from '../math-render.js';

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderRichInline(text) {
  const s = String(text ?? '').trim();
  if (!s) return '';
  try {
    if (s.includes('$') || s.includes('\\(') || s.includes('\\[')) {
      const html = renderMarkdownMath(s).trim();
      const unwrapped = html.replace(/^<p class="md-p">([\s\S]*)<\/p>$/, '$1');
      if (!unwrapped.includes('<p ')) return unwrapped;
      return html;
    }
  } catch {
    // fallback below
  }
  return escapeHtml(s);
}

function normalizePredictionSpec(protocol) {
  const raw = protocol?.prediction || protocol?.predictionGate || protocol?.predict || null;
  if (!raw || typeof raw !== 'object') return null;

  const rawType = String(raw.type || raw.kind || 'choice').toLowerCase();
  const type =
    rawType === 'scale_exp' || rawType === 'range'
      ? 'scale_exp'
      : rawType === 'magnitude'
        ? 'magnitude'
        : 'choice';

  const options = Array.isArray(raw.options)
    ? raw.options.map((opt, idx) => {
        if (typeof opt === 'string') {
          return { id: String(idx), label: opt, value: idx };
        }
        return {
          id: String(opt?.id ?? idx),
          label: String(opt?.label ?? opt?.text ?? `选项 ${idx + 1}`),
          value: opt?.value ?? opt?.id ?? idx,
        };
      })
    : [];

  return {
    prompt: String(raw.prompt || '在运行仿真前，先写下你的第一性原理直觉预测：'),
    type,
    options,
    correctId:
      raw.correctId !== undefined
        ? String(raw.correctId)
        : raw.answer !== undefined
          ? String(raw.answer)
          : options[0]?.id ?? '0',
    correctValue:
      raw.correctValue !== undefined
        ? Number(raw.correctValue)
        : raw.expected !== undefined
          ? Number(raw.expected)
          : raw.targetValue !== undefined
            ? Number(raw.targetValue)
            : Number(raw.answer ?? 0),
    tolerance: Number.isFinite(Number(raw.tolerance))
      ? Math.max(0.01, Number(raw.tolerance))
      : type === 'magnitude'
        ? 0.5
        : 0.35,
    min: Number.isFinite(Number(raw.min)) ? Number(raw.min) : type === 'magnitude' ? -12 : -3,
    max: Number.isFinite(Number(raw.max)) ? Number(raw.max) : type === 'magnitude' ? 12 : 3,
    step: Number.isFinite(Number(raw.step)) ? Number(raw.step) : 0.5,
    defaultValue: Number.isFinite(Number(raw.defaultValue)) ? Number(raw.defaultValue) : 0,
    unit: String(raw.unit || ''),
    symbol: String(raw.symbol || (type === 'magnitude' ? '10^k' : 'α')),
    revealFormula: String(raw.revealFormula || raw.formulaLatex || ''),
    explain: String(raw.explain || raw.revealExplanation || raw.calibrationExplain || raw.explanation || ''),
    afterSubmitPatch: raw.afterSubmitPatch || null,
  };
}

function normalizeToggles(protocol) {
  const list = protocol?.toggles || protocol?.axiomToggles || protocol?.counterfactuals || [];
  if (!Array.isArray(list)) return [];
  return list
    .filter((t) => t && typeof t === 'object')
    .map((t, idx) => ({
      id: String(t.id || `cf-${idx}`),
      label: String(t.label || `反事实开关 ${idx + 1}`),
      desc: String(t.desc || t.hint || ''),
      defaultOn: t.defaultOn === true,
      mode: t.mode === 'kernel-hook' ? 'kernel-hook' : t.mode === 'overlay' ? 'overlay' : 'preset-patch',
      onDisablePatch: t.onDisablePatch || t.patch || null,
      onEnablePatch: t.onEnablePatch || null,
      brokenBanner: String(t.brokenBanner || t.collapseNote || t.consequence || t.banner || ''),
      drawOverlay: typeof t.drawOverlay === 'function' ? t.drawOverlay : null,
    }));
}

/**
 * Pure deterministic evaluator for POE predictions ('choice' | 'scale_exp' | 'magnitude').
 */
export function evaluatePoePrediction(predSpec, userInput) {
  if (!predSpec) {
    return { hit: true, score: 1, errorRatio: 0, predictedLabel: '', expectedLabel: '' };
  }

  if (predSpec.type === 'choice') {
    const pickedId = String(userInput ?? '');
    const hit = pickedId === String(predSpec.correctId);
    const pickedOpt = predSpec.options.find((o) => o.id === pickedId);
    const correctOpt = predSpec.options.find((o) => o.id === String(predSpec.correctId));
    return {
      hit,
      score: hit ? 1 : 0,
      errorRatio: hit ? 0 : 1,
      predictedLabel: pickedOpt?.label || pickedId,
      expectedLabel: correctOpt?.label || String(predSpec.correctId),
    };
  }

  const val = Number(userInput);
  const target = Number(predSpec.correctValue);
  const tol = Math.max(0.05, Number(predSpec.tolerance) || 0.5);

  if (!Number.isFinite(val) || !Number.isFinite(target)) {
    return {
      hit: false,
      score: 0,
      errorRatio: 1,
      predictedLabel: String(userInput ?? ''),
      expectedLabel: String(predSpec.correctValue ?? ''),
    };
  }

  const absDiff = Math.abs(val - target);
  const hit = absDiff <= tol;
  const denom = Math.max(1, Math.abs(target), tol * 2);
  const errorRatio = Number(Math.min(2, absDiff / denom).toFixed(3));
  const score = hit
    ? Number(Math.max(0.75, 1 - (absDiff / (tol * 2)) * 0.25).toFixed(3))
    : Number(Math.max(0, Math.exp(-absDiff / (tol * 2.2)) * 0.65).toFixed(3));

  const fmt = (n) => (predSpec.type === 'magnitude' ? `10^(${n})${predSpec.unit ? ` ${predSpec.unit}` : ''}` : `${n}${predSpec.unit ? ` ${predSpec.unit}` : ''}`);
  return {
    hit,
    score,
    errorRatio,
    predictedLabel: fmt(val),
    expectedLabel: fmt(target),
  };
}

function readDomControls(rootEl) {
  const params = {};
  if (!rootEl || typeof rootEl.querySelectorAll !== 'function') return params;

  const inputs = rootEl.querySelectorAll('input[type="range"], input[type="number"], select');
  inputs.forEach((el, idx) => {
    const key =
      el.dataset?.k ||
      el.dataset?.c ||
      el.dataset?.input ||
      el.dataset?.param ||
      el.name ||
      el.id ||
      `ctrl_${idx}`;
    const num = Number(el.value);
    params[key] = Number.isFinite(num) && el.value !== '' ? num : el.value;
  });

  const activeBtns = rootEl.querySelectorAll('button.is-active, button.is-on');
  activeBtns.forEach((btn) => {
    for (const [k, v] of Object.entries(btn.dataset || {})) {
      params[`btn_${k}`] = v;
    }
  });

  return params;
}

function readDomMetricsText(rootEl) {
  if (!rootEl || typeof rootEl.querySelector !== 'function') return '';
  const m = rootEl.querySelector('.af-sb-metrics');
  if (!m) return '';
  return String(m.textContent || '').replace(/\s+/g, ' ').trim();
}

function findInputByKey(rootEl, key) {
  if (!rootEl) return null;
  const selectors = [
    `[data-k="${key}"]`,
    `[data-c="${key}"]`,
    `[data-input="${key}"]`,
    `[data-param="${key}"]`,
    `[name="${key}"]`,
    `#${key}`,
  ];
  for (const sel of selectors) {
    try {
      const el = rootEl.querySelector(sel);
      if (el) return el;
    } catch {
      // ignore invalid selector for non-CSS id strings
    }
  }
  return null;
}

function dispatchControlEvents(el) {
  try {
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  } catch {
    // ignore in minimal mock DOM
  }
}

/**
 * Non-destructively wraps any existing AxiomForge/QuantaForge lab with:
 * - Explore mode: 0-delay mount + collapsible top POE/counterfactual strip
 * - Train mode: frosted POE prediction gate (with skip escape hatch)
 * - Live residual / metrics mirror bar + declarative preset-patch & kernel-hook counterfactual toggles
 * - Telemetry & "Ask Socratic Coach with this error" button
 */
export function wrapLabWithPoe(containerEl, labId, mountFn, protocol = null, hooks = {}) {
  if (!containerEl || typeof mountFn !== 'function') return () => {};

  const predSpec = normalizePredictionSpec(protocol);
  const toggles = normalizeToggles(protocol);
  const topicId = String(protocol?.topicId || hooks?.topicId || '').trim();
  const pillarId = String(protocol?.pillarId || hooks?.pillarId || '').trim();

  // If no protocol at all, mount directly with 0 overhead
  if (
    !predSpec &&
    toggles.length === 0 &&
    !protocol?.metricsHint &&
    !protocol?.dimensionlessHint &&
    typeof protocol?.computeMetrics !== 'function'
  ) {
    const directDispose = mountFn(containerEl);
    return typeof directDispose === 'function' ? directDispose : () => {};
  }

  const cleanups = [];
  const cfFlags = {};
  const cfListeners = new Set();
  const savedControlSnapshots = new Map(); // toggleId -> { inputs: [{el, value}], prevActiveButtons: [btn] }

  for (const t of toggles) {
    cfFlags[t.id] = false;
  }

  let reportedMetrics = {};
  let poeState = {
    submitted: false,
    skipped: false,
    expandedInExplore: false,
    userValue: predSpec ? (predSpec.type === 'choice' ? null : predSpec.defaultValue) : null,
    evaluation: null,
  };

  // Wrapper DOM structure
  containerEl.innerHTML = '';
  const wrapEl = document.createElement('div');
  wrapEl.className = 'fp-lab-wrap';
  wrapEl.dataset.labId = String(labId || '');

  const topStripHost = document.createElement('div');
  topStripHost.className = 'fp-poe-top-slot';

  const labHost = document.createElement('div');
  labHost.className = 'fp-lab-host';

  const feedbackHost = document.createElement('div');
  feedbackHost.className = 'fp-poe-feedback-slot';

  const cfFallbackHost = document.createElement('div');
  cfFallbackHost.className = 'fp-cf-fallback-slot';

  wrapEl.appendChild(topStripHost);
  wrapEl.appendChild(labHost);
  wrapEl.appendChild(feedbackHost);
  wrapEl.appendChild(cfFallbackHost);
  containerEl.appendChild(wrapEl);

  const getActiveTogglesList = () =>
    toggles.filter((t) => cfFlags[t.id]).map((t) => t.label);

  const computeMergedMetrics = () => {
    const domParams = readDomControls(labHost);
    let computed = {};
    if (typeof protocol?.computeMetrics === 'function') {
      try {
        const res = protocol.computeMetrics(domParams, { cfFlags: { ...cfFlags }, reportedMetrics });
        if (res && typeof res === 'object') computed = res;
      } catch {
        // ignore protocol compute error
      }
    }
    return {
      params: domParams,
      domReadout: readDomMetricsText(labHost),
      ...computed,
      ...reportedMetrics,
    };
  };

  const buildSimSnapshot = () => {
    const merged = computeMergedMetrics();
    const observedText =
      merged.observed ??
      merged.summary ??
      (merged.domReadout ? merged.domReadout.slice(0, 180) : null);
    const snap = {
      labId: String(labId || ''),
      topicId,
      params: merged.params || {},
      metrics: merged,
      prediction: poeState.evaluation?.predictedLabel ?? poeState.userValue,
      observed: observedText,
      hit: poeState.evaluation ? poeState.evaluation.hit : null,
      errorRatio: poeState.evaluation ? poeState.evaluation.errorRatio : merged.errorRatio ?? null,
      togglesOff: getActiveTogglesList(),
      coachingSeed: protocol?.coachingSeed || '',
      ts: Date.now(),
    };
    setLatestSimSnapshot(snap);
    return snap;
  };

  const triggerAskCoach = () => {
    const snap = buildSimSnapshot();
    if (typeof hooks?.onAskCoach === 'function') {
      hooks.onAskCoach(snap);
    } else if (typeof window !== 'undefined' && typeof CustomEvent === 'function') {
      window.dispatchEvent(
        new CustomEvent(`${SITE_CONFIG.eventPrefix}:ask-coach`, {
          detail: { simSnapshot: snap, topicId, labId, forceSocratic: true },
        })
      );
    }
  };

  // Host API passed as optional 2nd arg to mountFn
  const hostApi = {
    labId: String(labId || ''),
    topicId,
    getLearningMode,
    getCfFlags() {
      return { ...cfFlags };
    },
    onCfChange(cb) {
      if (typeof cb !== 'function') return () => {};
      cfListeners.add(cb);
      return () => cfListeners.delete(cb);
    },
    reportMetrics(metricsObj) {
      if (metricsObj && typeof metricsObj === 'object') {
        reportedMetrics = { ...reportedMetrics, ...metricsObj };
        renderFeedbackBar();
        buildSimSnapshot();
      }
    },
    reportPhysics(metricsObj) {
      this.reportMetrics(metricsObj);
    },
    getOverlayCanvas() {
      const stage = labHost.querySelector('.af-sb-stage');
      if (!stage) return null;
      let ov = stage.querySelector('.af-sb-overlay-canvas');
      if (!ov && typeof document !== 'undefined') {
        ov = document.createElement('canvas');
        ov.className = 'af-sb-overlay-canvas';
        stage.appendChild(ov);
      }
      return ov;
    },
  };

  // Mount original lab immediately (0 delay for explore; preview behind frosted gate in train)
  const disposeLab = mountFn(labHost, hostApi);
  if (typeof disposeLab === 'function') {
    cleanups.push(disposeLab);
  }

  // Resolve counterfactual bar host (prefer lab-kit's cfBarEl slot if available)
  const labCfSlot = labHost.querySelector('.af-sb-cf-bar, [data-cf-slot]');
  const cfMountTarget = labCfSlot || cfFallbackHost;
  if (labCfSlot) {
    labCfSlot.hidden = toggles.length === 0;
  }

  // Apply / restore preset-patch cleanly (supports both object-form { clickSelector, setInputs }
  // and array-form [{ controlIndex, selector, key, value, click }])
  function applyPresetPatch(toggleId, patch) {
    if (!patch || typeof patch !== 'object') return;
    const allInputs = Array.from(labHost.querySelectorAll('input[type="range"], input[type="number"], select'));

    if (!savedControlSnapshots.has(toggleId)) {
      const snap = { inputs: [], prevActiveButtons: [] };
      const recordInput = (el) => {
        if (el && !snap.inputs.some((x) => x.el === el)) {
          snap.inputs.push({ el, value: el.value });
        }
      };
      const recordButtonParent = (targetBtn) => {
        const parent = targetBtn?.parentElement;
        if (parent) {
          const prevActive = parent.querySelector('button.is-active, button.is-on');
          if (prevActive && prevActive !== targetBtn && !snap.prevActiveButtons.includes(prevActive)) {
            snap.prevActiveButtons.push(prevActive);
          }
        }
      };

      if (Array.isArray(patch)) {
        for (const item of patch) {
          if (!item || typeof item !== 'object') continue;
          if (item.selector) {
            const el = labHost.querySelector(item.selector);
            if (el?.tagName === 'BUTTON' || item.click) recordButtonParent(el);
            else recordInput(el);
          } else if (item.key) {
            recordInput(findInputByKey(labHost, item.key));
          } else if (Number.isInteger(item.controlIndex) && allInputs[item.controlIndex]) {
            recordInput(allInputs[item.controlIndex]);
          }
        }
      } else {
        const inputsMap = patch.setInputs || patch.inputs || {};
        for (const key of Object.keys(inputsMap)) {
          recordInput(findInputByKey(labHost, key));
        }
        if (patch.clickSelector) {
          recordButtonParent(labHost.querySelector(patch.clickSelector));
        }
      }
      savedControlSnapshots.set(toggleId, snap);
    }

    if (Array.isArray(patch)) {
      for (const item of patch) {
        if (!item || typeof item !== 'object') continue;
        let el = null;
        if (item.selector) el = labHost.querySelector(item.selector);
        else if (item.key) el = findInputByKey(labHost, item.key);
        else if (Number.isInteger(item.controlIndex)) el = allInputs[item.controlIndex] || null;

        if (!el) continue;
        if (el.tagName === 'BUTTON' || item.click) {
          if (typeof el.click === 'function') el.click();
        } else if (item.value !== undefined) {
          const min = el.min !== '' && Number.isFinite(Number(el.min)) ? Number(el.min) : -Infinity;
          const max = el.max !== '' && Number.isFinite(Number(el.max)) ? Number(el.max) : Infinity;
          const num = Number(item.value);
          el.value = Number.isFinite(num) ? String(Math.min(max, Math.max(min, num))) : String(item.value);
          dispatchControlEvents(el);
        }
      }
      return;
    }

    if (patch.clickSelector) {
      const btn = labHost.querySelector(patch.clickSelector);
      if (btn && typeof btn.click === 'function') {
        btn.click();
      }
    }
    const inputsMap = patch.setInputs || patch.inputs || {};
    for (const [key, val] of Object.entries(inputsMap)) {
      const el = findInputByKey(labHost, key);
      if (el) {
        el.value = String(val);
        dispatchControlEvents(el);
      }
    }
  }

  function restorePresetPatch(toggle) {
    const snap = savedControlSnapshots.get(toggle.id);
    if (toggle.onEnablePatch) {
      if (toggle.onEnablePatch.clickSelector) {
        const btn = labHost.querySelector(toggle.onEnablePatch.clickSelector);
        if (btn && typeof btn.click === 'function') btn.click();
      }
      const inputsMap = toggle.onEnablePatch.setInputs || toggle.onEnablePatch.inputs || {};
      for (const [key, val] of Object.entries(inputsMap)) {
        const el = findInputByKey(labHost, key);
        if (el) {
          el.value = String(val);
          dispatchControlEvents(el);
        }
      }
    } else if (snap) {
      for (const btn of snap.prevActiveButtons) {
        if (btn && typeof btn.click === 'function') btn.click();
      }
    }

    if (snap) {
      for (const item of snap.inputs) {
        if (item.el) {
          item.el.value = String(item.value);
          dispatchControlEvents(item.el);
        }
      }
      savedControlSnapshots.delete(toggle.id);
    }
  }

  function redrawOverlays() {
    const ov = labHost.querySelector('.af-sb-overlay-canvas');
    const hasOverlayDraw = toggles.some((t) => cfFlags[t.id] && typeof t.drawOverlay === 'function');
    if (!hasOverlayDraw) {
      if (ov) {
        const ctx = ov.getContext?.('2d');
        if (ctx) ctx.clearRect(0, 0, ov.width, ov.height);
      }
      return;
    }
    const canvas = hostApi.getOverlayCanvas();
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect?.() || { width: 520, height: 280 };
    const w = Math.max(240, Math.round(rect.width || 520));
    const h = Math.max(160, Math.round(rect.height || 280));
    const dpr = Math.min(2.5, (typeof window !== 'undefined' ? window.devicePixelRatio : 1) || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const merged = computeMergedMetrics();
    for (const t of toggles) {
      if (cfFlags[t.id] && typeof t.drawOverlay === 'function') {
        try {
          t.drawOverlay(ctx, w, h, { params: merged.params, cfFlags: { ...cfFlags } });
        } catch {
          // isolate overlay draw errors
        }
      }
    }
  }

  function toggleCounterfactual(toggleId) {
    const t = toggles.find((item) => item.id === toggleId);
    if (!t) return;
    const nextActive = !cfFlags[toggleId];
    cfFlags[toggleId] = nextActive;

    if (t.mode === 'preset-patch') {
      if (nextActive) {
        applyPresetPatch(t.id, t.onDisablePatch);
      } else {
        restorePresetPatch(t);
      }
    }

    for (const cb of cfListeners) {
      try {
        cb({ ...cfFlags }, toggleId, nextActive);
      } catch {
        // isolate lab listener errors
      }
    }

    redrawOverlays();
    renderCfBar();
    renderFeedbackBar();

    const snap = buildSimSnapshot();
    if (nextActive) {
      recordFpEvent({
        domain: 'counterfactual',
        subtype: 'axiom_toggle',
        capabilityDim: 'counterfactual',
        topicId,
        pillarId,
        labId,
        score: 0.85,
        meta: { toggleId: t.id, label: t.label, mode: t.mode },
      });
    }
    if (typeof hooks?.onCounterfactualToggle === 'function') {
      hooks.onCounterfactualToggle({ toggle: t, active: nextActive, cfFlags: { ...cfFlags }, snapshot: snap });
    }
  }

  // Render prediction form inner HTML
  function buildPredictionFormHtml(compact = false) {
    if (!predSpec) return '';
    let inputHtml = '';
    if (predSpec.type === 'choice') {
      inputHtml = `
        <div class="fp-poe-options">
          ${predSpec.options
            .map(
              (opt) => `
              <button type="button" class="fp-poe-opt${poeState.userValue === opt.id ? ' is-selected' : ''}" data-poe-choice="${escapeHtml(opt.id)}">
                ${renderRichInline(opt.label)}
              </button>
            `
            )
            .join('')}
        </div>
      `;
    } else {
      const curVal = poeState.userValue ?? predSpec.defaultValue;
      const displayVal = predSpec.type === 'magnitude' ? `10^(${curVal})` : `${curVal}`;
      inputHtml = `
        <div class="fp-poe-input-row">
          <span class="fp-poe-sym">${escapeHtml(predSpec.symbol)}</span>
          <input type="range" class="fp-poe-range" data-poe-range min="${predSpec.min}" max="${predSpec.max}" step="${predSpec.step}" value="${curVal}" />
          <strong class="fp-poe-range-val tabular-nums" data-poe-range-val>${escapeHtml(displayVal)}${predSpec.unit ? ` ${escapeHtml(predSpec.unit)}` : ''}</strong>
        </div>
      `;
    }

    const canSubmit = predSpec.type !== 'choice' || poeState.userValue !== null;
    return `
      <div class="fp-poe-card${compact ? ' fp-poe-card--inline' : ''}">
        <div class="fp-poe-badge-row">
          <span class="fp-poe-tag">🔮 POE 先验押注</span>
          <span class="fp-poe-subtag">先预测 · 再验证 · 对照误差</span>
        </div>
        <div class="fp-poe-prompt">${renderRichInline(predSpec.prompt)}</div>
        ${inputHtml}
        <div class="fp-poe-actions">
          <button type="button" class="fp-poe-submit" data-poe-submit ${canSubmit ? '' : 'disabled'}>锁定预测并揭示仿真</button>
          <button type="button" class="fp-poe-skip" data-poe-skip>本次跳过（不计分）</button>
        </div>
      </div>
    `;
  }

  function submitPrediction() {
    if (!predSpec) return;
    if (predSpec.type === 'choice' && poeState.userValue === null) return;
    const evaluation = evaluatePoePrediction(predSpec, poeState.userValue);
    poeState.submitted = true;
    poeState.skipped = false;
    poeState.evaluation = evaluation;

    if (predSpec.afterSubmitPatch) {
      applyPresetPatch('__poe_after_submit__', predSpec.afterSubmitPatch);
    }

    const snap = buildSimSnapshot();
    recordFpEvent({
      domain: 'poe_sim',
      subtype: 'prediction',
      capabilityDim: 'prediction',
      topicId,
      pillarId,
      labId,
      score: evaluation.score,
      errorMag: evaluation.errorRatio,
      meta: {
        hit: evaluation.hit,
        predicted: evaluation.predictedLabel,
        expected: evaluation.expectedLabel,
      },
    });

    if (typeof hooks?.onPoeSubmit === 'function') {
      hooks.onPoeSubmit({ evaluation, snapshot: snap });
    }

    syncPoeUi();
  }

  function skipPrediction() {
    poeState.skipped = true;
    poeState.expandedInExplore = false;
    syncPoeUi();
  }

  function bindPoeFormEvents(root) {
    if (!root) return;
    root.querySelectorAll('[data-poe-choice]').forEach((btn) => {
      btn.addEventListener('click', () => {
        poeState.userValue = btn.getAttribute('data-poe-choice');
        root.querySelectorAll('[data-poe-choice]').forEach((b) =>
          b.classList.toggle('is-selected', b === btn)
        );
        const submitBtn = root.querySelector('[data-poe-submit]');
        if (submitBtn) submitBtn.disabled = false;
      });
    });

    const rangeEl = root.querySelector('[data-poe-range]');
    const valEl = root.querySelector('[data-poe-range-val]');
    if (rangeEl) {
      rangeEl.addEventListener('input', () => {
        const v = Number(rangeEl.value);
        poeState.userValue = v;
        if (valEl) {
          const disp = predSpec.type === 'magnitude' ? `10^(${v})` : `${v}`;
          valEl.textContent = `${disp}${predSpec.unit ? ` ${predSpec.unit}` : ''}`;
        }
      });
    }

    const submitBtn = root.querySelector('[data-poe-submit]');
    if (submitBtn) submitBtn.addEventListener('click', submitPrediction);

    const skipBtn = root.querySelector('[data-poe-skip]');
    if (skipBtn) skipBtn.addEventListener('click', skipPrediction);
  }

  // Manage train-mode frosted overlay over .af-sb-stage (or labHost)
  let overlayEl = null;

  function removeOverlay() {
    if (overlayEl && overlayEl.parentNode) {
      overlayEl.parentNode.removeChild(overlayEl);
    }
    overlayEl = null;
  }

  function renderTrainOverlay() {
    removeOverlay();
    if (!predSpec || poeState.submitted || poeState.skipped) return;

    const stage = labHost.querySelector('.af-sb-stage') || labHost;
    if (stage === labHost) {
      labHost.style.position = 'relative';
    }
    overlayEl = document.createElement('div');
    overlayEl.className = 'fp-poe-overlay';
    overlayEl.innerHTML = buildPredictionFormHtml(false);
    bindPoeFormEvents(overlayEl);
    stage.appendChild(overlayEl);
  }

  function renderExploreStrip() {
    const mode = getLearningMode();
    if (mode === 'train') {
      topStripHost.innerHTML = '';
      return;
    }

    const cfCount = toggles.length;
    const activeCf = toggles.filter((t) => cfFlags[t.id]).length;
    const statusLabel = poeState.submitted
      ? poeState.evaluation?.hit
        ? '✅ 猜想命中'
        : '📊 已校准误差'
      : predSpec
        ? '🔮 先验猜想'
        : '⚡ 反事实开关';

    topStripHost.innerHTML = `
      <div class="fp-poe-strip">
        <button type="button" class="fp-poe-strip-toggle" data-strip-toggle aria-expanded="${poeState.expandedInExplore ? 'true' : 'false'}">
          <span>${statusLabel}${cfCount > 0 ? ` · 反事实开关 (${activeCf}/${cfCount})` : ''}</span>
          <span class="fp-poe-strip-caret">${poeState.expandedInExplore ? '收起 ▲' : '展开自测 ▼'}</span>
        </button>
        <button type="button" class="fp-poe-ask-mini" data-ask-coach title="带当前仿真参数与误差进入苏格拉底教练">🧠 问教练</button>
      </div>
      ${poeState.expandedInExplore && predSpec && !poeState.submitted ? `<div class="fp-poe-inline-drawer">${buildPredictionFormHtml(true)}</div>` : ''}
    `;

    const toggleBtn = topStripHost.querySelector('[data-strip-toggle]');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        poeState.expandedInExplore = !poeState.expandedInExplore;
        renderExploreStrip();
      });
    }

    const askBtn = topStripHost.querySelector('[data-ask-coach]');
    if (askBtn) {
      askBtn.addEventListener('click', triggerAskCoach);
    }

    const drawer = topStripHost.querySelector('.fp-poe-inline-drawer');
    if (drawer) {
      bindPoeFormEvents(drawer);
    }
  }

  function renderFeedbackBar() {
    const merged = computeMergedMetrics();
    const showPoeResult = Boolean(poeState.submitted && poeState.evaluation);
    const hasMetricsHint = Boolean(
      protocol?.metricsHint ||
      protocol?.dimensionlessHint ||
      typeof protocol?.computeMetrics === 'function' ||
      Object.keys(reportedMetrics).length > 0
    );

    if (!showPoeResult && !hasMetricsHint) {
      feedbackHost.innerHTML = '';
      return;
    }

    const parts = [];

    if (showPoeResult) {
      const ev = poeState.evaluation;
      const tone = ev.hit ? 'is-hit' : 'is-miss';
      parts.push(`
        <div class="fp-poe-feedback ${tone}">
          <div class="fp-poe-fb-head">
            <strong>${ev.hit ? '🎯 预测命中' : '🧭 预测偏差 — 绝佳的直觉校准契机'}</strong>
            <span class="fp-poe-fb-meta">你的押注：${renderRichInline(ev.predictedLabel)} ｜ 理论基准：${renderRichInline(ev.expectedLabel)}</span>
          </div>
          ${predSpec?.explain ? `<div class="fp-poe-fb-explain">${renderRichInline(predSpec.explain)}</div>` : ''}
          ${predSpec?.revealFormula ? `<div class="fp-poe-fb-formula">${renderLatex(predSpec.revealFormula, false)}</div>` : ''}
          <div class="fp-poe-fb-actions">
            <button type="button" class="fp-poe-ask-btn" data-fb-ask-coach>🧠 带本次误差问苏格拉底教练</button>
            <button type="button" class="fp-poe-retry-btn" data-fb-retry>重新押注</button>
          </div>
        </div>
      `);
    }

    // Live dimensionless / residual telemetry pill bar
    const metricPills = [];
    if (typeof merged.dimensionless === 'string' && merged.dimensionless) {
      metricPills.push(`<span class="fp-metric-pill">无量纲数：<strong>${renderRichInline(merged.dimensionless)}</strong></span>`);
    } else if (typeof protocol?.dimensionlessHint === 'string' && protocol.dimensionlessHint) {
      metricPills.push(`<span class="fp-metric-pill">主导标度：<strong>${renderRichInline(protocol.dimensionlessHint)}</strong></span>`);
    }
    if (Number.isFinite(Number(merged.residualPct))) {
      metricPills.push(`<span class="fp-metric-pill">解析极限残差：<strong>${Number(merged.residualPct).toFixed(1)}%</strong></span>`);
    }
    if (typeof protocol?.metricsHint === 'string' && protocol.metricsHint) {
      metricPills.push(`<span class="fp-metric-hint">${renderRichInline(protocol.metricsHint)}</span>`);
    } else if (Array.isArray(protocol?.metricsHint) && protocol.metricsHint.length) {
      for (const h of protocol.metricsHint) {
        metricPills.push(`<span class="fp-metric-pill">${renderRichInline(h)}</span>`);
      }
    }

    if (metricPills.length > 0) {
      parts.push(`
        <div class="fp-poe-metrics-bar">
          ${metricPills.join('')}
          ${!showPoeResult ? `<button type="button" class="fp-poe-ask-mini" data-fb-ask-coach>🧠 带误差问教练</button>` : ''}
        </div>
      `);
    }

    feedbackHost.innerHTML = parts.join('');

    feedbackHost.querySelectorAll('[data-fb-ask-coach]').forEach((btn) => {
      btn.addEventListener('click', triggerAskCoach);
    });
    const retryBtn = feedbackHost.querySelector('[data-fb-retry]');
    if (retryBtn) {
      retryBtn.addEventListener('click', () => {
        poeState.submitted = false;
        poeState.skipped = false;
        poeState.evaluation = null;
        poeState.expandedInExplore = true;
        syncPoeUi();
      });
    }
  }

  function renderCfBar() {
    if (toggles.length === 0) {
      cfMountTarget.innerHTML = '';
      if (labCfSlot) labCfSlot.hidden = true;
      return;
    }
    if (labCfSlot) labCfSlot.hidden = false;

    const activeBanners = toggles
      .filter((t) => cfFlags[t.id] && t.brokenBanner)
      .map((t) => `<div class="fp-cf-banner">⚠️ <strong>${renderRichInline(t.label)}</strong>：${renderRichInline(t.brokenBanner)}</div>`)
      .join('');

    cfMountTarget.innerHTML = `
      <div class="fp-cf-bar-inner">
        <div class="fp-cf-row">
          <span class="fp-cf-title">⚡ 反事实开关</span>
          <div class="fp-cf-chips">
            ${toggles
              .map((t) => {
                const active = Boolean(cfFlags[t.id]);
                return `
                  <button type="button" class="fp-cf-chip${active ? ' is-active' : ''}" data-cf-id="${escapeHtml(t.id)}" aria-pressed="${active ? 'true' : 'false'}" title="${escapeHtml(t.desc || t.label)}">
                    <span class="fp-cf-dot" aria-hidden="true"></span>
                    <span>${renderRichInline(t.label)}</span>
                  </button>
                `;
              })
              .join('')}
          </div>
          <button type="button" class="fp-poe-ask-mini fp-cf-ask" data-cf-ask-coach title="带当前反事实状态问苏格拉底教练">🧠 问教练</button>
        </div>
        ${activeBanners}
      </div>
    `;

    cfMountTarget.querySelectorAll('[data-cf-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        toggleCounterfactual(btn.getAttribute('data-cf-id'));
      });
    });
    const askBtn = cfMountTarget.querySelector('[data-cf-ask-coach]');
    if (askBtn) {
      askBtn.addEventListener('click', triggerAskCoach);
    }
  }

  function syncPoeUi() {
    const mode = getLearningMode();
    wrapEl.dataset.learningMode = mode;
    if (mode === 'train') {
      renderExploreStrip();
      renderTrainOverlay();
    } else {
      removeOverlay();
      renderExploreStrip();
    }
    renderFeedbackBar();
    renderCfBar();
  }

  // Listen to live lab control changes to refresh metrics mirror & overlay
  const onDomInput = () => {
    renderFeedbackBar();
    redrawOverlays();
  };
  labHost.addEventListener('input', onDomInput, true);
  labHost.addEventListener('change', onDomInput, true);
  cleanups.push(() => {
    labHost.removeEventListener('input', onDomInput, true);
    labHost.removeEventListener('change', onDomInput, true);
  });

  // React to global learning mode toggle in real time
  const unsubMode = onLearningModeChange(() => syncPoeUi());
  cleanups.push(unsubMode);

  syncPoeUi();

  return () => {
    removeOverlay();
    // Restore any active preset-patch toggles before teardown
    for (const t of toggles) {
      if (cfFlags[t.id] && t.mode === 'preset-patch') {
        try {
          restorePresetPatch(t);
        } catch {
          // ignore
        }
      }
    }
    cfListeners.clear();
    for (const fn of cleanups) {
      try {
        fn();
      } catch {
        // ignore cleanup error
      }
    }
  };
}
