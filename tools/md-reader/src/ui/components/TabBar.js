import { icon, escapeHtml } from '../icons.js';

/**
 * Top Bar: Sidebar toggle, Multi-Tab Strip, View Mode Segmented Control,
 * Save, Quick Switcher, Find, Theme Cycle, Settings, Export, Zen, Outline, Lang, Shortcuts.
 */
export class TabBar {
  constructor(container, callbacks) {
    this.container = container;
    this.cb = callbacks;
    this.state = {
      tabs: [],
      activePath: null,
      viewMode: 'reader',
      sidebarOpen: true,
      outlineOpen: true,
      theme: 'light',
      resolvedTheme: 'light',
      canWrite: false,
      activeDirty: false,
      lang: 'zh',
      tr: (k, fb) => fb
    };
  }

  update(partial) {
    Object.assign(this.state, partial);
    this.render();
  }

  render() {
    const {
      tabs,
      activePath,
      viewMode,
      sidebarOpen,
      outlineOpen,
      resolvedTheme,
      canWrite,
      activeDirty,
      lang,
      tr
    } = this.state;

    const en = lang === 'en';
    const hasDoc = Boolean(activePath);

    const tabsHtml = tabs.length
      ? tabs.map((tab) => {
          const isActive = tab.path === activePath;
          const cleanTitle = (tab.name || tab.path.split('/').pop() || '').replace(/\.(md|markdown|mdx)$/i, '');
          return `
            <div class="tab-item ${isActive ? 'active' : ''}" data-tab-path="${escapeHtml(tab.path)}" title="${escapeHtml(tab.path)}" role="tab" aria-selected="${isActive}">
              <span class="tab-icon">${icon('fileText', 13)}</span>
              <span class="tab-title">${escapeHtml(cleanTitle)}</span>
              ${tab.dirty ? '<span class="tab-dirty-dot" title="未保存"></span>' : ''}
              <button class="tab-close" type="button" data-close-tab="${escapeHtml(tab.path)}" aria-label="${en ? 'Close tab' : '关闭标签'}">${icon('x', 12)}</button>
            </div>
          `;
        }).join('')
      : `<span class="tab-empty-hint">${escapeHtml(tr('noOpenTabs', en ? 'Open a Markdown file or folder to start reading' : '打开 Markdown 文件或文件夹开始阅读'))}</span>`;

    const themeIcon = resolvedTheme === 'dark' ? 'moon' : 'sun';

    this.container.innerHTML = `
      <div class="topbar-left">
        <button class="icon-btn ${sidebarOpen ? 'active' : ''}" data-cmd="toggle-sidebar" title="${escapeHtml(tr('toggleSidebar', en ? 'Toggle Sidebar (Ctrl+B)' : '切换侧边栏 (Ctrl+B)'))}">
          ${icon('sidebar', 16)}
        </button>
      </div>

      <div class="topbar-tabs-wrap" role="tablist">
        ${tabsHtml}
      </div>

      <div class="topbar-actions">
        ${activeDirty && canWrite ? `
          <button class="icon-btn primary" data-cmd="save" title="${escapeHtml(tr('save', en ? 'Save (Ctrl+S)' : '保存 (Ctrl+S)'))}">
            ${icon('save', 14)}
            <span>${en ? 'Save' : '保存'}</span>
          </button>
        ` : ''}

        <div class="segmented-control" role="group" aria-label="${en ? 'View Mode' : '视图模式'}">
          <button class="seg-btn ${viewMode === 'reader' ? 'active' : ''}" data-mode="reader" title="${en ? 'Reader Mode' : '阅读模式'}">
            ${icon('eye', 13)}
            <span class="seg-label">${escapeHtml(tr('modeReader', en ? 'Read' : '阅读'))}</span>
          </button>
          <button class="seg-btn ${viewMode === 'split' ? 'active' : ''}" data-mode="split" title="${en ? 'Split Editor & Preview' : '分屏编辑'}">
            ${icon('columns', 13)}
            <span class="seg-label">${escapeHtml(tr('modeSplit', en ? 'Split' : '分屏'))}</span>
          </button>
          <button class="seg-btn ${viewMode === 'source' ? 'active' : ''}" data-mode="source" title="${en ? 'Source Markdown' : '源码模式'}">
            ${icon('code', 13)}
            <span class="seg-label">${escapeHtml(tr('modeSource', en ? 'Source' : '源码'))}</span>
          </button>
        </div>

        <span class="topbar-divider"></span>

        <button class="icon-btn" data-cmd="quick-switch" title="${escapeHtml(tr('quickSwitch', en ? 'Quick Open (Ctrl+P)' : '快速切换文件 (Ctrl+P)'))}">
          ${icon('command', 15)}
        </button>
        <button class="icon-btn" data-cmd="find" title="${escapeHtml(tr('findInDoc', en ? 'Find in Document (Ctrl+F)' : '文档内查找 (Ctrl+F)'))}" ${hasDoc ? '' : 'disabled'}>
          ${icon('search', 15)}
        </button>
        <button class="icon-btn" data-cmd="cycle-theme" title="${escapeHtml(tr('cycleTheme', en ? 'Switch Theme' : '切换主题'))}">
          ${icon(themeIcon, 15)}
        </button>
        <button class="icon-btn" data-cmd="settings" title="${escapeHtml(tr('readingSettings', en ? 'Reading Settings' : '阅读与排版设置'))}">
          ${icon('sliders', 15)}
        </button>
        <button class="icon-btn" data-cmd="export" title="${escapeHtml(tr('export', en ? 'Export & Copy' : '导出与复制'))}" ${hasDoc ? '' : 'disabled'}>
          ${icon('download', 15)}
        </button>
        <button class="icon-btn" data-cmd="zen" title="${escapeHtml(tr('zenMode', en ? 'Zen Focus Mode' : '专注阅读模式'))}">
          ${icon('maximize', 15)}
        </button>
        <button class="icon-btn ${outlineOpen ? 'active' : ''}" data-cmd="toggle-outline" title="${escapeHtml(tr('toggleOutline', en ? 'Toggle Outline' : '切换大纲目录'))}">
          ${icon('outline', 16)}
        </button>

        <span class="topbar-divider"></span>

        <button class="icon-btn lang-badge" data-cmd="toggle-lang" title="${en ? 'Switch Language (中文 / EN)' : '切换语言 (中 / EN)'}">
          ${en ? 'EN' : '中'}
        </button>
        <button class="icon-btn" data-cmd="shortcuts" title="${escapeHtml(tr('shortcuts', en ? 'Keyboard Shortcuts (?)' : '快捷键指南 (?)'))}">
          ${icon('help', 15)}
        </button>
      </div>
    `;

    this._bindEvents();
  }

  _bindEvents() {
    this.container.querySelectorAll('.tab-item').forEach((el) => {
      const path = el.dataset.tabPath;
      el.addEventListener('click', (e) => {
        if (e.target.closest('.tab-close')) return;
        this.cb.onSelectTab?.(path);
      });
      // Middle-click to close
      el.addEventListener('auxclick', (e) => {
        if (e.button === 1) {
          e.preventDefault();
          this.cb.onCloseTab?.(path);
        }
      });
    });

    this.container.querySelectorAll('[data-close-tab]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.cb.onCloseTab?.(btn.dataset.closeTab);
      });
    });

    this.container.querySelectorAll('[data-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.cb.onSetViewMode?.(btn.dataset.mode);
      });
    });

    this.container.querySelectorAll('[data-cmd]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.cb.onCommand?.(btn.dataset.cmd, btn);
      });
    });
  }
}
