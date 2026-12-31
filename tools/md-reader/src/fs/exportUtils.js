/**
 * Export, print, clipboard, and checkbox-toggling utilities.
 */

const THEME_PALETTES = {
  light: {
    bg: '#ffffff',
    text: '#1f2328',
    muted: '#656d76',
    border: '#d0d7de',
    surface: '#f6f8fa',
    accent: '#0969da',
    codeBg: '#f6f8fa',
  },
  dark: {
    bg: '#0d1117',
    text: '#e6edf3',
    muted: '#8b949e',
    border: '#30363d',
    surface: '#161b22',
    accent: '#58a6ff',
    codeBg: '#161b22',
  },
  sepia: {
    bg: '#f7f1e3',
    text: '#3b2f2f',
    muted: '#7a6855',
    border: '#dfd3be',
    surface: '#efe6d5',
    accent: '#9c5221',
    codeBg: '#ede3cf',
  },
  github: {
    bg: '#ffffff',
    text: '#24292f',
    muted: '#57606a',
    border: '#d0d7de',
    surface: '#f6f8fa',
    accent: '#0969da',
    codeBg: '#f6f8fa',
  },
};

function escapeHtmlAttr(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function sanitizeFilename(title) {
  const cleaned = String(title || 'document')
    .replace(/\.(md|markdown|mdx|txt)$/i, '')
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, '_')
    .trim();
  return cleaned || 'document';
}

/**
 * Build standalone HTML document string with embedded typography and theme CSS.
 */
export function buildStandaloneHtml({
  title = 'Document',
  html = '',
  theme = 'light',
  customStyles = '',
} = {}) {
  const palette = THEME_PALETTES[theme] || THEME_PALETTES.light;
  const safeTitle = escapeHtmlAttr(title);

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeTitle}</title>
  <style>
    :root {
      --bg: ${palette.bg};
      --text: ${palette.text};
      --muted: ${palette.muted};
      --border: ${palette.border};
      --surface: ${palette.surface};
      --accent: ${palette.accent};
      --code-bg: ${palette.codeBg};
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 40px 24px 80px;
      background: var(--bg);
      color: var(--text);
      font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", "Segoe UI", Roboto, sans-serif;
      font-size: 16px;
      line-height: 1.75;
      -webkit-font-smoothing: antialiased;
    }
    .md-export-container {
      max-width: 820px;
      margin: 0 auto;
    }
    h1, h2, h3, h4, h5, h6 {
      margin-top: 1.6em;
      margin-bottom: 0.6em;
      font-weight: 600;
      line-height: 1.3;
    }
    h1 { font-size: 2em; padding-bottom: 0.3em; border-bottom: 1px solid var(--border); }
    h2 { font-size: 1.5em; padding-bottom: 0.25em; border-bottom: 1px solid var(--border); }
    a { color: var(--accent); text-decoration: none; }
    a:hover { text-decoration: underline; }
    p, ul, ol, blockquote, table, pre { margin: 0 0 1em; }
    ul, ol { padding-left: 1.8em; }
    li.task-list-item { list-style: none; margin-left: -1.4em; }
    li.task-list-item input { margin-right: 0.5em; }
    blockquote {
      padding: 0.5em 1em;
      border-left: 4px solid var(--border);
      color: var(--muted);
      background: var(--surface);
      border-radius: 0 6px 6px 0;
    }
    code {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 0.9em;
      background: var(--code-bg);
      padding: 0.15em 0.4em;
      border-radius: 4px;
    }
    pre {
      background: var(--code-bg);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 14px 16px;
      overflow-x: auto;
    }
    pre code { background: transparent; padding: 0; }
    .md-code-block { margin-bottom: 1.2em; border: 1px solid var(--border); border-radius: 8px; overflow: hidden; }
    .md-code-header {
      display: flex; justify-content: space-between; align-items: center;
      padding: 6px 12px; background: var(--surface); border-bottom: 1px solid var(--border);
      font-size: 12px; color: var(--muted);
    }
    .md-code-actions { display: none; }
    .md-code-block pre { margin: 0; border: 0; border-radius: 0; }
    table { border-collapse: collapse; width: 100%; overflow: auto; }
    th, td { border: 1px solid var(--border); padding: 8px 12px; text-align: left; }
    th { background: var(--surface); font-weight: 600; }
    img { max-width: 100%; height: auto; border-radius: 6px; }
    hr { border: 0; border-top: 1px solid var(--border); margin: 2em 0; }
    .md-alert {
      padding: 12px 16px; margin-bottom: 1em; border-left: 4px solid var(--accent);
      border-radius: 6px; background: var(--surface);
    }
    .md-alert-title { display: flex; align-items: center; gap: 8px; font-weight: 600; margin-bottom: 6px; }
    .md-alert-tip { border-left-color: #1a7f37; }
    .md-alert-important { border-left-color: #8250df; }
    .md-alert-warning { border-left-color: #9a6700; }
    .md-alert-caution { border-left-color: #cf222e; }
    .mermaid-toolbar { display: none; }
    @media print {
      body { padding: 0; background: #fff; color: #000; }
      .md-export-container { max-width: 100%; }
    }
    ${customStyles || ''}
  </style>
</head>
<body>
  <article class="md-export-container">
    ${html}
  </article>
</body>
</html>`;
}

/**
 * Create a standalone HTML file with embedded theme/typography styles and trigger download.
 */
export function exportStandaloneHtml({ title = 'Document', html = '', theme = 'light', customStyles = '' } = {}) {
  const fullHtml = buildStandaloneHtml({ title, html, theme, customStyles });
  const blob = new Blob([fullHtml], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${sanitizeFilename(title)}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return fullHtml;
}

/**
 * Trigger browser print / Save as PDF dialog.
 */
export function printDocument() {
  if (typeof window !== 'undefined' && typeof window.print === 'function') {
    window.print();
  }
}

/**
 * Copy rendered rich text (HTML + plain text) from a container element.
 */
export async function copyRichText(containerEl) {
  if (!containerEl) return false;
  const html = containerEl.innerHTML;
  const text = containerEl.innerText || containerEl.textContent || '';

  if (
    typeof navigator !== 'undefined' &&
    navigator.clipboard &&
    typeof navigator.clipboard.write === 'function' &&
    typeof ClipboardItem !== 'undefined'
  ) {
    try {
      const item = new ClipboardItem({
        'text/html': new Blob([html], { type: 'text/html' }),
        'text/plain': new Blob([text], { type: 'text/plain' }),
      });
      await navigator.clipboard.write([item]);
      return true;
    } catch {
      // Fall through to legacy selection copy
    }
  }

  // Fallback using selection + execCommand
  try {
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(containerEl);
    selection.removeAllRanges();
    selection.addRange(range);
    const ok = document.execCommand('copy');
    selection.removeAllRanges();
    if (ok) return true;
  } catch {
    // Fall through to plain text clipboard
  }

  return copyRawMarkdown(text);
}

/**
 * Copy raw Markdown text to clipboard.
 */
export async function copyRawMarkdown(raw) {
  const text = String(raw ?? '');
  if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }

  if (typeof document !== 'undefined') {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.pointerEvents = 'none';
    document.body.appendChild(textarea);
    textarea.select();
    try {
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      return ok;
    } catch {
      document.body.removeChild(textarea);
      return false;
    }
  }
  return false;
}

const TASK_ITEM_RE = /^(\s*(?:[-*+]|\d+[.)])\s+\[)([ xX])(\](?:\s|$))/;
const FENCE_RE = /^\s{0,3}(`{3,}|~{3,})/;

/**
 * Locate the `checkboxIndex`-th task list item (`- [ ]`, `* [x]`, `+ [ ]`, `1. [ ]`)
 * outside YAML frontmatter and fenced code blocks, and toggle its checked state.
 */
export function toggleCheckboxInMarkdown(rawMarkdown, checkboxIndex, checked) {
  if (typeof rawMarkdown !== 'string' || checkboxIndex < 0) {
    return rawMarkdown;
  }

  const lineEnding = rawMarkdown.includes('\r\n') ? '\r\n' : '\n';
  const lines = rawMarkdown.split(/\r?\n/);

  let startLine = 0;
  // Skip leading YAML frontmatter if present
  if (lines.length >= 3 && /^---\s*$/.test(lines[0].replace(/^\uFEFF/, ''))) {
    for (let i = 1; i < lines.length; i++) {
      if (/^(?:---|\.\.\.)\s*$/.test(lines[i])) {
        startLine = i + 1;
        break;
      }
    }
  }

  let inFence = false;
  let fenceChar = '';
  let fenceLen = 0;
  let taskCount = 0;

  for (let i = startLine; i < lines.length; i++) {
    const line = lines[i];

    // Track fenced code blocks accurately (including inside blockquotes? handle optional leading >)
    const strippedQuote = line.replace(/^(\s*>\s*)+/, '');
    const fenceMatch = FENCE_RE.exec(strippedQuote);
    if (fenceMatch) {
      const marker = fenceMatch[1];
      const ch = marker[0];
      if (!inFence) {
        inFence = true;
        fenceChar = ch;
        fenceLen = marker.length;
        continue;
      } else if (ch === fenceChar && marker.length >= fenceLen && /^\s*$/.test(strippedQuote.slice(fenceMatch[0].length))) {
        inFence = false;
        fenceChar = '';
        fenceLen = 0;
        continue;
      }
    }

    if (inFence) continue;

    // Also allow task items inside blockquotes (e.g. `> - [ ] item`)
    const quotePrefixMatch = /^((?:\s*>\s*)*)(.*)$/.exec(line);
    const quotePrefix = quotePrefixMatch ? quotePrefixMatch[1] : '';
    const rest = quotePrefixMatch ? quotePrefixMatch[2] : line;

    const taskMatch = TASK_ITEM_RE.exec(rest);
    if (taskMatch) {
      if (taskCount === checkboxIndex) {
        const mark = checked ? 'x' : ' ';
        const updatedRest = rest.replace(TASK_ITEM_RE, `$1${mark}$3`);
        lines[i] = quotePrefix + updatedRest;
        return lines.join(lineEnding);
      }
      taskCount += 1;
    }
  }

  return rawMarkdown;
}

export default {
  buildStandaloneHtml,
  exportStandaloneHtml,
  printDocument,
  copyRichText,
  copyRawMarkdown,
  toggleCheckboxInMarkdown,
};
