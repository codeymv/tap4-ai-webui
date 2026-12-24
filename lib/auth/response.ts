import { NextResponse } from 'next/server';

import type { CookieSpec } from './config';

const NO_STORE = 'private, no-store';

export function withAuthCookie(response: NextResponse, cookie: CookieSpec): NextResponse {
  response.cookies.set(cookie.name, cookie.value, {
    httpOnly: cookie.httpOnly,
    maxAge: cookie.maxAge,
    path: cookie.path,
    sameSite: cookie.sameSite,
    secure: cookie.secure,
  });
  response.headers.set('Cache-Control', NO_STORE);
  return response;
}

export function authJson(body: Record<string, unknown>, status: number, cookie?: CookieSpec): NextResponse {
  const response = NextResponse.json(body, { headers: { 'Cache-Control': NO_STORE }, status });
  return cookie ? withAuthCookie(response, cookie) : response;
}

/** NextResponse.redirect only accepts absolute URLs; resolve relative targets against the configured site origin. */
export function authRedirect(target: string | URL, base: string | URL, cookie?: CookieSpec): NextResponse {
  let absolute: URL;
  try {
    absolute = new URL(target, base);
  } catch {
    absolute = new URL('/sign-in?error=failed', base);
  }
  const response = NextResponse.redirect(absolute, 303);
  response.headers.set('Cache-Control', NO_STORE);
  return cookie ? withAuthCookie(response, cookie) : response;
}
