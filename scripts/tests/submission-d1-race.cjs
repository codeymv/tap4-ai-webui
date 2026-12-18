const fs = require('node:fs');
const assert = require('node:assert/strict');
const { createRequire } = require('node:module');
const path = require('node:path');
const root = path.resolve(__dirname, '../..') + path.sep;
const wranglerRequire = createRequire(require.resolve('wrangler/package.json'));
const { Miniflare } = wranglerRequire('miniflare');
const file = (path) => fs.readFileSync(root + path, 'utf8');
const source = file('app/api/crawl/submissions/route.ts');
const failure = file('app/api/crawl/submissions/fail/route.ts').match(/`(INSERT INTO submission_review_failure [\s\S]*?)`/)[1];
const pending = source.match(/const pending = `([\s\S]*?)`/)[1];
const insert = source.match(/`(INSERT INTO web_navigation\s+\(name, title, content, detail, url, image_url, thumbnail_url, collection_time, tag_name, category_name\)[\s\S]*?)`/)[1].replace('${pending}', pending);
const update = source.match(/(UPDATE submit SET status = 1 WHERE id = \? AND status = 0 AND changes\(\) = 1)/)[1];
(async () => {
  const mf = new Miniflare({ modules: true, script: 'export default { fetch() { return new Response("ok") } }', d1Databases: ['DB'], compatibilityDate: '2025-04-01' });
  try {
    const db = await mf.getD1Database('DB');
    for (const migration of ['migrations/0001_initial.sql', 'migrations/0003_submission_review_failure.sql']) {
      const statements = file(migration).split('\n').filter((line) => !line.trimStart().startsWith('--')).join('\n').split(';').map((sql) => sql.trim()).filter(Boolean);
      await db.batch(statements.map((sql) => db.prepare(sql)));
    }
    const revisionSql = file('migrations/0004_navigation_revision.sql');
    const prefix = revisionSql.split('CREATE TRIGGER')[0].split(';').map((sql) => sql.trim()).filter(Boolean);
    const triggers = revisionSql.match(/CREATE TRIGGER[\s\S]*?END;/g) || [];
    await db.batch([...prefix, ...triggers].map((sql) => db.prepare(sql)));
    for (let id = 1; id <= 10; id++) {
      const url = `https://example${id}.com/`;
      await db.prepare('INSERT INTO submit(id,url) VALUES (?, ?)').bind(id, url).run();
      const revision = (await db.prepare('SELECT revision FROM navigation_revision').first()).revision;
      const pub = () => db.batch([
        db.prepare(insert).bind(`submission-${id}`, 'Title', 'Description', 'Detail', url, null, null, 'other', 'other', id, url, revision),
        db.prepare(update).bind(id),
      ]);
      const failed = () => db.prepare(failure).bind('unsafe_url', id).run();
      await Promise.all([pub(), failed()]);
      const row = await db.prepare('SELECT status,(SELECT count(*) FROM submission_review_failure WHERE submission_id=?) AS failures,(SELECT count(*) FROM web_navigation WHERE url=?) AS entries FROM submit WHERE id=?').bind(id, url, id).first();
      assert.ok((row.status === 0 && row.failures === 1 && row.entries === 0) || (row.status === 1 && row.failures === 0 && row.entries === 1), JSON.stringify(row));
    }
    console.log('local Miniflare D1 concurrent fail/publish: 10 races passed');
  } finally { await mf.dispose(); }
})().catch((error) => { console.error(error.message); process.exitCode = 1; });
