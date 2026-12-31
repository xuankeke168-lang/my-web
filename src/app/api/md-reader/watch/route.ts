import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * GET /api/md-reader/watch
 *
 * 文件变更的 SSE 推送流。本地服务（tools/md-reader/server/server.mjs）用 fs.watch 实现；
 * 站点的无状态运行时没有常驻进程与文件监听，因此明确不支持：
 * /api/md-reader/info 会返回 watchSupported=false，前端据此不再建立 EventSource，
 * 避免浏览器无限重连。
 */
export async function GET() {
  return NextResponse.json(
    { error: "站点部署不支持文件监听，请刷新页面获取最新内容" },
    { status: 501 }
  );
}
