import { decodeBase64Url, encodeBase64Url, isSafeToken, randomToken } from './crypto';
import { AuthError } from './errors';

export const GOOGLE_ISSUERS = ['https://accounts.google.com', 'accounts.google.com'] as const;
export const GOOGLE_AUTHORIZATION_ENDPOINT = 'https://accounts.google.com/o/oauth2/v2/auth';
export const GOOGLE_TOKEN_ENDPOINT = 'https://oauth2.googleapis.com/token';
export const GOOGLE_JWKS_URI = 'https://www.googleapis.com/oauth2/v3/certs';
export const GOOGLE_SCOPE = 'openid email profile';

export type OidcJwk = JsonWebKey & { kid: string; alg?: string; use?: string };

interface JwksCacheEntry {
  keys: OidcJwk[];
  expiresAt: number;
  fetchedAt: number;
}

function parseCacheControlMaxAge(header: string | null): number {
  if (!header) return 300;
  const match = /(?:^|,)\s*max-age=(\d+)/i.exec(header);
  const parsed = match ? Number(match[1]) : 300;
  if (!Number.isSafeInteger(parsed)) return 300;
  return Math.max(60, Math.min(parsed, 3600));
}

export interface JwksCacheOptions {
  jwksUri?: string;
  fetchImpl?: typeof fetch;
  nowSeconds?: () => number;
}

/**
 * Web Crypto JWKS cache with Cache-Control TTL and a single forced refresh on key rotation.
 */
export class JwksCache {
  private readonly jwksUri: string;

  private readonly fetchImpl: typeof fetch;

  private readonly nowSeconds: () => number;

  private entry: JwksCacheEntry | null = null;

  private inflight: Promise<OidcJwk[]> | null = null;

  private lastForcedRefreshAt = 0;

  constructor(options: JwksCacheOptions = {}) {
    this.jwksUri = options.jwksUri ?? GOOGLE_JWKS_URI;
    this.fetchImpl = options.fetchImpl ?? fetch;
    this.nowSeconds = options.nowSeconds ?? (() => Math.floor(Date.now() / 1000));
  }

  clear(): void {
    this.entry = null;
    this.inflight = null;
    this.lastForcedRefreshAt = 0;
  }

  async fetchKeys(forceRefresh = false, currentEpoch = this.nowSeconds()): Promise<OidcJwk[]> {
    if (!forceRefresh && this.entry && currentEpoch < this.entry.expiresAt) return this.entry.keys;
    if (forceRefresh && this.entry && currentEpoch - this.lastForcedRefreshAt < 30) return this.entry.keys;
    if (this.inflight) return this.inflight;

    const work = (async () => {
      if (forceRefresh) this.lastForcedRefreshAt = currentEpoch;
      const response = await this.fetchImpl(this.jwksUri, { redirect: 'manual', signal: AbortSignal.timeout(8000) });
      if (!response.ok) throw new AuthError('sign_in_failed', 'Unable to load Google signing keys', 502);
      const payload = (await response.json()) as { keys?: OidcJwk[] };
      if (!Array.isArray(payload.keys)) throw new AuthError('sign_in_failed', 'Invalid Google signing keys', 502);
      const ttl = parseCacheControlMaxAge(response.headers.get('Cache-Control'));
      this.entry = { keys: payload.keys, expiresAt: currentEpoch + ttl, fetchedAt: currentEpoch };
      return this.entry.keys;
    })().finally(() => {
      if (this.inflight === work) this.inflight = null;
    });
    this.inflight = work;
    return work;
  }

  async resolveSigningKey(kid: string, alg: 'RS256' = 'RS256'): Promise<OidcJwk | undefined> {
    const match = (keys: OidcJwk[]) =>
      keys.find(
        (key) =>
          key.kid === kid && key.kty === 'RSA' && (!key.use || key.use === 'sig') && (!key.alg || key.alg === alg),
      );
    const cached = await this.fetchKeys(false);
    const hit = match(cached);
    if (hit) return hit;
    const refreshed = await this.fetchKeys(true);
    return match(refreshed);
  }
}

export interface PkcePair {
  readonly verifier: string;
  readonly challenge: string;
  readonly method: 'S256';
}

export async function generatePkcePair(customVerifier?: string): Promise<PkcePair> {
  const verifier = customVerifier ?? randomToken(32);
  if (!isSafeToken(verifier, 43, 128)) throw new AuthError('invalid_request', 'Invalid PKCE verifier', 400);
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  return { verifier, challenge: encodeBase64Url(new Uint8Array(digest)), method: 'S256' };
}

export interface OidcAuthorizeParams {
  readonly authorizationEndpoint: string;
  readonly clientId: string;
  readonly redirectUri: string;
  readonly state: string;
  readonly nonce: string;
  readonly pkce: PkcePair;
  readonly scope?: string;
  readonly prompt?: string;
  readonly loginHint?: string;
}

export function buildOidcAuthorizeUrl(params: OidcAuthorizeParams): string {
  const url = new URL(params.authorizationEndpoint);
  const search: Record<string, string> = {
    response_type: 'code',
    scope: params.scope ?? GOOGLE_SCOPE,
    client_id: params.clientId,
    redirect_uri: params.redirectUri,
    state: params.state,
    nonce: params.nonce,
    code_challenge: params.pkce.challenge,
    code_challenge_method: params.pkce.method,
    ...(params.prompt ? { prompt: params.prompt } : {}),
    ...(params.loginHint ? { login_hint: params.loginHint } : {}),
  };
  url.search = new URLSearchParams(search).toString();
  return url.href;
}

export interface SigningKeyResolver {
  resolveSigningKey(kid: string, alg?: 'RS256'): Promise<OidcJwk | undefined>;
}

export interface VerifyOidcIdTokenOptions {
  readonly idToken: unknown;
  readonly jwks: SigningKeyResolver;
  readonly validIssuers: readonly string[];
  readonly clientId: string;
  readonly expectedNonce?: string;
  readonly requireVerifiedEmail?: boolean;
  readonly maxIssuedAgeSeconds?: number;
  readonly nowSeconds?: number;
}

export interface VerifiedOidcIdentity {
  readonly sub: string;
  readonly email?: string;
  readonly emailVerified: boolean;
  readonly name?: string;
  readonly picture?: string;
}

const verifyFailed = () => new AuthError('invalid_link', 'Invalid Google identity token', 401);

/**
 * Verifies an RS256 OIDC ID token using Web Crypto and strict claim checks.
 */
export async function verifyOidcIdToken(options: VerifyOidcIdTokenOptions): Promise<VerifiedOidcIdentity> {
  if (typeof options.idToken !== 'string' || options.idToken.length > 16384) throw verifyFailed();
  const segments = options.idToken.split('.');
  if (segments.length !== 3) throw verifyFailed();
  const [headerSeg, bodySeg, sigSeg] = segments;

  let header: Record<string, unknown>;
  let claims: Record<string, unknown>;
  try {
    const decoder = new TextDecoder('utf-8', { fatal: true });
    header = JSON.parse(decoder.decode(decodeBase64Url(headerSeg))) as Record<string, unknown>;
    claims = JSON.parse(decoder.decode(decodeBase64Url(bodySeg))) as Record<string, unknown>;
  } catch {
    throw verifyFailed();
  }

  if (header.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid || header.crit !== undefined) {
    throw verifyFailed();
  }
  const jwk = await options.jwks.resolveSigningKey(header.kid, 'RS256');
  if (!jwk) throw verifyFailed();

  const algorithm = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };
  let cryptoKey: CryptoKey;
  try {
    cryptoKey = await crypto.subtle.importKey('jwk', jwk, algorithm, false, ['verify']);
  } catch {
    throw verifyFailed();
  }
  let validSig = false;
  try {
    validSig = await crypto.subtle.verify(
      algorithm,
      cryptoKey,
      decodeBase64Url(sigSeg),
      new TextEncoder().encode(`${headerSeg}.${bodySeg}`),
    );
  } catch {
    throw verifyFailed();
  }
  if (!validSig) throw verifyFailed();

  const current = options.nowSeconds ?? Math.floor(Date.now() / 1000);
  const maxAge = options.maxIssuedAgeSeconds ?? 660;
  const { iss, sub, aud, azp, exp, iat, nonce } = claims;
  const emailVerified = claims.email_verified === true;
  const audMatches = Array.isArray(aud)
    ? aud.includes(options.clientId) && (aud.length === 1 || azp === options.clientId)
    : aud === options.clientId;

  if (
    typeof iss !== 'string' ||
    !options.validIssuers.includes(iss) ||
    !audMatches ||
    (azp !== undefined && azp !== options.clientId) ||
    typeof exp !== 'number' ||
    !Number.isSafeInteger(exp) ||
    exp <= current ||
    typeof iat !== 'number' ||
    !Number.isSafeInteger(iat) ||
    iat > current + 60 ||
    iat < current - maxAge ||
    typeof sub !== 'string' ||
    !sub ||
    sub.length > 255
  ) {
    throw verifyFailed();
  }
  if (options.requireVerifiedEmail !== false && !emailVerified) throw verifyFailed();
  if (options.expectedNonce !== undefined && nonce !== options.expectedNonce) throw verifyFailed();

  return {
    sub,
    email: typeof claims.email === 'string' ? claims.email : undefined,
    emailVerified,
    name: typeof claims.name === 'string' ? claims.name : undefined,
    picture: typeof claims.picture === 'string' ? claims.picture : undefined,
  };
}

export interface ExchangeOidcCodeParams {
  readonly tokenEndpoint: string;
  readonly code: string;
  readonly clientId: string;
  readonly clientSecret: string;
  readonly redirectUri: string;
  readonly codeVerifier: string;
  readonly fetchImpl?: typeof fetch;
}

export async function exchangeOidcCode(
  params: ExchangeOidcCodeParams,
): Promise<{ idToken?: string; accessToken?: string }> {
  const fetchImpl = params.fetchImpl ?? fetch;
  const response = await fetchImpl(params.tokenEndpoint, {
    method: 'POST',
    redirect: 'manual',
    signal: AbortSignal.timeout(8000),
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code: params.code,
      client_id: params.clientId,
      client_secret: params.clientSecret,
      redirect_uri: params.redirectUri,
      code_verifier: params.codeVerifier,
    }),
  });
  if (!response.ok) throw new AuthError('invalid_link', 'Google token exchange failed', 401);
  const payload = (await response.json()) as { id_token?: unknown; access_token?: unknown };
  return {
    idToken: typeof payload.id_token === 'string' ? payload.id_token : undefined,
    accessToken: typeof payload.access_token === 'string' ? payload.access_token : undefined,
  };
}
