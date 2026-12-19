// 数理经纬 · AxiomForge V4.0 — 主控应用入口 (全站路由 / 双态学习模式 / 6 维能力雷达 / 主题切换 / 双滑出抽屉 / 实时 KPI / SSO+AI 与跨页联动)
import { PILLARS, TOPICS } from './data/curriculum-data.js';
import { renderLatex } from './math-render.js';
import {
  handleSsoCallback,
  startSsoLogin,
  logoutSso,
  getCustomAiConfig,
  saveCustomAiConfig,
  clearCustomAiConfig,
  getAiChannelState,
  getPlatformModelCatalog,
  getPlatformModelCatalogMeta,
  fetchPlatformModelCatalog,
  getAiModelPrefs,
  saveAiModelPrefs,
  fetchCustomApiModels,
  probeBackendHealth,
  buildCongjianUrl,
  trackEvent,
} from './sso-ai.js';
import { store } from './store.js';
import { mountHeroSandbox } from './sandbox.js';
import { radioPlayer } from './core/radio-player.js';
import { initCurriculumView } from './view-curriculum.js';
import { initHistoryView, initCasesView } from './view-history-cases.js';
import { initDojoView } from './view-dojo.js';
import { initResearchView } from './view-research.js';
import { SITE_CONFIG } from './core/site-config.js';
import { mountStudyModeToggle, getLearningMode } from './core/study-mode.js';
import {
  getRadarSummary,
  fetchCloudRadar,
  renderRadarSvg,
  onFpEventRecorded,
} from './core/fp-telemetry.js';

const THEME_KEY = 'axiomforge_theme_v1';
const VALID_VIEWS = ['lobby', 'curriculum', 'history', 'cases', 'dojo', 'research'];

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const pillarMap = new Map(PILLARS.map((p) => [p.id, p]));

const appState = {
  activeView: 'lobby',
  openDrawer: null, // 'formulas' | 'account' | null
  formulaQuery: '',
  backendHealth: { ok: false, checked: false, version: '', stats: null },
  cloudRadar: null,
  heroSandboxCleanup: null,
  studyModeCleanup: null,
  views: {},
};

// ==================== GLOBAL TOAST ====================

function toast(msg, type = 'info') {
  const host = document.getElementById('toast-container');
  if (!host || !msg) return;
  const el = document.createElement('div');
  const normType = type === 'warning' ? 'warn' : type;
  el.className = `af-toast ${normType}`;
  const icon =
    normType === 'success' ? '✓' : normType === 'error' ? '✕' : normType === 'warn' ? '⚠' : 'ℹ';
  el.innerHTML = `<span aria-hidden="true">${icon}</span><span>${escapeHtml(msg)}</span>`;
  el.addEventListener('click', () => el.remove());
  host.appendChild(el);
  setTimeout(() => {
    if (el.parentNode) el.remove();
  }, 3600);
}

// ==================== DUAL THEME SWITCHING ====================

function applyTheme(nextTheme, { persist = true, notifyCanvas = true } = {}) {
  const theme = nextTheme === 'dark' ? 'dark' : 'light';
  document.documentElement.dataset.theme = theme;
  if (persist) {
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }
  const btn = document.getElementById('btn-theme-toggle');
  if (btn) {
    btn.title = theme === 'dark' ? '切换至浅色 · 暖纸编辑部主题' : '切换至深色 · 黑曜石工艺主题';
    btn.setAttribute('aria-pressed', String(theme === 'dark'));
  }
  if (notifyCanvas) {
    window.dispatchEvent(new CustomEvent('axiomforge:themechange', { detail: { theme } }));
  }
}

function initThemeController() {
  const current = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
  applyTheme(current, { persist: false, notifyCanvas: false });

  const btn = document.getElementById('btn-theme-toggle');
  if (btn) {
    btn.addEventListener('click', () => {
      const cur = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
      const next = cur === 'dark' ? 'light' : 'dark';
      applyTheme(next, { persist: true, notifyCanvas: true });
      trackEvent('theme_toggle', 'topbar', next);
    });
  }
}

// ==================== GLOBAL KPI & TOPBAR INDICATORS ====================

function refreshGlobalIndicators() {
  const st = store.getState() || {};
  const masteredMap = st.masteredTopics || {};
  const masteredCount = Object.values(masteredMap).filter((v) => v?.level === 'mastered').length;
  const mistakes = typeof store.getMistakes === 'function' ? store.getMistakes() : [];
  const notes = Array.isArray(st.notes) ? st.notes : [];
  const dueInfo = typeof store.getDueReviews === 'function' ? store.getDueReviews() : { dueCount: 0 };
  const dueCount = Number(dueInfo?.dueCount ?? (Array.isArray(dueInfo?.dueTopics) ? dueInfo.dueTopics.length : 0));

  // Lobby 4-column KPI numbers
  const elMastered = document.getElementById('kpi-mastered-topics');
  if (elMastered) elMastered.textContent = String(masteredCount);

  const elMistakes = document.getElementById('kpi-mistakes-count');
  if (elMistakes) elMistakes.textContent = String(mistakes.length);

  const elNotes = document.getElementById('kpi-notes-count');
  if (elNotes) elNotes.textContent = String(notes.length);

  const elDue = document.getElementById('kpi-due-count');
  if (elDue) elDue.textContent = String(dueCount);

  // Topbar Dojo mistake badge
  const badgeEl = document.getElementById('nav-dojo-badge');
  if (badgeEl) {
    badgeEl.textContent = String(mistakes.length);
    badgeEl.hidden = mistakes.length === 0;
  }

  // Topbar AI readiness dot & account button label
  const ch = getAiChannelState();
  const aiDot = document.getElementById('nav-ai-dot');
  if (aiDot) {
    aiDot.classList.toggle('ready', Boolean(ch.ready));
    aiDot.dataset.ready = String(Boolean(ch.ready));
    aiDot.title = ch.label || 'AI 通道状态';
  }

  const accLabel = document.getElementById('account-btn-label');
  if (accLabel) {
    if (ch.channel === 'sso') {
      accLabel.textContent = ch.auth?.displayName || '从简已登录';
    } else if (ch.channel === 'custom') {
      accLabel.textContent = '兼容接口';
    } else {
      accLabel.textContent = '账号 / 模型';
    }
  }

  if (appState.openDrawer === 'formulas') {
    renderFormulasDrawer();
  }
  renderLobbyRadar();
}

// ==================== 6-DIM FIRST-PRINCIPLES CAPABILITY RADAR ====================

function getMergedRadar() {
  const srsMetrics = typeof store.getSrsRetentionMetrics === 'function' ? store.getSrsRetentionMetrics() : null;
  const local = getRadarSummary(srsMetrics);
  const cloud = appState.cloudRadar;
  if (cloud && Number(cloud.sampleCount || 0) > Number(local.sampleCount || 0)) {
    return {
      ...local,
      ...cloud,
      dims: Array.isArray(cloud.dims) && cloud.dims.length === 6 ? cloud.dims : local.dims,
      scores: cloud.scores || local.scores,
    };
  }
  return local;
}

function renderLobbyRadar() {
  const host = document.getElementById('lobby-radar-host');
  if (!host) return;
  const radar = getMergedRadar();
  const dims = Array.isArray(radar.dims) ? radar.dims : [];
  const weakest = dims.find((d) => d.id === radar.weakestDim) || dims[0] || SITE_CONFIG.radarDims[0];
  const hasSamples = Number(radar.sampleCount || 0) > 0;
  const mode = getLearningMode();

  host.innerHTML = `
    <div class="fp-radar-card">
      <div class="fp-card-head">
        <div>
          <span class="af-wb-label">FIRST-PRINCIPLES CAPABILITY RADAR · V4.0</span>
          <h2 class="fp-card-title" style="margin-top:3px;font-size:16px;">六维第一性原理能力雷达</h2>
        </div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <span class="fp-tier-badge">${mode === 'train' ? '⚔️ 训练模式激活' : '🔭 探索模式'}</span>
          <span class="af-badge af-badge-mono tabular-nums">样本 ${Number(radar.sampleCount || 0)}</span>
          <span class="af-badge af-badge-accent af-badge-mono tabular-nums">均分 ${hasSamples ? Number(radar.overall || 0) : '--'}</span>
        </div>
      </div>

      <div class="fp-radar-layout">
        <div class="fp-radar-svg-wrap">
          ${renderRadarSvg(radar, { size: 248 })}
        </div>

        <div style="display:flex;flex-direction:column;gap:10px;min-width:0;">
          <div class="fp-radar-legend">
            ${dims
              .map((d) => {
                const isWeak = hasSamples && d.id === radar.weakestDim;
                return `
                  <div class="fp-radar-dim-item${isWeak ? ' is-weak' : ''}">
                    <div class="fp-radar-dim-top">
                      <span>${escapeHtml(d.label || d.shortLabel)}</span>
                      <span class="fp-radar-dim-score">${hasSamples ? `${d.score}` : '--'}</span>
                    </div>
                    <div class="fp-radar-dim-desc">${escapeHtml(d.desc || '')}</div>
                  </div>
                `;
              })
              .join('')}
          </div>

          <div class="fp-radar-weak-cta">
            <div style="min-width:0;flex:1;">
              <strong style="color:var(--af-ink);">
                ${
                  hasSamples
                    ? `最弱维度诊断：${escapeHtml(weakest?.label || '反例与抓虫力')}（${weakest?.score ?? 0} 分）`
                    : '尚未采样：完成任意 POE 仿真押注、公理删减或伪证明抓虫即可实时点亮 6 维雷达'
                }
              </strong>
              <div style="font-size:11.5px;color:var(--af-ink-2);margin-top:2px;">
                ${escapeHtml(weakest?.desc || '系统将优先编排最薄弱维度的第一性原理专项训练队列。')}
              </div>
            </div>
            <button type="button" class="af-btn af-btn-primary af-btn-sm" data-action="targeted-dojo" data-target-dim="${escapeHtml(weakest?.id || 'falsification')}">
              🎯 一键靶向训练
            </button>
          </div>
        </div>
      </div>
    </div>
  `;
}

// ==================== DRAWER 1: FORMULAS & PROGRESS ====================

function renderFormulasDrawer() {
  const summaryHost = document.getElementById('drawer-progress-summary');
  const listHost = document.getElementById('formula-list-host');
  if (!summaryHost || !listHost) return;

  const masteredMap = store.getState()?.masteredTopics || {};
  let masteredCount = 0;
  let learningCount = 0;
  for (const t of TOPICS) {
    const lv = masteredMap[t.id]?.level;
    if (lv === 'mastered') masteredCount += 1;
    else if (lv === 'learning') learningCount += 1;
  }
  const pct = TOPICS.length > 0 ? Math.round((masteredCount / TOPICS.length) * 100) : 0;

  summaryHost.innerHTML = `
    <div class="af-progress-card">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
        <strong style="font-size:13.5px;color:var(--af-ink);">全站 ${TOPICS.length} 专题掌握进度</strong>
        <span class="af-badge af-badge-emerald af-badge-mono tabular-nums">${masteredCount} / ${TOPICS.length} (${pct}%)</span>
      </div>
      <div class="af-pillar-bar-track" style="height:8px;">
        <div class="af-pillar-bar-fill" style="width:${pct}%;background:var(--af-emerald);"></div>
      </div>
      <div style="display:flex;align-items:center;justify-content:space-between;font-size:12px;color:var(--af-ink-2);">
        <span>已掌握 ${masteredCount} · 精读中 ${learningCount} · 未开启 ${Math.max(0, TOPICS.length - masteredCount - learningCount)}</span>
      </div>
    </div>
  `;

  const radarDrawerHost = document.getElementById('drawer-radar-summary');
  if (radarDrawerHost) {
    const radar = getMergedRadar();
    const weakest = (radar.dims || []).find((d) => d.id === radar.weakestDim) || SITE_CONFIG.radarDims[0];
    radarDrawerHost.innerHTML = `
      <div class="af-progress-card" style="display:flex;flex-direction:column;gap:8px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <strong style="font-size:13px;color:var(--af-ink);">6 维第一性原理雷达</strong>
          <span class="af-badge af-badge-mono tabular-nums">${radar.sampleCount ? `均分 ${radar.overall}` : '待采样'}</span>
        </div>
        <div style="display:flex;justify-content:center;">${renderRadarSvg(radar, { size: 210 })}</div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:11.5px;color:var(--af-ink-2);">
          <span>弱项：<strong>${escapeHtml(weakest?.label || '反例与抓虫力')}</strong></span>
          <button type="button" class="af-btn af-btn-primary af-btn-xs" data-action="targeted-dojo" data-target-dim="${escapeHtml(weakest?.id || 'falsification')}">🎯 靶向训练</button>
        </div>
      </div>
    `;
  }

  const q = appState.formulaQuery.trim().toLowerCase();
  const filtered = q
    ? TOPICS.filter((t) => {
        const pillar = pillarMap.get(t.pillarId);
        return (
          String(t.title || '').toLowerCase().includes(q) ||
          String(t.code || '').toLowerCase().includes(q) ||
          String(t.subtitle || '').toLowerCase().includes(q) ||
          String(t.formulaLatex || '').toLowerCase().includes(q) ||
          String(pillar?.name || '').toLowerCase().includes(q) ||
          String(pillar?.shortName || '').toLowerCase().includes(q)
        );
      })
    : TOPICS;

  if (filtered.length === 0) {
    listHost.innerHTML = `<div class="af-empty" style="padding:20px;">未检索到匹配的专题公式，请更换关键词。</div>`;
    return;
  }

  listHost.innerHTML = filtered
    .map((t) => {
      const pillar = pillarMap.get(t.pillarId);
      const st = masteredMap[t.id]?.level || 'none';
      const stBadge =
        st === 'mastered'
          ? '<span class="af-badge af-badge-emerald">已掌握</span>'
          : st === 'learning'
            ? '<span class="af-badge af-badge-amber">精读中</span>'
            : '<span class="af-badge">未开启</span>';

      return `
        <article class="af-formula-item" data-formula-jump="${escapeHtml(t.id)}">
          <div class="af-formula-item-head">
            <span style="display:inline-flex;align-items:center;gap:6px;min-width:0;">
              <span class="af-dot" style="background:${escapeHtml(pillar?.color || 'var(--af-accent)')}"></span>
              <span class="af-badge af-badge-mono" style="padding:1px 6px;font-size:11px;">${escapeHtml(t.code)}</span>
              <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(t.title)}</span>
            </span>
            ${stBadge}
          </div>
          <div class="af-formula-box af-formula-box-sm" style="text-align:center;">
            ${renderLatex(t.formulaLatex, true)}
          </div>
        </article>
      `;
    })
    .join('');
}

// ==================== DRAWER 2: ACCOUNT & MODEL INTERFACE ====================

function formatAccountPlatformModelLabel(m) {
  if (!m) return '';
  if (!m.id) return m.label || '平台默认（自动路由）';
  const costSuffix =
    typeof m.costX === 'number' && Number.isFinite(m.costX) ? ` · x${m.costX}` : '';
  return `${m.label || m.id}${costSuffix}`;
}

function buildAccountSsoModelOptionsHtml(catalog, curSsoModel, extraSsoModels) {
  const defaultItem = catalog.find((p) => !p.id) || {
    id: '',
    label: '平台默认（自动路由）',
  };
  const familyOrder = ['DeepSeek', 'GPT', 'Gemini', 'Kimi', '其他'];
  const grouped = new Map(familyOrder.map((f) => [f, []]));
  for (const item of catalog) {
    if (!item || !item.id) continue;
    const fam = grouped.has(item.family) ? item.family : '其他';
    grouped.get(fam).push(item);
  }

  let html = '';
  html += `<optgroup label="从简平台（自动路由）">`;
  html += `<option value="" ${curSsoModel === '' ? 'selected' : ''}>${escapeHtml(
    defaultItem.label || '平台默认（自动路由）'
  )}</option>`;
  html += `</optgroup>`;

  for (const fam of familyOrder) {
    const items = grouped.get(fam) || [];
    if (items.length === 0) continue;
    html += `<optgroup label="${escapeHtml(fam)}">`;
    for (const m of items) {
      html += `<option value="${escapeHtml(m.id)}" ${curSsoModel === m.id ? 'selected' : ''}>${escapeHtml(
        formatAccountPlatformModelLabel(m)
      )}</option>`;
    }
    html += `</optgroup>`;
  }

  html += `<optgroup label="自定义模型">`;
  for (const m of extraSsoModels) {
    html += `<option value="${escapeHtml(m)}" ${curSsoModel === m ? 'selected' : ''}>${escapeHtml(
      m
    )}（自定义）</option>`;
  }
  html += `<option value="__custom_input__">✏️ 自定义模型 ID…</option>`;
  html += `</optgroup>`;

  return html;
}

function formatPlatformCatalogStatusText(meta) {
  const count = Number(meta?.count || 0);
  const src = meta?.source || 'fallback';
  const srcLabel = src === 'live' ? 'live' : src === 'cache' ? 'cache' : 'fallback';
  return `已同步 ${count} 款主站模型 · 来源: ${srcLabel}`;
}

function refreshAccountPlatformModelsInPlace() {
  if (appState.openDrawer !== 'account') return;
  const host = document.getElementById('account-drawer-body');
  if (!host) return;
  const selectEl = host.querySelector('[data-acc-sso-model-select]');
  const statusEl = host.querySelector('[data-acc-platform-models-status]');
  const catalog = getPlatformModelCatalog();
  const meta = getPlatformModelCatalogMeta();
  if (selectEl) {
    const prefs = getAiModelPrefs();
    const curSsoModel = prefs.ssoModel || '';
    const catalogIds = new Set(catalog.map((p) => p.id));
    const extraSsoModels = (prefs.ssoCustomModels || []).filter((m) => m && !catalogIds.has(m));
    if (curSsoModel && !catalogIds.has(curSsoModel) && !extraSsoModels.includes(curSsoModel)) {
      extraSsoModels.unshift(curSsoModel);
    }
    selectEl.innerHTML = buildAccountSsoModelOptionsHtml(catalog, curSsoModel, extraSsoModels);
  }
  if (statusEl) {
    statusEl.textContent = formatPlatformCatalogStatusText(meta);
  }
}

function renderAccountDrawer() {
  const host = document.getElementById('account-drawer-body');
  if (!host) return;

  const ch = getAiChannelState();
  const auth = ch.auth;
  const custom = ch.custom || getCustomAiConfig();
  const prefs = ch.prefs || getAiModelPrefs();
  const health = appState.backendHealth;
  const congjianUrl = buildCongjianUrl('account_drawer');

  const catalog = getPlatformModelCatalog();
  const catalogMeta = getPlatformModelCatalogMeta();
  const curSsoModel = prefs.ssoModel || '';
  const catalogIds = new Set(catalog.map((p) => p.id));
  const extraSsoModels = (prefs.ssoCustomModels || []).filter((m) => m && !catalogIds.has(m));
  if (curSsoModel && !catalogIds.has(curSsoModel) && !extraSsoModels.includes(curSsoModel)) {
    extraSsoModels.unshift(curSsoModel);
  }
  const fetchedCustomModels = Array.isArray(prefs.customModels) ? prefs.customModels : [];

  host.innerHTML = `
    <div style="display:flex;flex-direction:column;gap:16px;">
      <!-- Channel Status Overview -->
      <section class="af-account-card">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <span class="af-wb-label">ACTIVE AI CHANNEL · 当前模型通道</span>
          <span class="af-status-pill ${ch.ready ? 'ready' : 'warn'}">
            <span class="af-dot" style="background:${ch.ready ? 'var(--af-emerald)' : 'var(--af-amber)'};"></span>
            ${escapeHtml(ch.label)}
          </span>
        </div>

        <div style="font-size:13px;color:var(--af-ink-2);line-height:1.6;">
          ${
            ch.channel === 'sso'
              ? `当前使用从简账号 <strong style="color:var(--af-ink);">${escapeHtml(auth.displayName)}</strong> 的同源平台通道${curSsoModel ? `（指定模型：<code style="font-family:var(--af-font-mono);">${escapeHtml(curSsoModel)}</code>）` : '（平台默认自动路由）'}。`
              : ch.channel === 'custom'
                ? `当前使用自定义兼容接口（<code style="font-family:var(--af-font-mono);">${escapeHtml(custom.model || 'custom')}</code>）${auth.loggedIn ? '，可随时切回从简平台通道' : '，亦可登录从简账号启用平台统一模型'}。`
                : '登录从简统一账号即可零配置使用流式 AI 科研台；如在离线或本地节点，也可直接填入任意 OpenAI 兼容 API。'
          }
        </div>

        ${
          auth.loggedIn || custom.configured
            ? `
          <div style="display:flex;flex-direction:column;gap:8px;padding:10px;border-radius:10px;background:var(--af-surface-2);border:1px solid var(--af-border);">
            <div style="font-size:11.5px;font-weight:700;color:var(--af-ink-2);">优先模型通道切换</div>
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
              <button
                type="button"
                class="af-btn ${ch.channel === 'sso' ? 'af-btn-primary' : 'af-btn-secondary'} af-btn-xs"
                data-acc-switch-channel="sso"
                ${!auth.loggedIn ? 'disabled title="请先登录从简账号"' : ''}
              >🔑 从简平台${ch.channel === 'sso' ? ' ✓' : ''}</button>
              <button
                type="button"
                class="af-btn ${ch.channel === 'custom' ? 'af-btn-primary' : 'af-btn-secondary'} af-btn-xs"
                data-acc-switch-channel="custom"
                ${!custom.configured ? 'disabled title="请先在下方配置兼容 API"' : ''}
              >⚡ 自定义兼容接口${ch.channel === 'custom' ? ' ✓' : ''}</button>
            </div>

            ${
              auth.loggedIn
                ? `
              <div class="af-form-group" style="margin-top:4px;">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                  <label class="af-form-label" for="af-sso-model-select" style="margin:0;">从简平台指定模型（留空=平台默认）</label>
                  <button type="button" class="af-btn af-btn-ghost af-btn-xs" data-acc-action="sync-platform-models">
                    🔄 同步主站模型
                  </button>
                </div>
                <div style="font-size:11.5px;color:var(--af-ink-3);margin-top:2px;" data-acc-platform-models-status>
                  ${escapeHtml(formatPlatformCatalogStatusText(catalogMeta))}
                </div>
                <select id="af-sso-model-select" class="af-input" data-acc-sso-model-select>
                  ${buildAccountSsoModelOptionsHtml(catalog, curSsoModel, extraSsoModels)}
                </select>
                <div style="display:flex;align-items:center;gap:6px;margin-top:6px;">
                  <input
                    id="af-sso-model-input"
                    type="text"
                    class="af-input"
                    placeholder="或手填模型 ID，留空则由平台自动路由"
                    value="${escapeHtml(curSsoModel)}"
                    data-acc-sso-model-input
                    autocomplete="off"
                  />
                  <button type="button" class="af-btn af-btn-ink af-btn-xs" style="flex-shrink:0;" data-acc-action="save-sso-model">应用</button>
                </div>
              </div>
            `
                : ''
            }
          </div>
        `
            : ''
        }

        <div style="display:flex;align-items:center;flex-wrap:wrap;gap:8px;">
          ${
            auth.loggedIn
              ? `<button type="button" class="af-btn af-btn-danger af-btn-sm" data-acc-action="sso-logout">退出从简账号</button>`
              : `<button type="button" class="af-btn af-btn-primary af-btn-sm" data-acc-action="sso-login">🔑 登录从简账号 (SSO)</button>`
          }
          <a class="af-btn af-btn-secondary af-btn-sm" href="${escapeHtml(congjianUrl)}" target="_blank" rel="noopener noreferrer">
            前往从简主站 ↗
          </a>
        </div>
      </section>

      <!-- OpenAI-Compatible Fallback Config -->
      <section class="af-account-card">
        <div>
          <span class="af-wb-label">COMPATIBLE API FALLBACK · 备选兼容接口</span>
          <p class="af-form-hint" style="margin:4px 0 0;">
            配置仅保存在当前浏览器 <code style="font-family:var(--af-font-mono);">localStorage</code>，绝不上传至任何第三方服务器。
          </p>
        </div>

        <form id="af-custom-ai-form" style="display:flex;flex-direction:column;gap:10px;">
          <div class="af-form-group">
            <label class="af-form-label" for="af-ai-baseurl">API Base URL</label>
            <input id="af-ai-baseurl" name="baseUrl" class="af-input" type="url"
              placeholder="例如：https://api.openai.com/v1 或从简兼容地址"
              value="${escapeHtml(custom.baseUrl || '')}" autocomplete="off" />
          </div>

          <div class="af-form-group">
            <label class="af-form-label" for="af-ai-key">API Key</label>
            <input id="af-ai-key" name="apiKey" class="af-input" type="password"
              placeholder="sk-..." value="${escapeHtml(custom.apiKey || '')}" autocomplete="off" />
          </div>

          <div class="af-form-group">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
              <label class="af-form-label" for="af-ai-model" style="margin:0;">模型名称 (Model)</label>
              <button type="button" class="af-btn af-btn-ghost af-btn-xs" data-acc-action="fetch-custom-models">
                🔄 拉取可用模型列表
              </button>
            </div>
            <input id="af-ai-model" name="model" class="af-input" type="text"
              placeholder="例如：gpt-4o-mini / deepseek-reasoner"
              value="${escapeHtml(custom.model || '')}" autocomplete="off" />
          </div>

          ${
            fetchedCustomModels.length > 0
              ? `
            <div style="display:flex;flex-direction:column;gap:6px;">
              <div style="font-size:11.5px;color:var(--af-ink-3);">已拉取可用模型（点击一键填入并应用）：</div>
              <div style="display:flex;flex-wrap:wrap;gap:5px;max-height:132px;overflow-y:auto;padding:2px 0;">
                ${fetchedCustomModels
                  .slice(0, 40)
                  .map(
                    (m) => `
                  <button
                    type="button"
                    class="af-chip ${custom.model === m ? 'active' : ''}"
                    style="font-size:11.5px;padding:3px 8px;"
                    data-acc-pick-custom-model="${escapeHtml(m)}"
                  >${escapeHtml(m)}</button>
                `
                  )
                  .join('')}
              </div>
            </div>
          `
              : ''
          }

          <div style="display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin-top:2px;">
            <button type="submit" class="af-btn af-btn-ink af-btn-sm">保存兼容接口配置</button>
            <button type="button" class="af-btn af-btn-ghost af-btn-sm" data-acc-action="clear-custom-ai" ${!custom.configured ? 'disabled' : ''}>
              清空配置
            </button>
          </div>
        </form>
      </section>

      <!-- Cloud SQLite Backend Health & Data Backup -->
      <section class="af-account-card">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <span class="af-wb-label">SQLITE CLOUD SYNC · 后端与数据备份</span>
          <span class="af-badge ${health.ok ? 'af-badge-emerald' : 'af-badge-amber'}">
            ${health.ok ? `SQLite 在线 · v${escapeHtml(health.version || '1.0')}` : health.checked ? '本地离线模式' : '正在探活…'}
          </span>
        </div>

        ${
          health.ok && health.stats
            ? `
          <div class="tabular-nums" style="font-size:12px;color:var(--af-ink-2);display:flex;gap:12px;flex-wrap:wrap;">
            <span>云端档案：${Number(health.stats.users || 0)}</span>
            <span>科研笔记：${Number(health.stats.notes || 0)}</span>
            <span>AI 推演次：${Number(health.stats.aiCalls || 0)}</span>
          </div>
        `
            : `<p class="af-form-hint" style="margin:0;">学习进度、错题熔炉、SRS 曲线与科研笔记默认秒级写入本地，在线时自动静默同步至 SQLite。</p>`
        }

        <div style="display:flex;align-items:center;flex-wrap:wrap;gap:8px;">
          <button type="button" class="af-btn af-btn-secondary af-btn-xs" data-acc-action="sync-cloud">☁️ 立即云端同步</button>
          <button type="button" class="af-btn af-btn-secondary af-btn-xs" data-acc-action="export-backup">⬇️ 导出 JSON 备份</button>
          <label class="af-btn af-btn-secondary af-btn-xs" style="cursor:pointer;">
            ⬆️ 导入 JSON 备份
            <input type="file" accept="application/json,.json" data-acc-import-file style="display:none;" />
          </label>
        </div>
      </section>
    </div>
  `;
}

// ==================== DRAWER LIFECYCLE ====================

function closeDrawers() {
  const backdrop = document.getElementById('drawer-backdrop');
  const dFormulas = document.getElementById('drawer-formulas');
  const dAccount = document.getElementById('drawer-account');
  const dRadio = document.getElementById('drawer-radio');

  if (backdrop) {
    backdrop.classList.remove('open');
    backdrop.dataset.open = 'false';
    backdrop.setAttribute('aria-hidden', 'true');
  }
  for (const el of [dFormulas, dAccount, dRadio]) {
    if (el) {
      el.classList.remove('open');
      el.setAttribute('aria-hidden', 'true');
    }
  }
  document.body.classList.remove('af-drawer-lock');
  appState.openDrawer = null;
}

function openDrawer(drawerName) {
  closeDrawers();
  const backdrop = document.getElementById('drawer-backdrop');
  const target =
    drawerName === 'formulas'
      ? document.getElementById('drawer-formulas')
      : drawerName === 'account'
        ? document.getElementById('drawer-account')
        : drawerName === 'radio'
          ? document.getElementById('drawer-radio')
          : null;

  if (!target) return;

  appState.openDrawer = drawerName;
  if (drawerName === 'formulas') {
    renderFormulasDrawer();
  } else if (drawerName === 'radio') {
    radioPlayer.renderDrawer();
  } else if (drawerName === 'account') {
    renderAccountDrawer();
    if (!getPlatformModelCatalogMeta().sessionSynced) {
      fetchPlatformModelCatalog()
        .then(() => {
          refreshAccountPlatformModelsInPlace();
          window.dispatchEvent(new CustomEvent('axiomforge:modelschange'));
        })
        .catch(() => {
          // silent fallback
        });
    }
  }

  if (backdrop) {
    backdrop.classList.add('open');
    backdrop.dataset.open = 'true';
    backdrop.setAttribute('aria-hidden', 'false');
  }
  target.classList.add('open');
  target.setAttribute('aria-hidden', 'false');
  document.body.classList.add('af-drawer-lock');
}

// ==================== ROUTING & CROSS-PAGE NAVIGATION ====================

function switchView(viewName, params = {}, { syncHash = true } = {}) {
  const target = VALID_VIEWS.includes(viewName) ? viewName : 'lobby';
  appState.activeView = target;

  // Toggle <main class="view">
  for (const v of VALID_VIEWS) {
    const el = document.getElementById(`view-${v}`);
    if (el) {
      el.classList.toggle('active', v === target);
    }
  }

  // Toggle topbar nav buttons
  document.querySelectorAll('button.nav-btn[data-view]').forEach((btn) => {
    const active = btn.dataset.view === target;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-current', active ? 'page' : 'false');
  });

  // Sync URL hash cleanly
  if (syncHash) {
    const desiredHash = `#${target}`;
    if (location.hash !== desiredHash) {
      try {
        history.replaceState(null, '', desiredHash);
      } catch {
        location.hash = desiredHash;
      }
    }
  }

  // Mount Hero sandbox if returning to lobby and not yet mounted
  if (target === 'lobby' && !appState.heroSandboxCleanup) {
    const sandboxHost = document.getElementById('hero-sandbox-host');
    if (sandboxHost) {
      appState.heroSandboxCleanup = mountHeroSandbox(sandboxHost);
    }
  }

  // Render target sub-view
  const ctrl = appState.views[target];
  if (ctrl && typeof ctrl.render === 'function') {
    ctrl.render(params);
  }

  window.scrollTo({ top: 0, behavior: 'auto' });
  trackEvent('view_switch', 'nav', target);
}

const nav = {
  navigate(view, params = {}) {
    switchView(view, params);
  },
  openTopic(topicId) {
    switchView('curriculum');
    if (appState.views.curriculum && typeof appState.views.curriculum.selectTopic === 'function') {
      appState.views.curriculum.selectTopic(topicId);
    }
  },
  openMilestone(milestoneId) {
    switchView('history');
    if (appState.views.history && typeof appState.views.history.selectMilestone === 'function') {
      appState.views.history.selectMilestone(milestoneId);
    }
  },
  openCase(caseId) {
    switchView('cases');
    if (appState.views.cases && typeof appState.views.cases.selectCase === 'function') {
      appState.views.cases.selectCase(caseId);
    }
  },
  startTopicDojo(topicId) {
    switchView('dojo');
    if (appState.views.dojo && typeof appState.views.dojo.startTopicPractice === 'function') {
      appState.views.dojo.startTopicPractice(topicId);
    }
  },
  startTargetedDojo(targetDim = '') {
    closeDrawers();
    const radar = getMergedRadar();
    switchView('dojo');
    if (appState.views.dojo && typeof appState.views.dojo.startTargetedTraining === 'function') {
      appState.views.dojo.startTargetedTraining({ radar, targetDim: targetDim || radar?.weakestDim });
    }
  },
  openInResearch(payload = {}) {
    const raw = payload && typeof payload === 'object' ? { ...payload } : {};
    const inTrainMode = getLearningMode() === 'train';
    const shouldForceSocratic =
      raw.forceSocratic === true ||
      (inTrainMode && raw.forceSocratic !== false && (!raw.mode || raw.mode === 'socratic'));
    const normalizedPayload = {
      ...raw,
      topicId: raw.topicId || raw.simSnapshot?.topicId || raw.mistakeSnapshot?.topicId || '',
      firstPrinciples: raw.firstPrinciples || raw.fpContext || null,
      simSnapshot: raw.simSnapshot || raw.labSnapshot || null,
      mistakeSnapshot: raw.mistakeSnapshot || null,
      forceSocratic: shouldForceSocratic,
      mode: shouldForceSocratic ? 'socratic' : raw.mode,
    };
    switchView('research');
    if (appState.views.research && typeof appState.views.research.loadContext === 'function') {
      appState.views.research.loadContext(normalizedPayload);
    }
  },
  openResearchWithContext(payload = {}) {
    return nav.openInResearch(payload);
  },
  getRadarSummary() {
    return getMergedRadar();
  },
  openDrawer(drawerName) {
    openDrawer(drawerName);
  },
  closeDrawers() {
    closeDrawers();
  },
  toast(msg, type = 'info') {
    toast(msg, type);
  },
};

// ==================== GLOBAL EVENT WIRING ====================

function wireGlobalEvents() {
  // Topbar primary nav tabs
  document.querySelectorAll('button.nav-btn[data-view]').forEach((btn) => {
    btn.addEventListener('click', () => {
      switchView(btn.dataset.view);
    });
  });

  // Topbar drawer buttons
  const btnRadio = document.getElementById('btn-open-radio');
  if (btnRadio) btnRadio.addEventListener('click', () => openDrawer('radio'));

  const btnFormulas = document.getElementById('btn-open-formulas');
  if (btnFormulas) btnFormulas.addEventListener('click', () => openDrawer('formulas'));

  const btnAccount = document.getElementById('btn-open-account');
  if (btnAccount) btnAccount.addEventListener('click', () => openDrawer('account'));

  // Drawer backdrop & close buttons
  const backdrop = document.getElementById('drawer-backdrop');
  if (backdrop) backdrop.addEventListener('click', closeDrawers);

  document.querySelectorAll('[data-close-drawer]').forEach((btn) => {
    btn.addEventListener('click', closeDrawers);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && appState.openDrawer) {
      closeDrawers();
    }
  });

  // Lobby & Brand [data-action="goto-*"] delegation
  document.addEventListener('click', (e) => {
    const actionBtn = e.target.closest('[data-action]');
    if (actionBtn) {
      const act = actionBtn.dataset.action || '';
      if (act === 'open-radio') {
        openDrawer('radio');
        return;
      }
      if (act === 'play-radio-all') {
        radioPlayer.playChannel('all');
        return;
      }
      if (act === 'targeted-dojo') {
        const targetDim = actionBtn.dataset.targetDim || '';
        nav.startTargetedDojo(targetDim);
        return;
      }
      if (act.startsWith('goto-')) {
        const view = act.slice(5);
        if (VALID_VIEWS.includes(view)) {
          switchView(view);
          return;
        }
      }
    }

    // Formula drawer jump to topic
    const jumpCard = e.target.closest('[data-formula-jump]');
    if (jumpCard) {
      const tid = jumpCard.dataset.formulaJump;
      closeDrawers();
      nav.openTopic(tid);
      return;
    }
  });

  // Formula drawer search input
  const formulaInput = document.getElementById('formula-search-input');
  if (formulaInput) {
    formulaInput.addEventListener('input', (e) => {
      appState.formulaQuery = e.target.value || '';
      renderFormulasDrawer();
    });
  }

  // Account drawer actions & form submission
  const accountBody = document.getElementById('account-drawer-body');
  if (accountBody) {
    accountBody.addEventListener('click', async (e) => {
      const switchBtn = e.target.closest('[data-acc-switch-channel]');
      if (switchBtn && !switchBtn.disabled) {
        const nextCh = switchBtn.dataset.accSwitchChannel;
        if (nextCh === 'sso' || nextCh === 'custom') {
          saveAiModelPrefs({ preferredChannel: nextCh });
          refreshGlobalIndicators();
          renderAccountDrawer();
          window.dispatchEvent(new CustomEvent('axiomforge:authchange'));
          toast(
            nextCh === 'sso' ? '已切换优先通道为：从简平台模型 (SSO)' : '已切换优先通道为：自定义兼容接口',
            'success'
          );
        }
        return;
      }

      const pickModelBtn = e.target.closest('[data-acc-pick-custom-model]');
      if (pickModelBtn) {
        const picked = pickModelBtn.dataset.accPickCustomModel || '';
        const modelInput = document.getElementById('af-ai-model');
        if (modelInput) modelInput.value = picked;
        const cur = getCustomAiConfig();
        if (cur.configured && picked) {
          saveCustomAiConfig({ ...cur, model: picked });
          saveAiModelPrefs({ preferredChannel: 'custom' });
          refreshGlobalIndicators();
          renderAccountDrawer();
          window.dispatchEvent(new CustomEvent('axiomforge:authchange'));
          toast(`已选择并应用兼容接口模型：${picked}`, 'success');
        } else if (picked) {
          toast(`已填入模型：${picked}，请点击「保存兼容接口配置」生效。`, 'info');
        }
        return;
      }

      const btn = e.target.closest('[data-acc-action]');
      if (!btn) return;
      const act = btn.dataset.accAction;

      if (act === 'sso-login') {
        await startSsoLogin('account_drawer', {
          onUnavailable: (msg) => {
            toast(msg, 'warn');
          },
        });
      } else if (act === 'sso-logout') {
        logoutSso();
        refreshGlobalIndicators();
        renderAccountDrawer();
        window.dispatchEvent(new CustomEvent('axiomforge:authchange'));
        toast('已退出从简账号登录。', 'info');
      } else if (act === 'sync-platform-models') {
        const prevText = btn.textContent;
        btn.disabled = true;
        btn.textContent = '⏳ 同步中…';
        try {
          const res = await fetchPlatformModelCatalog({ force: true });
          const realCount = (res?.models || []).filter((m) => m && m.id).length;
          const src = res?.source || 'fallback';
          refreshAccountPlatformModelsInPlace();
          window.dispatchEvent(new CustomEvent('axiomforge:modelschange'));
          toast(
            src === 'fallback'
              ? `主站拉取受限，已使用内置 ${realCount} 款最新快照（fallback）。`
              : `已同步主站 ${realCount} 款平台模型（来源: ${src}）。`,
            src === 'fallback' ? 'warn' : 'success'
          );
        } finally {
          btn.disabled = false;
          btn.textContent = prevText;
        }
      } else if (act === 'save-sso-model') {
        const inp = accountBody.querySelector('[data-acc-sso-model-input]');
        const nextModel = String(inp ? inp.value : '').trim();
        saveAiModelPrefs({ ssoModel: nextModel });
        refreshGlobalIndicators();
        renderAccountDrawer();
        window.dispatchEvent(new CustomEvent('axiomforge:authchange'));
        toast(
          nextModel ? `已指定从简平台模型：${nextModel}` : '已恢复为从简平台默认模型（自动路由）',
          'success'
        );
      } else if (act === 'fetch-custom-models') {
        const baseUrl = String(document.getElementById('af-ai-baseurl')?.value || '').trim();
        const apiKey = String(document.getElementById('af-ai-key')?.value || '').trim();
        const prevText = btn.textContent;
        btn.disabled = true;
        btn.textContent = '⏳ 拉取中…';
        try {
          const res = await fetchCustomApiModels(baseUrl && apiKey ? { baseUrl, apiKey } : null);
          if (res.ok && res.models.length > 0) {
            toast(`已拉取 ${res.models.length} 个可用模型，点击下方标签即可一键填入。`, 'success');
            renderAccountDrawer();
            window.dispatchEvent(new CustomEvent('axiomforge:authchange'));
          } else if (res.ok) {
            toast('接口返回成功，但未发现可用模型 ID，请手动填写模型名。', 'warn');
          } else {
            toast(res.error || '拉取模型列表失败，请检查 Base URL 与 API Key。', 'error');
          }
        } finally {
          btn.disabled = false;
          btn.textContent = prevText;
        }
      } else if (act === 'clear-custom-ai') {
        clearCustomAiConfig();
        saveAiModelPrefs({ customModels: [] });
        refreshGlobalIndicators();
        renderAccountDrawer();
        window.dispatchEvent(new CustomEvent('axiomforge:authchange'));
        toast('已清空自定义兼容 API 配置。', 'info');
      } else if (act === 'sync-cloud') {
        const ok = await store.syncToCloud();
        if (ok) {
          toast('已将最新学习进度与错题状态同步至云端 SQLite。', 'success');
        } else {
          toast('当前处于本地离线模式，数据已安全保存在浏览器本地。', 'warn');
        }
      } else if (act === 'export-backup') {
        const raw = store.exportBackupJson();
        const blob = new Blob([raw], { type: 'application/json;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        const dateTag = new Date().toISOString().slice(0, 10);
        a.href = url;
        a.download = `axiomforge-backup-${dateTag}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        toast('已导出学习档案与科研笔记 JSON 备份。', 'success');
      }
    });

    accountBody.addEventListener('submit', (e) => {
      if (e.target.id !== 'af-custom-ai-form') return;
      e.preventDefault();
      const fd = new FormData(e.target);
      const baseUrl = String(fd.get('baseUrl') || '').trim();
      const apiKey = String(fd.get('apiKey') || '').trim();
      const model = String(fd.get('model') || '').trim();

      if (!baseUrl || !apiKey) {
        toast('请完整填写 API Base URL 与 API Key。', 'warn');
        return;
      }

      saveCustomAiConfig({ baseUrl, apiKey, model });
      refreshGlobalIndicators();
      renderAccountDrawer();
      window.dispatchEvent(new CustomEvent('axiomforge:authchange'));
      toast('兼容 API 接口已保存并就绪，现在可以直接在 AI 科研台流式推演！', 'success');
    });

    accountBody.addEventListener('change', async (e) => {
      if (e.target.matches('[data-acc-sso-model-select]')) {
        const nextModel = String(e.target.value || '').trim();
        if (nextModel === '__custom_input__') {
          const inp = accountBody.querySelector('[data-acc-sso-model-input]');
          if (inp) {
            inp.focus();
            inp.select();
          }
          // Restore select visual value to current saved model
          const curSaved = getAiModelPrefs().ssoModel || '';
          e.target.value = curSaved;
          return;
        }
        saveAiModelPrefs({ ssoModel: nextModel });
        refreshGlobalIndicators();
        renderAccountDrawer();
        window.dispatchEvent(new CustomEvent('axiomforge:authchange'));
        toast(
          nextModel ? `已切换从简平台模型：${nextModel}` : '已切换为从简平台默认模型（自动路由）',
          'success'
        );
        return;
      }
      if (!e.target.matches('[data-acc-import-file]')) return;
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        const ok = store.importBackupJson(text);
        if (ok) {
          refreshGlobalIndicators();
          toast('学习档案与科研笔记备份已成功恢复！', 'success');
          if (appState.views[appState.activeView]?.render) {
            appState.views[appState.activeView].render();
          }
        } else {
          toast('备份文件格式无效，请选择由 AxiomForge 导出的 JSON 文件。', 'error');
        }
      } catch {
        toast('读取备份文件失败，请重试。', 'error');
      } finally {
        e.target.value = '';
      }
    });
  }

  // URL hash navigation support
  window.addEventListener('hashchange', () => {
    const rawHash = location.hash.replace(/^#/, '').trim();
    const [viewPart, subId] = rawHash.split('/');
    if (VALID_VIEWS.includes(viewPart)) {
      if (viewPart !== appState.activeView) {
        switchView(viewPart, {}, { syncHash: false });
      }
      if (subId) {
        if (viewPart === 'curriculum') nav.openTopic(subId);
        else if (viewPart === 'history') nav.openMilestone(subId);
        else if (viewPart === 'cases') nav.openCase(subId);
        else if (viewPart === 'dojo') nav.startTopicDojo(subId);
      }
    }
  });

  // Listen to auth changes from subviews (e.g. AUTH_EXPIRED inside research view)
  window.addEventListener('axiomforge:authchange', () => {
    refreshGlobalIndicators();
    if (appState.openDrawer === 'account') {
      renderAccountDrawer();
    }
  });

  // Listen to global learningMode switch ('explore' | 'train') and gently refresh active view
  window.addEventListener('axiomforge:learningmodechange', (e) => {
    const nextMode = e?.detail?.mode || getLearningMode();
    renderLobbyRadar();
    if (appState.openDrawer === 'formulas') {
      renderFormulasDrawer();
    }
    const activeCtrl = appState.views[appState.activeView];
    if (activeCtrl && typeof activeCtrl.render === 'function') {
      activeCtrl.render();
    }
    if (e?.detail?.source === 'topbar-pill') {
      toast(
        nextMode === 'train'
          ? '⚔️ 已切换至训练模式：POE 先验押注、折叠自检与苏格拉底防剧透已开启'
          : '🔭 已切换至探索模式：全站仿真 0 延迟自由直觉速览',
        'info'
      );
    }
  });

  // Live update capability radar whenever any first-principles event is recorded
  onFpEventRecorded(() => {
    renderLobbyRadar();
    if (appState.openDrawer === 'formulas') {
      renderFormulasDrawer();
    }
  });
}

// ==================== BOOTSTRAP ====================

async function bootstrap() {
  initThemeController();
  const modeSlot = document.getElementById('study-mode-slot');
  if (modeSlot) {
    appState.studyModeCleanup = mountStudyModeToggle(modeSlot);
  }
  wireGlobalEvents();

  // 1. Handle Congjian SSO OAuth Callback first (if returning from /__oc_site_auth)
  try {
    const cb = await handleSsoCallback();
    if (cb?.handled) {
      if (cb.ok) {
        const ch = getAiChannelState();
        toast(`欢迎回来，${ch.auth?.displayName || '从简用户'}！平台模型通道已授权就绪。`, 'success');
      } else if (cb.error) {
        toast(cb.error, 'error');
      }
    }
  } catch {
    // never block startup on OAuth callback error
  }

  // 2. Initialize local + cloud store
  try {
    await store.init();
  } catch {
    // fallback safely to local state
  }

  // 3. Initialize persistent Radio Player Engine & Global Triggers
  radioPlayer.init({ nav, toast, openDrawer, closeDrawers });
  const syncRadioEntryIndicators = (rState) => {
    const btnRadio = document.getElementById('btn-open-radio');
    if (btnRadio) {
      btnRadio.classList.toggle('is-playing', Boolean(rState?.isPlaying));
      btnRadio.setAttribute(
        'title',
        rState?.isPlaying && rState?.activeTrack
          ? `正在播放：${rState.activeTrack.title}（点击展开数理随身听）`
          : '打开经纬电台 · 数理随身听（40 讲闭眼听 / 锁屏连播）'
      );
    }
    const heroRadioBtn = document.getElementById('btn-hero-radio');
    if (heroRadioBtn) {
      heroRadioBtn.classList.toggle('is-playing', Boolean(rState?.isPlaying));
      const labelSpan = heroRadioBtn.querySelector('span');
      if (labelSpan) {
        if (rState?.isPlaying && rState?.activeTrack) {
          labelSpan.textContent = `⏸ 正在收听 · ${rState.activeTrack.title}`;
        } else {
          labelSpan.textContent = '🎧 经纬电台 · 闭眼听数理（40 讲）';
        }
      }
    }
    const lobbyPlayBtn = document.getElementById('btn-lobby-radio-play');
    if (lobbyPlayBtn) {
      lobbyPlayBtn.textContent = rState?.isPlaying
        ? '⏸ 暂停当前连播'
        : '▶ 一键连播（40 讲）';
    }
    const lobbyBannerSub = document.getElementById('lobby-radio-banner-sub');
    if (lobbyBannerSub) {
      lobbyBannerSub.textContent =
        rState?.isPlaying && rState?.activeTrack
          ? `正在收听：${rState.activeTrack.title} · 切换页面绝不中断，支持锁屏与蓝牙耳机线控`
          : '0 公式纯口语播客 · 通勤散步闭眼听懂三千年数学思想跃迁，支持切页不断播、锁屏播控与断点续播';
    }
  };
  radioPlayer.subscribe((rState, reason) => {
    if (reason === 'time') return;
    syncRadioEntryIndicators(rState);
  });
  syncRadioEntryIndicators(radioPlayer.getState());

  // 4. Initialize all 5 sub-view controllers with unified `nav`
  const elCurriculum = document.getElementById('view-curriculum');
  const elHistory = document.getElementById('view-history');
  const elCases = document.getElementById('view-cases');
  const elDojo = document.getElementById('view-dojo');
  const elResearch = document.getElementById('view-research');

  if (elCurriculum) appState.views.curriculum = initCurriculumView(elCurriculum, nav);
  if (elHistory) appState.views.history = initHistoryView(elHistory, nav);
  if (elCases) appState.views.cases = initCasesView(elCases, nav);
  if (elDojo) appState.views.dojo = initDojoView(elDojo, nav);
  if (elResearch) appState.views.research = initResearchView(elResearch, nav);

  // 4. Mount Lobby 3-second Intuition Sandbox
  const heroSandboxHost = document.getElementById('hero-sandbox-host');
  if (heroSandboxHost) {
    appState.heroSandboxCleanup = mountHeroSandbox(heroSandboxHost);
  }

  // 5. Subscribe to store updates for real-time KPI & topbar badges
  store.subscribe(() => {
    refreshGlobalIndicators();
  });
  refreshGlobalIndicators();

  // 6. Resolve initial view from URL hash
  const rawHash = location.hash.replace(/^#/, '').trim();
  const [initialView, initialId] = rawHash.split('/');
  if (VALID_VIEWS.includes(initialView) && initialView !== 'lobby') {
    switchView(initialView, {}, { syncHash: false });
    if (initialId) {
      if (initialView === 'curriculum') nav.openTopic(initialId);
      else if (initialView === 'history') nav.openMilestone(initialId);
      else if (initialView === 'cases') nav.openCase(initialId);
      else if (initialView === 'dojo') nav.startTopicDojo(initialId);
    }
  } else {
    switchView('lobby', {}, { syncHash: false });
  }

  // 7. Probe SQLite backend health & fetch cloud capability radar asynchronously
  probeBackendHealth()
    .then((res) => {
      appState.backendHealth = {
        ok: Boolean(res?.ok),
        checked: true,
        version: res?.version || '',
        stats: res?.stats || null,
      };
      if (appState.openDrawer === 'account') {
        renderAccountDrawer();
      }
      if (res?.ok) {
        return fetchCloudRadar().then((cloud) => {
          if (cloud) {
            appState.cloudRadar = cloud;
            renderLobbyRadar();
            if (appState.openDrawer === 'formulas') renderFormulasDrawer();
          }
        });
      }
    })
    .catch(() => {
      appState.backendHealth = { ok: false, checked: true, version: '', stats: null };
    });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
} else {
  bootstrap();
}
