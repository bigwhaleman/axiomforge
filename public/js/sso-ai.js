// 数理经纬 · AxiomForge — Congjian SSO (PKCE S256) + Dual-Channel AI Streaming + Telemetry

export const SITE_SLUG = 'axiomforge';
export const CONGJIAN_ORIGIN = 'https://claudeai.chat';

const STORAGE_TOKEN = 'oc_visitor_tok';
const STORAGE_USER = 'oc_visitor_user';
const STORAGE_STATE = 'oc_oauth_state';
const STORAGE_VERIFIER = 'oc_pkce_verifier';

export const LS_CUSTOM_AI_KEY = 'axiomforge_custom_ai_v1';
export const LS_USAGE_KEY = 'axiomforge_usage_v1';
export const LS_AI_PREF_KEY = 'axiomforge_ai_pref_v1';
export const LS_PLATFORM_MODELS_KEY = 'axiomforge_platform_models_v2';

const PLATFORM_MODELS_TTL_MS = 10 * 60 * 1000; // 10 minutes
const PLATFORM_FAMILY_ORDER = {
  自动路由: 0,
  DeepSeek: 1,
  GPT: 2,
  Gemini: 3,
  Kimi: 4,
  其他: 5,
};

const DEFAULT_PLATFORM_MODEL_ENTRY = {
  id: '',
  label: '平台默认（自动路由）',
  desc: '由从简平台自动分配',
  family: '自动路由',
  provider: 'platform',
  contextWindow: null,
  costX: null,
  tier: 'auto',
};

export const PLATFORM_MODEL_PRESETS = [
  DEFAULT_PLATFORM_MODEL_ENTRY,
  {
    id: 'deepseek-v4-flash',
    label: 'DeepSeek V4.1 Flash (1M)',
    rawName: 'DeepSeek V4.1 Flash (1M)',
    desc: 'DeepSeek 1M 长上下文高性价比',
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
    desc: 'GPT 极速轻量模型',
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
    desc: 'GPT 轻量 1M 上下文',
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
    desc: 'GPT 均衡通用主力',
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
    desc: 'GPT 均衡 1M 上下文',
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
    desc: 'GPT 旗舰深度推演',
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
    desc: 'GPT 旗舰 1M 长上下文',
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
    desc: 'Gemini 均衡长上下文',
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
    desc: 'Gemini 进阶推理',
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
    desc: 'Gemini 旗舰推理',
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
    desc: 'Kimi 旗舰长文推演',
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
    desc: 'Kimi 256K 上下文',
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
    desc: 'Kimi K3 旗舰模型',
    family: 'Kimi',
    provider: 'moonshot',
    contextWindow: 512000,
    costX: 6.1,
    tier: 'flagship',
  },
];

// Deprecated preset ID migration map for legacy localStorage preferences
const LEGACY_SSO_MODEL_MIGRATION = {
  'deepseek-v4.1-flash': 'deepseek-v4-flash',
  'deepseek-v4-pro': '',
  'gpt-5.4': '',
  'claude-sonnet-4-6': '',
  'gemini-2.5-pro': '',
};

let platformCatalogMemory = {
  models: null,
  source: 'fallback',
  syncedAt: '',
  fetchedAt: 0,
  sessionSynced: false,
};
let platformCatalogInflight = null;

function inferCatalogFamily(id, provider, rawName) {
  const lid = String(id || '').toLowerCase();
  const lprov = String(provider || '').toLowerCase();
  const lname = String(rawName || '').toLowerCase();
  if (lid.includes('deepseek') || lname.includes('deepseek')) return 'DeepSeek';
  if (lid.includes('gpt') || lprov === 'codex' || lprov === 'openai' || lname.includes('gpt')) return 'GPT';
  if (lid.includes('gemini') || lname.includes('gemini')) return 'Gemini';
  if (lid.includes('kimi') || /^k\d+(?:[.-]|$)/i.test(lid) || lprov === 'moonshot' || lname.includes('kimi')) {
    return 'Kimi';
  }
  return '其他';
}

function normalizePlatformCatalogModels(rawList) {
  if (!Array.isArray(rawList) || rawList.length === 0) {
    return PLATFORM_MODEL_PRESETS.slice();
  }
  const seen = new Set();
  const normalized = [];
  for (const item of rawList) {
    if (!item || typeof item !== 'object') continue;
    const id = String(item.id || '').trim();
    if (!id || seen.has(id)) continue;
    const rawName = String(item.rawName || item.display_name || item.label || id).trim();
    if (/orchestrator/i.test(id) || /orchestrator/i.test(rawName)) continue;

    let label = String(item.label || rawName)
      .replace(/\s*\(Antigravity\)\s*$/i, '')
      .trim() || id;
    if (/-1m$/i.test(id) && !/1m/i.test(label)) {
      label = `${label} (1M)`;
    }

    const provider = String(item.provider || item.provider_id || '').trim();
    const family =
      item.family && PLATFORM_FAMILY_ORDER[item.family] !== undefined && item.family !== '自动路由'
        ? item.family
        : inferCatalogFamily(id, provider, rawName);

    const ctxRaw = item.contextWindow ?? item.context_window;
    const contextWindow =
      ctxRaw === null || ctxRaw === undefined || ctxRaw === ''
        ? null
        : Number.isFinite(Number(ctxRaw))
          ? Number(ctxRaw)
          : null;

    const costRaw = item.costX ?? item.cost_x;
    const costX =
      costRaw === null || costRaw === undefined || costRaw === ''
        ? null
        : Number.isFinite(Number(costRaw))
          ? Number(costRaw)
          : null;

    const tier =
      item.tier ||
      (costX === null ? 'balanced' : costX <= 0.5 ? 'budget' : costX <= 2.0 ? 'balanced' : 'flagship');

    seen.add(id);
    normalized.push({
      id,
      label,
      rawName,
      family,
      provider,
      contextWindow,
      costX,
      tier,
      desc: String(item.desc || ''),
    });
  }

  if (normalized.length === 0) {
    return PLATFORM_MODEL_PRESETS.slice();
  }

  normalized.sort((a, b) => {
    const fa = PLATFORM_FAMILY_ORDER[a.family] ?? PLATFORM_FAMILY_ORDER['其他'];
    const fb = PLATFORM_FAMILY_ORDER[b.family] ?? PLATFORM_FAMILY_ORDER['其他'];
    if (fa !== fb) return fa - fb;
    const ca = typeof a.costX === 'number' && Number.isFinite(a.costX) ? a.costX : Infinity;
    const cb = typeof b.costX === 'number' && Number.isFinite(b.costX) ? b.costX : Infinity;
    if (ca !== cb) return ca - cb;
    return a.id.localeCompare(b.id);
  });

  return [DEFAULT_PLATFORM_MODEL_ENTRY, ...normalized];
}

function readCachedPlatformCatalog() {
  try {
    const raw = localStorage.getItem(LS_PLATFORM_MODELS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const savedAt = Number(parsed?.savedAt || 0);
    if (!savedAt || Date.now() - savedAt > PLATFORM_MODELS_TTL_MS) {
      return null;
    }
    if (!Array.isArray(parsed?.models) || parsed.models.length === 0) {
      return null;
    }
    return {
      models: normalizePlatformCatalogModels(parsed.models),
      source: parsed.source === 'live' || parsed.source === 'cache' ? parsed.source : 'cache',
      syncedAt: String(parsed.syncedAt || ''),
      fetchedAt: savedAt,
    };
  } catch {
    return null;
  }
}

function writeCachedPlatformCatalog({ models, source, syncedAt }) {
  try {
    const modelsOnly = (models || []).filter((m) => m && m.id);
    localStorage.setItem(
      LS_PLATFORM_MODELS_KEY,
      JSON.stringify({
        models: modelsOnly,
        source: source || 'live',
        syncedAt: syncedAt || new Date().toISOString(),
        savedAt: Date.now(),
      })
    );
  } catch {
    // ignore storage quota errors
  }
}

export function getPlatformModelCatalog() {
  const now = Date.now();
  if (
    Array.isArray(platformCatalogMemory.models) &&
    platformCatalogMemory.models.length > 0 &&
    (platformCatalogMemory.fetchedAt === 0 || now - platformCatalogMemory.fetchedAt < PLATFORM_MODELS_TTL_MS)
  ) {
    return platformCatalogMemory.models;
  }
  const lsCached = readCachedPlatformCatalog();
  if (lsCached) {
    platformCatalogMemory = {
      ...platformCatalogMemory,
      models: lsCached.models,
      source: lsCached.source,
      syncedAt: lsCached.syncedAt,
      fetchedAt: lsCached.fetchedAt,
    };
    return lsCached.models;
  }
  return PLATFORM_MODEL_PRESETS.slice();
}

export function getPlatformModelCatalogMeta() {
  const catalog = getPlatformModelCatalog();
  const realCount = catalog.filter((m) => m && m.id).length;
  return {
    count: realCount,
    source: platformCatalogMemory.source || 'fallback',
    syncedAt: platformCatalogMemory.syncedAt || '',
    sessionSynced: Boolean(platformCatalogMemory.sessionSynced),
  };
}

export async function fetchPlatformModelCatalog({ force = false } = {}) {
  const now = Date.now();
  if (
    !force &&
    platformCatalogMemory.sessionSynced &&
    Array.isArray(platformCatalogMemory.models) &&
    platformCatalogMemory.models.length > 0 &&
    now - platformCatalogMemory.fetchedAt < PLATFORM_MODELS_TTL_MS
  ) {
    return {
      models: platformCatalogMemory.models,
      source: platformCatalogMemory.source,
      syncedAt: platformCatalogMemory.syncedAt,
    };
  }

  if (!force && platformCatalogInflight) {
    return platformCatalogInflight;
  }

  const run = (async () => {
    const url = force ? '/api/ai/models?refresh=1' : '/api/ai/models';
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), 8000) : null;
    try {
      const res = await fetch(url, {
        method: 'GET',
        cache: 'no-store',
        signal: controller ? controller.signal : undefined,
      });
      const ct = (res.headers.get('content-type') || '').toLowerCase();
      if (!res.ok || !ct.includes('application/json')) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = await res.json();
      if (!data || !Array.isArray(data.models) || data.models.length === 0) {
        throw new Error('Empty models response');
      }
      const models = normalizePlatformCatalogModels(data.models);
      const source =
        data.source === 'live' || data.source === 'cache' || data.source === 'fallback'
          ? data.source
          : 'live';
      const syncedAt = String(data.syncedAt || new Date().toISOString());

      platformCatalogMemory = {
        models,
        source,
        syncedAt,
        fetchedAt: Date.now(),
        sessionSynced: true,
      };
      if (source !== 'fallback') {
        writeCachedPlatformCatalog({ models, source, syncedAt });
      }
      return { models, source, syncedAt };
    } catch {
      const fallbackModels = getPlatformModelCatalog();
      const syncedAt = new Date().toISOString();
      platformCatalogMemory = {
        models: fallbackModels,
        source: 'fallback',
        syncedAt,
        fetchedAt: Date.now(),
        sessionSynced: true,
      };
      return { models: fallbackModels, source: 'fallback', syncedAt };
    } finally {
      if (timer) clearTimeout(timer);
      if (platformCatalogInflight === run) {
        platformCatalogInflight = null;
      }
    }
  })();

  if (!force) {
    platformCatalogInflight = run;
  }
  return run;
}

let backendAvailable = true;

export function setBackendAvailable(flag) {
  backendAvailable = Boolean(flag);
}

export function isBackendAvailable() {
  return backendAvailable;
}

function base64UrlEncode(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function generateCodeVerifier() {
  const arr = new Uint8Array(32);
  crypto.getRandomValues(arr);
  return base64UrlEncode(arr);
}

async function computeS256Challenge(verifier) {
  const data = new TextEncoder().encode(verifier);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return base64UrlEncode(new Uint8Array(digest));
}

export function buildCongjianUrl(from = 'site') {
  return `${CONGJIAN_ORIGIN}/?ref=${encodeURIComponent(SITE_SLUG)}&from=${encodeURIComponent(from)}`;
}

// ============================================================================
// Local OpenAI-Compatible API Config (Fallback Channel — localStorage only)
// ============================================================================

export function getCustomAiConfig() {
  try {
    const raw = localStorage.getItem(LS_CUSTOM_AI_KEY);
    if (!raw) return { baseUrl: '', apiKey: '', model: '', configured: false };
    const parsed = JSON.parse(raw);
    const baseUrl = String(parsed?.baseUrl || '').trim();
    const apiKey = String(parsed?.apiKey || '').trim();
    const model = String(parsed?.model || '').trim();
    return {
      baseUrl,
      apiKey,
      model,
      configured: Boolean(baseUrl && apiKey),
    };
  } catch {
    return { baseUrl: '', apiKey: '', model: '', configured: false };
  }
}

export function saveCustomAiConfig({ baseUrl = '', apiKey = '', model = '' } = {}) {
  const clean = {
    baseUrl: String(baseUrl || '').trim().replace(/\/+$/, ''),
    apiKey: String(apiKey || '').trim(),
    model: String(model || '').trim() || 'gpt-4o-mini',
  };
  try {
    localStorage.setItem(LS_CUSTOM_AI_KEY, JSON.stringify(clean));
  } catch {
    // ignore storage quota errors
  }
  return { ...clean, configured: Boolean(clean.baseUrl && clean.apiKey) };
}

export function clearCustomAiConfig() {
  try {
    localStorage.removeItem(LS_CUSTOM_AI_KEY);
  } catch {
    // ignore
  }
}

function resolveChatCompletionsEndpoint(baseUrl) {
  const clean = String(baseUrl || '').trim().replace(/\/+$/, '');
  if (!clean) return '';
  if (/\/chat\/completions$/i.test(clean)) return clean;
  if (/\/v\d+$/i.test(clean)) return `${clean}/chat/completions`;
  return `${clean}/v1/chat/completions`;
}

function resolveModelsEndpoint(baseUrl) {
  const clean = String(baseUrl || '').trim().replace(/\/+$/, '');
  if (!clean) return '';
  if (/\/chat\/completions$/i.test(clean)) {
    return clean.replace(/\/chat\/completions$/i, '/models');
  }
  if (/\/models$/i.test(clean)) return clean;
  if (/\/v\d+$/i.test(clean)) return `${clean}/models`;
  return `${clean}/v1/models`;
}

// ============================================================================
// Model & Channel Preferences (localStorage)
// ============================================================================

function normalizeModelList(arr) {
  if (!Array.isArray(arr)) return [];
  const seen = new Set();
  const out = [];
  for (const item of arr) {
    const id = String(item || '').trim();
    if (id && !seen.has(id)) {
      seen.add(id);
      out.push(id);
    }
  }
  return out;
}

export function getAiModelPrefs() {
  const defaults = {
    preferredChannel: 'auto',
    ssoModel: '',
    customModels: [],
    ssoCustomModels: [],
  };
  try {
    const raw = localStorage.getItem(LS_AI_PREF_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    const ch = parsed?.preferredChannel;
    const preferredChannel = ch === 'sso' || ch === 'custom' ? ch : 'auto';
    let ssoModel = String(parsed?.ssoModel || '').trim();
    const customModels = normalizeModelList(parsed?.customModels);
    const ssoCustomModels = normalizeModelList(parsed?.ssoCustomModels);

    let migrated = false;
    if (Object.prototype.hasOwnProperty.call(LEGACY_SSO_MODEL_MIGRATION, ssoModel)) {
      ssoModel = LEGACY_SSO_MODEL_MIGRATION[ssoModel];
      migrated = true;
    }

    const result = { preferredChannel, ssoModel, customModels, ssoCustomModels };
    if (migrated) {
      try {
        localStorage.setItem(LS_AI_PREF_KEY, JSON.stringify(result));
      } catch {
        // ignore storage quota errors
      }
    }
    return result;
  } catch {
    return defaults;
  }
}

export function saveAiModelPrefs(patch = {}) {
  const cur = getAiModelPrefs();
  const nextChannel =
    patch.preferredChannel !== undefined
      ? patch.preferredChannel === 'sso' || patch.preferredChannel === 'custom'
        ? patch.preferredChannel
        : 'auto'
      : cur.preferredChannel;
  const nextSsoModel =
    patch.ssoModel !== undefined ? String(patch.ssoModel || '').trim() : cur.ssoModel;
  const nextCustomModels =
    patch.customModels !== undefined ? normalizeModelList(patch.customModels) : cur.customModels;
  let nextSsoCustomModels =
    patch.ssoCustomModels !== undefined
      ? normalizeModelList(patch.ssoCustomModels)
      : [...cur.ssoCustomModels];

  const catalog = getPlatformModelCatalog();
  if (
    nextSsoModel &&
    !catalog.some((p) => p.id === nextSsoModel) &&
    !nextSsoCustomModels.includes(nextSsoModel)
  ) {
    nextSsoCustomModels = [nextSsoModel, ...nextSsoCustomModels].slice(0, 20);
  }

  const next = {
    preferredChannel: nextChannel,
    ssoModel: nextSsoModel,
    customModels: nextCustomModels,
    ssoCustomModels: nextSsoCustomModels,
  };
  try {
    localStorage.setItem(LS_AI_PREF_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return next;
}

export async function fetchCustomApiModels(overrideConfig = null) {
  const custom = overrideConfig || getCustomAiConfig();
  if (!custom?.baseUrl || !custom?.apiKey) {
    return { ok: false, models: [], error: '请先填写 API Base URL 和 API Key。' };
  }
  const endpoint = resolveModelsEndpoint(custom.baseUrl);
  if (!endpoint) {
    return { ok: false, models: [], error: 'API Base URL 格式无效。' };
  }
  try {
    const res = await fetch(endpoint, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${custom.apiKey}`,
      },
    });
    if (!res.ok) {
      let detail = '';
      try {
        const j = await res.json();
        detail = j?.error?.message || j?.message || '';
      } catch {
        detail = await res.text().catch(() => '');
      }
      return {
        ok: false,
        models: [],
        error: detail || `拉取模型列表失败 (HTTP ${res.status})`,
      };
    }
    const payload = await res.json().catch(() => ({}));
    const rawList = Array.isArray(payload?.data)
      ? payload.data
      : Array.isArray(payload?.models)
        ? payload.models
        : Array.isArray(payload)
          ? payload
          : [];
    const models = normalizeModelList(
      rawList.map((m) => (typeof m === 'string' ? m : m?.id || m?.name || ''))
    ).sort((a, b) => a.localeCompare(b));
    if (models.length > 0) {
      saveAiModelPrefs({ customModels: models });
    }
    return { ok: true, models };
  } catch (err) {
    return {
      ok: false,
      models: [],
      error: `无法连接模型列表接口（${endpoint}）：${err?.message || '请检查网络与跨域配置'}`,
    };
  }
}

// ============================================================================
// Attribution Events (/__oc_event)
// ============================================================================

export function trackEvent(name, slot = '', target = '') {
  if (!backendAvailable) return;
  try {
    const payload = JSON.stringify({
      event: name,
      name,
      slot,
      target,
      slug: SITE_SLUG,
      path: `${location.pathname}${location.search}`,
      ts: Date.now(),
    });
    if (typeof navigator !== 'undefined' && navigator.sendBeacon) {
      const blob = new Blob([payload], { type: 'application/json' });
      navigator.sendBeacon('/__oc_event', blob);
    } else if (typeof fetch === 'function') {
      fetch('/__oc_event', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
        keepalive: true,
      }).catch(() => {});
    }
  } catch {
    // Attribution must never break user flows
  }
}

// ============================================================================
// Auth State & Dual-Channel Readiness
// ============================================================================

export function maskDisplayName(user) {
  if (!user || typeof user !== 'object') return '从简用户';
  const raw = String(
    user.nickname || user.name || user.username || user.email || user.phone || user.sub || '从简用户'
  ).trim();
  if (!raw) return '从简用户';
  if (raw.includes('@')) {
    const [local, domain] = raw.split('@');
    const safeLocal = local.length <= 2 ? `${local[0] || '*'}*` : `${local.slice(0, 2)}***`;
    return `${safeLocal}@${domain}`;
  }
  if (/^\+?\d{7,}$/.test(raw)) {
    return `${raw.slice(0, 3)}****${raw.slice(-4)}`;
  }
  if (raw.length > 14) {
    return `${raw.slice(0, 10)}…`;
  }
  return raw;
}

export function getAuthState() {
  try {
    const token = sessionStorage.getItem(STORAGE_TOKEN) || '';
    const userRaw = sessionStorage.getItem(STORAGE_USER) || '';
    let user = null;
    if (userRaw) {
      try {
        user = JSON.parse(userRaw);
      } catch {
        user = null;
      }
    }
    const loggedIn = Boolean(token);
    const userSub = loggedIn ? String(user?.sub || user?.id || user?.uid || 'member') : 'guest';
    return {
      loggedIn,
      token,
      user,
      userSub,
      displayName: loggedIn ? maskDisplayName(user) : '未登录',
    };
  } catch {
    return {
      loggedIn: false,
      token: '',
      user: null,
      userSub: 'guest',
      displayName: '未登录',
    };
  }
}

export function getAiChannelState() {
  const auth = getAuthState();
  const custom = getCustomAiConfig();
  const prefs = getAiModelPrefs();

  let activeChannel = 'none';
  if (prefs.preferredChannel === 'custom' && custom.configured) {
    activeChannel = 'custom';
  } else if (prefs.preferredChannel === 'sso' && auth.loggedIn) {
    activeChannel = 'sso';
  } else if (auth.loggedIn) {
    activeChannel = 'sso';
  } else if (custom.configured) {
    activeChannel = 'custom';
  }

  if (activeChannel === 'sso') {
    const activeModel = prefs.ssoModel || '';
    return {
      ready: true,
      channel: 'sso',
      label: activeModel ? `从简平台 (${activeModel})` : '从简平台模型已授权',
      activeModel,
      auth,
      custom,
      prefs,
    };
  }
  if (activeChannel === 'custom') {
    const activeModel = custom.model || 'gpt-4o-mini';
    return {
      ready: true,
      channel: 'custom',
      label: `兼容接口 (${activeModel})`,
      activeModel,
      auth,
      custom,
      prefs,
    };
  }
  return {
    ready: false,
    channel: 'none',
    label: '未授权模型接口',
    activeModel: '',
    auth,
    custom,
    prefs,
  };
}

export function logoutSso() {
  try {
    sessionStorage.removeItem(STORAGE_TOKEN);
    sessionStorage.removeItem(STORAGE_USER);
  } catch {
    // ignore storage errors
  }
  trackEvent('sso_logout', 'header', '');
}

/**
 * Lightly probes `/__oc_site_auth/login?probe=1` (expecting a 3xx redirect when mounted)
 * before redirecting the browser, preventing dead loops on static hosts.
 */
async function probeEdgeSsoMounted() {
  if (!backendAvailable) return false;
  try {
    const res = await fetch('/__oc_site_auth/login?probe=1', {
      method: 'GET',
      redirect: 'manual',
      cache: 'no-store',
    });
    if (res.type === 'opaqueredirect' || (res.status >= 300 && res.status < 400)) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export async function startSsoLogin(slot = 'header_cta', { onUnavailable } = {}) {
  trackEvent('sso_login_start', slot, '/__oc_site_auth/login');

  const mounted = await probeEdgeSsoMounted();
  if (!mounted) {
    const msg =
      '当前节点暂未挂载从简 SSO 网关（/__oc_site_auth），您可在「账号与模型接口」抽屉中填入 OpenAI 兼容 API Key 立即开启 AI 科研推演。';
    if (typeof onUnavailable === 'function') {
      onUnavailable(msg);
    }
    return { ok: false, code: 'EDGE_SSO_UNAVAILABLE', message: msg };
  }

  const state =
    typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const verifier = generateCodeVerifier();
  const challenge = await computeS256Challenge(verifier);

  sessionStorage.setItem(STORAGE_STATE, state);
  sessionStorage.setItem(STORAGE_VERIFIER, verifier);

  const redirect = `${location.pathname}${location.search}`;
  const url =
    `/__oc_site_auth/login?redirect=${encodeURIComponent(redirect)}` +
    `&state=${encodeURIComponent(state)}` +
    `&code_challenge=${encodeURIComponent(challenge)}` +
    `&code_challenge_method=S256` +
    `&scope=profile%20ai`;

  location.href = url;
  return { ok: true };
}

function cleanOAuthParamsFromUrl() {
  try {
    const url = new URL(location.href);
    const keys = ['code', 'state', 'error', 'error_description'];
    let mutated = false;
    for (const k of keys) {
      if (url.searchParams.has(k)) {
        url.searchParams.delete(k);
        mutated = true;
      }
    }
    if (mutated) {
      const next = `${url.pathname}${url.search ? url.search : ''}${url.hash}`;
      history.replaceState({}, document.title, next);
    }
  } catch {
    // ignore URL manipulation failures
  }
}

export async function handleSsoCallback() {
  const params = new URLSearchParams(location.search);
  const code = params.get('code');
  const state = params.get('state');
  const error = params.get('error');

  if (error) {
    const desc = params.get('error_description') || error;
    cleanOAuthParamsFromUrl();
    return { handled: true, ok: false, error: `从简授权未完成：${desc}` };
  }

  if (!code) {
    return { handled: false, ok: false };
  }

  const savedState = sessionStorage.getItem(STORAGE_STATE);
  const codeVerifier = sessionStorage.getItem(STORAGE_VERIFIER);

  cleanOAuthParamsFromUrl();
  sessionStorage.removeItem(STORAGE_STATE);
  sessionStorage.removeItem(STORAGE_VERIFIER);

  if (!savedState || !codeVerifier || state !== savedState) {
    return {
      handled: true,
      ok: false,
      error: '登录状态校验失败（state 或 PKCE 不匹配），请重新点击登录。',
    };
  }

  try {
    const tokenEndpoint = `${CONGJIAN_ORIGIN}/api/sites/oauth/token?slug=${encodeURIComponent(SITE_SLUG)}`;
    const res = await fetch(tokenEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code,
        code_verifier: codeVerifier,
      }),
    });

    const data = await res.json().catch(() => ({}));
    const token = data.token || data.access_token || '';
    const user = data.user || data.profile || {};

    if (!res.ok || !token) {
      const msg = data.message || data.error || `授权换票失败 (HTTP ${res.status})`;
      return { handled: true, ok: false, error: msg };
    }

    sessionStorage.setItem(STORAGE_TOKEN, token);
    sessionStorage.setItem(STORAGE_USER, JSON.stringify(user));
    trackEvent('sso_login_success', 'oauth_callback', SITE_SLUG);
    return { handled: true, ok: true, user };
  } catch (err) {
    return {
      handled: true,
      ok: false,
      error: `网络异常，无法完成从简授权：${err?.message || '请稍后重试'}`,
    };
  }
}

// ============================================================================
// Backend Health Probe & Usage Telemetry
// ============================================================================

export async function probeBackendHealth() {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), 4500) : null;
  try {
    const res = await fetch('/api/health', {
      method: 'GET',
      cache: 'no-store',
      signal: controller ? controller.signal : undefined,
    });
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    if (!res.ok || !ct.includes('application/json')) {
      setBackendAvailable(false);
      return { ok: false };
    }
    const data = await res.json().catch(() => null);
    if (data && data.ok) {
      setBackendAvailable(true);
      return {
        ok: true,
        version: data.version || '1.0.0',
        stats: data.stats || { users: 0, notes: 0, aiCalls: 0 },
      };
    }
    setBackendAvailable(false);
    return { ok: false };
  } catch {
    setBackendAvailable(false);
    return { ok: false };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export function appendLocalUsageEvent(evt) {
  try {
    const raw = localStorage.getItem(LS_USAGE_KEY);
    const list = raw ? JSON.parse(raw) : [];
    const safeList = Array.isArray(list) ? list : [];
    safeList.unshift({
      id: Date.now(),
      userSub: evt.userSub || 'guest',
      action: evt.action || 'research',
      model: evt.model || 'platform-ai',
      charsIn: Math.max(0, Math.round(Number(evt.charsIn) || 0)),
      charsOut: Math.max(0, Math.round(Number(evt.charsOut) || 0)),
      topicId: evt.topicId || '',
      createdAt: new Date().toISOString().replace('T', ' ').slice(0, 19),
    });
    localStorage.setItem(LS_USAGE_KEY, JSON.stringify(safeList.slice(0, 200)));
  } catch {
    // ignore storage quota errors
  }
}

export async function recordUsage({
  action = 'research',
  model = 'platform-ai',
  charsIn = 0,
  charsOut = 0,
  topicId = '',
} = {}) {
  const auth = getAuthState();
  const payload = {
    userSub: auth.userSub,
    action,
    model: model || 'platform-ai',
    charsIn: Math.max(0, Math.round(charsIn)),
    charsOut: Math.max(0, Math.round(charsOut)),
    topicId: topicId || '',
  };

  // Always persist locally first so offline / transient errors never lose usage telemetry
  appendLocalUsageEvent(payload);

  if (!backendAvailable) {
    return;
  }

  try {
    await fetch('/api/usage', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Visitor-Sub': auth.userSub,
      },
      body: JSON.stringify(payload),
    });
  } catch {
    // Already persisted locally
  }
}

// ============================================================================
// Dual-Channel Streaming AI Caller
// ============================================================================

export class PlatformAiError extends Error {
  constructor(
    message,
    {
      code = 'AI_ERROR',
      status = 0,
      rechargeUrl = '',
      requestedModel = '',
      model = '',
      finishReason = '',
    } = {}
  ) {
    super(message);
    this.name = 'PlatformAiError';
    this.code = code;
    this.status = status;
    this.rechargeUrl = rechargeUrl;
    this.requestedModel = requestedModel;
    this.model = model;
    this.finishReason = finishReason;
  }
}

function firstNonEmpty(...vals) {
  for (const v of vals) {
    if (typeof v === 'string' && v.length > 0) return v;
  }
  return '';
}

function extractArrayParts(val) {
  if (!Array.isArray(val)) return { text: '', reasoning: '' };
  let text = '';
  let reasoning = '';
  for (const item of val) {
    if (typeof item === 'string') {
      text += item;
      continue;
    }
    if (!item || typeof item !== 'object') continue;
    const itemType = String(item.type || '').toLowerCase();
    if (
      itemType === 'thinking' ||
      itemType === 'reasoning' ||
      itemType === 'thought' ||
      itemType === 'reasoning_text' ||
      itemType === 'summary_text'
    ) {
      reasoning += firstNonEmpty(item.thinking, item.reasoning, item.text, item.content);
    } else {
      text += firstNonEmpty(item.text, item.content, item.value);
    }
  }
  return { text, reasoning };
}

export function extractChunkParts(parsed) {
  if (!parsed || typeof parsed !== 'object') {
    return { text: '', reasoning: '', model: '', finishReason: '', error: '' };
  }

  const model = typeof parsed.model === 'string' ? parsed.model : '';
  const choice = Array.isArray(parsed.choices) ? parsed.choices[0] : null;
  const finishReason = firstNonEmpty(
    typeof choice?.finish_reason === 'string' ? choice.finish_reason : '',
    typeof parsed?.finish_reason === 'string' ? parsed.finish_reason : '',
    typeof parsed?.stop_reason === 'string' ? parsed.stop_reason : ''
  );

  let error = '';
  if (parsed.error || parsed.type === 'error') {
    const errObj = parsed.error && typeof parsed.error === 'object' ? parsed.error : null;
    error =
      firstNonEmpty(
        errObj?.message,
        typeof parsed.error === 'string' ? parsed.error : '',
        parsed.message,
        errObj?.code ? String(errObj.code) : '',
        errObj?.type ? String(errObj.type) : ''
      ) || '模型流式响应返回错误';
  }

  const deltaObj = choice?.delta && typeof choice.delta === 'object' ? choice.delta : null;
  const msgObj = choice?.message && typeof choice.message === 'object' ? choice.message : null;

  const deltaArr = extractArrayParts(deltaObj?.content);
  const msgArr = extractArrayParts(msgObj?.content);
  const rootArr = extractArrayParts(parsed.content);

  const isThinkingBlockDelta =
    parsed.type === 'content_block_delta' && parsed.delta?.type === 'thinking_delta';
  const isTextBlockDelta =
    parsed.type === 'content_block_delta' && parsed.delta?.type === 'text_delta';

  const text = firstNonEmpty(
    typeof deltaObj?.content === 'string' ? deltaObj.content : '',
    deltaArr.text,
    typeof msgObj?.content === 'string' ? msgObj.content : '',
    msgArr.text,
    typeof choice?.text === 'string' ? choice.text : '',
    parsed.type === 'response.output_text.delta' && typeof parsed.delta === 'string'
      ? parsed.delta
      : '',
    isTextBlockDelta && typeof parsed.delta?.text === 'string' ? parsed.delta.text : '',
    !isThinkingBlockDelta && typeof parsed.delta?.text === 'string' ? parsed.delta.text : '',
    typeof parsed.output_text === 'string' ? parsed.output_text : '',
    typeof parsed.content === 'string' ? parsed.content : '',
    rootArr.text
  );

  const reasoning = firstNonEmpty(
    typeof deltaObj?.reasoning_content === 'string' ? deltaObj.reasoning_content : '',
    typeof deltaObj?.reasoning === 'string' ? deltaObj.reasoning : '',
    typeof deltaObj?.thinking === 'string' ? deltaObj.thinking : '',
    typeof deltaObj?.thought === 'string' ? deltaObj.thought : '',
    typeof msgObj?.reasoning_content === 'string' ? msgObj.reasoning_content : '',
    typeof msgObj?.reasoning === 'string' ? msgObj.reasoning : '',
    typeof msgObj?.thinking === 'string' ? msgObj.thinking : '',
    typeof msgObj?.thought === 'string' ? msgObj.thought : '',
    isThinkingBlockDelta && typeof parsed.delta?.thinking === 'string' ? parsed.delta.thinking : '',
    parsed.type === 'response.reasoning_summary_text.delta' && typeof parsed.delta === 'string'
      ? parsed.delta
      : '',
    typeof parsed.reasoning_content === 'string' ? parsed.reasoning_content : '',
    typeof parsed.reasoning === 'string' ? parsed.reasoning : '',
    typeof parsed.thinking === 'string' ? parsed.thinking : '',
    deltaArr.reasoning,
    msgArr.reasoning,
    rootArr.reasoning
  );

  return { text, reasoning, model, finishReason, error };
}

function findTrailingTagPrefixLen(str, tag) {
  const lower = str.toLowerCase();
  const maxCheck = Math.min(lower.length, tag.length - 1);
  for (let len = maxCheck; len >= 1; len -= 1) {
    if (lower.endsWith(tag.slice(0, len))) {
      return len;
    }
  }
  return 0;
}

function createThinkSplitter({ onText, onReasoning }) {
  const OPEN_TAG = '<think>';
  const CLOSE_TAG = '</think>';
  let inThink = false;
  let pending = '';

  const pushTextChunk = (chunk) => {
    if (!chunk) return;
    let buf = pending + chunk;
    pending = '';

    while (buf.length > 0) {
      if (!inThink) {
        const lower = buf.toLowerCase();
        const openIdx = lower.indexOf(OPEN_TAG);
        if (openIdx !== -1) {
          const before = buf.slice(0, openIdx);
          if (before) onText(before);
          buf = buf.slice(openIdx + OPEN_TAG.length);
          inThink = true;
          continue;
        }
        const tailLen = findTrailingTagPrefixLen(buf, OPEN_TAG);
        if (tailLen > 0) {
          const safe = buf.slice(0, buf.length - tailLen);
          if (safe) onText(safe);
          pending = buf.slice(buf.length - tailLen);
        } else {
          onText(buf);
        }
        break;
      } else {
        const lower = buf.toLowerCase();
        const closeIdx = lower.indexOf(CLOSE_TAG);
        if (closeIdx !== -1) {
          const before = buf.slice(0, closeIdx);
          if (before) onReasoning(before);
          buf = buf.slice(closeIdx + CLOSE_TAG.length);
          inThink = false;
          continue;
        }
        const tailLen = findTrailingTagPrefixLen(buf, CLOSE_TAG);
        if (tailLen > 0) {
          const safe = buf.slice(0, buf.length - tailLen);
          if (safe) onReasoning(safe);
          pending = buf.slice(buf.length - tailLen);
        } else {
          onReasoning(buf);
        }
        break;
      }
    }
  };

  const flush = () => {
    if (!pending) return;
    const rem = pending;
    pending = '';
    if (inThink) {
      onReasoning(rem);
    } else {
      onText(rem);
    }
  };

  return { pushTextChunk, flush };
}

async function consumeChatStreamResponse(res, fallbackModel, callbacks = {}) {
  const onDelta = typeof callbacks === 'function' ? callbacks : callbacks?.onDelta;
  const onReasoning = typeof callbacks === 'object' ? callbacks?.onReasoning : undefined;

  const contentType = (res.headers.get('content-type') || '').toLowerCase();
  let fullText = '';
  let fullReasoning = '';
  let detectedModel = fallbackModel || 'platform-ai';
  let finishReason = '';
  let streamError = '';

  const emitText = (delta) => {
    if (!delta) return;
    // Strip leading newlines immediately following a </think> block when text is still empty
    const cleanDelta = !fullText && fullReasoning ? delta.replace(/^\s+/, '') : delta;
    if (!cleanDelta) return;
    fullText += cleanDelta;
    if (typeof onDelta === 'function') {
      onDelta(cleanDelta, fullText);
    }
  };

  const emitReasoning = (delta) => {
    if (!delta) return;
    fullReasoning += delta;
    if (typeof onReasoning === 'function') {
      onReasoning(delta, fullReasoning);
    }
  };

  const splitter = createThinkSplitter({
    onText: emitText,
    onReasoning: emitReasoning,
  });

  const applyParsedChunk = (parsed) => {
    const parts = extractChunkParts(parsed);
    if (parts.model) detectedModel = parts.model;
    if (parts.finishReason) finishReason = parts.finishReason;
    if (parts.error && !streamError) streamError = parts.error;
    if (parts.reasoning) emitReasoning(parts.reasoning);
    if (parts.text) splitter.pushTextChunk(parts.text);
  };

  if (contentType.includes('text/html')) {
    throw new PlatformAiError(
      '当前边缘节点未挂载模型接口（返回了网页而非流式响应），请打开「账号与模型接口」填入兼容 API。',
      { code: 'EDGE_AI_UNAVAILABLE', status: res.status }
    );
  }

  if (contentType.includes('application/json') || !res.body) {
    const payload = await res.json().catch(() => ({}));
    applyParsedChunk(payload);
    splitter.flush();
    return {
      text: fullText,
      reasoning: fullReasoning,
      model: detectedModel,
      finishReason,
      streamError,
    };
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';
  let rawWhole = '';
  let sawSseData = false;

  const processLine = (rawLine) => {
    const line = rawLine.trim();
    if (!line || line.startsWith(':')) return;
    if (!line.startsWith('data:')) return;
    sawSseData = true;
    const dataStr = line.slice(5).trim();
    if (!dataStr || dataStr === '[DONE]') return;

    try {
      const parsed = JSON.parse(dataStr);
      applyParsedChunk(parsed);
    } catch {
      // Ignore partial or keepalive lines
    }
  };

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    const decoded = decoder.decode(value, { stream: true });
    if (rawWhole.length < 65536) rawWhole += decoded;
    buffer += decoded;
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() || '';
    for (const line of lines) {
      processLine(line);
    }
  }
  const tail = decoder.decode();
  if (rawWhole.length < 65536) rawWhole += tail;
  buffer += tail;
  if (buffer.trim()) {
    for (const line of buffer.split(/\r?\n/)) {
      processLine(line);
    }
  }

  // Fallback if upstream returned plain JSON body without SSE data: prefix
  if (!sawSseData && !fullText && !fullReasoning && !streamError) {
    const trimmed = rawWhole.trim();
    if (trimmed.startsWith('{')) {
      try {
        const parsed = JSON.parse(trimmed);
        applyParsedChunk(parsed);
      } catch {
        // ignore
      }
    }
  }

  splitter.flush();

  return {
    text: fullText,
    reasoning: fullReasoning,
    model: detectedModel,
    finishReason,
    streamError,
  };
}

async function readErrorDetail(res) {
  let errDetail = '';
  try {
    const clone = typeof res.clone === 'function' ? res.clone() : res;
    const errJson = await clone.json();
    errDetail =
      errJson?.error?.message ||
      (typeof errJson?.error === 'string' ? errJson.error : '') ||
      errJson?.message ||
      '';
  } catch {
    try {
      errDetail = await res.text();
    } catch {
      errDetail = '';
    }
  }
  return String(errDetail || '').trim();
}

/**
 * Dual-channel AI streaming caller:
 * - Respects user's preferredChannel ('auto' | 'sso' | 'custom') and model selection
 * - Supports reasoning_content / reasoning / thinking / <think> / array content / stream errors
 * - Automatic max_tokens removal retry (HTTP 400) & non-streaming fallback on empty 200 SSE
 */
export async function callPlatformAiStream({
  messages,
  temperature = 0.45,
  maxTokens = 4096,
  model,
  channel,
  action = 'research',
  topicId = '',
  onDelta,
  onReasoning,
  onDone,
  signal,
} = {}) {
  const auth = getAuthState();
  const custom = getCustomAiConfig();
  const prefs = getAiModelPrefs();

  if (!auth.loggedIn && !custom.configured) {
    throw new PlatformAiError(
      '请先登录从简账号，或在右上角「账号与模型接口」中填入 OpenAI 兼容 API Key。',
      { code: 'AUTH_REQUIRED', status: 401 }
    );
  }

  const desiredChannel = channel || prefs.preferredChannel || 'auto';
  let targetChannel = 'none';
  if (desiredChannel === 'custom') {
    if (custom.configured) targetChannel = 'custom';
    else if (auth.loggedIn) targetChannel = 'sso';
  } else if (desiredChannel === 'sso') {
    if (auth.loggedIn) targetChannel = 'sso';
    else if (custom.configured) targetChannel = 'custom';
  } else {
    if (auth.loggedIn) targetChannel = 'sso';
    else if (custom.configured) targetChannel = 'custom';
  }

  if (targetChannel === 'none') {
    throw new PlatformAiError('暂无可用的模型通道，请登录从简或配置兼容 API。', {
      code: 'AUTH_REQUIRED',
      status: 401,
    });
  }

  const charsIn = Array.isArray(messages)
    ? messages.reduce((sum, m) => sum + String(m?.content || '').length, 0)
    : 0;

  let res = null;
  let usedChannel = targetChannel;
  let requestedModel = '';
  let fallbackModelName = 'platform-ai';
  let includeMaxTokens = Number(maxTokens) > 0;
  let activeEndpoint = '';
  let activeHeaders = {};

  const buildPayload = ({ stream = true, withMaxTokens = includeMaxTokens } = {}) => {
    const body = {
      messages,
      stream,
      temperature,
    };
    if (withMaxTokens && Number(maxTokens) > 0) {
      body.max_tokens = Math.round(Number(maxTokens));
    }
    if (usedChannel === 'sso') {
      if (requestedModel) {
        body.model = requestedModel;
      }
    } else {
      body.model = requestedModel || 'gpt-4o-mini';
    }
    return body;
  };

  const doFetch = async ({ stream = true, withMaxTokens = includeMaxTokens } = {}) => {
    return fetch(activeEndpoint, {
      method: 'POST',
      headers: activeHeaders,
      body: JSON.stringify(buildPayload({ stream, withMaxTokens })),
      signal,
    });
  };

  // Channel 1: Platform SSO Proxy
  if (targetChannel === 'sso' && auth.loggedIn && auth.token) {
    usedChannel = 'sso';
    requestedModel =
      model !== undefined ? String(model || '').trim() : String(prefs.ssoModel || '').trim();
    fallbackModelName = requestedModel || 'platform-ai';
    activeEndpoint = '/__oc_site_ai/v1/chat/completions';
    activeHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${auth.token}`,
    };

    try {
      const proxyRes = await doFetch({ stream: true, withMaxTokens: includeMaxTokens });
      const ct = (proxyRes.headers.get('content-type') || '').toLowerCase();
      const edgeUnavailable =
        ct.includes('text/html') ||
        proxyRes.status === 405 ||
        proxyRes.status === 501 ||
        (proxyRes.status === 404 && !requestedModel && !ct.includes('application/json'));

      if (edgeUnavailable) {
        if (desiredChannel === 'auto' && custom.configured) {
          res = null;
          targetChannel = 'custom';
        } else {
          throw new PlatformAiError(
            '当前边缘节点尚未挂载 `/__oc_site_ai` 代理，请在「账号与模型接口」填入兼容 API 地址与 Key 后立即使用。',
            { code: 'EDGE_AI_UNAVAILABLE', status: proxyRes.status }
          );
        }
      } else {
        res = proxyRes;
      }
    } catch (err) {
      if (err?.name === 'AbortError') {
        throw new PlatformAiError('已中断本次推演生成。', { code: 'ABORTED' });
      }
      if (err instanceof PlatformAiError) throw err;
      if (desiredChannel === 'auto' && custom.configured) {
        res = null;
        targetChannel = 'custom';
      } else {
        throw new PlatformAiError(`连接平台模型服务失败：${err?.message || '请检查网络'}`, {
          code: 'NETWORK_ERROR',
        });
      }
    }
  }

  // Channel 2: User-configured OpenAI-compatible API
  if (!res && targetChannel === 'custom' && custom.configured) {
    usedChannel = 'custom';
    requestedModel =
      model !== undefined && String(model).trim()
        ? String(model).trim()
        : custom.model || 'gpt-4o-mini';
    fallbackModelName = requestedModel;
    activeEndpoint = resolveChatCompletionsEndpoint(custom.baseUrl);
    activeHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${custom.apiKey}`,
    };

    try {
      res = await doFetch({ stream: true, withMaxTokens: includeMaxTokens });
    } catch (err) {
      if (err?.name === 'AbortError') {
        throw new PlatformAiError('已中断本次推演生成。', { code: 'ABORTED' });
      }
      throw new PlatformAiError(
        `无法连接自定义模型接口（${activeEndpoint}）：${err?.message || '请检查 Base URL 与跨域设置'}`,
        { code: 'NETWORK_ERROR' }
      );
    }
  }

  if (!res) {
    throw new PlatformAiError('暂无可用的模型通道，请登录从简或配置兼容 API。', {
      code: 'AUTH_REQUIRED',
    });
  }

  // If HTTP 400 mentions max_tokens, automatically retry once without max_tokens
  if (res.status === 400 && includeMaxTokens) {
    const firstErrDetail = await readErrorDetail(res);
    if (/max_tokens/i.test(firstErrDetail)) {
      includeMaxTokens = false;
      try {
        res = await doFetch({ stream: true, withMaxTokens: false });
      } catch (err) {
        if (err?.name === 'AbortError') {
          throw new PlatformAiError('已中断本次推演生成。', { code: 'ABORTED' });
        }
        throw new PlatformAiError(`重试模型接口失败：${err?.message || '请稍后重试'}`, {
          code: 'NETWORK_ERROR',
        });
      }
    } else if (usedChannel === 'sso' && requestedModel) {
      throw new PlatformAiError(
        `指定模型「${requestedModel}」不可用或参数不兼容 (HTTP 400)${firstErrDetail ? `：${firstErrDetail}` : ''}。`,
        { code: 'MODEL_UNAVAILABLE', status: 400, requestedModel }
      );
    } else {
      throw new PlatformAiError(
        firstErrDetail || '模型接口请求参数错误 (HTTP 400)，请检查配置或切换模型重试。',
        { code: 'HTTP_ERROR', status: 400 }
      );
    }
  }

  if (res.status === 401) {
    if (usedChannel === 'sso') {
      try {
        sessionStorage.removeItem(STORAGE_TOKEN);
        sessionStorage.removeItem(STORAGE_USER);
      } catch {
        // ignore
      }
      throw new PlatformAiError('从简账号授权已过期，请重新登录后再调用平台模型。', {
        code: 'AUTH_EXPIRED',
        status: 401,
      });
    }
    throw new PlatformAiError('自定义模型 API Key 鉴权失败 (HTTP 401)，请检查配置。', {
      code: 'CUSTOM_AUTH_ERROR',
      status: 401,
    });
  }

  if (res.status === 402 || res.status === 429) {
    const rechargeUrl = buildCongjianUrl('quota_tip');
    trackEvent('ai_quota_limit', action, String(res.status));
    const msg =
      res.status === 402
        ? '当前账号 AI 额度不足，请前往从简补充额度后继续推演。'
        : '当前请求频率过高或额度受限，请稍候重试，或前往从简升级套餐。';
    throw new PlatformAiError(msg, {
      code: 'QUOTA_EXCEEDED',
      status: res.status,
      rechargeUrl,
    });
  }

  if (!res.ok) {
    const errDetail = await readErrorDetail(res);
    if (usedChannel === 'sso' && requestedModel && [400, 403, 404].includes(res.status)) {
      throw new PlatformAiError(
        `指定模型「${requestedModel}」暂不可用或无权调用 (HTTP ${res.status})${errDetail ? `：${errDetail}` : ''}。可点击下方按钮切回平台默认模型重试。`,
        { code: 'MODEL_UNAVAILABLE', status: res.status, requestedModel }
      );
    }
    throw new PlatformAiError(
      errDetail || `模型接口请求失败 (HTTP ${res.status})，请检查配置或稍后重试。`,
      { code: 'HTTP_ERROR', status: res.status }
    );
  }

  let fullText = '';
  let fullReasoning = '';
  let detectedModel = fallbackModelName;
  let finishReason = '';
  let streamError = '';

  try {
    const streamed = await consumeChatStreamResponse(res, fallbackModelName, {
      onDelta,
      onReasoning,
    });
    fullText = streamed.text;
    fullReasoning = streamed.reasoning;
    detectedModel = streamed.model;
    finishReason = streamed.finishReason;
    streamError = streamed.streamError;
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw new PlatformAiError('已中断本次推演生成。', { code: 'ABORTED' });
    }
    if (err instanceof PlatformAiError) throw err;
    throw new PlatformAiError(`流式读取中断：${err?.message || '请重试'}`, {
      code: 'STREAM_ERROR',
    });
  }

  // Non-streaming automatic fallback when stream: true returned HTTP 200 with 0 output
  if (!fullText.trim() && !fullReasoning.trim() && !streamError && !(signal && signal.aborted)) {
    try {
      const nonStreamRes = await doFetch({ stream: false, withMaxTokens: includeMaxTokens });
      if (nonStreamRes.ok) {
        const fallbackParsed = await consumeChatStreamResponse(nonStreamRes, detectedModel, {
          onDelta,
          onReasoning,
        });
        fullText = fallbackParsed.text;
        fullReasoning = fallbackParsed.reasoning;
        detectedModel = fallbackParsed.model || detectedModel;
        finishReason = fallbackParsed.finishReason || finishReason;
        streamError = fallbackParsed.streamError || streamError;
      }
    } catch (err) {
      if (err?.name === 'AbortError') {
        throw new PlatformAiError('已中断本次推演生成。', { code: 'ABORTED' });
      }
      // Keep original empty/error handling below
    }
  }

  const hasText = Boolean(fullText && fullText.trim());
  const hasReasoning = Boolean(fullReasoning && fullReasoning.trim());

  if (!hasText && !hasReasoning) {
    if (streamError) {
      throw new PlatformAiError(
        `模型流内返回错误（model: ${detectedModel}${finishReason ? `, finish_reason: ${finishReason}` : ''}）：${streamError}`,
        { code: 'STREAM_ERROR', model: detectedModel, finishReason }
      );
    }
    throw new PlatformAiError(
      `模型返回了空内容（model: ${detectedModel}${finishReason ? `, finish_reason: ${finishReason}` : ''}），已自动尝试非流式回退仍无正文输出。请重试或切换其他模型。`,
      { code: 'EMPTY_RESPONSE', model: detectedModel, finishReason }
    );
  }

  const reasoningOnly = !hasText && hasReasoning;

  recordUsage({
    action,
    model: detectedModel,
    charsIn,
    charsOut: fullText.length || fullReasoning.length,
    topicId,
  });
  trackEvent('platform_ai_call', action, detectedModel);

  const result = {
    text: fullText,
    reasoning: fullReasoning,
    reasoningOnly,
    finishReason,
    model: detectedModel,
    channel: usedChannel,
  };
  if (typeof onDone === 'function') {
    onDone(result);
  }
  return result;
}

/**
 * Robustly extracts JSON object/array from LLM outputs that may include
 * markdown code fences, thinking tags, or brief prose wrappers.
 */
export function extractJsonFromAiText(rawText) {
  if (!rawText || typeof rawText !== 'string') {
    throw new Error('模型返回内容为空');
  }
  let cleaned = rawText
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .trim();

  const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch && fenceMatch[1]) {
    cleaned = fenceMatch[1].trim();
  }

  const tryParse = (str) => {
    try {
      return JSON.parse(str);
    } catch {
      const relaxed = str.replace(/,\s*([}\]])/g, '$1');
      return JSON.parse(relaxed);
    }
  };

  try {
    return tryParse(cleaned);
  } catch {
    const firstObj = cleaned.indexOf('{');
    const lastObj = cleaned.lastIndexOf('}');
    const firstArr = cleaned.indexOf('[');
    const lastArr = cleaned.lastIndexOf(']');

    const candidates = [];
    if (firstObj !== -1 && lastObj > firstObj) {
      candidates.push(cleaned.slice(firstObj, lastObj + 1));
    }
    if (firstArr !== -1 && lastArr > firstArr) {
      candidates.push(cleaned.slice(firstArr, lastArr + 1));
    }

    for (const candidate of candidates) {
      try {
        return tryParse(candidate);
      } catch {
        // continue
      }
    }
    throw new Error('无法解析模型返回的 JSON 结构，请重试。');
  }
}
