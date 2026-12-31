import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "墨阅 · Markdown 阅读器",
  description:
    "站内实战笔记的阅读模式：公式、流程图、告警块、双向链接全渲染；也能把本地 .md 文件夹拖进来直接读。",
  keywords: ["Markdown阅读器", "墨阅", "本地Markdown", "KaTeX", "Mermaid", "财务老登学AI"],
};

const READER_URL = "/md-reader/index.html";

interface Feature {
  icon: string;
  title: string;
  desc: string;
}

const FEATURES: Feature[] = [
  {
    icon: "📚",
    title: "站内笔记直接读",
    desc: "内容库以只读方式挂进来，24 篇实战笔记一棵目录树全展开，读完直接回正文继续练。",
  },
  {
    icon: "📥",
    title: "本地文件随便拖",
    desc: "把 .md 文件或整个文件夹拖进窗口就能读，File System Access API 直读本地盘，不上传、不外发。",
  },
  {
    icon: "🧮",
    title: "出版级排版",
    desc: "KaTeX 公式、Mermaid 流程图、GitHub 告警块、脚注、任务清单、代码高亮与行号，一次给全。",
  },
];

const SHORTCUTS: { keys: string; action: string }[] = [
  { keys: "Ctrl / ⌘ + P", action: "快速切换文档" },
  { keys: "Ctrl / ⌘ + F", action: "文内查找" },
  { keys: "Ctrl / ⌘ + Shift + F", action: "全库检索" },
  { keys: "Ctrl / ⌘ + S", action: "保存（只读模式下禁用）" },
  { keys: "Esc", action: "退出专注模式" },
];

export default function MdReaderLanding() {
  return (
    <div className="min-h-screen bg-[var(--paper)] text-[var(--ink)]">
      <div className="max-w-4xl mx-auto px-6 py-16">
        {/* 顶部标签 */}
        <div className="font-mono text-xs text-[var(--zinc-soft)] mb-6 animate-fade-in-up">
          <span className="text-[var(--amber)]">$</span> open /md-reader
          <span className="inline-block w-2 h-3 bg-[var(--ink)] align-middle ml-1 animate-blink" />
        </div>

        <h1 className="text-4xl md:text-5xl font-bold tracking-tight mb-6 animate-fade-in-up delay-100">
          墨阅 <span className="text-[var(--zinc-soft)] font-normal">·</span>{" "}
          <span className="text-[var(--amber)]">Markdown 阅读器</span>
        </h1>

        <p className="text-lg text-[var(--ink-soft)] leading-relaxed max-w-2xl mb-10 animate-fade-in-up delay-200">
          一个开箱即用的本地 Markdown 阅读器，现在挂进了这个站。
          <span className="text-[var(--zinc-soft)]">
            左边是站内 24 篇实战笔记，右边随时能把你自己的文件夹拖进来。
          </span>
        </p>

        {/* 主行动 */}
        <div className="flex flex-wrap items-center gap-4 mb-14 animate-fade-in-up delay-300">
          <a
            href={READER_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="px-6 py-3 bg-[var(--ink)] text-[var(--paper)] rounded-lg font-medium hover:bg-[var(--amber)] transition-colors"
          >
            打开阅读器 →
          </a>
          <Link
            href="/tools"
            className="font-mono text-xs px-3 py-1.5 border border-[var(--ink)] text-[var(--ink)] hover:bg-[var(--ink)] hover:text-[var(--paper)] transition-colors"
          >
            回到工具箱
          </Link>
        </div>

        {/* 能力卡片 */}
        <div className="grid md:grid-cols-3 gap-6 mb-14">
          {FEATURES.map((f, i) => (
            <div
              key={f.title}
              className="bg-white dark:bg-zinc-900 rounded-2xl border border-[var(--line)] p-6 card-lift animate-fade-in-up"
              style={{ animationDelay: `${400 + i * 100}ms` }}
            >
              <div className="text-2xl mb-3">{f.icon}</div>
              <h2 className="text-lg font-semibold mb-2">{f.title}</h2>
              <p className="text-sm text-[var(--ink-soft)] leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>

        {/* 快捷键 */}
        <section className="mb-14">
          <h2 className="text-xl font-bold mb-4">常用快捷键</h2>
          <div className="border-t border-[var(--line)]">
            {SHORTCUTS.map((s) => (
              <div
                key={s.keys}
                className="flex items-center justify-between py-3 border-b border-[var(--line)] text-sm"
              >
                <span className="font-mono text-xs px-2 py-1 bg-[var(--paper)] border border-[var(--line)] rounded">
                  {s.keys}
                </span>
                <span className="text-[var(--ink-soft)]">{s.action}</span>
              </div>
            ))}
          </div>
        </section>

        {/* 只读说明 */}
        <section className="border-l-2 border-[var(--amber)] pl-4 text-sm text-[var(--ink-soft)] leading-relaxed">
          <p className="font-medium text-[var(--ink)] mb-1">关于「只读」</p>
          <p>
            站点跑在无状态运行时上，文件系统只读，所以站内内容库只能读、不能存。
            想改内容，回到 Git 仓库提交一次就够；本地拖进来的文件不受影响，可以随意编辑保存。
          </p>
        </section>
      </div>
    </div>
  );
}
