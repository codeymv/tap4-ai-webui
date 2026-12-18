#!/usr/bin/env python3
"""Exercise the actual publication SQL against a local SQLite database."""
from pathlib import Path
import re
import sqlite3

root = Path(__file__).resolve().parents[2]
source = (root / 'app/api/crawl/submissions/route.ts').read_text()
insert = re.search(r'`(INSERT INTO web_navigation\s+\(name, title, content, detail, url, image_url, thumbnail_url, collection_time, tag_name, category_name\).*?)`', source, re.S).group(1)
update = re.search(r"'?(UPDATE submit SET status = 1 WHERE id = \? AND status = 0 AND changes\(\) = 1)'?", source).group(1)
db = sqlite3.connect(':memory:')
db.executescript((root / 'migrations/0001_initial.sql').read_text())
db.executescript((root / 'migrations/0003_submission_review_failure.sql').read_text())
db.execute("INSERT INTO submit(id,url) VALUES (1,'https://example.com/'), (2,'https://example.com/')")
db.execute("INSERT INTO web_navigation(name,title,url) VALUES ('existing','old','https://example.com/')")
db.commit()


def publish(submission, title):
    with db:
        db.execute(insert, (f'submission-{submission}', title, 'summary', 'detail', 'https://example.com/', None, None, 'other', 'other', submission, 'https://example.com/'))
        db.execute(update, (submission,))
        return db.execute('SELECT changes()').fetchone()[0]


assert publish(1, 'new') == 1
assert db.execute("SELECT name,title FROM web_navigation WHERE url='https://example.com/'").fetchone() == ('existing', 'new')
assert db.execute('SELECT status FROM submit WHERE id=1').fetchone()[0] == 1
assert publish(1, 'stale') == 0
assert db.execute("SELECT title FROM web_navigation WHERE name='existing'").fetchone()[0] == 'new'
assert publish(2, 'second') == 1
assert db.execute("SELECT count(*),max(title) FROM web_navigation").fetchone() == (1, 'second')
print('submission publication SQL: ok')
