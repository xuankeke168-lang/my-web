import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * GET /api/info
 *
 * 阅读器的「服务端模式」探测接口。站内以纯离线模式运行（示例文档库 + 拖本地 .md），
 * 不挂载任何站内文章，因此这里明确返回 mode=offline：
 * 前端读到非 server 模式即回落到内置示例库，不再去请求目录树与文件内容。
 *
 * 顺带避免站点上留下一条无意义的 404 网络日志。
 */
export async function GET() {
  return NextResponse.json(
    {
      mode: "offline",
      note: "站内不提供内容库，阅读器以示例文档库 / 本地文件模式运行",
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
