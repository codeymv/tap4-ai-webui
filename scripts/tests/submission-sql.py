#!/usr/bin/env python3
"""Exercise the actual guarded update SQL against a local SQLite database."""
from pathlib import Path
import re
import sqlite3

root = Path(__file__).resolve().parents[2]
source = (root / 'app/api/crawl/submissions/route.ts').read_text()
pending = re.search(r'const pending = `(.*?)`', source, re.S).group(1)
publication = re.search(r'`(UPDATE web_navigation SET title = \?.*?)`', source, re.S).group(1).replace('${pending}', pending)
update = re.search(r'(UPDATE submit SET status = 1 WHERE id = \? AND status = 0 AND changes\(\) = 1)', source).group(1)
db = sqlite3.connect(':memory:')
for name in ('0001_initial.sql', '0003_submission_review_failure.sql', '0004_navigation_revision.sql'):
    db.executescript((root / 'migrations' / name).read_text())
db.execute("INSERT INTO submit(id,url) VALUES (1,'https://example.com/'), (2,'https://example.com/')")
db.execute("INSERT INTO web_navigation(name,title,url) VALUES ('existing','old','https://example.com')")
db.commit()


def publish(submission, title):
    with db:
        revision = db.execute('SELECT revision FROM navigation_revision').fetchone()[0]
        db.execute(publication, (title, 'summary', 'detail', None, None, 'other', 'other', 'existing', submission, 'https://example.com/', revision))
        db.execute(update, (submission,))
        return db.execute('SELECT changes()').fetchone()[0]


assert publish(1, 'new') == 1
assert db.execute("SELECT name,title,url FROM web_navigation").fetchone() == ('existing', 'new', 'https://example.com')
assert publish(1, 'stale') == 0
assert publish(2, 'second') == 1
assert db.execute('SELECT count(*),max(title) FROM web_navigation').fetchone() == (1, 'second')
print('submission publication SQL: ok')
