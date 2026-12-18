#!/usr/bin/env python3
"""Exercise the review queue and failure SQL against local SQLite."""
from pathlib import Path
import re
import sqlite3

root = Path(__file__).resolve().parents[2]
queue_source = (root / 'app/api/crawl/submissions/route.ts').read_text()
fail_source = (root / 'app/api/crawl/submissions/fail/route.ts').read_text()
select = re.search(r'`(SELECT id, name, url FROM submit WHERE status = 0.*?)`', queue_source, re.S).group(1)
fail = re.search(r'`(INSERT INTO submission_review_failure .*?)`', fail_source, re.S).group(1)
db = sqlite3.connect(':memory:')
db.executescript((root / 'migrations/0001_initial.sql').read_text())
db.executescript((root / 'migrations/0003_submission_review_failure.sql').read_text())
db.executemany('INSERT INTO submit(id, url) VALUES (?, ?)', [(i, f'https://example{i}.com/') for i in range(1, 13)])
assert [r[0] for r in db.execute(select)] == list(range(1, 11))
for i in range(1, 11):
    db.execute(fail, ('inaccessible', i))
assert [r[0] for r in db.execute(select)] == [11, 12]
assert db.execute('SELECT count(*) FROM submit WHERE status=0').fetchone()[0] == 12
db.execute('DELETE FROM submission_review_failure WHERE submission_id=1')
assert [r[0] for r in db.execute(select)] == [1, 11, 12]
print('manual-review queue: ok')
