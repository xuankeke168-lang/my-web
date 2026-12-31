# 本地 Markdown 阅读器 (Local Markdown Reader)

一款**开箱即用、零配置、出版级排版**的本地 Markdown 阅读与轻量编辑工具。  
支持 **Node.js 零依赖本地服务模式** 与 **纯离线单文件 HTML 模式**，双击即可阅读本地知识库。

## 核心特性

- **双模式开箱即用**
  - **本地服务模式**：双击 `start.bat`（Windows）或运行 `./start.sh`（macOS / Linux），支持完整文件树、新建/编辑/重命名/删除、跨文件全文搜索、本地相对图片与 SSE 实时热刷新。
  - **纯离线单文件模式**：无需 Node.js，直接双击 `dist/index.html` 即可在浏览器中打开，支持内置示例、File System Access 选择本地文件夹或拖拽 `.md` 文件即读。
- **全功能 Markdown 渲染**
  - YAML Frontmatter 元信息卡片、GFM 表格、可点击交互任务列表（自动写回源码）、脚注
  - GitHub Alerts 提示块（`[!NOTE]`、`[!TIP]`、`[!IMPORTANT]`、`[!WARNING]`、`[!CAUTION]`）
  - Highlight.js 多语言代码高亮（带一键复制与折行切换）
  - KaTeX 行内/块级数学公式（完整内联离线字体）
  - Mermaid 矢量流程图/时序图（支持深色自适应与全屏灯箱缩放）
  - `[[Wikilinks]]` 双向链接、相对路径 `.md` 跳转与图片灯箱
- **沉浸式阅读与编辑体验**
  - 4 套精选主题：**浅色纸张 (Light)** / **深邃石板 (Dark)** / **护眼暖纸 (Sepia)** / **经典 GitHub**（支持跟随系统）
  - 排版细调：字体族、字号、行高、正文宽度、代码行号开关
  - **阅读 / 分屏 / 源码** 三模式切换，支持滚动同步与 `Ctrl+S` 保存
  - 多标签页、右侧大纲联动、快速切换 (`Ctrl+P`)、文内查找 (`Ctrl+F`)、全局搜索 (`Ctrl+Shift+F`)、禅模式、导出独立 HTML / 打印 PDF、中英文切换

---

## 快速开始

### 方式一：Windows 一键启动（推荐）

- **直接双击** `start.bat`：默认打开内置的 `demo/` 示例文档库，并自动在浏览器中启动。
- **拖拽文件夹启动**：将任意本地 Markdown 文件夹（或单个 `.md` 文件）直接拖到 `start.bat` 上，即可打开该目录。
- 若本机未安装 Node.js，`start.bat` 会自动回退并打开离线版 `dist/index.html`。

### 方式二：macOS / Linux 启动

```bash
chmod +x start.sh
./start.sh                    # 打开内置 demo 示例库
./start.sh ~/Documents/notes  # 打开指定笔记目录
```

### 方式三：命令行启动

```bash
# 打开默认 demo 目录（默认端口 3456，占用时自动顺延）
npm start

# 打开指定目录并自定义端口
node server/server.mjs /path/to/your/notes --port 3456

# 仅启动服务，不自动打开浏览器
node server/server.mjs ./demo --port 3456 --no-open
```

### 方式四：零安装离线直开

直接双击 `dist/index.html`，在浏览器中通过左上角 **打开文件夹 / 打开文件** 或直接拖拽本地文件即可阅读。

---

## 开发与构建

要求 Node.js 18+（推荐 Node.js 22+）：

```bash
# 安装依赖
npm install

# 运行开发服务器（Vite）
npm run dev

# 构建单文件离线产物 dist/index.html
npm run build

# 运行自动化测试（服务端 API + Markdown 渲染引擎）
npm test
```

## 项目结构

```text
md-reader/
├── start.bat                # Windows 一键启动 / 拖拽目录启动脚本
├── start.sh                 # macOS / Linux 启动脚本
├── server/
│   ├── server.mjs           # 零外部依赖本地 HTTP/SSE 服务
│   └── server.test.mjs      # 服务端接口与安全边界测试
├── src/
│   ├── core/                # Markdown 渲染引擎与单元测试
│   ├── fs/                  # 四模式文件系统适配器、搜索与导出工具
│   ├── i18n/                # 中英双语文案
│   ├── ui/                  # 样式主题与界面组件
│   └── app.js               # 前端主应用入口
├── demo/                    # 内置中英文示例知识库与本地矢量图
├── dist/index.html          # 自包含离线单文件构建产物
├── package.json
└── vite.config.js
```

## HTTP API 概览

| 接口 | 说明 |
| :--- | :--- |
| `GET /api/info` | 获取服务模式、根目录信息与可写状态 |
| `GET /api/tree` | 获取目录树（支持 `.md`/`.markdown`/`.mdx`/`.txt`） |
| `GET /api/file?path=...` | 读取指定文件 UTF-8 内容与元信息 |
| `PUT /api/file` | 写入或覆盖文件内容（自动创建父目录） |
| `POST /api/file` | 新建文件（已存在返回 409） |
| `DELETE /api/file?path=...` | 删除指定文件 |
| `POST /api/rename` | 重命名或移动文件 |
| `GET /api/search?q=...` | 跨文档不区分大小写全文检索 |
| `GET /api/asset?path=...` | 按 MIME 类型流式读取本地图片/PDF 等资源 |
| `GET /api/watch` | SSE 实时文件变更推送流 |

---

## 站内部署（本仓库定制）

本目录是站内的子工程，源码已按站点部署拓扑做过以下改动：

| 改动 | 文件 | 原因 |
|---|---|---|
| 接口基址可配置 | `src/fs/apiBase.js`（新增）、`src/fs/workspaceAdapter.js` | 站内走 `/api/md-reader/*`，独立本地运行仍走根路径 `/api/*`。构建期由 `vite.config.js` 的 `define` 注入 `MD_READER_API_BASE` |
| 不支持监听时不订阅 SSE | `src/fs/workspaceAdapter.js` | 无状态运行时没有常驻进程，`/api/md-reader/info` 返回 `watchSupported:false`，前端据此跳过 EventSource，避免浏览器无限重连 |
| 只读标识如实展示 | `src/ui/components/Sidebar.js`、`src/app.js` | 服务端只读且无监听时，侧栏显示「内容库 · 只读」、状态栏显示「只读模式」 |
| 只读时保存给出明确指引 | `src/app.js` | 站内内容库只读，`Ctrl+S` 不再发无意义的写入请求，改为提示「改内容请到仓库提交」 |

**构建产物**：仓库根目录执行 `node scripts/build-md-reader.mjs`，
产物写入 `public/md-reader/index.html`（自包含单文件），由 Next.js 原样托管。

**内容来源**：站内只读接口读取仓库根的 `content/` 目录（当前 24 篇实战笔记），
实现见 `src/lib/md-reader-server.ts` 与 `src/app/api/md-reader/**/route.ts`。

