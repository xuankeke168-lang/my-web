import { NextResponse } from "next/server";
import { MdReaderError, getContentRoot } from "@/lib/md-reader-server";

export const dynamic = "force-dynamic";

/**
 * GET /api/md-reader/info
 *
 * 阅读器的服务端模式探测接口。前端启动时先打这个接口：
 * mode=server 时进入「服务端模式」，直接浏览站点内容库。
 *
 * 无状态运行时文件系统只读，因此 writable=false：编辑/保存入口自动关闭。
 * watchSupported=false：SSE 常驻连接在无状态运行时不可用，前端据此不再订阅。
 */
export async function GET() {
  try {
    // 只验证内容根目录可用；对外不暴露服务器绝对路径
    getContentRoot();
    return NextResponse.json(
      {
        mode: "server",
        root: "content",
        rootName: "实战笔记",
        version: "1.0.0",
        writable: false,
        watchSupported: false,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    const status = error instanceof MdReaderError ? error.status : 500;
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ error: message }, { status });
  }
}
