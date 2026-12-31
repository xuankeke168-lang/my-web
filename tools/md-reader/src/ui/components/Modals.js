import { icon, escapeHtml } from '../icons.js';

/**
 * Modals, Popovers, In-Doc Find Bar, Lightbox, Drag Overlay & Toast System.
 */
export class Modals {
  constructor({ modalRoot, popoverRoot, findBarHost, dragOverlay, toastRoot }) {
    this.modalRoot = modalRoot;
    this.popoverRoot = popoverRoot;
    this.findBarHost = findBarHost;
    this.dragOverlay = dragOverlay;
    this.toastRoot = toastRoot;

    this.activeModal = null;
    this.activePopover = null;
    this.activeFindController = null;
    this.findOpen = false;
    this._popoverOutsideHandler = null;
  }

  /* ------------------------------------------------------------------------
     Toast Notification System
     ------------------------------------------------------------------------ */
  showToast(message, type = 'info', duration = 2600) {
    const el = document.createElement('div');
    el.className = `toast-item ${type}`;
    el.innerHTML = `<span class="toast-dot"></span><span>${escapeHtml(message)}</span>`;
    this.toastRoot.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(6px)';
      el.style.transition = 'opacity 180ms ease, transform 180ms ease';
      setTimeout(() => el.remove(), 200);
    }, duration);
  }

  /* ------------------------------------------------------------------------
     Drag & Drop Full-Window Overlay
     ------------------------------------------------------------------------ */
  setDragOverlay(visible, lang = 'zh') {
    const en = lang === 'en';
    if (visible) {
      this.dragOverlay.innerHTML = `
        <div class="drag-overlay-box">
          ${icon('upload', 34)}
          <strong>${escapeHtml(en ? 'Drop Markdown Files or Folder Here' : '松开以打开 Markdown 文件或文件夹')}</strong>
          <span>${escapeHtml(en ? 'Supports .md files and local image folders' : '支持单个文档或整个本地文档目录（含图片）')}</span>
        </div>
      `;
      this.dragOverlay.classList.add('visible');
      this.dragOverlay.setAttribute('aria-hidden', 'false');
    } else {
      this.dragOverlay.classList.remove('visible');
      this.dragOverlay.setAttribute('aria-hidden', 'true');
    }
  }

  /* ------------------------------------------------------------------------
     Close Helpers
     ------------------------------------------------------------------------ */
  closeModal() {
    this.modalRoot.innerHTML = '';
    this.activeModal = null;
  }

  closePopover() {
    this.popoverRoot.innerHTML = '';
    this.activePopover = null;
    if (this._popoverOutsideHandler) {
      document.removeEventListener('mousedown', this._popoverOutsideHandler);
      this._popoverOutsideHandler = null;
    }
  }

  hasOpenOverlay() {
    return Boolean(this.activeModal || this.activePopover || this.findOpen);
  }

  /* ------------------------------------------------------------------------
     Quick File Switcher (Ctrl+P / Ctrl+K)
     ------------------------------------------------------------------------ */
  openQuickSwitcher({ files, fuzzyFilterFiles, onSelect, lang = 'zh' }) {
    this.closePopover();
    this.closeModal();
    this.activeModal = 'quick-switcher';
    const en = lang === 'en';
    let selectedIdx = 0;
    let currentItems = fuzzyFilterFiles(files, '');

    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = `
      <div class="modal-card" role="dialog" aria-modal="true" aria-label="${en ? 'Quick Open' : '快速切换文件'}">
        <div class="qs-input-wrap">
          ${icon('search', 16)}
          <input type="text" class="qs-input" placeholder="${escapeHtml(en ? 'Type a filename to open...' : '输入文件名快速跳转…')}" />
        </div>
        <div class="qs-list"></div>
        <div class="qs-footer">
          <span><kbd class="kbd">↑↓</kbd> ${en ? 'Navigate' : '选择'}</span>
          <span><kbd class="kbd">Enter</kbd> ${en ? 'Open' : '打开'}</span>
          <span><kbd class="kbd">Esc</kbd> ${en ? 'Close' : '关闭'}</span>
        </div>
      </div>
    `;

    const input = backdrop.querySelector('.qs-input');
    const listEl = backdrop.querySelector('.qs-list');

    const renderList = () => {
      if (!currentItems || currentItems.length === 0) {
        listEl.innerHTML = `<div class="sidebar-empty">${en ? 'No matching files' : '没有匹配的文件'}</div>`;
        return;
      }
      selectedIdx = Math.max(0, Math.min(selectedIdx, currentItems.length - 1));
      listEl.innerHTML = currentItems.slice(0, 40).map((item, idx) => `
        <div class="qs-item ${idx === selectedIdx ? 'selected' : ''}" data-qs-idx="${idx}">
          <div class="qs-item-main">
            ${icon('fileText', 14)}
            <span class="qs-item-name">${escapeHtml(item.name.replace(/\.(md|markdown|mdx)$/i, ''))}</span>
          </div>
          <span class="qs-item-path">${escapeHtml(item.path)}</span>
        </div>
      `).join('');

      listEl.querySelectorAll('.qs-item').forEach((row) => {
        row.addEventListener('click', () => {
          const item = currentItems[Number(row.dataset.qsIdx)];
          if (item) {
            this.closeModal();
            onSelect(item.path);
          }
        });
      });

      const activeRow = listEl.querySelector('.qs-item.selected');
      if (activeRow) {
        const top = activeRow.offsetTop;
        const bottom = top + activeRow.offsetHeight;
        if (top < listEl.scrollTop) listEl.scrollTop = top;
        else if (bottom > listEl.scrollTop + listEl.clientHeight) {
          listEl.scrollTop = bottom - listEl.clientHeight;
        }
      }
    };

    input.addEventListener('input', () => {
      currentItems = fuzzyFilterFiles(files, input.value.trim());
      selectedIdx = 0;
      renderList();
    });

    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (currentItems.length) {
          selectedIdx = (selectedIdx + 1) % Math.min(currentItems.length, 40);
          renderList();
        }
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (currentItems.length) {
          const len = Math.min(currentItems.length, 40);
          selectedIdx = (selectedIdx - 1 + len) % len;
          renderList();
        }
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const item = currentItems[selectedIdx];
        if (item) {
          this.closeModal();
          onSelect(item.path);
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        this.closeModal();
      }
    });

    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) this.closeModal();
    });

    this.modalRoot.appendChild(backdrop);
    renderList();
    input.focus();
  }

  /* ------------------------------------------------------------------------
     Floating In-Document Find Bar (Ctrl+F)
     ------------------------------------------------------------------------ */
  openFindBar({ getContainer, highlightInContainer, initialQuery = '', lang = 'zh' }) {
    const en = lang === 'en';
    this.findOpen = true;

    const existingInput = this.findBarHost.querySelector('.find-bar-input');
    if (existingInput) {
      if (initialQuery) {
        existingInput.value = initialQuery;
        existingInput.dispatchEvent(new Event('input'));
      }
      existingInput.focus();
      existingInput.select();
      return;
    }

    this.findBarHost.innerHTML = `
      <div class="find-bar" role="search">
        ${icon('search', 14)}
        <input type="text" class="find-bar-input" value="${escapeHtml(initialQuery)}" placeholder="${escapeHtml(en ? 'Find in document...' : '在文档中查找…')}" />
        <span class="find-bar-count" data-find-count>0 / 0</span>
        <button type="button" class="icon-btn" data-find-prev title="${en ? 'Previous (Shift+Enter)' : '上一个 (Shift+Enter)'}">${icon('chevronUp', 14)}</button>
        <button type="button" class="icon-btn" data-find-next title="${en ? 'Next (Enter)' : '下一个 (Enter)'}">${icon('chevronDown', 14)}</button>
        <button type="button" class="icon-btn" data-find-close title="${en ? 'Close (Esc)' : '关闭 (Esc)'}">${icon('x', 14)}</button>
      </div>
    `;

    const input = this.findBarHost.querySelector('.find-bar-input');
    const countEl = this.findBarHost.querySelector('[data-find-count]');

    const updateCount = () => {
      if (!this.activeFindController || this.activeFindController.count === 0) {
        countEl.textContent = '0 / 0';
      } else {
        const idx = (this.activeFindController.currentIndex ?? 0) + 1;
        countEl.textContent = `${idx} / ${this.activeFindController.count}`;
      }
    };

    const runFind = () => {
      if (this.activeFindController) {
        try { this.activeFindController.clear(); } catch { /* ignore */ }
        this.activeFindController = null;
      }
      const q = input.value;
      const targetEl = getContainer();
      if (q && targetEl) {
        this.activeFindController = highlightInContainer(targetEl, q);
      }
      updateCount();
    };

    input.addEventListener('input', runFind);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        if (this.activeFindController) {
          if (e.shiftKey) this.activeFindController.prev();
          else this.activeFindController.next();
          updateCount();
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        this.closeFindBar();
      }
    });

    this.findBarHost.querySelector('[data-find-prev]').addEventListener('click', () => {
      this.activeFindController?.prev();
      updateCount();
    });
    this.findBarHost.querySelector('[data-find-next]').addEventListener('click', () => {
      this.activeFindController?.next();
      updateCount();
    });
    this.findBarHost.querySelector('[data-find-close]').addEventListener('click', () => {
      this.closeFindBar();
    });

    if (initialQuery) runFind();
    input.focus();
    input.select();
  }

  closeFindBar() {
    if (this.activeFindController) {
      try { this.activeFindController.clear(); } catch { /* ignore */ }
      this.activeFindController = null;
    }
    this.findBarHost.innerHTML = '';
    this.findOpen = false;
  }

  /* ------------------------------------------------------------------------
     Reading & Typography Settings Popover
     ------------------------------------------------------------------------ */
  toggleSettingsPopover({ anchorEl, settings, onChange, onReset, lang = 'zh' }) {
    if (this.activePopover === 'settings') {
      this.closePopover();
      return;
    }
    this.closePopover();
    this.activePopover = 'settings';
    const en = lang === 'en';

    const panel = document.createElement('div');
    panel.className = 'popover-panel settings-popover';

    const themes = [
      { id: 'light', label: en ? 'Light' : '纸白', cls: 'swatch-light' },
      { id: 'dark', label: en ? 'Dark' : '暗夜', cls: 'swatch-dark' },
      { id: 'sepia', label: en ? 'Sepia' : '护眼', cls: 'swatch-sepia' },
      { id: 'github', label: 'GitHub', cls: 'swatch-github' },
      { id: 'auto', label: en ? 'Auto' : '自动', cls: 'swatch-auto' }
    ];

    const fonts = [
      { id: 'sans', label: en ? 'Sans' : '无衬线' },
      { id: 'serif', label: en ? 'Serif' : '衬线体' },
      { id: 'mono', label: en ? 'Mono' : '等宽体' }
    ];

    const widths = [
      { id: 'narrow', label: en ? 'Narrow' : '窄' },
      { id: 'comfortable', label: en ? 'Medium' : '适中' },
      { id: 'wide', label: en ? 'Wide' : '宽' },
      { id: 'full', label: en ? 'Full' : '全宽' }
    ];

    const renderContent = (s) => {
      panel.innerHTML = `
        <div class="popover-title-row">
          <span class="popover-title">${escapeHtml(en ? 'Reading & Typography' : '阅读与排版设置')}</span>
          <button type="button" class="popover-reset-btn" data-reset>${en ? 'Reset' : '恢复默认'}</button>
        </div>

        <div class="setting-group">
          <div class="setting-label-row"><span>${en ? 'Theme' : '主题风格'}</span></div>
          <div class="theme-swatches">
            ${themes.map((t) => `
              <button type="button" class="theme-swatch-btn ${s.theme === t.id ? 'active' : ''}" data-set-theme="${t.id}">
                <span class="swatch-circle ${t.cls}"></span>
                <span>${t.label}</span>
              </button>
            `).join('')}
          </div>
        </div>

        <div class="setting-group">
          <div class="setting-label-row"><span>${en ? 'Font Family' : '阅读字体'}</span></div>
          <div class="option-pills">
            ${fonts.map((f) => `
              <button type="button" class="option-pill ${s.fontFamily === f.id ? 'active' : ''}" data-set-font="${f.id}">${f.label}</button>
            `).join('')}
          </div>
        </div>

        <div class="setting-group">
          <div class="setting-label-row">
            <span>${en ? 'Font Size' : '正文字号'}</span>
            <span class="setting-value" data-val-fontsize>${s.fontSize}px</span>
          </div>
          <input type="range" class="setting-slider" min="14" max="22" step="1" value="${s.fontSize}" data-slider-fontsize />
        </div>

        <div class="setting-group">
          <div class="setting-label-row">
            <span>${en ? 'Line Height' : '段落行高'}</span>
            <span class="setting-value" data-val-lineheight>${Number(s.lineHeight).toFixed(2)}</span>
          </div>
          <input type="range" class="setting-slider" min="1.5" max="2.1" step="0.05" value="${s.lineHeight}" data-slider-lineheight />
        </div>

        <div class="setting-group">
          <div class="setting-label-row"><span>${en ? 'Content Width' : '版面宽度'}</span></div>
          <div class="option-pills">
            ${widths.map((w) => `
              <button type="button" class="option-pill ${s.maxWidth === w.id ? 'active' : ''}" data-set-width="${w.id}">${w.label}</button>
            `).join('')}
          </div>
        </div>

        <div class="toggle-row" data-toggle-linenums>
          <span>${en ? 'Code Line Numbers' : '代码块显示行号'}</span>
          <button type="button" class="toggle-switch ${s.lineNumbers ? 'on' : ''}" aria-pressed="${Boolean(s.lineNumbers)}"></button>
        </div>
      `;

      panel.querySelectorAll('[data-set-theme]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const updated = onChange({ theme: btn.dataset.setTheme });
          renderContent(updated);
        });
      });

      panel.querySelectorAll('[data-set-font]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const updated = onChange({ fontFamily: btn.dataset.setFont });
          renderContent(updated);
        });
      });

      panel.querySelectorAll('[data-set-width]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const updated = onChange({ maxWidth: btn.dataset.setWidth });
          renderContent(updated);
        });
      });

      const fsSlider = panel.querySelector('[data-slider-fontsize]');
      fsSlider?.addEventListener('input', () => {
        const val = Number(fsSlider.value);
        panel.querySelector('[data-val-fontsize]').textContent = `${val}px`;
        onChange({ fontSize: val });
      });

      const lhSlider = panel.querySelector('[data-slider-lineheight]');
      lhSlider?.addEventListener('input', () => {
        const val = Number(lhSlider.value);
        panel.querySelector('[data-val-lineheight]').textContent = val.toFixed(2);
        onChange({ lineHeight: val });
      });

      panel.querySelector('[data-toggle-linenums]')?.addEventListener('click', () => {
        const current = panel.querySelector('.toggle-switch').classList.contains('on');
        const updated = onChange({ lineNumbers: !current });
        renderContent(updated);
      });

      panel.querySelector('[data-reset]')?.addEventListener('click', () => {
        const updated = onReset();
        renderContent(updated);
      });
    };

    renderContent(settings);
    this._mountPopover(panel, anchorEl);
  }

  /* ------------------------------------------------------------------------
     Export Dropdown Menu
     ------------------------------------------------------------------------ */
  toggleExportPopover({ anchorEl, onAction, lang = 'zh' }) {
    if (this.activePopover === 'export') {
      this.closePopover();
      return;
    }
    this.closePopover();
    this.activePopover = 'export';
    const en = lang === 'en';

    const panel = document.createElement('div');
    panel.className = 'popover-panel dropdown-menu';
    panel.innerHTML = `
      <button type="button" class="dropdown-item" data-exp="html">
        <span class="dropdown-item-icon">${icon('fileCode', 15)}</span>
        <span>${escapeHtml(en ? 'Export Standalone HTML' : '导出独立 HTML 文件')}</span>
      </button>
      <button type="button" class="dropdown-item" data-exp="print">
        <span class="dropdown-item-icon">${icon('printer', 15)}</span>
        <span>${escapeHtml(en ? 'Print / Save as PDF' : '打印 / 另存为 PDF')}</span>
      </button>
      <div class="dropdown-sep"></div>
      <button type="button" class="dropdown-item" data-exp="copy-rich">
        <span class="dropdown-item-icon">${icon('copy', 15)}</span>
        <span>${escapeHtml(en ? 'Copy Rich Text' : '复制富文本（可粘贴至飞书/Word）')}</span>
      </button>
      <button type="button" class="dropdown-item" data-exp="copy-md">
        <span class="dropdown-item-icon">${icon('code', 15)}</span>
        <span>${escapeHtml(en ? 'Copy Raw Markdown' : '复制原始 Markdown')}</span>
      </button>
    `;

    panel.querySelectorAll('[data-exp]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.closePopover();
        onAction(btn.dataset.exp);
      });
    });

    this._mountPopover(panel, anchorEl);
  }

  _mountPopover(panel, anchorEl) {
    this.popoverRoot.appendChild(panel);
    const rect = anchorEl.getBoundingClientRect();
    const panelRect = panel.getBoundingClientRect();
    const top = Math.min(window.innerHeight - panelRect.height - 12, rect.bottom + 8);
    const left = Math.max(12, Math.min(window.innerWidth - panelRect.width - 12, rect.right - panelRect.width));
    panel.style.top = `${Math.max(12, top)}px`;
    panel.style.left = `${left}px`;

    setTimeout(() => {
      this._popoverOutsideHandler = (e) => {
        if (!panel.contains(e.target) && !anchorEl.contains(e.target)) {
          this.closePopover();
        }
      };
      document.addEventListener('mousedown', this._popoverOutsideHandler);
    }, 0);
  }

  /* ------------------------------------------------------------------------
     Keyboard Shortcuts Modal (? or Ctrl+/)
     ------------------------------------------------------------------------ */
  openShortcutsModal(lang = 'zh') {
    this.closePopover();
    this.closeModal();
    this.activeModal = 'shortcuts';
    const en = lang === 'en';

    const items = [
      [en ? 'Quick Open File' : '快速切换文件', 'Ctrl + P'],
      [en ? 'Find in Document' : '文档内查找', 'Ctrl + F'],
      [en ? 'Search Workspace' : '工作区全文搜索', 'Ctrl + Shift + F'],
      [en ? 'Save Document' : '保存当前文档', 'Ctrl + S'],
      [en ? 'Toggle Sidebar' : '显示 / 隐藏侧边栏', 'Ctrl + B'],
      [en ? 'Toggle Outline' : '显示 / 隐藏大纲目录', 'Ctrl + \\'],
      [en ? 'Cycle View Mode' : '切换阅读 / 分屏 / 源码', 'Ctrl + E'],
      [en ? 'Close Active Tab' : '关闭当前标签页', 'Ctrl + W'],
      [en ? 'Zen Focus Mode' : '切换专注阅读模式', 'F11 / Esc'],
      [en ? 'Shortcuts Guide' : '快捷键帮助', '? / Ctrl + /']
    ];

    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = `
      <div class="modal-card" role="dialog" aria-modal="true">
        <div class="modal-header">
          <h3>${escapeHtml(en ? 'Keyboard Shortcuts' : '键盘快捷键')}</h3>
          <button type="button" class="icon-btn" data-close-modal>${icon('x', 15)}</button>
        </div>
        <div class="modal-body">
          <div class="shortcuts-grid">
            ${items.map(([label, keys]) => `
              <div class="shortcut-row">
                <span>${escapeHtml(label)}</span>
                <kbd class="kbd">${escapeHtml(keys)}</kbd>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;

    backdrop.querySelector('[data-close-modal]').addEventListener('click', () => this.closeModal());
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) this.closeModal();
    });
    this.modalRoot.appendChild(backdrop);
  }

  /* ------------------------------------------------------------------------
     Custom Input / Confirm Dialog
     ------------------------------------------------------------------------ */
  openInputDialog({ title, placeholder = '', defaultValue = '', confirmLabel = '确定', cancelLabel = '取消', onConfirm }) {
    this.closePopover();
    this.closeModal();
    this.activeModal = 'dialog';

    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = `
      <div class="modal-card" style="width: min(420px, calc(100vw - 32px));" role="dialog" aria-modal="true">
        <div class="modal-header">
          <h3>${escapeHtml(title)}</h3>
          <button type="button" class="icon-btn" data-close-modal>${icon('x', 15)}</button>
        </div>
        <div class="modal-body">
          <form class="dialog-form">
            <input type="text" class="dialog-input" value="${escapeHtml(defaultValue)}" placeholder="${escapeHtml(placeholder)}" required />
            <div class="dialog-actions">
              <button type="button" class="btn-action" data-close-modal>${escapeHtml(cancelLabel)}</button>
              <button type="submit" class="btn-action primary">${escapeHtml(confirmLabel)}</button>
            </div>
          </form>
        </div>
      </div>
    `;

    const input = backdrop.querySelector('.dialog-input');
    const form = backdrop.querySelector('.dialog-form');
    backdrop.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => this.closeModal());
    });
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) this.closeModal();
    });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = input.value.trim();
      if (!val) return;
      this.closeModal();
      onConfirm(val);
    });

    this.modalRoot.appendChild(backdrop);
    input.focus();
    input.select();
  }

  openConfirmDialog({ title, message, confirmLabel = '确认删除', cancelLabel = '取消', onConfirm }) {
    this.closePopover();
    this.closeModal();
    this.activeModal = 'dialog';

    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = `
      <div class="modal-card" style="width: min(400px, calc(100vw - 32px));" role="dialog" aria-modal="true">
        <div class="modal-header">
          <h3>${escapeHtml(title)}</h3>
          <button type="button" class="icon-btn" data-close-modal>${icon('x', 15)}</button>
        </div>
        <div class="modal-body">
          <p style="margin: 0 0 18px; color: var(--text-secondary); line-height: 1.6;">${escapeHtml(message)}</p>
          <div class="dialog-actions">
            <button type="button" class="btn-action" data-close-modal>${escapeHtml(cancelLabel)}</button>
            <button type="button" class="btn-action primary" style="background: var(--status-danger); border-color: var(--status-danger);" data-confirm>${escapeHtml(confirmLabel)}</button>
          </div>
        </div>
      </div>
    `;

    backdrop.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => this.closeModal());
    });
    backdrop.querySelector('[data-confirm]').addEventListener('click', () => {
      this.closeModal();
      onConfirm();
    });
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) this.closeModal();
    });

    this.modalRoot.appendChild(backdrop);
  }

  /* ------------------------------------------------------------------------
     Zoomable & Pannable Lightbox (Images + Mermaid SVG)
     ------------------------------------------------------------------------ */
  openLightbox({ type = 'image', src = '', svgHtml = '', caption = '', lang = 'zh' }) {
    this.closePopover();
    this.closeModal();
    this.activeModal = 'lightbox';

    let scale = 1;
    let tx = 0;
    let ty = 0;
    let dragging = false;
    let startX = 0;
    let startY = 0;

    const backdrop = document.createElement('div');
    backdrop.className = 'lightbox-backdrop';
    backdrop.innerHTML = `
      <div class="lightbox-toolbar">
        <span class="lightbox-caption">${escapeHtml(caption)}</span>
        <div class="lightbox-controls">
          <button type="button" class="lightbox-btn" data-lb-out title="缩小">${icon('zoomOut', 15)}</button>
          <button type="button" class="lightbox-btn" data-lb-reset>100%</button>
          <button type="button" class="lightbox-btn" data-lb-in title="放大">${icon('zoomIn', 15)}</button>
          <button type="button" class="lightbox-btn" data-lb-close title="关闭 (Esc)">${icon('x', 15)}</button>
        </div>
      </div>
      <div class="lightbox-stage">
        <div class="lightbox-content">
          ${type === 'mermaid'
            ? `<div class="lightbox-mermaid-card">${svgHtml}</div>`
            : `<img src="${escapeHtml(src)}" alt="${escapeHtml(caption)}" />`}
        </div>
      </div>
    `;

    const stage = backdrop.querySelector('.lightbox-stage');
    const content = backdrop.querySelector('.lightbox-content');
    const resetBtn = backdrop.querySelector('[data-lb-reset]');

    const applyTransform = () => {
      content.style.transform = `translate(${tx}px, ${ty}px) scale(${scale})`;
      resetBtn.textContent = `${Math.round(scale * 100)}%`;
    };

    backdrop.querySelector('[data-lb-in]').addEventListener('click', () => {
      scale = Math.min(4, scale + 0.25);
      applyTransform();
    });
    backdrop.querySelector('[data-lb-out]').addEventListener('click', () => {
      scale = Math.max(0.4, scale - 0.25);
      applyTransform();
    });
    resetBtn.addEventListener('click', () => {
      scale = 1;
      tx = 0;
      ty = 0;
      applyTransform();
    });
    backdrop.querySelector('[data-lb-close]').addEventListener('click', () => this.closeModal());

    stage.addEventListener('wheel', (e) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.15 : -0.15;
      scale = Math.max(0.4, Math.min(4, scale + delta));
      applyTransform();
    }, { passive: false });

    stage.addEventListener('mousedown', (e) => {
      if (e.target === stage) {
        this.closeModal();
        return;
      }
      dragging = true;
      startX = e.clientX - tx;
      startY = e.clientY - ty;
      stage.classList.add('dragging');
    });

    const onMove = (e) => {
      if (!dragging) return;
      tx = e.clientX - startX;
      ty = e.clientY - startY;
      applyTransform();
    };
    const onUp = () => {
      dragging = false;
      stage.classList.remove('dragging');
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);

    // Cleanup global listeners when closed
    const origClose = this.closeModal.bind(this);
    this.closeModal = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      this.closeModal = origClose;
      origClose();
    };

    this.modalRoot.appendChild(backdrop);
  }
}
