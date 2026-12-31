import MarkdownIt from 'markdown-it';
import markdownItFootnote from 'markdown-it-footnote';
import hljs from 'highlight.js';
import katex from 'katex';

const footnotePlugin = markdownItFootnote.default || markdownItFootnote;

const ALERT_TYPES = {
  NOTE: {
    cls: 'note',
    label: 'Note',
    icon: '<svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M0 8a8 8 0 1 1 16 0A8 8 0 0 1 0 8Zm8-6.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM6.5 7.75A.75.75 0 0 1 7.25 7h1a.75.75 0 0 1 .75.75v2.75h.25a.75.75 0 0 1 0 1.5h-2a.75.75 0 0 1 0-1.5h.25v-2h-.25a.75.75 0 0 1-.75-.75ZM8 6a1 1 0 1 1 0-2 1 1 0 0 1 0 2Z"/></svg>',
  },
  TIP: {
    cls: 'tip',
    label: 'Tip',
    icon: '<svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M8 1.5c-2.363 0-4 1.69-4 3.75 0 .984.424 1.625.984 2.304l.214.253c.223.264.47.556.673.848.284.411.537.896.621 1.49a.75.75 0 0 1-1.484.211c-.04-.282-.163-.547-.37-.847a8.456 8.456 0 0 0-.542-.68c-.084-.1-.173-.205-.268-.32C3.201 7.75 2.5 6.766 2.5 5.25 2.5 2.31 4.863 0 8 0s5.5 2.31 5.5 5.25c0 1.516-.701 2.5-1.328 3.259-.095.115-.184.22-.268.319-.207.245-.383.453-.541.681-.208.3-.33.565-.37.847a.751.751 0 0 1-1.485-.212c.084-.593.337-1.078.621-1.489.203-.292.45-.584.673-.848.075-.088.147-.173.213-.253.561-.679.985-1.32.985-2.304 0-2.06-1.637-3.75-4-3.75ZM5.75 12h4.5a.75.75 0 0 1 0 1.5h-4.5a.75.75 0 0 1 0-1.5ZM6 15.25a.75.75 0 0 1 .75-.75h2.5a.75.75 0 0 1 0 1.5h-2.5a.75.75 0 0 1-.75-.75Z"/></svg>',
  },
  IMPORTANT: {
    cls: 'important',
    label: 'Important',
    icon: '<svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M0 1.75C0 .784.784 0 1.75 0h12.5C15.216 0 16 .784 16 1.75v9.5A1.75 1.75 0 0 1 14.25 13H8.06l-2.573 2.573A1.458 1.458 0 0 1 3 14.543V13H1.75A1.75 1.75 0 0 1 0 11.25Zm1.75-.25a.25.25 0 0 0-.25.25v9.5c0 .138.112.25.25.25h2a.75.75 0 0 1 .75.75v2.19l2.72-2.72a.749.749 0 0 1 .53-.22h6.5a.25.25 0 0 0 .25-.25v-9.5a.25.25 0 0 0-.25-.25Zm7 2.25v2.5a.75.75 0 0 1-1.5 0v-2.5a.75.75 0 0 1 1.5 0ZM9 9a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z"/></svg>',
  },
  WARNING: {
    cls: 'warning',
    label: 'Warning',
    icon: '<svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M6.457 1.047c.659-1.234 2.427-1.234 3.086 0l6.082 11.378A1.75 1.75 0 0 1 14.082 15H1.918a1.75 1.75 0 0 1-1.543-2.575Zm1.763.707a.25.25 0 0 0-.44 0L1.698 13.132a.25.25 0 0 0 .22.368h12.164a.25.25 0 0 0 .22-.368Zm.53 3.996v2.5a.75.75 0 0 1-1.5 0v-2.5a.75.75 0 0 1 1.5 0ZM9 11a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z"/></svg>',
  },
  CAUTION: {
    cls: 'caution',
    label: 'Caution',
    icon: '<svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M4.47.22A.749.749 0 0 1 5 0h6c.199 0 .389.079.53.22l4.25 4.25c.141.14.22.331.22.53v6a.749.749 0 0 1-.22.53l-4.25 4.25A.749.749 0 0 1 11 16H5a.749.749 0 0 1-.53-.22L.22 11.53A.749.749 0 0 1 0 11V5c0-.199.079-.389.22-.53Zm.84 1.28L1.5 5.31v5.38l3.81 3.81h5.38l3.81-3.81V5.31L10.69 1.5ZM8 4a.75.75 0 0 1 .75.75v3.5a.75.75 0 0 1-1.5 0v-3.5A.75.75 0 0 1 8 4Zm0 8a1 1 0 1 1 0-2 1 1 0 0 1 0 2Z"/></svg>',
  },
};

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function unquoteScalar(val) {
  const trimmed = val.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"') && trimmed.length >= 2) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'") && trimmed.length >= 2)
  ) {
    return trimmed.slice(1, -1);
  }
  if (trimmed === 'true') return true;
  if (trimmed === 'false') return false;
  if (trimmed === 'null' || trimmed === '~') return null;
  if (/^-?\d+(\.\d+)?$/.test(trimmed)) return Number(trimmed);
  return trimmed;
}

function parseInlineArray(str) {
  const inner = str.trim().slice(1, -1).trim();
  if (!inner) return [];
  const items = [];
  let current = '';
  let quote = null;

  for (let i = 0; i < inner.length; i++) {
    const ch = inner[i];
    if (quote) {
      if (ch === quote && inner[i - 1] !== '\\') {
        quote = null;
      } else {
        current += ch;
      }
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === ',') {
      const part = current.trim();
      if (part) items.push(unquoteScalar(part));
      current = '';
    } else {
      current += ch;
    }
  }
  const tail = current.trim();
  if (tail) items.push(unquoteScalar(tail));
  return items;
}

function parseFrontmatterInternal(rawMarkdown) {
  const input = String(rawMarkdown ?? '').replace(/^\uFEFF/, '');
  const lines = input.split(/\r?\n/);

  if (lines.length < 3 || !/^---\s*$/.test(lines[0])) {
    return {
      data: null,
      body: input,
      hasFrontmatter: false,
      bodyStartLine: 0,
    };
  }

  let endIdx = -1;
  for (let i = 1; i < lines.length; i++) {
    if (/^(?:---|\.\.\.)\s*$/.test(lines[i])) {
      endIdx = i;
      break;
    }
  }

  if (endIdx === -1) {
    return {
      data: null,
      body: input,
      hasFrontmatter: false,
      bodyStartLine: 0,
    };
  }

  const fmLines = lines.slice(1, endIdx);
  const data = {};
  let currentListKey = null;

  for (const rawLine of fmLines) {
    const line = rawLine.trimEnd();
    if (!line.trim() || /^\s*#/.test(line)) continue;

    // Multi-line YAML list item: "  - value"
    const listMatch = /^\s*-\s+(.*)$/.exec(line);
    if (listMatch && currentListKey) {
      if (!Array.isArray(data[currentListKey])) {
        data[currentListKey] = [];
      }
      data[currentListKey].push(unquoteScalar(listMatch[1]));
      continue;
    }

    const kvMatch = /^([A-Za-z0-9_\-\u4e00-\u9fff]+)\s*:\s*(.*)$/.exec(line);
    if (kvMatch) {
      const key = kvMatch[1].trim();
      const rawVal = kvMatch[2].trim();
      if (rawVal === '') {
        data[key] = [];
        currentListKey = key;
      } else if (rawVal.startsWith('[') && rawVal.endsWith(']')) {
        data[key] = parseInlineArray(rawVal);
        currentListKey = null;
      } else {
        data[key] = unquoteScalar(rawVal);
        currentListKey = null;
      }
    }
  }

  const lineEnding = input.includes('\r\n') ? '\r\n' : '\n';
  const body = lines.slice(endIdx + 1).join(lineEnding);

  return {
    data,
    body,
    hasFrontmatter: true,
    bodyStartLine: endIdx + 1,
  };
}

/**
 * Parse YAML-style frontmatter (`---\nkey: value\n---`) safely without external deps.
 */
export function parseFrontmatter(rawMarkdown) {
  const { data, body, hasFrontmatter } = parseFrontmatterInternal(rawMarkdown);
  return { data, body, hasFrontmatter };
}

/**
 * Resolve a relative POSIX path against a document's relative path.
 */
export function resolveRelativePath(relTarget, basePath = '') {
  if (!relTarget) return '';
  let decoded = relTarget;
  try {
    decoded = decodeURIComponent(relTarget);
  } catch {
    decoded = relTarget;
  }
  const normalizedTarget = decoded.replace(/\\/g, '/');
  if (/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(normalizedTarget)) {
    return relTarget;
  }

  const normalizedBase = String(basePath || '').replace(/\\/g, '/');
  const baseDirParts = normalizedBase.includes('/')
    ? normalizedBase.split('/').slice(0, -1).filter(Boolean)
    : [];

  const targetParts = normalizedTarget.startsWith('/')
    ? normalizedTarget.slice(1).split('/')
    : [...baseDirParts, ...normalizedTarget.split('/')];

  const resolved = [];
  for (const part of targetParts) {
    if (!part || part === '.') continue;
    if (part === '..') {
      if (resolved.length > 0) resolved.pop();
    } else {
      resolved.push(part);
    }
  }
  return resolved.join('/');
}

function isRelativeUrl(url) {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed || trimmed.startsWith('#')) return false;
  if (/^(?:https?:|data:|blob:|mailto:|tel:|javascript:|\/\/)/i.test(trimmed)) {
    return false;
  }
  return true;
}

/**
 * Generate a unique heading slug supporting Chinese/Unicode characters.
 */
export function slugifyHeading(text, slugCounts) {
  const base =
    String(text ?? '')
      .trim()
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s_-]+/gu, '')
      .replace(/[\s_]+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '') || 'heading';

  if (!slugCounts) return base;
  const count = slugCounts.get(base) || 0;
  slugCounts.set(base, count + 1);
  return count === 0 ? base : `${base}-${count}`;
}

/**
 * Split highlight.js HTML into span-balanced lines so multiline tokens
 * stay valid HTML when line numbers are enabled.
 */
function wrapHighlightedLines(highlightedHtml) {
  const trimmed = highlightedHtml.endsWith('\n')
    ? highlightedHtml.slice(0, -1)
    : highlightedHtml;
  const rawLines = trimmed.split('\n');
  const openSpans = [];
  const wrapped = [];

  for (let i = 0; i < rawLines.length; i++) {
    const prefix = openSpans.join('');
    const line = rawLines[i];
    const tagRe = /<span\b[^>]*>|<\/span>/g;
    let m;
    while ((m = tagRe.exec(line)) !== null) {
      if (m[0] === '</span>') {
        openSpans.pop();
      } else {
        openSpans.push(m[0]);
      }
    }
    const suffix = '</span>'.repeat(openSpans.length);
    wrapped.push(
      `<span class="md-code-line" data-line="${i + 1}">${prefix}${line}${suffix}</span>`
    );
  }

  return wrapped.join('\n');
}

function renderKatex(tex, displayMode) {
  try {
    return katex.renderToString(tex.trim(), {
      displayMode,
      throwOnError: false,
      strict: false,
      trust: false,
    });
  } catch {
    return `<code>${escapeHtml(tex)}</code>`;
  }
}

/**
 * markdown-it plugin: LaTeX math (block $$...$$ and inline $...$)
 * Runs with proper precedence after code fences and inline backticks,
 * and avoids currency patterns like `$100` or `$5 and $10`.
 */
function mathPlugin(md) {
  // Block rule: $$ ... $$
  md.block.ruler.after('fence', 'math_block', (state, startLine, endLine, silent) => {
    const pos = state.bMarks[startLine] + state.tShift[startLine];
    const max = state.eMarks[startLine];

    if (pos + 2 > max) return false;
    if (state.src.slice(pos, pos + 2) !== '$$') return false;

    const firstLineRest = state.src.slice(pos + 2, max).trim();

    // Single-line display math: $$ E = mc^2 $$
    if (firstLineRest.endsWith('$$') && firstLineRest.length >= 2) {
      const inner = firstLineRest.slice(0, -2).trim();
      if (inner.length > 0) {
        if (silent) return true;
        const token = state.push('math_block', 'div', 0);
        token.block = true;
        token.content = inner;
        token.map = [startLine, startLine + 1];
        token.markup = '$$';
        state.line = startLine + 1;
        return true;
      }
    }

    // Multi-line display math
    let nextLine = startLine;
    let foundClose = false;
    let lastLineContent = '';

    while (++nextLine < endLine) {
      const linePos = state.bMarks[nextLine] + state.tShift[nextLine];
      const lineMax = state.eMarks[nextLine];
      if (linePos < lineMax && state.tShift[nextLine] < state.blkIndent) break;

      const trimmed = state.src.slice(linePos, lineMax).trim();
      if (trimmed.endsWith('$$')) {
        lastLineContent = trimmed.slice(0, -2).trim();
        foundClose = true;
        break;
      }
    }

    if (!foundClose) return false;
    if (silent) return true;

    const contentLines = [];
    if (firstLineRest) contentLines.push(firstLineRest);
    for (let l = startLine + 1; l < nextLine; l++) {
      contentLines.push(state.src.slice(state.bMarks[l], state.eMarks[l]));
    }
    if (lastLineContent) contentLines.push(lastLineContent);

    const token = state.push('math_block', 'div', 0);
    token.block = true;
    token.content = contentLines.join('\n').trim();
    token.map = [startLine, nextLine + 1];
    token.markup = '$$';
    state.line = nextLine + 1;
    return true;
  });

  // Inline rule: $$...$$ and $...$
  md.inline.ruler.after('backticks', 'math_inline', (state, silent) => {
    const start = state.pos;
    const src = state.src;
    const max = state.posMax;

    if (src.charCodeAt(start) !== 0x24 /* $ */) return false;

    // Inline display math $$...$$
    if (start + 1 < max && src.charCodeAt(start + 1) === 0x24) {
      const closeIdx = src.indexOf('$$', start + 2);
      if (closeIdx === -1) return false;
      const content = src.slice(start + 2, closeIdx).trim();
      if (!content) return false;
      if (!silent) {
        const token = state.push('math_inline_display', 'span', 0);
        token.content = content;
        token.markup = '$$';
      }
      state.pos = closeIdx + 2;
      return true;
    }

    // Single-$ inline math with strict Pandoc currency safety
    if (start + 1 >= max) return false;
    const afterOpen = src.charAt(start + 1);
    if (afterOpen === ' ' || afterOpen === '\t' || afterOpen === '\n' || afterOpen === '\r') {
      return false;
    }

    let pos = start + 1;
    let found = -1;
    while (pos < max) {
      const ch = src.charCodeAt(pos);
      if (ch === 0x5c /* \ */) {
        pos += 2;
        continue;
      }
      if (ch === 0x24 /* $ */) {
        // Must not be followed by another $ (i.e. $$)
        const prevChar = src.charAt(pos - 1);
        const nextChar = pos + 1 < max ? src.charAt(pos + 1) : '';
        const prevIsSpace =
          prevChar === ' ' || prevChar === '\t' || prevChar === '\n' || prevChar === '\r';
        const nextIsDigit = nextChar >= '0' && nextChar <= '9';

        if (!prevIsSpace && !nextIsDigit && pos > start + 1) {
          found = pos;
          break;
        }
        // Invalid closer (like `$5 and $10`): stop scanning so currency never pairs
        return false;
      }
      pos += 1;
    }

    if (found === -1) return false;

    const content = src.slice(start + 1, found);
    if (!content.trim()) return false;
    // Guard against currency like `$100，公式$E=mc^2$` pairing across CJK prose
    if (/^\d/.test(content) && /[\u4e00-\u9fff，。；、]/.test(content) && !content.includes('\\text')) {
      return false;
    }

    if (!silent) {
      const token = state.push('math_inline', 'span', 0);
      token.content = content;
      token.markup = '$';
    }
    state.pos = found + 1;
    return true;
  });

  md.renderer.rules.math_block = (tokens, idx, _options, env) => {
    const token = tokens[idx];
    const offset = env?.lineOffset || 0;
    const lineAttr = token.map ? ` data-source-line="${token.map[0] + 1 + offset}"` : '';
    return `<div class="md-math-block"${lineAttr}>${renderKatex(token.content, true)}</div>\n`;
  };

  md.renderer.rules.math_inline_display = (tokens, idx) => {
    return `<span class="md-math-block md-math-display-inline">${renderKatex(tokens[idx].content, true)}</span>`;
  };

  md.renderer.rules.math_inline = (tokens, idx) => {
    return `<span class="md-math-inline">${renderKatex(tokens[idx].content, false)}</span>`;
  };
}

/**
 * markdown-it plugin: Wikilinks `[[Target]]` and `[[Target|Alias]]`
 */
function wikilinkPlugin(md) {
  md.inline.ruler.after('math_inline', 'wikilink', (state, silent) => {
    const start = state.pos;
    const src = state.src;
    const max = state.posMax;

    if (start + 4 >= max) return false;
    if (src.charCodeAt(start) !== 0x5b || src.charCodeAt(start + 1) !== 0x5b) return false;

    const closeIdx = src.indexOf(']]', start + 2);
    if (closeIdx === -1) return false;

    const inner = src.slice(start + 2, closeIdx);
    if (!inner || inner.includes('\n') || inner.includes('[') || inner.includes(']')) {
      return false;
    }

    const pipeIdx = inner.indexOf('|');
    const target = (pipeIdx === -1 ? inner : inner.slice(0, pipeIdx)).trim();
    const alias = (pipeIdx === -1 ? target : inner.slice(pipeIdx + 1)).trim() || target;

    if (!target) return false;

    if (!silent) {
      const token = state.push('wikilink', 'a', 0);
      token.meta = { target, alias };
    }

    state.pos = closeIdx + 2;
    return true;
  });

  md.renderer.rules.wikilink = (tokens, idx) => {
    const { target, alias } = tokens[idx].meta;
    return `<a href="#" class="md-wikilink" data-wikilink="${escapeHtml(target)}">${escapeHtml(alias)}</a>`;
  };
}

function extractInlinePlainText(inlineToken) {
  if (!inlineToken) return '';
  if (!Array.isArray(inlineToken.children) || inlineToken.children.length === 0) {
    return inlineToken.content || '';
  }
  const parts = [];
  for (const child of inlineToken.children) {
    if (
      child.type === 'text' ||
      child.type === 'code_inline' ||
      child.type === 'math_inline' ||
      child.type === 'math_inline_display'
    ) {
      parts.push(child.content);
    } else if (child.type === 'wikilink' && child.meta) {
      parts.push(child.meta.alias || child.meta.target);
    } else if (child.type === 'softbreak' || child.type === 'hardbreak') {
      parts.push(' ');
    }
  }
  return parts.join('').trim();
}

/**
 * Core plugin:
 * - GFM Task Lists (`- [ ]`, `- [x]`)
 * - GitHub Alerts (`[!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]`, `[!CAUTION]`)
 * - Heading Anchors (`id`) & TOC extraction
 * - `data-source-line` on top-level block tokens
 */
function structurePlugin(md) {
  const SOURCE_LINE_TOKENS = new Set([
    'heading_open',
    'paragraph_open',
    'bullet_list_open',
    'ordered_list_open',
    'table_open',
    'blockquote_open',
    'hr',
  ]);

  md.core.ruler.after('inline', 'md_reader_structure', (state) => {
    const tokens = state.tokens;
    const env = state.env || {};
    const lineOffset = env.lineOffset || 0;
    const slugCounts = new Map();
    const toc = [];
    let taskIndex = 0;

    // 1. Add data-source-line to block tokens and extract headings / slugs
    for (let i = 0; i < tokens.length; i++) {
      const token = tokens[i];

      if (SOURCE_LINE_TOKENS.has(token.type) && token.map && token.level === 0) {
        token.attrSet('data-source-line', String(token.map[0] + 1 + lineOffset));
      } else if (token.type === 'heading_open' && token.map) {
        token.attrSet('data-source-line', String(token.map[0] + 1 + lineOffset));
      }

      if (token.type === 'heading_open') {
        const inlineToken = tokens[i + 1];
        const text = extractInlinePlainText(inlineToken);
        const level = Number(token.tag.slice(1)) || 1;
        const id = slugifyHeading(text, slugCounts);
        const line = token.map ? token.map[0] + 1 + lineOffset : 1 + lineOffset;
        token.attrSet('id', id);
        toc.push({ id, text, level, line });
      }
    }

    // 2. Transform GFM Task Lists
    for (let i = 0; i < tokens.length - 2; i++) {
      if (
        tokens[i].type === 'list_item_open' &&
        tokens[i + 1].type === 'paragraph_open' &&
        tokens[i + 2].type === 'inline'
      ) {
        const inlineToken = tokens[i + 2];
        const children = inlineToken.children || [];
        if (children.length > 0 && children[0].type === 'text') {
          const match = /^\[([ xX])\](?:\s+|$)/.exec(children[0].content);
          if (match) {
            const isChecked = match[1].toLowerCase() === 'x';
            children[0].content = children[0].content.slice(match[0].length);

            const checkboxToken = new state.Token('html_inline', '', 0);
            checkboxToken.content = `<input type="checkbox" class="md-task-checkbox" data-task-index="${taskIndex}"${isChecked ? ' checked' : ''}> `;
            children.unshift(checkboxToken);

            tokens[i].attrJoin('class', 'task-list-item');
            taskIndex += 1;
          }
        }
      }
    }

    // 3. Transform GitHub Alerts / Callouts
    for (let i = 0; i < tokens.length; i++) {
      if (tokens[i].type !== 'blockquote_open') continue;

      const openLevel = tokens[i].level;
      let closeIdx = -1;
      for (let j = i + 1; j < tokens.length; j++) {
        if (tokens[j].type === 'blockquote_close' && tokens[j].level === openLevel) {
          closeIdx = j;
          break;
        }
      }
      if (closeIdx === -1) continue;

      const pOpen = tokens[i + 1];
      const pInline = tokens[i + 2];
      const pClose = tokens[i + 3];

      if (
        !pOpen ||
        pOpen.type !== 'paragraph_open' ||
        !pInline ||
        pInline.type !== 'inline' ||
        !Array.isArray(pInline.children) ||
        pInline.children.length === 0
      ) {
        continue;
      }

      const firstChild = pInline.children[0];
      if (firstChild.type !== 'text') continue;

      const alertMatch = /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\](?:[ \t]*)(.*)$/i.exec(
        firstChild.content
      );
      if (!alertMatch) continue;

      const alertKey = alertMatch[1].toUpperCase();
      const restOfFirstText = alertMatch[2];
      const alertMeta = ALERT_TYPES[alertKey];
      if (!alertMeta) continue;

      const sourceLine = tokens[i].attrGet('data-source-line');
      const lineAttr = sourceLine ? ` data-source-line="${sourceLine}"` : '';

      // Replace blockquote_open with alert wrapper + title header
      const openAlert = new state.Token('html_block', '', 0);
      openAlert.content =
        `<div class="md-alert md-alert-${alertMeta.cls}"${lineAttr}>\n` +
        `<div class="md-alert-title"><span class="md-alert-icon">${alertMeta.icon}</span><span class="md-alert-label">${alertMeta.label}</span></div>\n` +
        `<div class="md-alert-body">\n`;

      const closeAlert = new state.Token('html_block', '', 0);
      closeAlert.content = `</div>\n</div>\n`;

      tokens[i] = openAlert;
      tokens[closeIdx] = closeAlert;

      // Strip the `[!TYPE]` marker from the first paragraph cleanly
      if (restOfFirstText) {
        firstChild.content = restOfFirstText;
      } else {
        pInline.children.shift();
        if (
          pInline.children.length > 0 &&
          (pInline.children[0].type === 'softbreak' || pInline.children[0].type === 'hardbreak')
        ) {
          pInline.children.shift();
        }
      }

      // If the first paragraph is now completely empty, remove it
      const hasRemainingContent = pInline.children.some(
        (c) => c.type !== 'text' || c.content.trim().length > 0
      );
      if (!hasRemainingContent && pClose && pClose.type === 'paragraph_close') {
        tokens.splice(i + 1, 3);
      }
    }

    env.toc = toc;
  });
}

function createMarkdownItInstance() {
  const md = new MarkdownIt({
    html: true,
    linkify: true,
    typographer: true,
    breaks: false,
  });

  md.use(footnotePlugin);
  md.use(mathPlugin);
  md.use(wikilinkPlugin);
  md.use(structurePlugin);

  // Fence renderer: Mermaid diagrams + Highlight.js code blocks
  md.renderer.rules.fence = (tokens, idx, _options, env) => {
    const token = tokens[idx];
    const info = (token.info || '').trim();
    const lang = info ? info.split(/\s+/)[0].toLowerCase() : '';
    const code = token.content;
    const offset = env?.lineOffset || 0;
    const lineAttr = token.map ? ` data-source-line="${token.map[0] + 1 + offset}"` : '';

    if (lang === 'mermaid') {
      if (env) env.hasMermaid = true;
      const encoded = encodeURIComponent(code);
      return (
        `<div class="mermaid-wrapper" data-mermaid-code="${encoded}"${lineAttr}>` +
        `<div class="mermaid-toolbar">` +
        `<span class="mermaid-label">Mermaid</span>` +
        `<div class="mermaid-actions">` +
        `<button type="button" class="mermaid-zoom-btn" title="Zoom">Zoom</button>` +
        `</div>` +
        `</div>` +
        `<div class="mermaid-render"></div>` +
        `</div>\n`
      );
    }

    let highlighted;
    const validLang = lang && hljs.getLanguage(lang);
    if (validLang) {
      try {
        highlighted = hljs.highlight(code, { language: lang, ignoreIllegals: true }).value;
      } catch {
        highlighted = escapeHtml(code);
      }
    } else {
      highlighted = escapeHtml(code);
    }

    const lineNumbers = Boolean(env?.lineNumbers);
    const bodyHtml = lineNumbers ? wrapHighlightedLines(highlighted) : highlighted;
    const displayLang = lang || 'text';
    const langClass = validLang ? ` language-${escapeHtml(lang)}` : '';
    const lnClass = lineNumbers ? ' has-line-numbers' : '';

    return (
      `<div class="md-code-block${lnClass}" data-lang="${escapeHtml(displayLang)}"${lineAttr}>` +
      `<div class="md-code-header">` +
      `<span class="md-code-lang">${escapeHtml(displayLang)}</span>` +
      `<div class="md-code-actions">` +
      `<button type="button" class="md-code-wrap-btn" title="Wrap">Wrap</button>` +
      `<button type="button" class="md-code-copy-btn" title="Copy">Copy</button>` +
      `</div>` +
      `</div>` +
      `<pre class="hljs${langClass}${lnClass}"><code>${bodyHtml}</code></pre>` +
      `</div>\n`
    );
  };

  // Image renderer: relative URL rewriting + zoomable class
  const defaultImageRule =
    md.renderer.rules.image ||
    ((tokens, idx, options, _env, self) => self.renderToken(tokens, idx, options));

  md.renderer.rules.image = (tokens, idx, options, env, self) => {
    const token = tokens[idx];
    const src = token.attrGet('src') || '';
    token.attrJoin('class', 'md-zoomable-img');
    token.attrSet('loading', 'lazy');

    if (src && isRelativeUrl(src)) {
      token.attrSet('data-raw-src', src);
      if (typeof env?.resolveAssetUrl === 'function') {
        const resolved = env.resolveAssetUrl(src, env.basePath || '');
        if (resolved) {
          token.attrSet('src', resolved);
        }
      }
    }

    return defaultImageRule(tokens, idx, options, env, self);
  };

  // Link renderer: external target="_blank" + internal relative .md link markers
  const defaultLinkOpenRule =
    md.renderer.rules.link_open ||
    ((tokens, idx, options, _env, self) => self.renderToken(tokens, idx, options));

  md.renderer.rules.link_open = (tokens, idx, options, env, self) => {
    const token = tokens[idx];
    const href = token.attrGet('href') || '';

    if (/^https?:\/\//i.test(href)) {
      token.attrSet('target', '_blank');
      token.attrSet('rel', 'noopener noreferrer');
    } else if (isRelativeUrl(href)) {
      const hashIdx = href.indexOf('#');
      const pathPart = hashIdx === -1 ? href : href.slice(0, hashIdx);
      const hashPart = hashIdx === -1 ? '' : href.slice(hashIdx + 1);
      const cleanPath = pathPart.split('?')[0];

      if (/\.(md|markdown|mdx|txt)$/i.test(cleanPath)) {
        const resolvedRelPath = resolveRelativePath(cleanPath, env?.basePath || '');
        token.attrSet('data-md-link', resolvedRelPath);
        if (hashPart) {
          token.attrSet('data-md-hash', hashPart);
        }
      }
    }

    return defaultLinkOpenRule(tokens, idx, options, env, self);
  };

  return md;
}

const mdInstance = createMarkdownItInstance();

/**
 * Compute mixed Chinese + English text statistics.
 */
export function computeStats(rawMarkdown, bodyText = null) {
  const full = String(rawMarkdown ?? '');
  const body = bodyText !== null ? String(bodyText) : parseFrontmatterInternal(full).body;
  const lines = full === '' ? 0 : full.split(/\r?\n/).length;

  // Strip fenced code block markers and markdown punctuation noise while keeping text
  const stripped = body
    .replace(/```[^\n]*\n?/g, ' ')
    .replace(/~~~[^\n]*\n?/g, ' ')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/https?:\/\/\S+/g, ' ');

  const cjkMatches = stripped.match(/[\u4e00-\u9fff\u3400-\u4dbf\uf900-\ufaff\u3040-\u30ff\uac00-\ud7af]/g);
  const cjkChars = cjkMatches ? cjkMatches.length : 0;

  // Remove CJK chars before counting Latin/alphanumeric words
  const nonCjk = stripped.replace(/[\u4e00-\u9fff\u3400-\u4dbf\uf900-\ufaff\u3040-\u30ff\uac00-\ud7af]/g, ' ');
  const enMatches = nonCjk.match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g);
  const enWords = enMatches ? enMatches.length : 0;

  const words = cjkChars + enWords;
  const chars = body.replace(/\s/g, '').length;
  const readingTimeMin =
    words === 0 ? 0 : Math.max(1, Math.ceil(cjkChars / 300 + enWords / 200));

  return {
    words,
    cjkChars,
    chars,
    lines,
    readingTimeMin,
  };
}

/**
 * Render raw Markdown into rich HTML along with TOC, frontmatter, stats, and Mermaid flag.
 */
export function renderMarkdown(rawMarkdown, options = {}) {
  const {
    basePath = '',
    resolveAssetUrl = null,
    theme = 'light',
    lineNumbers = false,
  } = options || {};

  const { data: frontmatter, body, bodyStartLine } = parseFrontmatterInternal(rawMarkdown);
  const env = {
    basePath,
    resolveAssetUrl,
    theme,
    lineNumbers,
    lineOffset: bodyStartLine,
    toc: [],
    hasMermaid: false,
  };

  let html = mdInstance.render(body, env);

  // Also rewrite relative `<img src="...">` written as raw HTML if resolveAssetUrl is provided
  if (typeof resolveAssetUrl === 'function') {
    html = html.replace(
      /<img\b([^>]*?)\bsrc=(["'])([^"']+)\2([^>]*)>/gi,
      (match, before, quote, src, after) => {
        if (!isRelativeUrl(src) || /data-raw-src=/i.test(before + after)) {
          return match;
        }
        const resolved = resolveAssetUrl(src, basePath);
        const hasClass = /\bclass=/i.test(before + after);
        const classAddition = hasClass ? '' : ' class="md-zoomable-img"';
        return `<img${before}src=${quote}${escapeHtml(resolved || src)}${quote} data-raw-src=${quote}${escapeHtml(src)}${quote}${classAddition}${after}>`;
      }
    );
  }

  const stats = computeStats(rawMarkdown, body);

  return {
    html,
    toc: env.toc || [],
    frontmatter,
    stats,
    hasMermaid: Boolean(env.hasMermaid),
  };
}

/**
 * Extract heading outline (TOC) from raw Markdown.
 */
export function extractOutline(rawMarkdown) {
  const { toc } = renderMarkdown(rawMarkdown);
  return toc;
}

let mermaidSeq = 0;

/**
 * Render all `.mermaid-wrapper` blocks inside `containerEl` asynchronously using Mermaid.
 * Dynamically imports Mermaid so Node unit tests remain lightweight and DOM-free.
 */
export async function renderMermaidBlocks(containerEl, theme = 'light') {
  if (!containerEl || typeof containerEl.querySelectorAll !== 'function') {
    return 0;
  }

  const wrappers = Array.from(containerEl.querySelectorAll('.mermaid-wrapper'));
  if (wrappers.length === 0) return 0;

  const mermaidMod = await import('mermaid');
  const mermaid = mermaidMod.default || mermaidMod;

  mermaid.initialize({
    startOnLoad: false,
    theme: theme === 'dark' ? 'dark' : 'default',
    securityLevel: 'loose',
    fontFamily: 'inherit',
  });

  let renderedCount = 0;

  for (const wrapper of wrappers) {
    const rawAttr = wrapper.getAttribute('data-mermaid-code') || '';
    let code = rawAttr;
    try {
      code = decodeURIComponent(rawAttr);
    } catch {
      code = rawAttr;
    }

    const renderTarget = wrapper.querySelector('.mermaid-render') || wrapper;
    const uniqueId = `mermaid-diagram-${++mermaidSeq}-${Date.now()}`;

    try {
      const result = await mermaid.render(uniqueId, code);
      const svg = typeof result === 'string' ? result : result?.svg || '';
      renderTarget.innerHTML = svg;
      if (result && typeof result.bindFunctions === 'function') {
        result.bindFunctions(renderTarget);
      }
      wrapper.setAttribute('data-rendered', 'true');
      wrapper.removeAttribute('data-error');
      renderedCount += 1;
    } catch (err) {
      // Clean up any temporary error SVG Mermaid may append to body
      if (typeof document !== 'undefined') {
        const orphan = document.getElementById(`d${uniqueId}`) || document.getElementById(uniqueId);
        if (orphan && orphan.parentNode === document.body) {
          orphan.parentNode.removeChild(orphan);
        }
      }
      wrapper.setAttribute('data-error', 'true');
      const msg = err?.message || String(err);
      renderTarget.innerHTML =
        `<div class="mermaid-error">` +
        `<div class="mermaid-error-title">Mermaid Render Error: ${escapeHtml(msg)}</div>` +
        `<pre class="mermaid-error-source"><code>${escapeHtml(code)}</code></pre>` +
        `</div>`;
    }
  }

  return renderedCount;
}

export default {
  parseFrontmatter,
  renderMarkdown,
  renderMermaidBlocks,
  extractOutline,
  computeStats,
  slugifyHeading,
  resolveRelativePath,
};
