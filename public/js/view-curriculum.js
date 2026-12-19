import { PILLARS, LEVELS, TOPICS, LEARNING_TRACKS } from './data/curriculum-data.js';
import { MATH_FIRST_PRINCIPLES } from './data/fp-curriculum-math.js';
import { MILESTONES } from './data/history-data.js';
import { CASES } from './data/cases-data.js';
import { renderLatex, renderInlineMathText } from './math-render.js';
import { store } from './store.js';
import { mountSimulationLab, getLabMeta } from './sandbox.js';
import { getLearningMode } from './core/study-mode.js';
import { extractCoachFirstPrinciples } from './core/fp-telemetry.js';
import {
  radioPlayer,
  getRadioTrack,
  formatCompactMinutes,
} from './core/radio-player.js';
import { attachSvgPanBar } from './core/svg-pan-bar.js';

// Attach first-principles metadata to each topic once (100% backward compatible)
for (const topic of TOPICS) {
  if (!topic.firstPrinciples && MATH_FIRST_PRINCIPLES?.[topic.id]) {
    topic.firstPrinciples = MATH_FIRST_PRINCIPLES[topic.id];
  }
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getTopicStatus(state, topicId) {
  const entry = state?.masteredTopics?.[topicId];
  if (!entry) return 'none';
  if (typeof entry === 'string') return entry;
  return entry.level || 'none';
}

function shortNodeLabel(title) {
  const clean = String(title || '').split(/[、，,：:]/)[0].trim();
  return clean.length > 9 ? clean.slice(0, 9) + '…' : clean;
}

export function initCurriculumView(rootEl, nav) {
  const pillarMap = new Map(PILLARS.map((p) => [p.id, p]));
  const levelMap = new Map(LEVELS.map((l) => [l.id, l]));
  const topicMap = new Map(TOPICS.map((t) => [t.id, t]));
  const trackMap = new Map((LEARNING_TRACKS || []).map((tr) => [tr.id, tr]));
  const milestoneMap = new Map(MILESTONES.map((m) => [m.id, m]));
  const caseMap = new Map(CASES.map((c) => [c.id, c]));

  const labTopicCount = TOPICS.filter((t) => Boolean(t.labId)).length;

  const ui = {
    viewMode: 'starmap', // 'starmap' | 'grid'
    trackId: 'all',
    pillarId: 'all',
    level: 'all',
    onlyWithLab: false,
    query: '',
    selectedTopicId: TOPICS[0]?.id || '',
    mounted: false,
    labCleanup: null,
    mapScrollLeft: 0,
    mapFitMode: false,
    panBarCleanup: null,
  };

  function cleanupLab() {
    if (typeof ui.labCleanup === 'function') {
      try {
        ui.labCleanup();
      } catch (_err) {
        // ignore cleanup errors
      }
    }
    ui.labCleanup = null;
  }

  function cleanupPanBar() {
    if (typeof ui.panBarCleanup === 'function') {
      try {
        ui.panBarCleanup();
      } catch (_err) {
        // ignore cleanup errors
      }
    }
    ui.panBarCleanup = null;
  }

  function getFilteredTopics() {
    const q = ui.query.trim().toLowerCase();
    const activeTrack = ui.trackId !== 'all' ? trackMap.get(ui.trackId) : null;
    const trackTopicSet = activeTrack ? new Set(activeTrack.topicIds || []) : null;

    return TOPICS.filter((t) => {
      if (trackTopicSet && !trackTopicSet.has(t.id)) return false;
      if (ui.pillarId !== 'all' && t.pillarId !== ui.pillarId) return false;
      if (ui.level !== 'all' && Number(t.level) !== Number(ui.level)) return false;
      if (ui.onlyWithLab && !t.labId) return false;
      if (q) {
        const pillar = pillarMap.get(t.pillarId);
        const hay = `${t.id} ${t.code} ${t.title} ${t.subtitle} ${t.tagline} ${pillar?.name || ''} ${t.formulaLatex}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function renderKpiHtml(state) {
    let mastered = 0;
    let learning = 0;
    const touchedPillars = new Set();

    for (const t of TOPICS) {
      const st = getTopicStatus(state, t.id);
      if (st === 'mastered') {
        mastered += 1;
        touchedPillars.add(t.pillarId);
      } else if (st === 'learning') {
        learning += 1;
        touchedPillars.add(t.pillarId);
      }
    }

    const total = TOPICS.length || 48;
    const pct = Math.round((mastered / total) * 100);

    return `
      <section class="af-kpi-strip" style="margin-bottom:0;" aria-label="知识体系进度统计">
        <div class="af-kpi-item">
          <div class="af-kpi-label"><span>核心知识专题</span><span class="af-badge af-badge-mono">4 阶梯度</span></div>
          <div class="af-kpi-value">${total}<span class="af-kpi-denom"> 专题</span></div>
          <div class="af-kpi-sub">覆盖启蒙筑基到前沿科研完整骨架</div>
        </div>
        <div class="af-kpi-item af-kpi-emerald">
          <div class="af-kpi-label"><span>已掌握专题</span><span class="af-badge af-badge-emerald">${pct}%</span></div>
          <div class="af-kpi-value">${mastered}<span class="af-kpi-denom"> / ${total}</span></div>
          <div class="af-kpi-sub">知识星图中将以翡翠绿节点点亮</div>
        </div>
        <div class="af-kpi-item af-kpi-amber">
          <div class="af-kpi-label"><span>正在精读中</span><span class="af-badge af-badge-amber">进行中</span></div>
          <div class="af-kpi-value">${learning}<span class="af-kpi-denom"> 专题</span></div>
          <div class="af-kpi-sub">推荐搭配每专题 4 道推演题巩固</div>
        </div>
        <div class="af-kpi-item af-kpi-accent">
          <div class="af-kpi-label"><span>八大支柱探索</span><span class="af-badge af-badge-accent">支柱覆盖</span></div>
          <div class="af-kpi-value">${touchedPillars.size}<span class="af-kpi-denom"> / ${PILLARS.length}</span></div>
          <div class="af-kpi-sub">跨支柱打通代数、几何、分析与随机</div>
        </div>
      </section>
    `;
  }

  function renderStarMapHtml(filteredTopics, state) {
    const filteredIds = new Set(filteredTopics.map((t) => t.id));
    const selected = topicMap.get(ui.selectedTopicId) || filteredTopics[0] || TOPICS[0];
    const selId = selected?.id || '';
    const prereqSet = new Set(selected?.prerequisites || []);
    const nextSet = new Set(selected?.nextTopics || []);
    // Also capture reverse edges if nextTopics omitted something referenced by prerequisites
    for (const t of TOPICS) {
      if ((t.prerequisites || []).includes(selId)) {
        nextSet.add(t.id);
      }
    }

    // Build edges
    const edges = [];
    for (const target of TOPICS) {
      const tx = target.mapPos?.x ?? 500;
      const ty = target.mapPos?.y ?? 300;
      for (const preId of target.prerequisites || []) {
        const src = topicMap.get(preId);
        if (!src) continue;
        const sx = src.mapPos?.x ?? 500;
        const sy = src.mapPos?.y ?? 300;
        const dx = tx - sx;
        const dy = ty - sy;
        const dist = Math.hypot(dx, dy) || 1;
        const rStart = 17;
        const rEnd = 21;
        const x1 = sx + (dx / dist) * rStart;
        const y1 = sy + (dy / dist) * rStart;
        const x2 = tx - (dx / dist) * rEnd;
        const y2 = ty - (dy / dist) * rEnd;
        // Subtle quadratic curvature
        const mx = (x1 + x2) / 2 - (dy / dist) * Math.min(18, dist * 0.08);
        const my = (y1 + y2) / 2 + (dx / dist) * Math.min(18, dist * 0.08);

        let kind = 'normal';
        if (target.id === selId && prereqSet.has(src.id)) kind = 'prereq';
        else if (src.id === selId && nextSet.has(target.id)) kind = 'next';

        const inFilter = filteredIds.has(src.id) && filteredIds.has(target.id);
        edges.push({ x1, y1, mx, my, x2, y2, kind, inFilter });
      }
    }

    const edgeSvg = edges
      .map((e) => {
        let stroke = 'var(--af-svg-edge)';
        let width = 1.25;
        let opacity = e.inFilter ? 0.65 : 0.16;
        let marker = 'url(#af-arrow-edge)';
        if (e.kind === 'prereq') {
          stroke = 'var(--af-amber)';
          width = 2.4;
          opacity = 0.95;
          marker = 'url(#af-arrow-amber)';
        } else if (e.kind === 'next') {
          stroke = 'var(--af-accent)';
          width = 2.4;
          opacity = 0.95;
          marker = 'url(#af-arrow-accent)';
        }
        return `<path class="af-starmap-edge" d="M ${e.x1.toFixed(1)} ${e.y1.toFixed(1)} Q ${e.mx.toFixed(1)} ${e.my.toFixed(1)} ${e.x2.toFixed(1)} ${e.y2.toFixed(1)}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-opacity="${opacity}" marker-end="${marker}" />`;
      })
      .join('');

    const nodeSvg = TOPICS.map((t) => {
      const x = t.mapPos?.x ?? 500;
      const y = t.mapPos?.y ?? 300;
      const pillar = pillarMap.get(t.pillarId);
      const color = pillar?.color || '#4338CA';
      const st = getTopicStatus(state, t.id);
      const isSelected = t.id === selId;
      const isPrereq = prereqSet.has(t.id);
      const isNext = nextSet.has(t.id);
      const inFilter = filteredIds.has(t.id);
      const dimmed = !inFilter && !isSelected && !isPrereq && !isNext;

      const fill = st === 'mastered' ? 'var(--af-emerald)' : 'var(--af-svg-node-bg)';
      const stroke = isSelected
        ? 'var(--af-accent)'
        : st === 'mastered'
          ? 'var(--af-emerald)'
          : st === 'learning'
            ? 'var(--af-amber)'
            : color;
      const strokeW = isSelected ? 3.2 : st === 'learning' ? 2.6 : 2;
      const r = isSelected ? 17 : 14;
      const textFill = st === 'mastered' ? '#FFFFFF' : 'var(--af-ink)';

      const halo = isSelected
        ? `<circle cx="${x}" cy="${y}" r="24" fill="var(--af-accent-soft)" stroke="var(--af-accent)" stroke-width="1.4" stroke-dasharray="3 3" />`
        : isPrereq
          ? `<circle cx="${x}" cy="${y}" r="20" fill="var(--af-amber-soft)" stroke="var(--af-amber)" stroke-width="1.2" />`
          : isNext
            ? `<circle cx="${x}" cy="${y}" r="20" fill="var(--af-accent-soft)" stroke="var(--af-accent)" stroke-width="1.2" />`
            : '';

      const codeShort = escapeHtml((t.code || '').replace(/-0?/, '') || `L${t.level}`);
      const label = escapeHtml(shortNodeLabel(t.title));
      const labBadgeDot = t.labId
        ? `<circle class="node-lab-dot" cx="${(x + r * 0.72).toFixed(1)}" cy="${(y - r * 0.72).toFixed(1)}" r="3.6" fill="var(--af-amber)" stroke="var(--af-formula-bg)" stroke-width="1.6" />`
        : '';

      return `
        <g class="af-starmap-node ${dimmed ? 'dimmed' : ''}" data-select-topic="${escapeHtml(t.id)}" role="button" tabindex="0" aria-label="${escapeHtml(t.title)}${t.labId ? '（含交互仿真）' : ''}">
          ${halo}
          <circle class="node-core" cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeW}" />
          ${labBadgeDot}
          <text x="${x}" y="${y + 3.5}" text-anchor="middle" font-family="var(--af-font-mono)" font-size="8.5" font-weight="700" fill="${textFill}">${st === 'mastered' ? '✓' : codeShort}</text>
          <text x="${x}" y="${y + r + 13}" text-anchor="middle" font-size="10.5" font-weight="${isSelected ? '750' : '600'}" fill="var(--af-ink)" stroke="var(--af-formula-bg)" stroke-width="3.5" paint-order="stroke">${label}</text>
        </g>
      `;
    }).join('');

    // 8 Pillar swimlane guide lines & left-margin labels (x=16..126, y=70,160,...,700)
    const laneYs = [70, 160, 250, 340, 430, 520, 610, 700];
    const laneGuides = PILLARS.map((p, idx) => {
      const ly = laneYs[idx] ?? 70 + idx * 90;
      const isActivePillar = ui.pillarId === p.id;
      return `
        <g class="af-starmap-lane" data-pillar-lane="${escapeHtml(p.id)}">
          <line x1="128" y1="${ly}" x2="1216" y2="${ly}" stroke="var(--af-svg-grid)" stroke-width="${isActivePillar ? '1.5' : '1'}" stroke-dasharray="4 6" stroke-opacity="${isActivePillar ? '0.95' : '0.7'}" />
          <circle cx="24" cy="${ly}" r="4.5" fill="${escapeHtml(p.color || '#4338CA')}" />
          <text x="36" y="${ly + 4}" font-size="11.5" font-weight="${isActivePillar ? '760' : '640'}" fill="${isActivePillar ? 'var(--af-accent)' : 'var(--af-ink-2)'}">${escapeHtml(p.shortName)}</text>
        </g>
      `;
    }).join('');

    return `
      <div class="af-starmap-wrap">
        <div class="af-starmap-head">
          <div style="font-size:13px;font-weight:700;color:var(--af-ink);">
            ${TOPICS.length} 专题精密知识星图 <span style="font-weight:500;color:var(--af-ink-3);">· 8 支柱泳道 × 6 进阶节点 · 点击任意节点高亮先修与后继路径，下方即时展开精讲</span>
          </div>
          <div class="af-starmap-legend">
            <span class="af-legend-item"><span class="af-dot" style="background:var(--af-emerald);"></span>已掌握</span>
            <span class="af-legend-item"><span class="af-dot" style="background:var(--af-amber);"></span>先修依赖 / 精读中</span>
            <span class="af-legend-item"><span class="af-dot" style="background:var(--af-accent);"></span>当前选中 / 后继延伸</span>
            <span class="af-legend-item"><span class="af-dot af-dot-lab"></span>含交互仿真 (${labTopicCount})</span>
          </div>
        </div>
        <div class="af-pan-shell">
          <div class="af-starmap-scroll">
            <svg class="af-starmap-svg" viewBox="0 0 1240 760" role="img" aria-label="数理经纬 ${TOPICS.length} 专题知识星图">
              <defs>
                <marker id="af-arrow-edge" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse">
                  <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="var(--af-svg-edge)" />
                </marker>
                <marker id="af-arrow-amber" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
                  <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="var(--af-amber)" />
                </marker>
                <marker id="af-arrow-accent" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
                  <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="var(--af-accent)" />
                </marker>
              </defs>
              <g class="af-starmap-lanes">${laneGuides}</g>
              <g class="af-starmap-edges">${edgeSvg}</g>
              <g class="af-starmap-nodes">${nodeSvg}</g>
            </svg>
          </div>
        </div>
      </div>
    `;
  }

  function renderGridHtml(filteredTopics, state) {
    if (!filteredTopics.length) {
      return `<div class="af-empty">当前筛选条件下暂无匹配专题，请放宽支柱、梯度或搜索关键字。</div>`;
    }

    return `
      <div class="af-topic-grid">
        ${filteredTopics
          .map((t) => {
            const pillar = pillarMap.get(t.pillarId);
            const lvl = levelMap.get(t.level);
            const st = getTopicStatus(state, t.id);
            const isSel = t.id === ui.selectedTopicId;
            const statusBadge =
              st === 'mastered'
                ? `<span class="af-badge af-badge-emerald">✓ 已掌握</span>`
                : st === 'learning'
                  ? `<span class="af-badge af-badge-amber">精读中</span>`
                  : `<span class="af-badge af-badge-mono">L${t.level}</span>`;

            return `
              <article class="af-topic-card ${isSel ? 'selected' : ''} ${st === 'mastered' ? 'is-mastered' : ''}" data-select-topic="${escapeHtml(t.id)}" tabindex="0">
                <div style="display:flex;flex-direction:column;gap:8px;">
                  <div class="af-topic-card-top">
                    <span class="af-badge">
                      <span class="af-dot" style="background:${escapeHtml(pillar?.color || '#4338CA')};"></span>
                      <span>${escapeHtml(pillar?.shortName || t.pillarId)} · ${escapeHtml(t.code)}</span>
                    </span>
                    <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;justify-content:flex-end;">
                      ${t.labId ? `<span class="af-badge af-badge-amber">🧪 交互仿真</span>` : ''}
                      ${statusBadge}
                    </div>
                  </div>
                  <h3 class="af-topic-title">${escapeHtml(t.title)}</h3>
                  <p class="af-topic-tagline">${renderInlineMathText(t.tagline || t.subtitle)}</p>
                </div>
                <div class="af-topic-formula-mini">${renderLatex(t.formulaLatex, false)}</div>
                <div style="display:flex;align-items:center;justify-content:space-between;font-size:11.5px;color:var(--af-ink-3);">
                  <span>${escapeHtml(lvl?.name || `第 ${t.level} 阶`)}</span>
                  <span>${(t.caseIds || []).length} 案例 · 4 推演题 →</span>
                </div>
              </article>
            `;
          })
          .join('')}
      </div>
    `;
  }

  function renderFirstPrinciplesCardHtml(topic) {
    const fp = topic?.firstPrinciples || MATH_FIRST_PRINCIPLES?.[topic?.id];
    if (!fp) return '';

    const isTrain = getLearningMode() === 'train';
    const isDeep = fp.tier === 'deep';
    const axioms = Array.isArray(fp.axioms) ? fp.axioms : [];
    const ablations = Array.isArray(fp.ablations) ? fp.ablations : [];
    const counterexamples = Array.isArray(fp.counterexamples) ? fp.counterexamples : [];
    const boundaries = Array.isArray(fp.limitsAndBoundaries) ? fp.limitsAndBoundaries : [];
    const rawSelfCheck = String(fp.selfCheckPrompt || '').trim();

    let selfCheckQ = rawSelfCheck;
    let selfCheckRef = '';
    const refSplit = rawSelfCheck.split(/参考要点[：:]/);
    if (refSplit.length >= 2) {
      selfCheckQ = refSplit[0].trim();
      selfCheckRef = refSplit.slice(1).join('参考要点：').trim();
    }

    return `
      <section class="fp-card" aria-label="第一性原理深剖">
        <div class="fp-card-head">
          <div>
            <div class="af-wb-label">05 · FIRST PRINCIPLES · 公理与证伪骨架</div>
            <h3 class="fp-card-title" style="margin-top:3px;">🧱 第一性原理深剖：公理 · 删公理崩塌 · 反例 · 边界</h3>
          </div>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <span class="fp-tier-badge">${isDeep ? '★ 深度公理深剖' : '标准第一性原理'}</span>
            <span class="af-badge af-badge-mono">${isTrain ? '⚔️ 训练自检折叠' : '🔭 探索全展开'}</span>
          </div>
        </div>

        ${
          fp.essenceQuestion
            ? `<div style="padding:10px 12px;border-radius:8px;background:var(--af-accent-soft);border:1px solid var(--af-accent-border);font-size:13px;line-height:1.55;color:var(--af-ink);">
                <strong style="color:var(--af-accent);">核心追问：</strong>${renderInlineMathText(fp.essenceQuestion)}
              </div>`
            : ''
        }

        ${
          axioms.length > 0
            ? `<div style="display:flex;flex-direction:column;gap:8px;">
                <div style="font-size:12px;font-weight:700;color:var(--af-ink-2);">① 最小公理集与不可删减理由</div>
                <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:8px;">
                  ${axioms
                    .map(
                      (ax) => `
                    <div class="fp-drop-card">
                      <div style="font-weight:700;color:var(--af-ink);font-size:13px;">${renderInlineMathText(ax.name || '核心公理')}</div>
                      <div style="color:var(--af-ink-2);">${renderInlineMathText(ax.statement || '')}</div>
                      ${ax.latex ? `<div class="af-formula-box af-formula-box-sm" style="margin:4px 0;text-align:center;">${renderLatex(ax.latex, true)}</div>` : ''}
                      ${ax.whyNeeded ? `<div style="font-size:12px;color:var(--af-ink-3);"><strong>为何必要：</strong>${renderInlineMathText(ax.whyNeeded)}</div>` : ''}
                    </div>
                  `
                    )
                    .join('')}
                </div>
              </div>`
            : ''
        }

        ${
          ablations.length > 0
            ? `<div style="display:flex;flex-direction:column;gap:8px;">
                <div style="font-size:12px;font-weight:700;color:var(--af-crimson);">② 删公理崩塌实验（Axiom Ablation）</div>
                <div style="display:flex;flex-direction:column;gap:8px;">
                  ${ablations
                    .map(
                      (ab, i) => `
                    <div class="fp-drop-card" style="border-color:var(--af-crimson-border);">
                      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                        <strong style="color:var(--af-crimson);font-size:12.5px;">✂️ 若删去：${renderInlineMathText(ab.droppedAxiom || '')}</strong>
                        <span class="af-badge af-badge-mono" style="font-size:10.5px;">消融 #${i + 1}</span>
                      </div>
                      <div class="fp-reveal-box" data-collapsed="${isTrain ? 'true' : 'false'}">
                        ${
                          isTrain
                            ? `<button type="button" class="fp-reveal-trigger" data-fp-reveal>👁️ 先自检再揭示崩塌后果</button>`
                            : ''
                        }
                        <div class="fp-reveal-body" style="display:${isTrain ? 'none' : 'flex'};flex-direction:column;gap:5px;${isTrain ? 'margin-top:8px;' : ''}">
                          <div><strong>理论崩塌：</strong>${renderInlineMathText(ab.collapse || '')}</div>
                          ${ab.minimalBrokenExample ? `<div style="color:var(--af-ink-2);"><strong>最小失效见证：</strong>${renderInlineMathText(ab.minimalBrokenExample)}</div>` : ''}
                        </div>
                      </div>
                    </div>
                  `
                    )
                    .join('')}
                </div>
              </div>`
            : ''
        }

        ${
          counterexamples.length > 0
            ? `<div style="display:flex;flex-direction:column;gap:8px;">
                <div style="font-size:12px;font-weight:700;color:var(--af-amber);">③ 经典反例与伪命题击穿</div>
                <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(270px,1fr));gap:8px;">
                  ${counterexamples
                    .map(
                      (ce) => `
                    <div class="fp-ce-card" style="border-color:var(--af-amber-border);">
                      <div style="font-weight:700;color:var(--af-ink);font-size:13px;">⚡ ${renderInlineMathText(ce.title || '经典反例')}</div>
                      ${ce.claimBroken ? `<div style="font-size:12px;color:var(--af-crimson);"><strong>被击穿的伪命题：</strong>${renderInlineMathText(ce.claimBroken)}</div>` : ''}
                      <div class="fp-reveal-box" data-collapsed="${isTrain ? 'true' : 'false'}">
                        ${
                          isTrain
                            ? `<button type="button" class="fp-reveal-trigger" data-fp-reveal>👁️ 先自检再揭示反例构造</button>`
                            : ''
                        }
                        <div class="fp-reveal-body" style="display:${isTrain ? 'none' : 'flex'};flex-direction:column;gap:5px;${isTrain ? 'margin-top:8px;' : ''}">
                          <div><strong>反例对象：</strong>${renderInlineMathText(ce.object || '')}</div>
                          ${ce.latex ? `<div class="af-formula-box af-formula-box-sm" style="margin:3px 0;text-align:center;">${renderLatex(ce.latex, true)}</div>` : ''}
                          ${ce.takeaway ? `<div style="font-size:12px;color:var(--af-ink-2);"><strong>核心启示：</strong>${renderInlineMathText(ce.takeaway)}</div>` : ''}
                        </div>
                      </div>
                    </div>
                  `
                    )
                    .join('')}
                </div>
              </div>`
            : ''
        }

        ${
          boundaries.length > 0
            ? `<div style="display:flex;flex-direction:column;gap:6px;">
                <div style="font-size:12px;font-weight:700;color:var(--af-ink-2);">④ 边界条件与极限退化</div>
                <div style="display:flex;flex-direction:column;gap:6px;">
                  ${boundaries
                    .map(
                      (b) => `
                    <div style="padding:8px 11px;border-radius:8px;background:var(--af-surface-2);border:1px solid var(--af-border);font-size:12.5px;line-height:1.5;">
                      <strong style="color:var(--af-accent);">${renderInlineMathText(b.condition || '')}</strong>
                      <span style="color:var(--af-ink-3);"> → </span>
                      <span style="color:var(--af-ink-2);">${renderInlineMathText(b.behavior || '')}</span>
                    </div>
                  `
                    )
                    .join('')}
                </div>
              </div>`
            : ''
        }

        ${
          selfCheckQ
            ? `<div style="padding:10px 12px;border-radius:8px;background:var(--af-surface-2);border:1px dashed var(--af-accent-border);font-size:12.5px;line-height:1.55;">
                <div style="font-weight:650;color:var(--af-ink);margin-bottom:6px;">🧪 自我检验：${renderInlineMathText(selfCheckQ)}</div>
                ${
                  selfCheckRef
                    ? `<div class="fp-reveal-box" data-collapsed="${isTrain ? 'true' : 'false'}" style="background:var(--af-surface);">
                        ${
                          isTrain
                            ? `<button type="button" class="fp-reveal-trigger" data-fp-reveal>👁️ 先自检再揭示参考要点</button>`
                            : ''
                        }
                        <div class="fp-reveal-body" style="display:${isTrain ? 'none' : 'block'};${isTrain ? 'margin-top:8px;' : ''}color:var(--af-ink-2);">
                          <strong>参考要点：</strong>${renderInlineMathText(selfCheckRef)}
                        </div>
                      </div>`
                    : ''
                }
              </div>`
            : ''
        }

        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding-top:4px;border-top:1px solid var(--af-border);">
          <span style="font-size:12px;color:var(--af-ink-3);">遇到卡点？携带本专题公理、删减实验与反例上下文进入防剧透苏格拉底推演</span>
          <button type="button" class="af-btn af-btn-primary af-btn-sm" data-open-socratic="${escapeHtml(topic.id)}">
            🧠 在苏格拉底教练中推演本专题公理
          </button>
        </div>
      </section>
    `;
  }

  function renderTopicListenBtnHtml(topicId, rState) {
    const track = getRadioTrack(topicId);
    if (!track) {
      return `<button type="button" class="af-btn af-btn-ghost af-btn-xs" data-topic-open-radio title="打开经纬电台 · 数理随身听">🎧 打开经纬电台</button>`;
    }
    const isCurrent = rState?.activeTrackId === track.id;
    const isPlaying = isCurrent && Boolean(rState?.isPlaying);
    const isListened = Boolean(rState?.completedIds?.has(track.id));
    const cls = `qf-listen-btn${isPlaying ? ' is-playing' : ''}${isCurrent ? ' is-current' : ''}${isListened ? ' is-listened' : ''}`;
    const inner = isPlaying
      ? `<span class="qf-eq" aria-hidden="true"><i></i><i></i><i></i></span><span>⏸ 正在收听</span>`
      : isCurrent
        ? `<span>▶ 继续收听（${escapeHtml(formatCompactMinutes(track.durationSec))}）</span>`
        : `<span>🎧 ${isListened ? '重听本讲' : '闭眼听本讲'}（${escapeHtml(formatCompactMinutes(track.durationSec))}）</span>`;
    return `
      <button type="button" class="${cls}" data-topic-listen="${escapeHtml(track.id)}">${inner}</button>
      <button type="button" class="af-btn af-btn-ghost af-btn-xs" data-topic-open-radio title="打开经纬电台 · 数理随身听">打开经纬电台</button>
    `;
  }

  function syncCurriculumRadioButtons() {
    if (!ui.mounted) return;
    const rState = radioPlayer.getState();
    rootEl.querySelectorAll('[data-topic-listen]').forEach((btn) => {
      const id = btn.dataset.topicListen;
      const track = getRadioTrack(id);
      if (!track) return;
      const isCurrent = rState.activeTrackId === track.id;
      const isPlaying = isCurrent && Boolean(rState.isPlaying);
      const isListened = rState.completedIds.has(track.id);
      btn.classList.toggle('is-playing', isPlaying);
      btn.classList.toggle('is-current', isCurrent);
      btn.classList.toggle('is-listened', isListened);
      btn.innerHTML = isPlaying
        ? `<span class="qf-eq" aria-hidden="true"><i></i><i></i><i></i></span><span>⏸ 正在收听</span>`
        : isCurrent
          ? `<span>▶ 继续收听（${escapeHtml(formatCompactMinutes(track.durationSec))}）</span>`
          : `<span>🎧 ${isListened ? '重听本讲' : '闭眼听本讲'}（${escapeHtml(formatCompactMinutes(track.durationSec))}）</span>`;
    });
  }

  function renderWorkbenchHtml(topic, state) {
    if (!topic) {
      return `<div class="af-empty">点击上方星图节点或专题卡片，展开专题精讲工作台。</div>`;
    }

    const rState = radioPlayer.getState();
    const pillar = pillarMap.get(topic.pillarId);
    const lvl = levelMap.get(topic.level);
    const st = getTopicStatus(state, topic.id);

    const prereqChips = (topic.prerequisites || [])
      .map((id) => topicMap.get(id))
      .filter(Boolean)
      .map(
        (pt) =>
          `<button type="button" class="af-chip" data-select-topic="${escapeHtml(pt.id)}">← ${escapeHtml(pt.code)} ${escapeHtml(shortNodeLabel(pt.title))}</button>`
      )
      .join('');

    const nextIds = new Set(topic.nextTopics || []);
    for (const candidate of TOPICS) {
      if ((candidate.prerequisites || []).includes(topic.id)) nextIds.add(candidate.id);
    }
    const nextChips = [...nextIds]
      .map((id) => topicMap.get(id))
      .filter(Boolean)
      .map(
        (nt) =>
          `<button type="button" class="af-chip" data-select-topic="${escapeHtml(nt.id)}">${escapeHtml(nt.code)} ${escapeHtml(shortNodeLabel(nt.title))} →</button>`
      )
      .join('');

    const milestoneChips = (topic.milestoneIds || [])
      .map((id) => milestoneMap.get(id))
      .filter(Boolean)
      .map(
        (m) =>
          `<button type="button" class="af-chip" data-open-milestone="${escapeHtml(m.id)}">⏳ ${escapeHtml(m.yearLabel)} · ${escapeHtml(m.title)}</button>`
      )
      .join('');

    const caseChips = (topic.caseIds || [])
      .map((id) => caseMap.get(id))
      .filter(Boolean)
      .map(
        (c) =>
          `<button type="button" class="af-chip" data-open-case="${escapeHtml(c.id)}">💡 ${escapeHtml(c.title)}</button>`
      )
      .join('');

    const idx = TOPICS.findIndex((t) => t.id === topic.id);
    const prevTopic = idx > 0 ? TOPICS[idx - 1] : null;
    const nextTopic = idx >= 0 && idx < TOPICS.length - 1 ? TOPICS[idx + 1] : null;

    return `
      <section class="af-workbench" id="af-topic-workbench" aria-label="专题精讲工作台">
        <div class="af-wb-header">
          <div style="min-width:0;flex:1 1 360px;">
            <div style="display:flex;align-items:center;flex-wrap:wrap;gap:7px;">
              <span class="af-badge">
                <span class="af-dot" style="background:${escapeHtml(pillar?.color || '#4338CA')};"></span>
                <span>${escapeHtml(pillar?.name || topic.pillarId)}</span>
              </span>
              <span class="af-badge af-badge-mono">${escapeHtml(topic.code)}</span>
              <span class="af-badge af-badge-accent">L${topic.level} · ${escapeHtml(lvl?.name || '')}</span>
              ${
                topic.labId
                  ? `<button type="button" class="af-badge af-badge-amber af-badge-btn" data-scroll-topic-lab="1">🧪 内置交互仿真实验室 ↓</button>`
                  : ''
              }
            </div>
            <h2 class="af-wb-title">${escapeHtml(topic.title)}</h2>
            <p class="af-wb-subtitle">${renderInlineMathText(topic.subtitle || topic.tagline)}</p>
          </div>

          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:flex-end;">
            ${renderTopicListenBtnHtml(topic.id, rState)}
            <div class="af-wb-status-bar" role="group" aria-label="学习掌握状态">
              <button type="button" class="af-btn af-btn-xs ${st === 'none' ? 'af-btn-ink' : 'af-btn-secondary'}" data-set-status="none">未开始</button>
              <button type="button" class="af-btn af-btn-xs ${st === 'learning' ? 'af-btn-ink' : 'af-btn-secondary'}" data-set-status="learning">精读中</button>
              <button type="button" class="af-btn af-btn-xs ${st === 'mastered' ? 'af-btn-emerald' : 'af-btn-secondary'}" data-set-status="mastered">✓ 已掌握</button>
            </div>
          </div>
        </div>

        <div class="af-formula-box" aria-label="专题核心主方程">
          ${renderLatex(topic.formulaLatex, true)}
        </div>

        <div class="af-wb-grid">
          <div class="af-wb-section">
            <div class="af-wb-label">01 · 白话几何与物理直觉</div>
            <div class="af-intuition-box">${renderInlineMathText(topic.intuition)}</div>

            <div class="af-wb-label" style="margin-top:8px;">02 · 核心定理与证明骨架</div>
            <div class="af-theorem-list">
              ${(topic.theoremSkeleton || [])
                .map(
                  (th) => `
                    <div class="af-theorem-card">
                      <div class="af-theorem-name">${escapeHtml(th.name)}</div>
                      <div class="af-theorem-stmt">${renderInlineMathText(th.statement)}</div>
                      <div class="af-theorem-proof"><strong>证明思路：</strong>${renderInlineMathText(th.proofIdea)}</div>
                    </div>
                  `
                )
                .join('')}
            </div>
          </div>

          <div class="af-wb-section">
            <div class="af-wb-label">03 · 核心方程组</div>
            <div class="af-eq-list">
              ${(topic.keyEquations || [])
                .map(
                  (eq) => `
                    <div class="af-eq-item">
                      <div class="af-eq-label">${escapeHtml(eq.label)}</div>
                      <div>${renderLatex(eq.latex, true)}</div>
                    </div>
                  `
                )
                .join('')}
            </div>

            <div class="af-wb-label" style="margin-top:8px;">04 · 依赖脉络与跨模块联动</div>
            <div class="af-card" style="display:flex;flex-direction:column;gap:12px;">
              <div>
                <div style="font-size:12px;font-weight:650;color:var(--af-ink-3);margin-bottom:6px;">先修基石专题</div>
                <div class="af-chip-list">${prereqChips || '<span style="font-size:12.5px;color:var(--af-ink-3);">本专题为该方向启蒙起点</span>'}</div>
              </div>
              <div>
                <div style="font-size:12px;font-weight:650;color:var(--af-ink-3);margin-bottom:6px;">后继延伸专题</div>
                <div class="af-chip-list">${nextChips || '<span style="font-size:12.5px;color:var(--af-ink-3);">本专题已达当前科研前沿节点</span>'}</div>
              </div>
              ${
                milestoneChips
                  ? `<div>
                      <div style="font-size:12px;font-weight:650;color:var(--af-ink-3);margin-bottom:6px;">关联数学史里程碑</div>
                      <div class="af-chip-list">${milestoneChips}</div>
                    </div>`
                  : ''
              }
              ${
                caseChips
                  ? `<div>
                      <div style="font-size:12px;font-weight:650;color:var(--af-ink-3);margin-bottom:6px;">关联社会进步与科研案例</div>
                      <div class="af-chip-list">${caseChips}</div>
                    </div>`
                  : ''
              }
            </div>
          </div>
        </div>

        ${renderFirstPrinciplesCardHtml(topic)}

        ${
          topic.labId
            ? `
              <div class="af-topic-lab-wrap">
                <div class="af-topic-lab-head">
                  <div class="af-topic-lab-title">
                    🧪 ${escapeHtml(getLabMeta(topic.labId)?.title || '实时可交互数学仿真实验室')}
                  </div>
                  <span class="af-badge af-badge-mono af-badge-amber">POE · LIVE LAB</span>
                </div>
                <div id="af-topic-lab-mount"></div>
              </div>
            `
            : ''
        }

        <div class="af-wb-cta-bar">
          <div class="af-wb-cta-group">
            <button type="button" class="af-btn af-btn-primary" data-start-dojo="${escapeHtml(topic.id)}">
              ⚔️ 做本专题推演题（含第一性原理题）
            </button>
            <button type="button" class="af-btn af-btn-secondary" data-open-research="${escapeHtml(topic.id)}">
              🔬 带入 AI 科研台深化
            </button>
          </div>
          <div class="af-wb-cta-group">
            ${
              prevTopic
                ? `<button type="button" class="af-btn af-btn-ghost af-btn-sm" data-select-topic="${escapeHtml(prevTopic.id)}">← 上一专题</button>`
                : ''
            }
            ${
              nextTopic
                ? `<button type="button" class="af-btn af-btn-ghost af-btn-sm" data-select-topic="${escapeHtml(nextTopic.id)}">下一专题 →</button>`
                : ''
            }
          </div>
        </div>
      </section>
    `;
  }

  function ensureShell() {
    if (ui.mounted) return;
    ui.mounted = true;

    rootEl.innerHTML = `
      <div class="af-page">
        <div class="af-page-head">
          <div>
            <h1 class="af-page-title">数学知识体系与精密星图</h1>
            <p class="af-page-sub">八大数学学科支柱 × 四阶深度梯度 · 从公理直觉到科研前沿的完整有向知识图谱</p>
          </div>
          <div class="af-seg-tabs" role="tablist" aria-label="知识体系视图模式">
            <button type="button" class="af-seg-tab active" data-cur-mode="starmap" role="tab">✦ 精密知识星图</button>
            <button type="button" class="af-seg-tab" data-cur-mode="grid" role="tab">⊞ 专题卡片网格</button>
          </div>
        </div>

        <div id="af-cur-kpi-host"></div>

        <div class="af-cur-controls">
          <div class="af-track-row" id="af-cur-track-pills" aria-label="按系统学习路线快捷筛选"></div>
          <div id="af-cur-track-banner"></div>
          <div class="af-pills" id="af-cur-pillar-pills" aria-label="按八大支柱筛选"></div>
          <div class="af-cur-row">
            <div class="af-pills" id="af-cur-level-pills" aria-label="按四阶梯度筛选"></div>
            <button type="button" id="af-cur-lab-only" class="af-pill">🧪 仅看含交互仿真 (${labTopicCount})</button>
            <div class="af-search-wrap">
              <span class="af-search-icon" aria-hidden="true">⌕</span>
              <input id="af-cur-search" class="af-input" type="search" placeholder="检索专题名、代号或公式关键词..." autocomplete="off" />
            </div>
          </div>
        </div>

        <div id="af-cur-stage-host"></div>
        <div id="af-cur-workbench-host"></div>
      </div>
    `;

    // Wire static search input once so focus is never lost
    const searchInput = rootEl.querySelector('#af-cur-search');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        ui.query = e.target.value || '';
        updateDynamicRegions();
      });
    }

    // Event delegation on rootEl
    rootEl.addEventListener('click', (e) => {
      const topicListenBtn = e.target.closest('[data-topic-listen]');
      if (topicListenBtn) {
        radioPlayer.toggleTrack(topicListenBtn.dataset.topicListen, { channel: 'topics' });
        return;
      }

      const openRadioBtn = e.target.closest('[data-topic-open-radio]');
      if (openRadioBtn) {
        radioPlayer.openRadioDrawer('topics');
        return;
      }

      const modeBtn = e.target.closest('[data-cur-mode]');
      if (modeBtn) {
        ui.viewMode = modeBtn.dataset.curMode;
        updateDynamicRegions();
        return;
      }

      const trackBtn = e.target.closest('[data-track-filter]');
      if (trackBtn) {
        const nextTrack = trackBtn.dataset.trackFilter || 'all';
        ui.trackId = ui.trackId === nextTrack && nextTrack !== 'all' ? 'all' : nextTrack;
        if (ui.trackId !== 'all') {
          ui.pillarId = 'all';
          ui.level = 'all';
          const tr = trackMap.get(ui.trackId);
          if (tr?.topicIds?.length && !tr.topicIds.includes(ui.selectedTopicId)) {
            ui.selectedTopicId = tr.topicIds[0];
          }
        }
        updateDynamicRegions();
        return;
      }

      const pillarBtn = e.target.closest('[data-pillar-filter]');
      if (pillarBtn) {
        ui.pillarId = pillarBtn.dataset.pillarFilter;
        updateDynamicRegions();
        return;
      }

      const levelBtn = e.target.closest('[data-level-filter]');
      if (levelBtn) {
        ui.level = levelBtn.dataset.levelFilter;
        updateDynamicRegions();
        return;
      }

      const labOnlyBtn = e.target.closest('#af-cur-lab-only');
      if (labOnlyBtn) {
        ui.onlyWithLab = !ui.onlyWithLab;
        const list = getFilteredTopics();
        if (list.length && !list.some((t) => t.id === ui.selectedTopicId)) {
          ui.selectedTopicId = list[0].id;
        }
        updateDynamicRegions();
        return;
      }

      const scrollLabBtn = e.target.closest('[data-scroll-topic-lab]');
      if (scrollLabBtn) {
        const labMount = rootEl.querySelector('#af-topic-lab-mount');
        if (labMount) {
          labMount.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        return;
      }

      const statusBtn = e.target.closest('[data-set-status]');
      if (statusBtn && ui.selectedTopicId) {
        const nextStatus = statusBtn.dataset.setStatus;
        store.setTopicStatus(ui.selectedTopicId, nextStatus);
        const labels = { none: '未开始', learning: '精读中', mastered: '已掌握' };
        nav?.toast?.(`已将专题标记为「${labels[nextStatus] || nextStatus}」`, nextStatus === 'mastered' ? 'success' : 'info');
        updateDynamicRegions();
        return;
      }

      const dojoBtn = e.target.closest('[data-start-dojo]');
      if (dojoBtn) {
        nav?.startTopicDojo?.(dojoBtn.dataset.startDojo);
        return;
      }

      const revealBtn = e.target.closest('[data-fp-reveal]');
      if (revealBtn) {
        const box = revealBtn.closest('.fp-reveal-box');
        if (box) {
          const collapsed = box.getAttribute('data-collapsed') === 'true';
          const nextCollapsed = !collapsed;
          box.setAttribute('data-collapsed', nextCollapsed ? 'true' : 'false');
          const body = box.querySelector('.fp-reveal-body');
          if (body) {
            body.style.display = nextCollapsed ? 'none' : '';
          }
          revealBtn.textContent = nextCollapsed ? '👁️ 先自检再揭示' : '🔼 收起结论';
        }
        return;
      }

      const socraticBtn = e.target.closest('[data-open-socratic]');
      if (socraticBtn) {
        const t = topicMap.get(socraticBtn.dataset.openSocratic);
        if (t) {
          const pillar = pillarMap.get(t.pillarId);
          nav?.openInResearch?.({
            mode: 'socratic',
            forceSocratic: true,
            sourceType: 'topic',
            topicId: t.id,
            pillarId: t.pillarId,
            title: t.title,
            subtitle: `${pillar?.name || ''} · ${t.code}`,
            summary: t.firstPrinciples?.essenceQuestion || t.intuition || '',
            formulaLatex: t.formulaLatex,
            firstPrinciples: extractCoachFirstPrinciples(t),
            prompt: `我想从第一性原理自主推演「${t.title}」的最小公理集与删公理崩塌机制，请从 S0 摸底开始向我提出第 1 个核心反问（不要剧透完整证明）。`,
          });
        }
        return;
      }

      const resBtn = e.target.closest('[data-open-research]');
      if (resBtn) {
        const t = topicMap.get(resBtn.dataset.openResearch);
        if (t) {
          const pillar = pillarMap.get(t.pillarId);
          nav?.openInResearch?.({
            mode: 'theorem',
            topicId: t.id,
            pillarId: t.pillarId,
            title: t.title,
            subtitle: `${pillar?.name || ''} · ${t.code}`,
            formulaLatex: t.formulaLatex,
            firstPrinciples: extractCoachFirstPrinciples(t),
            prompt: t.researchPrompt || `请深入拆解「${t.title}」的几何/物理直觉、关键推导步骤与科研应用场景。`,
            quickPrompts: [
              `请用直观几何与反例帮我彻底理解「${t.title}」为何成立`,
              `请给出「${t.title}」核心定理的严格证明骨架与关键引理`,
              `如何把「${t.title}」的思想迁移到高维数据或工程建模中？`,
            ],
          });
        }
        return;
      }

      const msBtn = e.target.closest('[data-open-milestone]');
      if (msBtn) {
        nav?.openMilestone?.(msBtn.dataset.openMilestone);
        return;
      }

      const csBtn = e.target.closest('[data-open-case]');
      if (csBtn) {
        nav?.openCase?.(csBtn.dataset.openCase);
        return;
      }

      const topicTarget = e.target.closest('[data-select-topic]');
      if (topicTarget) {
        const tid = topicTarget.dataset.selectTopic;
        if (topicMap.has(tid)) {
          ui.selectedTopicId = tid;
          updateDynamicRegions();
          const wb = rootEl.querySelector('#af-topic-workbench');
          if (wb && !e.target.closest('#af-topic-workbench')) {
            wb.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }
        }
      }
    });

    // Keyboard activation for SVG nodes / cards
    rootEl.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const topicTarget = e.target.closest('[data-select-topic]');
      if (topicTarget && topicTarget.tagName !== 'BUTTON') {
        e.preventDefault();
        const tid = topicTarget.dataset.selectTopic;
        if (topicMap.has(tid)) {
          ui.selectedTopicId = tid;
          updateDynamicRegions();
        }
      }
    });

    // React to external store changes (e.g., Dojo mastery updates)
    store.subscribe(() => {
      if (ui.mounted && rootEl.classList.contains('active')) {
        updateDynamicRegions();
      }
    });

    radioPlayer.subscribe((_rState, reason) => {
      if (reason === 'time') return;
      syncCurriculumRadioButtons();
    });
  }

  function updateDynamicRegions() {
    cleanupLab();
    const state = store.getState();
    const filtered = getFilteredTopics();

    // Update mode tabs
    rootEl.querySelectorAll('[data-cur-mode]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.curMode === ui.viewMode);
    });

    const labOnlyBtn = rootEl.querySelector('#af-cur-lab-only');
    if (labOnlyBtn) {
      labOnlyBtn.classList.toggle('active', ui.onlyWithLab);
    }

    // KPI
    const kpiHost = rootEl.querySelector('#af-cur-kpi-host');
    if (kpiHost) kpiHost.innerHTML = renderKpiHtml(state);

    // Learning Track pills & active track progress banner
    const trackHost = rootEl.querySelector('#af-cur-track-pills');
    if (trackHost) {
      trackHost.innerHTML = [
        `<span class="af-track-label">系统学习路线</span>`,
        `<button type="button" class="af-pill ${ui.trackId === 'all' ? 'active' : ''}" data-track-filter="all">全部专题 (${TOPICS.length})</button>`,
        ...(LEARNING_TRACKS || []).map((tr) => {
          const isAct = ui.trackId === tr.id;
          return `
            <button type="button" class="af-pill af-pill-track ${isAct ? 'active' : ''}" data-track-filter="${escapeHtml(tr.id)}">
              <span>${escapeHtml(tr.icon || '✦')}</span>
              <span>${escapeHtml(tr.name)} (${(tr.topicIds || []).length})</span>
            </button>
          `;
        }),
      ].join('');
    }

    const trackBannerHost = rootEl.querySelector('#af-cur-track-banner');
    if (trackBannerHost) {
      const activeTrack = ui.trackId !== 'all' ? trackMap.get(ui.trackId) : null;
      if (activeTrack) {
        const ids = activeTrack.topicIds || [];
        let trMastered = 0;
        let trLearning = 0;
        for (const tid of ids) {
          const st = getTopicStatus(state, tid);
          if (st === 'mastered') trMastered += 1;
          else if (st === 'learning') trLearning += 1;
        }
        const trPct = ids.length > 0 ? Math.round((trMastered / ids.length) * 100) : 0;
        trackBannerHost.innerHTML = `
          <div class="af-track-banner">
            <div class="af-track-banner-info">
              <div class="af-track-banner-title">
                <span>${escapeHtml(activeTrack.icon || '✦')} ${escapeHtml(activeTrack.name)}</span>
                <span class="af-badge af-badge-accent af-badge-mono">${ids.length} 核心专题</span>
              </div>
              <p class="af-track-banner-desc">${escapeHtml(activeTrack.desc || '')}</p>
            </div>
            <div class="af-track-banner-prog">
              <div style="display:flex;align-items:center;justify-content:space-between;font-size:12px;color:var(--af-ink-2);">
                <span>路线掌握进度</span>
                <strong class="tabular-nums" style="color:var(--af-emerald);">${trMastered} / ${ids.length} (${trPct}%)</strong>
              </div>
              <div class="af-track-prog-bar">
                <div class="af-track-prog-fill" style="width:${trPct}%;"></div>
              </div>
              <div style="display:flex;align-items:center;justify-content:space-between;font-size:11.5px;color:var(--af-ink-3);">
                <span>精读中 ${trLearning} 专题</span>
                <button type="button" class="af-btn-link" style="font-size:11.5px;" data-track-filter="all">退出路线筛选</button>
              </div>
            </div>
          </div>
        `;
      } else {
        trackBannerHost.innerHTML = '';
      }
    }

    // Pillar pills
    const pillarHost = rootEl.querySelector('#af-cur-pillar-pills');
    if (pillarHost) {
      pillarHost.innerHTML = [
        `<button type="button" class="af-pill ${ui.pillarId === 'all' ? 'active' : ''}" data-pillar-filter="all">全部支柱 (${TOPICS.length})</button>`,
        ...PILLARS.map((p) => {
          const count = TOPICS.filter((t) => t.pillarId === p.id).length;
          return `
            <button type="button" class="af-pill ${ui.pillarId === p.id ? 'active' : ''}" data-pillar-filter="${escapeHtml(p.id)}">
              <span class="af-dot" style="background:${escapeHtml(p.color)};"></span>
              <span>${escapeHtml(p.shortName)} (${count})</span>
            </button>
          `;
        }),
      ].join('');
    }

    // Level pills
    const levelHost = rootEl.querySelector('#af-cur-level-pills');
    if (levelHost) {
      levelHost.innerHTML = [
        `<button type="button" class="af-pill ${ui.level === 'all' ? 'active' : ''}" data-level-filter="all">全部梯度</button>`,
        ...LEVELS.map(
          (l) =>
            `<button type="button" class="af-pill ${String(ui.level) === String(l.id) ? 'active' : ''}" data-level-filter="${l.id}">L${l.id} ${escapeHtml(l.name)}</button>`
        ),
      ].join('');
    }

    // Ensure selected topic stays valid
    if (!topicMap.has(ui.selectedTopicId)) {
      ui.selectedTopicId = filtered[0]?.id || TOPICS[0]?.id || '';
    }

    // Main stage (Star Map or Grid)
    const stageHost = rootEl.querySelector('#af-cur-stage-host');
    if (stageHost) {
      const prevScrollEl = stageHost.querySelector('.af-starmap-scroll');
      if (prevScrollEl && !ui.mapFitMode) {
        ui.mapScrollLeft = prevScrollEl.scrollLeft;
      }
      cleanupPanBar();
      stageHost.innerHTML =
        ui.viewMode === 'starmap'
          ? renderStarMapHtml(filtered, state)
          : renderGridHtml(filtered, state);
      if (ui.viewMode === 'starmap') {
        const scrollEl = stageHost.querySelector('.af-starmap-scroll');
        if (scrollEl) {
          ui.panBarCleanup = attachSvgPanBar(scrollEl, {
            initialScrollLeft: ui.mapScrollLeft,
            initialFit: ui.mapFitMode,
            sliderAriaLabel: '横向拖动浏览完整星图',
            onStateChange: ({ scrollLeft, isFit }) => {
              if (!isFit) ui.mapScrollLeft = scrollLeft;
              ui.mapFitMode = isFit;
            },
          });
        }
      }
    }

    // Workbench
    const activeTopic = topicMap.get(ui.selectedTopicId);
    const wbHost = rootEl.querySelector('#af-cur-workbench-host');
    if (wbHost) {
      wbHost.innerHTML = renderWorkbenchHtml(activeTopic, state);
      if (activeTopic?.labId) {
        const mountEl = wbHost.querySelector('#af-topic-lab-mount');
        if (mountEl) {
          try {
            const pillar = pillarMap.get(activeTopic.pillarId);
            const dispose = mountSimulationLab(mountEl, activeTopic.labId, {
              topicId: activeTopic.id,
              pillarId: activeTopic.pillarId,
              onAskCoach: (simSnapshot) => {
                nav?.openInResearch?.({
                  mode: 'socratic',
                  forceSocratic: true,
                  sourceType: 'lab_poe',
                  topicId: activeTopic.id,
                  pillarId: activeTopic.pillarId,
                  title: activeTopic.title,
                  subtitle: `${pillar?.name || ''} · ${activeTopic.code} · 仿真 POE 诊断`,
                  summary: activeTopic.firstPrinciples?.essenceQuestion || activeTopic.intuition || '',
                  formulaLatex: activeTopic.formulaLatex,
                  firstPrinciples: extractCoachFirstPrinciples(activeTopic),
                  simSnapshot,
                  prompt: `我刚在「${activeTopic.title}」仿真实验中完成了 POE 先验押注与反事实测试，请结合我的误差快照从 S0 摸底反问我，引导我找出直觉偏差的公理根源。`,
                });
              },
            });
            if (typeof dispose === 'function') ui.labCleanup = dispose;
          } catch (err) {
            mountEl.innerHTML = `<div class="af-empty">交互仿真加载失败：${escapeHtml(err?.message || '未知错误')}</div>`;
          }
        }
      }
    }
  }

  function selectTopic(topicId) {
    ensureShell();
    if (topicMap.has(topicId)) {
      ui.selectedTopicId = topicId;
    }
    updateDynamicRegions();
    const wb = rootEl.querySelector('#af-topic-workbench');
    if (wb) {
      wb.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  function render(params) {
    ensureShell();
    if (params?.pillarId) ui.pillarId = params.pillarId;
    if (params?.topicId && topicMap.has(params.topicId)) {
      ui.selectedTopicId = params.topicId;
    }
    updateDynamicRegions();
  }

  return { render, selectTopic };
}
