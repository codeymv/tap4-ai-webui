import { beforeAll, describe, expect, it, vi } from 'vitest';

import { authCookieNames, isAllowedOrigin, resolveAuthConfig, safeReturnTo, type AuthConfig } from './config';
import { encodeBase64Url } from './crypto';
import { nonceHash, stateHash, subjectHash } from './db';
import type { OidcJwk, SigningKeyResolver } from './oidc';
import {
  beginGoogleOAuth,
  beginGoogleOneTap,
  finishGoogleOAuth,
  finishGoogleOneTap,
  getSignedInUser,
  signOut,
} from './service';
import createAuthTestDatabase from './test-d1';

const AUTH_SECRET = 'a'.repeat(48);
const CLIENT_ID = 'client.apps.googleusercontent.com';
const KID = 'key-1';
const NOW = 1_700_000_000;

const config: AuthConfig = {
  authSecret: AUTH_SECRET,
  clientId: CLIENT_ID,
  clientSecret: 'client-secret',
  siteUrl: 'https://getaitools.app',
};

let privateKey: CryptoKey;
let publicJwk: OidcJwk;

const jwks: SigningKeyResolver = { resolveSigningKey: async (kid) => (kid === KID ? publicJwk : undefined) };
const deps = { jwks, nowSeconds: () => NOW };

beforeAll(async () => {
  const pair = await crypto.subtle.generateKey(
    { modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256', name: 'RSASSA-PKCS1-v1_5' },
    true,
    ['sign', 'verify'],
  );
  privateKey = pair.privateKey;
  publicJwk = {
    ...((await crypto.subtle.exportKey('jwk', pair.publicKey)) as JsonWebKey),
    alg: 'RS256',
    kid: KID,
    use: 'sig',
  } as OidcJwk;
});

async function signIdToken(sub: string, nonce: string, overrides: Record<string, unknown> = {}) {
  const encode = (value: Record<string, unknown>) => encodeBase64Url(new TextEncoder().encode(JSON.stringify(value)));
  const header = encode({ alg: 'RS256', kid: KID });
  const body = encode({
    aud: CLIENT_ID,
    email: `${sub}@example.com`,
    email_verified: true,
    exp: NOW + 300,
    iat: NOW - 10,
    iss: 'https://accounts.google.com',
    name: `User ${sub}`,
    nonce,
    picture: 'https://example.com/avatar.png',
    sub,
    ...overrides,
  });
  const signature = await crypto.subtle.sign(
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    privateKey,
    new TextEncoder().encode(`${header}.${body}`),
  );
  return `${header}.${body}.${encodeBase64Url(new Uint8Array(signature))}`;
}

function tokenFetch(idToken: string) {
  return vi.fn(async () => new Response(JSON.stringify({ id_token: idToken })));
}

describe('auth configuration', () => {
  it('requires client secrets and a long auth secret', () => {
    expect(
      resolveAuthConfig({ GOOGLE_CLIENT_ID: 'id', GOOGLE_CLIENT_SECRET: 'secret', AUTH_SECRET: 'short' }),
    ).toBeNull();
    expect(resolveAuthConfig({ GOOGLE_CLIENT_ID: 'id', AUTH_SECRET })).toBeNull();
    expect(
      resolveAuthConfig({
        AUTH_SECRET,
        GOOGLE_CLIENT_ID: config.clientId,
        GOOGLE_CLIENT_SECRET: config.clientSecret,
        NEXT_PUBLIC_SITE_URL: 'https://getaitools.app/',
      }),
    ).toEqual(config);
    expect(
      resolveAuthConfig({
        AUTH_SECRET,
        GOOGLE_CLIENT_ID: 'id',
        GOOGLE_CLIENT_SECRET: 'secret',
        NEXT_PUBLIC_SITE_URL: 'http://evil.example',
      }),
    ).toBeNull();
  });

  it('allows only safe internal return paths and same-site origins', () => {
    expect(safeReturnTo('/submit?mode=update')).toBe('/submit?mode=update');
    expect(safeReturnTo('https://evil.example')).toBe('/submit');
    expect(safeReturnTo('//evil.example')).toBe('/submit');
    expect(safeReturnTo('/api/auth/signout')).toBe('/submit');
    expect(isAllowedOrigin('https://getaitools.app', config.siteUrl)).toBe(true);
    expect(isAllowedOrigin('https://evil.example', config.siteUrl)).toBe(false);
    expect(isAllowedOrigin(null, config.siteUrl)).toBe(false);
    expect(isAllowedOrigin('http://127.0.0.1:8787', 'http://localhost:8787')).toBe(true);
    expect(isAllowedOrigin('http://127.0.0.1:8788', 'http://localhost:8787')).toBe(false);
  });

  it('uses __Host- cookies only for HTTPS origins', () => {
    expect(authCookieNames(config)).toEqual({
      oauth: '__Host-getaitools_signin',
      oneTap: '__Host-getaitools_one_tap',
      session: '__Host-getaitools_session',
    });
    expect(authCookieNames({ ...config, siteUrl: 'http://localhost:3000' }).session).toBe('getaitools_session');
  });
});

describe('Google OAuth redirect flow', () => {
  it('binds a single-use challenge, verifies nonce, and issues a session', async () => {
    const { database, requests, users } = createAuthTestDatabase();
    const begin = await beginGoogleOAuth(
      database,
      config,
      { ip: '203.0.113.1', returnTo: '/submit?mode=update' },
      deps,
    );
    const authorize = new URL(begin.url);
    const state = authorize.searchParams.get('state')!;
    const bindingToken = begin.cookie.value;
    expect(begin.cookie.name).toBe('__Host-getaitools_signin');
    expect(begin.cookie.sameSite).toBe('lax');
    expect(authorize.searchParams.get('code_challenge_method')).toBe('S256');
    expect(authorize.searchParams.get('nonce')).toBe(await nonceHash(config, bindingToken));
    expect(requests.get(await stateHash(config, state))?.destination).toBe('/submit?mode=update');

    const idToken = await signIdToken('sub-1', await nonceHash(config, bindingToken));
    const finish = await finishGoogleOAuth(
      database,
      config,
      { bindingToken, code: 'auth-code', state },
      { ...deps, fetchImpl: tokenFetch(idToken) },
    );
    expect(finish.redirectTo).toBe('/submit?mode=update');
    expect(finish.sessionCookie.name).toBe('__Host-getaitools_session');
    expect(finish.clearBindingCookie.maxAge).toBe(0);
    expect(finish.user.subject_hash).toBe(await subjectHash(config, 'sub-1'));
    expect(users.size).toBe(1);

    const sessionToken = finish.sessionCookie.value;
    await expect(getSignedInUser(database, config, sessionToken, NOW)).resolves.toMatchObject({ id: 1 });
    await expect(getSignedInUser(database, config, sessionToken, NOW + 31 * 24 * 3600)).resolves.toBeNull();

    // One-time state is consumed; replay fails.
    await expect(
      finishGoogleOAuth(database, config, { bindingToken, code: 'auth-code', state }, deps),
    ).rejects.toMatchObject({ code: 'invalid_link' });

    await signOut(database, config, sessionToken);
    await expect(getSignedInUser(database, config, sessionToken, NOW)).resolves.toBeNull();
    expect(requests.size).toBe(0);
  });

  it('never merges distinct Google subjects by email', async () => {
    const { database } = createAuthTestDatabase();
    const signInWithSubject = async (sub: string) => {
      const begin = await beginGoogleOAuth(database, config, { ip: '203.0.113.2' }, deps);
      const state = new URL(begin.url).searchParams.get('state')!;
      const bindingToken = begin.cookie.value;
      const idToken = await signIdToken(sub, await nonceHash(config, bindingToken), { email: 'shared@example.com' });
      return finishGoogleOAuth(
        database,
        config,
        { bindingToken, code: 'code', state },
        { ...deps, fetchImpl: tokenFetch(idToken) },
      );
    };
    await expect(signInWithSubject('sub-a').then((result) => result.user.id)).resolves.toBe(1);
    await expect(signInWithSubject('sub-b').then((result) => result.user.id)).resolves.toBe(2);
  });

  it('rejects mismatched binding cookies, unverified emails, and bad nonces', async () => {
    const { database } = createAuthTestDatabase();
    const begin = await beginGoogleOAuth(database, config, { ip: '203.0.113.3' }, deps);
    const state = new URL(begin.url).searchParams.get('state')!;
    const bindingToken = begin.cookie.value;
    await expect(
      finishGoogleOAuth(database, config, { bindingToken: 'x'.repeat(64), code: 'code', state }, deps),
    ).rejects.toMatchObject({ code: 'invalid_link' });

    const unverified = await signIdToken('sub-c', await nonceHash(config, bindingToken), { email_verified: false });
    await expect(
      finishGoogleOAuth(
        database,
        config,
        { bindingToken, code: 'code', state },
        { ...deps, fetchImpl: tokenFetch(unverified) },
      ),
    ).rejects.toMatchObject({ code: 'invalid_link' });

    const wrongNonce = await signIdToken('sub-c', 'wrong-nonce');
    await expect(
      finishGoogleOAuth(
        database,
        config,
        { bindingToken, code: 'code', state },
        { ...deps, fetchImpl: tokenFetch(wrongNonce) },
      ),
    ).rejects.toMatchObject({ code: 'invalid_link' });
  });

  it('rate limits sign-in starts by IP', async () => {
    const { database } = createAuthTestDatabase();
    await Promise.all(
      Array.from({ length: 30 }, () => beginGoogleOAuth(database, config, { ip: '203.0.113.4' }, deps)),
    );
    await expect(beginGoogleOAuth(database, config, { ip: '203.0.113.4' }, deps)).rejects.toMatchObject({
      code: 'rate_limited',
      status: 429,
    });
  });
});

describe('Google One Tap flow', () => {
  it('consumes a single-use nonce and binding cookie to issue a session', async () => {
    const { database, requests } = createAuthTestDatabase();
    const begin = await beginGoogleOneTap(database, config, { ip: '203.0.113.5' }, deps);
    expect(begin.cookie.sameSite).toBe('strict');
    expect(requests.get(await stateHash(config, `one-tap:${begin.nonce}`))?.flow).toBe('one-tap');

    const idToken = await signIdToken('sub-onetap', begin.nonce);
    const finish = await finishGoogleOneTap(
      database,
      config,
      { bindingToken: begin.cookie.value, credential: idToken, nonce: begin.nonce },
      deps,
    );
    expect(finish.user.email).toBe('sub-onetap@example.com');
    await expect(getSignedInUser(database, config, finish.sessionCookie.value, NOW)).resolves.toMatchObject({
      email: 'sub-onetap@example.com',
    });
    await expect(
      finishGoogleOneTap(
        database,
        config,
        { bindingToken: begin.cookie.value, credential: idToken, nonce: begin.nonce },
        deps,
      ),
    ).rejects.toMatchObject({ code: 'invalid_link' });
  });

  it('rejects a credential whose nonce differs from the server challenge', async () => {
    const { database } = createAuthTestDatabase();
    const begin = await beginGoogleOneTap(database, config, { ip: '203.0.113.5' }, deps);
    const wrongCredential = await signIdToken('sub-onetap', 'not-the-nonce');
    await expect(
      finishGoogleOneTap(
        database,
        config,
        { bindingToken: begin.cookie.value, credential: wrongCredential, nonce: begin.nonce },
        deps,
      ),
    ).rejects.toMatchObject({ code: 'invalid_link' });
  });

  it('rate limits One Tap challenge starts by IP', async () => {
    const { database, requests } = createAuthTestDatabase();
    await Promise.all(
      Array.from({ length: 30 }, () => beginGoogleOneTap(database, config, { ip: '203.0.113.6' }, deps)),
    );
    await expect(beginGoogleOneTap(database, config, { ip: '203.0.113.6' }, deps)).rejects.toMatchObject({
      code: 'rate_limited',
      status: 429,
    });
    expect(requests.size).toBe(30);
  });
});
