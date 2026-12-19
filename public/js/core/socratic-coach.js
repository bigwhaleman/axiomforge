// Shared Dual-Site Core — Socratic First-Principles AI Coach Engine
// 100% isomorphic across AxiomForge and QuantaForge via SITE_CONFIG

import { SITE_CONFIG } from './site-config.js';
import { extractCoachFirstPrinciples, recordFpEvent } from './fp-telemetry.js';

export const SOCRATIC_MODE_DEF = {
  id: 'socratic',
  name: '苏格拉底教练',
  shortName: '苏格拉底',
  icon: '🧠',
  badge: '防剧透',
  desc: '五态反问脚手架与推导草稿逐行审计，倒逼第一性原理自主推演',
};

export const SOCRATIC_STAGES = [
  { id: 'S0_DIAGNOSE', code: 'S0', label: '摸底定位', desc: '确认前置公理 / 物理图像直觉' },
  { id: 'S1_HYPOTHESIZE', code: 'S1', label: '倒逼猜想', desc: '先提出预测方向、标度或反例思路' },
  { id: 'S2_SCAFFOLD', code: 'S2', label: '渐进脚手架', desc: '按 0→3 级提示逐层推进关键转折' },
  { id: 'S3_AUDIT_LINE', code: 'S3', label: '草稿审计', desc: '逐行标记 [OK] / [GAP] / [FALLACY]' },
  { id: 'S4_SYNTHESIZE', code: 'S4', label: '收敛结案', desc: '规范 LaTeX 总结并沉淀云端笔记' },
];

const STAGE_IDS = SOCRATIC_STAGES.map((s) => s.id);

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function normalizeStage(stage, fallback = 'S0_DIAGNOSE') {
  const s = String(stage || '').trim().toUpperCase();
  return STAGE_IDS.includes(s) ? s : fallback;
}

/**
 * Normalizes any incoming context packet (supporting `firstPrinciples`, `fpContext`,
 * `simSnapshot`, `labSnapshot`, `mistakeSnapshot`, `topic`).
 */
export function createSocraticSession(ctx = {}) {
  const raw = ctx && typeof ctx === 'object' ? ctx : {};
  const topicObj = raw.topic && typeof raw.topic === 'object' ? raw.topic : raw;

  const fpRaw = raw.firstPrinciples || raw.fpContext || topicObj.firstPrinciples || null;
  const normalizedFp = fpRaw
    ? extractCoachFirstPrinciples({ firstPrinciples: fpRaw, theoremSkeleton: topicObj.theoremSkeleton })
    : extractCoachFirstPrinciples(topicObj);

  const simSnapshot = raw.simSnapshot || raw.labSnapshot || null;
  const mistakeSnapshot = raw.mistakeSnapshot || null;

  const initialStage = raw.draftAuditMode
    ? 'S3_AUDIT_LINE'
    : normalizeStage(raw.stage, 'S0_DIAGNOSE');

  return {
    id: `soc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    stage: initialStage,
    hintLevel: Math.max(0, Math.min(3, Number(raw.hintLevel) || 0)),
    maxHintLevel: 3,
    revealUnlocked: Boolean(raw.revealUnlocked),
    revealedEarly: Boolean(raw.revealedEarly),
    draftAuditMode: Boolean(raw.draftAuditMode || initialStage === 'S3_AUDIT_LINE'),
    turnCount: 0,
    independentTurns: 0,
    gapLines: [],
    ctx: {
      sourceType: String(raw.sourceType || (simSnapshot ? 'lab_poe' : mistakeSnapshot ? 'dojo' : 'topic')),
      topicId: String(raw.topicId || topicObj.id || simSnapshot?.topicId || '').trim(),
      pillarId: String(raw.pillarId || topicObj.pillarId || '').trim(),
      title: String(raw.title || topicObj.title || '').trim(),
      subtitle: String(raw.subtitle || topicObj.subtitle || '').trim(),
      formulaLatex: String(raw.formulaLatex || topicObj.formulaLatex || '').trim(),
      summary: String(raw.summary || topicObj.intuition || topicObj.tagline || '').trim(),
      firstPrinciples: normalizedFp,
      simSnapshot,
      mistakeSnapshot,
    },
    createdAt: Date.now(),
  };
}

/**
 * Advances a Socratic session after a coach turn and emits telemetry.
 */
export function advanceSocraticSession(session, meta = null) {
  if (!session || typeof session !== 'object') return session;
  session.turnCount = (Number(session.turnCount) || 0) + 1;
  if (!session.revealUnlocked) {
    session.independentTurns = (Number(session.independentTurns) || 0) + 1;
  }

  if (meta && typeof meta === 'object') {
    if (meta.nextStage && STAGE_IDS.includes(String(meta.nextStage).toUpperCase())) {
      session.stage = String(meta.nextStage).toUpperCase();
    } else if (!session.draftAuditMode) {
      const idx = STAGE_IDS.indexOf(session.stage);
      if (idx >= 0 && idx < 2) session.stage = STAGE_IDS[idx + 1];
    }
    if (Array.isArray(meta.gapLines)) {
      session.gapLines = meta.gapLines
        .map((n) => Number(n))
        .filter((n) => Number.isFinite(n) && n > 0);
    }
  } else if (!session.draftAuditMode) {
    // Graceful fallback progression by turn count
    if (session.revealUnlocked) {
      session.stage = 'S4_SYNTHESIZE';
    } else if (session.stage === 'S0_DIAGNOSE') {
      session.stage = 'S1_HYPOTHESIZE';
    } else if (session.stage === 'S1_HYPOTHESIZE') {
      session.stage = 'S2_SCAFFOLD';
    }
  }

  const qualityRaw = Number(meta?.turnQuality);
  const turnScore = Number.isFinite(qualityRaw)
    ? Math.max(0.1, Math.min(1, qualityRaw))
    : session.revealedEarly
      ? 0.45
      : Math.max(0.4, 0.9 - session.hintLevel * 0.12);

  recordFpEvent({
    domain: 'socratic',
    subtype: session.draftAuditMode ? 'draft_audit' : 'socratic_turn',
    capabilityDim: 'socratic',
    topicId: session.ctx?.topicId || '',
    pillarId: session.ctx?.pillarId || '',
    score: turnScore,
    meta: {
      stage: session.stage,
      hintLevel: session.hintLevel,
      revealedEarly: session.revealedEarly,
      turnCount: session.turnCount,
      gapLines: session.gapLines,
    },
  });

  return session;
}

/**
 * Builds the anti-spoiler, stage-aware Socratic System Prompt injecting
 * normalized firstPrinciples, simSnapshot error, and mistakeSnapshot.
 */
export function buildSocraticSystemPrompt(session) {
  const s = session || createSocraticSession();
  const isPhysics = SITE_CONFIG.domain === 'physics';
  const roleLabel = isPhysics
    ? '第一性原理物理苏格拉底教练（聚焦对称性、最小作用量、量纲标度、极限退化与理论失效边界）'
    : '第一性原理数学苏格拉底教练（聚焦公理最小集、删公理崩溃、反例构造与证明漏洞审计）';

  const ctxLines = [];
  if (s.ctx?.title) ctxLines.push(`- 当前专题：${s.ctx.title}${s.ctx.subtitle ? `（${s.ctx.subtitle}）` : ''}`);
  if (s.ctx?.formulaLatex) ctxLines.push(`- 核心公式：$${s.ctx.formulaLatex}$`);

  const fp = s.ctx?.firstPrinciples;
  if (fp) {
    if (fp.axioms?.length) ctxLines.push(`- 核心公理/起点：${fp.axioms.join('；')}`);
    if (fp.invariants?.length) ctxLines.push(`- 不变量/守恒/尺度：${fp.invariants.join('；')}`);
    if (fp.limits?.length) ctxLines.push(`- 适用边界/退化极限：${fp.limits.join('；')}`);
    if (fp.counterexamples?.length) ctxLines.push(`- 经典反例/失效机制：${fp.counterexamples.join('；')}`);
  }

  const sim = s.ctx?.simSnapshot;
  if (sim) {
    const simParts = [];
    if (sim.labId) simParts.push(`Lab=${sim.labId}`);
    if (sim.prediction !== null && sim.prediction !== undefined) simParts.push(`用户先验押注=${sim.prediction}`);
    if (sim.observed !== null && sim.observed !== undefined) simParts.push(`仿真观测=${sim.observed}`);
    if (Number.isFinite(Number(sim.errorRatio))) simParts.push(`相对误差比=${Number(sim.errorRatio).toFixed(2)}`);
    if (Array.isArray(sim.togglesOff) && sim.togglesOff.length) {
      simParts.push(`已触发反事实开关=[${sim.togglesOff.join('、')}]`);
    }
    if (simParts.length) ctxLines.push(`- 仿真实验误差快照：${simParts.join('；')}`);
  }

  const mk = s.ctx?.mistakeSnapshot;
  if (mk) {
    const mkParts = [];
    if (mk.questionId) mkParts.push(`题号=${mk.questionId}`);
    if (mk.qType || mk.kind) mkParts.push(`题型=${mk.kind || mk.qType}`);
    if (mk.userAnswer !== undefined && mk.userAnswer !== '') mkParts.push(`用户作答=${JSON.stringify(mk.userAnswer)}`);
    if (mk.trapTag || mk.diagnostic) mkParts.push(`诊断=${mk.diagnostic || mk.trapTag}`);
    if (mkParts.length) ctxLines.push(`- 道场错题快照：${mkParts.join('；')}`);
  }

  const stageRules = s.revealUnlocked
    ? [
        '【已解锁完整解析（S4_SYNTHESIZE）】',
        '用户已独立思考并手动解锁完整解析。请给出结构清晰、推导严谨的规范 LaTeX 完整解答，最后用 2 条简明要点总结本问题最关键的第一性原理启示，方便一键沉淀为科研笔记。',
      ]
    : s.draftAuditMode || s.stage === 'S3_AUDIT_LINE'
      ? [
          '【当前模式：S3_AUDIT_LINE 推导草稿逐行审计】',
          '1. 严格禁止直接替用户重写完整正确证明或直接给出最终闭式答案！',
          '2. 对用户提交的每一行编号（L1, L2, ...）仅输出简短审计标签：`[OK]`、`[GAP: 缺失前提/跳步原因]` 或 `[FALLACY: 逻辑谬误/反例打穿]`。',
          '3. 聚焦第一个关键断裂行（填入 COACH_META 的 gapLines 数组），只抛出 1 个针对该行的精准反问，引导用户自己修补。',
          '4. 全文精炼在 220 字以内，数学符号用 $...$。',
        ]
      : [
          `【当前状态机阶段：${s.stage}｜提示等级：${s.hintLevel}/${s.maxHintLevel}｜防剧透锁：开启】`,
          '1. 硬性禁止直接给出完整证明、完整推导或最终闭式答案！',
          '2. 每次回复严格控制在 180 字以内，且末尾只能提出【1 个】最锋利的核心反问。',
          s.stage === 'S0_DIAGNOSE'
            ? '3. 本轮任务（S0 摸底）：结合上下文，只问 1 个前置公理、物理图像或直觉假设问题，先摸清用户卡点。'
            : s.stage === 'S1_HYPOTHESIZE'
              ? '3. 本轮任务（S1 倒逼猜想）：要求用户先给出趋势/标度方向、量纲估计或潜在反例猜测，不要替他下结论。'
              : '3. 本轮任务（S2 渐进脚手架）：根据当前提示等级给出最多 1 条线索（0级=不剧透纯反问；1级=点出关键公理/守恒律名称；2级=给出关键中间量纲/边界构造方向；3级=给出下一步核心方程框架但留空待用户补全）。',
          '4. 数学公式使用标准 LaTeX（$...$）。',
        ];

  const metaInstruction = [
    '【隐藏协议（务必遵守）】',
    '在每次回复的最末尾，独占一行附加如下 HTML 注释尾标（不要放在代码块中，不要向用户解释此尾标）：',
    '<!-- COACH_META:{"nextStage":"S1_HYPOTHESIZE","turnQuality":0.85,"gapLines":[]} -->',
    '其中 nextStage 必须取自 S0_DIAGNOSE | S1_HYPOTHESIZE | S2_SCAFFOLD | S3_AUDIT_LINE | S4_SYNTHESIZE；turnQuality 为 0~1 小数；gapLines 为审计发现有问题的行号整数数组（非草稿审计时为 []）。',
  ];

  return [
    `你是「${SITE_CONFIG.title}」的${roleLabel}。`,
    '',
    '【当前问题上下文】',
    ctxLines.length ? ctxLines.join('\n') : '- 自由科研推演会话（无特定专题绑定）',
    '',
    ...stageRules,
    '',
    ...metaInstruction,
  ].join('\n');
}

/**
 * Strips BOTH complete `<!-- COACH_META:... -->` blocks AND partial/unclosed
 * streaming prefixes (`<!`, `<!-`, `<!--`, `<!-- COACH_META:...`) so comment
 * source NEVER leaks to the user during SSE streaming or final render.
 */
export function parseCoachMetaAndClean(rawText) {
  const input = String(rawText ?? '');
  let meta = null;
  let hasPendingMeta = false;

  // 1. Extract & strip all complete COACH_META HTML comments
  const completeRe = /<!--\s*COACH_META\s*:([\s\S]*?)-->/gi;
  let cleaned = input.replace(completeRe, (_, jsonPart) => {
    const candidate = String(jsonPart || '').trim();
    if (candidate) {
      try {
        const parsed = JSON.parse(candidate);
        if (parsed && typeof parsed === 'object') {
          meta = parsed;
        }
      } catch {
        // Ignore malformed JSON gracefully; comment is still stripped
      }
    }
    return '';
  });

  // 2. Strip any unclosed streaming `<!-- COACH_META...` tail (from `<!--` onwards)
  const lastCommentStart = cleaned.lastIndexOf('<!--');
  if (lastCommentStart !== -1) {
    const tail = cleaned.slice(lastCommentStart);
    if (!tail.includes('-->')) {
      const afterOpen = tail.slice(4).trimStart();
      const lower = afterOpen.toLowerCase();
      if (
        afterOpen.length === 0 ||
        'coach_meta:'.startsWith(lower) ||
        /^coach_meta\s*:/i.test(afterOpen)
      ) {
        cleaned = cleaned.slice(0, lastCommentStart);
        hasPendingMeta = true;
      }
    }
  }

  // 3. Strip partial opener `<!` or `<!-` at the very end of a streaming chunk
  if (/<!-?$/.test(cleaned)) {
    cleaned = cleaned.replace(/<!-?$/, '');
    hasPendingMeta = true;
  }

  cleaned = cleaned.replace(/[ \t]+\n*$/, '').trimEnd();

  return {
    cleanText: cleaned,
    meta,
    hasPendingMeta,
  };
}

/**
 * Formats user derivation draft lines into a numbered audit prompt for S3_AUDIT_LINE.
 */
export function buildDraftAuditPrompt(draftLines, ctx = {}) {
  const rawList = Array.isArray(draftLines)
    ? draftLines
    : String(draftLines ?? '').split(/\r?\n/);

  const lines = rawList
    .map((line) => String(line ?? '').trim())
    .filter(Boolean);

  const numbered = lines
    .map((line, idx) => {
      const stripped = line.replace(/^L?\d+\s*[:：.)]\s*/i, '');
      return `L${idx + 1}: ${stripped}`;
    })
    .join('\n');

  const titlePart = ctx?.title ? `针对专题「${ctx.title}」` : '针对当前推导问题';
  return [
    `请作为苏格拉底教练，${titlePart}对我提交的推导草稿进行逐行审计（仅标记 [OK] / [GAP: 缺前提] / [FALLACY: 反例打穿]，不要代写完整证明，针对首个关键错误行反问我如何修补）：`,
    '',
    numbered || 'L1: （草稿为空）',
  ].join('\n');
}

/**
 * Helper to highlight `[OK]`, `[GAP: ...]`, `[FALLACY: ...]` tags inside rendered audit HTML.
 */
export function highlightAuditTagsHtml(html) {
  return String(html ?? '')
    .replace(/\[OK\]/g, '<span class="fp-audit-badge fp-audit-ok">[OK]</span>')
    .replace(/\[GAP([^\]]*)\]/g, '<span class="fp-audit-badge fp-audit-gap">[GAP$1]</span>')
    .replace(/\[FALLACY([^\]]*)\]/g, '<span class="fp-audit-badge fp-audit-fallacy">[FALLACY$1]</span>');
}

export function renderSocraticHeaderHtml(session) {
  const s = session || createSocraticSession();
  const activeIdx = Math.max(0, STAGE_IDS.indexOf(s.stage));

  const stepsHtml = SOCRATIC_STAGES.map((st, idx) => {
    const isCurrent = st.id === s.stage;
    const isDone = idx < activeIdx || (s.revealUnlocked && st.id === 'S4_SYNTHESIZE');
    return `
      <span class="fp-stage-step${isCurrent ? ' is-current' : ''}${isDone ? ' is-done' : ''}" data-stage="${st.id}" title="${escapeHtml(st.desc)}">
        <span class="fp-stage-code">${st.code}</span>
        <span class="fp-stage-lbl">${escapeHtml(st.label)}</span>
      </span>
    `;
  }).join('<span class="fp-stage-arrow" aria-hidden="true">→</span>');

  const hintDisabled = s.revealUnlocked || s.hintLevel >= s.maxHintLevel;
  const revealLabel = s.revealUnlocked
    ? '🔓 已解锁完整解析'
    : '🔓 我已独立思考，解锁完整解析';

  return `
    <div class="fp-socratic-header" data-stage="${escapeHtml(s.stage)}" data-reveal="${s.revealUnlocked ? '1' : '0'}">
      <div class="fp-stage-track" aria-label="苏格拉底推演五态进度">${stepsHtml}</div>
      <div class="fp-socratic-controls">
        <button type="button" class="fp-soc-btn" data-soc-hint ${hintDisabled ? 'disabled' : ''} title="渐进提升脚手架提示等级（0→3）">
          💡 提示等级 <strong class="tabular-nums">${s.hintLevel}/${s.maxHintLevel}</strong>
        </button>
        <button type="button" class="fp-soc-btn${s.draftAuditMode ? ' is-active' : ''}" data-soc-audit aria-pressed="${s.draftAuditMode ? 'true' : 'false'}" title="切换至粘贴推导草稿逐行审计模式">
          📝 粘贴推导草稿逐行审计
        </button>
        <button type="button" class="fp-soc-btn fp-escape-btn${s.revealUnlocked ? ' is-unlocked' : ''}" data-soc-unlock ${s.revealUnlocked ? 'disabled' : ''} title="防挫败逃生阀：关闭防剧透锁并输出完整 LaTeX 解析">
          ${revealLabel}
        </button>
      </div>
    </div>
  `.trim();
}

/**
 * Renders interactive Socratic 5-stage progress header with hint (0->3),
 * draft line-audit toggle, and anti-frustration full-reveal escape hatch.
 * Mounts into `callbacks.containerEl` if provided; returns the DOM Element
 * (or HTML string in headless environments without `document`).
 */
export function renderSocraticHeader(session, callbacks = {}) {
  const html = renderSocraticHeaderHtml(session);
  if (typeof document === 'undefined') {
    return html;
  }

  const wrapper = document.createElement('div');
  wrapper.innerHTML = html;
  const headerEl = wrapper.firstElementChild;

  const hintBtn = headerEl.querySelector('[data-soc-hint]');
  if (hintBtn) {
    hintBtn.addEventListener('click', () => {
      if (session.hintLevel < session.maxHintLevel) {
        session.hintLevel += 1;
        if (session.stage === 'S0_DIAGNOSE' || session.stage === 'S1_HYPOTHESIZE') {
          session.stage = 'S2_SCAFFOLD';
        }
      }
      if (typeof callbacks?.onHint === 'function') {
        callbacks.onHint(session.hintLevel, session);
      }
    });
  }

  const auditBtn = headerEl.querySelector('[data-soc-audit]');
  if (auditBtn) {
    auditBtn.addEventListener('click', () => {
      session.draftAuditMode = !session.draftAuditMode;
      session.stage = session.draftAuditMode ? 'S3_AUDIT_LINE' : 'S2_SCAFFOLD';
      if (typeof callbacks?.onToggleDraftAudit === 'function') {
        callbacks.onToggleDraftAudit(session.draftAuditMode, session);
      }
    });
  }

  const unlockBtn = headerEl.querySelector('[data-soc-unlock]');
  if (unlockBtn) {
    unlockBtn.addEventListener('click', () => {
      if (session.revealUnlocked) return;
      session.revealUnlocked = true;
      session.revealedEarly = session.independentTurns < 2;
      session.stage = 'S4_SYNTHESIZE';
      recordFpEvent({
        domain: 'socratic',
        subtype: 'socratic_turn',
        capabilityDim: 'socratic',
        topicId: session.ctx?.topicId || '',
        pillarId: session.ctx?.pillarId || '',
        score: session.revealedEarly ? 0.45 : 0.9,
        meta: { unlocked: true, revealedEarly: session.revealedEarly, independentTurns: session.independentTurns },
      });
      if (typeof callbacks?.onUnlockReveal === 'function') {
        callbacks.onUnlockReveal(session);
      }
    });
  }

  if (callbacks?.containerEl) {
    callbacks.containerEl.innerHTML = '';
    callbacks.containerEl.appendChild(headerEl);
  }

  return headerEl;
}
