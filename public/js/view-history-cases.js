import { ERAS, MILESTONES } from './data/history-data.js';
import { CASE_DOMAINS, CASES } from './data/cases-data.js';
import { TOPICS, PILLARS } from './data/curriculum-data.js';
import { renderLatex, renderInlineMathText } from './math-render.js';
import { mountCaseDemo, getLabMeta } from './sandbox.js';
import {
  radioPlayer,
  getRadioTrack,
  formatApproxMinutes,
  formatCompactMinutes,
  getChannelStats,
} from './core/radio-player.js';
import { attachSvgPanBar } from './core/svg-pan-bar.js';

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderSymbol(sym) {
  const s = String(sym ?? '').trim();
  if (!s) return '';
  if (s.includes('$')) return renderInlineMathText(s);
  return renderLatex(s, false);
}

function formatLagYears(lag) {
  if (lag === null || lag === undefined || lag === '') return '跨代演化';
  if (typeof lag === 'number') return `滞后引爆约 ${lag} 年`;
  const str = String(lag).trim();
  if (/^\d+$/.test(str)) return `滞后引爆约 ${str} 年`;
  return str;
}

function shortTitle(title, maxLen = 8) {
  const s = String(title || '').trim();
  return s.length > maxLen ? s.slice(0, maxLen) + '…' : s;
}

/* ==========================================================================
   1. 数学史脉视图 (initHistoryView)
   ========================================================================== */

export function initHistoryView(rootEl, nav) {
  const eraMap = new Map(ERAS.map((e) => [e.id, e]));
  const milestoneMap = new Map(MILESTONES.map((m) => [m.id, m]));
  const topicMap = new Map(TOPICS.map((t) => [t.id, t]));
  const caseMap = new Map(CASES.map((c) => [c.id, c]));

  const ui = {
    eraId: 'all',
    selectedId: MILESTONES[0]?.id || '',
    mounted: false,
    hisScrollLeft: 0,
    hisFitMode: false,
    panBarCleanup: null,
  };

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

  function getFilteredMilestones() {
    if (ui.eraId === 'all') return MILESTONES;
    return MILESTONES.filter((m) => m.eraId === ui.eraId);
  }

  function compactMilestoneTitle(m) {
    const customMap = {
      'his-euclid': '几何原本',
      'his-archimedes': '穷竭法',
      'his-liuhui-qin': '九章算术注',
      'his-alkhwarizmi': '还原与对消',
      'his-descartes': '解析几何',
      'his-pascal-bayes': '概率与贝叶斯',
      'his-newton-leibniz': '微积分革命',
      'his-euler': '欧拉大一统',
      'his-gauss': '同余算术',
      'his-fourier': '热的解析理论',
      'his-galois': '伽罗瓦群论',
      'his-riemann': '黎曼几何',
      'his-boole': '布尔逻辑',
      'his-cantor-hilbert': '无穷基数',
      'his-lebesgue-kolmogorov': '勒贝格测度',
      'his-noether': '诺特定理',
      'his-godel-turing': '哥德尔不完备',
      'his-grothendieck-category': '范畴与概形',
      'his-montecarlo-simplex': '蒙特卡洛法',
      'his-shannon': '香农信息论',
      'his-nash': '纳什均衡',
      'his-kalman-fft': '卡尔曼与FFT',
      'his-pearl-shor': 'Shor与因果',
      'his-compressed-lean': '压缩感知',
    };
    if (customMap[m.id]) return customMap[m.id];
    const raw = String(m.title || '')
      .replace(/[《》]/g, '')
      .split(/[：:、，,]/)[0]
      .trim();
    if (raw.length <= 6) return raw;
    return raw.slice(0, 6);
  }

  function compactYearLabel(yearLabel) {
    return String(yearLabel || '')
      .replace(/^公元前\s*/, 'BC ')
      .replace(/^约\s*/, '~')
      .replace(/\s*年$/, '')
      .replace(/(\d{4})[–-](\d{2})(\d{2})/, '$1–$3')
      .trim();
  }

  function estimateTextWidth(str, fontSize) {
    let w = 0;
    for (const ch of String(str || '')) {
      w += ch.charCodeAt(0) > 127 ? fontSize * 1.04 : fontSize * 0.62;
    }
    return w;
  }

  function boxesOverlap(a, b, pad = 4) {
    return !(
      a.x2 + pad <= b.x1 ||
      b.x2 + pad <= a.x1 ||
      a.y2 + pad <= b.y1 ||
      b.y2 + pad <= a.y1
    );
  }

  function buildEvolutionSvg(filtered) {
    const W = 1480;
    const H = 460;
    const filteredIds = new Set(filtered.map((m) => m.id));
    const ordered = [...MILESTONES].sort((a, b) => (a.coords?.x ?? a.year ?? 0) - (b.coords?.x ?? b.year ?? 0));

    // Map raw coordinates (x: 65..940, y: 80..325) proportionally onto wide 1480x460 editorial canvas
    const rawXs = ordered.map((m, i) => m.coords?.x ?? 65 + i * 50);
    const rawYs = ordered.map((m) => m.coords?.y ?? 200);
    const minX = Math.min(...rawXs, 65);
    const maxX = Math.max(...rawXs, 940);
    const minY = Math.min(...rawYs, 80);
    const maxY = Math.max(...rawYs, 325);
    const spanX = Math.max(1, maxX - minX);
    const spanY = Math.max(1, maxY - minY);

    const pts = ordered.map((m, i) => {
      const rx = m.coords?.x ?? 65 + i * 50;
      const ry = m.coords?.y ?? 200;
      const x = 148 + ((rx - minX) / spanX) * (W - 210); // 148..1418: leaves clean left margin for band captions
      const y = 96 + ((ry - minY) / spanY) * 268; // 96..364: generous top & bottom headroom
      return { m, x, y, i };
    });

    // Smooth cubic spline through mapped coordinates
    let pathD = '';
    if (pts.length > 1) {
      pathD = pts
        .map((pt, i) => {
          if (i === 0) return `M ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
          const prev = pts[i - 1];
          const cx1 = prev.x + (pt.x - prev.x) * 0.48;
          const cx2 = prev.x + (pt.x - prev.x) * 0.52;
          return `C ${cx1.toFixed(1)} ${prev.y.toFixed(1)}, ${cx2.toFixed(1)} ${pt.y.toFixed(1)}, ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
        })
        .join(' ');
    }

    // Horizontal abstraction bands with left-margin labels (strictly left of x=136)
    const bandLines = [
      { y: 96, label: '高维公理前沿' },
      { y: 185, label: '现代结构统一' },
      { y: 275, label: '解析与代数化' },
      { y: 364, label: '古典算术几何' },
    ];

    const gridSvg = bandLines
      .map(
        (b) => `
          <line x1="128" y1="${b.y}" x2="${W - 24}" y2="${b.y}" stroke="var(--af-svg-grid)" stroke-width="1" stroke-dasharray="4 6" />
          <text x="20" y="${b.y + 3}" font-size="10" font-weight="600" fill="var(--af-ink-3)">${b.label}</text>
        `
      )
      .join('');

    // Register 2D obstacles: all node circles + left margin band captions + bottom axis caption
    const obstacles = [
      ...bandLines.map((b) => ({ x1: 14, y1: b.y - 10, x2: 122, y2: b.y + 8 })),
      { x1: W - 150, y1: H - 24, x2: W - 12, y2: H - 4 },
      ...pts.map((p) => ({ x1: p.x - 13, y1: p.y - 13, x2: p.x + 13, y2: p.y + 13 })),
    ];

    const placedLabels = [];
    const placements = pts.map((pt, idx) => {
      const titleText = compactMilestoneTitle(pt.m);
      const yearText = compactYearLabel(pt.m.yearLabel);
      const textW = Math.max(estimateTextWidth(titleText, 10.5), estimateTextWidth(yearText, 9)) + 8;
      const boxH = 26;

      const prevY = idx > 0 ? pts[idx - 1].y : pt.y;
      const nextY = idx < pts.length - 1 ? pts[idx + 1].y : pt.y;
      const isPeak = pt.y <= prevY && pt.y <= nextY;
      const isValley = pt.y >= prevY && pt.y >= nextY;
      const preferAbove = isPeak ? true : isValley ? false : idx % 2 === 0;
      const sides = preferAbove ? [-1, 1] : [1, -1];

      const candidates = [];
      const dyLevels = [24, 44, 64, 86, 108, 130];
      const dxShifts = [0, -20, 20, -42, 42, -66, 66];
      for (const dyMag of dyLevels) {
        for (const side of sides) {
          for (const dx of dxShifts) {
            candidates.push({ dx, dy: side * dyMag, side });
          }
        }
      }

      let chosen = null;
      for (const cand of candidates) {
        const cx = pt.x + cand.dx;
        const topY = cand.side < 0 ? pt.y + cand.dy - boxH : pt.y + cand.dy;
        const box = {
          x1: cx - textW / 2,
          y1: topY,
          x2: cx + textW / 2,
          y2: topY + boxH,
        };
        if (box.x1 < 126 || box.x2 > W - 16 || box.y1 < 10 || box.y2 > H - 28) continue;
        const collidesObstacle = obstacles.some((ob) => boxesOverlap(box, ob, 3));
        if (collidesObstacle) continue;
        const collidesLabel = placedLabels.some((lb) => boxesOverlap(box, lb, 4));
        if (collidesLabel) continue;
        chosen = { cx, topY, box, side: cand.side, dy: cand.dy, dx: cand.dx, titleText, yearText };
        break;
      }

      if (!chosen) {
        const side = sides[0];
        const topY = side < 0 ? Math.max(12, pt.y - 24 - boxH) : Math.min(H - 28 - boxH, pt.y + 24);
        const cx = Math.max(126 + textW / 2, Math.min(W - 16 - textW / 2, pt.x));
        chosen = {
          cx,
          topY,
          box: { x1: cx - textW / 2, y1: topY, x2: cx + textW / 2, y2: topY + boxH },
          side,
          dy: side * 24,
          dx: cx - pt.x,
          titleText,
          yearText,
        };
      }

      placedLabels.push(chosen.box);
      return chosen;
    });

    const nodesSvg = pts
      .map((pt, idx) => {
        const { m, x, y } = pt;
        const pl = placements[idx];
        const era = eraMap.get(m.eraId);
        const color = era?.color || '#4338CA';
        const isSel = m.id === ui.selectedId;
        const inFilter = filteredIds.has(m.id);
        const dimmed = !inFilter && !isSel;

        const titleY = pl.topY + 11;
        const yearY = pl.topY + 23;
        const needLeader = Math.abs(pl.dy) > 30 || Math.abs(pl.dx) > 6;
        const leaderEndY = pl.side < 0 ? pl.box.y2 + 1 : pl.box.y1 - 1;
        const leaderStartY = pl.side < 0 ? y - (isSel ? 11 : 8) : y + (isSel ? 11 : 8);

        return `
          <g class="af-starmap-node ${dimmed ? 'dimmed' : ''}" data-select-milestone="${escapeHtml(m.id)}" role="button" tabindex="0" aria-label="${escapeHtml(m.yearLabel)} ${escapeHtml(m.title)}">
            ${
              needLeader
                ? `<line x1="${x.toFixed(1)}" y1="${leaderStartY.toFixed(1)}" x2="${pl.cx.toFixed(1)}" y2="${leaderEndY.toFixed(1)}" stroke="${isSel ? 'var(--af-accent)' : 'var(--af-border-strong)'}" stroke-width="${isSel ? 1.4 : 1}" stroke-dasharray="2.5 2.5" />`
                : ''
            }
            ${
              isSel
                ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="16" fill="var(--af-accent-soft)" stroke="var(--af-accent)" stroke-width="1.5" stroke-dasharray="3 3" />`
                : ''
            }
            <circle class="node-core" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${isSel ? 9 : 6.8}" fill="${isSel ? 'var(--af-accent)' : 'var(--af-svg-node-bg)'}" stroke="${isSel ? 'var(--af-accent)' : color}" stroke-width="${isSel ? 3 : 2.3}" />
            <text x="${pl.cx.toFixed(1)}" y="${titleY.toFixed(1)}" text-anchor="middle" font-size="10.5" font-weight="${isSel ? '760' : '620'}" fill="var(--af-ink)" stroke="var(--af-formula-bg)" stroke-width="3.5" paint-order="stroke">${escapeHtml(pl.titleText)}</text>
            <text x="${pl.cx.toFixed(1)}" y="${yearY.toFixed(1)}" text-anchor="middle" font-family="var(--af-font-mono)" font-size="8.8" font-weight="600" fill="var(--af-ink-3)" stroke="var(--af-formula-bg)" stroke-width="3" paint-order="stroke">${escapeHtml(pl.yearText)}</text>
          </g>
        `;
      })
      .join('');

    return `
      <div class="af-his-chart-wrap">
        <div class="af-starmap-head">
          <div style="font-size:13px;font-weight:700;color:var(--af-ink);">
            三千年数学抽象跃迁轨迹 <span style="font-weight:500;color:var(--af-ink-3);">· 横轴：历史年代演进 · 纵轴：数学抽象层级</span>
          </div>
          <div class="af-starmap-legend">
            ${ERAS.map(
              (e) =>
                `<span class="af-legend-item"><span class="af-dot" style="background:${escapeHtml(e.color || '#4338CA')};"></span>${escapeHtml(e.name)}</span>`
            ).join('')}
          </div>
        </div>
        <div class="af-pan-shell">
          <div class="af-his-scroll">
            <svg class="af-his-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="数学史抽象层级演化轨迹图">
              <defs>
                <linearGradient id="af-his-curve-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stop-color="var(--af-amber)" stop-opacity="0.7" />
                  <stop offset="50%" stop-color="var(--af-accent)" stop-opacity="0.85" />
                  <stop offset="100%" stop-color="var(--af-emerald)" stop-opacity="0.85" />
                </linearGradient>
              </defs>
              ${gridSvg}
              <line x1="128" y1="${H - 24}" x2="${W - 24}" y2="${H - 24}" stroke="var(--af-border-strong)" stroke-width="1.2" />
              <text x="${W - 24}" y="${H - 9}" text-anchor="end" font-family="var(--af-font-mono)" font-size="10" fill="var(--af-ink-3)">历史年代演进 →</text>
              ${pathD ? `<path d="${pathD}" fill="none" stroke="url(#af-his-curve-grad)" stroke-width="2.4" stroke-linecap="round" />` : ''}
              <g>${nodesSvg}</g>
            </svg>
          </div>
        </div>
      </div>
    `;
  }

  function renderHistoryRadioBannerHtml(rState) {
    const stats = getChannelStats('history', rState?.completedIds);
    const totalCount = stats.count || MILESTONES.length;
    const isPlayingHistory =
      Boolean(rState?.isPlaying) && rState?.activeTrack?.channel === 'history';
    const metaLabel =
      stats.count > 0
        ? `已听 ${stats.listenedCount} / ${totalCount} 讲 · 共约 ${stats.totalApproxMin} 分钟`
        : `${totalCount} 座里程碑口语播客`;

    return `
      <section class="qf-his-radio-banner" aria-label="数学史脉随身听频道入口">
        <div class="qf-his-radio-left">
          <span class="qf-his-radio-icon" aria-hidden="true">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M3 18v-6a9 9 0 0 1 18 0v6"></path>
              <path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"></path>
            </svg>
          </span>
          <div style="min-width:0;">
            <h2 class="qf-his-radio-title">
              <span>🎧 经纬电台 · 一键连播 ${totalCount} 座数学史脉</span>
              <span class="af-badge af-badge-mono tabular-nums">${escapeHtml(metaLabel)}</span>
            </h2>
            <p class="qf-his-radio-sub">
              ${
                isPlayingHistory && rState?.activeTrack
                  ? `正在收听：${escapeHtml(rState.activeTrack.title)} · 切换页面绝不中断`
                  : '0 公式纯口语讲史 · 闭眼回溯三千年数学思想跃迁，支持锁屏与蓝牙耳机线控'
              }
            </p>
          </div>
        </div>
        <div class="qf-his-radio-actions">
          <button type="button" class="af-btn af-btn-primary af-btn-sm" data-history-radio-play-all>
            ${isPlayingHistory ? '⏸ 暂停史脉连播' : `▶ 一键连播 ${totalCount} 座数学史脉`}
          </button>
          <button type="button" class="af-btn af-btn-secondary af-btn-sm" data-history-radio-open>
            电台目录
          </button>
        </div>
      </section>
    `;
  }

  function renderMilestoneListenBtnHtml(milestoneId, rState) {
    const track = getRadioTrack(milestoneId);
    if (!track) return '';
    const isCurrent = rState?.activeTrackId === track.id;
    const isPlaying = isCurrent && Boolean(rState?.isPlaying);
    const isListened = Boolean(rState?.completedIds?.has(track.id));
    const cls = `qf-listen-btn${isPlaying ? ' is-playing' : ''}${isCurrent ? ' is-current' : ''}${isListened ? ' is-listened' : ''}`;
    const label = isPlaying
      ? `<span class="qf-eq" aria-hidden="true"><i></i><i></i><i></i></span><span>⏸ 正在收听</span>`
      : isCurrent
        ? `<span>▶ 继续收听（${escapeHtml(formatApproxMinutes(track.durationSec))}）</span>`
        : `<span>🎧 ${isListened ? '重听本讲' : '听本讲'}（${escapeHtml(formatApproxMinutes(track.durationSec))}）</span>`;
    return `<button type="button" class="${cls}" data-history-listen="${escapeHtml(track.id)}">${label}</button>`;
  }

  function renderMiniListenChipHtml(milestoneId, rState) {
    const track = getRadioTrack(milestoneId);
    if (!track) return '';
    const isCurrent = rState?.activeTrackId === track.id;
    const isPlaying = isCurrent && Boolean(rState?.isPlaying);
    const isListened = Boolean(rState?.completedIds?.has(track.id));
    const cls = `qf-mini-listen-btn${isPlaying ? ' is-playing' : ''}${isListened ? ' is-listened' : ''}`;
    const label = isPlaying
      ? `<span class="qf-eq" aria-hidden="true"><i></i><i></i><i></i></span><span>播</span>`
      : isListened
        ? `✓ 已听`
        : `🎧 ${escapeHtml(formatCompactMinutes(track.durationSec))}`;
    return `<button type="button" class="${cls}" data-history-listen-mini="${escapeHtml(track.id)}" title="收听本讲口语解读">${label}</button>`;
  }

  function syncHistoryRadioUi() {
    if (!ui.mounted) return;
    const rState = radioPlayer.getState();
    const bannerHost = rootEl.querySelector('#af-his-radio-banner-host');
    if (bannerHost) bannerHost.innerHTML = renderHistoryRadioBannerHtml(rState);

    rootEl.querySelectorAll('[data-history-listen]').forEach((btn) => {
      const id = btn.dataset.historyListen;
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
          ? `<span>▶ 继续收听（${escapeHtml(formatApproxMinutes(track.durationSec))}）</span>`
          : `<span>🎧 ${isListened ? '重听本讲' : '听本讲'}（${escapeHtml(formatApproxMinutes(track.durationSec))}）</span>`;
    });

    rootEl.querySelectorAll('[data-history-listen-mini]').forEach((btn) => {
      const id = btn.dataset.historyListenMini;
      const track = getRadioTrack(id);
      if (!track) return;
      const isCurrent = rState.activeTrackId === track.id;
      const isPlaying = isCurrent && Boolean(rState.isPlaying);
      const isListened = rState.completedIds.has(track.id);
      btn.classList.toggle('is-playing', isPlaying);
      btn.classList.toggle('is-listened', isListened);
      btn.innerHTML = isPlaying
        ? `<span class="qf-eq" aria-hidden="true"><i></i><i></i><i></i></span><span>播</span>`
        : isListened
          ? `✓ 已听`
          : `🎧 ${escapeHtml(formatCompactMinutes(track.durationSec))}`;
    });
  }

  function buildArchiveHtml(m) {
    if (!m) {
      return `<div class="af-empty">点击上方轨迹节点或纪元卡片，展开史实与社会滞后引爆档案。</div>`;
    }

    const rState = radioPlayer.getState();
    const era = eraMap.get(m.eraId);
    const topicChips = (m.topicIds || [])
      .map((id) => topicMap.get(id))
      .filter(Boolean)
      .map(
        (t) =>
          `<button type="button" class="af-chip" data-open-topic="${escapeHtml(t.id)}">✦ ${escapeHtml(t.code)} ${escapeHtml(t.title)}</button>`
      )
      .join('');

    const caseChips = (m.caseIds || [])
      .map((id) => caseMap.get(id))
      .filter(Boolean)
      .map(
        (c) =>
          `<button type="button" class="af-chip" data-open-case="${escapeHtml(c.id)}">💡 ${escapeHtml(c.title)}</button>`
      )
      .join('');

    const idx = MILESTONES.findIndex((item) => item.id === m.id);
    const prevM = idx > 0 ? MILESTONES[idx - 1] : null;
    const nextM = idx >= 0 && idx < MILESTONES.length - 1 ? MILESTONES[idx + 1] : null;

    return `
      <section class="af-workbench" id="af-history-archive" aria-label="史实与社会滞后引爆档案">
        <div class="af-wb-header">
          <div style="min-width:0;flex:1 1 360px;">
            <div style="display:flex;align-items:center;flex-wrap:wrap;gap:7px;">
              <span class="af-badge">
                <span class="af-dot" style="background:${escapeHtml(era?.color || '#4338CA')};"></span>
                <span>${escapeHtml(era?.name || m.eraId)} · ${escapeHtml(era?.span || '')}</span>
              </span>
              <span class="af-badge af-badge-mono af-badge-accent">${escapeHtml(m.yearLabel)}</span>
              <span class="af-badge">关键人物：${escapeHtml(Array.isArray(m.figures) ? m.figures.join('、') : m.figures)}</span>
            </div>
            <h2 class="af-wb-title">${escapeHtml(m.title)}</h2>
            <p class="af-wb-subtitle">${escapeHtml(era?.themeSummary || '')}</p>
          </div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;flex-shrink:0;">
            ${renderMilestoneListenBtnHtml(m.id, rState)}
          </div>
        </div>

        <div class="af-formula-box" aria-label="里程碑核心数学表达">
          ${renderLatex(m.formulaLatex, true)}
        </div>

        <div class="af-his-flow">
          <article class="af-his-stage">
            <span class="af-his-stage-tag">STAGE 01 · BOTTLENECK</span>
            <h4>当年历史瓶颈</h4>
            <p>${renderInlineMathText(m.bottleneck)}</p>
          </article>
          <article class="af-his-stage">
            <span class="af-his-stage-tag">STAGE 02 · BREAKTHROUGH</span>
            <h4>数学抽象破局</h4>
            <p>${renderInlineMathText(m.breakthrough)}</p>
          </article>
          <article class="af-his-stage">
            <span class="af-his-stage-tag">STAGE 03 · NEW DISCIPLINE</span>
            <h4>催生学科体系</h4>
            <p>${renderInlineMathText(m.newDiscipline)}</p>
          </article>
        </div>

        <div class="af-lag-banner">
          <div style="flex:1 1 320px;min-width:0;">
            <div style="font-size:12px;font-weight:720;color:var(--af-amber);letter-spacing:0.04em;text-transform:uppercase;margin-bottom:4px;">
              跨时代社会与科技引爆 · DELAYED IMPACT
            </div>
            <div style="font-size:14px;line-height:1.65;color:var(--af-ink);">
              ${renderInlineMathText(m.modernImpact)}
            </div>
          </div>
          <div style="text-align:right;flex-shrink:0;">
            <div class="af-lag-years">${escapeHtml(formatLagYears(m.lagYears))}</div>
            <div style="font-size:11.5px;color:var(--af-ink-2);">基础理论到工程引爆跨度</div>
          </div>
        </div>

        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px;">
          <div class="af-card" style="display:flex;flex-direction:column;gap:8px;">
            <div class="af-wb-label">关联现代知识专题</div>
            <div class="af-chip-list">${topicChips || '<span style="font-size:12.5px;color:var(--af-ink-3);">暂无直接映射专题</span>'}</div>
          </div>
          <div class="af-card" style="display:flex;flex-direction:column;gap:8px;">
            <div class="af-wb-label">关联跨学科社会案例</div>
            <div class="af-chip-list">${caseChips || '<span style="font-size:12.5px;color:var(--af-ink-3);">暂无直接映射案例</span>'}</div>
          </div>
        </div>

        <div class="af-wb-cta-bar">
          <div class="af-wb-cta-group">
            <button type="button" class="af-btn af-btn-primary" data-history-research="${escapeHtml(m.id)}">
              🔬 开启 AI 历史思想实验 →
            </button>
          </div>
          <div class="af-wb-cta-group">
            ${
              prevM
                ? `<button type="button" class="af-btn af-btn-ghost af-btn-sm" data-select-milestone="${escapeHtml(prevM.id)}">← ${escapeHtml(prevM.yearLabel)}</button>`
                : ''
            }
            ${
              nextM
                ? `<button type="button" class="af-btn af-btn-ghost af-btn-sm" data-select-milestone="${escapeHtml(nextM.id)}">${escapeHtml(nextM.yearLabel)} →</button>`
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
            <h1 class="af-page-title">数学史脉与滞后引爆图谱</h1>
            <p class="af-page-sub">回溯 ${ERAS.length} 大纪元、${MILESTONES.length} 座数学思想丰碑：看见纯粹公理突破如何在数十年乃至百年后重塑人类文明。</p>
          </div>
        </div>

        <div id="af-his-radio-banner-host"></div>

        <div class="af-pills" id="af-his-era-pills" aria-label="按六大纪元筛选"></div>
        <div id="af-his-svg-host"></div>
        <div id="af-his-archive-host"></div>
        <div>
          <div class="af-wb-label" style="margin-bottom:10px;">纪元里程碑速览</div>
          <div class="af-his-strip" id="af-his-strip-host"></div>
        </div>
      </div>
    `;

    rootEl.addEventListener('click', (e) => {
      const playAllBtn = e.target.closest('[data-history-radio-play-all]');
      if (playAllBtn) {
        radioPlayer.playChannel('history');
        return;
      }

      const openRadioBtn = e.target.closest('[data-history-radio-open]');
      if (openRadioBtn) {
        radioPlayer.openRadioDrawer('history');
        return;
      }

      const listenBtn = e.target.closest('[data-history-listen]');
      if (listenBtn) {
        radioPlayer.toggleTrack(listenBtn.dataset.historyListen, { channel: 'history' });
        return;
      }

      const miniListenBtn = e.target.closest('[data-history-listen-mini]');
      if (miniListenBtn) {
        e.stopPropagation();
        radioPlayer.toggleTrack(miniListenBtn.dataset.historyListenMini, { channel: 'history' });
        return;
      }

      const eraBtn = e.target.closest('[data-era-filter]');
      if (eraBtn) {
        ui.eraId = eraBtn.dataset.eraFilter;
        const list = getFilteredMilestones();
        if (list.length && !list.some((m) => m.id === ui.selectedId)) {
          ui.selectedId = list[0].id;
        }
        update();
        return;
      }

      const topicBtn = e.target.closest('[data-open-topic]');
      if (topicBtn) {
        nav?.openTopic?.(topicBtn.dataset.openTopic);
        return;
      }

      const caseBtn = e.target.closest('[data-open-case]');
      if (caseBtn) {
        nav?.openCase?.(caseBtn.dataset.openCase);
        return;
      }

      const resBtn = e.target.closest('[data-history-research]');
      if (resBtn) {
        const m = milestoneMap.get(resBtn.dataset.historyResearch);
        if (m) {
          const figures = Array.isArray(m.figures) ? m.figures.join('、') : m.figures;
          nav?.openInResearch?.({
            mode: 'theorem',
            topicId: m.topicIds?.[0] || '',
            title: `${m.yearLabel} · ${m.title}`,
            subtitle: `历史思想实验 · ${figures}`,
            formulaLatex: m.formulaLatex,
            prompt:
              m.researchPrompt ||
              `请还原 ${m.yearLabel}「${m.title}」的原始历史困境与数学破局思路，并探讨其如何跨越 ${m.lagYears} 年引爆现代技术。`,
            quickPrompts: [
              `如果置身 ${m.yearLabel}，在没有现代符号的前提下如何重新发现「${m.title}」？`,
              `为什么「${m.title}」的工程引爆存在如此长的历史滞后期？`,
              `这段历史突破对当代科研选题与抽象建模有何方法论启示？`,
            ],
          });
        }
        return;
      }

      const msTarget = e.target.closest('[data-select-milestone]');
      if (msTarget) {
        const mid = msTarget.dataset.selectMilestone;
        if (milestoneMap.has(mid)) {
          ui.selectedId = mid;
          update();
          const arch = rootEl.querySelector('#af-history-archive');
          if (arch && !e.target.closest('#af-history-archive')) {
            arch.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }
        }
      }
    });

    rootEl.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const msTarget = e.target.closest('[data-select-milestone]');
      if (msTarget && msTarget.tagName !== 'BUTTON') {
        e.preventDefault();
        const mid = msTarget.dataset.selectMilestone;
        if (milestoneMap.has(mid)) {
          ui.selectedId = mid;
          update();
        }
      }
    });

    radioPlayer.subscribe((_rState, reason) => {
      if (reason === 'time') return;
      syncHistoryRadioUi();
    });
  }

  function update() {
    const filtered = getFilteredMilestones();
    if (!milestoneMap.has(ui.selectedId)) {
      ui.selectedId = filtered[0]?.id || MILESTONES[0]?.id || '';
    }
    const rState = radioPlayer.getState();

    const bannerHost = rootEl.querySelector('#af-his-radio-banner-host');
    if (bannerHost) bannerHost.innerHTML = renderHistoryRadioBannerHtml(rState);

    const eraHost = rootEl.querySelector('#af-his-era-pills');
    if (eraHost) {
      eraHost.innerHTML = [
        `<button type="button" class="af-pill ${ui.eraId === 'all' ? 'active' : ''}" data-era-filter="all">全部纪元 (${MILESTONES.length})</button>`,
        ...ERAS.map((e) => {
          const count = MILESTONES.filter((m) => m.eraId === e.id).length;
          return `
            <button type="button" class="af-pill ${ui.eraId === e.id ? 'active' : ''}" data-era-filter="${escapeHtml(e.id)}">
              <span class="af-dot" style="background:${escapeHtml(e.color || '#4338CA')};"></span>
              <span>${escapeHtml(e.name)} (${count})</span>
            </button>
          `;
        }),
      ].join('');
    }

    const svgHost = rootEl.querySelector('#af-his-svg-host');
    if (svgHost) {
      const prevScrollEl = svgHost.querySelector('.af-his-scroll');
      if (prevScrollEl && !ui.hisFitMode) {
        ui.hisScrollLeft = prevScrollEl.scrollLeft;
      }
      cleanupPanBar();
      svgHost.innerHTML = buildEvolutionSvg(filtered);
      const scrollEl = svgHost.querySelector('.af-his-scroll');
      if (scrollEl) {
        ui.panBarCleanup = attachSvgPanBar(scrollEl, {
          initialScrollLeft: ui.hisScrollLeft,
          initialFit: ui.hisFitMode,
          sliderAriaLabel: '横向拖动浏览完整数学史脉轨迹图',
          onStateChange: ({ scrollLeft, isFit }) => {
            if (!isFit) ui.hisScrollLeft = scrollLeft;
            ui.hisFitMode = isFit;
          },
        });
      }
    }

    const archiveHost = rootEl.querySelector('#af-his-archive-host');
    if (archiveHost) archiveHost.innerHTML = buildArchiveHtml(milestoneMap.get(ui.selectedId));

    const stripHost = rootEl.querySelector('#af-his-strip-host');
    if (stripHost) {
      stripHost.innerHTML = filtered
        .map((m) => {
          const era = eraMap.get(m.eraId);
          const isSel = m.id === ui.selectedId;
          return `
            <article class="af-his-mini-card ${isSel ? 'selected' : ''}" data-select-milestone="${escapeHtml(m.id)}" tabindex="0">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:5px;">
                <span class="af-badge af-badge-mono" style="font-size:11px;">${escapeHtml(m.yearLabel)}</span>
                <div style="display:flex;align-items:center;gap:6px;">
                  ${renderMiniListenChipHtml(m.id, rState)}
                  <span class="af-dot" style="background:${escapeHtml(era?.color || '#4338CA')};"></span>
                </div>
              </div>
              <div style="font-size:13.5px;font-weight:720;color:var(--af-ink);line-height:1.35;">${escapeHtml(m.title)}</div>
              <div style="font-size:11.5px;color:var(--af-ink-3);margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(Array.isArray(m.figures) ? m.figures.join(' / ') : m.figures)}</div>
            </article>
          `;
        })
        .join('');
    }
  }

  function selectMilestone(milestoneId) {
    ensureShell();
    if (milestoneMap.has(milestoneId)) {
      ui.eraId = 'all';
      ui.selectedId = milestoneId;
    }
    update();
    const arch = rootEl.querySelector('#af-history-archive');
    if (arch) arch.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function render(params) {
    ensureShell();
    if (params?.eraId) ui.eraId = params.eraId;
    if (params?.milestoneId && milestoneMap.has(params.milestoneId)) {
      ui.selectedId = params.milestoneId;
    }
    update();
  }

  return { render, selectMilestone };
}

/* ==========================================================================
   2. 跨学科案例与科研启迪视图 (initCasesView)
   ========================================================================== */

export function initCasesView(rootEl, nav) {
  const domainMap = new Map(CASE_DOMAINS.map((d) => [d.id, d]));
  const caseMap = new Map(CASES.map((c) => [c.id, c]));
  const topicMap = new Map(TOPICS.map((t) => [t.id, t]));
  const pillarMap = new Map(PILLARS.map((p) => [p.id, p]));
  const milestoneMap = new Map(MILESTONES.map((m) => [m.id, m]));

  const interactiveCaseCount = CASES.filter((c) => Boolean(c.demoType)).length;

  const ui = {
    domainId: 'all',
    onlyInteractive: false,
    selectedId: CASES[0]?.id || '',
    mounted: false,
    demoCleanup: null,
  };

  function cleanupDemo() {
    if (typeof ui.demoCleanup === 'function') {
      try {
        ui.demoCleanup();
      } catch (_err) {
        // ignore cleanup errors
      }
    }
    ui.demoCleanup = null;
  }

  function getFilteredCases() {
    return CASES.filter((c) => {
      if (ui.domainId !== 'all' && c.domainId !== ui.domainId) return false;
      if (ui.onlyInteractive && !c.demoType) return false;
      return true;
    });
  }

  function buildCaseDetailHtml(item) {
    if (!item) {
      return `<div class="af-empty">请选择任意跨学科案例卡片，查看「科研启发四步拆解卡」与交互微实验。</div>`;
    }

    const domain = domainMap.get(item.domainId);
    const topicChips = (item.topicIds || [])
      .map((id) => topicMap.get(id))
      .filter(Boolean)
      .map((t) => {
        const p = pillarMap.get(t.pillarId);
        return `
          <button type="button" class="af-chip" data-open-topic="${escapeHtml(t.id)}">
            <span class="af-dot" style="background:${escapeHtml(p?.color || '#4338CA')};"></span>
            <span>${escapeHtml(t.code)} ${escapeHtml(t.title)}</span>
          </button>
        `;
      })
      .join('');

    const milestoneChips = (item.milestoneIds || [])
      .map((id) => milestoneMap.get(id))
      .filter(Boolean)
      .map(
        (m) =>
          `<button type="button" class="af-chip" data-open-milestone="${escapeHtml(m.id)}">⏳ ${escapeHtml(m.yearLabel)} · ${escapeHtml(m.title)}</button>`
      )
      .join('');

    const varsHtml = (item.variables || [])
      .map(
        (v) => `
          <span class="af-var-pill">
            <strong>${renderSymbol(v.symbol)}</strong>
            <span style="color:var(--af-ink-2);">${escapeHtml(v.meaning)}</span>
          </span>
        `
      )
      .join('');

    const transferListHtml = (item.transferExamples || [])
      .map((ex) => `<li>${renderInlineMathText(ex)}</li>`)
      .join('');

    const idx = CASES.findIndex((c) => c.id === item.id);
    const prevC = idx > 0 ? CASES[idx - 1] : null;
    const nextC = idx >= 0 && idx < CASES.length - 1 ? CASES[idx + 1] : null;

    return `
      <section class="af-workbench" id="af-case-workbench" aria-label="案例深度拆解工作台">
        <div class="af-wb-header">
          <div style="min-width:0;flex:1 1 380px;">
            <div style="display:flex;align-items:center;flex-wrap:wrap;gap:7px;">
              <span class="af-badge af-badge-accent">${escapeHtml(domain?.name || item.domainId)}</span>
              <span class="af-case-metric">⚡ ${escapeHtml(item.impactMetric)}</span>
              ${item.demoType ? `<span class="af-badge af-badge-amber">🎛 含实时交互微实验</span>` : ''}
            </div>
            <h2 class="af-wb-title">${escapeHtml(item.title)}</h2>
            <p class="af-wb-subtitle">${escapeHtml(item.subtitle)} · 核心数学链：<strong>${escapeHtml(item.mathCore)}</strong></p>
          </div>
        </div>

        <div class="af-formula-box" aria-label="案例核心数学模型">
          ${renderLatex(item.formulaLatex, true)}
        </div>

        <div>
          <div class="af-wb-label" style="margin-bottom:10px;">科研启发四步拆解卡 · FOUR-STEP RESEARCH TRANSFER</div>
          <div class="af-steps-4">
            <article class="af-step-card">
              <span class="af-step-num">STEP 01 · PAIN POINT</span>
              <h4>现实痛点与工程瓶颈</h4>
              <p>${renderInlineMathText(item.painPoint)}</p>
            </article>

            <article class="af-step-card">
              <span class="af-step-num">STEP 02 · ABSTRACTION &amp; VARIABLES</span>
              <h4>数学抽象与变量映射</h4>
              <p>${renderInlineMathText(item.mathAbstraction)}</p>
              ${varsHtml ? `<div class="af-var-grid">${varsHtml}</div>` : ''}
            </article>

            <article class="af-step-card">
              <span class="af-step-num">STEP 03 · BREAKTHROUGH LEVER</span>
              <h4>数学突破杠杆</h4>
              <p>${renderInlineMathText(item.breakthroughLever)}</p>
            </article>

            <article class="af-step-card is-transfer">
              <span class="af-step-num">STEP 04 · RESEARCH TRANSFER</span>
              <h4>科研迁移心法与跨界示例</h4>
              <p style="color:var(--af-ink);font-weight:560;">${renderInlineMathText(item.researchTransferKey)}</p>
              ${transferListHtml ? `<ul class="af-transfer-list">${transferListHtml}</ul>` : ''}
            </article>
          </div>
        </div>

        ${
          item.demoType
            ? `
              <div class="af-case-demo-wrap">
                <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:12px;">
                  <div style="font-size:13.5px;font-weight:730;color:var(--af-ink);">
                    ${escapeHtml(getLabMeta(item.demoType)?.title || '实时可拖拽数学仿真实验')}
                  </div>
                  <span class="af-badge af-badge-mono">LIVE CANVAS</span>
                </div>
                <div id="af-case-demo-mount"></div>
              </div>
            `
            : ''
        }

        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px;">
          <div class="af-card" style="display:flex;flex-direction:column;gap:8px;">
            <div class="af-wb-label">底层数学专题</div>
            <div class="af-chip-list">${topicChips || '<span style="font-size:12.5px;color:var(--af-ink-3);">—</span>'}</div>
          </div>
          <div class="af-card" style="display:flex;flex-direction:column;gap:8px;">
            <div class="af-wb-label">历史思想源流</div>
            <div class="af-chip-list">${milestoneChips || '<span style="font-size:12.5px;color:var(--af-ink-3);">—</span>'}</div>
          </div>
        </div>

        <div class="af-wb-cta-bar">
          <div class="af-wb-cta-group">
            <button type="button" class="af-btn af-btn-primary" data-case-research="${escapeHtml(item.id)}">
              🔬 让 AI 迁移此方法到我的课题 →
            </button>
          </div>
          <div class="af-wb-cta-group">
            ${
              prevC
                ? `<button type="button" class="af-btn af-btn-ghost af-btn-sm" data-select-case="${escapeHtml(prevC.id)}">← 上一案例</button>`
                : ''
            }
            ${
              nextC
                ? `<button type="button" class="af-btn af-btn-ghost af-btn-sm" data-select-case="${escapeHtml(nextC.id)}">下一案例 →</button>`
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
            <h1 class="af-page-title">跨学科社会进步与科研启迪</h1>
            <p class="af-page-sub">拆解 ${CASES.length} 项改变现代社会的数学工程突破，提炼可复用的「四步科研迁移范式」并内置 ${interactiveCaseCount} 个实时可拖拽仿真实验。</p>
          </div>
          <button type="button" id="af-case-demo-only" class="af-pill">🎛 仅看含交互仿真 (${interactiveCaseCount})</button>
        </div>

        <div class="af-pills" id="af-case-domain-pills" aria-label="按五大领域筛选"></div>
        <div id="af-case-detail-host"></div>
        <div>
          <div class="af-wb-label" style="margin-bottom:10px;">${CASES.length} 大跨学科案例矩阵 · 点击展开四步科研拆解卡</div>
          <div class="af-case-grid" id="af-case-grid-host"></div>
        </div>
      </div>
    `;

    rootEl.addEventListener('click', (e) => {
      const demoToggle = e.target.closest('#af-case-demo-only');
      if (demoToggle) {
        ui.onlyInteractive = !ui.onlyInteractive;
        const list = getFilteredCases();
        if (list.length && !list.some((c) => c.id === ui.selectedId)) {
          ui.selectedId = list[0].id;
        }
        update();
        return;
      }

      const domBtn = e.target.closest('[data-domain-filter]');
      if (domBtn) {
        ui.domainId = domBtn.dataset.domainFilter;
        const list = getFilteredCases();
        if (list.length && !list.some((c) => c.id === ui.selectedId)) {
          ui.selectedId = list[0].id;
        }
        update();
        return;
      }

      const topicBtn = e.target.closest('[data-open-topic]');
      if (topicBtn) {
        nav?.openTopic?.(topicBtn.dataset.openTopic);
        return;
      }

      const msBtn = e.target.closest('[data-open-milestone]');
      if (msBtn) {
        nav?.openMilestone?.(msBtn.dataset.openMilestone);
        return;
      }

      const resBtn = e.target.closest('[data-case-research]');
      if (resBtn) {
        const c = caseMap.get(resBtn.dataset.caseResearch);
        if (c) {
          const dom = domainMap.get(c.domainId);
          nav?.openInResearch?.({
            mode: 'transfer',
            topicId: c.topicIds?.[0] || '',
            title: c.title,
            subtitle: `${dom?.name || ''} · ${c.mathCore}`,
            formulaLatex: c.formulaLatex,
            prompt:
              c.researchPrompt ||
              `请围绕「${c.title}」中使用的 ${c.mathCore} 数学抽象与迁移心法，帮我设计一个将其迁移到我的科研课题中的建模方案。`,
            quickPrompts: [
              `请把「${c.title}」的数学抽象变量映射表，改写成适用于我当前研究问题的模板`,
              `该方法在迁移到新领域时，最容易失效的数学假设与边界条件是什么？`,
              `请给出一个可立即验证的最小仿真实验（含目标函数与评价指标）`,
            ],
          });
        }
        return;
      }

      const cardTarget = e.target.closest('[data-select-case]');
      if (cardTarget) {
        const cid = cardTarget.dataset.selectCase;
        if (caseMap.has(cid)) {
          ui.selectedId = cid;
          update();
          const wb = rootEl.querySelector('#af-case-workbench');
          if (wb && !e.target.closest('#af-case-workbench')) {
            wb.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }
        }
      }
    });

    rootEl.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const cardTarget = e.target.closest('[data-select-case]');
      if (cardTarget && cardTarget.tagName !== 'BUTTON') {
        e.preventDefault();
        const cid = cardTarget.dataset.selectCase;
        if (caseMap.has(cid)) {
          ui.selectedId = cid;
          update();
        }
      }
    });
  }

  function update() {
    cleanupDemo();
    const filtered = getFilteredCases();
    if (!caseMap.has(ui.selectedId)) {
      ui.selectedId = filtered[0]?.id || CASES[0]?.id || '';
    }

    const demoToggle = rootEl.querySelector('#af-case-demo-only');
    if (demoToggle) {
      demoToggle.classList.toggle('active', ui.onlyInteractive);
    }

    const domHost = rootEl.querySelector('#af-case-domain-pills');
    if (domHost) {
      domHost.innerHTML = [
        `<button type="button" class="af-pill ${ui.domainId === 'all' ? 'active' : ''}" data-domain-filter="all">全部领域 (${CASES.length})</button>`,
        ...CASE_DOMAINS.map((d) => {
          const count = CASES.filter((c) => c.domainId === d.id).length;
          return `<button type="button" class="af-pill ${ui.domainId === d.id ? 'active' : ''}" data-domain-filter="${escapeHtml(d.id)}">${escapeHtml(d.name)} (${count})</button>`;
        }),
      ].join('');
    }

    const activeCase = caseMap.get(ui.selectedId);
    const detailHost = rootEl.querySelector('#af-case-detail-host');
    if (detailHost) {
      detailHost.innerHTML = buildCaseDetailHtml(activeCase);
      if (activeCase?.demoType) {
        const mountEl = detailHost.querySelector('#af-case-demo-mount');
        if (mountEl) {
          try {
            const dispose = mountCaseDemo(mountEl, activeCase.demoType);
            if (typeof dispose === 'function') ui.demoCleanup = dispose;
          } catch (err) {
            mountEl.innerHTML = `<div class="af-empty">交互微实验加载失败：${escapeHtml(err?.message || '未知错误')}</div>`;
          }
        }
      }
    }

    const gridHost = rootEl.querySelector('#af-case-grid-host');
    if (gridHost) {
      if (!filtered.length) {
        gridHost.innerHTML = `<div class="af-empty">当前筛选条件下暂无案例。</div>`;
      } else {
        gridHost.innerHTML = filtered
          .map((c) => {
            const dom = domainMap.get(c.domainId);
            const isSel = c.id === ui.selectedId;
            return `
              <article class="af-case-card ${isSel ? 'selected' : ''}" data-select-case="${escapeHtml(c.id)}" tabindex="0">
                <div style="display:flex;flex-direction:column;gap:8px;">
                  <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px;">
                    <span class="af-badge">${escapeHtml(dom?.name || c.domainId)}</span>
                    ${c.demoType ? `<span class="af-badge af-badge-amber">🎛 交互实验</span>` : ''}
                  </div>
                  <h3 class="af-topic-title">${escapeHtml(c.title)}</h3>
                  <p class="af-topic-tagline">${escapeHtml(c.subtitle)}</p>
                  <div class="af-case-metric" style="align-self:flex-start;">⚡ ${escapeHtml(c.impactMetric)}</div>
                </div>
                <div style="display:flex;flex-direction:column;gap:8px;">
                  <div class="af-topic-formula-mini">${renderLatex(c.formulaLatex, false)}</div>
                  <div style="display:flex;align-items:center;justify-content:space-between;font-size:11.5px;color:var(--af-ink-3);">
                    <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(c.mathCore)}</span>
                    <span style="flex-shrink:0;">四步拆解 →</span>
                  </div>
                </div>
              </article>
            `;
          })
          .join('');
      }
    }
  }

  function selectCase(caseId) {
    ensureShell();
    if (caseMap.has(caseId)) {
      ui.domainId = 'all';
      ui.onlyInteractive = false;
      ui.selectedId = caseId;
    }
    update();
    const wb = rootEl.querySelector('#af-case-workbench');
    if (wb) wb.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function render(params) {
    ensureShell();
    if (params?.domainId) ui.domainId = params.domainId;
    if (params?.caseId && caseMap.has(params.caseId)) {
      ui.selectedId = params.caseId;
    }
    update();
  }

  return { render, selectCase };
}
