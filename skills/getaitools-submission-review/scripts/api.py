#!/usr/bin/env python3
"""Call the GetAITools submission API without exposing the worker key in arguments."""
import json
import os
import sys
import time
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
    endpoint = origin + '/api/crawl/submissions'
    opener = build_opener(NoRedirect)

    def call(url, payload=None):
        body = None if payload is None else json.dumps(payload).encode('utf-8')
        request = Request(url, data=body, headers={
            'Authorization': 'Bearer ' + key, 'Content-Type': 'application/json',
            'User-Agent': 'Mozilla/5.0',
        })
        try:
            with opener.open(request, timeout=30) as response:
                return json.load(response)
        except HTTPError as error:
            with error:
                try:
                    data = json.loads(error.read(4096))
                except ValueError:
                    data = {}
            if not isinstance(data, dict):
                data = {}
            code = data.get('code')
            message = str(data.get('error', 'Request failed'))[:300].replace(key, '[redacted]')
            raise ApiError(error.code, code, message) from None
        except URLError:
            raise ValueError('GetAITools API could not be reached') from None

    if len(sys.argv) == 2 and sys.argv[1] == 'list':
        result = call(endpoint)
        if not isinstance(result, dict) or result.get('reviewApiVersion') != 2:
            raise ValueError('Require submission API v2 with migrations 0003 and 0004')
    elif len(sys.argv) == 3 and sys.argv[1] == 'publish':
        with open(sys.argv[2], encoding='utf-8') as source:
            result = publish(call, endpoint, json.load(source))
    elif len(sys.argv) == 4 and sys.argv[1] == 'fail':
        if sys.argv[3] not in ('invalid_url', 'inaccessible', 'insufficient_content', 'unsafe_url'):
            raise ValueError('Invalid failure reason')
        result = call(endpoint + '/fail', {'submissionId': int(sys.argv[2]), 'reason': sys.argv[3]})
    else:
        raise ValueError('Usage: api.py list | publish <result.json> | fail <id> <reason>')
    print(json.dumps(result, ensure_ascii=False))


class ApiError(ValueError):
    def __init__(self, status, code, message):
        self.status = status
        self.code = code if code in ('catalog_changed', 'ambiguous_navigation_url', 'not_pending') else None
        super().__init__(f'GetAITools HTTP {status} {self.code or "unknown"}: {message!r}')


def publish(call, endpoint, payload):
    for attempt in range(3):
        try:
            return call(endpoint, payload)
        except ApiError as error:
            if error.status != 409 or error.code not in ('catalog_changed', 'ambiguous_navigation_url'):
                raise
            print(error, file=sys.stderr)
            if error.code == 'catalog_changed' and attempt < 2:
                time.sleep(2 ** attempt)
                continue
            result = call(endpoint + '/fail', {'submissionId': payload['submissionId'], 'reason': error.code})
            return {**result, 'reason': error.code}


if __name__ == '__main__':
    try:
        main()
    except (ValueError, OSError, json.JSONDecodeError) as error:
        print(str(error), file=sys.stderr)
        sys.exit(1)
