import { NextResponse, type NextRequest } from 'next/server';

import intlMiddleware from './middlewares/intlMiddleware';

const localePrefix = /^\/(?:en|jp|de|es|fr|pt|ru|cn|tw)(?=\/|$)/;
const publicPage =
  /^\/(?:ai\/[^/]+|best\/[^/]+|query\/[^/]+(?:\/page\/\d+)?|category(?:\/[^/]+(?:\/page\/\d+)?)?|explore(?:\/page\/\d+)?|submit|sign-in|dashboard|account|startup|editorial-methodology|terms-of-service|privacy-policy)?$/;

export default function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const prefixed = localePrefix.test(pathname);
  const read = request.method === 'GET' || request.method === 'HEAD';

  if (prefixed || (pathname !== '/' && pathname.endsWith('/'))) {
    const target = pathname.replace(localePrefix, '').replace(/\/$/, '') || '/';
    if (read && publicPage.test(target)) {
      // NextURL.clone() restores the original trailing slash when serialized.
      const url = new URL(request.url);
      url.pathname = target;
      return NextResponse.redirect(url, {
        status: 308,
        headers: { 'Cache-Control': 'public, max-age=300' },
      });
    }
    // Do not redirect POST bodies or map unknown paths onto APIs or private routes.
    if (prefixed) return new NextResponse(null, { status: 404 });
  }

  return intlMiddleware(request);
}

export const config = {
  matcher: [
    '/((?!api/|api$|_next/|.*\\..*).*)',
    '/((?:(?:en|jp|de|es|fr|pt|ru|cn|tw)/)?(?:ai|query)/[^/]+(?:/page/\\d+)?/?)',
  ],
};
