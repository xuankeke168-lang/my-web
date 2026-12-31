import 'katex/dist/katex.min.css';
import './ui/styles/tokens.css';
import './ui/styles/layout.css';
import './ui/styles/markdown.css';

import { renderMarkdown, renderMermaidBlocks } from './core/markdownEngine.js';
import { createWorkspaceAdapter } from './fs/workspaceAdapter.js';
import { highlightInContainer, fuzzyFilterFiles } from './fs/searchEngine.js';
import {
  exportStandaloneHtml,
  printDocument,
  copyRichText,
  copyRawMarkdown,
  toggleCheckboxInMarkdown
} from './fs/exportUtils.js';
import { t } from './i18n/strings.js';

import { icon, escapeHtml } from './ui/icons.js';
import { Sidebar } from './ui/components/Sidebar.js';
import { TabBar } from './ui/components/TabBar.js';
import { ReaderView } from './ui/components/ReaderView.js';
import { EditorPane } from './ui/components/EditorPane.js';
import { OutlinePanel } from './ui/components/OutlinePanel.js';
import { Modals } from './ui/components/Modals.js';

const STORAGE_KEYS = {
  settings: 'md_reader_settings_v1',
  recent: 'md_reader_recent_v1',
  scrolls: 'md_reader_scrolls_v1'
};

const DEFAULT_SETTINGS = {
  theme: 'light', // 'light' | 'dark' | 'sepia' | 'github' | 'auto'
  fontFamily: 'sans', // 'sans' | 'serif' | 'mono'
  fontSize: 16,
  lineHeight: 1.78,
  maxWidth: 'comfortable', // 'narrow' | 'comfortable' | 'wide' | 'full'
  lineNumbers: false,
  lang: 'zh',
  sidebarWidth: 268
};

const WIDTH_MAP = {
  narrow: '680px',
  comfortable: '820px',
  wide: '1040px',
  full: '100%'
};

const FONT_MAP = {
  sans: 'var(--font-sans)',
  serif: 'var(--font-serif)',
  mono: 'var(--font-mono)'
};

const THEME_CYCLE = ['light', 'dark', 'sepia', 'github'];

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private mode restrictions
  }
}

function findFirstFile(nodes) {
  if (!Array.isArray(nodes)) return null;
  for (const n of nodes) {
    if (n.type === 'file') return n.path;
  }
  for (const n of nodes) {
    if (n.type === 'dir' && n.children?.length) {
      const found = findFirstFile(n.children);
      if (found) return found;
    }
  }
  return null;
}

function flattenPaths(nodes, out = []) {
  if (!Array.isArray(nodes)) return out;
  for (const n of nodes) {
    if (n.type === 'file') out.push(n.path);
    else if (n.type === 'dir' && n.children?.length) flattenPaths(n.children, out);
  }
  return out;
}

function resolveRelPath(baseDocPath, relTarget) {
  const clean = String(relTarget || '').replace(/\\/g, '/').split('?')[0];
  if (!clean) return '';
  if (clean.startsWith('/')) return clean.slice(1);
  const baseParts = String(baseDocPath || '').split('/').slice(0, -1).filter(Boolean);
  const parts = [...baseParts, ...clean.split('/')];
  const stack = [];
  for (const p of parts) {
    if (!p || p === '.') continue;
    if (p === '..') stack.pop();
    else stack.push(p);
  }
  return stack.join('/');
}

class MarkdownReaderApp {
  constructor() {
    this.adapter = createWorkspaceAdapter();
    this.settings = { ...DEFAULT_SETTINGS, ...loadJson(STORAGE_KEYS.settings, {}) };
    this.recentFiles = loadJson(STORAGE_KEYS.recent, []);
    this.scrollPositions = loadJson(STORAGE_KEYS.scrolls, {});

    this.tree = [];
    this.tabs = []; // [{ path, name, content, savedContent, dirty, rendered }]
    this.activePath = null;
    this.viewMode = 'reader'; // 'reader' | 'split' | 'source'
    this.sidebarOpen = true;
    this.outlineOpen = true;
    this.zenMode = false;
    this.unsubscribeWatch = null;
    this.lastSelfSaveTs = 0;
    this.dragDepth = 0;

    // DOM elements
    this.shellEl = document.getElementById('app');
    this.topbarEl = document.getElementById('app-topbar');
    this.sidebarEl = document.getElementById('app-sidebar');
    this.sidebarResizerEl = document.getElementById('sidebar-resizer');
    this.splitResizerEl = document.getElementById('split-resizer');
    this.editorPaneEl = document.getElementById('editor-pane');
    this.readerPaneEl = document.getElementById('reader-pane');
    this.outlineEl = document.getElementById('app-outline');
    this.statusbarEl = document.getElementById('app-statusbar');
    this.progressFillEl = document.getElementById('reading-progress-fill');
    this.zenExitBtn = document.getElementById('zen-exit-btn');

    // Components
    this.modals = new Modals({
      modalRoot: document.getElementById('modal-root'),
      popoverRoot: document.getElementById('popover-root'),
      findBarHost: document.getElementById('find-bar-host'),
      dragOverlay: document.getElementById('drag-overlay'),
      toastRoot: document.getElementById('toast-root')
    });

    this.sidebar = new Sidebar(this.sidebarEl, {
      onOpenFolder: () => this.openFolder(),
      onOpenFile: () => this.openFile(),
      onNewFile: () => this.promptNewFile(),
      onRefresh: () => this.refreshTree(true),
      onLoadDemo: () => this.loadDemoVault(),
      onSelectFile: (path) => this.openDocument(path),
      onRenameFile: (path) => this.promptRenameFile(path),
      onDeleteFile: (path) => this.promptDeleteFile(path),
      onSearchWorkspace: (q) => this.adapter.searchWorkspace(q),
      onJumpToMatch: (path, line, query) => this.jumpToSearchMatch(path, line, query)
    });

    this.tabBar = new TabBar(this.topbarEl, {
      onSelectTab: (path) => this.switchTab(path),
      onCloseTab: (path) => this.closeTab(path),
      onSetViewMode: (mode) => this.setViewMode(mode),
      onCommand: (cmd, btn) => this.handleToolbarCommand(cmd, btn)
    });

    this.readerView = new ReaderView(this.readerPaneEl, {
      onOpenFolder: () => this.openFolder(),
      onOpenFile: () => this.openFile(),
      onLoadDemo: () => this.loadDemoVault(),
      onToggleCheckbox: (idx, checked) => this.handleCheckboxToggle(idx, checked),
      onOpenImageLightbox: (src, caption) =>
        this.modals.openLightbox({ type: 'image', src, caption, lang: this.settings.lang }),
      onOpenMermaidLightbox: (svgHtml, caption) =>
        this.modals.openLightbox({ type: 'mermaid', svgHtml, caption, lang: this.settings.lang }),
      onOpenWikilink: (target) => this.openWikilink(target),
      onOpenRelativeLink: (relPath, hash) => this.openRelativeLink(relPath, hash),
      onScrollSpy: (info) => this.handleReaderScrollSpy(info)
    });

    this.editorPane = new EditorPane(this.editorPaneEl, {
      onChange: (val) => this.handleEditorChange(val),
      onSave: () => this.saveActiveDocument(),
      onScroll: ({ scrollRatio }) => {
        if (this.viewMode === 'split') {
          this.readerView.setScrollRatio(scrollRatio);
        }
      }
    });

    this.outlinePanel = new OutlinePanel(this.outlineEl, {
      onSelectHeading: (id) => this.readerView.scrollToHeading(id)
    });

    this.tr = (key, fallback, vars) => {
      const val = t(key, this.settings.lang, vars);
      return val && val !== key ? val : fallback;
    };
  }

  async start() {
    this.applySettings();
    this.setupResizers();
    this.setupDragAndDrop();
    this.setupKeyboardShortcuts();
    this.setupSystemThemeListener();

    this.zenExitBtn.querySelector('.zen-exit-icon').innerHTML = icon('minimize', 14);
    this.zenExitBtn.addEventListener('click', () => this.setZenMode(false));

    await this.adapter.init();
    await this.refreshTree(false);
    this.bindWatch();

    const firstFile = findFirstFile(this.tree);
    if (firstFile) {
      await this.openDocument(firstFile);
    } else {
      this.renderAllChrome();
      this.readerView.renderEmpty(this.settings.lang, this.tr);
    }
  }

  getResolvedTheme() {
    if (this.settings.theme === 'auto') {
      return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    return this.settings.theme;
  }

  applySettings(reRenderDoc = false) {
    const resolvedTheme = this.getResolvedTheme();
    document.documentElement.setAttribute('data-theme', resolvedTheme);
    document.documentElement.lang = this.settings.lang === 'en' ? 'en' : 'zh-CN';

    const rootStyle = document.documentElement.style;
    rootStyle.setProperty('--md-font-family', FONT_MAP[this.settings.fontFamily] || FONT_MAP.sans);
    rootStyle.setProperty('--md-font-size', `${this.settings.fontSize}px`);
    rootStyle.setProperty('--md-line-height', String(this.settings.lineHeight));
    rootStyle.setProperty('--md-max-width', WIDTH_MAP[this.settings.maxWidth] || WIDTH_MAP.comfortable);
    rootStyle.setProperty('--sidebar-width', `${this.settings.sidebarWidth}px`);

    const en = this.settings.lang === 'en';
    this.zenExitBtn.querySelector('.zen-exit-label').textContent = en ? 'Exit Focus' : '退出专注';
    this.zenExitBtn.title = en ? 'Exit Zen Mode (Esc)' : '退出专注模式 (Esc)';

    saveJson(STORAGE_KEYS.settings, this.settings);
    this.renderAllChrome();

    if (reRenderDoc && this.getActiveTab()) {
      this.renderActiveDocument({ preserveScroll: true });
    }
  }

  updateSettings(patch) {
    const prevTheme = this.getResolvedTheme();
    const prevLineNumbers = this.settings.lineNumbers;
    const prevLang = this.settings.lang;
    Object.assign(this.settings, patch);
    const needDocRerender =
      this.getResolvedTheme() !== prevTheme ||
      this.settings.lineNumbers !== prevLineNumbers ||
      this.settings.lang !== prevLang;

    this.applySettings(needDocRerender);
    return { ...this.settings };
  }

  resetSettings() {
    this.settings = { ...DEFAULT_SETTINGS, lang: this.settings.lang };
    this.applySettings(true);
    this.modals.showToast(
      this.settings.lang === 'en' ? 'Reading settings reset to defaults' : '已恢复默认阅读设置',
      'info'
    );
    return { ...this.settings };
  }

  setupSystemThemeListener() {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!mq) return;
    mq.addEventListener?.('change', () => {
      if (this.settings.theme === 'auto') {
        this.applySettings(true);
      }
    });
  }

  bindWatch() {
    if (this.unsubscribeWatch) {
      this.unsubscribeWatch();
      this.unsubscribeWatch = null;
    }
    this.unsubscribeWatch = this.adapter.subscribeWatch(async (evt) => {
      // Ignore our own saves within 900ms
      if (Date.now() - this.lastSelfSaveTs < 900) return;

      await this.refreshTree(false);

      const changedPath = evt?.path;
      const active = this.getActiveTab();
      if (active && (!changedPath || changedPath === active.path) && !active.dirty) {
        try {
          const fresh = await this.adapter.readFile(active.path);
          if (fresh && fresh.content !== active.content) {
            active.content = fresh.content;
            active.savedContent = fresh.content;
            this.renderActiveDocument({ preserveScroll: true });
            this.modals.showToast(
              this.settings.lang === 'en' ? 'File updated externally' : '检测到文件外部变更，已自动刷新',
              'info'
            );
          }
        } catch {
          // File might have been deleted externally
        }
      }
    });
  }

  async refreshTree(showToast = false) {
    try {
      const res = await this.adapter.getTree();
      this.tree = Array.isArray(res) ? res : (res?.nodes || []);
      this.renderSidebar();
      if (showToast) {
        this.modals.showToast(
          this.settings.lang === 'en' ? 'Workspace refreshed' : '目录已刷新',
          'info',
          1500
        );
      }
    } catch (err) {
      console.error('[App] Failed to refresh tree:', err);
    }
  }

  getActiveTab() {
    return this.tabs.find((tab) => tab.path === this.activePath) || null;
  }

  async openDocument(relPath, options = {}) {
    if (!relPath) return;
    const existing = this.tabs.find((tab) => tab.path === relPath);
    if (existing) {
      this.activePath = existing.path;
      this.recordRecent(existing.path, existing.name);
      this.renderAllChrome();
      await this.renderActiveDocument({ restoreScrollTop: this.scrollPositions[existing.path] ?? 0 });
      if (options.hash) this.readerView.scrollToHeading(options.hash);
      else if (options.line) {
        this.readerView.scrollToLine(options.line);
        this.editorPane.scrollToLine(options.line);
      }
      return;
    }

    try {
      const file = await this.adapter.readFile(relPath);
      const tab = {
        path: file.path || relPath,
        name: file.name || relPath.split('/').pop(),
        content: file.content ?? '',
        savedContent: file.content ?? '',
        dirty: false,
        rendered: null
      };
      this.tabs.push(tab);
      this.activePath = tab.path;
      this.recordRecent(tab.path, tab.name);
      this.renderAllChrome();
      await this.renderActiveDocument({ restoreScrollTop: this.scrollPositions[tab.path] ?? 0 });
      if (options.hash) this.readerView.scrollToHeading(options.hash);
      else if (options.line) {
        this.readerView.scrollToLine(options.line);
        this.editorPane.scrollToLine(options.line);
      }
    } catch (err) {
      this.modals.showToast(
        this.settings.lang === 'en' ? `Cannot open file: ${relPath}` : `无法打开文件：${relPath}`,
        'error'
      );
      console.warn('[App] openDocument error:', err);
    }
  }

  async switchTab(path) {
    if (this.activePath === path) return;
    this.modals.closeFindBar();
    this.activePath = path;
    const tab = this.getActiveTab();
    if (tab) {
      this.recordRecent(tab.path, tab.name);
      this.renderAllChrome();
      await this.renderActiveDocument({ restoreScrollTop: this.scrollPositions[tab.path] ?? 0 });
    }
  }

  closeTab(path) {
    const idx = this.tabs.findIndex((tab) => tab.path === path);
    if (idx === -1) return;
    const tab = this.tabs[idx];

    const doClose = () => {
      this.tabs.splice(idx, 1);
      if (this.activePath === path) {
        this.modals.closeFindBar();
        const next = this.tabs[idx] || this.tabs[idx - 1] || null;
        this.activePath = next ? next.path : null;
        if (next) {
          this.renderAllChrome();
          this.renderActiveDocument({ restoreScrollTop: this.scrollPositions[next.path] ?? 0 });
        } else {
          this.renderAllChrome();
          this.outlinePanel.update({ toc: [], activeId: null, lang: this.settings.lang, tr: this.tr });
          this.readerView.renderEmpty(this.settings.lang, this.tr);
          this.editorPane.setState({ value: '', dirty: false, canWrite: this.adapter.canWrite(), lang: this.settings.lang });
        }
      } else {
        this.renderAllChrome();
      }
    };

    if (tab.dirty) {
      const en = this.settings.lang === 'en';
      this.modals.openConfirmDialog({
        title: en ? 'Unsaved Changes' : '未保存的更改',
        message: en
          ? `"${tab.name}" has unsaved changes. Close anyway?`
          : `“${tab.name}”有尚未保存的更改，确定关闭标签页吗？`,
        confirmLabel: en ? 'Close Without Saving' : '放弃更改并关闭',
        cancelLabel: en ? 'Cancel' : '取消',
        onConfirm: doClose
      });
    } else {
      doClose();
    }
  }

  async renderActiveDocument({ preserveScroll = false, restoreScrollTop = null } = {}) {
    const tab = this.getActiveTab();
    if (!tab) return;

    const resolvedTheme = this.getResolvedTheme();
    const rendered = renderMarkdown(tab.content, {
      basePath: tab.path,
      resolveAssetUrl: (src, base) => this.adapter.resolveAssetUrl(src, base),
      theme: resolvedTheme,
      lineNumbers: Boolean(this.settings.lineNumbers)
    });

    tab.rendered = rendered;

    // Update document title
    const cleanName = (tab.name || tab.path).replace(/\.(md|markdown|mdx)$/i, '');
    document.title = `${cleanName} · 墨阅`;

    // Sync EditorPane
    this.editorPane.setState({
      value: tab.content,
      dirty: tab.dirty,
      canWrite: this.adapter.canWrite(),
      lang: this.settings.lang
    });

    // Update OutlinePanel
    this.outlinePanel.update({
      toc: rendered.toc,
      activeId: rendered.toc?.[0]?.id || null,
      lang: this.settings.lang,
      tr: this.tr
    });

    // Update StatusBar
    this.renderStatusBar();

    // Render ReaderView (with async Mermaid rendering)
    await this.readerView.renderDocument({
      path: tab.path,
      html: rendered.html,
      frontmatter: rendered.frontmatter,
      hasMermaid: rendered.hasMermaid,
      resolvedTheme,
      renderMermaidBlocks,
      preserveScroll,
      restoreScrollTop,
      lang: this.settings.lang,
      tr: this.tr
    });
  }

  handleEditorChange(newValue) {
    const tab = this.getActiveTab();
    if (!tab) return;
    tab.content = newValue;
    tab.dirty = tab.content !== tab.savedContent;
    this.renderTabBar();
    this.renderActiveDocument({ preserveScroll: true });
  }

  async saveActiveDocument() {
    const tab = this.getActiveTab();
    if (!tab) return;
    const en = this.settings.lang === 'en';

    if (!this.adapter.canWrite()) {
      // 站点部署：内容库只读，保存请求没有意义，直接给出明确指引
      if (this.adapter.getMode() === 'server') {
        this.modals.showToast(
          en ? 'Content library is read-only — edit it in the repository' : '内容库只读：改内容请到仓库提交',
          'warning'
        );
        return;
      }
      // Save in memory session for demo/memory modes
      try {
        await this.adapter.saveFile(tab.path, tab.content);
        tab.savedContent = tab.content;
        tab.dirty = false;
        this.renderTabBar();
        this.editorPane.setState({ dirty: false });
        this.modals.showToast(en ? 'Saved to session memory' : '已保存到当前会话内存', 'success');
      } catch {
        this.modals.showToast(en ? 'Read-only mode: cannot write to disk' : '只读模式：无法写入磁盘', 'warning');
      }
      return;
    }

    try {
      this.lastSelfSaveTs = Date.now();
      await this.adapter.saveFile(tab.path, tab.content);
      tab.savedContent = tab.content;
      tab.dirty = false;
      this.renderTabBar();
      this.editorPane.setState({ dirty: false });
      this.modals.showToast(en ? `Saved ${tab.name}` : `已保存 ${tab.name}`, 'success', 1800);
    } catch (err) {
      this.modals.showToast(
        en ? `Save failed: ${err.message}` : `保存失败：${err.message}`,
        'error'
      );
    }
  }

  async handleCheckboxToggle(taskIndex, checked) {
    const tab = this.getActiveTab();
    if (!tab) return;
    const en = this.settings.lang === 'en';
    const updated = toggleCheckboxInMarkdown(tab.content, taskIndex, checked);
    if (updated === tab.content) return;

    tab.content = updated;
    tab.dirty = tab.content !== tab.savedContent;

    if (this.adapter.canWrite()) {
      try {
        this.lastSelfSaveTs = Date.now();
        await this.adapter.saveFile(tab.path, tab.content);
        tab.savedContent = tab.content;
        tab.dirty = false;
        this.modals.showToast(en ? 'Task updated & saved' : '待办状态已保存', 'success', 1500);
      } catch {
        this.modals.showToast(en ? 'Task updated (unsaved)' : '待办状态已更新（未保存）', 'warning', 1800);
      }
    } else {
      // 站点部署的内容库只读，跳过无意义的写入请求
      if (this.adapter.getMode() !== 'server') {
        try {
          await this.adapter.saveFile(tab.path, tab.content);
          tab.savedContent = tab.content;
          tab.dirty = false;
        } catch {
          // leave dirty
        }
      }
      this.modals.showToast(en ? 'Task status updated' : '已更新待办状态', 'info', 1400);
    }

    this.renderTabBar();
    this.renderActiveDocument({ preserveScroll: true });
  }

  openRelativeLink(relPath, hash = null) {
    const active = this.getActiveTab();
    const allPaths = flattenPaths(this.tree);
    const direct = allPaths.find((p) => p === relPath || p.toLowerCase() === relPath.toLowerCase());
    const resolved = direct || resolveRelPath(active?.path || '', relPath);
    const matched = allPaths.find((p) => p === resolved || p.toLowerCase() === resolved.toLowerCase());

    if (matched) {
      this.openDocument(matched, { hash });
    } else {
      this.modals.showToast(
        this.settings.lang === 'en' ? `Linked note not found: ${relPath}` : `未找到目标文档：${relPath}`,
        'warning'
      );
    }
  }

  openWikilink(target) {
    const allPaths = flattenPaths(this.tree);
    const needle = String(target || '').trim().toLowerCase().replace(/\.(md|markdown|mdx)$/i, '');
    const matched = allPaths.find((p) => {
      const noExt = p.toLowerCase().replace(/\.(md|markdown|mdx)$/i, '');
      const baseNoExt = noExt.split('/').pop();
      return noExt === needle || baseNoExt === needle;
    });

    if (matched) {
      this.openDocument(matched);
    } else {
      this.modals.showToast(
        this.settings.lang === 'en' ? `Wikilink not found: [[${target}]]` : `未找到双向链接文档：[[${target}]]`,
        'warning'
      );
    }
  }

  async jumpToSearchMatch(path, line, query) {
    await this.openDocument(path, { line });
    if (query && this.viewMode !== 'source') {
      this.modals.openFindBar({
        getContainer: () => this.readerView.getBodyElement(),
        highlightInContainer,
        initialQuery: query,
        lang: this.settings.lang
      });
    }
  }

  handleReaderScrollSpy({ progress, activeHeadingId, scrollTop, scrollRatio, notifySync }) {
    this.progressFillEl.style.width = `${Math.max(0, Math.min(100, progress))}%`;
    if (activeHeadingId) {
      this.outlinePanel.setActiveId(activeHeadingId);
    }
    if (this.activePath) {
      this.scrollPositions[this.activePath] = Math.round(scrollTop);
      clearTimeout(this._scrollSaveTimer);
      this._scrollSaveTimer = setTimeout(() => {
        saveJson(STORAGE_KEYS.scrolls, this.scrollPositions);
      }, 300);
    }
    if (notifySync && this.viewMode === 'split') {
      this.editorPane.setScrollRatio(scrollRatio);
    }
  }

  /* ------------------------------------------------------------------------
     Workspace Operations (Open Folder / File / New / Rename / Delete / Demo)
     ------------------------------------------------------------------------ */
  async openFolder() {
    const en = this.settings.lang === 'en';
    try {
      const res = await this.adapter.openFolderPicker();
      if (!res || res.cancelled || !res.ok) return;
      this.tabs = [];
      this.activePath = null;
      await this.refreshTree(false);
      this.bindWatch();
      this.modals.showToast(
        en ? `Opened folder: ${this.adapter.getRootName()}` : `已打开文件夹：${this.adapter.getRootName()}`,
        'success'
      );
      const first = res.openedPath || findFirstFile(this.tree);
      if (first) await this.openDocument(first);
      else {
        this.renderAllChrome();
        this.readerView.renderEmpty(this.settings.lang, this.tr);
      }
    } catch (err) {
      this.modals.showToast(en ? `Failed to open folder: ${err.message}` : `打开文件夹失败：${err.message}`, 'error');
    }
  }

  async openFile() {
    const en = this.settings.lang === 'en';
    try {
      const res = await this.adapter.openFilePicker();
      if (!res || res.cancelled || !res.ok) return;
      await this.refreshTree(false);
      this.bindWatch();
      const target = res.openedPath || res.path || findFirstFile(this.tree);
      if (target) {
        await this.openDocument(target);
        this.modals.showToast(en ? `Opened ${target}` : `已打开文件：${target}`, 'success');
      }
    } catch (err) {
      this.modals.showToast(en ? `Failed to open file: ${err.message}` : `打开文件失败：${err.message}`, 'error');
    }
  }

  async loadDemoVault() {
    const en = this.settings.lang === 'en';
    await this.adapter.loadDemoVault();
    this.tabs = [];
    this.activePath = null;
    await this.refreshTree(false);
    this.bindWatch();
    const first = findFirstFile(this.tree);
    if (first) await this.openDocument(first);
    this.modals.showToast(en ? 'Loaded Demo Vault' : '已载入内置示例库', 'info');
  }

  promptNewFile() {
    const en = this.settings.lang === 'en';
    this.modals.openInputDialog({
      title: en ? 'New Markdown Note' : '新建 Markdown 笔记',
      placeholder: en ? 'e.g. notes/ideas.md' : '例如：notes/新笔记.md',
      defaultValue: en ? 'untitled.md' : '新建笔记.md',
      confirmLabel: en ? 'Create' : '创建',
      cancelLabel: en ? 'Cancel' : '取消',
      onConfirm: async (rawName) => {
        const finalPath = /\.(md|markdown|mdx|txt)$/i.test(rawName) ? rawName : `${rawName}.md`;
        const title = finalPath.split('/').pop().replace(/\.(md|markdown|mdx|txt)$/i, '');
        const template = `---\ntitle: ${title}\ndate: ${new Date().toISOString().slice(0, 10)}\n---\n\n# ${title}\n\n`;
        try {
          this.lastSelfSaveTs = Date.now();
          await this.adapter.createFile(finalPath, template);
          await this.refreshTree(false);
          await this.openDocument(finalPath);
          this.setViewMode('split');
          this.editorPane.focus();
          this.modals.showToast(en ? `Created ${finalPath}` : `已创建 ${finalPath}`, 'success');
        } catch (err) {
          this.modals.showToast(en ? `Create failed: ${err.message}` : `创建失败：${err.message}`, 'error');
        }
      }
    });
  }

  promptRenameFile(oldPath) {
    const en = this.settings.lang === 'en';
    this.modals.openInputDialog({
      title: en ? 'Rename File' : '重命名文件',
      defaultValue: oldPath,
      confirmLabel: en ? 'Rename' : '重命名',
      cancelLabel: en ? 'Cancel' : '取消',
      onConfirm: async (newPath) => {
        if (newPath === oldPath) return;
        try {
          this.lastSelfSaveTs = Date.now();
          await this.adapter.renameFile(oldPath, newPath);
          const tab = this.tabs.find((item) => item.path === oldPath);
          if (tab) {
            tab.path = newPath;
            tab.name = newPath.split('/').pop();
          }
          if (this.activePath === oldPath) this.activePath = newPath;
          await this.refreshTree(false);
          this.renderAllChrome();
          this.modals.showToast(en ? `Renamed to ${newPath}` : `已重命名为 ${newPath}`, 'success');
        } catch (err) {
          this.modals.showToast(en ? `Rename failed: ${err.message}` : `重命名失败：${err.message}`, 'error');
        }
      }
    });
  }

  promptDeleteFile(targetPath) {
    const en = this.settings.lang === 'en';
    this.modals.openConfirmDialog({
      title: en ? 'Delete File' : '删除文件',
      message: en
        ? `Are you sure you want to delete "${targetPath}"? This cannot be undone.`
        : `确定要永久删除“${targetPath}”吗？此操作无法撤销。`,
      confirmLabel: en ? 'Delete' : '确认删除',
      cancelLabel: en ? 'Cancel' : '取消',
      onConfirm: async () => {
        try {
          this.lastSelfSaveTs = Date.now();
          await this.adapter.deleteFile(targetPath);
          const tab = this.tabs.find((item) => item.path === targetPath);
          if (tab) {
            tab.dirty = false;
            this.closeTab(targetPath);
          }
          await this.refreshTree(false);
          this.modals.showToast(en ? `Deleted ${targetPath}` : `已删除 ${targetPath}`, 'info');
        } catch (err) {
          this.modals.showToast(en ? `Delete failed: ${err.message}` : `删除失败：${err.message}`, 'error');
        }
      }
    });
  }

  /* ------------------------------------------------------------------------
     View Modes, Zen Mode, Toolbar Commands & Export
     ------------------------------------------------------------------------ */
  setViewMode(mode) {
    if (!['reader', 'split', 'source'].includes(mode)) return;
    this.viewMode = mode;
    this.shellEl.setAttribute('data-view-mode', mode);
    this.renderTabBar();
    if (mode === 'source' || mode === 'split') {
      const tab = this.getActiveTab();
      if (tab) {
        this.editorPane.setState({
          value: tab.content,
          dirty: tab.dirty,
          canWrite: this.adapter.canWrite(),
          lang: this.settings.lang
        });
      }
    }
  }

  setZenMode(enabled) {
    this.zenMode = Boolean(enabled);
    this.shellEl.classList.toggle('zen-mode', this.zenMode);
    if (this.zenMode) {
      this.modals.closePopover();
    }
  }

  handleToolbarCommand(cmd, btnEl) {
    const en = this.settings.lang === 'en';
    switch (cmd) {
      case 'toggle-sidebar':
        this.sidebarOpen = !this.sidebarOpen;
        this.sidebarEl.classList.toggle('collapsed', !this.sidebarOpen);
        this.renderTabBar();
        break;
      case 'toggle-outline':
        this.outlineOpen = !this.outlineOpen;
        this.outlineEl.classList.toggle('collapsed', !this.outlineOpen);
        this.renderTabBar();
        break;
      case 'save':
        this.saveActiveDocument();
        break;
      case 'quick-switch':
        this.modals.openQuickSwitcher({
          files: this.tree,
          fuzzyFilterFiles,
          onSelect: (path) => this.openDocument(path),
          lang: this.settings.lang
        });
        break;
      case 'find':
        if (this.viewMode === 'source') this.setViewMode('split');
        this.modals.openFindBar({
          getContainer: () => this.readerView.getBodyElement(),
          highlightInContainer,
          lang: this.settings.lang
        });
        break;
      case 'cycle-theme': {
        const current = this.getResolvedTheme();
        const nextIdx = (THEME_CYCLE.indexOf(current) + 1) % THEME_CYCLE.length;
        const nextTheme = THEME_CYCLE[nextIdx];
        this.updateSettings({ theme: nextTheme });
        const themeLabels = {
          light: en ? 'Light Paper' : '素雅纸白',
          dark: en ? 'Obsidian Dark' : '深邃暗夜',
          sepia: en ? 'Warm Sepia' : '护眼暖纸',
          github: 'GitHub'
        };
        this.modals.showToast(
          `${en ? 'Theme' : '主题'}：${themeLabels[nextTheme] || nextTheme}`,
          'info',
          1400
        );
        break;
      }
      case 'settings':
        this.modals.toggleSettingsPopover({
          anchorEl: btnEl,
          settings: this.settings,
          onChange: (patch) => this.updateSettings(patch),
          onReset: () => this.resetSettings(),
          lang: this.settings.lang
        });
        break;
      case 'export':
        this.modals.toggleExportPopover({
          anchorEl: btnEl,
          lang: this.settings.lang,
          onAction: (action) => this.handleExportAction(action)
        });
        break;
      case 'zen':
        this.setZenMode(!this.zenMode);
        break;
      case 'toggle-lang':
        this.updateSettings({ lang: this.settings.lang === 'zh' ? 'en' : 'zh' });
        break;
      case 'shortcuts':
        this.modals.openShortcutsModal(this.settings.lang);
        break;
    }
  }

  async handleExportAction(action) {
    const tab = this.getActiveTab();
    if (!tab) return;
    const en = this.settings.lang === 'en';
    const bodyEl = this.readerView.getBodyElement();

    if (action === 'html') {
      const title = tab.name.replace(/\.(md|markdown|mdx)$/i, '');
      exportStandaloneHtml({
        title,
        html: bodyEl ? bodyEl.innerHTML : (tab.rendered?.html || ''),
        theme: this.getResolvedTheme()
      });
      this.modals.showToast(en ? 'Exported standalone HTML' : '已导出独立 HTML 文件', 'success');
    } else if (action === 'print') {
      printDocument();
    } else if (action === 'copy-rich') {
      const ok = await copyRichText(bodyEl);
      this.modals.showToast(
        ok ? (en ? 'Copied rich text' : '已复制富文本到剪贴板') : (en ? 'Copy failed' : '复制失败'),
        ok ? 'success' : 'error'
      );
    } else if (action === 'copy-md') {
      const ok = await copyRawMarkdown(tab.content);
      this.modals.showToast(
        ok ? (en ? 'Copied raw Markdown' : '已复制原始 Markdown') : (en ? 'Copy failed' : '复制失败'),
        ok ? 'success' : 'error'
      );
    }
  }

  /* ------------------------------------------------------------------------
     Chrome Rendering Helpers
     ------------------------------------------------------------------------ */
  renderAllChrome() {
    this.renderSidebar();
    this.renderTabBar();
    this.renderStatusBar();
  }

  renderSidebar() {
    this.sidebar.update({
      rootName: this.adapter.getRootName(),
      mode: this.adapter.getMode(),
      canWrite: this.adapter.canWrite(),
      watchSupported: this.adapter.getWatchSupported(),
      tree: this.tree,
      activePath: this.activePath,
      recentFiles: this.recentFiles,
      lang: this.settings.lang,
      tr: this.tr
    });
  }

  renderTabBar() {
    const active = this.getActiveTab();
    this.tabBar.update({
      tabs: this.tabs,
      activePath: this.activePath,
      viewMode: this.viewMode,
      sidebarOpen: this.sidebarOpen,
      outlineOpen: this.outlineOpen,
      theme: this.settings.theme,
      resolvedTheme: this.getResolvedTheme(),
      canWrite: this.adapter.canWrite(),
      activeDirty: Boolean(active?.dirty),
      lang: this.settings.lang,
      tr: this.tr
    });
  }

  renderStatusBar() {
    const tab = this.getActiveTab();
    const en = this.settings.lang === 'en';
    const mode = this.adapter.getMode();

    const stats = tab?.rendered?.stats;
    const statsHtml = stats
      ? `
        <span class="status-chip">${en ? `${stats.words} words` : `${stats.words} 字`}</span>
        ${stats.cjkChars > 0 ? `<span class="status-chip">${en ? `CJK ${stats.cjkChars}` : `中文 ${stats.cjkChars}`}</span>` : ''}
        <span class="status-chip">${en ? `${stats.lines} lines` : `${stats.lines} 行`}</span>
        <span class="status-chip">${en ? `~${stats.readingTimeMin} min read` : `约 ${stats.readingTimeMin} 分钟阅读`}</span>
      `
      : '';

    const watchSupported = this.adapter.getWatchSupported();
    const watchHtml = mode === 'server'
      ? watchSupported
        ? `<span class="status-chip"><span class="mode-dot live"></span>${en ? 'Live Watch' : '实时监听中'}</span>`
        : `<span class="status-chip"><span class="mode-dot demo"></span>${en ? 'Read-only' : '只读模式'}</span>`
      : mode === 'fsa'
        ? `<span class="status-chip"><span class="mode-dot fsa"></span>${en ? 'Local Folder' : '本地直连'}</span>`
        : `<span class="status-chip"><span class="mode-dot demo"></span>${en ? 'Preview' : '预览模式'}</span>`;

    this.statusbarEl.innerHTML = `
      <div class="statusbar-left">
        <span class="status-path" title="${escapeHtml(tab?.path || '')}">${escapeHtml(tab?.path || (en ? 'No file selected' : '未选择文档'))}</span>
      </div>
      <div class="statusbar-right">
        ${statsHtml}
        ${watchHtml}
      </div>
    `;
  }

  recordRecent(path, name) {
    this.recentFiles = [
      { path, name },
      ...this.recentFiles.filter((r) => (typeof r === 'string' ? r : r.path) !== path)
    ].slice(0, 15);
    saveJson(STORAGE_KEYS.recent, this.recentFiles);
  }

  /* ------------------------------------------------------------------------
     Resizers, Drag & Drop, and Keyboard Shortcuts
     ------------------------------------------------------------------------ */
  setupResizers() {
    // Left Sidebar Width Resizer
    let resizingSidebar = false;
    this.sidebarResizerEl.addEventListener('mousedown', (e) => {
      e.preventDefault();
      resizingSidebar = true;
      this.sidebarResizerEl.classList.add('dragging');
      document.body.style.cursor = 'col-resize';
    });

    // Split Editor / Preview Resizer
    let resizingSplit = false;
    this.splitResizerEl.addEventListener('mousedown', (e) => {
      e.preventDefault();
      resizingSplit = true;
      this.splitResizerEl.classList.add('dragging');
      document.body.style.cursor = 'col-resize';
    });

    window.addEventListener('mousemove', (e) => {
      if (resizingSidebar) {
        const nextW = Math.max(180, Math.min(500, e.clientX));
        this.settings.sidebarWidth = Math.round(nextW);
        document.documentElement.style.setProperty('--sidebar-width', `${this.settings.sidebarWidth}px`);
      } else if (resizingSplit) {
        const panesRect = document.getElementById('stage-panes').getBoundingClientRect();
        const rel = e.clientX - panesRect.left;
        const pct = Math.max(22, Math.min(78, (rel / panesRect.width) * 100));
        this.editorPaneEl.style.width = `${pct}%`;
      }
    });

    window.addEventListener('mouseup', () => {
      if (resizingSidebar) {
        resizingSidebar = false;
        this.sidebarResizerEl.classList.remove('dragging');
        document.body.style.cursor = '';
        saveJson(STORAGE_KEYS.settings, this.settings);
      }
      if (resizingSplit) {
        resizingSplit = false;
        this.splitResizerEl.classList.remove('dragging');
        document.body.style.cursor = '';
      }
    });
  }

  setupDragAndDrop() {
    window.addEventListener('dragenter', (e) => {
      if (!e.dataTransfer?.types?.includes('Files')) return;
      e.preventDefault();
      this.dragDepth += 1;
      this.modals.setDragOverlay(true, this.settings.lang);
    });

    window.addEventListener('dragover', (e) => {
      if (!e.dataTransfer?.types?.includes('Files')) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
    });

    window.addEventListener('dragleave', () => {
      if (this.dragDepth > 0) this.dragDepth -= 1;
      if (this.dragDepth === 0) {
        this.modals.setDragOverlay(false, this.settings.lang);
      }
    });

    window.addEventListener('drop', async (e) => {
      e.preventDefault();
      this.dragDepth = 0;
      this.modals.setDragOverlay(false, this.settings.lang);
      if (!e.dataTransfer?.files?.length && !e.dataTransfer?.items?.length) return;

      const en = this.settings.lang === 'en';
      try {
        const res = await this.adapter.handleDrop(e.dataTransfer);
        if (!res || !res.ok) return;
        this.tabs = [];
        this.activePath = null;
        await this.refreshTree(false);
        this.bindWatch();
        const first = res.openedPath || findFirstFile(this.tree);
        if (first) await this.openDocument(first);
        this.modals.showToast(
          en ? `Loaded ${this.adapter.getRootName()}` : `已载入：${this.adapter.getRootName()}`,
          'success'
        );
      } catch (err) {
        this.modals.showToast(
          en ? `Drop failed: ${err.message}` : `拖放打开失败：${err.message}`,
          'error'
        );
      }
    });
  }

  setupKeyboardShortcuts() {
    window.addEventListener('keydown', (e) => {
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      const targetTag = e.target?.tagName?.toLowerCase();
      const isTyping = targetTag === 'input' || targetTag === 'textarea' || e.target?.isContentEditable;

      if (key === 'escape') {
        if (this.modals.activeModal) {
          this.modals.closeModal();
          return;
        }
        if (this.modals.activePopover) {
          this.modals.closePopover();
          return;
        }
        if (this.modals.findOpen) {
          this.modals.closeFindBar();
          return;
        }
        if (this.zenMode) {
          this.setZenMode(false);
          return;
        }
      }

      if (mod && (key === 'p' || key === 'k')) {
        e.preventDefault();
        this.handleToolbarCommand('quick-switch');
        return;
      }

      if (mod && e.shiftKey && key === 'f') {
        e.preventDefault();
        if (!this.sidebarOpen) {
          this.sidebarOpen = true;
          this.sidebarEl.classList.remove('collapsed');
          this.renderTabBar();
        }
        this.sidebar.setTab('search', true);
        return;
      }

      if (mod && !e.shiftKey && key === 'f') {
        e.preventDefault();
        if (this.getActiveTab()) {
          this.handleToolbarCommand('find');
        }
        return;
      }

      if (mod && key === 's') {
        e.preventDefault();
        this.saveActiveDocument();
        return;
      }

      if (mod && key === 'b') {
        e.preventDefault();
        this.handleToolbarCommand('toggle-sidebar');
        return;
      }

      if (mod && e.key === '\\') {
        e.preventDefault();
        this.handleToolbarCommand('toggle-outline');
        return;
      }

      if (mod && key === 'e') {
        e.preventDefault();
        const modes = ['reader', 'split', 'source'];
        const next = modes[(modes.indexOf(this.viewMode) + 1) % modes.length];
        this.setViewMode(next);
        return;
      }

      if ((mod && e.key === '/') || (!isTyping && !mod && e.key === '?')) {
        e.preventDefault();
        this.modals.openShortcutsModal(this.settings.lang);
      }
    });
  }
}

const app = new MarkdownReaderApp();
app.start();
