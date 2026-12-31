import { NextResponse } from "next/server";
import { MdReaderError, buildTree, getContentRoot } from "@/lib/md-reader-server";

export const dynamic = "force-dynamic";

/**
 * GET /api/md-reader/tree
 *
 * 返回站点内容库的目录树（只收录 .md/.markdown/.mdx/.txt）。
 */
export async function GET() {
  try {
    const root = getContentRoot();
    const nodes = buildTree(root);
    return NextResponse.json(
      { root: "实战笔记", nodes },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    const status = error instanceof MdReaderError ? error.status : 500;
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ error: message }, { status });
  }
}
