import { NextRequest } from 'next/server';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { POST as fail } from './fail/route';
import { GET, POST } from './route';

const mocks = vi.hoisted(() => ({ db: null as any }));
vi.mock('@/db/d1', () => ({ default: () => mocks.db }));
vi.mock('@/lib/crawler/worker-auth', () => ({ default: () => true }));
vi.mock('@/lib/catalog-cache', () => ({ revalidateCatalog: () => {} }));

const wranglerRequire = createRequire(require.resolve('wrangler/package.json'));
const { Miniflare } = wranglerRequire('miniflare');
const mf = new Miniflare({
  modules: true,
  script: 'export default { fetch() { return new Response("ok") } }',
  d1Databases: ['DB'],
  compatibilityDate: '2025-04-01',
});
const detail = `### Overview\n\n${'A detailed factual description of a product and its intended use. '.repeat(4)}\n\n### Features\n\n${'The service supports a workflow using information supplied by users. '.repeat(4)}\n\n### Usage\n\n${'Users can review the output and adjust it to suit their own requirements. '.repeat(4)}`;
function request(id: number, url: string, imageUrl: string | null = null) {
  return new NextRequest('https://site.test/api/crawl/submissions', {
    method: 'POST',
    body: JSON.stringify({
      submissionId: id,
      canonicalUrl: url,
      categoryName: 'other',
      title: 'New title',
      description: 'A factual description of this product and its supported workflow.',
      detail,
      imageUrl,
    }),
  });
}

beforeAll(async () => {
  mocks.db = await mf.getD1Database('DB');
  const sql = readFileSync('migrations/0001_initial.sql', 'utf8')
    .split('\n')
    .filter((line) => !line.trimStart().startsWith('--'))
    .join('\n')
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean);
  await mocks.db.batch(sql.map((s) => mocks.db.prepare(s)));
  await mocks.db.prepare(readFileSync('migrations/0003_submission_review_failure.sql', 'utf8')).run();
  const revisionSql = readFileSync('migrations/0004_navigation_revision.sql', 'utf8');
  const prefix = revisionSql
    .split('CREATE TRIGGER')[0]
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean);
  const triggers = revisionSql.match(/CREATE TRIGGER[\s\S]*?END;/g) || [];
  await mocks.db.batch([...prefix, ...triggers].map((s) => mocks.db.prepare(s)));
  await mocks.db.prepare("INSERT INTO navigation_category(name,del_flag) VALUES ('other',0)").run();
}, 60000);
afterAll(async () => mf.dispose(), 60000);
beforeEach(async () => {
  await mocks.db.batch([
    mocks.db.prepare('DELETE FROM submission_review_failure'),
    mocks.db.prepare('DELETE FROM submit'),
    mocks.db.prepare('DELETE FROM web_navigation'),
  ]);
}, 60000);

describe('submission publishing on D1', () => {
  it.each(['https://example.com', 'https://example.com/?utm_source=ad&gclid=abc'])(
    'updates existing URL variant %s and retains its name',
    async (oldUrl) => {
      await mocks.db
        .prepare('INSERT INTO web_navigation(name,title,url) VALUES (?,?,?)')
        .bind('existing-name', 'Old', oldUrl)
        .run();
      await mocks.db.prepare('INSERT INTO submit(id,url) VALUES (1,?)').bind('https://example.com/').run();
      expect((await POST(request(1, 'https://example.com/'))).status).toBe(200);
      const rows = await mocks.db.prepare('SELECT name,title,url FROM web_navigation').all();
      expect(rows.results).toEqual([{ name: 'existing-name', title: 'New title', url: oldUrl }]);
      expect((await mocks.db.prepare('SELECT status FROM submit WHERE id=1').first()).status).toBe(1);
    },
  );
  it.each([null, 'https://cdn.getaitools.app/covers/existing.webp'])(
    'persists the correct cover and thumbnail when imageUrl is %s',
    async (imageUrl) => {
      const url = 'https://example.com/';
      const cover = 'https://example.com/cover.png';
      const thumbnail = 'https://example.com/thumb.png';
      await mocks.db.batch([
        mocks.db
          .prepare('INSERT INTO web_navigation(name,url,image_url,thumbnail_url) VALUES (?,?,?,?)')
          .bind('existing', url, cover, thumbnail),
        mocks.db.prepare('INSERT INTO submit(id,url) VALUES (1,?)').bind(url),
      ]);
      expect((await POST(request(1, url, imageUrl))).status).toBe(200);
      const row = await mocks.db
        .prepare("SELECT image_url, thumbnail_url FROM web_navigation WHERE name='existing'")
        .first();
      expect(row).toEqual({ image_url: imageUrl ?? cover, thumbnail_url: imageUrl ?? thumbnail });
    },
  );
  it('prevents duplicates when equivalent submissions publish concurrently', async () => {
    await mocks.db.batch([
      mocks.db.prepare('INSERT INTO submit(id,url) VALUES (1,?)').bind('https://example.com/'),
      mocks.db.prepare('INSERT INTO submit(id,url) VALUES (2,?)').bind('https://example.com/?utm_source=x'),
    ]);
    const responses = await Promise.all([
      POST(request(1, 'https://example.com/')),
      POST(request(2, 'https://example.com/')),
    ]);
    expect(responses.every((r) => [200, 409].includes(r.status))).toBe(true);
    expect(responses.some((r) => r.status === 200)).toBe(true);
    expect((await mocks.db.prepare('SELECT count(*) AS n FROM web_navigation').first()).n).toBe(1);
    await Promise.all(
      responses.map(async (response, index) => {
        if (response.status === 409) expect((await POST(request(index + 1, 'https://example.com/'))).status).toBe(200);
      }),
    );
    expect((await mocks.db.prepare('SELECT count(*) AS n FROM web_navigation').first()).n).toBe(1);
  });
  it('preserves existing covers when a submission has no suitable image', async () => {
    await mocks.db.prepare('INSERT INTO web_navigation(name,title,url,image_url,thumbnail_url) VALUES (?,?,?,?,?)')
      .bind('existing', 'Old', 'https://example.com/', 'https://example.com/cover.png', 'https://example.com/thumb.png').run();
    await mocks.db.prepare("INSERT INTO submit(id,url) VALUES (1,'https://example.com/')").run();
    expect((await POST(request(1, 'https://example.com/'))).status).toBe(200);
    expect(await mocks.db.prepare("SELECT image_url, thumbnail_url FROM web_navigation WHERE name='existing'").first())
      .toEqual({ image_url: 'https://example.com/cover.png', thumbnail_url: 'https://example.com/thumb.png' });
  });
  it('rejects ambiguous existing variants without publishing', async () => {
    await mocks.db.batch([
      mocks.db.prepare("INSERT INTO web_navigation(name,url) VALUES ('one','https://example.com')"),
      mocks.db.prepare("INSERT INTO web_navigation(name,url) VALUES ('two','https://example.com/?utm_source=x')"),
      mocks.db.prepare("INSERT INTO submit(id,url) VALUES (1,'https://example.com/')"),
    ]);
    const conflict = await POST(request(1, 'https://example.com/'));
    expect(conflict.status).toBe(409);
    expect(await conflict.json()).toMatchObject({ code: 'ambiguous_navigation_url' });
    expect((await mocks.db.prepare('SELECT status FROM submit WHERE id=1').first()).status).toBe(0);
  });
  it('finds an existing variant beyond the first result page', async () => {
    await mocks.db
      .prepare(
        `WITH RECURSIVE seq(n) AS (SELECT 1 UNION ALL SELECT n + 1 FROM seq WHERE n < 500)
      INSERT INTO web_navigation(name,url) SELECT 'tool-' || n, 'https://tool-' || n || '.example/' FROM seq`,
      )
      .run();
    await mocks.db
      .prepare("INSERT INTO web_navigation(name,url) VALUES ('late','https://example.com?utm_source=x')")
      .run();
    await mocks.db.prepare("INSERT INTO submit(id,url) VALUES (1,'https://example.com/')").run();
    expect((await POST(request(1, 'https://example.com/'))).status).toBe(200);
    expect((await mocks.db.prepare("SELECT title FROM web_navigation WHERE name='late'").first()).title).toBe(
      'New title',
    );
    expect((await mocks.db.prepare('SELECT count(*) AS n FROM web_navigation').first()).n).toBe(501);
  });
  it('rejects a stale scan when another writer changes the catalog before publication', async () => {
    await mocks.db.prepare("INSERT INTO submit(id,url) VALUES (1,'https://example.com/')").run();
    const realDb = mocks.db;
    mocks.db = {
      prepare: realDb.prepare.bind(realDb),
      batch: async (statements: unknown[]) => {
        await realDb
          .prepare("INSERT INTO web_navigation(name,url) VALUES ('other','https://example.com?utm_source=x')")
          .run();
        return realDb.batch(statements);
      },
    };
    try {
      const conflict = await POST(request(1, 'https://example.com/'));
      expect(conflict.status).toBe(409);
      expect(await conflict.json()).toMatchObject({ code: 'catalog_changed' });
      expect((await realDb.prepare('SELECT status FROM submit WHERE id=1').first()).status).toBe(0);
      expect((await realDb.prepare('SELECT count(*) AS n FROM web_navigation').first()).n).toBe(1);
    } finally {
      mocks.db = realDb;
    }
  });

  it('advances beyond ten conflicted submissions and preserves manual decisions', async () => {
    const { db } = mocks;
    const list = async () => {
      const response = await GET(new NextRequest('https://site.test/'));
      expect(response.status).toBe(200);
      const data = (await response.json()) as { submissions: { id: number }[] };
      return data.submissions;
    };
    const report = (submissionId: number, reason: string) =>
      fail(
        new NextRequest('https://site.test/api/crawl/submissions/fail', {
          method: 'POST',
          body: JSON.stringify({ submissionId, reason }),
        }),
      );
    await db
      .prepare(
        `WITH RECURSIVE seq(n) AS (SELECT 1 UNION ALL SELECT n + 1 FROM seq WHERE n < 12)
      INSERT INTO submit(id,url) SELECT n, 'https://tool-' || n || '.example/' FROM seq`,
      )
      .run();
    const first = await list();
    expect(first).toHaveLength(10);
    await Promise.all(
      first.map(async ({ id }) => {
        const reason = id % 2 ? 'catalog_changed' : 'ambiguous_navigation_url';
        expect((await report(id, reason)).status).toBe(200);
      }),
    );
    expect((await report(1, 'ambiguous_navigation_url')).status).toBe(409);
    expect(await db.prepare('SELECT reason FROM submission_review_failure WHERE submission_id=1').first()).toEqual({
      reason: 'catalog_changed',
    });
    expect(await (await POST(request(1, 'https://tool-1.example/'))).json()).toMatchObject({ code: 'not_pending' });
    expect((await list()).map(({ id }) => id)).toEqual([11, 12]);
    expect((await POST(request(11, 'https://tool-11.example/'))).status).toBe(200);
    expect((await report(11, 'catalog_changed')).status).toBe(409);
  });
});
