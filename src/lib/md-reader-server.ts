import fs from "node:fs";
import path from "node:path";

/**
 * 「墨阅 · Markdown 阅读器」的只读内容接口服务端逻辑。
 *
 * 对应 tools/md-reader/server/server.mjs 的 HTTP 契约，但只保留读能力：
 * 无状态运行时（Vercel）文件系统只读，不提供新建/保存/删除/重命名。
 *
 * 路径约定：内容根目录一律由运行时位置推导，绝不写死盘符或用户名。
 *   1. 环境变量 MD_READER_CONTENT_ROOT（显式覆盖）
 *   2. <cwd>/content（本地开发与 Vercel 函数根目录）
 *   3. <cwd>/.next/server/content（构建产物追踪目录）
 */

const DOC_EXTENSIONS = new Set([".md", ".markdown", ".mdx", ".txt"]);
const SKIP_DIRS = new Set([".git", "node_modules", "dist", ".next", ".vercel"]);
const MAX_SEARCH_FILE_BYTES = 5 * 1024 * 1024;
const MAX_MATCHES_PER_FILE = 25;
const MAX_SEARCH_FILES = 100;
const MAX_LINE_SNIPPET = 240;

export interface MdTreeNode {
  name: string;
  path: string;
  type: "dir" | "file";
  children?: MdTreeNode[];
  size?: number;
  mtime?: string;
}

export interface MdSearchMatch {
  line: number;
  text: string;
  matchStart: number;
  matchEnd: number;
}

export interface MdSearchResult {
  path: string;
  name: string;
  matches: MdSearchMatch[];
}

const naturalCollator = new Intl.Collator(undefined, {
  numeric: true,
  sensitivity: "base",
});

const MIME_TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".markdown": "text/markdown; charset=utf-8",
  ".mdx": "text/markdown; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".bmp": "image/bmp",
  ".avif": "image/avif",
  ".pdf": "application/pdf",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".otf": "font/otf",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mp3": "audio/mpeg",
  ".xml": "application/xml; charset=utf-8",
  ".csv": "text/csv; charset=utf-8",
};

export class MdReaderError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function getMimeType(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  return MIME_TYPES[ext] ?? "application/octet-stream";
}

function toPosixPath(p: string): string {
  return p.split(path.sep).join("/");
}

/** 解析内容根目录；找不到时抛出可读的错误，不静默降级 */
export function getContentRoot(): string {
  const candidates: string[] = [];
  const envRoot = process.env.MD_READER_CONTENT_ROOT;
  if (envRoot) candidates.push(path.resolve(envRoot));
  candidates.push(path.join(process.cwd(), "content"));
  candidates.push(path.join(process.cwd(), ".next", "server", "content"));

  for (const candidate of candidates) {
    try {
      if (fs.existsSync(candidate) && fs.statSync(candidate).isDirectory()) {
        return candidate;
      }
    } catch {
      // 继续尝试下一个候选
    }
  }

  throw new MdReaderError(
    500,
    `内容目录不可用（已尝试：${candidates.map(toPosixPath).join(", ")}）`
  );
}

/**
 * 严格解析相对路径：拒绝绝对路径、路径穿越、空字节。
 * 与 tools/md-reader/server/server.mjs 的 resolveSafePath 语义一致。
 */
export function resolveSafePath(rootDir: string, rawRelPath: string): { absPath: string; relPath: string } {
  if (typeof rawRelPath !== "string") {
    throw new MdReaderError(400, "缺少 path 参数");
  }
  if (rawRelPath.includes("\0")) {
    throw new MdReaderError(403, "路径包含空字节");
  }
  if (!rawRelPath) {
    throw new MdReaderError(400, "路径不能为空");
  }
  if (
    rawRelPath.startsWith("/") ||
    rawRelPath.startsWith("\\") ||
    /^[a-zA-Z]:/.test(rawRelPath) ||
    path.isAbsolute(rawRelPath)
  ) {
    throw new MdReaderError(403, "不允许绝对路径");
  }

  const resolvedRoot = path.resolve(rootDir);
  const candidate = path.resolve(resolvedRoot, rawRelPath);
  const rel = path.relative(resolvedRoot, candidate);
  if (rel.startsWith("..") || path.isAbsolute(rel)) {
    throw new MdReaderError(403, "检测到路径穿越");
  }

  return { absPath: candidate, relPath: toPosixPath(rel) };
}

function shouldSkipSegment(name: string): boolean {
  if (!name) return true;
  if (name.startsWith(".")) return true;
  return SKIP_DIRS.has(name);
}

/** 递归构建目录树（只收录文档类扩展名，图片等资源走 /asset 接口） */
export function buildTree(rootDir: string, currentDir: string = rootDir): MdTreeNode[] {
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(currentDir, { withFileTypes: true });
  } catch {
    return [];
  }

  const dirs: MdTreeNode[] = [];
  const files: MdTreeNode[] = [];

  for (const entry of entries) {
    if (shouldSkipSegment(entry.name)) continue;

    const fullPath = path.join(currentDir, entry.name);
    let stat: fs.Stats;
    try {
      stat = fs.statSync(fullPath);
    } catch {
      continue;
    }

    const relPath = toPosixPath(path.relative(rootDir, fullPath));

    if (stat.isDirectory()) {
      const children = buildTree(rootDir, fullPath);
      if (children.length > 0) {
        dirs.push({ name: entry.name, path: relPath, type: "dir", children });
      }
    } else if (stat.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      if (!DOC_EXTENSIONS.has(ext)) continue;
      files.push({
        name: entry.name,
        path: relPath,
        type: "file",
        size: stat.size,
        mtime: stat.mtime.toISOString(),
      });
    }
  }

  dirs.sort((a, b) => naturalCollator.compare(a.name, b.name));
  files.sort((a, b) => naturalCollator.compare(a.name, b.name));

  return [...dirs, ...files];
}

function collectDocFiles(rootDir: string, currentDir: string = rootDir, out: string[] = []): string[] {
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(currentDir, { withFileTypes: true });
  } catch {
    return out;
  }

  const sorted = [...entries].sort((a, b) => naturalCollator.compare(a.name, b.name));

  for (const entry of sorted) {
    if (shouldSkipSegment(entry.name)) continue;
    const fullPath = path.join(currentDir, entry.name);
    let stat: fs.Stats;
    try {
      stat = fs.statSync(fullPath);
    } catch {
      continue;
    }

    if (stat.isDirectory()) {
      collectDocFiles(rootDir, fullPath, out);
    } else if (stat.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      if (!DOC_EXTENSIONS.has(ext)) continue;
      if (stat.size > MAX_SEARCH_FILE_BYTES) continue;
      out.push(fullPath);
    }
  }
  return out;
}

/** 跨文档全文检索（大小写不敏感的子串匹配，与本地服务语义一致） */
export function searchDirectory(rootDir: string, rawQuery: string): MdSearchResult[] {
  const query = (rawQuery ?? "").trim();
  if (!query) return [];

  const qLower = query.toLowerCase();
  const files = collectDocFiles(rootDir);
  const results: MdSearchResult[] = [];

  for (const file of files) {
    if (results.length >= MAX_SEARCH_FILES) break;

    let content: string;
    try {
      content = fs.readFileSync(file, "utf8");
    } catch {
      continue;
    }

    const lines = content.split(/\r?\n/);
    const matches: MdSearchMatch[] = [];

    for (let i = 0; i < lines.length; i++) {
      if (matches.length >= MAX_MATCHES_PER_FILE) break;
      const lineText = lines[i];
      const idx = lineText.toLowerCase().indexOf(qLower);
      if (idx === -1) continue;

      let text = lineText;
      let matchStart = idx;
      let matchEnd = idx + query.length;

      if (lineText.length > MAX_LINE_SNIPPET) {
        const half = Math.floor((MAX_LINE_SNIPPET - query.length) / 2);
        const start = Math.max(0, idx - Math.max(20, half));
        const end = Math.min(lineText.length, start + MAX_LINE_SNIPPET);
        const prefix = start > 0 ? "…" : "";
        const suffix = end < lineText.length ? "…" : "";
        text = prefix + lineText.slice(start, end) + suffix;
        matchStart = idx - start + prefix.length;
        matchEnd = matchStart + query.length;
      }

      matches.push({ line: i + 1, text, matchStart, matchEnd });
    }

    if (matches.length > 0) {
      results.push({
        path: toPosixPath(path.relative(rootDir, file)),
        name: path.basename(file),
        matches,
      });
    }
  }

  return results;
}
