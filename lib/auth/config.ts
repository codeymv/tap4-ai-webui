// Provided by the OpenNext Cloudflare build toolchain.
// eslint-disable-next-line import/no-extraneous-dependencies
import { getCloudflareContext } from '@opennextjs/cloudflare';

import { AuthError } from './errors';

export const SESSION_TTL_SECONDS = 30 * 24 * 60 * 60;
export const OAUTH_REQUEST_TTL_SECONDS = 600;
export const LOGIN_RATE_LIMIT = 30;
export const LOGIN_RATE_WINDOW_SECONDS = 1800;

export interface AuthConfig {
  authSecret: string;
  clientId: string;
  clientSecret: string;
  siteUrl: string;
}

export interface CookieSpec {
  httpOnly: true;
  maxAge: number;
  name: string;
  path: '/';
  sameSite: 'lax' | 'strict';
  secure: boolean;
  value: string;
}

type AuthEnv = Partial<CloudflareEnv> & Record<string, string | undefined>;

export function isLoopbackHttp(origin: string): boolean {
  try {
    const url = new URL(origin);
    return url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  } catch {
    return false;
  }
}

export function isValidSiteOrigin(siteUrl: string | undefined): siteUrl is string {
  if (!siteUrl) return false;
  try {
    const url = new URL(siteUrl);
    return (
      (url.protocol === 'https:' && !url.username && !url.password) ||
      (isLoopbackHttp(url.origin) && !url.username && !url.password)
    );
  } catch {
    return false;
  }
}

export function resolveAuthConfig(env: AuthEnv): AuthConfig | null {
  const clientId = env.GOOGLE_CLIENT_ID?.trim() || '';
  const clientSecret = env.GOOGLE_CLIENT_SECRET?.trim() || '';
  const authSecret = env.AUTH_SECRET?.trim() || '';
  const rawSiteUrl = env.NEXT_PUBLIC_SITE_URL?.trim() || 'https://getaitools.app';
  if (!clientId || !clientSecret || authSecret.length < 32 || !isValidSiteOrigin(rawSiteUrl)) return null;
  return {
    authSecret,
    clientId,
    clientSecret,
    siteUrl: new URL(rawSiteUrl).origin,
  };
}

export function getAuthConfig(): AuthConfig | null {
  let env: AuthEnv;
  try {
    env = getCloudflareContext().env as AuthEnv;
  } catch {
    return null;
  }
  return resolveAuthConfig(env);
}

export function requireAuthConfig(config: AuthConfig | null): AuthConfig {
  if (!config) throw new AuthError('auth_unavailable', 'Google sign-in is not configured', 503);
  return config;
}

export function authCallbackUrl(config: AuthConfig): string {
  return `${config.siteUrl}/api/auth/google/callback`;
}

export function authCookieNames(config: AuthConfig) {
  const prefix = new URL(config.siteUrl).protocol === 'https:' ? '__Host-getaitools_' : 'getaitools_';
  return {
    oauth: `${prefix}signin`,
    oneTap: `${prefix}one_tap`,
    session: `${prefix}session`,
  };
}

export function createCookieSpec(
  config: AuthConfig,
  kind: 'oauth' | 'oneTap' | 'session',
  value: string,
  maxAge: number,
  sameSite: 'lax' | 'strict',
): CookieSpec {
  return {
    httpOnly: true,
    maxAge,
    name: authCookieNames(config)[kind],
    path: '/',
    sameSite,
    secure: new URL(config.siteUrl).protocol === 'https:',
    value,
  };
}

/** Only allow internal relative destinations after sign-in (no scheme, protocol-relative, or backslash tricks). */
export function safeReturnTo(value: unknown, fallback = '/submit'): string {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//') || value.includes('\\')) {
    return fallback;
  }
  try {
    const url = new URL(value, 'https://getaitools.app');
    if (url.origin !== 'https://getaitools.app' || url.pathname.startsWith('/api/')) return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}

export function isAllowedOrigin(requestOrigin: string | null, siteUrl: string): boolean {
  if (!requestOrigin) return false;
  try {
    const allowed = new URL(siteUrl);
    const incoming = new URL(requestOrigin);
    if (allowed.origin === incoming.origin) return true;
    return isLoopbackHttp(allowed.origin) && isLoopbackHttp(incoming.origin) && allowed.port === incoming.port;
  } catch {
    return false;
  }
}

export function clientIp(request: { headers: Headers }): string {
  const cfIp = request.headers.get('CF-Connecting-IP');
  if (cfIp) return cfIp.slice(0, 64);
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  return forwarded ? forwarded.slice(0, 64) : 'local';
}
