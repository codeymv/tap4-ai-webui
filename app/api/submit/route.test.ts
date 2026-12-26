import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import buildSubmissionBody from '@/lib/submit-payload';

import { POST } from './route';

const mocks = vi.hoisted(() => ({
  createSubmission: vi.fn(),
  getCurrentUser: vi.fn(),
  getAuthConfig: vi.fn(),
}));

vi.mock('@/db/queries', () => ({ createSubmission: mocks.createSubmission }));
vi.mock('@/lib/auth/session', () => ({ default: mocks.getCurrentUser }));
vi.mock('@/lib/auth/config', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/auth/config')>()),
  getAuthConfig: mocks.getAuthConfig,
}));

const config = {
  authSecret: 'a'.repeat(48),
  clientId: 'client.apps.googleusercontent.com',
  clientSecret: 'secret',
  siteUrl: 'https://getaitools.app',
};

const request = (body: unknown) =>
  new NextRequest('https://getaitools.app/api/submit', {
    body: JSON.stringify(body),
    headers: { 'Content-Type': 'application/json', Origin: 'https://getaitools.app' },
    method: 'POST',
  });

describe('POST /api/submit', () => {
  beforeEach(() => {
    mocks.createSubmission.mockReset();
    mocks.getCurrentUser.mockReset();
    mocks.getAuthConfig.mockReset();
    mocks.getAuthConfig.mockReturnValue(config);
    mocks.getCurrentUser.mockResolvedValue({ display_name: 'User', email: 'user@example.com', id: 7 });
    mocks.createSubmission.mockResolvedValue(true);
  });

  it('accepts the payload built by the submit form and links it to the signed-in user', async () => {
    const response = await POST(request(buildSubmissionBody({ website: 'Example AI', url: 'https://example.com/' })));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ created: true, message: 'Success' });
    expect(mocks.createSubmission).toHaveBeenCalledWith(
      { email: 'user@example.com', name: 'Example AI', url: 'https://example.com/' },
      7,
    );
  });

  it('reports an existing listing with created: false', async () => {
    mocks.createSubmission.mockResolvedValueOnce(false);
    const response = await POST(request(buildSubmissionBody({ website: 'Example AI', url: 'https://example.com/' })));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ created: false, message: 'Already listed' });
  });

  it('rejects raw form field names with 400', async () => {
    const response = await POST(request({ url: 'https://example.com/', website: 'Example AI' }));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'Invalid submission' });
    expect(mocks.createSubmission).not.toHaveBeenCalled();
  });

  it('requires a session and a same-site Origin', async () => {
    mocks.getCurrentUser.mockResolvedValueOnce(null);
    const unauthenticated = await POST(request({ name: 'Example AI', url: 'https://example.com/' }));
    expect(unauthenticated.status).toBe(401);

    const badOrigin = new NextRequest('https://getaitools.app/api/submit', {
      body: JSON.stringify({ name: 'Example AI', url: 'https://example.com/' }),
      headers: { 'Content-Type': 'application/json', Origin: 'https://evil.example' },
      method: 'POST',
    });
    expect((await POST(badOrigin)).status).toBe(403);
  });
});
