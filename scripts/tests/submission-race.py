#!/usr/bin/env python3
"""Run the actual guarded SQL for both orderings, including legacy workers."""
from pathlib import Path
import re
import sqlite3

root = Path(__file__).resolve().parents[2]
read = lambda p: (root / p).read_text()
new = read('app/api/crawl/submissions/route.ts')
fail_source = read('app/api/crawl/submissions/fail/route.ts')
eligibility = re.search(r'`(\(source != .*?)`', read('lib/crawler/submission-eligibility.ts'), re.S).group(1)
now = "strftime('%Y-%m-%dT%H:%M:%fZ', 'now')"
fail = re.search(r'`(INSERT INTO submission_review_failure .*?)`', fail_source, re.S).group(1)
pending = re.search(r'const pending = `(.*?)`', new, re.S).group(1)
new_insert = re.search(r'`(INSERT INTO web_navigation\s+\(name, title, content, detail, url, image_url, thumbnail_url, collection_time, tag_name, category_name\).*?)`', new, re.S).group(1).replace('${pending}', pending)
new_update = re.search(r"(UPDATE submit SET status = 1 WHERE id = \? AND status = 0 AND changes\(\) = 1)", new).group(1)


def setup():
    db = sqlite3.connect(':memory:')
    db.executescript(read('migrations/0001_initial.sql'))
    db.executescript(read('migrations/0003_submission_review_failure.sql'))
    db.executescript(read('migrations/0004_navigation_revision.sql'))
    db.execute("INSERT INTO submit(id,url) VALUES (1,'https://example.com/')")
    db.execute("INSERT INTO crawler_candidate(id,url,canonical_url,domain,source,source_item_id,status,worker_lease_hash,worker_lease_expires_at) VALUES (1,'https://example.com/','https://example.com/','example.com','submission','1','processing','lease','2999-01-01T00:00:00Z')")
    db.commit()
    return db


def report(db):
    with db:
        return db.execute(fail, ('unsafe_url', 1)).rowcount


def publish_new(db):
    with db:
        revision = db.execute('SELECT revision FROM navigation_revision').fetchone()[0]
        db.execute(new_insert, ('submission-1', 'title', 'description', 'detail', 'https://example.com/', None, None, 'other', 'other', 1, 'https://example.com/', revision))
        return db.execute(new_update, (1,)).rowcount


def legacy_sql(path):
    source = read(path)
    insert = re.search(r'`(INSERT INTO web_navigation \(.*?ON CONFLICT\(url\).*?)`', source, re.S).group(1)
    update = re.search(r'`(UPDATE crawler_candidate\s+SET canonical_url = \?.*?)`', source, re.S).group(1)
    return [sql.replace('${NOW}', now).replace('${SUBMISSION_ELIGIBLE}', eligibility) for sql in (insert, update)]


def publish_legacy(db, worker):
    insert, update = legacy_sql('lib/crawler/worker-store-factory.ts' if worker else 'lib/crawler/store-factory.ts')
    values = ('old-name', 'title', 'description', 'detail', 'https://example.com/', None, None, 'other', 'other', 1)
    values += ('lease',) if worker else ('processing',)
    update_values = ('https://example.com/', 'other', 'description', 'detail', None, 'title', 1)
    update_values += ('lease',) if worker else ('processing',)
    with db:
        db.execute(insert, values)
        updated = db.execute(update, update_values).rowcount
        db.execute('UPDATE submit SET status = 1 WHERE id = ? AND status = 0 AND changes() = 1', (1,))
        return updated


for mode in ('new', 'legacy', 'worker'):
    publish = publish_new if mode == 'new' else lambda db: publish_legacy(db, mode == 'worker')
    db = setup()
    assert report(db) == 1 and report(db) == 1
    assert publish(db) == 0
    assert db.execute('SELECT count(*) FROM web_navigation').fetchone()[0] == 0
    assert db.execute('SELECT status FROM submit').fetchone()[0] == 0
    db = setup()
    assert publish(db) == 1
    assert report(db) == 0 and report(db) == 0
    assert publish(db) == 0
    assert db.execute('SELECT count(*) FROM submission_review_failure').fetchone()[0] == 0
    assert db.execute('SELECT status FROM submit').fetchone()[0] == 1
    print(mode, 'ordered race and repeat: ok')

for path in ('lib/crawler/store-factory.ts', 'lib/crawler/worker-store-factory.ts'):
    source = read(path)
    claimable = re.search(r'const CLAIMABLE = `(.*?)`;', source, re.S).group(1).replace('${NOW}', now)
    select = re.search(r'`(SELECT id FROM crawler_candidate WHERE .*? LIMIT \?)`', source, re.S).group(1)
    select = select.replace('${CLAIMABLE}', claimable).replace('${SUBMISSION_ELIGIBLE}', eligibility)
    db = setup()
    db.execute("UPDATE crawler_candidate SET status='pending'")
    assert db.execute(select, (10,)).fetchall() == [(1,)]
    assert report(db) == 1
    assert db.execute(select, (10,)).fetchall() == []
    print(path, 'excludes manual review from claims: ok')
