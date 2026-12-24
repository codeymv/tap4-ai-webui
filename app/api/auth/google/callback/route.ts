import { NextRequest } from 'next/server';
import getDatabase from '@/db/d1';

import { authCookieNames, createCookieSpec, getAuthConfig, safeReturnTo } from '@/lib/auth/config';
import { authRedirect, withAuthCookie } from '@/lib/auth/response';
import { finishGoogleOAuth } from '@/lib/auth/service';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const config = getAuthConfig();
  const base = config?.siteUrl || req.nextUrl.origin;
  if (!config) return authRedirect('/sign-in?error=unavailable', base);

  const clearBindingCookie = createCookieSpec(config, 'oauth', '', 0, 'lax');
  const params = req.nextUrl.searchParams;
  const bindingToken = req.cookies.get(authCookieNames(config).oauth)?.value;

  if (params.has('error') || !params.get('code') || !params.get('state') || !bindingToken) {
    return authRedirect('/sign-in?error=failed', base, clearBindingCookie);
  }

  try {
    const result = await finishGoogleOAuth(getDatabase(), config, {
      bindingToken,
      code: params.get('code'),
      state: params.get('state'),
    });
    const target = new URL(safeReturnTo(result.redirectTo), config.siteUrl);
    return withAuthCookie(authRedirect(target, base, result.sessionCookie), result.clearBindingCookie);
  } catch (error) {
    console.error('Google OAuth callback failed', error);
    const rawReason = error instanceof Error ? `${error.name}: ${error.message}` : 'unexpected';
    const reason = rawReason.replace(/[^\w: .-]/gi, '').slice(0, 120);
    return authRedirect(`/sign-in?error=failed&reason=${encodeURIComponent(reason)}`, base, clearBindingCookie);
  }
}
