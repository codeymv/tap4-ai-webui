// Run after pnpm cf:build. Fixtures use a separate, disposable local D1/R2 state.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { unstable_dev } from 'wrangler';

await mkdir('.wrangler', { recursive: true });
const state = await mkdtemp('.wrangler/english-preview-');
function seed(...args) {
  execFileSync('pnpm', ['exec', 'wrangler', 'd1', 'execute', 'getaitools', '--local', '--persist-to', state, ...args]);
}

let worker;
try {
  seed('--file', 'migrations/0001_initial.sql');
  seed(
    '--command',
    `
    INSERT INTO navigation_category (name, title) VALUES ('image', 'Image');
    INSERT INTO web_navigation (name, title, category_name, url, detail) VALUES
      ('example.com', 'Dot Test', 'image', 'https://example.org/dot', 'a b'),
      ('a.b 50%/#?', 'Slash Test', 'image', 'https://example.org/percent', '50%'),
      ('space name', 'Space Test', 'image', 'https://example.org/space', 'c#'),
      ('x%20', 'Literal Test', 'image', 'https://example.org/literal', '%20 %23');
  `,
  );
  worker = await unstable_dev('worker.ts', {
    config: 'wrangler.jsonc',
    local: true,
    persist: true,
    persistTo: state,
    port: 0,
    experimental: { disableExperimentalWarning: true },
  });
  const root = `http://localhost:${worker.port}`;
  const visit = (path) => fetch(root + path, { redirect: 'manual' });
  for (const [path, target] of [
    ['/ai/example.com/', '/ai/example.com'],
    ['/jp/ai/example.com/', '/ai/example.com'],
    ['/cn/query/tool.io/', '/query/tool.io'],
  ]) {
    const response = await visit(path + '?view=list');
    assert.equal(response.status, 308, path);
    assert.equal(response.headers.get('location'), root + target + '?view=list');
  }
  for (const [segment, search, name] of [
    ['50%25', '50%', 'a.b 50%/#?'],
    ['a%20b', 'a b', 'example.com'],
    ['c%23', 'c#', 'space name'],
    ['%2520', '%20', 'x%20'],
    ['%2523', '%23', 'x%20'],
  ]) {
    const response = await visit('/query/' + segment);
    assert.equal(response.status, 200, segment);
    const html = await response.text();
    // The App Router serializes the SearchForm prop in the inline Flight payload.
    assert.ok(html.includes(JSON.stringify(`"defaultSearch":"${search}"`).slice(1, -1)), segment);
    const path = '/ai/' + encodeURIComponent(name);
    assert.ok(html.includes(`href="${path}"`), path);
    const tool = await visit(path);
    assert.equal(tool.status, 200, path);
    assert.ok((await tool.text()).includes(`rel="canonical" href="https://getaitools.app${path}"`), path);
  }
  const first = await visit('/sitemap.xml?source=test');
  assert.equal(first.headers.get('x-sitemap-cache'), 'miss');
  const xml = await first.text();
  assert.ok(xml.includes('/ai/space%20name</loc>'));
  const cached = await visit('/sitemap.xml');
  assert.equal(cached.headers.get('x-sitemap-cache'), 'hit');
  assert.equal(await cached.text(), xml);
} finally {
  await worker?.stop();
  await rm(state, { recursive: true, force: true });
}
