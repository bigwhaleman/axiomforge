/* ==========================================================================
   AxiomForge · Shared SVG Horizontal Pan Bar + Fit-to-View Controller
   - Explicit draggable range slider (always visible on WeChat/iOS/Android/Desktop)
   - Left/right nudge buttons (38% viewport width smooth scroll)
   - Fit-to-view / Expand toggle (.is-fit)
   - Edge scroll fade hints (.has-scroll-left / .has-scroll-right on .af-pan-shell)
   - Auto-hide on wide screens when maxScroll <= 4 and not in fit mode
   - Mouse drag-to-pan (>6px threshold so node clicks stay intact)
   ========================================================================== */

export function attachSvgPanBar(scrollEl, opts = {}) {
  if (!scrollEl || !(scrollEl instanceof HTMLElement)) {
    return () => {};
  }

  const {
    initialScrollLeft = 0,
    initialFit = false,
    onStateChange = null,
    sliderAriaLabel = '横向拖动浏览完整星图',
    fitLabel = '全景适应',
    expandLabel = '清晰展开',
  } = opts;

  const shellEl = scrollEl.closest('.af-pan-shell') || scrollEl.parentElement;

  // Remove any stale pan bar immediately following shellEl
  if (shellEl && shellEl.nextElementSibling?.classList.contains('af-pan-bar')) {
    shellEl.nextElementSibling.remove();
  }

  const barEl = document.createElement('div');
  barEl.className = 'af-pan-bar';
  barEl.setAttribute('role', 'region');
  barEl.setAttribute('aria-label', '星图横向浏览控制条');
  barEl.innerHTML = `
    <button type="button" class="af-pan-btn af-pan-prev" aria-label="向左平移" title="向左平移">‹</button>
    <input type="range" class="af-pan-slider" min="0" max="1000" value="0" step="1" aria-label="${escapeAttr(sliderAriaLabel)}" />
    <button type="button" class="af-pan-btn af-pan-next" aria-label="向右平移" title="向右平移">›</button>
    <span class="af-pan-pct tabular-nums" aria-hidden="true">0%</span>
    <button type="button" class="af-pan-fit-btn" aria-pressed="false">${escapeHtml(fitLabel)}</button>
  `;

  if (shellEl) {
    shellEl.insertAdjacentElement('afterend', barEl);
  } else {
    scrollEl.insertAdjacentElement('afterend', barEl);
  }

  const prevBtn = barEl.querySelector('.af-pan-prev');
  const nextBtn = barEl.querySelector('.af-pan-next');
  const sliderEl = barEl.querySelector('.af-pan-slider');
  const pctEl = barEl.querySelector('.af-pan-pct');
  const fitBtn = barEl.querySelector('.af-pan-fit-btn');

  let isFit = Boolean(initialFit);
  let savedScrollLeft = Math.max(0, Number(initialScrollLeft) || 0);
  let rafId = 0;
  let restoreRafId = 0;
  let isSliderDragging = false;
  let destroyed = false;

  function getMaxScroll() {
    return Math.max(0, scrollEl.scrollWidth - scrollEl.clientWidth);
  }

  function emitState() {
    if (typeof onStateChange !== 'function') return;
    const currentScroll = isFit ? savedScrollLeft : scrollEl.scrollLeft;
    onStateChange({ scrollLeft: currentScroll, isFit });
  }

  function syncUi() {
    if (destroyed) return;
    const maxScroll = getMaxScroll();
    const hasOverflow = maxScroll > 4;

    scrollEl.classList.toggle('is-fit', isFit);
    scrollEl.classList.toggle('is-pannable', !isFit && hasOverflow);

    if (!hasOverflow && !isFit) {
      barEl.hidden = true;
      if (shellEl) {
        shellEl.classList.remove('has-scroll-left', 'has-scroll-right');
      }
      return;
    }

    barEl.hidden = false;

    fitBtn.setAttribute('aria-pressed', isFit ? 'true' : 'false');
    fitBtn.classList.toggle('is-active', isFit);
    fitBtn.textContent = isFit ? expandLabel : fitLabel;

    if (isFit || !hasOverflow) {
      sliderEl.disabled = true;
      sliderEl.value = '0';
      prevBtn.disabled = true;
      nextBtn.disabled = true;
      pctEl.textContent = isFit ? '全景' : '0%';
      if (shellEl) {
        shellEl.classList.remove('has-scroll-left', 'has-scroll-right');
      }
      return;
    }

    sliderEl.disabled = false;
    const left = Math.max(0, Math.min(maxScroll, scrollEl.scrollLeft));
    const ratio = maxScroll > 0 ? left / maxScroll : 0;

    if (!isSliderDragging) {
      sliderEl.value = String(Math.round(ratio * 1000));
    }
    pctEl.textContent = `${Math.round(ratio * 100)}%`;

    prevBtn.disabled = left <= 1;
    nextBtn.disabled = left >= maxScroll - 1;

    if (shellEl) {
      shellEl.classList.toggle('has-scroll-left', left > 4);
      shellEl.classList.toggle('has-scroll-right', left < maxScroll - 4);
    }
  }

  function scheduleSync() {
    if (destroyed || rafId) return;
    rafId = window.requestAnimationFrame(() => {
      rafId = 0;
      syncUi();
    });
  }

  function handleScroll() {
    if (destroyed) return;
    if (!isFit) {
      savedScrollLeft = scrollEl.scrollLeft;
      emitState();
    }
    scheduleSync();
  }

  function handleSliderInput() {
    if (destroyed || isFit) return;
    const maxScroll = getMaxScroll();
    if (maxScroll <= 0) return;
    const ratio = Math.max(0, Math.min(1, Number(sliderEl.value) / 1000));
    const targetLeft = ratio * maxScroll;
    scrollEl.scrollLeft = targetLeft;
    savedScrollLeft = targetLeft;
    pctEl.textContent = `${Math.round(ratio * 100)}%`;
    prevBtn.disabled = targetLeft <= 1;
    nextBtn.disabled = targetLeft >= maxScroll - 1;
    if (shellEl) {
      shellEl.classList.toggle('has-scroll-left', targetLeft > 4);
      shellEl.classList.toggle('has-scroll-right', targetLeft < maxScroll - 4);
    }
    emitState();
  }

  function handleSliderPointerDown() {
    isSliderDragging = true;
  }

  function handleSliderPointerUp() {
    isSliderDragging = false;
    scheduleSync();
  }

  function nudge(direction) {
    if (destroyed || isFit) return;
    const step = Math.max(80, Math.round(scrollEl.clientWidth * 0.38));
    const maxScroll = getMaxScroll();
    const target = Math.max(0, Math.min(maxScroll, scrollEl.scrollLeft + direction * step));
    scrollEl.scrollTo({ left: target, behavior: 'smooth' });
  }

  function handlePrevClick() {
    nudge(-1);
  }

  function handleNextClick() {
    nudge(1);
  }

  function handleFitClick() {
    if (destroyed) return;
    if (!isFit) {
      savedScrollLeft = scrollEl.scrollLeft;
      isFit = true;
      scrollEl.classList.add('is-fit');
      syncUi();
      emitState();
    } else {
      isFit = false;
      scrollEl.classList.remove('is-fit');
      const restore = () => {
        if (destroyed || isFit) return;
        const maxScroll = getMaxScroll();
        const clamped = Math.max(0, Math.min(maxScroll, savedScrollLeft));
        scrollEl.scrollLeft = clamped;
        savedScrollLeft = clamped;
        syncUi();
        emitState();
      };
      restore();
      restoreRafId = window.requestAnimationFrame(restore);
    }
  }

  // Mouse drag-to-pan (>6px threshold so node clicks stay intact)
  let dragActive = false;
  let dragMoved = false;
  let dragStartX = 0;
  let dragStartScroll = 0;
  let suppressNextClick = false;

  function handleMouseDown(e) {
    if (destroyed || isFit || e.button !== 0) return;
    if (getMaxScroll() <= 4) return;
    dragActive = true;
    dragMoved = false;
    dragStartX = e.clientX;
    dragStartScroll = scrollEl.scrollLeft;
  }

  function handleMouseMove(e) {
    if (!dragActive || destroyed) return;
    const dx = e.clientX - dragStartX;
    if (!dragMoved && Math.abs(dx) > 6) {
      dragMoved = true;
      scrollEl.classList.add('is-dragging');
    }
    if (dragMoved) {
      e.preventDefault();
      scrollEl.scrollLeft = dragStartScroll - dx;
    }
  }

  function handleMouseUp() {
    if (!dragActive) return;
    dragActive = false;
    scrollEl.classList.remove('is-dragging');
    if (dragMoved) {
      suppressNextClick = true;
      window.setTimeout(() => {
        suppressNextClick = false;
      }, 80);
    }
    dragMoved = false;
  }

  function handleClickCapture(e) {
    if (suppressNextClick) {
      e.preventDefault();
      e.stopPropagation();
      suppressNextClick = false;
    }
  }

  // Bind listeners
  scrollEl.addEventListener('scroll', handleScroll, { passive: true });
  scrollEl.addEventListener('mousedown', handleMouseDown);
  scrollEl.addEventListener('click', handleClickCapture, true);
  window.addEventListener('mousemove', handleMouseMove);
  window.addEventListener('mouseup', handleMouseUp);
  window.addEventListener('resize', scheduleSync, { passive: true });

  sliderEl.addEventListener('input', handleSliderInput);
  sliderEl.addEventListener('change', handleSliderInput);
  sliderEl.addEventListener('pointerdown', handleSliderPointerDown);
  sliderEl.addEventListener('pointerup', handleSliderPointerUp);
  sliderEl.addEventListener('pointercancel', handleSliderPointerUp);
  prevBtn.addEventListener('click', handlePrevClick);
  nextBtn.addEventListener('click', handleNextClick);
  fitBtn.addEventListener('click', handleFitClick);

  let resizeObserver = null;
  if (typeof window.ResizeObserver === 'function') {
    resizeObserver = new window.ResizeObserver(() => {
      scheduleSync();
    });
    resizeObserver.observe(scrollEl);
    const svgEl = scrollEl.querySelector('svg');
    if (svgEl) resizeObserver.observe(svgEl);
  }

  // Apply initial state immediately and confirm on next animation frame
  if (isFit) {
    scrollEl.classList.add('is-fit');
  } else if (savedScrollLeft > 0) {
    const maxScroll = getMaxScroll();
    scrollEl.scrollLeft = Math.max(0, Math.min(maxScroll, savedScrollLeft));
  }
  syncUi();

  restoreRafId = window.requestAnimationFrame(() => {
    restoreRafId = 0;
    if (destroyed) return;
    if (!isFit && savedScrollLeft > 0) {
      const maxScroll = getMaxScroll();
      scrollEl.scrollLeft = Math.max(0, Math.min(maxScroll, savedScrollLeft));
    }
    syncUi();
  });

  return function cleanup() {
    destroyed = true;
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    if (restoreRafId) {
      window.cancelAnimationFrame(restoreRafId);
      restoreRafId = 0;
    }
    if (resizeObserver) {
      try {
        resizeObserver.disconnect();
      } catch (_err) {
        // ignore
      }
      resizeObserver = null;
    }
    scrollEl.removeEventListener('scroll', handleScroll);
    scrollEl.removeEventListener('mousedown', handleMouseDown);
    scrollEl.removeEventListener('click', handleClickCapture, true);
    window.removeEventListener('mousemove', handleMouseMove);
    window.removeEventListener('mouseup', handleMouseUp);
    window.removeEventListener('resize', scheduleSync);

    sliderEl.removeEventListener('input', handleSliderInput);
    sliderEl.removeEventListener('change', handleSliderInput);
    sliderEl.removeEventListener('pointerdown', handleSliderPointerDown);
    sliderEl.removeEventListener('pointerup', handleSliderPointerUp);
    sliderEl.removeEventListener('pointercancel', handleSliderPointerUp);
    prevBtn.removeEventListener('click', handlePrevClick);
    nextBtn.removeEventListener('click', handleNextClick);
    fitBtn.removeEventListener('click', handleFitClick);

    scrollEl.classList.remove('is-dragging', 'is-pannable');
    if (shellEl) {
      shellEl.classList.remove('has-scroll-left', 'has-scroll-right');
    }
    barEl.remove();
  };
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeAttr(str) {
  return escapeHtml(str).replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
