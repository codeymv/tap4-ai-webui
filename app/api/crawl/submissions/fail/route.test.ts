import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

import createTestDatabase from '../../../../../lib/crawler/test-d1';
import { POST } from './route';

const mocks = vi.hoisted(() => ({ database: vi.fn() }));
vi.mock('server-only', () => ({}));
vi.mock('@/db/d1', () => ({ default: mocks.database }));
vi.mock('@/lib/crawler/worker-auth', async () => ({
  default: (await import('../../../../../lib/crawler/worker-auth')).default,
}));

const originalKey = process.env.CRAWLER_WORKER_KEY;
afterEach(() => {
  if (originalKey === undefined) delete process.env.CRAWLER_WORKER_KEY;
  else process.env.CRAWLER_WORKER_KEY = originalKey;
  vi.clearAllMocks();
});

function request(key: string, body: unknown) {
  return new NextRequest('https://getaitools.test/api/crawl/submissions/fail', {
    method: 'POST',
    headers: { authorization: key, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

describe('submission failure API', () => {
  it('requires the real configured worker key', async () => {
    delete process.env.CRAWLER_WORKER_KEY;
    expect((await POST(request('Bearer test', { submissionId: 1, reason: 'inaccessible' }))).status).toBe(401);
    process.env.CRAWLER_WORKER_KEY = 'test';
    expect((await POST(request('Bearer wrong', { submissionId: 1, reason: 'inaccessible' }))).status).toBe(401);
    const { database } = createTestDatabase(() => ({ changes: 1 }));
    mocks.database.mockReturnValue(database);
    expect((await POST(request('Bearer test', { submissionId: 1, reason: 'inaccessible' }))).status).toBe(200);
    expect((await POST(request('Bearer test', { submissionId: 1, reason: 'unexpected' }))).status).toBe(400);
  });
});
