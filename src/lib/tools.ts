export interface Tool {
  id: string;
  name: string;
  description: string;
  coverGradient: string;
  platform: "windows" | "mac" | "linux" | "cross-platform";
  downloadUrl: string;
  version: string;
  fileSize: string;
  tags: string[];
  featured: boolean;
  /** download = 需下载安装的桌面工具；web = 打开即用的网页工具 */
  kind?: "download" | "web";
  /** 自定义行动按钮文案 */
  ctaLabel?: string;
}

const tools: Tool[] = [
  {
    id: "md-reader",
    name: "墨阅 · Markdown 阅读器",
    description:
      "开箱即用的本地 Markdown 阅读器：内置示例文档库，拖本地 .md 文件夹进来直接读，KaTeX 公式、Mermaid 流程图、告警块全渲染",
    coverGradient: "from-amber-500 to-orange-500",
    platform: "cross-platform",
    downloadUrl: "/md-reader",
    version: "1.0.0",
    fileSize: "网页工具 · 打开即用",
    tags: ["Markdown", "阅读器", "公式", "流程图"],
    featured: true,
    kind: "web",
    ctaLabel: "打开阅读器",
  },
  {
    id: "doc-extractor",
    name: "文档智能抽取系统",
    description:
      "上传PDF/图片，AI自动识别提取文字内容，支持表格转Excel，适合财务、商务等文档处理场景",
    coverGradient: "from-blue-500 to-cyan-500",
    platform: "windows",
    downloadUrl: "https://github.com/yourusername/doc-extractor/releases",
    version: "1.0.0",
    fileSize: "约 200MB（含Python环境）",
    tags: ["AI识别", "文档处理", "PDF"],
    featured: true,
  },
];

export function getTools(): Tool[] {
  return tools;
}

export function getToolById(id: string): Tool | null {
  return tools.find((tool) => tool.id === id) || null;
}
