# 油田财务数智化实战笔记

> 把油田财务数智化，讲给真正干财务的人听 —— 十余年油田与能源企业财务老兵的数智化转型实践站。

[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-blue?logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-38bdf8?logo=tailwindcss)](https://tailwindcss.com/)

> **主品牌**：油田财务数智化实战笔记　|　**副品牌**：AI 共学（仅用于学习社群/活动）
> **定位**：财务数智化实战派 · 油田·能源·预算·管理会计·ERP+AI 落地
> **域名**：shuzhicaiwu.me

---

## ✨ 项目概览

这是一个以「**油田财务数智化实战笔记**」为主品牌的个人 IP 站，主体由 **首页（5 屏）**、**实战笔记**、**工具箱**、**ERP 学习站**、**关于我** 五大主线 + **课程推荐**（AI 共学副栏目）构成，全部基于 Next.js 16 App Router + React 19 + TypeScript 5 + Tailwind CSS 4 构建。

**内容方向**：预算成本管理 · 管理会计 · SAP ERP 深化应用 · 数据治理 · AI 财务场景落地 · 油田企业财务数智化转型。

---

## 🧭 站点地图

| 路由 | 名称 | 主要内容 |
|---|---|---|
| `/` | 首页（5 屏） | 主品牌 + 6 痛点 + 3 主线 + 工具矩阵 + 老炮简介 + 转化入口 |
| `/academy` | 实战笔记 | 学习专区入口 + 24 篇 Markdown 文章（**主栏目**） |
| `/academy/[slug]` | 文章详情 | 24 篇：工具 / 学习 / 案例 / 感悟 |
| `/academy/yecai` | 业财融合知识库（完整版） | 19 个完整专题，覆盖钻井→销售全流程 |
| `/academy/yecai/[slug]` | 业财融合专题 | 钻井管理 / 采油 / 注水 / 稠油 / HSE / 储量 等 |
| **`/academy/pl300-quiz`** | **Power BI PL-300 互动题库** | **180 道考点训练题（原始 270 道去重后保留），5 大模块** |
| `/tools` | 工具箱 | 自研 AI 小工具下载（文档抽取 / 经营分析 / PBI 驾驶舱） |
| `/md-reader` | 墨阅 · Markdown 阅读器 | 站内笔记阅读模式 + 拖本地 .md 进来看（源码在 `tools/md-reader/`） |
| `/erp` | ERP 学习站 | SAP FI/CO/PS/MM/PM 等模块与油田业务 |
| `/courses` | 课程推荐 | 精选 AI 课程导流（**AI 共学副栏目**） |
| `/about` | 关于我 | 个人履历 + 微信二维码 |
| `/contact` | 联系我 | 联系方式 |
| `/admin` | 后台仪表盘 | 单人后台（GitHub OAuth 单账号登录保护） |

---

## 🎯 内容主线（1+3+N）

- **1 个核心赛道**：油田/能源企业财务数智化落地
- **3 个核心支柱**：预算成本 · 经营分析　|　ERP/SAP/数据治理　|　AI+财务工具
- **N 个内容场景**：踩坑录 / 通俗课 / 实战课 / 进阶课 / 工具箱 / 案例库

## 🎯 Power BI PL-300 互动题库（最新功能）

180 道题，按 PL-300 官方技能域整理。原始 HTML 抽取共 270 道，去重后保留 **180 道**（原 HTML 含 90 道重复题）。支持：

- ✅ **4 种训练模式**：章节训练 / 随机 60 题 / 错题本 / 收藏题
- ✅ **2 维筛选**：5 大模块 × 3 档难度
- ✅ **答题反馈**：对错高亮 + 正确答案 + 解析 + 实战练习
- ✅ **进度条 + 统计**：当前题数 / 已答 / 正确 / 正确率
- ✅ **收藏 toggle** + **错题自动入册**
- ✅ **localStorage 持久化**：刷新不丢，重置进度不丢收藏与错题
- ✅ **暗色模式**完整适配

**模块分布（180 道）**

| 模块 | 题数 |
|---|---|
| 数据准备 | 40 |
| 数据建模与 DAX | 45 |
| 可视化与分析 | 40 |
| 管理与安全 | 35 |
| 综合场景模拟 | 20 |

**难度分布（180 道）**：初级 24 / 中级 128 / 高级 28

题库数据文件：`src/data/pl300-questions.json`（约 106 KB）。

复现方式：

```bash
python scripts/parse-pl300-html.py "<你的下载目录>/PowerBI_PL300_认证学习系统_互动题库.html"
```

---

## 📖 墨阅 · Markdown 阅读器（站内工具）

自研的本地 Markdown 阅读器已挂进站内，源码在 `tools/md-reader/`（Vite 子工程），
构建产物为自包含单文件 `public/md-reader/index.html`（约 8 MB，含 KaTeX / Mermaid 内联资源）。

| 能力 | 说明 |
|---|---|
| 站内笔记阅读模式 | `content/` 以**只读**方式挂进阅读器，24 篇实战笔记一棵目录树全展开 |
| 本地文件拖入 | 把 `.md` 或整个文件夹拖进窗口即读（File System Access API 直读本地盘，不上传） |
| 出版级排版 | KaTeX 公式、Mermaid 流程图、GitHub 告警块、脚注、任务清单、代码高亮与行号、4 套主题 |

**接口约定**：阅读器前端通过 `/api/md-reader/*` 访问内容库（`info` / `tree` / `file` / `search` / `asset`），
由 `src/app/api/md-reader/**/route.ts` 提供；写操作一律拒绝（无状态运行时文件系统只读，改内容回仓库提交），
`watch` 返回 501 并在 `info` 里声明 `watchSupported: false`，前端因此不再建立 SSE 长连接。

**重新构建产物**：

```bash
node scripts/build-md-reader.mjs            # 依赖已装时直接构建
node scripts/build-md-reader.mjs --install  # 缺依赖时先 npm install
```

---

## 🛠 技术栈

- **框架**：Next.js 16（App Router、Turbopack、SSG）
- **UI**：React 19 + Tailwind CSS 4（utility-first 暗色模式）
- **类型**：TypeScript 5（`strict: true`）
- **数据层**：
  - Markdown 文章：`gray-matter` + `content/blog/*.md`（24 篇）
  - 业财融合：`src/data/yecai/*.ts`（19 个数据文件，由 `scripts/parse-yecai-html.py` 从培训材料抽取）
  - PL-300 题库：`src/data/pl300-questions.json`（180 道，由 `scripts/parse-pl300-html.py` 抽取后去重）
- **持久化**：localStorage（仅 PL-300 互动题库使用）
- **部署**：Vercel（`vercel.json`）

---

## 🚀 本地运行

```bash
# 安装依赖
npm install

# 开发服务器
npm run dev
# → http://localhost:3000

# 生产构建
npm run build

# 启动生产服务
npm run start
```

> 推荐 Node.js 20+。

---

## 📁 项目结构

```
my-portfolio/
├── content/
│   └── blog/                      # 24 篇 Markdown 文章（gray-matter 解析）
├── public/
│   ├── md-reader/index.html       # 墨阅阅读器单文件构建产物（由 scripts/build-md-reader.mjs 生成）
│   ├── wechat-gzh-qr.png          # 关于页：公众号二维码
│   └── wechat-personal.png        # 关于页：个人微信二维码
├── scripts/
│   ├── build-md-reader.mjs        # 构建墨阅单文件产物 → public/md-reader/index.html
│   ├── parse-yecai-html.py        # 业财融合专题 HTML 抽取脚本
│   └── parse-pl300-html.py        # PL-300 互动题库 HTML 抽取脚本
├── src/
│   ├── app/
│   │   ├── layout.tsx             # 全局布局（Geist 字体 + Navbar）
│   │   ├── page.tsx               # 首页
│   │   ├── globals.css
│   │   ├── about/                 # 关于页
│   │   ├── academy/               # AI 学院
│   │   │   ├── page.tsx
│   │   │   ├── [slug]/            # 博客文章
│   │   │   ├── yecai/             # 业财融合知识库
│   │   │   │   ├── page.tsx
│   │   │   │   └── [slug]/
│   │   │   │       ├── page.tsx
│   │   │   │       └── render.tsx
│   │   │   └── pl300-quiz/        # Power BI PL-300 互动题库
│   │   │       ├── page.tsx
│   │   │       └── quiz.tsx
│   │   ├── admin/                 # 后台（GitHub OAuth 单人登录保护）
│   │   │   ├── layout.tsx         # 后台外壳（不做 auth check，避免登录页死循环）
│   │   │   ├── login/             # 后台登录页
│   │   │   └── page.tsx           # 仪表盘（StatCard + RecentPostsTable）
│   │   ├── api/
│   │   │   ├── auth/[...nextauth]/route.ts  # NextAuth：GitHub Provider + 单账号白名单
│   │   │   └── md-reader/          # 墨阅只读内容接口（info/tree/file/search/asset）
│   │   ├── contact/               # 联系我
│   │   ├── courses/               # 课程推荐
│   │   ├── erp/                   # ERP 学习站
│   │   ├── md-reader/              # 墨阅落地页
│   │   └── tools/                 # 工具箱
│   ├── components/
│   │   ├── Navbar.tsx             # 顶部导航
│   │   ├── NavDropdown.tsx        # 导航下拉菜单（点击外部关闭）
│   │   ├── ReadingToolbar.tsx     # 阅读工具条（回到顶部 / 复制 / 主题）
│   │   ├── AdminNav.tsx           # 后台顶部导航（含退出登录）
│   │   └── admin/
│   │       ├── StatCard.tsx           # 后台统计卡片
│   │       └── RecentPostsTable.tsx   # 后台最近文章表格
│   ├── data/
│   │   ├── pl300/
│   │   │   ├── types.ts           # PL-300 类型定义（Question / Difficulty）
│   │   │   └── questions.ts       # PL-300 模块 / 难度聚合
│   │   ├── pl300-questions.json   # 180 道题库
│   │   └── yecai/                 # 业财融合 19 专题数据
│   ├── lib/
│   │   ├── blog.ts                # Markdown 读取
│   │   ├── courses.ts             # 课程数据
│   │   ├── finance-biz.ts         # 业财融合主题元数据
│   │   ├── md-reader-server.ts    # 墨阅只读内容接口的服务端逻辑（路径安全 + 目录树 + 检索）
│   │   └── tools.ts               # 工具数据
│   ├── types/
│   │   └── next-auth.d.ts         # NextAuth session 类型扩展
│   └── middleware.ts              # 保护 /admin/*（未登录跳登录页）
├── package.json
├── tools/
│   └── md-reader/                 # 墨阅阅读器源码（Vite 子工程，自带 README 与测试）
├── tsconfig.json
├── next.config.ts
├── vercel.json
├── README.md
└── PROJECT_SUMMARY.md
```

---

## 📝 文档

- [`PROJECT_SUMMARY.md`](./PROJECT_SUMMARY.md) — 项目摘要：模块清单、数据流、复现方式

---

## 📜 License

代码部分 MIT。题库与业财融合内容版权归原作者所有，仅作个人学习整理与展示。
