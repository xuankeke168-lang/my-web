import { icon, escapeHtml } from '../icons.js';

/**
 * Left Sidebar: File Tree, Recent Files, Workspace Full-Text Search & Mode Badge.
 */
export class Sidebar {
  constructor(container, callbacks) {
    this.container = container;
    this.cb = callbacks;
    this.activeTab = 'files'; // 'files' | 'recent' | 'search'
    this.expandedDirs = new Set();
    this.searchQuery = '';
    this.searchResults = null;
    this.searching = false;
    this.searchTimer = null;
    this.state = {
      rootName: 'Demo Vault',
      mode: 'demo',
      canWrite: false,
      watchSupported: true,
      tree: [],
      activePath: null,
      recentFiles: [],
      lang: 'zh',
      tr: (k, fb) => fb
    };
  }

  update(partialState) {
    const prevTree = this.state.tree;
    Object.assign(this.state, partialState);

    // Auto-expand top-level directories on first load of a new tree
    if (partialState.tree && partialState.tree !== prevTree) {
      for (const node of this.state.tree) {
        if (node.type === 'dir') {
          this.expandedDirs.add(node.path);
        }
      }
    }

    this.render();
  }

  setTab(tab, focusSearch = false) {
    this.activeTab = tab;
    this.render();
    if (tab === 'search' && focusSearch) {
      const input = this.container.querySelector('.ws-search-input');
      if (input) {
        input.focus();
        input.select();
      }
    }
  }

  collapseAll() {
    this.expandedDirs.clear();
    this.render();
  }

  render() {
    const { rootName, mode, canWrite, watchSupported, activePath, lang, tr } = this.state;

    const modeMeta = this._getModeBadge(mode, tr, { canWrite, watchSupported });

    this.container.innerHTML = `
      <div class="sidebar-brand">
        <div class="sidebar-root-name" title="${escapeHtml(rootName)}">
          <span class="sidebar-root-icon">${icon('bookOpen', 15)}</span>
          <span>${escapeHtml(rootName)}</span>
        </div>
      </div>

      <div class="sidebar-toolbar">
        <button class="icon-btn" data-action="open-folder" title="${escapeHtml(tr('openFolder', lang === 'en' ? 'Open Folder' : '打开文件夹'))}">
          ${icon('folderOpen', 15)}
        </button>
        <button class="icon-btn" data-action="open-file" title="${escapeHtml(tr('openFile', lang === 'en' ? 'Open File' : '打开文件'))}">
          ${icon('fileText', 15)}
        </button>
        <button class="icon-btn" data-action="new-file" title="${escapeHtml(tr('newNote', lang === 'en' ? 'New Note' : '新建笔记'))}" ${canWrite ? '' : 'disabled'}>
          ${icon('filePlus', 15)}
        </button>
        <button class="icon-btn" data-action="refresh" title="${escapeHtml(tr('refreshTree', lang === 'en' ? 'Refresh' : '刷新目录'))}">
          ${icon('refresh', 14)}
        </button>
        <button class="icon-btn" data-action="collapse-all" title="${escapeHtml(tr('collapseAll', lang === 'en' ? 'Collapse All' : '全部折叠'))}">
          ${icon('collapseAll', 14)}
        </button>
      </div>

      <div class="sidebar-tabs" role="tablist">
        <button class="sidebar-tab-btn ${this.activeTab === 'files' ? 'active' : ''}" data-tab="files" role="tab" aria-selected="${this.activeTab === 'files'}">
          ${icon('folder', 13)}
          <span>${escapeHtml(tr('tabFiles', lang === 'en' ? 'Files' : '文件'))}</span>
        </button>
        <button class="sidebar-tab-btn ${this.activeTab === 'recent' ? 'active' : ''}" data-tab="recent" role="tab" aria-selected="${this.activeTab === 'recent'}">
          ${icon('clock', 13)}
          <span>${escapeHtml(tr('tabRecent', lang === 'en' ? 'Recent' : '最近'))}</span>
        </button>
        <button class="sidebar-tab-btn ${this.activeTab === 'search' ? 'active' : ''}" data-tab="search" role="tab" aria-selected="${this.activeTab === 'search'}">
          ${icon('search', 13)}
          <span>${escapeHtml(tr('tabSearch', lang === 'en' ? 'Search' : '搜索'))}</span>
        </button>
      </div>

      <div class="sidebar-body">
        ${this._renderBody(activePath)}
      </div>

      <div class="sidebar-footer">
        <div class="mode-pill" title="${escapeHtml(modeMeta.tip)}">
          <span class="mode-dot ${modeMeta.dotClass}"></span>
          <span>${escapeHtml(modeMeta.label)}</span>
        </div>
        ${mode !== 'demo' ? `<button class="popover-reset-btn" data-action="load-demo" title="${escapeHtml(lang === 'en' ? 'Load Demo Vault' : '加载示例文档')}">${lang === 'en' ? 'Demo' : '示例'}</button>` : ''}
      </div>
    `;

    this._bindEvents();
  }

  _getModeBadge(mode, tr, opts = {}) {
    const en = this.state.lang === 'en';
    const { canWrite = true, watchSupported = true } = opts;
    if (mode === 'server') {
      // 只读服务端（如站点部署的无状态运行时）：标签必须如实反映
      if (!canWrite) {
        return {
          dotClass: watchSupported ? 'live' : 'demo',
          label: tr('modeServerReadOnly', en ? 'Content Library · Read-only' : '内容库 · 只读'),
          tip: en
            ? 'Content library is mounted read-only; edit it in the repository'
            : '内容库以只读方式挂载，改内容请在仓库提交'
        };
      }
      return {
        dotClass: 'live',
        label: tr('modeServer', en ? 'Local Server · Live' : '本地服务 · 实时监听'),
        tip: en ? 'Connected to local Node server with live file watch' : '已连接本地服务，支持实时保存与文件变更监听'
      };
    }
    if (mode === 'fsa') {
      return {
        dotClass: 'fsa',
        label: tr('modeFsa', en ? 'Local Folder' : '本地文件夹'),
        tip: en ? 'Browser File System Access API' : '浏览器本地文件夹直连读写'
      };
    }
    if (mode === 'memory') {
      return {
        dotClass: 'fsa',
        label: tr('modeMemory', en ? 'Browser Memory' : '内存工作区'),
        tip: en ? 'Loaded via drag & drop or file picker' : '通过拖拽或文件选择载入'
      };
    }
    return {
      dotClass: 'demo',
      label: tr('modeDemo', en ? 'Demo Vault' : '内置示例库'),
      tip: en ? 'Built-in sample documents' : '内置示例文档库，可随时打开本地文件夹'
    };
  }

  _renderBody(activePath) {
    if (this.activeTab === 'files') {
      return this._renderTreePanel(activePath);
    }
    if (this.activeTab === 'recent') {
      return this._renderRecentPanel(activePath);
    }
    return this._renderSearchPanel();
  }

  _renderTreePanel(activePath) {
    const { tree, lang } = this.state;
    if (!tree || tree.length === 0) {
      return `
        <div class="sidebar-empty">
          <div>${lang === 'en' ? 'No Markdown files found.' : '当前目录暂无 Markdown 文档'}</div>
          <button class="sidebar-empty-action" data-action="open-folder">
            ${icon('folderOpen', 14)}
            <span>${lang === 'en' ? 'Open Local Folder' : '打开本地文件夹'}</span>
          </button>
        </div>
      `;
    }
    return `<ul class="tree-list" role="tree">${this._renderNodes(tree, 0, activePath)}</ul>`;
  }

  _renderNodes(nodes, depth, activePath) {
    const { canWrite, lang } = this.state;
    return nodes.map((node) => {
      const padLeft = 8 + depth * 15;
      if (node.type === 'dir') {
        const expanded = this.expandedDirs.has(node.path);
        const childrenHtml = expanded && node.children?.length
          ? `<ul class="tree-list" role="group">${this._renderNodes(node.children, depth + 1, activePath)}</ul>`
          : '';
        return `
          <li role="treeitem" aria-expanded="${expanded}">
            <div class="tree-row is-dir" style="padding-left: ${padLeft}px" data-dir-path="${escapeHtml(node.path)}">
              <span class="tree-chevron ${expanded ? 'expanded' : ''}">${icon('chevronRight', 13)}</span>
              <span class="tree-node-icon">${icon(expanded ? 'folderOpen' : 'folder', 14)}</span>
              <span class="tree-label" title="${escapeHtml(node.path)}">${escapeHtml(node.name)}</span>
            </div>
            ${childrenHtml}
          </li>
        `;
      }

      const isActive = node.path === activePath;
      const displayName = node.name.replace(/\.(md|markdown|mdx)$/i, '');
      const actionsHtml = canWrite ? `
        <span class="tree-row-actions">
          <button class="tree-action-btn" data-rename="${escapeHtml(node.path)}" title="${lang === 'en' ? 'Rename' : '重命名'}">${icon('edit', 12)}</button>
          <button class="tree-action-btn danger" data-delete="${escapeHtml(node.path)}" title="${lang === 'en' ? 'Delete' : '删除'}">${icon('trash', 12)}</button>
        </span>
      ` : '';

      return `
        <li role="treeitem" aria-selected="${isActive}">
          <div class="tree-row ${isActive ? 'active' : ''}" style="padding-left: ${padLeft}px" data-file-path="${escapeHtml(node.path)}">
            <span class="tree-chevron spacer">${icon('chevronRight', 13)}</span>
            <span class="tree-node-icon">${icon('fileText', 14)}</span>
            <span class="tree-label" title="${escapeHtml(node.path)}">${escapeHtml(displayName)}</span>
            ${actionsHtml}
          </div>
        </li>
      `;
    }).join('');
  }

  _renderRecentPanel(activePath) {
    const { recentFiles, lang } = this.state;
    if (!recentFiles || recentFiles.length === 0) {
      return `<div class="sidebar-empty">${lang === 'en' ? 'No recently opened files yet.' : '暂无最近打开的文档'}</div>`;
    }
    return recentFiles.map((item) => {
      const path = typeof item === 'string' ? item : item.path;
      const name = (typeof item === 'string' ? path.split('/').pop() : item.name) || path;
      const cleanName = name.replace(/\.(md|markdown|mdx)$/i, '');
      const isActive = path === activePath;
      return `
        <div class="recent-item ${isActive ? 'active' : ''}" data-file-path="${escapeHtml(path)}">
          <div class="recent-name">${escapeHtml(cleanName)}</div>
          <div class="recent-path">${escapeHtml(path)}</div>
        </div>
      `;
    }).join('');
  }

  _renderSearchPanel() {
    const { lang } = this.state;
    const q = this.searchQuery;
    let bodyHtml = '';

    if (!q.trim()) {
      bodyHtml = `<div class="sidebar-empty">${lang === 'en' ? 'Search across all Markdown files in this workspace.' : '输入关键词，全文搜索工作区内的所有文档'}</div>`;
    } else if (this.searching) {
      bodyHtml = `<div class="sidebar-empty">${lang === 'en' ? 'Searching...' : '正在搜索…'}</div>`;
    } else if (!this.searchResults || this.searchResults.length === 0) {
      bodyHtml = `<div class="sidebar-empty">${lang === 'en' ? 'No matching results found.' : '未找到匹配内容'}</div>`;
    } else {
      const totalMatches = this.searchResults.reduce((acc, g) => acc + (g.matches?.length || 0), 0);
      const summary = lang === 'en'
        ? `${totalMatches} matches in ${this.searchResults.length} files`
        : `${this.searchResults.length} 个文件共 ${totalMatches} 处匹配`;

      bodyHtml = `
        <div class="ws-search-summary">${escapeHtml(summary)}</div>
        ${this.searchResults.map((group) => `
          <div class="ws-search-group">
            <div class="ws-search-file" data-file-path="${escapeHtml(group.path)}">
              <span>${escapeHtml(group.name || group.path)}</span>
              <span class="ws-search-count">${group.matches.length}</span>
            </div>
            ${group.matches.slice(0, 12).map((m) => `
              <div class="ws-search-match" data-jump-path="${escapeHtml(group.path)}" data-jump-line="${m.line}">
                <span class="ws-match-line">${m.line}</span>
                <span class="ws-match-snippet">${this._highlightSnippet(m.text, m.matchStart, m.matchEnd)}</span>
              </div>
            `).join('')}
          </div>
        `).join('')}
      `;
    }

    return `
      <div class="ws-search-box">
        <span class="ws-search-icon">${icon('search', 14)}</span>
        <input type="text" class="ws-search-input" value="${escapeHtml(q)}" placeholder="${lang === 'en' ? 'Search workspace... (Ctrl+Shift+F)' : '全文搜索... (Ctrl+Shift+F)'}" />
        ${q ? `<button class="ws-search-clear" type="button" title="${lang === 'en' ? 'Clear' : '清空'}">${icon('x', 13)}</button>` : ''}
      </div>
      <div class="ws-search-results">${bodyHtml}</div>
    `;
  }

  _highlightSnippet(text, start, end) {
    const raw = String(text || '');
    if (typeof start === 'number' && typeof end === 'number' && end > start) {
      const before = raw.slice(Math.max(0, start - 20), start);
      const hit = raw.slice(start, end);
      const after = raw.slice(end, end + 60);
      const prefix = start > 20 ? '…' : '';
      return `${prefix}${escapeHtml(before)}<mark>${escapeHtml(hit)}</mark>${escapeHtml(after)}`;
    }
    return escapeHtml(raw.slice(0, 90));
  }

  _bindEvents() {
    // Toolbar buttons
    this.container.querySelectorAll('[data-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const action = btn.dataset.action;
        if (action === 'open-folder') this.cb.onOpenFolder?.();
        else if (action === 'open-file') this.cb.onOpenFile?.();
        else if (action === 'new-file') this.cb.onNewFile?.();
        else if (action === 'refresh') this.cb.onRefresh?.();
        else if (action === 'collapse-all') this.collapseAll();
        else if (action === 'load-demo') this.cb.onLoadDemo?.();
      });
    });

    // Sidebar tabs
    this.container.querySelectorAll('.sidebar-tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.setTab(btn.dataset.tab, btn.dataset.tab === 'search');
      });
    });

    // Directory toggle
    this.container.querySelectorAll('[data-dir-path]').forEach((el) => {
      el.addEventListener('click', () => {
        const p = el.dataset.dirPath;
        if (this.expandedDirs.has(p)) this.expandedDirs.delete(p);
        else this.expandedDirs.add(p);
        this.render();
      });
    });

    // File open
    this.container.querySelectorAll('[data-file-path]').forEach((el) => {
      el.addEventListener('click', (e) => {
        if (e.target.closest('.tree-row-actions')) return;
        this.cb.onSelectFile?.(el.dataset.filePath);
      });
    });

    // Rename & Delete
    this.container.querySelectorAll('[data-rename]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.cb.onRenameFile?.(btn.dataset.rename);
      });
    });
    this.container.querySelectorAll('[data-delete]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.cb.onDeleteFile?.(btn.dataset.delete);
      });
    });

    // Search input
    const searchInput = this.container.querySelector('.ws-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        this.searchQuery = e.target.value;
        clearTimeout(this.searchTimer);
        if (!this.searchQuery.trim()) {
          this.searchResults = null;
          this.searching = false;
          this._updateSearchResultsDom();
          return;
        }
        this.searching = true;
        this._updateSearchResultsDom();
        this.searchTimer = setTimeout(async () => {
          try {
            const results = await this.cb.onSearchWorkspace?.(this.searchQuery.trim());
            this.searchResults = Array.isArray(results) ? results : [];
          } catch {
            this.searchResults = [];
          } finally {
            this.searching = false;
            this._updateSearchResultsDom();
          }
        }, 180);
      });
    }

    const clearBtn = this.container.querySelector('.ws-search-clear');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        this.searchQuery = '';
        this.searchResults = null;
        this.render();
        this.container.querySelector('.ws-search-input')?.focus();
      });
    }

    // Search match jump
    this._bindSearchJumps();
  }

  _updateSearchResultsDom() {
    const resultsHost = this.container.querySelector('.ws-search-results');
    if (!resultsHost) return;
    // Re-render only results region so input keeps focus & cursor position!
    const tmp = document.createElement('div');
    tmp.innerHTML = this._renderSearchPanel();
    const fresh = tmp.querySelector('.ws-search-results');
    if (fresh) {
      resultsHost.innerHTML = fresh.innerHTML;
      this._bindSearchJumps();
    }
    const clearBtn = this.container.querySelector('.ws-search-clear');
    if (this.searchQuery && !clearBtn) {
      const box = this.container.querySelector('.ws-search-box');
      if (box) {
        const btn = document.createElement('button');
        btn.className = 'ws-search-clear';
        btn.type = 'button';
        btn.innerHTML = icon('x', 13);
        btn.addEventListener('click', () => {
          this.searchQuery = '';
          this.searchResults = null;
          this.render();
          this.container.querySelector('.ws-search-input')?.focus();
        });
        box.appendChild(btn);
      }
    } else if (!this.searchQuery && clearBtn) {
      clearBtn.remove();
    }
  }

  _bindSearchJumps() {
    this.container.querySelectorAll('.ws-search-file[data-file-path]').forEach((el) => {
      el.addEventListener('click', () => {
        this.cb.onSelectFile?.(el.dataset.filePath);
      });
    });
    this.container.querySelectorAll('[data-jump-path]').forEach((el) => {
      el.addEventListener('click', () => {
        this.cb.onJumpToMatch?.(el.dataset.jumpPath, Number(el.dataset.jumpLine), this.searchQuery.trim());
      });
    });
  }
}
