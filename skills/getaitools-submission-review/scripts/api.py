#!/usr/bin/env python3
"""Call the GetAITools submission API without exposing the worker key in arguments."""
import json
import os
import sys
from urllib.error import HTTPError, URLError
from urllib.parse import urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def main():
    origin = os.environ.get('GETAITOOLS_SITE_URL', '').rstrip('/')
    key = os.environ.get('GETAITOOLS_CRAWLER_WORKER_KEY', '')
    parsed = urlsplit(origin)
    if not key or not parsed.hostname or not (parsed.scheme == 'https' or
                                               (parsed.scheme == 'http' and parsed.hostname == 'localhost')):
        raise ValueError('Set GETAITOOLS_SITE_URL to HTTPS and provide GETAITOOLS_CRAWLER_WORKER_KEY')
    if parsed.username or parsed.password or parsed.query or parsed.fragment or parsed.path not in ('', '/'):
        raise ValueError('GETAITOOLS_SITE_URL must be a site origin')
    endpoint = '/api/crawl/submissions'
    if len(sys.argv) == 2 and sys.argv[1] == 'list':
        body = None
    elif len(sys.argv) == 3 and sys.argv[1] == 'publish':
        with open(sys.argv[2], encoding='utf-8') as source:
            body = json.dumps(json.load(source)).encode('utf-8')
    elif len(sys.argv) == 4 and sys.argv[1] == 'fail':
        if sys.argv[3] not in ('invalid_url', 'inaccessible', 'insufficient_content', 'unsafe_url'):
            raise ValueError('Invalid failure reason')
        body = json.dumps({'submissionId': int(sys.argv[2]), 'reason': sys.argv[3]}).encode('utf-8')
        endpoint += '/fail'
    else:
        raise ValueError('Usage: api.py list | publish <result.json> | fail <id> <reason>')
    request = Request(origin + endpoint, data=body,
                      headers={'Authorization': 'Bearer ' + key, 'Content-Type': 'application/json',
                               'User-Agent': 'Mozilla/5.0'},
                      method='GET' if body is None else 'POST')
    try:
        with build_opener(NoRedirect).open(request, timeout=30) as response:
            print(json.dumps(json.load(response), ensure_ascii=False))
    except HTTPError as error:
        raise ValueError(f'GetAITools API returned HTTP {error.code}') from None
    except URLError:
        raise ValueError('GetAITools API could not be reached') from None


if __name__ == '__main__':
    try:
        main()
    except (ValueError, OSError, json.JSONDecodeError) as error:
        print(str(error), file=sys.stderr)
        sys.exit(1)
