import { icon, escapeHtml } from '../icons.js';

/**
 * Editorial Markdown Reader View:
 * - Collapsible YAML Frontmatter card
 * - Interactive GFM checkboxes
 * - Code block copy & wrap toggles
 * - Async Mermaid diagram rendering + full-screen Lightbox zoom
 * - Image Lightbox zoom
 * - Internal .md link, [[Wikilink]], and #anchor navigation
 * - Smooth scroll-spy & per-file scroll persistence (without scrollIntoView)
 */
export class ReaderView {
  constructor(container, callbacks) {
    this.container = container;
    this.cb = callbacks;
    this.currentPath = null;
    this.renderToken = 0;
    this.rafPending = false;
    this.ignoreNextScroll = false;
    this.lang = 'zh';
    this.tr = (k, fb) => fb;

    this._onScroll = this._handleScroll.bind(this);
    this.container.addEventListener('scroll', this._onScroll, { passive: true });
  }

  getBodyElement() {
    return this.container.querySelector('.md-body');
  }

  renderEmpty(lang = 'zh', tr = (k, fb) => fb) {
    this.lang = lang;
    this.tr = tr;
    this.currentPath = null;
    const en = lang === 'en';
    this.container.innerHTML = `
      <div class="reader-empty">
        <div class="reader-empty-mark">${icon('bookOpen', 26)}</div>
        <h2>${escapeHtml(en ? 'Ready to Read' : '墨阅 · 本地 Markdown 阅读器')}</h2>
        <p>${escapeHtml(en
          ? 'Open a local folder, pick a Markdown file, or drag & drop files anywhere on this window.'
          : '打开本地文件夹或 Markdown 文档，或直接将文件 / 文件夹拖拽到窗口中即可开始沉浸阅读。')}</p>
        <div class="reader-empty-actions">
          <button class="btn-action primary" data-empty-action="open-folder">
            ${icon('folderOpen', 15)}
            <span>${escapeHtml(en ? 'Open Folder' : '打开文件夹')}</span>
          </button>
          <button class="btn-action" data-empty-action="open-file">
            ${icon('fileText', 15)}
            <span>${escapeHtml(en ? 'Open File' : '打开文件')}</span>
          </button>
          <button class="btn-action" data-empty-action="load-demo">
            ${icon('bookOpen', 15)}
            <span>${escapeHtml(en ? 'Open Demo Vault' : '体验示例库')}</span>
          </button>
        </div>
      </div>
    `;

    this.container.querySelectorAll('[data-empty-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const act = btn.dataset.emptyAction;
        if (act === 'open-folder') this.cb.onOpenFolder?.();
        else if (act === 'open-file') this.cb.onOpenFile?.();
        else if (act === 'load-demo') this.cb.onLoadDemo?.();
      });
    });

    this.cb.onScrollSpy?.({ progress: 0, activeHeadingId: null, scrollTop: 0, scrollRatio: 0 });
  }

  async renderDocument({
    path,
    html,
    frontmatter,
    hasMermaid,
    resolvedTheme,
    renderMermaidBlocks,
    restoreScrollTop = null,
    preserveScroll = false,
    lang = 'zh',
    tr = (k, fb) => fb
  }) {
    this.lang = lang;
    this.tr = tr;
    const prevScroll = preserveScroll ? this.container.scrollTop : null;
    this.currentPath = path;
    const token = ++this.renderToken;

    const fmHtml = this._renderFrontmatterCard(frontmatter);

    this.container.innerHTML = `
      <div class="reader-article-shell">
        ${fmHtml}
        <article class="md-body">${html || ''}</article>
      </div>
    `;

    this._enhanceDom();

    // Restore scroll position
    if (prevScroll !== null) {
      this.ignoreNextScroll = true;
      this.container.scrollTop = prevScroll;
    } else if (typeof restoreScrollTop === 'number' && restoreScrollTop > 0) {
      this.ignoreNextScroll = true;
      this.container.scrollTop = restoreScrollTop;
    } else {
      this.ignoreNextScroll = true;
      this.container.scrollTop = 0;
    }

    // Emit initial scroll spy state
    requestAnimationFrame(() => {
      this.ignoreNextScroll = false;
      this._emitScrollSpy();
    });

    // Render Mermaid diagrams asynchronously if present
    const bodyEl = this.getBodyElement();
    if (bodyEl && (hasMermaid || bodyEl.querySelector('.mermaid-wrapper')) && typeof renderMermaidBlocks === 'function') {
      try {
        await renderMermaidBlocks(bodyEl, resolvedTheme);
        if (token !== this.renderToken) return;
        this._enhanceMermaidZoom(bodyEl);
      } catch (err) {
        console.warn('[ReaderView] Mermaid render warning:', err);
      }
    }
  }

  _renderFrontmatterCard(fm) {
    if (!fm || typeof fm !== 'object') return '';
    const entries = Object.entries(fm).filter(([, v]) => v !== undefined && v !== null && v !== '');
    if (entries.length === 0) return '';

    const en = this.lang === 'en';
    const tags = Array.isArray(fm.tags)
      ? fm.tags
      : typeof fm.tags === 'string' && fm.tags.trim()
        ? fm.tags.split(',').map((s) => s.trim()).filter(Boolean)
        : [];

    const summaryTitle = fm.title
      ? String(fm.title)
      : (en ? 'Document Metadata' : '文档属性');

    const dateBadge = fm.date
      ? `<span class="md-fm-tag" style="background: var(--bg-surface); color: var(--text-secondary); border: 1px solid var(--border-hairline);">${escapeHtml(String(fm.date))}</span>`
      : '';

    const tagsHtml = tags.slice(0, 5)
      .map((t) => `<span class="md-fm-tag">#${escapeHtml(String(t))}</span>`)
      .join('');

    const rowsHtml = entries.map(([k, v]) => {
      const displayVal = Array.isArray(v)
        ? v.map((item) => `<span class="md-fm-tag">${escapeHtml(String(item))}</span>`).join(' ')
        : escapeHtml(String(v));
      return `<dt class="md-fm-key">${escapeHtml(k)}</dt><dd class="md-fm-val">${displayVal}</dd>`;
    }).join('');

    return `
      <div class="md-frontmatter-card" data-fm-card>
        <button type="button" class="md-fm-header" aria-expanded="false">
          <span class="md-fm-title-block">
            <span class="md-fm-chevron">${icon('chevronRight', 13)}</span>
            ${icon('tag', 13)}
            <span>${escapeHtml(summaryTitle)}</span>
          </span>
          <span class="md-fm-summary-tags">${dateBadge}${tagsHtml}</span>
        </button>
        <div class="md-fm-body">
          <dl class="md-fm-grid">${rowsHtml}</dl>
        </div>
      </div>
    `;
  }

  _enhanceDom() {
    const en = this.lang === 'en';

    // Frontmatter toggle
    const fmCard = this.container.querySelector('[data-fm-card]');
    if (fmCard) {
      const header = fmCard.querySelector('.md-fm-header');
      header?.addEventListener('click', () => {
        const expanded = fmCard.classList.toggle('expanded');
        header.setAttribute('aria-expanded', String(expanded));
      });
    }

    const body = this.getBodyElement();
    if (!body) return;

    // Interactive GFM task checkboxes
    body.querySelectorAll('input.md-task-checkbox').forEach((checkbox, fallbackIdx) => {
      checkbox.disabled = false;
      const idx = checkbox.dataset.taskIndex !== undefined
        ? Number(checkbox.dataset.taskIndex)
        : fallbackIdx;
      checkbox.addEventListener('change', () => {
        this.cb.onToggleCheckbox?.(idx, checkbox.checked);
      });
    });

    // Code blocks: Copy & Wrap buttons
    body.querySelectorAll('.md-code-block').forEach((block) => {
      const copyBtn = block.querySelector('.md-code-copy-btn');
      const wrapBtn = block.querySelector('.md-code-wrap-btn');

      if (copyBtn) {
        copyBtn.innerHTML = `${icon('copy', 12)}<span>${en ? 'Copy' : '复制'}</span>`;
        copyBtn.title = en ? 'Copy code' : '复制代码';
        copyBtn.addEventListener('click', async () => {
          const codeText = this._extractCodeText(block);
          try {
            await navigator.clipboard.writeText(codeText);
          } catch {
            this._fallbackCopyText(codeText);
          }
          const orig = copyBtn.innerHTML;
          copyBtn.classList.add('copied');
          copyBtn.innerHTML = `${icon('check', 12)}<span>${en ? 'Copied ✓' : '已复制 ✓'}</span>`;
          setTimeout(() => {
            copyBtn.classList.remove('copied');
            copyBtn.innerHTML = orig;
          }, 1800);
        });
      }

      if (wrapBtn) {
        wrapBtn.innerHTML = `${icon('wrapText', 12)}<span>${en ? 'Wrap' : '换行'}</span>`;
        wrapBtn.title = en ? 'Toggle line wrap' : '切换自动换行';
        wrapBtn.addEventListener('click', () => {
          const wrapped = block.classList.toggle('wrapped');
          wrapBtn.classList.toggle('active', wrapped);
        });
      }
    });

    // Images -> Lightbox
    body.querySelectorAll('img').forEach((img) => {
      img.classList.add('md-zoomable-img');
      img.addEventListener('click', () => {
        this.cb.onOpenImageLightbox?.(img.src, img.alt || img.title || '');
      });
    });

    // Links: Wikilinks, internal .md links, and in-page #anchors
    body.querySelectorAll('a').forEach((a) => {
      if (a.classList.contains('md-wikilink') || a.dataset.wikilink) {
        a.addEventListener('click', (e) => {
          e.preventDefault();
          const target = a.dataset.wikilink || a.textContent.trim();
          this.cb.onOpenWikilink?.(target);
        });
        return;
      }

      if (a.dataset.mdLink) {
        a.addEventListener('click', (e) => {
          e.preventDefault();
          const hash = a.dataset.mdHash ? decodeURIComponent(a.dataset.mdHash) : null;
          this.cb.onOpenRelativeLink?.(a.dataset.mdLink, hash);
        });
        return;
      }

      const href = a.getAttribute('href') || '';
      if (href.startsWith('#') && href.length > 1) {
        a.addEventListener('click', (e) => {
          e.preventDefault();
          const targetId = decodeURIComponent(href.slice(1));
          this.scrollToHeading(targetId);
        });
      } else if (/\.md(#.*)?$/i.test(href) && !/^https?:\/\//i.test(href)) {
        a.addEventListener('click', (e) => {
          e.preventDefault();
          const [relFile, hash] = href.split('#');
          this.cb.onOpenRelativeLink?.(relFile, hash ? decodeURIComponent(hash) : null);
        });
      }
    });

    // Ensure Mermaid zoom buttons are wired even before/after async render
    this._enhanceMermaidZoom(body);
  }

  _enhanceMermaidZoom(bodyEl) {
    const en = this.lang === 'en';
    bodyEl.querySelectorAll('.mermaid-wrapper').forEach((wrapper) => {
      let toolbar = wrapper.querySelector('.mermaid-toolbar');
      if (!toolbar) {
        toolbar = document.createElement('div');
        toolbar.className = 'mermaid-toolbar';
        wrapper.prepend(toolbar);
      }

      let zoomBtn = toolbar.querySelector('.mermaid-zoom-btn');
      if (!zoomBtn) {
        if (!toolbar.querySelector('.mermaid-toolbar-label') && !toolbar.querySelector('.mermaid-label')) {
          const label = document.createElement('span');
          label.className = 'mermaid-toolbar-label';
          label.textContent = 'mermaid';
          toolbar.appendChild(label);
        }
        zoomBtn = document.createElement('button');
        zoomBtn.type = 'button';
        zoomBtn.className = 'mermaid-zoom-btn';
        toolbar.appendChild(zoomBtn);
      }

      zoomBtn.innerHTML = `${icon('maximize', 12)}<span>${en ? 'Zoom' : '放大查看'}</span>`;
      zoomBtn.title = en ? 'Zoom diagram' : '放大查看图表';

      if (!zoomBtn.dataset.boundZoom) {
        zoomBtn.dataset.boundZoom = '1';
        zoomBtn.addEventListener('click', () => {
          const svg = wrapper.querySelector('.mermaid-render svg');
          if (svg) {
            this.cb.onOpenMermaidLightbox?.(svg.outerHTML, en ? 'Mermaid Diagram' : 'Mermaid 图表');
          }
        });
      }
    });
  }

  _extractCodeText(block) {
    const codeEl = block.querySelector('pre code') || block.querySelector('pre');
    if (!codeEl) return '';
    // Clone and strip any line number elements so copied code is spotless
    const clone = codeEl.cloneNode(true);
    clone.querySelectorAll('.code-line-num, .line-number').forEach((el) => el.remove());
    return clone.textContent || '';
  }

  _fallbackCopyText(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
  }

  scrollToHeading(id) {
    const body = this.getBodyElement();
    if (!body || !id) return;
    const target = body.querySelector(`[id="${CSS.escape(id)}"]`);
    if (!target) return;
    this._scrollElementIntoPane(target, 24);
  }

  scrollToLine(line) {
    const body = this.getBodyElement();
    if (!body || !line) return;
    const blocks = Array.from(body.querySelectorAll('[data-source-line]'));
    if (blocks.length === 0) return;
    let best = blocks[0];
    for (const el of blocks) {
      const elLine = Number(el.dataset.sourceLine);
      if (elLine <= line) best = el;
      else break;
    }
    this._scrollElementIntoPane(best, 32);
  }

  setScrollRatio(ratio) {
    const maxScroll = Math.max(0, this.container.scrollHeight - this.container.clientHeight);
    this.ignoreNextScroll = true;
    this.container.scrollTop = maxScroll * Math.max(0, Math.min(1, ratio));
    requestAnimationFrame(() => {
      this.ignoreNextScroll = false;
    });
  }

  _scrollElementIntoPane(el, offset = 24) {
    const containerRect = this.container.getBoundingClientRect();
    const targetRect = el.getBoundingClientRect();
    const top = Math.max(0, targetRect.top - containerRect.top + this.container.scrollTop - offset);
    this.container.scrollTo({ top, behavior: 'smooth' });
  }

  _handleScroll() {
    if (this.rafPending) return;
    this.rafPending = true;
    requestAnimationFrame(() => {
      this.rafPending = false;
      this._emitScrollSpy(!this.ignoreNextScroll);
    });
  }

  _emitScrollSpy(notifySync = true) {
    const scrollTop = this.container.scrollTop;
    const maxScroll = Math.max(1, this.container.scrollHeight - this.container.clientHeight);
    const scrollRatio = Math.max(0, Math.min(1, scrollTop / maxScroll));
    const progress = this.container.scrollHeight <= this.container.clientHeight ? 0 : scrollRatio * 100;

    // Detect active heading
    const body = this.getBodyElement();
    let activeHeadingId = null;
    if (body) {
      const headings = body.querySelectorAll('h1[id], h2[id], h3[id], h4[id]');
      const containerTop = this.container.getBoundingClientRect().top;
      for (const h of headings) {
        const relTop = h.getBoundingClientRect().top - containerTop;
        if (relTop <= 84) {
          activeHeadingId = h.id;
        } else {
          break;
        }
      }
      if (!activeHeadingId && headings.length > 0) {
        activeHeadingId = headings[0].id;
      }
    }

    this.cb.onScrollSpy?.({
      progress,
      activeHeadingId,
      scrollTop,
      scrollRatio,
      notifySync
    });
  }
}
