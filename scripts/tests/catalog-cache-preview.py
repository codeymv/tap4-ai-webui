"""Exercise cache invalidation against a local `wrangler dev` preview.

Run against an isolated, migrated --persist-to directory with CRAWLER_WORKER_KEY set:
  python3 scripts/tests/catalog-cache-preview.py <persist-dir> <port> <worker-key>
This script writes fixture rows to the local SQLite database only.
"""
import glob
import hashlib
import json
import re
import sqlite3
import sys
import time
import urllib.request
import uuid
from pathlib import Path

persist, port, key = sys.argv[1:]
files = glob.glob(str(Path(persist) / 'v3/d1/miniflare-D1DatabaseObject/*.sqlite'))
if len(files) != 1 or not port.isdecimal():
    raise SystemExit('Expected one local D1 SQLite database and a numeric local port')
base = f'http://127.0.0.1:{port}'
unique = uuid.uuid4().hex
category = 'cache-test-' + unique
candidate_title = 'Preview Candidate ' + unique
sentinel_title = 'Preview Sentinel ' + unique
lease_token = 'preview-lease-' + unique + '-' + unique
description = 'A preview description used to validate cache invalidation for this synthetic directory listing.'
detail = '\n\n'.join([
    '### Overview\n' + 'A synthetic preview entry with enough descriptive text to satisfy publication validation. ' * 3,
    '### Features\n' + 'Structured sample sections for catalog cache invalidation checks. ' * 4,
    '### Notes\n' + 'This fixture is inserted only into the local preview database for verification. ' * 4,
])

def request(path, data=None):
    headers = {'Authorization': 'Bearer ' + key, 'Content-Type': 'application/json'} if data else {}
    payload = json.dumps(data).encode() if data else None
    with urllib.request.urlopen(urllib.request.Request(base + path, payload, headers), timeout=30) as response:
        return response.read().decode()

def tool_count(html):
    match = re.search(r'>AI Tools</dt><dd[^>]*>([0-9,]+)', html)
    if not match:
        raise AssertionError('Could not find homepage tool count')
    return int(match.group(1).replace(',', ''))

url = 'https://' + unique + '.example'
with sqlite3.connect(files[0], timeout=30) as db:
    db.execute('INSERT INTO navigation_category(name,title) VALUES(?,?)', (category, 'Preview test'))
    candidate_id = db.execute(
        "INSERT INTO crawler_candidate(url,canonical_url,domain,source,status,locked_at,worker_lease_hash,"
        "worker_lease_expires_at,title) "
        "VALUES(?,?,?,'preview-test','processing',strftime('%Y-%m-%dT%H:%M:%fZ','now'),?,"
        "strftime('%Y-%m-%dT%H:%M:%fZ','now','+20 minutes'),?)",
        (url, url, unique + '.example', hashlib.sha256(lease_token.encode()).hexdigest(), candidate_title),
    ).lastrowid

before = request('/?sort=latest')
request('/?sort=latest')
llms_before = request('/llms.txt')
assert candidate_title not in before and candidate_title not in llms_before
count_before = tool_count(before)
# Insert directly, without calling the app invalidation helper: a warm cache must stay stale.
with sqlite3.connect(files[0], timeout=30) as db:
    db.execute("INSERT INTO web_navigation(name,title,url,category_name,collection_time) VALUES(?,?,?,?,datetime('now'))",
               ('sentinel-' + unique, sentinel_title, 'https://sentinel-' + unique + '.example', category))
stale = request('/?sort=latest')
assert sentinel_title not in stale and tool_count(stale) == count_before, 'Cache was not warm'
# Next's cache timestamps may have second-level precision.
time.sleep(1.1)
result = json.loads(request('/api/crawl/worker/result', {
    'candidateId': candidate_id,
    'leaseToken': lease_token,
    'canonicalUrl': url,
    'categoryName': category,
    'description': description,
    'detail': detail,
    'imageUrl': None,
    'title': candidate_title,
}))
assert result['status'] == 'published', result
after = request('/?sort=latest')
llms_after = request('/llms.txt')
assert candidate_title in after and sentinel_title in after, 'Homepage list stayed stale'
assert tool_count(after) == count_before + 2, 'Homepage count stayed stale'
assert candidate_title in llms_after and sentinel_title in llms_after, 'llms cache stayed stale'
print(f'PASS: warmed homepage and llms caches invalidated; count {count_before} -> {tool_count(after)}')
