import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { startServer, resolveSafePath, parseCliArgs } from './server.mjs';

function makeTempWorkspace() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'md-reader-test-'));
  // Create sample markdown files & dirs
  fs.writeFileSync(path.join(tmpDir, '01-intro.md'), '# Intro\nHello World\nKaTeX test line\n', 'utf8');
  fs.writeFileSync(path.join(tmpDir, '02-notes.markdown'), '# Notes\nAnother hello match\n', 'utf8');
  fs.writeFileSync(path.join(tmpDir, '10-later.txt'), 'Plain text note with HELLO\n', 'utf8');
  fs.writeFileSync(path.join(tmpDir, 'ignore.bin'), Buffer.from([0, 1, 2, 3]));

  fs.mkdirSync(path.join(tmpDir, 'guides'), { recursive: true });
  fs.writeFileSync(path.join(tmpDir, 'guides', 'arch.mdx'), '# Architecture\nNested doc\n', 'utf8');

  fs.mkdirSync(path.join(tmpDir, 'assets'), { recursive: true });
  fs.writeFileSync(
    path.join(tmpDir, 'assets', 'icon.svg'),
    '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"></svg>',
    'utf8'
  );
  // Minimal 1x1 PNG header bytes for content-type test
  fs.writeFileSync(
    path.join(tmpDir, 'assets', 'pixel.png'),
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  );

  // Ignored directories
  fs.mkdirSync(path.join(tmpDir, '.git'), { recursive: true });
  fs.writeFileSync(path.join(tmpDir, '.git', 'secret.md'), '# Hidden git doc\n', 'utf8');
  fs.mkdirSync(path.join(tmpDir, 'node_modules', 'pkg'), { recursive: true });
  fs.writeFileSync(path.join(tmpDir, 'node_modules', 'pkg', 'readme.md'), '# Node mod\n', 'utf8');
  fs.mkdirSync(path.join(tmpDir, 'dist'), { recursive: true });
  fs.writeFileSync(path.join(tmpDir, 'dist', 'built.md'), '# Dist doc\n', 'utf8');
  fs.mkdirSync(path.join(tmpDir, '.hidden'), { recursive: true });
  fs.writeFileSync(path.join(tmpDir, '.hidden', 'secret.md'), '# Hidden dir\n', 'utf8');

  // Fake dist dir for static fallback testing
  const fakeDist = fs.mkdtempSync(path.join(os.tmpdir(), 'md-reader-dist-'));
  fs.writeFileSync(path.join(fakeDist, 'index.html'), '<!doctype html><html><body>OK</body></html>', 'utf8');

  return { tmpDir, fakeDist };
}

describe('server.mjs API & Security', () => {
  let tmpDir;
  let fakeDist;
  let instance;
  let baseUrl;

  before(async () => {
    ({ tmpDir, fakeDist } = makeTempWorkspace());
    instance = await startServer({
      targetDir: tmpDir,
      distDir: fakeDist,
      port: 0,
      open: false,
      debounceMs: 40,
      keepaliveMs: 60000,
    });
    baseUrl = instance.url;
  });

  after(async () => {
    if (instance) await instance.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
    fs.rmSync(fakeDist, { recursive: true, force: true });
  });

  it('GET /api/info returns server metadata', async () => {
    const res = await fetch(`${baseUrl}/api/info`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.mode, 'server');
    assert.equal(data.root, path.resolve(tmpDir));
    assert.equal(data.rootName, path.basename(tmpDir));
    assert.equal(data.version, '1.0.0');
    assert.equal(data.writable, true);
  });

  it('GET /api/tree returns sorted markdown tree skipping ignored dirs', async () => {
    const res = await fetch(`${baseUrl}/api/tree`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.root, path.basename(tmpDir));
    assert.ok(Array.isArray(data.nodes));

    // Directories first, then naturally sorted files
    assert.equal(data.nodes[0].type, 'dir');
    assert.equal(data.nodes[0].name, 'guides');
    assert.equal(data.nodes[0].path, 'guides');
    assert.equal(data.nodes[0].children.length, 1);
    assert.equal(data.nodes[0].children[0].path, 'guides/arch.mdx');

    const fileNames = data.nodes.filter((n) => n.type === 'file').map((n) => n.name);
    assert.deepEqual(fileNames, ['01-intro.md', '02-notes.markdown', '10-later.txt']);

    // Ignored dirs and non-doc files excluded
    const allNames = data.nodes.map((n) => n.name);
    assert.ok(!allNames.includes('.git'));
    assert.ok(!allNames.includes('node_modules'));
    assert.ok(!allNames.includes('dist'));
    assert.ok(!allNames.includes('.hidden'));
    assert.ok(!allNames.includes('ignore.bin'));
    assert.ok(!allNames.includes('assets'));
  });

  it('GET /api/file reads existing file and returns 404 for missing file', async () => {
    const res = await fetch(`${baseUrl}/api/file?path=${encodeURIComponent('guides/arch.mdx')}`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.path, 'guides/arch.mdx');
    assert.equal(data.name, 'arch.mdx');
    assert.match(data.content, /# Architecture/);
    assert.ok(typeof data.size === 'number' && data.size > 0);
    assert.ok(typeof data.mtime === 'string');

    const missing = await fetch(`${baseUrl}/api/file?path=does-not-exist.md`);
    assert.equal(missing.status, 404);
  });

  it('POST / PUT / RENAME / DELETE file CRUD lifecycle works cleanly', async () => {
    // POST create new file in nested dir
    const createRes = await fetch(`${baseUrl}/api/file`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: 'sub/created.md', content: '# Created\nInitial' }),
    });
    assert.equal(createRes.status, 201);
    const created = await createRes.json();
    assert.equal(created.ok, true);
    assert.equal(created.path, 'sub/created.md');
    assert.ok(created.mtime);

    // POST duplicate returns 409
    const dupRes = await fetch(`${baseUrl}/api/file`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: 'sub/created.md', content: 'dup' }),
    });
    assert.equal(dupRes.status, 409);

    // PUT updates file content
    const putRes = await fetch(`${baseUrl}/api/file`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: 'sub/created.md', content: '# Updated\n中文内容' }),
    });
    assert.equal(putRes.status, 200);
    const updated = await putRes.json();
    assert.equal(updated.ok, true);

    const readAfterPut = await (await fetch(`${baseUrl}/api/file?path=sub/created.md`)).json();
    assert.equal(readAfterPut.content, '# Updated\n中文内容');

    // POST /api/rename renames file
    const renameRes = await fetch(`${baseUrl}/api/rename`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ oldPath: 'sub/created.md', newPath: 'sub/renamed-中文.md' }),
    });
    assert.equal(renameRes.status, 200);
    const renamed = await renameRes.json();
    assert.equal(renamed.ok, true);
    assert.equal(renamed.path, 'sub/renamed-中文.md');

    const oldRead = await fetch(`${baseUrl}/api/file?path=sub/created.md`);
    assert.equal(oldRead.status, 404);

    // DELETE removes file
    const delRes = await fetch(
      `${baseUrl}/api/file?path=${encodeURIComponent('sub/renamed-中文.md')}`,
      { method: 'DELETE' }
    );
    assert.equal(delRes.status, 200);
    const deleted = await delRes.json();
    assert.equal(deleted.ok, true);

    const afterDel = await fetch(
      `${baseUrl}/api/file?path=${encodeURIComponent('sub/renamed-中文.md')}`
    );
    assert.equal(afterDel.status, 404);
  });

  it('GET /api/search performs case-insensitive search with accurate match offsets', async () => {
    const res = await fetch(`${baseUrl}/api/search?q=hello`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.results.length, 3);

    for (const fileResult of data.results) {
      assert.ok(fileResult.matches.length >= 1);
      for (const m of fileResult.matches) {
        assert.ok(m.line >= 1);
        const slice = m.text.slice(m.matchStart, m.matchEnd).toLowerCase();
        assert.equal(slice, 'hello');
      }
    }

    // Ensure ignored dirs are not searched
    const hiddenSearch = await (await fetch(`${baseUrl}/api/search?q=Hidden`)).json();
    assert.equal(hiddenSearch.results.length, 0);
  });

  it('GET /api/asset streams local SVG and PNG with accurate Content-Type', async () => {
    const svgRes = await fetch(`${baseUrl}/api/asset?path=assets/icon.svg`);
    assert.equal(svgRes.status, 200);
    assert.match(svgRes.headers.get('content-type') || '', /image\/svg\+xml/);
    const svgText = await svgRes.text();
    assert.match(svgText, /<svg/);

    const pngRes = await fetch(`${baseUrl}/api/asset?path=assets/pixel.png`);
    assert.equal(pngRes.status, 200);
    assert.match(pngRes.headers.get('content-type') || '', /image\/png/);
  });

  it('Blocks path traversal and absolute paths with HTTP 403', async () => {
    const badPaths = [
      '../outside.md',
      'guides/../../outside.md',
      '/etc/passwd',
      'C:\\Windows\\win.ini',
      'foo\0bar.md',
    ];

    for (const p of badPaths) {
      const getFile = await fetch(`${baseUrl}/api/file?path=${encodeURIComponent(p)}`);
      assert.equal(getFile.status, 403, `Expected 403 for GET /api/file?path=${p}`);

      const getAsset = await fetch(`${baseUrl}/api/asset?path=${encodeURIComponent(p)}`);
      assert.equal(getAsset.status, 403, `Expected 403 for GET /api/asset?path=${p}`);

      const putFile = await fetch(`${baseUrl}/api/file`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: p, content: 'pwn' }),
      });
      assert.equal(putFile.status, 403, `Expected 403 for PUT /api/file path=${p}`);
    }

    assert.throws(() => resolveSafePath(tmpDir, '../../escape.md'), { status: 403 });
  });

  it('GET /api/watch emits SSE change events when files change', async () => {
    const received = await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        req.destroy();
        reject(new Error('Timed out waiting for SSE change event'));
      }, 4000);

      let buffer = '';
      const req = http.get(`${baseUrl}/api/watch`, (res) => {
        assert.equal(res.statusCode, 200);
        assert.match(res.headers['content-type'] || '', /text\/event-stream/);

        let triggered = false;
        res.on('data', (chunk) => {
          buffer += chunk.toString('utf8');
          if (!triggered && buffer.includes(': connected')) {
            triggered = true;
            // Modify a file inside watched root
            setTimeout(() => {
              fs.writeFileSync(path.join(tmpDir, 'watch-trigger.md'), '# Watched\n', 'utf8');
            }, 30);
          }
          if (buffer.includes('event: change') && buffer.includes('"type":"change"')) {
            clearTimeout(timeout);
            req.destroy();
            resolve(buffer);
          }
        });
      });

      req.on('error', (err) => {
        if (err.code !== 'ECONNRESET') {
          clearTimeout(timeout);
          reject(err);
        }
      });
    });

    assert.match(received, /event: change/);
    assert.match(received, /watch-trigger\.md/);
  });

  it('Serves static index.html fallback for non-API routes and auto-increments occupied port', async () => {
    const htmlRes = await fetch(`${baseUrl}/some/client/route`);
    assert.equal(htmlRes.status, 200);
    assert.match(await htmlRes.text(), /<body>OK<\/body>/);

    // Test auto-increment port when occupied
    const second = await startServer({
      targetDir: tmpDir,
      distDir: fakeDist,
      port: instance.port,
      open: false,
    });
    try {
      assert.ok(second.port > instance.port);
    } finally {
      await second.close();
    }
  });

  it('parseCliArgs parses targetDir, port, and --no-open', () => {
    const parsed = parseCliArgs(['./my-vault', '--port', '4567', '--no-open']);
    assert.equal(parsed.targetDir, './my-vault');
    assert.equal(parsed.port, 4567);
    assert.equal(parsed.open, false);

    const parsedEq = parseCliArgs(['--port=8080']);
    assert.equal(parsedEq.targetDir, null);
    assert.equal(parsedEq.port, 8080);
    assert.equal(parsedEq.open, true);
  });
});
