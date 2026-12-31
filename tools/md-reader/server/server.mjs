import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..');
const DEFAULT_DEMO_DIR = path.join(PROJECT_ROOT, 'demo');
const DEFAULT_DIST_DIR = path.join(PROJECT_ROOT, 'dist');
const VERSION = '1.0.0';

const ALLOWED_DOC_EXTS = new Set(['.md', '.markdown', '.mdx', '.txt']);
const SKIP_DIRS = new Set(['.git', 'node_modules', 'dist']);
const MAX_BODY_BYTES = 20 * 1024 * 1024; // 20MB
const MAX_SEARCH_FILE_BYTES = 5 * 1024 * 1024; // 5MB
const MAX_MATCHES_PER_FILE = 25;
const MAX_SEARCH_FILES = 100;
const MAX_LINE_SNIPPET = 240;

const naturalCollator = new Intl.Collator(undefined, {
  numeric: true,
  sensitivity: 'base',
});

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.markdown': 'text/markdown; charset=utf-8',
  '.mdx': 'text/markdown; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.bmp': 'image/bmp',
  '.avif': 'image/avif',
  '.pdf': 'application/pdf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.eot': 'application/vnd.ms-fontobject',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.xml': 'application/xml; charset=utf-8',
  '.csv': 'text/csv; charset=utf-8',
  '.wasm': 'application/wasm',
};

function getMimeType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  return MIME_TYPES[ext] || 'application/octet-stream';
}

function toPosixPath(p) {
  return p.split(path.sep).join('/');
}

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/**
 * Strictly resolve a relative path inside rootDir.
 * Rejects path traversal, absolute paths, null bytes, and symlink escapes with 403.
 */
export function resolveSafePath(rootDir, rawRelPath, { allowRoot = false } = {}) {
  if (typeof rawRelPath !== 'string') {
    throw new HttpError(400, 'Missing path parameter');
  }
  if (rawRelPath.includes('\0')) {
    throw new HttpError(403, 'Invalid null byte in path');
  }

  const trimmed = rawRelPath;
  if (!trimmed && !allowRoot) {
    throw new HttpError(400, 'Path must not be empty');
  }

  // Reject absolute paths (POSIX leading slash, UNC, or Windows drive letters)
  if (
    trimmed.startsWith('/') ||
    trimmed.startsWith('\\') ||
    /^[a-zA-Z]:/.test(trimmed) ||
    path.isAbsolute(trimmed)
  ) {
    throw new HttpError(403, 'Absolute paths are not allowed');
  }

  const resolvedRoot = path.resolve(rootDir);
  const candidate = path.resolve(resolvedRoot, trimmed);
  const rel = path.relative(resolvedRoot, candidate);

  if (rel.startsWith('..') || path.isAbsolute(rel)) {
    throw new HttpError(403, 'Path traversal detected');
  }

  if (!allowRoot && rel === '') {
    throw new HttpError(400, 'Path must point to a file inside target directory');
  }

  // Verify symlink containment using realpath on root and nearest existing ancestor
  let realRoot;
  try {
    realRoot = fs.realpathSync(resolvedRoot);
  } catch {
    realRoot = resolvedRoot;
  }

  let probe = candidate;
  while (!fs.existsSync(probe)) {
    const parent = path.dirname(probe);
    if (parent === probe) break;
    probe = parent;
  }

  if (fs.existsSync(probe)) {
    try {
      const realProbe = fs.realpathSync(probe);
      const realRel = path.relative(realRoot, realProbe);
      if (realRel.startsWith('..') || path.isAbsolute(realRel)) {
        throw new HttpError(403, 'Symlink escapes target directory');
      }
    } catch (err) {
      if (err instanceof HttpError) throw err;
    }
  }

  return {
    absPath: candidate,
    relPath: toPosixPath(rel),
  };
}

function shouldSkipSegment(name) {
  if (!name) return true;
  if (name.startsWith('.')) return true;
  if (SKIP_DIRS.has(name)) return true;
  return false;
}

function isIgnoredRelPath(relPath) {
  const segments = toPosixPath(relPath).split('/').filter(Boolean);
  return segments.some((seg) => shouldSkipSegment(seg));
}

function buildTree(rootDir, currentDir = rootDir, realRoot = null) {
  const effectiveRealRoot = realRoot || (() => {
    try {
      return fs.realpathSync(rootDir);
    } catch {
      return path.resolve(rootDir);
    }
  })();

  let entries;
  try {
    entries = fs.readdirSync(currentDir, { withFileTypes: true });
  } catch {
    return [];
  }

  const dirs = [];
  const files = [];

  for (const entry of entries) {
    if (shouldSkipSegment(entry.name)) continue;

    const fullPath = path.join(currentDir, entry.name);
    let stat;
    try {
      const realPath = fs.realpathSync(fullPath);
      const realRel = path.relative(effectiveRealRoot, realPath);
      if (realRel.startsWith('..') || path.isAbsolute(realRel)) continue;
      stat = fs.statSync(fullPath);
    } catch {
      continue;
    }

    const relPath = toPosixPath(path.relative(rootDir, fullPath));

    if (stat.isDirectory()) {
      const children = buildTree(rootDir, fullPath, effectiveRealRoot);
      if (children.length > 0) {
        dirs.push({
          name: entry.name,
          path: relPath,
          type: 'dir',
          children,
        });
      }
    } else if (stat.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      if (!ALLOWED_DOC_EXTS.has(ext)) continue;
      files.push({
        name: entry.name,
        path: relPath,
        type: 'file',
        size: stat.size,
        mtime: stat.mtime.toISOString(),
      });
    }
  }

  dirs.sort((a, b) => naturalCollator.compare(a.name, b.name));
  files.sort((a, b) => naturalCollator.compare(a.name, b.name));

  return [...dirs, ...files];
}

function collectDocFiles(rootDir, currentDir = rootDir, out = [], realRoot = null) {
  const effectiveRealRoot = realRoot || (() => {
    try {
      return fs.realpathSync(rootDir);
    } catch {
      return path.resolve(rootDir);
    }
  })();

  let entries;
  try {
    entries = fs.readdirSync(currentDir, { withFileTypes: true });
  } catch {
    return out;
  }

  const sorted = [...entries].sort((a, b) => naturalCollator.compare(a.name, b.name));

  for (const entry of sorted) {
    if (shouldSkipSegment(entry.name)) continue;
    const fullPath = path.join(currentDir, entry.name);
    let stat;
    try {
      const realPath = fs.realpathSync(fullPath);
      const realRel = path.relative(effectiveRealRoot, realPath);
      if (realRel.startsWith('..') || path.isAbsolute(realRel)) continue;
      stat = fs.statSync(fullPath);
    } catch {
      continue;
    }

    if (stat.isDirectory()) {
      collectDocFiles(rootDir, fullPath, out, effectiveRealRoot);
    } else if (stat.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      if (!ALLOWED_DOC_EXTS.has(ext)) continue;
      if (stat.size > MAX_SEARCH_FILE_BYTES) continue;
      out.push({
        absPath: fullPath,
        relPath: toPosixPath(path.relative(rootDir, fullPath)),
        name: entry.name,
      });
    }
  }
  return out;
}

function searchDirectory(rootDir, rawQuery) {
  const query = (rawQuery || '').trim();
  if (!query) return { results: [] };

  const qLower = query.toLowerCase();
  const files = collectDocFiles(rootDir);
  const results = [];

  for (const file of files) {
    if (results.length >= MAX_SEARCH_FILES) break;
    let content;
    try {
      content = fs.readFileSync(file.absPath, 'utf8');
    } catch {
      continue;
    }

    const lines = content.split(/\r?\n/);
    const matches = [];

    for (let i = 0; i < lines.length; i++) {
      if (matches.length >= MAX_MATCHES_PER_FILE) break;
      const lineText = lines[i];
      const lowerLine = lineText.toLowerCase();
      const idx = lowerLine.indexOf(qLower);
      if (idx === -1) continue;

      let text = lineText;
      let matchStart = idx;
      let matchEnd = idx + query.length;

      // Trim extremely long lines while keeping exact match offsets valid
      if (lineText.length > MAX_LINE_SNIPPET) {
        const half = Math.floor((MAX_LINE_SNIPPET - query.length) / 2);
        const start = Math.max(0, idx - Math.max(20, half));
        const end = Math.min(lineText.length, start + MAX_LINE_SNIPPET);
        const prefix = start > 0 ? '…' : '';
        const suffix = end < lineText.length ? '…' : '';
        text = prefix + lineText.slice(start, end) + suffix;
        matchStart = idx - start + prefix.length;
        matchEnd = matchStart + query.length;
      }

      matches.push({
        line: i + 1,
        text,
        matchStart,
        matchEnd,
      });
    }

    if (matches.length > 0) {
      results.push({
        path: file.relPath,
        name: file.name,
        matches,
      });
    }
  }

  return { results };
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new HttpError(413, 'Request body too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new HttpError(400, 'Invalid JSON body'));
      }
    });
    req.on('error', (err) => reject(err));
  });
}

function sendJson(res, status, data) {
  const payload = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(payload),
    'Cache-Control': 'no-cache',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(payload);
}

function sendError(res, err) {
  const status = err instanceof HttpError ? err.status : 500;
  const message = err instanceof HttpError ? err.message : 'Internal server error';
  sendJson(res, status, { error: message });
}

function serveStatic(res, distDir, pathname, isHead) {
  let decodedPath;
  try {
    decodedPath = decodeURIComponent(pathname);
  } catch {
    sendJson(res, 400, { error: 'Malformed URL' });
    return;
  }

  const stripped = decodedPath.replace(/^\/+/, '');
  const resolvedDist = path.resolve(distDir);
  let targetFile = stripped ? path.resolve(resolvedDist, stripped) : path.join(resolvedDist, 'index.html');

  // Guard against traversal outside distDir
  const rel = path.relative(resolvedDist, targetFile);
  if (rel.startsWith('..') || path.isAbsolute(rel)) {
    sendJson(res, 403, { error: 'Forbidden' });
    return;
  }

  let stat;
  try {
    stat = fs.statSync(targetFile);
    if (stat.isDirectory()) {
      targetFile = path.join(targetFile, 'index.html');
      stat = fs.statSync(targetFile);
    }
  } catch {
    // Fallback to SPA dist/index.html
    targetFile = path.join(resolvedDist, 'index.html');
    try {
      stat = fs.statSync(targetFile);
    } catch {
      const msg = 'Frontend build not found in dist/index.html. Run "npm run build" first.';
      res.writeHead(503, {
        'Content-Type': 'text/plain; charset=utf-8',
        'Content-Length': Buffer.byteLength(msg),
      });
      res.end(isHead ? undefined : msg);
      return;
    }
  }

  res.writeHead(200, {
    'Content-Type': getMimeType(targetFile),
    'Content-Length': stat.size,
    'Cache-Control': targetFile.endsWith('index.html') ? 'no-cache' : 'public, max-age=3600',
  });
  if (isHead) {
    res.end();
    return;
  }
  const stream = fs.createReadStream(targetFile);
  stream.on('error', () => {
    if (!res.headersSent) {
      sendJson(res, 500, { error: 'Failed to read static asset' });
    } else {
      res.end();
    }
  });
  stream.pipe(res);
}

/**
 * Create the local Markdown reader HTTP server and file watcher.
 */
export function createMarkdownServer({
  targetDir = DEFAULT_DEMO_DIR,
  distDir = DEFAULT_DIST_DIR,
  debounceMs = 100,
  keepaliveMs = 25000,
} = {}) {
  const resolvedRoot = path.resolve(targetDir);
  if (!fs.existsSync(resolvedRoot) || !fs.statSync(resolvedRoot).isDirectory()) {
    throw new Error(`Target directory does not exist or is not a directory: ${resolvedRoot}`);
  }

  const rootName = path.basename(resolvedRoot);
  const sseClients = new Set();
  const pendingEvents = new Map();
  let watcher = null;
  let keepaliveTimer = null;

  function broadcastChange(relPath) {
    const payload = `event: change\ndata: ${JSON.stringify({ type: 'change', path: relPath })}\n\n`;
    for (const client of sseClients) {
      try {
        client.write(payload);
      } catch {
        sseClients.delete(client);
      }
    }
  }

  function scheduleChange(filename) {
    const posixPath = filename ? toPosixPath(String(filename)) : '';
    if (posixPath && isIgnoredRelPath(posixPath)) return;

    const key = posixPath || '__root__';
    const existing = pendingEvents.get(key);
    if (existing) clearTimeout(existing);

    const timer = setTimeout(() => {
      pendingEvents.delete(key);
      broadcastChange(posixPath);
    }, debounceMs);
    timer.unref?.();
    pendingEvents.set(key, timer);
  }

  function ensureWatcher() {
    if (watcher) return;
    try {
      watcher = fs.watch(resolvedRoot, { recursive: true }, (_eventType, filename) => {
        scheduleChange(filename);
      });
      watcher.on('error', () => {
        // Ignore transient watch errors on deleted dirs
      });
    } catch {
      // Fallback if recursive watch is unsupported on some exotic platforms
      try {
        watcher = fs.watch(resolvedRoot, (_eventType, filename) => {
          scheduleChange(filename);
        });
        watcher.on('error', () => {});
      } catch {
        watcher = null;
      }
    }

    if (!keepaliveTimer && keepaliveMs > 0) {
      keepaliveTimer = setInterval(() => {
        for (const client of sseClients) {
          try {
            client.write(': keepalive\n\n');
          } catch {
            sseClients.delete(client);
          }
        }
      }, keepaliveMs);
      keepaliveTimer.unref?.();
    }
  }

  function cleanupWatcher() {
    for (const timer of pendingEvents.values()) {
      clearTimeout(timer);
    }
    pendingEvents.clear();
    if (keepaliveTimer) {
      clearInterval(keepaliveTimer);
      keepaliveTimer = null;
    }
    if (watcher) {
      try {
        watcher.close();
      } catch {
        // ignore
      }
      watcher = null;
    }
    for (const client of sseClients) {
      try {
        client.end();
      } catch {
        // ignore
      }
    }
    sseClients.clear();
  }

  const server = http.createServer(async (req, res) => {
    try {
      const method = (req.method || 'GET').toUpperCase();
      const urlObj = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
      const { pathname, searchParams } = urlObj;

      if (method === 'OPTIONS') {
        res.writeHead(204, {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type',
        });
        res.end();
        return;
      }

      // API Routes
      if (pathname === '/api/info' && method === 'GET') {
        sendJson(res, 200, {
          mode: 'server',
          root: resolvedRoot,
          rootName,
          version: VERSION,
          writable: true,
        });
        return;
      }

      if (pathname === '/api/tree' && method === 'GET') {
        const nodes = buildTree(resolvedRoot);
        sendJson(res, 200, {
          root: rootName,
          nodes,
        });
        return;
      }

      if (pathname === '/api/file') {
        if (method === 'GET') {
          const rawPath = searchParams.get('path');
          const { absPath, relPath } = resolveSafePath(resolvedRoot, rawPath);
          if (!fs.existsSync(absPath)) {
            throw new HttpError(404, 'File not found');
          }
          const stat = fs.statSync(absPath);
          if (!stat.isFile()) {
            throw new HttpError(404, 'File not found');
          }
          const content = fs.readFileSync(absPath, 'utf8');
          sendJson(res, 200, {
            path: relPath,
            name: path.basename(absPath),
            content,
            mtime: stat.mtime.toISOString(),
            size: stat.size,
          });
          return;
        }

        if (method === 'PUT') {
          const body = await readJsonBody(req);
          if (typeof body.path !== 'string' || typeof body.content !== 'string') {
            throw new HttpError(400, 'Expected JSON body with string "path" and "content"');
          }
          const { absPath, relPath } = resolveSafePath(resolvedRoot, body.path);
          fs.mkdirSync(path.dirname(absPath), { recursive: true });
          fs.writeFileSync(absPath, body.content, 'utf8');
          const stat = fs.statSync(absPath);
          sendJson(res, 200, {
            ok: true,
            path: relPath,
            mtime: stat.mtime.toISOString(),
          });
          return;
        }

        if (method === 'POST') {
          const body = await readJsonBody(req);
          if (typeof body.path !== 'string') {
            throw new HttpError(400, 'Expected JSON body with string "path"');
          }
          const content = typeof body.content === 'string' ? body.content : '';
          const { absPath, relPath } = resolveSafePath(resolvedRoot, body.path);
          if (fs.existsSync(absPath)) {
            throw new HttpError(409, 'File already exists');
          }
          fs.mkdirSync(path.dirname(absPath), { recursive: true });
          fs.writeFileSync(absPath, content, 'utf8');
          const stat = fs.statSync(absPath);
          sendJson(res, 201, {
            ok: true,
            path: relPath,
            mtime: stat.mtime.toISOString(),
          });
          return;
        }

        if (method === 'DELETE') {
          const rawPath = searchParams.get('path');
          const { absPath } = resolveSafePath(resolvedRoot, rawPath);
          if (!fs.existsSync(absPath)) {
            throw new HttpError(404, 'File not found');
          }
          const stat = fs.statSync(absPath);
          if (!stat.isFile()) {
            throw new HttpError(400, 'Target is not a file');
          }
          fs.unlinkSync(absPath);
          sendJson(res, 200, { ok: true });
          return;
        }

        throw new HttpError(405, 'Method not allowed');
      }

      if (pathname === '/api/rename' && method === 'POST') {
        const body = await readJsonBody(req);
        if (typeof body.oldPath !== 'string' || typeof body.newPath !== 'string') {
          throw new HttpError(400, 'Expected JSON body with string "oldPath" and "newPath"');
        }
        const src = resolveSafePath(resolvedRoot, body.oldPath);
        const dst = resolveSafePath(resolvedRoot, body.newPath);

        if (!fs.existsSync(src.absPath)) {
          throw new HttpError(404, 'Source file not found');
        }
        if (
          fs.existsSync(dst.absPath) &&
          src.absPath.toLowerCase() !== dst.absPath.toLowerCase()
        ) {
          throw new HttpError(409, 'Destination file already exists');
        }
        fs.mkdirSync(path.dirname(dst.absPath), { recursive: true });
        fs.renameSync(src.absPath, dst.absPath);
        sendJson(res, 200, { ok: true, path: dst.relPath });
        return;
      }

      if (pathname === '/api/search' && method === 'GET') {
        const q = searchParams.get('q') || '';
        const data = searchDirectory(resolvedRoot, q);
        sendJson(res, 200, data);
        return;
      }

      if (pathname === '/api/asset' && (method === 'GET' || method === 'HEAD')) {
        const rawPath = searchParams.get('path');
        const { absPath } = resolveSafePath(resolvedRoot, rawPath);
        if (!fs.existsSync(absPath)) {
          throw new HttpError(404, 'Asset not found');
        }
        const stat = fs.statSync(absPath);
        if (!stat.isFile()) {
          throw new HttpError(404, 'Asset not found');
        }
        res.writeHead(200, {
          'Content-Type': getMimeType(absPath),
          'Content-Length': stat.size,
          'Cache-Control': 'no-cache',
          'Access-Control-Allow-Origin': '*',
        });
        if (method === 'HEAD') {
          res.end();
          return;
        }
        const stream = fs.createReadStream(absPath);
        stream.on('error', () => {
          if (!res.headersSent) {
            sendJson(res, 500, { error: 'Failed to stream asset' });
          } else {
            res.end();
          }
        });
        stream.pipe(res);
        return;
      }

      if (pathname === '/api/watch' && method === 'GET') {
        ensureWatcher();
        res.writeHead(200, {
          'Content-Type': 'text/event-stream; charset=utf-8',
          'Cache-Control': 'no-cache, no-transform',
          'Connection': 'keep-alive',
          'X-Accel-Buffering': 'no',
          'Access-Control-Allow-Origin': '*',
        });
        res.write(': connected\n\n');
        sseClients.add(res);
        req.on('close', () => {
          sseClients.delete(res);
        });
        return;
      }

      if (pathname.startsWith('/api/')) {
        throw new HttpError(404, 'API endpoint not found');
      }

      // Static frontend routes
      if (method === 'GET' || method === 'HEAD') {
        serveStatic(res, distDir, pathname, method === 'HEAD');
        return;
      }

      throw new HttpError(405, 'Method not allowed');
    } catch (err) {
      sendError(res, err);
    }
  });

  server.on('close', cleanupWatcher);

  return { server, root: resolvedRoot, cleanupWatcher };
}

function listenWithAutoPort(server, startPort, host = '127.0.0.1', maxAttempts = 50) {
  return new Promise((resolve, reject) => {
    let port = startPort;
    let attempts = 0;

    function tryListen() {
      const onError = (err) => {
        server.off('listening', onListening);
        if (err.code === 'EADDRINUSE' && startPort !== 0 && attempts < maxAttempts) {
          attempts += 1;
          port += 1;
          tryListen();
        } else {
          reject(err);
        }
      };

      const onListening = () => {
        server.off('error', onError);
        const addr = server.address();
        resolve(typeof addr === 'object' && addr ? addr.port : port);
      };

      server.once('error', onError);
      server.once('listening', onListening);
      server.listen(port, host);
    }

    tryListen();
  });
}

function openBrowser(url) {
  try {
    if (process.platform === 'win32') {
      const child = spawn('cmd', ['/c', 'start', '', url], {
        detached: true,
        stdio: 'ignore',
        windowsHide: true,
      });
      child.unref();
    } else if (process.platform === 'darwin') {
      const child = spawn('open', [url], {
        detached: true,
        stdio: 'ignore',
      });
      child.unref();
    } else {
      const child = spawn('xdg-open', [url], {
        detached: true,
        stdio: 'ignore',
      });
      child.unref();
    }
  } catch {
    // Non-fatal if opening browser fails in headless environment
  }
}

export function parseCliArgs(argv) {
  let targetDir = null;
  let port = 3456;
  let open = true;
  let help = false;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--no-open') {
      open = false;
    } else if (arg === '-h' || arg === '--help') {
      help = true;
    } else if (arg === '--port' || arg === '-p') {
      const val = argv[++i];
      const parsed = Number.parseInt(val, 10);
      if (Number.isNaN(parsed) || parsed < 0 || parsed > 65535) {
        throw new Error(`Invalid port value: ${val}`);
      }
      port = parsed;
    } else if (arg.startsWith('--port=')) {
      const val = arg.slice('--port='.length);
      const parsed = Number.parseInt(val, 10);
      if (Number.isNaN(parsed) || parsed < 0 || parsed > 65535) {
        throw new Error(`Invalid port value: ${val}`);
      }
      port = parsed;
    } else if (!arg.startsWith('-') && !targetDir) {
      targetDir = arg;
    }
  }

  return { targetDir, port, open, help };
}

export async function startServer({
  targetDir = DEFAULT_DEMO_DIR,
  distDir = DEFAULT_DIST_DIR,
  port = 3456,
  host = '127.0.0.1',
  open = false,
  debounceMs = 100,
  keepaliveMs = 25000,
} = {}) {
  let effectiveTarget = path.resolve(targetDir);
  let initialFile = null;

  // Support dragging a single Markdown file onto the launcher
  if (fs.existsSync(effectiveTarget) && fs.statSync(effectiveTarget).isFile()) {
    initialFile = path.basename(effectiveTarget);
    effectiveTarget = path.dirname(effectiveTarget);
  }

  const { server, root, cleanupWatcher } = createMarkdownServer({
    targetDir: effectiveTarget,
    distDir,
    debounceMs,
    keepaliveMs,
  });

  const actualPort = await listenWithAutoPort(server, port, host);
  const baseUrl = `http://localhost:${actualPort}`;
  const openUrl = initialFile ? `${baseUrl}/?file=${encodeURIComponent(initialFile)}` : baseUrl;

  if (open) {
    openBrowser(openUrl);
  }

  return {
    server,
    port: actualPort,
    url: baseUrl,
    openUrl,
    root,
    close: () =>
      new Promise((resolve) => {
        cleanupWatcher();
        server.close(() => resolve());
      }),
  };
}

const isMain =
  process.argv[1] &&
  (process.platform === 'win32'
    ? path.resolve(process.argv[1]).toLowerCase() === path.resolve(__filename).toLowerCase()
    : path.resolve(process.argv[1]) === path.resolve(__filename));

if (isMain) {
  try {
    const opts = parseCliArgs(process.argv.slice(2));
    if (opts.help) {
      console.log(`Usage: node server/server.mjs [targetDir] [--port 3456] [--no-open]

Options:
  targetDir        Directory (or Markdown file) to open (default: ./demo)
  --port, -p N     Starting port number (default: 3456, auto-increments if occupied)
  --no-open        Do not automatically open the browser
  -h, --help       Show this help message`);
      process.exit(0);
    }

    const resolvedTarget = opts.targetDir ? path.resolve(opts.targetDir) : DEFAULT_DEMO_DIR;
    const instance = await startServer({
      targetDir: resolvedTarget,
      port: opts.port,
      open: opts.open,
    });

    console.log('');
    console.log('  Local Markdown Reader');
    console.log(`  URL:   ${instance.url}`);
    console.log(`  Vault: ${instance.root}`);
    console.log('  Press Ctrl+C to stop.');
    console.log('');

    const shutdown = async () => {
      await instance.close();
      process.exit(0);
    };
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (err) {
    console.error(`[md-reader] Failed to start server: ${err.message}`);
    process.exit(1);
  }
}
