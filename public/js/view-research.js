// 数理经纬 · AxiomForge V4.0 — 本平台 AI 科研深化工作台 (5 模式含苏格拉底教练 + SSE 流式推导 + 草稿逐行审计 + 站内上下文胶囊 + 云端科研笔记归档)
import { TOPICS, PILLARS } from './data/curriculum-data.js';
import { renderMarkdownMath, renderInlineMathText, renderLatex } from './math-render.js';
import {
  callPlatformAiStream,
  getAiChannelState,
  startSsoLogin,
  PlatformAiError,
  buildCongjianUrl,
  getPlatformModelCatalog,
  getPlatformModelCatalogMeta,
  fetchPlatformModelCatalog,
  getAiModelPrefs,
  saveAiModelPrefs,
  saveCustomAiConfig,
} from './sso-ai.js';
import { store } from './store.js';
import {
  SOCRATIC_MODE_DEF,
  createSocraticSession,
  advanceSocraticSession,
  buildSocraticSystemPrompt,
  buildDraftAuditPrompt,
  parseCoachMetaAndClean,
  renderSocraticHeader,
  highlightAuditTagsHtml,
} from './core/socratic-coach.js';

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatDateShort(iso) {
  if (!iso) return '刚刚';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso).slice(0, 16);
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${m}-${day} ${hh}:${mm}`;
  } catch {
    return '刚刚';
  }
}

export const RESEARCH_MODES = [
  {
    id: 'theorem',
    icon: '📐',
    name: '定理深推与直觉重构',
    shortName: '定理深推',
    desc: '拆解证明动机、几何/物理直觉与边界条件',
    temperature: 0.35,
    systemPrompt: `你是「数理经纬 · AxiomForge」的首席数学研究导师。你的任务是帮助学习者与科研工作者深刻理解数学定理的本质，而不止步于机械背诵。
请遵循以下输出规范：
1. 结构清晰，使用 Markdown 标题分段：**核心直觉图像** → **形式化表述与核心公式** → **证明骨架与关键转折点** → **边界条件与失效反例** → **现代科研延伸**。
2. 所有数学公式务必使用标准 LaTeX：行内公式用 $...$，独立块级公式用 $$...$$，严禁出现未闭合的 $ 或乱码。
3. 语言凝练严谨、富有启发感，善用类比与低维特例揭示高维本质。`,
    starters: [
      '请从几何旋转与能量守恒直觉出发，深推奇异值分解 SVD 与特征值分解的本质区别',
      '为什么 Stokes 定理能够统一微积分基本定理、Green 公式与 Gauss 散度定理？请用微分形式拆解',
      '请讲透香农熵与 KL 散度的信息几何直觉，并推导 Gibbs 不等式',
    ],
  },
  {
    id: 'modeling',
    icon: '🧭',
    name: '科研问题数学建模顾问',
    shortName: '数学建模',
    desc: '将现实/课题难题转化为状态变量、目标泛函与求解框架',
    temperature: 0.45,
    systemPrompt: `你是「数理经纬 · AxiomForge」的应用数学与科学计算建模顾问。你的专长是将模糊复杂的现实世界或跨学科科研课题，转化为严谨、可求解的数学模型。
请按以下结构提供可落地的建模方案：
1. **现实问题结构化**：明确状态变量、控制变量、观测噪声与系统边界（用 Markdown 表格列出符号与物理量纲）。
2. **数学抽象与控制方程**：给出核心方程/变分目标/概率图模型（规范使用 $...$ 与 $$...$$ LaTeX）。
3. **备选数学框架对比**：对比至少 2 种候选方法（如凸优化 vs 贝叶斯推断 vs 偏微分方程）的精度、复杂度与前提假设。
4. **数值求解与实验验证路线**：给出具体算法选择、收敛性监控指标与消融检验思路。`,
    starters: [
      '我有一组带稀疏观测与强噪声的多传感器时序数据，该如何构建卡尔曼滤波或变分同化模型？',
      '如何把「城市应急物资调度与动态路网拥堵」建模为一个可高效求解的凸优化 / 图流问题？',
      '在单细胞测序高维点云数据中，如何结合流形学习与持续同调（TDA）提取稳健的拓扑特征？',
    ],
  },
  {
    id: 'transfer',
    icon: '🔗',
    name: '跨学科方法迁移器',
    shortName: '跨界迁移',
    desc: '识别不同领域间的数学同构，将经典定理迁移至新课题',
    temperature: 0.55,
    systemPrompt: `你是「数理经纬 · AxiomForge」的跨学科数学迁移架构师，擅长发现不同科学与工程领域背后的深层数学同构（Isomorphism）。
请按以下结构展开高价值迁移分析：
1. **源领域数学内核提纯**：剥离源问题的领域外壳，提炼出普适的算子、空间或对称结构（使用标准 LaTeX $...$ / $$...$$）。
2. **跨域结构映射表**：用 Markdown 表格逐一映射「源领域概念 ↔ 目标领域对象 ↔ 数学对应物」。
3. **迁移落地的 3 个关键假设审计**：指出哪些假设在目标领域成立、哪些会破裂以及对应的修正手段。
4. **可检验的创新科研假设**：提出 2–3 条具体可写进论文或实验计划的迁移切入点。`,
    starters: [
      '把「拉东变换与压缩感知 L1 稀疏恢复」的数学机制迁移到工业无损探伤或无线信道估计中，该如何设计？',
      '如何将「最优传输（Wasserstein 距离）」从经典物流运输迁移到生成式 AI 分布对齐与医学图像配准？',
      '把「传染病动力学 SIR 仓室模型」迁移到社交网络谣言扩散或金融流动性危机传导，核心参数如何重构？',
    ],
  },
  {
    id: 'audit',
    icon: '📝',
    name: '推导核验与反例审计',
    shortName: '推导审计',
    desc: '逐行审查推导漏洞、隐含假设，并构造锋利反例',
    temperature: 0.25,
    systemPrompt: `你是「数理经纬 · AxiomForge」的严谨审稿人与形式化推导审计专家。你的职责是对用户给出的推导过程、猜想或错题误区进行手术刀式核验。
请严格遵循以下审计流程：
1. **结论速判**：明确指出原陈述或推导是「成立 / 条件成立 / 存在逻辑漏洞」。
2. **逐行隐含假设审查**：核查光滑性、凸性、紧性、绝对收敛、可交换极限、满秩或独立性等易被忽略的前提（使用标准 LaTeX $...$ / $$...$$）。
3. **锋利反例构造**：当某条件缺失时，给出一个最简明、可手算验证的反例。
4. **修复后的严谨表述与直观记忆锚点**：给出严密无误的完整推导与防踩坑口诀。`,
    starters: [
      '请审计这个常见误区：「只要函数在每一点的偏导数都存在，该函数就在该点连续且可微」，并构造最简反例',
      '请核验在非凸优化中，满足 KKT 条件是否一定意味着局部最优解？需要补充哪些二阶或约束规范条件？',
      '两个随机变量的协方差为零一定独立吗？在什么分布族下「不相关」才等价于「独立」？',
    ],
  },
  {
    ...SOCRATIC_MODE_DEF,
    temperature: 0.3,
    systemPrompt: '',
    starters: [
      '我想从第一性原理自己推一遍「为什么群定义必须要求结合律与逆元」，请从 S0 摸底开始反问我，不要剧透答案',
      '我在证明「一致连续必连续但反之不成立」时卡住了，请用 0 级提示引导我自己构造最简反例',
      '我想验证中心极限定理为何在柯西分布上失效，请带我从特征函数与矩条件一步步自己推演',
    ],
  },
];

const SOURCE_LABELS = {
  topic: '专题精讲上下文',
  history: '数学史脉上下文',
  case: '跨界案例上下文',
  dojo: '道场错题上下文',
  lab_poe: '仿真实验 POE 快照',
  note: '科研笔记续写',
  custom: '自定义研读上下文',
};

function getModeById(id) {
  return RESEARCH_MODES.find((m) => m.id === id) || RESEARCH_MODES[0];
}

function buildContextSuggestions(ctx, modeId) {
  if (Array.isArray(ctx?.suggestions) && ctx.suggestions.length >= 2) {
    return ctx.suggestions.slice(0, 3);
  }
  const title = ctx?.title || '当前主题';
  if (modeId === 'modeling') {
    return [
      `如何将「${title}」转化为可数值求解的现代科研数学模型？`,
      `列出「${title}」的核心状态变量、约束条件与 2 种求解框架对比`,
      `面对强噪声与稀疏观测时，如何对「${title}」做稳健化改造？`,
    ];
  }
  if (modeId === 'transfer') {
    return [
      `「${title}」背后的数学同构可以迁移到哪些前沿跨学科领域？`,
      `用映射表对比「${title}」在原始学科与 AI/工程领域的结构对应`,
      `将「${title}」跨界迁移时，最容易失效的 3 个隐含假设是什么？`,
    ];
  }
  if (modeId === 'audit') {
    return [
      `逐行核验「${title}」的关键假设，并构造条件失效时的最简反例`,
      `研习与应用「${title}」最常见的 3 个数学陷阱与避坑口诀`,
      `推广到无穷维或非线性场景时，哪些经典结论会破裂？`,
    ];
  }
  if (modeId === 'socratic') {
    return [
      `请针对「${title}」从 S0 摸底开始，向我提出第 1 个公理级核心反问（不要直接给证明）`,
      `如果删去「${title}」中的某条关键公理，引导我自己猜想哪个定理会最先崩塌`,
      `让我先写下对「${title}」的一段推导思路，再请你逐行审计 [OK]/[GAP]/[FALLACY]`,
    ];
  }
  return [
    `用几何与物理直觉重构「${title}」，拆解最关键的证明转折点`,
    `给出「${title}」的完整公式推演与一个可手算的低维数值示例`,
    `「${title}」如何衔接当代科研前沿与高维建模突破？`,
  ];
}

export function initResearchView(rootEl, nav) {
  const topicMap = new Map(TOPICS.map((t) => [t.id, t]));
  const pillarMap = new Map(PILLARS.map((p) => [p.id, p]));

  const state = {
    mode: 'theorem',
    context: null,
    socraticSession: createSocraticSession(),
    draftAuditText: '',
    messages: [],
    draft: '',
    streaming: false,
    abortController: null,
    noteSearch: '',
    selectedNoteId: null,
    rafPending: false,
    reasoningRafPending: false,
    customModelEditing: false,
    customModelDraft: '',
  };

  function ensureSocraticSession(reset = false) {
    if (reset || !state.socraticSession) {
      state.socraticSession = createSocraticSession(state.context || {});
    }
    return state.socraticSession;
  }

  function formatAssistantHtml(rawText, modeId) {
    const cleaned = parseCoachMetaAndClean(rawText).cleanText;
    const html = renderMarkdownMath(cleaned);
    return modeId === 'socratic' || modeId === 'audit' ? highlightAuditTagsHtml(html) : html;
  }

  function buildSystemPrompt() {
    if (state.mode === 'socratic') {
      return buildSocraticSystemPrompt(ensureSocraticSession(false));
    }
    const modeObj = getModeById(state.mode);
    let sys = modeObj.systemPrompt;
    if (state.context) {
      const ctxParts = [
        `\n\n【当前站内研读上下文】`,
        `来源：${SOURCE_LABELS[state.context.sourceType] || '数理经纬站内研读'}`,
        `标题：${state.context.title || ''}`,
        state.context.subtitle ? `副标题：${state.context.subtitle}` : '',
        state.context.formulaLatex ? `核心公式：$$${state.context.formulaLatex}$$` : '',
        state.context.summary ? `背景摘要：${state.context.summary}` : '',
        state.context.simSnapshot
          ? `仿真 POE 快照：Lab=${state.context.simSnapshot.labId || ''}，预测=${state.context.simSnapshot.prediction ?? ''}，观测=${state.context.simSnapshot.observed ?? ''}`
          : '',
        state.context.mistakeSnapshot
          ? `道场错题诊断：${state.context.mistakeSnapshot.diagnostic || state.context.mistakeSnapshot.trapTag || ''}`
          : '',
        `请紧扣上述上下文展开回答，避免泛泛而谈。`,
      ].filter(Boolean);
      sys += ctxParts.join('\n');
    }
    return sys;
  }

  function formatPlatformModelOptionLabel(m) {
    if (!m) return '';
    if (!m.id) return m.label || '平台默认（自动路由）';
    const costSuffix =
      typeof m.costX === 'number' && Number.isFinite(m.costX) ? ` · x${m.costX}` : '';
    return `${m.label || m.id}${costSuffix}`;
  }

  function buildPlatformOptgroupsHtml({
    catalog,
    valuePrefix = 'sso:',
    selectedModelId = null,
    extraCustomModels = [],
    includeCustomInput = false,
    groupPrefix = '',
  }) {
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
    const autoGroupLabel = groupPrefix ? `${groupPrefix}自动路由` : '从简平台（自动路由）';
    const defaultSelected = selectedModelId === '' ? 'selected' : '';
    html += `<optgroup label="${escapeHtml(autoGroupLabel)}">`;
    html += `<option value="${escapeHtml(`${valuePrefix}`)}" ${defaultSelected}>${escapeHtml(
      defaultItem.label || '平台默认（自动路由）'
    )}</option>`;
    html += `</optgroup>`;

    for (const fam of familyOrder) {
      const items = grouped.get(fam) || [];
      if (items.length === 0) continue;
      const groupLabel = groupPrefix ? `${groupPrefix}${fam}` : fam;
      html += `<optgroup label="${escapeHtml(groupLabel)}">`;
      for (const m of items) {
        const val = `${valuePrefix}${m.id}`;
        const selected = selectedModelId === m.id ? 'selected' : '';
        html += `<option value="${escapeHtml(val)}" ${selected}>${escapeHtml(
          formatPlatformModelOptionLabel(m)
        )}</option>`;
      }
      html += `</optgroup>`;
    }

    if (extraCustomModels.length > 0 || includeCustomInput) {
      html += `<optgroup label="自定义模型">`;
      for (const m of extraCustomModels) {
        const val = `${valuePrefix}${m}`;
        const selected = selectedModelId === m ? 'selected' : '';
        html += `<option value="${escapeHtml(val)}" ${selected}>${escapeHtml(m)}（自定义）</option>`;
      }
      if (includeCustomInput) {
        html += `<option value="__custom_input__">✏️ 自定义模型 ID…</option>`;
      }
      html += `</optgroup>`;
    }

    return html;
  }

  function buildModelSelectOptionsHtml(ch) {
    const prefs = ch.prefs || getAiModelPrefs();
    const custom = ch.custom || {};
    const auth = ch.auth || {};
    const catalog = getPlatformModelCatalog();

    let optionsHtml = '';
    if (ch.channel === 'sso') {
      const curSso = prefs.ssoModel || '';
      const catalogIds = new Set(catalog.map((p) => p.id));
      const extraSso = (prefs.ssoCustomModels || []).filter((m) => m && !catalogIds.has(m));
      if (curSso && !catalogIds.has(curSso) && !extraSso.includes(curSso)) {
        extraSso.unshift(curSso);
      }

      optionsHtml += buildPlatformOptgroupsHtml({
        catalog,
        valuePrefix: 'sso:',
        selectedModelId: curSso,
        extraCustomModels: extraSso,
        includeCustomInput: true,
      });

      if (custom.configured) {
        const customList = Array.from(
          new Set([custom.model || 'gpt-4o-mini', ...(prefs.customModels || [])].filter(Boolean))
        ).slice(0, 20);
        optionsHtml += `<optgroup label="切换至自定义兼容接口">`;
        for (const m of customList) {
          optionsHtml += `<option value="${escapeHtml(`switch:custom:${m}`)}">⚡ 兼容接口 · ${escapeHtml(m)}</option>`;
        }
        optionsHtml += `</optgroup>`;
      }
    } else if (ch.channel === 'custom') {
      const curCustom = custom.model || 'gpt-4o-mini';
      const customList = Array.from(
        new Set([curCustom, ...(prefs.customModels || [])].filter(Boolean))
      );

      optionsHtml += `<optgroup label="自定义兼容接口模型">`;
      for (const m of customList) {
        const val = `custom:${m}`;
        const selected = curCustom === m ? 'selected' : '';
        optionsHtml += `<option value="${escapeHtml(val)}" ${selected}>${escapeHtml(m)}</option>`;
      }
      optionsHtml += `<option value="__custom_input__">✏️ 自定义模型 ID…</option>`;
      optionsHtml += `</optgroup>`;

      if (auth.loggedIn) {
        optionsHtml += buildPlatformOptgroupsHtml({
          catalog,
          valuePrefix: 'switch:sso:',
          selectedModelId: null,
          extraCustomModels: [],
          includeCustomInput: false,
          groupPrefix: '切换回从简 · ',
        });
      }
    }
    return optionsHtml;
  }

  function refreshModelSelectsInPlace() {
    if (state.streaming) return;
    const ch = getAiChannelState();
    if (!ch.ready) return;
    const selects = rootEl.querySelectorAll('[data-res-model-select]');
    if (!selects.length) return;
    const nextHtml = buildModelSelectOptionsHtml(ch);
    selects.forEach((sel) => {
      sel.innerHTML = nextHtml;
    });
  }

  function ensurePlatformModelsSyncedInBackground() {
    if (getPlatformModelCatalogMeta().sessionSynced) return;
    fetchPlatformModelCatalog()
      .then(() => {
        if (!state.streaming && rootEl.classList.contains('active')) {
          refreshModelSelectsInPlace();
        }
      })
      .catch(() => {
        // silent fallback
      });
  }

  function renderModelPicker({ compact = false } = {}) {
    const ch = getAiChannelState();
    if (!ch.ready) return '';
    const optionsHtml = buildModelSelectOptionsHtml(ch);

    return `
      <div class="af-model-picker-wrap${compact ? ' is-compact' : ''}">
        <label class="af-model-picker-label" aria-label="选择回答模型">
          <span class="af-model-picker-icon" aria-hidden="true">🤖</span>
          <select class="af-model-select" data-res-model-select ${state.streaming ? 'disabled' : ''}>
            ${optionsHtml}
          </select>
        </label>
        ${
          state.customModelEditing && !compact
            ? `
          <div class="af-model-custom-row">
            <input
              type="text"
              class="af-input af-model-custom-input"
              placeholder="输入模型 ID（如 deepseek-v4-flash / gpt-6.2-sol）"
              value="${escapeHtml(state.customModelDraft)}"
              data-res-custom-model-input
            />
            <button type="button" class="af-btn af-btn-primary af-btn-xs" data-res-action="confirm-custom-model">应用</button>
            <button type="button" class="af-btn af-btn-ghost af-btn-xs" data-res-action="cancel-custom-model">取消</button>
          </div>
        `
            : ''
        }
      </div>
    `;
  }

  function renderChannelBar() {
    const ch = getAiChannelState();
    const pillCls = ch.ready ? 'ready' : 'warn';
    const dotColor = ch.ready ? 'var(--af-emerald)' : 'var(--af-amber)';
    const labelText =
      ch.channel === 'sso'
        ? `从简平台 · ${ch.auth?.displayName || '已登录'}${ch.activeModel ? ` · ${ch.activeModel}` : ' · 自动路由'}`
        : ch.channel === 'custom'
          ? `兼容 API · ${ch.activeModel || ch.custom?.model || 'custom'}`
          : '未授权模型通道 · 请登录从简或配置兼容 API';

    return `
      <div class="af-res-status-bar">
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;min-width:0;">
          <button type="button" class="af-status-pill ${pillCls}" style="cursor:pointer;" data-res-action="${ch.ready ? 'open-account' : 'sso-login'}">
            <span class="af-dot" style="background:${dotColor};"></span>
            <span>${escapeHtml(labelText)}</span>
          </button>
          ${ch.ready ? renderModelPicker({ compact: false }) : `
            <span style="font-size:12px;color:var(--af-ink-3);">
              免后端密钥硬编码 · 支持从简 SSO 一键授权或自定义兼容接口
            </span>
          `}
        </div>
        <div style="display:flex;align-items:center;gap:8px;flex-shrink:0;">
          ${
            !ch.ready
              ? `<button type="button" class="af-btn af-btn-primary af-btn-xs" data-res-action="sso-login">🔑 一键登录从简</button>`
              : ''
          }
          <button type="button" class="af-btn af-btn-secondary af-btn-xs" data-res-action="open-account">
            ⚙️ ${ch.ready ? '账号与模型接口' : '配置兼容 API'}
          </button>
        </div>
      </div>
    `;
  }

  function renderContextCapsule() {
    if (!state.context) return '';
    const ctx = state.context;
    const suggestions = buildContextSuggestions(ctx, state.mode);
    const topic = ctx.topicId ? topicMap.get(ctx.topicId) : null;

    return `
      <div class="af-res-context-card">
        <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px;">
          <div style="display:flex;align-items:center;flex-wrap:wrap;gap:7px;min-width:0;">
            <span class="af-badge af-badge-accent">${escapeHtml(SOURCE_LABELS[ctx.sourceType] || '研读上下文')}</span>
            <strong style="font-size:14px;color:var(--af-ink);">${escapeHtml(ctx.title || '站内上下文')}</strong>
            ${ctx.subtitle ? `<span style="font-size:12px;color:var(--af-ink-2);">${escapeHtml(ctx.subtitle)}</span>` : ''}
          </div>
          <div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">
            ${
              topic
                ? `<button type="button" class="af-btn af-btn-ghost af-btn-xs" data-res-open-topic="${escapeHtml(topic.id)}">查看专题</button>`
                : ''
            }
            <button type="button" class="af-btn af-btn-ghost af-btn-xs" data-res-action="dismiss-context" aria-label="关闭研读上下文">✕</button>
          </div>
        </div>

        ${
          ctx.summary
            ? `<div style="font-size:12.5px;line-height:1.55;color:var(--af-ink-2);">${renderInlineMathText(ctx.summary)}</div>`
            : ''
        }

        ${
          ctx.simSnapshot
            ? `<div style="display:flex;align-items:center;flex-wrap:wrap;gap:6px;font-size:12px;color:var(--af-ink-2);padding:6px 10px;border-radius:8px;background:var(--af-surface);border:1px solid var(--af-border-strong);">
                <span class="af-badge af-badge-amber">🔮 POE 仿真快照</span>
                <span>Lab: <code>${escapeHtml(ctx.simSnapshot.labId || '')}</code></span>
                ${ctx.simSnapshot.prediction !== null && ctx.simSnapshot.prediction !== undefined ? `<span>先验押注: <strong>${escapeHtml(String(ctx.simSnapshot.prediction))}</strong></span>` : ''}
                ${ctx.simSnapshot.observed !== null && ctx.simSnapshot.observed !== undefined ? `<span>观测: <strong>${escapeHtml(String(ctx.simSnapshot.observed))}</strong></span>` : ''}
                ${Array.isArray(ctx.simSnapshot.togglesOff) && ctx.simSnapshot.togglesOff.length ? `<span>反事实开关: <strong>${escapeHtml(ctx.simSnapshot.togglesOff.join('、'))}</strong></span>` : ''}
              </div>`
            : ''
        }

        ${
          ctx.mistakeSnapshot
            ? `<div style="display:flex;align-items:center;flex-wrap:wrap;gap:6px;font-size:12px;color:var(--af-ink-2);padding:6px 10px;border-radius:8px;background:var(--af-surface);border:1px solid var(--af-crimson-border);">
                <span class="af-badge af-badge-crimson">🔥 道场错题诊断</span>
                ${ctx.mistakeSnapshot.kind ? `<span class="af-badge af-badge-mono">${escapeHtml(ctx.mistakeSnapshot.kind)}</span>` : ''}
                <span>${escapeHtml(ctx.mistakeSnapshot.diagnostic || ctx.mistakeSnapshot.trapTag || '等待苏格拉底溯源定位')}</span>
              </div>`
            : ''
        }

        ${
          ctx.formulaLatex
            ? `<div class="af-formula-box af-formula-box-sm" style="background:var(--af-surface);text-align:center;">${renderLatex(ctx.formulaLatex, true)}</div>`
            : ''
        }

        <div class="af-res-quick-chips">
          ${suggestions
            .map(
              (s) => `
            <button type="button" class="af-chip" style="background:var(--af-surface);" data-res-quick-prompt="${escapeHtml(s)}" ${state.streaming ? 'disabled' : ''}>
              ✦ ${escapeHtml(s)}
            </button>
          `
            )
            .join('')}
        </div>
      </div>
    `;
  }

  function renderErrorCard(err, msgId = '') {
    const code = err?.code || 'AI_ERROR';
    const isAuthIssue = ['AUTH_REQUIRED', 'AUTH_EXPIRED', 'EDGE_AI_UNAVAILABLE', 'CUSTOM_AUTH_ERROR'].includes(code);
    const isQuota = code === 'QUOTA_EXCEEDED';
    const isRecoverableModelIssue = ['EMPTY_RESPONSE', 'MODEL_UNAVAILABLE', 'STREAM_ERROR'].includes(code);

    return `
      <div style="margin-top:8px;padding:13px 15px;border-radius:10px;background:var(--af-surface);border:1px solid var(--af-amber-border);display:flex;flex-direction:column;gap:8px;">
        <div style="font-size:13.5px;font-weight:720;color:var(--af-amber);">
          ${
            code === 'AUTH_REQUIRED' || code === 'AUTH_EXPIRED'
              ? '🔐 请先授权模型通道后继续推演'
              : code === 'EDGE_AI_UNAVAILABLE'
                ? '⚡ 当前节点未挂载平台代理，可立即切换兼容 API'
                : isQuota
                  ? '📊 当前额度或频率受限'
                  : code === 'MODEL_UNAVAILABLE'
                    ? '🤖 当前指定模型暂不可用'
                    : code === 'EMPTY_RESPONSE'
                      ? '📭 模型未返回可见正文内容'
                      : code === 'STREAM_ERROR'
                        ? '⚡ 流式响应中途出错'
                        : '⚠️ 本次模型调用未完成'
          }
        </div>
        <div style="font-size:13px;color:var(--af-ink-2);line-height:1.55;">
          ${escapeHtml(err?.message || '请检查账号授权或兼容 API 配置后重试。')}
        </div>
        <div style="display:flex;align-items:center;flex-wrap:wrap;gap:8px;">
          ${
            isAuthIssue
              ? `
                <button type="button" class="af-btn af-btn-primary af-btn-xs" data-res-action="sso-login">🔑 一键登录从简账号</button>
                <button type="button" class="af-btn af-btn-secondary af-btn-xs" data-res-action="open-account">⚙️ 打开兼容 API 配置</button>
              `
              : ''
          }
          ${
            isQuota
              ? `
                <a class="af-btn af-btn-primary af-btn-xs" href="${escapeHtml(err?.rechargeUrl || buildCongjianUrl('research_quota'))}" target="_blank" rel="noopener noreferrer">前往从简补充额度 ↗</a>
                <button type="button" class="af-btn af-btn-secondary af-btn-xs" data-res-action="open-account">切换兼容 API</button>
              `
              : ''
          }
          ${
            isRecoverableModelIssue
              ? `
                <button type="button" class="af-btn af-btn-primary af-btn-xs" data-res-retry-default="${escapeHtml(msgId)}" ${state.streaming ? 'disabled' : ''}>🔄 用平台默认模型重试</button>
                <button type="button" class="af-btn af-btn-secondary af-btn-xs" data-res-retry-last="${escapeHtml(msgId)}" ${state.streaming ? 'disabled' : ''}>🔁 重试上一问</button>
                <button type="button" class="af-btn af-btn-ghost af-btn-xs" data-res-action="open-account">⚙️ 切换模型与通道</button>
              `
              : ''
          }
          ${
            !isAuthIssue && !isQuota && !isRecoverableModelIssue
              ? `
                <button type="button" class="af-btn af-btn-secondary af-btn-xs" data-res-retry-last="${escapeHtml(msgId)}" ${state.streaming ? 'disabled' : ''}>🔁 重试上一问</button>
                <button type="button" class="af-btn af-btn-ghost af-btn-xs" data-res-action="open-account">⚙️ 检查接口配置</button>
              `
              : ''
          }
        </div>
      </div>
    `;
  }

  function renderThinkingPanel(msg, isLastStreaming) {
    const hasReasoning = Boolean(msg.reasoning && msg.reasoning.trim());
    if (!hasReasoning) return '';
    const isThinkingNow = isLastStreaming && !msg.content;
    const shouldOpen = isThinkingNow || Boolean(msg.reasoningOnly);
    const summaryText = isThinkingNow
      ? '🧠 正在深度思考推演…'
      : `🧠 深度思考过程（约 ${msg.reasoning.length} 字${msg.reasoningOnly ? ' · 仅返回思考链' : ' · 点击展开'}）`;

    return `
      <details class="af-think-box" data-msg-think-box="${escapeHtml(msg.id)}" ${shouldOpen ? 'open' : ''}>
        <summary class="af-think-summary">${escapeHtml(summaryText)}</summary>
        <div class="af-think-body" data-msg-reasoning="${escapeHtml(msg.id)}">${renderMarkdownMath(msg.reasoning)}</div>
      </details>
    `;
  }

  function renderMessageBubble(msg, idx) {
    const isUser = msg.role === 'user';
    const isLastStreaming = state.streaming && idx === state.messages.length - 1 && !isUser;

    if (isUser) {
      return `
        <article class="af-chat-msg user" data-msg-id="${escapeHtml(msg.id)}">
          <div style="font-size:11.5px;color:var(--af-ink-3);display:flex;gap:8px;">
            <span>研究者提问</span>
            <span class="tabular-nums">${escapeHtml(formatDateShort(msg.createdAt))}</span>
          </div>
          <div class="af-chat-bubble">${renderInlineMathText(msg.content)}</div>
        </article>
      `;
    }

    const modeObj = getModeById(msg.mode || state.mode);
    const hasReasoning = Boolean(msg.reasoning && msg.reasoning.trim());
    const streamingBadgeText =
      isLastStreaming && hasReasoning && !msg.content
        ? '正在深度思考…'
        : isLastStreaming
          ? '正在推演公式…'
          : '';

    return `
      <article class="af-chat-msg assistant" data-msg-id="${escapeHtml(msg.id)}">
        <div style="width:100%;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <span style="font-size:12px;font-weight:700;color:var(--af-ink-2);">${modeObj.icon} AxiomForge AI · ${escapeHtml(modeObj.shortName)}</span>
            ${msg.model ? `<span class="af-badge af-badge-mono" style="padding:1px 6px;font-size:11px;">${escapeHtml(msg.model)}</span>` : ''}
            ${streamingBadgeText ? `<span class="af-badge af-badge-accent" style="padding:1px 7px;font-size:11px;">${escapeHtml(streamingBadgeText)}</span>` : ''}
          </div>
          <span class="tabular-nums" style="font-size:11.5px;color:var(--af-ink-3);">${escapeHtml(formatDateShort(msg.createdAt))}</span>
        </div>

        <div class="af-chat-bubble" data-msg-bubble="${escapeHtml(msg.id)}">
          <div data-msg-think-slot="${escapeHtml(msg.id)}">
            ${renderThinkingPanel(msg, isLastStreaming)}
          </div>
          <div class="af-md-body" data-msg-content="${escapeHtml(msg.id)}">
            ${
              msg.content
                ? formatAssistantHtml(msg.content, msg.mode || state.mode)
                : isLastStreaming && !hasReasoning
                  ? '<span style="color:var(--af-ink-3);">正在构建严密数学推导与公式…</span>'
                  : ''
            }
          </div>
          ${
            !isLastStreaming && msg.reasoningOnly && !msg.error
              ? `
            <div class="af-reasoning-notice">
              <div class="af-reasoning-notice-text">
                模型已完成上述深度思考${msg.finishReason ? `（finish_reason: <code>${escapeHtml(msg.finishReason)}</code>）` : ''}，但尚未输出最终结论正文。
              </div>
              <div class="af-reasoning-notice-actions">
                <button type="button" class="af-btn af-btn-primary af-btn-xs" data-res-continue-reasoning="${escapeHtml(msg.id)}" ${state.streaming ? 'disabled' : ''}>✨ 基于思考继续输出正文</button>
                <button type="button" class="af-btn af-btn-secondary af-btn-xs" data-res-action="open-account">切换模型重试</button>
              </div>
            </div>
          `
              : ''
          }
          ${msg.error ? renderErrorCard(msg.error, msg.id) : ''}
        </div>

        ${
          !isLastStreaming && (msg.content || msg.reasoning)
            ? `
          <div class="af-chat-msg-actions">
            <button type="button" class="af-btn af-btn-ghost af-btn-xs" data-res-copy-msg="${escapeHtml(msg.id)}">
              📋 复制 Markdown
            </button>
            <button type="button" class="af-btn af-btn-secondary af-btn-xs" data-res-save-msg="${escapeHtml(msg.id)}">
              📌 存入科研笔记（云端 SQLite）
            </button>
          </div>
        `
            : ''
        }
      </article>
    `;
  }

  function renderNotesSidebar() {
    const allNotes = Array.isArray(store.getState()?.notes) ? store.getState().notes : [];
    const q = state.noteSearch.trim().toLowerCase();
    const filtered = q
      ? allNotes.filter((n) => {
          const modeName = getModeById(n.mode).name;
          return (
            String(n.title || '').toLowerCase().includes(q) ||
            String(n.content || '').toLowerCase().includes(q) ||
            modeName.toLowerCase().includes(q)
          );
        })
      : allNotes;

    const selectedNote = state.selectedNoteId
      ? allNotes.find((n) => String(n.id) === String(state.selectedNoteId))
      : null;

    return `
      <aside class="af-notes-panel" aria-label="科研笔记归档栏">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <div>
            <div class="af-wb-label">RESEARCH NOTES · SQLITE</div>
            <h2 style="margin:3px 0 0;font-size:15.5px;font-weight:750;">
              科研笔记归档 <span class="tabular-nums" style="color:var(--af-ink-3);font-weight:600;">(${allNotes.length})</span>
            </h2>
          </div>
        </div>

        <div class="af-search-wrap" style="max-width:none;min-width:0;">
          <span class="af-search-icon" aria-hidden="true">⌕</span>
          <input
            type="search"
            class="af-input"
            placeholder="检索笔记标题、公式或模式…"
            value="${escapeHtml(state.noteSearch)}"
            data-res-note-search
          />
        </div>

        ${
          selectedNote
            ? `
          <div style="display:flex;flex-direction:column;gap:10px;min-width:0;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;">
              <button type="button" class="af-btn af-btn-ghost af-btn-xs" data-res-note-back>← 返回列表</button>
              <div style="display:flex;align-items:center;gap:4px;">
                <button type="button" class="af-btn af-btn-secondary af-btn-xs" data-res-note-export="${escapeHtml(selectedNote.id)}">⬇️ 导出 .md</button>
                <button type="button" class="af-btn af-btn-danger af-btn-xs" data-res-note-delete="${escapeHtml(selectedNote.id)}">删除</button>
              </div>
            </div>

            <div style="font-size:14.5px;font-weight:740;color:var(--af-ink);line-height:1.35;">
              ${escapeHtml(selectedNote.title)}
            </div>

            <div style="display:flex;align-items:center;flex-wrap:wrap;gap:6px;">
              <span class="af-badge af-badge-accent">${escapeHtml(getModeById(selectedNote.mode).shortName)}</span>
              ${
                selectedNote.topicId && topicMap.get(selectedNote.topicId)
                  ? `<span class="af-badge af-badge-mono">${escapeHtml(topicMap.get(selectedNote.topicId).code)}</span>`
                  : ''
              }
              <span class="tabular-nums" style="font-size:11.5px;color:var(--af-ink-3);">${escapeHtml(formatDateShort(selectedNote.createdAt))}</span>
            </div>

            <div class="af-md-body" style="max-height:380px;overflow-y:auto;padding:12px;border-radius:10px;background:var(--af-surface-2);border:1px solid var(--af-border);font-size:13.5px;">
              ${renderMarkdownMath(selectedNote.content)}
            </div>

            <button type="button" class="af-btn af-btn-secondary af-btn-xs" data-res-note-reask="${escapeHtml(selectedNote.id)}">
              🔬 载入此笔记继续追问
            </button>
          </div>
        `
            : filtered.length === 0
              ? `
          <div class="af-empty" style="padding:24px 14px;">
            <p style="margin:0 0 6px;font-weight:680;color:var(--af-ink);">
              ${allNotes.length === 0 ? '尚无科研笔记' : '未检索到匹配笔记'}
            </p>
            <p style="margin:0;font-size:12.5px;color:var(--af-ink-2);">
              ${
                allNotes.length === 0
                  ? '完成任意 AI 推演后点击「📌 存入科研笔记」，自动同步 SQLite 并支持一键导出 .md。'
                  : '尝试更换或清空检索关键词。'
              }
            </p>
          </div>
        `
              : `
          <div class="af-notes-list">
            ${filtered
              .map((note) => {
                const modeInfo = getModeById(note.mode);
                const topic = note.topicId ? topicMap.get(note.topicId) : null;
                const snippet = String(note.content || '')
                  .replace(/[#>*`$]/g, ' ')
                  .replace(/\s+/g, ' ')
                  .trim()
                  .slice(0, 76);
                return `
                  <article class="af-note-item" data-res-note-open="${escapeHtml(note.id)}">
                    <div class="af-note-meta">
                      <span>${modeInfo.icon} ${escapeHtml(modeInfo.shortName)}${topic ? ` · ${escapeHtml(topic.code)}` : ''}</span>
                      <span class="tabular-nums">${escapeHtml(formatDateShort(note.createdAt))}</span>
                    </div>
                    <div class="af-note-title">${escapeHtml(note.title || '未命名科研笔记')}</div>
                    <div style="font-size:12px;color:var(--af-ink-2);line-height:1.45;">
                      ${escapeHtml(snippet)}${snippet.length >= 76 ? '…' : ''}
                    </div>
                    <div style="display:flex;align-items:center;justify-content:flex-end;gap:4px;margin-top:2px;">
                      <button type="button" class="af-btn af-btn-ghost af-btn-xs" data-res-note-export="${escapeHtml(note.id)}" title="导出 .md">⬇️ .md</button>
                      <button type="button" class="af-btn af-btn-ghost af-btn-xs" style="color:var(--af-crimson);" data-res-note-delete="${escapeHtml(note.id)}" title="删除笔记">删除</button>
                    </div>
                  </article>
                `;
              })
              .join('')}
          </div>
        `
        }
      </aside>
    `;
  }

  function render(params = {}) {
    if (params && typeof params === 'object') {
      if (params.mode && RESEARCH_MODES.some((m) => m.id === params.mode)) {
        state.mode = params.mode;
      }
      if (params.context) {
        loadContext(params.context, { skipRender: true });
      }
    }

    const activeMode = getModeById(state.mode);
    const isSocratic = state.mode === 'socratic';
    const socSession = isSocratic ? ensureSocraticSession(false) : null;

    rootEl.innerHTML = `
      <div class="af-page">
        <header class="af-page-head">
          <div>
            <div class="af-eyebrow" style="margin-bottom:10px;">AXIOMFORGE V4.0 RESEARCH STUDIO · AI 科研台</div>
            <h1 class="af-page-title">定理深推、数学建模、跨界迁移、推导审计与苏格拉底教练</h1>
            <p class="af-page-sub">携站内专题公理、仿真 POE 误差快照或道场错题一键进入防剧透苏格拉底推演与逐行草稿审计，结案一键沉淀云端科研笔记。</p>
          </div>
        </header>

        <!-- Channel Status Bar -->
        ${renderChannelBar()}

        <!-- 5 Research Deepening Modes (4 classic + Socratic Coach) -->
        <div class="af-res-modes" role="tablist" aria-label="五大科研深化模式" style="grid-template-columns:repeat(auto-fit,minmax(175px,1fr));">
          ${RESEARCH_MODES.map(
            (m) => `
            <button type="button" role="tab" class="af-res-mode-btn ${state.mode === m.id ? 'active' : ''}"
              aria-selected="${state.mode === m.id}" data-res-mode="${escapeHtml(m.id)}">
              <span class="af-res-mode-title">${m.icon} ${escapeHtml(m.name)}${m.badge ? ` <span class="fp-tier-badge" style="margin-left:4px;font-size:10px;">${escapeHtml(m.badge)}</span>` : ''}</span>
              <span class="af-res-mode-desc">${escapeHtml(m.desc)}</span>
            </button>
          `
          ).join('')}
        </div>

        <!-- Main Workspace Layout: Stream Chat + Notes Archive Sidebar -->
        <div class="af-res-layout">
          <section class="af-chat-panel" aria-label="AI 科研流式对话区">
            ${renderContextCapsule()}

            ${isSocratic ? '<div data-socratic-header-slot></div>' : ''}

            ${
              isSocratic && socSession?.draftAuditMode
                ? `
              <div class="fp-draft-audit-box" style="margin-bottom:10px;">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                  <strong style="font-size:12.5px;color:var(--af-ink);">📝 推导草稿逐行审计（自动编号 L1, L2, … 并标记 [OK] / [GAP] / [FALLACY]）</strong>
                  <span style="font-size:11.5px;color:var(--af-ink-3);">每行写一步推导，教练不代写全解，只精准定位首个断裂行</span>
                </div>
                <textarea class="fp-draft-textarea" data-soc-draft-input placeholder="例如：&#10;设函数 f 在 [a,b] 上处处可导&#10;因此 f' 在 [a,b] 上连续&#10;由微积分基本定理得 ∫ f'(x)dx = f(b) - f(a)" ${state.streaming ? 'disabled' : ''}>${escapeHtml(state.draftAuditText)}</textarea>
                <div style="display:flex;align-items:center;justify-content:flex-end;gap:8px;">
                  <button type="button" class="af-btn af-btn-ghost af-btn-xs" data-soc-draft-clear ${state.streaming ? 'disabled' : ''}>清空草稿</button>
                  <button type="button" class="af-btn af-btn-primary af-btn-xs" data-soc-draft-submit ${state.streaming ? 'disabled' : ''}>🔍 提交逐行审计</button>
                </div>
              </div>
            `
                : ''
            }

            ${
              isSocratic && socSession?.stage === 'S4_SYNTHESIZE' && state.messages.length > 0
                ? `
              <div class="fp-radar-weak-cta" style="margin-bottom:10px;">
                <span>🎉 <strong>S4 收敛结案</strong>：本次自主推演已形成结构化结论，建议沉淀到云端科研笔记（SQLite）。</span>
                <button type="button" class="af-btn af-btn-primary af-btn-xs" data-res-action="save-thread" ${state.streaming ? 'disabled' : ''}>📌 一键沉淀结案笔记</button>
              </div>
            `
                : ''
            }

            <div class="af-chat-stream" data-res-stream>
              ${
                state.messages.length === 0
                  ? `
                <div style="margin:auto 0;padding:18px 8px;display:flex;flex-direction:column;align-items:center;text-align:center;gap:12px;">
                  <div style="font-size:32px;line-height:1;">${activeMode.icon}</div>
                  <h3 style="margin:0;font-size:17px;font-weight:760;color:var(--af-ink);">${escapeHtml(activeMode.name)}</h3>
                  <p style="margin:0;max-width:52ch;font-size:13.5px;color:var(--af-ink-2);line-height:1.6;">
                    支持逐字 SSE 流式输出与标准 LaTeX 公式实时排版。点击下方示例问题即刻推演，或直接输入你的定理与课题草稿。
                  </p>
                  <div style="width:100%;max-width:680px;display:flex;flex-direction:column;gap:8px;margin-top:6px;">
                    ${activeMode.starters
                      .map(
                        (s) => `
                      <button type="button" class="af-card af-card-interactive" style="text-align:left;padding:11px 14px;display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:13.5px;color:var(--af-ink);" data-res-quick-prompt="${escapeHtml(s)}">
                        <span>${escapeHtml(s)}</span>
                        <span style="color:var(--af-accent);font-weight:700;flex-shrink:0;">→</span>
                      </button>
                    `
                      )
                      .join('')}
                  </div>
                </div>
              `
                  : state.messages.map((m, i) => renderMessageBubble(m, i)).join('')
              }
            </div>

            <div class="af-chat-composer">
              <textarea
                class="af-textarea"
                rows="3"
                placeholder="输入数学定理、科研建模难题、跨学科迁移设想或待审计推导…（Enter 发送，Shift+Enter 换行）"
                data-res-input
                ${state.streaming ? 'disabled' : ''}
              >${escapeHtml(state.draft)}</textarea>

              <div class="af-chat-composer-bar">
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0;">
                  ${renderModelPicker({ compact: true })}
                  <button type="button" class="af-btn af-btn-ghost af-btn-xs" data-res-action="clear-chat" ${state.messages.length === 0 || state.streaming ? 'disabled' : ''}>
                    🗑️ 清空对话
                  </button>
                  <button type="button" class="af-btn af-btn-ghost af-btn-xs" data-res-action="save-thread" ${state.messages.length === 0 || state.streaming ? 'disabled' : ''}>
                    📌 存整段为笔记
                  </button>
                </div>

                <div style="display:flex;align-items:center;gap:8px;flex-shrink:0;">
                  ${
                    state.streaming
                      ? `<button type="button" class="af-btn af-btn-danger af-btn-sm" data-res-action="stop-stream">⏹ 停止生成</button>`
                      : `<button type="button" class="af-btn af-btn-primary af-btn-sm" data-res-action="send-prompt">发送推演 →</button>`
                  }
                </div>
              </div>
            </div>
          </section>

          ${renderNotesSidebar()}
        </div>
      </div>
    `;

    // Mount interactive Socratic 5-stage FSM header when in 'socratic' mode
    if (isSocratic) {
      const headerSlot = rootEl.querySelector('[data-socratic-header-slot]');
      if (headerSlot) {
        renderSocraticHeader(socSession, {
          containerEl: headerSlot,
          onHint: (lvl) => {
            nav.toast(`💡 已提升至提示等级 ${lvl}/${socSession.maxHintLevel}，下一轮回复将给出更进一步脚手架。`, 'info');
            render();
          },
          onToggleDraftAudit: (active) => {
            nav.toast(active ? '📝 已开启推导草稿逐行审计（S3），请粘贴你的推导步骤。' : '已退出草稿审计模式。', 'info');
            render();
          },
          onUnlockReveal: () => {
            nav.toast('🔓 已解锁完整解析（S4_SYNTHESIZE），现在可获取完整 LaTeX 推导并沉淀笔记。', 'success');
            render();
            if (getAiChannelState().ready && !state.streaming) {
              sendPrompt('我已完成独立思考并解锁完整解析，请给出本题的严谨完整 LaTeX 推导，并提炼 2 条核心第一性原理启示以便我归档为科研笔记。');
            }
          },
        });
      }
    }

    scrollStreamToBottom();
    ensurePlatformModelsSyncedInBackground();
  }

  function scrollStreamToBottom() {
    const streamEl = rootEl.querySelector('[data-res-stream]');
    if (streamEl) {
      streamEl.scrollTop = streamEl.scrollHeight;
    }
  }

  function updateStreamingMessageDom(msgId, rawFullText, modeId = state.mode) {
    if (state.rafPending) return;
    state.rafPending = true;
    requestAnimationFrame(() => {
      state.rafPending = false;
      const bodyEl = rootEl.querySelector(`[data-msg-content="${CSS.escape(msgId)}"]`);
      if (bodyEl) {
        bodyEl.innerHTML = formatAssistantHtml(rawFullText, modeId);
        scrollStreamToBottom();
      }
    });
  }

  function updateStreamingReasoningDom(msgId, fullReasoning) {
    if (state.reasoningRafPending) return;
    state.reasoningRafPending = true;
    requestAnimationFrame(() => {
      state.reasoningRafPending = false;
      const slotEl = rootEl.querySelector(`[data-msg-think-slot="${CSS.escape(msgId)}"]`);
      if (!slotEl) return;
      let boxEl = slotEl.querySelector(`[data-msg-think-box="${CSS.escape(msgId)}"]`);
      if (!boxEl) {
        slotEl.innerHTML = `
          <details class="af-think-box" data-msg-think-box="${escapeHtml(msgId)}" open>
            <summary class="af-think-summary">🧠 正在深度思考推演…</summary>
            <div class="af-think-body" data-msg-reasoning="${escapeHtml(msgId)}"></div>
          </details>
        `;
        boxEl = slotEl.querySelector(`[data-msg-think-box="${CSS.escape(msgId)}"]`);
        // Clear placeholder text in content body while thinking is streaming
        const bodyEl = rootEl.querySelector(`[data-msg-content="${CSS.escape(msgId)}"]`);
        const msg = state.messages.find((m) => m.id === msgId);
        if (bodyEl && msg && !msg.content) {
          bodyEl.innerHTML = '';
        }
      }
      const reasoningEl = boxEl?.querySelector(`[data-msg-reasoning="${CSS.escape(msgId)}"]`);
      if (reasoningEl) {
        reasoningEl.innerHTML = renderMarkdownMath(fullReasoning);
        scrollStreamToBottom();
      }
    });
  }

  function applyModelSelectValue(rawValue) {
    const val = String(rawValue || '');
    if (val === '__custom_input__') {
      state.customModelEditing = true;
      const ch = getAiChannelState();
      state.customModelDraft = ch.activeModel || '';
      render();
      const inputEl = rootEl.querySelector('[data-res-custom-model-input]');
      if (inputEl) inputEl.focus();
      return;
    }

    state.customModelEditing = false;
    if (val.startsWith('sso:')) {
      const nextModel = val.slice(4);
      saveAiModelPrefs({ preferredChannel: 'sso', ssoModel: nextModel });
      window.dispatchEvent(new CustomEvent('axiomforge:authchange'));
      nav.toast(
        nextModel ? `已切换从简平台模型：${nextModel}` : '已切换为从简平台默认模型（自动路由）',
        'success'
      );
      render();
      return;
    }

    if (val.startsWith('custom:')) {
      const nextModel = val.slice(7);
      const cur = getAiChannelState().custom;
      if (cur?.configured) {
        saveCustomAiConfig({ ...cur, model: nextModel });
        saveAiModelPrefs({ preferredChannel: 'custom' });
        window.dispatchEvent(new CustomEvent('axiomforge:authchange'));
        nav.toast(`已切换兼容接口模型：${nextModel}`, 'success');
        render();
      }
      return;
    }

    if (val.startsWith('switch:custom:')) {
      const nextModel = val.slice('switch:custom:'.length);
      const cur = getAiChannelState().custom;
      if (cur?.configured) {
        saveCustomAiConfig({ ...cur, model: nextModel || cur.model });
        saveAiModelPrefs({ preferredChannel: 'custom' });
        window.dispatchEvent(new CustomEvent('axiomforge:authchange'));
        nav.toast(`已切换至兼容 API 通道：${nextModel || cur.model}`, 'success');
        render();
      }
      return;
    }

    if (val.startsWith('switch:sso:')) {
      const nextModel = val.slice('switch:sso:'.length);
      saveAiModelPrefs({ preferredChannel: 'sso', ssoModel: nextModel });
      window.dispatchEvent(new CustomEvent('axiomforge:authchange'));
      nav.toast(
        nextModel ? `已切回从简平台通道：${nextModel}` : '已切回从简平台通道（默认自动路由）',
        'success'
      );
      render();
    }
  }

  function confirmCustomModelInput() {
    const inputEl = rootEl.querySelector('[data-res-custom-model-input]');
    const modelId = String(inputEl ? inputEl.value : state.customModelDraft).trim();
    if (!modelId) {
      nav.toast('请输入有效的模型 ID。', 'warn');
      return;
    }
    const ch = getAiChannelState();
    if (ch.channel === 'custom' && ch.custom?.configured) {
      saveCustomAiConfig({ ...ch.custom, model: modelId });
      const prevList = ch.prefs?.customModels || [];
      saveAiModelPrefs({
        preferredChannel: 'custom',
        customModels: Array.from(new Set([modelId, ...prevList])),
      });
    } else {
      saveAiModelPrefs({ preferredChannel: 'sso', ssoModel: modelId });
    }
    state.customModelEditing = false;
    state.customModelDraft = '';
    window.dispatchEvent(new CustomEvent('axiomforge:authchange'));
    nav.toast(`已应用自定义模型：${modelId}`, 'success');
    render();
  }

  async function sendPrompt(rawText, { overrideModel, overrideChannel } = {}) {
    const text = String(rawText ?? state.draft ?? '').trim();
    if (!text || state.streaming) return;

    state.draft = '';
    const userMsg = {
      id: `u_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      role: 'user',
      content: text,
      createdAt: new Date().toISOString(),
    };
    const assistantMsg = {
      id: `a_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      role: 'assistant',
      mode: state.mode,
      content: '',
      reasoning: '',
      reasoningOnly: false,
      finishReason: '',
      model: '',
      channel: '',
      createdAt: new Date().toISOString(),
      error: null,
    };

    state.messages.push(userMsg, assistantMsg);
    state.streaming = true;
    state.abortController = new AbortController();
    render();

    const modeObj = getModeById(state.mode);
    const activeModeId = state.mode;
    const historyWindow = state.messages
      .slice(0, -1)
      .filter((m) => (m.content || m.reasoning) && !m.error)
      .slice(-10)
      .map((m) => ({
        role: m.role,
        content: m.content || `（思考过程摘要）\n${String(m.reasoning || '').slice(0, 1500)}`,
      }));

    const apiMessages = [{ role: 'system', content: buildSystemPrompt() }, ...historyWindow];
    let latestRawText = '';

    try {
      const result = await callPlatformAiStream({
        messages: apiMessages,
        temperature: modeObj.temperature,
        model: overrideModel,
        channel: overrideChannel,
        action: `research_${activeModeId}`,
        topicId: state.context?.topicId || '',
        signal: state.abortController.signal,
        onDelta: (_delta, fullText) => {
          latestRawText = fullText;
          const parsed = parseCoachMetaAndClean(fullText);
          assistantMsg.content = parsed.cleanText;
          updateStreamingMessageDom(assistantMsg.id, fullText, activeModeId);
        },
        onReasoning: (_delta, fullReasoning) => {
          assistantMsg.reasoning = fullReasoning;
          updateStreamingReasoningDom(assistantMsg.id, fullReasoning);
        },
        onDone: (res) => {
          assistantMsg.model = res?.model || '';
          assistantMsg.channel = res?.channel || '';
          assistantMsg.finishReason = res?.finishReason || '';
          assistantMsg.reasoningOnly = Boolean(res?.reasoningOnly);
        },
      });
      const finalRaw = result?.text || latestRawText || assistantMsg.content;
      const finalParsed = parseCoachMetaAndClean(finalRaw);
      assistantMsg.content = finalParsed.cleanText;
      assistantMsg.reasoning = result?.reasoning || assistantMsg.reasoning;
      assistantMsg.reasoningOnly = Boolean(result?.reasoningOnly);
      assistantMsg.finishReason = result?.finishReason || assistantMsg.finishReason;
      assistantMsg.model = result?.model || assistantMsg.model;
      assistantMsg.channel = result?.channel || assistantMsg.channel;

      if (activeModeId === 'socratic' && finalParsed.cleanText) {
        advanceSocraticSession(ensureSocraticSession(false), finalParsed.meta);
      }

      // Persist turn summary into store.aiHistory
      const validMsgs = state.messages
        .filter((m) => m.content && !m.error)
        .map((m) => ({ role: m.role, content: m.content }));
      if (validMsgs.length > 0 && typeof store.addAiHistory === 'function') {
        store.addAiHistory({
          mode: activeModeId,
          contextLabel: state.context?.title || modeObj.shortName,
          messages: validMsgs,
        });
      }
    } catch (err) {
      if (err instanceof PlatformAiError && err.code === 'ABORTED') {
        if (!assistantMsg.content && !assistantMsg.reasoning) {
          assistantMsg.content = '*（已手动停止本次推演生成）*';
        }
        nav.toast('已停止 AI 推演生成。', 'info');
      } else {
        assistantMsg.error = {
          code: err?.code || 'AI_ERROR',
          message: err?.message || '模型请求未能完成，请检查网络或接口配置。',
          rechargeUrl: err?.rechargeUrl || '',
          requestedModel: err?.requestedModel || '',
          model: err?.model || '',
          finishReason: err?.finishReason || '',
        };
        if (err?.code === 'AUTH_EXPIRED') {
          window.dispatchEvent(new CustomEvent('axiomforge:authchange'));
        }
      }
    } finally {
      state.streaming = false;
      state.abortController = null;
      render();
    }
  }

  function stopStreaming() {
    if (state.abortController) {
      state.abortController.abort();
    }
  }

  async function saveMessageAsNote(msgId) {
    const idx = state.messages.findIndex((m) => m.id === msgId);
    if (idx === -1) return;
    const target = state.messages[idx];
    const prevUser = idx > 0 && state.messages[idx - 1].role === 'user' ? state.messages[idx - 1] : null;

    const modeObj = getModeById(target.mode || state.mode);
    const titleBase =
      state.context?.title ||
      (prevUser ? prevUser.content.replace(/\s+/g, ' ').slice(0, 34) : modeObj.name);
    const title = `${modeObj.shortName} · ${titleBase}`;

    const bodyText =
      target.content ||
      (target.reasoning ? `### 深度思考过程\n${target.reasoning}` : '');
    const content = [prevUser ? `> **研究提问**：${prevUser.content}\n` : '', bodyText]
      .filter(Boolean)
      .join('\n');

    try {
      const saved = await store.saveResearchNote({
        title,
        topicId: state.context?.topicId || '',
        mode: target.mode || state.mode,
        content,
      });
      state.selectedNoteId = saved?.id ?? null;
      nav.toast('已存入科研笔记并同步至云端 SQLite！', 'success');
      render();
    } catch (err) {
      nav.toast(`保存笔记失败：${err?.message || '请稍后重试'}`, 'error');
    }
  }

  async function saveWholeThreadAsNote() {
    const validMsgs = state.messages.filter((m) => m.content && !m.error);
    if (validMsgs.length === 0) return;

    const modeObj = getModeById(state.mode);
    const firstUser = validMsgs.find((m) => m.role === 'user');
    const title = `${modeObj.shortName}对话 · ${
      state.context?.title || (firstUser ? firstUser.content.slice(0, 28) : '科研推演记录')
    }`;

    const content = validMsgs
      .map((m) => (m.role === 'user' ? `### 提问\n${m.content}` : `### AI 推演分析\n${m.content}`))
      .join('\n\n---\n\n');

    try {
      const saved = await store.saveResearchNote({
        title,
        topicId: state.context?.topicId || '',
        mode: state.mode,
        content,
      });
      state.selectedNoteId = saved?.id ?? null;
      nav.toast('整段对话已归档至科研笔记！', 'success');
      render();
    } catch (err) {
      nav.toast(`归档失败：${err?.message || '请稍后重试'}`, 'error');
    }
  }

  function exportNoteMarkdown(noteId) {
    const allNotes = store.getState()?.notes || [];
    const note = allNotes.find((n) => String(n.id) === String(noteId));
    if (!note) return;

    const modeObj = getModeById(note.mode);
    const topic = note.topicId ? topicMap.get(note.topicId) : null;
    const md = [
      `# ${note.title || 'AxiomForge 科研笔记'}`,
      '',
      `- 平台：数理经纬 · AxiomForge`,
      `- 模式：${modeObj.name}`,
      topic ? `- 关联专题：${topic.code} ${topic.title}` : '',
      `- 记录时间：${note.createdAt || new Date().toISOString()}`,
      '',
      '---',
      '',
      note.content || '',
      '',
    ]
      .filter((line) => line !== '')
      .join('\n');

    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const safeName = String(note.title || 'axiomforge-note')
      .replace(/[\\/:*?"<>|]/g, '_')
      .slice(0, 48);
    a.href = url;
    a.download = `${safeName}.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    nav.toast('已导出 Markdown 科研笔记文件 (.md)。', 'success');
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      nav.toast('已复制 Markdown 原文（含 LaTeX 公式）。', 'success');
    } catch {
      nav.toast('剪贴板写入受限，请手动选中复制。', 'warning');
    }
  }

  function loadContext(payload = {}, { skipRender = false } = {}) {
    if (!payload || typeof payload !== 'object') return;
    if (payload.forceSocratic) {
      state.mode = 'socratic';
    } else if (payload.mode && RESEARCH_MODES.some((m) => m.id === payload.mode)) {
      state.mode = payload.mode;
    }

    const topicId = payload.topicId || payload.simSnapshot?.topicId || payload.mistakeSnapshot?.topicId || '';
    const topic = topicId ? topicMap.get(topicId) : null;
    const pillar = topic ? pillarMap.get(topic.pillarId) : null;
    const rawSuggestions = Array.isArray(payload.quickPrompts)
      ? payload.quickPrompts
      : Array.isArray(payload.suggestions)
        ? payload.suggestions
        : null;

    const simSnapshot = payload.simSnapshot || payload.labSnapshot || null;
    const mistakeSnapshot = payload.mistakeSnapshot || null;
    const firstPrinciples = payload.firstPrinciples || payload.fpContext || topic?.firstPrinciples || null;

    let inferredSource = payload.sourceType || '';
    if (!inferredSource) {
      if (simSnapshot) inferredSource = 'lab_poe';
      else if (mistakeSnapshot) inferredSource = 'dojo';
      else if (String(payload.subtitle || '').includes('历史')) inferredSource = 'history';
      else if (payload.mode === 'transfer') inferredSource = 'case';
      else if (topic) inferredSource = 'topic';
      else inferredSource = 'custom';
    }

    state.context = {
      sourceType: inferredSource,
      topicId,
      pillarId: payload.pillarId || topic?.pillarId || '',
      title: payload.title || topic?.title || '站内研读上下文',
      subtitle: payload.subtitle || (pillar ? `${pillar.shortName} · ${topic?.code || ''}` : ''),
      summary: payload.summary || topic?.intuition || '',
      formulaLatex: payload.formulaLatex || topic?.formulaLatex || '',
      suggestions: rawSuggestions,
      firstPrinciples,
      simSnapshot,
      mistakeSnapshot,
      topic,
    };

    // Reset Socratic FSM cleanly for the newly loaded context packet
    state.socraticSession = createSocraticSession({
      ...state.context,
      draftAuditMode: Boolean(payload.draftAuditMode),
    });

    if (payload.prompt) {
      state.draft = payload.prompt;
    }

    if (!skipRender) {
      render();
      const inputEl = rootEl.querySelector('[data-res-input]');
      if (inputEl && !state.streaming) {
        inputEl.focus();
      }
      if (payload.autoSend && payload.prompt && getAiChannelState().ready) {
        sendPrompt(payload.prompt);
      }
    }
  }

  // ==================== EVENT LISTENERS ====================

  rootEl.addEventListener('click', async (e) => {
    const modeBtn = e.target.closest('[data-res-mode]');
    if (modeBtn) {
      const nextMode = modeBtn.dataset.resMode;
      if (nextMode !== state.mode) {
        state.mode = nextMode;
        render();
      }
      return;
    }

    const quickBtn = e.target.closest('[data-res-quick-prompt]');
    if (quickBtn) {
      const prompt = quickBtn.dataset.resQuickPrompt;
      if (prompt) sendPrompt(prompt);
      return;
    }

    const openTopicBtn = e.target.closest('[data-res-open-topic]');
    if (openTopicBtn) {
      nav.openTopic(openTopicBtn.dataset.resOpenTopic);
      return;
    }

    const copyBtn = e.target.closest('[data-res-copy-msg]');
    if (copyBtn) {
      const msg = state.messages.find((m) => m.id === copyBtn.dataset.resCopyMsg);
      if (msg) copyText(msg.content || msg.reasoning || '');
      return;
    }

    const saveBtn = e.target.closest('[data-res-save-msg]');
    if (saveBtn) {
      saveMessageAsNote(saveBtn.dataset.resSaveMsg);
      return;
    }

    const continueBtn = e.target.closest('[data-res-continue-reasoning]');
    if (continueBtn && !state.streaming) {
      const msgId = continueBtn.dataset.resContinueReasoning;
      const msg = state.messages.find((m) => m.id === msgId);
      const snippet = String(msg?.reasoning || '').slice(-1200);
      sendPrompt(
        snippet
          ? `你刚才已经完成了深度思考，请直接基于上述思考过程给出完整、严谨、带标准 LaTeX 公式的最终正文结论（无需重复思考草稿）：\n\n> 思考摘要参考：${snippet.slice(0, 400)}…`
          : '请直接基于你刚才的深度思考过程，给出完整、严谨、带标准 LaTeX 公式的最终正文结论。'
      );
      return;
    }

    const retryDefaultBtn = e.target.closest('[data-res-retry-default]');
    if (retryDefaultBtn && !state.streaming) {
      const msgId = retryDefaultBtn.dataset.resRetryDefault;
      const idx = state.messages.findIndex((m) => m.id === msgId);
      let promptToRetry = '';
      if (idx > 0 && state.messages[idx - 1]?.role === 'user') {
        promptToRetry = state.messages[idx - 1].content;
        state.messages.splice(idx - 1, 2);
      } else {
        const lastUser = [...state.messages].reverse().find((m) => m.role === 'user');
        promptToRetry = lastUser?.content || '';
        if (idx !== -1) state.messages.splice(idx, 1);
      }
      const ch = getAiChannelState();
      if (ch.auth?.loggedIn) {
        saveAiModelPrefs({ preferredChannel: 'sso', ssoModel: '' });
        window.dispatchEvent(new CustomEvent('axiomforge:authchange'));
        nav.toast('已切换为从简平台默认模型（自动路由）并重试上一问。', 'info');
      }
      if (promptToRetry) {
        sendPrompt(promptToRetry, ch.auth?.loggedIn ? { overrideChannel: 'sso', overrideModel: '' } : {});
      }
      return;
    }

    const retryLastBtn = e.target.closest('[data-res-retry-last]');
    if (retryLastBtn && !state.streaming) {
      const msgId = retryLastBtn.dataset.resRetryLast;
      const idx = state.messages.findIndex((m) => m.id === msgId);
      let promptToRetry = '';
      if (idx > 0 && state.messages[idx - 1]?.role === 'user') {
        promptToRetry = state.messages[idx - 1].content;
        state.messages.splice(idx - 1, 2);
      } else {
        const lastUser = [...state.messages].reverse().find((m) => m.role === 'user');
        promptToRetry = lastUser?.content || '';
        if (idx !== -1) state.messages.splice(idx, 1);
      }
      if (promptToRetry) {
        sendPrompt(promptToRetry);
      }
      return;
    }

    const exportBtn = e.target.closest('[data-res-note-export]');
    if (exportBtn) {
      e.stopPropagation();
      exportNoteMarkdown(exportBtn.dataset.resNoteExport);
      return;
    }

    const deleteBtn = e.target.closest('[data-res-note-delete]');
    if (deleteBtn) {
      e.stopPropagation();
      const id = deleteBtn.dataset.resNoteDelete;
      if (String(state.selectedNoteId) === String(id)) {
        state.selectedNoteId = null;
      }
      await store.deleteResearchNote(id);
      nav.toast('已删除该条科研笔记。', 'info');
      render();
      return;
    }

    const reaskBtn = e.target.closest('[data-res-note-reask]');
    if (reaskBtn) {
      const allNotes = store.getState()?.notes || [];
      const note = allNotes.find((n) => String(n.id) === String(reaskBtn.dataset.resNoteReask));
      if (note) {
        loadContext({
          mode: note.mode || state.mode,
          sourceType: 'note',
          topicId: note.topicId || '',
          title: note.title,
          summary: String(note.content || '').slice(0, 220),
          prompt: `基于我之前归档的科研笔记《${note.title}》，请进一步深化其中核心推导并提出下一步研究切入点：`,
        });
      }
      return;
    }

    if (e.target.closest('[data-res-note-back]')) {
      state.selectedNoteId = null;
      render();
      return;
    }

    const noteOpenCard = e.target.closest('[data-res-note-open]');
    if (noteOpenCard) {
      state.selectedNoteId = noteOpenCard.dataset.resNoteOpen;
      render();
      return;
    }

    const draftSubmitBtn = e.target.closest('[data-soc-draft-submit]');
    if (draftSubmitBtn) {
      const draftEl = rootEl.querySelector('[data-soc-draft-input]');
      const rawDraft = draftEl ? draftEl.value : state.draftAuditText;
      if (!String(rawDraft || '').trim()) {
        nav.toast('请先粘贴或输入你的推导步骤（每行一步）。', 'warn');
        return;
      }
      const soc = ensureSocraticSession(false);
      soc.draftAuditMode = true;
      soc.stage = 'S3_AUDIT_LINE';
      const prompt = buildDraftAuditPrompt(rawDraft, state.context || {});
      state.draftAuditText = '';
      sendPrompt(prompt);
      return;
    }

    if (e.target.closest('[data-soc-draft-clear]')) {
      state.draftAuditText = '';
      render();
      return;
    }

    const actionBtn = e.target.closest('[data-res-action]');
    if (actionBtn) {
      const act = actionBtn.dataset.resAction;
      if (act === 'send-prompt') {
        const inputEl = rootEl.querySelector('[data-res-input]');
        sendPrompt(inputEl ? inputEl.value : state.draft);
      } else if (act === 'stop-stream') {
        stopStreaming();
      } else if (act === 'clear-chat') {
        stopStreaming();
        state.messages = [];
        state.socraticSession = createSocraticSession(state.context || {});
        render();
        nav.toast('已清空当前科研对话并重置苏格拉底状态机。', 'info');
      } else if (act === 'save-thread') {
        saveWholeThreadAsNote();
      } else if (act === 'dismiss-context') {
        state.context = null;
        state.socraticSession = createSocraticSession({});
        render();
      } else if (act === 'open-account') {
        nav.openDrawer('account');
      } else if (act === 'confirm-custom-model') {
        confirmCustomModelInput();
      } else if (act === 'cancel-custom-model') {
        state.customModelEditing = false;
        state.customModelDraft = '';
        render();
      } else if (act === 'sso-login') {
        await startSsoLogin('research_bar', {
          onUnavailable: (msg) => {
            nav.toast(msg, 'info');
            nav.openDrawer('account');
          },
        });
      }
    }
  });

  rootEl.addEventListener('change', (e) => {
    if (e.target.matches('[data-res-model-select]')) {
      applyModelSelectValue(e.target.value);
    }
  });

  rootEl.addEventListener('input', (e) => {
    if (e.target.matches('[data-res-input]')) {
      state.draft = e.target.value;
    } else if (e.target.matches('[data-res-custom-model-input]')) {
      state.customModelDraft = e.target.value;
    } else if (e.target.matches('[data-soc-draft-input]')) {
      state.draftAuditText = e.target.value;
    } else if (e.target.matches('[data-res-note-search]')) {
      state.noteSearch = e.target.value;
      const pos = e.target.selectionStart;
      render();
      const nextSearch = rootEl.querySelector('[data-res-note-search]');
      if (nextSearch) {
        nextSearch.focus();
        if (typeof pos === 'number') nextSearch.setSelectionRange(pos, pos);
      }
    }
  });

  rootEl.addEventListener('keydown', (e) => {
    if (e.target.matches('[data-res-input]') && e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      sendPrompt(e.target.value);
    } else if (e.target.matches('[data-res-custom-model-input]')) {
      if (e.key === 'Enter') {
        e.preventDefault();
        confirmCustomModelInput();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        state.customModelEditing = false;
        state.customModelDraft = '';
        render();
      }
    }
  });

  window.addEventListener('axiomforge:authchange', () => {
    if (rootEl.classList.contains('active') && !state.streaming) {
      render();
    }
  });

  window.addEventListener('axiomforge:modelschange', () => {
    if (rootEl.classList.contains('active') && !state.streaming) {
      refreshModelSelectsInPlace();
    }
  });

  store.subscribe(() => {
    if (rootEl.classList.contains('active') && !state.streaming) {
      const activeEl = document.activeElement;
      const editingInput = activeEl && activeEl.matches('[data-res-input], [data-res-note-search]');
      if (!editingInput) {
        render();
      }
    }
  });

  return {
    render,
    loadContext: (payload) => loadContext(payload),
  };
}
