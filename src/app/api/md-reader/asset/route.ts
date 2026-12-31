import fs from "node:fs";
import { NextResponse } from "next/server";
import { MdReaderError, getContentRoot, getMimeType, resolveSafePath } from "@/lib/md-reader-server";

export const dynamic = "force-dynamic";

/**
 * GET /api/md-reader/asset?path=<相对路径>
 *
 * 按 MIME 类型流出内容库里的图片 / PDF 等资源，供 Markdown 相对路径引用。
 */
export async function GET(request: Request) {
  try {
    const root = getContentRoot();
    const url = new URL(request.url);
    const rawPath = url.searchParams.get("path");
    const { absPath } = resolveSafePath(root, rawPath ?? "");

    if (!fs.existsSync(absPath)) {
      throw new MdReaderError(404, "资源不存在");
    }
    const stat = fs.statSync(absPath);
    if (!stat.isFile()) {
      throw new MdReaderError(404, "资源不存在");
    }

    const data = fs.readFileSync(absPath);
    return new NextResponse(new Uint8Array(data), {
      status: 200,
      headers: {
        "Content-Type": getMimeType(absPath),
        "Content-Length": String(stat.size),
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch (error) {
    const status = error instanceof MdReaderError ? error.status : 500;
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ error: message }, { status });
  }
}
