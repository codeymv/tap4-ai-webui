import { beforeAll, describe, expect, it, vi } from 'vitest';

import { decodeBase64Url, encodeBase64Url } from './crypto';
import {
  buildOidcAuthorizeUrl,
  exchangeOidcCode,
  generatePkcePair,
  JwksCache,
  verifyOidcIdToken,
  type OidcJwk,
} from './oidc';

const CLIENT_ID = 'test-client.apps.googleusercontent.com';
const ISSUER = 'https://accounts.google.com';
const KID = 'test-key-1';

let publicJwk: OidcJwk;
let privateKey: CryptoKey;
const clock = 1_700_000_000;

async function signJwt(header: Record<string, unknown>, claims: Record<string, unknown>, key = privateKey, kid = KID) {
  const encode = (value: Record<string, unknown>) => encodeBase64Url(new TextEncoder().encode(JSON.stringify(value)));
  const head = encode({ alg: 'RS256', kid, ...header });
  const body = encode(claims);
  const signature = await crypto.subtle.sign(
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    key,
    new TextEncoder().encode(`${head}.${body}`),
  );
  return `${head}.${body}.${encodeBase64Url(new Uint8Array(signature))}`;
}

async function validClaims(overrides: Record<string, unknown> = {}) {
  return {
    aud: CLIENT_ID,
    email: 'user@example.com',
    email_verified: true,
    exp: clock + 300,
    iat: clock - 10,
    iss: ISSUER,
    name: 'Example User',
    nonce: 'test-nonce',
    picture: 'https://example.com/avatar.png',
    sub: 'google-subject-123',
    ...overrides,
  };
}

function mockJwksFetch(keys: OidcJwk[], cacheControl = 'public, max-age=3600') {
  return vi.fn(async () => new Response(JSON.stringify({ keys }), { headers: { 'Cache-Control': cacheControl } }));
}

beforeAll(async () => {
  const pair = await crypto.subtle.generateKey(
    { modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256', name: 'RSASSA-PKCS1-v1_5' },
    true,
    ['sign', 'verify'],
  );
  privateKey = pair.privateKey;
  publicJwk = {
    ...((await crypto.subtle.exportKey('jwk', pair.publicKey)) as JsonWebKey),
    kid: KID,
    alg: 'RS256',
    use: 'sig',
  } as OidcJwk;
});

describe('OIDC primitives', () => {
  it('generates a PKCE S256 challenge for the verifier', async () => {
    const pkce = await generatePkcePair('a'.repeat(64));
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('a'.repeat(64)));
    expect(pkce.method).toBe('S256');
    expect(pkce.challenge).toBe(encodeBase64Url(new Uint8Array(digest)));
    expect(() => decodeBase64Url('not+base64url')).toThrow();
  });

  it('builds the Google authorization URL with state, nonce and PKCE', async () => {
    const pkce = await generatePkcePair('b'.repeat(64));
    const url = new URL(
      buildOidcAuthorizeUrl({
        authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
        clientId: CLIENT_ID,
        nonce: 'nonce-value',
        pkce,
        prompt: 'select_account',
        redirectUri: 'https://getaitools.app/api/auth/google/callback',
        state: 'state-value',
      }),
    );
    expect(url.searchParams.get('response_type')).toBe('code');
    expect(url.searchParams.get('client_id')).toBe(CLIENT_ID);
    expect(url.searchParams.get('code_challenge_method')).toBe('S256');
    expect(url.searchParams.get('code_challenge')).toBe(pkce.challenge);
    expect(url.searchParams.get('state')).toBe('state-value');
    expect(url.searchParams.get('nonce')).toBe('nonce-value');
    expect(url.searchParams.get('prompt')).toBe('select_account');
  });

  it('caches JWKS by Cache-Control and refreshes once on kid rotation', async () => {
    const fetchImpl = mockJwksFetch([publicJwk]);
    const cache = new JwksCache({ fetchImpl, nowSeconds: () => clock });
    const first = await cache.resolveSigningKey(KID);
    const second = await cache.resolveSigningKey(KID);
    expect(first?.kid).toBe(KID);
    expect(second?.kid).toBe(KID);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    // Cloudflare Workers requires the fetch_redirect_error flag to accept redirect: 'error'.
    expect(fetchImpl.mock.calls[0][1]?.redirect).toBe('manual');

    expect(await cache.resolveSigningKey('rotated-key')).toBeUndefined();
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(await cache.resolveSigningKey('rotated-key')).toBeUndefined();
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it('exchanges an authorization code with PKCE verifier', async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ id_token: 'signed.jwt.token' })));
    const tokens = await exchangeOidcCode({
      clientId: CLIENT_ID,
      clientSecret: 'secret',
      code: 'auth-code',
      codeVerifier: 'v'.repeat(64),
      fetchImpl,
      redirectUri: 'https://getaitools.app/api/auth/google/callback',
      tokenEndpoint: 'https://oauth2.googleapis.com/token',
    });
    expect(tokens.idToken).toBe('signed.jwt.token');
    const [, init] = fetchImpl.mock.calls[0];
    expect(init?.redirect).toBe('manual');
    const body = new URLSearchParams(String(init?.body));
    expect(body.get('code_verifier')).toBe('v'.repeat(64));
    expect(body.get('grant_type')).toBe('authorization_code');
  });
});

describe('verifyOidcIdToken', () => {
  const jwks = { resolveSigningKey: async (kid: string) => (kid === KID ? publicJwk : undefined) };
  const base = {
    clientId: CLIENT_ID,
    expectedNonce: 'test-nonce',
    jwks,
    nowSeconds: clock,
    requireVerifiedEmail: true,
    validIssuers: [ISSUER, 'accounts.google.com'],
  };

  it('accepts a valid Google ID token', async () => {
    const token = await signJwt({}, await validClaims());
    await expect(verifyOidcIdToken({ ...base, idToken: token })).resolves.toMatchObject({
      email: 'user@example.com',
      emailVerified: true,
      name: 'Example User',
      sub: 'google-subject-123',
    });
  });

  it.each([
    ['wrong nonce', { nonce: 'other-nonce' }],
    ['unverified email', { email_verified: false }],
    ['expired token', { exp: clock - 1 }],
    ['future issued at', { iat: clock + 120 }],
    ['wrong issuer', { iss: 'https://evil.example' }],
    ['wrong audience', { aud: 'another-client' }],
    ['multiple audiences without azp', { aud: [CLIENT_ID, 'other-client'] }],
    ['missing subject', { sub: '' }],
  ])('rejects %s', async (_label, overrides) => {
    const token = await signJwt({}, await validClaims(overrides));
    await expect(verifyOidcIdToken({ ...base, idToken: token })).rejects.toMatchObject({ code: 'invalid_link' });
  });

  it('rejects a token signed with an unknown key or unsupported algorithm', async () => {
    const other = await crypto.subtle.generateKey(
      { modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256', name: 'RSASSA-PKCS1-v1_5' },
      true,
      ['sign', 'verify'],
    );
    const forged = await signJwt({}, await validClaims(), other.privateKey);
    await expect(verifyOidcIdToken({ ...base, idToken: forged })).rejects.toMatchObject({ code: 'invalid_link' });
    const noneAlg = await signJwt({ alg: 'RS512' }, await validClaims());
    await expect(verifyOidcIdToken({ ...base, idToken: noneAlg })).rejects.toMatchObject({ code: 'invalid_link' });
  });

  it('rejects tokens that fail strict structural checks', async () => {
    await expect(verifyOidcIdToken({ ...base, idToken: 'not-a-jwt' })).rejects.toMatchObject({ code: 'invalid_link' });
    const azpToken = await signJwt({}, await validClaims({ azp: 'other-client' }));
    await expect(verifyOidcIdToken({ ...base, idToken: azpToken })).rejects.toMatchObject({ code: 'invalid_link' });
    const malformedSignature = `${(await signJwt({}, await validClaims())).split('.').slice(0, 2).join('.')}.!!!`;
    await expect(verifyOidcIdToken({ ...base, idToken: malformedSignature })).rejects.toMatchObject({
      code: 'invalid_link',
    });
    const multiAudWithAzp = await signJwt({}, await validClaims({ aud: [CLIENT_ID, 'other-client'], azp: CLIENT_ID }));
    await expect(verifyOidcIdToken({ ...base, idToken: multiAudWithAzp })).resolves.toMatchObject({
      sub: 'google-subject-123',
    });
  });
});
