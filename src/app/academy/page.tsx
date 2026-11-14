import Link from "next/link";
import { getAllPosts } from "@/lib/blog";

interface AcademyPageProps {
  searchParams: Promise<{ category?: string }>;
}

/** 与首页 4 主线、导航栏「成长」下拉保持一致的内容分类 */
const CATEGORIES = ["工具", "学习", "案例", "感悟"] as const;

/**
 * 归一化 ?category= 参数。
 * searchParams 可能是已解码的中文，也可能是 %E5%B7%A5… 形式，这里做一次幂等处理；
 * 非法值（空串 / 纯空白）一律丢弃，交由调用方回退到「全部」。
 */
function normalizeCategory(raw: string | undefined): string {
  if (!raw) return "";
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (!trimmed.includes("%")) return trimmed;
  try {
    return decodeURIComponent(trimmed).trim();
  } catch {
    return trimmed;
  }
}

export default async function Academy({ searchParams }: AcademyPageProps) {
  const { category } = await searchParams;

  const allPosts = getAllPosts();

  // 实际存在的分类集合：只有真实出现过的分类才算有效筛选值
  const availableCategories = new Set(allPosts.map((post) => post.category));

  // 参数缺失 / 为空 / 不是有效分类 → 回退显示全部
  const requestedCategory = normalizeCategory(category);
  const activeCategory = availableCategories.has(requestedCategory)
    ? requestedCategory
    : "";

  const filteredPosts = activeCategory
    ? allPosts.filter((post) => post.category === activeCategory)
    : allPosts;

  // 简单按 category 分组
  const groups: Record<string, typeof filteredPosts> = {};
  for (const post of filteredPosts) {
    if (!groups[post.category]) groups[post.category] = [];
    groups[post.category].push(post);
  }
  const categoryList = Object.keys(groups);

  return (
    <div className="min-h-screen bg-[var(--paper)] text-[var(--ink)]">
      <div className="max-w-4xl mx-auto px-6 py-16">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-12">
          <Link
            href="/"
            className="inline-flex items-center text-sm text-[var(--zinc-soft)] hover:text-[var(--ink)] link-underline"
          >
            ← 回到日记
          </Link>

          {/* ERP 学习站入口 */}
          <Link
            href="/erp"
            className="inline-flex items-center gap-2 px-3 py-1.5 border border-[var(--line)] text-[var(--ink-soft)] text-sm hover:border-[var(--ink)] hover:bg-[var(--ink)] hover:text-[var(--paper)] transition-colors"
          >
            🏭 油田 ERP 学习站 →
          </Link>
        </div>

        {/* Header */}
        <div className="mb-16">
          <div className="font-mono text-xs text-[var(--zinc-soft)] mb-4">
            #academy / 成长记录
          </div>
          <h1 className="text-5xl font-bold tracking-tight mb-6">
            成长记录
          </h1>
          <p className="text-lg text-[var(--ink-soft)] leading-relaxed">
            工具 · 学习 · 案例 · 感悟
            <br />
            {activeCategory
              ? `「${activeCategory}」共 ${filteredPosts.length} 篇，持续写。`
              : `一共 ${filteredPosts.length} 篇，持续写。`}
          </p>
        </div>

        {/* 4 主线筛选 chip */}
        <div className="flex flex-wrap gap-2 mb-12 pb-8 border-b border-[var(--line)]">
          {["全部", ...CATEGORIES].map((cat) => {
            const isActive =
              cat === "全部" ? activeCategory === "" : activeCategory === cat;
            const href =
              cat === "全部" ? "/academy" : `/academy?category=${cat}`;
            return (
              <Link
                key={cat}
                href={href}
                aria-current={isActive ? "page" : undefined}
                className={`px-3 py-1.5 text-sm border transition-colors font-mono ${
                  isActive
                    ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]"
                    : "border-[var(--line)] hover:border-[var(--ink)] hover:bg-[var(--ink)] hover:text-[var(--paper)]"
                }`}
              >
                {cat}
              </Link>
            );
          })}
        </div>

        {/* 文章列表（按分类分组） */}
        {categoryList.map((cat) => (
          <section key={cat} className="mb-16">
            <div className="flex items-baseline justify-between mb-6">
              <h2 className="text-2xl font-bold tracking-tight">{cat}</h2>
              <span className="font-mono text-xs text-[var(--zinc-soft)]">
                {groups[cat].length} 篇
              </span>
            </div>

            <div className="divide-y divide-[var(--line)] border-t border-b border-[var(--line)]">
              {groups[cat].map((post, i) => (
                <Link
                  key={post.slug}
                  href={`/academy/${post.slug}`}
                  className="block py-5 hover:bg-[var(--ink)]/[0.02] transition-colors"
                >
                  <div className="grid md:grid-cols-12 gap-3 items-baseline">
                    <span className="md:col-span-1 font-mono text-xs text-[var(--amber)]">
                      {String(i + 1).padStart(3, "0")}
                    </span>
                    <span className="md:col-span-2 font-mono text-xs text-[var(--zinc-soft)]">
                      {post.date}
                    </span>
                    <span className="md:col-span-9 text-base font-medium hover:text-[var(--amber)] transition-colors">
                      {post.title}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
