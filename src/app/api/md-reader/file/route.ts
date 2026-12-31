import fs from "node:fs";
import { NextResponse } from "next/server";
import { MdReaderError, getContentRoot, resolveSafePath } from "@/lib/md-reader-server";

export const dynamic = "force-dynamic";

function errorResponse(error: unknown): NextResponse {
  const status = error instanceof MdReaderError ? error.status : 500;
  const message = error instanceof Error ? error.message : "Internal server error";
  return NextResponse.json({ error: message }, { status });
}

/**
 * GET /api/md-reader/file?path=<相对路径>
 *
 * 读取内容库中的单个文档。写操作（PUT/POST/DELETE）一律拒绝：
 * 无状态运行时的文件系统只读，站点内容由 Git 仓库管理。
 */
export async function GET(request: Request) {
  try {
    const root = getContentRoot();
    const url = new URL(request.url);
    const rawPath = url.searchParams.get("path");
    const { absPath, relPath } = resolveSafePath(root, rawPath ?? "");

    if (!fs.existsSync(absPath)) {
      throw new MdReaderError(404, "文件不存在");
    }
    const stat = fs.statSync(absPath);
    if (!stat.isFile()) {
      throw new MdReaderError(404, "文件不存在");
    }

    const content = fs.readFileSync(absPath, "utf8");
    return NextResponse.json(
      {
        path: relPath,
        name: relPath.split("/").pop() ?? relPath,
        content,
        mtime: stat.mtime.toISOString(),
        size: stat.size,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PUT() {
  return NextResponse.json(
    { error: "站点内容库为只读，修改请在 Git 仓库提交" },
    { status: 405 }
  );
}

export async function POST() {
  return NextResponse.json(
    { error: "站点内容库为只读，新建请在 Git 仓库提交" },
    { status: 405 }
  );
}

export async function DELETE() {
  return NextResponse.json(
    { error: "站点内容库为只读，删除请在 Git 仓库提交" },
    { status: 405 }
  );
}
