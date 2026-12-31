/**
 * 构建站内「墨阅 · Markdown 阅读器」单文件产物。
 *
 * 做什么：
 *   1. 在 tools/md-reader/ 里跑 vite build，产出自包含的 dist/index.html
 *   2. 复制到 public/md-reader/index.html（Next.js 会原样托管 public/ 下的静态文件）
 *
 * 关键约定：
 *   - 接口基址通过 MD_READER_API_BASE 注入，站内部署读 /api/md-reader（只读内容接口）
 *   - 所有路径都由脚本自身位置推导，不写死盘符 / 用户名
 *
 * 用法：
 *   node scripts/build-md-reader.mjs            # 仅在已装好依赖时构建
 *   node scripts/build-md-reader.mjs --install  # 缺依赖时先执行 npm install
 */

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(SCRIPT_DIR, '..');

const READER_DIR = path.join(PROJECT_ROOT, 'tools', 'md-reader');
const DIST_FILE = path.join(READER_DIR, 'dist', 'index.html');
const TARGET_FILE = path.join(PROJECT_ROOT, 'public', 'md-reader', 'index.html');
const VITE_BIN = path.join(READER_DIR, 'node_modules', 'vite', 'bin', 'vite.js');

/** 站内部署使用的只读内容接口基址 */
const API_BASE = process.env.MD_READER_API_BASE || '/api/md-reader';

const shouldInstall = process.argv.slice(2).includes('--install');

function fail(message) {
  console.error(`[build-md-reader] ${message}`);
  process.exit(1);
}

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    stdio: 'inherit',
    shell: false,
    ...options,
  });
  if (result.error) fail(`执行失败：${result.error.message}`);
  return result.status ?? 1;
}

if (!fs.existsSync(READER_DIR)) {
  fail(`找不到阅读器源码目录：${READER_DIR}`);
}

if (!fs.existsSync(path.join(READER_DIR, 'node_modules'))) {
  if (!shouldInstall) {
    fail(
      `阅读器依赖未安装。请先在 ${READER_DIR} 执行 npm install，或改用 node scripts/build-md-reader.mjs --install`
    );
  }
  const installStatus = run('npm', ['install'], { cwd: READER_DIR, shell: process.platform === 'win32' });
  if (installStatus !== 0) fail('npm install 失败');
}

if (!fs.existsSync(VITE_BIN)) {
  fail(`找不到 vite 可执行文件：${VITE_BIN}`);
}

console.log(`[build-md-reader] 接口基址：${API_BASE}`);
const buildStatus = run(process.execPath, [VITE_BIN, 'build'], {
  cwd: READER_DIR,
  env: { ...process.env, MD_READER_API_BASE: API_BASE },
});
if (buildStatus !== 0) fail('vite build 失败');

if (!fs.existsSync(DIST_FILE)) fail(`构建产物缺失：${DIST_FILE}`);

fs.mkdirSync(path.dirname(TARGET_FILE), { recursive: true });
fs.copyFileSync(DIST_FILE, TARGET_FILE);

const sizeKb = Math.round(fs.statSync(TARGET_FILE).size / 1024);
console.log(`[build-md-reader] 已输出：${path.relative(PROJECT_ROOT, TARGET_FILE)}（${sizeKb} KB）`);
