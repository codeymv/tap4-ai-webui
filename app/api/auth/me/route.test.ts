import { beforeEach, describe, expect, it, vi } from 'vitest';

import { GET } from './route';

const mocks = vi.hoisted(() => ({ getCurrentUser: vi.fn() }));
vi.mock('@/lib/auth/session', () => ({ default: mocks.getCurrentUser }));

describe('auth status endpoint', () => {
  beforeEach(() => mocks.getCurrentUser.mockReset());

  it('returns signedOut when no session exists', async () => {
    mocks.getCurrentUser.mockResolvedValueOnce(null);
    const response = await GET();
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('private, no-store');
    expect(await response.json()).toEqual({ avatarUrl: null, displayName: null, email: null, signedIn: false });
  });

  it('returns the signed-in user profile including avatar', async () => {
    mocks.getCurrentUser.mockResolvedValueOnce({
      avatar_url: 'https://lh3.googleusercontent.com/a/avatar',
      display_name: 'Example User',
      email: 'user@example.com',
      id: 1,
      subject_hash: 'hash',
    });
    const response = await GET();
    expect(await response.json()).toEqual({
      avatarUrl: 'https://lh3.googleusercontent.com/a/avatar',
      displayName: 'Example User',
      email: 'user@example.com',
      signedIn: true,
    });
  });
});
