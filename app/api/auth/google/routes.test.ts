import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { AuthConfig } from '@/lib/auth/config';
import { AuthError } from '@/lib/auth/errors';

import { GET as callback } from './callback/route';
import { POST as oneTapStart } from './one-tap/start/route';
import { GET as start } from './start/route';

const state = vi.hoisted(() => ({
  config: null as unknown,
  beginOAuth: vi.fn(),
  finishOAuth: vi.fn(),
  beginOneTap: vi.fn(),
}));

vi.mock('@/lib/auth/config', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/auth/config')>()),
  getAuthConfig: () => state.config,
}));
vi.mock('@/db/d1', () => ({ default: () => ({}) }));
vi.mock('@/lib/auth/service', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/auth/service')>()),
  beginGoogleOAuth: state.beginOAuth,
  finishGoogleOAuth: state.finishOAuth,
  beginGoogleOneTap: state.beginOneTap,
}));

const config: AuthConfig = {
  authSecret: 'a'.repeat(48),
  clientId: 'client.apps.googleusercontent.com',
  clientSecret: 'secret',
  siteUrl: 'https://getaitools.app',
};

const request = (path: string, init?: RequestInit) => new NextRequest(`https://getaitools.app${path}`, init);

describe('Google auth route failure handling', () => {
  beforeEach(() => {
    state.config = config;
    state.beginOAuth.mockReset();
    state.finishOAuth.mockReset();
    state.beginOneTap.mockReset();
  });

  it('redirects absolutely when start is not configured', async () => {
    state.config = null;
    const response = await start(request('/api/auth/google/start'));
    expect(response.status).toBe(303);
    expect(response.headers.get('location')).toBe('https://getaitools.app/sign-in?error=unavailable');
    expect(response.headers.get('cache-control')).toBe('private, no-store');
  });

  it('redirects absolutely on rejected start Origin', async () => {
    const response = await start(request('/api/auth/google/start', { headers: { Origin: 'https://evil.example' } }));
    expect(response.status).toBe(303);
    expect(response.headers.get('location')).toBe('https://getaitools.app/sign-in?error=failed');
    expect(state.beginOAuth).not.toHaveBeenCalled();
  });

  it('redirects absolutely on rate limit and unexpected start failures', async () => {
    state.beginOAuth.mockRejectedValueOnce(new AuthError('rate_limited'));
    const limited = await start(request('/api/auth/google/start'));
    expect(limited.status).toBe(303);
    expect(limited.headers.get('location')).toBe('https://getaitools.app/sign-in?error=rate_limited');

    state.beginOAuth.mockRejectedValueOnce(new Error('db down'));
    const failed = await start(request('/api/auth/google/start'));
    expect(failed.status).toBe(303);
    expect(failed.headers.get('location')).toBe('https://getaitools.app/sign-in?error=unavailable');
  });

  it('returns an absolute Google authorization URL with binding cookie on success', async () => {
    state.beginOAuth.mockResolvedValueOnce({
      cookie: {
        httpOnly: true,
        maxAge: 600,
        name: '__Host-getaitools_signin',
        path: '/',
        sameSite: 'lax',
        secure: true,
        value: 'v'.repeat(64),
      },
      url: 'https://accounts.google.com/o/oauth2/v2/auth?state=abc',
    });
    const response = await start(request('/api/auth/google/start'));
    expect(response.status).toBe(303);
    expect(response.headers.get('location')).toBe('https://accounts.google.com/o/oauth2/v2/auth?state=abc');
    expect(response.headers.get('set-cookie')).toContain('__Host-getaitools_signin=');
  });

  it('redirects absolutely and clears the binding cookie when callback fails', async () => {
    state.config = null;
    const unconfigured = await callback(request('/api/auth/google/callback'));
    expect(unconfigured.status).toBe(303);
    expect(unconfigured.headers.get('location')).toBe('https://getaitools.app/sign-in?error=unavailable');

    state.config = config;
    const missing = await callback(request('/api/auth/google/callback?error=access_denied'));
    expect(missing.status).toBe(303);
    expect(missing.headers.get('location')).toBe('https://getaitools.app/sign-in?error=failed');
    expect(missing.headers.get('set-cookie')).toContain('__Host-getaitools_signin=;');
    expect(missing.headers.get('set-cookie')).toContain('Max-Age=0');

    state.finishOAuth.mockRejectedValueOnce(new AuthError('invalid_link'));
    const verificationFailed = await callback(
      request('/api/auth/google/callback?code=abc&state=' + 's'.repeat(43), {
        headers: { Cookie: '__Host-getaitools_signin=' + 'v'.repeat(64) },
      }),
    );
    expect(verificationFailed.status).toBe(303);
    expect(verificationFailed.headers.get('location')).toContain('https://getaitools.app/sign-in?error=failed');
    expect(verificationFailed.headers.get('set-cookie')).toContain('__Host-getaitools_signin=;');
    expect(verificationFailed.headers.get('set-cookie')).toContain('Max-Age=0');
  });

  it('redirects to the internal destination and clears binding cookie on callback success', async () => {
    state.finishOAuth.mockResolvedValueOnce({
      clearBindingCookie: {
        httpOnly: true,
        maxAge: 0,
        name: '__Host-getaitools_signin',
        path: '/',
        sameSite: 'lax',
        secure: true,
        value: '',
      },
      redirectTo: '/account',
      sessionCookie: {
        httpOnly: true,
        maxAge: 2592000,
        name: '__Host-getaitools_session',
        path: '/',
        sameSite: 'strict',
        secure: true,
        value: 'session-token',
      },
      user: { id: 1 },
    });
    const response = await callback(
      request('/api/auth/google/callback?code=abc&state=' + 's'.repeat(43), {
        headers: { Cookie: '__Host-getaitools_signin=' + 'v'.repeat(64) },
      }),
    );
    expect(response.status).toBe(303);
    expect(response.headers.get('location')).toBe('https://getaitools.app/account');
    expect(response.headers.get('set-cookie')).toContain('__Host-getaitools_session=session-token');
    expect(response.headers.get('set-cookie')).toContain('__Host-getaitools_signin=;');
  });

  it('rate limits One Tap starts and rejects invalid origins', async () => {
    state.config = null;
    expect((await oneTapStart(request('/api/auth/google/one-tap/start', { method: 'POST' }))).status).toBe(503);

    state.config = config;
    expect(
      (
        await oneTapStart(
          request('/api/auth/google/one-tap/start', { headers: { Origin: 'https://evil.example' }, method: 'POST' }),
        )
      ).status,
    ).toBe(403);

    state.beginOneTap.mockRejectedValueOnce(new AuthError('rate_limited'));
    const limited = await oneTapStart(
      request('/api/auth/google/one-tap/start', { headers: { Origin: 'https://getaitools.app' }, method: 'POST' }),
    );
    expect(limited.status).toBe(429);
    expect(await limited.json()).toEqual({ error: 'rate_limited' });

    state.beginOneTap.mockResolvedValueOnce({
      cookie: {
        httpOnly: true,
        maxAge: 600,
        name: '__Host-getaitools_one_tap',
        path: '/',
        sameSite: 'strict',
        secure: true,
        value: 'v'.repeat(64),
      },
      nonce: 'n'.repeat(32),
    });
    const ok = await oneTapStart(
      request('/api/auth/google/one-tap/start', { headers: { Origin: 'https://getaitools.app' }, method: 'POST' }),
    );
    expect(ok.status).toBe(200);
    expect(await ok.json()).toEqual({ nonce: 'n'.repeat(32) });
    expect(state.beginOneTap).toHaveBeenLastCalledWith(expect.anything(), config, { ip: 'local' });
  });
});
