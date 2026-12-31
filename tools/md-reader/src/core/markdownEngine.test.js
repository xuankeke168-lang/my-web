import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  parseFrontmatter,
  renderMarkdown,
  extractOutline,
  resolveRelativePath,
} from './markdownEngine.js';
import { toggleCheckboxInMarkdown, buildStandaloneHtml } from '../fs/exportUtils.js';
import { fuzzyFilterFiles, searchTextLines } from '../fs/searchEngine.js';
import { createWorkspaceAdapter } from '../fs/workspaceAdapter.js';
import { t, STRINGS } from '../i18n/strings.js';

describe('parseFrontmatter', () => {
  it('parses strings, dates, numbers, booleans, inline arrays, and multi-line lists', () => {
    const md = [
      '---',
      'title: "本地阅读器指南"',
      'date: 2026-03-01',
      'draft: false',
      'order: 2',
      'tags: [Markdown, 中文测试, "KaTeX Math"]',
      'categories:',
      '  - 工具',
      '  - 笔记',
      '---',
      '# 正文标题',
      '正文内容。',
    ].join('\n');

    const res = parseFrontmatter(md);
    assert.equal(res.hasFrontmatter, true);
    assert.equal(res.data.title, '本地阅读器指南');
    assert.equal(res.data.date, '2026-03-01');
    assert.equal(res.data.draft, false);
    assert.equal(res.data.order, 2);
    assert.deepEqual(res.data.tags, ['Markdown', '中文测试', 'KaTeX Math']);
    assert.deepEqual(res.data.categories, ['工具', '笔记']);
    assert.equal(res.body, '# 正文标题\n正文内容。');
  });

  it('returns null data when no frontmatter exists', () => {
    const md = '# Hello World\n\nJust text.';
    const res = parseFrontmatter(md);
    assert.equal(res.hasFrontmatter, false);
    assert.equal(res.data, null);
    assert.equal(res.body, md);
  });
});

describe('renderMarkdown - GFM tables, footnotes, task lists, alerts', () => {
  it('renders GFM tables and footnotes', () => {
    const md = [
      '| Name | Value |',
      '| --- | ---: |',
      '| Alpha | 100[^n1] |',
      '',
      '[^n1]: Footnote explanation.',
    ].join('\n');

    const { html } = renderMarkdown(md);
    assert.match(html, /<table\b[^>]*>/);
    assert.match(html, /<th>Name<\/th>/);
    assert.match(html, /Footnote explanation\./);
  });

  it('renders GFM task lists with sequential data-task-index and toggles cleanly', () => {
    const md = [
      '```markdown',
      '- [ ] task inside code fence should be ignored',
      '```',
      '',
      '- [ ] First task',
      '- [x] Second task',
      '* [ ] Third task',
      '1. [ ] Fourth numbered task',
    ].join('\n');

    const { html } = renderMarkdown(md);
    assert.match(html, /class="task-list-item"/);
    assert.match(html, /class="md-task-checkbox" data-task-index="0"/);
    assert.match(html, /class="md-task-checkbox" data-task-index="1" checked/);
    assert.match(html, /class="md-task-checkbox" data-task-index="2"/);
    assert.match(html, /class="md-task-checkbox" data-task-index="3"/);

    // Toggle index 0 -> checked
    const toggled0 = toggleCheckboxInMarkdown(md, 0, true);
    assert.match(toggled0, /- \[x\] First task/);
    // Fence item remains untouched
    assert.match(toggled0, /- \[ \] task inside code fence should be ignored/);

    // Toggle index 1 -> unchecked
    const toggled1 = toggleCheckboxInMarkdown(toggled0, 1, false);
    assert.match(toggled1, /- \[ \] Second task/);

    // Toggle index 3 -> checked
    const toggled3 = toggleCheckboxInMarkdown(toggled1, 3, true);
    assert.match(toggled3, /1\. \[x\] Fourth numbered task/);
  });

  it('renders all 5 GitHub Alerts / Callouts', () => {
    const md = [
      '> [!NOTE]',
      '> A note message.',
      '',
      '> [!TIP]',
      '> A tip message.',
      '',
      '> [!IMPORTANT]',
      '> Important info.',
      '',
      '> [!WARNING]',
      '> Be careful.',
      '',
      '> [!CAUTION]',
      '> Danger ahead.',
    ].join('\n');

    const { html } = renderMarkdown(md);
    for (const type of ['note', 'tip', 'important', 'warning', 'caution']) {
      assert.match(html, new RegExp(`class="md-alert md-alert-${type}"`));
    }
    assert.match(html, /A note message\./);
    assert.match(html, /Danger ahead\./);
    assert.doesNotMatch(html, /\[!NOTE\]/);
  });
});

describe('renderMarkdown - KaTeX math & currency safety', () => {
  it('renders inline and display KaTeX math while preserving underscores', () => {
    const md = [
      'Inline formula $E = mc^2$ and subscript $\\alpha_1 + \\beta_2$.',
      '',
      '$$',
      '\\int_0^\\infty e^{-x^2} dx = \\frac{\\sqrt{\\pi}}{2}',
      '$$',
    ].join('\n');

    const { html } = renderMarkdown(md);
    assert.match(html, /class="md-math-inline"/);
    assert.match(html, /class="md-math-block"/);
    assert.match(html, /class="katex"/);
    // Underscores inside math must not become <em>
    assert.doesNotMatch(html, /<em>1 \+ \\beta<\/em>/);
  });

  it('does NOT treat currency values or inline code dollars as math', () => {
    const md = [
      'The ticket costs $100 today.',
      'Prices range from $5 and $10 or $20-$30.',
      'Code literal: `$E = mc^2$` stays code.',
    ].join('\n\n');

    const { html } = renderMarkdown(md);
    assert.doesNotMatch(html, /class="katex"/);
    assert.match(html, /\$100/);
    assert.match(html, /\$5 and \$10/);
    assert.match(html, /\$20-\$30/);
    assert.match(html, /<code>\$E = mc\^2\$<\/code>/);

    // Mixed currency + inline math in the same Chinese sentence
    const mixed = renderMarkdown('售价$100，公式$E = mc^2$正常渲染。');
    assert.match(mixed.html, /售价\$100，公式/);
    assert.match(mixed.html, /class="md-math-inline"/);
    assert.match(mixed.html, /class="katex"/);
  });
});

describe('renderMarkdown - Mermaid & Highlight.js code blocks', () => {
  it('renders mermaid blocks as .mermaid-wrapper without calling hljs', () => {
    const md = '```mermaid\nflowchart TD\n  A --> B\n```';
    const { html, hasMermaid } = renderMarkdown(md);

    assert.equal(hasMermaid, true);
    assert.match(html, /class="mermaid-wrapper"/);
    assert.match(html, /data-mermaid-code="/);
    assert.match(html, /class="mermaid-toolbar"/);
    assert.match(html, /class="mermaid-render"/);
    assert.doesNotMatch(html, /class="hljs/);
  });

  it('highlights code blocks and supports optional line numbers', () => {
    const md = '```javascript\nconst x = 42;\nconsole.log(x);\n```';

    const plain = renderMarkdown(md, { lineNumbers: false });
    assert.equal(plain.hasMermaid, false);
    assert.match(plain.html, /class="md-code-block" data-lang="javascript"/);
    assert.match(plain.html, /class="md-code-copy-btn"/);
    assert.match(plain.html, /class="md-code-wrap-btn"/);
    assert.match(plain.html, /class="hljs language-javascript"/);
    assert.match(plain.html, /hljs-keyword/);

    const numbered = renderMarkdown(md, { lineNumbers: true });
    assert.match(numbered.html, /has-line-numbers/);
    assert.match(numbered.html, /class="md-code-line" data-line="1"/);
    assert.match(numbered.html, /class="md-code-line" data-line="2"/);
  });
});

describe('renderMarkdown - Headings, TOC, Wikilinks, Assets, Links, Stats', () => {
  it('generates Chinese heading slugs with deduplication and accurate source lines', () => {
    const md = [
      '---',
      'title: Demo',
      '---',
      '# 简介',
      '## 简介',
      '### 简介',
      '## English Heading!',
    ].join('\n');

    const { html, toc } = renderMarkdown(md);
    assert.equal(toc.length, 4);
    assert.deepEqual(
      toc.map((h) => ({ id: h.id, level: h.level, line: h.line })),
      [
        { id: '简介', level: 1, line: 4 },
        { id: '简介-1', level: 2, line: 5 },
        { id: '简介-2', level: 3, line: 6 },
        { id: 'english-heading', level: 2, line: 7 },
      ]
    );
    assert.match(html, /id="简介"/);
    assert.match(html, /id="简介-1"/);
    assert.match(html, /data-source-line="4"/);

    const outlineOnly = extractOutline(md);
    assert.deepEqual(outlineOnly, toc);
  });

  it('renders wikilinks with and without aliases', () => {
    const md = 'See [[02-渲染能力展示]] and [[guides/架构与原理|架构文档]], not `[[ignored]]`.';
    const { html } = renderMarkdown(md);

    assert.match(
      html,
      /<a href="#" class="md-wikilink" data-wikilink="02-渲染能力展示">02-渲染能力展示<\/a>/
    );
    assert.match(
      html,
      /<a href="#" class="md-wikilink" data-wikilink="guides\/架构与原理">架构文档<\/a>/
    );
    assert.match(html, /<code>\[\[ignored\]\]<\/code>/);
  });

  it('rewrites relative images, marks external links, and resolves relative .md links', () => {
    const md = [
      '![Diagram](../assets/sample.svg)',
      '[External](https://example.com)',
      '[Sibling](./02-demo.md)',
      '[Parent](../01-index.md#intro)',
    ].join('\n\n');

    const { html } = renderMarkdown(md, {
      basePath: 'guides/arch.md',
      resolveAssetUrl: (src, base) => `/api/asset?path=${resolveRelativePath(src, base)}`,
    });

    assert.match(html, /src="\/api\/asset\?path=assets\/sample\.svg"/);
    assert.match(html, /class="md-zoomable-img"/);
    assert.match(html, /href="https:\/\/example\.com" target="_blank" rel="noopener noreferrer"/);
    assert.match(html, /data-md-link="guides\/02-demo\.md"/);
    assert.match(html, /data-md-link="01-index\.md"/);
    assert.match(html, /data-md-hash="intro"/);
  });

  it('computes mixed Chinese + English reading stats accurately', () => {
    const md = '你好世界，这是一个测试文档。\nHello world from Markdown engine.';
    const { stats } = renderMarkdown(md);

    assert.equal(stats.cjkChars, 12);
    assert.equal(stats.words, 17); // 12 CJK + 5 English words
    assert.equal(stats.lines, 2);
    assert.equal(stats.readingTimeMin, 1);
    assert.ok(stats.chars > 0);
  });
});

describe('searchEngine & exportUtils & i18n & demo workspaceAdapter', () => {
  it('searchTextLines finds case-insensitive line matches with accurate offsets', () => {
    const content = '第一行 Markdown 测试\nSecond line markdown\nThird line';
    const matches = searchTextLines(content, 'markdown');
    assert.equal(matches.length, 2);
    assert.equal(matches[0].line, 1);
    assert.equal(matches[0].text.slice(matches[0].matchStart, matches[0].matchEnd), 'Markdown');
    assert.equal(matches[1].line, 2);
    assert.equal(matches[1].text.slice(matches[1].matchStart, matches[1].matchEnd), 'markdown');
  });

  it('fuzzyFilterFiles ranks exact/substring/fuzzy matches across nested trees', () => {
    const tree = [
      {
        name: 'guides',
        path: 'guides',
        type: 'dir',
        children: [
          { name: '架构与原理.md', path: 'guides/架构与原理.md', type: 'file' },
          { name: 'api-reference.md', path: 'guides/api-reference.md', type: 'file' },
        ],
      },
      { name: '01-欢迎使用.md', path: '01-欢迎使用.md', type: 'file' },
      { name: '02-渲染能力展示.md', path: '02-渲染能力展示.md', type: 'file' },
    ];

    const zhResults = fuzzyFilterFiles(tree, '架构');
    assert.equal(zhResults.length, 1);
    assert.equal(zhResults[0].path, 'guides/架构与原理.md');

    const fuzzyEn = fuzzyFilterFiles(tree, 'apiref');
    assert.equal(fuzzyEn.length, 1);
    assert.equal(fuzzyEn[0].path, 'guides/api-reference.md');

    const all = fuzzyFilterFiles(tree, '');
    assert.equal(all.length, 4);
  });

  it('buildStandaloneHtml embeds title, theme styles, and HTML content', () => {
    const doc = buildStandaloneHtml({
      title: '测试导出',
      html: '<h1>Hello</h1>',
      theme: 'dark',
    });
    assert.match(doc, /<!DOCTYPE html>/);
    assert.match(doc, /<title>测试导出<\/title>/);
    assert.match(doc, /#0d1117/);
    assert.match(doc, /<h1>Hello<\/h1>/);
  });

  it('i18n t() translates zh and en strings with variable interpolation', () => {
    assert.equal(t('view.reader', 'zh'), '阅读');
    assert.equal(t('view.reader', 'en'), 'Reader');
    assert.equal(t('status.readingTime', 'zh', { min: 3 }), '预计阅读 3 分钟');
    assert.equal(t('status.readingTime', 'en', { min: 3 }), '3 min read');
    assert.ok(Object.keys(STRINGS.zh).length > 50);
    assert.ok(Object.keys(STRINGS.en).length > 50);
  });

  it('workspaceAdapter loads demo vault cleanly in non-browser environment', async () => {
    const adapter = createWorkspaceAdapter();
    const info = await adapter.init();
    assert.equal(info.mode, 'demo');
    assert.equal(adapter.getMode(), 'demo');
    assert.equal(adapter.canWrite(), false);

    const tree = await adapter.getTree();
    assert.ok(Array.isArray(tree.nodes));
    assert.ok(tree.nodes.length >= 4);

    const doc = await adapter.readFile('02-渲染能力展示.md');
    assert.match(doc.content, /KaTeX/);

    const assetUrl = adapter.resolveAssetUrl('./assets/sample-diagram.svg', '02-渲染能力展示.md');
    assert.match(assetUrl, /^data:image\/svg\+xml/);

    const nestedAssetUrl = adapter.resolveAssetUrl('../assets/sample-diagram.svg', 'guides/架构与原理.md');
    assert.match(nestedAssetUrl, /^data:image\/svg\+xml/);

    const searchHits = await adapter.searchWorkspace('Mermaid');
    assert.ok(searchHits.length >= 1);
  });
});
