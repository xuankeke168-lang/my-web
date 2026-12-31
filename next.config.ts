import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */

  /**
   * 「墨阅」阅读器的只读内容接口在运行时读取 content/ 下的 Markdown。
   * 这里显式把内容目录纳入服务端产物追踪，避免无状态运行时找不到文件。
   */
  outputFileTracingIncludes: {
    "/api/md-reader/*": ["./content/**"],
  },
};

export default nextConfig;
