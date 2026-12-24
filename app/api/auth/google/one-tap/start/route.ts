import { NextRequest } from 'next/server';
import getDatabase from '@/db/d1';

import { clientIp, getAuthConfig, isAllowedOrigin } from '@/lib/auth/config';
import { AuthError } from '@/lib/auth/errors';
import { authJson, withAuthCookie } from '@/lib/auth/response';
import { beginGoogleOneTap } from '@/lib/auth/service';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  const config = getAuthConfig();
  if (!config) return authJson({ error: 'google_unavailable' }, 503);
  if (!isAllowedOrigin(req.headers.get('origin'), config.siteUrl)) {
    return authJson({ error: 'invalid_origin' }, 403);
  }

  try {
    const result = await beginGoogleOneTap(getDatabase(), config, { ip: clientIp(req) });
    return withAuthCookie(authJson({ nonce: result.nonce }, 200), result.cookie);
  } catch (error) {
    if (error instanceof AuthError && error.code === 'rate_limited') {
      return authJson({ error: 'rate_limited' }, 429);
    }
    console.error('Failed to start Google One Tap', error);
    return authJson({ error: 'google_unavailable' }, 503);
  }
}
