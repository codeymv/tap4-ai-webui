import { NextRequest } from 'next/server';
import getDatabase from '@/db/d1';

import { authCookieNames, createCookieSpec, getAuthConfig, isAllowedOrigin } from '@/lib/auth/config';
import { authJson, withAuthCookie } from '@/lib/auth/response';
import { signOut } from '@/lib/auth/service';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  const config = getAuthConfig();
  if (!config) return authJson({ error: 'auth_unavailable' }, 503);
  if (!isAllowedOrigin(req.headers.get('origin'), config.siteUrl)) {
    return authJson({ error: 'invalid_origin' }, 403);
  }

  const sessionToken = req.cookies.get(authCookieNames(config).session)?.value;
  await signOut(getDatabase(), config, sessionToken);
  return withAuthCookie(authJson({ signedOut: true }, 200), createCookieSpec(config, 'session', '', 0, 'strict'));
}
