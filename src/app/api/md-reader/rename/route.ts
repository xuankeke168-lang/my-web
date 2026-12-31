import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * POST /api/md-reader/rename
 *
 * 站点内容库只读，重命名/移动请在 Git 仓库提交。
 */
export async function POST() {
  return NextResponse.json(
    { error: "站点内容库为只读，重命名请在 Git 仓库提交" },
    { status: 405 }
  );
}
