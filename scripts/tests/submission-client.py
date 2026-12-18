"""Exercise the installed-style CLI with simulated HTTP responses."""
import contextlib
import io
import json
import os
import sys
import unittest
from pathlib import Path
from unittest.mock import patch
from urllib.error import HTTPError

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'skills/getaitools-submission-review/scripts'))
import api


def conflict(code):
    data = json.dumps({'code': code, 'error': 'Server guidance'}).encode()
    return HTTPError('https://site.test', 409, 'Conflict', {}, io.BytesIO(data))


class ClientTest(unittest.TestCase):
    def setUp(self):
        self.out = io.StringIO()
        self.err = io.StringIO()
        self.enter = contextlib.ExitStack()
        self.addCleanup(self.enter.close)
        self.enter.enter_context(contextlib.redirect_stdout(self.out))
        self.enter.enter_context(contextlib.redirect_stderr(self.err))
        self.enter.enter_context(patch.dict(os.environ, GETAITOOLS_SITE_URL='https://site.test',
                                            GETAITOOLS_CRAWLER_WORKER_KEY='test-key'))
        self.enter.enter_context(patch('builtins.open', return_value=io.StringIO('{"submissionId":1}')))
        self.enter.enter_context(patch.object(sys, 'argv', ['api.py', 'publish', 'file']))
        self.sleep = self.enter.enter_context(patch.object(api.time, 'sleep'))
        self.send = self.enter.enter_context(patch.object(api, 'build_opener')).return_value.open

    def test_ambiguous(self):
        self.send.side_effect = [conflict('ambiguous_navigation_url'), io.BytesIO(b'{"status":"manual_review"}')]
        api.main()
        self.assertEqual(self.send.call_count, 2)
        self.sleep.assert_not_called()
        self.assertIn('Server guidance', self.err.getvalue())
        self.assertEqual(json.loads(self.out.getvalue())['reason'], 'ambiguous_navigation_url')

    def test_exhausted(self):
        self.send.side_effect = [conflict('catalog_changed') for _ in range(3)] + [io.BytesIO(b'{"status":"manual_review"}')]
        api.main()
        requests = [args[0][0] for args in self.send.call_args_list]
        self.assertEqual([r.selector for r in requests], ['/api/crawl/submissions'] * 3 + ['/api/crawl/submissions/fail'])
        self.assertEqual(json.loads(requests[-1].data), {'submissionId': 1, 'reason': 'catalog_changed'})
        self.assertEqual(self.sleep.call_count, 2)

    def test_recovered(self):
        self.send.side_effect = [conflict('catalog_changed'), io.BytesIO(b'{"status":"published"}')]
        api.main()
        self.assertEqual(json.loads(self.out.getvalue())['status'], 'published')
        self.assertEqual(self.send.call_count, 2)

    def test_failed_handoff(self):
        self.send.side_effect = [conflict('ambiguous_navigation_url'), conflict('not_pending')]
        with self.assertRaisesRegex(api.ApiError, 'not_pending'):
            api.main()
        self.assertEqual(self.out.getvalue(), '')

    def test_unrecognized_conflict(self):
        self.send.side_effect = conflict('unknown')
        with self.assertRaisesRegex(api.ApiError, 'Server guidance'):
            api.main()
        self.assertEqual(self.send.call_count, 1)

    def test_old_api(self):
        sys.argv = ['api.py', 'list']
        self.send.return_value = io.BytesIO(b'{"submissions":[]}')
        with self.assertRaisesRegex(ValueError, 'API v2'):
            api.main()


if __name__ == '__main__':
    unittest.main()
