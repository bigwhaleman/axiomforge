// Shared Dual-Site Core — Global Learning Mode ('explore' | 'train')
// 100% isomorphic across AxiomForge and QuantaForge via SITE_CONFIG

import { SITE_CONFIG } from './site-config.js';

export const LEARNING_MODE_STORAGE_KEY = `${SITE_CONFIG.storagePrefix}_learning_mode_v1`;
const LEGACY_STORAGE_KEY = `${SITE_CONFIG.storagePrefix}_study_mode_v1`;
export const LEARNING_MODE_EVENT = `${SITE_CONFIG.eventPrefix}:learningmodechange`;

const listeners = new Set();

export function normalizeLearningMode(raw) {
  const s = String(raw ?? '').trim().toLowerCase();
  if (s === 'train' || s === 'training' || s === 'dojo') {
    return 'train';
  }
  return 'explore';
}

function readPersistedMode() {
  try {
    if (typeof localStorage === 'undefined') return 'explore';
    const saved = localStorage.getItem(LEARNING_MODE_STORAGE_KEY)
      ?? localStorage.getItem(LEGACY_STORAGE_KEY);
    return normalizeLearningMode(saved);
  } catch {
    return 'explore';
  }
}

function syncDomDataset(mode) {
  try {
    if (typeof document !== 'undefined' && document.documentElement) {
      document.documentElement.dataset.learningMode = mode;
    }
  } catch {
    // ignore in non-DOM environments
  }
}

let currentMode = readPersistedMode();
syncDomDataset(currentMode);

export function getLearningMode() {
  return currentMode;
}

export function setLearningMode(mode, opts = {}) {
  const next = normalizeLearningMode(mode);
  const prev = currentMode;
  const { persist = true, silent = false, source = 'api' } = opts || {};

  currentMode = next;
  syncDomDataset(next);

  if (persist) {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(LEARNING_MODE_STORAGE_KEY, next);
      }
    } catch {
      // ignore quota/private-mode errors
    }
  }

  if (!silent && next !== prev) {
    const detail = { mode: next, prevMode: prev, source };
    for (const fn of listeners) {
      try {
        fn(next, detail);
      } catch {
        // isolate subscriber errors
      }
    }
    try {
      if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
        window.dispatchEvent(new CustomEvent(LEARNING_MODE_EVENT, { detail }));
      }
    } catch {
      // ignore in headless env
    }
  }

  return currentMode;
}

export function toggleLearningMode(opts = {}) {
  return setLearningMode(currentMode === 'train' ? 'explore' : 'train', {
    source: 'toggle',
    ...opts,
  });
}

export function onLearningModeChange(fn) {
  if (typeof fn !== 'function') return () => {};
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

/**
 * Mounts the compact 56px-topbar-safe dual-mode capsule switch (`🔭 探索` | `⚔️ 训练`).
 * Returns a dispose function.
 */
export function mountStudyModeToggle(hostEl) {
  if (!hostEl || typeof document === 'undefined') return () => {};

  const wrap = document.createElement('div');
  wrap.className = 'fp-mode-pill';
  wrap.setAttribute('role', 'group');
  wrap.setAttribute('aria-label', '学习模式切换：探索模式或第一性原理训练模式');

  wrap.innerHTML = `
    <button type="button" class="fp-mode-btn" data-mode="explore" aria-pressed="false" title="探索模式：0 延迟直觉速览与自由实验">
      <span class="fp-mode-ico" aria-hidden="true">🔭</span>
      <span class="fp-mode-lbl">探索</span>
    </button>
    <button type="button" class="fp-mode-btn" data-mode="train" aria-pressed="false" title="训练模式：POE 先验押注、折叠自检与苏格拉底防剧透">
      <span class="fp-mode-ico" aria-hidden="true">⚔️</span>
      <span class="fp-mode-lbl">训练</span>
    </button>
  `;

  const btns = Array.from(wrap.querySelectorAll('.fp-mode-btn'));

  const syncButtons = (mode) => {
    wrap.dataset.mode = mode;
    for (const btn of btns) {
      const active = btn.dataset.mode === mode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    }
  };

  const handleClick = (e) => {
    const btn = e.target?.closest?.('.fp-mode-btn');
    if (!btn) return;
    const targetMode = btn.dataset.mode;
    if (targetMode) {
      setLearningMode(targetMode, { source: 'topbar-pill' });
    }
  };

  wrap.addEventListener('click', handleClick);
  syncButtons(getLearningMode());

  hostEl.innerHTML = '';
  hostEl.appendChild(wrap);

  const unsub = onLearningModeChange((mode) => syncButtons(mode));

  return () => {
    unsub();
    wrap.removeEventListener('click', handleClick);
    if (wrap.parentNode === hostEl) {
      hostEl.removeChild(wrap);
    }
  };
}
