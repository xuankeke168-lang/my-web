import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "墨阅 · Markdown 阅读器",
  description:
    "开箱即用的本地 Markdown 阅读器：内置示例文档库，拖本地 .md 文件夹进来直接读，公式、流程图、告警块全渲染。",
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
    title: "打开就有示例",
    desc: "内置中英文示例文档库和架构图演示，不用准备任何文件，先摸清每个功能再上手。",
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
  { keys: "Ctrl / ⌘ + S", action: "保存（当前会话内存）" },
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
            打开就是内置示例文档库，想读自己的东西，把文件夹拖进来就行。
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

        {/* 本地优先说明 */}
        <section className="border-l-2 border-[var(--amber)] pl-4 text-sm text-[var(--ink-soft)] leading-relaxed">
          <p className="font-medium text-[var(--ink)] mb-1">文件不出本机</p>
          <p>
            阅读器只处理你自己浏览器里的东西：拖进来的文件直接读本地盘，不上传、不外发；
            改动只存在当前会话内存里，关掉页面就没了。要留下成果，自己另存为 HTML 或打印成 PDF。
          </p>
        </section>
      </div>
    </div>
  );
}
