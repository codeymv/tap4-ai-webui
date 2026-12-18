import { afterEach, describe, expect, it, vi } from 'vitest';

import verifyWorkerAuthorization from './worker-auth';

vi.mock('server-only', () => ({}));

const originalKey = process.env.CRAWLER_WORKER_KEY;
afterEach(() => {
  if (originalKey === undefined) delete process.env.CRAWLER_WORKER_KEY;
  else process.env.CRAWLER_WORKER_KEY = originalKey;
});

describe('worker authorization', () => {
  it('requires a configured key and matching Bearer credential', () => {
    delete process.env.CRAWLER_WORKER_KEY;
    expect(verifyWorkerAuthorization('Bearer test-key')).toBe(false);
    process.env.CRAWLER_WORKER_KEY = 'test-key';
    expect(verifyWorkerAuthorization(null)).toBe(false);
    expect(verifyWorkerAuthorization('Bearer wrong-key')).toBe(false);
    expect(verifyWorkerAuthorization('Basic test-key')).toBe(false);
    expect(verifyWorkerAuthorization('Bearer test-key')).toBe(true);
  });
});
