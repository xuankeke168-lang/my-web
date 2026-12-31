import { searchTextLines } from './searchEngine.js';
import { resolveRelativePath } from '../core/markdownEngine.js';
import { API_BASE } from './apiBase.js';

const MARKDOWN_EXT_RE = /\.(md|markdown|mdx|txt)$/i;
const SKIP_DIRS = new Set(['.git', 'node_modules', 'dist', '.DS_Store', '.vscode', '.idea']);

const DEMO_DIAGRAM_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 260" width="720" height="260">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#f8fafc"/>
      <stop offset="100%" stop-color="#eef2ff"/>
    </linearGradient>
    <linearGradient id="accent" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#2563eb"/>
      <stop offset="100%" stop-color="#4f46e5"/>
    </linearGradient>
  </defs>
  <rect width="720" height="260" rx="16" fill="url(#bg)" stroke="#cbd5e1" stroke-width="1.5"/>
  <text x="36" y="42" font-family="system-ui, -apple-system, sans-serif" font-size="18" font-weight="700" fill="#1e293b">Local Markdown Reader Architecture</text>
  <rect x="36" y="72" width="185" height="144" rx="12" fill="#ffffff" stroke="#94a3b8" stroke-width="1.2"/>
  <rect x="36" y="72" width="185" height="34" rx="12" fill="url(#accent)"/>
  <text x="128" y="94" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" font-weight="600" fill="#ffffff">Workspace Adapter</text>
  <text x="52" y="132" font-family="system-ui, sans-serif" font-size="12" fill="#334155">• Local Node Server</text>
  <text x="52" y="156" font-family="system-ui, sans-serif" font-size="12" fill="#334155">• File System Access API</text>
  <text x="52" y="180" font-family="system-ui, sans-serif" font-size="12" fill="#334155">• Drag &amp; Drop Memory</text>
  <text x="52" y="204" font-family="system-ui, sans-serif" font-size="12" fill="#334155">• Offline Demo Vault</text>

  <line x1="221" y1="144" x2="266" y2="144" stroke="#4f46e5" stroke-width="2.2"/>
  <polygon points="266,138 278,144 266,150" fill="#4f46e5"/>

  <rect x="278" y="72" width="175" height="144" rx="12" fill="#ffffff" stroke="#94a3b8" stroke-width="1.2"/>
  <rect x="278" y="72" width="175" height="34" rx="12" fill="#0f766e"/>
  <text x="365" y="94" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" font-weight="600" fill="#ffffff">Markdown Engine</text>
  <text x="294" y="132" font-family="system-ui, sans-serif" font-size="12" fill="#334155">• GFM + Footnotes</text>
  <text x="294" y="156" font-family="system-ui, sans-serif" font-size="12" fill="#334155">• KaTeX Math</text>
  <text x="294" y="180" font-family="system-ui, sans-serif" font-size="12" fill="#334155">• Mermaid Diagrams</text>
  <text x="294" y="204" font-family="system-ui, sans-serif" font-size="12" fill="#334155">• Highlight.js + TOC</text>

  <line x1="453" y1="144" x2="498" y2="144" stroke="#0f766e" stroke-width="2.2"/>
  <polygon points="498,138 510,144 498,150" fill="#0f766e"/>

  <rect x="510" y="72" width="174" height="144" rx="12" fill="#ffffff" stroke="#94a3b8" stroke-width="1.2"/>
  <rect x="510" y="72" width="174" height="34" rx="12" fill="#7c3aed"/>
  <text x="597" y="94" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" font-weight="600" fill="#ffffff">Editorial Reader UI</text>
  <text x="526" y="132" font-family="system-ui, sans-serif" font-size="12" fill="#334155">• 4 Curated Themes</text>
  <text x="526" y="156" font-family="system-ui, sans-serif" font-size="12" fill="#334155">• Split Live Editor</text>
  <text x="526" y="180" font-family="system-ui, sans-serif" font-size="12" fill="#334155">• Scroll-Spy Outline</text>
  <text x="526" y="204" font-family="system-ui, sans-serif" font-size="12" fill="#334155">• HTML / PDF Export</text>
</svg>`;

const DEMO_DIAGRAM_DATA_URI = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(DEMO_DIAGRAM_SVG)}`;

const DEMO_DOCS = {
  '01-欢迎使用.md': `---
title: 欢迎使用本地 Markdown 阅读器
date: 2026-03-01
author: Local MD Reader
tags: [入门指南, Markdown, 本地阅读器]
---

# 欢迎使用本地 Markdown 阅读器

一款**开箱即用、零云端依赖**的本地 Markdown 阅读与轻量编辑工具。无论是通过内置本地服务打开整个笔记目录，还是直接双击单个 HTML 文件离线运行，都能获得纸质书籍般的排版体验。

> [!TIP]
> 你可以随时将本地的 \`.md\` 文件或整个文件夹**直接拖放到窗口中**打开，也可以点击左侧边栏的「打开文件夹」浏览本地文档库。

## 核心亮点

- **多模式无缝切换**：支持本地 Node 服务（实时监听变更）、浏览器原生 File System Access API、拖放内存模式与离线示例库。
- **出版级排版体验**：内置素雅白纸、深邃黑曜、护眼暖纸、GitHub 经典 4 套精选主题，支持字体、字号、行高与版心宽度自由调节。
- **完整扩展语法**：支持 GFM 表格、交互式任务列表、GitHub Alerts 提示块、KaTeX 数学公式、Mermaid 流程图与双向链接。
- **高效阅读辅助**：右侧自动生成目录大纲与滚动高亮、\`Ctrl+P\` 快速切换文件、\`Ctrl+F\` 页内查找、\`Ctrl+Shift+F\` 全文搜索。

## 快速体验导航

- 查看所有渲染能力：[[02-渲染能力展示]]
- 掌握高效快捷键：[[03-快捷键与技巧]]
- 了解系统架构：[架构与原理](./guides/架构与原理.md)

## 快速检查清单

- [x] 启动本地 Markdown 阅读器
- [x] 浏览示例文档与右侧目录大纲
- [ ] 切换「分屏」模式体验实时预览编辑
- [ ] 尝试切换深色 / 护眼暖纸主题
`,

  '02-渲染能力展示.md': `---
title: Markdown 完整渲染能力展示
date: 2026-03-02
tags: [GFM, KaTeX, Mermaid, 代码高亮]
---

# Markdown 完整渲染能力展示

本文档集中展示了阅读器支持的各类高级 Markdown 语法。

## 1. GitHub Alerts 提示块

> [!NOTE]
> 用于突出展示读者需要留意的背景说明或补充信息。

> [!TIP]
> 点击代码块右上角的**复制**按钮，可一键复制纯净源码（即使开启了行号显示也不会混入行号）。

> [!IMPORTANT]
> 本阅读器完全在本地运行，您的文档内容不会上传至任何第三方服务器。

> [!WARNING]
> 在只读模式（如离线示例库）下，编辑更改仅保存在当前会话内存中。

> [!CAUTION]
> 删除本地文件将直接作用于磁盘，请谨慎确认操作。

## 2. GFM 表格与脚注

| 功能模块 | 支持状态 | 说明 |
| :--- | :---: | :--- |
| YAML Frontmatter | ✅ | 自动折叠展示标题、日期与标签 |
| KaTeX 数学公式 | ✅ | 支持行内与块级公式，避免误伤货币符号[^1] |
| Mermaid 图表 | ✅ | 支持流程图、时序图并支持全屏放大 |
| 交互式待办清单 | ✅ | 阅读模式下直接勾选并自动回写源码 |

[^1]: 例如商品价格 $100 或区间 $10-$20 不会被误识别为 LaTeX 数学公式。

## 3. 交互式任务列表

- [x] 支持 GFM 表格与任务列表
- [x] 支持中文标题锚点与目录大纲
- [ ] 点击此复选框试试即时更新状态

## 4. LaTeX 数学公式 (KaTeX)

爱因斯坦质能方程：$E = mc^2$，欧拉恒等式：$e^{i\pi} + 1 = 0$。同时支持普通货币文本如 $100 或 $19.99 正常显示。

高斯积分公式：

$$
\\int_{-\\infty}^{\\infty} e^{-x^2} \\, dx = \\sqrt{\\pi}
$$

矩阵变换示例：

$$
\\mathbf{A} = \\begin{pmatrix} \\cos\\theta & -\\sin\\theta \\\\ \\sin\\theta & \\cos\\theta \\end{pmatrix}
$$

## 5. 代码语法高亮

\`\`\`javascript
// 混合中英文阅读时间估算
export function estimateReadingMinutes(cjkChars, englishWords) {
  return Math.max(1, Math.ceil(cjkChars / 300 + englishWords / 200));
}
\`\`\`

\`\`\`python
def quicksort(arr: list[int]) -> list[int]:
    if len(arr) <= 1:
        return arr
    pivot = arr[len(arr) // 2]
    left = [x for x in arr if x < pivot]
    mid = [x for x in arr if x == pivot]
    right = [x for x in arr if x > pivot]
    return quicksort(left) + mid + quicksort(right)
\`\`\`

## 6. Mermaid 图表

\`\`\`mermaid
flowchart LR
    A[本地 Markdown 文件] --> B{工作区适配器}
    B -->|Local Server| C[HTTP + SSE 实时监听]
    B -->|File System API| D[浏览器直读磁盘]
    B -->|Drag & Drop| E[内存工作区]
    C --> F[Markdown 渲染引擎]
    D --> F
    E --> F
    F --> G[阅读器 / 分屏编辑]
\`\`\`

## 7. 本地相对路径图片

![系统架构示意图](./assets/sample-diagram.svg)
`,

  '03-快捷键与技巧.md': `---
title: 快捷键与高效使用技巧
date: 2026-03-03
tags: [效率, 快捷键]
---

# 快捷键与高效使用技巧

熟练掌握以下快捷键，让你像使用 IDE 一样高效阅读与管理本地笔记。

## 常用快捷键一览

| 快捷键 | 功能说明 |
| :--- | :--- |
| \`Ctrl + P\` / \`Ctrl + K\` | 打开快速文件切换器（支持模糊搜索） |
| \`Ctrl + F\` | 打开页内查找栏（支持 Enter / Shift+Enter 跳转） |
| \`Ctrl + Shift + F\` | 打开侧边栏工作区全文搜索 |
| \`Ctrl + S\` | 保存当前编辑的文档 |
| \`Ctrl + B\` | 折叠 / 展开左侧文件侧边栏 |
| \`Esc\` | 关闭弹窗、查找栏或退出专注模式 |
| \`?\` | 打开快捷键速查面板 |

## 实用阅读技巧

1. **图片与图表放大**：点击任意渲染后的图片或 Mermaid 图表上的放大按钮，即可在全屏灯箱中查看细节。
2. **多标签页管理**：中键点击标签页可快速关闭；未保存的文档会在标签页上显示圆点提示。
3. **导出与打印**：支持一键导出包含完整样式的独立 HTML 文件，或使用浏览器打印保存为排版精美的 PDF。
4. **返回导航**：返回 [[01-欢迎使用|欢迎指南]]。
`,

  'guides/架构与原理.md': `---
title: 系统架构与实现原理
date: 2026-03-04
tags: [架构, 技术原理]
---

# 系统架构与实现原理

本应用采用清晰的分层模块化设计，兼顾零依赖部署与现代浏览器能力。

## 四种运行模式

1. **Local Server 模式**：运行零外部依赖的 Node.js 本地服务，提供完整的文件读写、全文搜索、静态资源流式访问与 SSE 实时变更推送。
2. **FSA 目录模式**：在 Chromium 系浏览器中通过 File System Access API 直接读写用户授权的本地目录。
3. **Memory 内存模式**：支持拖放任意文件或文件夹，自动解析相对路径图片并生成本地 Blob URL。
4. **Demo 离线模式**：当通过 \`file://\` 直接打开打包后的单文件 HTML 时，自动加载内置示例文档库，保证开箱即用。

## 架构图示

![架构概览](../assets/sample-diagram.svg)

返回 [[01-欢迎使用]] 或查看 [[02-渲染能力展示]]。
`,
};

function normalizePosixPath(p) {
  return String(p ?? '')
    .replace(/\\/g, '/')
    .replace(/^\/+/, '')
    .replace(/\/+/g, '/')
    .replace(/\/$/, '');
}

function getBasename(posixPath) {
  const norm = normalizePosixPath(posixPath);
  const idx = norm.lastIndexOf('/');
  return idx === -1 ? norm : norm.slice(idx + 1);
}

function sortTreeNodes(nodes) {
  nodes.sort((a, b) => {
    if (a.type !== b.type) {
      return a.type === 'dir' ? -1 : 1;
    }
    return a.name.localeCompare(b.name, 'zh-CN', { numeric: true, sensitivity: 'base' });
  });
  for (const node of nodes) {
    if (node.type === 'dir' && Array.isArray(node.children)) {
      sortTreeNodes(node.children);
    }
  }
  return nodes;
}

/**
 * Build a nested TreeNode[] hierarchy from a flat list of file entries.
 */
function buildTreeFromPaths(fileEntries) {
  const rootNodes = [];
  const dirMap = new Map();

  function ensureDir(dirPath) {
    if (!dirPath) return rootNodes;
    if (dirMap.has(dirPath)) return dirMap.get(dirPath).children;

    const parts = dirPath.split('/');
    let currentPath = '';
    let parentChildren = rootNodes;

    for (const part of parts) {
      currentPath = currentPath ? `${currentPath}/${part}` : part;
      let dirNode = dirMap.get(currentPath);
      if (!dirNode) {
        dirNode = {
          name: part,
          path: currentPath,
          type: 'dir',
          children: [],
        };
        dirMap.set(currentPath, dirNode);
        parentChildren.push(dirNode);
      }
      parentChildren = dirNode.children;
    }
    return parentChildren;
  }

  for (const entry of fileEntries) {
    const relPath = normalizePosixPath(entry.path);
    if (!relPath) continue;
    const slashIdx = relPath.lastIndexOf('/');
    const dirPath = slashIdx === -1 ? '' : relPath.slice(0, slashIdx);
    const parentChildren = ensureDir(dirPath);
    parentChildren.push({
      name: getBasename(relPath),
      path: relPath,
      type: 'file',
      size: entry.size ?? 0,
      mtime: entry.mtime ?? Date.now(),
    });
  }

  return sortTreeNodes(rootNodes);
}

async function readEntryFiles(entry, prefix = '') {
  const results = [];
  if (entry.isFile) {
    const file = await new Promise((resolve, reject) => entry.file(resolve, reject));
    const relPath = prefix ? `${prefix}/${file.name}` : file.name;
    results.push({ path: normalizePosixPath(relPath), file });
  } else if (entry.isDirectory) {
    if (SKIP_DIRS.has(entry.name) || entry.name.startsWith('.')) {
      return results;
    }
    const dirPrefix = prefix ? `${prefix}/${entry.name}` : entry.name;
    const reader = entry.createReader();
    const entries = [];
    while (true) {
      const batch = await new Promise((resolve, reject) => reader.readEntries(resolve, reject));
      if (!batch || batch.length === 0) break;
      entries.push(...batch);
    }
    for (const child of entries) {
      const childFiles = await readEntryFiles(child, dirPrefix);
      results.push(...childFiles);
    }
  }
  return results;
}

function pickFilesViaInput({ directory = false, accept = '.md,.markdown,.mdx,.txt' } = {}) {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.multiple = true;
    if (directory) {
      input.webkitdirectory = true;
    } else if (accept) {
      input.accept = accept;
    }
    input.style.display = 'none';
    document.body.appendChild(input);

    let settled = false;
    const finish = (files) => {
      if (settled) return;
      settled = true;
      if (input.parentNode) input.parentNode.removeChild(input);
      resolve(files);
    };

    input.addEventListener('change', () => {
      finish(Array.from(input.files || []));
    });
    input.addEventListener('cancel', () => finish([]));

    input.click();
  });
}

/**
 * Create a dual/quad-mode workspace filesystem adapter:
 * - 'server': local Node.js server (`/api/*` + SSE `/api/watch`)
 * - 'fsa': Browser File System Access API (direct local folder/file read+write)
 * - 'memory': Drag & drop or `<input>` file/folder fallback with Blob URL assets
 * - 'demo': Embedded Chinese+English Markdown demo vault (works offline on `file://`)
 */
export function createWorkspaceAdapter() {
  let mode = 'demo';
  let rootName = '示例文档库';
  let serverWritable = true;
  let serverWatch = true;

  // In-memory store used by 'demo' and 'memory' modes
  const memoryFiles = new Map(); // relPath -> { content, mtime, size }
  const assetUrls = new Map(); // relPath -> url (blob: or data:)

  // File System Access API state ('fsa' mode)
  let fsaRootDirHandle = null;
  let fsaWritable = true;
  const fsaFileHandles = new Map(); // relPath -> FileSystemFileHandle
  const fsaAssetHandles = new Map(); // relPath -> FileSystemFileHandle
  const fsaMtimes = new Map(); // relPath -> lastModified

  function revokeBlobUrls() {
    for (const url of assetUrls.values()) {
      if (typeof url === 'string' && url.startsWith('blob:') && typeof URL !== 'undefined') {
        try {
          URL.revokeObjectURL(url);
        } catch {
          // ignore
        }
      }
    }
    assetUrls.clear();
  }

  function resetLocalStores() {
    revokeBlobUrls();
    memoryFiles.clear();
    fsaRootDirHandle = null;
    fsaFileHandles.clear();
    fsaAssetHandles.clear();
    fsaMtimes.clear();
  }

  async function indexFsaDirectory(dirHandle, prefix = '') {
    for await (const [name, handle] of dirHandle.entries()) {
      if (handle.kind === 'directory') {
        if (SKIP_DIRS.has(name) || name.startsWith('.')) continue;
        const subPrefix = prefix ? `${prefix}/${name}` : name;
        await indexFsaDirectory(handle, subPrefix);
      } else if (handle.kind === 'file') {
        const relPath = normalizePosixPath(prefix ? `${prefix}/${name}` : name);
        if (MARKDOWN_EXT_RE.test(name)) {
          fsaFileHandles.set(relPath, handle);
          try {
            const file = await handle.getFile();
            fsaMtimes.set(relPath, file.lastModified);
          } catch {
            // ignore
          }
        } else {
          fsaAssetHandles.set(relPath, handle);
          // Pre-create Blob URL for common images so synchronous resolveAssetUrl works immediately
          if (/\.(png|jpe?g|gif|webp|svg|bmp|ico|avif)$/i.test(name)) {
            try {
              const file = await handle.getFile();
              assetUrls.set(relPath, URL.createObjectURL(file));
            } catch {
              // ignore
            }
          }
        }
      }
    }
  }

  async function ensureFsaParentDir(relPath) {
    if (!fsaRootDirHandle) {
      throw new Error('No directory handle open');
    }
    const parts = normalizePosixPath(relPath).split('/');
    const fileName = parts.pop();
    let dir = fsaRootDirHandle;
    for (const part of parts) {
      dir = await dir.getDirectoryHandle(part, { create: true });
    }
    return { dir, fileName };
  }

  async function fetchJson(url, options = {}) {
    const res = await fetch(url, options);
    if (!res.ok) {
      let msg = `HTTP ${res.status}`;
      try {
        const errBody = await res.json();
        if (errBody?.error) msg = errBody.error;
      } catch {
        // ignore
      }
      throw new Error(msg);
    }
    return res.json();
  }

  function loadDemoVaultInternal() {
    resetLocalStores();
    mode = 'demo';
    rootName = '示例文档库';
    const now = Date.now();
    for (const [relPath, content] of Object.entries(DEMO_DOCS)) {
      memoryFiles.set(relPath, {
        content,
        mtime: now,
        size: new TextEncoder().encode(content).byteLength,
      });
    }
    assetUrls.set('assets/sample-diagram.svg', DEMO_DIAGRAM_DATA_URI);
  }

  async function getTree() {
    if (mode === 'server') {
      return fetchJson(`${API_BASE}/tree`);
    }

    if (mode === 'fsa') {
      if (fsaRootDirHandle) {
        fsaFileHandles.clear();
        fsaAssetHandles.clear();
        revokeBlobUrls();
        await indexFsaDirectory(fsaRootDirHandle, '');
      }
      const entries = [];
      for (const [relPath, handle] of fsaFileHandles.entries()) {
        let size = 0;
        let mtime = fsaMtimes.get(relPath) || Date.now();
        try {
          const f = await handle.getFile();
          size = f.size;
          mtime = f.lastModified;
          fsaMtimes.set(relPath, mtime);
        } catch {
          // ignore
        }
        entries.push({ path: relPath, size, mtime });
      }
      return { root: rootName, nodes: buildTreeFromPaths(entries) };
    }

    // 'memory' or 'demo'
    const entries = [];
    for (const [relPath, info] of memoryFiles.entries()) {
      entries.push({ path: relPath, size: info.size, mtime: info.mtime });
    }
    return { root: rootName, nodes: buildTreeFromPaths(entries) };
  }

  async function init() {
    const canProbeServer =
      typeof window !== 'undefined' &&
      (window.location.protocol === 'http:' || window.location.protocol === 'https:');

    if (canProbeServer) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 2500);
        const res = await fetch(`${API_BASE}/info`, { signal: controller.signal });
        clearTimeout(timer);
        if (res.ok) {
          const info = await res.json();
          if (info && info.mode === 'server') {
            resetLocalStores();
            mode = 'server';
            rootName = info.rootName || 'Workspace';
            serverWritable = info.writable !== false;
            // 服务端不支持文件监听时（SSE 常驻连接在无状态运行时上不可用）
            // 明确关闭订阅，避免浏览器无限重连。
            serverWatch = info.watchSupported !== false;
            return { mode, rootName, writable: serverWritable };
          }
        }
      } catch {
        // Server not available — fall back gracefully to demo vault
      }
    }

    loadDemoVaultInternal();
    return { mode, rootName, writable: false };
  }

  function getMode() {
    return mode;
  }

  function getRootName() {
    return rootName;
  }

  function canWrite() {
    if (mode === 'server') return serverWritable;
    if (mode === 'fsa') return fsaWritable;
    return false;
  }

  /** 服务端模式是否支持文件变更监听（SSE）；无状态运行时为 false */
  function getWatchSupported() {
    if (mode === 'server') return serverWatch;
    return true;
  }

  async function readFile(relPath) {
    const normPath = normalizePosixPath(relPath);
    if (mode === 'server') {
      return fetchJson(`${API_BASE}/file?path=${encodeURIComponent(normPath)}`);
    }

    if (mode === 'fsa') {
      const handle = fsaFileHandles.get(normPath);
      if (!handle) throw new Error(`File not found: ${normPath}`);
      const file = await handle.getFile();
      const content = await file.text();
      fsaMtimes.set(normPath, file.lastModified);
      return {
        path: normPath,
        name: getBasename(normPath),
        content,
        mtime: file.lastModified,
        size: file.size,
      };
    }

    const entry = memoryFiles.get(normPath);
    if (!entry) throw new Error(`File not found: ${normPath}`);
    return {
      path: normPath,
      name: getBasename(normPath),
      content: entry.content,
      mtime: entry.mtime,
      size: entry.size,
    };
  }

  async function saveFile(relPath, content) {
    const normPath = normalizePosixPath(relPath);
    const text = String(content ?? '');

    if (mode === 'server') {
      return fetchJson(`${API_BASE}/file`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: normPath, content: text }),
      });
    }

    if (mode === 'fsa') {
      let handle = fsaFileHandles.get(normPath);
      if (!handle && fsaRootDirHandle) {
        const { dir, fileName } = await ensureFsaParentDir(normPath);
        handle = await dir.getFileHandle(fileName, { create: true });
        fsaFileHandles.set(normPath, handle);
      }
      if (!handle) throw new Error(`Cannot save file: ${normPath}`);
      const writable = await handle.createWritable();
      await writable.write(text);
      await writable.close();
      const file = await handle.getFile();
      fsaMtimes.set(normPath, file.lastModified);
      return { ok: true, path: normPath, mtime: file.lastModified };
    }

    // In-session update for memory/demo
    const mtime = Date.now();
    memoryFiles.set(normPath, {
      content: text,
      mtime,
      size: new TextEncoder().encode(text).byteLength,
    });
    return { ok: true, path: normPath, mtime };
  }

  async function createFile(relPath, content = '') {
    const normPath = normalizePosixPath(relPath);
    const text = String(content ?? '');

    if (mode === 'server') {
      return fetchJson(`${API_BASE}/file`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: normPath, content: text }),
      });
    }

    if (mode === 'fsa') {
      if (fsaFileHandles.has(normPath)) {
        throw new Error(`File already exists: ${normPath}`);
      }
      const { dir, fileName } = await ensureFsaParentDir(normPath);
      const handle = await dir.getFileHandle(fileName, { create: true });
      const writable = await handle.createWritable();
      await writable.write(text);
      await writable.close();
      fsaFileHandles.set(normPath, handle);
      const file = await handle.getFile();
      fsaMtimes.set(normPath, file.lastModified);
      return { ok: true, path: normPath, mtime: file.lastModified };
    }

    if (memoryFiles.has(normPath)) {
      throw new Error(`File already exists: ${normPath}`);
    }
    const mtime = Date.now();
    memoryFiles.set(normPath, {
      content: text,
      mtime,
      size: new TextEncoder().encode(text).byteLength,
    });
    return { ok: true, path: normPath, mtime };
  }

  async function deleteFile(relPath) {
    const normPath = normalizePosixPath(relPath);

    if (mode === 'server') {
      return fetchJson(`${API_BASE}/file?path=${encodeURIComponent(normPath)}`, {
        method: 'DELETE',
      });
    }

    if (mode === 'fsa') {
      if (!fsaRootDirHandle) throw new Error('Cannot delete without directory handle');
      const parts = normPath.split('/');
      const fileName = parts.pop();
      let dir = fsaRootDirHandle;
      for (const part of parts) {
        dir = await dir.getDirectoryHandle(part);
      }
      await dir.removeEntry(fileName);
      fsaFileHandles.delete(normPath);
      fsaMtimes.delete(normPath);
      return { ok: true };
    }

    memoryFiles.delete(normPath);
    return { ok: true };
  }

  async function renameFile(oldPath, newPath) {
    const normOld = normalizePosixPath(oldPath);
    const normNew = normalizePosixPath(newPath);

    if (mode === 'server') {
      return fetchJson(`${API_BASE}/rename`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ oldPath: normOld, newPath: normNew }),
      });
    }

    if (mode === 'fsa') {
      const { content } = await readFile(normOld);
      await createFile(normNew, content);
      await deleteFile(normOld);
      return { ok: true, path: normNew };
    }

    const existing = memoryFiles.get(normOld);
    if (!existing) throw new Error(`File not found: ${normOld}`);
    memoryFiles.set(normNew, existing);
    memoryFiles.delete(normOld);
    return { ok: true, path: normNew };
  }

  function resolveAssetUrl(relSrc, docPath = '') {
    if (!relSrc) return '';
    if (/^(?:https?:|data:|blob:|mailto:|tel:|\/\/|#)/i.test(relSrc)) {
      return relSrc;
    }

    const resolved = normalizePosixPath(resolveRelativePath(relSrc, docPath));

    if (mode === 'server') {
      return `${API_BASE}/asset?path=${encodeURIComponent(resolved)}`;
    }

    // Check exact match in cached asset URLs (works for 'fsa', 'memory', 'demo')
    if (assetUrls.has(resolved)) {
      return assetUrls.get(resolved);
    }

    // Case-insensitive fallback (helpful on Windows)
    const lower = resolved.toLowerCase();
    for (const [k, v] of assetUrls.entries()) {
      if (k.toLowerCase() === lower) {
        return v;
      }
    }

    return relSrc;
  }

  async function loadFilesIntoMemory(fileItems, newRootName = '本地文件') {
    resetLocalStores();
    mode = 'memory';
    rootName = newRootName;
    let firstMdPath = null;

    for (const { path: rawPath, file } of fileItems) {
      const relPath = normalizePosixPath(rawPath);
      if (!relPath) continue;
      if (MARKDOWN_EXT_RE.test(relPath)) {
        const content = await file.text();
        memoryFiles.set(relPath, {
          content,
          mtime: file.lastModified || Date.now(),
          size: file.size,
        });
        if (!firstMdPath) firstMdPath = relPath;
      } else if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
        assetUrls.set(relPath, URL.createObjectURL(file));
      }
    }

    const tree = await getTree();
    return { ok: true, mode, rootName, openedPath: firstMdPath, tree };
  }

  async function openFolderPicker() {
    if (typeof window !== 'undefined' && typeof window.showDirectoryPicker === 'function') {
      try {
        let dirHandle;
        let writable = true;
        try {
          dirHandle = await window.showDirectoryPicker({ mode: 'readwrite' });
        } catch (err) {
          if (err?.name === 'AbortError') return { ok: false, cancelled: true };
          dirHandle = await window.showDirectoryPicker({ mode: 'read' });
          writable = false;
        }

        resetLocalStores();
        mode = 'fsa';
        fsaRootDirHandle = dirHandle;
        fsaWritable = writable;
        rootName = dirHandle.name || '本地文件夹';

        await indexFsaDirectory(dirHandle, '');
        const tree = await getTree();
        return { ok: true, mode, rootName, tree };
      } catch (err) {
        if (err?.name === 'AbortError') return { ok: false, cancelled: true };
        throw err;
      }
    }

    // Fallback: <input type="file" webkitdirectory>
    const files = await pickFilesViaInput({ directory: true });
    if (files.length === 0) return { ok: false, cancelled: true };

    const firstRel = files[0].webkitRelativePath || '';
    const folderName = firstRel.includes('/') ? firstRel.split('/')[0] : '本地文件夹';
    const items = files.map((file) => {
      const fullRel = file.webkitRelativePath || file.name;
      const stripped = fullRel.startsWith(`${folderName}/`)
        ? fullRel.slice(folderName.length + 1)
        : fullRel;
      return { path: stripped, file };
    });

    return loadFilesIntoMemory(items, folderName);
  }

  async function openFilePicker() {
    if (typeof window !== 'undefined' && typeof window.showOpenFilePicker === 'function') {
      try {
        const handles = await window.showOpenFilePicker({
          multiple: true,
          types: [
            {
              description: 'Markdown & Text',
              accept: {
                'text/markdown': ['.md', '.markdown', '.mdx'],
                'text/plain': ['.txt'],
              },
            },
          ],
        });
        if (!handles || handles.length === 0) return { ok: false, cancelled: true };

        resetLocalStores();
        mode = 'fsa';
        fsaRootDirHandle = null;
        fsaWritable = true;
        rootName = handles.length === 1 ? handles[0].name : `已选 ${handles.length} 个文件`;

        let firstPath = null;
        for (const handle of handles) {
          const file = await handle.getFile();
          const relPath = normalizePosixPath(file.name);
          fsaFileHandles.set(relPath, handle);
          fsaMtimes.set(relPath, file.lastModified);
          if (!firstPath) firstPath = relPath;
        }

        const tree = await getTree();
        return { ok: true, mode, rootName, path: firstPath, openedPath: firstPath, tree };
      } catch (err) {
        if (err?.name === 'AbortError') return { ok: false, cancelled: true };
        throw err;
      }
    }

    // Fallback: <input type="file">
    const files = await pickFilesViaInput({ directory: false });
    if (files.length === 0) return { ok: false, cancelled: true };
    const name = files.length === 1 ? files[0].name : `已选 ${files.length} 个文件`;
    const items = files.map((file) => ({ path: file.name, file }));
    const res = await loadFilesIntoMemory(items, name);
    return { ...res, path: res.openedPath };
  }

  async function handleDrop(dataTransfer) {
    if (!dataTransfer) return { ok: false };

    const items = Array.from(dataTransfer.items || []);

    // Try File System Access handle if a single directory was dropped
    if (
      items.length === 1 &&
      typeof items[0].getAsFileSystemHandle === 'function'
    ) {
      try {
        const handle = await items[0].getAsFileSystemHandle();
        if (handle && handle.kind === 'directory') {
          resetLocalStores();
          mode = 'fsa';
          fsaRootDirHandle = handle;
          fsaWritable = true;
          rootName = handle.name || '拖放文件夹';
          await indexFsaDirectory(handle, '');
          const tree = await getTree();
          const firstKey = fsaFileHandles.keys().next().value || null;
          return { ok: true, mode, rootName, openedPath: firstKey, tree };
        }
      } catch {
        // Fall through to webkitGetAsEntry / files
      }
    }

    // Try webkitGetAsEntry for recursive folder + file drops
    const entries = items
      .map((item) => (typeof item.webkitGetAsEntry === 'function' ? item.webkitGetAsEntry() : null))
      .filter(Boolean);

    if (entries.length > 0) {
      const collected = [];
      let inferredRoot = '拖放文件';

      if (entries.length === 1 && entries[0].isDirectory) {
        inferredRoot = entries[0].name;
        const files = await readEntryFiles(entries[0], '');
        const prefix = `${inferredRoot}/`;
        for (const f of files) {
          collected.push({
            path: f.path.startsWith(prefix) ? f.path.slice(prefix.length) : f.path,
            file: f.file,
          });
        }
      } else {
        for (const entry of entries) {
          const files = await readEntryFiles(entry, '');
          collected.push(...files);
        }
        if (collected.length === 1) {
          inferredRoot = getBasename(collected[0].path);
        }
      }

      if (collected.length > 0) {
        return loadFilesIntoMemory(collected, inferredRoot);
      }
    }

    // Plain FileList fallback
    const plainFiles = Array.from(dataTransfer.files || []);
    if (plainFiles.length === 0) return { ok: false };
    const inferredRoot = plainFiles.length === 1 ? plainFiles[0].name : '拖放文件';
    return loadFilesIntoMemory(
      plainFiles.map((file) => ({ path: file.name, file })),
      inferredRoot
    );
  }

  function subscribeWatch(cb) {
    if (typeof cb !== 'function') return () => {};

    if (mode === 'server' && serverWatch && typeof EventSource !== 'undefined') {
      const es = new EventSource(`${API_BASE}/watch`);
      const handler = (ev) => {
        try {
          const payload = JSON.parse(ev.data);
          cb(payload);
        } catch {
          cb({ type: 'change', path: '' });
        }
      };
      es.addEventListener('change', handler);
      return () => {
        es.removeEventListener('change', handler);
        es.close();
      };
    }

    if (mode === 'fsa') {
      const timer = setInterval(async () => {
        for (const [relPath, handle] of fsaFileHandles.entries()) {
          try {
            const file = await handle.getFile();
            const prev = fsaMtimes.get(relPath);
            if (prev !== undefined && file.lastModified !== prev) {
              fsaMtimes.set(relPath, file.lastModified);
              cb({ type: 'change', path: relPath });
            }
          } catch {
            // File may have been deleted
          }
        }
      }, 3000);
      return () => clearInterval(timer);
    }

    return () => {};
  }

  async function searchWorkspace(query) {
    const q = String(query ?? '').trim();
    if (!q) return [];

    if (mode === 'server') {
      const data = await fetchJson(`${API_BASE}/search?q=${encodeURIComponent(q)}`);
      return Array.isArray(data?.results) ? data.results : [];
    }

    const results = [];

    if (mode === 'fsa') {
      for (const [relPath, handle] of fsaFileHandles.entries()) {
        try {
          const file = await handle.getFile();
          const content = await file.text();
          const matches = searchTextLines(content, q, { maxMatches: 30 });
          if (matches.length > 0) {
            results.push({ path: relPath, name: getBasename(relPath), matches });
          }
        } catch {
          // ignore unreadable file
        }
      }
      return results;
    }

    // 'memory' or 'demo'
    for (const [relPath, info] of memoryFiles.entries()) {
      const matches = searchTextLines(info.content, q, { maxMatches: 30 });
      if (matches.length > 0) {
        results.push({ path: relPath, name: getBasename(relPath), matches });
      }
    }
    return results;
  }

  async function loadDemoVault() {
    loadDemoVaultInternal();
    const tree = await getTree();
    return { mode, rootName, tree };
  }

  return {
    init,
    getMode,
    getRootName,
    canWrite,
    getWatchSupported,
    getTree,
    readFile,
    saveFile,
    createFile,
    deleteFile,
    renameFile,
    resolveAssetUrl,
    openFolderPicker,
    openFilePicker,
    handleDrop,
    subscribeWatch,
    searchWorkspace,
    loadDemoVault,
  };
}

export default { createWorkspaceAdapter };
