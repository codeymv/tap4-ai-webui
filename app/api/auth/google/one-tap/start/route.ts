import { NextRequest } from 'next/server';
import getDatabase from '@/db/d1';

import { getAuthConfig, isAllowedOrigin } from '@/lib/auth/config';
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
    const result = await beginGoogleOneTap(getDatabase(), config);
    return withAuthCookie(authJson({ nonce: result.nonce }, 200), result.cookie);
  } catch (error) {
    console.error('Failed to start Google One Tap', error);
    return authJson({ error: 'google_unavailable' }, 503);
  }
}
