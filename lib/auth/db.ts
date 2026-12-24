import type { D1DatabaseClient } from '../../db/d1';
import { LOGIN_RATE_LIMIT, type AuthConfig } from './config';
import { hmacHex, randomToken } from './crypto';
import { AuthError } from './errors';

export type AuthUser = {
  avatar_url: string | null;
  display_name: string | null;
  email: string | null;
  id: number;
  subject_hash: string;
};

export type OAuthFlow = 'oauth' | 'one-tap';

export type OAuthRequestRow = {
  destination: string;
  flow: OAuthFlow;
};

export async function stateHash(config: AuthConfig, state: string): Promise<string> {
  return hmacHex(config.authSecret, `state:${state}`);
}

export async function bindingHash(config: AuthConfig, verifier: string): Promise<string> {
  return hmacHex(config.authSecret, `binding:${verifier}`);
}

export async function nonceHash(config: AuthConfig, verifier: string): Promise<string> {
  return hmacHex(config.authSecret, `nonce:${verifier}`);
}

export async function subjectHash(config: AuthConfig, googleSubject: string): Promise<string> {
  return hmacHex(config.authSecret, `google:${googleSubject}`);
}

export async function sessionTokenHash(config: AuthConfig, token: string): Promise<string> {
  return hmacHex(config.authSecret, `session:${token}`);
}

export async function insertOAuthRequest(
  database: D1DatabaseClient,
  input: { stateHash: string; bindingHash: string; flow: OAuthFlow; destination: string; expires: number },
): Promise<void> {
  await database
    .prepare(
      `INSERT INTO auth_oauth_requests (state_hash, binding_hash, flow, destination, expires)
       VALUES (?, ?, ?, ?, ?)`,
    )
    .bind(input.stateHash, input.bindingHash, input.flow, input.destination, input.expires)
    .run();
}

/** Atomically consumes a single-use OAuth/One Tap challenge bound to its HttpOnly cookie. */
export async function consumeOAuthRequest(
  database: D1DatabaseClient,
  input: { stateHash: string; bindingHash: string; flow: OAuthFlow; nowSeconds: number },
): Promise<OAuthRequestRow> {
  const row = await database
    .prepare(
      `DELETE FROM auth_oauth_requests
       WHERE state_hash = ? AND binding_hash = ? AND flow = ? AND expires > ?
       RETURNING destination, flow`,
    )
    .bind(input.stateHash, input.bindingHash, input.flow, input.nowSeconds)
    .first<OAuthRequestRow>();
  if (!row) throw new AuthError('invalid_link', 'Invalid or expired sign-in request', 401);
  return row;
}

export async function enforceLoginRateLimit(
  database: D1DatabaseClient,
  input: { bucket: string; expires: number; nowSeconds: number },
): Promise<void> {
  await database.batch([
    database.prepare('DELETE FROM auth_login_rate WHERE expires <= ?').bind(input.nowSeconds),
    database
      .prepare(
        `INSERT INTO auth_login_rate (bucket, hits, expires) VALUES (?, 1, ?)
         ON CONFLICT(bucket) DO UPDATE SET hits = MIN(hits + 1, 31)`,
      )
      .bind(input.bucket, input.expires),
  ]);
  const row = await database
    .prepare('SELECT hits FROM auth_login_rate WHERE bucket = ? AND expires > ?')
    .bind(input.bucket, input.nowSeconds)
    .first<{ hits: number }>();
  if (Number(row?.hits || 0) > LOGIN_RATE_LIMIT) {
    throw new AuthError('rate_limited', 'Too many sign-in attempts', 429);
  }
}

/** Looks up and updates a user strictly by HMAC Google subject; never merges accounts by email. */
export async function findOrCreateUser(
  database: D1DatabaseClient,
  input: {
    subjectHash: string;
    email: string | null;
    displayName: string | null;
    avatarUrl: string | null;
    nowIso: string;
  },
): Promise<number> {
  const existing = await database
    .prepare('SELECT id FROM auth_users WHERE subject_hash = ?')
    .bind(input.subjectHash)
    .first<{ id: number }>();
  if (existing) {
    await database
      .prepare(
        `UPDATE auth_users
         SET email = ?, display_name = ?, avatar_url = ?, last_sign_in_at = ?
         WHERE id = ?`,
      )
      .bind(input.email, input.displayName, input.avatarUrl, input.nowIso, existing.id)
      .run();
    return existing.id;
  }

  await database
    .prepare(
      `INSERT OR IGNORE INTO auth_users (subject_hash, email, display_name, avatar_url, created_at, last_sign_in_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
    )
    .bind(input.subjectHash, input.email, input.displayName, input.avatarUrl, input.nowIso, input.nowIso)
    .run();
  const created = await database
    .prepare('SELECT id FROM auth_users WHERE subject_hash = ?')
    .bind(input.subjectHash)
    .first<{ id: number }>();
  if (!created) throw new AuthError('sign_in_failed', 'Unable to create user', 500);
  return created.id;
}

export async function createSession(
  database: D1DatabaseClient,
  input: { config: AuthConfig; userId: number; ttlSeconds: number; nowSeconds: number },
): Promise<string> {
  const sessionToken = randomToken(32);
  const tokenHash = await sessionTokenHash(input.config, sessionToken);
  const expires = input.nowSeconds + input.ttlSeconds;
  const createdAt = new Date(input.nowSeconds * 1000).toISOString();
  await database.batch([
    database
      .prepare('INSERT INTO auth_sessions (token_hash, user_id, expires, created_at) VALUES (?, ?, ?, ?)')
      .bind(tokenHash, input.userId, expires, createdAt),
    database.prepare('DELETE FROM auth_sessions WHERE expires <= ?').bind(input.nowSeconds),
  ]);
  return sessionToken;
}

export async function getSessionUser(
  database: D1DatabaseClient,
  input: { config: AuthConfig; sessionToken: string | undefined; nowSeconds: number },
): Promise<AuthUser | null> {
  if (!input.sessionToken) return null;
  const tokenHash = await sessionTokenHash(input.config, input.sessionToken);
  return database
    .prepare(
      `SELECT u.id, u.subject_hash, u.email, u.display_name, u.avatar_url
       FROM auth_sessions s JOIN auth_users u ON u.id = s.user_id
       WHERE s.token_hash = ? AND s.expires > ?`,
    )
    .bind(tokenHash, input.nowSeconds)
    .first<AuthUser>();
}

export async function deleteSession(
  database: D1DatabaseClient,
  input: { config: AuthConfig; sessionToken: string | undefined },
): Promise<void> {
  if (!input.sessionToken) return;
  const tokenHash = await sessionTokenHash(input.config, input.sessionToken);
  await database.prepare('DELETE FROM auth_sessions WHERE token_hash = ?').bind(tokenHash).run();
}

export type UserSubmission = {
  created_at: string;
  email: string | null;
  id: number;
  is_feature: number;
  name: string | null;
  status: number;
  url: string | null;
};

export async function listUserSubmissions(database: D1DatabaseClient, userId: number, limit = 50) {
  const safeLimit = Math.max(1, Math.min(limit, 100));
  const { results } = await database
    .prepare(
      `SELECT id, name, url, email, status, is_feature, created_at
       FROM submit WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT ?`,
    )
    .bind(userId, safeLimit)
    .all<UserSubmission>();
  return results;
}
