/**
 * 服务端接口基址 —— 部署时唯一需要改的一处。
 *
 * - 独立本地运行（node server/server.mjs）：根路径 /api
 * - 站内部署（shuzhicaiwu.me）：/api/md-reader，由 Next.js Route Handler 提供只读内容接口
 *
 * 构建期通过 vite `define` 注入 __MD_READER_API_BASE__（见 vite.config.js，
 * 由 scripts/build-md-reader.mjs 传入 MD_READER_API_BASE 环境变量）；
 * 未注入时退回 /api，保证源码单独运行不被破坏。
 */
const FALLBACK_API_BASE = '/api';

export const API_BASE = (
  typeof __MD_READER_API_BASE__ === 'string' && __MD_READER_API_BASE__
    ? __MD_READER_API_BASE__
    : FALLBACK_API_BASE
).replace(/\/+$/, '');

export default API_BASE;
