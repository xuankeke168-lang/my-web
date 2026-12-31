import { NextResponse } from "next/server";
import { MdReaderError, getContentRoot, searchDirectory } from "@/lib/md-reader-server";

export const dynamic = "force-dynamic";

/**
 * GET /api/md-reader/search?q=<关键词>
 *
 * 跨内容库全文检索（大小写不敏感的子串匹配）。
 */
export async function GET(request: Request) {
  try {
    const root = getContentRoot();
    const url = new URL(request.url);
    const query = url.searchParams.get("q") ?? "";
    const results = searchDirectory(root, query);
    return NextResponse.json(
      { results },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    const status = error instanceof MdReaderError ? error.status : 500;
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ error: message }, { status });
  }
}
