import type { D1DatabaseClient } from '../../db/d1';
import {
  createCookieSpec,
  OAUTH_REQUEST_TTL_SECONDS,
  safeReturnTo,
  SESSION_TTL_SECONDS,
  type AuthConfig,
} from './config';
import { isSafeToken, randomToken } from './crypto';
import {
  bindingHash,
  consumeOAuthRequest,
  createSession,
  deleteSession,
  enforceLoginRateLimit,
  findOrCreateUser,
  getSessionUser,
  insertOAuthRequest,
  nonceHash,
  stateHash,
  subjectHash,
  type AuthUser,
} from './db';
import { AuthError } from './errors';
import {
  buildOidcAuthorizeUrl,
  exchangeOidcCode,
  generatePkcePair,
  GOOGLE_AUTHORIZATION_ENDPOINT,
  GOOGLE_ISSUERS,
  GOOGLE_TOKEN_ENDPOINT,
  JwksCache,
  verifyOidcIdToken,
  type SigningKeyResolver,
  type VerifiedOidcIdentity,
} from './oidc';

const googleJwks = new JwksCache();

export interface ServiceDeps {
  fetchImpl?: typeof fetch;
  jwks?: SigningKeyResolver;
  nowSeconds?: () => number;
}

export type BeginOAuthResult = {
  cookie: ReturnType<typeof createCookieSpec>;
  url: string;
};

export type FinishResult = {
  clearBindingCookie: ReturnType<typeof createCookieSpec>;
  redirectTo?: string;
  sessionCookie: ReturnType<typeof createCookieSpec>;
  user: AuthUser;
};

function nowOf(deps?: ServiceDeps): number {
  return deps?.nowSeconds ? deps.nowSeconds() : Math.floor(Date.now() / 1000);
}

function googleSubjectHash(config: AuthConfig, identity: VerifiedOidcIdentity): Promise<string> {
  return subjectHash(config, identity.sub);
}

async function persistIdentityAndSession(
  database: D1DatabaseClient,
  config: AuthConfig,
  identity: VerifiedOidcIdentity,
  nowSeconds: number,
) {
  const subHash = await googleSubjectHash(config, identity);
  const userId = await findOrCreateUser(database, {
    avatarUrl: identity.picture?.slice(0, 2048) ?? null,
    displayName: identity.name?.slice(0, 200) ?? null,
    email: identity.email?.slice(0, 254) ?? null,
    nowIso: new Date(nowSeconds * 1000).toISOString(),
    subjectHash: subHash,
  });
  const sessionToken = await createSession(database, {
    config,
    nowSeconds,
    ttlSeconds: SESSION_TTL_SECONDS,
    userId,
  });
  const user: AuthUser = {
    avatar_url: identity.picture?.slice(0, 2048) ?? null,
    display_name: identity.name?.slice(0, 200) ?? null,
    email: identity.email?.slice(0, 254) ?? null,
    id: userId,
    subject_hash: subHash,
  };
  return { sessionToken, user };
}

async function enforceStartRateLimit(
  database: D1DatabaseClient,
  flow: 'oauth' | 'one-tap',
  ip: string,
  nowSeconds: number,
): Promise<void> {
  const bucket = `${flow}:${Math.floor(nowSeconds / 900)}:${ip.slice(0, 64)}`;
  await enforceLoginRateLimit(database, { bucket, expires: nowSeconds + 1800, nowSeconds });
}

export async function beginGoogleOAuth(
  database: D1DatabaseClient,
  config: AuthConfig,
  input: { ip: string; returnTo?: unknown },
  deps?: ServiceDeps,
): Promise<BeginOAuthResult> {
  const nowSeconds = nowOf(deps);
  await enforceStartRateLimit(database, 'oauth', input.ip, nowSeconds);
  await database.prepare('DELETE FROM auth_oauth_requests WHERE expires <= ?').bind(nowSeconds).run();

  const state = randomToken(32);
  const pkce = await generatePkcePair();
  const nonce = await nonceHash(config, pkce.verifier);
  const url = buildOidcAuthorizeUrl({
    authorizationEndpoint: GOOGLE_AUTHORIZATION_ENDPOINT,
    clientId: config.clientId,
    nonce,
    pkce,
    prompt: 'select_account',
    redirectUri: `${config.siteUrl}/api/auth/google/callback`,
    state,
  });
  await insertOAuthRequest(database, {
    bindingHash: await bindingHash(config, pkce.verifier),
    destination: safeReturnTo(input.returnTo),
    expires: nowSeconds + OAUTH_REQUEST_TTL_SECONDS,
    flow: 'oauth',
    stateHash: await stateHash(config, state),
  });
  return {
    cookie: createCookieSpec(config, 'oauth', pkce.verifier, OAUTH_REQUEST_TTL_SECONDS, 'lax'),
    url,
  };
}

export type FinishOAuthInput = {
  bindingToken: string | undefined;
  code: string | null;
  state: string | null;
};

export async function finishGoogleOAuth(
  database: D1DatabaseClient,
  config: AuthConfig,
  input: FinishOAuthInput,
  deps?: ServiceDeps,
): Promise<FinishResult> {
  const nowSeconds = nowOf(deps);
  const clearBindingCookie = createCookieSpec(config, 'oauth', '', 0, 'lax');
  if (
    !isSafeToken(input.state) ||
    !isSafeToken(input.bindingToken, 43, 128) ||
    !input.code ||
    input.code.length > 4096
  ) {
    throw new AuthError('invalid_link', 'Invalid Google callback', 401);
  }
  const flow = await consumeOAuthRequest(database, {
    bindingHash: await bindingHash(config, input.bindingToken),
    flow: 'oauth',
    nowSeconds,
    stateHash: await stateHash(config, input.state),
  });
  const tokens = await exchangeOidcCode({
    clientId: config.clientId,
    clientSecret: config.clientSecret,
    code: input.code,
    codeVerifier: input.bindingToken,
    fetchImpl: deps?.fetchImpl,
    redirectUri: `${config.siteUrl}/api/auth/google/callback`,
    tokenEndpoint: GOOGLE_TOKEN_ENDPOINT,
  });
  const identity = await verifyOidcIdToken({
    clientId: config.clientId,
    expectedNonce: await nonceHash(config, input.bindingToken),
    idToken: tokens.idToken,
    jwks: deps?.jwks ?? googleJwks,
    nowSeconds,
    requireVerifiedEmail: true,
    validIssuers: GOOGLE_ISSUERS,
  });
  const { sessionToken, user } = await persistIdentityAndSession(database, config, identity, nowSeconds);
  return {
    clearBindingCookie,
    redirectTo: flow.destination,
    sessionCookie: createCookieSpec(config, 'session', sessionToken, SESSION_TTL_SECONDS, 'strict'),
    user,
  };
}

export type BeginOneTapResult = {
  cookie: ReturnType<typeof createCookieSpec>;
  nonce: string;
};

export async function beginGoogleOneTap(
  database: D1DatabaseClient,
  config: AuthConfig,
  input: { ip: string },
  deps?: ServiceDeps,
): Promise<BeginOneTapResult> {
  const nowSeconds = nowOf(deps);
  await enforceStartRateLimit(database, 'one-tap', input.ip, nowSeconds);
  await database.prepare('DELETE FROM auth_oauth_requests WHERE expires <= ?').bind(nowSeconds).run();
  const nonce = randomToken(24);
  const verifier = randomToken(32);
  await insertOAuthRequest(database, {
    bindingHash: await bindingHash(config, verifier),
    destination: '/submit',
    expires: nowSeconds + OAUTH_REQUEST_TTL_SECONDS,
    flow: 'one-tap',
    stateHash: await stateHash(config, `one-tap:${nonce}`),
  });
  return {
    cookie: createCookieSpec(config, 'oneTap', verifier, OAUTH_REQUEST_TTL_SECONDS, 'strict'),
    nonce,
  };
}

export type FinishOneTapInput = {
  bindingToken: string | undefined;
  credential: string | undefined;
  nonce: string | undefined;
};

export async function finishGoogleOneTap(
  database: D1DatabaseClient,
  config: AuthConfig,
  input: FinishOneTapInput,
  deps?: ServiceDeps,
): Promise<FinishResult> {
  const nowSeconds = nowOf(deps);
  const clearBindingCookie = createCookieSpec(config, 'oneTap', '', 0, 'strict');
  if (!isSafeToken(input.nonce, 24, 128) || !isSafeToken(input.bindingToken, 43, 128) || !input.credential) {
    throw new AuthError('invalid_link', 'Invalid Google One Tap response', 401);
  }
  await consumeOAuthRequest(database, {
    bindingHash: await bindingHash(config, input.bindingToken),
    flow: 'one-tap',
    nowSeconds,
    stateHash: await stateHash(config, `one-tap:${input.nonce}`),
  });
  const identity = await verifyOidcIdToken({
    clientId: config.clientId,
    expectedNonce: input.nonce,
    idToken: input.credential,
    jwks: deps?.jwks ?? googleJwks,
    nowSeconds,
    requireVerifiedEmail: true,
    validIssuers: GOOGLE_ISSUERS,
  });
  const { sessionToken, user } = await persistIdentityAndSession(database, config, identity, nowSeconds);
  return {
    clearBindingCookie,
    sessionCookie: createCookieSpec(config, 'session', sessionToken, SESSION_TTL_SECONDS, 'strict'),
    user,
  };
}

export async function getSignedInUser(
  database: D1DatabaseClient,
  config: AuthConfig,
  sessionToken: string | undefined,
  nowSeconds = Math.floor(Date.now() / 1000),
): Promise<AuthUser | null> {
  return getSessionUser(database, { config, nowSeconds, sessionToken });
}

export async function signOut(
  database: D1DatabaseClient,
  config: AuthConfig,
  sessionToken: string | undefined,
): Promise<void> {
  await deleteSession(database, { config, sessionToken });
}
