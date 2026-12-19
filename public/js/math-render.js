// 数理经纬 · AxiomForge — XSS-Safe KaTeX & Streaming Markdown-Math Renderer

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getKatex() {
  if (typeof window !== 'undefined' && window.katex && typeof window.katex.renderToString === 'function') {
    return window.katex;
  }
  if (typeof globalThis !== 'undefined' && globalThis.katex && typeof globalThis.katex.renderToString === 'function') {
    return globalThis.katex;
  }
  return null;
}

/**
 * Safely renders a LaTeX expression string into HTML via offline window.katex.
 * Gracefully degrades to HTML-escaped fallback on malformed or partial formulas.
 */
export function renderLatex(tex, displayMode = false) {
  const cleaned = String(tex ?? '').trim();
  if (!cleaned) return '';

  const katex = getKatex();
  if (!katex) {
    const tag = displayMode ? 'div' : 'span';
    const cls = displayMode ? 'math-fallback math-fallback-block' : 'math-fallback';
    return `<${tag} class="${cls}">${escapeHtml(cleaned)}</${tag}>`;
  }

  try {
    return katex.renderToString(cleaned, {
      displayMode: Boolean(displayMode),
      throwOnError: false,
      strict: 'ignore',
      trust: false,
      output: 'htmlAndMathml',
    });
  } catch {
    const tag = displayMode ? 'div' : 'span';
    const cls = displayMode ? 'math-fallback math-fallback-block' : 'math-fallback';
    return `<${tag} class="${cls}">${escapeHtml(cleaned)}</${tag}>`;
  }
}

/**
 * Scans a string and replaces math segments ($$...$$, \[...\], $...$, \(...\))
 * with placeholder tokens, keeping unclosed / streaming delimiters safe.
 */
function extractMathTokens(input, createToken) {
  const src = String(input ?? '');
  let out = '';
  let i = 0;
  const n = src.length;

  const findUnescaped = (needle, startIdx, allowParagraphBreak) => {
    let pos = startIdx;
    while (pos < n) {
      if (src[pos] === '\\') {
        pos += 2;
        continue;
      }
      if (!allowParagraphBreak && src[pos] === '\n' && src[pos + 1] === '\n') {
        return -1;
      }
      if (src.startsWith(needle, pos)) {
        return pos;
      }
      pos += 1;
    }
    return -1;
  };

  while (i < n) {
    const ch = src[i];

    // Preserve escaped dollar sign \$ as literal token
    if (ch === '\\' && src[i + 1] === '$') {
      out += createToken('$', false);
      i += 2;
      continue;
    }

    // Block display math: \[ ... \]
    if (ch === '\\' && src[i + 1] === '[') {
      const end = src.indexOf('\\]', i + 2);
      if (end !== -1) {
        const inner = src.slice(i + 2, end).trim();
        if (inner) {
          out += createToken(`<div class="math-block">${renderLatex(inner, true)}</div>`, true);
        }
        i = end + 2;
        continue;
      }
      // Streaming unclosed \[ ...
      const rest = src.slice(i + 2);
      out += createToken(`<div class="math-streaming">\\[${escapeHtml(rest)}</div>`, true);
      break;
    }

    // Inline math: \( ... \)
    if (ch === '\\' && src[i + 1] === '(') {
      const end = src.indexOf('\\)', i + 2);
      if (end !== -1) {
        const inner = src.slice(i + 2, end).trim();
        if (inner) {
          out += createToken(`<span class="math-inline">${renderLatex(inner, false)}</span>`, false);
        }
        i = end + 2;
        continue;
      }
      // Streaming unclosed \( ...
      out += src[i];
      i += 1;
      continue;
    }

    // Block display math: $$ ... $$
    if (ch === '$' && src[i + 1] === '$') {
      const end = findUnescaped('$$', i + 2, true);
      if (end !== -1) {
        const inner = src.slice(i + 2, end).trim();
        if (inner) {
          out += createToken(`<div class="math-block">${renderLatex(inner, true)}</div>`, true);
        }
        i = end + 2;
        continue;
      }
      // Streaming unclosed $$ ...
      const rest = src.slice(i + 2);
      out += createToken(`<div class="math-streaming">$$${escapeHtml(rest)}</div>`, true);
      break;
    }

    // Inline math: $ ... $
    if (ch === '$' && src[i + 1] !== '$') {
      const nextCh = src[i + 1];
      // Avoid accidental currency match like "$ 50" with immediate space+digit unless properly closed
      if (nextCh && nextCh !== '\n') {
        const end = findUnescaped('$', i + 1, false);
        if (end !== -1 && end > i + 1) {
          const rawInner = src.slice(i + 1, end);
          const trimmed = rawInner.trim();
          // Reject pure numeric currency like "$100 to $200" where inner begins with space or ends with space & starts with digit
          const looksLikeCurrencyGap = /^\d[\d,.]*\s+[\u4e00-\u9fa5a-zA-Z]/.test(rawInner);
          if (trimmed && !looksLikeCurrencyGap) {
            out += createToken(`<span class="math-inline">${renderLatex(trimmed, false)}</span>`, false);
            i = end + 1;
            continue;
          }
        }
      }
    }

    out += ch;
    i += 1;
  }

  return out;
}

/**
 * Renders plain text containing inline ($...$, \(...\)) and display ($$...$$, \[...\])
 * LaTeX expressions into XSS-safe HTML.
 */
export function renderInlineMathText(text) {
  if (text === null || text === undefined) return '';
  const raw = String(text);
  if (!raw) return '';

  const tokens = [];
  const createToken = (html) => {
    const idx = tokens.length;
    tokens.push(html);
    return `\uE000MATH${idx}\uE001`;
  };

  const withTokens = extractMathTokens(raw, createToken);
  const escaped = escapeHtml(withTokens).replace(/\r?\n/g, '<br>');

  return escaped.replace(/\uE000MATH(\d+)\uE001/g, (_, idxStr) => tokens[Number(idxStr)] ?? '');
}

function formatInlineMarkdown(escapedLine) {
  let s = escapedLine;

  // Safe links: [label](https://...) or [label](http://...)
  s = s.replace(
    /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
    '<a class="md-link" href="$2" target="_blank" rel="noopener noreferrer">$1</a>'
  );

  // Bold + Italic ***text***
  s = s.replace(/\*\*\*([^*\n]+?)\*\*\*/g, '<strong><em>$1</em></strong>');
  // Bold **text** or __text__
  s = s.replace(/\*\*([^*\n]+?)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/__([^_\n]+?)__/g, '<strong>$1</strong>');
  // Strikethrough ~~text~~
  s = s.replace(/~~([^~\n]+?)~~/g, '<del>$1</del>');
  // Italic *text*
  s = s.replace(/(^|[^*])\*([^*\n]+?)\*(?!\*)/g, '$1<em>$2</em>');

  return s;
}

function isTableSeparatorLine(line) {
  const trimmed = line.trim();
  if (!trimmed.includes('|')) return false;
  const cells = trimmed
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim());
  return cells.length >= 2 && cells.every((c) => /^:?-{2,}:?$/.test(c));
}

function splitTableRow(line) {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim());
}

/**
 * XSS-safe Markdown + KaTeX renderer tuned for streaming LLM output.
 * Protects fenced code blocks, inline code, and LaTeX math before HTML escaping
 * and block/inline Markdown parsing.
 */
export function renderMarkdownMath(md) {
  if (md === null || md === undefined) return '';
  let src = String(md).replace(/\r\n?/g, '\n');
  if (!src.trim()) return '';

  const tokens = [];
  const createToken = (html, isBlock = false) => {
    const idx = tokens.length;
    tokens.push({ html, isBlock });
    return isBlock ? `\n\uE000BLK${idx}\uE001\n` : `\uE000INL${idx}\uE001`;
  };

  // 1. Extract fenced code blocks ```lang ... ``` (handles unclosed block while streaming)
  src = src.replace(/```([a-zA-Z0-9_+-]*)\n([\s\S]*?)```/g, (_, lang, code) => {
    const safeLang = escapeHtml(lang || '');
    const langAttr = safeLang ? ` class="language-${safeLang}"` : '';
    const langBadge = safeLang ? `<div class="md-code-lang">${safeLang}</div>` : '';
    const html = `<div class="md-code-wrap">${langBadge}<pre class="md-code-block"><code${langAttr}>${escapeHtml(code.replace(/\n$/, ''))}</code></pre></div>`;
    return createToken(html, true);
  });

  // Unclosed trailing fenced code block during streaming
  const unclosedFenceIdx = src.indexOf('```');
  if (unclosedFenceIdx !== -1) {
    const before = src.slice(0, unclosedFenceIdx);
    const tail = src.slice(unclosedFenceIdx + 3);
    const nlIdx = tail.indexOf('\n');
    const lang = nlIdx !== -1 ? tail.slice(0, nlIdx).trim() : '';
    const code = nlIdx !== -1 ? tail.slice(nlIdx + 1) : '';
    const safeLang = escapeHtml(lang);
    const langBadge = safeLang ? `<div class="md-code-lang">${safeLang}</div>` : '';
    const html = `<div class="md-code-wrap">${langBadge}<pre class="md-code-block"><code>${escapeHtml(code)}</code></pre></div>`;
    src = `${before}${createToken(html, true)}`;
  }

  // 2. Extract inline code `...` (single line)
  src = src.replace(/`([^`\n]+?)`/g, (_, code) => {
    return createToken(`<code class="md-inline-code">${escapeHtml(code)}</code>`, false);
  });

  // 3. Extract display & inline math tokens
  src = extractMathTokens(src, createToken);

  // 4. Escape all remaining raw HTML to guarantee zero XSS
  const escaped = escapeHtml(src);

  // 5. Block-level Markdown parser
  const lines = escaped.split('\n');
  const htmlParts = [];
  let i = 0;

  const isBlockBoundary = (line, nextLine) => {
    const t = line.trim();
    if (!t) return true;
    if (/^\uE000BLK\d+\uE001$/.test(t)) return true;
    if (/^#{1,6}\s+/.test(t)) return true;
    if (/^(?:---+|\*\*\*+|___+)$/.test(t)) return true;
    if (/^&gt;\s?/.test(t)) return true;
    if (/^[-*+]\s+/.test(t)) return true;
    if (/^\d+[.)]\s+/.test(t)) return true;
    if (t.includes('|') && nextLine !== undefined && isTableSeparatorLine(nextLine)) return true;
    return false;
  };

  while (i < lines.length) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Standalone block token (code block / display math)
    if (/^\uE000BLK\d+\uE001$/.test(trimmed)) {
      htmlParts.push(trimmed);
      i += 1;
      continue;
    }

    // Horizontal rule
    if (/^(?:---+|\*\*\*+|___+)$/.test(trimmed)) {
      htmlParts.push('<hr class="md-hr">');
      i += 1;
      continue;
    }

    // Headings # .. ######
    const headingMatch = trimmed.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      htmlParts.push(
        `<h${level} class="md-h md-h${level}">${formatInlineMarkdown(headingMatch[2])}</h${level}>`
      );
      i += 1;
      continue;
    }

    // Blockquote (> escaped as &gt;)
    if (/^&gt;\s?/.test(trimmed)) {
      const quoteLines = [];
      while (i < lines.length && /^&gt;\s?/.test(lines[i].trim())) {
        quoteLines.push(lines[i].trim().replace(/^&gt;\s?/, ''));
        i += 1;
      }
      htmlParts.push(
        `<blockquote class="md-quote">${quoteLines.map(formatInlineMarkdown).join('<br>')}</blockquote>`
      );
      continue;
    }

    // Markdown Table
    if (trimmed.includes('|') && i + 1 < lines.length && isTableSeparatorLine(lines[i + 1])) {
      const headers = splitTableRow(trimmed);
      const alignments = splitTableRow(lines[i + 1]).map((cell) => {
        if (cell.startsWith(':') && cell.endsWith(':')) return 'center';
        if (cell.endsWith(':')) return 'right';
        return 'left';
      });
      i += 2;
      const bodyRows = [];
      while (i < lines.length) {
        const rowTrim = lines[i].trim();
        if (!rowTrim || !rowTrim.includes('|')) break;
        bodyRows.push(splitTableRow(rowTrim));
        i += 1;
      }
      const thead = `<thead><tr>${headers
        .map((h, idx) => `<th style="text-align:${alignments[idx] || 'left'}">${formatInlineMarkdown(h)}</th>`)
        .join('')}</tr></thead>`;
      const tbody = `<tbody>${bodyRows
        .map(
          (row) =>
            `<tr>${headers
              .map(
                (_, idx) =>
                  `<td style="text-align:${alignments[idx] || 'left'}">${formatInlineMarkdown(row[idx] ?? '')}</td>`
              )
              .join('')}</tr>`
        )
        .join('')}</tbody>`;
      htmlParts.push(`<div class="md-table-wrap"><table class="md-table">${thead}${tbody}</table></div>`);
      continue;
    }

    // Unordered list
    if (/^[-*+]\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*+]\s+/, ''));
        i += 1;
      }
      htmlParts.push(
        `<ul class="md-list md-ul">${items.map((item) => `<li>${formatInlineMarkdown(item)}</li>`).join('')}</ul>`
      );
      continue;
    }

    // Ordered list
    if (/^\d+[.)]\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^\d+[.)]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+[.)]\s+/, ''));
        i += 1;
      }
      htmlParts.push(
        `<ol class="md-list md-ol">${items.map((item) => `<li>${formatInlineMarkdown(item)}</li>`).join('')}</ol>`
      );
      continue;
    }

    // Regular paragraph
    const paraLines = [];
    while (i < lines.length && !isBlockBoundary(lines[i], lines[i + 1])) {
      paraLines.push(lines[i]);
      i += 1;
    }
    if (paraLines.length > 0) {
      htmlParts.push(
        `<p class="md-p">${paraLines.map((l) => formatInlineMarkdown(l)).join('<br>')}</p>`
      );
    } else {
      i += 1;
    }
  }

  // 6. Restore protected tokens
  const joined = htmlParts.join('\n');
  return joined.replace(/\uE000(?:BLK|INL)(\d+)\uE001/g, (_, idxStr) => tokens[Number(idxStr)]?.html ?? '');
}

/**
 * Hydrates all `[data-latex]` elements inside `rootEl` (and `rootEl` itself if matching).
 */
export function hydrateMath(rootEl) {
  const root = rootEl || (typeof document !== 'undefined' ? document : null);
  if (!root) return;

  const targets = [];
  if (typeof root.matches === 'function' && root.matches('[data-latex]')) {
    targets.push(root);
  }
  if (typeof root.querySelectorAll === 'function') {
    root.querySelectorAll('[data-latex]').forEach((el) => targets.push(el));
  }

  for (const el of targets) {
    const tex = el.getAttribute('data-latex') || '';
    if (!tex.trim()) continue;
    const displayAttr = (el.getAttribute('data-display') || '').toLowerCase();
    const displayMode =
      displayAttr === 'true' ||
      displayAttr === 'block' ||
      displayAttr === '1' ||
      el.hasAttribute('data-display-mode');
    el.innerHTML = renderLatex(tex, displayMode);
    el.dataset.mathHydrated = '1';
  }
}
