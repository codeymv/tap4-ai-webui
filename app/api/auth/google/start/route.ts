import { NextRequest } from 'next/server';
import getDatabase from '@/db/d1';

import { clientIp, getAuthConfig, isAllowedOrigin, requireAuthConfig } from '@/lib/auth/config';
import { AuthError } from '@/lib/auth/errors';
import { authRedirect } from '@/lib/auth/response';
import { beginGoogleOAuth } from '@/lib/auth/service';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const config = getAuthConfig();
  if (!config) return authRedirect('/sign-in?error=unavailable');

  const origin = req.headers.get('origin');
  if (origin && !isAllowedOrigin(origin, config.siteUrl)) {
    return authRedirect('/sign-in?error=failed');
  }

  try {
    const result = await beginGoogleOAuth(getDatabase(), requireAuthConfig(config), {
      ip: clientIp(req),
      returnTo: req.nextUrl.searchParams.get('returnTo'),
    });
    return authRedirect(result.url, result.cookie);
  } catch (error) {
    if (error instanceof AuthError && error.code === 'rate_limited') {
      return authRedirect('/sign-in?error=rate_limited');
    }
    console.error('Failed to start Google sign-in', error);
    return authRedirect('/sign-in?error=unavailable');
  }
}
