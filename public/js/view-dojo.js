// 数理经纬 · AxiomForge V4.0 — 推演道场视图 (288 题全量引擎 / 4 类题型 / 错题熔炉原地重做 / 6 维能力雷达靶向队列 / 艾宾浩斯 SRS)
import { PILLARS, LEVELS, TOPICS } from './data/curriculum-data.js';
import { QUESTIONS, QUESTION_TYPES } from './data/dojo-questions.js';
import { MATH_FP_QUESTIONS } from './data/dojo-fp-math.js';
import { registerMathDojoPlugins } from './dojo-plugins-math.js';
import {
  normalizeQuestion,
  renderQuestionInteractive,
  createTargetedQueue,
  mapKindToCapabilityDim,
} from './core/dojo-engine.js';
import { getLearningMode } from './core/study-mode.js';
import {
  getRadarSummary,
  renderRadarSvg,
  recordFpEvent,
  extractCoachFirstPrinciples,
} from './core/fp-telemetry.js';
import { SITE_CONFIG } from './core/site-config.js';
import { renderInlineMathText, renderLatex } from './math-render.js';
import { store } from './store.js';

// Ensure math first-principles interactive question plugins are registered on boot
registerMathDojoPlugins();

const ALL_QUESTIONS = [
  ...QUESTIONS.map((q) => normalizeQuestion({ ...q, kind: 'mcq', pillarId: q.pillarId || q.pillar || '' })),
  ...(Array.isArray(MATH_FP_QUESTIONS) ? MATH_FP_QUESTIONS : []).map((q) =>
    normalizeQuestion({ ...q, pillarId: q.pillarId || q.pillar || '' })
  ),
];

const KIND_LABELS = {
  all: '全部题型',
  fp: '第一性原理专练',
  proof_bug: '伪证明抓虫',
  axiom_ablation: '公理删减',
  counterexample_builder: '反例构造',
  mcq: '经典推演',
};

function getQuestionTitleOrStem(q) {
  if (!q) return '';
  if (q.stem) return q.stem;
  if (q.title && q.claim) return `${q.title} — ${q.claim}`;
  if (q.title && q.falseClaim) return `${q.title} — 伪命题：${q.falseClaim}`;
  if (q.title && q.prompt) return `${q.title} — ${q.prompt}`;
  return q.title || q.prompt || q.claim || q.falseClaim || '';
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function formatTimer(sec) {
  const s = Math.max(0, Math.floor(sec));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];
const CHALLENGE_COUNT = 10;
const CHALLENGE_DURATION_SEC = 600;

export function initDojoView(rootEl, nav) {
  const pillarMap = new Map(PILLARS.map((p) => [p.id, p]));
  const topicMap = new Map(TOPICS.map((t) => [t.id, t]));
  const levelMap = new Map(LEVELS.map((l) => [l.id, l]));
  const questionMap = new Map(ALL_QUESTIONS.map((q) => [q.id, q]));

  const state = {
    subtab: 'practice', // 'practice' | 'furnace' | 'srs'
    pillarId: 'all',
    topicId: 'all',
    kindFilter: 'all', // 'all' | 'fp' | 'proof_bug' | 'axiom_ablation' | 'counterexample_builder' | 'mcq'
    typeFilter: 'all',
    mode: 'zen', // 'zen' | 'challenge' | 'targeted'
    targetDim: '',
    queue: [],
    cursor: 0,
    answered: false,
    chosenIndex: -1,
    currentResponse: null,
    lastGradeResult: null,
    hintOpen: false,
    pluginCleanup: null,
    furnacePluginCleanups: [],
    // Challenge mode
    challengeActive: false,
    challengeFinished: false,
    challengeRemainingSec: CHALLENGE_DURATION_SEC,
    challengeElapsedSec: 0,
    challengeScore: 0,
    challengeStreak: 0,
    challengeMaxStreak: 0,
    challengeResults: [],
    timerHandle: null,
    // Furnace inline retry
    furnaceFilter: 'all',
    furnaceAttempts: {},
    furnaceClearing: new Set(),
  };

  function cleanupPlugins() {
    if (typeof state.pluginCleanup === 'function') {
      try {
        state.pluginCleanup();
      } catch {
        // ignore
      }
    }
    state.pluginCleanup = null;
    for (const fn of state.furnacePluginCleanups) {
      if (typeof fn === 'function') {
        try {
          fn();
        } catch {
          // ignore
        }
      }
    }
    state.furnacePluginCleanups = [];
  }

  function getLiveRadar() {
    if (typeof nav?.getRadarSummary === 'function') return nav.getRadarSummary();
    const srsMetrics = typeof store.getSrsRetentionMetrics === 'function' ? store.getSrsRetentionMetrics() : null;
    return getRadarSummary(srsMetrics);
  }

  function stopTimer() {
    if (state.timerHandle) {
      clearInterval(state.timerHandle);
      state.timerHandle = null;
    }
  }

  function startChallengeTimer() {
    stopTimer();
    state.timerHandle = setInterval(() => {
      if (!state.challengeActive || state.challengeFinished) {
        stopTimer();
        return;
      }
      state.challengeElapsedSec += 1;
      state.challengeRemainingSec = Math.max(0, state.challengeRemainingSec - 1);
      const timerEl = rootEl.querySelector('[data-dojo-timer]');
      if (timerEl) {
        timerEl.textContent = `⏱ ${formatTimer(state.challengeRemainingSec)}`;
        if (state.challengeRemainingSec <= 60) {
          timerEl.className = 'af-badge af-badge-crimson af-badge-mono tabular-nums';
        }
      }
      if (state.challengeRemainingSec <= 0) {
        finishChallenge();
      }
    }, 1000);
  }

  function getFilteredQuestions() {
    const list = ALL_QUESTIONS.filter((q) => {
      if (state.pillarId !== 'all' && q.pillarId !== state.pillarId) return false;
      if (state.topicId !== 'all' && q.topicId !== state.topicId) return false;
      if (state.kindFilter === 'fp' && q.kind === 'mcq') return false;
      if (state.kindFilter !== 'all' && state.kindFilter !== 'fp' && q.kind !== state.kindFilter) return false;
      if (state.typeFilter !== 'all' && q.kind === 'mcq' && q.type !== state.typeFilter) return false;
      return true;
    });

    // In 'train' learning mode, prioritize interactive first-principles questions first
    if (getLearningMode() === 'train') {
      const fpFirst = list.filter((q) => q.kind !== 'mcq');
      const mcqRest = list.filter((q) => q.kind === 'mcq');
      return [...fpFirst, ...mcqRest];
    }
    return list;
  }

  function rebuildQueue({ autoStartChallenge = false } = {}) {
    stopTimer();
    const filtered = getFilteredQuestions();
    state.answered = false;
    state.chosenIndex = -1;
    state.currentResponse = null;
    state.lastGradeResult = null;
    state.hintOpen = false;
    state.cursor = 0;

    if (state.mode === 'targeted') {
      const radar = getLiveRadar();
      const mistakeIds = (typeof store.getWrongIds === 'function' ? store.getWrongIds() : []);
      const qStats = store.getState()?.questionStats || {};
      const clearedIds = Object.entries(qStats)
        .filter(([, st]) => st?.correct > 0 && st?.wrongCount === 0)
        .map(([id]) => id);
      const pool = filtered.length >= 6 ? filtered : ALL_QUESTIONS;
      state.queue = createTargetedQueue(pool, radar, {
        limit: 12,
        preferFpKinds: true,
        targetDim: state.targetDim || radar?.weakestDim || 'falsification',
        mistakeIds,
        clearedIds,
      });
      state.challengeActive = false;
      state.challengeFinished = false;
    } else if (state.mode === 'challenge') {
      const pool = filtered.length >= CHALLENGE_COUNT ? filtered : ALL_QUESTIONS;
      state.queue = shuffleArray(pool).slice(0, Math.min(CHALLENGE_COUNT, pool.length));
      state.challengeActive = true;
      state.challengeFinished = false;
      state.challengeRemainingSec = CHALLENGE_DURATION_SEC;
      state.challengeElapsedSec = 0;
      state.challengeScore = 0;
      state.challengeStreak = 0;
      state.challengeMaxStreak = 0;
      state.challengeResults = [];
      if (autoStartChallenge && state.queue.length > 0) {
        startChallengeTimer();
      }
    } else {
      state.queue = filtered;
      state.challengeActive = false;
      state.challengeFinished = false;
    }
  }

  function finishChallenge() {
    stopTimer();
    state.challengeActive = false;
    state.challengeFinished = true;
    render();
  }

  function getMistakeRecords() {
    const raw = typeof store.getMistakes === 'function' ? store.getMistakes() : [];
    const normalized = [];
    for (const item of raw) {
      const qId = item?.id || item?.qId || item?.questionId;
      const rawQ = questionMap.get(qId) || item?.question;
      if (!rawQ) continue;
      const q = normalizeQuestion(rawQ);
      const wrongCount = Number(item?.wrongCount ?? item?.stats?.wrongCount ?? 1);
      normalized.push({
        id: q.id,
        question: q,
        wrongCount: Math.max(1, wrongCount),
        attempts: Number(item?.attempts ?? item?.stats?.attempts ?? wrongCount),
        lastWrongAt: item?.lastWrongAt || item?.stats?.lastWrongAt || '',
      });
    }
    normalized.sort((a, b) => b.wrongCount - a.wrongCount);
    return normalized;
  }

  function computeFurnaceStats(mistakes) {
    const appState = store.getState() || {};
    const qStats = appState.questionStats || {};
    let totalAttempts = 0;
    let totalCorrect = 0;
    let clearedCount = 0;

    for (const st of Object.values(qStats)) {
      if (!st || typeof st !== 'object') continue;
      totalAttempts += Number(st.attempts || 0);
      totalCorrect += Number(st.correct || 0);
      if (Number(st.wrongCount || 0) > 0 && st.masteredInFurnace) {
        clearedCount += 1;
      }
    }

    const stubbornCount = mistakes.filter((m) => m.wrongCount >= 2).length;
    const accuracy = totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 0;

    return {
      pendingCount: mistakes.length,
      stubbornCount,
      clearedCount,
      accuracy,
      totalAttempts,
    };
  }

  function getNormalizedDueReviews() {
    const raw = typeof store.getDueReviews === 'function' ? store.getDueReviews() : null;
    let dueList = [];

    if (Array.isArray(raw)) {
      dueList = raw;
    } else if (raw && typeof raw === 'object') {
      dueList = Array.isArray(raw.dueTopics)
        ? raw.dueTopics
        : Array.isArray(raw.due)
          ? raw.due
          : Array.isArray(raw.items)
            ? raw.items
            : Array.isArray(raw.list)
              ? raw.list
              : [];
    }

    const now = Date.now();
    const srsMap = store.getState()?.srs || {};
    const normalized = dueList
      .map((entry) => {
        const topicId = typeof entry === 'string' ? entry : entry?.topicId || entry?.id || entry?.topic?.id;
        const topic = entry?.topic || topicMap.get(topicId);
        if (!topic) return null;
        const rec = srsMap[topic.id] || entry?.srs || entry || {};
        const intervalDays = Number(rec.intervalDays || entry?.intervalDays || 1);
        const easeFactor = Number(rec.easeFactor || entry?.easeFactor || 2.5);
        const reps = Number(rec.reps || entry?.reps || 0);
        const nextReviewAt = rec.nextReviewAt ? new Date(rec.nextReviewAt).getTime() : 0;
        const isDue = entry?.isDue ?? (nextReviewAt > 0 ? nextReviewAt <= now : true);
        const lastStamp = rec.lastReviewedAt || rec.updatedAt || '';
        const daysSince = lastStamp
          ? Math.max(0, (now - new Date(lastStamp).getTime()) / 86400000)
          : intervalDays;
        const stability = Math.max(1.2, intervalDays * (easeFactor / 2.2));
        const retention =
          typeof entry?.retentionPct === 'number'
            ? Math.round(entry.retentionPct)
            : typeof entry?.retention === 'number'
              ? entry.retention <= 1
                ? Math.round(entry.retention * 100)
                : Math.round(entry.retention)
              : Math.round(Math.exp(-daysSince / stability) * 100);
        return {
          topic,
          intervalDays,
          easeFactor,
          reps,
          isDue,
          retention: Math.max(5, Math.min(100, retention)),
          nextReviewAt: rec.nextReviewAt || '',
        };
      })
      .filter(Boolean);

    return { dueList: normalized, srsMap };
  }

  function getNormalizedPillarProgress() {
    const raw = typeof store.getPillarProgress === 'function' ? store.getPillarProgress() : [];
    const appState = store.getState() || {};
    const masteredMap = appState.masteredTopics || {};
    const qStats = appState.questionStats || {};

    const byId = new Map();
    if (Array.isArray(raw)) {
      for (const item of raw) {
        const pid = item?.pillarId || item?.id || item?.pillar?.id;
        if (pid) byId.set(pid, item);
      }
    } else if (raw && typeof raw === 'object') {
      for (const [k, v] of Object.entries(raw)) {
        byId.set(k, v);
      }
    }

    return PILLARS.map((pillar) => {
      const entry = byId.get(pillar.id) || {};
      const pillarTopics = TOPICS.filter((t) => t.pillarId === pillar.id);
      const total = Number(entry.total ?? entry.totalTopics ?? pillarTopics.length) || pillarTopics.length;
      const mastered =
        typeof entry.mastered === 'number'
          ? entry.mastered
          : pillarTopics.filter((t) => masteredMap[t.id]?.level === 'mastered').length;
      const learning =
        typeof entry.learning === 'number'
          ? entry.learning
          : pillarTopics.filter((t) => masteredMap[t.id]?.level === 'learning').length;

      const pQuestions = ALL_QUESTIONS.filter((q) => q.pillarId === pillar.id);
      let att = 0;
      let cor = 0;
      for (const q of pQuestions) {
        const st = qStats[q.id];
        if (st) {
          att += Number(st.attempts || 0);
          cor += Number(st.correct || 0);
        }
      }
      const accuracy =
        typeof entry.accuracy === 'number'
          ? Math.round(entry.accuracy)
          : att > 0
            ? Math.round((cor / att) * 100)
            : null;
      const pct =
        typeof entry.weightedPercent === 'number'
          ? Math.round(entry.weightedPercent)
          : typeof entry.percent === 'number'
            ? Math.round(entry.percent)
            : total > 0
              ? Math.round(((mastered + learning * 0.45) / total) * 100)
              : 0;

      return {
        pillar,
        total,
        mastered,
        learning,
        percent: Math.max(0, Math.min(100, pct)),
        accuracy,
        attempts: att,
      };
    });
  }

  function buildQuestionResearchPayload(q, chosenIndexOrResp = -1, { forceSocratic = false, gradeRes = null } = {}) {
    const topic = topicMap.get(q.topicId);
    const pillar = pillarMap.get(q.pillarId);
    const isMcq = q.kind === 'mcq';
    const chosenIdx = Number.isInteger(chosenIndexOrResp) ? chosenIndexOrResp : -1;
    const chosenText = isMcq && chosenIdx >= 0 && q.options?.[chosenIdx] ? q.options[chosenIdx] : '';
    const correctText = isMcq ? q.options?.[q.answer] || '' : q.validExampleText || '';
    const stemSummary = getQuestionTitleOrStem(q);
    const kindLabel = KIND_LABELS[q.kind] || QUESTION_TYPES[q.type] || '推演题';

    const mistakeSnapshot = {
      questionId: q.id,
      topicId: q.topicId,
      kind: q.kind,
      qType: q.type || q.kind,
      userAnswer: chosenIndexOrResp,
      diagnostic: gradeRes?.diagnostic || '',
      trapTag: gradeRes?.trapTag || q.trapTag || '',
    };

    const prompt = forceSocratic
      ? [
          `我在推演道场的【${kindLabel}】中答错了关于「${topic ? topic.title : q.topicId}」的题目：`,
          `题目：${stemSummary}`,
          mistakeSnapshot.diagnostic ? `系统诊断：${mistakeSnapshot.diagnostic}` : '',
          `请用苏格拉底防剧透方式从 S0 摸底反问我，不要直接给答案，引导我自己发现公理或逻辑漏洞！`,
        ]
          .filter(Boolean)
          .join('\n')
      : [
          `我在「数理经纬 · 推演道场」遇到一道关于【${topic ? topic.title : q.topicId}】的${kindLabel}：`,
          `题目：${stemSummary}`,
          chosenText && chosenIdx !== q.answer ? `我误选了：${chosenText}` : '',
          correctText ? `参考答案/反例：${correctText}` : '',
          `请用严谨而通俗的数学语言逐步推演核心原理、常见陷阱，并给出第一性原理直觉帮助我彻底攻克此题。`,
        ]
          .filter(Boolean)
          .join('\n');

    return {
      mode: forceSocratic ? 'socratic' : 'audit',
      forceSocratic,
      sourceType: 'dojo',
      topicId: q.topicId,
      pillarId: q.pillarId,
      title: `错题推演拆解 · ${topic ? topic.title : q.topicId}`,
      subtitle: `${pillar ? pillar.shortName : ''} · ${kindLabel}`,
      summary: stemSummary,
      formulaLatex: q.formulaLatex || topic?.formulaLatex || '',
      firstPrinciples: topic ? extractCoachFirstPrinciples(topic) : null,
      mistakeSnapshot,
      prompt,
      suggestions: forceSocratic
        ? [
            '请先问我 1 个核心前置公理问题，帮我定位卡点（不要剧透）',
            '如果我重写一遍推导草稿，请帮我逐行标出 [OK]/[GAP]/[FALLACY]',
            '帮我从反例角度反推这个命题为什么会崩塌',
          ]
        : [
            `请逐步推演这道题的核心公理与唯一正确逻辑`,
            `若放宽题设关键条件，能否构造一个最简反例？`,
            `这道题背后的核心数学结构在科研建模中有哪些典型应用？`,
          ],
    };
  }

  // ==================== PRECISION SVG 1: Ebbinghaus Retention Curve ====================

  function renderEbbinghausSvg(srsMap) {
    const W = 620;
    const H = 260;
    const padL = 46;
    const padR = 22;
    const padT = 30;
    const padB = 34;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const maxDays = 30;

    const xOf = (d) => padL + (d / maxDays) * plotW;
    const yOf = (r) => padT + (1 - r / 100) * plotH;

    // Standard forgetting curve R(t) = 100 * exp(-t / 2.4)
    const stdPts = [];
    for (let d = 0; d <= maxDays; d += 0.5) {
      const r = 100 * Math.exp(-d / 2.4);
      stdPts.push(`${xOf(d).toFixed(1)},${yOf(r).toFixed(1)}`);
    }
    const stdPath = `M ${stdPts.join(' L ')}`;

    // SRS consolidated curve with review checkpoints at D+1, D+3, D+7, D+14
    const segs = [
      { start: 0, end: 1, s: 2.6 },
      { start: 1, end: 3, s: 6.5 },
      { start: 3, end: 7, s: 14.0 },
      { start: 7, end: 14, s: 28.0 },
      { start: 14, end: 30, s: 64.0 },
    ];
    const srsPts = [];
    const boostDots = [];
    segs.forEach((seg, idx) => {
      if (idx > 0) {
        boostDots.push({ day: seg.start, r: 98 });
        srsPts.push(`${xOf(seg.start).toFixed(1)},${yOf(98).toFixed(1)}`);
      }
      for (let d = seg.start; d <= seg.end + 0.001; d += 0.5) {
        const clamped = Math.min(d, seg.end);
        const dt = clamped - seg.start;
        const base = idx === 0 ? 100 : 98;
        const r = base * Math.exp(-dt / seg.s);
        srsPts.push(`${xOf(clamped).toFixed(1)},${yOf(r).toFixed(1)}`);
      }
    });
    const srsPath = `M ${srsPts.join(' L ')}`;
    const srsArea = `${srsPath} L ${xOf(maxDays).toFixed(1)},${yOf(0).toFixed(1)} L ${xOf(0).toFixed(1)},${yOf(0).toFixed(1)} Z`;

    // User's live mastery points
    const userDots = [];
    const now = Date.now();
    for (const [tid, rec] of Object.entries(srsMap || {})) {
      if (!rec) continue;
      const t = topicMap.get(tid);
      if (!t) continue;
      const interval = Math.max(0.5, Math.min(maxDays - 0.5, Number(rec.intervalDays || 1)));
      const ease = Number(rec.easeFactor || 2.5);
      const lastStamp = rec.lastReviewedAt || rec.updatedAt || '';
      const updatedMs = lastStamp ? new Date(lastStamp).getTime() : now;
      const elapsedDays = Math.max(0, (now - updatedMs) / 86400000);
      const stability = Math.max(1.5, interval * (ease / 2.2));
      const retention = Math.max(12, Math.min(99, Math.round(100 * Math.exp(-elapsedDays / stability))));
      userDots.push({ title: t.title, day: interval, retention });
    }

    const yTicks = [0, 25, 50, 70, 100];
    const xTicks = [0, 1, 3, 7, 14, 21, 30];

    return `
      <svg class="af-chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="艾宾浩斯遗忘曲线与SRS间隔巩固对比图">
        <defs>
          <linearGradient id="afSrsAreaFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="var(--af-accent)" stop-opacity="0.18"/>
            <stop offset="100%" stop-color="var(--af-accent)" stop-opacity="0.01"/>
          </linearGradient>
        </defs>

        ${yTicks
          .map((val) => {
            const y = yOf(val);
            const isTh = val === 70;
            return `
              <line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}"
                stroke="${isTh ? 'var(--af-emerald)' : 'var(--af-svg-grid)'}"
                stroke-width="${isTh ? '1.2' : '1'}"
                ${isTh ? 'stroke-dasharray="4 4"' : ''} />
              <text x="${padL - 8}" y="${(y + 3.5).toFixed(1)}" text-anchor="end"
                fill="${isTh ? 'var(--af-emerald)' : 'var(--af-ink-3)'}"
                font-size="10.5" font-family="var(--af-font-mono)">${val}%</text>
            `;
          })
          .join('')}

        <text x="${W - padR - 4}" y="${(yOf(70) - 5).toFixed(1)}" text-anchor="end"
          fill="var(--af-emerald)" font-size="10" font-weight="600">70% 巩固安全线</text>

        ${xTicks
          .map((d) => {
            const x = xOf(d);
            return `
              <line x1="${x.toFixed(1)}" y1="${padT}" x2="${x.toFixed(1)}" y2="${H - padB}"
                stroke="var(--af-svg-grid)" stroke-width="1" />
              <text x="${x.toFixed(1)}" y="${H - padB + 16}" text-anchor="middle"
                fill="var(--af-ink-3)" font-size="10.5" font-family="var(--af-font-mono)">${d === 0 ? '今日' : `D+${d}`}</text>
            `;
          })
          .join('')}

        <line x1="${padL}" y1="${H - padB}" x2="${W - padR}" y2="${H - padB}" stroke="var(--af-border-strong)" stroke-width="1.2"/>
        <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${H - padB}" stroke="var(--af-border-strong)" stroke-width="1.2"/>

        <path d="${srsArea}" fill="url(#afSrsAreaFill)" />
        <path d="${stdPath}" fill="none" stroke="var(--af-crimson)" stroke-width="1.8" stroke-dasharray="5 4" opacity="0.72" />
        <path d="${srsPath}" fill="none" stroke="var(--af-accent)" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" />

        ${boostDots
          .map(
            (pt) => `
            <circle cx="${xOf(pt.day).toFixed(1)}" cy="${yOf(pt.r).toFixed(1)}" r="3.5"
              fill="var(--af-surface)" stroke="var(--af-accent)" stroke-width="2" />
          `
          )
          .join('')}

        ${userDots
          .slice(0, 14)
          .map(
            (dot) => `
            <circle cx="${xOf(dot.day).toFixed(1)}" cy="${yOf(dot.retention).toFixed(1)}" r="5"
              fill="var(--af-emerald)" stroke="var(--af-surface)" stroke-width="2">
              <title>${escapeHtml(dot.title)} · 间隔 ${dot.day.toFixed(1)} 天 · 记忆保持率 ${dot.retention}%</title>
            </circle>
          `
          )
          .join('')}

        <g transform="translate(${padL + 4}, 14)">
          <line x1="0" y1="0" x2="18" y2="0" stroke="var(--af-accent)" stroke-width="2.4" />
          <text x="23" y="3.5" fill="var(--af-ink-2)" font-size="11">SRS 间隔巩固</text>

          <line x1="112" y1="0" x2="130" y2="0" stroke="var(--af-crimson)" stroke-width="1.8" stroke-dasharray="4 3" />
          <text x="135" y="3.5" fill="var(--af-ink-2)" font-size="11">标准遗忘曲线</text>

          <circle cx="226" cy="0" r="4" fill="var(--af-emerald)" />
          <text x="235" y="3.5" fill="var(--af-ink-2)" font-size="11">当前掌握点 (${userDots.length})</text>
        </g>
      </svg>
    `;
  }

  // ==================== PRECISION SVG 2: 8 Pillars Mastery Matrix ====================

  function renderPillarProgressSvg(pillarRows) {
    const W = 560;
    const rowH = 31;
    const padT = 10;
    const padB = 10;
    const H = padT + pillarRows.length * rowH + padB;
    const barX = 96;
    const barW = 344;

    return `
      <svg class="af-chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="八大数学支柱掌握度横向精密条形图">
        ${pillarRows
          .map((row, idx) => {
            const y = padT + idx * rowH;
            const fillW = Math.max(row.percent > 0 ? 6 : 0, (row.percent / 100) * barW);
            const barColor = row.pillar.color || 'var(--af-accent)';
            return `
              <g data-srs-pillar="${escapeHtml(row.pillar.id)}" style="cursor:pointer;">
                <circle cx="10" cy="${y + 11}" r="4" fill="${barColor}" />
                <text x="20" y="${y + 15}" fill="var(--af-ink)" font-size="12" font-weight="600">
                  ${escapeHtml(row.pillar.shortName)}
                </text>
                <rect x="${barX}" y="${y + 4}" width="${barW}" height="14" rx="7"
                  fill="var(--af-surface-2)" stroke="var(--af-border)" stroke-width="0.8" />
                ${
                  fillW > 0
                    ? `<rect x="${barX}" y="${y + 4}" width="${fillW.toFixed(1)}" height="14" rx="7" fill="${barColor}" opacity="0.88" />`
                    : ''
                }
                <text x="${barX + barW + 10}" y="${y + 15}" fill="var(--af-ink)" font-size="11.5" font-weight="700" font-family="var(--af-font-mono)">
                  ${row.percent}%
                </text>
                <text x="${W - 4}" y="${y + 15}" text-anchor="end" fill="var(--af-ink-3)" font-size="10.5" font-family="var(--af-font-mono)">
                  ${row.mastered}/${row.total} 专题
                </text>
              </g>
            `;
          })
          .join('')}
      </svg>
    `;
  }

  // ==================== SUBTAB 01: PRACTICE ====================

  function renderPracticeSubtab() {
    const availableTopics =
      state.pillarId === 'all' ? TOPICS : TOPICS.filter((t) => t.pillarId === state.pillarId);
    const mistakesCount = getMistakeRecords().length;
    const fpCount = ALL_QUESTIONS.filter((q) => q.kind !== 'mcq').length;
    const bugCount = ALL_QUESTIONS.filter((q) => q.kind === 'proof_bug').length;
    const ablCount = ALL_QUESTIONS.filter((q) => q.kind === 'axiom_ablation').length;
    const ceCount = ALL_QUESTIONS.filter((q) => q.kind === 'counterexample_builder').length;
    const mcqCount = ALL_QUESTIONS.filter((q) => q.kind === 'mcq').length;
    const radar = getLiveRadar();
    const targetDimMeta =
      SITE_CONFIG.radarDims.find((d) => d.id === (state.targetDim || radar?.weakestDim)) ||
      SITE_CONFIG.radarDims[2];

    const kindPills = `
      <div class="af-pills" role="group" aria-label="按第一性原理交互题型筛选" style="margin-bottom:4px;">
        <button type="button" class="af-pill ${state.kindFilter === 'all' && state.mode !== 'targeted' ? 'active' : ''}" data-dojo-kind="all">
          全部 (${ALL_QUESTIONS.length})
        </button>
        <button type="button" class="af-pill ${state.kindFilter === 'fp' && state.mode !== 'targeted' ? 'active' : ''}" data-dojo-kind="fp">
          🧱 第一性原理专练 (${fpCount})
        </button>
        <button type="button" class="af-pill ${state.kindFilter === 'proof_bug' && state.mode !== 'targeted' ? 'active' : ''}" data-dojo-kind="proof_bug">
          🐛 伪证明抓虫 (${bugCount})
        </button>
        <button type="button" class="af-pill ${state.kindFilter === 'axiom_ablation' && state.mode !== 'targeted' ? 'active' : ''}" data-dojo-kind="axiom_ablation">
          ✂️ 公理删减 (${ablCount})
        </button>
        <button type="button" class="af-pill ${state.kindFilter === 'counterexample_builder' && state.mode !== 'targeted' ? 'active' : ''}" data-dojo-kind="counterexample_builder">
          ⚡ 反例构造 (${ceCount})
        </button>
        <button type="button" class="af-pill ${state.kindFilter === 'mcq' && state.mode !== 'targeted' ? 'active' : ''}" data-dojo-kind="mcq">
          📘 经典推演 (${mcqCount})
        </button>
        <button type="button" class="af-pill" data-dojo-subtab="furnace">
          🔥 错题熔炉 (${mistakesCount})
        </button>
      </div>
    `;

    const filterBar = `
      ${kindPills}
      <div class="af-dojo-filters">
        <select class="af-select" data-dojo-filter="pillar" aria-label="按学科支柱筛选">
          <option value="all" ${state.pillarId === 'all' ? 'selected' : ''}>全部 8 大支柱 (${ALL_QUESTIONS.length} 题)</option>
          ${PILLARS.map(
            (p) =>
              `<option value="${escapeHtml(p.id)}" ${state.pillarId === p.id ? 'selected' : ''}>${escapeHtml(p.shortName)} · ${escapeHtml(p.name)}</option>`
          ).join('')}
        </select>

        <select class="af-select" data-dojo-filter="topic" aria-label="按核心专题筛选" style="max-width:260px;">
          <option value="all" ${state.topicId === 'all' ? 'selected' : ''}>全部专题 (${availableTopics.length})</option>
          ${availableTopics
            .map(
              (t) =>
                `<option value="${escapeHtml(t.id)}" ${state.topicId === t.id ? 'selected' : ''}>${escapeHtml(t.code)} ${escapeHtml(t.title)}</option>`
            )
            .join('')}
        </select>

        ${
          state.kindFilter === 'mcq' || state.kindFilter === 'all'
            ? `<select class="af-select" data-dojo-filter="type" aria-label="按经典小题型筛选">
                <option value="all" ${state.typeFilter === 'all' ? 'selected' : ''}>全部经典子类</option>
                ${Object.entries(QUESTION_TYPES)
                  .map(
                    ([k, label]) =>
                      `<option value="${escapeHtml(k)}" ${state.typeFilter === k ? 'selected' : ''}>${escapeHtml(label)}</option>`
                  )
                  .join('')}
              </select>`
            : ''
        }

        <div class="af-seg-tabs" role="group" aria-label="练习模式" style="margin-left:auto;">
          <button type="button" class="af-seg-tab ${state.mode === 'zen' ? 'active' : ''}" data-dojo-mode="zen">
            无压精练
          </button>
          <button type="button" class="af-seg-tab ${state.mode === 'targeted' ? 'active' : ''}" data-dojo-mode="targeted">
            🎯 雷达弱项靶向队列
          </button>
          <button type="button" class="af-seg-tab ${state.mode === 'challenge' ? 'active' : ''}" data-dojo-mode="challenge">
            ⏱ 限时挑战
          </button>
        </div>
      </div>
      ${
        state.mode === 'targeted'
          ? `<div class="fp-radar-weak-cta" style="margin-bottom:4px;">
              <span>🎯 <strong>雷达弱项靶向队列已启用</strong>：当前优先攻克「<strong>${escapeHtml(targetDimMeta?.label || '反例与抓虫力')}</strong>」（优先推送第一性原理交互题，答题实时刷新 6 维能力雷达）。</span>
              <button type="button" class="af-btn af-btn-ghost af-btn-xs" data-dojo-mode="zen">退出靶向模式</button>
            </div>`
          : ''
      }
    `;

    // Challenge summary view
    if (state.mode === 'challenge' && state.challengeFinished) {
      const total = state.queue.length || CHALLENGE_COUNT;
      const correctNum = state.challengeResults.filter((r) => r.isCorrect).length;
      const wrongNum = state.challengeResults.length - correctNum;
      const acc = total > 0 ? Math.round((correctNum / total) * 100) : 0;

      return `
        ${filterBar}
        <section class="af-quiz-card">
          <div>
            <span class="af-eyebrow" style="margin-bottom:10px;">TIMED CHALLENGE REPORT · 10 题挑战战报</span>
            <h2 class="af-page-title" style="font-size:22px;">
              ${acc >= 80 ? '推演精准，直觉与严密兼具！' : acc >= 50 ? '稳步进阶，建议复盘错题细节' : '完成淬炼，错题已自动汇入熔炉'}
            </h2>
          </div>

          <div class="af-kpi-strip" style="margin-bottom:0;">
            <div class="af-kpi-item af-kpi-accent">
              <div class="af-kpi-label"><span>挑战总分</span></div>
              <div class="af-kpi-value">${state.challengeScore}<span class="af-kpi-denom">分</span></div>
            </div>
            <div class="af-kpi-item af-kpi-emerald">
              <div class="af-kpi-label"><span>正确率</span></div>
              <div class="af-kpi-value">${acc}%<span class="af-kpi-denom">(${correctNum}/${total})</span></div>
            </div>
            <div class="af-kpi-item af-kpi-amber">
              <div class="af-kpi-label"><span>最高连对</span></div>
              <div class="af-kpi-value">${state.challengeMaxStreak}<span class="af-kpi-denom">连击</span></div>
            </div>
            <div class="af-kpi-item">
              <div class="af-kpi-label"><span>累计用时</span></div>
              <div class="af-kpi-value">${formatTimer(state.challengeElapsedSec)}</div>
            </div>
          </div>

          <div class="af-quiz-actions">
            <div class="af-wb-cta-group">
              <button type="button" class="af-btn af-btn-primary" data-dojo-action="restart-challenge">
                🔄 再来一轮 10 题挑战
              </button>
              ${
                wrongNum > 0
                  ? `<button type="button" class="af-btn af-btn-secondary" data-dojo-subtab="furnace">🔥 去错题熔炉清零 (${wrongNum} 题)</button>`
                  : ''
              }
            </div>
            <button type="button" class="af-btn af-btn-ghost" data-dojo-mode="zen">切回无压精练</button>
          </div>
        </section>
      `;
    }

    const q = state.queue[state.cursor];
    if (!q) {
      return `
        ${filterBar}
        <div class="af-empty">
          <p style="margin:0 0 12px;font-weight:650;color:var(--af-ink);">当前筛选条件下暂无匹配题目</p>
          <button type="button" class="af-btn af-btn-primary af-btn-sm" data-dojo-action="reset-filters">重置全部筛选</button>
        </div>
      `;
    }

    const pillar = pillarMap.get(q.pillarId);
    const topic = topicMap.get(q.topicId);
    const level = levelMap.get(q.level || q.difficulty);
    const isMcq = q.kind === 'mcq';
    const isCorrect = state.answered
      ? isMcq
        ? state.chosenIndex === q.answer
        : Boolean(state.lastGradeResult?.isCorrect ?? state.lastGradeResult?.correct)
      : false;
    const kindBadgeText = isMcq
      ? QUESTION_TYPES[q.type] || '经典推演'
      : KIND_LABELS[q.kind] || q.kind;
    const progressPct =
      state.queue.length > 0
        ? Math.round(((state.cursor + (state.answered ? 1 : 0)) / state.queue.length) * 100)
        : 0;

    return `
      ${filterBar}

      <section class="af-quiz-card">
        <div class="af-quiz-progress-bar" aria-hidden="true">
          <div class="af-quiz-progress-fill" style="width:${progressPct}%"></div>
        </div>

        <div class="af-quiz-meta">
          <div class="af-chip-list">
            <span class="af-badge">
              <span class="af-dot" style="background:${escapeHtml(pillar?.color || 'var(--af-accent)')}"></span>
              ${escapeHtml(pillar?.shortName || q.pillarId)}
            </span>
            <span class="af-badge af-badge-mono">${escapeHtml(topic ? `${topic.code} ${topic.title}` : q.topicId)}</span>
            <span class="af-badge ${isMcq ? 'af-badge-accent' : 'af-badge-amber'}">${escapeHtml(kindBadgeText)}</span>
            ${level ? `<span class="af-badge">L${level.id} ${escapeHtml(level.name)}</span>` : ''}
          </div>

          <div class="af-chip-list tabular-nums">
            ${
              state.mode === 'challenge'
                ? `
                  <span class="af-badge af-badge-emerald af-badge-mono">得分 ${state.challengeScore}</span>
                  <span class="af-badge ${state.challengeRemainingSec <= 60 ? 'af-badge-crimson' : 'af-badge-amber'} af-badge-mono" data-dojo-timer>
                    ⏱ ${formatTimer(state.challengeRemainingSec)}
                  </span>
                `
                : ''
            }
            <span class="af-badge af-badge-mono">第 ${state.cursor + 1} / ${state.queue.length} 题</span>
          </div>
        </div>

        ${
          isMcq
            ? `
              <div class="af-quiz-stem">
                ${renderInlineMathText(q.stem)}
              </div>

              <!-- Default-Collapsed Hint (Alt+H) -->
              <div style="display:flex;flex-direction:column;gap:8px;">
                <div>
                  <button type="button" class="af-btn af-btn-secondary af-btn-xs" data-dojo-action="toggle-hint" aria-expanded="${state.hintOpen}">
                    <span>💡 破题口诀</span>
                    <span class="af-badge af-badge-mono" style="padding:1px 5px;font-size:10.5px;">Alt+H</span>
                    <span style="color:var(--af-ink-3);">${state.hintOpen ? '收起 ▲' : '展开 ▼'}</span>
                  </button>
                </div>
                ${
                  state.hintOpen
                    ? `<div class="af-quiz-hint-box"><strong>破题口诀：</strong>${renderInlineMathText(q.hint || '抓住定义域、不变量与边界条件逐步推演。')}</div>`
                    : ''
                }
              </div>

              <!-- 4 Options -->
              <div class="af-quiz-options" role="radiogroup" aria-label="题目选项">
                ${q.options
                  .map((opt, idx) => {
                    let cls = '';
                    if (state.answered) {
                      if (idx === q.answer) cls = 'correct';
                      else if (idx === state.chosenIndex) cls = 'wrong';
                    }
                    return `
                      <button type="button" class="af-quiz-opt ${cls}" data-dojo-option="${idx}" ${state.answered ? 'disabled' : ''}>
                        <span class="af-quiz-opt-key tabular-nums">${idx + 1}</span>
                        <span style="flex:1;min-width:0;">
                          <strong style="margin-right:6px;font-family:var(--af-font-mono);color:var(--af-ink-3);">${OPTION_LETTERS[idx]}.</strong>
                          ${renderInlineMathText(opt)}
                        </span>
                      </button>
                    `;
                  })
                  .join('')}
              </div>

              <!-- Keyboard Hints -->
              <div style="display:flex;align-items:center;flex-wrap:wrap;gap:14px;font-size:12px;color:var(--af-ink-3);">
                <span>键盘快捷：<strong style="font-family:var(--af-font-mono);color:var(--af-ink-2);">1–4</strong> 作答</span>
                <span><strong style="font-family:var(--af-font-mono);color:var(--af-ink-2);">Alt+H</strong> 破题口诀</span>
                <span><strong style="font-family:var(--af-font-mono);color:var(--af-ink-2);">Enter</strong> 下一题</span>
              </div>
            `
            : `
              ${q.title ? `<h3 style="margin:0;font-size:17px;font-weight:750;color:var(--af-ink);">${renderInlineMathText(q.title)}</h3>` : ''}
              <div data-dojo-plugin-host></div>
            `
        }

        <!-- Immediate Post-Answer Feedback -->
        ${
          state.answered
            ? `
          <div class="af-quiz-feedback ${isCorrect ? 'is-correct' : 'is-wrong'}">
            <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;">
              <strong style="font-size:15px;color:${isCorrect ? 'var(--af-emerald)' : 'var(--af-crimson)'};">
                ${
                  isCorrect
                    ? '✓ 推演正确'
                    : isMcq
                      ? `✕ 推导有误 · 正确答案：${OPTION_LETTERS[q.answer]}`
                      : `✕ 尚未击中要害${state.lastGradeResult?.score > 0 ? `（部分得分 ${Math.round(state.lastGradeResult.score * 100)}%）` : ''}`
                }
              </strong>
              <span class="af-badge ${isCorrect ? 'af-badge-emerald' : 'af-badge-crimson'}">
                ${isCorrect ? '已巩固 SRS & 刷新 6 维雷达' : '已自动收入「02 错题熔炉」'}
              </span>
            </div>

            ${
              state.lastGradeResult?.diagnostic
                ? `<div style="font-size:13.5px;line-height:1.55;color:var(--af-ink-2);">
                    <strong>即时诊断：</strong>${renderInlineMathText(state.lastGradeResult.diagnostic)}
                  </div>`
                : ''
            }

            ${
              q.validExampleText && !isCorrect
                ? `<div style="font-size:13px;line-height:1.55;padding:8px 10px;border-radius:8px;background:var(--af-surface);border:1px solid var(--af-amber-border);color:var(--af-ink);">
                    <strong style="color:var(--af-amber);">典型反例参考：</strong>${renderInlineMathText(q.validExampleText)}
                  </div>`
                : ''
            }

            <div style="font-size:14px;line-height:1.68;color:var(--af-ink);">
              <strong style="color:var(--af-ink-2);margin-right:6px;">步步解析：</strong>
              ${renderInlineMathText(q.explanation || '')}
            </div>

            ${
              q.formulaLatex
                ? `
              <div class="af-formula-box af-formula-box-sm" style="text-align:center;">
                ${renderLatex(q.formulaLatex, true)}
              </div>
            `
                : ''
            }

            <div class="af-quiz-actions">
              <div class="af-wb-cta-group">
                <button type="button" class="af-btn af-btn-secondary af-btn-sm" data-dojo-open-topic="${escapeHtml(q.topicId)}">
                  📖 查看本专题精讲
                </button>
                ${
                  !isCorrect
                    ? `<button type="button" class="af-btn af-btn-primary af-btn-sm" data-dojo-ask-socratic="${escapeHtml(q.id)}">
                        🧠 带此错题进苏格拉底教练
                      </button>`
                    : `<button type="button" class="af-btn af-btn-ghost af-btn-sm" data-dojo-ask-ai="${escapeHtml(q.id)}">
                        🔬 问 AI 深度延展
                      </button>`
                }
              </div>
              <button type="button" class="af-btn af-btn-primary af-btn-sm" data-dojo-action="next-question">
                ${state.mode === 'challenge' && state.cursor >= state.queue.length - 1 ? '查看挑战战报 →' : '下一题 (Enter) →'}
              </button>
            </div>
          </div>
        `
            : ''
        }
      </section>
    `;
  }

  // ==================== SUBTAB 02: MISTAKE FURNACE ====================

  function renderFurnaceSubtab() {
    const mistakes = getMistakeRecords();
    const kpi = computeFurnaceStats(mistakes);

    const filteredMistakes = mistakes.filter((m) => {
      if (state.furnaceFilter === 'all') return true;
      if (state.furnaceFilter === 'stubborn') return m.wrongCount >= 2;
      return m.question.pillarId === state.furnaceFilter;
    });

    const pillarCounts = new Map();
    for (const m of mistakes) {
      const pid = m.question.pillarId;
      pillarCounts.set(pid, (pillarCounts.get(pid) || 0) + 1);
    }

    return `
      <!-- 4-Column Stripe KPI Bar -->
      <section class="af-kpi-strip" style="margin-bottom:0;" aria-label="错题熔炉指标">
        <div class="af-kpi-item ${kpi.pendingCount > 0 ? 'af-kpi-crimson' : 'af-kpi-emerald'}">
          <div class="af-kpi-label"><span>待清零错题</span><span class="af-badge af-badge-mono">熔炉</span></div>
          <div class="af-kpi-value">${kpi.pendingCount}<span class="af-kpi-denom">题</span></div>
          <div class="af-kpi-sub">原地选对即清零并更新顶栏角标</div>
        </div>
        <div class="af-kpi-item af-kpi-amber">
          <div class="af-kpi-label"><span>高危顽固 (≥2次)</span><span class="af-badge af-badge-mono">重点</span></div>
          <div class="af-kpi-value">${kpi.stubbornCount}<span class="af-kpi-denom">题</span></div>
          <div class="af-kpi-sub">建议优先用 AI 深度拆解逻辑盲区</div>
        </div>
        <div class="af-kpi-item af-kpi-emerald">
          <div class="af-kpi-label"><span>累计已清零</span><span class="af-badge af-badge-mono">淬炼</span></div>
          <div class="af-kpi-value">${kpi.clearedCount}<span class="af-kpi-denom">题</span></div>
          <div class="af-kpi-sub">经重做攻克并移出熔炉的题数</div>
        </div>
        <div class="af-kpi-item af-kpi-accent">
          <div class="af-kpi-label"><span>推演总正确率</span><span class="af-badge af-badge-mono tabular-nums">${kpi.totalAttempts}次</span></div>
          <div class="af-kpi-value">${kpi.totalAttempts > 0 ? `${kpi.accuracy}%` : '—'}</div>
          <div class="af-kpi-sub">覆盖全部 ${ALL_QUESTIONS.length} 题历史作答记录</div>
        </div>
      </section>

      <!-- Filter Pills -->
      <div class="af-pills" role="group" aria-label="错题筛选">
        <button type="button" class="af-pill ${state.furnaceFilter === 'all' ? 'active' : ''}" data-furnace-filter="all">
          全部待清零 <span class="tabular-nums">(${mistakes.length})</span>
        </button>
        <button type="button" class="af-pill ${state.furnaceFilter === 'stubborn' ? 'active' : ''}" data-furnace-filter="stubborn">
          🔥 高危顽固 ≥2次 <span class="tabular-nums">(${kpi.stubbornCount})</span>
        </button>
        ${PILLARS.map((p) => {
          const cnt = pillarCounts.get(p.id) || 0;
          return `
            <button type="button" class="af-pill ${state.furnaceFilter === p.id ? 'active' : ''}" data-furnace-filter="${escapeHtml(p.id)}">
              <span class="af-dot" style="background:${escapeHtml(p.color)}"></span>
              ${escapeHtml(p.shortName)}${cnt > 0 ? ` <span class="tabular-nums">(${cnt})</span>` : ''}
            </button>
          `;
        }).join('')}
      </div>

      <!-- Mistake Cards -->
      ${
        filteredMistakes.length === 0
          ? `
        <div class="af-empty">
          <p style="margin:0 0 6px;font-size:16px;font-weight:720;color:var(--af-ink);">
            ${mistakes.length === 0 ? '✨ 错题熔炉当前全部清零' : '该筛选条件下暂无待清零错题'}
          </p>
          <p style="margin:0 0 14px;color:var(--af-ink-2);">
            ${
              mistakes.length === 0
                ? '在「01 推演实战」中答错的题目会自动汇入熔炉，支持原地无压重做、答对即清零。'
                : '切换回「全部待清零」查看其他数学支柱的待攻克错题。'
            }
          </p>
          ${
            mistakes.length === 0
              ? `<button type="button" class="af-btn af-btn-primary af-btn-sm" data-dojo-subtab="practice">前往 01 推演实战 →</button>`
              : `<button type="button" class="af-btn af-btn-secondary af-btn-sm" data-furnace-filter="all">查看全部错题</button>`
          }
        </div>
      `
          : `
        <div class="af-furnace-list">
          ${filteredMistakes
            .map((m) => {
              const q = m.question;
              const pillar = pillarMap.get(q.pillarId);
              const topic = topicMap.get(q.topicId);
              const attempt = state.furnaceAttempts[q.id] || {};
              const isClearing = state.furnaceClearing.has(q.id);
              const isStubborn = m.wrongCount >= 2;
              const isMcq = q.kind === 'mcq';
              const kindBadge = isMcq ? QUESTION_TYPES[q.type] || '经典推演' : KIND_LABELS[q.kind] || q.kind;

              return `
                <article class="af-furnace-card" style="${isClearing ? 'border-left-color:var(--af-emerald);opacity:0.75;' : ''}">
                  <div class="af-furnace-head">
                    <div class="af-chip-list">
                      <span class="af-badge">
                        <span class="af-dot" style="background:${escapeHtml(pillar?.color || 'var(--af-accent)')}"></span>
                        ${escapeHtml(pillar?.shortName || q.pillarId)}
                      </span>
                      <span class="af-badge af-badge-mono">${escapeHtml(topic ? `${topic.code} ${topic.title}` : q.topicId)}</span>
                      <span class="af-badge ${isMcq ? '' : 'af-badge-amber'}">${escapeHtml(kindBadge)}</span>
                    </div>
                    <span class="af-badge ${isStubborn ? 'af-badge-crimson' : 'af-badge-amber'} af-badge-mono tabular-nums">
                      ${isStubborn ? '高危顽固 · ' : ''}累计错 ${m.wrongCount} 次
                    </span>
                  </div>

                  ${
                    isMcq
                      ? `
                        <div class="af-quiz-stem" style="font-size:15px;">${renderInlineMathText(q.stem)}</div>

                        <div style="font-size:12px;font-weight:650;color:var(--af-ink-3);">
                          原地无压重做（选对即刻清零移出熔炉）：
                        </div>

                        <div class="af-quiz-options">
                          ${q.options
                            .map((opt, idx) => {
                              let cls = '';
                              if (isClearing && idx === q.answer) cls = 'correct';
                              else if (attempt.wrongIdx === idx) cls = 'wrong';
                              return `
                                <button type="button" class="af-quiz-opt ${cls}"
                                  style="padding:10px 13px;font-size:13.5px;"
                                  data-furnace-answer="${escapeHtml(q.id)}"
                                  data-opt-idx="${idx}"
                                  ${isClearing ? 'disabled' : ''}>
                                  <span class="af-quiz-opt-key">${OPTION_LETTERS[idx]}</span>
                                  <span style="flex:1;min-width:0;">${renderInlineMathText(opt)}</span>
                                </button>
                              `;
                            })
                            .join('')}
                        </div>

                        ${
                          attempt.wrongIdx !== undefined && attempt.wrongIdx !== null && !isClearing
                            ? `
                          <div class="af-quiz-hint-box">
                            <strong>仍是误区（${OPTION_LETTERS[attempt.wrongIdx]}）：</strong>
                            ${renderInlineMathText(q.hint || '请再审视题干前提条件与关键定理边界。')}
                          </div>
                        `
                            : ''
                        }
                      `
                      : `
                        ${q.title ? `<div style="font-size:15px;font-weight:720;color:var(--af-ink);">${renderInlineMathText(q.title)}</div>` : ''}
                        <div style="font-size:12px;font-weight:650;color:var(--af-ink-3);">
                          原地互动重做（答对即刻清零移出熔炉）：
                        </div>
                        <div data-furnace-plugin="${escapeHtml(q.id)}"></div>
                        ${
                          attempt.lastDiagnostic && !isClearing
                            ? `<div class="af-quiz-hint-box"><strong>重做诊断：</strong>${renderInlineMathText(attempt.lastDiagnostic)}</div>`
                            : ''
                        }
                      `
                  }

                  ${
                    attempt.showExplain
                      ? `
                    <div class="af-quiz-feedback">
                      <div style="font-size:13.5px;line-height:1.65;">${renderInlineMathText(q.explanation || '')}</div>
                      ${q.validExampleText ? `<div style="font-size:12.5px;color:var(--af-ink-2);margin-top:4px;"><strong>反例参考：</strong>${renderInlineMathText(q.validExampleText)}</div>` : ''}
                      ${q.formulaLatex ? `<div class="af-formula-box af-formula-box-sm" style="text-align:center;">${renderLatex(q.formulaLatex, true)}</div>` : ''}
                    </div>
                  `
                      : ''
                  }

                  <div class="af-quiz-actions">
                    <div class="af-wb-cta-group">
                      <button type="button" class="af-btn af-btn-ghost af-btn-xs" data-furnace-toggle-explain="${escapeHtml(q.id)}">
                        ${attempt.showExplain ? '收起解析' : '查看解析'}
                      </button>
                      <button type="button" class="af-btn af-btn-ghost af-btn-xs" data-dojo-open-topic="${escapeHtml(q.topicId)}">
                        📖 回到专题精讲
                      </button>
                    </div>
                    <button type="button" class="af-btn af-btn-primary af-btn-xs" data-furnace-ask-ai="${escapeHtml(q.id)}">
                      🧠 带此错题进苏格拉底教练
                    </button>
                  </div>
                </article>
              `;
            })
            .join('')}
        </div>
      `
      }
    `;
  }

  // ==================== SUBTAB 03: EBBINGHAUS SRS CURVE ====================

  function renderSrsSubtab() {
    const { dueList, srsMap } = getNormalizedDueReviews();
    const pillarRows = getNormalizedPillarProgress();

    const masteredMap = store.getState()?.masteredTopics || {};
    const recommendedTopics =
      dueList.length > 0
        ? dueList
        : TOPICS.filter((t) => masteredMap[t.id]?.level !== 'mastered')
            .slice(0, 6)
            .map((topic) => ({
              topic,
              intervalDays: 1,
              easeFactor: 2.5,
              reps: 0,
              isDue: false,
              retention: 0,
              isStarter: true,
            }));

    const activeSrsCount = Object.keys(srsMap || {}).length;
    const totalMastered = pillarRows.reduce((s, r) => s + r.mastered, 0);
    const radar = getLiveRadar();
    const weakest = (radar.dims || []).find((d) => d.id === radar.weakestDim) || SITE_CONFIG.radarDims[0];

    return `
      <!-- 6-Dim First-Principles Radar Summary inside SRS Tab -->
      <section class="fp-radar-card" style="margin-bottom:4px;">
        <div class="fp-card-head">
          <div>
            <div class="af-wb-label">FIRST-PRINCIPLES 6-DIM RADAR · 实时能力诊断</div>
            <h3 class="fp-card-title" style="margin-top:3px;">六维第一性原理能力雷达</h3>
          </div>
          <button type="button" class="af-btn af-btn-primary af-btn-xs" data-dojo-start-targeted="${escapeHtml(weakest?.id || 'falsification')}">
            🎯 针对「${escapeHtml(weakest?.shortLabel || '证伪审计')}」生成靶向队列
          </button>
        </div>
        <div class="fp-radar-layout">
          <div class="fp-radar-svg-wrap">${renderRadarSvg(radar, { size: 224 })}</div>
          <div class="fp-radar-legend">
            ${(radar.dims || [])
              .map(
                (d) => `
              <div class="fp-radar-dim-item${radar.sampleCount && d.id === radar.weakestDim ? ' is-weak' : ''}">
                <div class="fp-radar-dim-top">
                  <span>${escapeHtml(d.label || d.shortLabel)}</span>
                  <span class="fp-radar-dim-score">${radar.sampleCount ? d.score : '--'}</span>
                </div>
                <div class="fp-radar-dim-desc">${escapeHtml(d.desc || '')}</div>
              </div>
            `
              )
              .join('')}
          </div>
        </div>
      </section>

      <!-- Dual Editorial Precision SVG Charts -->
      <div class="af-srs-grid">
        <section class="af-chart-card">
          <div class="af-toolbar">
            <div>
              <div class="af-wb-label">EBBINGHAUS · SM-2 RETENTION MODEL</div>
              <h3 style="margin:4px 0 0;font-size:16px;font-weight:750;">艾宾浩斯记忆保持率曲线</h3>
            </div>
            <span class="af-badge af-badge-accent af-badge-mono tabular-nums">已追踪 ${activeSrsCount} 专题</span>
          </div>
          ${renderEbbinghausSvg(srsMap)}
          <p class="af-form-hint" style="margin:0;">
            ${renderInlineMathText('标准遗忘曲线 $R(t)=e^{-t/S}$ 在 48 小时内迅速跌落；按 D+1 / D+3 / D+7 / D+14 完成 SRS 间隔复盘，可将长期保持率稳定在 70% 安全线以上。')}
          </p>
        </section>

        <section class="af-chart-card">
          <div class="af-toolbar">
            <div>
              <div class="af-wb-label">PILLAR MASTERY MATRIX · 8 支柱进度</div>
              <h3 style="margin:4px 0 0;font-size:16px;font-weight:750;">八大数学支柱掌握度</h3>
            </div>
            <span class="af-badge af-badge-emerald af-badge-mono tabular-nums">已掌握 ${totalMastered} / ${TOPICS.length}</span>
          </div>
          ${renderPillarProgressSvg(pillarRows)}
          <p class="af-form-hint" style="margin:0;">
            点击上方任意数学支柱条形图，即可直接切入该支柱的专题推演题库进行针对性巩固。
          </p>
        </section>
      </div>

      <!-- Today's Due Review Topics -->
      <section class="af-panel" style="display:flex;flex-direction:column;gap:14px;">
        <div class="af-toolbar">
          <div>
            <div class="af-wb-label">TODAY'S REVIEW QUEUE · 间隔巩固队列</div>
            <h3 style="margin:4px 0 0;font-size:16.5px;font-weight:750;">
              ${dueList.length > 0 ? `今日到期复习专题（${dueList.length} 个）` : '推荐开启艾宾浩斯记忆追踪的专题'}
            </h3>
          </div>
          <span class="af-form-hint">每次完成专题推演后，SM-2 算法自动重算下次最佳巩固间隔</span>
        </div>

        <div class="af-due-list">
          ${recommendedTopics
            .map((item) => {
              const t = item.topic;
              const pillar = pillarMap.get(t.pillarId);
              return `
                <div class="af-due-item">
                  <div style="min-width:0;display:flex;flex-direction:column;gap:5px;">
                    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                      <span class="af-dot" style="background:${escapeHtml(pillar?.color || 'var(--af-accent)')}"></span>
                      <span class="af-badge af-badge-mono" style="padding:1px 6px;">${escapeHtml(t.code)}</span>
                      <strong style="font-size:13.5px;color:var(--af-ink);">${escapeHtml(t.title)}</strong>
                    </div>
                    <div class="tabular-nums" style="font-size:12px;color:var(--af-ink-3);display:flex;flex-wrap:wrap;gap:8px;">
                      ${
                        item.isStarter
                          ? '<span>未建立 SRS 基线 · 推荐首轮 4 题推演</span>'
                          : `
                            <span style="color:${item.isDue ? 'var(--af-amber)' : 'var(--af-emerald)'};font-weight:650;">
                              ${item.isDue ? '● 今日到期' : '● 巩固期'}
                            </span>
                            <span>间隔 ${item.intervalDays}d</span>
                            <span>保持率 ${item.retention}%</span>
                          `
                      }
                    </div>
                  </div>
                  <div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">
                    <button type="button" class="af-btn af-btn-ghost af-btn-xs" data-dojo-open-topic="${escapeHtml(t.id)}">精讲</button>
                    <button type="button" class="af-btn af-btn-primary af-btn-xs" data-srs-drill-topic="${escapeHtml(t.id)}">⚔️ 开练</button>
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>
      </section>
    `;
  }

  // ==================== MAIN RENDER ====================

  function render(params = {}) {
    cleanupPlugins();
    if (params && typeof params === 'object') {
      if (params.subtab && ['practice', 'furnace', 'srs'].includes(params.subtab)) {
        state.subtab = params.subtab;
      }
      if (params.targeted) {
        startTargetedTraining(params, { skipRender: true });
      } else if (params.topicId) {
        startTopicPractice(params.topicId, { skipRender: true });
      } else if (params.pillarId) {
        state.pillarId = params.pillarId;
        state.topicId = 'all';
        rebuildQueue();
      }
    }

    if (state.queue.length === 0 && !state.challengeFinished) {
      rebuildQueue();
    }

    const mistakes = getMistakeRecords();
    const { dueList } = getNormalizedDueReviews();

    rootEl.innerHTML = `
      <div class="af-page af-dojo-shell">
        <header class="af-page-head">
          <div>
            <div class="af-eyebrow" style="margin-bottom:10px;">AXIOMFORGE V4.0 DOJO · 第一性原理推演道场</div>
            <h1 class="af-page-title">推演实战、错题熔炉与艾宾浩斯曲线</h1>
            <p class="af-page-sub">${TOPICS.length} 专题全量 ${ALL_QUESTIONS.length} 题（96 题伪证明抓虫/公理删减/反例构造 + 192 题经典推演），答错自动入炉并实时刷新 6 维能力雷达。</p>
          </div>

          <nav class="af-seg-tabs" role="tablist" aria-label="推演道场子页">
            <button type="button" role="tab" class="af-seg-tab ${state.subtab === 'practice' ? 'active' : ''}"
              aria-selected="${state.subtab === 'practice'}" data-dojo-subtab="practice">
              <span>01 推演实战</span>
            </button>
            <button type="button" role="tab" class="af-seg-tab ${state.subtab === 'furnace' ? 'active' : ''}"
              aria-selected="${state.subtab === 'furnace'}" data-dojo-subtab="furnace">
              <span>02 错题熔炉</span>
              ${mistakes.length > 0 ? `<span class="af-badge af-badge-crimson af-badge-mono tabular-nums" style="padding:1px 6px;">${mistakes.length}</span>` : ''}
            </button>
            <button type="button" role="tab" class="af-seg-tab ${state.subtab === 'srs' ? 'active' : ''}"
              aria-selected="${state.subtab === 'srs'}" data-dojo-subtab="srs">
              <span>03 能力雷达与 SRS</span>
              ${dueList.length > 0 ? `<span class="af-badge af-badge-accent af-badge-mono tabular-nums" style="padding:1px 6px;">${dueList.length}</span>` : ''}
            </button>
          </nav>
        </header>

        ${
          state.subtab === 'practice'
            ? renderPracticeSubtab()
            : state.subtab === 'furnace'
              ? renderFurnaceSubtab()
              : renderSrsSubtab()
        }
      </div>
    `;

    // Mount interactive plugin for current non-MCQ Practice question
    if (state.subtab === 'practice' && !state.challengeFinished) {
      const q = state.queue[state.cursor];
      if (q && q.kind !== 'mcq') {
        const pluginHost = rootEl.querySelector('[data-dojo-plugin-host]');
        if (pluginHost) {
          state.pluginCleanup = renderQuestionInteractive(
            pluginHost,
            q,
            {
              response: state.currentResponse,
              draft: state.currentResponse,
              answered: state.answered,
              locked: state.answered,
              result: state.lastGradeResult,
            },
            {
              mathRender: renderInlineMathText,
              onChange: (resp) => {
                state.currentResponse = resp;
              },
              onSubmit: (resp, gradeRes) => {
                handlePluginSubmit(q, resp, gradeRes);
              },
            }
          );
        }
      }
    }

    // Mount interactive plugins for non-MCQ Furnace mistake cards (in-place redo & clear)
    if (state.subtab === 'furnace') {
      const hosts = rootEl.querySelectorAll('[data-furnace-plugin]');
      hosts.forEach((host) => {
        const qId = host.getAttribute('data-furnace-plugin');
        const q = questionMap.get(qId);
        if (!q || q.kind === 'mcq') return;
        const isClearing = state.furnaceClearing.has(qId);
        const attempt = state.furnaceAttempts[qId] || {};
        const dispose = renderQuestionInteractive(
          host,
          q,
          {
            response: attempt.response || null,
            draft: attempt.response || null,
            answered: isClearing,
            locked: isClearing,
            result: isClearing ? attempt.gradeRes : null,
          },
          {
            mathRender: renderInlineMathText,
            onChange: (resp) => {
              state.furnaceAttempts[qId] = { ...(state.furnaceAttempts[qId] || {}), response: resp };
            },
            onSubmit: (resp, gradeRes) => {
              handleFurnacePluginSubmit(q, resp, gradeRes);
            },
          }
        );
        if (typeof dispose === 'function') state.furnacePluginCleanups.push(dispose);
      });
    }
  }

  // ==================== INTERACTIONS ====================

  function handlePluginSubmit(q, response, gradeRes) {
    if (state.answered || !q) return;
    const isCorrect = Boolean(gradeRes?.isCorrect ?? gradeRes?.correct);
    state.answered = true;
    state.currentResponse = response;
    state.lastGradeResult = gradeRes;

    store.recordAnswer(q, { ...gradeRes, response }, { kind: q.kind });

    if (state.mode === 'challenge') {
      state.challengeResults.push({ qId: q.id, isCorrect, response });
      if (isCorrect) {
        state.challengeStreak += 1;
        state.challengeMaxStreak = Math.max(state.challengeMaxStreak, state.challengeStreak);
        state.challengeScore += 10 + (state.challengeStreak >= 3 ? 2 : 0);
      } else {
        state.challengeStreak = 0;
      }
    }

    render();
  }

  function handleFurnacePluginSubmit(q, response, gradeRes) {
    if (!q || state.furnaceClearing.has(q.id)) return;
    const isCorrect = Boolean(gradeRes?.isCorrect ?? gradeRes?.correct);
    if (isCorrect) {
      state.furnaceClearing.add(q.id);
      state.furnaceAttempts[q.id] = { ...(state.furnaceAttempts[q.id] || {}), response, gradeRes };
      render();
      nav.toast('已原地重做清零！该第一性原理错题已移出熔炉。', 'success');
      setTimeout(() => {
        state.furnaceClearing.delete(q.id);
        delete state.furnaceAttempts[q.id];
        store.recordAnswer(q, { ...gradeRes, response }, { kind: q.kind, fromFurnace: true, clearOnCorrect: true });
        render();
      }, 320);
    } else {
      state.furnaceAttempts[q.id] = {
        ...(state.furnaceAttempts[q.id] || {}),
        response,
        gradeRes,
        lastDiagnostic: gradeRes?.diagnostic || '仍存在逻辑漏洞，请复盘解析或请苏格拉底教练逐行审计。',
        showExplain: true,
      };
      store.recordAnswer(q, { ...gradeRes, response }, { kind: q.kind });
      nav.toast('尚未完全击中要害，请查看诊断提示后再试一次。', 'warning');
      render();
    }
  }

  function handleAnswerOption(idx) {
    if (state.answered) return;
    const q = state.queue[state.cursor];
    if (!q || q.kind !== 'mcq') return;

    const isCorrect = idx === q.answer;
    state.answered = true;
    state.chosenIndex = idx;
    state.lastGradeResult = {
      isCorrect,
      correct: isCorrect,
      score: isCorrect ? 1 : 0,
      diagnostic: isCorrect ? '' : `误选 ${OPTION_LETTERS[idx]}，正确选项为 ${OPTION_LETTERS[q.answer]}`,
      capabilityDim: mapKindToCapabilityDim('mcq', q),
    };

    store.recordAnswer(q, isCorrect, idx);
    recordFpEvent({
      domain: 'dojo_fp',
      subtype: 'mcq',
      capabilityDim: mapKindToCapabilityDim('mcq', q),
      topicId: q.topicId || '',
      pillarId: q.pillarId || '',
      questionId: q.id || '',
      score: isCorrect ? 1 : 0,
      meta: { kind: 'mcq', type: q.type || '', chosenIndex: idx, isCorrect },
    });

    if (state.mode === 'challenge') {
      state.challengeResults.push({ qId: q.id, isCorrect, chosenIndex: idx });
      if (isCorrect) {
        state.challengeStreak += 1;
        state.challengeMaxStreak = Math.max(state.challengeMaxStreak, state.challengeStreak);
        state.challengeScore += 10 + (state.challengeStreak >= 3 ? 2 : 0);
      } else {
        state.challengeStreak = 0;
      }
    }

    render();
  }

  function handleNextQuestion() {
    if (!state.answered) return;
    if (state.mode === 'challenge' && state.cursor >= state.queue.length - 1) {
      finishChallenge();
      return;
    }
    state.cursor = (state.cursor + 1) % Math.max(1, state.queue.length);
    state.answered = false;
    state.chosenIndex = -1;
    state.currentResponse = null;
    state.lastGradeResult = null;
    state.hintOpen = false;
    render();
  }

  function startTopicPractice(topicId, { skipRender = false } = {}) {
    const topic = topicMap.get(topicId);
    state.subtab = 'practice';
    state.mode = 'zen';
    state.kindFilter = 'all';
    state.typeFilter = 'all';
    if (topic) {
      state.pillarId = topic.pillarId;
      state.topicId = topic.id;
    } else {
      state.pillarId = 'all';
      state.topicId = 'all';
    }
    rebuildQueue();
    if (!skipRender) {
      render();
    }
  }

  function startTargetedTraining({ radar = null, targetDim = '' } = {}, { skipRender = false } = {}) {
    state.subtab = 'practice';
    state.mode = 'targeted';
    state.pillarId = 'all';
    state.topicId = 'all';
    state.kindFilter = 'all';
    state.typeFilter = 'all';
    state.targetDim = targetDim || radar?.weakestDim || getLiveRadar()?.weakestDim || 'falsification';
    rebuildQueue();
    if (!skipRender) {
      render();
    }
  }

  rootEl.addEventListener('click', (e) => {
    const subtabBtn = e.target.closest('[data-dojo-subtab]');
    if (subtabBtn) {
      const nextTab = subtabBtn.dataset.dojoSubtab;
      if (nextTab !== state.subtab) {
        if (nextTab !== 'practice') stopTimer();
        state.subtab = nextTab;
        render();
      }
      return;
    }

    const kindBtn = e.target.closest('[data-dojo-kind]');
    if (kindBtn) {
      state.kindFilter = kindBtn.dataset.dojoKind || 'all';
      if (state.mode === 'targeted') state.mode = 'zen';
      rebuildQueue({ autoStartChallenge: state.mode === 'challenge' });
      render();
      return;
    }

    const targetedBtn = e.target.closest('[data-dojo-start-targeted]');
    if (targetedBtn) {
      startTargetedTraining({ targetDim: targetedBtn.dataset.dojoStartTargeted });
      return;
    }

    const modeBtn = e.target.closest('[data-dojo-mode]');
    if (modeBtn) {
      const nextMode = modeBtn.dataset.dojoMode;
      state.mode = nextMode;
      if (nextMode === 'targeted') {
        state.targetDim = getLiveRadar()?.weakestDim || 'falsification';
      }
      rebuildQueue({ autoStartChallenge: nextMode === 'challenge' });
      render();
      return;
    }

    const optBtn = e.target.closest('[data-dojo-option]');
    if (optBtn) {
      const idx = Number(optBtn.dataset.dojoOption);
      if (Number.isInteger(idx) && idx >= 0 && idx <= 3) {
        handleAnswerOption(idx);
      }
      return;
    }

    const actionEl = e.target.closest('[data-dojo-action]');
    if (actionEl) {
      const act = actionEl.dataset.dojoAction;
      if (act === 'toggle-hint') {
        state.hintOpen = !state.hintOpen;
        render();
      } else if (act === 'next-question') {
        handleNextQuestion();
      } else if (act === 'reset-filters') {
        state.pillarId = 'all';
        state.topicId = 'all';
        state.kindFilter = 'all';
        state.typeFilter = 'all';
        if (state.mode === 'targeted') state.mode = 'zen';
        rebuildQueue();
        render();
      } else if (act === 'restart-challenge') {
        state.mode = 'challenge';
        rebuildQueue({ autoStartChallenge: true });
        render();
      }
      return;
    }

    const openTopicEl = e.target.closest('[data-dojo-open-topic]');
    if (openTopicEl) {
      nav.openTopic(openTopicEl.dataset.dojoOpenTopic);
      return;
    }

    const askSocraticEl = e.target.closest('[data-dojo-ask-socratic]');
    if (askSocraticEl) {
      const q = questionMap.get(askSocraticEl.dataset.dojoAskSocratic);
      if (q) {
        nav.openInResearch(
          buildQuestionResearchPayload(
            q,
            q.kind === 'mcq' ? state.chosenIndex : state.currentResponse,
            { forceSocratic: true, gradeRes: state.lastGradeResult }
          )
        );
      }
      return;
    }

    const askAiEl = e.target.closest('[data-dojo-ask-ai]');
    if (askAiEl) {
      const q = questionMap.get(askAiEl.dataset.dojoAskAi);
      if (q) {
        nav.openInResearch(
          buildQuestionResearchPayload(
            q,
            q.kind === 'mcq' ? state.chosenIndex : state.currentResponse,
            { forceSocratic: false, gradeRes: state.lastGradeResult }
          )
        );
      }
      return;
    }

    const furnaceFilterEl = e.target.closest('[data-furnace-filter]');
    if (furnaceFilterEl) {
      state.furnaceFilter = furnaceFilterEl.dataset.furnaceFilter;
      render();
      return;
    }

    const furnaceAnsBtn = e.target.closest('[data-furnace-answer]');
    if (furnaceAnsBtn) {
      const qId = furnaceAnsBtn.dataset.furnaceAnswer;
      const optIdx = Number(furnaceAnsBtn.dataset.optIdx);
      const q = questionMap.get(qId);
      if (!q || state.furnaceClearing.has(qId)) return;

      if (optIdx === q.answer) {
        state.furnaceClearing.add(qId);
        render();
        nav.toast('已原地重做清零！该题已移出错题熔炉。', 'success');
        setTimeout(() => {
          state.furnaceClearing.delete(qId);
          delete state.furnaceAttempts[qId];
          store.clearMistake(qId);
          render();
        }, 320);
      } else {
        state.furnaceAttempts[qId] = {
          ...(state.furnaceAttempts[qId] || {}),
          wrongIdx: optIdx,
          showExplain: true,
        };
        store.recordAnswer(q, false, optIdx);
        nav.toast('仍有误区，请看下方提示与解析后再试一次。', 'warning');
        render();
      }
      return;
    }

    const toggleExplainBtn = e.target.closest('[data-furnace-toggle-explain]');
    if (toggleExplainBtn) {
      const qId = toggleExplainBtn.dataset.furnaceToggleExplain;
      const prev = state.furnaceAttempts[qId] || {};
      state.furnaceAttempts[qId] = { ...prev, showExplain: !prev.showExplain };
      render();
      return;
    }

    const furnaceAiBtn = e.target.closest('[data-furnace-ask-ai]');
    if (furnaceAiBtn) {
      const q = questionMap.get(furnaceAiBtn.dataset.furnaceAskAi);
      if (q) {
        const attempt = state.furnaceAttempts[q.id] || {};
        const resp = q.kind === 'mcq' ? (attempt.wrongIdx ?? -1) : (attempt.response ?? null);
        nav.openInResearch(
          buildQuestionResearchPayload(q, resp, {
            forceSocratic: true,
            gradeRes: attempt.gradeRes || null,
          })
        );
      }
      return;
    }

    const srsDrillBtn = e.target.closest('[data-srs-drill-topic]');
    if (srsDrillBtn) {
      startTopicPractice(srsDrillBtn.dataset.srsDrillTopic);
      return;
    }

    const srsPillarRow = e.target.closest('[data-srs-pillar]');
    if (srsPillarRow) {
      const pid = srsPillarRow.dataset.srsPillar;
      state.subtab = 'practice';
      state.mode = 'zen';
      state.pillarId = pid;
      state.topicId = 'all';
      state.typeFilter = 'all';
      rebuildQueue();
      render();
    }
  });

  rootEl.addEventListener('change', (e) => {
    const sel = e.target.closest('[data-dojo-filter]');
    if (!sel) return;
    const kind = sel.dataset.dojoFilter;
    const val = sel.value;
    if (kind === 'pillar') {
      state.pillarId = val;
      if (state.topicId !== 'all') {
        const t = topicMap.get(state.topicId);
        if (!t || (val !== 'all' && t.pillarId !== val)) {
          state.topicId = 'all';
        }
      }
    } else if (kind === 'topic') {
      state.topicId = val;
      if (val !== 'all') {
        const t = topicMap.get(val);
        if (t) state.pillarId = t.pillarId;
      }
    } else if (kind === 'type') {
      state.typeFilter = val;
    }
    rebuildQueue({ autoStartChallenge: state.mode === 'challenge' });
    render();
  });

  // Keyboard shortcuts when #view-dojo has .active and Practice subtab is open
  document.addEventListener('keydown', (e) => {
    if (!rootEl.classList.contains('active')) return;
    if (state.subtab !== 'practice' || state.challengeFinished) return;
    const tag = (e.target?.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable) {
      return;
    }

    if (e.altKey && (e.key === 'h' || e.key === 'H')) {
      e.preventDefault();
      state.hintOpen = !state.hintOpen;
      render();
      return;
    }

    if (!e.ctrlKey && !e.metaKey && !e.altKey) {
      if (['1', '2', '3', '4'].includes(e.key) && !state.answered) {
        e.preventDefault();
        handleAnswerOption(Number(e.key) - 1);
      } else if (e.key === 'Enter' && state.answered) {
        e.preventDefault();
        handleNextQuestion();
      }
    }
  });

  store.subscribe(() => {
    if (rootEl.classList.contains('active') && state.subtab === 'srs') {
      render();
    }
  });

  return {
    render,
    startTopicPractice: (topicId) => startTopicPractice(topicId),
    startTargetedTraining: (opts) => startTargetedTraining(opts),
  };
}
