import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import createTestDatabase from '../../../../lib/crawler/test-d1';
import { GET, POST } from './route';

const mocks = vi.hoisted(() => ({ database: vi.fn(), verify: vi.fn(), revalidate: vi.fn() }));
vi.mock('@/db/d1', () => ({ default: mocks.database }));
vi.mock('@/lib/crawler/worker-auth', () => ({ default: mocks.verify }));
vi.mock('@/lib/catalog-cache', () => ({ revalidateCatalog: mocks.revalidate }));

const content = {
  submissionId: 1,
  canonicalUrl: 'https://example.com/',
  categoryName: 'writing',
  title: 'Example',
  imageUrl: null,
  description: 'A factual summary of the product and its supported team workflow.',
  detail: `### Overview

Example helps product teams prepare launch content from structured briefs while keeping supplied facts central to each draft. The workspace supports repeatable communication work and keeps drafts available for editorial review.

Teams can prepare release notes, documentation, and launch copy from the same source information. They remain responsible for checking the result before publication.

### Key Features

- Drafts release notes from structured briefs
- Produces product documentation from supplied facts
- Creates launch copy for product teams
- Supports revision in one workspace

These capabilities keep drafting and editing in a consistent process. The generated material remains limited to the product information supplied by users.

### How to Use

Users provide a structured brief and select the type of material they need. Example creates a draft that can be inspected and revised in the workspace.

Editors verify important claims, adjust wording for their audience, and approve the finished copy for publication. This review keeps the final communication aligned with the original brief.`,
};

function post(value: unknown) {
  return new NextRequest('https://getaitools.test/api/crawl/submissions', {
    method: 'POST',
    body: JSON.stringify(value),
    headers: { 'content-type': 'application/json' },
  });
}

describe('submission worker API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.verify.mockReturnValue(true);
  });

  it('rejects unauthorized reads and writes', async () => {
    mocks.verify.mockReturnValue(false);
    expect((await GET(new NextRequest('https://getaitools.test/api/crawl/submissions'))).status).toBe(401);
    expect((await POST(post(content))).status).toBe(401);
    expect(mocks.database).not.toHaveBeenCalled();
  });

  it('lists only the first ten pending submissions in priority order', async () => {
    const { database, queries } = createTestDatabase((query) => {
      if (query.startsWith('SELECT revision')) return [{ revision: 0 }];
      if (query.includes('FROM submit')) return [{ id: 1, name: 'Example', url: 'https://example.com/' }];
      if (query.includes('FROM navigation_category')) return [{ name: 'writing', title: 'Writing' }];
      return [];
    });
    mocks.database.mockReturnValue(database);
    const response = await GET(new NextRequest('https://getaitools.test/api/crawl/submissions'));
    expect(await response.json()).toEqual({
      reviewApiVersion: 2,
      submissions: [{ id: 1, name: 'Example', url: 'https://example.com/' }],
      categories: [{ name: 'writing', title: 'Writing' }],
    });
    expect(queries[0].query).toContain('ORDER BY is_feature DESC, created_at ASC, id ASC LIMIT 10');
  });

  it('checks a CDN cover against the matched directory entry before publishing', async () => {
    const { database, queries } = createTestDatabase((query) => {
      if (query.startsWith('SELECT url FROM submit')) return [{ url: 'https://example.com/' }];
      if (query.startsWith('SELECT name FROM navigation_category')) return [{ name: 'writing' }];
      if (query.startsWith('SELECT revision')) return [{ revision: 1 }];
      if (query.startsWith('SELECT id, name, url FROM web_navigation')) {
        return [{ id: 1, name: 'existing', url: 'https://example.com?utm_source=test' }];
      }
      return [];
    });
    mocks.database.mockReturnValue(database);
    const wrongCover = 'https://cdn.getaitools.app/covers/other.webp';
    expect((await POST(post({ ...content, imageUrl: wrongCover }))).status).toBe(400);
    expect(queries.some(({ query }) => query.includes('UPDATE web_navigation SET title'))).toBe(false);
    const response = await POST(post({ ...content, imageUrl: 'https://cdn.getaitools.app/covers/existing.webp' }));
    expect(response.status).toBe(200);
    expect(queries.some(({ query }) => query.includes('UPDATE web_navigation SET title'))).toBe(true);
    expect(mocks.revalidate).toHaveBeenCalledWith({ categoryName: 'writing', toolName: 'existing' });
  });

  it('creates new entries with a domain-based name prefix', async () => {
    const { database, queries } = createTestDatabase((query) => {
      if (query.startsWith('SELECT url FROM submit')) return [{ url: 'https://www.example.com/' }];
      if (query.startsWith('SELECT name FROM navigation_category')) return [{ name: 'writing' }];
      if (query.startsWith('SELECT revision')) return [{ revision: 1 }];
      return [];
    });
    mocks.database.mockReturnValue(database);
    const response = await POST(post({ ...content, canonicalUrl: 'https://www.example.com/' }));
    expect(response.status).toBe(200);
    const insert = queries.find(({ query }) => query.includes('INSERT INTO web_navigation'));
    expect(insert?.values[0]).toBe('example-com-1');
    expect(mocks.revalidate).toHaveBeenCalledWith({ categoryName: 'writing', toolName: 'example-com-1' });
  });

  it('does not publish a different host or invalid content', async () => {
    const { database, queries } = createTestDatabase((query) => {
      if (query.startsWith('SELECT url FROM submit')) return [{ url: 'https://example.com/' }];
      return [];
    });
    mocks.database.mockReturnValue(database);
    expect((await POST(post({ ...content, canonicalUrl: 'https://other.example/' }))).status).toBe(400);
    expect((await POST(post({ ...content, description: 'short' }))).status).toBe(400);
    expect(queries.some(({ query }) => query.includes('INSERT INTO web_navigation'))).toBe(false);
  });
});
