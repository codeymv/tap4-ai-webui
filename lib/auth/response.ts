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

export function authRedirect(url: string | URL, cookie?: CookieSpec): NextResponse {
  const response = NextResponse.redirect(url, 303);
  response.headers.set('Cache-Control', NO_STORE);
  return cookie ? withAuthCookie(response, cookie) : response;
}
