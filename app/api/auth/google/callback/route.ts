import { NextRequest } from 'next/server';
import getDatabase from '@/db/d1';

import { authCookieNames, createCookieSpec, getAuthConfig, safeReturnTo } from '@/lib/auth/config';
import { authRedirect, withAuthCookie } from '@/lib/auth/response';
import { finishGoogleOAuth } from '@/lib/auth/service';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const config = getAuthConfig();
  if (!config) return authRedirect('/sign-in?error=unavailable');

  const clearBindingCookie = createCookieSpec(config, 'oauth', '', 0, 'lax');
  const params = req.nextUrl.searchParams;
  const bindingToken = req.cookies.get(authCookieNames(config).oauth)?.value;

  if (params.has('error') || !params.get('code') || !params.get('state') || !bindingToken) {
    return authRedirect('/sign-in?error=failed', clearBindingCookie);
  }

  try {
    const result = await finishGoogleOAuth(getDatabase(), config, {
      bindingToken,
      code: params.get('code'),
      state: params.get('state'),
    });
    const target = new URL(safeReturnTo(result.redirectTo), config.siteUrl);
    return withAuthCookie(authRedirect(target, result.sessionCookie), result.clearBindingCookie);
  } catch (error) {
    console.error('Google OAuth callback failed', error);
    return authRedirect('/sign-in?error=failed', clearBindingCookie);
  }
}
